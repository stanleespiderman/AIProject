"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AccountLink } from "@/components/AccountLink";
import { ExerciseGuide } from "@/components/ExerciseGuide";
import { InstallBanner } from "@/components/InstallBanner";
import { ChevronLeft } from "@/components/icons";
import { Tally } from "@/components/Tally";
import { EXERCISES } from "@/data/exercises";
import { EQUIPMENT, EQUIPMENT_IDS, STORAGE_KEYS } from "@/lib/constants";
import { useMoves } from "@/lib/moves";
import { useStoredState } from "@/lib/storage";
import { pushEquipment } from "@/lib/sync";
import type { EquipmentId, Exercise } from "@/lib/types";
import { useVotes } from "@/lib/votes";
import { buildWorkout, canTrain, estimateMinutes, MAX_TARGETS, SIZES, swapItem, TARGETS, type Target, type WorkoutItem } from "@/lib/workout";
import { BodyMap, targetLabel } from "./BodyMap";
import { bar, primary, quiet } from "./ui";

const NONE: EquipmentId[] = [];
const PLAN_HASH = "#plan";
const byId = new Map(EXERCISES.map((ex) => [ex.id, ex]));
const list = (words: string[]) => words.join(", ").replace(/, ([^,]*)$/, " and $1");

export function Planner({ onStart }: { onStart: (items: WorkoutItem[]) => void }) {
  const [saved, setEquipment] = useStoredState<EquipmentId[]>(STORAGE_KEYS.equipment, NONE);
  // Nothing picked means a full gym, so the first workout is only two taps away.
  const equipment = saved.length > 0 ? saved : EQUIPMENT_IDS;
  const { moves } = useMoves();
  const { votes } = useVotes();
  const [targets, setTargets] = useState<Target[]>([]);
  const [size, setSize] = useState<number>(6);
  const [plan, setPlan] = useState<WorkoutItem[] | null>(null);
  const options = { all: EXERCISES, equipment, moves, votes };

  // The plan gets its own history entry, so the phone's back button returns to the muscles.
  useEffect(() => {
    const back = () => setPlan(null);
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  const possible = (id: Target) => canTrain(options, id);
  const chosen = targets.filter(possible);
  const blocked = (id: Target) => !possible(id) || (chosen.length >= MAX_TARGETS && !chosen.includes(id));
  const toggleTarget = (id: Target) =>
    setTargets(chosen.includes(id) ? chosen.filter((t) => t !== id) : [...chosen, id].slice(0, MAX_TARGETS));
  const toggleKit = (id: EquipmentId) => {
    const next = EQUIPMENT_IDS.filter((e) => (e === id ? !equipment.includes(e) : equipment.includes(e)));
    setEquipment(next);
    void pushEquipment(next).catch(() => {});
  };
  const build = () => {
    setPlan(buildWorkout({ ...options, targets: chosen, size }));
    window.history.pushState(null, "", PLAN_HASH);
    window.scrollTo(0, 0);
  };

  if (plan) {
    return (
      <Plan
        plan={plan}
        short={plan.length < size}
        onSwap={(i) => {
          const next = swapItem(options, plan, i);
          if (next) setPlan(plan.map((it, j) => (j === i ? next : it)));
        }}
        onBack={() => window.history.back()}
        onStart={() => {
          window.history.replaceState(null, "", "/");
          onStart(plan);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  const impossible = TARGETS.filter((t) => !possible(t.id)).map((t) => t.label.toLowerCase());
  const fullGym = equipment.length === EQUIPMENT_IDS.length;
  const kit = fullGym ? "Full gym" : EQUIPMENT.filter((e) => equipment.includes(e.id)).map((e) => e.label).join(", ");
  return (
    <>
      <div className="flex min-h-11 items-center justify-between pt-3">
        <span className="font-display text-2xl font-extrabold tracking-wide uppercase">
          What<span className="text-tape">Nxt</span>
        </span>
        <nav className="flex items-center gap-3">
          <Link href="/moves" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold underline-offset-4 hover:underline">
            Your moves
          </Link>
          <AccountLink />
        </nav>
      </div>

      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-2 lg:content-center lg:items-center lg:gap-x-16">
        <h1 className="mt-3 font-display text-[clamp(2.4rem,12.5vw,3.5rem)] leading-[0.9] font-extrabold uppercase lg:col-start-2 lg:mt-0 lg:mb-6 lg:self-end lg:text-7xl">
          What are we training?
        </h1>
        <BodyMap
          chosen={chosen}
          blocked={blocked}
          onToggle={toggleTarget}
          className="mx-auto my-3 h-[clamp(11rem,35dvh,20rem)] w-full lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:my-0 lg:h-[34rem]"
        />
        <div className="flex flex-1 flex-col lg:col-start-2 lg:self-start">
          <fieldset>
            <legend className="sr-only">Muscles, up to {MAX_TARGETS}</legend>
            <div className="grid grid-cols-4 gap-1.5">
              {TARGETS.map((t) => (
                <Toggle
                  key={t.id}
                  on={chosen.includes(t.id)}
                  disabled={blocked(t.id)}
                  onClick={() => toggleTarget(t.id)}
                  className="px-0 font-display text-lg leading-none"
                >
                  {t.label}
                </Toggle>
              ))}
            </div>
          </fieldset>
          {impossible.length > 0 && <p className="mt-2 text-sm text-muted">Nothing for {list(impossible)} with this kit.</p>}

          <details className="group mt-3 border-y border-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-sm [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 truncate">
                {kit}, {size} exercises
              </span>
              <span className="shrink-0 font-semibold underline underline-offset-4">
                <span className="group-open:hidden">Change</span>
                <span className="hidden group-open:inline">Done</span>
              </span>
            </summary>
            <div className="space-y-5 pt-1 pb-5">
              <Group label="What you can use">
                {EQUIPMENT.map((e) => (
                  <Toggle key={e.id} on={equipment.includes(e.id)} onClick={() => toggleKit(e.id)} className="px-3.5">
                    {e.label}
                  </Toggle>
                ))}
              </Group>
              <Group label="How many exercises">
                {SIZES.map((n) => (
                  <Toggle key={n} on={size === n} onClick={() => setSize(n)} className="min-w-14">
                    {n}
                  </Toggle>
                ))}
              </Group>
            </div>
          </details>
          <InstallBanner className="mt-4" />

          <div className={`${bar} lg:static lg:mx-0 lg:mt-3 lg:px-0`}>
            <button type="button" className={primary} disabled={chosen.length === 0} onClick={build}>
              {chosen.length === 0 ? `Pick up to ${MAX_TARGETS}` : "Make my workout"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

interface PlanProps {
  plan: WorkoutItem[];
  /** The kit couldn't fill the length they asked for. */
  short: boolean;
  onSwap: (index: number) => void;
  onBack: () => void;
  onStart: () => void;
}

function Plan({ plan, short, onSwap, onBack, onStart }: PlanProps) {
  const { moves } = useMoves();
  const personal = Object.keys(moves).length > 0;
  const rows = plan.flatMap((it, index) => {
    const ex = byId.get(it.id);
    return ex ? [{ ...it, ex, index }] : [];
  });
  const exercises: Exercise[] = rows.map((r) => r.ex);
  const targets = [...new Set(plan.map((it) => it.target))];

  return (
    <div className="mx-auto flex w-full flex-1 flex-col lg:max-w-2xl">
      <header className="flex items-end justify-between gap-2 border-b-2 border-chalk/40 pt-3">
        <div className="min-w-0 pb-4">
          <button type="button" aria-label="Back to muscles" onClick={onBack} className="-ml-3 grid size-12 place-items-center text-muted transition hover:text-chalk active:scale-90">
            <ChevronLeft />
          </button>
          <h1 className="font-display text-5xl leading-[0.9] font-extrabold text-balance uppercase">{list(targets.map(targetLabel))}</h1>
          <p className="mt-2 text-chalk/80">
            {rows.length} exercises, {exercises.reduce((n, ex) => n + ex.sets, 0)} sets, about {estimateMinutes(exercises)} minutes
          </p>
        </div>
        <Tally play={["run", "idle"]} runLeft className="-mr-4 -mb-[0.5rem] size-32 shrink-0" />
      </header>
      {short && <p className="mt-4 text-sm text-muted">That&apos;s everything that fits your kit. Add equipment for more.</p>}

      {targets.map((target) => (
        <section key={target} className="mt-6">
          <h2 className="font-display text-xl font-extrabold text-muted uppercase">{targetLabel(target)}</h2>
          <ul className="mt-1 divide-y divide-line border-y border-line">
            {rows
              .filter((r) => r.target === target)
              .map((r) => (
                <li key={r.id}>
                  <ExerciseGuide
                    exercise={r.ex}
                    isNew={personal && !moves[r.id]}
                    action={
                      <button type="button" className={`${quiet} w-full`} onClick={() => onSwap(r.index)}>
                        Swap for another {targetLabel(target).toLowerCase()} exercise
                      </button>
                    }
                  />
                </li>
              ))}
          </ul>
        </section>
      ))}
      <p className="mt-4 mb-6 text-sm text-muted">Biggest lifts come first for each muscle, while you&apos;re fresh. Tap one to see how it&apos;s done or swap it.</p>

      <div className={bar}>
        <button type="button" className={primary} onClick={onStart}>
          Start workout
        </button>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-muted">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Toggle({ on, className = "", ...props }: { on: boolean; disabled?: boolean; className?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`h-12 rounded-md border font-semibold transition active:scale-[0.97] disabled:opacity-35 ${on ? "border-chalk bg-chalk text-slate" : "border-chalk/25 hover:border-chalk/60"} ${className}`}
      {...props}
    />
  );
}
