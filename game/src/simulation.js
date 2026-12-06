// Aurelia Drift — the rules: thrust and drift, scanning, landing, hazards,
// docking and upgrades, and the win/lose conditions of the expedition.
import { CAMERA_ZOOM, GOAL, PANEL, UPGRADES, VIEW, WORLD } from './config.js';
import { addLog, cargoUsed, chartedCount, distToStation, makeRng, nearestPlanet, showBanner } from './world.js';
import { axis, keys, mouse, pressed } from './input.js';
import { setEngine, sfx } from './audio.js';

export function cameraFor(state) {
  const viewW = (VIEW.width - 264) / CAMERA_ZOOM;
  const viewH = VIEW.height / CAMERA_ZOOM;
  return {
    x: clamp(state.ship.x - viewW / 2, 0, Math.max(0, WORLD.width - viewW)),
    y: clamp(state.ship.y - viewH / 2, 0, Math.max(0, WORLD.height - viewH)),
    zoom: CAMERA_ZOOM,
  };
}
export function screenToWorld(state, sx, sy) {
  const cam = cameraFor(state);
  return { x: cam.x + sx / cam.zoom, y: cam.y + sy / cam.zoom };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function gainResource(state, kind, amount, why) {
  const room = state.cargoCap - cargoUsed(state);
  const got = Math.max(0, Math.min(amount, room));
  state.resources[kind] += got;
  if (got < amount) state.message = 'Cargo hold full — spend or upgrade at Haven Spire';
  else if (why) state.message = `+${got} ${kind} — ${why}`;
  return got;
}

function burst(state, x, y, color, n = 18, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random());
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7 + Math.random() * 0.7, color, r: 2 + Math.random() * 3 });
  }
}

function damage(state, amount, why) {
  if (state.invuln > 0 && amount < 20) return;
  state.hull -= amount;
  state.ship.shieldFlash = 0.35;
  state.shake = Math.min(10, 3 + amount * 0.4);
  sfx.hit();
  if (why) state.message = why;
  if (state.hull <= 0) lose(state, 'Hull breached. The Drift keeps its secrets.');
}

function lose(state, text) {
  state.mode = 'lost';
  state.endText = text;
  setEngine(0);
  sfx.lose();
}

function checkWin(state) {
  if (chartedCount(state) >= GOAL.planets && state.relics >= GOAL.relics) {
    state.mode = 'won';
    state.endText = `All ${GOAL.planets} worlds charted, ${GOAL.relics} relics recovered in ${state.sol} sols.`;
    addLog(state, 'Expedition complete. The chart is whole.');
    setEngine(0);
    sfx.win();
    return true;
  }
  return false;
}

export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || state.resources[up.resource] < up.cost) { sfx.denied(); state.message = `Need ${up?.cost} ${up?.resource} for ${up?.name}`; return false; }
  state.resources[up.resource] -= up.cost;
  state.upgrades[id] += 1;
  if (id === 'plating') { state.hullMax += 40; state.hull = Math.min(state.hullMax, state.hull + 40); }
  if (id === 'tanks') { state.fuelMax += 50; state.fuel = Math.min(state.fuelMax, state.fuel + 50); }
  if (id === 'cargo') state.cargoCap += 60;
  addLog(state, `Fitted ${up.name} (level ${state.upgrades[id]}).`);
  state.message = `${up.name} fitted`;
  sfx.buy();
  return true;
}

function repairAndRefuel(state) {
  const missing = Math.ceil(state.hullMax - state.hull);
  const cost = Math.min(state.resources.alloy, Math.ceil(missing / 4));
  state.hull = Math.min(state.hullMax, state.hull + cost * 4);
  state.resources.alloy -= cost;
  state.fuel = state.fuelMax;
  state.message = cost ? `Repaired with ${cost} alloy · tanks full` : 'Tanks full · hull sound';
  addLog(state, 'Docked: refuelled and patched at Haven Spire.');
  sfx.buy();
}

