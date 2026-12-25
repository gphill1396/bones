import test from "node:test";
import assert from "node:assert/strict";
import { STYLES, STRUCTURES, RULES, LAYERS } from "../src/data.js";
import { GROOVES, groovesFor, grooveById } from "../src/grooves.js";
import { rollAll, rollOne, rollGroove, rollAround, groovesNear, totalBars, NO_LOCKS, ROLLED_METERS } from "../src/roll.js";
import { seeded } from "../src/rng.js";

const rolls = (count, seed) => {
  const rng = seeded(seed);
  return Array.from({ length: count }, () => rollAll({}, NO_LOCKS, rng));
};

test("a roll picks every part from its own list, with the tempo and meter of its style", () => {
  for (const r of rolls(600, "shape")) {
    assert.ok(STYLES.includes(r.style));
    assert.ok(r.style.meters.includes(r.meter));
    assert.ok(r.bpm >= r.style.bpm[0] && r.bpm <= r.style.bpm[1]);
    assert.ok(STRUCTURES.includes(r.structure));
    assert.ok(RULES.includes(r.rule));
    assert.ok(LAYERS.includes(r.layer));
    assert.match(r.tonal, /^\S+ .+$/);
  }
});

test("the starting groove is always written in the rolled meter, and free time has none", () => {
  const seen = new Set();
  for (const r of rolls(1500, "meters")) {
    seen.add(r.meter);
    if (r.meter === "free") assert.equal(r.groove, null);
    else {
      assert.ok(GROOVES.includes(r.groove), `no groove for ${r.meter}`);
      assert.equal(r.groove.meter, r.meter);
    }
  }
  assert.deepEqual([...seen].sort(), ROLLED_METERS.slice().sort(), "the test should have rolled every meter");
});

test("a roll's groove is written near the rolled tempo when the meter has enough to choose from", () => {
  for (const r of rolls(1500, "tempo")) {
    if (r.meter !== "4/4") continue;
    assert.ok(groovesNear("4/4", r.bpm).includes(r.groove));
  }
  assert.deepEqual(groovesNear("4/4", 55).map((g) => g.name), ["Dusty 45", "Half-Time Shuffle, My Way", "Late For Work"]);
  assert.ok(groovesNear("4/4", 170).every((g) => g.bpm >= 128), "nothing slow at 170");
  assert.deepEqual(groovesNear("6/8", 150), groovesFor("6/8"), "eighth-note meters are not compared by tempo");
  assert.deepEqual(groovesNear("free", 60), []);
});

test("locks hold what they lock", () => {
  const rng = seeded("locks");
  const prev = rollAll({}, NO_LOCKS, rng);
  const all = { style: true, bpm: true, meter: true, structure: true, rule: true, groove: true, layer: true, tonal: true };
  assert.deepEqual(rollAll(prev, all, rng), prev);
  for (const key of ["structure", "rule", "layer", "tonal"]) {
    for (let i = 0; i < 40; i++) assert.equal(rollAll(prev, { ...NO_LOCKS, [key]: true }, rng)[key], prev[key]);
  }
});

test("a locked groove keeps its meter while the rest rolls", () => {
  const rng = seeded("held");
  const prev = { ...rollAll({}, NO_LOCKS, rng), meter: "7/8", groove: grooveById("seven-dwarfs") };
  for (let i = 0; i < 200; i++) {
    const next = rollAll(prev, { ...NO_LOCKS, groove: true }, rng);
    assert.equal(next.groove, prev.groove);
    assert.equal(next.meter, "7/8");
    const restyled = rollOne(prev, "style", { ...NO_LOCKS, groove: true }, rng);
    assert.equal(restyled.groove, prev.groove);
    assert.equal(restyled.meter, "7/8");
  }
});

