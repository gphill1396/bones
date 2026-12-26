/* What the Drum charts page does with a pasted backup, copied from its script so the tests can
   hold Bones to it without the page. If Drum charts changes how it reads a backup, change this
   copy to match and see what Bones has to do about it. Ids are left out: the page makes its own.

   This is the page as it stood on the evening of Dec 25, 2026. Fields it has that Bones never sends
   (key, status, transitions and the like) are left out here; the page fills them with blanks. */

// groups: how the click counts a bar. pulseQ: quarter notes in one beat of the tempo.
const meter = (num, den, groups, pulseQ) => ({ num, den, groups, pulseQ, steps: (num * 16) / den, beats: (num * 4) / den / pulseQ });
const ones = (n) => Array(n).fill(1);

export const SIGS = {
  "4/4": meter(4, 4, ones(4), 1), "3/4": meter(3, 4, ones(3), 1), "2/4": meter(2, 4, ones(2), 1), "5/4": meter(5, 4, ones(5), 1),
  "6/4": meter(6, 4, ones(6), 1), "7/4": meter(7, 4, ones(7), 1),
  "6/8": meter(6, 8, [3, 3], 1.5), "9/8": meter(9, 8, [3, 3, 3], 1.5), "12/8": meter(12, 8, [3, 3, 3, 3], 1.5),
  "5/8": meter(5, 8, [3, 2], 1), "7/8": meter(7, 8, [2, 2, 3], 1),
};

const clamp = (n, lo, hi, d) => {
  n = Math.round(Number(n));
  return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

function fitGroove(song, g) {
  const n = (SIGS[song.sig] || SIGS["4/4"]).steps;
  const fit = (a) => {
    a = (a || []).slice(0, n).map((v) => (Number(v) ? 1 : 0));
    while (a.length < n) a.push(0);
    return a;
  };
  return { hh: fit(g && g.hh), sn: fit(g && g.sn), kk: fit(g && g.kk) };
}

/** The page's `tidy`: what a song looks like once Drum charts has taken it in. */
export function tidy(raw) {
  const s = {
    title: String(raw.title || "Untitled song").slice(0, 120),
    artist: String(raw.artist || "").slice(0, 120),
    bpm: clamp(raw.bpm, 30, 300, 120),
    sig: SIGS[raw.sig] ? raw.sig : "4/4",
    notes: String(raw.notes || "").slice(0, 2000),
    sections: [],
  };
  (Array.isArray(raw.sections) ? raw.sections : []).slice(0, 80).forEach((x) => {
    if (!x || typeof x !== "object") return;
    s.sections.push({
      name: String(x.name || "").slice(0, 60),
      mark: String(x.mark || "").slice(0, 4),
      bars: x.bars === undefined || x.bars === null || x.bars === "" ? 8 : clamp(x.bars, 0, 128, 8),
      repeat: clamp(x.repeat, 1, 16, 1),
      cue: String(x.cue || "").slice(0, 600),
      groove: x.groove ? fitGroove(s, x.groove) : null,
    });
  });
  return s;
}

/** The page's paste button: the songs it would add from this text. Throws where the page says the text is not a backup. */
export function paste(text) {
  const raw = JSON.parse(text);
  const list = Array.isArray(raw) ? raw : raw && Array.isArray(raw.songs) ? raw.songs : [raw];
  const added = list.filter((r) => r && Array.isArray(r.sections)).map(tidy);
  if (!added.length) throw new Error("none");
  return added;
}

/** The page's running time for a song, in seconds. */
export function seconds(song) {
  const perBar = ((SIGS[song.sig] || SIGS["4/4"]).beats * 60) / (song.bpm || 120);
  return song.sections.reduce((sum, s) => sum + s.bars * s.repeat, 0) * perBar;
}
