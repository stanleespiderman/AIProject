"use client";

import { useEffect, useReducer, useRef, type ReactNode } from "react";
import { STORAGE_KEYS } from "@/lib/constants";
import { coachLine, coachReducer, initCoach, spokenCue, type CoachState, type SetPlan } from "@/lib/setCoach";
import { useStoredState } from "@/lib/storage";
import { Close } from "./icons";
import { Tally, type TallyAnimation } from "./Tally";

interface SetCoachProps {
  name: string;
  sets: number;
  plan: SetPlan;
  rest: number;
  /** Sets already done, to carry on an exercise left halfway. */
  log?: number[];
  /** Called with the reps of every finished set, however the user leaves. */
  onClose: (log: number[]) => void;
  doneLabel?: string;
  /** Shown once every set is done. */
  finished?: ReactNode;
}

const PACES: { value: number; label: string }[] = [
  { value: 2, label: "2s" },
  { value: 3, label: "3s" },
  { value: 4, label: "4s" },
  { value: 5, label: "5s" },
];

/** What Tally does now, where he stands (0 to 1 along the floor) and whether he runs there leftwards. */
function stage({ phase, paused, config, count }: CoachState): { play: TallyAnimation[]; at: number; left?: boolean } {
  const along = config.target > 0 ? count / config.target : 0;
  if (paused) return { play: ["rest"], at: phase === "work" ? along : 0.5 };
  switch (phase) {
    case "setup":
      return { play: ["idle"], at: 0.5 };
    case "ready": // back to the start of the wall
      return { play: ["run", "idle"], at: 0, left: true };
    case "work":
      if (count === 0 || config.kind === "hold") return { play: ["idle"], at: along };
      return { play: ["mark", "run", "idle"], at: along };
    case "rest":
      return { play: ["run", "rest"], at: 0.5, left: along > 0.5 };
    case "done":
      return { play: ["run", "cheer"], at: 0.5, left: along > 0.5 };
  }
}

const main = "min-h-16 w-full shrink-0 rounded-md bg-tape font-display text-2xl font-extrabold tracking-wide text-slate uppercase transition active:scale-[0.98]";
const side = "h-12 flex-1 rounded-md border border-chalk/25 text-sm font-semibold text-chalk transition hover:border-chalk/60 active:scale-[0.98] disabled:opacity-35";

function say(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel(); // a late count is worse than a clipped one
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en";
  u.rate = 1.1;
  window.speechSynthesis.speak(u);
}

