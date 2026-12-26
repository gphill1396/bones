/* The groove bank: one-bar starting grooves written as a text grid.
   x = closed hi-hat (or the ride, when the top row is RD), O = open hi-hat,
   o = snare or kick at full volume, g = ghost note on the snare, - = rest.

   Each groove has a home tempo in the usual pulse for its meter (a quarter note, or a dotted
   quarter in 6/8 and 12/8). None of them has been played back: trust your ears over the grid.
   To add one, add a row. The tests check that every row is as long as its count line. */

const C44 = "1 e & a 2 e & a 3 e & a 4 e & a";
const C34 = "1 e & a 2 e & a 3 e & a";
const C24 = "1 e & a 2 e & a";
const C54 = "1 e & a 2 e & a 3 e & a 4 e & a 5 e & a";
const C1516 = "1 e & a 2 e & a 3 e & a 4 e &";
const TRIP = "1 t t 2 t t 3 t t 4 t t";
const C68 = "1 & 2 & 3 & 4 & 5 & 6 &";
const C7 = "1 & 2 & 3 & 4 & 5 & 6 & 7 &";
const C98 = "1 & 2 & 3 & 4 & 5 & 6 & 7 & 8 & 9 &";
const C118 = "1 2 3 1 2 3 1 2 3 1 2";
const C128 = "1 . . 2 . . 3 . . 4 . .";

