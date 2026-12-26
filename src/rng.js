/* Random numbers that can be repeated.
   The roller keeps using Math.random. The daily thought passes a generator seeded by the date,
   so one date always gives one answer, in every browser and in the build. */

/** A 32-bit number from a string (FNV-1a). */
export function hashSeed(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A seeded generator (mulberry32). Returns a function that gives numbers from 0 up to, not including, 1. */
export function seeded(seed) {
  let a = (typeof seed === "string" ? hashSeed(seed) : seed) >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(list, rng = Math.random) {
  return list[Math.floor(rng() * list.length)];
}

export function between(low, high, rng = Math.random) {
  return low + Math.floor(rng() * (high - low + 1));
}

/** The numbers 0 to count - 1 in an order set by the generator (Fisher-Yates). */
export function shuffled(count, rng = Math.random) {
  const order = [];
  for (let i = 0; i < count; i++) order.push(i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const held = order[i];
    order[i] = order[j];
    order[j] = held;
  }
  return order;
}
