/* What Bones can roll. Edit these lists to change it, then run `npm run build`.
   The daily thought picks from the same lists, so an edit here also changes what a past date shows. */

export const STYLES = [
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

export const STRUCTURES = [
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

export const RULES = [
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

export const LAYERS = [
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

export const TONAL = {
  keys: ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"],
  modes: ["major", "minor", "dorian", "mixolydian", "lydian", "phrygian", "harmonic minor", "open tuning, no key"],
};
