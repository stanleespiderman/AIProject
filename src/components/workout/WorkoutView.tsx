"use client";

import { Column } from "@/components/Column";
import { STORAGE_KEYS } from "@/lib/constants";
import { useStoredState } from "@/lib/storage";
import type { WorkoutItem } from "@/lib/workout";
import { Planner } from "./Planner";
import { Session } from "./Session";

/** The whole app: pick muscles, get a workout, do it. A started workout is stored, so a refresh comes back to the same wall. */
export function WorkoutView() {
  const [items, setItems] = useStoredState<WorkoutItem[] | null>(STORAGE_KEYS.workout, null);
  return items?.length ? (
    <Column>
      <Session items={items} onChange={setItems} />
    </Column>
  ) : <Planner onStart={setItems} />;
}
