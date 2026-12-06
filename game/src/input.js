// Emerald Derby input: keyboard state plus mouse aim, in canvas pixels.
// One clear job: turn devices into a small, testable control snapshot.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 980, y: 374, down: false, clicked: false };
    this.enabled = true;
    this.bind();
  }

  bind() {
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
    });
    this.canvas.addEventListener('mousemove', (event) => this.track(event));
    this.canvas.addEventListener('mousedown', (event) => {
      this.track(event);
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  track(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
    this.mouse.y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
  }

  down(...keys) {
    return keys.some((key) => this.keys.has(key));
  }

  hit(...keys) {
    return keys.some((key) => this.pressed.has(key));
  }

  // Movement vector from WASD / arrows, normalised so diagonals are fair.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('a', 'arrowleft')) x -= 1;
    if (this.down('d', 'arrowright')) x += 1;
    if (this.down('w', 'arrowup')) y -= 1;
    if (this.down('s', 'arrowdown')) y += 1;
    const length = Math.hypot(x, y);
    return length ? { x: x / length, y: y / length } : { x: 0, y: 0 };
  }

  get sprinting() { return this.down('shift'); }
  get passPressed() { return this.hit(' ', 'j') || this.mouse.clicked; }
  get shootHeld() { return this.down('k', 'l'); }
  get switchPressed() { return this.hit('q', 'tab'); }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
