"use client";

import { useEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode } from "react";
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

/** A spot on the wall: that many gaps between marks plus that many Tally widths from the left. */
type Spot = [gaps: number, widths: number];
const RUN_UP: Spot = [0, -0.12]; // so his tip starts left of the first mark
const LAND: Spot = [3, 0.1]; // his tip has just passed the fourth
const MIDDLE: Spot = [1.5, 0];
const css = ([gaps, widths]: Spot) => `calc(var(--g) * ${gaps} + var(--s) * ${widths})`;
/** Where he waits after `count` reps. The fifth of every five starts from the run-up. */
const spotAfter = (count: number): Spot => (count % 5 === 4 ? RUN_UP : [count % 5, 0]);

/** What Tally does, from where to where, and how many reps of the current five are on the wall. */
function stage({ phase, config, count, side, sideOne }: CoachState): { play: TallyAnimation[]; from: Spot; to: Spot; marks: number } {
  if (phase === "setup") return { play: ["idle"], from: MIDDLE, to: MIDDLE, marks: 0 };
  if (config.kind === "hold") {
    const along: Spot = [(3 * count) / config.target, 0];
    if (phase === "work") return { play: ["idle"], from: along, to: along, marks: 0 };
    if (phase === "ready") return { play: ["run", "idle"], from: MIDDLE, to: [0, 0], marks: 0 };
    return { play: ["run", phase === "rest" ? "rest" : "cheer"], from: along, to: MIDDLE, marks: 0 };
  }
  // Between sets (or sides) the last count stays up, and reaching the target still earns its mark.
  const reps = phase === "ready" ? (side === 2 ? sideOne : 0) : count;
  const marks = reps === 0 ? 0 : ((reps - 1) % 5) + 1;
  const drawing = reps > 0 && (phase === "work" || reps >= config.target);
  const to = phase === "work" ? spotAfter(count) : phase === "ready" ? spotAfter(0) : MIDDLE;
  const then: TallyAnimation = phase === "rest" ? "rest" : phase === "done" ? "cheer" : "idle";
  if (phase === "work" && !drawing) return { play: ["idle"], from: to, to, marks };
  if (!drawing) return { play: ["run", then], from: phase === "ready" ? MIDDLE : spotAfter(reps), to, marks };
  if (marks === 5) return { play: ["strike", "run", then], from: RUN_UP, to, marks };
  return { play: ["mark", "run", then], from: spotAfter(reps - 1), to, marks };
}

/** The stretch of wall Tally works on: up to five marks, and him. */
function Stage({ state, settled }: { state: CoachState; settled: boolean }) {
  const { play, from, to, marks } = stage(state);
  // Paused, or just resumed: he doesn't draw the last mark again.
  const now: TallyAnimation[] = state.paused ? ["rest"] : settled ? play.slice(-1) : play;
  const drawing = now[0] === "mark" || now[0] === "strike";
  const gliding = now[0] === "strike";
  const start = gliding ? LAND : from;
  const rough = ([gaps, widths]: Spot) => gaps * 0.3 + widths;
  const vars = { "--from": css(from), "--land": css(LAND), "--to": css(to) } as CSSProperties;
  const working = state.phase === "work" && state.config.kind === "reps";
  return (
    <div className="[container-type:inline-size] [--s:12rem] [@media(max-height:640px)]:[--s:8rem]">
      <div className="relative mt-8 h-36 border-b-2 border-chalk/40 [--g:calc((100cqw-var(--s))/3)] [@media(max-height:640px)]:mt-3 [@media(max-height:640px)]:h-24" data-marks={marks}>
        {[0, 1, 2, 3].slice(0, marks).map((i) => (
          <span
            key={i}
            className="absolute w-[calc(var(--s)*0.032)] rotate-3 rounded-full bg-chalk"
            style={{
              left: `calc(var(--g) * ${i} + var(--s) * 0.827)`,
              bottom: "calc(var(--s) * 0.19)",
              height: "calc(var(--s) * 0.52)",
              // His sprite draws this one; the wall keeps it once he lets go.
              animation: drawing && i === marks - 1 ? "crack 0.01s 0.54s both" : undefined,
            }}
          />
        ))}
        {marks === 5 && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute overflow-visible"
            style={{
              left: "calc(var(--s) * 0.735)",
              width: "calc(var(--g) * 3 + var(--s) * 0.22)",
              bottom: "calc(var(--s) * 0.26)",
              height: "calc(var(--s) * 0.38)",
              animation: gliding ? "tally-line 0.5s 0.25s linear both" : undefined,
            }}
          >
            <path d="M0 100L100 0" className="stroke-chalk [stroke-width:calc(var(--s)*0.032)]" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        <div
          className="absolute left-0 bottom-[calc(var(--s)*-0.057)]"
          style={{
            ...vars,
            transform: "translate(var(--to), 0)",
            transition: gliding ? "none" : `transform 560ms linear ${drawing ? 720 : 0}ms`,
            animation: gliding ? "tally-glide 1560ms linear" : undefined,
          }}
        >
          <Tally
            key={`${state.paused}-${settled}-${state.phase}-${state.set}-${state.side}-${working ? state.count : ""}`}
            play={now}
            runLeft={rough(to) < rough(start)}
            className="size-(--s)"
          />
        </div>
      </div>
    </div>
  );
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
  const [resumed, setResumed] = useState("");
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
  const moment = `${phase}-${state.set}-${state.side}-${count}`;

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
          <Stage state={state} settled={resumed === moment} />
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
            <button type="button" className={side} onClick={() => {
                setResumed(moment);
                send({ type: "togglePause" });
              }}>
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
export function TallyMarks({ count, className = "mt-5 flex min-h-12 flex-wrap justify-center gap-x-4 gap-y-2" }: { count: number; className?: string }) {
  const groups = Array.from({ length: Math.ceil(count / 5) }, (_, g) => Math.min(5, count - g * 5));
  return (
    <div className={className} aria-hidden="true">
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
