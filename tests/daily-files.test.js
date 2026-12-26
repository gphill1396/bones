import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { dailyFiles, asText, FROM, THROUGH } from "../scripts/daily.mjs";
import { dailyThought, thoughtData, isDateKey } from "../src/daily.js";

const folder = join(dirname(fileURLToPath(import.meta.url)), "..", "daily");

test("the files in daily/ are what the lists produce today: run `npm run daily` after changing a list", () => {
  const expected = dailyFiles();
  const onDisk = readdirSync(folder).filter((name) => name.endsWith(".json")).sort();
  assert.deepEqual(onDisk, Object.keys(expected).sort());
  for (const [name, data] of Object.entries(expected)) {
    assert.equal(readFileSync(join(folder, name), "utf8"), asText(data), `daily/${name} is out of date`);
  }
});

test("each day in a file is the thought the app shows for that date", () => {
  const index = JSON.parse(readFileSync(join(folder, "index.json"), "utf8"));
  assert.equal(index.from, FROM);
  assert.equal(index.through, THROUGH);
  assert.equal(index.months.length, 13);
  let days = 0;
  for (const month of index.months) {
    const file = JSON.parse(readFileSync(join(folder, `${month}.json`), "utf8"));
    assert.equal(file.month, month);
    for (const [key, entry] of Object.entries(file.days)) {
      assert.ok(isDateKey(key) && key.startsWith(month));
      assert.deepEqual(entry, thoughtData(dailyThought(key)));
      days += 1;
    }
  }
  assert.equal(days, 31 + 365);
});

test("a month's file stays small enough to fetch whole", () => {
  for (const name of readdirSync(folder)) {
    assert.ok(readFileSync(join(folder, name)).length < 40000, name);
  }
});
