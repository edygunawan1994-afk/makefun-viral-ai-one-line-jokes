// art.js — every background is painted here, in code, layer by layer:
// sky, glass, plants, furniture, light. No image files, no network.

export const W = 1280;
export const H = 720;
export const SCENE_TOP = 54;
export const SCENE_BOTTOM = 612;

// Deterministic scatter so stars, books and leaves sit still between frames.
function rnd(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0);
  ctx.fill();
  ctx.restore();
}

function plant(ctx, x, y, scale, colour, seed) {
  const r = rnd(seed);
  for (let i = 0; i < 9; i++) {
    leaf(ctx, x, y, (46 + r() * 60) * scale, -Math.PI / 2 + (r() - 0.5) * 1.7, colour);
  }
}

function stars(ctx, seed, count, maxY) {
  const r = rnd(seed);
  for (let i = 0; i < count; i++) {
    const x = r() * W;
    const y = SCENE_TOP + r() * maxY;
    const s = 0.8 + r() * 1.9;
    ctx.fillStyle = `rgba(255,246,214,${0.35 + r() * 0.6})`;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function moon(ctx, x, y, radius) {
  const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 3.4);
  glow.addColorStop(0, "rgba(255,240,190,0.55)");
  glow.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius * 3.4, y - radius * 3.4, radius * 6.8, radius * 6.8);
  ellipse(ctx, x, y, radius, radius, "#f7ead0");
  ellipse(ctx, x - radius * 0.32, y - radius * 0.18, radius * 0.16, radius * 0.16, "#e3d2ae");
  ellipse(ctx, x + radius * 0.3, y + radius * 0.34, radius * 0.12, radius * 0.12, "#e3d2ae");
  ellipse(ctx, x + radius * 0.12, y - radius * 0.42, radius * 0.09, radius * 0.09, "#eadbb9");
}

function fireflies(ctx, t, seed, count) {
  const r = rnd(seed);
  for (let i = 0; i < count; i++) {
    const bx = 60 + r() * 1160;
    const by = 180 + r() * 360;
    const x = bx + Math.sin(t * 0.7 + i * 1.7) * 26;
    const y = by + Math.cos(t * 0.9 + i * 2.3) * 16;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i));
    const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
    g.addColorStop(0, `rgba(255,224,130,${a})`);
    g.addColorStop(1, "rgba(255,224,130,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 14, y - 14, 28, 28);
  }
}

