// Every tuning number and colour of Sunset Coast GP in one place, so the
// rest of the game reads like a rulebook instead of a pile of literals.
export const STEP = 1 / 60;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const BEST_KEY = 'sunset-coast-gp-best-ms';

// The race: laps, drivers, and the track itself.
export const RACE_LAPS = 3;
export const TRACK_HALF_WIDTH = 56;
export const TRACK = {
  width: 3600,
  height: 2400,
  // Closed loop, clockwise, start/finish on the beach straight at the south.
  // Shape: beach straight, east hairpin, S-curves through the palm grove,
  // west bridge over the lagoon, back to the straight.
  points: [
    [700, 1885], [1500, 1920], [2500, 1900], [3100, 1800],
    [3300, 1500], [3150, 1200], [2700, 1050], [2300, 850],
    [1900, 950], [1600, 700], [1200, 550], [700, 650],
    [450, 950], [350, 1300], [400, 1650], [520, 1800],
  ],
};

// The cars: the player plus three rivals, each with its own silhouette
// (not just a colour), top speed and cornering nerve. Names and numbers
// are invented for this game. The rivals are quick enough to keep the
// field tight: a race that ends 4 seconds apart feels empty.
export const DRIVERS = [
  { name: 'YOU', fullName: 'You  •  #7 Sunny', number: 7, color: '#ffc233', dark: '#c78d00', body: 'dart', topSpeed: 565, accel: 430, grip: 1.0, nerve: 1.0, isPlayer: true },
  { name: 'MIRA', fullName: 'Mira Sol  •  #12 Coral', number: 12, color: '#ff5d5d', dark: '#b32e2e', body: 'muscle', topSpeed: 560, accel: 425, grip: 0.99, nerve: 1.0, isPlayer: false },
  { name: 'BIMO', fullName: 'Bimo Reef  •  #23 Teal', number: 23, color: '#19c2b8', dark: '#0a7d78', body: 'wedge', topSpeed: 565, accel: 430, grip: 1.0, nerve: 1.0, isPlayer: false },
  { name: 'SARI', fullName: 'Sari Palm  •  #34 Violet', number: 34, color: '#9b6bff', dark: '#5f34b8', body: 'fin', topSpeed: 555, accel: 420, grip: 0.98, nerve: 0.98, isPlayer: false },
];

// How a car answers its driver: steering bite, braking, and what the grass costs.
// The cars read at thumbnail size, so they are bigger than the old 46x24.
export const CAR = {
  length: 56,
  width: 30,
  steerRate: 3.5,
  brake: 760,
  reverseTop: 170,
  offTrackDrag: 1.9,
  offTrackTop: 235,
  driftSteer: 1.35,
};

// Nitro: pads on the road hand out a charge (two at most); Shift spends one.
export const NITRO = {
  maxCharges: 2,
  boostSpeed: 265,
  boostSeconds: 1.15,
  padRadius: 34,
  // Sample fractions along the lap where the pads sit: end of the beach
  // straight, exit of the S-curves, exit of the lagoon bridge.
  padsAt: [0.16, 0.52, 0.83],
};

// Golden-hour coast palette: the infield is sun-baked gold, not noon
// green, so the sunset reads at a glance instead of through a thin grade
// — pale cream beach, deep teal sea with gold glitter, dark warm asphalt
// with red-white curbs, so the road reads even shrunk to a stamp.
export const PALETTE = {
  grass: '#d2a95e',
  grassDark: '#bd9850',
  sand: '#f2d49a',
  sandDark: '#e6c483',
  sea: '#17779c',
  seaDeep: '#12607f',
  lagoon: '#2a9ab0',
  asphalt: '#453f47',
  asphaltDark: '#3b353d',
  edgeLine: '#f4f6f8',
  centreDash: '#ffd94d',
  curbRed: '#e5484d',
  curbWhite: '#f8f9fa',
  startBlack: '#14181d',
  startWhite: '#ffffff',
  sun: '#ff9a3c',
  sunCore: '#ffd27a',
  smoke: 'rgba(216, 205, 184, 0.55)',
  hudPanel: 'rgba(12, 20, 28, 0.85)',
  hudText: '#ffffff',
  hudAccent: '#ffd94d',
  tree: '#2f9e4f',
  treeDark: '#237a3c',
  trunk: '#8a5a33',
};
