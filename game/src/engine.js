// engine.js — the rules of the night: verbs, inventory, the puzzle chain,
// and Tam's memory. Pure state in, spoken lines out; drawing lives elsewhere.
import { ITEMS, LOOK_LINES, ROOMS, TAM_TALK } from "./story.js";

export const VERBS = [
  { id: "look", label: "Look", key: "1" },
  { id: "talk", label: "Talk", key: "2" },
  { id: "take", label: "Take", key: "3" },
  { id: "use", label: "Use", key: "4" },
];

export function createState() {
  return {
    room: "conservatory",
    inventory: [],
    flags: {},
    verb: "use",
    selectedItem: null,
    dialogue: null,
    title: true,
    help: false,
    ended: false,
    moves: 0,
    solved: 0,
  };
}

export function hotspotsFor(state) {
  return ROOMS[state.room].hotspots.filter((h) => {
    if (h.id === "can" && state.flags.tookCan) return false;
    return true;
  });
}

export function objectiveFor(state) {
  const f = state.flags;
  if (f.lanternLit) return "The moths are coming home";
  if (f.pollenIn && f.prismIn && f.crankFitted) return "Raise the Great Lantern!";
  if (state.inventory.includes("pollen") && state.inventory.includes("prism") &&
      state.inventory.includes("crank")) return "Carry all three to the roof terrace";
  if (f.flowerOpen && !f.tookPollen) return "Gather the glowing pollen";
  if (f.tookPollen && !f.tookKey) return "Something glinted in the planter…";
  if (state.inventory.includes("key") && !f.drawerOpen) return "Find the lock this brass key fits";
  if (f.drawerOpen && !f.tookPrism) return "Take the blue glass prism";
  return ROOMS[state.room].objective;
}

function say(speaker, line, extra = {}) {
  return { speaker, line, ...extra };
}
function wren(line, extra = {}) {
  return say("Wren", line, extra);
}

function give(state, item) {
  if (!state.inventory.includes(item)) state.inventory.push(item);
}
function remove(state, item) {
  state.inventory = state.inventory.filter((i) => i !== item);
  if (state.selectedItem === item) state.selectedItem = null;
}
function swap(state, from, to) {
  remove(state, from);
  give(state, to);
}

export function lookLine(state, id) {
  if (id === "moonflower" && state.flags.flowerOpen) return LOOK_LINES.moonflowerOpen;
  if (id === "lantern" && state.flags.lanternLit) return LOOK_LINES.lanternLit;
  return LOOK_LINES[id] || "It looks exactly like itself, only more so.";
}

function talkToTam(state) {
  const f = state.flags;
  const branch = f.lanternLit ? TAM_TALK.finale
    : f.tookPrism ? TAM_TALK.afterPrism
    : f.flowerOpen ? TAM_TALK.afterFlower
    : TAM_TALK.intro;
  return say(branch.speaker, branch.line, { choices: branch.choices, sound: "talk" });
}

export function answerChoice(state, choice) {
  state.flags[choice.flag] = true;
  return say("Old Tam", choice.reply, { sound: "talk" });
}

