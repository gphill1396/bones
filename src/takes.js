/* Saved takes: what a take holds and how the list is kept in the browser.
   The storage key and the shape of a take are the ones the first version used, so its takes load
   unchanged. A take saved now also carries its starting groove's name; nothing was renamed or removed. */

export const TAKES_KEY = "bones:takes";
export const MAX_TAKES = 60;

/** The saved list, or an empty one when there is none, it cannot be read, or it is not a list.
    `storage` is the browser's localStorage, or anything with the same getItem and setItem. */
export function loadTakes(storage) {
  try {
    const raw = storage.getItem(TAKES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

/** True when the list was stored. */
export function storeTakes(storage, takes) {
  try {
    storage.setItem(TAKES_KEY, JSON.stringify(takes));
    return true;
  } catch (e) {
    return false;
  }
}

/** A take made from the roll on screen and the note typed under it. */
export function takeFrom(roll, note, now = new Date()) {
  const take = {
    id: now.getTime(),
    date: now.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    style: roll.style.name,
    bpm: roll.bpm,
    meter: roll.meter,
    structure: roll.structure.name,
    rule: roll.rule,
    layer: roll.layer,
    tonal: roll.tonal,
    note: String(note || "").trim(),
  };
  if (roll.groove) take.groove = roll.groove.name;
  return take;
}

/** The list with a take added at the top: newest first, held to the most recent sixty. */
export function withTake(takes, take) {
  return [take, ...takes].slice(0, MAX_TAKES);
}