// ---------------------------------------------------------------- conservatory
function paintConservatory(ctx, state, t) {
  ctx.fillStyle = grad(ctx, 0, SCENE_TOP, 0, SCENE_BOTTOM, [
    [0, "#16264d"], [0.45, "#1d3a5f"], [0.78, "#27536b"], [1, "#1c3d3a"],
  ]);
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  stars(ctx, 41, 130, 300);
  moon(ctx, 1085, 140, 44);
  // Distant hills through the glass.
  ctx.fillStyle = "#142c44";
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.quadraticCurveTo(240, 330, 520, 415);
  ctx.quadraticCurveTo(820, 495, 1040, 400);
  ctx.quadraticCurveTo(1180, 345, 1280, 405);
  ctx.lineTo(1280, 612); ctx.lineTo(0, 612); ctx.closePath(); ctx.fill();
  // Glass dome ribs.
  ctx.strokeStyle = "rgba(190,225,240,0.34)";
  ctx.lineWidth = 5;
  for (let i = -2; i <= 6; i++) {
    ctx.beginPath();
    ctx.arc(640, 640, 560 + i * 6, Math.PI * (1.08 + i * 0.14), Math.PI * (1.92 - i * 0.02));
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  for (const x of [120, 320, 520, 760, 960, 1160]) {
    ctx.beginPath(); ctx.moveTo(x, SCENE_TOP); ctx.lineTo(x + (640 - x) * 0.12, 500); ctx.stroke();
  }
  ctx.fillStyle = "rgba(170,220,245,0.07)";
  ctx.fillRect(0, SCENE_TOP, W, 330);
  // Stone floor with moonlit tiles.
  ctx.fillStyle = grad(ctx, 0, 500, 0, SCENE_BOTTOM, [[0, "#2c4a4a"], [1, "#17302e"]]);
  ctx.fillRect(0, 500, W, SCENE_BOTTOM - 500);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  for (let x = -200; x < W + 200; x += 130) {
    ctx.beginPath(); ctx.moveTo(x, 500); ctx.lineTo(x + 90, SCENE_BOTTOM); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 552); ctx.lineTo(W, 552); ctx.stroke();

  paintFountain(ctx, t);
  paintMoonflower(ctx, state, t);
  paintStatue(ctx, state);
  paintLibraryDoor(ctx);
  // Layered plants frame the scene.
  plant(ctx, 60, 600, 1.5, "#123c2e", 7);
  plant(ctx, 180, 612, 1.1, "#17503a", 11);
  plant(ctx, 430, 612, 0.9, "#14452f", 13);
  plant(ctx, 850, 612, 1.0, "#17503a", 17);
  plant(ctx, 1230, 605, 1.6, "#0f3527", 19);
  plant(ctx, 40, 470, 1.0, "#1a5a3c", 23);
  plant(ctx, 1252, 455, 1.05, "#1a5a3c", 29);
  if (!state.flags.tookCan) paintWateringCan(ctx, 288, 548);
  fireflies(ctx, t, 97, 16);
}

function paintFountain(ctx, t) {
  // Basin, pedestal and falling water; the sparkle moves with time.
  ellipse(ctx, 640, 566, 205, 34, "#0f2726");
  ctx.fillStyle = "#3d6a68";
  ctx.beginPath();
  ctx.moveTo(452, 505); ctx.lineTo(828, 505); ctx.lineTo(782, 562); ctx.lineTo(498, 562);
  ctx.closePath(); ctx.fill();
  ellipse(ctx, 640, 505, 188, 30, "#69b7c4");
  ellipse(ctx, 640, 500, 168, 24, "#a8e2ea");
  roundRect(ctx, 618, 392, 44, 112, 10, "#4b7d7a");
  ellipse(ctx, 640, 392, 92, 20, "#5d918c");
  ellipse(ctx, 640, 386, 78, 15, "#a8e2ea");
  roundRect(ctx, 630, 316, 20, 66, 8, "#4b7d7a");
  ellipse(ctx, 640, 314, 26, 26, "#7fb5ad");
  ctx.strokeStyle = "rgba(205,242,250,0.85)";
  ctx.lineWidth = 3;
  for (const dx of [-58, -30, 0, 30, 58]) {
    ctx.beginPath();
    ctx.moveTo(640 + dx * 0.35, 330);
    ctx.quadraticCurveTo(640 + dx * 1.5, 405, 640 + dx * 2.1, 492);
    ctx.stroke();
  }
  const r = rnd(53);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 0; i < 26; i++) {
    const x = 505 + r() * 270;
    const y = 488 + Math.sin(t * 3 + i * 2.1) * 4 + r() * 14;
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
}

function paintMoonflower(ctx, state, t) {
  // Planter, curling vine, and a flower that opens once watered.
  roundRect(ctx, 918, 512, 190, 72, 12, "#6d4a35");
  roundRect(ctx, 906, 496, 214, 28, 10, "#86604a");
  ctx.strokeStyle = "#2e7a4c";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(1012, 505);
  ctx.quadraticCurveTo(950, 430, 1006, 372);
  ctx.quadraticCurveTo(1045, 332, 1018, 300);
  ctx.stroke();
  plant(ctx, 960, 512, 0.85, "#1e6a42", 31);
  plant(ctx, 1075, 512, 0.8, "#175c38", 37);
  const open = state.flags.flowerOpen;
  const cx = 1018, cy = 292;
  if (open) {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 120);
    g.addColorStop(0, "rgba(255,236,170,0.75)");
    g.addColorStop(1, "rgba(255,236,170,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 120, cy - 120, 240, 240);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.sin(t * 0.8) * 0.04;
      leaf(ctx, cx, cy, 74, a, i % 2 ? "#f3e9ff" : "#d9c8ff");
    }
    ellipse(ctx, cx, cy, 24, 24, "#ffd76e");
    ellipse(ctx, cx, cy, 12, 12, "#fff3b0");
  } else {
    for (let i = -2; i <= 2; i++) {
      leaf(ctx, cx, cy + 34, 66, -Math.PI / 2 + i * 0.24, i % 2 ? "#8f7fc9" : "#a893dd");
    }
    ellipse(ctx, cx, cy + 30, 17, 24, "#6f5cab");
  }
}

