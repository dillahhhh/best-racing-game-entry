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

// The cars: the player plus three rivals, each with its own silhouette colour,
// top speed and cornering nerve. Names and numbers are invented for this game.
export const DRIVERS = [
  { name: 'YOU', fullName: 'You  •  #7 Sunny', number: 7, color: '#ffc233', dark: '#c78d00', topSpeed: 565, accel: 430, grip: 1.0, nerve: 1.0, isPlayer: true },
  { name: 'MIRA', fullName: 'Mira Sol  •  #12 Coral', number: 12, color: '#ff5d5d', dark: '#b32e2e', topSpeed: 552, accel: 415, grip: 0.99, nerve: 0.97, isPlayer: false },
  { name: 'BIMO', fullName: 'Bimo Reef  •  #23 Teal', number: 23, color: '#19c2b8', dark: '#0a7d78', topSpeed: 560, accel: 425, grip: 1.0, nerve: 1.0, isPlayer: false },
  { name: 'SARI', fullName: 'Sari Palm  •  #34 Violet', number: 34, color: '#9b6bff', dark: '#5f34b8', topSpeed: 545, accel: 405, grip: 0.98, nerve: 0.94, isPlayer: false },
];

// How a car answers its driver: steering bite, braking, and what the grass costs.
export const CAR = {
  length: 46,
  width: 24,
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

// Golden-hour coast palette: warm olive grass, pale sand, deep teal sea,
// dark asphalt with red-white curbs, so the road reads at a glance even
// shrunk to a stamp — and the whole coast feels like sunset, not noon.
export const PALETTE = {
  grass: '#7aa94f',
  grassDark: '#6b9c46',
  sand: '#f2d492',
  sandDark: '#e8c67e',
  sea: '#1f8fb8',
  seaDeep: '#17779c',
  lagoon: '#2ca6bd',
  asphalt: '#3d4450',
  asphaltDark: '#363c47',
  edgeLine: '#f4f6f8',
  centreDash: '#ffd94d',
  curbRed: '#e5484d',
  curbWhite: '#f8f9fa',
  startBlack: '#14181d',
  startWhite: '#ffffff',
  hudPanel: 'rgba(12, 20, 28, 0.72)',
  hudText: '#ffffff',
  hudAccent: '#ffd94d',
  tree: '#2f9e4f',
  treeDark: '#237a3c',
  trunk: '#8a5a33',
};
