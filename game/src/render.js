// Aurelia Drift — all canvas art: nebula, planets, ship, surface, HUD, log.
// Everything is drawn from code; there are no image or font files to load.
import { GOAL, PANEL, RESOURCE_COLOR, RESOURCE_ICON, UPGRADES, VIEW, WORLD } from './config.js';
import { cargoUsed, chartedCount, makeRng } from './world.js';
import { cameraFor } from './simulation.js';
import { mouse } from './input.js';

const FONT = 'system-ui, "Segoe UI", Arial, sans-serif';
const INK = '#eaf6ff';
const DIM = '#9fc3dd';
const CYAN = '#57e6ff';
const AMBER = '#ffb454';

function panel(ctx, x, y, w, h, fill = 'rgba(7,18,36,0.82)') {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(87,230,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function text(ctx, str, x, y, size, color = INK, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function pill(ctx, str, x, y, size, fg, bg) {
  ctx.font = `800 ${size}px ${FONT}`;
  const w = ctx.measureText(str).width + 18;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - size * 0.85, w, size * 1.7, size * 0.85);
  ctx.fillStyle = bg;
  ctx.fill();
  text(ctx, str, x, y + 1, size, fg, 800, 'center');
  return w;
}

export function drawNebulaAndStars(ctx, cam, anim) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.55, '#0a1230');
  g.addColorStop(1, '#160b2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const nebulae = [
    [260, 150, 420, 'rgba(64,90,255,0.20)'], [880, 90, 380, 'rgba(190,60,200,0.14)'],
    [620, 560, 460, 'rgba(0,190,190,0.13)'], [1120, 520, 340, 'rgba(255,120,60,0.10)'],
    [90, 620, 300, 'rgba(90,40,200,0.16)'],
  ];
  for (const [nx, ny, nr, color] of nebulae) {
    const x = nx - (cam.x * 0.06) % 1400;
    const y = ny - (cam.y * 0.04) % 800;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, nr);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - nr, y - nr, nr * 2, nr * 2);
  }
  const rng = makeRng(1234);
  for (let layer = 0; layer < 3; layer++) {
    const par = [0.12, 0.3, 0.55][layer];
    for (let i = 0; i < 130; i++) {
      const sx = ((rng() * 1600 - cam.x * par) % 1400 + 1400) % 1400 - 60;
      const sy = ((rng() * 1000 - cam.y * par) % 860 + 860) % 860 - 60;
      const tw = 0.55 + 0.45 * Math.sin(anim * (1 + layer) + i * 1.7);
      ctx.globalAlpha = (0.35 + layer * 0.3) * tw;
      ctx.fillStyle = layer === 2 ? '#ffffff' : '#bcd9ff';
      const r = layer === 2 ? 1.9 : 1.2;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      if (layer === 2 && i % 17 === 0) {
        ctx.strokeStyle = 'rgba(190,230,255,0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - 7, sy); ctx.lineTo(sx + 7, sy);
        ctx.moveTo(sx, sy - 7); ctx.lineTo(sx, sy + 7);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

export function drawPlanet(ctx, p, anim, opts = {}) {
  const { x, y, r } = p;
  // Atmosphere glow + orbit ring
  const glow = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.55);
  glow.addColorStop(0, `hsla(${p.hue},90%,65%,0.35)`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 1.55, 0, Math.PI * 2); ctx.fill();
  if (opts.label !== false) {
  ctx.beginPath();
  ctx.arc(x, y, r + 46, 0, Math.PI * 2);
  ctx.strokeStyle = p.scanned ? 'rgba(79,227,193,0.35)' : 'rgba(255,180,84,0.4)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 14]);
  ctx.lineDashOffset = -anim * 12;
  ctx.stroke();
  ctx.setLineDash([]);
  }

  if (p.ring) drawRing(ctx, p, false);
  // Sphere
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const base = ctx.createRadialGradient(x - r * 0.45, y - r * 0.5, r * 0.1, x, y, r * 1.25);
  base.addColorStop(0, `hsl(${p.hue},82%,72%)`);
  base.addColorStop(0.45, `hsl(${p.hue},72%,48%)`);
  base.addColorStop(1, `hsl(${p.hue},78%,20%)`);
  ctx.fillStyle = base;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  const rng = makeRng(p.seed);
  if (p.kind === 'ocean' || p.kind === 'violet') {
    for (let i = 0; i < 9; i++) { // cloud / current bands
      const by = y - r + (i / 8) * r * 2 + Math.sin(anim * 0.2 + i) * 3;
      ctx.beginPath();
      ctx.ellipse(x + (rng() - 0.5) * r * 0.5, by, r * (0.55 + rng() * 0.5), r * 0.09, (rng() - 0.5) * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue + 24},90%,${i % 2 ? 82 : 34}%,0.35)`;
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 26; i++) { // continents / dunes / craters
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * r * 0.86;
      const bx = x + Math.cos(a) * d;
      const by = y + Math.sin(a) * d;
      const br = r * (0.08 + rng() * 0.24);
      ctx.beginPath();
      ctx.ellipse(bx, by, br, br * (0.45 + rng() * 0.5), rng() * 3, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue + (rng() * 50 - 25)},75%,${26 + rng() * 42}%,0.55)`;
      ctx.fill();
    }
  }
  if (p.kind === 'ice') {
    ctx.fillStyle = 'rgba(240,252,255,0.92)';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.94, r * 0.52, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.96, r * 0.42, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(140,230,255,0.75)'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.7 + rng() * r * 0.4, y - r * 0.5 + rng() * r);
      ctx.lineTo(x + rng() * r * 0.7, y - r * 0.4 + rng() * r * 0.9);
      ctx.stroke();
    }
  }
  if (p.kind === 'ember') {
    ctx.strokeStyle = 'rgba(255,190,70,0.95)';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff7a2a'; ctx.shadowBlur = 14;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      let cx = x - r * 0.75 + rng() * r * 0.5;
      let cy = y - r * 0.6 + rng() * r * 1.2;
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) { cx += r * 0.22; cy += (rng() - 0.5) * r * 0.4; ctx.lineTo(cx, cy); }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  // Terminator shadow
  const shade = ctx.createLinearGradient(x - r, y, x + r, y);
  shade.addColorStop(0.42, 'rgba(0,0,10,0)');
  shade.addColorStop(1, 'rgba(0,0,18,0.62)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = `hsla(${p.hue},95%,78%,0.8)`; ctx.lineWidth = 2.5; ctx.stroke();
  if (p.ring) drawRing(ctx, p, true);

  // A small moon on its orbit
  const ma = anim * 0.25 + p.spin;
  const mx = x + Math.cos(ma) * (r + 72);
  const my = y + Math.sin(ma) * (r + 72) * 0.42;
  ctx.beginPath(); ctx.arc(mx, my, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#c9d6e4'; ctx.fill();
  ctx.beginPath(); ctx.arc(mx - 4, my - 3, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#93a7ba'; ctx.fill();

  // Scan progress arc
  if (!p.scanned && p.scanProgress > 0) {
    ctx.beginPath();
    ctx.arc(x, y, r + 26, -Math.PI / 2, -Math.PI / 2 + p.scanProgress * Math.PI * 2);
    ctx.strokeStyle = '#c792ff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
    ctx.lineCap = 'butt';
  }
  if (opts.label === false) return;
  // Label
  pill(ctx, p.name.toUpperCase(), x, y - r - 58, 25, '#ffffff', 'rgba(5,14,30,0.78)');
  const status = p.scanned
    ? `✓ CHARTED · ${RESOURCE_ICON[p.resource]} ${p.resource} · F land`
    : `? UNSCANNED · hold E · hazard ${'▲'.repeat(p.hazard)}`;
  pill(ctx, status, x, y + r + 40, 20, p.scanned ? '#8ff5d2' : '#ffd28a', 'rgba(5,14,30,0.72)');
  if (p.relic && !p.relicTaken) {
    const bob = Math.sin(anim * 2.4 + p.spin) * 5;
    text(ctx, '◈', x + r * 0.82, y - r * 0.82 + bob, 34, '#ffe08a', 900, 'center');
  }
}

function drawRing(ctx, p, front) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-0.32);
  ctx.beginPath();
  ctx.ellipse(0, 0, p.r * 1.72, p.r * 0.42, 0, front ? 0.05 : Math.PI + 0.05, front ? Math.PI - 0.05 : Math.PI * 2 - 0.05);
  ctx.strokeStyle = 'rgba(190,235,255,0.75)';
  ctx.lineWidth = p.r * 0.16;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, p.r * 1.95, p.r * 0.48, 0, front ? 0.05 : Math.PI + 0.05, front ? Math.PI - 0.05 : Math.PI * 2 - 0.05);
  ctx.strokeStyle = 'rgba(255,214,150,0.55)';
  ctx.lineWidth = p.r * 0.06;
  ctx.stroke();
  ctx.restore();
}

