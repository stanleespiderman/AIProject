"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { EXERCISE_IMAGES } from "@/data/exerciseImages";
import { DIFFICULTY_LABEL } from "@/lib/constants";
import type { Exercise } from "@/lib/types";
import { useVotes } from "@/lib/votes";
import { FeedbackLink } from "./FeedbackLink";
import { HowToDoIt } from "./HowToDoIt";
import { ChevronLeft, Play } from "./icons";
import { MuscleParts } from "./MuscleParts";
import { buttonClasses } from "./ui/Button";
import { VoteButtons } from "./VoteButtons";

/** One exercise in a workout: its name and sets, opening to everything needed to do it properly. */
export function ExerciseGuide({ exercise, isNew = false, action }: { exercise: Exercise; isNew?: boolean; action?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { name, sets, reps, difficulty } = exercise;
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="group flex min-h-16 w-full items-center gap-3 py-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-display text-2xl leading-none font-extrabold text-balance uppercase [overflow-wrap:anywhere] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
            {name}
          </span>
          <span className="mt-1.5 block text-sm text-muted">
            {DIFFICULTY_LABEL[difficulty]}
            {isNew && <span className="font-semibold text-chalk">, new to you</span>}
          </span>
        </span>
        <span className="shrink-0 font-display text-xl leading-none font-semibold tabular-nums">
          {sets} × {reps}
        </span>
        <ChevronLeft width={20} height={20} className={`shrink-0 text-muted transition ${open ? "rotate-90" : "-rotate-90"}`} />
      </button>
      {open && (
        <div className="animate-grow pb-5">
          <GuideBody exercise={exercise} />
          {action && <div className="mt-3">{action}</div>}
        </div>
      )}
    </>
  );
}

function GuideBody({ exercise }: { exercise: Exercise }) {
  const { id, name, formCues, muscleParts, videoUrl } = exercise;
  const { votes, toggle } = useVotes();
  const image = EXERCISE_IMAGES[id];
  return (
    <>
      {image && (
        <div className="relative mb-4 aspect-[3/2] overflow-hidden rounded-md bg-panel">
          <Image
            src={image}
            alt={`${name}: start and end position, working muscles highlighted`}
            fill
            sizes="(max-width: 1023px) 100vw, 672px"
            className="object-cover mix-blend-screen"
          />
        </div>
      )}
      <ul className="space-y-2">
        {formCues.map((cue) => (
          <li key={cue} className="flex gap-3 leading-snug">
            <span className="mt-[0.6em] h-0.5 w-3 shrink-0 bg-tape" aria-hidden="true" />
            {cue}
          </li>
        ))}
      </ul>
      {muscleParts && <MuscleParts parts={muscleParts} />}
      <HowToDoIt exercise={exercise} />
      <div className="mt-3 flex items-center gap-2">
        <a href={videoUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "md", "flex-1")}>
          <Play width={18} height={18} />
          Watch form
        </a>
        <VoteButtons exerciseName={name} vote={votes[id]} onVote={(v) => toggle(id, v)} />
      </div>
      <FeedbackLink
        kind="exercise"
        exercise={id}
        className="mt-1 inline-flex min-h-11 items-center text-sm text-muted underline-offset-4 hover:text-chalk hover:underline"
      >
        Something wrong with this exercise?
      </FeedbackLink>
    </>
  );
}
