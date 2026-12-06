// main.js — input and the heartbeat: mouse and keyboard, Wren walking to
// hotspots before she acts, dialogue flow, and the render loop.
import { chime, startAudio, toggleMute } from "./audio.js";
import {
  VERBS, answerChoice, applyVerb, createState, examineItem, hotspotsFor,
} from "./engine.js";
import { H, SCENE_BOTTOM, SCENE_TOP, W } from "./art.js";
import { VERB_RECTS, choiceRects, render, slotRect } from "./render.js";
import { ROOMS } from "./story.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");

let state = createState();
const hero = { x: 430, facing: 1, phase: 0, moving: false, targetX: null, pending: null };
const mouse = { x: 640, y: 360, inside: false };
let hover = null;
let hoverVerb = null;
let hoverSlot = -1;
let hoverChoice = -1;
let tabIndex = -1;
const keys = new Set();
const startTime = performance.now();

const params = new URLSearchParams(location.search);
const shotName = params.get("shot");
let shotHoverId = null;
if (shotName) {
  const staged = stageShot(shotName, state, hero);
  shotHoverId = staged.hoverId;
  mouse.x = staged.mouse.x;
  mouse.y = staged.mouse.y;
  mouse.inside = true;
}

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
  canvas.style.left = `${Math.round((innerWidth - W * scale) / 2)}px`;
  canvas.style.top = `${Math.round((innerHeight - H * scale) / 2)}px`;
  canvas.style.position = "fixed";
}
addEventListener("resize", resize);
resize();

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w &&
    point.y >= rect.y && point.y <= rect.y + rect.h;
}

function hotspotAt(point) {
  // Smallest hotspot wins, so the can beats the fountain behind it.
  const hits = hotspotsFor(state).filter((h) => inside(point, h));
  hits.sort((a, b) => a.w * a.h - b.w * b.h);
  return hits[0] || null;
}

function speak(result) {
  if (!result) return;
  state.dialogue = result;
  status.textContent = `${result.speaker}: ${result.line}`;
  if (result.sound) chime(result.sound === "step" ? "talk" : result.sound);
  if (result.room) {
    const walk = ROOMS[state.room].walk;
    hero.x = Math.min(Math.max(hero.x, walk.minX + 60), walk.maxX - 60);
    if (state.room === "library") hero.x = 220;
    if (state.room === "terrace") hero.x = 260;
    if (state.room === "conservatory") hero.x = 760;
    tabIndex = -1;
  }
}

function actOn(spot, verb, item) {
  // Walk first, act on arrival — pacing that answers at once, never teleports.
  hero.targetX = spot.walkTo;
  hero.pending = { spotId: spot.id, verb, item };
  hero.facing = spot.walkTo >= hero.x ? 1 : -1;
}

function arrive() {
  if (!hero.pending) return;
  const { spotId, verb, item } = hero.pending;
  hero.pending = null;
  hero.targetX = null;
  const spot = hotspotsFor(state).find((h) => h.id === spotId);
  if (spot) hero.facing = spot.x + spot.w / 2 >= hero.x ? 1 : -1;
  speak(applyVerb(state, verb, spotId, item));
}

function onClick(event) {
  startAudio();
  const point = toGame(event);
  if (state.title) {
    if (inside(point, { x: 490, y: 452, w: 300, h: 62 })) {
      state.title = false;
      speak({
        speaker: "Wren",
        line: "Midnight festival, dark Lantern, no moths. Right. Where do I start, Tam?",
      });
      chime("bloom");
    }
    return;
  }
  if (state.help) {
    state.help = false;
    return;
  }
  if (state.dialogue) {
    const choices = choiceRects(state.dialogue);
    const picked = choices.findIndex((rect) => inside(point, rect));
    if (picked >= 0) {
      speak(answerChoice(state, choices[picked].choice));
    } else if (!choices.length) {
      state.dialogue = null;
    }
    return;
  }
  const verbRect = VERB_RECTS.find((rect) => inside(point, rect));
  if (verbRect) {
    state.verb = verbRect.verb;
    chime("talk");
    return;
  }
  for (let i = 0; i < state.inventory.length; i++) {
    if (inside(point, slotRect(i))) {
      const item = state.inventory[i];
      if (state.selectedItem === item) {
        state.selectedItem = null;
        speak(examineItem(item));
      } else {
        state.selectedItem = item;
        state.verb = "use";
        chime("pickup");
      }
      return;
    }
  }
  if (point.y > SCENE_TOP && point.y < SCENE_BOTTOM) {
    const spot = hotspotAt(point);
    if (spot) {
      const verb = event.button === 2 ? "look" : state.verb;
      const item = event.button === 2 ? null : state.selectedItem;
      actOn(spot, verb, item);
    } else {
      const walk = ROOMS[state.room].walk;
      hero.targetX = Math.min(Math.max(point.x, walk.minX), walk.maxX);
      hero.pending = null;
      hero.facing = hero.targetX >= hero.x ? 1 : -1;
    }
  }
}

