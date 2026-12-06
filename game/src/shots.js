// Aurelia Drift — screenshot scenes (?shot=cover|surface|chart|dock).
// Each stages a real, reachable expedition state and freezes the simulation,
// so the frame is the game's own render of a moment a player can reach.
import { addLog } from './world.js';

function midExpedition(state) {
  state.mode = 'space';
  state.time = 292;
  state.sol = 4;
  state.fuel = 96; state.fuelMax = 150;
  state.hull = 118; state.hullMax = 140;
  state.cargoCap = 180;
  state.resources = { alloy: 48, volatiles: 36, data: 42 };
  state.relics = 1;
  state.upgrades = { engine: 1, scanner: 1, plating: 1, tanks: 1, cargo: 1 };
  for (const name of ['Verdara', 'Cindrel', 'Sable Ice', 'Vesperine']) {
    const p = state.planets.find((pl) => pl.name === name);
    p.scanned = true; p.scanProgress = 1; p.landed = true;
  }
  const vesperine = state.planets.find((p) => p.name === 'Vesperine');
  vesperine.relicTaken = true;
  state.log = [];
  addLog(state, 'Charted Verdara: rain forests under twin moons.');
  addLog(state, 'Sunken greenhouse: +24 volatiles.');
  addLog(state, 'Charted Cindrel. Glass rain, rich alloy seams.');
  addLog(state, 'Relic shard recovered on Vesperine (1/3).');
  addLog(state, 'Fitted Deep Scanner (level 1).');
  addLog(state, 'Sable Ice charted: blue geysers, frozen observatory.');
  addLog(state, 'Salvage pod recovered: +11 alloy.');
  addLog(state, 'Course set for Nacre, the pearl ocean.');
  state.log.forEach((entry, i) => { entry.sol = [1, 1, 2, 2, 3, 3, 4, 4][i] || 4; });
  return state;
}

export function stageShot(name, state) {
  midExpedition(state);
  if (name === 'surface') {
    const planet = state.planets.find((p) => p.name === 'Vesperine');
    state.mode = 'surface';
    state.surface = {
      planet,
      sites: [
        { x: 430, y: 470, kind: 'data', amount: 21, taken: true, label: 'Listening spires' },
        { x: 610, y: 552, kind: 'data', amount: 24, taken: false, label: 'Aurora crystals' },
        { x: 770, y: 442, kind: 'volatiles', amount: 18, taken: false, label: 'Volatile seep' },
        { x: 880, y: 568, kind: 'relic', amount: 0, taken: false, label: 'Relic shard' },
      ],
      rocks: [
        { x: 330, y: 610, r: 30, seed: 1.2 }, { x: 520, y: 400, r: 22, seed: 3.1 },
        { x: 700, y: 520, r: 36, seed: 5.4 }, { x: 850, y: 390, r: 20, seed: 2.2 },
        { x: 260, y: 430, r: 18, seed: 4.4 }, { x: 940, y: 520, r: 26, seed: 6.1 },
      ],
      pools: [{ x: 560, y: 650, r: 52 }, { x: 810, y: 555, r: 40 }],
    };
    state.rover = { x: 495, y: 545, vx: 0, vy: 0, angle: -0.35 };
    state.message = 'Rover away — aurora crystals ahead, relic signal to the east';
    addLog(state, 'Landed on Vesperine. Rover deployed.');
    addLog(state, 'Listening spires: +21 survey data.');
    return state;
  }
  if (name === 'chart') {
    for (const name2 of ['Nacre', 'Ochrelune']) {
      const p = state.planets.find((pl) => pl.name === name2);
      p.scanned = true; p.scanProgress = 1;
    }
    state.relics = 2;
    state.ship = { x: 2050, y: 1180, vx: 60, vy: -30, angle: -0.45, thrusting: true, boosting: false, shieldFlash: 0 };
    state.showChart = true;
    state.message = 'Six worlds charted — Threnody and Gloamreach remain dark';
    addLog(state, 'Charted Nacre: one shallow pearl ocean.');
    addLog(state, 'Relic shard recovered (2/3).');
    return state;
  }
  if (name === 'dock') {
    state.mode = 'docked';
    state.ship = { x: state.station.x - 230, y: state.station.y + 90, vx: 0, vy: 0, angle: -0.4, thrusting: false, boosting: false, shieldFlash: 0 };
    state.message = 'Docked at Haven Spire — spend the haul, then undock (F)';
    addLog(state, 'Docked: refuelled and patched at Haven Spire.');
    return state;
  }
  // cover: burning toward Nacre, scanner answering, station astern
  const nacre = state.planets.find((p) => p.name === 'Nacre');
  nacre.scanProgress = 0.64;
  state.scanTarget = nacre;
  state.ship = { x: 2115, y: 845, vx: 190, vy: -105, angle: -0.51, thrusting: true, boosting: true, shieldFlash: 0 };
  state.waypoint = { x: 2590, y: 525 };
  state.message = 'Scanning Nacre… 64% — pearl ocean, tide organ reef below';
  for (let i = 0; i < 26; i++) {
    state.particles.push({
      x: state.ship.x - 40 - i * 13, y: state.ship.y + 22 + i * 7 + Math.sin(i) * 6,
      vx: -60, vy: 30, life: 0.9 - i * 0.025, color: i % 3 ? '#ffb454' : '#7df9ff', r: 4.5 - i * 0.1,
    });
  }
  return state;
}
