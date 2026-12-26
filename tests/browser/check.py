#!/usr/bin/env python3
"""Browser check for Bones. Not part of `npm test`: it needs Python Playwright and Chromium.

    python3 tests/browser/check.py
    python3 tests/browser/check.py --shots /tmp/bones-shots
    python3 tests/browser/check.py --drum-charts /path/to/drum-charts/index.html

It serves this folder and, beside it on the same origin, the first version's page taken from git.
Takes saved by the first version are then read by this one exactly as they are on the site.
With --drum-charts it also pastes a copied chart into the real Drum charts page.
With --write-fixture it rewrites tests/fixtures/v1-takes.json from what the first version saves.

Fonts and anything else off this machine are blocked, so the page is checked the way it loads offline.
"""
import argparse
import datetime
import functools
import http.server
import json
import os
import re
import subprocess
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
V1_COMMIT = "f3b4c8a"  # the first version, as it went live


class Handler(http.server.SimpleHTTPRequestHandler):
    """Serves the repo, with /v1/ and /charts/ mapped to other folders."""

    mounts = {}

    def translate_path(self, path):
        clean = path.split("?", 1)[0].split("#", 1)[0]
        for prefix, folder in self.mounts.items():
            if clean == prefix.rstrip("/") or clean.startswith(prefix):
                rest = clean[len(prefix):].lstrip("/")
                return os.path.join(folder, *[p for p in rest.split("/") if p not in ("", ".", "..")])
        return super().translate_path(path)

    def log_message(self, *args):
        pass


