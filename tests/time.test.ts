import test from "node:test";
import assert from "node:assert/strict";
import { getSceneMode } from "../lib/time";
import { sequence } from "../lib/planning";
import type { Place } from "../lib/catalog";
for (const [value, mode] of Object.entries({
  "00:00": "night",
  "04:59": "night",
  "05:00": "morning",
  "08:00": "morning",
  "12:00": "morning",
  "14:59": "morning",
  "15:00": "evening",
  "17:00": "evening",
  "18:59": "evening",
  "19:00": "night",
  "23:59": "night",
})) {
  test(value, () =>
    assert.equal(getSceneMode(new Date("2026-11-07T" + value)), mode),
  );
}
test("India local clock crosses morning and midnight", () => {
  assert.equal(getSceneMode(new Date("2026-01-01T23:30Z"), true), "morning");
  assert.equal(getSceneMode(new Date("2026-01-01T18:30Z"), true), "night");
});
test("plan favours nearby stops and leaves unfilled slots empty", () => {
  const p = [0, 3, 1].map(
    (x) => ({ lat: 20, lon: 76 + x, id: String(x) }) as Place,
  );
  assert.deepEqual(
    sequence(p, 2, 2).map((d) => d.map((q) => q.id)),
    [["0", "1"], ["3"]],
  );
});