/** Keeps the screen on while mounted, where the browser allows it. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let closed = false;
    const acquire = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock?.request("screen");
        if (closed) void next?.release();
        else lock = next ?? null;
      } catch {
        // Low battery or unsupported: the counter still works.
      }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, []);
}

/** Full-screen set: Tally counts at a pace and each rep on the wall, then times the rest. */
export function SetCoach({ name, sets, plan, rest, log, onClose, doneLabel = "Done", finished }: SetCoachProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, send] = useReducer(
    coachReducer,
    { kind: plan.kind, target: plan.target, perSide: plan.perSide, sets, rest, pace: 3, log },
    initCoach,
  );
  const [voice, setVoice] = useStoredState<boolean>(STORAGE_KEYS.coachVoice, true);
  const { config, phase, count, left, paused } = state;
  const hold = config.kind === "hold";
  useWakeLock();

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      window.speechSynthesis?.cancel();
      el?.close();
    };
  }, []);

  const ticking = !paused && phase !== "setup" && phase !== "done";
  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => send({ type: "tick" }), 1000);
    return () => window.clearInterval(id);
  }, [ticking, phase, state.side]);

  const prev = useRef(state);
  useEffect(() => {
    const cue = spokenCue(prev.current, state);
    prev.current = state;
    if (cue && voice) say(cue);
  }, [state, voice]);

  const line = coachLine(state);
  const big = phase === "ready" || phase === "rest" ? left : hold ? config.target - count : count;
  const unit =
    phase === "ready" ? "Get set" : phase === "rest" ? "Rest" : hold ? "seconds left" : `of ${config.target}`;
  const { play, at, left: leftwards } = stage(state);
  const marking = play[0] === "mark";

  return (
    <dialog
      ref={dialog}
      aria-label={`Set coach: ${name}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose(state.log);
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-slate text-chalk backdrop:bg-slate"
    >
      <div className="mx-auto flex h-full max-w-md flex-col overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl leading-none font-extrabold uppercase">{name}</h2>
            <p className="mt-1 text-sm text-chalk/65">
              {phase === "setup" || phase === "done" ? `${config.sets} sets` : `Set ${state.set} of ${config.sets}`}
              {config.perSide && (phase === "ready" || phase === "work") && ` · side ${state.side} of 2`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed={voice}
              onClick={() => {
                if (voice) window.speechSynthesis?.cancel();
                setVoice(!voice);
              }}
              className="h-11 rounded-md border border-chalk/25 px-3 text-sm font-semibold"
            >
              Voice {voice ? "on" : "off"}
            </button>
            <button type="button" onClick={() => onClose(state.log)} aria-label="Leave set" className="grid size-11 place-items-center rounded-md border border-chalk/25">
              <Close width={18} height={18} />
            </button>
          </div>
        </div>

        <div className="relative flex flex-1 flex-col justify-end py-4 [@media(max-height:640px)]:py-2">
          {phase === "setup" ? (
            <Setup state={state} max={plan.max} onChange={(c) => send({ type: "configure", config: c })} />
          ) : phase === "done" ? (
            <div className="text-center">
              <p className="font-display text-6xl leading-none font-extrabold uppercase">All sets done</p>
              <Correct state={state} onCorrect={(by) => send({ type: "correct", by })} />
            </div>
          ) : (
            <div className="text-center">
              <p className="font-display text-[9rem] [@media(max-height:640px)]:text-8xl leading-[0.85] font-extrabold tabular-nums">{big}</p>
              <p className="mt-2 text-lg text-chalk/65">{paused ? "Paused" : unit}</p>
              {phase === "rest" ? (
                <Correct state={state} onCorrect={(by) => send({ type: "correct", by })} />
              ) : (
                !hold && <TallyMarks count={count} />
              )}
            </div>
          )}

          <p className="mt-6 text-center text-lg font-semibold text-balance [@media(max-height:640px)]:mt-3" role="status">
            {line}
          </p>
          <div className="relative mt-8 h-36 [@media(max-height:640px)]:mt-3 border-b-2 [@media(max-height:640px)]:h-24 border-chalk/40">
            <div
              className="absolute -bottom-[11px] -translate-x-1/2 transition-[left] ease-linear [@media(max-height:640px)]:-bottom-2"
              // He marks the wall first, then runs on to the next spot.
              style={{ left: `${16 + at * 68}%`, transitionDuration: "560ms", transitionDelay: marking ? "560ms" : "0ms" }}
            >
              <Tally
                key={paused ? "paused" : `${phase}-${state.set}-${state.side}-${phase === "work" && !hold ? count : ""}`}
                play={play}
                flipFirst={leftwards}
                className="size-48 [@media(max-height:640px)]:size-32"
              />
            </div>
          </div>
          {/* Hands are busy mid-set, so the whole wall is the stop button. */}
          {phase === "work" && (
            <button type="button" aria-label="Stop this set" className="absolute inset-0" onClick={() => send({ type: "skip" })} />
          )}
        </div>
        {phase === "work" && <p className="shrink-0 text-center text-sm text-chalk/65">Tap the wall to stop early</p>}

        {phase === "setup" && (
          <button type="button" className={main} onClick={() => send({ type: "start" })}>
            Start set
          </button>
        )}
        {(phase === "work" || phase === "rest" || phase === "ready") && (
          <div className="mt-3 flex shrink-0 gap-2">
            <button type="button" className={side} onClick={() => send({ type: "togglePause" })}>
              {paused ? "Resume" : "Pause"}
            </button>
            {phase !== "work" && (
              <button type="button" className={side} onClick={() => send({ type: "skip" })}>
                {phase === "rest" ? "Skip rest" : "Go now"}
              </button>
            )}
          </div>
        )}
        {phase === "done" && (
          <>
            {finished}
            <button type="button" className={`${main} mt-3`} onClick={() => onClose(state.log)}>
              {doneLabel}
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}

function Setup({
  state: { config },
  max,
  onChange,
}: {
  state: CoachState;
  max: number;
  onChange: (config: Partial<CoachState["config"]>) => void;
}) {
  const hold = config.kind === "hold";
  const step = hold ? 5 : 1;
  const limit = Math.max(max, config.target) + step * 5;
  const stepper = "grid size-14 place-items-center rounded-md border border-chalk/25 text-2xl font-semibold disabled:opacity-35";
  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Fewer" className={stepper} disabled={config.target <= step} onClick={() => onChange({ target: config.target - step })}>
          −
        </button>
        <p className="text-center" aria-live="polite">
          <span className="block font-display text-7xl leading-none font-extrabold tabular-nums">{config.target}</span>
          <span className="text-chalk/65">
            {hold ? "seconds" : "reps"}
            {config.perSide && " each side"}
          </span>
        </p>
        <button type="button" aria-label="More" className={stepper} disabled={config.target >= limit} onClick={() => onChange({ target: config.target + step })}>
          +
        </button>
      </div>
      {!hold && (
        <fieldset className="mt-6">
          <legend className="mb-2 text-sm text-chalk/65">Time per rep. Tally sets the pace, you match it.</legend>
          <div className="grid grid-cols-4 gap-2">
            {PACES.map((p) => (
              <button
                key={p.label}
                type="button"
                aria-pressed={config.pace === p.value}
                onClick={() => onChange({ pace: p.value })}
                className={`h-12 rounded-md border text-sm font-semibold ${config.pace === p.value ? "border-chalk bg-chalk text-slate" : "border-chalk/25"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

/** Fix the last set's number while resting. Ignoring it keeps Tally's count. */
function Correct({ state, onCorrect }: { state: CoachState; onCorrect: (by: number) => void }) {
  const last = state.log.at(-1) ?? 0;
  const btn = "grid size-12 place-items-center rounded-md border border-chalk/25 text-xl font-semibold disabled:opacity-35";
  return (
    <div className="mt-4 flex items-center justify-center gap-4">
      <button type="button" aria-label="One less" className={btn} disabled={last === 0} onClick={() => onCorrect(-1)}>
        −
      </button>
      <p className="min-w-28" aria-live="polite">
        <span className="block font-display text-3xl leading-none font-extrabold tabular-nums">
          {last} {state.config.kind === "hold" ? "sec" : last === 1 ? "rep" : "reps"}
        </span>
        <span className="text-sm text-chalk/65">Last set. Right?</span>
      </p>
      <button type="button" aria-label="One more" className={btn} onClick={() => onCorrect(1)}>
        +
      </button>
    </div>
  );
}

/** Chalk marks in fives, the last one struck across. */
export function TallyMarks({ count }: { count: number }) {
  const groups = Array.from({ length: Math.ceil(count / 5) }, (_, g) => Math.min(5, count - g * 5));
  return (
    <div className="mt-5 flex min-h-12 flex-wrap justify-center gap-x-4 gap-y-2" aria-hidden="true">
      {groups.map((n, g) => (
        <svg key={g} viewBox="0 0 52 44" className="h-11 w-auto" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
          {[0, 1, 2, 3].slice(0, n).map((i) => (
            <path key={i} d={`M${9 + i * 11} ${5 + (i % 2) * 2} L${7 + i * 11} ${39 - (i % 3)}`} />
          ))}
          {n === 5 && <path d="M2 33 L50 10" className="text-tape" stroke="currentColor" />}
        </svg>
      ))}
    </div>
  );
}
