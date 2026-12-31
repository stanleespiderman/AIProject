"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "@/components/icons";
import { StepHeader } from "@/components/StepHeader";
import { ButtonLink } from "@/components/ui/Button";
import { EXERCISES } from "@/data/exercises";
import { MUSCLES } from "@/lib/constants";
import { levelHref, parseEquipment } from "@/lib/params";
import { isCompound, usesAvailableEquipment } from "@/lib/recommend";
import type { MuscleGroup } from "@/lib/types";

export function MusclePicker() {
  const equipment = parseEquipment(useSearchParams().get("eq"));

  if (equipment.length === 0) {
    return (
      <>
        <StepHeader backHref="/equipment" step="Step 2 / 3" title="Hold up" />
        <p className="text-muted">Pick your equipment first so we know what you can do.</p>
        <ButtonLink href="/equipment" className="mt-6">
          Pick equipment <ArrowRight />
        </ButtonLink>
      </>
    );
  }

  const available = EXERCISES.filter((ex) => usesAvailableEquipment(ex, equipment));
  const countFor = (m: MuscleGroup) =>
    available.filter(
      (ex) =>
        ex.primaryMuscle === m ||
        (m === "fullBody" ? isCompound(ex) : ex.secondaryMuscles.includes(m)),
    ).length;

  return (
    <>
      <StepHeader
        backHref="/equipment"
        step="Step 2 / 3"
        title="Hit what?"
        subtitle="Pick one. We'll do the rest."
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {MUSCLES.map((m) => {
          const count = countFor(m.id);
          const disabled = count === 0;
          return (
            <Link
              key={m.id}
              href={levelHref(equipment, m.id)}
              aria-disabled={disabled}
              tabIndex={disabled ? -1 : undefined}
              className={`group flex min-h-28 flex-col justify-between rounded-md border border-line bg-panel p-4 transition active:scale-[0.97] ${
                disabled ? "pointer-events-none opacity-35" : "hover:border-chalk/60 active:border-chalk active:bg-chalk active:text-slate"
              }`}
            >
              <span className="font-display text-3xl leading-none font-extrabold uppercase">{m.label}</span>
              <span className="flex items-center justify-between text-sm text-muted group-active:text-slate">
                {disabled ? "No moves" : `${count} moves`}
                {!disabled && <ArrowRight width={18} height={18} className="text-tape group-active:text-slate" />}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="h-8" />
    </>
  );
}
