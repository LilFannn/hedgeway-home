// Hedgeway Home — the run itself: walking, dashing, stings, rings, the clock,
// and eight gardens that grow harder for a reason. Simple to start (arrows or
// a click), hard to perfect (par steps, bees, a shrinking clock).
import { BOARD_X, BOARD_Y, BOARD_W, BOARD_H, CELL, LEVELS, SCORE } from "./config.js";
import { createLevel, freshRun, saveBest } from "./world.js";
import { DIR_BY_NAME, canGo, findPath } from "./maze.js";
import { attachInput } from "./input.js";
import { drawGame, cameraFor } from "./render.js";
import { sfx, unlockAudio, setMuted, isMuted } from "./audio.js";
import { shotRequest, SHOT_PLAN } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");

const shot = shotRequest();
const state = {
  screen: "title",
  run: freshRun(shot ? shot.seed : String(Math.floor(Math.random() * 90000) + 10000)),
  level: null,
  player: { x: 0, y: 0, cellX: 0, cellY: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, t: 1, face: 1, moving: false },
  wantDir: null,
  route: [],
  trail: [],
  explored: new Set(),
  hasKey: false,
  applesGot: 0,
  steps: 0,
  levelScore: 0,
  timeLeft: 0,
  stamina: 1,
  pulses: 3,
  invuln: 0,
  portalCool: 0,
  pulseFx: 0,
  floaters: [],
  summary: null,
  dashHeld: false,
  lastTickSecond: -1,
};

function loadLevel(index) {
  state.run.levelIndex = index;
  state.level = createLevel(index, state.run.runSeed);
  const s = state.level.start;
  Object.assign(state.player, {
    x: s.x, y: s.y, cellX: s.x, cellY: s.y, fromX: s.x, fromY: s.y, toX: s.x, toY: s.y, t: 1, face: 1, moving: false,
  });
  state.wantDir = null;
  state.route = [];
  state.trail = [{ ...s }];
  state.explored = new Set();
  state.hasKey = false;
  state.applesGot = 0;
  state.steps = 0;
  state.levelScore = 0;
  state.timeLeft = state.level.spec.time;
  state.stamina = 1;
  state.pulses = state.level.spec.pulses;
  state.invuln = 0;
  state.portalCool = 0;
  state.floaters = [];
  state.lastTickSecond = -1;
  exploreAround(s.x, s.y, 2);
  announce(`${state.level.spec.name}. Find the gold key, then the gold gate.`);
}

function exploreAround(cx, cy, radius) {
  const { cols, rows } = state.level.maze;
  for (let y = Math.max(0, cy - radius); y <= Math.min(rows - 1, cy + radius); y++)
    for (let x = Math.max(0, cx - radius); x <= Math.min(cols - 1, cx + radius); x++)
      if (Math.abs(x - cx) + Math.abs(y - cy) <= radius + 1) state.explored.add(y * cols + x);
}

function announce(text) { status.textContent = text; }

function addFloater(x, y, text, color = "#b97a16") {
  state.floaters.push({ x, y, text, color, rise: 0 });
}

function startRun(newSeed) {
  if (newSeed) state.run = freshRun(String(Math.floor(Math.random() * 90000) + 10000));
  else { state.run.score = 0; state.run.totalSteps = 0; state.run.totalApples = 0; state.run.stings = 0; }
  loadLevel(0);
  state.screen = "play";
}

function tryStep(dirName) {
  const p = state.player;
  if (p.t < 1) return false;
  const dir = DIR_BY_NAME[dirName];
  if (!dir || !canGo(state.level.maze, p.cellX, p.cellY, dir)) return false;
  p.fromX = p.cellX; p.fromY = p.cellY;
  p.toX = p.cellX + dir.dx; p.toY = p.cellY + dir.dy;
  p.t = 0;
  p.moving = true;
  if (dir.dx) p.face = dir.dx;
  return true;
}

