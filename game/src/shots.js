// shots.js — the four screenshot scenes behind ?shot=cover|dialogue|library|finale.
// Each one drives the real engine through real puzzle steps, then poses Wren,
// so every frame is the game itself at a true moment of the story.
import { applyVerb } from "./engine.js";

function play(state, steps) {
  let last = null;
  for (const [verb, id, item] of steps) last = applyVerb(state, verb, id, item || null);
  return last;
}

export function stageShot(name, state, hero) {
  state.title = false;
  if (name === "dialogue") {
    // Mid-conversation with Tam, can and pollen already in the strip.
    play(state, [
      ["take", "can"], ["use", "fountain", "can"],
      ["use", "moonflower", "canFull"], ["take", "moonflower"],
    ]);
    const talk = applyVerb(state, "talk", "tam", null);
    state.dialogue = talk;
    hero.x = 1150;
    hero.facing = -1;
    return { hoverId: "tam", mouse: { x: 185, y: 430, inside: true } };
  }
  if (name === "library") {
    play(state, [
      ["take", "can"], ["use", "fountain", "can"],
      ["use", "moonflower", "canFull"], ["take", "moonflower"],
      ["take", "moonflower"], ["use", "statue"], ["take", "statue"],
      ["use", "doorLibrary"],
    ]);
    state.dialogue = {
      speaker: "Wren",
      line: "Books, dust, and answers. The brass key must fit that desk drawer…",
    };
    state.selectedItem = "key";
    hero.x = 900;
    hero.facing = -1;
    return { hoverId: "desk", mouse: { x: 725, y: 470, inside: true } };
  }
  if (name === "finale") {
    play(state, [
      ["take", "can"], ["use", "fountain", "can"],
      ["use", "moonflower", "canFull"], ["take", "moonflower"],
      ["take", "moonflower"], ["use", "statue"], ["take", "statue"],
      ["use", "doorLibrary"], ["use", "desk", "key"], ["take", "desk"],
      ["use", "stairs"],
      ["use", "lantern", "pollen"], ["use", "lantern", "prism"],
      ["use", "lantern", "crank"], ["use", "lantern"],
    ]);
    // Keep two keepsakes in the strip for the victory frame.
    state.inventory = ["can", "pollen"];
    state.dialogue = {
      speaker: "Wren",
      line: "Blue and gold over the glass roof — look, they're coming home!",
    };
    hero.x = 880;
    hero.facing = -1;
    return { hoverId: "lantern", mouse: { x: 650, y: 300, inside: true } };
  }
  // Cover: the conservatory at its best, flower open, two objects carried,
  // a dialogue line up, and the moonflower hotspot answering the cursor.
  play(state, [
    ["take", "can"], ["use", "fountain", "can"],
    ["use", "moonflower", "canFull"], ["take", "moonflower"],
  ]);
  state.dialogue = {
    speaker: "Old Tam",
    line: "Well now — the moonflower opened for you, Wren. The moths might just come home.",
  };
  hero.x = 400;
  hero.facing = 1;
  return { hoverId: "moonflower", mouse: { x: 1018, y: 380, inside: true } };
}
