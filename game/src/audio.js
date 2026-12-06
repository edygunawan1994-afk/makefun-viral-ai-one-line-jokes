// audio.js — soft WebAudio chimes, fountain hush and a music-box waltz,
// all synthesised. Nothing plays until the first click, as browsers require.

let ctx = null;
let master = null;
let muted = false;
let waltzTimer = null;
let step = 0;

// A gentle 3/4 music-box loop in D major, written for this game.
const MELODY = [
  587.33, 739.99, 880.0, 739.99, 587.33, 493.88,
  587.33, 739.99, 987.77, 880.0, 739.99, 659.25,
  587.33, 739.99, 880.0, 1108.73, 987.77, 880.0,
  739.99, 659.25, 587.33, 493.88, 440.0, 493.88,
];
const BASS = [146.83, 196.0, 146.83, 220.0, 146.83, 196.0, 164.81, 220.0];

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return true;
}

function tone(freq, at, dur, gain, type = "sine") {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(gain, at + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(env).connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

export function startAudio() {
  if (!ensure()) return;
  if (ctx.state === "suspended") ctx.resume();
  if (waltzTimer) return;
  const tick = () => {
    if (!ctx) return;
    const now = ctx.currentTime + 0.06;
    tone(MELODY[step % MELODY.length], now, 1.15, 0.075, "triangle");
    if (step % 3 === 0) tone(BASS[(step / 3) % BASS.length], now, 1.5, 0.09);
    step += 1;
  };
  tick();
  waltzTimer = setInterval(tick, 460);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function chime(kind) {
  if (!ensure() || muted) return;
  const now = ctx.currentTime;
  if (kind === "pickup") {
    tone(880, now, 0.5, 0.12, "triangle");
    tone(1318.5, now + 0.09, 0.7, 0.1, "triangle");
  } else if (kind === "splash") {
    tone(392, now, 0.4, 0.08);
    tone(523.25, now + 0.12, 0.5, 0.07);
    tone(659.25, now + 0.24, 0.6, 0.06);
  } else if (kind === "bloom") {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, now + i * 0.13, 1.1, 0.1, "triangle"));
  } else if (kind === "unlock") {
    tone(220, now, 0.18, 0.14, "square");
    tone(1174.66, now + 0.14, 0.6, 0.09, "triangle");
  } else if (kind === "finale") {
    [293.66, 440, 587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) =>
      tone(f, now + i * 0.16, 1.8, 0.11, "triangle"));
  } else if (kind === "nope") {
    tone(233.08, now, 0.3, 0.07, "triangle");
  } else {
    tone(659.25, now, 0.35, 0.07, "triangle");
  }
}