function arrive() {
  const p = state.player;
  p.cellX = p.toX; p.cellY = p.toY;
  p.x = p.cellX; p.y = p.cellY;
  p.moving = false;
  state.steps++;
  state.run.totalSteps++;
  state.trail.push({ x: p.cellX, y: p.cellY });
  if (state.trail.length > 400) state.trail.shift();
  exploreAround(p.cellX, p.cellY, 2);
  sfx.step();

  const { key, gate, apples, portals } = state.level;
  for (const a of apples) {
    if (!a.got && a.x === p.cellX && a.y === p.cellY) {
      a.got = true;
      state.applesGot++;
      state.run.totalApples++;
      state.levelScore += SCORE.apple;
      addFloater(p.cellX, p.cellY, "+100 apple", "#d94f3d");
      sfx.apple();
      announce(`Apple! ${state.applesGot} of ${apples.length}.`);
    }
  }
  if (!state.hasKey && key.x === p.cellX && key.y === p.cellY) {
    state.hasKey = true;
    state.levelScore += SCORE.key;
    addFloater(p.cellX, p.cellY, "KEY! Gate open", "#b97a16");
    sfx.key();
    announce("Gold key in paw. The gold gate is open.");
  }
  if (state.portalCool <= 0) {
    for (const ring of portals) {
      const hitA = ring.ax === p.cellX && ring.ay === p.cellY;
      const hitB = ring.bx === p.cellX && ring.by === p.cellY;
      if (hitA || hitB) {
        p.cellX = hitA ? ring.bx : ring.ax;
        p.cellY = hitA ? ring.by : ring.ay;
        p.x = p.cellX; p.y = p.cellY; p.fromX = p.cellX; p.fromY = p.cellY; p.toX = p.cellX; p.toY = p.cellY;
        state.route = [];
        state.portalCool = 1.2;
        state.trail.push({ x: p.cellX, y: p.cellY });
        exploreAround(p.cellX, p.cellY, 2);
        addFloater(p.cellX, p.cellY, "through the ring!", "#8b5cf6");
        sfx.portal();
        break;
      }
    }
  }
  if (gate.x === p.cellX && gate.y === p.cellY) {
    if (state.hasKey) clearLevel();
    else {
      addFloater(p.cellX, p.cellY, "Locked — find the key", "#d94f3d");
      sfx.locked();
      announce("The gold gate is locked. Find the gold key first.");
    }
  }
}

function clearLevel() {
  const bonus = Math.ceil(state.timeLeft) * SCORE.secondLeft;
  state.levelScore += SCORE.gate + bonus;
  state.run.score += state.levelScore;
  state.summary = {
    used: state.level.spec.time - state.timeLeft,
    steps: state.steps,
    apples: state.applesGot,
    bonus,
  };
  state.levelScore = 0;
  saveBest(state.run.score);
  state.run.best = Math.max(state.run.best, state.run.score);
  sfx.gate();
  const last = state.run.levelIndex >= LEVELS.length - 1;
  state.screen = last ? "victory" : "clear";
  announce(last ? "Pip is home!" : "Garden clear!");
}

function sting(bee) {
  if (state.invuln > 0) return;
  state.invuln = 2;
  state.run.stings++;
  state.timeLeft = Math.max(0, state.timeLeft - 5);
  state.levelScore = Math.max(0, state.levelScore + SCORE.sting);
  addFloater(state.player.cellX, state.player.cellY, "STING! −5s", "#d94f3d");
  sfx.sting();
  announce("Stung! Five seconds gone.");
  // Knocked back along the trail a few steps: a wrong turn costs ground.
  const back = state.trail[Math.max(0, state.trail.length - 5)] || state.level.start;
  const p = state.player;
  p.cellX = back.x; p.cellY = back.y; p.x = back.x; p.y = back.y;
  p.fromX = back.x; p.fromY = back.y; p.toX = back.x; p.toY = back.y; p.t = 1; p.moving = false;
  state.route = [];
  void bee;
}

function update(dt) {
  if (state.screen !== "play") return;
  state.timeLeft -= dt;
  const whole = Math.ceil(state.timeLeft);
  if (whole <= 10 && whole !== state.lastTickSecond && whole > 0) { state.lastTickSecond = whole; sfx.tick(); }
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.screen = "timeout";
    announce("Out of time.");
    return;
  }
  state.invuln = Math.max(0, state.invuln - dt);
  state.portalCool = Math.max(0, state.portalCool - dt);
  state.pulseFx = Math.max(0, state.pulseFx - dt * 1.6);
  for (const f of state.floaters) f.rise += dt;
  state.floaters = state.floaters.filter((f) => f.rise < 1.4);

  // Bees patrol their corridor paths.
  for (const bee of state.level.bees) {
    bee.at += bee.dir * bee.speed * dt;
    if (bee.at >= bee.path.length - 1) { bee.at = bee.path.length - 1; bee.dir = -1; }
    if (bee.at <= 0) { bee.at = 0; bee.dir = 1; }
    const i = Math.floor(bee.at);
    const j = Math.min(bee.path.length - 1, i + 1);
    const f = bee.at - i;
    bee.x = bee.path[i].x + (bee.path[j].x - bee.path[i].x) * f;
    bee.y = bee.path[i].y + (bee.path[j].y - bee.path[i].y) * f;
    const p = state.player;
    if (Math.abs(bee.x - p.x) < 0.55 && Math.abs(bee.y - p.y) < 0.55) sting(bee);
  }

  // Walking: cell to cell, smoothly, dashing while stamina lasts.
  const p = state.player;
  const dashing = state.dashHeld && state.stamina > 0.02 && p.moving;
  state.stamina = Math.max(0, Math.min(1, state.stamina + (dashing ? -dt * 0.45 : dt * 0.3)));
  if (p.t < 1) {
    p.t = Math.min(1, p.t + dt * (dashing ? 8.5 : 5.2));
    const e = p.t;
    p.x = p.fromX + (p.toX - p.fromX) * e;
    p.y = p.fromY + (p.toY - p.fromY) * e;
    if (p.t >= 1) arrive();
  }
  if (state.screen === "play" && p.t >= 1) {
    if (state.wantDir && tryStep(state.wantDir)) {
      state.route = [];
    } else if (state.route.length) {
      const next = state.route[0];
      const dx = next.x - p.cellX, dy = next.y - p.cellY;
      const dirName = dx === 1 ? "right" : dx === -1 ? "left" : dy === 1 ? "down" : dy === -1 ? "up" : null;
      if (dirName && tryStep(dirName)) state.route.shift();
      else state.route = [];
    }
  }
}