// One verb on one hotspot, optionally with a selected inventory object.
// Returns { speaker, line, choices?, sound?, room? } and mutates state.
export function applyVerb(state, verb, id, item) {
  const f = state.flags;
  state.moves += 1;

  // Doors always travel, whatever the verb (except a plain look).
  const doors = {
    doorLibrary: "library", doorBack: "conservatory",
    stairs: "terrace", stairsDown: "library",
  };
  if (doors[id]) {
    if (verb === "look") return wren(lookLine(state, id));
    state.room = doors[id];
    return wren(
      id === "stairs" ? "Up we go. Mind the third step — it sings."
        : id === "doorLibrary" ? "Books, dust, and answers. In that order, hopefully."
        : id === "stairsDown" ? "Down to the warm smell of paper."
        : "Back among the wet leaves.",
      { room: state.room, sound: "step" });
  }

  if (id === "tam") {
    if (verb === "look") return wren(lookLine(state, id));
    if (verb === "take") return wren("Tam is not takeable. He has made this clear before.");
    if (item) return say("Old Tam", `Put the ${ITEMS[item].name.toLowerCase()} away, Wren. I'm a gardener, not a puzzle.`);
    return talkToTam(state);
  }

  if (verb === "look" && !item) {
    if (id === "shelves") {
      f.readClue = true;
      return wren("“Moths follow blue light the way sailors follow stars.” Underlined twice. In red.");
    }
    if (id === "case") {
      return wren("Lenses, prisms, and a label: “REPLICAS. The real blue prism is in my desk. — Keeper.”");
    }
    if (id === "desk" && f.drawerOpen) {
      return wren(f.tookPrism ? "An empty drawer, smelling of cedar and secrets kept." :
        "Inside: the blue glass prism, exactly where the label promised.");
    }
    if (id === "statue" && f.statueOpen) {
      return wren(f.tookCrank ? "The stone moth rests, wings open, keeping nothing now." :
        "Between its open wings: an iron crank, oiled and ready.");
    }
    return wren(lookLine(state, id));
  }

  switch (id) {
    case "can": {
      if (verb === "take" || verb === "use") {
        f.tookCan = true;
        give(state, "can");
        return wren("Got the watering can. Tam pretends not to notice. He notices.", { sound: "pickup" });
      }
      return wren("I can't talk to a watering can. Again.");
    }
    case "fountain": {
      if (item === "can" || (verb === "use" && state.inventory.includes("can"))) {
        swap(state, "can", "canFull");
        state.solved += 1;
        return wren("Filled at the fountain. The water sparkles all the way up the spout.", { sound: "splash" });
      }
      if (item === "canFull") return wren("It's already full. Any fuller and it's a hat.");
      if (verb === "take") return wren("The fountain stays. It's load-bearing, probably.");
      return wren("Cold, clear, and faintly humming. Fountain water, the good stuff.");
    }
    case "moonflower": {
      if (!f.flowerOpen) {
        if (item === "canFull" || (verb === "use" && state.inventory.includes("canFull"))) {
          swap(state, "canFull", "can");
          f.flowerOpen = true;
          state.solved += 1;
          return wren("The moonflower opens like a slow firework. Pollen glows gold in its heart!", { sound: "bloom" });
        }
        if (item === "can") return wren("An empty can won't wake it. Fountain water might.");
        return wren("Shut tight, dreaming. It wants fountain water, Tam says.");
      }
      if (!f.tookPollen) {
        f.tookPollen = true;
        give(state, "pollen");
        state.solved += 1;
        return wren("Gathered the glowing pollen. It hums in B-flat against my palm.", { sound: "pickup" });
      }
      if (!f.tookKey) {
        f.tookKey = true;
        give(state, "key");
        state.solved += 1;
        return wren("Wait — a brass key buried in the planter soil! A moth is stamped on its bow.", { sound: "pickup" });
      }
      return wren("The moonflower nods in the fountain breeze, pleased with itself.");
    }
    case "statue": {
      if (!f.statueOpen) {
        if (verb === "use" || verb === "take") {
          f.statueOpen = true;
          return wren("I press the moth's folded wings… they swing open. Something iron glints inside!", { sound: "unlock" });
        }
        return wren("Stone wings, folded like a secret. Secrets usually open.");
      }
      if (!f.tookCrank) {
        f.tookCrank = true;
        give(state, "crank");
        state.solved += 1;
        return wren("Took the iron crank. Heavy, oiled, and exactly winch-shaped.", { sound: "pickup" });
      }
      return wren("The statue keeps its own counsel now.");
    }
    case "desk": {
      if (!f.drawerOpen) {
        if (item === "key" || (verb === "use" && state.inventory.includes("key"))) {
          f.drawerOpen = true;
          remove(state, "key");
          state.solved += 1;
          return wren("The brass key turns with a moth-soft click. Inside the drawer: blue glass!", { sound: "unlock" });
        }
        return wren("Locked. One drawer, one keyhole, zero mercy. I need its key.");
      }
      if (!f.tookPrism) {
        f.tookPrism = true;
        give(state, "prism");
        state.solved += 1;
        return wren("Took the blue glass prism. Lamplight bends moth-blue through it.", { sound: "pickup" });
      }
      return wren("Cedar, dust, and a paperclip shaped like a question mark.");
    }
    case "case": {
      return wren("Replicas, every one. The keeper's label says the real prism sleeps in the desk.");
    }
    case "shelves": {
      f.readClue = true;
      return wren("“Moths follow blue light.” And a recipe for plum jam. Both underlined.");
    }
    case "globe": {
      return wren("I spin the star globe. The paper moth rides over the north, brave as anything.");
    }
    case "lantern": {
      if (f.lanternLit) return wren("Blue and gold, and the sky is full of wings. We did it.", { sound: "finale" });
      if (item === "pollen" || (verb === "use" && state.inventory.includes("pollen") && !f.pollenIn)) {
        remove(state, "pollen");
        f.pollenIn = true;
        state.solved += 1;
        return wren("Pollen into the flame cup. It catches with a soft, golden sigh.", { sound: "bloom" });
      }
      if (item === "prism" || (verb === "use" && state.inventory.includes("prism") && f.pollenIn && !f.prismIn)) {
        remove(state, "prism");
        f.prismIn = true;
        state.solved += 1;
        return wren("The blue prism clicks into its cradle. The light turns moth-blue.", { sound: "unlock" });
      }
      if (item === "crank" || (verb === "use" && state.inventory.includes("crank") && f.prismIn && !f.crankFitted)) {
        remove(state, "crank");
        f.crankFitted = true;
        state.solved += 1;
        return wren("The crank fits the winch exactly. One good turn will raise her.", { sound: "unlock" });
      }
      if (f.pollenIn && f.prismIn && f.crankFitted) {
        f.lanternLit = true;
        state.ended = true;
        state.solved += 1;
        return wren("Turn… turn… UP she goes — blue and gold over the glass roof!", { sound: "finale", ending: true });
      }
      const missing = [
        f.pollenIn ? null : "glowing pollen for the flame",
        f.prismIn ? null : "the blue prism for the colour",
        f.crankFitted ? null : "the iron crank to raise her",
      ].filter(Boolean);
      return wren(`The Great Lantern still needs ${missing.join(", ")}.`);
    }
    case "telescope": {
      return wren("Through the telescope: rooftops, chimneys, and one very smug cat.");
    }
    case "weather": {
      return wren("The vane moth swings, considers, and points home. Good moth.");
    }
    case "crates": {
      return wren("Paper lanterns, string, spare socks. The festival is ready. Are we?");
    }
    default:
      break;
  }

  if (item) {
    return wren(`The ${ITEMS[item].name.toLowerCase()} doesn't belong there. Story logic, Wren.`);
  }
  if (verb === "take") return wren("That stays where it lives.");
  if (verb === "talk") return wren("It declines to comment.");
  return wren("Nothing happens, beautifully.");
}

export function examineItem(item) {
  return wren(`${ITEMS[item].name}. ${ITEMS[item].hint}`);
}
