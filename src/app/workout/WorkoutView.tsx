"use client";

import { STORAGE_KEYS } from "@/lib/constants";
import { useHydrated, useStoredState } from "@/lib/storage";
import type { WorkoutItem } from "@/lib/workout";
import { Planner } from "./Planner";
import { Session } from "./Session";

/** Plan first, then lift. A started workout is stored, so a refresh comes back to the same wall. */
export function WorkoutView() {
  const hydrated = useHydrated();
  const [items, setItems] = useStoredState<WorkoutItem[] | null>(STORAGE_KEYS.workout, null);
  if (!hydrated) return null;
  return items?.length ? <Session items={items} onChange={setItems} /> : <Planner onStart={setItems} />;
}