function usePulse() {
  if (state.screen !== "play" || state.pulses <= 0) return;
  state.pulses--;
  state.pulseFx = 1;
  exploreAround(state.player.cellX, state.player.cellY, 5);
  sfx.pulse();
  announce("Map pulse: the hedge around you is charted.");
}

function confirm() {
  unlockAudio();
  if (state.screen === "title") startRun(false);
  else if (state.screen === "clear") { loadLevel(state.run.levelIndex + 1); state.screen = "play"; }
  else if (state.screen === "victory") startRun(true);
  else if (state.screen === "timeout") { loadLevel(state.run.levelIndex); state.screen = "play"; }
  else if (state.screen === "pause") state.screen = "play";
}

attachInput(canvas, {
  onDirection(dir) {
    unlockAudio();
    state.wantDir = dir;
    if (dir) state.route = [];
  },
  onKey(code) {
    unlockAudio();
    if (code === "Enter") confirm();
    else if (code === "Space") { if (state.screen === "play") usePulse(); else confirm(); }
    else if (code === "KeyP" || code === "Escape") {
      if (state.screen === "play") state.screen = "pause";
      else if (state.screen === "pause") state.screen = "play";
    } else if (code === "KeyM") setMuted(!isMuted());
    else if (code === "KeyR" && state.screen !== "title") { loadLevel(state.run.levelIndex); state.screen = "play"; }
    else if (code === "KeyN") startRun(true);
  },
  onClick(x, y) {
    unlockAudio();
    if (state.screen !== "play") { confirm(); return; }
    if (x < BOARD_X || x > BOARD_X + BOARD_W || y < BOARD_Y || y > BOARD_Y + BOARD_H) return;
    const cam = cameraFor(state);
    const cellX = Math.floor((x - BOARD_X - cam.x) / CELL);
    const cellY = Math.floor((y - BOARD_Y - cam.y) / CELL);
    const { cols, rows } = state.level.maze;
    if (cellX < 0 || cellY < 0 || cellX >= cols || cellY >= rows) return;
    const path = findPath(state.level.maze, { x: state.player.cellX, y: state.player.cellY }, { x: cellX, y: cellY });
    if (path.length > 1) {
      state.route = path.slice(1);
      state.wantDir = null;
      announce(`Routing ${path.length - 1} steps.`);
    }
  },
});
window.addEventListener("keydown", (e) => {
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") state.dashHeld = true;
});
window.addEventListener("keyup", (e) => {
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") state.dashHeld = false;
});

// Screenshot staging: walk the real solution route to a chosen moment.
function stageShot() {
  const plan = SHOT_PLAN[shot.shot] || SHOT_PLAN.cover;
  state.run.score = plan.score;
  loadLevel(plan.level);
  state.screen = "play";
  const route = state.level.solution;
  const stop = Math.max(1, Math.min(route.length - 1, Math.floor(route.length * plan.along)));
  for (let i = 1; i <= stop; i++) {
    const c = route[i];
    state.trail.push({ ...c });
    exploreAround(c.x, c.y, 2);
  }
  const here = route[stop];
  Object.assign(state.player, {
    x: here.x, y: here.y, cellX: here.x, cellY: here.y,
    fromX: here.x, fromY: here.y, toX: here.x, toY: here.y, t: 1, face: 1, moving: false,
  });
  state.steps = stop;
  state.hasKey = plan.key;
  state.level.apples.forEach((a, i) => { a.got = i < plan.apples; });
  state.applesGot = plan.apples;
  state.timeLeft = state.level.spec.time - plan.timeUsed;
  state.stamina = 0.72;
  if (shot.shot === "finish") {
    state.summary = { used: plan.timeUsed, steps: stop, apples: plan.apples, bonus: Math.ceil(state.timeLeft) * SCORE.secondLeft };
    state.run.score = plan.score;
    state.screen = "clear";
  }
  if (shot.shot === "cover") {
    // A click-route preview toward the key, as a player would set it.
    const toKey = findPath(state.level.maze, here, state.level.key);
    state.route = toKey.slice(1, 9);
  }
}

loadLevel(0);
if (shot) stageShot();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
