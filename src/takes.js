/* Saved takes: what a take holds and how the list is kept in the browser.
   The storage key and the shape of a take are the ones the first version used, so its takes load
   unchanged. A take saved now also carries its starting groove's name; nothing was renamed or removed. */

export const TAKES_KEY = "bones:takes";
export const MAX_TAKES = 60;

/** The saved list, or null when there is none, it cannot be read, or it is not a list. An empty list
    means every take was deleted, which is not the same as having nothing to read.
    `storage` is the browser's localStorage, or anything with the same getItem and setItem. */
export function readTakes(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(TAKES_KEY));
    return Array.isArray(parsed) ? parsed : null;
  } catch (e) {
    return null;
  }
}

/** The saved list, or an empty one when there is nothing to read. */
export function loadTakes(storage) {
  return readTakes(storage) || [];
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

/** The list to keep after a change, newest first and held to the most recent sixty.
    Another tab may have saved or deleted since this one looked, so it starts from what is stored now
    and puts this page's own unstored changes on top: takes added and ids deleted. When nothing can be
    read it starts from the list on screen, so those takes are not lost with it. */
export function mergeTakes(stored, shown, { added = [], deleted = [] } = {}) {
  const list = stored || shown;
  const have = new Set(list.map((t) => t && t.id));
  return [...added.filter((t) => !have.has(t.id)), ...list].filter((t) => !(t && deleted.includes(t.id))).slice(0, MAX_TAKES);
}
