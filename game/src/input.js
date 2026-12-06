// Aurelia Drift — keyboard + mouse state, in logical 1280x720 coordinates.
import { VIEW } from './config.js';

export const keys = new Set();
export const pressed = new Set(); // edge-triggered, cleared each frame
export const mouse = { x: VIEW.width / 2, y: VIEW.height / 2, down: false, clicked: null };

export function attachInput(canvas, onFirstInput) {
  const toLogical = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const ox = (rect.width - VIEW.width * scale) / 2;
    const oy = (rect.height - VIEW.height * scale) / 2;
    mouse.x = (event.clientX - rect.left - ox) / scale;
    mouse.y = (event.clientY - rect.top - oy) / scale;
  };
  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) event.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    onFirstInput();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('mousemove', toLogical);
  canvas.addEventListener('mousedown', (event) => {
    toLogical(event);
    mouse.down = true;
    mouse.clicked = { x: mouse.x, y: mouse.y };
    onFirstInput();
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
}

export function axis() {
  const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  const y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
}

export function endFrame() {
  pressed.clear();
  mouse.clicked = null;
}