export const GROOVES = [
  /* The thirty from the groove series, in its order. */
  { id: "front-porch", name: "Front Porch", family: "Pocket", meter: "4/4", label: "4/4", bpm: 92, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-x-", sn: "----o--g-g--o---", kk: "o--o------o--o--", note: "Two ghosts sit either side of beat 3. Keep them quieter than the hats." },
  { id: "heavy-on-the-one", name: "Heavy On The One", family: "Pocket", meter: "4/4", label: "4/4", bpm: 100, count: C44, top: "HH", hh: "x-x-x-xOx-x-x-x-", sn: "----o-------o--g", kk: "o------o--oo----", note: "Hit beat 1 harder than anything else in the bar. The open hat on the a of 2 answers it." },
  { id: "half-time-shuffle-my-way", name: "Half-Time Shuffle, My Way", family: "Pocket", meter: "4/4", label: "4/4 in triplets", triplets: true, bpm: 84, count: TRIP, top: "HH", hh: "x-xx-xx-xx-x", sn: "-g--g-og--g-", kk: "o----o--o---", note: "The backbeat is on 3. Ghost the middle triplet of each beat." },
  { id: "elevator-up", name: "Elevator Up", family: "Pocket", meter: "4/4", label: "4/4", bpm: 104, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-x-", sn: "----o---------o-", kk: "o-o---o--o-o----", note: "The second backbeat lands late, on the and of 4, and the bar tips into the next one." },
  { id: "sticky-floor", name: "Sticky Floor", family: "Pocket", meter: "4/4", label: "4/4", bpm: 96, count: C44, top: "HH", hh: "xxxxxxxxxxxxxxxO", sn: "----o--g----o---", kk: "o--o--o---o-----", note: "Sixteenths on the hat with one hand if you can. Open on the last note and close it on 1." },
  { id: "late-for-work", name: "Late For Work", family: "Behind the beat", meter: "4/4", label: "4/4", bpm: 86, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-x-", sn: "----o-------o---", kk: "o--o---o--o-----", note: "Written straight. Play the kicks a hair early and the snare a hair late." },
  { id: "boom-bap-biscuit", name: "Boom Bap Biscuit", family: "Behind the beat", meter: "4/4", label: "4/4", bpm: 90, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-x-", sn: "----o-------o---", kk: "o------oo-----o-", note: "The kick pair across beat 3 is the hook. Leave the rest alone." },
  { id: "head-nod", name: "Head Nod", family: "Behind the beat", meter: "4/4", label: "4/4", bpm: 88, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-O-", sn: "----o--g----o---", kk: "oo-----o--o-----", note: "Two quick kicks to start the bar. Open hat on the and of 4." },
  { id: "trap-door", name: "Trap Door", family: "Behind the beat", meter: "4/4", label: "4/4, half-time feel", bpm: 140, count: C44, top: "HH", hh: "xxxxxxxxxxxxxxxx", sn: "--------o-------", kk: "o-----o-------o-", note: "One snare a bar, on 3. Add a hat roll wherever the bar feels empty." },
  { id: "dusty-45", name: "Dusty 45", family: "Behind the beat", meter: "4/4", label: "4/4", bpm: 82, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-x-", sn: "-g--o-g--g--o--g", kk: "o--o------oo----", note: "Ghost notes carry it. If they are as loud as the backbeat, start over." },
  { id: "hand-me-downs", name: "Hand Me Downs", family: "Ghosts and linear", meter: "4/4", label: "4/4, linear", bpm: 98, count: C44, top: "HH", hh: "-xx--x-xx-xx-x-x", sn: "----o-------o---", kk: "o--o--o--o----o-", note: "No two limbs ever land together. Say it out loud before you play it." },
  { id: "paradiddle-motel", name: "Paradiddle Motel", family: "Ghosts and linear", meter: "4/4", label: "4/4", bpm: 90, count: C44, top: "HH", hh: "x-xx-x--x-xx-x--", sn: "-g--o-gg-g--o-gg", kk: "o-----o---o-----", note: "A paradiddle split between hat and snare, right hand on the hat. Accent the two backbeats only." },
  { id: "ghost-town", name: "Ghost Town", family: "Ghosts and linear", meter: "4/4", label: "4/4", bpm: 94, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-x-", sn: "-g-go--g-g-go-g-", kk: "o--o--o---o-----", note: "Six ghost notes a bar. The kick starts out in threes underneath." },
  { id: "three-against-the-wall", name: "Three Against The Wall", family: "Ghosts and linear", meter: "4/4", label: "4/4", bpm: 108, count: C44, top: "HH", hh: "x--x--x--x--x--x", sn: "----o-------o---", kk: "o-----o-o-----o-", note: "The hat plays every third sixteenth and drifts across the bar. Backbeat stays put." },
  { id: "left-foot-homework", name: "Left Foot Homework", family: "Ghosts and linear", meter: "4/4", label: "4/4", bpm: 100, count: C44, top: "RD", hh: "x-x-x-x-x-x-x-x-", sn: "--g-o--g--g-o---", kk: "o--o----oo------", note: "Ride on top. Hat foot on all four quarter notes, which is the homework." },
  { id: "seven-dwarfs", name: "Seven Dwarfs", family: "Odd meters", meter: "7/8", label: "7/8, counted 2+2+3", bpm: 120, count: C7, top: "HH", hh: "x-x-x-x-x-x-x-", sn: "----o-------o-", kk: "o--o----o-o---", note: "Count it 1-2, 1-2, 1-2-3. The last snare sets up the next bar." },
  { id: "five-dollar-fill", name: "Five Dollar Fill", family: "Odd meters", meter: "5/4", label: "5/4, counted 3+2", bpm: 96, count: C54, top: "HH", hh: "x-x-x-x-x-x-x-x-x-x-", sn: "----o-------o---o---", kk: "o--o--o---o--o------", note: "Beats 4 and 5 both get a snare, so the bar ends twice." },
  { id: "nine-lives", name: "Nine Lives", family: "Odd meters", meter: "9/8", label: "9/8, counted 2+2+2+3", bpm: 132, count: C98, top: "HH", hh: "x-x-x-x-x-x-x-x-x-", sn: "----o-------o-----", kk: "o-------o-----o-o-", note: "The last group of three gets the two kicks. Everything before it is setup." },
  { id: "limp", name: "Limp", family: "Odd meters", meter: "15/16", label: "15/16", bpm: 92, count: C1516, top: "HH", hh: "x-x-x-x-x-x-x-x", sn: "----o-------o--", kk: "o--o--o---o----", note: "A bar of 4/4 with the last sixteenth cut off. It sounds like a skip in the record." },
  { id: "waltz-with-a-limp", name: "Waltz With A Limp", family: "Odd meters", meter: "6/8", label: "6/8", bpm: 72, count: C68, top: "HH", hh: "x-x-x-x-x-x-", sn: "------o-----", kk: "o---o-----o-", note: "One backbeat, on 4. The kick on 6 pulls you around the corner." },
  { id: "lagos-bus", name: "Lagos Bus", family: "Borrowed rhythms", meter: "4/4", label: "4/4", bpm: 112, count: C44, top: "HH", hh: "x-xxx-xxx-xxx-xx", sn: "----g-o--g--o-g-", kk: "o--o---o--o-----", note: "The hat pattern is the groove. The first full snare lands on the and of 2, with only a ghost on 2." },
  { id: "bossa-down-the-hall", name: "Bossa Down The Hall", family: "Borrowed rhythms", meter: "4/4", label: "4/4", bpm: 120, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-x-", sn: "o--o--o---o--o--", kk: "o-----o-o-----o-", note: "Snare row is a cross-stick. Play it quiet enough to talk over." },
  { id: "second-line-sandwich", name: "Second Line Sandwich", family: "Borrowed rhythms", meter: "4/4", label: "4/4", bpm: 96, count: C44, top: "HH", hh: "----x-------x---", sn: "o-go-go-g-o-o-g-", kk: "o------o--o---o-", note: "All snare, with the hat foot on 2 and 4. Let the accents swing a little." },
  { id: "bell-in-the-basement", name: "Bell In The Basement", family: "Borrowed rhythms", meter: "12/8", label: "12/8", bpm: 100, count: C128, top: "HH", hh: "x-x-xx-x-x-x", sn: "---o-----o--", kk: "o-----o-----", note: "The top row is a bell pattern: play it on the bell of the ride or a cowbell. Cross-stick underneath." },
  { id: "havana-parking-lot", name: "Havana Parking Lot", family: "Borrowed rhythms", meter: "4/4", label: "4/4, songo-inspired", bpm: 104, count: C44, top: "HH", hh: "x---x---x---x---", sn: "--o--g-o--o--g-o", kk: "---o--o----o--o-", note: "No kick on beat 1. The hat row is your foot, or a cowbell, on the quarter notes." },
  { id: "twinkle-dad", name: "Twinkle Dad", family: "Fast, half-time and swing", meter: "4/4", label: "4/4", bpm: 150, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-O-", sn: "----o-----o-o---", kk: "o-o---o-o-------", note: "Snare on 2, the and of 3, and 4, so the back half pushes. Open hat on the and of 4." },
  { id: "basement-half-time", name: "Basement Half-Time", family: "Fast, half-time and swing", meter: "4/4", label: "4/4, half-time feel", bpm: 160, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-x-", sn: "--------o-------", kk: "o---o-o-----o-o-", note: "Crash-ride the top row. One huge snare on 3." },
  { id: "polite-punk", name: "Polite Punk", family: "Fast, half-time and swing", meter: "4/4", label: "4/4", bpm: 170, count: C44, top: "HH", hh: "x-x-x-x-x-x-x-x-", sn: "--o---o---o---o-", kk: "o---o---o---o---", note: "Kick on every beat, snare on every and. Stay relaxed or it falls apart by bar four." },
  { id: "feathers", name: "Feathers", family: "Fast, half-time and swing", meter: "4/4", label: "4/4 swing, in triplets", triplets: true, bpm: 132, count: TRIP, top: "RD", hh: "x--x-xx--x-x", sn: "--o-----o---", kk: "o--o--o--o--", note: "Ride pattern on top. The kick is feathered: felt, not heard. Hat foot on 2 and 4." },
  { id: "fives-on-top", name: "Fives On Top", family: "Fast, half-time and swing", meter: "4/4", label: "4/4", bpm: 100, count: C44, top: "HH", hh: "x--x-x--x-x--x-x", sn: "----o-------o---", kk: "o-----o---o-----", note: "The hat plays a two-note figure that restarts every five sixteenths, so it moves against the backbeat." },
  /* Five more, written for the meters Bones rolls that the thirty do not cover: 3/4, 2/4, 7/4 and 11/8. */
  { id: "porch-swing", name: "Porch Swing", family: "Pocket", meter: "3/4", label: "3/4", bpm: 138, count: C34, top: "HH", hh: "x-x-x-x-x-x-", sn: "--------o---", kk: "o-----o-----", note: "Kick on 1, snare on 3. The kick on the and of 2 leans into the backbeat." },
  { id: "second-thoughts", name: "Second Thoughts", family: "Ghosts and linear", meter: "3/4", label: "3/4", bpm: 96, count: C34, top: "HH", hh: "x-x-x-x-x-O-", sn: "----o--g-g--", kk: "o--o----o---", note: "Backbeat on 2 only, with two ghosts after it. The kick takes beat 3, and the open hat on the and of 3 turns the bar over." },
  { id: "driveway-samba", name: "Driveway Samba", family: "Borrowed rhythms", meter: "2/4", label: "2/4, samba-inspired", bpm: 104, count: C24, top: "HH", hh: "x-xxx-xx", sn: "--o--o-o", kk: "o--oo--o", note: "The kick is the heartbeat: 1, the a of 1, 2, the a of 2. Snare row is a cross-stick. Keep it light." },
  { id: "seven-day-week", name: "Seven Day Week", family: "Odd meters", meter: "7/4", label: "7/4, counted 4+3", bpm: 120, count: C7, top: "HH", hh: "xxxxxxxxxxxxxx", sn: "--o---o---o-o-", kk: "o--o-o--o--o--", note: "Eighth-note grid. Backbeat on 2 and 4, then 6 and 7 close the bar back to back." },
  { id: "elevenses", name: "Elevenses", family: "Odd meters", meter: "11/8", label: "11/8, counted 3+3+3+2", bpm: 110, count: C118, top: "HH", hh: "xxxxxxxxxxx", sn: "---o-----o-", kk: "o----oo----", note: "Eighth-note grid. Kick starts groups one and three, snare starts two and four, and the short group throws you back to 1." },
];

/** The grooves written in a meter. The roller only offers a groove that fits the rolled meter. */
export function groovesFor(meter) {
  return GROOVES.filter((g) => g.meter === meter);
}

export function grooveById(id) {
  return GROOVES.find((g) => g.id === id) || null;
}

/** How many steps the grid has. */
export function grooveSteps(groove) {
  return groove.hh.length;
}

/** The groove as a text grid: a count line, then the top row, snare and kick. */
export function grooveText(groove) {
  const spread = (row) => row.split("").join(" ");
  return [
    "     " + groove.count,
    groove.top + " | " + spread(groove.hh) + " |",
    "SN | " + spread(groove.sn) + " |",
    "KK | " + spread(groove.kk) + " |",
  ].join("\n");
}
