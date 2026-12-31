import Image from "next/image";
import { useState } from "react";
import { EXERCISE_IMAGES } from "@/data/exerciseImages";
import { DIFFICULTY_LABEL, MUSCLE_LABEL } from "@/lib/constants";
import { parsePlan, parseRest } from "@/lib/setCoach";
import type { Exercise, MoveStatus, Vote } from "@/lib/types";
import { FeedbackLink } from "./FeedbackLink";
import { HowToDoIt } from "./HowToDoIt";
import { ChevronLeft, Play } from "./icons";
import { MoveButtons } from "./MoveButtons";
import { MuscleParts } from "./MuscleParts";
import { SetCoach } from "./SetCoach";
import { Tally } from "./Tally";
import { buttonClasses } from "./ui/Button";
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
 * One exercise in the results list. Closed: name, muscles, sets and level.
 * Open: the image (when there is one), form cues, the exact muscle parts, the how-to and the actions.
 */
export function ExerciseTile({ exercise, open, onToggle, vote, onVote, move, onMark, showNew, index }: ExerciseTileProps) {
  const { id, name, difficulty, primaryMuscle, secondaryMuscles, sets, reps, formCues, muscleParts, videoUrl } = exercise;
  const image = EXERCISE_IMAGES[id];
  const plan = parsePlan(reps);
  const [coaching, setCoaching] = useState(false);
  const helpers = secondaryMuscles.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(", ");

  return (
    <article id={`move-${id}`} className="min-w-0 animate-rise scroll-mt-2" style={{ animationDelay: `${index * 40}ms` }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="group flex min-h-[5.25rem] w-full items-center gap-4 py-3.5 text-left"
      >
        <span className="min-w-0 flex-1 lg:grid lg:grid-cols-2 lg:items-center lg:gap-8">
          <span>
            <span className="font-display text-2xl leading-none font-extrabold text-balance uppercase [overflow-wrap:anywhere] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
              {name}
            </span>
            <MoveTag move={move} showNew={showNew} />
          </span>
          <span className="mt-1.5 block text-sm text-muted lg:mt-0">
            {MUSCLE_LABEL[primaryMuscle]}
            {helpers && `, plus ${helpers}`}. {DIFFICULTY_LABEL[difficulty]}.
          </span>
        </span>
        {!open && (
          <span className="shrink-0 text-right lg:w-32 font-display text-xl leading-none font-semibold tabular-nums">
            {sets} × {reps}
          </span>
        )}
        <ChevronLeft width={20} height={20} className={`shrink-0 text-muted transition ${open ? "rotate-90" : "-rotate-90"}`} />
      </button>

      {open && (
        <>
          <div className="animate-grow pb-6 lg:grid lg:grid-cols-2 lg:gap-8">
            <div>
              {image && (
                <div className="relative mb-4 aspect-[3/2] overflow-hidden rounded-md bg-panel">
                  <Image
                    src={image}
                    alt={`${name}: start and end position, working muscles highlighted`}
                    fill
                    sizes="(max-width: 1023px) 100vw, 480px"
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
            </div>

            <div>
              <div className="mt-5 flex items-baseline gap-2.5 lg:mt-0">
                <span className="font-display text-5xl leading-none font-extrabold">{sets}</span>
                <span className="font-display text-3xl font-semibold text-muted">×</span>
                <span className="font-display text-5xl leading-none font-extrabold">{reps}</span>
                <span className="text-sm text-muted">{plan?.kind === "hold" ? "sets and hold" : "sets and reps"}</span>
              </div>

              {plan && (
                <button
                  type="button"
                  onClick={() => setCoaching(true)}
                  className="mt-4 flex w-full items-center gap-3 rounded-md bg-chalk py-2 pr-4 pl-2 text-left text-slate transition active:scale-[0.98]"
                >
                  <span className="rounded bg-slate">
                    <Tally play={["idle"]} className="size-16" />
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
                  <Play width={18} height={18} />
                  Watch form
                </a>
                <VoteButtons exerciseName={name} vote={vote} onVote={onVote} />
              </div>

              <FeedbackLink
                kind="exercise"
                exercise={id}
                className="mt-3 inline-flex min-h-11 items-center text-sm text-muted underline-offset-4 hover:text-chalk hover:underline"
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
  if (!move && !showNew) return null;
  const label = move === "known" ? "Knew it" : move === "learned" ? "Learned" : "New";
  return (
    <span className={`ml-2 inline-block -translate-y-0.5 rounded-sm px-1.5 text-xs leading-5 font-semibold ${move ? "bg-panel-2 text-chalk" : "bg-tape text-slate"}`}>
      {label}
    </span>
  );
}