function paintStatue(ctx, state) {
  // Stone moth on a plinth; the crank hides in its folded wings.
  roundRect(ctx, 1108, 430, 92, 140, 8, "#54626e");
  roundRect(ctx, 1096, 414, 116, 24, 6, "#687887");
  ellipse(ctx, 1154, 330, 30, 78, "#7c8b98");
  ellipse(ctx, 1154, 252, 24, 24, "#8b9aa7");
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#66788a";
    ctx.beginPath();
    ctx.moveTo(1154, 300);
    ctx.quadraticCurveTo(1154 + side * 92, 238, 1154 + side * 66, 372);
    ctx.quadraticCurveTo(1154 + side * 30, 420, 1154, 392);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(240,248,255,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1154 + side * 48, 322, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#8b9aa7";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1154 + side * 10, 234);
    ctx.quadraticCurveTo(1154 + side * 44, 196, 1154 + side * 58, 208);
    ctx.stroke();
  }
  if (state.flags.statueOpen && !state.flags.tookCrank) {
    ctx.strokeStyle = "#d9a441";
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(1136, 392); ctx.lineTo(1178, 392); ctx.lineTo(1178, 420); ctx.stroke();
    ellipse(ctx, 1180, 424, 10, 10, "#8a5a2b");
  }
}

function paintLibraryDoor(ctx) {
  roundRect(ctx, 852, 196, 92, 322, 40, "#4a3220");
  roundRect(ctx, 864, 210, 68, 308, 30, "#6d4a2c");
  ctx.fillStyle = "rgba(255,196,96,0.85)";
  ctx.beginPath(); ctx.roundRect(878, 238, 40, 92, 18); ctx.fill();
  ctx.strokeStyle = "#4a3220"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(898, 238); ctx.lineTo(898, 330); ctx.stroke();
  ellipse(ctx, 922, 386, 7, 7, "#e8b64c");
  roundRect(ctx, 838, 516, 120, 14, 6, "#33424a");
}

export function paintWateringCan(ctx, x, y) {
  ctx.fillStyle = "#3f8f7a";
  ctx.beginPath(); ctx.roundRect(x - 34, y - 34, 68, 52, 10); ctx.fill();
  ctx.strokeStyle = "#2c6b5a"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x - 30, y - 6); ctx.lineTo(x - 72, y - 38); ctx.stroke();
  ellipse(ctx, x - 76, y - 42, 13, 9, "#57b198");
  ctx.beginPath(); ctx.arc(x + 8, y - 40, 26, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(x - 24, y - 28, 12, 40);
}

// --------------------------------------------------------------------- library
function paintLibrary(ctx, state, t) {
  ctx.fillStyle = grad(ctx, 0, SCENE_TOP, 0, SCENE_BOTTOM, [
    [0, "#3a2a1e"], [0.6, "#4c3624"], [1, "#2e2015"],
  ]);
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  // Arched window with night sky, centre back.
  ctx.save();
  ctx.beginPath(); ctx.roundRect(548, 96, 184, 300, 90); ctx.clip();
  ctx.fillStyle = grad(ctx, 0, 96, 0, 396, [[0, "#16264d"], [1, "#27536b"]]);
  ctx.fillRect(548, 96, 184, 300);
  stars(ctx, 61, 40, 220);
  moon(ctx, 676, 160, 30);
  ctx.restore();
  ctx.strokeStyle = "#241708"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.roundRect(548, 96, 184, 300, 90); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(640, 96); ctx.lineTo(640, 396); ctx.stroke();
  // Floorboards and a deep red rug.
  ctx.fillStyle = "#5a3d24";
  ctx.fillRect(0, 500, W, SCENE_BOTTOM - 500);
  ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = 2;
  for (let y = 522; y < SCENE_BOTTOM; y += 24) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ellipse(ctx, 640, 572, 360, 38, "#7a2e35");
  ellipse(ctx, 640, 572, 318, 30, "#93363f");
  ellipse(ctx, 640, 572, 250, 21, "#7a2e35");

  paintShelves(ctx, 96, 128, 408, 384);
  paintDesk(ctx, state);
  paintDisplayCase(ctx, state);
  paintGlobe(ctx);
  paintStairs(ctx, 1148, true);
  // Door back, left edge.
  roundRect(ctx, 26, 214, 62, 306, 26, "#2c1c0e");
  roundRect(ctx, 36, 228, 44, 292, 20, "#4c3624");
  ellipse(ctx, 72, 382, 6, 6, "#e8b64c");
  // Warm lamplight pools.
  for (const [x, y] of [[300, 180], [1030, 200]]) {
    const g = ctx.createRadialGradient(x, y, 10, x, y, 300);
    g.addColorStop(0, "rgba(255,190,90,0.20)");
    g.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 300, y - 300, 600, 600);
  }
  void t;
}

