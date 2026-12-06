// story.js — the whole tale in data: three rooms, their hotspots, the objects
// Wren can carry, and every line Old Tam remembers saying. The engine reads
// this; nothing here draws or moves.

export const ITEMS = {
  can:    { name: "Watering can",      hint: "Empty, and thirsty-looking." },
  canFull:{ name: "Can of fountain water", hint: "Cold, clear, faintly sparkling." },
  key:    { name: "Brass key",         hint: "Warm from the planter soil. A moth is stamped on its bow." },
  prism:  { name: "Blue glass prism",  hint: "It bends lamplight into a deep moth-blue." },
  pollen: { name: "Glowing pollen",    hint: "Moonflower pollen. It hums, very softly, in B-flat." },
  crank:  { name: "Iron crank",        hint: "Heavy. Square socket, well-oiled teeth." },
};

export const ROOMS = {
  conservatory: {
    name: "The Conservatory",
    objective: "Relight the Great Lantern before midnight",
    walk: { minX: 90, maxX: 1190, floorY: 585 },
    hotspots: [
      { id: "fountain", label: "Stone fountain", x: 470, y: 300, w: 340, h: 270, walkTo: 640 },
      { id: "moonflower", label: "Moonflower", x: 905, y: 330, w: 250, h: 240, walkTo: 985 },
      { id: "can", label: "Watering can", x: 235, y: 505, w: 110, h: 80, walkTo: 300 },
      { id: "tam", label: "Old Tam, gardener", x: 120, y: 330, w: 130, h: 250, walkTo: 300 },
      { id: "statue", label: "Stone moth statue", x: 1085, y: 215, w: 130, h: 190, walkTo: 1060 },
      { id: "doorLibrary", label: "Door to the library", x: 845, y: 180, w: 105, h: 330, walkTo: 900 },
    ],
  },
  library: {
    name: "The Keeper's Library",
    objective: "Find what the moths follow",
    walk: { minX: 90, maxX: 1190, floorY: 585 },
    hotspots: [
      { id: "shelves", label: "Tall bookshelves", x: 90, y: 130, w: 430, h: 380, walkTo: 300 },
      { id: "desk", label: "Keeper's desk", x: 560, y: 380, w: 330, h: 200, walkTo: 720 },
      { id: "case", label: "Glass display case", x: 950, y: 240, w: 220, h: 300, walkTo: 1030 },
      { id: "globe", label: "Star globe", x: 455, y: 330, w: 110, h: 190, walkTo: 520 },
      { id: "doorBack", label: "Door to the conservatory", x: 30, y: 200, w: 80, h: 340, walkTo: 140 },
      { id: "stairs", label: "Stairs to the roof terrace", x: 1140, y: 170, w: 120, h: 370, walkTo: 1130 },
    ],
  },
  terrace: {
    name: "The Roof Terrace",
    objective: "Wake the Great Lantern",
    walk: { minX: 90, maxX: 1190, floorY: 590 },
    hotspots: [
      { id: "lantern", label: "The Great Lantern", x: 520, y: 90, w: 260, h: 430, walkTo: 650 },
      { id: "telescope", label: "Brass telescope", x: 130, y: 300, w: 230, h: 240, walkTo: 280 },
      { id: "weather", label: "Weather vane moth", x: 960, y: 150, w: 180, h: 300, walkTo: 1010 },
      { id: "crates", label: "Festival crates", x: 330, y: 450, w: 180, h: 130, walkTo: 430 },
      { id: "stairsDown", label: "Stairs down to the library", x: 30, y: 230, w: 90, h: 330, walkTo: 150 },
    ],
  },
};

// Lines Wren says when looking at things. Tam's memory flags change some.
export const LOOK_LINES = {
  fountain: "The fountain runs all night. The water sparkles like it remembers stars.",
  moonflower: "A moonflower, shut tight. Tam says it only opens for fountain water.",
  moonflowerOpen: "It opened! The petals glow, and the pollen hums in B-flat.",
  can: "Tam's watering can. He won't mind. Probably. He might mind a little.",
  tam: "Old Tam. Forty years a gardener, zero years impressed by me.",
  statue: "A stone moth the size of a dog. Its wings are folded like a secret.",
  doorLibrary: "The library. Keeper's books, keeper's desk, keeper's dust.",
  shelves: "Botany, astronomy, and one shelf labelled simply: MOTH. (EMERGENCIES).",
  desk: "The keeper's desk. One drawer, one lock, one very smug keyhole.",
  case: "Behind glass: lenses, prisms, and a label in the keeper's hand.",
  globe: "A star globe. Someone has pinned a tiny paper moth over the north.",
  doorBack: "Back to the smell of wet leaves and fountain water.",
  stairs: "Up to the roof, where the Great Lantern waits, dark as a held breath.",
  lantern: "The Great Lantern. Tonight it should call every moth in the valley home.",
  lanternLit: "It burns blue and gold, and the sky is full of wings.",
  telescope: "Pointed at nothing in particular. Or at everything, politely.",
  weather: "The vane moth points wherever the wind is going. Tonight: home.",
  crates: "Festival crates: paper lanterns, string, and somebody's spare socks.",
  stairsDown: "Down to the library, warm and book-smelling.",
};

// Tam's conversation. `when` picks the branch from what Wren has done;
// the engine walks `choices` and Tam answers with memory intact.
export const TAM_TALK = {
  intro: {
    speaker: "Old Tam",
    line: "Wren. Midnight's coming and the Lantern's still dark. The moths won't wait, you know.",
    choices: [
      { text: "Why won't the moths come?", reply: "No blue light, no moths. The Lantern's prism is locked away, and its pollen never got picked.", flag: "askedWhy" },
      { text: "What does the Lantern need?", reply: "Three things: glowing pollen for the flame, the blue prism for the colour, and the iron crank to raise her. In that order, mind.", flag: "askedNeeds" },
      { text: "I'll fix it. Watch me.", reply: "I've watched you fix things before. The fountain still leans. Go on, then — prove me wrong.", flag: "boasted" },
    ],
  },
  afterFlower: {
    speaker: "Old Tam",
    line: "Well now. The moonflower opened for you. It never opens for me — says my hands smell of compost.",
    choices: [
      { text: "It gave me glowing pollen.", reply: "Then you're a third of the way there. Prism's in the library case, crank's wherever the keeper hid it.", flag: "toldPollen" },
      { text: "Anything else I should know?", reply: "The desk drawer sticks. If you find a brass key, be gentle with it. And with the drawer.", flag: "askedMore" },
    ],
  },
  afterPrism: {
    speaker: "Old Tam",
    line: "That's the blue prism, right enough. The moths can see that colour from the next valley.",
    choices: [
      { text: "Nearly there, Tam.", reply: "Nearly isn't lit, Wren. Pollen, prism, crank — then raise her high.", flag: "nearly" },
    ],
  },
  finale: {
    speaker: "Old Tam",
    line: "Look at them come. Forty years, and it still stops my heart. You did that, Wren.",
    choices: [
      { text: "We did that, Tam.", reply: "Hmph. ...We did, at that. Happy festival, keeper.", flag: "weDid" },
    ],
  },
};

export const ENDING = {
  title: "The Moths Come Home",
  lines: [
    "The Great Lantern rises, blue and gold, over the glass roof.",
    "From every dark lane of the valley, the moths come home.",
    "Old Tam pretends he has something in his eye. It is not pollen.",
  ],
};
