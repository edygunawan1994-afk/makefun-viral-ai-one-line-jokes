// Bloomword wiring: mouse, keyboard and buttons drive the rules in game.js;
// ?shot= states replay real moves so screenshots show the game as played.
import {
  currentWord, findHint, growWord, newGame, pickTile, shuffleBoard,
  tick, undoPick, useHint,
} from './game.js';
import { neighbours } from './board.js';
import { hideEnd, render, renderEnd } from './render.js';
import { bloomSound, flowerSound, pop, thud, toggleMute } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
let best = Number(localStorage.getItem('bloomword-best') || 0);
let state = newGame(seed, params.get('shot') ? 'garden' : null);

function draw(rebuild = true) {
  render(state, best, rebuild);
}

function finishIfOver() {
  if (!state.over) return;
  best = Math.max(best, state.score);
  localStorage.setItem('bloomword-best', String(best));
  renderEnd(state, best);
}

function submit() {
  if (!state.picked.length || state.over) return;
  const result = growWord(state);
  if (result.ok) {
    if (result.flowered) flowerSound();
    else bloomSound(result.word.length >= 6);
  } else {
    thud();
    const board = document.getElementById('board');
    board.classList.remove('shake');
    void board.offsetWidth;
    board.classList.add('shake');
  }
  draw();
  setTimeout(() => { state.blooming.clear(); state.fresh.clear(); draw(); }, 500);
}

function choose(index) {
  const before = state.picked.length;
  const action = pickTile(state, index);
  if (action === 'submit') { submit(); return; }
  if (state.picked.length > before) pop(state.picked.length);
  draw();
}

const boardEl = document.getElementById('board');
boardEl.addEventListener('pointerdown', (e) => {
  const tile = e.target.closest('.tile');
  if (tile) choose(Number(tile.dataset.index));
});
boardEl.addEventListener('pointerover', (e) => {
  if (!e.buttons) return;
  const tile = e.target.closest('.tile');
  if (!tile) return;
  const index = Number(tile.dataset.index);
  if (!state.picked.includes(index)) choose(index);
});

document.getElementById('grow').addEventListener('click', submit);
document.getElementById('hint').addEventListener('click', () => { useHint(state); draw(); });
document.getElementById('shuffle').addEventListener('click', () => { shuffleBoard(state); draw(); });
document.getElementById('pause').addEventListener('click', () => {
  state.paused = !state.paused;
  state.feedback = state.paused ? 'Paused — the garden holds its breath.' : '';
  draw(false);
});
function restart() {
  state = newGame(Math.floor(Math.random() * 1e9));
  hideEnd();
  draw();
}
document.getElementById('mute').addEventListener('click', (e) => {
  e.target.textContent = toggleMute() ? 'Unmute' : 'Mute';
});
document.getElementById('restart').addEventListener('click', restart);
document.getElementById('again').addEventListener('click', restart);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { submit(); return; }
  if (e.key === 'Backspace') { e.preventDefault(); undoPick(state); draw(); return; }
  if (e.key === 'Escape') { state.picked = []; draw(); return; }
  const key = e.key.toLowerCase();
  // Letter keys always spell — no letter shortcuts to steal a word's first
  // letter. Hint, shuffle, pause and mute live on their buttons.
  if (/^[a-z]$/.test(key) && !state.over && !state.paused) {
    // Type to spell: extend the stem to a neighbouring tile with that letter,
    // or start a new stem on any matching tile.
    const pool = state.picked.length
      ? neighbours(state.picked[state.picked.length - 1])
      : state.tiles.map((_, i) => i);
    const match = pool.find((i) => state.tiles[i] === key && !state.picked.includes(i));
    if (match !== undefined) choose(match);
    else thud();
  }
});

setInterval(() => {
  const wasOver = state.over;
  tick(state, 0.2);
  if (state.started && !state.paused) draw(false);
  if (state.over && !wasOver) { draw(); finishIfOver(); }
}, 200);

// ---- screenshot states: real moves through the real rules ----
function growHintWord() {
  const hint = findHint(state);
  if (!hint) return false;
  state.started = true;
  state.elapsed += 2.5;
  state.picked = [...hint.path];
  return growWord(state).ok;
}
function stageShot(kind) {
  state.started = true;
  if (kind === 'cover') {
    growHintWord(); growHintWord(); growHintWord();
    const hint = findHint(state);
    if (hint) state.picked = [...hint.path];
    state.timeLeft = 64;
  } else if (kind === 'hint') {
    growHintWord(); growHintWord();
    useHint(state);
    state.timeLeft = 51;
  } else if (kind === 'quest') {
    for (let i = 0; i < 8; i++) growHintWord();
    const hint = findHint(state);
    if (hint) state.picked = [...hint.path];
    state.timeLeft = 38;
  } else if (kind === 'end') {
    for (let i = 0; i < 11; i++) growHintWord();
    state.timeLeft = 0;
    state.over = true;
    best = Math.max(best, state.score);
    draw();
    renderEnd(state, best);
    return;
  }
  state.blooming.clear();
  state.fresh.clear();
  draw();
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else draw();

// Exposed for local testing in the console.
window.bloomword = { get state() { return state; }, currentWord: () => currentWord(state) };
