# Bones

Drums first, then everything else. A songwriting prompt generator: roll a set of parameters, play the click, track the drums, then layer.

## What a roll gives you

- **Style**, with a tempo range and time signatures that fit it
- **Structure**, drawn as a bar map so you know how long each section runs
- **Groove rule**: one hard constraint, such as "no crash cymbals anywhere in the song"
- **Starting groove**: one bar from the groove bank, written as a grid in the rolled meter and near the rolled tempo. Where it breaks the rule, the rule wins
- **Next layer**: what goes on after the drums are down
- **Tonal seed**, which you can ignore

Lock anything you want to keep and reroll the rest. A locked groove keeps its meter. The click runs at the rolled tempo with beat one accented. Saved takes and their notes stay in the browser you saved them in; they don't sync between devices.

The **groove bank** at the bottom of the page lists every groove. Put one in the roll and it locks, so the next roll builds the song around it.

## Daily thought

`?daily` shows one music thought for today, and `?daily=2027-01-15` shows the one for that date. Three kinds take turns: a songwriting prompt (a whole roll), a groove to learn, and a technique (one groove rule to play a song or groove you already know by). The date decides the thought, so every device shows the same one, and each day can be opened in the roller.

The same thoughts are published as plain files, for anything that can't run the page (a morning brief, a script):

- `daily/index.json` lists the months covered and the address pattern
- `daily/2027-01.json` holds that month, keyed by date. Each day has `kind`, `label`, `title`, `text` (the whole thought as sentences), `grid` when there is a groove, and `url` (that day in Bones)

To print today's thought, read this month's file, take `days["YYYY-MM-DD"]` and use `text`, `grid` and `url`. The files cover December 2026 through December 2027; to cover more, move `DAILY_THROUGH` forward in `src/site.js` and build.

## Take it to Drum charts

**Copy as a chart** copies the roll as text the Drum charts page accepts: on its Your songs page, open "Back up, or bring charts in", paste, and press "Add these charts". The structure becomes the sections, the starting groove's grid goes on the first one, and the feel, rule, layer and tonal seed go in the notes. A structure written in letters or numerals (A B C B A, or I to V) keeps them as the chart's rehearsal marks. A single groove can be copied the same way from the groove bank or from a groove day.

Nothing is sent anywhere: the text goes on the clipboard and you paste it. Where Drum charts can't hold something (free time, 11/8, 15/16, ghost notes, open hats), Bones says so before you copy and writes it into the chart's notes.

To get an "Open Drum charts" link beside the button, put your Drum charts address in `DRUM_CHARTS_URL` in `src/site.js` and build.

## Developing

The page is `src/Bones.jsx` (React). The build writes the files in `daily/` and bundles the page into `app.js`, which `index.html` loads:

```
npm install
npm run build
npm test
```

Commit the rebuilt `app.js` and `daily/`. GitHub Pages serves the repo root as is.

Where things live:

- `src/data.js`: the `STYLES`, `STRUCTURES`, `RULES`, `LAYERS` and `TONAL` lists. Edit these to change what can be rolled
- `src/grooves.js`: the groove bank. Add a row to add a groove; the tests check each row against its count line
- `src/roll.js`: how a roll is picked and what a lock holds
- `src/daily.js` and `scripts/daily.mjs`: the daily thought and its files
- `src/drumcharts.js`: the text Drum charts accepts
- `src/takes.js`: saved takes
- `src/site.js`: the site's address, the Drum charts address, and the months the daily files cover

Editing a list changes what past and future dates show, because the daily thought picks from the same lists. `npm test` fails until `npm run build` has rewritten `daily/`.

`npm test` runs the logic tests with nothing but Node. `python3 tests/browser/check.py` drives the built page in a browser (it needs Python Playwright and Chromium): the roller and the daily view at phone and desktop width, the copy buttons, and takes saved by the first version of the page read by this one.
