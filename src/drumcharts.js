/* Bones to Drum charts.
   Drum charts takes a pasted backup: JSON with a `songs` list, each song a title, tempo, time
   signature, one note and its sections (name, bars, repeat, cue and an optional groove grid of
   0s and 1s for hi-hat, snare and kick). These functions build that text from a roll or a groove.
   Nothing here talks to Drum charts: the text goes on the clipboard and is pasted there by hand. */

import { totalBars } from "./roll.js";

/* The time signatures Drum charts can hold, with its beats to a bar and steps in its grid.
   Worked out from the METERS table in the Drum charts page as it stood on Dec 25, 2026, when it had
   gained 7/4, 9/8, 6/4 and 5/8. If it gains another, add it here and grooves in that meter start
   carrying their grid across. */
export const CHART_SIGS = {
  "4/4": { beats: 4, steps: 16 },
  "3/4": { beats: 3, steps: 12 },
  "2/4": { beats: 2, steps: 8 },
  "5/4": { beats: 5, steps: 20 },
  "6/4": { beats: 6, steps: 24 },
  "7/4": { beats: 7, steps: 28 },
  "6/8": { beats: 2, steps: 12 },
  "9/8": { beats: 3, steps: 18 },
  "12/8": { beats: 4, steps: 24 },
  "5/8": { beats: 2.5, steps: 10 },
  "7/8": { beats: 3.5, steps: 14 },
};

/* Limits Drum charts applies to what it is given. Text past these is cut off there, so it is kept short here.
   A rehearsal mark is four characters at most. */
export const CHART_LIMITS = { title: 120, artist: 120, notes: 2000, name: 60, cue: 600, bars: 128, mark: 4 };

function clampTempo(bpm) {
  return Math.max(30, Math.min(300, Math.round(bpm)));
}

/** The groove's grid as Drum charts stores it, or null when Drum charts has no grid for its meter.
    A triplet groove in 4/4 is written as 12/8, which has the same four beats and room for the triplets.
    Drum charts' grid only knows hit or rest, so ghost notes and open hats become plain hits. */
export function chartGrid(groove) {
  const sig = groove.triplets ? "12/8" : groove.meter;
  const shape = CHART_SIGS[sig];
  if (!shape) return null;
  const stretch = shape.steps / groove.hh.length;
  if (stretch !== 1 && stretch !== 2) return null;
  const row = (text) => {
    const out = [];
    for (const mark of text) {
      out.push(mark === "-" ? 0 : 1);
      if (stretch === 2) out.push(0);
    }
    return out;
  };
  return { sig, hh: row(groove.hh), sn: row(groove.sn), kk: row(groove.kk) };
}

/** The cue line that travels with a groove: its name, its note, and what the grid could not carry. */
export function chartCue(groove) {
  const grid = chartGrid(groove);
  let cue = `${groove.name}: ${groove.note}`;
  if (!grid) return `${cue} Its grid stays in Bones: Drum charts has no ${groove.meter}.`;
  const ghosts = groove.sn.includes("g");
  const open = groove.hh.includes("O");
  if (ghosts && open) cue += " Ghost notes and open hats show as plain hits here.";
  else if (ghosts) cue += " Ghost notes show as plain hits here.";
  else if (open) cue += " The open hat shows as a plain hit here.";
  if (groove.top === "RD" && !/ride/i.test(groove.note)) cue += " The top row is the ride.";
  if (groove.meter === "9/8") cue += " Drum charts clicks 9/8 in threes, so follow the grid.";
  return cue;
}

/** The roll's tempo as Drum charts counts it, before Drum charts' own limits.
    Bones's click counts the top number of the meter (six clicks a bar in 6/8). Drum charts counts
    the pulse (two a bar in 6/8). This keeps the speed and changes the number: 150 in 6/8 becomes 50. */
export function pulseTempo(bpm, meter, sig) {
  const top = parseInt(String(meter).split("/")[0], 10);
  const shape = CHART_SIGS[sig];
  if (!Number.isFinite(top) || !shape) return Math.round(bpm);
  return Math.round((bpm * shape.beats) / top);
}

function pulseExact(bpm, meter, sig) {
  return Number.isInteger((bpm * CHART_SIGS[sig].beats) / parseInt(String(meter).split("/")[0], 10));
}

