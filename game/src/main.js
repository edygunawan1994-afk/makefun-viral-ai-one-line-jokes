// Emerald Derby entry point: wires input, simulation and rendering.
// Keyboard and mouse, offline, no assets — art and sound are all code.

import { Match } from './simulation.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';
import { ensureAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('pitch');
const match = new Match();
const renderer = new Renderer(canvas);
const input = new Input(canvas);

const params = new URLSearchParams(window.location.search);
const staged = stageShot(match, params.get('shot'));

window.addEventListener('keydown', ensureAudio);
canvas.addEventListener('mousedown', ensureAudio);

function handleKeys() {
  if (input.hit('m')) toggleMute();
  if (match.mode === 'menu') {
    if (input.hit('1')) match.difficultyIndex = 0;
    if (input.hit('2')) match.difficultyIndex = 1;
    if (input.hit('3')) match.difficultyIndex = 2;
    if (input.hit('t')) match.lengthIndex = (match.lengthIndex + 1) % 3;
    if (input.hit('enter', ' ')) match.startMatch();
    return;
  }
  if (match.mode === 'fulltime') {
    if (input.hit('enter', 'r')) match.startMatch();
    if (input.hit('escape')) { match.mode = 'menu'; match.kickoff(0, true); }
    return;
  }
  if (input.hit('p', 'escape')) match.paused = !match.paused;
  if (input.hit('r')) match.startMatch();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!staged) {
    handleKeys();
    match.update(dt, input);
  }
  renderer.draw(match, staged ? 0.016 : dt);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the console; harmless in the browser.
window.emeraldDerby = { match, renderer, input };