export function drawStation(ctx, s, anim) {
  const { x, y, r } = s;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.1);
  glow.addColorStop(0, 'rgba(87,230,255,0.28)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  // Solar wings
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#1d4e89';
    ctx.strokeStyle = '#57e6ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(side * r * 0.95 - (side < 0 ? r * 0.95 : 0), -r * 0.3, r * 0.95, r * 0.6, 6); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(140,220,255,0.55)';
    for (let i = 1; i < 4; i++) {
      const lx = side * r * 0.95 + (side < 0 ? -1 : 1) * (i * r * 0.24) - (side < 0 ? r * 0.95 : 0) + (side < 0 ? r * 0.95 : 0);
      ctx.beginPath(); ctx.moveTo(side < 0 ? -r * 1.9 + i * r * 0.24 : r * 0.95 + i * r * 0.24, -r * 0.3);
      ctx.lineTo(side < 0 ? -r * 1.9 + i * r * 0.24 : r * 0.95 + i * r * 0.24, r * 0.3); ctx.stroke();
      void lx;
    }
  }
  // Rotating habitat ring
  ctx.save();
  ctx.rotate(anim * 0.12);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#d7e7f5'; ctx.lineWidth = 17; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#ff9d45'; ctx.lineWidth = 5; ctx.setLineDash([26, 34]); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.strokeStyle = '#a9c6dc'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 9, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? '#ffe08a' : '#57e6ff'; ctx.fill();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  const hub = ctx.createRadialGradient(-8, -8, 2, 0, 0, r * 0.36);
  hub.addColorStop(0, '#ffffff'); hub.addColorStop(1, '#5d7d99');
  ctx.fillStyle = hub; ctx.fill();
  ctx.strokeStyle = CYAN; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  pill(ctx, '⬢ HAVEN SPIRE · dock F', x, y - r - 52, 23, '#bffbff', 'rgba(5,20,36,0.8)');
}

