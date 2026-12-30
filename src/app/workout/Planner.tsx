"use client";

import { useState, type ReactNode } from "react";
import { StepHeader } from "@/components/StepHeader";
import { EXERCISES } from "@/data/exercises";
import { EQUIPMENT, EQUIPMENT_IDS, STORAGE_KEYS } from "@/lib/constants";
import { useMoves } from "@/lib/moves";
import { useStoredState } from "@/lib/storage";
import { pushEquipment } from "@/lib/sync";
import type { EquipmentId, Exercise } from "@/lib/types";
import { useVotes } from "@/lib/votes";
import { buildWorkout, canTrain, estimateMinutes, MAX_TARGETS, SIZES, swapItem, TARGETS, type Target, type WorkoutItem } from "@/lib/workout";
import { bar, primary, quiet } from "./ui";

const NONE: EquipmentId[] = [];
const byId = new Map(EXERCISES.map((ex) => [ex.id, ex]));

export function Planner({ onStart }: { onStart: (items: WorkoutItem[]) => void }) {
  const [equipment, setEquipment] = useStoredState<EquipmentId[]>(STORAGE_KEYS.equipment, NONE);
  const { moves } = useMoves();
  const { votes } = useVotes();
  const [targets, setTargets] = useState<Target[]>([]);
  const [size, setSize] = useState<number>(6);
  const [plan, setPlan] = useState<WorkoutItem[] | null>(null);

  const options = { all: EXERCISES, equipment, moves, votes };
  const personal = Object.keys(moves).length > 0;

  // Nothing is ruled out until some kit is picked.
  const possible = (id: Target) => equipment.length === 0 || canTrain(options, id);
  const chosen = targets.filter(possible);
  const toggleTarget = (id: Target) =>
    setTargets(chosen.includes(id) ? chosen.filter((t) => t !== id) : [...chosen, id].slice(0, MAX_TARGETS));
  const toggleKit = (id: EquipmentId) => {
    const next = EQUIPMENT_IDS.filter((e) => (e === id ? !equipment.includes(e) : equipment.includes(e)));
    setEquipment(next);
    void pushEquipment(next).catch(() => {});
  };

  if (plan) {
    const exercises = plan.map((it) => byId.get(it.id)).filter((ex): ex is Exercise => Boolean(ex));
    const sets = exercises.reduce((n, ex) => n + ex.sets, 0);
    const swap = (i: number) => {
      const next = swapItem(options, plan, i);
      if (next) setPlan(plan.map((it, j) => (j === i ? next : it)));
    };
    return (
      <>
        <StepHeader
          backHref="/"
          title="Today's wall"
          subtitle={`${plan.length} exercises, ${sets} bricks, about ${estimateMinutes(exercises)} minutes.`}
        />
        {plan.length < size && <p className="mb-4 text-sm text-chalk/70">That&apos;s everything that fits your kit. Add equipment for more.</p>}
        <ol className="divide-y divide-chalk/15 border-y border-chalk/15">
          {plan.map((it, i) => {
            const ex = byId.get(it.id);
            if (!ex) return null;
            return (
              <li key={it.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-display text-xl leading-tight font-extrabold uppercase">{ex.name}</p>
                  <p className="text-sm text-chalk/65">
                    {TARGETS.find((t) => t.id === it.target)?.label}, {ex.sets} × {ex.reps}
                    {personal && !moves[ex.id] && <span className="font-semibold text-chalk"> · new to you</span>}
                  </p>
                </div>
                <button type="button" className={`${quiet} shrink-0`} aria-label={`Swap ${ex.name}`} onClick={() => swap(i)}>
                  Swap
                </button>
              </li>
            );
          })}
        </ol>
        <div className="h-4" />
        <div className={bar}>
          <button type="button" className={primary} onClick={() => onStart(plan)}>
            Start workout
          </button>
          <button type="button" className={`${quiet} mt-2 w-full`} onClick={() => setPlan(null)}>
            Change the plan
          </button>
        </div>
      </>
    );
  }

  const impossible = TARGETS.filter((t) => !possible(t.id)).map((t) => t.label.toLowerCase());
  const readyToBuild = chosen.length > 0 && equipment.length > 0;
  return (
    <>
      <StepHeader backHref="/" title="What's today?" subtitle="Set the plan now, so there's nothing to decide mid-workout." />
      <Group label={`Muscles, up to ${MAX_TARGETS}`}>
        {TARGETS.map((t) => (
          <Toggle key={t.id} on={chosen.includes(t.id)} disabled={!possible(t.id) || (chosen.length >= MAX_TARGETS && !chosen.includes(t.id))} onClick={() => toggleTarget(t.id)}>
            {t.label}
          </Toggle>
        ))}
      </Group>
      <Group label="What you can use">
        {EQUIPMENT.map((e) => (
          <Toggle key={e.id} on={equipment.includes(e.id)} onClick={() => toggleKit(e.id)}>
            {e.label}
          </Toggle>
        ))}
      </Group>
      {impossible.length > 0 && <p className="-mt-4 mb-7 text-sm text-chalk/70">Nothing for {impossible.join(" or ")} with this kit.</p>}
      <Group label="How many exercises">
        {SIZES.map((n) => (
          <Toggle key={n} on={size === n} onClick={() => setSize(n)}>
            {n}
          </Toggle>
        ))}
      </Group>
      <div className={bar}>
        <button type="button" className={primary} disabled={!readyToBuild} onClick={() => setPlan(buildWorkout({ ...options, targets: chosen, size }))}>
          {chosen.length === 0 ? "Pick a muscle" : equipment.length === 0 ? "Pick your kit" : "Build my workout"}
        </button>
      </div>
    </>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="mb-7">
      <legend className="mb-2.5 text-sm text-chalk/65">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Toggle({ on, children, ...props }: { on: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`h-12 min-w-14 rounded-md border px-4 font-semibold transition active:scale-[0.97] disabled:opacity-35 ${on ? "border-chalk bg-chalk text-slate" : "border-chalk/25 hover:border-chalk/60"}`}
      {...props}
    >
      {children}
    </button>
  );
}
