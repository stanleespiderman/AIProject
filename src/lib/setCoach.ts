/**
 * The rep counter behind Tally, as pure functions: one TICK per second in, state out.
 * It paces reps and can't see the user, so the count can be corrected during the rest,
 * when their hands are free. Nothing needs a tap mid-set.
 */

export interface SetPlan {
  kind: "reps" | "hold";
  /** Reps, or seconds for a hold. The low end of a range, so new moves start easy. */
  target: number;
  max: number;
  perSide: boolean;
}

/** null for formats that can't be counted this way: distances, intervals, "5 of each letter". */
export function parsePlan(reps: string): SetPlan | null {
  const m = reps.match(/^(\d+)(?:[–-](\d+))?(s)?(\/side| each way)?$/);
  if (!m) return null;
  const target = Number(m[1]);
  return { kind: m[3] ? "hold" : "reps", target, max: Number(m[2] ?? m[1]), perSide: Boolean(m[4]) };
}

/** Shortest suggested rest in seconds. 60 when the text has no plain time in it. */
export function parseRest(rest: string | undefined): number {
  const m = rest?.match(/^(\d+)(?:[–-]\d+)?\s*(s|min)\b/);
  return m ? Number(m[1]) * (m[2] === "min" ? 60 : 1) : 60;
}

export const READY_SECONDS = 5;

export type Phase = "setup" | "ready" | "work" | "rest" | "done";

export interface CoachConfig {
  kind: SetPlan["kind"];
  target: number;
  perSide: boolean;
  sets: number;
  rest: number;
  /** Seconds per rep. */
  pace: number;
}

export interface CoachState {
  config: CoachConfig;
  phase: Phase;
  set: number;
  side: 1 | 2;
  /** Reps (or seconds held) in the current set and side. */
  count: number;
  /** Seconds into the current rep. */
  beat: number;
  /** Seconds left in "ready" and "rest". */
  left: number;
  paused: boolean;
  /** Reps (or seconds) of every finished set. Per-side sets store the weaker side. */
  log: number[];
  /** Side one's count while side two is running. */
  sideOne: number;
}

export type CoachAction =
  | { type: "configure"; config: Partial<CoachConfig> }
  | { type: "correct"; by: number }
  | { type: "start" | "tick" | "togglePause" | "skip" };

/** Pass the log of an exercise left halfway to carry on from the next set. */
export function initCoach({ log = [], ...config }: CoachConfig & { log?: number[] }): CoachState {
  return { config, phase: "setup", set: log.length + 1, side: 1, count: 0, beat: 0, left: 0, paused: false, log, sideOne: 0 };
}

const ready = (s: CoachState): CoachState => ({ ...s, phase: "ready", left: READY_SECONDS, count: 0, beat: 0, paused: false });

/** The current set (or side) is over, whether or not the target was reached. */
function endSet(s: CoachState): CoachState {
  if (s.config.perSide && s.side === 1) return ready({ ...s, side: 2, sideOne: s.count });
  const log = [...s.log, s.config.perSide ? Math.min(s.sideOne, s.count) : s.count];
  if (s.set >= s.config.sets) return { ...s, log, phase: "done", paused: false };
  return { ...s, log, phase: "rest", left: s.config.rest, paused: false };
}

function addOne(s: CoachState): CoachState {
  const next = { ...s, count: s.count + 1, beat: 0 };
  return next.count >= s.config.target ? endSet(next) : next;
}

export function coachReducer(s: CoachState, a: CoachAction): CoachState {
  switch (a.type) {
    case "configure":
      return s.phase === "setup" ? { ...s, config: { ...s.config, ...a.config } } : s;
    case "start":
      return s.phase === "setup" ? ready(s) : s;
    case "togglePause":
      return s.phase === "setup" || s.phase === "done" ? s : { ...s, paused: !s.paused };
    case "correct":
      if (s.phase !== "rest" && s.phase !== "done") return s;
      return { ...s, log: s.log.map((n, i) => (i === s.log.length - 1 ? Math.max(0, n + a.by) : n)) };
    case "skip":
      if (s.phase === "work") return endSet(s);
      if (s.phase === "ready") return { ...s, phase: "work", left: 0, paused: false };
      if (s.phase === "rest") return ready({ ...s, set: s.set + 1, side: 1 });
      return s;
    case "tick":
      if (s.paused) return s;
      if (s.phase === "ready") return s.left > 1 ? { ...s, left: s.left - 1 } : { ...s, phase: "work", left: 0 };
      if (s.phase === "rest") return s.left > 1 ? { ...s, left: s.left - 1 } : ready({ ...s, set: s.set + 1, side: 1 });
      if (s.phase === "work") {
        if (s.config.kind === "hold") return addOne(s);
        return s.beat + 1 >= s.config.pace ? addOne(s) : { ...s, beat: s.beat + 1 };
      }
      return s;
  }
}

const LINES = {
  setup: ["Pick your numbers. I brought plenty of chalk."],
  ready: ["Feet set. Eyes up.", "Shake it out. Here we go.", "This wall won't mark itself."],
  switchSides: ["Other side. Same effort."],
  early: ["Clean ones only.", "Nice and steady.", "That one counts."],
  half: ["Past halfway. Look at that wall!", "More behind you than ahead."],
  close: ["Nearly there. Keep it tidy.", "Don't rush the good part."],
  rest: ["Breathe. I'll sharpen up.", "Good set. Sip some water.", "Rest is part of the work."],
  done: ["That's a full wall. All you.", "I'm half the chalk I was. Worth it."],
  paused: ["No rush. If something hurts, stop there."],
} as const;

/** What Tally says now. Depends only on state, so it stays put between renders. */
export function coachLine(s: CoachState): string {
  const pick = (lines: readonly string[]) => lines[(s.set - 1) % lines.length];
  if (s.paused) return pick(LINES.paused);
  if (s.phase === "ready" && s.side === 2) return pick(LINES.switchSides);
  if (s.phase !== "work") return pick(LINES[s.phase]);
  const left = s.config.target - s.count;
  if (left <= Math.max(2, Math.floor(s.config.target / 5))) return pick(LINES.close);
  return s.count * 2 >= s.config.target ? pick(LINES.half) : pick(LINES.early);
}

/** What to say out loud when `s` replaces `prev`. null = stay quiet. */
export function spokenCue(prev: CoachState, s: CoachState): string | null {
  if (s.paused) return prev.paused ? null : "Paused.";
  if (s.phase !== prev.phase || s.side !== prev.side) {
    if (s.phase === "work") return "Go!";
    const last = prev.phase === "work" && s.config.kind === "reps" && s.count > prev.count ? `${s.count}. ` : "";
    return last + coachLine(s);
  }
  if (s.phase === "work" && s.count > prev.count) {
    if (s.config.kind === "hold") {
      const left = s.config.target - s.count;
      return left <= 3 || left % 10 === 0 ? String(left) : null;
    }
    return s.count === Math.ceil(s.config.target / 2) && s.config.target >= 6 ? `${s.count}. ${coachLine(s)}` : String(s.count);
  }
  if ((s.phase === "ready" || s.phase === "rest") && s.left !== prev.left && s.left <= 3) return String(s.left);
  return null;
}
