// character.js — Wren and Old Tam, drawn by silhouette first: a teal coat and
// red scarf for the keeper's apprentice, a hat, beard and apron for Tam.
// Walking swings legs and arms; standing breathes; talking bobs the head.

function limb(ctx, x, y, len, angle, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(angle) * len, y + Math.cos(angle) * len);
  ctx.stroke();
  return [x + Math.sin(angle) * len, y + Math.cos(angle) * len];
}

export function drawWren(ctx, x, floorY, facing, walkPhase, moving, t, talking) {
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 5 : Math.sin(t * 1.8) * 1.6;
  const hipY = floorY - 86 - bob;
  const shoulderY = hipY - 62;
  const headY = shoulderY - 34 + (talking ? Math.sin(t * 9) * 2 : 0);
  // Ground shadow.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, floorY + 6, 44, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and boots.
  const swing = moving ? Math.sin(walkPhase) * 0.62 : 0.07;
  for (const side of [-1, 1]) {
    const [fx, fy] = limb(ctx, x + side * 11, hipY, 82, swing * side * facing, 15, "#33415e");
    ctx.fillStyle = "#4a3220";
    ctx.beginPath();
    ctx.ellipse(fx + facing * 7, Math.min(fy, floorY) - 2, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Teal coat with a flared skirt and brass buttons.
  ctx.fillStyle = "#177e7a";
  ctx.beginPath();
  ctx.moveTo(x - 27, shoulderY);
  ctx.quadraticCurveTo(x, shoulderY - 14, x + 27, shoulderY);
  ctx.lineTo(x + 36, hipY + 34);
  ctx.quadraticCurveTo(x, hipY + 48, x - 36, hipY + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#0f5f5c";
  ctx.beginPath();
  ctx.moveTo(x, shoulderY - 8);
  ctx.lineTo(x + 27, shoulderY);
  ctx.lineTo(x + 36, hipY + 34);
  ctx.quadraticCurveTo(x + 16, hipY + 42, x, hipY + 42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e8b64c";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + facing * 5, shoulderY + 20 + i * 24, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Arms swing against the legs.
  for (const side of [-1, 1]) {
    const armSwing = moving ? Math.sin(walkPhase) * 0.5 * -side : side * 0.14;
    const [hx, hy] = limb(ctx, x + side * 25, shoulderY + 8, 62, armSwing * facing + side * 0.18, 13, "#12665f");
    ctx.fillStyle = "#f0c39a";
    ctx.beginPath();
    ctx.arc(hx, hy, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head, hair bun, face in three-quarter view.
  ctx.fillStyle = "#f0c39a";
  ctx.beginPath();
  ctx.arc(x, headY, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4a2c1a";
  ctx.beginPath();
  ctx.arc(x - facing * 4, headY - 8, 26, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - facing * 24, headY - 24, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2c1c0e";
  ctx.beginPath();
  ctx.arc(x + facing * 13, headY + 1, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b06a4a";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (talking) ctx.arc(x + facing * 15, headY + 13, 4.5, 0, Math.PI * 2);
  else ctx.arc(x + facing * 12, headY + 10, 6, 0.25, Math.PI * 0.75);
  ctx.stroke();
  ctx.fillStyle = "rgba(240,130,110,0.55)";
  ctx.beginPath();
  ctx.arc(x + facing * 19, headY + 9, 6, 0, Math.PI * 2);
  ctx.fill();
  // Red scarf, tail fluttering behind.
  ctx.fillStyle = "#c63d4a";
  ctx.beginPath();
  ctx.ellipse(x, shoulderY - 4, 27, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  const flutter = Math.sin(t * 5) * 5 + (moving ? 8 : 0);
  ctx.moveTo(x - facing * 16, shoulderY);
  ctx.quadraticCurveTo(x - facing * (40 + flutter), shoulderY + 26, x - facing * (30 + flutter), shoulderY + 58);
  ctx.quadraticCurveTo(x - facing * 12, shoulderY + 34, x - facing * 4, shoulderY + 8);
  ctx.closePath();
  ctx.fill();
  // The little hand-lantern Wren always carries, warm against the night.
  const lx = x + facing * 44;
  const ly = hipY + 6 + Math.sin(t * 2.4) * 3;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 74);
  glow.addColorStop(0, "rgba(255,205,100,0.55)");
  glow.addColorStop(1, "rgba(255,205,100,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 74, ly - 74, 148, 148);
  ctx.strokeStyle = "#8a6a3c";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x + facing * 30, shoulderY + 52);
  ctx.lineTo(lx, ly - 24);
  ctx.stroke();
  ctx.fillStyle = "#ffd76e";
  ctx.beginPath();
  ctx.roundRect(lx - 11, ly - 17, 22, 32, 6);
  ctx.fill();
  ctx.strokeStyle = "#6d4a2c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(lx - 11, ly - 17, 22, 32, 6);
  ctx.stroke();
}

export function drawTam(ctx, x, floorY, t, talking, happy) {
  const breathe = Math.sin(t * 1.4) * 1.8;
  const hipY = floorY - 80 + breathe * 0.4;
  const shoulderY = hipY - 58 + breathe;
  const headY = shoulderY - 32 + (talking ? Math.sin(t * 8) * 2.2 : 0);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, floorY + 6, 46, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    const [fx] = limb(ctx, x + side * 13, hipY, 78, side * 0.08, 17, "#5a4632");
    ctx.fillStyle = "#33241a";
    ctx.beginPath();
    ctx.ellipse(fx + 8, floorY - 2, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Brown coat and green gardener's apron with pockets.
  ctx.fillStyle = "#6d4a2c";
  ctx.beginPath();
  ctx.moveTo(x - 32, shoulderY);
  ctx.quadraticCurveTo(x, shoulderY - 16, x + 32, shoulderY);
  ctx.lineTo(x + 38, hipY + 38);
  ctx.quadraticCurveTo(x, hipY + 50, x - 38, hipY + 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3f6b3a";
  ctx.beginPath();
  ctx.moveTo(x - 22, shoulderY + 16);
  ctx.lineTo(x + 24, shoulderY + 16);
  ctx.lineTo(x + 30, hipY + 40);
  ctx.quadraticCurveTo(x, hipY + 50, x - 28, hipY + 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#2c4c28";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - 18, hipY + 2, 20, 24, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x + 6, hipY + 2, 20, 24, 4);
  ctx.stroke();
  // Arms: one on his hip, one holding a trowel — or raised in delight.
  const [hx1, hy1] = limb(ctx, x - 30, shoulderY + 8, 60, -0.55, 15, "#5a3d24");
  ctx.fillStyle = "#e0aa7e";
  ctx.beginPath(); ctx.arc(hx1, hy1, 8.5, 0, Math.PI * 2); ctx.fill();
  if (happy) {
    const [hx2, hy2] = limb(ctx, x + 30, shoulderY + 8, 62, 2.5, 15, "#5a3d24");
    ctx.beginPath(); ctx.arc(hx2, hy2, 8.5, 0, Math.PI * 2); ctx.fill();
  } else {
    const [hx2, hy2] = limb(ctx, x + 30, shoulderY + 8, 60, 0.34, 15, "#5a3d24");
    ctx.beginPath(); ctx.arc(hx2, hy2, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#9fb2bd";
    ctx.beginPath();
    ctx.moveTo(hx2 + 4, hy2 + 4);
    ctx.lineTo(hx2 + 30, hy2 + 30);
    ctx.lineTo(hx2 + 12, hy2 + 36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8a5a2b";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(hx2, hy2);
    ctx.lineTo(hx2 + 10, hy2 + 12);
    ctx.stroke();
  }
  // Head, white beard, kind eyes, wide-brim hat with a moth pin.
  ctx.fillStyle = "#e0aa7e";
  ctx.beginPath();
  ctx.arc(x, headY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8e2d4";
  ctx.beginPath();
  ctx.moveTo(x - 22, headY + 6);
  ctx.quadraticCurveTo(x, headY + 74, x + 22, headY + 6);
  ctx.quadraticCurveTo(x, headY + 26, x - 22, headY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2c1c0e";
  for (const dx of [4, 18]) {
    ctx.beginPath();
    ctx.arc(x + dx - 6, headY - 2, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#e8e2d4";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const dx of [-2, 12]) {
    ctx.beginPath();
    ctx.moveTo(x + dx - 6, headY - 11);
    ctx.lineTo(x + dx + 1, headY - 13);
    ctx.stroke();
  }
  if (talking) {
    ctx.fillStyle = "#7a3b2e";
    ctx.beginPath();
    ctx.ellipse(x + 6, headY + 17, 5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#7a5c34";
  ctx.beginPath();
  ctx.ellipse(x, headY - 20, 46, 11, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 25, headY - 52, 50, 36, 12);
  ctx.fill();
  ctx.fillStyle = "#c63d4a";
  ctx.fillRect(x - 25, headY - 26, 50, 9);
  ctx.fillStyle = "#ffd76e";
  ctx.beginPath();
  ctx.ellipse(x + 30, headY - 22, 9, 5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(x + 38, headY - 22, 9, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();
}
