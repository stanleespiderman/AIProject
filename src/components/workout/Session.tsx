"use client";

import { useState, type CSSProperties } from "react";
import { ExerciseGuide } from "@/components/ExerciseGuide";
import { MoveButtons } from "@/components/MoveButtons";
import { SetCoach } from "@/components/SetCoach";
import { Tally } from "@/components/Tally";
import { EXERCISES } from "@/data/exercises";
import { useMoves } from "@/lib/moves";
import { parsePlan, parseRest } from "@/lib/setCoach";
import type { Exercise } from "@/lib/types";
import { bricks, isOver, type WorkoutItem } from "@/lib/workout";
import { bar, primary, quiet } from "./ui";

const HITS = 3;
const byId = new Map(EXERCISES.map((ex) => [ex.id, ex]));

type Row = WorkoutItem & { ex: Exercise };

export function Session({ items, onChange }: { items: WorkoutItem[]; onChange: (items: WorkoutItem[] | null) => void }) {
  const { moves, toggle } = useMoves();
  const [openId, setOpenId] = useState<string | null>(null);
  const [hits, setHits] = useState(0);
  const [quitting, setQuitting] = useState(false);

  // An id could leave the library between visits; the rest of the workout still stands.
  const rows = items.flatMap((it): Row[] => {
    const ex = byId.get(it.id);
    return ex ? [{ ...it, ex }] : [];
  });
  const update = (id: string, change: Partial<WorkoutItem>) => onChange(items.map((it) => (it.id === id ? { ...it, ...change } : it)));

  const leave = () => {
    onChange(null);
    window.scrollTo(0, 0);
  };

  const next = rows.find((r) => !isOver(r, r.ex.sets));
  const laid = rows.reduce((n, r) => n + bricks(r), 0);
  const worked = rows.filter((r) => bricks(r) > 0).length;
  const total = rows.reduce((n, r) => n + r.ex.sets, 0);
  const open = rows.find((r) => r.id === openId);
  const plan = open && parsePlan(open.ex.reps);
  const broken = hits >= HITS;

  if (!next && laid === 0) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-6 text-center">
        <p className="text-lg">No bricks today. That&apos;s fine. Come back when you&apos;re ready.</p>
        <button type="button" className={primary} onClick={leave}>
          Leave
        </button>
      </div>
    );
  }

  return (
    <>
      <header className="pt-6 pb-4">
        <h1 className="font-display text-5xl leading-[0.9] font-extrabold uppercase">
          {broken ? "You're done" : next ? "Build the wall" : "Break it down"}
        </h1>
        <p className="mt-2 text-chalk/65" role="status">
          {broken
            ? `${laid} ${laid === 1 ? "set" : "sets"} across ${worked} ${worked === 1 ? "exercise" : "exercises"}. Go home.`
            : next
              ? `${laid} of ${total} bricks laid`
              : hits === 0
                ? "Every brick is a set you did. Hit it."
                : `${HITS - hits} more`}
        </p>
      </header>

      <Wall rows={rows} hits={hits} broken={broken} />

      {next && (
        <section aria-label="How to do the next exercise" className="mt-6 border-b border-chalk/15">
          <div className="flex items-center justify-between">
            <h2 className="text-sm text-chalk/65">Up next</h2>
            <button type="button" className={quiet} aria-label={`Skip ${next.ex.name}`} onClick={() => update(next.id, { skipped: true })}>
              Skip
            </button>
          </div>
          <ExerciseGuide key={next.id} exercise={next.ex} />
        </section>
      )}

      {next && (
        <ol className="divide-y divide-chalk/15 border-b border-chalk/15">
          {rows.filter((r) => r.id !== next.id).map((r) => {
            const over = isOver(r, r.ex.sets);
            return (
              <li key={r.id} className={`flex min-h-14 items-center justify-between gap-3 py-2 ${over ? "text-chalk/50" : ""}`}>
                <div>
                  <p className={`leading-snug font-semibold ${over && !r.skipped ? "line-through" : ""}`}>{r.ex.name}</p>
                  <p className="text-sm text-chalk/65">
                    {r.skipped ? "Skipped" : r.log.length > 0 ? `${r.log.join(", ")} ${parsePlan(r.ex.reps)?.kind === "hold" ? "sec" : "reps"}` : `${r.ex.sets} × ${r.ex.reps}`}
                  </p>
                </div>
                {!over && (
                  <span className="flex shrink-0 gap-2">
                    <button type="button" className={quiet} aria-label={`Do ${r.ex.name} now`} onClick={() => setOpenId(r.id)}>
                      Do now
                    </button>
                    <button type="button" className={quiet} aria-label={`Skip ${r.ex.name}`} onClick={() => update(r.id, { skipped: true })}>
                      Skip
                    </button>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {next && (
        <div className="py-4 text-center text-sm">
          {quitting ? (
            <span className="flex items-center justify-center gap-2">
              <button
                type="button"
                className={quiet}
                onClick={() => onChange(items.map((it) => (rows.some((r) => r.id === it.id && isOver(r, r.ex.sets)) ? it : { ...it, skipped: true })))}
              >
                Yes, finish here
              </button>
              <button type="button" className={quiet} onClick={() => setQuitting(false)}>
                Keep going
              </button>
            </span>
          ) : (
            <button type="button" className="min-h-11 px-3 text-chalk/65 underline underline-offset-4" onClick={() => setQuitting(true)}>
              Finish early
            </button>
          )}
        </div>
      )}

      <div className={bar}>
        {next ? (
          <button type="button" className={`${primary} flex-col py-2 leading-none`} onClick={() => setOpenId(next.id)}>
            <span className="text-sm font-semibold tracking-normal normal-case">{next.log.length > 0 ? "Carry on with" : "Start"}</span>
            <span className="mt-1">{next.ex.name}</span>
          </button>
        ) : (
          <>
            <Tally key={hits} play={hits === 0 ? ["idle"] : broken ? ["smash", "cheer"] : ["smash", "idle"]} className="mx-auto size-44" />
            {broken ? (
              <button type="button" className={primary} onClick={leave}>
                Leave the gym
              </button>
            ) : (
              <button type="button" className={primary} onClick={() => setHits(hits + 1)}>
                Hit the wall
              </button>
            )}
          </>
        )}
      </div>

      {open && plan && (
        <SetCoach
          key={open.id}
          name={open.ex.name}
          sets={open.ex.sets}
          plan={plan}
          rest={parseRest(open.ex.rest)}
          log={open.log}
          doneLabel="Back to the wall"
          onClose={(log) => {
            update(open.id, { log });
            setOpenId(null);
          }}
          finished={
            !moves[open.id] && (
              <div>
                <p className="mb-2 text-center text-sm text-chalk/65">Did you know this one before WhatNxt?</p>
                <MoveButtons exerciseName={open.ex.name} status={moves[open.id]} onMark={(s) => toggle(open.id, s)} />
              </div>
            )
          }
        />
      )}
    </>
  );
}

/** One row per exercise, first at the bottom. A finished set turns its outline into a brick with the reps on it. */
function Wall({ rows, hits, broken }: { rows: Row[]; hits: number; broken: boolean }) {
  return (
    <div className={broken ? "pointer-events-none" : ""} aria-hidden="true">
      <div key={hits} className={`relative flex flex-col-reverse gap-1 border-b-2 border-chalk/40 pb-1 ${hits > 0 && !broken ? "animate-shake" : ""}`}>
        {rows.map((r, row) => (
          <div key={r.id} className={`flex gap-1 ${row % 2 ? "pl-5" : "pr-5"}`}>
            {Array.from({ length: r.ex.sets }, (_, i) => {
              const reps = r.log[i] ?? 0;
              // Fixed per brick, so the fall looks scattered but never changes between renders.
              const scatter = ((row * 7 + i * 13) % 11) - 5;
              const fall = { "--dx": `${scatter * 14}px`, "--spin": `${scatter * 24}deg`, animationDelay: `${280 + ((row + i * 2) % 5) * 60}ms` } as CSSProperties;
              return (
                <span
                  key={i}
                  style={broken ? fall : undefined}
                  className={`grid h-9 flex-1 place-items-center rounded-[3px] font-display text-lg font-extrabold ${
                    reps > 0 ? "bg-chalk text-slate" : "border border-dashed border-chalk/30"
                  } ${broken ? "animate-tumble" : reps > 0 && hits === 0 ? "animate-lay" : ""}`}
                >
                  {reps > 0 && reps}
                </span>
              );
            })}
          </div>
        ))}
        {hits > 0 && !broken && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full animate-crack text-slate" fill="none" stroke="currentColor" strokeWidth="6">
            <path vectorEffect="non-scaling-stroke" d="M48 45 L36 30 L40 14 L28 0 M48 45 L62 34 L60 18 L72 2 M48 45 L40 64 L46 80 L36 100" />
            {hits > 1 && <path vectorEffect="non-scaling-stroke" d="M36 30 L18 36 L0 26 M62 34 L80 42 L100 32 M48 45 L66 62 L62 82 L76 100 M40 64 L20 70 L6 92" />}
          </svg>
        )}
      </div>
    </div>
  );
}