/** The tempo the chart will carry: the pulse tempo, held inside the 30 to 300 Drum charts allows. */
export function chartTempo(bpm, meter, sig) {
  return clampTempo(pulseTempo(bpm, meter, sig));
}

/** Which signature a roll's chart is written in, and whether that is the roll's own meter. */
export function chartSig(roll) {
  const grid = roll.groove ? chartGrid(roll.groove) : null;
  if (roll.meter === "4/4" && grid && grid.sig === "12/8") return { sig: "12/8", own: true, triplets: true };
  if (CHART_SIGS[roll.meter]) return { sig: roll.meter, own: true, triplets: false };
  return { sig: "4/4", own: false, triplets: false };
}

/** The tempo of a chart written in 4/4 because Drum charts lacks the meter: the quarter note at the
    speed the roll's click counts eighths or sixteenths, so 160 in 11/8 becomes 80. */
function standInTempo(roll) {
  const under = parseInt(String(roll.meter).split("/")[1], 10);
  return Math.round(Number.isFinite(under) ? (roll.bpm * 4) / under : roll.bpm);
}

/** What the player needs to know while the chart is running, or "". It leads the first section's cue,
    because the song's note is not on the Play page. */
function playWarning(roll) {
  const { sig, own } = chartSig(roll);
  if (roll.meter === "free") return "Free time: leave the click off.";
  const pulse = own ? pulseTempo(roll.bpm, roll.meter, sig) : standInTempo(roll);
  const slow = pulse !== clampTempo(pulse) ? ` True tempo is ${pulse}.` : "";
  return own ? slow.trim() : `Really in ${roll.meter}, so ignore the 4/4 accent.${slow}`;
}

/** Plain sentences about what changes on the way across, shown before the copy. Empty when nothing does. */
export function chartNotices(roll) {
  const { sig, own, triplets } = chartSig(roll);
  const out = [];
  if (!own) {
    out.push(
      roll.meter === "free"
        ? "Drum charts has no free time, so the chart comes in as 4/4 with a note saying so. Treat its bar counts as a rough guide."
        : `Drum charts has no ${roll.meter}, so the chart comes in as 4/4 with the real meter in its note. Bar counts are right; its running time is not. ${
            standInTempo(roll) === clampTempo(standInTempo(roll))
              ? `Its tempo is the quarter note, ${standInTempo(roll)}, which is the same speed as ${roll.bpm} here.`
              : `The true quarter note is ${standInTempo(roll)}, slower than Drum charts goes, so the chart says ${clampTempo(standInTempo(roll))}.`
          }`
    );
    if (roll.groove) out.push("The groove's grid stays in Bones; its name and note go across.");
    return out;
  }
  if (triplets) out.push("This groove is in triplets, so the chart is written in 12/8. The four beats and the tempo stay the same.");
  const pulse = pulseTempo(roll.bpm, roll.meter, sig);
  const there = chartTempo(roll.bpm, roll.meter, sig);
  if (pulse !== there) {
    out.push(`Bones's click counts ${roll.meter} in eighth notes, which is ${pulse} a minute the way Drum charts counts. Drum charts stops at ${there}, so the chart says ${there} and its running time comes out wrong.`);
  } else if (there !== roll.bpm) {
    out.push(`Bones's click counts ${roll.meter} in eighth notes and Drum charts counts the pulse, so ${roll.bpm} here is ${there} there. ${pulseExact(roll.bpm, roll.meter, sig) ? "Same speed." : "Same speed, to the nearest whole number."}`);
  }
  return out;
}

function sentence(text) {
  const trimmed = String(text).trim();
  return /[.!?]$/.test(trimmed) ? trimmed : trimmed + ".";
}

/** The rehearsal mark each section of a structure asks for, or "" to let Drum charts letter it.
    Drum charts letters sections A, B, C in order, so a structure written in letters (A B C B A)
    would have its second B boxed as D, and one written in numerals (I to V) would be boxed A to E.
    When any section is named by one capital letter, every section whose name fits in a mark keeps
    its name as its mark, and the form reads as it was written. */
