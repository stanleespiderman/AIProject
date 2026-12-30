import Image from "next/image";
import { useState } from "react";
import { EXERCISE_IMAGES } from "@/data/exerciseImages";
import { MUSCLE_LABEL } from "@/lib/constants";
import { parsePlan, parseRest } from "@/lib/setCoach";
import type { Exercise, MoveStatus, Vote } from "@/lib/types";
import { FeedbackLink } from "./FeedbackLink";
import { HowToDoIt } from "./HowToDoIt";
import { Close, Play } from "./icons";
import { MoveButtons } from "./MoveButtons";
import { MuscleParts } from "./MuscleParts";
import { SetCoach } from "./SetCoach";
import { Tally } from "./Tally";
import { buttonClasses } from "./ui/Button";
import { DifficultyDots } from "./ui/DifficultyDots";
import { VoteButtons } from "./VoteButtons";

interface ExerciseTileProps {
  exercise: Exercise;
  open: boolean;
  onToggle: () => void;
  vote: Vote | undefined;
  onVote: (vote: Vote) => void;
  move: MoveStatus | undefined;
  onMark: (status: MoveStatus) => void;
  /** Tag unmarked exercises as "New". Off until the user has marked something. */
  showNew: boolean;
  /** Stagger for the entrance animation. */
  index: number;
}

/**
 * One exercise. Closed it is a small tile: difficulty dots, name, muscle groups.
 * Open it takes the full row and shows the image (when there is one), form cues,
 * the exact muscle parts, sets x reps, the how-to and the actions.
 */
export function ExerciseTile({ exercise, open, onToggle, vote, onVote, move, onMark, showNew, index }: ExerciseTileProps) {
  const { id, name, difficulty, primaryMuscle, secondaryMuscles, sets, reps, formCues, muscleParts, videoUrl } = exercise;
  const image = EXERCISE_IMAGES[id];
  const plan = parsePlan(reps);
  const [coaching, setCoaching] = useState(false);

  return (
    <article
      className={`relative min-w-0 overflow-hidden rounded-3xl border bg-panel ${
        open ? "col-span-full animate-grow border-volt" : "animate-rise border-line"
      }`}
      style={open ? undefined : { animationDelay: `${index * 40}ms` }}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={`flex w-full flex-col gap-2 p-3 text-left ${open ? "pr-14 pb-2.5" : "min-h-28 active:bg-panel-2"}`}
      >
        <span className="flex min-h-4 items-center justify-between gap-2">
          <DifficultyDots level={difficulty} className={open ? "[&>i]:size-[7px]" : ""} />
          <MoveTag move={move} showNew={showNew} />
        </span>
        <span className={`font-display leading-none font-extrabold text-balance uppercase [overflow-wrap:anywhere] ${open ? "text-3xl" : "text-xl"}`}>
          {name}
        </span>
        <span className={`flex flex-wrap gap-1 ${open ? "" : "mt-auto"}`}>
          <span className="rounded-full border border-volt/40 bg-volt/10 px-2 py-0.5 text-[10.5px] font-semibold text-volt">
            {MUSCLE_LABEL[primaryMuscle]}
          </span>
          {secondaryMuscles.map((m) => (
            <span key={m} className="rounded-full border border-line px-2 py-0.5 text-[10.5px] font-semibold text-muted">
              {MUSCLE_LABEL[m]}
            </span>
          ))}
        </span>
      </button>

      {open && (
        <>
          <button
            type="button"
            onClick={onToggle}
            aria-label={`Close ${name}`}
            className="absolute top-2 right-2 grid size-8 place-items-center rounded-full border border-line bg-panel-2 text-muted transition hover:text-fg active:scale-90"
          >
            <Close width={14} height={14} strokeWidth={3} />
          </button>

          <div className="px-3 pb-4 lg:grid lg:grid-cols-2 lg:gap-8">
            <div>
              {image && (
                <div className="relative mb-2.5 aspect-[3/2] overflow-hidden rounded-2xl border border-line bg-black">
                  <Image
                    src={image}
                    alt={`${name}: start and end position, working muscles highlighted`}
                    fill
                    sizes="(max-width: 1023px) 100vw, 480px"
                    className="object-cover"
                  />
                </div>
              )}

              <ul className="space-y-2">
                {formCues.map((cue) => (
                  <li key={cue} className="flex gap-3 text-[15px] leading-snug">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-volt" aria-hidden="true" />
                    {cue}
                  </li>
                ))}
              </ul>

              {muscleParts && <MuscleParts parts={muscleParts} />}
            </div>

            <div>
              <div className="mt-3 flex items-baseline gap-2 rounded-2xl bg-panel-2 px-4 py-2 lg:mt-0">
                <span className="font-display text-3xl font-extrabold text-volt">{sets}</span>
                <span className="font-display text-xl font-semibold text-muted">×</span>
                <span className="font-display text-3xl font-extrabold text-volt">{reps}</span>
                <span className="ml-auto text-[10px] tracking-wider text-muted uppercase">sets × reps</span>
              </div>

              {plan && (
                <button
                  type="button"
                  onClick={() => setCoaching(true)}
                  className="mt-2.5 flex w-full items-center gap-3 rounded-2xl bg-chalk px-4 py-2 text-left text-slate transition active:scale-[0.98]"
                >
                  <span className="rounded-lg bg-slate p-1">
                    <Tally mood="ready" className="h-12 w-auto" />
                  </span>
                  <span>
                    <span className="block font-display text-xl leading-tight font-extrabold uppercase">Do it with Tally</span>
                    <span className="text-sm">He counts your {plan.kind === "hold" ? "hold" : "reps"} and times your rest</span>
                  </span>
                </button>
              )}
              {plan && coaching && (
                <SetCoach
                  name={name}
                  sets={sets}
                  plan={plan}
                  rest={parseRest(exercise.rest)}
                  onClose={() => setCoaching(false)}
                  finished={
                    <div>
                      <p className="mb-2 text-center text-sm text-chalk/65">Did you know this one before WhatNxt?</p>
                      <MoveButtons exerciseName={name} status={move} onMark={onMark} />
                    </div>
                  }
                />
              )}

              <HowToDoIt exercise={exercise} />

              <div className="mt-4">
                <p className="mb-2 text-sm text-muted">Did you know this one before WhatNxt?</p>
                <MoveButtons exerciseName={name} status={move} onMark={onMark} />
              </div>

              <div className="mt-4 flex items-center gap-2">
                <a
                  href={videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses("secondary", "md", "flex-1")}
                >
                  <Play width={18} height={18} className="text-volt" />
                  Watch form
                </a>
                <VoteButtons exerciseName={name} vote={vote} onVote={onVote} />
              </div>

              <FeedbackLink
                kind="exercise"
                exercise={id}
                className="mt-3 inline-flex min-h-11 items-center text-sm text-muted underline-offset-4 hover:text-fg hover:underline"
              >
                Something wrong with this exercise?
              </FeedbackLink>
            </div>
          </div>
        </>
      )}
    </article>
  );
}

function MoveTag({ move, showNew }: { move: MoveStatus | undefined; showNew: boolean }) {
  if (move) return <span className="text-[10.5px] font-semibold text-muted">{move === "known" ? "Knew it" : "Learned"}</span>;
  if (!showNew) return null;
  return <span className="rounded-full bg-volt px-2 text-[10.5px] leading-4 font-bold text-ink">New</span>;
}
