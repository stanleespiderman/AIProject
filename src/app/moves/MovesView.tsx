"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { BottomBar } from "@/components/BottomBar";
import { ArrowRight } from "@/components/icons";
import { MoveButtons } from "@/components/MoveButtons";
import { StepHeader } from "@/components/StepHeader";
import { ButtonLink } from "@/components/ui/Button";
import { DifficultyDots } from "@/components/ui/DifficultyDots";
import { EXERCISES } from "@/data/exercises";
import { countMoves, countMovesByMuscle, useMoves } from "@/lib/moves";
import { parseMuscle, safeResultsPath } from "@/lib/params";
import type { MuscleGroup } from "@/lib/types";

export function MovesView() {
  const params = useSearchParams();
  const back = safeResultsPath(params.get("from"));
  const [muscle, setMuscle] = useState<MuscleGroup>(parseMuscle(params.get("m")) ?? "chest");
  const { moves, toggle } = useMoves();

  const { known, learned, total } = countMoves(EXERCISES, moves);
  const byMuscle = countMovesByMuscle(EXERCISES, moves);
  const list = EXERCISES.filter((ex) => ex.primaryMuscle === muscle);

  return (
    <>
      <StepHeader
        backHref={back ?? "/"}
        title="Your moves"
        subtitle="Mark what you already knew and what you've learned. Everything else gets shown to you first."
      />

      <dl className="grid grid-cols-3 gap-2" aria-live="polite">
        <Stat label="Knew" value={known} />
        <Stat label="Learned" value={learned} highlight />
        <Stat label="Still new" value={total - known - learned} />
      </dl>

      <h2 className="mt-8 font-display text-xl font-extrabold tracking-wide uppercase">By muscle</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {byMuscle.map((m) => {
          const active = m.id === muscle;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => setMuscle(m.id)}
              className={`rounded-2xl border bg-panel p-3 text-left transition active:scale-[0.97] ${active ? "border-volt" : "border-line hover:border-muted"}`}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold">{m.label}</span>
                <span className="text-xs text-muted">
                  {m.counts.known + m.counts.learned}/{m.counts.total}
                </span>
              </span>
              <span className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                <span className="bg-muted" style={{ width: `${(m.counts.known / m.counts.total) * 100}%` }} />
                <span className="bg-volt" style={{ width: `${(m.counts.learned / m.counts.total) * 100}%` }} />
              </span>
            </button>
          );
        })}
      </div>

      <ul className="mt-6 space-y-2">
        {list.map((ex) => (
          <li key={ex.id} className="rounded-2xl border border-line bg-panel p-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <div className="mb-3 sm:mb-0">
              <DifficultyDots level={ex.difficulty} />
              <p className="mt-1.5 leading-snug font-semibold">{ex.name}</p>
            </div>
            <MoveButtons exerciseName={ex.name} status={moves[ex.id]} onMark={(s) => toggle(ex.id, s)} />
          </li>
        ))}
      </ul>

      <BottomBar>
        <ButtonLink href={back ?? "/equipment"}>
          Find new moves <ArrowRight />
        </ButtonLink>
      </BottomBar>
    </>
  );
}

function Stat({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className={`flex flex-col-reverse rounded-2xl border p-3 ${highlight ? "border-volt/40 bg-volt/10" : "border-line bg-panel"}`}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`font-display text-4xl leading-none font-extrabold ${highlight ? "text-volt" : ""}`}>{value}</dd>
    </div>
  );
}
