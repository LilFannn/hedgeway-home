// Drawing the garden: hedge walls, stone paths, Pip the fox, bees, the gold
// gate, and the side panel whose little map fills in as you explore.
import { BOARD_X, BOARD_Y, BOARD_W, BOARD_H, CELL, COLORS, VIEW_W, VIEW_H } from "./config.js";

const FONT = "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif";

export function cameraFor(state) {
  const { maze } = state.level;
  const worldW = maze.cols * CELL, worldH = maze.rows * CELL;
  const px = (state.player.x + 0.5) * CELL, py = (state.player.y + 0.5) * CELL;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  return {
    x: worldW <= BOARD_W ? (BOARD_W - worldW) / 2 : clamp(BOARD_W / 2 - px, BOARD_W - worldW, 0),
    y: worldH <= BOARD_H ? (BOARD_H - worldH) / 2 : clamp(BOARD_H / 2 - py, BOARD_H - worldH, 0),
  };
}

export function drawGame(ctx, state, now) {
  ctx.fillStyle = COLORS.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawBoard(ctx, state, now);
  drawPanel(ctx, state, now);
  if (state.screen !== "play") drawOverlay(ctx, state, now);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBoard(ctx, state, now) {
  const { maze, gate, key, apples, bees, portals, start } = state.level;
  const cam = cameraFor(state);
  ctx.save();
  roundRect(ctx, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, 18);
  ctx.clip();
  ctx.fillStyle = "#e8d194";
  ctx.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
  ctx.translate(BOARD_X + cam.x, BOARD_Y + cam.y);

  // Stone path tiles.
  for (let y = 0; y < maze.rows; y++)
    for (let x = 0; x < maze.cols; x++) {
      ctx.fillStyle = (x + y) % 2 ? COLORS.pathA : COLORS.pathB;
      ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      ctx.fillStyle = "rgba(160,120,60,0.18)";
      ctx.beginPath();
      ctx.arc(x * CELL + 12 + ((x * 37 + y * 17) % 30), y * CELL + 14 + ((x * 13 + y * 29) % 28), 3, 0, 7);
      ctx.fill();
    }

  // The fox's chalk trail: where you have actually walked.
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.setLineDash([1, 11]);
  ctx.beginPath();
  state.trail.forEach((c, i) => {
    const px = (c.x + 0.5) * CELL, py = (c.y + 0.5) * CELL;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // Click-to-walk route preview.
  if (state.route.length) {
    ctx.strokeStyle = "rgba(217,79,61,0.75)";
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo((state.player.x + 0.5) * CELL, (state.player.y + 0.5) * CELL);
    for (const c of state.route) ctx.lineTo((c.x + 0.5) * CELL, (c.y + 0.5) * CELL);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawBurrow(ctx, start);
  for (const p of portals) { drawRing(ctx, p.ax, p.ay, now); drawRing(ctx, p.bx, p.by, now + 400); }
  for (const a of apples) if (!a.got) drawApple(ctx, a.x, a.y, now);
  if (!state.hasKey) drawKey(ctx, key.x, key.y, now);
  drawGate(ctx, gate, state.hasKey, now, maze.cols);

  // Hedge walls: thick rounded strokes with leafy highlights and flowers.
  drawHedges(ctx, maze, COLORS.hedgeDark, 17, 0);
  drawHedges(ctx, maze, COLORS.hedge, 13, 0);
  drawHedges(ctx, maze, COLORS.hedgeLight, 5, -3);
  drawFlowers(ctx, maze);

  for (const bee of bees) drawBee(ctx, bee, now);
  if (!(state.invuln > 0 && Math.floor(now / 120) % 2 === 0)) drawFox(ctx, state, now);
  if (state.pulseFx > 0) {
    const r = (1 - state.pulseFx) * CELL * 5;
    ctx.strokeStyle = `rgba(139,92,246,${state.pulseFx * 0.8})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc((state.player.x + 0.5) * CELL, (state.player.y + 0.5) * CELL, r, 0, 7);
    ctx.stroke();
  }
  for (const f of state.floaters) {
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = f.color;
    ctx.strokeStyle = "rgba(255,246,223,0.9)";
    ctx.lineWidth = 4;
    const px = (f.x + 0.5) * CELL, py = (f.y + 0.2) * CELL - f.rise * 34;
    ctx.strokeText(f.text, px, py);
    ctx.fillText(f.text, px, py);
  }
  ctx.restore();

  ctx.strokeStyle = COLORS.hedgeDark;
  ctx.lineWidth = 4;
  roundRect(ctx, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, 18);
  ctx.stroke();

  // Objective ribbon over the board: always says the next thing to find.
  const label = state.hasKey ? "KEY IN PAW — REACH THE GOLD GATE" : "FIND THE GOLD KEY, THEN THE GATE";
  ctx.font = `bold 19px ${FONT}`;
  const w = ctx.measureText(label).width + 44;
  ctx.fillStyle = "rgba(23,48,31,0.88)";
  roundRect(ctx, BOARD_X + (BOARD_W - w) / 2, BOARD_Y + 12, w, 36, 18);
  ctx.fill();
  ctx.fillStyle = COLORS.gold;
  ctx.textAlign = "center";
  ctx.fillText(label, BOARD_X + BOARD_W / 2, BOARD_Y + 37);
}

function wallSegments(maze) {
  const segs = [];
  for (let y = 0; y < maze.rows; y++)
    for (let x = 0; x < maze.cols; x++) {
      const w = maze.walls[y * maze.cols + x];
      if (w & 1) segs.push([x * CELL, y * CELL, (x + 1) * CELL, y * CELL]);
      if (w & 8) segs.push([x * CELL, y * CELL, x * CELL, (y + 1) * CELL]);
      if (y === maze.rows - 1 && (w & 4)) segs.push([x * CELL, (y + 1) * CELL, (x + 1) * CELL, (y + 1) * CELL]);
      if (x === maze.cols - 1 && (w & 2)) segs.push([(x + 1) * CELL, y * CELL, (x + 1) * CELL, (y + 1) * CELL]);
    }
  return segs;
}

function drawHedges(ctx, maze, color, width, lift) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of wallSegments(maze)) {
    ctx.moveTo(x1, y1 + lift);
    ctx.lineTo(x2, y2 + lift);
  }
  ctx.stroke();
}

function drawFlowers(ctx, maze) {
  const petals = ["#ff8fab", "#ffd166", "#ffffff", "#c4b5fd"];
  for (let y = 0; y < maze.rows; y++)
    for (let x = 0; x < maze.cols; x++) {
      const n = (x * 31 + y * 57) % 5;
      if (n > 1) continue;
      const fx = x * CELL + 8 + ((x * 41 + y * 19) % 40);
      const fy = y * CELL + 6 + ((x * 23 + y * 43) % 12);
      ctx.fillStyle = petals[(x + y) % petals.length];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3.2, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = COLORS.gold;
      ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, 7); ctx.fill();
    }
}

function drawBurrow(ctx, start) {
  const cx = (start.x + 0.5) * CELL, cy = (start.y + 0.55) * CELL;
  ctx.fillStyle = "#8a5a33";
  ctx.beginPath(); ctx.ellipse(cx, cy, 22, 15, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#4a2f18";
  ctx.beginPath(); ctx.ellipse(cx, cy, 12, 9, 0, Math.PI, 0); ctx.fill();
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.ink;
  ctx.fillText("HOME BURROW", cx + 22, cy + 20);
}

function drawGate(ctx, gate, open, now, cols) {
  const cx = (gate.x + 0.5) * CELL, cy = (gate.y + 0.5) * CELL;
  const glow = 0.55 + Math.sin(now / 280) * 0.2;
  ctx.fillStyle = `rgba(242,182,60,${open ? glow : glow * 0.45})`;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7); ctx.fill();
  ctx.strokeStyle = COLORS.goldDark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx - 17, cy + 22);
  ctx.lineTo(cx - 17, cy - 6);
  ctx.arc(cx, cy - 6, 17, Math.PI, 0);
  ctx.lineTo(cx + 17, cy + 22);
  ctx.stroke();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  for (const off of [-9, 0, 9]) {
    ctx.beginPath(); ctx.moveTo(cx + off, cy - 18); ctx.lineTo(cx + off, cy + 22); ctx.stroke();
  }
  if (!open) {
    ctx.fillStyle = COLORS.red;
    roundRect(ctx, cx - 10, cy - 2, 20, 17, 4); ctx.fill();
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy - 2, 7, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(cx, cy + 6, 3, 0, 7); ctx.fill();
  }
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(open ? "GATE OPEN!" : "GOLD GATE", gate.x >= cols - 1 ? cx - 36 : cx, cy + 40);
}

function drawKey(ctx, x, y, now) {
  const cx = (x + 0.5) * CELL, cy = (y + 0.5) * CELL + Math.sin(now / 300) * 3;
  ctx.fillStyle = "rgba(242,182,60,0.4)";
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); ctx.fill();
  ctx.strokeStyle = COLORS.goldDark;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx - 9, cy - 6, 9, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 3, cy); ctx.lineTo(cx + 16, cy + 15); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx + 10, cy + 9); ctx.lineTo(cx + 16, cy + 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 15, cy + 14); ctx.lineTo(cx + 21, cy + 8); ctx.stroke();
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.ink;
  ctx.fillText("KEY", cx, cy + 34);
}

function drawApple(ctx, x, y, now) {
  const cx = (x + 0.5) * CELL, cy = (y + 0.52) * CELL + Math.sin(now / 350 + x) * 2;
  ctx.fillStyle = COLORS.red;
  ctx.beginPath(); ctx.arc(cx - 6, cy + 2, 10, 0, 7); ctx.arc(cx + 6, cy + 2, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = "#6b4226"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy - 7); ctx.quadraticCurveTo(cx + 2, cy - 15, cx + 7, cy - 16); ctx.stroke();
  ctx.fillStyle = COLORS.hedge;
  ctx.beginPath(); ctx.ellipse(cx + 10, cy - 13, 7, 4, -0.6, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath(); ctx.arc(cx - 7, cy - 3, 3.5, 0, 7); ctx.fill();
}

function drawRing(ctx, x, y, now) {
  const cx = (x + 0.5) * CELL, cy = (y + 0.5) * CELL;
  ctx.strokeStyle = COLORS.ring;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(cx, cy, 19, 24, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = COLORS.ringLight;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy, 12, 17, now / 900, 0, 7); ctx.stroke();
  ctx.fillStyle = "rgba(139,92,246,0.25)";
  ctx.beginPath(); ctx.ellipse(cx, cy, 12, 17, 0, 0, 7); ctx.fill();
}

function drawBee(ctx, bee, now) {
  const cx = (bee.x + 0.5) * CELL, cy = (bee.y + 0.5) * CELL + Math.sin(now / 90 + bee.phase) * 3;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  const flap = Math.sin(now / 40 + bee.phase) * 6;
  ctx.beginPath(); ctx.ellipse(cx - 9, cy - 13 - flap * 0.3, 10, 5, -0.7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 9, cy - 13 - flap * 0.3, 10, 5, 0.7, 0, 7); ctx.fill();
  ctx.fillStyle = "#f6c945";
  ctx.beginPath(); ctx.ellipse(cx, cy, 16, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.ink;
  for (const off of [-6, 3]) { ctx.beginPath(); ctx.ellipse(cx + off, cy, 3.4, 12, 0, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.arc(cx + 11, cy - 3, 2.6, 0, 7); ctx.fill();
  ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx - 22, cy + 2); ctx.stroke();
}

function drawFox(ctx, state, now) {
  const p = state.player;
  const cx = (p.x + 0.5) * CELL, cy = (p.y + 0.5) * CELL;
  const bob = p.moving ? Math.abs(Math.sin(now / 70)) * 3 : Math.sin(now / 400) * 1.5;
  // Tail.
  ctx.fillStyle = COLORS.foxDark;
  ctx.beginPath(); ctx.ellipse(cx - p.face * 20, cy + 10 - bob, 15, 8, p.face * 0.7, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.cream;
  ctx.beginPath(); ctx.ellipse(cx - p.face * 30, cy + 5 - bob, 7, 5, p.face * 0.7, 0, 7); ctx.fill();
  // Body and scarf.
  ctx.fillStyle = COLORS.fox;
  ctx.beginPath(); ctx.ellipse(cx, cy + 8 - bob, 17, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#2a9d8f";
  roundRect(ctx, cx - 14, cy - 6 - bob, 28, 9, 5); ctx.fill();
  // Ears and head.
  for (const s of [-1, 1]) {
    ctx.fillStyle = COLORS.fox;
    ctx.beginPath();
    ctx.moveTo(cx + s * 7, cy - 20 - bob);
    ctx.lineTo(cx + s * 16, cy - 36 - bob);
    ctx.lineTo(cx + s * 18, cy - 16 - bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7a3b16";
    ctx.beginPath();
    ctx.moveTo(cx + s * 11, cy - 22 - bob);
    ctx.lineTo(cx + s * 15, cy - 31 - bob);
    ctx.lineTo(cx + s * 16, cy - 19 - bob);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = COLORS.fox;
  ctx.beginPath(); ctx.arc(cx, cy - 13 - bob, 16, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.cream;
  ctx.beginPath(); ctx.ellipse(cx + p.face * 4, cy - 7 - bob, 10, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath(); ctx.arc(cx + p.face * 6 - 6, cy - 16 - bob, 2.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + p.face * 6 + 6, cy - 16 - bob, 2.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + p.face * 11, cy - 9 - bob, 3.4, 2.6, 0, 0, 7); ctx.fill();
  if (state.hasKey) drawMiniKey(ctx, cx + 18, cy + 2 - bob);
}

function drawMiniKey(ctx, cx, cy) {
  ctx.strokeStyle = COLORS.goldDark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx - 5, cy - 4, 5.5, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 1, cy); ctx.lineTo(cx + 10, cy + 9); ctx.stroke();
}

function drawPanel(ctx, state, now) {
  const x = 944, w = 312;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, 24, w, 672, 18); ctx.fill();
  ctx.strokeStyle = COLORS.hedgeDark; ctx.lineWidth = 4;
  roundRect(ctx, x, 24, w, 672, 18); ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.ink;
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText("HEDGEWAY", x + 24, 72);
  ctx.fillText("HOME", x + 24, 108);
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = COLORS.hedgeDark;
  ctx.fillText(state.level.spec.name.toUpperCase(), x + 24, 138);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = "#5a6b5e";
  ctx.fillText(`Seed ${state.run.runSeed} · par ${state.level.parSteps} steps`, x + 24, 162);

  // Timer: the run is timed, big and counted.
  const left = Math.max(0, state.timeLeft);
  const danger = left <= 15 && state.screen === "play";
  ctx.fillStyle = danger && Math.floor(now / 300) % 2 ? COLORS.red : COLORS.ink;
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(formatTime(left), x + 24, 222);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = "#5a6b5e";
  ctx.fillText("TIME LEFT", x + 196, 222);
  ctx.fillStyle = "#e5d3a3";
  roundRect(ctx, x + 24, 234, w - 48, 14, 7); ctx.fill();
  ctx.fillStyle = danger ? COLORS.red : COLORS.hedge;
  const frac = Math.max(0, Math.min(1, left / state.level.spec.time));
  if (frac > 0) { roundRect(ctx, x + 24, 234, (w - 48) * frac, 14, 7); ctx.fill(); }

  // Counted run: steps, apples, key, score.
  const rows = [
    ["Steps", String(state.steps), `par ${state.level.parSteps}`],
    ["Apples", `${state.applesGot} / ${state.level.apples.length}`, "+100 each"],
    ["Gold key", state.hasKey ? "IN PAW" : "NOT YET", state.hasKey ? "gate open" : "find it first"],
    ["Score", String(state.run.score + state.levelScore), `best ${Math.max(state.run.best, state.run.score + state.levelScore)}`],
  ];
  let ry = 282;
  for (const [label, value, note] of rows) {
    ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = "#5a6b5e";
    ctx.fillText(label, x + 24, ry);
    ctx.font = `bold 24px ${FONT}`; ctx.fillStyle = COLORS.ink;
    ctx.textAlign = "right"; ctx.fillText(value, x + w - 24, ry);
    ctx.textAlign = "left";
    ctx.font = `13px ${FONT}`; ctx.fillStyle = "#8a957f";
    ctx.fillText(note, x + 24, ry + 18);
    ry += 42;
  }

  // Stamina and pulses.
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = "#5a6b5e";
  ctx.fillText("Dash (Shift)", x + 24, ry + 4);
  ctx.fillStyle = "#e5d3a3"; roundRect(ctx, x + 150, ry - 10, 138, 12, 6); ctx.fill();
  ctx.fillStyle = "#2a9d8f";
  if (state.stamina > 0) { roundRect(ctx, x + 150, ry - 10, 138 * state.stamina, 12, 6); ctx.fill(); }
  ctx.fillStyle = "#5a6b5e";
  ctx.fillText(`Map pulse (Space)  × ${state.pulses}`, x + 24, ry + 30);

  drawMinimap(ctx, state, x + 24, ry + 52, w - 48, 96);

  ctx.font = `14px ${FONT}`; ctx.fillStyle = "#5a6b5e";
  const help = [
    "Arrows / WASD — walk",
    "Click a path — Pip routes there",
    "Shift dash · Space map pulse",
    "P pause · M mute · R retry garden",
  ];
  help.forEach((line, i) => ctx.fillText(line, x + 24, 640 + i * 17));
}

function drawMinimap(ctx, state, x, y, w, h) {
  const { maze, gate, key, start } = state.level;
  ctx.fillStyle = COLORS.ink;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText("MAP — FILLS AS YOU EXPLORE", x, y - 6);
  ctx.fillStyle = "#e9dcba";
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  const cw = w / maze.cols, ch = h / maze.rows;
  for (let cy = 0; cy < maze.rows; cy++)
    for (let cx = 0; cx < maze.cols; cx++) {
      if (!state.explored.has(cy * maze.cols + cx)) continue;
      ctx.fillStyle = "#cfe3b8";
      ctx.fillRect(x + cx * cw + 0.5, y + cy * ch + 0.5, cw - 1, ch - 1);
      const walls = maze.walls[cy * maze.cols + cx];
      ctx.strokeStyle = COLORS.hedgeDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (walls & 1) { ctx.moveTo(x + cx * cw, y + cy * ch); ctx.lineTo(x + (cx + 1) * cw, y + cy * ch); }
      if (walls & 8) { ctx.moveTo(x + cx * cw, y + cy * ch); ctx.lineTo(x + cx * cw, y + (cy + 1) * ch); }
      ctx.stroke();
    }
  const dot = (cell, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + (cell.x + 0.5) * cw, y + (cell.y + 0.5) * ch, r, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.stroke();
  };
  dot(start, "#8a5a33", 4);
  if (!state.hasKey) dot(key, COLORS.gold, 5);
  dot(gate, COLORS.red, 6);
  dot({ x: Math.round(state.player.x), y: Math.round(state.player.y) }, COLORS.fox, 6);
  ctx.strokeStyle = COLORS.hedgeDark; ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  const pct = Math.round((state.explored.size / (maze.cols * maze.rows)) * 100);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = "#5a6b5e";
  ctx.fillText(`${pct}% explored · red = gate · gold = key`, x, y + h + 18);
}

function drawOverlay(ctx, state, now) {
  ctx.fillStyle = "rgba(23,48,31,0.55)";
  ctx.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
  const cx = BOARD_X + BOARD_W / 2;
  const cardW = 620, cardH = state.screen === "title" ? 430 : 360;
  const cardX = cx - cardW / 2, cardY = BOARD_Y + (BOARD_H - cardH) / 2;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, cardX, cardY, cardW, cardH, 24); ctx.fill();
  ctx.strokeStyle = COLORS.goldDark; ctx.lineWidth = 5;
  roundRect(ctx, cardX, cardY, cardW, cardH, 24); ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.ink;

  if (state.screen === "title") {
    ctx.font = `bold 58px ${FONT}`;
    ctx.fillText("HEDGEWAY HOME", cx, cardY + 84);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = "#40543f";
    const lines = [
      "Pip the fox is lost in eight hedge gardens.",
      "Find the gold key, open the gold gate, beat the clock.",
      "Apples are bonus. Bees sting: −5 seconds. Rings teleport.",
      "",
      "Arrows / WASD walk · click a path to route there",
      "Shift dash · Space reveals the map around you",
    ];
    lines.forEach((line, i) => ctx.fillText(line, cx, cardY + 138 + i * 34));
    bigButton(ctx, cx, cardY + cardH - 78, "PRESS ENTER OR CLICK TO START", now);
  } else if (state.screen === "clear" || state.screen === "victory") {
    const last = state.screen === "victory";
    ctx.font = `bold 50px ${FONT}`;
    ctx.fillText(last ? "PIP IS HOME!" : "GARDEN CLEAR!", cx, cardY + 76);
    ctx.font = `23px ${FONT}`;
    ctx.fillStyle = "#40543f";
    const s = state.summary || {};
    const lines = [
      `${state.level.spec.name} in ${formatTime(s.used || 0)} · ${s.steps || 0} steps (par ${state.level.parSteps})`,
      `Apples ${s.apples || 0}/${state.level.apples.length} · time bonus +${s.bonus || 0}`,
      `Score ${state.run.score}${last ? ` · stings ${state.run.stings} · best ${Math.max(state.run.best, state.run.score)}` : ""}`,
    ];
    lines.forEach((line, i) => ctx.fillText(line, cx, cardY + 132 + i * 38));
    bigButton(ctx, cx, cardY + cardH - 78, last ? "ENTER — NEW RUN, NEW HEDGES" : "ENTER — NEXT GARDEN", now);
  } else if (state.screen === "timeout") {
    ctx.font = `bold 50px ${FONT}`;
    ctx.fillText("OUT OF TIME", cx, cardY + 84);
    ctx.font = `23px ${FONT}`; ctx.fillStyle = "#40543f";
    ctx.fillText("The hedge closes for the night. Same garden, fresh clock:", cx, cardY + 140);
    ctx.fillText("dash the straights, pulse the map at junctions.", cx, cardY + 176);
    bigButton(ctx, cx, cardY + cardH - 78, "ENTER — RETRY THIS GARDEN", now);
  } else if (state.screen === "pause") {
    ctx.font = `bold 50px ${FONT}`;
    ctx.fillText("PAUSED", cx, cardY + 110);
    ctx.font = `23px ${FONT}`; ctx.fillStyle = "#40543f";
    ctx.fillText("P or Enter to keep walking.", cx, cardY + 168);
  }
}

function bigButton(ctx, cx, cy, label, now) {
  ctx.font = `bold 21px ${FONT}`;
  const w = ctx.measureText(label).width + 56;
  const pulse = 1 + Math.sin(now / 300) * 0.015;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(pulse, pulse);
  ctx.fillStyle = COLORS.hedge;
  roundRect(ctx, -w / 2, -27, w, 54, 27); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText(label, 0, 8);
  ctx.restore();
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