export function chartMarks(structure) {
  const lettered = structure.map.some(([name]) => /^[A-Z]$/.test(String(name)));
  return structure.map.map(([name]) => (lettered && String(name).length <= CHART_LIMITS.mark ? String(name) : ""));
}

/** A roll as a Drum charts song: the structure becomes the sections, the groove goes on the first one. */
export function songFromRoll(roll) {
  const { sig, own, triplets } = chartSig(roll);
  const groove = roll.groove || null;
  const grid = groove && own ? chartGrid(groove) : null;
  const fits = grid && grid.sig === sig;

  const notes = ["Rolled in Bones."];
  if (!own) {
    notes.push(
      roll.meter === "free"
        ? "Free time, shown here as 4/4: bar counts are a rough guide."
        : `Really in ${roll.meter}, shown here as 4/4: bar counts are right, times are not.`
    );
  }
  if (own) {
    const pulse = pulseTempo(roll.bpm, roll.meter, sig);
    const there = chartTempo(roll.bpm, roll.meter, sig);
    if (pulse !== there) notes.push(`True tempo is ${pulse}; ${there} is as far as this page goes, so its times are off.`);
  }
  if (triplets) notes.push("Rolled in 4/4 with a triplet groove, so it is written in 12/8: four beats either way.");
  const marks = chartMarks(roll.structure);
  const opening = [playWarning(roll), groove ? chartCue(groove) : ""].filter(Boolean).join(" ");
  notes.push(`Feel: ${sentence(roll.style.feel)}`);
  notes.push(`Groove rule: ${sentence(roll.rule)}`);
  notes.push(`Next layer: ${sentence(roll.layer)}`);
  notes.push(`Tonal seed: ${sentence(roll.tonal)}`);

  return {
    title: `${roll.style.name}: ${roll.structure.name}`.slice(0, CHART_LIMITS.title),
    artist: "Rolled in Bones",
    bpm: own ? chartTempo(roll.bpm, roll.meter, sig) : clampTempo(standInTempo(roll)),
    sig,
    notes: notes.join(" ").slice(0, CHART_LIMITS.notes),
    sections: roll.structure.map.map(([name, bars], i) => ({
      name: String(name).slice(0, CHART_LIMITS.name),
      mark: marks[i],
      bars,
      repeat: 1,
      cue: i === 0 ? opening.slice(0, CHART_LIMITS.cue) : "",
      groove: i === 0 && fits ? { hh: grid.hh, sn: grid.sn, kk: grid.kk } : null,
    })),
  };
}

/** One groove as a Drum charts song of a single eight-bar section, or null when Drum charts has no grid for it.
    A groove's home tempo is already in the pulse Drum charts counts, so it goes across as it is. The one
    exception is 9/8: the bank counts quarter notes there and Drum charts counts dotted quarters. */
export function songFromGroove(groove) {
  const grid = chartGrid(groove);
  if (!grid) return null;
  return {
    title: groove.name.slice(0, CHART_LIMITS.title),
    artist: "Groove from Bones",
    bpm: clampTempo(grid.sig === "9/8" ? (groove.bpm * 2) / 3 : groove.bpm),
    sig: grid.sig,
    notes: `From the Bones groove bank. Written as ${groove.label}.`.slice(0, CHART_LIMITS.notes),
    sections: [
      { name: "Groove", mark: "", bars: 8, repeat: 1, cue: chartCue(groove).slice(0, CHART_LIMITS.cue), groove: { hh: grid.hh, sn: grid.sn, kk: grid.kk } },
    ],
  };
}

/** The text Drum charts accepts under "Back up, or bring charts in". */
export function backupText(song) {
  return JSON.stringify({ songs: [song] });
}

/** How long the chart will say the song runs, in seconds, the way Drum charts works it out. */
export function chartSeconds(song) {
  const shape = CHART_SIGS[song.sig] || CHART_SIGS["4/4"];
  const bars = song.sections.reduce((sum, s) => sum + s.bars * s.repeat, 0);
  return (bars * shape.beats * 60) / song.bpm;
}

/** How long the roll runs at Bones's own click, in seconds. Not defined in free time. */
export function rollSeconds(roll) {
  const top = parseInt(String(roll.meter).split("/")[0], 10);
  if (!Number.isFinite(top)) return null;
  return (totalBars(roll.structure) * top * 60) / roll.bpm;
}