export function drawShip(ctx, ship, anim) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const len = (ship.boosting ? 86 : 58) + Math.sin(anim * 42) * 12;
    const flame = ctx.createLinearGradient(-30, 0, -30 - len, 0);
    flame.addColorStop(0, 'rgba(255,255,255,0.95)');
    flame.addColorStop(0.3, ship.boosting ? 'rgba(87,230,255,0.9)' : 'rgba(255,170,60,0.9)');
    flame.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-30, -11); ctx.lineTo(-30 - len, 0); ctx.lineTo(-30, 11); ctx.closePath(); ctx.fill();
  }
  // Swept wings
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(6, side * 10); ctx.lineTo(-34, side * 46); ctx.lineTo(-46, side * 46);
    ctx.lineTo(-30, side * 12); ctx.closePath();
    ctx.fillStyle = '#274b73'; ctx.fill();
    ctx.strokeStyle = '#8fd8ff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(-42, side * 44, 5, 0, Math.PI * 2);
    ctx.fillStyle = Math.sin(anim * 5) > 0 ? (side < 0 ? '#ff5d6c' : '#4fe3c1') : '#33506e'; ctx.fill();
  }
  // Hull
  const hull = ctx.createLinearGradient(0, -20, 0, 20);
  hull.addColorStop(0, '#f4fbff'); hull.addColorStop(0.5, '#9fc6e2'); hull.addColorStop(1, '#4a6d8f');
  ctx.beginPath();
  ctx.moveTo(52, 0); ctx.lineTo(18, -17); ctx.lineTo(-30, -14); ctx.lineTo(-40, 0);
  ctx.lineTo(-30, 14); ctx.lineTo(18, 17); ctx.closePath();
  ctx.fillStyle = hull; ctx.fill();
  ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(30, -13); ctx.lineTo(8, -15); ctx.lineTo(2, 15); ctx.lineTo(22, 13); ctx.closePath(); ctx.fill();
  // Cockpit + sensor dome
  ctx.beginPath(); ctx.ellipse(24, 0, 15, 8.5, 0, 0, Math.PI * 2);
  const glass = ctx.createRadialGradient(28, -3, 1, 24, 0, 15);
  glass.addColorStop(0, '#d9fbff'); glass.addColorStop(1, '#0d5f86');
  ctx.fillStyle = glass; ctx.fill();
  ctx.beginPath(); ctx.arc(-8, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#c792ff'; ctx.fill();
  ctx.strokeStyle = '#efe2ff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  if (ship.shieldFlash > 0) {
    ctx.beginPath(); ctx.arc(ship.x, ship.y, 58, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(87,230,255,${ship.shieldFlash * 2})`;
    ctx.lineWidth = 5; ctx.stroke();
  }
}

export function drawAsteroidsPodsStorms(ctx, state, anim) {
  for (const storm of state.storms) {
    const g = ctx.createRadialGradient(storm.x, storm.y, 0, storm.x, storm.y, storm.r);
    g.addColorStop(0, 'rgba(255,90,60,0.30)');
    g.addColorStop(0.7, 'rgba(200,50,140,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(storm.x, storm.y, storm.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,150,90,0.55)'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(storm.x, storm.y, storm.r * (0.35 + i * 0.24), anim * (0.5 + i * 0.2) + i * 2, anim * (0.5 + i * 0.2) + i * 2 + 3.6);
      ctx.stroke();
    }
    pill(ctx, '⚠ SOLAR STORM', storm.x, storm.y - storm.r * 0.55, 21, '#ffd2a8', 'rgba(60,12,20,0.65)');
  }
  for (const a of state.asteroids) {
    const rng = makeRng(a.seed);
    ctx.save();
    ctx.translate(a.x, a.y); ctx.rotate(a.rot);
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const rr = a.r * (0.72 + rng() * 0.45);
      const px = Math.cos(ang) * rr; const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const rock = ctx.createRadialGradient(-a.r * 0.3, -a.r * 0.3, 2, 0, 0, a.r * 1.2);
    rock.addColorStop(0, '#a89a8c'); rock.addColorStop(1, '#4c423a');
    ctx.fillStyle = rock; ctx.fill();
    ctx.strokeStyle = 'rgba(230,215,195,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(a.r * 0.25, a.r * 0.15, a.r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40,32,28,0.55)'; ctx.fill();
    ctx.restore();
  }
  for (const pod of state.pods) {
    if (pod.taken) continue;
    const bob = Math.sin(anim * 2.2 + pod.bob) * 6;
    ctx.save();
    ctx.translate(pod.x, pod.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = RESOURCE_COLOR[pod.kind]; ctx.shadowBlur = 18;
    ctx.fillStyle = RESOURCE_COLOR[pod.kind];
    ctx.fillRect(-13, -13, 26, 26);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.strokeRect(-13, -13, 26, 26);
    ctx.restore();
    text(ctx, `+${pod.amount}`, pod.x, pod.y + bob + 34, 20, RESOURCE_COLOR[pod.kind], 800, 'center');
  }
}

function bar(ctx, x, y, w, frac, color, label, value) {
  text(ctx, label, x, y - 13, 12, DIM, 800);
  ctx.beginPath(); ctx.roundRect(x, y - 4, w, 13, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, y - 4, Math.max(8, w * Math.max(0, Math.min(1, frac))), 13, 6);
  ctx.fillStyle = color; ctx.fill();
  text(ctx, value, x + w + 8, y + 3, 16, INK, 800);
}

export function drawHud(ctx, state) {
  panel(ctx, 14, 12, 988, 66, 'rgba(7,18,36,0.94)');
  text(ctx, 'AURELIA DRIFT', 30, 34, 19, '#ffffff', 900);
  text(ctx, `SOL ${state.sol}`, 30, 58, 13, CYAN, 800);
  bar(ctx, 196, 44, 118, state.fuel / state.fuelMax, state.fuel < 22 ? '#ff5d6c' : '#4fe3c1', '⛽ FUEL', `${Math.ceil(state.fuel)}`);
  bar(ctx, 392, 44, 118, state.hull / state.hullMax, state.hull < 30 ? '#ff5d6c' : '#57e6ff', '🛡 HULL', `${Math.ceil(state.hull)}`);
  let x = 588;
  for (const kind of ['alloy', 'volatiles', 'data']) {
    text(ctx, `${RESOURCE_ICON[kind]} ${state.resources[kind]}`, x, 36, 21, RESOURCE_COLOR[kind], 900);
    text(ctx, kind === 'data' ? 'DATA' : kind.toUpperCase(), x, 59, 11, DIM, 800);
    x += 104;
  }
  text(ctx, `🪐 ${chartedCount(state)}/${GOAL.planets}`, 902, 36, 21, '#ffffff', 900);
  text(ctx, `◈ RELICS ${state.relics}/${GOAL.relics}`, 902, 59, 12, '#ffe08a', 800);
  // Objective line
  const done = chartedCount(state) >= GOAL.planets && state.relics >= GOAL.relics;
  let objective = done
    ? '★ Chart complete — dock at Haven Spire (F) to finish the expedition'
    : `Objective: chart ${GOAL.planets} worlds · recover ${GOAL.relics} relics · cargo ${cargoUsed(state)}/${state.cargoCap}`;
  if (!done && state.mode === 'space') {
    const next = state.planets.filter((p) => !p.scanned)
      .sort((a, b) => Math.hypot(a.x - state.ship.x, a.y - state.ship.y) - Math.hypot(b.x - state.ship.x, b.y - state.ship.y))[0];
    if (next) objective += `  ·  next: ${next.name} ${Math.round(Math.hypot(next.x - state.ship.x, next.y - state.ship.y))}u`;
  }
  panel(ctx, 14, 86, 988, 34, 'rgba(7,18,36,0.66)');
  text(ctx, objective, 28, 103, 15.5, '#ffe9bd', 700);
  // Message + controls
  panel(ctx, 14, VIEW.height - 74, 988, 60, 'rgba(7,18,36,0.72)');
  text(ctx, state.message || '', 28, VIEW.height - 56, 16.5, '#ffffff', 700);
  text(ctx, 'WASD thrust · Shift boost · Space brake · Click set course · E scan · F land/dock · C chart · H help · M mute',
    28, VIEW.height - 31, 13.5, DIM, 600);
  if (state.banner && state.time < state.banner.until) {
    const w = 620;
    panel(ctx, (VIEW.width - 264 - w) / 2, 132, w, 76, 'rgba(20,16,52,0.88)');
    text(ctx, state.banner.title, (VIEW.width - 264) / 2, 158, 27, '#ffe08a', 900, 'center');
    text(ctx, state.banner.text, (VIEW.width - 264) / 2, 188, 16, INK, 700, 'center');
  }
  if (state.paused) pill(ctx, '❚❚ PAUSED — P to resume', (VIEW.width - 264) / 2, 300, 22, '#fff', 'rgba(10,20,40,0.9)');
}

function wrap(ctx, str, maxW) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

export function drawDiscoveryLog(ctx, state) {
  const x = 1016; const w = 252;
  panel(ctx, x, 12, w, VIEW.height - 24, 'rgba(7,18,36,0.95)');
  text(ctx, '✦ DISCOVERY LOG', x + 16, 38, 17, '#ffe08a', 900);
  ctx.strokeStyle = 'rgba(255,224,138,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 16, 56); ctx.lineTo(x + w - 16, 56); ctx.stroke();
  ctx.font = `600 13.5px ${FONT}`;
  const blocks = state.log.slice(-9).map((entry) => ({ sol: entry.sol, lines: wrap(ctx, entry.text, w - 52) }));
  let y = 78;
  for (const block of blocks) {
    text(ctx, `S${block.sol}`, x + 16, y, 11.5, CYAN, 800);
    for (const line of block.lines) {
      text(ctx, line, x + 46, y, 13.5, INK, 600);
      y += 18;
    }
    y += 7;
    if (y > 470) break;
  }
  drawMinimap(ctx, state, x + 16, 492, w - 32, 168);
}

export function drawMinimap(ctx, state, x, y, w, h) {
  text(ctx, 'SECTOR CHART', x, y - 12, 12.5, DIM, 800);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10);
  ctx.fillStyle = 'rgba(4,10,26,0.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(87,230,255,0.5)'; ctx.stroke();
  const sx = (wx) => x + (wx / WORLD.width) * w;
  const sy = (wy) => y + (wy / WORLD.height) * h;
  ctx.strokeStyle = 'rgba(120,180,255,0.25)'; ctx.lineWidth = 1;
  for (const p of state.planets) {
    if (!p.scanned) continue;
    ctx.beginPath(); ctx.moveTo(sx(state.station.x), sy(state.station.y)); ctx.lineTo(sx(p.x), sy(p.y)); ctx.stroke();
  }
  for (const p of state.planets) {
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.scanned ? 6 : 5, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${p.hue},85%,${p.scanned ? 65 : 42}%)`; ctx.fill();
    if (p.scanned) { ctx.strokeStyle = '#8ff5d2'; ctx.lineWidth = 1.6; ctx.stroke(); }
    if (p.relic && !p.relicTaken) text(ctx, '◈', sx(p.x) + 9, sy(p.y) - 7, 11, '#ffe08a', 900);
  }
  ctx.fillStyle = '#bffbff';
  ctx.fillRect(sx(state.station.x) - 5, sy(state.station.y) - 5, 10, 10);
  // Ship marker
  ctx.save();
  ctx.translate(sx(state.ship.x), sy(state.ship.y));
  ctx.rotate(state.ship.angle);
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -5); ctx.lineTo(-6, 5); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.restore();
  text(ctx, '▲ you   ■ Haven Spire   ◈ relic', x, y + h + 16, 11.5, DIM, 700);
}

