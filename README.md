# Bones

Drums first, then everything else. A songwriting prompt generator: roll a set of parameters, play the click, track the drums, then layer.

## What a roll gives you

- **Style**, with a tempo range and time signatures that fit it
- **Structure**, drawn as a bar map so you know how long each section runs
- **Groove rule**: one hard constraint, such as "no crash cymbals anywhere in the song"
- **Next layer**: what goes on after the drums are down
- **Tonal seed**, which you can ignore

Lock anything you want to keep and reroll the rest. The click runs at the rolled tempo with beat one accented. Saved takes and their notes stay in the browser you saved them in; they don't sync between devices.

## Developing

The source is `src/Bones.jsx` (React). The build bundles it into `app.js`, which `index.html` loads:

```
npm install
npm run build
```

Commit the rebuilt `app.js`. GitHub Pages serves the repo root as is.

To change what can be rolled, edit the `STYLES`, `STRUCTURES`, `RULES`, `LAYERS` and `TONAL` lists at the top of `src/Bones.jsx`.
