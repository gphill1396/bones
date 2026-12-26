import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { rollAll, rollOne as rollRow, rollGroove, rollAround, NO_LOCKS } from "./roll.js";
import { GROOVES, groovesFor, grooveText } from "./grooves.js";
import { songFromRoll, songFromGroove, backupText, chartNotices } from "./drumcharts.js";
import { dailyThought, dailyFromSearch, dateKey, shiftDate, shortDate, thoughtText } from "./daily.js";
import { DRUM_CHARTS_URL, DAILY_FROM, DAILY_THROUGH } from "./site.js";
import { loadTakes, readTakes, storeTakes, takeFrom, mergeTakes } from "./takes.js";

/* What can be rolled is in src/data.js, the grooves in src/grooves.js, and how a roll is picked
   in src/roll.js. The daily thought is src/daily.js and the Drum charts text is src/drumcharts.js.
   This file is the page. */

/* -------------------------------- helpers -------------------------------- */

/* Saved takes live in this browser (src/takes.js). Even asking for the storage can throw, so that is guarded here. */
function browserStorage() {
  try {
    return window.localStorage;
  } catch (e) {
    return null;
  }
}

/* Copying can be refused (an old browser, a page inside another page), so this answers true or false. */
function oldCopy(text) {
  try {
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    const done = document.execCommand("copy");
    document.body.removeChild(box);
    return done;
  } catch (e) {
    return false;
  }
}
function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        () => true,
        () => oldCopy(text)
      );
    }
  } catch (e) {
    /* fall through to the old way */
  }
  return Promise.resolve(oldCopy(text));
}

/* Which view the address asks for: null is the roller, "today" follows the calendar, a date stays on that date. */
function viewFromAddress() {
  try {
    return dailyFromSearch(window.location.search, "today");
  } catch (e) {
    return null;
  }
}

/* The address of a view, so its link can be opened in a new tab, bookmarked or sent to someone. */
function addressFor(view) {
  let base = "./";
  try {
    base = window.location.pathname || "./";
  } catch (e) {
    /* keep the relative address */
  }
  if (!view) return base;
  return view === "today" ? `${base}?daily` : `${base}?daily=${view}`;
}

/* A plain click stays in the page; a click meant for a new tab or window is left to the browser. */
const plainClick = (e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);

/* A roll handed over by an older version of the page has no starting groove yet. */
function withGroove(roll) {
  if (roll.groove !== undefined) return roll;
  return { ...roll, groove: rollGroove(roll.meter, Math.random, { bpm: roll.bpm }) };
}

/* A groove's home tempo counts the pulse: the dotted quarter in 6/8 and 12/8, the quarter note everywhere else.
   In a meter written over 4 that is also what the click counts, so the number needs no unit there. */
const DOTTED = { "6/8": true, "12/8": true };
function grooveMeta(g) {
  const unit = DOTTED[g.meter] ? " to the dotted quarter" : /\/4$/.test(g.meter) ? "" : " to the quarter note";
  return `${g.label} · home tempo ${g.bpm}${unit}`;
}

