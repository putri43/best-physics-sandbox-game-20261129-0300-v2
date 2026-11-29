// Canyon Crossing v2 — config: every constant that shapes the world, the
// camera, the tools and the scoring. One place to tune the game.
export const CANVAS_W = 1280;
export const CANVAS_H = 480;

// The canyon: the bridge is the whole frame. Sky is a band at the top;
// the river at the bottom is what a fall costs.
export const WORLD = {
  groundY: 300, // top of both cliffs (the deck line)
  leftCliffRight: 200, // x where the left cliff ends
  rightCliffLeft: 1080, // x where the right cliff begins
  riverTop: 438, // top of the river at the canyon floor
  pillar: { x0: 612, x1: 668, top: 300 }, // rock spire mid-canyon
  flagX: 1150, // green flag on the right cliff
  spawnX: 130, // rover starts parked here on the left cliff
};

// Pegs the player snaps beams and cables between. Deck pegs sit on the deck
// line; chord pegs ride above it; anchors sit high on the cliff faces.
export const PEGS = [
  { x: 200, y: 300 }, { x: 320, y: 300 }, { x: 440, y: 300 },
  { x: 560, y: 300 }, { x: 640, y: 292 }, { x: 720, y: 300 },
  { x: 840, y: 300 }, { x: 960, y: 300 }, { x: 1080, y: 300 },
  { x: 320, y: 248 }, { x: 440, y: 248 }, { x: 560, y: 248 },
  { x: 680, y: 248 }, { x: 800, y: 248 }, { x: 920, y: 248 },
  { x: 1040, y: 248 },
];
export const ANCHORS = [
  { x: 118, y: 168 }, { x: 1162, y: 168 },
];

// The autopilot's Warren truss: pairs of peg indexes into PEGS.
export const TRUSS_BEAMS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8],
  [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15],
  [0, 9], [1, 10], [2, 11], [3, 12], [4, 13], [5, 14], [6, 15],
];
// Cables from the high anchors to deck pegs (by PEGS index).
export const TRUSS_CABLES = [
  { from: { x: 118, y: 168 }, to: 2 },
  { from: { x: 118, y: 168 }, to: 4 },
  { from: { x: 1162, y: 168 }, to: 4 },
  { from: { x: 1162, y: 168 }, to: 6 },
];

export const COST = { beam: 5, cable: 2, rover: 0 };
export const MATERIAL_MAX = 200; // the v2 truss is a real truss: 29 beams + 4 cables = 153

export const TOOLS = [
  { id: 'beam', key: '1', label: 'BEAM 1' },
  { id: 'cable', key: '2', label: 'CABLE 2' },
  { id: 'erase', key: '3', label: 'ERASE 3' },
  { id: 'rover', key: '4', label: 'ROVER 4' },
  { id: 'bomb', key: '5', label: 'BOMB 5' },
  { id: 'quake', key: 'q', label: 'QUAKE Q' },
  { id: 'drive', key: '', label: 'DRIVE ▶' },
  { id: 'reset', key: 'r', label: 'RESET R' },
];

export const COLORS = {
  skyTop: '#2f6fb4',
  skyMid: '#7fb2e0',
  skyLow: '#cfe8f7',
  sun: '#ffd94d',
  mesaFar: '#8fa8c8',
  mesaNear: '#6d8ab0',
  cliffTop: '#5d8a4a',
  cliffFace: '#7a5230',
  cliffDark: '#5e3d22',
  strata1: '#8a5f38',
  strata2: '#6b4426',
  river: '#2e7fb8',
  riverLight: '#7cc4ea',
  beamWood: '#c98f4a',
  beamWoodDark: '#a06a2e',
  beamStressMid: '#e07830',
  beamStressHigh: '#d92b1f',
  cable: '#e8e8e8',
  peg: '#f4f4f4',
  pegRing: '#222222',
  roverBody: '#d9382b',
  roverDark: '#8f1d14',
  cargo: '#f2c230',
  cargoDark: '#b98a12',
  flag: '#37d67a',
  hudBg: '#1d2733',
  hudText: '#f2f2f2',
  hudDim: '#9fb0c3',
  accent: '#ffd94d',
  bannerBg: '#12351f',
  bannerText: '#7cf2a8',
};

// Scoring: cargo safe + thrift + speed, same shape as v1.
export const SCORE = { cargo: 500, thriftPerUnit: 2, speedBase: 600, speedPerSec: 10 };
