import { EXERCISE_IMAGES } from "@/data/exerciseImages";
import { usesAvailableEquipment, VOTE_WEIGHT, weightedSample } from "./recommend";
import { parsePlan, parseRest } from "./setCoach";
import type { EquipmentId, Exercise, MoveMap, VoteMap } from "./types";

/** What a session can train. Finer than MuscleGroup: people plan "chest and triceps", not "chest and arms". */
export const TARGETS = [
  { id: "chest", label: "Chest" },
  { id: "back", label: "Back" },
  { id: "shoulders", label: "Shoulders" },
  { id: "biceps", label: "Biceps" },
  { id: "triceps", label: "Triceps" },
  { id: "legs", label: "Legs" },
  { id: "glutes", label: "Glutes" },
  { id: "core", label: "Core" },
] as const;
export type Target = (typeof TARGETS)[number]["id"];

export const MAX_TARGETS = 3;
export const SIZES = [4, 6, 8] as const;
/** A session full of unfamiliar lifts is a poor way to learn any of them. */
export const MAX_NEW = 2;

export function trains(ex: Exercise, target: Target): boolean {
  if (target !== "biceps" && target !== "triceps") return ex.primaryMuscle === target;
  if (ex.primaryMuscle !== "arms") return false;
  return Boolean(ex.muscles?.primary[0]?.startsWith("triceps")) === (target === "triceps");
}

export interface WorkoutItem {
  id: string;
  target: Target;
  /** Reps of each finished set. */
  log: number[];
  skipped: boolean;
}

export interface BuildOptions {
  all: Exercise[];
  equipment: EquipmentId[];
  targets: Target[];
  size: number;
  moves: MoveMap;
  votes: VoteMap;
  random?: () => number;
}

/** "horizontal push (machine)" and "horizontal push" are the same kind of work. */
const pattern = (ex: Exercise) => (ex.movementPattern ?? ex.id).replace(/\s*\(.*$/, "");

/** Moves several joints under load: a press, row, squat or hinge rather than a curl or a raise. */
export function isBigLift(ex: Exercise): boolean {
  const p = pattern(ex);
  return /push|press|pull|squat|lunge|hinge|step-up|hip extension/.test(p) && !p.includes("external rotation") && ex.secondaryMuscles.length > 0;
}

/** "Hammer Curl" and "Kettlebell Hammer Curl" are one exercise with different kit. */
export const stem = (ex: Exercise) =>
  ex.name.toLowerCase().replace(/\b(dumbbell|barbell|kettlebell|cable|band|banded|machine|smith|weighted|kneeling|standing)\b/g, "").replace(/\s+/g, " ").trim();

/** Tally has to be able to count it, and advanced lifts only appear once the user says they know them. */
function pool({ all, equipment, moves }: Pick<BuildOptions, "all" | "equipment" | "moves">, target: Target): Exercise[] {
  return all.filter(
    (ex) =>
      trains(ex, target) &&
      usesAvailableEquipment(ex, equipment) &&
      parsePlan(ex.reps) !== null &&
      (ex.difficulty !== "advanced" || Boolean(moves[ex.id])),
  );
}

/** Some kit can't train everything: there is no bodyweight-only biceps exercise, for one. */
export function canTrain(options: Pick<BuildOptions, "all" | "equipment" | "moves">, target: Target): boolean {
  return pool(options, target).length > 0;
}

function pickOne(candidates: Exercise[], votes: VoteMap, random: () => number): Exercise | undefined {
  const weight = (ex: Exercise) =>
    (votes[ex.id] === 1 ? VOTE_WEIGHT.liked : votes[ex.id] === -1 ? VOTE_WEIGHT.disliked : VOTE_WEIGHT.neutral) *
    (ex.id in EXERCISE_IMAGES ? 2 : 1);
  return weightedSample(candidates, 1, weight, random)[0];
}

/** The first candidates that pass the most rules, dropping the last rule first. */
function narrow(candidates: Exercise[], ...rules: ((ex: Exercise) => boolean)[]): Exercise[] {
  return rules.reduce((left, rule) => {
    const kept = left.filter(rule);
    return kept.length > 0 ? kept : left;
  }, candidates);
}

/** A session split evenly across the targets, extra exercises going to the ones picked first. */
export function buildWorkout(options: BuildOptions): WorkoutItem[] {
  const { all, targets, size, moves, votes, random = Math.random } = options;
  // Until something is marked, we don't know what's new to them.
  const personal = all.some((ex) => moves[ex.id]);
  let newLeft = MAX_NEW;

  return targets.flatMap((target, t) => {
    const slots = Math.floor(size / targets.length) + (t < size % targets.length ? 1 : 0);
    const available = pool(options, target);
    const picked: Exercise[] = [];
    while (picked.length < slots) {
      const rest = available.filter((ex) => !picked.includes(ex));
      const alreadyNew = picked.some((ex) => !moves[ex.id]);
      const wantNew = newLeft > 0 && (!alreadyNew || targets.length === 1);
      const next = pickOne(
        narrow(
          rest,
          (ex) => picked.length > 0 || isBigLift(ex),
          (ex) => !picked.some((p) => stem(p) === stem(ex)),
          (ex) => !personal || Boolean(moves[ex.id]) !== wantNew,
          (ex) => !picked.some((p) => pattern(p) === pattern(ex)),
        ),
        votes,
        random,
      );
      if (!next) break;
      if (!moves[next.id]) newLeft--;
      picked.push(next);
    }
    // Big lifts while fresh, isolation work after.
    return picked
      .sort((a, b) => Number(isBigLift(b)) - Number(isBigLift(a)) || b.secondaryMuscles.length - a.secondaryMuscles.length)
      .map((ex) => ({ id: ex.id, target, log: [], skipped: false }));
  });
}

/** Another exercise for the same target that isn't in the plan yet, like for like where possible. null when there isn't one. */
export function swapItem(
  options: Omit<BuildOptions, "targets" | "size">,
  items: WorkoutItem[],
  index: number,
): WorkoutItem | null {
  const { target } = items[index];
  const planned = options.all.filter((ex) => items.some((it) => it.id === ex.id));
  const old = planned.find((ex) => ex.id === items[index].id);
  const next = pickOne(
    narrow(
      pool(options, target).filter((ex) => !planned.includes(ex)),
      (ex) => !old || isBigLift(ex) === isBigLift(old),
      (ex) => !planned.some((p) => p !== old && stem(p) === stem(ex)),
    ),
    options.votes,
    options.random ?? Math.random,
  );
  return next ? { id: next.id, target, log: [], skipped: false } : null;
}

/** Rough minutes: 3 s a rep, the shortest suggested rest, and 90 s to set up each exercise. */
export function estimateMinutes(exercises: Exercise[]): number {
  const seconds = exercises.reduce((sum, ex) => {
    const plan = parsePlan(ex.reps);
    if (!plan) return sum;
    const set = plan.target * (plan.kind === "hold" ? 1 : 3) * (plan.perSide ? 2 : 1);
    return sum + ex.sets * (set + parseRest(ex.rest)) + 90;
  }, 0);
  return Math.max(5, Math.round(seconds / 300) * 5);
}

/** A set only lays a brick if something was lifted. */
export const bricks = (item: WorkoutItem) => item.log.filter((n) => n > 0).length;
export const isOver = (item: WorkoutItem, sets: number) => item.skipped || item.log.length >= sets;
