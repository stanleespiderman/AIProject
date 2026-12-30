import assert from "node:assert/strict";
import { test } from "node:test";
import { EXERCISES } from "../src/data/exercises";
import { EQUIPMENT_IDS } from "../src/lib/constants";
import { countMoves } from "../src/lib/moves";
import { primaryMatches, recommend } from "../src/lib/recommend";
import { safeResultsPath } from "../src/lib/params";
import type { MoveMap, VoteMap } from "../src/lib/types";

const chest = primaryMatches(EXERCISES, EQUIPMENT_IDS, "chest");
const base = { all: EXERCISES, equipment: EQUIPMENT_IDS, muscle: "chest" as const, votes: {} as VoteMap };
const markAllBut = (ids: string[]): MoveMap =>
  Object.fromEntries(chest.filter((ex) => !ids.includes(ex.id)).map((ex) => [ex.id, "known" as const]));

test("no known exercise is shown while enough new ones exist", () => {
  const moves: MoveMap = Object.fromEntries(chest.slice(0, chest.length - 8).map((ex) => [ex.id, "known" as const]));
  for (let i = 0; i < 200; i++) {
    assert.ok(recommend({ ...base, moves }).every((ex) => !moves[ex.id]));
  }
});

test("the last new ones are always shown, then known ones fill the set", () => {
  const fresh = chest.slice(0, 2).map((ex) => ex.id);
  for (let i = 0; i < 200; i++) {
    const ids = recommend({ ...base, moves: markAllBut(fresh) }).map((ex) => ex.id);
    assert.ok(fresh.every((id) => ids.includes(id)));
    assert.ok(ids.length >= 5);
    assert.equal(new Set(ids).size, ids.length);
  }
});

test("a new exercise with a thumbs-down gets no priority", () => {
  const [a, b] = chest.map((ex) => ex.id);
  for (let i = 0; i < 200; i++) {
    const ids = recommend({ ...base, moves: markAllBut([a, b]), votes: { [a]: -1 } }).map((ex) => ex.id);
    assert.equal(ids[0], b);
  }
});

test("knowing everything still gives a full set", () => {
  assert.ok(recommend({ ...base, moves: markAllBut([]) }).length >= 5);
});

test("counts ignore ids that left the library", () => {
  const counts = countMoves(EXERCISES, { [chest[0].id]: "known", [chest[1].id]: "learned", gone: "learned" });
  assert.deepEqual(counts, { known: 1, learned: 1, total: EXERCISES.length });
});

test("only results links are accepted as a way back", () => {
  assert.equal(safeResultsPath("/results?eq=bands&m=chest"), "/results?eq=bands&m=chest");
  for (const bad of [null, "", "https://evil.example", "//evil.example", "/account"]) assert.equal(safeResultsPath(bad), null);
});
