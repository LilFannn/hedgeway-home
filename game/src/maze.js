// Maze growing and route-finding. Walls are a bitmask per cell: N=1 E=2 S=4 W=8.
import { shuffle } from "./random.js";

export const DIRS = [
  { name: "up", dx: 0, dy: -1, wall: 1, opposite: 4 },
  { name: "right", dx: 1, dy: 0, wall: 2, opposite: 8 },
  { name: "down", dx: 0, dy: 1, wall: 4, opposite: 1 },
  { name: "left", dx: -1, dy: 0, wall: 8, opposite: 2 },
];
export const DIR_BY_NAME = Object.fromEntries(DIRS.map((d) => [d.name, d]));

export function generateMaze(cols, rows, rng, braid = 0) {
  const walls = new Array(cols * rows).fill(15);
  const seen = new Array(cols * rows).fill(false);
  const stack = [[0, rows - 1]];
  seen[(rows - 1) * cols] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = x + d.dx, ny = y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const d = options[Math.floor(rng() * options.length)];
    const nx = x + d.dx, ny = y + d.dy;
    walls[y * cols + x] &= ~d.wall;
    walls[ny * cols + nx] &= ~d.opposite;
    seen[ny * cols + nx] = true;
    stack.push([nx, ny]);
  }
  // Braiding knocks out a few extra walls so later gardens have loops:
  // a wrong turn becomes a detour you can recover from, not a dead stop.
  const knock = Math.floor(cols * rows * braid);
  for (let i = 0; i < knock; i++) {
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    const d = DIRS[Math.floor(rng() * 4)];
    const nx = x + d.dx, ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    walls[y * cols + x] &= ~d.wall;
    walls[ny * cols + nx] &= ~d.opposite;
  }
  return { cols, rows, walls };
}

export function openDirs(maze, x, y) {
  const w = maze.walls[y * maze.cols + x];
  return DIRS.filter((d) => !(w & d.wall));
}

export function canGo(maze, x, y, dir) {
  return !(maze.walls[y * maze.cols + x] & dir.wall);
}

export function findPath(maze, from, to) {
  const { cols, rows } = maze;
  const prev = new Map([[from.y * cols + from.x, null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const d of openDirs(maze, cur.x, cur.y)) {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      const key = ny * cols + nx;
      if (prev.has(key)) continue;
      prev.set(key, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(to.y * cols + to.x)) return [];
  const path = [];
  let cur = to;
  while (cur) { path.push(cur); cur = prev.get(cur.y * cols + cur.x); }
  return path.reverse();
}

export function distancesFrom(maze, from) {
  const { cols } = maze;
  const dist = new Array(maze.cols * maze.rows).fill(-1);
  dist[from.y * cols + from.x] = 0;
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    for (const d of openDirs(maze, cur.x, cur.y)) {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      if (dist[ny * cols + nx] !== -1) continue;
      dist[ny * cols + nx] = dist[cur.y * cols + cur.x] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export function deadEnds(maze) {
  const out = [];
  for (let y = 0; y < maze.rows; y++)
    for (let x = 0; x < maze.cols; x++)
      if (openDirs(maze, x, y).length === 1) out.push({ x, y });
  return out;
}

export function farCells(maze, from, rng, count, minDist) {
  const dist = distancesFrom(maze, from);
  const cells = [];
  for (let y = 0; y < maze.rows; y++)
    for (let x = 0; x < maze.cols; x++)
      if (dist[y * maze.cols + x] >= minDist) cells.push({ x, y, d: dist[y * maze.cols + x] });
  cells.sort((a, b) => b.d - a.d);
  const pool = shuffle(rng, cells.slice(0, Math.max(count * 6, 12)));
  const chosen = [];
  for (const c of pool) {
    if (chosen.every((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) >= 4)) chosen.push(c);
    if (chosen.length >= count) break;
  }
  return chosen;
}
