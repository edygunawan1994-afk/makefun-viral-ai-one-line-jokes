// Emerald Derby staged scenes for screenshots (?shot=cover|attack|goal|fulltime).
// Each scene is a real match state rendered by the game's own code:
// kickoff under the title, a flowing attack, the net rippling, full time.

import { PITCH } from './config.js';

function place(match, team, index, x, y, facing = 1) {
  const player = match.players[team * 7 + index];
  player.x = x;
  player.y = y;
  player.facing = facing;
  player.runPhase = index * 1.7 + team;
  player.vx = facing * 120;
  player.vy = 0;
  return player;
}

export function stageShot(match, name) {
  if (!name) return false;
  match.stats = { shots: [7, 5], passes: [38, 31], tackles: [9, 11] };

  if (name === 'cover') {
    match.stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0] };
    match.mode = 'menu';
    match.score = [0, 0];
    match.clock = 0;
    match.kickoff(0, true);
    match.excitement = 0.55;
    return true;
  }

  if (name === 'attack') {
    match.mode = 'playing';
    match.score = [1, 0];
    match.clock = match.matchLength * 0.705; // 63rd minute
    // Kite number 10 carries it toward the Ember box, runners either side.
    place(match, 0, 0, 150, PITCH.cy);
    place(match, 0, 1, 420, 250); place(match, 0, 2, 430, 500);
    place(match, 0, 3, 700, 260);
    const carrier = place(match, 0, 4, 860, 410);
    place(match, 0, 5, 1010, 300); place(match, 0, 6, 990, 500);
    place(match, 1, 0, 1158, PITCH.cy, -1);
    place(match, 1, 1, 1035, 315, -1); place(match, 1, 2, 1045, 470, -1);
    place(match, 1, 3, 905, 330, -1); place(match, 1, 4, 820, 520, -1);
    place(match, 1, 5, 640, 360, -1); place(match, 1, 6, 610, 470, -1);
    match.ball.owner = carrier;
    match.ball.x = carrier.x + 16;
    match.ball.y = carrier.y + 7;
    match.controlled = carrier;
    carrier.stamina = 0.78;
    match.charge = 0.55;
    match.excitement = 0.8;
    return true;
  }

  if (name === 'goal') {
    match.mode = 'goal';
    match.score = [2, 1];
    match.clock = match.matchLength * 0.86; // 77th minute
    place(match, 0, 0, 150, PITCH.cy);
    place(match, 0, 1, 520, 240); place(match, 0, 2, 540, 520);
    place(match, 0, 3, 780, 300);
    place(match, 0, 4, 900, 470);
    const scorer = place(match, 0, 5, 1062, 392);
    place(match, 0, 6, 980, 270);
    const keeper = place(match, 1, 0, 1146, 330, -1);
    keeper.dive = 0.9;
    place(match, 1, 1, 1050, 300, -1); place(match, 1, 2, 1040, 492, -1);
    place(match, 1, 3, 880, 360, -1); place(match, 1, 4, 800, 500, -1);
    place(match, 1, 5, 620, 330, -1); place(match, 1, 6, 600, 470, -1);
    match.ball.owner = null;
    match.ball.x = PITCH.right + 16;   // inside the net
    match.ball.y = PITCH.cy - 22;
    match.ball.z = 18;
    match.controlled = scorer;
    match.excitement = 1;
    match.freeze = 99;
    match.showBanner('GOAL! Kite Rovers 2–1', 99);
    for (let i = 0; i < 110; i++) {
      match.confetti.push({
        x: 820 + ((i * 37) % 420),
        y: 120 + ((i * 53) % 300),
        vx: 0, vy: 40, hue: [187, 24, 45, 150][i % 4],
        size: 5 + (i % 5), spin: i * 0.7,
      });
    }
    return true;
  }

  if (name === 'fulltime') {
    match.mode = 'fulltime';
    match.score = [2, 1];
    match.clock = match.matchLength;
    match.kickoff(0, true);
    match.ball.owner = null;
    match.ball.x = PITCH.cx;
    match.ball.y = PITCH.cy;
    match.excitement = 0.9;
    return true;
  }

  return false;
}
