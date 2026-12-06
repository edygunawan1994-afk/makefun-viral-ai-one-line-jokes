// Emerald Derby: shared geometry, kits and formations.
// One clear job: every number the match and the renderer agree on.

export const VIEW = { width: 1280, height: 720 };

// The playing rectangle inside the crowd. Goals sit on its short sides.
export const PITCH = { x: 76, y: 118, w: 1128, h: 512 };
PITCH.right = PITCH.x + PITCH.w;
PITCH.bottom = PITCH.y + PITCH.h;
PITCH.cx = PITCH.x + PITCH.w / 2;
PITCH.cy = PITCH.y + PITCH.h / 2;
export const GOAL = { mouth: 118, depth: 34 };

export const TEAMS = [
  {
    id: 0, name: 'Kite Rovers', short: 'KIT', attack: 1,
    shirt: '#0e7490', stripe: '#f8fafc', shorts: '#164e63', socks: '#22d3ee',
    keeper: '#facc15',
  },
  {
    id: 1, name: 'Ember United', short: 'EMB', attack: -1,
    shirt: '#c2410c', stripe: '#111827', shorts: '#1f2937', socks: '#fb923c',
    keeper: '#a3e635',
  },
];

// Seven-a-side: keeper, two defenders, two midfielders, two forwards.
// Coordinates are fractions of the pitch for the team attacking right;
// the other team mirrors them. `role` drives the AI's home behaviour.
export const FORMATION = [
  { role: 'GK',  number: 1,  fx: 0.035, fy: 0.50, pace: 0.82 },
  { role: 'DEF', number: 4,  fx: 0.20,  fy: 0.28, pace: 0.92 },
  { role: 'DEF', number: 5,  fx: 0.20,  fy: 0.72, pace: 0.92 },
  { role: 'MID', number: 8,  fx: 0.40,  fy: 0.34, pace: 1.00 },
  { role: 'MID', number: 10, fx: 0.42,  fy: 0.66, pace: 1.02 },
  { role: 'FWD', number: 9,  fx: 0.62,  fy: 0.42, pace: 1.08 },
  { role: 'FWD', number: 11, fx: 0.62,  fy: 0.60, pace: 1.06 },
];

export const SKIN_TONES = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#a0663a'];
export const HAIR = ['#111827', '#3b2314', '#6b4423', '#d6c08a', '#374151', '#7c2d12'];

export const DIFFICULTY = [
  { name: 'Sunday League', aiPace: 0.86, press: 0.55, shot: 0.62, tackle: 0.35 },
  { name: 'Derby Day',     aiPace: 0.97, press: 0.78, shot: 0.78, tackle: 0.52 },
  { name: 'Cup Final',     aiPace: 1.07, press: 1.00, shot: 0.92, tackle: 0.68 },
];

export const MATCH_LENGTHS = [60, 120, 180]; // real seconds, shown as a 90' clock

export function formationPoint(team, slot) {
  const fx = team.attack === 1 ? slot.fx : 1 - slot.fx;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + slot.fy * PITCH.h };
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Deterministic pseudo-random stream so staged screenshots never change.
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
