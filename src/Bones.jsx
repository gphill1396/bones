import React, { useState, useEffect, useRef, useCallback } from "react";

/* ---------------------------------- data --------------------------------- */

const STYLES = [
  { name: "Midwest emo", bpm: [128, 168], meters: ["4/4", "4/4", "3/4", "6/8"], feel: "open hats, ride edge, let the guitar breathe" },
  { name: "Math rock", bpm: [140, 185], meters: ["7/8", "5/4", "4/4", "11/8"], feel: "angular, hits over grooves, unison stabs" },
  { name: "Jazz fusion", bpm: [96, 148], meters: ["4/4", "7/4", "5/4", "6/8"], feel: "broken time, ride carries it, snare converses" },
  { name: "Post-rock build", bpm: [72, 112], meters: ["4/4", "6/8", "3/4"], feel: "patience, then the roof comes off" },
  { name: "Motorik", bpm: [126, 152], meters: ["4/4"], feel: "hypnotic, no fills, trust the repetition" },
  { name: "Slowcore", bpm: [52, 76], meters: ["4/4", "3/4"], feel: "space between hits is the part" },
  { name: "Boom bap", bpm: [80, 96], meters: ["4/4"], feel: "behind the beat, dusty, swung 16ths" },
  { name: "Dilla drunk", bpm: [66, 92], meters: ["4/4"], feel: "hat rushing, snare dragging, on purpose" },
  { name: "Neo-soul pocket", bpm: [72, 100], meters: ["4/4", "6/8"], feel: "ghost notes everywhere, thin sticks" },
  { name: "Afrobeat", bpm: [104, 128], meters: ["4/4"], feel: "clave-anchored, shaker in your head" },
  { name: "Bossa / samba", bpm: [118, 150], meters: ["4/4", "2/4"], feel: "rim click, feet doing the talking" },
  { name: "Post-punk", bpm: [138, 172], meters: ["4/4"], feel: "driving eighths, tom-heavy, dry" },
  { name: "Shoegaze", bpm: [88, 132], meters: ["4/4", "6/8"], feel: "wash it out, big slow backbeat" },
  { name: "Sludge / doom", bpm: [54, 78], meters: ["4/4", "6/8", "12/8"], feel: "half-time weight, cymbals ringing forever" },
  { name: "Funk 16ths", bpm: [96, 118], meters: ["4/4"], feel: "one is king, everything else is decoration" },
  { name: "Breakbeat", bpm: [160, 178], meters: ["4/4"], feel: "chopped, played like a sampler" },
  { name: "2-step / garage", bpm: [130, 142], meters: ["4/4"], feel: "skipping snare, kick off the grid" },
  { name: "Emo revival / pop punk", bpm: [150, 190], meters: ["4/4"], feel: "eighth hats, big pushes, no mercy" },
  { name: "Ambient / rubato", bpm: [40, 70], meters: ["free", "4/4"], feel: "no click, mallets, cymbals as pads" },
  { name: "Gospel chops", bpm: [88, 124], meters: ["4/4", "6/8"], feel: "pocket first, chops only when earned" },
];

const STRUCTURES = [
  { name: "Loop and evolve", map: [["Seed", 8], ["+1", 8], ["+2", 16], ["Strip", 8], ["Peak", 16]] },
  { name: "Standard pop", map: [["Intro", 4], ["Verse", 16], ["Chorus", 16], ["Verse", 16], ["Chorus", 16], ["Bridge", 8], ["Chorus", 16]] },
  { name: "Two-part suite", map: [["Part I", 32], ["Turn", 4], ["Part II", 32], ["Coda", 8]] },
  { name: "Crescendo", map: [["Bed", 16], ["Layer", 16], ["Layer", 16], ["Break", 8], ["Wall", 24]] },
  { name: "Palindrome", map: [["A", 12], ["B", 12], ["C", 16], ["B", 12], ["A", 12]] },
  { name: "AABA", map: [["A", 16], ["A", 16], ["B", 16], ["A", 16]] },
  { name: "Through-composed", map: [["I", 12], ["II", 10], ["III", 14], ["IV", 8], ["V", 20]] },
  { name: "Verse / refrain, false ending", map: [["Verse", 16], ["Refrain", 12], ["Verse", 16], ["Refrain", 12], ["Silence", 2], ["Refrain", 20]] },
  { name: "Short and mean", map: [["Hit", 4], ["A", 12], ["B", 12], ["A", 12], ["Out", 4]] },
  { name: "Long intro", map: [["Intro", 24], ["Verse", 16], ["Verse", 16], ["Lift", 16], ["Out", 12]] },
];

