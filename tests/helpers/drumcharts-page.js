/* What the Drum charts page does with a pasted backup, copied from its script so the tests can
   hold Bones to it without the page. If Drum charts changes how it reads a backup, change this
   copy to match and see what Bones has to do about it. Ids are left out: the page makes its own.

   This is the page's first version. The page has since grown fields Bones does not send and made
   room for longer notes (2,000 characters) and cues (600), so anything that fits here fits there. */

export const SIGS = {
  "4/4": { beats: 4, steps: 16, group: 4 }, "3/4": { beats: 3, steps: 12, group: 4 }, "2/4": { beats: 2, steps: 8, group: 4 },
  "5/4": { beats: 5, steps: 20, group: 4 }, "6/8": { beats: 2, steps: 12, group: 6 }, "12/8": { beats: 4, steps: 24, group: 6 },
  "7/8": { beats: 3.5, steps: 14, group: 4 },
};

const clamp = (n, lo, hi, d) => {
  n = Math.round(Number(n));
  return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

function fitGroove(song, g) {
  const n = (SIGS[song.sig] || SIGS["4/4"]).steps;
  const fit = (a) => {
    a = (a || []).slice(0, n);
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
    notes: String(raw.notes || "").slice(0, 600),
    sections: [],
  };
  (Array.isArray(raw.sections) ? raw.sections : []).slice(0, 80).forEach((x) => {
    const sec = {
      name: String(x.name || "").slice(0, 60),
      mark: String(x.mark || "").slice(0, 4),
      bars: clamp(x.bars, 1, 128, 8),
      repeat: clamp(x.repeat, 1, 16, 1),
      cue: String(x.cue || "").slice(0, 200),
      groove: null,
    };
    if (x.groove) {
      const bits = (a) => (a || []).map(Number).map(Boolean).map(Number);
      sec.groove = fitGroove(s, { hh: bits(x.groove.hh), sn: bits(x.groove.sn), kk: bits(x.groove.kk) });
    }
    s.sections.push(sec);
  });
  return s;
}

/** The page's paste button: the songs it would add from this text. Throws where the page says the text is not a backup. */
export function paste(text) {
  const raw = JSON.parse(text);
  const list = Array.isArray(raw) ? raw : raw && Array.isArray(raw.songs) ? raw.songs : [raw];
  const added = [];
  list.forEach((r) => {
    if (!r || !Array.isArray(r.sections)) return;
    added.push(tidy(r));
  });
  if (!added.length) throw new Error("none");
  return added;
}

/** The page's running time for a song, in seconds. */
export function seconds(song) {
  const perBar = ((SIGS[song.sig] || SIGS["4/4"]).beats * 60) / (song.bpm || 120);
  return song.sections.reduce((sum, s) => sum + s.bars * s.repeat, 0) * perBar;
}
