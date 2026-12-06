// Tiny WebAudio garden sounds: tile pops rise in pitch as a word grows,
// a soft chord when it blooms. No audio files, everything synthesized.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  if (muted || !ensure()) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur);
}

export function pop(step) {
  tone(420 + step * 70, 0, 0.12, 'triangle', 0.1);
}
export function bloomSound(long) {
  [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.35, 'sine', 0.13));
  if (long) tone(1047, 0.22, 0.45, 'sine', 0.13);
}
export function flowerSound() {
  [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.5, 'triangle', 0.12));
}
export function thud() {
  tone(150, 0, 0.18, 'square', 0.05);
}
export function toggleMute() {
  muted = !muted;
  return muted;
}
