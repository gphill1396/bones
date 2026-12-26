import test from "node:test";
import assert from "node:assert/strict";
import { hashSeed, seeded, pick, between, shuffled } from "../src/rng.js";

test("the same seed gives the same numbers, a different seed different ones", () => {
  const a = seeded("bones:2026-12-25");
  const b = seeded("bones:2026-12-25");
  const c = seeded("bones:2026-12-26");
  const first = [a(), a(), a(), a()];
  assert.deepEqual([b(), b(), b(), b()], first);
  assert.notDeepEqual([c(), c(), c(), c()], first);
});

test("numbers stay from 0 up to, not including, 1", () => {
  const rng = seeded(7);
  for (let i = 0; i < 5000; i++) {
    const n = rng();
    assert.ok(n >= 0 && n < 1);
  }
});

test("the hash is the published FNV-1a value, so a seed means the same thing in every build", () => {
  assert.equal(hashSeed(""), 0x811c9dc5);
  assert.equal(hashSeed("a"), 0xe40c292c);
  assert.equal(hashSeed("foobar"), 0xbf9cf968);
});

test("pick and between stay inside what they were given", () => {
  const rng = seeded("range");
  const list = ["a", "b", "c"];
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    seen.add(pick(list, rng));
    const n = between(3, 6, rng);
    assert.ok(n >= 3 && n <= 6 && Number.isInteger(n));
  }
  assert.deepEqual([...seen].sort(), list);
});

test("shuffled holds every number once", () => {
  const order = shuffled(24, seeded("laps"));
  assert.deepEqual(order.slice().sort((a, b) => a - b), Array.from({ length: 24 }, (_, i) => i));
  assert.deepEqual(shuffled(24, seeded("laps")), order);
});
