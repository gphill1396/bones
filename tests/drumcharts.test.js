import test from "node:test";
import assert from "node:assert/strict";
import { STYLES, STRUCTURES, RULES, LAYERS } from "../src/data.js";
import { GROOVES, groovesFor, grooveById } from "../src/grooves.js";
import { rollAll, NO_LOCKS, totalBars } from "../src/roll.js";
import { seeded } from "../src/rng.js";
import {
  CHART_SIGS, CHART_LIMITS, chartGrid, chartCue, chartTempo, pulseTempo, chartSig, chartNotices, chartMarks,
  songFromRoll, songFromGroove, backupText, chartSeconds, rollSeconds,
} from "../src/drumcharts.js";
import { SIGS, tidy, paste, seconds } from "./helpers/drumcharts-page.js";

/** What Drum charts would hold after taking a song in. */
const taken = (song) => tidy(song);

const everyRoll = () => {
  const out = [];
  const rng = seeded("every");
  for (const style of STYLES) {
    for (const meter of new Set(style.meters)) {
      const grooves = groovesFor(meter);
      for (const groove of grooves.length ? grooves : [null]) {
        for (const bpm of [style.bpm[0], style.bpm[1]]) {
          const base = rollAll({}, NO_LOCKS, rng);
          out.push({ ...base, style, meter, bpm, groove });
        }
      }
    }
  }
  return out;
};

test("Bones's list of signatures is the one in the Drum charts page", () => {
  assert.deepEqual(Object.keys(CHART_SIGS).sort(), Object.keys(SIGS).sort());
  for (const sig of Object.keys(SIGS)) {
    assert.equal(CHART_SIGS[sig].beats, SIGS[sig].beats, sig);
    assert.equal(CHART_SIGS[sig].steps, SIGS[sig].steps, sig);
  }
});

test("a groove's grid fills exactly the steps Drum charts has for its signature, or is left out", () => {
  const without = [];
  for (const g of GROOVES) {
    const grid = chartGrid(g);
    if (!grid) {
      without.push(g.meter);
      continue;
    }
    const steps = SIGS[grid.sig].steps;
    for (const row of [grid.hh, grid.sn, grid.kk]) {
      assert.equal(row.length, steps, g.name);
      assert.ok(row.every((v) => v === 0 || v === 1), g.name);
    }
    const hits = (text) => text.replace(/-/g, "").length;
    const ones = (row) => row.filter(Boolean).length;
    assert.equal(ones(grid.hh), hits(g.hh), `${g.name}: a hi-hat note was lost`);
    assert.equal(ones(grid.sn), hits(g.sn), `${g.name}: a snare note was lost`);
    assert.equal(ones(grid.kk), hits(g.kk), `${g.name}: a kick was lost`);
  }
  assert.deepEqual(without.sort(), ["11/8", "15/16"], "only the meters Drum charts lacks go without a grid");
});

test("hits land on the same place in the bar", () => {
  assert.deepEqual(chartGrid(grooveById("heavy-on-the-one")), {
    sig: "4/4",
    hh: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0],
    sn: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    kk: [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0],
  });
  // Triplets in 4/4 go across as 12/8: each triplet is two of its steps, so beat 3 (the seventh triplet) is step 12.
  const shuffle = chartGrid(grooveById("half-time-shuffle-my-way"));
  assert.equal(shuffle.sig, "12/8");
  assert.equal(shuffle.sn[12], 1);
  assert.deepEqual(shuffle.kk.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), [0, 10, 16]);
  // 12/8 written in eighth notes is stretched the same way.
  assert.deepEqual(chartGrid(grooveById("bell-in-the-basement")).kk.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), [0, 12]);
});

test("a cue fits Drum charts' 600 characters and says what the grid could not carry", () => {
  for (const g of GROOVES) {
    const cue = chartCue(g);
    assert.ok(cue.length <= CHART_LIMITS.cue, `${g.name}: ${cue.length} characters`);
    assert.ok(cue.startsWith(g.name + ": "));
  }
  assert.match(chartCue(grooveById("front-porch")), /Ghost notes show as plain hits here\.$/);
  assert.match(chartCue(grooveById("twinkle-dad")), /The open hat shows as a plain hit here\.$/);
  assert.match(chartCue(grooveById("heavy-on-the-one")), /Ghost notes and open hats show as plain hits here\.$/);
  assert.match(chartCue(grooveById("elevenses")), /Its grid stays in Bones: Drum charts has no 11\/8\.$/);
  assert.equal(chartCue(grooveById("boom-bap-biscuit")), "Boom Bap Biscuit: The kick pair across beat 3 is the hook. Leave the rest alone.");
});

