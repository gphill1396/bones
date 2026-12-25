/* The daily thought: one music idea per calendar date, picked from Bones's own lists.
   The date decides everything, so every browser and the files in daily/ agree on what a day holds.
   Three kinds take turns: a songwriting prompt (a whole roll), a groove to learn, a technique (one groove rule).
   Rules and grooves each go through their whole list before one comes round again. */

import { RULES } from "./data.js";
import { GROOVES, grooveText } from "./grooves.js";
import { rollAll, totalBars, NO_LOCKS } from "./roll.js";
import { seeded, shuffled } from "./rng.js";
import { SITE_URL } from "./site.js";

export const KINDS = ["prompt", "groove", "rule"];
export const KIND_LABELS = { prompt: "Songwriting prompt", groove: "Groove to learn", rule: "Technique" };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const two = (n) => String(n).padStart(2, "0");

/** A Date as YYYY-MM-DD in the viewer's own time zone: "today" means the day on their calendar. */
export function dateKey(date) {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** True for a real calendar date written YYYY-MM-DD. */
export function isDateKey(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text));
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/** Whole days since 1970-01-01, the same number everywhere for one date. */
export function dayNumber(key) {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

/** The date some days before or after. */
export function shiftDate(key, days) {
  const d = new Date((dayNumber(key) + days) * 86400000);
  return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`;
}

/** "Friday, December 25, 2026". Spelled out here, not by the browser, so every reader gets the same words. */
export function longDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday}, ${MONTHS[m - 1]} ${d}, ${y}`;
}

/** "Fri Dec 25" */
export function shortDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday.slice(0, 3)} ${MONTHS[m - 1].slice(0, 3)} ${d}`;
}

/** Which item of a list a turn lands on. Each lap of the list is shuffled on its own seed, so
    nothing repeats inside a lap, and a lap never opens with the item the last one closed on. */
export function lapPick(turn, length, salt) {
  const lap = Math.floor(turn / length);
  const at = ((turn % length) + length) % length;
  const order = shuffled(length, seeded(`${salt}:${lap}`));
  if (length > 2) {
    const before = shuffled(length, seeded(`${salt}:${lap - 1}`));
    if (order[0] === before[length - 1]) {
      order[0] = order[1];
      order[1] = before[length - 1];
    }
  }
  return order[at];
}

function sentence(text) {
  const trimmed = String(text).trim();
  return /[.!?]$/.test(trimmed) ? trimmed : trimmed + ".";
}

function promptThought(key) {
  const roll = rollAll({}, NO_LOCKS, seeded(`bones:prompt:${key}`));
  const where = roll.meter === "free" ? "in free time" : `in ${roll.meter}`;
  const parts = [
    `Write one today: ${roll.style.name} at ${roll.bpm} BPM ${where}.`,
    `Feel: ${sentence(roll.style.feel)}`,
    `Structure: ${roll.structure.name}, ${totalBars(roll.structure)} bars.`,
    `Groove rule: ${sentence(roll.rule)}`,
    `Next layer: ${sentence(roll.layer)}`,
    `Tonal seed: ${sentence(roll.tonal)}`,
  ];
  if (roll.groove) parts.push(`Starting groove: ${roll.groove.name}.`);
  return {
    title: `${roll.style.name}, ${roll.bpm} BPM ${where}`,
    text: parts.join(" "),
    body: "",
    rows: [
      ["Feel", roll.style.feel],
      ["Structure", `${roll.structure.name}, ${totalBars(roll.structure)} bars`],
      ["Groove rule", roll.rule],
      ["Next layer", roll.layer],
      ["Tonal seed", roll.tonal],
      ["Starting groove", roll.groove ? roll.groove.name : "None in free time"],
    ],
    grid: roll.groove ? grooveText(roll.groove) : "",
    roll,
    groove: roll.groove || null,
    rule: roll.rule,
  };
}

function grooveThought(turn) {
  const groove = GROOVES[lapPick(turn, GROOVES.length, "bones:groove")];
  return {
    title: groove.name,
    text: `Learn this one: ${groove.name}, ${groove.label} at ${groove.bpm} BPM. ${sentence(groove.note)}`,
    body: `${groove.label} at ${groove.bpm} BPM. ${sentence(groove.note)}`,
    rows: [],
    grid: grooveText(groove),
    roll: null,
    groove,
    rule: null,
  };
}

function ruleThought(turn) {
  const rule = RULES[lapPick(turn, RULES.length, "bones:rule")];
  return {
    title: rule,
    text: `Technique for today: ${sentence(rule)} Play a song or a groove you already know and hold that rule from start to finish.`,
    body: "Play a song or a groove you already know and hold this rule from start to finish.",
    rows: [],
    grid: "",
    roll: null,
    groove: null,
    rule,
  };
}

/** The thought for a date. `text` is the whole thought as sentences, for anything that prints it.
    `body` and `rows` are the same words laid out for the page, under the title. `roll`, `groove`
    and `rule` are there for the page's buttons. */
export function dailyThought(key) {
  const day = dayNumber(key);
  const kind = KINDS[((day % KINDS.length) + KINDS.length) % KINDS.length];
  const turn = Math.floor(day / KINDS.length);
  const body = kind === "prompt" ? promptThought(key) : kind === "groove" ? grooveThought(turn) : ruleThought(turn);
  return { date: key, day: longDate(key), kind, label: KIND_LABELS[kind], url: `${SITE_URL}?daily=${key}`, ...body };
}

/** The same thought as plain data, for the files in daily/ and anything else that reads it without the app. */
export function thoughtData(thought) {
  const out = { date: thought.date, day: thought.day, kind: thought.kind, label: thought.label, title: thought.title, text: thought.text };
  if (thought.grid) out.grid = thought.grid;
  if (thought.kind === "prompt") {
    const r = thought.roll;
    out.roll = {
      style: r.style.name,
      bpm: r.bpm,
      meter: r.meter,
      structure: r.structure.name,
      bars: totalBars(r.structure),
      rule: r.rule,
      layer: r.layer,
      tonal: r.tonal,
      groove: r.groove ? r.groove.name : null,
    };
  }
  if (thought.kind === "groove") out.groove = { name: thought.groove.name, meter: thought.groove.label, bpm: thought.groove.bpm };
  out.url = thought.url;
  return out;
}

/** The thought as text to paste somewhere: the words, the grid if there is one, and the link. */
export function thoughtText(thought) {
  return [`${thought.label}, ${thought.day}`, thought.text, thought.grid, thought.url].filter(Boolean).join("\n\n");
}

/** Every date in a month ("2026-12"), in order. */
export function datesInMonth(month) {
  const out = [];
  for (let key = `${month}-01`; isDateKey(key) && key.slice(0, 7) === month; key = shiftDate(key, 1)) out.push(key);
  return out;
}

/** The months from one to another, both included: monthsBetween("2026-12", "2027-02") is three months. */
export function monthsBetween(from, through) {
  const out = [];
  let [y, m] = from.split("-").map(Number);
  const [ty, tm] = through.split("-").map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${two(m)}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

/** What goes in daily/<month>.json. */
export function monthFile(month) {
  const days = {};
  for (const key of datesInMonth(month)) days[key] = thoughtData(dailyThought(key));
  return {
    app: "Bones",
    about: "One music thought a day, picked by date from Bones's own lists. The app shows the same thought at each entry's url.",
    month,
    days,
  };
}

/** What goes in daily/index.json. */
export function indexFile(from, through) {
  return {
    app: "Bones",
    about: "One music thought a day. Each month is its own file, keyed by date.",
    pattern: `${SITE_URL}daily/YYYY-MM.json`,
    today: `${SITE_URL}?daily`,
    from,
    through,
    months: monthsBetween(from, through),
  };
}

/** Reads the view from the page's query string: null for the roller, or the date the daily view shows. */
export function dailyFromSearch(search, today) {
  let params;
  try {
    params = new URLSearchParams(search || "");
  } catch (e) {
    return null;
  }
  if (!params.has("daily")) return null;
  const asked = params.get("daily");
  return isDateKey(asked) ? asked : today;
}