function paintShelves(ctx, x, y, w, h) {
  roundRect(ctx, x - 8, y - 8, w + 16, h + 16, 8, "#241708");
  const colours = ["#a63d40", "#2e6f8e", "#3f7a4c", "#c9973f", "#6b4f9e", "#b56a3c", "#35605a", "#8e3a5c"];
  const r = rnd(71);
  const rows = 4;
  for (let row = 0; row < rows; row++) {
    const shelfY = y + row * (h / rows);
    ctx.fillStyle = "#1d1206";
    ctx.fillRect(x, shelfY, w, h / rows - 12);
    let bx = x + 10;
    while (bx < x + w - 26) {
      const bw = 16 + r() * 20;
      const bh = 58 + r() * 22;
      ctx.fillStyle = colours[Math.floor(r() * colours.length)];
      ctx.fillRect(bx, shelfY + h / rows - 14 - bh, bw, bh);
      ctx.fillStyle = "rgba(255,240,200,0.5)";
      ctx.fillRect(bx + 3, shelfY + h / rows - 14 - bh + 8, bw - 6, 3);
      bx += bw + 3 + r() * 7;
    }
    ctx.fillStyle = "#4c3624";
    ctx.fillRect(x - 4, shelfY + h / rows - 14, w + 8, 12);
  }
}

function paintDesk(ctx, state) {
  roundRect(ctx, 566, 452, 318, 26, 6, "#6d4a2c");
  roundRect(ctx, 584, 478, 282, 96, 6, "#54381f");
  roundRect(ctx, 664, 492, 122, 52, 6, state.flags.drawerOpen ? "#2c1c0e" : "#6d4a2c");
  ctx.strokeStyle = "#2c1c0e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(664, 492, 122, 52, 6); ctx.stroke();
  ellipse(ctx, 725, 518, 8, 8, "#e8b64c");
  if (state.flags.drawerOpen && !state.flags.tookPrism) {
    ctx.fillStyle = "#7fd4ff";
    ctx.beginPath();
    ctx.moveTo(725, 486); ctx.lineTo(748, 520); ctx.lineTo(702, 520); ctx.closePath(); ctx.fill();
  }
  // Open book, ink pot, candle.
  ctx.fillStyle = "#f3e6c8";
  ctx.beginPath();
  ctx.moveTo(640, 452); ctx.quadraticCurveTo(680, 432, 720, 452);
  ctx.quadraticCurveTo(760, 432, 800, 452); ctx.lineTo(800, 462);
  ctx.quadraticCurveTo(760, 444, 720, 462); ctx.quadraticCurveTo(680, 444, 640, 462);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,70,40,0.7)"; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(656, 448 + i * 4); ctx.lineTo(706, 444 + i * 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(736, 444 + i * 4); ctx.lineTo(786, 448 + i * 4); ctx.stroke();
  }
  roundRect(ctx, 596, 428, 22, 24, 4, "#22283a");
  roundRect(ctx, 838, 414, 14, 38, 4, "#f3e6c8");
  ellipse(ctx, 845, 404, 7, 13, "#ffb84d");
  ellipse(ctx, 845, 407, 3.5, 7, "#fff0b0");
}

