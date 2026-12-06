// Emerald Derby sound: every noise is synthesised with WebAudio.
// Whistle, boot on ball, post, net and a crowd that swells at a goal.

let context = null;
let muted = false;
let crowdGain = null;

export function ensureAudio() {
  if (context || typeof window === 'undefined') return;
  const Factory = window.AudioContext || window.webkitAudioContext;
  if (!Factory) return;
  context = new Factory();
  startCrowdBed();
}

export function toggleMute() {
  muted = !muted;
  if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.035;
  return muted;
}

export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function startCrowdBed() {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(3);
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 620;
  filter.Q.value = 0.45;
  crowdGain = context.createGain();
  crowdGain.gain.value = muted ? 0 : 0.035;
  source.connect(filter).connect(crowdGain).connect(context.destination);
  source.start();
}

function tone(freqFrom, freqTo, seconds, gainValue, type = 'sine') {
  if (!context || muted) return;
  const now = context.currentTime;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(context.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function burst(seconds, gainValue, frequency) {
  if (!context || muted) return;
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(seconds);
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.setValueAtTime(gainValue, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + seconds);
  source.connect(filter).connect(gain).connect(context.destination);
  source.start();
}

export const sfx = {
  kick(power = 0.5) { burst(0.09, 0.10 + power * 0.16, 420); tone(120, 55, 0.1, 0.12); },
  pass() { burst(0.06, 0.07, 700); },
  tackle() { burst(0.14, 0.16, 300); },
  post() { tone(1180, 900, 0.5, 0.12, 'triangle'); tone(1760, 1400, 0.35, 0.05, 'triangle'); },
  save() { burst(0.12, 0.14, 900); },
  whistle(long = false) {
    if (!context || muted) return;
    const blasts = long ? [0, 0.28, 0.56] : [0];
    for (const delay of blasts) {
      setTimeout(() => tone(2350, 2250, long ? 0.22 : 0.16, 0.055, 'square'), delay * 1000);
    }
  },
  goal() {
    burst(1.6, 0.30, 1400);
    tone(392, 392, 0.22, 0.10, 'triangle');
    setTimeout(() => tone(523, 523, 0.22, 0.10, 'triangle'), 140);
    setTimeout(() => tone(659, 784, 0.5, 0.12, 'triangle'), 280);
    if (crowdGain && !muted) {
      const now = context.currentTime;
      crowdGain.gain.cancelScheduledValues(now);
      crowdGain.gain.setValueAtTime(0.16, now);
      crowdGain.gain.exponentialRampToValueAtTime(0.035, now + 3.2);
    }
  },
  groan() { burst(0.9, 0.12, 500); tone(220, 165, 0.7, 0.05, 'triangle'); },
};
