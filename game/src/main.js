// Aurelia Drift — boot, canvas scaling and the frame loop.
// A complete space exploration game: chart nine worlds, recover three relics.
import { VIEW } from './config.js';
import { createExpedition } from './world.js';
import { update } from './simulation.js';
import { drawGame } from './render.js';
import { attachInput, endFrame, mouse, pressed } from './input.js';
import { initAudio, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');

let state = createExpedition(seed);
if (shot) stageShot(shot, state);
window.__aureliaDrift = () => state; // handy for local checks; not used by play

attachInput(canvas, initAudio);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let anim = 1.35; // start mid-twinkle so the first frame is already alive
let statusTimer = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  anim += dt;

  if (!shot) {
    if (pressed.has('m')) state.message = toggleMute() ? 'Sound muted (M)' : 'Sound on (M)';
    if (state.mode === 'title' && (pressed.has('enter') || pressed.has(' ') || mouse.clicked)) {
      state.mode = 'space';
      state.message = 'Undocked — WASD thrust, click to set a course, E scans a world';
      mouse.clicked = null;
    } else if ((state.mode === 'won' || state.mode === 'lost') && (pressed.has('r') || mouse.clicked)) {
      state = createExpedition(seed + Math.floor(Math.random() * 100000));
      state.mode = 'space';
      mouse.clicked = null;
    }
    update(state, dt);
  }

  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
  drawGame(ctx, state, anim);

  statusTimer -= dt;
  if (statusTimer <= 0) {
    statusTimer = 1;
    status.textContent = `${state.mode}. ${state.message || ''}`;
  }
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
