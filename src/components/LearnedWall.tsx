"use client";

import Link from "next/link";
import { EXERCISES } from "@/data/exercises";
import { countMoves, useMoves } from "@/lib/moves";
import { TallyMarks } from "./SetCoach";
import { Tally } from "./Tally";

/** More than this and the marks stop fitting the wall; the number still tells the whole story. */
const MAX_MARKS = 40;

/** The home screen's wall: one chalk mark for every exercise learned with the app, and Tally in front of it. */
export function LearnedWall({ className = "" }: { className?: string }) {
  const { moves } = useMoves();
  const { known, learned } = countMoves(EXERCISES, moves);

  return (
    <Link href="/moves" className={`group block ${className}`}>
      <div className="flex items-end gap-3 border-b-2 border-chalk/40">
        <Tally play={["run", "idle"]} className="-mb-[0.65rem] -ml-7 size-44 shrink-0 lg:size-64 lg:-mb-[0.95rem]" />
        <div className="min-w-0 flex-1 pb-5 lg:pb-8">
          {learned > 0 ? (
            <>
              <TallyMarks count={Math.min(learned, MAX_MARKS)} className="flex flex-wrap gap-x-3 gap-y-1.5" />
              <p className="mt-3 text-lg leading-snug font-semibold">
                {learned} {learned === 1 ? "exercise" : "exercises"} learned
              </p>
            </>
          ) : (
            <p className="text-lg leading-snug font-semibold text-balance">
              {known > 0 ? "Learn one and I'll mark it up here." : "Every exercise you learn goes on this wall."}
            </p>
          )}
          <p className="mt-1 text-sm text-muted underline underline-offset-4 group-hover:text-chalk">
            {known + learned > 0 ? "See your moves" : "Mark the ones you know"}
          </p>
        </div>
      </div>
    </Link>
  );
}
