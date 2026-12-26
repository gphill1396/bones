import test from "node:test";
import assert from "node:assert/strict";
import { RULES } from "../src/data.js";
import { GROOVES, grooveText } from "../src/grooves.js";
import { SITE_URL } from "../src/site.js";
import {
  KINDS, KIND_LABELS, dateKey, isDateKey, dayNumber, shiftDate, longDate, shortDate, lapPick,
  dailyThought, thoughtData, thoughtText, datesInMonth, monthsBetween, monthFile, indexFile, dailyFromSearch,
} from "../src/daily.js";

const run = (from, days) => Array.from({ length: days }, (_, i) => dailyThought(shiftDate(from, i)));

test("dates: keys, real days only, shifting across months, years and leap days", () => {
  assert.equal(dateKey(new Date(2026, 11, 25, 23, 59)), "2026-12-25");
  assert.equal(dateKey(new Date(2027, 0, 3, 0, 0)), "2027-01-03");
  assert.ok(isDateKey("2026-12-25"));
  assert.ok(isDateKey("2028-02-29"));
  for (const bad of ["2027-02-29", "2026-13-01", "2026-12-32", "2026-1-5", "today", "", null, undefined, "2026-12-25T00:00"]) assert.ok(!isDateKey(bad), String(bad));
  assert.equal(shiftDate("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDate("2027-03-01", -1), "2027-02-28");
  assert.equal(shiftDate("2028-02-28", 1), "2028-02-29");
  assert.equal(shiftDate("2026-12-25", 0), "2026-12-25");
  assert.equal(dayNumber("1970-01-01"), 0);
  assert.equal(dayNumber("2026-12-26") - dayNumber("2026-12-25"), 1);
  assert.equal(longDate("2026-12-25"), "Friday, December 25, 2026");
  assert.equal(shortDate("2027-01-03"), "Sun Jan 3");
});

test("one date, one thought: asked twice, it is the same", () => {
  for (const key of ["2026-12-25", "2027-01-15", "2027-06-17", "2031-02-28"]) {
    assert.deepEqual(dailyThought(key), dailyThought(key));
    assert.equal(JSON.stringify(thoughtData(dailyThought(key))), JSON.stringify(thoughtData(dailyThought(key))));
  }
});

test("the next day is a different thought, and the three kinds take turns", () => {
  const days = run("2026-12-01", 400);
  for (let i = 1; i < days.length; i++) {
    assert.notEqual(days[i].kind, days[i - 1].kind);
    assert.notEqual(days[i].title, days[i - 1].title);
    assert.notEqual(days[i].text, days[i - 1].text);
  }
  for (let i = 0; i + 2 < days.length; i++) {
    assert.deepEqual([days[i].kind, days[i + 1].kind, days[i + 2].kind].sort(), KINDS.slice().sort());
  }
});

test("every thought is made of Bones's own material and has what a reader needs", () => {
  for (const t of run("2026-12-01", 400)) {
    assert.ok(KINDS.includes(t.kind));
    assert.equal(t.label, KIND_LABELS[t.kind]);
    assert.equal(t.url, `${SITE_URL}?daily=${t.date}`);
    assert.equal(t.day, longDate(t.date));
    assert.ok(t.title.length > 0 && t.text.length > 20);
    assert.ok(!/undefined|null|NaN/.test(t.text + t.title), t.text);
    if (t.kind === "rule") {
      assert.ok(RULES.includes(t.rule));
      assert.equal(t.title, t.rule);
      assert.ok(t.text.includes(t.rule));
      assert.equal(t.grid, "");
    }
    if (t.kind === "groove") {
      assert.ok(GROOVES.includes(t.groove));
      assert.equal(t.grid, grooveText(t.groove));
      assert.ok(t.text.includes(t.groove.note));
    }
    if (t.kind === "prompt") {
      assert.ok(t.roll.style.meters.includes(t.roll.meter));
      assert.ok(t.text.includes(t.roll.rule) && t.text.includes(t.roll.structure.name) && t.text.includes(String(t.roll.bpm)));
      assert.equal(t.grid, t.roll.groove ? grooveText(t.roll.groove) : "");
      assert.equal(t.rule, t.roll.rule);
    }
  }
});

test("rules and grooves each go through their whole list before one comes round again", () => {
  const days = run("2026-12-01", 3 * 3 * GROOVES.length);
  const rules = days.filter((t) => t.kind === "rule").map((t) => t.rule);
  const grooves = days.filter((t) => t.kind === "groove").map((t) => t.groove.id);
  for (const [list, size] of [[rules, RULES.length], [grooves, GROOVES.length]]) {
    for (let i = 0; i + 1 < list.length; i++) assert.notEqual(list[i], list[i + 1], "the same one two turns running");
    assert.ok(new Set(list).size === size, "every one shows up");
  }
  for (const [length, salt] of [[RULES.length, "bones:rule"], [GROOVES.length, "bones:groove"], [5, "small"]]) {
    for (let turn = -2 * length; turn < 60 * length; turn += length) {
      const picks = Array.from({ length }, (_, i) => lapPick(turn + i, length, salt));
      assert.equal(new Set(picks).size, length, "the same one is always a full list apart");
    }
    for (let turn = 0; turn < 3 * length; turn++) {
      const next = Array.from({ length: length - 1 }, (_, i) => lapPick(turn + 1 + i, length, salt));
      assert.ok(!next.includes(lapPick(turn, length, salt)), "nothing comes back early, across the end of the list too");
    }
  }
});

test("these three days are pinned: if they change, every published day changed with them", () => {
  const seen = ["2026-12-25", "2026-12-26", "2026-12-27"].map((key) => {
    const t = dailyThought(key);
    return [t.kind, t.title];
  });
  assert.deepEqual(seen, [
    ["groove", "Nine Lives"],
    ["rule", "Play the whole thing with rods or brushes."],
    ["prompt", "2-step / garage, 138 BPM in 4/4"],
  ]);
});

test("the plain-data form carries the words, the grid and the link, and nothing the app alone needs", () => {
  const prompt = thoughtData(dailyThought("2026-12-27"));
  assert.deepEqual(Object.keys(prompt), ["date", "day", "kind", "label", "title", "text", "grid", "roll", "url"]);
  assert.deepEqual(Object.keys(prompt.roll), ["style", "bpm", "meter", "structure", "bars", "rule", "layer", "tonal", "groove"]);
  assert.equal(typeof prompt.roll.style, "string");
  const groove = thoughtData(dailyThought("2026-12-25"));
  assert.deepEqual(groove.groove, { name: "Nine Lives", meter: "9/8, counted 2+2+2+3", bpm: 132 });
  const rule = thoughtData(dailyThought("2026-12-26"));
  assert.deepEqual(Object.keys(rule), ["date", "day", "kind", "label", "title", "text", "url"]);
  assert.deepEqual(JSON.parse(JSON.stringify(prompt)), prompt);
});

test("the copied text is the label and date, the words, the grid and the link", () => {
  const t = dailyThought("2026-12-25");
  assert.equal(thoughtText(t), ["Groove to learn, Friday, December 25, 2026", t.text, t.grid, t.url].join("\n\n"));
  const r = dailyThought("2026-12-26");
  assert.equal(thoughtText(r).split("\n\n").length, 3);
});

test("months: every day once, in order", () => {
  assert.equal(datesInMonth("2026-12").length, 31);
  assert.equal(datesInMonth("2027-02").length, 28);
  assert.equal(datesInMonth("2028-02").length, 29);
  assert.deepEqual(datesInMonth("2027-04").slice(0, 2), ["2027-04-01", "2027-04-02"]);
  assert.deepEqual(monthsBetween("2026-12", "2027-02"), ["2026-12", "2027-01", "2027-02"]);
  assert.deepEqual(monthsBetween("2027-03", "2027-03"), ["2027-03"]);
  assert.deepEqual(monthsBetween("2027-03", "2027-02"), []);
  const file = monthFile("2027-02");
  assert.deepEqual(Object.keys(file.days), datesInMonth("2027-02"));
  assert.deepEqual(file.days["2027-02-14"], thoughtData(dailyThought("2027-02-14")));
  const index = indexFile("2026-12", "2027-01");
  assert.deepEqual(index.months, ["2026-12", "2027-01"]);
  assert.equal(index.pattern, `${SITE_URL}daily/YYYY-MM.json`);
});

test("the address decides the view: ?daily is today, ?daily=<date> is that date, anything else is the roller", () => {
  const today = "2026-12-25";
  assert.equal(dailyFromSearch("", today), null);
  assert.equal(dailyFromSearch("?x=1", today), null);
  assert.equal(dailyFromSearch("?daily", today), today);
  assert.equal(dailyFromSearch("?daily=", today), today);
  assert.equal(dailyFromSearch("?daily=2027-01-15", today), "2027-01-15");
  assert.equal(dailyFromSearch("?daily=2027-02-30", today), today, "a date that does not exist falls back to today");
  assert.equal(dailyFromSearch("?daily=tomorrow&x=1", today), today);
  assert.equal(dailyFromSearch(undefined, today), null);
});