function buildSurface(state, planet) {
  const rng = makeRng(planet.seed);
  const kinds = [planet.resource, planet.resource, 'data', planet.relic && !planet.relicTaken ? 'relic' : planet.resource];
  const sites = kinds.map((kind, i) => ({
    x: 330 + i * 165 + rng() * 70,
    y: 375 + rng() * 185,
    kind,
    amount: Math.round(planet.yield / 3) + Math.floor(rng() * 8),
    taken: false,
    label: i === 2 ? planet.site : kind === 'relic' ? 'Relic shard' : `${kind} deposit`,
  }));
  const rocks = Array.from({ length: 16 }, () => ({ x: 90 + rng() * 800, y: 330 + rng() * 320, r: 14 + rng() * 30, seed: rng() * 9 }));
  const pools = Array.from({ length: planet.hazard }, () => ({ x: 260 + rng() * 620, y: 360 + rng() * 260, r: 34 + rng() * 30 }));
  state.surface = { planet, sites, rocks, pools };
  state.rover = { x: 185, y: 575, vx: 0, vy: 0, angle: -0.4 };
}

function land(state, planet) {
  planet.landed = true;
  buildSurface(state, planet);
  state.mode = 'surface';
  state.ship.vx = state.ship.vy = 0;
  addLog(state, `Landed on ${planet.name}. Rover deployed.`);
  showBanner(state, planet.name.toUpperCase(), `${planet.blurb} · drive to the glowing sites`, 4);
  state.message = 'WASD drive rover · collect sites · F at lander to launch';
  setEngine(0);
  sfx.land();
}

function launch(state) {
  const planet = state.surface.planet;
  state.mode = 'space';
  state.ship.x = planet.x;
  state.ship.y = planet.y - planet.r - 150;
  state.ship.vx = 40; state.ship.vy = -60;
  addLog(state, `Lifted off ${planet.name} with the hold heavier.`);
  state.message = 'Back in orbit — pick the next world';
  sfx.launch();
}

function completeScan(state, planet) {
  planet.scanned = true;
  planet.scanProgress = 1;
  gainResource(state, 'data', 18);
  addLog(state, `Charted ${planet.name}: ${planet.blurb}.`);
  addLog(state, `Site found: ${planet.site}${planet.relic && !planet.relicTaken ? ' — relic signal!' : ''}`);
  showBanner(state, `✦ ${planet.name.toUpperCase()} CHARTED`, `${planet.blurb} · press F to land`, 4.5);
  state.message = `${planet.name} charted (+18 data) — F to land`;
  burst(state, planet.x, planet.y - planet.r, '#c792ff', 30, 190);
  sfx.discovered();
  if (chartedCount(state) >= GOAL.planets && state.relics >= GOAL.relics) state.message = 'Chart complete — return to Haven Spire and dock (F)';
}

