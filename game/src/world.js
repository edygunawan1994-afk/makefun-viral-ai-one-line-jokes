// Aurelia Drift — building a fresh expedition: planets, hazards, pods, log.
// Deterministic from a seed so a run (and a screenshot) can be reproduced.
import { PLANETS, STATION, START, WORLD } from './config.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const LOG_OPENING = [
  'Undocked from Haven Spire. Charts blank.',
  'Objective: chart 9 worlds, recover 3 relics.',
];

export function createExpedition(seed = 7) {
  const rng = makeRng(seed);
  const planets = PLANETS.map((def, i) => ({
    ...def,
    id: i,
    scanned: false,
    landed: false,
    scanProgress: 0,
    relic: [3, 6, 8].includes(i), // Vesperine, Threnody, First Light hide one each
    seed: Math.floor(rng() * 1e9),
    spin: rng() * Math.PI * 2,
  }));

  // Asteroid belts: three loose arcs a route must thread or skirt.
  const asteroids = [];
  const belts = [
    { x: 1150, y: 950, spread: 520, n: 26 },
    { x: 2750, y: 1050, spread: 560, n: 30 },
    { x: 1900, y: 1780, spread: 620, n: 24 },
  ];
  for (const belt of belts) {
    for (let i = 0; i < belt.n; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * belt.spread;
      asteroids.push({
        x: belt.x + Math.cos(a) * d * 1.35,
        y: belt.y + Math.sin(a) * d * 0.62,
        r: 13 + rng() * 27,
        vx: (rng() - 0.5) * 14, vy: (rng() - 0.5) * 14,
        rot: rng() * Math.PI * 2, spin: (rng() - 0.5) * 0.7,
        seed: Math.floor(rng() * 1e9),
      });
    }
  }

  // Drifting salvage pods: small resource pickups between worlds.
  const pods = [];
  const kinds = ['alloy', 'volatiles', 'data'];
  for (let i = 0; i < 26; i++) {
    pods.push({
      x: 240 + rng() * (WORLD.width - 480),
      y: 220 + rng() * (WORLD.height - 440),
      kind: kinds[i % 3],
      amount: 6 + Math.floor(rng() * 10),
      taken: false,
      bob: rng() * Math.PI * 2,
    });
  }

  // Solar storm cells that drift and chew the hull.
  const storms = [
    { x: 1050, y: 1850, r: 300, vx: 16, vy: -7, seed: 41 },
    { x: 2950, y: 1950, r: 340, vx: -13, vy: -10, seed: 97 },
    { x: 2050, y: 300, r: 260, vx: 10, vy: 8, seed: 13 },
  ];

  return {
    seed,
    mode: 'title', // title | space | surface | docked | won | lost
    time: 0,
    sol: 1,
    ship: {
      x: STATION.x - 190, y: STATION.y + 60, vx: 0, vy: 0,
      angle: -0.5, thrusting: false, boosting: false, shieldFlash: 0,
    },
    rover: { x: 240, y: 560, vx: 0, vy: 0, angle: 0 },
    surface: null, // { planet, sites:[{x,y,kind,taken}], rocks:[] }
    planets,
    asteroids,
    pods,
    storms,
    station: { ...STATION },
    fuel: START.fuel, fuelMax: START.fuel,
    hull: START.hull, hullMax: START.hull,
    cargoCap: START.cargoCap,
    resources: { alloy: 12, volatiles: 10, data: 6 },
    relics: 0,
    upgrades: { engine: 0, scanner: 0, plating: 0, tanks: 0, cargo: 0 },
    waypoint: null,
    scanTarget: null,
    banner: null, // { title, text, until }
    log: LOG_OPENING.map((text) => ({ sol: 1, text })),
    particles: [],
    shake: 0,
    message: 'WASD thrust · mouse sets course · E scan · F land',
  };
}

export function cargoUsed(state) {
  const r = state.resources;
  return r.alloy + r.volatiles + r.data;
}

export function chartedCount(state) {
  return state.planets.filter((p) => p.scanned).length;
}

export function addLog(state, text) {
  state.log.push({ sol: state.sol, text });
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function showBanner(state, title, text, seconds = 4) {
  state.banner = { title, text, until: state.time + seconds };
}

export function nearestPlanet(state, maxDist = Infinity) {
  let best = null;
  let bestD = maxDist;
  for (const p of state.planets) {
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best ? { planet: best, dist: bestD } : null;
}

export function distToStation(state) {
  return Math.hypot(state.station.x - state.ship.x, state.station.y - state.ship.y) - state.station.r;
}
