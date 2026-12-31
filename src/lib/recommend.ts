import type { EquipmentId, Exercise } from "./types";

/** How much each vote changes an exercise's chance of being picked. */
export const VOTE_WEIGHT = { liked: 3, neutral: 1, disliked: 0.25 } as const;

export function usesAvailableEquipment(ex: Exercise, equipment: EquipmentId[]): boolean {
  return ex.equipment.some((e) => equipment.includes(e));
}

/** Weighted random sampling without replacement. */
export function weightedSample<T>(
  items: T[],
  count: number,
  weightOf: (item: T) => number,
  random: () => number = Math.random,
): T[] {
  const pool = items.map((item) => ({ item, w: Math.max(weightOf(item), 0) }));
  const out: T[] = [];

  while (out.length < count && pool.length > 0) {
    const total = pool.reduce((sum, p) => sum + p.w, 0);
    let roll = random() * total;
    let index = pool.length - 1;
    for (let i = 0; i < pool.length; i++) {
      roll -= pool[i].w;
      if (roll < 0) {
        index = i;
        break;
      }
    }
    out.push(pool[index].item);
    pool.splice(index, 1);
  }

  return out;
}
