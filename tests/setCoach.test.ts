import assert from "node:assert/strict";
import { test } from "node:test";
import { EXERCISES } from "../src/data/exercises";
import { coachReducer, initCoach, parsePlan, parseRest, READY_SECONDS, type CoachAction, type CoachConfig, type CoachState } from "../src/lib/setCoach";

const config: CoachConfig = { kind: "reps", target: 8, perSide: false, sets: 2, rest: 10, pace: 3 };
const run = (s: CoachState, type: Exclude<CoachAction["type"], "configure" | "correct">, times = 1) => {
  for (let i = 0; i < times; i++) s = coachReducer(s, { type });
  return s;
};
const working = (c: Partial<CoachConfig> = {}) => run(run(initCoach({ ...config, ...c }), "start"), "tick", READY_SECONDS);

test("reads the library's rep formats", () => {
  assert.deepEqual(parsePlan("8–12"), { kind: "reps", target: 8, max: 12, perSide: false });
  assert.deepEqual(parsePlan("10/side"), { kind: "reps", target: 10, max: 10, perSide: true });
  assert.deepEqual(parsePlan("20–30s/side"), { kind: "hold", target: 20, max: 30, perSide: true });
  for (const odd of ["250 m", "30 m/side", "20s on / 40s off", "5 of each letter", "12 steps/side"]) assert.equal(parsePlan(odd), null);
  const skipped = EXERCISES.filter((ex) => !parsePlan(ex.reps)).map((ex) => ex.reps);
  assert.ok(skipped.length <= 7, skipped.join());
});

test("reads rest times", () => {
  assert.equal(parseRest("60–90 s"), 60);
  assert.equal(parseRest("2–3 min"), 120);
  assert.equal(parseRest("Work hard for the interval, then rest 1–2 min"), 60);
  assert.equal(parseRest(undefined), 60);
});

test("a paced set takes target x pace seconds, rests, then finishes", () => {
  let s = working();
  assert.equal(s.phase, "work");
  s = run(s, "tick", 8 * 3 - 1);
  assert.deepEqual([s.phase, s.count], ["work", 7]);
  s = run(s, "tick");
  assert.deepEqual([s.phase, s.count, s.left], ["rest", 8, 10]);
  s = run(s, "tick", 10 + READY_SECONDS);
  assert.deepEqual([s.phase, s.set, s.count], ["work", 2, 0]);
  assert.equal(run(s, "tick", 24).phase, "done");
});

test("pause stops everything", () => {
  assert.equal(run(run(working(), "togglePause"), "tick", 30).count, 0);
});

test("stopping early logs what was done, and only the last set can be corrected", () => {
  let s = run(run(working(), "tick", 15), "skip");
  assert.deepEqual([s.phase, s.log], ["rest", [5]]);
  s = coachReducer(s, { type: "correct", by: -1 });
  assert.deepEqual(s.log, [4]);
  s = coachReducer(run(run(run(s, "skip"), "skip"), "tick", 24), { type: "correct", by: 2 });
  assert.deepEqual([s.phase, s.log], ["done", [4, 10]]);
  assert.deepEqual(coachReducer(working(), { type: "correct", by: 1 }).log, []);
});

test("an exercise left halfway carries on from the next set", () => {
  const s = initCoach({ ...config, log: [8] });
  assert.equal(s.set, 2);
  assert.deepEqual(run(run(run(s, "start"), "skip"), "tick", 24).log, [8, 8]);
});

test("per-side sets log the weaker side", () => {
  const s = run(run(run(working({ perSide: true }), "tick", 24), "skip"), "tick", 9);
  assert.deepEqual(run(s, "skip").log, [3]);
});

test("per-side sets do both sides before resting", () => {
  let s = run(working({ perSide: true }), "tick", 24);
  assert.deepEqual([s.phase, s.side, s.set], ["ready", 2, 1]);
  s = run(s, "tick", READY_SECONDS + 24);
  assert.equal(s.phase, "rest");
  assert.equal(run(s, "skip").side, 1);
});

test("holds count seconds", () => {
  const s = run(working({ kind: "hold", target: 30, sets: 1 }), "tick", 29);
  assert.deepEqual([s.phase, s.count], ["work", 29]);
  assert.equal(run(s, "tick").phase, "done");
});
