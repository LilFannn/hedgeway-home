// Keyboard and mouse, translated into plain intents the game loop understands.
const KEY_DIRS = {
  ArrowUp: "up", KeyW: "up",
  ArrowRight: "right", KeyD: "right",
  ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left",
};

export function attachInput(canvas, handlers) {
  const held = [];
  window.addEventListener("keydown", (event) => {
    const dir = KEY_DIRS[event.code];
    if (dir) {
      event.preventDefault();
      if (!held.includes(dir)) held.push(dir);
      handlers.onDirection(dir);
      return;
    }
    if (["Space", "Enter", "KeyP", "KeyM", "KeyR", "KeyN", "Escape"].includes(event.code)) {
      event.preventDefault();
      handlers.onKey(event.code);
    }
  });
  window.addEventListener("keyup", (event) => {
    const dir = KEY_DIRS[event.code];
    if (!dir) return;
    const i = held.indexOf(dir);
    if (i >= 0) held.splice(i, 1);
    handlers.onDirection(held[held.length - 1] || null);
  });
  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onClick(x, y);
  });
  return { heldDirection: () => held[held.length - 1] || null };
}

export function isDashKey(event) {
  return event.code === "ShiftLeft" || event.code === "ShiftRight";
}