function updateSpace(state, dt) {
  const ship = state.ship;
  const thrust = axis();
  const boosting = keys.has('shift') && thrust.active;
  let ax = 0; let ay = 0;
  if (thrust.active) {
    state.waypoint = null;
    const power = 300 * (1 + 0.22 * state.upgrades.engine) * (boosting ? 1.85 : 1);
    ax = thrust.x * power; ay = thrust.y * power;
  } else if (state.waypoint) {
    const dx = state.waypoint.x - ship.x;
    const dy = state.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 70) state.waypoint = null;
    else {
      const power = 240 * (1 + 0.22 * state.upgrades.engine);
      ax = (dx / d) * power; ay = (dy / d) * power;
      // Brake as we arrive so the course-setter parks instead of orbiting.
      if (d < 340) { ship.vx *= 1 - 1.6 * dt; ship.vy *= 1 - 1.6 * dt; }
    }
  }
  const burning = (ax !== 0 || ay !== 0) && state.fuel > 0;
  if (burning) {
    ship.vx += ax * dt; ship.vy += ay * dt;
    state.fuel = Math.max(0, state.fuel - dt * (boosting ? 4.2 : 1.5) * (1 - 0.12 * state.upgrades.engine));
    ship.angle = Math.atan2(ay, ax);
    if (Math.random() < 0.75) {
      state.particles.push({
        x: ship.x - Math.cos(ship.angle) * 30, y: ship.y - Math.sin(ship.angle) * 30,
        vx: -Math.cos(ship.angle) * 150 + ship.vx * 0.3, vy: -Math.sin(ship.angle) * 150 + ship.vy * 0.3,
        life: 0.45, color: boosting ? '#7df9ff' : '#ffb454', r: boosting ? 4 : 3,
      });
    }
  }
  ship.thrusting = burning;
  ship.boosting = boosting && burning;
  setEngine(burning ? (boosting ? 1 : 0.55) : 0.08);
  if (keys.has(' ')) { ship.vx *= 1 - 2.4 * dt; ship.vy *= 1 - 2.4 * dt; }

  // Gravity wells: close passes slingshot, careless ones scrape the sky.
  for (const p of state.planets) {
    const dx = p.x - ship.x; const dy = p.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < p.r * 2.7 && d > 1) {
      const pull = 120 * (p.r / d) ** 2;
      ship.vx += (dx / d) * pull * dt;
      ship.vy += (dy / d) * pull * dt;
    }
    if (d < p.r + 20) {
      const speed = Math.hypot(ship.vx, ship.vy);
      const nx = (ship.x - p.x) / d; const ny = (ship.y - p.y) / d;
      ship.x = p.x + nx * (p.r + 22); ship.y = p.y + ny * (p.r + 22);
      const dot = ship.vx * nx + ship.vy * ny;
      ship.vx -= 1.6 * dot * nx; ship.vy -= 1.6 * dot * ny;
      if (speed > 190) damage(state, 9, `Scraped ${p.name}'s upper sky — hull -9`);
    }
  }

  ship.vx *= 1 - 0.05 * dt; ship.vy *= 1 - 0.05 * dt;
  ship.x = clamp(ship.x + ship.vx * dt, 40, WORLD.width - 40);
  ship.y = clamp(ship.y + ship.vy * dt, 40, WORLD.height - 40);
  if (Math.hypot(ship.vx, ship.vy) > 24 && !burning) ship.angle = Math.atan2(ship.vy, ship.vx);

  for (const a of state.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.spin * dt;
    if (a.x < 30 || a.x > WORLD.width - 30) a.vx *= -1;
    if (a.y < 30 || a.y > WORLD.height - 30) a.vy *= -1;
    if (dist(a, ship) < a.r + 17) {
      const nx = (ship.x - a.x) / (dist(a, ship) || 1);
      const ny = (ship.y - a.y) / (dist(a, ship) || 1);
      ship.vx = nx * 210; ship.vy = ny * 210;
      damage(state, 8, 'Asteroid strike — hull -8');
      state.invuln = 1.1;
      burst(state, ship.x, ship.y, '#ffb454', 16, 160);
    }
  }
  for (const storm of state.storms) {
    storm.x += storm.vx * dt; storm.y += storm.vy * dt;
    if (storm.x < storm.r || storm.x > WORLD.width - storm.r) storm.vx *= -1;
    if (storm.y < storm.r || storm.y > WORLD.height - storm.r) storm.vy *= -1;
    if (dist(storm, ship) < storm.r) {
      state.hull -= 3.2 * dt;
      state.shake = Math.max(state.shake, 3);
      state.message = 'Solar storm — hull taking damage, get clear!';
      if (state.hull <= 0) lose(state, 'The storm unmade the ship, panel by panel.');
    }
  }
  for (const pod of state.pods) {
    if (!pod.taken && dist(pod, ship) < 46) {
      pod.taken = true;
      gainResource(state, pod.kind, pod.amount, 'salvage pod recovered');
      burst(state, pod.x, pod.y, '#4fe3c1', 14, 110);
      sfx.collect();
    }
  }

  // Scanning: hold E in range; the ring answers as it fills.
  const near = nearestPlanet(state);
  const scanRange = near ? near.planet.r + 300 + state.upgrades.scanner * 150 : 0;
  state.scanTarget = near && dist(near.planet, ship) < scanRange && !near.planet.scanned ? near.planet : null;
  if (state.scanTarget && keys.has('e')) {
    const p = state.scanTarget;
    const before = p.scanProgress;
    p.scanProgress = Math.min(1, p.scanProgress + dt / (3.4 / (1 + state.upgrades.scanner)));
    if (Math.floor(before * 8) !== Math.floor(p.scanProgress * 8)) sfx.scanTick(p.scanProgress);
    state.message = `Scanning ${p.name}… ${Math.round(p.scanProgress * 100)}%`;
    if (p.scanProgress >= 1) completeScan(state, p);
  } else if (state.scanTarget) {
    state.message = `Hold E to scan ${state.scanTarget.name}`;
  }

  if (pressed.has('f')) {
    if (distToStation(state) < 210) {
      state.mode = 'docked';
      ship.vx = ship.vy = 0;
      if (checkWin(state)) return;
      state.message = 'Docked at Haven Spire — 1–5 buy · R repair/refuel · F undock';
      sfx.land();
    } else if (near && near.planet.scanned && near.dist < 190) {
      land(state, near.planet);
    } else if (near && !near.planet.scanned && near.dist < 260) {
      state.message = `Scan ${near.planet.name} first (hold E), then land`;
      sfx.denied();
    }
  }
  if (mouse.clicked && mouse.x < VIEW.width - 264) {
    state.waypoint = screenToWorld(state, mouse.x, mouse.y);
    state.message = 'Course set — click again to change, WASD to take over';
  }
  if (state.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 26 && distToStation(state) > 210) {
    lose(state, 'Tanks dry and drifting. Haven Spire is a rumour now.');
  }
}