canvas.addEventListener("mousedown", onClick);
canvas.addEventListener("contextmenu", (event) => event.preventDefault());
canvas.addEventListener("mousemove", (event) => {
  const point = toGame(event);
  mouse.x = point.x;
  mouse.y = point.y;
  mouse.inside = true;
});
canvas.addEventListener("mouseleave", () => { mouse.inside = false; });

addEventListener("keydown", (event) => {
  startAudio();
  const key = event.key.toLowerCase();
  keys.add(key);
  if (state.title && (key === "enter" || key === " ")) {
    state.title = false;
    return;
  }
  if (key === "h") state.help = !state.help;
  if (key === "m") toggleMute();
  if (key === "r" && !state.title) {
    state = createState();
    state.title = false;
    hero.x = 430;
    hero.pending = null;
    hero.targetX = null;
    speak({ speaker: "Wren", line: "A new night. Same moths. Let's do it properly this time." });
    return;
  }
  if (state.dialogue && state.dialogue.choices) {
    const n = Number(key) - 1;
    if (n >= 0 && n < state.dialogue.choices.length) {
      speak(answerChoice(state, state.dialogue.choices[n]));
    }
    return;
  }
  if (state.dialogue && (key === "enter" || key === " ")) {
    state.dialogue = null;
    return;
  }
  const verb = VERBS.find((v) => v.key === key);
  if (verb) state.verb = verb.id;
  if (key === "tab") {
    event.preventDefault();
    const spots = hotspotsFor(state);
    tabIndex = (tabIndex + (event.shiftKey ? -1 : 1) + spots.length) % spots.length;
    const spot = spots[tabIndex];
    mouse.x = spot.x + spot.w / 2;
    mouse.y = spot.y + spot.h / 2;
    mouse.inside = true;
    status.textContent = spot.label;
  }
  if (key === "enter" && tabIndex >= 0) {
    const spot = hotspotsFor(state)[tabIndex];
    if (spot) actOn(spot, state.verb, state.selectedItem);
  }
  if (key === "escape") {
    state.selectedItem = null;
    state.help = false;
  }
});
addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

function update(dt) {
  if (state.title || state.dialogue || state.help) {
    hero.moving = false;
    return;
  }
  const walk = ROOMS[state.room].walk;
  let dx = 0;
  if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
  if (keys.has("arrowright") || keys.has("d")) dx += 1;
  if (dx !== 0) {
    hero.pending = null;
    hero.targetX = null;
    hero.x = Math.min(Math.max(hero.x + dx * 300 * dt, walk.minX), walk.maxX);
    hero.facing = dx;
    hero.moving = true;
    hero.phase += dt * 11;
    return;
  }
  if (hero.targetX !== null) {
    const delta = hero.targetX - hero.x;
    if (Math.abs(delta) < 6) {
      hero.x = hero.targetX;
      hero.moving = false;
      arrive();
    } else {
      hero.x += Math.sign(delta) * Math.min(Math.abs(delta), 340 * dt);
      hero.facing = Math.sign(delta);
      hero.moving = true;
      hero.phase += dt * 11;
    }
  } else {
    hero.moving = false;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(dt);
  const point = { x: mouse.x, y: mouse.y };
  hover = shotName
    ? hotspotsFor(state).find((h) => h.id === shotHoverId) || null
    : state.title || state.dialogue ? null : hotspotAt(point);
  hoverVerb = (VERB_RECTS.find((rect) => inside(point, rect)) || {}).verb || null;
  hoverSlot = state.inventory.findIndex((_, i) => inside(point, slotRect(i)));
  hoverChoice = choiceRects(state.dialogue).findIndex((rect) => inside(point, rect));
  const scale = canvas.width / W;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  render(ctx, {
    state,
    t: shotName ? 2.4 : (now - startTime) / 1000,
    hero,
    hover,
    mouse,
    hoverVerb,
    hoverSlot,
    hoverChoice,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