export function drawSurface(ctx, state, anim) {
  const planet = state.surface.planet;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, `hsl(${planet.hue},65%,14%)`);
  sky.addColorStop(0.42, `hsl(${planet.hue},70%,32%)`);
  sky.addColorStop(0.58, `hsl(${planet.hue + 30},75%,46%)`);
  sky.addColorStop(0.6, `hsl(${planet.hue},55%,30%)`);
  sky.addColorStop(1, `hsl(${planet.hue},60%,16%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width - 264, VIEW.height);
  const rng = makeRng(planet.seed + 5);
  for (let i = 0; i < 110; i++) {
    ctx.globalAlpha = 0.35 + rng() * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(rng() * 1010, rng() * 300, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Sister world hanging in the sky
  const big = { ...planet, x: 835, y: 212, r: 92, hue: (planet.hue + 130) % 360, scanned: true, relic: false, ring: planet.kind === 'ocean' };
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VIEW.width - 264, 430); ctx.clip();
  drawPlanet(ctx, big, anim * 0.3, { label: false });
  ctx.restore();
  // Hills
  for (const [base, light, amp] of [[428, 24, 46], [462, 19, 34]]) {
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let hx = 0; hx <= 1020; hx += 60) ctx.lineTo(hx, base - Math.abs(Math.sin(hx * 0.011 + planet.seed)) * amp - rng() * 12);
    ctx.lineTo(1020, VIEW.height); ctx.lineTo(0, VIEW.height); ctx.closePath();
    ctx.fillStyle = `hsl(${planet.hue},52%,${light}%)`;
    ctx.fill();
  }
  // Ground texture: craters and speckles
  for (let i = 0; i < 42; i++) {
    const gx = rng() * 1000; const gy = 470 + rng() * 220;
    ctx.beginPath(); ctx.ellipse(gx, gy, 18 + rng() * 42, 6 + rng() * 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${planet.hue},60%,${12 + rng() * 16}%,0.65)`; ctx.fill();
  }
  for (const pool of state.surface.pools) {
    const g = ctx.createRadialGradient(pool.x, pool.y, 2, pool.x, pool.y, pool.r);
    g.addColorStop(0, '#ffe08a'); g.addColorStop(0.55, '#ff7a2a'); g.addColorStop(1, 'rgba(160,30,20,0.25)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(pool.x, pool.y, pool.r, pool.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    text(ctx, '⚠', pool.x, pool.y, 20, '#fff3d6', 900, 'center');
  }
  for (const rock of state.surface.rocks) {
    ctx.beginPath(); ctx.ellipse(rock.x, rock.y, rock.r, rock.r * 0.68, rock.seed, 0, Math.PI * 2);
    const rg2 = ctx.createRadialGradient(rock.x - 6, rock.y - 8, 2, rock.x, rock.y, rock.r);
    rg2.addColorStop(0, `hsl(${planet.hue},30%,52%)`); rg2.addColorStop(1, `hsl(${planet.hue},35%,22%)`);
    ctx.fillStyle = rg2; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
  }
  // Sites: glowing crystals / relic
  for (const site of state.surface.sites) {
    if (site.taken) {
      text(ctx, '✓', site.x, site.y, 22, 'rgba(143,245,210,0.8)', 900, 'center');
      continue;
    }
    const pulse = 1 + Math.sin(anim * 3.4 + site.x) * 0.14;
    ctx.beginPath(); ctx.arc(site.x, site.y, 44 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = site.kind === 'relic' ? 'rgba(255,224,138,0.9)' : 'rgba(87,230,255,0.75)';
    ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -anim * 26; ctx.stroke(); ctx.setLineDash([]);
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.shadowColor = site.kind === 'relic' ? '#ffe08a' : RESOURCE_COLOR[site.kind] || CYAN;
    ctx.shadowBlur = 24;
    for (const [ox, hgt, lean] of [[-17, 48, -0.3], [-6, 70, -0.08], [6, 58, 0.14], [18, 40, 0.34]]) {
      ctx.beginPath();
      ctx.moveTo(ox - 7, 16); ctx.lineTo(ox + lean * hgt, 16 - hgt); ctx.lineTo(ox + 7, 16); ctx.closePath();
      ctx.fillStyle = site.kind === 'relic' ? '#ffe08a' : RESOURCE_COLOR[site.kind] || CYAN;
      ctx.fill();
    }
    ctx.restore();
    pill(ctx, site.kind === 'relic' ? '◈ RELIC SHARD' : `${site.label} +${site.amount}`,
      site.x, site.y + 58, 15, '#ffffff', 'rgba(5,14,30,0.78)');
  }
  drawLanderAndRover(ctx, state, anim);
  pill(ctx, `🪐 ${planet.name.toUpperCase()} SURFACE · ${planet.blurb}`, 508, 142, 17, '#ffffff', 'rgba(5,14,30,0.72)');
}

export function drawLanderAndRover(ctx, state, anim) {
  // Lander
  ctx.save();
  ctx.translate(185, 545);
  ctx.strokeStyle = '#cfe6f5'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 18, 18); ctx.lineTo(side * 52, 58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 66, 60); ctx.lineTo(side * 38, 60); ctx.stroke();
  }
  const body = ctx.createLinearGradient(0, -58, 0, 30);
  body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#7d9db8');
  ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(40, -8); ctx.lineTo(30, 30); ctx.lineTo(-30, 30); ctx.lineTo(-40, -8); ctx.closePath();
  ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = AMBER; ctx.fillRect(-30, 8, 60, 10);
  ctx.beginPath(); ctx.arc(0, -34, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#0d5f86'; ctx.fill(); ctx.strokeStyle = CYAN; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -34, 6, 0, Math.PI * 2); ctx.fillStyle = '#bffbff'; ctx.fill();
  if (Math.sin(anim * 4) > 0) { ctx.beginPath(); ctx.arc(0, -78, 6, 0, Math.PI * 2); ctx.fillStyle = '#ff5d6c'; ctx.fill(); }
  ctx.restore();
  pill(ctx, 'LANDER · F launch', 185, 630, 15, '#bffbff', 'rgba(5,20,36,0.8)');
  // Rover
  const rover = state.rover;
  ctx.save();
  ctx.translate(rover.x, rover.y);
  // Headlamp cone
  const cone = ctx.createRadialGradient(20, 0, 4, 120, 0, 130);
  cone.addColorStop(0, 'rgba(255,240,190,0.35)'); cone.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.save(); ctx.rotate(rover.angle); ctx.fillStyle = cone;
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(150, -52); ctx.lineTo(150, 52); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.rotate(rover.angle);
  for (const [wx, wy] of [[-24, -22], [0, -25], [24, -22], [-24, 22], [0, 25], [24, 22]]) {
    ctx.beginPath(); ctx.arc(wx, wy, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#22303f'; ctx.fill(); ctx.strokeStyle = '#9fc3dd'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(wx, wy, 4, 0, Math.PI * 2); ctx.fillStyle = AMBER; ctx.fill();
  }
  ctx.beginPath(); ctx.roundRect(-34, -20, 68, 40, 10);
  const deck = ctx.createLinearGradient(0, -20, 0, 20);
  deck.addColorStop(0, '#f4fbff'); deck.addColorStop(1, '#6d8fab');
  ctx.fillStyle = deck; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#1d4e89'; ctx.fillRect(-26, -14, 30, 28);
  ctx.strokeStyle = 'rgba(140,220,255,0.8)'; ctx.lineWidth = 1.5;
  for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-26 + i * 10, -14); ctx.lineTo(-26 + i * 10, 14); ctx.stroke(); }
  ctx.strokeStyle = '#d7e7f5'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(30, -6); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(26, -14, 20, 15, 4);
  ctx.fillStyle = '#274b73'; ctx.fill(); ctx.strokeStyle = CYAN; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(36, -6, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#bffbff'; ctx.fill();
  ctx.restore();
  pill(ctx, 'ROVER', rover.x, rover.y - 52, 14, '#ffffff', 'rgba(5,14,30,0.72)');
}