def git_show(spec):
    return subprocess.run(["git", "-C", ROOT, "show", spec], check=True, capture_output=True).stdout


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=4305)
    ap.add_argument("--shots", help="folder for screenshots")
    ap.add_argument("--drum-charts", help="path to the Drum charts page (index.html) for a real paste")
    ap.add_argument("--write-fixture", action="store_true")
    args = ap.parse_args()

    v1 = tempfile.mkdtemp(prefix="bones-v1-")
    for name in ("index.html", "app.js"):
        with open(os.path.join(v1, name), "wb") as f:
            f.write(git_show(f"{V1_COMMIT}:{name}"))
    Handler.mounts = {"/v1/": v1}
    if args.drum_charts:
        Handler.mounts["/charts/"] = os.path.dirname(os.path.abspath(args.drum_charts))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", args.port), functools.partial(Handler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://localhost:{args.port}"
    if args.shots:
        os.makedirs(args.shots, exist_ok=True)

    results = []
    problems = []

    def check(name, ok, detail=""):
        results.append((name, bool(ok), detail))
        print(("ok   - " if ok else "FAIL - ") + name + (f"  [{detail}]" if detail and not ok else ""), flush=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()

        def new_context(width=390, height=844, scheme="light", **more):
            ctx = browser.new_context(
                viewport={"width": width, "height": height},
                color_scheme=scheme,
                timezone_id="America/New_York",
                locale="en-US",
                permissions=["clipboard-read", "clipboard-write"],
                **more,
            )
            ctx.route(re.compile(r"^(?!http://localhost)"), lambda route: route.abort())
            return ctx

        def watch(page, label):
            page.on("pageerror", lambda e: problems.append(f"{label}: {e}"))
            page.on("console", lambda m: problems.append(f"{label}: console {m.text}") if m.type == "error" and "ERR_FAILED" not in m.text and "Failed to load resource" not in m.text else None)

        def row(page, name):
            return page.locator(f'[data-row="{name}"]').first.inner_text().strip()

        def overflow(page):
            return page.evaluate("document.documentElement.scrollWidth - window.innerWidth")

        def shot(page, name):
            if args.shots:
                page.screenshot(path=os.path.join(args.shots, name + ".png"), full_page=True)

        def copied(page, button_name, scope=None):
            """Presses a copy button and returns what was copied: from the clipboard, or from the by-hand box."""
            area = scope or page
            area.get_by_role("button", name=button_name, exact=True).first.click()
            page.wait_for_timeout(250)
            box = page.locator('textarea[aria-label="Text to copy"]')
            if box.count():
                return box.first.input_value(), "by hand"
            try:
                return page.evaluate("navigator.clipboard.readText()"), "clipboard"
            except Exception as e:  # noqa: BLE001
                return "", f"unreadable: {e}"

        # ---------------------------------------------------------------- v1 takes, read by v2
        ctx = new_context()
        page = ctx.new_page()
        watch(page, "v1")
        page.goto(f"{base}/v1/")
        page.wait_for_selector("text=Roll unlocked")
        for note in ("First take: verse groove kept, bridge needs a rethink", "Second take — ableton 'porch 03', 92 bars"):
            page.get_by_role("button", name="Roll unlocked").click()
            page.locator("textarea").first.fill(note)
            page.get_by_role("button", name="Save take").click()
            page.wait_for_timeout(30)
        raw_v1 = page.evaluate("localStorage.getItem('bones:takes')")
        takes_v1 = json.loads(raw_v1)
        check("the first version saved two takes to check against", len(takes_v1) == 2 and all("groove" not in t for t in takes_v1))
        lines_v1 = page.evaluate("""() => [...document.querySelectorAll('section')].pop().innerText""")
        fixture = os.path.join(ROOT, "tests", "fixtures", "v1-takes.json")
        if args.write_fixture:
            with open(fixture, "w") as f:
                f.write(raw_v1 + "\n")
            print("wrote", fixture)

        page.goto(f"{base}/")
        watch(page, "v2")
        page.wait_for_selector("text=Roll unlocked")
        page.wait_for_selector("text=Saved takes (2)")
        check("opening this version leaves the first version's saved takes untouched in storage", page.evaluate("localStorage.getItem('bones:takes')") == raw_v1)
        lines_v2 = page.evaluate("""() => [...document.querySelectorAll('section')].find(s => s.innerText.startsWith('SAVED TAKES') || s.innerText.startsWith('Saved takes')).innerText""")
        check("their list reads the same here as it did there", lines_v2.strip() == lines_v1.strip(), f"{lines_v1!r} vs {lines_v2!r}")

        page.locator('textarea[aria-label="Note for this take"]').fill("Third take, saved by this version")
        page.get_by_role("button", name="Save take").click()
        page.wait_for_selector("text=Saved takes (3)")
        takes_now = json.loads(page.evaluate("localStorage.getItem('bones:takes')"))
        check("a take saved here goes on top and the old two are kept exactly", len(takes_now) == 3 and takes_now[1:] == takes_v1)
        new_keys = set(takes_now[0]) - set(takes_v1[0])
        check("a new take has the first version's fields, plus the groove when there is one", set(takes_v1[0]) <= set(takes_now[0]) and new_keys <= {"groove"}, str(new_keys))

        page.goto(f"{base}/v1/")
        page.wait_for_selector("text=Saved takes (3)")
        check("the first version still opens takes saved by this one", "Third take, saved by this version" in page.content())
        ctx.close()

        # ---------------------------------------------------------------- the roller, at both widths and schemes
        for width, height, scheme in ((390, 844, "light"), (390, 844, "dark"), (1280, 900, "light"), (1280, 900, "dark")):
            ctx = new_context(width, height, scheme)
            page = ctx.new_page()
            watch(page, f"roller {width} {scheme}")
            page.goto(f"{base}/")
            page.wait_for_selector("text=Roll unlocked")
            check(f"roller at {width}px, {scheme}: nothing wider than the screen", overflow(page) <= 0, str(overflow(page)))
            colors = page.evaluate("""() => { const el = document.querySelector('.bones'); const cs = getComputedStyle(el); return [cs.backgroundColor, cs.color]; }""")
            check(f"roller at {width}px, {scheme}: the page keeps its own paper and ink", colors == ["rgb(233, 227, 211)", "rgb(30, 28, 24)"], str(colors))
            shot(page, f"roller-{width}-{scheme}")
            page.goto(f"{base}/?daily=2026-12-27")
            page.wait_for_selector("text=Songwriting prompt")
            check(f"a prompt day at {width}px, {scheme}: nothing wider than the screen", overflow(page) <= 0, str(overflow(page)))
            shot(page, f"daily-prompt-{width}-{scheme}")
            page.goto(f"{base}/?daily=2026-12-25")
            page.wait_for_selector("text=Groove to learn")
            shot(page, f"daily-groove-{width}-{scheme}")
            page.goto(f"{base}/?daily=2026-12-26")
            page.wait_for_selector("text=Technique")
            check(f"a technique day at {width}px, {scheme}: nothing wider than the screen", overflow(page) <= 0, str(overflow(page)))
            shot(page, f"daily-rule-{width}-{scheme}")
            ctx.close()

        # ---------------------------------------------------------------- rolling, locks, the groove
        ctx = new_context()
        page = ctx.new_page()
        watch(page, "rolling")
        page.goto(f"{base}/")
        page.wait_for_selector("text=Roll unlocked")
        bank = json.loads(page.evaluate("""async () => { const m = await import('/src/grooves.js'); return JSON.stringify(m.GROOVES.map(g => ({name: g.name, meter: g.meter, id: g.id, steps: g.hh.length, bpm: g.bpm}))); }"""))
        by_name = {g["name"]: g for g in bank}
        fits = True
        seen_meters = set()
        widest = 0
        for _ in range(120):
            page.get_by_role("button", name="Roll unlocked").click()
            meter = page.locator('[data-row="Meter"]').get_attribute("data-meter")
            groove = row(page, "Starting groove")
            seen_meters.add(meter)
            if meter == "free":
                fits = fits and groove == "None in free time"
            else:
                fits = fits and groove in by_name and by_name[groove]["meter"] == meter
                widest = max(widest, page.evaluate("Math.max(0, ...[...document.querySelectorAll('pre')].map(p => p.scrollWidth - p.clientWidth))"))
            if overflow(page) > 0:
                fits = False
        check("120 rolls: the starting groove is always in the rolled meter, and the page never grows sideways", fits, str(seen_meters))
        check("120 rolls reached several meters", len(seen_meters) >= 5, str(seen_meters))
        print(f"       widest grid ran {widest}px past its box at 390px (it scrolls inside the box)")

        # lock the groove, roll, and it stays with its meter
        while page.locator('[data-row="Meter"]').get_attribute("data-meter") == "free":
            page.get_by_role("button", name="Roll unlocked").click()
        held = (row(page, "Starting groove"), page.locator('[data-row="Meter"]').get_attribute("data-meter"))
        page.get_by_role("button", name="Lock Starting groove").click()
        stayed = True
        for _ in range(40):
            page.get_by_role("button", name="Roll unlocked").click()
            stayed = stayed and (row(page, "Starting groove"), page.locator('[data-row="Meter"]').get_attribute("data-meter")) == held
        check("a locked groove stays through 40 rolls, with its meter", stayed)
        page.get_by_role("button", name="Unlock Starting groove").click()

        # reroll the groove alone: 4/4 has plenty, so it changes and nothing else does
        while page.locator('[data-row="Meter"]').get_attribute("data-meter") != "4/4":
            page.get_by_role("button", name="Roll unlocked").click()
        before = {k: row(page, k) for k in ("Style", "Groove rule", "Next layer", "Tonal seed", "Structure", "Tempo", "Starting groove")}
        page.get_by_role("button", name="Reroll Starting groove").click()
        after = {k: row(page, k) for k in before}
        check("rerolling the groove changes the groove and nothing else", after["Starting groove"] != before["Starting groove"] and all(after[k] == before[k] for k in before if k != "Starting groove"))

        # the click can be set to the groove's home tempo, in a meter where the two count the same thing
        home = by_name[row(page, "Starting groove")]
        if row(page, "Tempo") == str(home["bpm"]):
            page.get_by_role("button", name="Faster").click()
        page.get_by_role("button", name=re.compile("^Set the tempo to the groove's home tempo")).click()
        check("Tempo to N sets the click to the groove's home tempo, and the button goes once it matches",
              row(page, "Tempo") == str(home["bpm"]) and page.get_by_role("button", name=re.compile("^Set the tempo to the groove's home tempo")).count() == 0)

        # copy the grid
        text, how = copied(page, "Copy grid")
        check("Copy grid gives the four lines of the grid", len(text.strip().split("\n")) == 4 and "KK |" in text, how)

        # copy as a chart
        structure = row(page, "Structure")
        style = row(page, "Style")
        text, how = copied(page, "Copy as a chart")
        try:
            song = json.loads(text)["songs"][0]
        except Exception:  # noqa: BLE001
            song = None
        check("Copy as a chart gives one song named for the roll, with a section for each part of the structure",
              bool(song) and song["title"] == f"{style}: {structure}" and len(song["sections"]) >= 4 and song["sections"][0]["groove"] is not None, how)
        check("after copying, the page says where to paste it", page.get_by_text("Back up, or bring charts in").count() >= 1 or how == "by hand")
        shot(page, "roller-after-copy-390")

        if args.drum_charts and song:
            charts = ctx.new_page()
            watch(charts, "drum charts")
            charts.goto(f"{base}/charts/index.html")
            charts.wait_for_selector("#song-list", state="attached")
            charts.wait_for_timeout(600)
            charts.evaluate("location.hash = '#songs'")
            charts.wait_for_timeout(300)
            charts.locator("details.paste summary").click()
            charts.locator("#paste-box").fill(text)
            charts.locator("#paste-go").click()
            charts.wait_for_timeout(300)
            said = charts.locator("#paste-msg").inner_text()
            listed = charts.locator("#song-list").inner_text()
            check("the real Drum charts page takes the pasted chart and lists it", "Added 1 chart" in said and song["title"] in listed, f"{said!r} / {listed[:120]!r}")
            charts.close()

        # the groove bank
        page.locator("summary", has_text="Groove bank").click()
        page.get_by_role("button", name=re.compile(r"^Seven Dwarfs")).click()
        kept = {k: row(page, k) for k in ("Style", "Groove rule", "Next layer", "Tonal seed", "Structure", "Tempo")}
        page.get_by_role("button", name="Put it in this roll").click()
        page.wait_for_timeout(700)
        check("a groove put in this roll shows there with its meter, locked, and the rest of the roll is left alone",
              row(page, "Starting groove") == "Seven Dwarfs" and page.locator('[data-row="Meter"]').get_attribute("data-meter") == "7/8"
              and page.get_by_role("button", name="Unlock Starting groove").count() == 1 and all(row(page, k) == v for k, v in kept.items()))
        check("the page goes to the groove in the roll and says what happened",
              page.get_by_text("From the groove bank, and locked").count() == 1 and page.locator('[data-row="Starting groove"]').first.evaluate("el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }"))
        for _ in range(10):
            page.get_by_role("button", name="Roll unlocked").click()
        check("later rolls keep it", row(page, "Starting groove") == "Seven Dwarfs" and page.locator('[data-row="Meter"]').get_attribute("data-meter") == "7/8")
        shot(page, "bank-open-390")
        page.get_by_role("button", name=re.compile(r"^Polite Punk")).click()
        page.get_by_role("button", name="Roll a song around it").click()
        page.wait_for_timeout(700)
        check("a song rolled around a groove from the bank starts at its home tempo with the groove locked",
              row(page, "Starting groove") == "Polite Punk" and row(page, "Tempo") == "170" and page.locator('[data-row="Meter"]').get_attribute("data-meter") == "4/4"
              and page.get_by_role("button", name="Unlock Starting groove").count() == 1)
        # the click stops when the roller is left
        page.get_by_role("button", name="Start click").click()
        page.wait_for_timeout(150)
        was_playing = page.get_by_role("button", name="Stop click").count() == 1
        page.get_by_role("link", name="Daily thought").click()
        page.wait_for_selector("h2")
        page.get_by_role("link", name="Roller").click()
        page.wait_for_selector("text=Roll unlocked")
        check("the click stops when the roller is left", was_playing and page.get_by_role("button", name="Start click").count() == 1)
        nameless = page.evaluate("""() => [...document.querySelectorAll('button, a')].filter(b => !(b.textContent || '').trim() && !b.getAttribute('aria-label')).length""")
        check("every button and link has a name", nameless == 0, str(nameless))
        ctx.close()

        # ---------------------------------------------------------------- the daily thought
        ctx = new_context()
        page = ctx.new_page()
        watch(page, "daily")
        feed = json.loads(open(os.path.join(ROOT, "daily", "2026-12.json")).read())["days"]
        agree = True
        for day in ("2026-12-25", "2026-12-26", "2026-12-27", "2026-12-31"):
            page.goto(f"{base}/?daily={day}")
            page.wait_for_selector("h2")
            entry = feed[day]
            agree = agree and page.locator("h2").inner_text().strip() == entry["title"] and entry["label"].upper() in page.locator("section").first.inner_text().upper() and entry["day"].upper() in page.locator("section").first.inner_text().upper()
            if entry.get("grid"):
                agree = agree and page.locator("pre").first.inner_text().strip("\n") == entry["grid"]
        check("each day in the app is the day in the file: same kind, title and grid", agree)

        page.goto(f"{base}/?daily=2026-12-25")
        page.wait_for_selector("h2")
        first = page.locator("h2").inner_text()
        page.get_by_role("link", name=re.compile("The day after")).click()
        page.wait_for_function("location.search === '?daily=2026-12-26'")
        second = page.locator("h2").inner_text()
        page.go_back()
        page.wait_for_function("location.search === '?daily=2026-12-25'")
        check("the next day is a new address and a new thought, and Back returns", second != first and page.locator("h2").inner_text() == first)

        text, how = copied(page, "Copy this thought")
        check("Copy this thought gives the words, the grid and the link", first in text and "KK |" in text and "?daily=2026-12-25" in text, how)

        # groove day -> a song around it
        page.get_by_role("button", name="Roll a song around it").click()
        page.wait_for_selector("text=Roll unlocked")
        check("a groove day opens the roller around that groove, locked, at the roller's own address",
              row(page, "Starting groove") == feed["2026-12-25"]["title"] and page.get_by_role("button", name="Unlock Starting groove").count() == 1 and page.evaluate("location.search") == "")
        check("the roll starts at the groove's home tempo", row(page, "Tempo") == str(feed["2026-12-25"]["groove"]["bpm"]))

        # rule day -> a song with that rule
        page.goto(f"{base}/?daily=2026-12-26")
        page.get_by_role("button", name="Roll a song with this rule").click()
        page.wait_for_selector("text=Roll unlocked")
        check("a technique day opens the roller with that rule, locked", row(page, "Groove rule") == feed["2026-12-26"]["title"] and page.get_by_role("button", name="Unlock Groove rule").count() == 1)

        # prompt day -> the same roll in the roller
        page.goto(f"{base}/?daily=2026-12-27")
        page.get_by_role("button", name="Open in the roller").click()
        page.wait_for_selector("text=Roll unlocked")
        r = feed["2026-12-27"]["roll"]
        same = (row(page, "Style") == r["style"] and row(page, "Tempo") == str(r["bpm"]) and page.locator('[data-row="Meter"]').get_attribute("data-meter") == r["meter"]
                and row(page, "Structure") == r["structure"] and row(page, "Groove rule") == r["rule"] and row(page, "Next layer") == r["layer"]
                and row(page, "Tonal seed") == r["tonal"] and row(page, "Starting groove") == (r["groove"] or "None in free time"))
        check("a prompt day opens in the roller as the same roll", same)
        ctx.close()

        # the click: scheduled at the rolled tempo with beat one accented, as in the first version (heard by nobody here)
        ctx = new_context()
        page = ctx.new_page()
        watch(page, "click")
        page.add_init_script("""(() => {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          window.__clicks = [];
          const make = AC.prototype.createOscillator;
          AC.prototype.createOscillator = function () {
            const osc = make.call(this);
            const start = osc.start.bind(osc);
            osc.start = (t) => { window.__clicks.push({ t, f: osc.frequency.value }); return start(t); };
            return osc;
          };
        })();""")
        page.goto(f"{base}/?daily=2026-12-27")
        page.get_by_role("button", name="Open in the roller").click()
        page.wait_for_selector("text=Roll unlocked")
        bpm = int(row(page, "Tempo"))
        page.get_by_role("button", name="Start click").click()
        page.wait_for_timeout(2600)
        page.get_by_role("button", name="Stop click").click()
        clicks = page.evaluate("window.__clicks || []")
        gaps = [b["t"] - a["t"] for a, b in zip(clicks, clicks[1:])]
        steady = len(clicks) >= 5 and all(abs(g - 60 / bpm) < 0.002 for g in gaps)
        accents = all((c["f"] == 1500) == (i % 4 == 0) for i, c in enumerate(clicks))
        check(f"the click is scheduled every {60 / bpm:.3f}s at {bpm} BPM in 4/4, with beat one accented", steady and accents, f"{len(clicks)} clicks, gaps {gaps[:4]}")
        after = len(page.evaluate("window.__clicks"))
        page.wait_for_timeout(700)
        check("Stop click stops it", len(page.evaluate("window.__clicks")) == after)
        ctx.close()

        # today follows the calendar, in the viewer's own time zone
        ctx = new_context()
        page = ctx.new_page()
        watch(page, "today")
        page.clock.install(time=datetime.datetime(2026, 12, 26, 4, 59, 20, tzinfo=datetime.timezone.utc))  # 11:59:20 PM on Dec 25 in New York
        page.goto(f"{base}/?daily")
        page.wait_for_selector("h2")
        top = page.locator("section").first.inner_text().upper()
        check("?daily shows today by the viewer's own calendar", "TODAY" in top and "FRIDAY, DECEMBER 25, 2026" in top, top[:80])
        page.clock.fast_forward(90_000)
        page.wait_for_timeout(200)
        top = page.locator("section").first.inner_text().upper()
        check("left open past midnight, it moves on to the new day", "SATURDAY, DECEMBER 26, 2026" in top, top[:80])
        page.get_by_role("link", name="Roller").click()
        page.wait_for_selector("text=Roll unlocked")
        check("the Roller link goes back to the roller", page.evaluate("location.search") == "")
        ctx.close()

        browser.close()

    server.shutdown()
    check("no page errors and nothing on the console", not problems, "; ".join(problems[:5]))
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)} of {len(results)} checks passed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
