import test from "node:test";
import assert from "node:assert/strict";
import { GROOVES, groovesFor, grooveById, grooveText, grooveSteps } from "../src/grooves.js";
import { ROLLED_METERS } from "../src/roll.js";

test("the bank holds the thirty from the groove series and five for the meters they miss", () => {
  assert.equal(GROOVES.length, 35);
  assert.equal(GROOVES[0].name, "Front Porch");
  assert.equal(GROOVES[29].name, "Fives On Top");
});

test("every row of every groove is as long as its count line and uses only its own marks", () => {
  for (const g of GROOVES) {
    const steps = g.count.split(" ");
    assert.equal(g.hh.length, steps.length, g.name);
    assert.equal(g.sn.length, steps.length, g.name);
    assert.equal(g.kk.length, steps.length, g.name);
    assert.ok(steps.every((label) => label.length === 1), `${g.name}: a count label wider than one character breaks the columns`);
    assert.match(g.hh, /^[xO-]+$/, g.name);
    assert.match(g.sn, /^[og-]+$/, g.name);
    assert.match(g.kk, /^[o-]+$/, g.name);
    assert.ok(g.hh.replace(/-/g, "").length + g.sn.replace(/-/g, "").length + g.kk.replace(/-/g, "").length > 0, g.name);
  }
});

test("every groove has what the app shows: a name, a meter, a tempo and a note", () => {
  const ids = new Set();
  const names = new Set();
  for (const g of GROOVES) {
    assert.match(g.id, /^[a-z0-9-]+$/, g.name);
    assert.ok(!ids.has(g.id) && !names.has(g.name), `${g.name} is in the bank twice`);
    ids.add(g.id);
    names.add(g.name);
    assert.match(g.meter, /^\d+\/\d+$/, g.name);
    assert.ok(g.label.startsWith(g.meter), g.name);
    assert.ok(Number.isInteger(g.bpm) && g.bpm >= 30 && g.bpm <= 300, g.name);
    assert.ok(["HH", "RD"].includes(g.top), g.name);
    assert.ok(g.note.length > 10 && /[.!?]$/.test(g.note), g.name);
    assert.equal(grooveById(g.id), g);
  }
});

test("a groove marked as triplets is twelve steps in 4/4", () => {
  const triplets = GROOVES.filter((g) => g.triplets);
  assert.equal(triplets.length, 2);
  for (const g of triplets) {
    assert.equal(g.meter, "4/4");
    assert.equal(grooveSteps(g), 12);
  }
});

test("every meter Bones can roll has a groove, apart from free time", () => {
  for (const meter of ROLLED_METERS) {
    if (meter === "free") assert.equal(groovesFor(meter).length, 0);
    else assert.ok(groovesFor(meter).length >= 1, `no groove in ${meter}`);
  }
});

test("the text grid lines its columns up under the count", () => {
  const text = grooveText(grooveById("heavy-on-the-one"));
  assert.equal(
    text,
    [
      "     1 e & a 2 e & a 3 e & a 4 e & a",
      "HH | x - x - x - x O x - x - x - x - |",
      "SN | - - - - o - - - - - - - o - - g |",
      "KK | o - - - - - - o - - o o - - - - |",
    ].join("\n")
  );
  for (const g of GROOVES) {
    const lines = grooveText(g).split("\n");
    assert.equal(lines.length, 4);
    assert.equal(lines[1].length, lines[2].length);
    assert.equal(lines[2].length, lines[3].length);
    assert.equal(lines[0].length, lines[1].length - 2, g.name);
    assert.ok(lines[1].startsWith(g.top + " | "));
  }
});
