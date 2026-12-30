"use client";

import { MUSCLES, STORAGE_KEYS } from "./constants";
import { readJSON, useStoredState } from "./storage";
import { pushMove } from "./sync";
import type { Exercise, MoveMap, MoveStatus, MuscleGroup } from "./types";

/**
 * Which exercises the user already knew and which they learned since.
 * Anything unmarked counts as new to them, and recommend() shows those first.
 */

const EMPTY: MoveMap = {};

export function readMoves(): MoveMap {
  return readJSON<MoveMap>(STORAGE_KEYS.moves, EMPTY);
}

/** Known/learned per exercise id. Tapping the same status again clears it. */
export function useMoves() {
  const [moves, setMoves] = useStoredState<MoveMap>(STORAGE_KEYS.moves, EMPTY);

  const toggle = (id: string, status: MoveStatus) => {
    const next = { ...moves };
    if (next[id] === status) delete next[id];
    else next[id] = status;
    setMoves(next);
    void pushMove(id, next[id] ?? null).catch(() => {});
  };

  return { moves, toggle };
}

export interface MoveCounts {
  known: number;
  learned: number;
  total: number;
}

/** Counts only exercises still in the library, so a stale id can't inflate them. */
export function countMoves(all: Exercise[], moves: MoveMap): MoveCounts {
  const counts: MoveCounts = { known: 0, learned: 0, total: all.length };
  for (const ex of all) {
    const status = moves[ex.id];
    if (status === "known") counts.known++;
    else if (status === "learned") counts.learned++;
  }
  return counts;
}

export function countMovesByMuscle(all: Exercise[], moves: MoveMap): { id: MuscleGroup; label: string; counts: MoveCounts }[] {
  return MUSCLES.map((m) => ({
    ...m,
    counts: countMoves(all.filter((ex) => ex.primaryMuscle === m.id), moves),
  }));
}
