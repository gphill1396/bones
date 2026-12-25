/* The roll: what gets picked, and what a lock holds.
   Every function takes the random source as its last argument, so the roller can use Math.random
   and the daily thought can pass a generator seeded by the date. */

import { STYLES, STRUCTURES, RULES, LAYERS, TONAL } from "./data.js";
import { groovesFor } from "./grooves.js";
import { pick, between } from "./rng.js";

export const NO_LOCKS = { style: false, bpm: false, meter: false, structure: false, rule: false, groove: false, layer: false, tonal: false };

/** Every meter some style can roll. A groove written in any other meter is in the bank but never rolled. */
export const ROLLED_METERS = Array.from(new Set(STYLES.flatMap((s) => s.meters)));

function tonalSeed(rng) {
  return `${pick(TONAL.keys, rng)} ${pick(TONAL.modes, rng)}`;
}

/** The grooves in a meter that sit near a tempo: within a quarter of it either way, and never
    fewer than the three closest. Only meters counted in quarter notes are compared, because there
    the roll's tempo and a groove's home tempo mean the same thing; any other meter gets them all. */
export function groovesNear(meter, bpm) {
  const all = groovesFor(meter);
  if (!/\/4$/.test(meter) || !Number.isFinite(bpm) || all.length <= 3) return all;
  const byDistance = all.slice().sort((a, b) => Math.abs(a.bpm - bpm) - Math.abs(b.bpm - bpm));
  const near = byDistance.filter((g) => Math.abs(g.bpm - bpm) <= bpm * 0.25);
  return near.length >= 3 ? near : byDistance.slice(0, 3);
}

/** A starting groove in this meter, or null when the bank has none (free time, for one).
    A roll passes its tempo and gets a groove written near it. A reroll of the groove alone passes
    the groove showing now instead, and gets any other groove in the meter. */
export function rollGroove(meter, rng = Math.random, { bpm = null, showing = null } = {}) {
  const all = bpm === null ? groovesFor(meter) : groovesNear(meter, bpm);
  const choices = showing && all.length > 1 ? all.filter((g) => g.id !== showing.id) : all;
  return choices.length ? pick(choices, rng) : null;
}

/** A locked groove holds the meter it is written in, the way any other lock holds its own value.
    With no groove showing (free time) there is nothing to hold, so that lock does nothing. */
function meterHeld(prev, locks) {
  return Boolean(locks.meter || (locks.groove && prev.groove));
}

/** Rolls everything that is not locked. */
export function rollAll(prev, locks, rng = Math.random) {
  const style = locks.style ? prev.style : pick(STYLES, rng);
  const meter = meterHeld(prev, locks) ? prev.meter : pick(style.meters, rng);
  const bpm = locks.bpm ? prev.bpm : between(style.bpm[0], style.bpm[1], rng);
  return {
    style,
    meter,
    bpm,
    structure: locks.structure ? prev.structure : pick(STRUCTURES, rng),
    rule: locks.rule ? prev.rule : pick(RULES, rng),
    groove: locks.groove && prev.groove ? prev.groove : rollGroove(meter, rng, { bpm }),
    layer: locks.layer ? prev.layer : pick(LAYERS, rng),
    tonal: locks.tonal ? prev.tonal : tonalSeed(rng),
  };
}

/** Rerolls one row. A new style brings its own meter and tempo unless those are held,
    and the groove follows the meter unless the groove is locked. */
export function rollOne(prev, key, locks, rng = Math.random) {
  if (key === "style") {
    const style = pick(STYLES, rng);
    const meter = meterHeld(prev, locks) ? prev.meter : pick(style.meters, rng);
    const bpm = locks.bpm ? prev.bpm : between(style.bpm[0], style.bpm[1], rng);
    return {
      ...prev,
      style,
      meter,
      bpm,
      groove: meter === prev.meter ? prev.groove || null : rollGroove(meter, rng, { bpm }),
    };
  }
  if (key === "bpm") return { ...prev, bpm: between(prev.style.bpm[0], prev.style.bpm[1], rng) };
  if (key === "meter") {
    const meter = meterHeld(prev, locks) ? prev.meter : pick(prev.style.meters, rng);
    return { ...prev, meter, groove: meter === prev.meter ? prev.groove || null : rollGroove(meter, rng, { bpm: prev.bpm }) };
  }
  if (key === "structure") return { ...prev, structure: pick(STRUCTURES, rng) };
  if (key === "rule") return { ...prev, rule: pick(RULES, rng) };
  if (key === "groove") return { ...prev, groove: rollGroove(prev.meter, rng, { showing: prev.groove }) };
  if (key === "layer") return { ...prev, layer: pick(LAYERS, rng) };
  if (key === "tonal") return { ...prev, tonal: tonalSeed(rng) };
  return prev;
}

/** A roll built around one groove. The groove and its meter are fixed. The style is one that
    can roll that meter, or any style when none can. In meters counted in quarter notes, where a
    groove's home tempo and the roll's tempo mean the same thing, the style is one whose tempo
    range holds the groove's home tempo and the roll starts at that tempo; when no style's range
    holds it, or the meter is counted another way, the tempo comes from the style as usual. */
export function rollAround(groove, rng = Math.random) {
  const inMeter = STYLES.filter((s) => s.meters.includes(groove.meter));
  let pool = inMeter.length ? inMeter : STYLES;
  let bpm = null;
  if (/\/4$/.test(groove.meter)) {
    const holding = pool.filter((s) => groove.bpm >= s.bpm[0] && groove.bpm <= s.bpm[1]);
    if (holding.length) {
      pool = holding;
      bpm = groove.bpm;
    }
  }
  const style = pick(pool, rng);
  return {
    style,
    meter: groove.meter,
    bpm: bpm === null ? between(style.bpm[0], style.bpm[1], rng) : bpm,
    structure: pick(STRUCTURES, rng),
    rule: pick(RULES, rng),
    groove,
    layer: pick(LAYERS, rng),
    tonal: tonalSeed(rng),
  };
}

/** Bars in a structure. */
export function totalBars(structure) {
  return structure.map.reduce((sum, [, bars]) => sum + bars, 0);
}
