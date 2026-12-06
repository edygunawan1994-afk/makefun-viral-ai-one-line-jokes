// Bloomword rules: grow words from neighbouring tiles before the light runs
// out. Growing a word replants its tiles; words holding the seed letter
// plant the quest; three plantings bloom a flower and level the garden up.
import { SIZE, areNeighbours, makeBoard, makeRng, neighbours, pickGolden, replantLetter } from './board.js';
import { DICTIONARY, PREFIXES, isWord } from './words.js';

export const ROUND_SECONDS = 90;
const BASE_POINTS = { 3: 30, 4: 60, 5: 110, 6: 180, 7: 280, 8: 400 };
const SEED_LETTERS = 'aeiorstlnmpbcdfg';

export function pointsFor(length) {
  return BASE_POINTS[Math.min(length, 8)] + Math.max(0, length - 8) * 120;
}

export function newGame(seed, showcaseWord = null) {
  const rng = makeRng(seed);
  const { tiles, planted } = makeBoard(rng, showcaseWord);
  const state = {
    rng, tiles, planted,
    golden: pickGolden(rng, 3),
    picked: [], found: [], foundSet: new Set(),
    score: 0, combo: 1, lastGrowAt: -Infinity, elapsed: 0,
    timeLeft: ROUND_SECONDS, level: 1, flowers: 0,
    seedLetter: 'o', seedPlanted: 0,
    bestWord: '', hintsUsed: 0, shuffles: 0,
    over: false, paused: false, started: false,
    feedback: '', feedbackBad: false, hintPath: [],
    blooming: new Set(), fresh: new Set(),
  };
  chooseSeedLetter(state);
  return state;
}

function chooseSeedLetter(state) {
  // Prefer a seed letter actually present on the board at least twice.
  for (let tries = 0; tries < 30; tries++) {
    const letter = SEED_LETTERS[Math.floor(state.rng() * SEED_LETTERS.length)];
    if (state.tiles.filter((t) => t === letter).length >= 2) {
      state.seedLetter = letter;
      return;
    }
  }
  state.seedLetter = state.tiles[Math.floor(state.rng() * state.tiles.length)];
}

export function currentWord(state) {
  return state.picked.map((i) => state.tiles[i]).join('');
}

export function pickTile(state, index) {
  if (state.over || state.paused) return 'ignored';
  state.started = true;
  state.hintPath = [];
  const at = state.picked.indexOf(index);
  if (at === state.picked.length - 1 && state.picked.length > 0) return 'submit';
  if (at >= 0) {
    state.picked = state.picked.slice(0, at + 1); // click back along the stem
    return 'trimmed';
  }
  if (state.picked.length && !areNeighbours(state.picked[state.picked.length - 1], index)) {
    state.picked = [index]; // start a fresh stem
    return 'restarted';
  }
  state.picked.push(index);
  return 'picked';
}

export function undoPick(state) {
  state.picked.pop();
}

