// Canyon Crossing v2 — input: mouse tools and keyboard driving. Clicks on
// the canvas toolbar switch tools; clicks on pegs place parts.
import { TOOLS, PEGS } from './config.js';

export function createInput(canvas, state, actions) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false, dragFrom: null },
  };

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 480,
    };
  }

  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPos(e);
    input.mouse.down = true;
    // Toolbar first.
    if (p.y <= 52) {
      for (const tool of TOOLS) {
        if (tool._x !== undefined && p.x >= tool._x && p.x <= tool._x + tool._w) {
          actions.useTool(tool.id);
          return;
        }
      }
      return;
    }
    input.mouse.dragFrom = p;
    actions.press(p);
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    if (input.mouse.dragFrom) actions.drag(input.mouse.dragFrom, p);
  });

  canvas.addEventListener('mouseup', (e) => {
    const p = canvasPos(e);
    if (input.mouse.dragFrom) actions.release(input.mouse.dragFrom, p);
    input.mouse.dragFrom = null;
    input.mouse.down = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.key.toLowerCase());
    if (e.key === ' ') {
      e.preventDefault();
      actions.toggleMode();
    }
    const tool = TOOLS.find((t) => t.key && t.key === e.key.toLowerCase());
    if (tool) actions.useTool(tool.id);
    if (e.key.toLowerCase() === 'r') actions.reset();
  });

  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.key.toLowerCase());
  });

  // Gas from the held keys, for the drive loop.
  input.gas = () => {
    let g = 0;
    if (input.keys.has('arrowright') || input.keys.has('d')) g += 1;
    if (input.keys.has('arrowleft') || input.keys.has('a')) g -= 1;
    return g;
  };

  return input;
}

export function nearestPegIndex(x, y) {
  let best = -1;
  let bestD = 34;
  for (let i = 0; i < PEGS.length; i++) {
    const d = Math.hypot(PEGS[i].x - x, PEGS[i].y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}