export function drawDockPanel(ctx, state) {
  ctx.fillStyle = 'rgba(3,8,20,0.55)';
  ctx.fillRect(0, 0, VIEW.width - 264, VIEW.height);
  panel(ctx, PANEL.x - 24, 118, PANEL.w + 48, 512, 'rgba(7,20,42,0.96)');
  text(ctx, '⬢ HAVEN SPIRE — DOCK & OUTFITTER', PANEL.x, 152, 24, '#ffffff', 900);
  text(ctx, `Hold: ◆ ${state.resources.alloy} alloy   ⬢ ${state.resources.volatiles} volatiles   ✦ ${state.resources.data} data   ·   cargo ${cargoUsed(state)}/${state.cargoCap}`,
    PANEL.x, 184, 16, '#ffe9bd', 700);
  text(ctx, 'Click a row or press its number. R repairs (alloy) + refuels free. F undocks.', PANEL.x, 210, 14.5, DIM, 600);
  UPGRADES.forEach((up, i) => {
    const ry = PANEL.top + i * PANEL.rowH;
    const afford = state.resources[up.resource] >= up.cost;
    const hover = mouse.x > PANEL.x && mouse.x < PANEL.x + PANEL.w && mouse.y > ry && mouse.y < ry + PANEL.rowH - 8;
    ctx.beginPath(); ctx.roundRect(PANEL.x, ry, PANEL.w, PANEL.rowH - 8, 12);
    ctx.fillStyle = hover ? 'rgba(87,230,255,0.20)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(79,227,193,0.7)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.8; ctx.stroke();
    pill(ctx, up.key, PANEL.x + 34, ry + 28, 16, '#062033', afford ? '#4fe3c1' : '#7d93a8');
    text(ctx, `${up.name}  Lv ${state.upgrades[up.id]}`, PANEL.x + 72, ry + 20, 19, '#ffffff', 800);
    text(ctx, up.text, PANEL.x + 72, ry + 43, 14, DIM, 600);
    text(ctx, `${RESOURCE_ICON[up.resource]} ${up.cost} ${up.resource}`, PANEL.x + PANEL.w - 18, ry + 28, 18,
      afford ? RESOURCE_COLOR[up.resource] : '#ff8b96', 900, 'right');
  });
  const by = PANEL.top + UPGRADES.length * PANEL.rowH + 8;
  text(ctx, `⛽ Fuel ${Math.ceil(state.fuel)}/${state.fuelMax}    🛡 Hull ${Math.ceil(state.hull)}/${state.hullMax}    🪐 Charted ${chartedCount(state)}/${GOAL.planets}    ◈ Relics ${state.relics}/${GOAL.relics}`,
    PANEL.x, by + 16, 16.5, INK, 700);
}

