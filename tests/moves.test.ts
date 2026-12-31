import assert from "node:assert/strict";
import { test } from "node:test";
import { EXERCISES } from "../src/data/exercises";
import { countMoves } from "../src/lib/moves";

test("counts ignore ids that left the library", () => {
  const counts = countMoves(EXERCISES, { [EXERCISES[0].id]: "known", [EXERCISES[1].id]: "learned", gone: "learned" });
  assert.deepEqual(counts, { known: 1, learned: 1, total: EXERCISES.length });
});
