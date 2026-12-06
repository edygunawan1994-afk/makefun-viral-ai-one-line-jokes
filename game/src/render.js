// Rendering: the whole garden is DOM tiles so letters stay crisp and
// readable at a glance, in play and in screenshots.
import { currentWord, rankFor } from './game.js';
import { isWord } from './words.js';

const $ = (id) => document.getElementById(id);
const FLOWERS = ['🌸', '🌻', '🌷', '🌼', '🌺', '🪷'];

export function render(state, best, rebuildBoard = true) {
  $('score').textContent = state.score.toLocaleString('en-US');
  $('time').textContent = Math.ceil(state.timeLeft);
  $('time').classList.toggle('low', state.timeLeft <= 15 && state.started);
  $('timefill').style.width = `${Math.max(0, Math.min(100, (state.timeLeft / 90) * 100))}%`;
  $('combo').textContent = `×${state.combo}`;
  $('level').textContent = state.level;
  $('best').textContent = Math.max(best, state.score).toLocaleString('en-US');

  const word = currentWord(state);
  const current = $('current');
  if (word) {
    current.textContent = word;
    current.classList.toggle('valid', word.length >= 3 && isWord(word) && !state.foundSet.has(word));
  } else {
    current.innerHTML = '<span class="placeholder">click neighbouring tiles to spell…</span>';
    current.classList.remove('valid');
  }

  const board = $('board');
  if (rebuildBoard || !board.children.length) {
  board.innerHTML = '';
  state.tiles.forEach((letter, i) => {
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.dataset.index = i;
    tile.setAttribute('role', 'gridcell');
    if (state.golden.has(i)) tile.classList.add('golden');
    if (letter === state.seedLetter) tile.classList.add('seedtile');
    if (state.hintPath.includes(i)) tile.classList.add('hinted');
    if (state.blooming.has(i)) tile.classList.add('blooming');
    else if (state.fresh.has(i)) tile.classList.add('fresh');
    const step = state.picked.indexOf(i);
    if (step >= 0) {
      tile.classList.add('picked');
      tile.innerHTML = `<span class="step">${step + 1}</span>${letter.toUpperCase()}`;
    } else {
      tile.textContent = letter.toUpperCase();
    }
    board.appendChild(tile);
  });
  }

  const feedback = $('feedback');
  feedback.innerHTML = state.feedback ||
    (state.started ? '' : 'The clock starts with your first tile. Good growing!');
  feedback.classList.toggle('bad', state.feedbackBad);

  $('questbody').innerHTML =
    `Plant the seed <span class="bigseed">${state.seedLetter.toUpperCase()}</span> ` +
    `in 3 words <span class="pips">${'✿'.repeat(state.seedPlanted)}${'○'.repeat(3 - state.seedPlanted)}</span>`;
  const garden = $('garden');
  garden.innerHTML =
    Array.from({ length: state.flowers }, (_, i) => FLOWERS[i % FLOWERS.length]).join('') +
    '<span class="sprout">🌱</span>'.repeat(Math.max(0, 5 - state.flowers));

  const found = $('found');
  found.innerHTML = state.found.length
    ? [...state.found].reverse().map((f) =>
        `<li class="${f.seed ? 'seedgrown' : ''}">${f.word} +${f.points}</li>`).join('')
    : '<li>no words yet</li>';

  $('pause').textContent = state.paused ? 'Resume' : 'Pause';
}

export function renderEnd(state, best) {
  $('rank').textContent = rankFor(state);
  const longest = state.bestWord ? state.bestWord.toUpperCase() : '—';
  $('cardstats').innerHTML = `
    <span>Score <b>${state.score.toLocaleString('en-US')}</b></span>
    <span>Best score <b>${best.toLocaleString('en-US')}</b></span>
    <span>Words grown <b>${state.found.length}</b></span>
    <span>Longest word <b>${longest}</b></span>
    <span>Flowers bloomed <b>${state.flowers} 🌸</b></span>
    <span>Level reached <b>${state.level}</b></span>`;
  $('overlay').hidden = false;
}

export function hideEnd() {
  $('overlay').hidden = true;
}