test("tempo is the same speed, counted Drum charts' way", () => {
  assert.equal(chartTempo(150, "4/4", "4/4"), 150);
  assert.equal(chartTempo(150, "4/4", "12/8"), 150, "triplets in four keep the tempo");
  assert.equal(chartTempo(150, "6/8", "6/8"), 50);
  assert.equal(chartTempo(150, "12/8", "12/8"), 50);
  assert.equal(chartTempo(160, "7/8", "7/8"), 80);
  assert.equal(chartTempo(96, "5/4", "5/4"), 96);
  assert.equal(pulseTempo(66, "12/8", "12/8"), 22);
  assert.equal(chartTempo(66, "12/8", "12/8"), 30, "Drum charts goes no slower than 30");
});

test("every roll Bones can make goes into Drum charts whole: nothing cut, nothing changed", () => {
  const rolls = everyRoll();
  assert.ok(rolls.length > 150);
  for (const roll of rolls) {
    const song = songFromRoll(roll);
    const label = `${roll.style.name} ${roll.meter} ${roll.bpm} ${roll.groove ? roll.groove.name : "no groove"}`;
    assert.deepEqual(taken(song), song, label);
    assert.equal(song.sections.length, roll.structure.map.length, label);
    assert.deepEqual(song.sections.map((s) => [s.name, s.bars]), roll.structure.map, label);
    assert.deepEqual(song.sections.map((s) => s.mark), chartMarks(roll.structure), label);
    assert.equal(song.sections.reduce((n, s) => n + s.bars, 0), totalBars(roll.structure), label);
    assert.ok(song.sections.slice(1).every((s) => s.cue === "" && s.groove === null), label);
    assert.ok(song.notes.includes(roll.rule), label);
    assert.ok(song.notes.includes(roll.tonal), label);
    if (roll.groove) assert.ok(song.sections[0].cue.endsWith(chartCue(roll.groove)), label);
    else assert.equal(song.sections[0].cue, "Free time: leave the click off.", label);
  }
});

test("a structure written in letters or numerals keeps them as rehearsal marks; any other is left for Drum charts to letter", () => {
  const named = (name) => STRUCTURES.find((s) => s.name === name);
  assert.deepEqual(chartMarks(named("Palindrome")), ["A", "B", "C", "B", "A"]);
  assert.deepEqual(chartMarks(named("AABA")), ["A", "A", "B", "A"]);
  assert.deepEqual(chartMarks(named("Short and mean")), ["Hit", "A", "B", "A", "Out"]);
  assert.deepEqual(chartMarks(named("Standard pop")), ["", "", "", "", "", "", ""]);
  assert.deepEqual(chartMarks(named("Through-composed")), ["I", "II", "III", "IV", "V"], "numerals count: I and V are single letters");
  assert.deepEqual(chartMarks(named("Loop and evolve")), ["", "", "", "", ""]);
  assert.deepEqual(chartMarks({ map: [["A", 8], ["Long name", 8]] }), ["A", ""], "a name too long for a mark is left to Drum charts");
  for (const structure of STRUCTURES) {
    for (const mark of chartMarks(structure)) assert.ok(mark.length <= CHART_LIMITS.mark);
  }
});

test("the chart runs as long as the click, wherever Drum charts can say so", () => {
  let compared = 0;
  for (const roll of everyRoll()) {
    const song = songFromRoll(roll);
    const { own, sig } = chartSig(roll);
    const notices = chartNotices(roll);
    if (!own) {
      assert.equal(song.sig, "4/4");
      // The quarter note at the speed of the click: 160 eighths a minute in 11/8 is 80 quarters.
      const under = Number(roll.meter.split("/")[1]) || 4;
      assert.equal(song.bpm, Math.min(300, Math.max(30, Math.round((roll.bpm * 4) / under))));
      if (roll.meter !== "free") assert.match(song.sections[0].cue, new RegExp(`^Really in ${roll.meter}, so ignore the 4/4 accent\\.`));
      assert.ok(notices[0].startsWith("Drum charts has no "), notices[0]);
      assert.match(song.notes, roll.meter === "free" ? /Free time, shown here as 4\/4/ : new RegExp(`Really in ${roll.meter}, shown here as 4/4`));
      assert.equal(song.sections[0].groove, null);
      continue;
    }
    if (pulseTempo(roll.bpm, roll.meter, sig) !== song.bpm) {
      assert.ok(notices.some((n) => n.includes("its running time comes out wrong")), `${roll.meter} ${roll.bpm}`);
      assert.match(song.notes, /True tempo is \d+; 30 is as far as this page goes/);
      assert.match(song.sections[0].cue, /^True tempo is \d+\. /, "said in the cue too, which the Play page shows");
      continue;
    }
    const click = rollSeconds(roll);
    const chart = seconds(song);
    assert.ok(Math.abs(chartSeconds(song) - chart) < 1e-6, "Bones and the page work the running time out alike");
    assert.ok(Math.abs(chart - click) / click < 0.02, `${roll.style.name} ${roll.meter} ${roll.bpm}: click ${click}s, chart ${chart}s`);
    compared += 1;
  }
  assert.ok(compared > 100);
});