// Grow the picked word. Returns a result describing what happened so the
// renderer and sounds can react; invalid words explain themselves.
export function growWord(state) {
  const word = currentWord(state);
  const fail = (message) => {
    state.feedback = message;
    state.feedbackBad = true;
    return { ok: false, word, message };
  };
  if (word.length < 3) return fail('Too short — grow at least 3 letters.');
  if (state.foundSet.has(word)) return fail(`“${word.toUpperCase()}” already grew in this garden.`);
  if (!isWord(word)) return fail(`“${word.toUpperCase()}” is not in the garden dictionary.`);

  const usedGolden = state.picked.some((i) => state.golden.has(i));
  const hasSeed = word.includes(state.seedLetter);
  state.combo = state.elapsed - state.lastGrowAt <= 6 ? Math.min(3, state.combo + 1) : 1;
  state.lastGrowAt = state.elapsed;
  let points = pointsFor(word.length) * state.combo;
  if (usedGolden) points *= 2;
  if (hasSeed) points += 25;
  state.score += points;
  const timeBonus = word.length >= 6 ? 4 : word.length === 5 ? 2 : 0;
  state.timeLeft += timeBonus;
  state.found.push({ word, points, seed: hasSeed });
  state.foundSet.add(word);
  if (word.length > state.bestWord.length) state.bestWord = word;

  let flowered = false;
  if (hasSeed) {
    state.seedPlanted++;
    if (state.seedPlanted >= 3) {
      flowered = true;
      state.flowers++;
      state.level++;
      state.seedPlanted = 0;
      state.timeLeft += 10;
      chooseSeedLetter(state);
    }
  }

  // The grown tiles bloom and are replanted with fresh letters.
  state.blooming = new Set(state.picked);
  state.fresh = new Set(state.picked);
  for (const i of state.picked) state.tiles[i] = replantLetter(state.rng);
  state.golden = pickGolden(state.rng, 2 + Math.min(3, state.level));
  state.picked = [];
  state.hintPath = [];

  const bits = [`<span class="points">+${points}</span> ${word.toUpperCase()} bloomed!`];
  if (usedGolden) bits.push('Golden tile ×2');
  if (state.combo > 1) bits.push(`combo ×${state.combo}`);
  if (timeBonus) bits.push(`+${timeBonus}s`);
  if (flowered) bits.push('🌸 Flower bloomed — level up, +10s!');
  else if (hasSeed) bits.push(`seed planted ${state.seedPlanted}/3`);
  state.feedback = bits.join(' · ');
  state.feedbackBad = false;
  return { ok: true, word, points, flowered, hasSeed, usedGolden };
}

// Depth-first search for a findable word, preferring long ones and words
// holding the seed letter. Used by the Hint button.
export function findHint(state) {
  let best = null;
  const consider = (path, word) => {
    if (word.length < 4 || state.foundSet.has(word)) return;
    const value = word.length * 2 + (word.includes(state.seedLetter) ? 3 : 0);
    if (!best || value > best.value) best = { path: [...path], word, value };
  };
  const walk = (path, word) => {
    if (word.length >= 3 && DICTIONARY.has(word)) consider(path, word);
    if (word.length >= 8) return;
    for (const next of neighbours(path[path.length - 1])) {
      if (path.includes(next)) continue;
      const grown = word + state.tiles[next];
      if (PREFIXES.has(grown)) walk([...path, next], grown);
    }
  };
  for (let i = 0; i < SIZE * SIZE; i++) walk([i], state.tiles[i]);
  return best;
}

export function useHint(state) {
  const hint = findHint(state);
  if (!hint) {
    state.feedback = 'No word hiding here — try a shuffle.';
    state.feedbackBad = true;
    return null;
  }
  state.score = Math.max(0, state.score - 40);
  state.hintsUsed++;
  state.hintPath = hint.path;
  state.picked = [];
  state.feedback = `Hint: a ${hint.word.length}-letter word glows in green${hint.word.includes(state.seedLetter) ? ' — and it holds the seed!' : ''}.`;
  state.feedbackBad = false;
  return hint;
}

export function shuffleBoard(state) {
  const { tiles, planted } = makeBoard(state.rng);
  state.tiles = tiles;
  state.planted = planted;
  state.golden = pickGolden(state.rng, 3);
  state.picked = [];
  state.hintPath = [];
  state.shuffles++;
  state.timeLeft = Math.max(1, state.timeLeft - 5);
  state.combo = 1;
  chooseSeedLetter(state);
  state.feedback = 'The garden was replanted (−5s). Fresh letters, fresh words!';
  state.feedbackBad = false;
}

export function tick(state, dt) {
  if (state.over || state.paused || !state.started) return;
  state.elapsed += dt;
  state.timeLeft -= dt;
  if (state.elapsed - state.lastGrowAt > 6) state.combo = 1;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.over = true;
  }
}

export function rankFor(state) {
  if (state.score >= 6000) return '🏆 Grand Gardener of Words';
  if (state.score >= 4000) return '🌻 Master Bloomkeeper';
  if (state.score >= 2500) return '🌷 Word Gardener';
  if (state.score >= 1200) return '🌱 Sprouting Speller';
  if (state.score >= 500) return '🪴 Seedling';
  return '🌰 A seed, waiting for rain';
}