test("rerolling the style brings a groove that fits the new meter and leaves a fitting one alone", () => {
  const rng = seeded("restyle");
  let roll = rollAll({}, NO_LOCKS, rng);
  for (let i = 0; i < 400; i++) {
    const next = rollOne(roll, "style", NO_LOCKS, rng);
    if (next.meter === roll.meter) assert.equal(next.groove, roll.groove);
    else if (next.meter === "free") assert.equal(next.groove, null);
    else assert.equal(next.groove.meter, next.meter);
    assert.equal(next.rule, roll.rule);
    assert.equal(next.structure, roll.structure);
    roll = next;
  }
});

test("rerolling the groove gives a different one when the meter has more than one, from the whole meter", () => {
  const rng = seeded("again");
  const base = { ...rollAll({}, NO_LOCKS, rng), meter: "4/4", bpm: 60, groove: grooveById("front-porch") };
  const seen = new Set();
  let roll = base;
  for (let i = 0; i < 600; i++) {
    const next = rollOne(roll, "groove", NO_LOCKS, rng);
    assert.notEqual(next.groove, roll.groove);
    assert.equal(next.groove.meter, "4/4");
    assert.equal(next.bpm, 60);
    seen.add(next.groove.id);
    roll = next;
  }
  assert.equal(seen.size, groovesFor("4/4").length, "a reroll can reach every 4/4 groove, whatever the tempo");

  const only = { ...base, meter: "6/8", groove: grooveById("waltz-with-a-limp") };
  assert.equal(rollOne(only, "groove", NO_LOCKS, rng).groove, only.groove, "one groove in the meter: it stays");
  assert.equal(rollGroove("free", rng), null);
});

test("rerolling one row leaves the others alone", () => {
  const rng = seeded("one");
  const prev = rollAll({}, NO_LOCKS, rng);
  for (const key of ["structure", "rule", "layer", "tonal", "groove", "bpm"]) {
    const next = rollOne(prev, key, NO_LOCKS, rng);
    for (const other of Object.keys(prev)) if (other !== key) assert.equal(next[other], prev[other], `${key} changed ${other}`);
  }
  assert.equal(rollOne(prev, "nothing", NO_LOCKS, rng), prev);
});

test("a roll built around a groove keeps the groove and its meter, in a style and at a tempo that suit it", () => {
  const rng = seeded("around");
  for (const g of GROOVES) {
    const canRoll = STYLES.filter((s) => s.meters.includes(g.meter));
    const holding = canRoll.filter((s) => g.bpm >= s.bpm[0] && g.bpm <= s.bpm[1]);
    for (let i = 0; i < 60; i++) {
      const r = rollAround(g, rng);
      assert.equal(r.groove, g);
      assert.equal(r.meter, g.meter);
      assert.ok(STYLES.includes(r.style) && STRUCTURES.includes(r.structure) && RULES.includes(r.rule) && LAYERS.includes(r.layer));
      assert.match(r.tonal, /^\S+ .+$/);
      if (canRoll.length) assert.ok(r.style.meters.includes(g.meter), `${g.name}: ${r.style.name} cannot roll ${g.meter}`);
      if (/\/4$/.test(g.meter) && holding.length) {
        assert.equal(r.bpm, g.bpm, `${g.name} starts at its home tempo`);
        assert.ok(holding.includes(r.style), `${g.name} at ${g.bpm} in ${r.style.name}`);
      } else {
        assert.ok(r.bpm >= r.style.bpm[0] && r.bpm <= r.style.bpm[1]);
      }
    }
  }
  const punk = rollAround(grooveById("polite-punk"), seeded("punk"));
  assert.equal(punk.bpm, 170);
  assert.ok(punk.style.bpm[0] <= 170 && punk.style.bpm[1] >= 170);
  const limp = rollAround(grooveById("limp"), seeded("limp"));
  assert.equal(limp.meter, "15/16", "a meter no style rolls still gets a roll");
});

test("the same seed rolls the same prompt", () => {
  assert.deepEqual(rollAll({}, NO_LOCKS, seeded("bones:prompt:2026-12-27")), rollAll({}, NO_LOCKS, seeded("bones:prompt:2026-12-27")));
});

test("total bars adds the structure up", () => {
  assert.equal(totalBars(STRUCTURES[1]), 92);
  assert.equal(totalBars({ map: [] }), 0);
});