function paintDisplayCase(ctx, state) {
  roundRect(ctx, 962, 500, 196, 74, 8, "#3a2817");
  roundRect(ctx, 974, 262, 172, 242, 10, "rgba(160,215,235,0.16)");
  ctx.strokeStyle = "#8a6a3c"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(974, 262, 172, 242, 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(974, 382); ctx.lineTo(1146, 382); ctx.stroke();
  // Lenses and prisms on the shelves; the blue one leaves with Wren.
  const gems = [
    [1010, 350, "#ffd76e"], [1060, 350, "#ff9db0"], [1110, 350, "#9fe8b0"],
    [1010, 472, "#c8a8ff"], [1110, 472, "#ffb84d"],
  ];
  for (const [x, y, c] of gems) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x + 24, y); ctx.lineTo(x - 24, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x + 10, y); ctx.lineTo(x - 4, y);
    ctx.closePath(); ctx.fill();
  }
  { // the blue replica stays in the case; the real prism sleeps in the desk
    ctx.fillStyle = "#54b9ff";
    ctx.beginPath(); ctx.moveTo(1060, 428); ctx.lineTo(1090, 472); ctx.lineTo(1030, 472);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath(); ctx.moveTo(1060, 428); ctx.lineTo(1074, 472); ctx.lineTo(1052, 472);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  ctx.beginPath();
  ctx.moveTo(992, 504); ctx.lineTo(1052, 262); ctx.lineTo(1084, 262); ctx.lineTo(1024, 504);
  ctx.closePath(); ctx.fill();
}

function paintGlobe(ctx) {
  ctx.strokeStyle = "#8a6a3c"; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(510, 452); ctx.lineTo(510, 540); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(468, 545); ctx.lineTo(552, 545); ctx.stroke();
  ellipse(ctx, 510, 392, 58, 58, "#274b73");
  const r = rnd(83);
  ctx.fillStyle = "#ffe9a8";
  for (let i = 0; i < 42; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 50;
    ctx.beginPath();
    ctx.arc(510 + Math.cos(a) * d, 392 + Math.sin(a) * d, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#c9973f"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(510, 392, 62, 24, -0.5, 0, Math.PI * 2); ctx.stroke();
}

function paintStairs(ctx, x, up) {
  ctx.fillStyle = "#3a2817";
  for (let i = 0; i < 7; i++) {
    const sx = up ? x + i * 4 : x;
    ctx.fillRect(sx, 520 - i * 48, 118 - i * 4, 16);
  }
  ctx.strokeStyle = "#8a6a3c"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x - 6, 512); ctx.lineTo(x + 96, 196); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 12 + i * 20, 478 - i * 62);
    ctx.lineTo(x + 12 + i * 20, 520 - i * 48);
    ctx.stroke();
  }
}