test("the notices say what changes, and say nothing when nothing does", () => {
  const base = rollAll({}, NO_LOCKS, seeded("notices"));
  const plain = { ...base, style: STYLES[0], meter: "4/4", bpm: 150, groove: grooveById("twinkle-dad") };
  assert.deepEqual(chartNotices(plain), []);
  assert.deepEqual(chartNotices({ ...plain, groove: grooveById("feathers") }), [
    "This groove is in triplets, so the chart is written in 12/8. The four beats and the tempo stay the same.",
  ]);
  assert.deepEqual(chartNotices({ ...plain, meter: "6/8", groove: grooveById("waltz-with-a-limp") }), [
    "Bones's click counts 6/8 in eighth notes and Drum charts counts the pulse, so 150 here is 50 there. Same speed.",
  ]);
  assert.deepEqual(chartNotices({ ...plain, meter: "7/4", groove: grooveById("seven-day-week") }), []);
  assert.deepEqual(chartNotices({ ...plain, meter: "11/8", groove: grooveById("elevenses") }), [
    "Drum charts has no 11/8, so the chart comes in as 4/4 with the real meter in its note. Bar counts are right; its running time is not. Its tempo is the quarter note, 75, which is the same speed as 150 here.",
    "The groove's grid stays in Bones; its name and note go across.",
  ]);
  assert.equal(chartNotices({ ...plain, meter: "free", groove: null }).length, 1);
});

test("7/4 and 9/8 go across in their own meter, with the grid and at the right speed", () => {
  const base = rollAll({}, NO_LOCKS, seeded("sevens"));
  const seven = songFromRoll({ ...base, style: STYLES[2], meter: "7/4", bpm: 120, groove: grooveById("seven-day-week") });
  assert.equal(seven.sig, "7/4");
  assert.equal(seven.bpm, 120);
  // The bank writes this one in eighth notes; the chart's grid is in sixteenths.
  assert.deepEqual(seven.sections[0].groove.sn.map((v, i) => (v ? i : -1)).filter((i) => i >= 0), [4, 12, 20, 24]);
  assert.ok(!/shown here as/.test(seven.notes));
  const nine = songFromGroove(grooveById("nine-lives"));
  assert.equal(nine.sig, "9/8");
  assert.equal(nine.bpm, 88);
  // Eight bars of nine eighth notes at 132 quarter notes a minute.
  assert.ok(Math.abs(seconds(taken(nine)) - (8 * 4.5 * 60) / 132) < 0.01);
  assert.match(nine.sections[0].cue, /clicks 9\/8 in threes/);
});

test("a triplet groove's song is in 12/8 with its grid on the first section", () => {
  const base = rollAll({}, NO_LOCKS, seeded("triplets"));
  const song = songFromRoll({ ...base, style: STYLES[2], meter: "4/4", bpm: 132, groove: grooveById("feathers") });
  assert.equal(song.sig, "12/8");
  assert.equal(song.bpm, 132);
  assert.equal(song.sections[0].groove.hh.length, 24);
});

test("a groove on its own is one eight-bar section at its home tempo, where Drum charts has its meter", () => {
  for (const g of GROOVES) {
    const song = songFromGroove(g);
    if (!chartGrid(g)) {
      assert.equal(song, null, g.name);
      continue;
    }
    assert.deepEqual(taken(song), song, g.name);
    assert.equal(song.title, g.name);
    // 9/8 is the one meter the two count differently: 132 quarter notes a minute is 88 dotted quarters.
    assert.equal(song.bpm, g.meter === "9/8" ? Math.round((g.bpm * 2) / 3) : g.bpm);
    assert.equal(song.sections.length, 1);
    assert.equal(song.sections[0].bars, 8);
  }
});

test("the backup text is what the paste box accepts, one song at a time", () => {
  const roll = { ...rollAll({}, NO_LOCKS, seeded("paste")), style: STYLES[1], meter: "7/8", bpm: 160, structure: STRUCTURES[4], rule: RULES[3], layer: LAYERS[2], groove: grooveById("seven-dwarfs") };
  const text = backupText(songFromRoll(roll));
  const added = paste(text);
  assert.equal(added.length, 1);
  assert.equal(added[0].title, "Math rock: Palindrome");
  assert.equal(added[0].sig, "7/8");
  assert.equal(added[0].bpm, 80);
  assert.deepEqual(added[0].sections.map((s) => s.bars), [12, 12, 16, 12, 12]);
  assert.deepEqual(added[0].sections[0].groove.sn, [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0]);
  assert.throws(() => paste("not a backup"));
});
