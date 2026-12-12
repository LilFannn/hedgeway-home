// Building one garden: where the burrow, gate, key, apples, bees and rings sit.
import { LEVELS } from "./config.js";
import { makeRng, shuffle } from "./random.js";
import { generateMaze, findPath, distancesFrom, deadEnds, farCells, openDirs } from "./maze.js";

export function createLevel(levelIndex, runSeed) {
  const spec = LEVELS[levelIndex];
  const rng = makeRng(`${runSeed}:${levelIndex}`);
  const maze = generateMaze(spec.cols, spec.rows, rng, spec.braid);
  const start = { x: 0, y: spec.rows - 1 };
  const dist = distancesFrom(maze, start);
  // The gate is the farthest reachable corner-ish cell: worth finding, always marked.
  let gate = { x: spec.cols - 1, y: 0 };
  let best = -1;
  for (let y = 0; y < spec.rows; y++)
    for (let x = 0; x < spec.cols; x++) {
      const d = dist[y * spec.cols + x] + (x === spec.cols - 1 ? 2 : 0) + (y === 0 ? 2 : 0);
      if (d > best) { best = d; gate = { x, y }; }
    }
  // The key sits far from both burrow and gate, so the route bends.
  const keyPool = farCells(maze, start, rng, 8, Math.floor(spec.cols * 0.8))
    .filter((c) => !(c.x === gate.x && c.y === gate.y))
    .sort((a, b) =>
      (Math.abs(b.x - gate.x) + Math.abs(b.y - gate.y)) -
      (Math.abs(a.x - gate.x) + Math.abs(a.y - gate.y)));
  const key = keyPool[0] || { x: Math.floor(spec.cols / 2), y: Math.floor(spec.rows / 2) };

  const taken = new Set([`${start.x},${start.y}`, `${gate.x},${gate.y}`, `${key.x},${key.y}`]);
  const ends = shuffle(rng, deadEnds(maze).filter((c) => !taken.has(`${c.x},${c.y}`)));
  const apples = [];
  for (const c of ends) {
    if (apples.length >= spec.apples) break;
    if (apples.every((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) >= 3)) {
      apples.push({ ...c, got: false });
      taken.add(`${c.x},${c.y}`);
    }
  }
  while (apples.length < spec.apples) {
    const c = { x: Math.floor(rng() * spec.cols), y: Math.floor(rng() * spec.rows) };
    if (taken.has(`${c.x},${c.y}`)) continue;
    apples.push({ ...c, got: false });
    taken.add(`${c.x},${c.y}`);
  }

  // Bees patrol a real corridor path back and forth; the route is learnable.
  const bees = [];
  for (let i = 0; i < spec.bees; i++) {
    const anchors = farCells(maze, start, rng, 4, 5 + i * 2)
      .filter((c) => !taken.has(`${c.x},${c.y}`));
    if (anchors.length < 2) break;
    const path = findPath(maze, anchors[0], anchors[1]);
    if (path.length < 4) continue;
    bees.push({
      path, at: rng() * (path.length - 1), dir: 1,
      speed: 1.5 + levelIndex * 0.14 + rng() * 0.3,
      x: path[0].x, y: path[0].y, phase: rng() * Math.PI * 2,
    });
  }

  // Portal rings come in pairs and genuinely shorten (or lengthen) a route.
  const portals = [];
  for (let i = 0; i < spec.portals; i++) {
    const spots = farCells(maze, start, rng, 6, 6)
      .filter((c) => !taken.has(`${c.x},${c.y}`));
    if (spots.length < 2) break;
    const a = spots[0], b = spots[spots.length - 1];
    portals.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, hue: i });
    taken.add(`${a.x},${a.y}`); taken.add(`${b.x},${b.y}`);
  }

  const solution = findPath(maze, start, key).concat(findPath(maze, key, gate).slice(1));
  return {
    spec, maze, start, gate, key, apples, bees, portals, solution,
    parSteps: Math.max(1, solution.length - 1),
    junctions: countJunctions(maze),
  };
}

function countJunctions(maze) {
  let n = 0;
  for (let y = 0; y < maze.rows; y++)
    for (let x = 0; x < maze.cols; x++)
      if (openDirs(maze, x, y).length >= 3) n++;
  return n;
}

export function freshRun(runSeed) {
  return {
    runSeed,
    levelIndex: 0,
    score: 0,
    totalSteps: 0,
    totalApples: 0,
    stings: 0,
    startedAt: 0,
    elapsed: 0,
    best: loadBest(),
  };
}

export function loadBest() {
  try { return Number(localStorage.getItem("hedgeway-best") || 0); } catch { return 0; }
}

export function saveBest(score) {
  try {
    if (score > loadBest()) localStorage.setItem("hedgeway-best", String(score));
  } catch { /* private mode: the run still counts on screen */ }
}