const PASTE_STEPS = 'In Drum charts, go to Your songs, open "Back up, or bring charts in", paste, then press "Add these charts".';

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
.bones-btn:focus-visible, .bones a:focus-visible, .bones summary:focus-visible { outline: 2px solid ${C.signal}; outline-offset: 2px; }
.bones-row:hover .bones-reroll { opacity: 1; }
.bones a { color: ${C.pine}; }
@media (prefers-reduced-motion: reduce) { .bones * { animation: none !important; transition: none !important; } }
@keyframes bones-pulse { 0% { transform: scale(1); opacity: 1 } 100% { transform: scale(2.1); opacity: 0 } }
`;

const labelStyle = { fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase", color: C.inkSoft };
const hair = "1px solid rgba(30,28,24,.14)";

/* ------------------------------- components ------------------------------- */

function Lock({ on, onClick, disabled = false, what = "" }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={`${on ? "Unlock" : "Lock"}${what ? " " + what : ""}`}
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
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.35 : 1,
        flexShrink: 0,
      }}
    >
      {on ? "ON" : "—"}
    </button>
  );
}

function Reroll({ label, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      aria-label={`Reroll ${label}`}
      className="bones-btn bones-mono bones-reroll"
      style={{
        border: `1px solid rgba(30,28,24,.22)`,
        background: "transparent",
        color: disabled ? "rgba(30,28,24,.2)" : C.ink,
        borderRadius: 3,
        width: 30,
        height: 24,
        fontSize: 13,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
      disabled={disabled}
    >
      ↻
    </button>
  );
}

function Row({ label, value, sub, locked, onLock, onReroll }) {
  return (
    <div
      className="bones-row"
      style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "14px 0", borderTop: hair }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="bones-mono" style={{ ...labelStyle, marginBottom: 4 }}>
          {label}
        </div>
        <div data-row={label} style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25, color: C.ink }}>{value}</div>
        {sub && <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 3, lineHeight: 1.4 }}>{sub}</div>}
      </div>
      <div style={{ display: "flex", gap: 6, paddingTop: 14 }}>
        <Reroll label={label} onClick={onReroll} disabled={locked} />
        <Lock on={locked} onClick={onLock} what={label} />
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
      {/* Short sections are too narrow on a phone to show their names, so the form is written out as well. */}
      <div className="bones-mono" style={{ fontSize: 11, color: C.inkSoft, marginTop: 6, lineHeight: 1.5 }}>
        {structure.map.map(([name, bars]) => `${name} ${bars}`).join(" · ")}
      </div>
      <div className="bones-mono" style={{ fontSize: 10, color: C.inkSoft, marginTop: 2, letterSpacing: ".08em" }}>
        {total} BARS TOTAL
      </div>
    </div>
  );
}

/* A small labelled button. `pine` is the one to press first; `plain` sits beside it. */
function Small({ tone = "plain", disabled = false, children, ...rest }) {
  const tones = {
    plain: { border: "1px solid rgba(30,28,24,.3)", background: "transparent", color: C.ink },
    pine: { border: `1px solid ${C.pine}`, background: C.pine, color: C.paper },
  };
  return (
    <button
      type="button"
      disabled={disabled}
      className="bones-btn bones-mono"
      style={{
        ...tones[tone],
        borderRadius: 4,
        padding: "9px 12px",
        minHeight: 38,
        fontSize: 11,
        letterSpacing: ".1em",
        textTransform: "uppercase",
        fontWeight: 600,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.4 : 1,
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

/* A groove as its text grid, with what the marks mean underneath. A wide grid scrolls inside its own box. */
function Grid({ groove }) {
  return (
    <div>
      <pre
        className="bones-mono"
        aria-label={`${groove.name}, written as a grid`}
        tabIndex={0}
        style={{
          margin: "10px 0 0",
          padding: "10px 12px",
          background: C.paperDeep,
          borderRadius: 4,
          fontSize: "clamp(10px, 3vw, 12px)",
          lineHeight: 1.55,
          overflowX: "auto",
          whiteSpace: "pre",
          color: C.ink,
        }}
      >
        {grooveText(groove)}
      </pre>
      <div className="bones-mono" style={{ fontSize: 10, color: C.inkSoft, marginTop: 5, lineHeight: 1.5, letterSpacing: ".02em" }}>
        x {groove.top === "RD" ? "ride" : "closed hat"} · O open hat · o hit · g ghost note · - rest
      </div>
    </div>
  );
}

/* What happened after a button was pressed. It shows only while the thing it was said about is still on screen.
   When copying was refused, the text is put in a box to copy by hand. */
function Said({ said, where, live, ok }) {
  if (!said || said.where !== where || !live) return null;
  if (said.ok) {
    return (
      <div role="status" style={{ fontSize: 13, color: C.pine, marginTop: 8, lineHeight: 1.45 }}>
        {ok}
      </div>
    );
  }
  return (
    <div role="status" style={{ fontSize: 13, color: C.ink, marginTop: 8, lineHeight: 1.45, borderLeft: `2px solid ${C.signal}`, paddingLeft: 10 }}>
      This browser would not copy it. Select everything in the box and copy it by hand.
      <textarea
        readOnly
        value={said.text}
        rows={4}
        aria-label="Text to copy"
        onFocus={(e) => e.target.select()}
        className="bones-mono"
        style={{ display: "block", width: "100%", marginTop: 6, padding: 8, fontSize: 16, background: C.paper, color: C.ink, border: "1px solid rgba(30,28,24,.25)", borderRadius: 4 }}
      />
    </div>
  );
}

function ViewLink({ current, href, onGo, children }) {
  return (
    <a
      href={href}
      aria-current={current ? "page" : undefined}
      onClick={(e) => {
        if (!plainClick(e)) return;
        e.preventDefault();
        onGo();
      }}
      className="bones-btn bones-mono"
      style={{
        display: "inline-block",
        padding: "8px 12px",
        borderRadius: 4,
        border: `1px solid ${current ? C.ink : "rgba(30,28,24,.3)"}`,
        background: current ? C.ink : "transparent",
        color: current ? C.paper : C.ink,
        fontSize: 11,
        letterSpacing: ".12em",
        textTransform: "uppercase",
        fontWeight: 600,
        textDecoration: "none",
      }}
    >
      {children}
    </a>
  );
}

/* The daily thought: one date, one thought, the same on every device. */
function Daily({ thought, shown, today, go, onOpenPrompt, onAround, onWithRule, copy, said, live }) {
  const isToday = shown === today;
  const month = shown.slice(0, 7);
  const hasFile = month >= DAILY_FROM && month <= DAILY_THROUGH;
  const grooveSong = thought.kind === "groove" ? songFromGroove(thought.groove) : null;
  const dayBefore = shiftDate(shown, -1);
  const dayAfter = shiftDate(shown, 1);
  const target = (key) => (key === today ? "today" : key);
  const dayLink = {
    display: "inline-block",
    padding: "9px 10px",
    borderRadius: 4,
    border: "1px solid rgba(30,28,24,.3)",
    color: C.ink,
    fontSize: 11,
    letterSpacing: ".08em",
    textTransform: "uppercase",
    fontWeight: 600,
    textDecoration: "none",
  };
  const dayClick = (key) => (e) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    go(target(key));
  };

  return (
    <div>
      <section style={{ background: C.pine, color: C.paper, borderRadius: 6, padding: "18px 18px 20px" }}>
        <div className="bones-mono" style={{ fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", lineHeight: 1.5 }}>
          {isToday ? "Today · " : ""}
          {thought.day}
        </div>
        <div className="bones-mono" style={{ fontSize: 10, letterSpacing: ".16em", textTransform: "uppercase", opacity: 0.8, marginTop: 14, borderLeft: `2px solid ${C.amber}`, paddingLeft: 8 }}>
          {thought.label}
        </div>
        <h2
          className="bones-display"
          style={{ fontSize: thought.title.length > 34 ? 25 : 34, lineHeight: 1.08, margin: "6px 0 0", fontWeight: 400, overflowWrap: "anywhere" }}
        >
          {thought.title}
        </h2>
        {thought.body && <p style={{ fontSize: 15, lineHeight: 1.5, margin: "12px 0 0", opacity: 0.94 }}>{thought.body}</p>}
      </section>

      <nav aria-label="Other days" style={{ display: "flex", gap: 8, marginTop: 12, alignItems: "center", flexWrap: "wrap" }}>
        <a href={addressFor(target(dayBefore))} onClick={dayClick(dayBefore)} className="bones-btn bones-mono" style={dayLink} aria-label={`The day before, ${shortDate(dayBefore)}`}>
          ← {shortDate(dayBefore)}
        </a>
        {!isToday && (
          <a href={addressFor("today")} onClick={dayClick(today)} className="bones-btn bones-mono" style={dayLink}>
            Today
          </a>
        )}
        <a
          href={addressFor(target(dayAfter))}
          onClick={dayClick(dayAfter)}
          className="bones-btn bones-mono"
          style={{ ...dayLink, marginLeft: "auto" }}
          aria-label={`The day after, ${shortDate(dayAfter)}`}
        >
          {shortDate(dayAfter)} →
        </a>
      </nav>

      {thought.rows.length > 0 && (
        <section style={{ marginTop: 14 }}>
          {thought.rows.map(([label, value]) => (
            <div key={label} style={{ borderTop: hair, padding: "12px 0" }}>
              <div className="bones-mono" style={labelStyle}>
                {label}
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3, marginTop: 4 }}>{value}</div>
            </div>
          ))}
        </section>
      )}

      {thought.groove && (
        <section style={{ marginTop: thought.rows.length ? 0 : 14 }}>
          <Grid groove={thought.groove} />
          {thought.kind === "prompt" && <p style={{ fontSize: 13.5, lineHeight: 1.45, margin: "8px 0 0" }}>{thought.groove.note}</p>}
        </section>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
        {thought.kind === "prompt" && (
          <Small tone="pine" onClick={() => onOpenPrompt(thought.roll)}>
            Open in the roller
          </Small>
        )}
        {thought.kind === "groove" && (
          <Small tone="pine" onClick={() => onAround(thought.groove)}>
            Roll a song around it
          </Small>
        )}
        {thought.kind === "rule" && (
          <Small tone="pine" onClick={() => onWithRule(thought.rule)}>
            Roll a song with this rule
          </Small>
        )}
        {thought.groove && <Small onClick={() => copy("daily-grid", grooveText(thought.groove))}>Copy grid</Small>}
        {grooveSong && <Small onClick={() => copy("daily-chart", backupText(grooveSong))}>Copy as a chart</Small>}
        <Small onClick={() => copy("daily-thought", thoughtText(thought))}>Copy this thought</Small>
      </div>
      {thought.kind === "groove" && !grooveSong && (
        <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.45, margin: "8px 0 0" }}>
          Drum charts has no {thought.groove.meter}, so this grid stays in Bones.
        </p>
      )}
      <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.45, margin: "8px 0 0" }}>
        Taking it to the roller replaces the roll you have and clears its locks. Save a take first if you want to keep it.
      </p>
      <Said said={said} where="daily-grid" live={live} ok="Grid copied." />
      <Said said={said} where="daily-chart" live={live} ok={`Copied as a chart. ${PASTE_STEPS}`} />
      <Said said={said} where="daily-thought" live={live} ok="Thought copied, with its link." />

      <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.55, marginTop: 26, borderTop: hair, paddingTop: 12 }}>
        One thought a day, picked by the date, so every device shows the same one. Three kinds take turns: a songwriting prompt, a groove to learn and a
        technique.
        {hasFile && (
          <>
            {" "}
            The same words are in a plain file for anything that cannot run this page: <a href={`daily/${month}.json`} target="_blank" rel="noopener">daily/{month}.json</a>.
          </>
        )}
      </p>
    </div>
  );
}

/* Every groove Bones can roll, by family. One opens at a time. */
function GrooveBank({ current, onUse, onAround, copy, said, live }) {
  const [open, setOpen] = useState(null);
  const families = useMemo(() => {
    const out = [];
    for (const g of GROOVES) {
      let family = out.find((f) => f.name === g.family);
      if (!family) {
        family = { name: g.family, grooves: [] };
        out.push(family);
      }
      family.grooves.push(g);
    }
    return out;
  }, []);

  return (
    <details style={{ marginTop: 26, borderTop: hair, paddingTop: 14 }}>
      <summary className="bones-mono" style={{ ...labelStyle, color: C.ink, cursor: "pointer", padding: "4px 0" }}>
        Groove bank · {GROOVES.length} grooves
      </summary>
      <p style={{ fontSize: 13.5, color: C.inkSoft, lineHeight: 1.5, margin: "10px 0 0" }}>
        Every starting groove in Bones. Put one in the roll you have, or roll a song around it, which replaces your roll and clears your other locks. Either way the groove locks, so later rolls keep it.
      </p>
      {families.map((family) => (
        <div key={family.name} style={{ marginTop: 18 }}>
          <div className="bones-mono" style={labelStyle}>
            {family.name}
          </div>
          {family.grooves.map((g) => {
            const isOpen = open === g.id;
            const inRoll = Boolean(current && current.id === g.id);
            const song = isOpen ? songFromGroove(g) : null;
            return (
              <div key={g.id} style={{ borderTop: hair, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : g.id)}
                  aria-expanded={isOpen}
                  className="bones-btn"
                  style={{
                    display: "flex",
                    width: "100%",
                    gap: 10,
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    background: "transparent",
                    border: "none",
                    padding: "11px 0",
                    cursor: "pointer",
                    color: C.ink,
                    textAlign: "left",
                    fontFamily: "inherit",
                  }}
                >
                  <span style={{ fontSize: 15, fontWeight: 600, minWidth: 0 }}>
                    {g.name}
                    {inRoll && (
                      <span className="bones-mono" style={{ fontSize: 10, letterSpacing: ".1em", color: C.pine, marginLeft: 8, textTransform: "uppercase" }}>
                        in the roll
                      </span>
                    )}
                  </span>
                  <span className="bones-mono" style={{ fontSize: 11, color: C.inkSoft, whiteSpace: "nowrap" }}>
                    {g.meter} · {g.bpm}
                  </span>
                </button>
                {isOpen && (
                  <div style={{ paddingBottom: 14 }}>
                    <div style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.4 }}>{grooveMeta(g)}</div>
                    <Grid groove={g} />
                    <p style={{ fontSize: 13.5, lineHeight: 1.45, margin: "8px 0 0" }}>{g.note}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                      <Small tone="pine" onClick={() => onAround(g)}>
                        Roll a song around it
                      </Small>
                      <Small onClick={() => onUse(g)} disabled={inRoll}>
                        Put it in this roll
                      </Small>
                      <Small onClick={() => copy("bank-grid", grooveText(g))}>Copy grid</Small>
                      {song && <Small onClick={() => copy("bank-chart", backupText(song))}>Copy as a chart</Small>}
                    </div>
                    {!song && (
                      <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.45, margin: "8px 0 0" }}>
                        Drum charts has no {g.meter}, so this grid stays in Bones.
                      </p>
                    )}
                    <Said said={said} where="bank-grid" live={live} ok="Grid copied." />
                    <Said said={said} where="bank-chart" live={live} ok={`Copied as a chart. ${PASTE_STEPS}`} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </details>
  );
}

/* --------------------------------- main ---------------------------------- */

export default function Bones({ initial = {} }) {
  const [locks, setLocks] = useState(() => ({ ...NO_LOCKS, ...(initial.locks || {}) }));
  const [s, setS] = useState(() => (initial.s && initial.s.style && initial.s.structure ? withGroove(initial.s) : rollAll({}, NO_LOCKS)));
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(0);
  const [takes, setTakes] = useState([]);
  const [note, setNote] = useState(() => initial.note || "");
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const [view, setView] = useState(viewFromAddress);
  const [today, setToday] = useState(() => dateKey(new Date()));
  const [said, setSaid] = useState(null);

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
    setTakes(loadTakes(browserStorage()));
    setLoaded(true);
  }, []);

  /* Bones may be open in another tab that has saved or deleted since this one read the list, so every
     change starts from what is stored now (mergeTakes). Changes the browser refused to store wait here
     and go in with the next one it accepts. */
  const waitingRef = useRef({ added: [], deleted: [] });
  const keepTakes = (added, deleted) => {
    const store = browserStorage();
    const next = mergeTakes(readTakes(store), takes, { added, deleted });
    const stored = storeTakes(store, next);
    waitingRef.current = stored ? { added: [], deleted: [] } : { added, deleted };
    setTakes(next);
    setStorageOk(stored);
  };

  const saveTake = () => {
    setSaving(true);
    const { added, deleted } = waitingRef.current;
    keepTakes([takeFrom(s, note), ...added], deleted);
    setNote("");
    setSaving(false);
  };

  const deleteTake = (id) => {
    const { added, deleted } = waitingRef.current;
    keepTakes(added.filter((t) => t.id !== id), [...deleted, id]);
  };

  /* --------------------------------- views -------------------------------- */
  /* "Today" follows the calendar: a page left open past midnight moves on to the new day. */
  useEffect(() => {
    const tick = () => {
      const now = dateKey(new Date());
      setToday((was) => (was === now ? was : now));
    };
    const id = setInterval(tick, 30000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  /* Back and forward in the browser move between the roller and the days already visited. */
  useEffect(() => {
    const onPop = () => setView(viewFromAddress());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = useCallback((next) => {
    try {
      const to = addressFor(next);
      if (to !== window.location.pathname + window.location.search) window.history.pushState(null, "", to);
    } catch (e) {
      /* the address stays as it was; the view still changes */
    }
    setView(next);
    try {
      window.scrollTo(0, 0);
    } catch (e) {
      /* nothing to scroll */
    }
  }, []);

  /* The click belongs to the roller: leaving it stops the click, since its stop button goes with it. */
  useEffect(() => {
    if (view) stop();
  }, [view, stop]);

  const shown = view === "today" ? today : view;
  const thought = useMemo(() => (shown ? dailyThought(shown) : null), [shown]);

  /* The tab and a bookmark carry the day's thought by name. */
  useEffect(() => {
    try {
      document.title = thought ? `${thought.title} · Bones` : "Bones";
    } catch (e) {
      /* no title to set */
    }
  }, [thought]);

  /* What was said stays up only while the roll and the day it was said about are still showing. */
  const live = Boolean(said && said.s === s && said.shown === shown);
  const copy = (where, text) => {
    copyText(text).then((ok) => setSaid({ where, ok, text, s, shown }));
  };

  /* -------------------------------- rolls -------------------------------- */
  const rollUnlocked = () => setS((p) => rollAll(p, locks));
  const rollOne = (key) => setS((p) => rollRow(p, key, locks));
  const toggle = (key) => setLocks((l) => ({ ...l, [key]: !l[key] }));

  /* The roll is at the top of the page; the bank is at the bottom. After a groove is picked there, go and show it. */
  const grooveRowRef = useRef(null);
  const showGrooveRow = () => {
    setTimeout(() => {
      try {
        const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        grooveRowRef.current.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
      } catch (e) {
        /* stay where we are */
      }
    }, 0);
  };

  /* A groove picked by hand goes into the roll with its meter and locks, so later rolls keep it. */
  const takeGroove = (g) => {
    const next = { ...s, groove: g, meter: g.meter };
    setS(next);
    setLocks((l) => ({ ...l, groove: true }));
    setSaid({ where: "bank-use", ok: true, text: "", s: next, shown });
    showGrooveRow();
  };
  /* The same, with the rest of the song rolled to suit it. */
  const aroundFromBank = (g) => {
    const next = rollAround(g);
    setS(next);
    setLocks({ ...NO_LOCKS, groove: true });
    setSaid({ where: "bank-use", ok: true, text: "", s: next, shown });
    showGrooveRow();
  };

  /* From the daily thought into the roller. */
  const openPrompt = (roll) => {
    setS(roll);
    setLocks(NO_LOCKS);
    go(null);
  };
  const aroundGroove = (g) => {
    setS(rollAround(g));
    setLocks({ ...NO_LOCKS, groove: true });
    go(null);
  };
  const withRule = (rule) => {
    setS((p) => ({ ...rollAll(p, NO_LOCKS), rule }));
    setLocks({ ...NO_LOCKS, rule: true });
    go(null);
  };

  const notices = chartNotices(s);
  const grooveChoices = s.groove ? groovesFor(s.meter).length : 0;
  /* The groove's home tempo as the click counts it. Only meters written over 4 share a unit with the click;
     anywhere else there is no honest number to offer, so the button is left out. */
  const homeClick = s.groove && /\/4$/.test(s.meter) ? Math.max(30, Math.min(260, s.groove.bpm)) : null;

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
          <nav aria-label="Views" style={{ display: "flex", gap: 6, marginTop: 14 }}>
            <ViewLink current={!view} href={addressFor(null)} onGo={() => go(null)}>
              Roller
            </ViewLink>
            <ViewLink current={Boolean(view)} href={addressFor("today")} onGo={() => go("today")}>
              Daily thought
            </ViewLink>
          </nav>
        </header>

        {view && thought && (
          <Daily
            thought={thought}
            shown={shown}
            today={today}
            go={go}
            onOpenPrompt={openPrompt}
            onAround={aroundGroove}
            onWithRule={withRule}
            copy={copy}
            said={said}
            live={live}
          />
        )}

        {!view && (
          <>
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
                  <span data-row="Tempo" className="bones-display" style={{ fontSize: 58, lineHeight: 0.85 }}>{s.bpm}</span>
                  <span className="bones-mono" style={{ fontSize: 12, letterSpacing: ".16em", opacity: 0.7 }}>BPM</span>
                </div>
                <div data-row="Meter" data-meter={s.meter} className="bones-mono" style={{ fontSize: 13, marginTop: 6, letterSpacing: ".1em", color: C.amber }}>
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
                  <div className="bones-mono" style={labelStyle}>Structure</div>
                  <div data-row="Structure" style={{ fontSize: 17, fontWeight: 600 }}>{s.structure.name}</div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <Reroll label="Structure" onClick={() => rollOne("structure")} disabled={locks.structure} />
                  <Lock on={locks.structure} onClick={() => toggle("structure")} what="Structure" />
                </div>
              </div>
              <BarMap structure={s.structure} />
            </section>

            {/* parameter rows */}
            <section style={{ marginTop: 20 }}>
              <Row label="Style" value={s.style.name} sub={s.style.feel} locked={locks.style} onLock={() => toggle("style")} onReroll={() => rollOne("style")} />
              <Row label="Groove rule" value={s.rule} sub="Non-negotiable. Write around it." locked={locks.rule} onLock={() => toggle("rule")} onReroll={() => rollOne("rule")} />

              {/* starting groove */}
              <div ref={grooveRowRef} className="bones-row" style={{ padding: "14px 0", borderTop: hair }}>
                <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="bones-mono" style={{ ...labelStyle, marginBottom: 4 }}>
                      Starting groove
                    </div>
                    <div data-row="Starting groove" style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25, color: C.ink }}>{s.groove ? s.groove.name : "None in free time"}</div>
                    <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 3, lineHeight: 1.4 }}>
                      {s.groove ? grooveMeta(s.groove) : "No click and no grid. Play it out of time."}
                      {s.groove && locks.groove ? " · locked, so the meter stays too" : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, paddingTop: 14 }}>
                    <Reroll label="Starting groove" onClick={() => rollOne("groove")} disabled={locks.groove || grooveChoices < 2} />
                    <Lock on={Boolean(locks.groove && s.groove)} onClick={() => toggle("groove")} disabled={!s.groove} what="Starting groove" />
                  </div>
                </div>
                {s.groove && (
                  <>
                    <Grid groove={s.groove} />
                    <p style={{ fontSize: 13.5, lineHeight: 1.45, margin: "8px 0 0" }}>{s.groove.note}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginTop: 10 }}>
                      <Small onClick={() => copy("grid", grooveText(s.groove))}>Copy grid</Small>
                      {homeClick !== null && homeClick !== s.bpm && (
                        <Small onClick={() => setS((p) => ({ ...p, bpm: homeClick }))} aria-label={`Set the tempo to the groove's home tempo, ${homeClick}`}>
                          Tempo to {homeClick}
                        </Small>
                      )}
                    </div>
                    <p style={{ fontSize: 12.5, color: C.inkSoft, lineHeight: 1.4, margin: "8px 0 0" }}>
                      A first bar to play. Where it breaks the rule, the rule wins.
                    </p>
                    <Said said={said} where="grid" live={live} ok="Grid copied." />
                    <Said said={said} where="bank-use" live={live} ok="From the groove bank, and locked. Roll unlocked keeps it and rerolls the rest." />
                  </>
                )}
              </div>

              <Row label="Next layer" value={s.layer} sub="What goes on after the drums are down" locked={locks.layer} onLock={() => toggle("layer")} onReroll={() => rollOne("layer")} />
              <Row label="Tonal seed" value={s.tonal} sub="Optional — ignore it if the drums say otherwise" locked={locks.tonal} onLock={() => toggle("tonal")} onReroll={() => rollOne("tonal")} />
            </section>

            {/* roll */}
            <button
              onClick={rollUnlocked}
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

            {/* drum charts */}
            <section style={{ marginTop: 26, border: "1px solid rgba(30,28,24,.22)", borderRadius: 6, padding: 16 }}>
              <div className="bones-mono" style={{ ...labelStyle, marginBottom: 6 }}>
                Take it to Drum charts
              </div>
              <p style={{ fontSize: 14, lineHeight: 1.5, margin: 0 }}>
                Copy this roll as a chart. The structure becomes the sections, the starting groove goes on the first one, and the feel, rule, layer and
                tonal seed ride along in the notes.
              </p>
              {notices.length > 0 && (
                <ul style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: 13, color: C.inkSoft, lineHeight: 1.5 }}>
                  {notices.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginTop: 12 }}>
                <Small tone="pine" onClick={() => copy("chart", backupText(songFromRoll(s)))}>
                  Copy as a chart
                </Small>
                {DRUM_CHARTS_URL && (
                  <a href={DRUM_CHARTS_URL} target="_blank" rel="noopener" style={{ fontSize: 14 }}>
                    Open Drum charts
                  </a>
                )}
              </div>
              <Said said={said} where="chart" live={live} ok={`Copied. ${PASTE_STEPS}`} />
            </section>

            {/* save */}
            <section style={{ marginTop: 30, background: C.paperDeep, borderRadius: 6, padding: 16 }}>
              <div className="bones-mono" style={{ ...labelStyle, marginBottom: 8 }}>
                Keep this one
              </div>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What came out of it? Ableton project name, bar count, what to fix…"
                aria-label="Note for this take"
                rows={2}
                style={{
                  width: "100%",
                  background: C.paper,
                  border: `1px solid rgba(30,28,24,.18)`,
                  borderRadius: 4,
                  padding: 10,
                  fontSize: 16,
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
                  This browser wouldn't store that change, so it won't last once the page closes.
                </div>
              )}
            </section>

            {/* takes */}
            <section style={{ marginTop: 28 }}>
              <div className="bones-mono" style={{ ...labelStyle, marginBottom: 10 }}>
                Saved takes {takes.length > 0 && `(${takes.length})`}
              </div>
              {!loaded && <div style={{ fontSize: 14, color: C.inkSoft }}>Loading…</div>}
              {loaded && takes.length === 0 && (
                <div style={{ fontSize: 14, color: C.inkSoft, lineHeight: 1.5, borderTop: hair, paddingTop: 12 }}>
                  Nothing saved yet. Roll a set of parameters, track the drums, then save it so you know where the song came from.
                </div>
              )}
              {takes.map((t) => (
                <div key={t.id} style={{ borderTop: hair, padding: "12px 0", display: "flex", gap: 12 }}>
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
                    {t.groove && (
                      <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 3, lineHeight: 1.45 }}>Starting groove: {t.groove}</div>
                    )}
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

            <GrooveBank current={s.groove} onUse={takeGroove} onAround={aroundFromBank} copy={copy} said={said} live={live} />
          </>
        )}
      </div>
    </div>
  );
}
