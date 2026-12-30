"use client";

import Link from "next/link";
import { EXERCISES } from "@/data/exercises";
import { countMoves, useMoves } from "@/lib/moves";
import { ArrowRight } from "./icons";

/** Home-screen entry to /moves: the learned count, or a nudge to mark what you know. */
export function MovesLink({ className = "" }: { className?: string }) {
  const { moves } = useMoves();
  const { known, learned } = countMoves(EXERCISES, moves);
  const started = known + learned > 0;

  return (
    <Link
      href="/moves"
      className={`flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-line bg-panel px-4 py-3 transition hover:border-muted active:scale-[0.98] ${className}`}
    >
      <span className="text-sm leading-snug">
        <span className="block font-semibold text-fg">
          {started ? `${learned} new ${learned === 1 ? "move" : "moves"} learned` : "Doing the same exercises?"}
        </span>
        <span className="text-muted">{started ? "See your moves" : "Mark the ones you know. We'll show you new ones."}</span>
      </span>
      <ArrowRight width={18} height={18} className="shrink-0 text-volt" />
    </Link>
  );
}