// --------------------------------------------------------------------- terrace
function paintTerrace(ctx, state, t) {
  ctx.fillStyle = grad(ctx, 0, SCENE_TOP, 0, SCENE_BOTTOM, [
    [0, "#0d1836"], [0.55, "#1a3260"], [1, "#27536b"],
  ]);
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  stars(ctx, 101, 220, 380);
  moon(ctx, 190, 150, 52);
  // Valley rooftops below.
  ctx.fillStyle = "#101f38";
  const r = rnd(103);
  for (let x = -20; x < W; x += 92) {
    const hgt = 90 + r() * 90;
    ctx.fillRect(x, 612 - hgt, 86, hgt);
    ctx.beginPath();
    ctx.moveTo(x - 6, 612 - hgt); ctx.lineTo(x + 43, 612 - hgt - 34); ctx.lineTo(x + 92, 612 - hgt);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,196,96,0.9)";
    for (let i = 0; i < 4; i++) {
      if (r() > 0.45) ctx.fillRect(x + 12 + r() * 56, 612 - hgt + 22 + r() * (hgt - 44), 9, 12);
    }
    ctx.fillStyle = "#101f38";
  }
  // Terrace boards and railing.
  ctx.fillStyle = grad(ctx, 0, 520, 0, SCENE_BOTTOM, [[0, "#4c3a52"], [1, "#2c2236"]]);
  ctx.fillRect(0, 520, W, SCENE_BOTTOM - 520);
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 96) {
    ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x - 30, SCENE_BOTTOM); ctx.stroke();
  }
  ctx.strokeStyle = "#1c1626"; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, 512); ctx.lineTo(W, 512); ctx.stroke();
  ctx.lineWidth = 5;
  for (let x = 24; x < W; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 512); ctx.lineTo(x, 548); ctx.stroke();
  }
  paintGreatLantern(ctx, state, t);
  paintTelescope(ctx);
  paintWeatherVane(ctx, t);
  paintCrates(ctx);
  // Festival string lights.
  ctx.strokeStyle = "rgba(20,16,30,0.8)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 120); ctx.quadraticCurveTo(320, 210, 520, 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(770, 150); ctx.quadraticCurveTo(1020, 215, 1280, 110); ctx.stroke();
  const bulbColours = ["#ffd76e", "#ff9db0", "#8fd8ff", "#b6f0b0"];
  for (let i = 0; i < 22; i++) {
    const side = i < 11 ? 0 : 1;
    const u = (i % 11) / 10;
    const x = side === 0 ? u * 520 : 770 + u * 510;
    const y = (side === 0 ? 120 + Math.sin(u * Math.PI) * 52 - u * -30 : 150 + Math.sin(u * Math.PI) * 48 - u * 40) + 12;
    const c = bulbColours[i % 4];
    const g = ctx.createRadialGradient(x, y, 0, x, y, 20);
    g.addColorStop(0, c); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2 + i * 1.3) ** 2;
    ctx.fillStyle = g;
    ctx.fillRect(x - 20, y - 20, 40, 40);
    ctx.globalAlpha = 1;
    ellipse(ctx, x, y, 5, 7, c);
  }
  if (state.flags.lanternLit) paintMothSwarm(ctx, t);
  fireflies(ctx, t, 107, 8);
}

