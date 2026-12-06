// Aurelia Drift — tiny WebAudio synth: engine hum, scan ping, discovery chord.
// No audio files; everything is oscillators, created after the first input.

let ctx = null;
let master = null;
let engineOsc = null;
let engineGain = null;
export let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 52;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(master);
    engineOsc.start();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function setEngine(level) {
  if (!ctx || !engineGain) return;
  engineGain.gain.setTargetAtTime(level * 0.05, ctx.currentTime, 0.08);
  engineOsc.frequency.setTargetAtTime(52 + level * 46, ctx.currentTime, 0.08);
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  scanTick: (p) => tone(620 + p * 520, 0.09, 'sine', 0.07),
  discovered: () => { tone(523, 0.35, 'triangle', 0.18); tone(784, 0.45, 'triangle', 0.18, null, 0.12); tone(1046, 0.6, 'sine', 0.14, null, 0.24); },
  collect: () => tone(880, 0.16, 'triangle', 0.14, 1320),
  relic: () => { [392, 587, 880, 1174].forEach((f, i) => tone(f, 0.7, 'triangle', 0.16, null, i * 0.14)); },
  hit: () => tone(140, 0.25, 'square', 0.12, 60),
  land: () => tone(320, 0.5, 'sine', 0.16, 110),
  launch: () => tone(180, 0.6, 'sawtooth', 0.08, 640),
  buy: () => { tone(659, 0.18, 'triangle', 0.15); tone(988, 0.3, 'triangle', 0.15, null, 0.1); },
  denied: () => tone(196, 0.22, 'square', 0.09, 147),
  win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.8, 'triangle', 0.16, null, i * 0.16)); },
  lose: () => tone(330, 1.4, 'triangle', 0.18, 82),
};