export function drawStarChart(ctx, state, anim) {
  ctx.fillStyle = 'rgba(3,8,20,0.78)';
  ctx.fillRect(0, 0, VIEW.width - 264, VIEW.height);
  panel(ctx, 54, 96, 908, 520, 'rgba(6,16,38,0.97)');
  text(ctx, '✦ STAR CHART — THE AURELIA DRIFT', 82, 130, 25, '#ffffff', 900);
  text(ctx, 'C closes · ◈ relic signal · ✓ charted · ring = scanned orbit', 82, 160, 15, DIM, 600);
  const mx = 82; const my = 182; const mw = 852; const mh = 392;
  const sx = (wx) => mx + (wx / WORLD.width) * mw;
  const sy = (wy) => my + (wy / WORLD.height) * mh;
  ctx.strokeStyle = 'rgba(120,180,255,0.16)';
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(mx + (mw / 6) * i, my); ctx.lineTo(mx + (mw / 6) * i, my + mh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, my + (mh / 4) * i); ctx.lineTo(mx + mw, my + (mh / 4) * i); ctx.stroke();
  }
  for (const p of state.planets) {
    ctx.beginPath(); ctx.moveTo(sx(state.station.x), sy(state.station.y)); ctx.lineTo(sx(p.x), sy(p.y));
    ctx.strokeStyle = p.scanned ? 'rgba(79,227,193,0.55)' : 'rgba(255,180,84,0.28)';
    ctx.setLineDash(p.scanned ? [] : [6, 7]); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const storm of state.storms) {
    ctx.beginPath(); ctx.arc(sx(storm.x), sy(storm.y), (storm.r / WORLD.width) * mw, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,90,60,0.10)'; ctx.fill();
    text(ctx, '⚠ storm', sx(storm.x), sy(storm.y), 13, '#ffb08a', 800, 'center');
  }
  for (const p of state.planets) {
    const px = sx(p.x); const py = sy(p.y);
    const g = ctx.createRadialGradient(px - 8, py - 8, 2, px, py, 30);
    g.addColorStop(0, `hsl(${p.hue},90%,74%)`); g.addColorStop(1, `hsl(${p.hue},80%,30%)`);
    ctx.beginPath(); ctx.arc(px, py, 27, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = p.scanned ? '#8ff5d2' : '#ffd28a'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, `${p.scanned ? '✓ ' : ''}${p.name}${p.relic && !p.relicTaken ? ' ◈' : ''}`, px, py + 44, 15.5, '#ffffff', 800, 'center');
    text(ctx, `${RESOURCE_ICON[p.resource]} ${p.resource} · hazard ${p.hazard}`, px, py + 63, 12.5, DIM, 700, 'center');
  }
  ctx.fillStyle = '#bffbff';
  ctx.fillRect(sx(state.station.x) - 8, sy(state.station.y) - 8, 16, 16);
  text(ctx, 'Haven Spire', sx(state.station.x), sy(state.station.y) + 30, 14.5, '#bffbff', 800, 'center');
  ctx.save();
  ctx.translate(sx(state.ship.x), sy(state.ship.y)); ctx.rotate(state.ship.angle);
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -8); ctx.lineTo(-10, 8); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
  text(ctx, `Charted ${chartedCount(state)}/${GOAL.planets} · Relics ${state.relics}/${GOAL.relics} · Fuel ${Math.ceil(state.fuel)} · Hull ${Math.ceil(state.hull)}`,
    82, 592, 16.5, '#ffe9bd', 800);
  void anim;
}