const RULES = [
  "One fill. That's it. Choose where.",
  "No crash cymbals anywhere in the song.",
  "The kick pattern never changes, start to finish.",
  "Snare lands anywhere except beat 3.",
  "Ride bell is the loudest thing in the kit.",
  "Toms carry the backbeat. No snare until the last section.",
  "Left foot ostinato on the hat, all the way through.",
  "Play the whole thing with rods or brushes.",
  "Each new section changes exactly one element.",
  "Ghost notes carry the pulse. Backbeat is optional.",
  "Rim click on the quiet sections, full backbeat on the loud.",
  "Hats only on upbeats.",
  "Drop the snare entirely for one full section.",
  "Half-time the loudest section instead of doubling it.",
  "Double-time one section, but keep the kick where it was.",
  "One-handed hats. Other hand stays on toms.",
  "Nothing on beat 1 after the intro.",
  "Second half is the first half with your feet and hands swapped.",
  "Build density every 8 bars, then drop out at the peak.",
  "Play it once with no cymbals, then add only what you missed.",
  "Every section ends on a hit nobody expects.",
  "Stay on the hi-hat. Never open it.",
  "The pattern is 3 bars long inside a 4-bar feel.",
  "Loudest you play is mezzo forte. The whole song.",
];

const LAYERS = [
  "Bass locked to the kick, nothing else",
  "Bass writing a counter-rhythm against the kick",
  "One clean guitar, arpeggios only, no chords",
  "Rhodes pad, root and fifth, no thirds",
  "Hummed vocal melody before any harmony exists",
  "Synth bass in Ableton, played in from the pads",
  "Guitar harmonics and volume swells",
  "Sampled texture chopped to the drum grid",
  "Two guitars, both playing single notes, panned hard",
  "Piano, left hand only",
  "Upright or sub bass, sparse, half notes",
  "Whatever's closest in the room. No planning.",
  "Percussion overdub first, melody later",
  "A drone. Pick a note and hold it for the whole song.",
  "Vocals with no words yet, just vowels and phrasing",
  "Bass and vocal at the same time, live, one take",
];

const TONAL = {
  keys: ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"],
  modes: ["major", "minor", "dorian", "mixolydian", "lydian", "phrygian", "harmonic minor", "open tuning, no key"],
};

/* -------------------------------- helpers -------------------------------- */

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const between = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

