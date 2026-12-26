import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { TAKES_KEY, MAX_TAKES, loadTakes, readTakes, storeTakes, takeFrom, mergeTakes } from "../src/takes.js";
import { rollAll, NO_LOCKS } from "../src/roll.js";
import { grooveById } from "../src/grooves.js";
import { STYLES } from "../src/data.js";
import { seeded } from "../src/rng.js";

/* What the first version of the page (commit f3b4c8a) wrote to the browser after two takes were
   saved through its own buttons. tests/browser/check.py --write-fixture makes this file. */
const V1_RAW = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "fixtures", "v1-takes.json"), "utf8").trim();

/* A stand-in for the browser's storage. */
function storage(start = {}) {
  const held = { ...start };
  return { held, getItem: (key) => (key in held ? held[key] : null), setItem: (key, value) => { held[key] = String(value); } };
}

test("the key is the one the first version used", () => {
  assert.equal(TAKES_KEY, "bones:takes");
});

test("takes saved by the first version load whole and unchanged", () => {
  const takes = loadTakes(storage({ [TAKES_KEY]: V1_RAW }));
  assert.deepEqual(takes, JSON.parse(V1_RAW));
  assert.equal(takes.length, 2);
  for (const t of takes) {
    assert.deepEqual(Object.keys(t), ["id", "date", "style", "bpm", "meter", "structure", "rule", "layer", "tonal", "note"]);
  }
});

test("storing them again writes the same text, byte for byte", () => {
  const box = storage({ [TAKES_KEY]: V1_RAW });
  assert.equal(storeTakes(box, loadTakes(box)), true);
  assert.equal(box.held[TAKES_KEY], V1_RAW);
});

test("a new take goes on top and leaves the first version's takes as they were", () => {
  const box = storage({ [TAKES_KEY]: V1_RAW });
  const old = loadTakes(box);
  const roll = rollAll({}, NO_LOCKS, seeded("take"));
  const next = mergeTakes(old, old, { added: [takeFrom(roll, "  kept the verse  ", new Date(2026, 11, 25, 10, 30))] });
  assert.equal(storeTakes(box, next), true);
  const back = loadTakes(box);
  assert.equal(back.length, 3);
  assert.deepEqual(back.slice(1), JSON.parse(V1_RAW));
  assert.equal(back[0].note, "kept the verse");
});

test("a take has the first version's fields in its order, then the groove's name when there is one", () => {
  const style = STYLES.find((s) => s.name === "Midwest emo");
  const roll = { ...rollAll({}, NO_LOCKS, seeded("shape")), style, meter: "4/4", bpm: 150, groove: grooveById("twinkle-dad") };
  const now = new Date(2026, 11, 25, 10, 30);
  const take = takeFrom(roll, "", now);
  assert.deepEqual(Object.keys(take), ["id", "date", "style", "bpm", "meter", "structure", "rule", "layer", "tonal", "note", "groove"]);
  assert.equal(take.id, now.getTime());
  assert.equal(take.style, "Midwest emo");
  assert.equal(take.bpm, 150);
  assert.equal(take.groove, "Twinkle Dad");
  assert.equal(take.note, "");
  const free = takeFrom({ ...roll, meter: "free", groove: null }, "x", now);
  assert.ok(!("groove" in free), "free time has no groove to name");
  assert.deepEqual(Object.keys(free), ["id", "date", "style", "bpm", "meter", "structure", "rule", "layer", "tonal", "note"]);
});

test("the list holds the most recent sixty", () => {
  let takes = [];
  for (let i = 0; i < MAX_TAKES + 5; i++) takes = mergeTakes(takes, takes, { added: [{ id: i }] });
  assert.equal(takes.length, MAX_TAKES);
  assert.equal(takes[0].id, MAX_TAKES + 4);
  assert.equal(takes[MAX_TAKES - 1].id, 5);
});

test("storage that is missing, broken or full never throws: it reads as empty and says it did not store", () => {
  assert.deepEqual(loadTakes(null), []);
  assert.deepEqual(loadTakes(storage()), []);
  assert.deepEqual(loadTakes(storage({ [TAKES_KEY]: "not json" })), []);
  assert.deepEqual(loadTakes(storage({ [TAKES_KEY]: '{"a":1}' })), []);
  const refusing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("full"); } };
  assert.deepEqual(loadTakes(refusing), []);
  assert.equal(storeTakes(refusing, [{ id: 1 }]), false);
  assert.equal(storeTakes(null, []), false);
});

test("a change starts from what is stored now, so another tab's saves and deletes stand", () => {
  const ids = (list) => list.map((t) => t.id);
  const shown = [{ id: 2 }, { id: 1 }];
  // Another tab deleted 1 and saved 3; this tab adds 4.
  assert.deepEqual(ids(mergeTakes([{ id: 3 }, { id: 2 }], shown, { added: [{ id: 4 }] })), [4, 3, 2]);
  assert.deepEqual(ids(mergeTakes([{ id: 3 }, { id: 2 }], shown, { deleted: [2] })), [3]);
  // A take the browser refused earlier goes in with the next one, once, and nothing deleted comes back.
  assert.deepEqual(ids(mergeTakes([{ id: 3 }, { id: 2 }], [{ id: 4 }, ...shown], { added: [{ id: 5 }, { id: 4 }] })), [5, 4, 3, 2]);
  assert.deepEqual(ids(mergeTakes([{ id: 4 }, { id: 3 }], shown, { added: [{ id: 4 }] })), [4, 3]);
});

test("when nothing can be read, the takes on screen are kept; an empty list means they were all deleted", () => {
  const shown = [{ id: 2 }, { id: 1 }];
  for (const start of [{}, { [TAKES_KEY]: "{broken" }, { [TAKES_KEY]: '"text"' }]) {
    assert.equal(readTakes(storage(start)), null);
    assert.deepEqual(mergeTakes(readTakes(storage(start)), shown, { added: [{ id: 3 }] }).map((t) => t.id), [3, 2, 1]);
  }
  assert.deepEqual(readTakes(storage({ [TAKES_KEY]: "[]" })), []);
  assert.deepEqual(mergeTakes([], shown, { added: [{ id: 3 }] }).map((t) => t.id), [3]);
});
