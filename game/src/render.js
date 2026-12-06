// render.js — everything the player reads: the top bar with the objective,
// hotspot glints and labels, the verb buttons, the inventory strip with its
// drawn objects, dialogue, and the title / help / ending screens.
import { H, SCENE_BOTTOM, SCENE_TOP, W, paintRoom, paintWateringCan } from "./art.js";
import { drawTam, drawWren } from "./character.js";
import { VERBS, hotspotsFor, objectiveFor } from "./engine.js";
import { ENDING, ITEMS, ROOMS } from "./story.js";

export const STRIP_Y = SCENE_BOTTOM;
export const VERB_RECTS = VERBS.map((verb, i) => ({
  verb: verb.id, x: 18 + i * 104, y: STRIP_Y + 16, w: 94, h: 44,
}));
export const SLOT = { x: 452, y: STRIP_Y + 10, w: 88, h: 88, gap: 10, count: 8 };

export function slotRect(index) {
  return { x: SLOT.x + index * (SLOT.w + SLOT.gap), y: SLOT.y, w: SLOT.w, h: SLOT.h };
}

function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function text(ctx, value, x, y, size, colour, align = "left", weight = "600") {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function wrap(ctx, value, maxWidth) {
  const words = value.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

export function drawItemIcon(ctx, item, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (item === "can" || item === "canFull") {
    paintWateringCan(ctx, 6, 22);
    if (item === "canFull") {
      ctx.fillStyle = "#a8e2ea";
      ctx.beginPath();
      ctx.ellipse(6, -14, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item === "key") {
    ctx.strokeStyle = "#e8b64c";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(-18, -14, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(30, 30);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(18, 20); ctx.lineTo(32, 10);
    ctx.moveTo(27, 28); ctx.lineTo(40, 19);
    ctx.stroke();
    ctx.fillStyle = "#fff0b0";
    ctx.beginPath();
    ctx.ellipse(-18, -16, 8, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(-10, -16, 8, 4, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === "prism") {
    const g = ctx.createLinearGradient(0, -36, 0, 34);
    g.addColorStop(0, "#bfe9ff");
    g.addColorStop(1, "#1c6fb8");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -38); ctx.lineTo(34, 32); ctx.lineTo(-34, 32);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.moveTo(0, -38); ctx.lineTo(13, 32); ctx.lineTo(-5, 32);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#dff4ff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -38); ctx.lineTo(34, 32); ctx.lineTo(-34, 32);
    ctx.closePath(); ctx.stroke();
  } else if (item === "pollen") {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
    glow.addColorStop(0, "rgba(255,225,130,0.95)");
    glow.addColorStop(1, "rgba(255,225,130,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-44, -44, 88, 88);
    ctx.fillStyle = "#6d4a2c";
    ctx.beginPath();
    ctx.roundRect(-20, 2, 40, 32, 8);
    ctx.fill();
    ctx.fillStyle = "#ffd76e";
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff3b0";
    for (const [dx, dy] of [[-14, -8], [0, -14], [14, -8], [-7, -3], [8, -4]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item === "crank") {
    ctx.strokeStyle = "#9fb2bd";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-32, -22); ctx.lineTo(8, -22); ctx.lineTo(8, 18); ctx.lineTo(34, 18);
    ctx.stroke();
    ctx.fillStyle = "#5a6a75";
    ctx.beginPath();
    ctx.arc(-34, -22, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8a5a2b";
    ctx.beginPath();
    ctx.roundRect(24, 6, 22, 24, 9);
    ctx.fill();
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = "#0d1428";
  ctx.fillRect(0, 0, W, SCENE_TOP);
  ctx.fillStyle = "#e8b64c";
  ctx.fillRect(0, SCENE_TOP - 3, W, 3);
  text(ctx, "✦ The Mothlight Conservatory", 22, 27, 24, "#ffe9b8", "left", "700");
  text(ctx, ROOMS[state.room].name, 640, 27, 21, "#bfe3ea", "center");
  text(ctx, `Objective: ${objectiveFor(state)}`, 1258, 27, 19, "#ffd76e", "right");
}

function drawHotspots(ctx, state, hover, t) {
  for (const spot of hotspotsFor(state)) {
    const isHover = hover && hover.id === spot.id;
    // A gentle glint says "this answers back" without shouting.
    const gx = spot.x + spot.w - 14;
    const gy = spot.y + 16;
    const pulse = 0.55 + 0.45 * Math.sin(t * 2.6 + spot.x);
    ctx.save();
    ctx.globalAlpha = isHover ? 1 : 0.5 + pulse * 0.35;
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    const r = isHover ? 11 : 8;
    ctx.moveTo(gx, gy - r);
    ctx.quadraticCurveTo(gx, gy, gx + r, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy + r);
    ctx.quadraticCurveTo(gx, gy, gx - r, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy - r);
    ctx.fill();
    ctx.restore();
    if (isHover) {
      ctx.strokeStyle = "rgba(255,215,110,0.95)";
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 7]);
      ctx.lineDashOffset = -t * 26;
      ctx.beginPath();
      ctx.roundRect(spot.x, spot.y, spot.w, spot.h, 18);
      ctx.stroke();
      ctx.setLineDash([]);
      const verb = VERBS.find((v) => v.id === state.verb).label;
      const itemName = state.selectedItem ? `${ITEMS[state.selectedItem].name} → ` : "";
      const label = `${itemName}${verb}: ${spot.label}`;
      ctx.font = "700 21px Georgia, serif";
      const w = ctx.measureText(label).width + 34;
      const lx = Math.min(Math.max(spot.x + spot.w / 2 - w / 2, 10), W - w - 10);
      const ly = Math.max(SCENE_TOP + 10, spot.y - 48);
      panel(ctx, lx, ly, w, 40, "rgba(13,20,40,0.92)", "#e8b64c");
      text(ctx, label, lx + w / 2, ly + 21, 21, "#ffe9b8", "center", "700");
    }
  }
}

function drawStrip(ctx, state, hoverVerb, hoverSlot) {
  ctx.fillStyle = "#0d1428";
  ctx.fillRect(0, STRIP_Y, W, H - STRIP_Y);
  ctx.fillStyle = "#e8b64c";
  ctx.fillRect(0, STRIP_Y, W, 3);
  text(ctx, "Verbs  (keys 1–4)", 20, STRIP_Y + 82, 15, "#8fa8c8");
  for (const rect of VERB_RECTS) {
    const active = state.verb === rect.verb;
    panel(ctx, rect.x, rect.y, rect.w, rect.h,
      active ? "#c63d4a" : hoverVerb === rect.verb ? "#24365e" : "#182544",
      active ? "#ffd76e" : "#3a4f7d");
    const verb = VERBS.find((v) => v.id === rect.verb);
    text(ctx, verb.label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 21,
      active ? "#ffffff" : "#d8e6f5", "center", "700");
  }
  for (let i = 0; i < SLOT.count; i++) {
    const rect = slotRect(i);
    const item = state.inventory[i];
    const selected = item && state.selectedItem === item;
    panel(ctx, rect.x, rect.y, rect.w, rect.h,
      selected ? "#3d2c10" : hoverSlot === i && item ? "#24365e" : "#141f3a",
      selected ? "#ffd76e" : "#3a4f7d");
    if (item) {
      drawItemIcon(ctx, item, rect.x + rect.w / 2 + 6, rect.y + 38, 0.78);
      text(ctx, ITEMS[item].name, rect.x + rect.w / 2, rect.y + 75, 12.5, "#ffe9b8", "center", "700");
    }
  }
}

export function choiceRects(dialogue) {
  if (!dialogue || !dialogue.choices) return [];
  return dialogue.choices.map((choice, i) => ({
    choice, x: 250, y: 408 + i * 46, w: 780, h: 40,
  }));
}

function drawDialogue(ctx, state, hoverChoice) {
  const d = state.dialogue;
  if (!d) return;
  const choices = choiceRects(d);
  const boxY = choices.length ? 300 : 486;
  panel(ctx, 190, boxY, 900, choices.length ? 100 : 112,
    "rgba(10,16,34,0.94)", d.speaker === "Old Tam" ? "#7ac74f" : "#57c8c0");
  // Portrait medallion.
  ctx.fillStyle = d.speaker === "Old Tam" ? "#3f6b3a" : "#177e7a";
  ctx.beginPath();
  ctx.arc(252, boxY + 52, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffd76e";
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, d.speaker === "Old Tam" ? "T" : "W", 252, boxY + 54, 36, "#ffffff", "center", "700");
  text(ctx, d.speaker, 306, boxY + 26, 21, "#ffd76e", "left", "700");
  ctx.font = "600 23px Georgia, serif";
  const lines = wrap(ctx, d.line, 740);
  lines.slice(0, 3).forEach((line, i) => {
    text(ctx, line, 306, boxY + 58 + i * 27, 23, "#f4ecd8");
  });
  if (!choices.length) {
    text(ctx, "click to continue ▸", 1064, boxY + 92, 15, "#8fa8c8", "right");
  }
  for (let i = 0; i < choices.length; i++) {
    const rect = choices[i];
    panel(ctx, rect.x, rect.y, rect.w, rect.h,
      hoverChoice === i ? "#c63d4a" : "rgba(24,37,68,0.95)",
      hoverChoice === i ? "#ffd76e" : "#3a4f7d");
    text(ctx, `${i + 1}.  ${rect.choice.text}`, rect.x + 22, rect.y + 21, 21, "#ffffff", "left", "600");
  }
}

function drawTitle(ctx, state, t) {
  paintRoom(ctx, "conservatory", state, t);
  drawTam(ctx, 185, 585, t, false, false);
  drawWren(ctx, 430, 585, 1, 0, false, t, false);
  ctx.fillStyle = "rgba(6,10,24,0.45)";
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  panel(ctx, 290, 118, 700, 330, "rgba(10,16,34,0.92)", "#e8b64c");
  text(ctx, "The Mothlight", 640, 178, 62, "#ffe9b8", "center", "700");
  text(ctx, "Conservatory", 640, 240, 62, "#ffe9b8", "center", "700");
  text(ctx, "A point and click adventure in three rooms", 640, 292, 23, "#bfe3ea", "center");
  ctx.font = "600 21px Georgia, serif";
  const lines = wrap(ctx,
    "Midnight is coming, the Great Lantern is dark, and the moths are waiting. " +
    "Walk, look, talk and combine objects to bring them home.", 600);
  lines.forEach((line, i) => text(ctx, line, 640, 332 + i * 28, 21, "#f4ecd8", "center"));
  panel(ctx, 490, 452, 300, 62, "#c63d4a", "#ffd76e");
  text(ctx, "▶  Begin the night", 640, 484, 27, "#ffffff", "center", "700");
  text(ctx, "Mouse: click hotspots & objects · Keys 1–4 verbs · Tab + Enter · H help · M mute",
    640, 566, 18, "#d8e6f5", "center");
}

function drawHelp(ctx) {
  ctx.fillStyle = "rgba(6,10,24,0.72)";
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  panel(ctx, 300, 110, 680, 420, "rgba(10,16,34,0.96)", "#e8b64c");
  text(ctx, "How to play", 640, 152, 36, "#ffe9b8", "center", "700");
  const rows = [
    ["Click a hotspot", "Wren walks there and uses the chosen verb"],
    ["Verbs (keys 1–4)", "Look · Talk · Take · Use"],
    ["Inventory", "Click an object, then click where it belongs"],
    ["Right-click", "Look at anything, instantly"],
    ["Tab / Shift+Tab", "Cycle hotspots · Enter interacts"],
    ["Arrow keys / A,D", "Walk Wren yourself"],
    ["H · M · R", "Help · Mute · Restart the night"],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 350, 206 + i * 42, 21, "#ffd76e", "left", "700");
    text(ctx, b, 600, 206 + i * 42, 21, "#f4ecd8");
  });
  text(ctx, "The story: pollen for the flame, blue prism for the colour, crank to raise her.",
    640, 506, 19, "#bfe3ea", "center");
}

function drawEnding(ctx, state) {
  panel(ctx, 300, 128, 680, 300, "rgba(10,16,34,0.90)", "#ffd76e");
  text(ctx, `✦ ${ENDING.title} ✦`, 640, 182, 42, "#ffe9b8", "center", "700");
  ENDING.lines.forEach((line, i) => {
    text(ctx, line, 640, 240 + i * 36, 22, "#f4ecd8", "center");
  });
  text(ctx, `Solved in ${state.moves} moves · Press R to play the night again`,
    640, 382, 20, "#bfe3ea", "center");
}

export function drawCursor(ctx, mouse, state, hover) {
  if (!mouse.inside) return;
  const { x, y } = mouse;
  ctx.save();
  ctx.translate(x, y);
  if (state.selectedItem) {
    ctx.globalAlpha = 0.92;
    drawItemIcon(ctx, state.selectedItem, 26, 30, 0.62);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = hover ? "#ffd76e" : "#ffffff";
  ctx.strokeStyle = "#0d1428";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 30);
  ctx.lineTo(8.5, 22.5);
  ctx.lineTo(13.5, 34);
  ctx.lineTo(19, 31.5);
  ctx.lineTo(14, 20.5);
  ctx.lineTo(24, 20.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function render(ctx, view) {
  const { state, t, hero, hover, mouse, hoverVerb, hoverSlot, hoverChoice } = view;
  ctx.clearRect(0, 0, W, H);
  if (state.title) {
    drawTopBar(ctx, state);
    drawTitle(ctx, state, t);
    drawStrip(ctx, state, hoverVerb, hoverSlot);
    drawCursor(ctx, mouse, state, hover);
    return;
  }
  paintRoom(ctx, state.room, state, t);
  if (state.room === "conservatory") {
    drawTam(ctx, 185, 585, t,
      !!(state.dialogue && state.dialogue.speaker === "Old Tam"),
      !!state.flags.lanternLit);
  }
  drawWren(ctx, hero.x, ROOMS[state.room].walk.floorY, hero.facing,
    hero.phase, hero.moving, t,
    !!(state.dialogue && state.dialogue.speaker === "Wren"));
  drawTopBar(ctx, state);
  drawStrip(ctx, state, hoverVerb, hoverSlot);
  drawDialogue(ctx, state, hoverChoice);
  drawHotspots(ctx, state, hover, t);
  if (state.ended && !state.dialogue) drawEnding(ctx, state);
  if (state.help) drawHelp(ctx);
  drawCursor(ctx, mouse, state, hover);
}
