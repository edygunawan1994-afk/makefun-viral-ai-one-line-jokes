// Board generation: a 6x6 letter garden. Real dictionary words are planted
// along wandering neighbour paths first, so every board is guaranteed to
// contain findable words; the rest is filled with frequency-weighted letters.
import { PLANTABLE } from './words.js';

export const SIZE = 6;
const LETTER_BAG =
  'aaaaaaaaaeeeeeeeeeeeeiiiiiiiioooooooonnnnnnrrrrrrttttttllllssssuuuuddddggg' +
  'bbccmmppffhhvvwwyykjxqz';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function neighbours(index) {
  const r = Math.floor(index / SIZE);
  const c = index % SIZE;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push(nr * SIZE + nc);
    }
  }
  return out;
}

export function areNeighbours(a, b) {
  return neighbours(a).includes(b);
}

function randomLetter(rng) {
  return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
}

// Try to lay one word along a self-avoiding neighbour path.
function plantWord(tiles, word, rng) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const path = [Math.floor(rng() * SIZE * SIZE)];
    while (path.length < word.length) {
      const options = neighbours(path[path.length - 1]).filter((i) => !path.includes(i));
      if (!options.length) break;
      path.push(options[Math.floor(rng() * options.length)]);
    }
    if (path.length === word.length) {
      path.forEach((cell, i) => { tiles[cell] = word[i]; });
      return path;
    }
  }
  return null;
}

export function makeBoard(rng, showcaseWord = null) {
  const tiles = new Array(SIZE * SIZE).fill(null);
  const planted = [];
  if (showcaseWord) {
    const path = plantWord(tiles, showcaseWord, rng);
    if (path) planted.push({ word: showcaseWord, path });
  }
  for (let n = 0; n < 4; n++) {
    const word = PLANTABLE[Math.floor(rng() * PLANTABLE.length)];
    const path = plantWord(tiles, word, rng);
    if (path) planted.push({ word, path });
  }
  for (let i = 0; i < tiles.length; i++) {
    if (!tiles[i]) tiles[i] = randomLetter(rng);
  }
  return { tiles, planted };
}

// Fresh letters for tiles a grown word just vacated, biased to vowels so the
// garden never chokes on consonants.
export function replantLetter(rng) {
  if (rng() < 0.34) return 'aeiou'[Math.floor(rng() * 5)];
  return randomLetter(rng);
}

export function pickGolden(rng, count, avoid = new Set()) {
  const golden = new Set();
  while (golden.size < count) {
    const i = Math.floor(rng() * SIZE * SIZE);
    if (!avoid.has(i)) golden.add(i);
  }
  return golden;
}
