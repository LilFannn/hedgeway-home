// Tiny WebAudio chimes, made in code: no sound files, nothing to download.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, at, dur, type = "sine", gain = 0.08) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur + 0.02);
}

export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
}

export const sfx = {
  step() { tone(220 + Math.random() * 40, 0, 0.05, "triangle", 0.015); },
  apple() { tone(880, 0, 0.12); tone(1320, 0.08, 0.16); },
  key() { [660, 880, 1100].forEach((f, i) => tone(f, i * 0.09, 0.18, "triangle", 0.09)); },
  gate() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, "triangle", 0.1)); },
  sting() { tone(180, 0, 0.25, "sawtooth", 0.06); tone(120, 0.08, 0.3, "sawtooth", 0.05); },
  portal() { tone(440, 0, 0.2, "sine", 0.07); tone(880, 0.1, 0.25, "sine", 0.07); },
  pulse() { tone(1560, 0, 0.35, "sine", 0.05); },
  locked() { tone(160, 0, 0.15, "square", 0.04); },
  tick() { tone(1200, 0, 0.05, "square", 0.03); },
};
