// Keyboard + mouse input: WASD/arrows to run, Shift/Space to dash, E or right
// click for the slowing pulse, left click a corridor to pathfind there, and
// clickable HUD buttons (the renderer registers their rectangles each frame).
export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = { x: 0, y: 0, dash: false, buttons: [] };

  function refreshVector() {
    input.x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    input.y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    input.dash = keys.has('shift') || keys.has(' ');
  }

  globalThis.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    keys.add(key);
    refreshVector();
    hooks.onFirstInput();
    if (key === 'e') hooks.onPulse();
    if (key === 'p' || key === 'escape') hooks.onPause();
    if (key === 'r') hooks.onRestart();
    if (key === 'h') hooks.onHelp();
    if (key === 'enter') hooks.onConfirm();
  });
  globalThis.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    refreshVector();
  });
  globalThis.addEventListener('blur', () => { keys.clear(); refreshVector(); });

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    hooks.onFirstInput();
    const point = toView(event);
    for (const button of input.buttons) {
      if (point.x >= button.x && point.x <= button.x + button.w
        && point.y >= button.y && point.y <= button.y + button.h) {
        hooks.onButton(button.id);
        return;
      }
    }
    if (event.button === 2) { hooks.onPulse(); return; }
    hooks.onStageClick(point.x, point.y);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}
