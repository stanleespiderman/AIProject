import assert from "node:assert/strict";
import { test } from "node:test";
import { EXERCISES } from "../src/data/exercises";
import { EQUIPMENT_IDS } from "../src/lib/constants";
import type { MoveMap } from "../src/lib/types";
import { bricks, buildWorkout, canTrain, isOver, MAX_NEW, swapItem, TARGETS, trains, type WorkoutItem } from "../src/lib/workout";

const byId = new Map(EXERCISES.map((ex) => [ex.id, ex]));
const options = { all: EXERCISES, equipment: EQUIPMENT_IDS, moves: {} as MoveMap, votes: {} };
const times = (n: number, f: () => void) => Array.from({ length: n }, f);

test("chest and triceps gives three of each, no repeats, nothing advanced", () => {
  times(200, () => {
    const plan = buildWorkout({ ...options, targets: ["chest", "triceps"], size: 6 });
    assert.deepEqual(plan.map((it) => it.target), ["chest", "chest", "chest", "triceps", "triceps", "triceps"]);
    assert.equal(new Set(plan.map((it) => it.id)).size, 6);
    for (const it of plan) {
      const ex = byId.get(it.id)!;
      assert.ok(trains(ex, it.target));
      assert.notEqual(ex.difficulty, "advanced");
    }
  });
});

test("every arm exercise is biceps or triceps, never both", () => {
  const arms = EXERCISES.filter((ex) => ex.primaryMuscle === "arms");
  assert.ok(arms.every((ex) => trains(ex, "biceps") !== trains(ex, "triceps")));
  assert.ok(trains(byId.get("close-grip-bench-press")!, "triceps"));
  assert.ok(trains(byId.get("hammer-curl")!, "biceps"));
});

test("someone who knows most moves gets one or two new ones", () => {
  // Every third exercise is new to them.
  const moves: MoveMap = Object.fromEntries(EXERCISES.filter((_, i) => i % 3).map((ex) => [ex.id, "known" as const]));
  times(200, () => {
    const fresh = buildWorkout({ ...options, moves, targets: ["chest", "back"], size: 6 }).filter((it) => !moves[it.id]).length;
    assert.ok(fresh >= 1 && fresh <= MAX_NEW, String(fresh));
  });
});

test("every target and single piece of kit builds something without crashing", () => {
  for (const kit of EQUIPMENT_IDS)
    for (const t of TARGETS) {
      const plan = buildWorkout({ ...options, equipment: [kit], targets: [t.id], size: 8 });
      assert.equal(plan.length > 0, canTrain({ ...options, equipment: [kit] }, t.id));
      // The one real gap in the library. A new one should be a decision, not a surprise.
      assert.equal(plan.length === 0, kit === "bodyweight" && t.id === "biceps", `${kit} ${t.id}`);
      assert.ok(plan.every((it) => byId.get(it.id)!.equipment.includes(kit)));
    }
});

test("swap keeps the target and never repeats, or says there's nothing left", () => {
  const plan = buildWorkout({ ...options, targets: ["triceps"], size: 4 });
  const next = swapItem(options, plan, 0)!;
  assert.equal(next.target, "triceps");
  assert.ok(!plan.some((it) => it.id === next.id));
  const all = buildWorkout({ ...options, equipment: ["bands"], targets: ["triceps"], size: 8 });
  assert.equal(swapItem({ ...options, equipment: ["bands"] }, all, 0), null);
});

test("empty sets lay no brick", () => {
  const item: WorkoutItem = { id: "x", target: "chest", log: [8, 0, 6], skipped: false };
  assert.equal(bricks(item), 2);
  assert.ok(isOver(item, 3) && !isOver(item, 4));
});