function updateSurface(state, dt) {
  const rover = state.rover;
  const drive = axis();
  const speed = keys.has('shift') ? 265 : 175;
  rover.vx = drive.x * speed; rover.vy = drive.y * speed;
  if (drive.active) rover.angle = Math.atan2(drive.y, drive.x);
  rover.x = clamp(rover.x + rover.vx * dt, 56, 930);
  rover.y = clamp(rover.y + rover.vy * dt, 330, 632);
  for (const rock of state.surface.rocks) {
    if (dist(rock, rover) < rock.r + 16) {
      const d = dist(rock, rover) || 1;
      rover.x = rock.x + ((rover.x - rock.x) / d) * (rock.r + 17);
      rover.y = rock.y + ((rover.y - rock.y) / d) * (rock.r + 17);
    }
  }
  for (const pool of state.surface.pools) {
    if (dist(pool, rover) < pool.r) {
      state.hull -= 2.4 * dt;
      state.message = 'Hazard pool — rover armour melting, move!';
      if (state.hull <= 0) lose(state, 'The rover, and the way home, melted together.');
    }
  }
  for (const site of state.surface.sites) {
    if (!site.taken && dist(site, rover) < 52) {
      site.taken = true;
      if (site.kind === 'relic') {
        state.surface.planet.relicTaken = true;
        state.relics += 1;
        addLog(state, `Relic shard recovered on ${state.surface.planet.name} (${state.relics}/${GOAL.relics}).`);
        showBanner(state, '◈ RELIC SHARD RECOVERED', `${state.relics} of ${GOAL.relics} — the chart hums`, 4.5);
        sfx.relic();
      } else {
        gainResource(state, site.kind, site.amount, site.label);
        addLog(state, `${site.label}: +${site.amount} ${site.kind}.`);
        sfx.collect();
      }
      burst(state, site.x, site.y, '#ffe08a', 22, 120);
    }
  }
  const left = state.surface.sites.filter((s) => !s.taken).length;
  if (pressed.has('f')) {
    if (Math.hypot(rover.x - 185, rover.y - 575) < 95) launch(state);
    else { state.message = 'Return to the lander (left) and press F to launch'; sfx.denied(); }
  } else if (left === 0) state.message = 'All sites collected — return to the lander, F to launch';
}

function updateDocked(state) {
  for (const up of UPGRADES) if (pressed.has(up.key)) buyUpgrade(state, up.id);
  if (pressed.has('r')) repairAndRefuel(state);
  if (mouse.clicked) {
    const { x, y } = mouse.clicked;
    UPGRADES.forEach((up, i) => {
      const ry = PANEL.top + i * PANEL.rowH;
      if (x > PANEL.x && x < PANEL.x + PANEL.w && y > ry && y < ry + PANEL.rowH - 8) buyUpgrade(state, up.id);
    });
  }
  if (pressed.has('f') || pressed.has('escape')) {
    state.mode = 'space';
    state.ship.x = state.station.x - 230;
    state.ship.y = state.station.y + 90;
    state.message = 'Undocked — the Drift is yours';
    sfx.launch();
  }
}

export function update(state, dt) {
  if (pressed.has('c') || pressed.has('tab')) state.showChart = !state.showChart;
  if (pressed.has('h')) state.showHelp = !state.showHelp;
  if (state.mode === 'title' || state.mode === 'won' || state.mode === 'lost') return;
  if (pressed.has('p')) state.paused = !state.paused;
  if (state.paused) return;
  state.time += dt;
  state.sol = 1 + Math.floor(state.time / 90);
  state.invuln = Math.max(0, (state.invuln || 0) - dt);
  state.ship.shieldFlash = Math.max(0, state.ship.shieldFlash - dt);
  state.shake = Math.max(0, state.shake - dt * 22);
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.mode === 'space') updateSpace(state, dt);
  else if (state.mode === 'surface') updateSurface(state, dt);
  else if (state.mode === 'docked') updateDocked(state);
}
