// Hedgeway Home — level table and palette. One job: the numbers that tune the run.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const BOARD_X = 24;
export const BOARD_Y = 24;
export const BOARD_W = 896;
export const BOARD_H = 672;
export const CELL = 56;

// Eight gardens. Each step up is bigger, tighter on time per cell, and adds
// one readable twist: bees first, then portal rings, then both at speed.
export const LEVELS = [
  { name: "1 · First Hedge",   cols: 13, rows: 9,  time: 60,  apples: 3, bees: 0, portals: 0, braid: 0.02, pulses: 3 },
  { name: "2 · Apple Turn",    cols: 15, rows: 11, time: 75,  apples: 4, bees: 1, portals: 0, braid: 0.04, pulses: 3 },
  { name: "3 · Bee Lane",      cols: 17, rows: 11, time: 85, apples: 4, bees: 2, portals: 0, braid: 0.06, pulses: 3 },
  { name: "4 · Twin Rings",    cols: 19, rows: 13, time: 95, apples: 5, bees: 2, portals: 1, braid: 0.08, pulses: 3 },
  { name: "5 · Long Shadows",  cols: 21, rows: 13, time: 105, apples: 5, bees: 3, portals: 1, braid: 0.10, pulses: 2 },
  { name: "6 · Ring & Sting",  cols: 23, rows: 15, time: 120, apples: 6, bees: 4, portals: 2, braid: 0.12, pulses: 2 },
  { name: "7 · The Deep Hedge",cols: 27, rows: 17, time: 135, apples: 6, bees: 5, portals: 2, braid: 0.14, pulses: 2 },
  { name: "8 · Home Gate",     cols: 31, rows: 19, time: 155, apples: 8, bees: 6, portals: 3, braid: 0.16, pulses: 2 },
];

export const COLORS = {
  ink: "#17301f",
  paper: "#f7ead0",
  panel: "#fff6df",
  pathA: "#f3dfae",
  pathB: "#ecd49c",
  hedge: "#2e7d46",
  hedgeDark: "#1d5c33",
  hedgeLight: "#57a863",
  gold: "#f2b63c",
  goldDark: "#b97a16",
  red: "#d94f3d",
  fox: "#ef7d32",
  foxDark: "#c85a1e",
  cream: "#fff3d6",
  ring: "#8b5cf6",
  ringLight: "#c4b5fd",
  sky: "#bfe3c8",
};

export const SCORE = { apple: 100, key: 150, gate: 300, secondLeft: 10, sting: -50 };