export function drawOverlay(ctx, state, anim) {
  if (state.mode === 'title') {
    ctx.fillStyle = 'rgba(3,8,22,0.42)';
    ctx.fillRect(0, 0, VIEW.width - 264, VIEW.height);
    text(ctx, 'AURELIA DRIFT', 508, 196, 76, '#ffffff', 900, 'center');
    text(ctx, 'Chart nine worlds. Recover three relics. Come home.', 508, 248, 23, '#ffe9bd', 700, 'center');
    panel(ctx, 208, 288, 600, 196, 'rgba(7,20,42,0.9)');
    const lines = [
      '🪐  Fly WASD / click a course · Shift boost · Space brake',
      '✦  Hold E near a world to scan it, F to land the rover',
      '◆  Haul alloy, volatiles and survey data back to Haven Spire',
      '⬢  Dock (F) to refuel, repair and buy five upgrades',
      '⚠  Asteroids, solar storms and gravity all bite',
    ];
    lines.forEach((line, i) => text(ctx, line, 244, 326 + i * 34, 17.5, INK, 650));
    const pulse = 0.75 + Math.sin(anim * 3) * 0.25;
    ctx.globalAlpha = pulse;
    pill(ctx, '▶  CLICK OR PRESS ENTER TO LAUNCH', 508, 540, 21, '#062033', '#4fe3c1');
    ctx.globalAlpha = 1;
  }
  if (state.mode === 'won' || state.mode === 'lost') {
    ctx.fillStyle = 'rgba(3,8,22,0.62)';
    ctx.fillRect(0, 0, VIEW.width - 264, VIEW.height);
    panel(ctx, 208, 190, 600, 300, 'rgba(7,20,42,0.95)');
    text(ctx, state.mode === 'won' ? '★ EXPEDITION COMPLETE' : '✕ EXPEDITION LOST', 508, 252, 40,
      state.mode === 'won' ? '#ffe08a' : '#ff8b96', 900, 'center');
    text(ctx, state.endText || '', 508, 306, 18, INK, 650, 'center');
    text(ctx, `🪐 Charted ${chartedCount(state)}/${GOAL.planets}   ◈ Relics ${state.relics}/${GOAL.relics}   ◆ ${state.resources.alloy}  ⬢ ${state.resources.volatiles}  ✦ ${state.resources.data}`,
      508, 356, 19, '#ffe9bd', 800, 'center');
    text(ctx, `Sols flown ${state.sol} · Hull ${Math.max(0, Math.ceil(state.hull))} · Fuel ${Math.ceil(state.fuel)}`,
      508, 392, 16, DIM, 700, 'center');
    pill(ctx, 'R — NEW EXPEDITION', 508, 448, 19, '#062033', '#4fe3c1');
  }
  if (state.showHelp) {
    panel(ctx, 208, 150, 600, 400, 'rgba(7,20,42,0.97)');
    text(ctx, 'HOW TO EXPLORE', 508, 190, 28, '#ffffff', 900, 'center');
    const lines = [
      'WASD / arrows — thrust (drift is real; brake with Space)',
      'Mouse click — set a course the ship flies itself',
      'Shift — boost (fast, thirsty)      E hold — scan a world',
      'F — land on a charted world / dock / launch the rover',
      'On the surface: WASD drives, glowing sites are loot,',
      'hazard pools melt armour, lander launches you home.',
      'C — star chart    P — pause    M — mute',
      'Win: chart all 9 worlds, recover 3 relics, dock at Haven.',
      'Lose: hull reaches zero, or the tanks run dry adrift.',
    ];
    lines.forEach((line, i) => text(ctx, line, 252, 238 + i * 34, 16.5, INK, 600));
  }
}