/* Saved takes live in this browser. Storage can be unavailable or throw, so every call is guarded. */
const TAKES_KEY = "bones:takes";
function loadTakes() {
  try {
    const raw = window.localStorage.getItem(TAKES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}
function storeTakes(takes) {
  try {
    window.localStorage.setItem(TAKES_KEY, JSON.stringify(takes));
    return true;
  } catch (e) {
    return false;
  }
}

function rollAll(prev, locks) {
  const style = locks.style ? prev.style : pick(STYLES);
  const meter = locks.meter ? prev.meter : pick(style.meters);
  const bpm = locks.bpm ? prev.bpm : between(style.bpm[0], style.bpm[1]);
  return {
    style,
    meter,
    bpm,
    structure: locks.structure ? prev.structure : pick(STRUCTURES),
    rule: locks.rule ? prev.rule : pick(RULES),
    layer: locks.layer ? prev.layer : pick(LAYERS),
    tonal: locks.tonal ? prev.tonal : `${pick(TONAL.keys)} ${pick(TONAL.modes)}`,
  };
}

const C = {
  paper: "#E9E3D3",
  paperDeep: "#DCD4C0",
  ink: "#1E1C18",
  inkSoft: "#6B655A",
  pine: "#1F4034",
  amber: "#CE9022",
  signal: "#B93A5C",
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=Anton&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap');
.bones * { box-sizing: border-box; }
.bones { font-family: 'IBM Plex Sans', system-ui, sans-serif; }
.bones-display { font-family: 'Anton', 'Arial Narrow', sans-serif; letter-spacing: .01em; }
.bones-mono { font-family: 'IBM Plex Mono', ui-monospace, monospace; }
.bones-btn { transition: transform .08s ease, background .15s ease, color .15s ease; }
.bones-btn:active { transform: translateY(1px); }
.bones-btn:focus-visible { outline: 2px solid ${C.signal}; outline-offset: 2px; }
.bones-row:hover .bones-reroll { opacity: 1; }
@media (prefers-reduced-motion: reduce) { .bones * { animation: none !important; transition: none !important; } }
@keyframes bones-pulse { 0% { transform: scale(1); opacity: 1 } 100% { transform: scale(2.1); opacity: 0 } }
`;

/* ------------------------------- components ------------------------------- */

function Lock({ on, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={on ? "Unlock" : "Lock"}
      aria-pressed={on}
      className="bones-btn bones-mono"
      style={{
        border: `1px solid ${on ? C.pine : "rgba(30,28,24,.22)"}`,
        background: on ? C.pine : "transparent",
        color: on ? C.paper : C.inkSoft,
        borderRadius: 3,
        width: 30,
        height: 24,
        fontSize: 11,
        cursor: "pointer",
        flexShrink: 0,
      }}
    >
      {on ? "ON" : "—"}
    </button>
  );
}

function Row({ label, value, sub, locked, onLock, onReroll }) {
  return (
    <div
      className="bones-row"
      style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "14px 0", borderTop: `1px solid rgba(30,28,24,.14)` }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="bones-mono" style={{ fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: C.inkSoft, marginBottom: 4 }}>
          {label}
        </div>
        <div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25, color: C.ink }}>{value}</div>
        {sub && <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 3, lineHeight: 1.4 }}>{sub}</div>}
      </div>
      <div style={{ display: "flex", gap: 6, paddingTop: 14 }}>
        <button
          onClick={onReroll}
          aria-label={`Reroll ${label}`}
          className="bones-btn bones-mono bones-reroll"
          style={{
            border: `1px solid rgba(30,28,24,.22)`,
            background: "transparent",
            color: locked ? "rgba(30,28,24,.2)" : C.ink,
            borderRadius: 3,
            width: 30,
            height: 24,
            fontSize: 13,
            cursor: locked ? "not-allowed" : "pointer",
          }}
          disabled={locked}
        >
          ↻
        </button>
        <Lock on={locked} onClick={onLock} />
      </div>
    </div>
  );
}

function BarMap({ structure }) {
  const total = structure.map.reduce((s, [, b]) => s + b, 0);
  return (
    <div>
      <div style={{ display: "flex", gap: 3, height: 42 }}>
        {structure.map.map(([name, bars], i) => (
          <div
            key={i}
            title={`${name} — ${bars} bars`}
            style={{
              flex: bars,
              background: i % 2 ? C.pine : "rgba(31,64,52,.72)",
              borderRadius: 2,
              color: C.paper,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "0 6px",
              overflow: "hidden",
              minWidth: 0,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
            <div className="bones-mono" style={{ fontSize: 9, opacity: 0.72 }}>{bars}</div>
          </div>
        ))}
      </div>
      <div className="bones-mono" style={{ fontSize: 10, color: C.inkSoft, marginTop: 6, letterSpacing: ".08em" }}>
        {total} BARS TOTAL
      </div>
    </div>
  );
}

/* --------------------------------- main ---------------------------------- */

export default function Bones({ initial = {} }) {
  const [locks, setLocks] = useState(() => initial.locks || { style: false, bpm: false, meter: false, structure: false, rule: false, layer: false, tonal: false });
  const [s, setS] = useState(() => (initial.s && initial.s.style && initial.s.structure ? initial.s : rollAll({}, {})));
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(0);
  const [takes, setTakes] = useState([]);
  const [note, setNote] = useState(() => initial.note || "");
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [storageOk, setStorageOk] = useState(true);

  const ctxRef = useRef(null);
  const timerRef = useRef(null);
  const nextTimeRef = useRef(0);
  const beatRef = useRef(0);

  /* When the page is republished while open, hand the current roll, locks and note to the new version. */
  const keepRef = useRef({});
  keepRef.current = { s, locks, note };
  useEffect(() => {
    try {
      const hot = window.claude && window.claude.hot;
      if (hot && hot.snapshot) hot.snapshot(() => keepRef.current);
    } catch (e) {
      /* not running where that exists */
    }
  }, []);

  const beatsPerBar = (() => {
    const m = s.meter.split("/")[0];
    const n = parseInt(m, 10);
    return Number.isFinite(n) ? n : 4;
  })();

  /* ------------------------------ metronome ------------------------------ */
  const stop = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = null;
    setPlaying(false);
    beatRef.current = 0;
    setBeat(0);
  }, []);

  const start = useCallback(() => {
    if (s.meter === "free") return;
    if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = ctxRef.current;
    ctx.resume();
    nextTimeRef.current = ctx.currentTime + 0.06;
    beatRef.current = 0;

    const spb = 60 / s.bpm;
    timerRef.current = setInterval(() => {
      while (nextTimeRef.current < ctx.currentTime + 0.12) {
        const accent = beatRef.current % beatsPerBar === 0;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = accent ? 1500 : 900;
        gain.gain.setValueAtTime(accent ? 0.5 : 0.24, nextTimeRef.current);
        gain.gain.exponentialRampToValueAtTime(0.001, nextTimeRef.current + 0.05);
        osc.connect(gain).connect(ctx.destination);
        osc.start(nextTimeRef.current);
        osc.stop(nextTimeRef.current + 0.06);

        const b = beatRef.current % beatsPerBar;
        const when = (nextTimeRef.current - ctx.currentTime) * 1000;
        setTimeout(() => setBeat(b), Math.max(0, when));

        nextTimeRef.current += spb;
        beatRef.current += 1;
      }
    }, 25);
    setPlaying(true);
  }, [s.bpm, s.meter, beatsPerBar]);

  useEffect(() => () => clearInterval(timerRef.current), []);
  useEffect(() => {
    if (playing) {
      stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.bpm, s.meter]);

  /* ------------------------------- storage ------------------------------- */
  useEffect(() => {
    setTakes(loadTakes());
    setLoaded(true);
  }, []);

  const saveTake = () => {
    setSaving(true);
    const take = {
      id: Date.now(),
      date: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      style: s.style.name,
      bpm: s.bpm,
      meter: s.meter,
      structure: s.structure.name,
      rule: s.rule,
      layer: s.layer,
      tonal: s.tonal,
      note: note.trim(),
    };
    const next = [take, ...takes].slice(0, 60);
    setTakes(next);
    setNote("");
    setStorageOk(storeTakes(next));
    setSaving(false);
  };

  const deleteTake = (id) => {
    const next = takes.filter((t) => t.id !== id);
    setTakes(next);
    setStorageOk(storeTakes(next));
  };

  /* -------------------------------- rolls -------------------------------- */
  const roll = () => setS((p) => rollAll(p, locks));
  const rollOne = (key) => {
    setS((p) => {
      if (key === "style") {
        const style = pick(STYLES);
        return {
          ...p,
          style,
          meter: locks.meter ? p.meter : pick(style.meters),
          bpm: locks.bpm ? p.bpm : between(style.bpm[0], style.bpm[1]),
        };
      }
      if (key === "bpm") return { ...p, bpm: between(p.style.bpm[0], p.style.bpm[1]) };
      if (key === "meter") return { ...p, meter: pick(p.style.meters) };
      if (key === "structure") return { ...p, structure: pick(STRUCTURES) };
      if (key === "rule") return { ...p, rule: pick(RULES) };
      if (key === "layer") return { ...p, layer: pick(LAYERS) };
      if (key === "tonal") return { ...p, tonal: `${pick(TONAL.keys)} ${pick(TONAL.modes)}` };
      return p;
    });
  };
  const toggle = (key) => setLocks((l) => ({ ...l, [key]: !l[key] }));

  /* --------------------------------- ui ---------------------------------- */
  return (
    <div className="bones" style={{ background: C.paper, color: C.ink, minHeight: "100vh", padding: "22px 16px 60px" }}>
      <style>{css}</style>
      <div style={{ maxWidth: 640, margin: "0 auto" }}>

        {/* header */}
        <header style={{ marginBottom: 18 }}>
          <h1 className="bones-display" style={{ fontSize: 46, lineHeight: 0.9, margin: 0, textTransform: "uppercase" }}>
            Bones
          </h1>
          <p className="bones-mono" style={{ fontSize: 11, letterSpacing: ".16em", textTransform: "uppercase", color: C.inkSoft, margin: "8px 0 0" }}>
            Drums first · then everything else
          </p>
        </header>

        {/* tempo card — the signature */}
        <section
          style={{
            background: C.pine,
            color: C.paper,
            borderRadius: 6,
            padding: "18px 18px 16px",
            display: "flex",
            alignItems: "center",
            gap: 18,
            flexWrap: "wrap",
          }}
        >
          <div style={{ position: "relative", flexShrink: 0 }}>
            <button
              onClick={playing ? stop : start}
              className="bones-btn"
              disabled={s.meter === "free"}
              aria-label={playing ? "Stop click" : "Start click"}
              style={{
                width: 62,
                height: 62,
                borderRadius: "50%",
                border: `2px solid ${C.amber}`,
                background: playing ? C.amber : "transparent",
                color: playing ? C.pine : C.amber,
                fontSize: 20,
                cursor: s.meter === "free" ? "not-allowed" : "pointer",
                opacity: s.meter === "free" ? 0.35 : 1,
              }}
            >
              {playing ? "■" : "▶"}
            </button>
            {playing && (
              <span
                key={`${beat}-${Date.now()}`}
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  border: `2px solid ${beat === 0 ? C.signal : C.amber}`,
                  animation: "bones-pulse .35s ease-out",
                  pointerEvents: "none",
                }}
              />
            )}
          </div>

          <div style={{ flex: 1, minWidth: 150 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span className="bones-display" style={{ fontSize: 58, lineHeight: 0.85 }}>{s.bpm}</span>
              <span className="bones-mono" style={{ fontSize: 12, letterSpacing: ".16em", opacity: 0.7 }}>BPM</span>
            </div>
            <div className="bones-mono" style={{ fontSize: 13, marginTop: 6, letterSpacing: ".1em", color: C.amber }}>
              {s.meter.toUpperCase()} {s.meter !== "free" && `· ${beatsPerBar} PER BAR`}
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button onClick={() => setS((p) => ({ ...p, bpm: Math.max(30, p.bpm - 1) }))} className="bones-btn bones-mono" aria-label="Slower"
              style={{ width: 34, height: 34, borderRadius: 3, border: `1px solid rgba(233,227,211,.35)`, background: "transparent", color: C.paper, cursor: "pointer", fontSize: 16 }}>−</button>
            <button onClick={() => setS((p) => ({ ...p, bpm: Math.min(260, p.bpm + 1) }))} className="bones-btn bones-mono" aria-label="Faster"
              style={{ width: 34, height: 34, borderRadius: 3, border: `1px solid rgba(233,227,211,.35)`, background: "transparent", color: C.paper, cursor: "pointer", fontSize: 16 }}>+</button>
          </div>
        </section>

        {/* structure map */}
        <section style={{ marginTop: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 8 }}>
            <div>
              <div className="bones-mono" style={{ fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: C.inkSoft }}>Structure</div>
              <div style={{ fontSize: 17, fontWeight: 600 }}>{s.structure.name}</div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => rollOne("structure")} disabled={locks.structure} className="bones-btn bones-mono" aria-label="Reroll Structure"
                style={{ width: 30, height: 24, borderRadius: 3, border: `1px solid rgba(30,28,24,.22)`, background: "transparent", color: locks.structure ? "rgba(30,28,24,.2)" : C.ink, cursor: locks.structure ? "not-allowed" : "pointer" }}>↻</button>
              <Lock on={locks.structure} onClick={() => toggle("structure")} />
            </div>
          </div>
          <BarMap structure={s.structure} />
        </section>

        {/* parameter rows */}
        <section style={{ marginTop: 20 }}>
          <Row label="Style" value={s.style.name} sub={s.style.feel} locked={locks.style} onLock={() => toggle("style")} onReroll={() => rollOne("style")} />
          <Row label="Groove rule" value={s.rule} sub="Non-negotiable. Write around it." locked={locks.rule} onLock={() => toggle("rule")} onReroll={() => rollOne("rule")} />
          <Row label="Next layer" value={s.layer} sub="What goes on after the drums are down" locked={locks.layer} onLock={() => toggle("layer")} onReroll={() => rollOne("layer")} />
          <Row label="Tonal seed" value={s.tonal} sub="Optional — ignore it if the drums say otherwise" locked={locks.tonal} onLock={() => toggle("tonal")} onReroll={() => rollOne("tonal")} />
        </section>

        {/* roll */}
        <button
          onClick={roll}
          className="bones-btn bones-display"
          style={{
            width: "100%",
            marginTop: 22,
            padding: "18px 0",
            background: C.ink,
            color: C.paper,
            border: "none",
            borderRadius: 5,
            fontSize: 24,
            letterSpacing: ".06em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          Roll unlocked
        </button>
        <p className="bones-mono" style={{ fontSize: 10.5, color: C.inkSoft, textAlign: "center", marginTop: 8, letterSpacing: ".06em" }}>
          LOCK WHAT YOU WANT TO KEEP · REROLL ONE AT A TIME WITH ↻
        </p>

        {/* save */}
        <section style={{ marginTop: 30, background: C.paperDeep, borderRadius: 6, padding: 16 }}>
          <div className="bones-mono" style={{ fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: C.inkSoft, marginBottom: 8 }}>
            Keep this one
          </div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What came out of it? Ableton project name, bar count, what to fix…"
            rows={2}
            style={{
              width: "100%",
              background: C.paper,
              border: `1px solid rgba(30,28,24,.18)`,
              borderRadius: 4,
              padding: 10,
              fontSize: 14,
              color: C.ink,
              fontFamily: "inherit",
              resize: "vertical",
            }}
          />
          <button
            onClick={saveTake}
            disabled={saving}
            className="bones-btn bones-mono"
            style={{
              marginTop: 10,
              padding: "11px 20px",
              background: C.signal,
              color: C.paper,
              border: "none",
              borderRadius: 4,
              fontSize: 12,
              letterSpacing: ".12em",
              textTransform: "uppercase",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {saving ? "Saving…" : "Save take"}
          </button>
          {!storageOk && (
            <div role="status" style={{ fontSize: 13, color: C.signal, marginTop: 8, lineHeight: 1.4 }}>
              This browser wouldn't store the take, so it will be gone when the page closes.
            </div>
          )}
        </section>

        {/* takes */}
        <section style={{ marginTop: 28 }}>
          <div className="bones-mono" style={{ fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: C.inkSoft, marginBottom: 10 }}>
            Saved takes {takes.length > 0 && `(${takes.length})`}
          </div>
          {!loaded && <div style={{ fontSize: 14, color: C.inkSoft }}>Loading…</div>}
          {loaded && takes.length === 0 && (
            <div style={{ fontSize: 14, color: C.inkSoft, lineHeight: 1.5, borderTop: `1px solid rgba(30,28,24,.14)`, paddingTop: 12 }}>
              Nothing saved yet. Roll a set of parameters, track the drums, then save it so you know where the song came from.
            </div>
          )}
          {takes.map((t) => (
            <div key={t.id} style={{ borderTop: `1px solid rgba(30,28,24,.14)`, padding: "12px 0", display: "flex", gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="bones-mono" style={{ fontSize: 11, color: C.inkSoft, letterSpacing: ".06em" }}>
                  {t.date} · {t.bpm} BPM · {t.meter} · {t.tonal}
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, marginTop: 3 }}>
                  {t.style} — {t.structure}
                </div>
                <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 3, lineHeight: 1.45 }}>
                  {t.rule} → {t.layer}
                </div>
                {t.note && (
                  <div style={{ fontSize: 13, marginTop: 6, paddingLeft: 10, borderLeft: `2px solid ${C.amber}`, lineHeight: 1.45 }}>{t.note}</div>
                )}
              </div>
              <button
                onClick={() => deleteTake(t.id)}
                aria-label="Delete take"
                className="bones-btn bones-mono"
                style={{ border: "none", background: "transparent", color: C.inkSoft, cursor: "pointer", fontSize: 14, height: 24 }}
              >
                ×
              </button>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