function paintGreatLantern(ctx, state, t) {
  const cx = 650;
  const raised = state.flags.lanternLit ? 0 : 46;
  const top = 118 + raised;
  // Post, winch and the lantern house itself.
  roundRect(ctx, cx - 14, top + 240, 28, 612 - top - 240, 8, "#2c2236");
  roundRect(ctx, cx - 70, 566, 140, 22, 8, "#1c1626");
  ellipse(ctx, cx + 58, 520, 30, 30, "#3a2c46");
  ctx.strokeStyle = "#c9973f"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx + 58, 520, 30, 0, Math.PI * 2); ctx.stroke();
  if (state.flags.crankFitted) {
    ctx.strokeStyle = "#d9a441"; ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx + 58, 520); ctx.lineTo(cx + 104, 520); ctx.lineTo(cx + 104, 552);
    ctx.stroke();
    ellipse(ctx, cx + 106, 556, 10, 10, "#8a5a2b");
  }
  const lit = state.flags.lanternLit;
  if (lit) {
    const g = ctx.createRadialGradient(cx, top + 130, 20, cx, top + 130, 420);
    g.addColorStop(0, "rgba(140,210,255,0.55)");
    g.addColorStop(0.5, "rgba(255,215,110,0.28)");
    g.addColorStop(1, "rgba(255,215,110,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 420, top - 290, 840, 840);
  }
  // Roof cap and finial moth.
  ctx.fillStyle = "#24304d";
  ctx.beginPath();
  ctx.moveTo(cx - 138, top + 52); ctx.lineTo(cx, top - 44); ctx.lineTo(cx + 138, top + 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c9973f";
  ellipse(ctx, cx, top - 58, 10, 20, "#c9973f");
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 30, top - 62, 30, 13, side * -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glass chamber: dark, pollen-gold, or full blue-and-gold light.
  const chamber = lit ? "#bfe9ff" : state.flags.pollenIn ? "#8a6a35" : "#1c2a44";
  roundRect(ctx, cx - 104, top + 52, 208, 196, 18, chamber);
  if (lit || state.flags.pollenIn) {
    const flicker = lit ? Math.sin(t * 7) * 4 : 0;
    ellipse(ctx, cx, top + 150 + flicker * 0.3, 52, 66, lit ? "#fff3b0" : "#c9973f");
    ellipse(ctx, cx, top + 158, 28, 42, lit ? "#ffffff" : "#e8b64c");
  }
  if (state.flags.prismIn) {
    ctx.fillStyle = lit ? "#54b9ff" : "#2e6f9e";
    ctx.beginPath();
    ctx.moveTo(cx, top + 78); ctx.lineTo(cx + 34, top + 128); ctx.lineTo(cx - 34, top + 128);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "#c9973f"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.roundRect(cx - 104, top + 52, 208, 196, 18); ctx.stroke();
  ctx.lineWidth = 5;
  for (const dx of [-52, 0, 52]) {
    ctx.beginPath(); ctx.moveTo(cx + dx, top + 52); ctx.lineTo(cx + dx, top + 248); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(cx - 104, top + 150); ctx.lineTo(cx + 104, top + 150); ctx.stroke();
  roundRect(ctx, cx - 122, top + 248, 244, 20, 8, "#24304d");
}

function paintTelescope(ctx) {
  ctx.strokeStyle = "#8a6a3c"; ctx.lineWidth = 10;
  for (const dx of [-52, 0, 52]) {
    ctx.beginPath(); ctx.moveTo(252, 452); ctx.lineTo(252 + dx, 566); ctx.stroke();
  }
  ctx.save();
  ctx.translate(252, 420);
  ctx.rotate(-0.62);
  roundRect(ctx, -30, -26, 210, 52, 24, "#b98a44");
  roundRect(ctx, 128, -20, 62, 40, 18, "#8a6a3c");
  roundRect(ctx, -58, -15, 34, 30, 12, "#6d4a2c");
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(-18, -20, 150, 10);
  ctx.restore();
  ellipse(ctx, 252, 452, 20, 20, "#6d4a2c");
}

function paintWeatherVane(ctx, t) {
  roundRect(ctx, 1042, 330, 16, 240, 6, "#2c2236");
  ctx.strokeStyle = "#c9973f"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(966, 330); ctx.lineTo(1134, 330); ctx.stroke();
  const sway = Math.sin(t * 0.9) * 0.06;
  ctx.save();
  ctx.translate(1050, 272);
  ctx.rotate(sway);
  ctx.fillStyle = "#e8b64c";
  ellipse(ctx, 0, 0, 13, 42, "#e8b64c");
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 52, -16, 56, 24, side * -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * 40, 30, 40, 17, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#f3e6c8";
  ctx.font = "bold 26px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("N", 1050, 392);
}

function paintCrates(ctx) {
  for (const [x, y, w, h] of [[348, 500, 150, 84], [386, 428, 118, 76], [492, 516, 96, 68]]) {
    roundRect(ctx, x, y, w, h, 6, "#6d4a2c");
    ctx.strokeStyle = "#4a3220"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.stroke();
  }
  // Paper lanterns peeking from the top crate.
  for (const [x, c] of [[416, "#ff9db0"], [452, "#ffd76e"], [486, "#8fd8ff"]]) {
    ellipse(ctx, x, 424, 24, 19, c);
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, 424, 12, 19, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function paintMothSwarm(ctx, t) {
  // The valley's moths, spiralling home to the blue light.
  for (let i = 0; i < 46; i++) {
    const a = t * (0.25 + (i % 5) * 0.05) + i * 2.4;
    const radius = 130 + (i % 9) * 42 + Math.sin(t + i) * 18;
    const x = 650 + Math.cos(a) * radius;
    const y = 252 + Math.sin(a) * radius * 0.42;
    const flap = Math.abs(Math.sin(t * 14 + i * 1.9));
    ctx.fillStyle = i % 3 ? "rgba(255,240,200,0.92)" : "rgba(170,220,255,0.92)";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + side * 7, y, 9 * (0.35 + flap * 0.65), 5, side * -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ellipse(ctx, x, y, 2.6, 5, "#5a4632");
  }
}

export function paintRoom(ctx, roomId, state, t) {
  if (roomId === "conservatory") paintConservatory(ctx, state, t);
  else if (roomId === "library") paintLibrary(ctx, state, t);
  else paintTerrace(ctx, state, t);
  // Soft vignette so the painted scene reads as one picture.
  const v = ctx.createRadialGradient(640, 330, 320, 640, 330, 860);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(4,6,16,0.42)");
  ctx.fillStyle = v;
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
}