export function drawGame(ctx, state, anim) {
  const cam = cameraFor(state);
  if (state.mode === 'surface') {
    drawSurface(ctx, state, anim);
  } else {
    drawNebulaAndStars(ctx, cam, anim);
    ctx.save();
    if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    // Charted routes from Haven Spire
    for (const p of state.planets) {
      if (!p.scanned) continue;
      ctx.beginPath(); ctx.moveTo(state.station.x, state.station.y); ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = 'rgba(79,227,193,0.20)'; ctx.lineWidth = 3; ctx.setLineDash([4, 18]); ctx.stroke(); ctx.setLineDash([]);
    }
    drawAsteroidsPodsStorms(ctx, state, anim);
    for (const p of state.planets) drawPlanet(ctx, p, anim);
    drawStation(ctx, state.station, anim);
    if (state.waypoint) {
      ctx.beginPath(); ctx.moveTo(state.ship.x, state.ship.y); ctx.lineTo(state.waypoint.x, state.waypoint.y);
      ctx.strokeStyle = 'rgba(87,230,255,0.75)'; ctx.lineWidth = 3; ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = -anim * 40; ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(state.waypoint.x, state.waypoint.y, 26 + Math.sin(anim * 4) * 5, 0, Math.PI * 2);
      ctx.strokeStyle = CYAN; ctx.lineWidth = 4; ctx.stroke();
      text(ctx, '◎ COURSE', state.waypoint.x, state.waypoint.y - 48, 22, CYAN, 900, 'center');
    }
    if (state.scanTarget && state.mode === 'space') {
      const p = state.scanTarget;
      ctx.beginPath(); ctx.moveTo(state.ship.x, state.ship.y); ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = 'rgba(199,146,255,0.8)'; ctx.lineWidth = 4; ctx.setLineDash([6, 14]);
      ctx.lineDashOffset = -anim * 60; ctx.stroke(); ctx.setLineDash([]);
      pill(ctx, `SCANNING ${Math.round(p.scanProgress * 100)}%`, (state.ship.x + p.x) / 2, (state.ship.y + p.y) / 2 - 34, 22, '#efe2ff', 'rgba(40,16,70,0.85)');
    }
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, particle.life));
      ctx.fillStyle = particle.color;
      ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (state.mode !== 'docked') drawShip(ctx, state.ship, anim);
    ctx.restore();
    // Edge arrows to unscanned worlds just off-screen
    for (const p of state.planets) {
      if (p.scanned || state.showChart || state.mode === 'docked' || state.mode === 'title') continue;
      const sx = (p.x - cam.x) * cam.zoom;
      const sy = (p.y - cam.y) * cam.zoom;
      if (sx > 30 && sx < 986 && sy > 130 && sy < 630) continue;
      const ex = Math.max(64, Math.min(928, sx));
      const ey = Math.max(150, Math.min(596, sy));
      const ang = Math.atan2(sy - ey, sx - ex);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -10); ctx.lineTo(-10, 10); ctx.closePath();
      ctx.fillStyle = `hsl(${p.hue},90%,68%)`; ctx.fill(); ctx.restore();
      text(ctx, p.name, ex, ey + 24, 12.5, DIM, 800, 'center');
    }
  }
  if (state.mode === 'surface') {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, particle.life));
      ctx.fillStyle = particle.color;
      ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  drawHud(ctx, state);
  drawDiscoveryLog(ctx, state);
  if (state.mode === 'docked') drawDockPanel(ctx, state);
  if (state.showChart) drawStarChart(ctx, state, anim);
  drawOverlay(ctx, state, anim);
}
