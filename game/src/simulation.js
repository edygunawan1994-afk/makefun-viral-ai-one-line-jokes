// Emerald Derby simulation: the match itself.
// Passing lanes, pressing, stamina, a keeper who dives, restarts and a
// clock that ends the game. Rendering lives in render.js; this file
// only decides where everybody and the ball are.

import {
  PITCH, GOAL, TEAMS, FORMATION, DIFFICULTY, MATCH_LENGTHS,
  formationPoint, clamp, distance, seededRandom,
} from './config.js';
import { sfx } from './audio.js';

const PLAYER_SPEED = 218;
const BALL_FRICTION = 0.62;      // velocity kept per second on the turf
const PICKUP_RADIUS = 17;
const TACKLE_RADIUS = 30;

export class Match {
  constructor() {
    this.random = seededRandom(20261207);
    this.difficultyIndex = 1;
    this.lengthIndex = 1;
    this.mode = 'menu';          // menu | playing | goal | restart | fulltime
    this.paused = false;
    this.score = [0, 0];
    this.clock = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.excitement = 0.25;      // crowd energy, 0..1
    this.confetti = [];
    this.stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0] };
    this.buildTeams();
    this.kickoff(0, true);
  }

  get difficulty() { return DIFFICULTY[this.difficultyIndex]; }
  get matchLength() { return MATCH_LENGTHS[this.lengthIndex]; }
  get minute() { return Math.min(90, Math.floor((this.clock / this.matchLength) * 90)); }

  buildTeams() {
    this.players = [];
    for (const team of TEAMS) {
      FORMATION.forEach((slot, index) => {
        const home = formationPoint(team, slot);
        this.players.push({
          team: team.id, slot, index,
          x: home.x, y: home.y, homeX: home.x, homeY: home.y,
          vx: 0, vy: 0, facing: team.attack, runPhase: this.random() * 6,
          stamina: 1, cooldown: 0, dive: 0, skin: (index + team.id * 3) % 6,
          hair: (index * 2 + team.id) % 6,
        });
      });
    }
    this.ball = { x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, spin: 0 };
    this.controlled = this.players[5];
    this.charge = 0;
    this.freeze = 0;
  }

  teamPlayers(teamId) { return this.players.filter((p) => p.team === teamId); }
  keeper(teamId) { return this.players[teamId * 7]; }

  kickoff(teamId, silent = false) {
    for (const player of this.players) {
      const home = formationPoint(TEAMS[player.team], player.slot);
      player.x = home.x; player.y = home.y;
      player.vx = 0; player.vy = 0; player.dive = 0;
    }
    const taker = this.players[teamId * 7 + 5];
    taker.x = PITCH.cx - TEAMS[teamId].attack * 14;
    taker.y = PITCH.cy;
    this.ball = { x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0, z: 0, vz: 0, owner: taker, lastTouch: teamId, spin: 0 };
    this.controlled = teamId === 0 ? taker : this.nearestOutfield(0, this.ball);
    this.freeze = silent ? 0 : 0.7;
    if (!silent) sfx.whistle();
  }

  startMatch() {
    this.score = [0, 0];
    this.clock = 0;
    this.stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0] };
    for (const player of this.players) player.stamina = 1;
    this.mode = 'playing';
    this.paused = false;
    this.kickoff(0);
    this.showBanner('KICK OFF — Kite Rovers v Ember United', 2.2);
  }

  showBanner(text, seconds = 1.8) {
    this.banner = text;
    this.bannerTimer = seconds;
  }

  nearestOutfield(teamId, point, exclude = null) {
    let best = null;
    let bestDistance = Infinity;
    for (const player of this.teamPlayers(teamId)) {
      if (player.slot.role === 'GK' || player === exclude) continue;
      const d = distance(player, point);
      if (d < bestDistance) { bestDistance = d; best = player; }
    }
    return best;
  }

  // ---- actions -------------------------------------------------------

  pass(player, aim) {
    const mates = this.teamPlayers(player.team)
      .filter((p) => p !== player && p.slot.role !== 'GK');
    let best = null;
    let bestScore = -Infinity;
    for (const mate of mates) {
      const lead = { x: mate.x + mate.vx * 0.35, y: mate.y + mate.vy * 0.35 };
      const toMate = Math.atan2(lead.y - player.y, lead.x - player.x);
      const toAim = Math.atan2(aim.y - player.y, aim.x - player.x);
      let angle = Math.abs(toMate - toAim);
      if (angle > Math.PI) angle = Math.PI * 2 - angle;
      const forward = (mate.x - player.x) * TEAMS[player.team].attack;
      const score = -angle * 260 + forward * 0.22 - distance(player, mate) * 0.08;
      if (score > bestScore) { bestScore = score; best = { mate, lead }; }
    }
    if (!best) return;
    const dx = best.lead.x - player.x;
    const dy = best.lead.y - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = clamp(300 + dist * 1.15, 340, 640);
    this.ball.owner = null;
    this.ball.vx = (dx / dist) * speed;
    this.ball.vy = (dy / dist) * speed;
    this.ball.z = 0; this.ball.vz = 0;
    this.ball.intended = best.mate;
    this.stats.passes[player.team]++;
    if (player.team === 0) this.controlled = best.mate;
    sfx.pass();
  }

  shoot(player, aim, power) {
    const goalX = TEAMS[player.team].attack === 1 ? PITCH.right : PITCH.x;
    const targetY = clamp(aim.y, PITCH.cy - GOAL.mouth / 2 - 26, PITCH.cy + GOAL.mouth / 2 + 26);
    const dx = goalX - player.x;
    const dy = targetY - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 520 + power * 620;
    this.ball.owner = null;
    this.ball.intended = null;
    this.ball.vx = (dx / dist) * speed;
    this.ball.vy = (dy / dist) * speed;
    this.ball.vz = 90 + power * 260;   // the shot rises, then drops
    this.stats.shots[player.team]++;
    this.excitement = Math.min(1, this.excitement + 0.35);
    sfx.kick(power);
  }

  tackle(player) {
    const carrier = this.ball.owner;
    if (!carrier || carrier.team === player.team || player.cooldown > 0) return;
    player.cooldown = 0.85;
    player.vx += Math.sign(carrier.x - player.x) * 150;
    this.stats.tackles[player.team]++;
    sfx.tackle();
    const reach = distance(player, carrier);
    const skill = player.team === 0 ? 0.72 : this.difficulty.tackle;
    if (reach < TACKLE_RADIUS && this.random() < skill) {
      this.ball.owner = player;
      this.ball.lastTouch = player.team;
      carrier.stamina = Math.max(0, carrier.stamina - 0.05);
      if (player.team === 0) this.controlled = player;
      this.showBanner(player.team === 0 ? 'Won it back!' : 'Ember steal it', 1.1);
    } else if (reach < TACKLE_RADIUS + 8 && this.random() < 0.22) {
      this.restart(carrier.team, carrier.x, carrier.y, 'Free kick');
      sfx.whistle();
    }
  }

  restart(teamId, x, y, label) {
    const taker = this.nearestOutfield(teamId, { x, y });
    taker.x = clamp(x, PITCH.x + 24, PITCH.right - 24);
    taker.y = clamp(y, PITCH.y + 24, PITCH.bottom - 24);
    this.ball.owner = taker;
    this.ball.x = taker.x; this.ball.y = taker.y;
    this.ball.vx = 0; this.ball.vy = 0; this.ball.z = 0; this.ball.vz = 0;
    this.ball.lastTouch = teamId;
    if (teamId === 0) this.controlled = taker;
    this.freeze = 0.8;
    this.showBanner(`${label} — ${TEAMS[teamId].name}`, 1.6);
  }

  goalScored(teamId) {
    this.score[teamId]++;
    this.mode = 'goal';
    this.freeze = 2.6;
    this.excitement = 1;
    this.showBanner(`GOAL! ${TEAMS[teamId].name} ${this.score[0]}–${this.score[1]}`, 2.6);
    for (let i = 0; i < 130; i++) {
      this.confetti.push({
        x: this.ball.x + (this.random() - 0.5) * 260,
        y: PITCH.y - 30 - this.random() * 90,
        vx: (this.random() - 0.5) * 70,
        vy: 60 + this.random() * 130,
        hue: [187, 24, 45, 150][i % 4],
        size: 4 + this.random() * 6,
        spin: this.random() * 6,
      });
    }
    sfx.goal();
    sfx.whistle();
    this.pendingKickoff = 1 - teamId;
  }

  // ---- per-frame update ----------------------------------------------

  update(dt, input) {
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    this.excitement = Math.max(0.22, this.excitement - dt * 0.10);
    this.updateConfetti(dt);
    if (this.mode === 'menu' || this.mode === 'fulltime' || this.paused) {
      this.idlePlayers(dt);
      return;
    }
    if (this.freeze > 0) {
      this.clock += dt; // the match clock runs through celebrations
      this.freeze -= dt;
      this.idlePlayers(dt);
      if (this.freeze <= 0 && this.mode === 'goal') {
        this.mode = 'playing';
        if (this.clock >= this.matchLength) return this.fullTime();
        this.kickoff(this.pendingKickoff ?? 0);
      }
      return;
    }

    this.clock += dt;
    if (this.clock >= this.matchLength) return this.fullTime();

    this.updateControlled(dt, input);
    this.updateAI(dt);
    this.updateBall(dt);
    for (const player of this.players) {
      player.cooldown = Math.max(0, player.cooldown - dt);
      player.dive = Math.max(0, player.dive - dt * 1.6);
      const resting = Math.hypot(player.vx, player.vy) < 120;
      player.stamina = clamp(player.stamina + dt * (resting ? 0.055 : -0.012), 0.18, 1);
    }
  }

  fullTime() {
    this.mode = 'fulltime';
    this.ball.owner = null;
    const [home, away] = this.score;
    const verdict = home > away ? 'Kite Rovers win the derby!'
      : away > home ? 'Ember United take the derby' : 'Honours even in the derby';
    this.showBanner(`FULL TIME — ${verdict}`, 99);
    sfx.whistle(true);
    sfx.goal();
  }

  idlePlayers(dt) {
    for (const player of this.players) {
      player.runPhase += dt * 2.2;
      player.vx *= 0.8; player.vy *= 0.8;
    }
    if (this.ball.owner) this.dribbleBall(this.ball.owner);
  }

  updateConfetti(dt) {
    for (const piece of this.confetti) {
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.spin += dt * 7;
    }
    this.confetti = this.confetti.filter((p) => p.y < PITCH.bottom + 30);
  }

  updateControlled(dt, input) {
    const me = this.controlled;
    if (!me) return;
    if (input.switchPressed && this.ball.owner?.team !== 0) {
      const mates = this.teamPlayers(0).filter((p) => p.slot.role !== 'GK' && p !== me);
      mates.sort((a, b) => distance(a, this.ball) - distance(b, this.ball));
      this.controlled = mates[0] ?? me;
    }
    const move = input.moveVector();
    const sprint = input.sprinting && me.stamina > 0.22;
    const speed = PLAYER_SPEED * me.slot.pace * (sprint ? 1.42 : 1) * (0.72 + me.stamina * 0.28);
    if (sprint && (move.x || move.y)) me.stamina = Math.max(0.18, me.stamina - dt * 0.16);
    me.vx = move.x * speed;
    me.vy = move.y * speed;
    if (move.x) me.facing = Math.sign(move.x);
    this.movePlayer(me, dt);

    const mine = this.ball.owner === me;
    if (mine && input.shootHeld) {
      this.charge = clamp(this.charge + dt * 1.5, 0, 1);
    } else if (mine && this.charge > 0) {
      this.shoot(me, input.mouse, 0.35 + this.charge * 0.65);
      this.charge = 0;
    }
    if (input.passPressed) {
      if (mine) this.pass(me, input.mouse);
      else if (this.ball.owner?.team === 1) this.tackle(me);
    }
  }

  movePlayer(player, dt) {
    player.x = clamp(player.x + player.vx * dt, PITCH.x + 10, PITCH.right - 10);
    player.y = clamp(player.y + player.vy * dt, PITCH.y + 10, PITCH.bottom - 10);
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 8) player.runPhase += dt * speed * 0.055;
  }

  dribbleBall(player) {
    const lead = 15;
    this.ball.x = player.x + player.facing * lead;
    this.ball.y = player.y + 7;
    this.ball.z = 0;
    this.ball.spin += Math.hypot(player.vx, player.vy) * 0.004;
  }

  updateAI(dt) {
    const ball = this.ball;
    const diff = this.difficulty;
    for (const player of this.players) {
      if (player === this.controlled && player.team === 0) continue;
      const team = TEAMS[player.team];
      let target = this.formationTarget(player);
      let speedFactor = 0.78;

      if (player.slot.role === 'GK') {
        target = this.keeperTarget(player);
        speedFactor = 1.05;
      } else if (ball.owner === player) {
        this.aiCarrier(player, dt);
        continue;
      } else if (ball.owner?.team === player.team) {
        // Support the carrier: push up and offer a passing lane.
        target.x += team.attack * 90;
        target.y += (player.y < ball.y ? -1 : 1) * 26;
        speedFactor = 0.9;
      } else if (!ball.owner) {
        const chaser = this.nearestOutfield(player.team, ball,
          player.team === 0 ? this.controlled : null);
        if (player === chaser) { target = { x: ball.x, y: ball.y }; speedFactor = 1.05; }
      } else {
        // Defending: nearest presses, second contains, rest hold shape.
        const mates = this.teamPlayers(player.team)
          .filter((p) => p.slot.role !== 'GK' && p !== this.controlled)
          .sort((a, b) => distance(a, ball.owner) - distance(b, ball.owner));
        if (player === mates[0]) {
          target = { x: ball.owner.x, y: ball.owner.y };
          speedFactor = 0.72 + diff.press * 0.42;
          if (distance(player, ball.owner) < TACKLE_RADIUS + 4) this.tackle(player);
        } else if (player === mates[1]) {
          target = {
            x: (ball.owner.x + player.homeX) / 2,
            y: (ball.owner.y + player.homeY) / 2,
          };
          speedFactor = 0.92;
        }
      }
      this.steer(player, target, speedFactor, dt);
    }
    if (ball.owner && ball.owner.team === 0 && ball.owner !== this.controlled) {
      this.controlled = ball.owner;
    }
  }

  formationTarget(player) {
    const shift = (this.ball.x - PITCH.cx) * 0.34;
    const squeeze = (this.ball.y - PITCH.cy) * 0.16;
    return {
      x: clamp(player.homeX + shift, PITCH.x + 18, PITCH.right - 18),
      y: clamp(player.homeY + squeeze, PITCH.y + 18, PITCH.bottom - 18),
    };
  }

  keeperTarget(player) {
    const ownGoalX = TEAMS[player.team].attack === 1 ? PITCH.x : PITCH.right;
    const inset = TEAMS[player.team].attack === 1 ? 34 : -34;
    const threat = clamp(1 - Math.abs(this.ball.x - ownGoalX) / 520, 0, 1);
    return {
      x: ownGoalX + inset + TEAMS[player.team].attack * threat * 26,
      y: clamp(PITCH.cy + (this.ball.y - PITCH.cy) * (0.35 + threat * 0.45),
        PITCH.cy - GOAL.mouth / 2, PITCH.cy + GOAL.mouth / 2),
    };
  }

  aiCarrier(player, dt) {
    const team = TEAMS[player.team];
    const goal = { x: team.attack === 1 ? PITCH.right : PITCH.x, y: PITCH.cy };
    const goalDistance = distance(player, goal);
    const pressure = this.nearestOutfield(1 - player.team, player);
    const pressed = pressure && distance(pressure, player) < 92;

    player.decision = (player.decision ?? 0) - dt;
    if (player.decision <= 0) {
      player.decision = 0.7 + this.random() * 0.6;
      if (goalDistance < 300 && this.random() < this.difficulty.shot) {
        const aimY = PITCH.cy + (this.random() - 0.5) * GOAL.mouth * 0.92;
        this.shoot(player, { x: goal.x, y: aimY }, 0.55 + this.random() * 0.45);
        return;
      }
      if (pressed && this.random() < 0.78) {
        const ahead = { x: player.x + team.attack * 320, y: player.y + (this.random() - 0.5) * 260 };
        this.pass(player, ahead);
        return;
      }
    }
    // Dribble: toward goal, veering away from the nearest presser.
    let dy = (PITCH.cy - player.y) * 0.004;
    if (pressure) dy += (player.y < pressure.y ? -1 : 1) * 0.55;
    const pace = PLAYER_SPEED * player.slot.pace * this.difficulty.aiPace * 0.94;
    player.vx = team.attack * pace;
    player.vy = clamp(dy, -1, 1) * pace * 0.72;
    player.facing = team.attack;
    this.movePlayer(player, dt);
    this.dribbleBall(player);
  }

  steer(player, target, speedFactor, dt) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const dist = Math.hypot(dx, dy);
    const pace = PLAYER_SPEED * player.slot.pace * speedFactor *
      (player.team === 1 ? this.difficulty.aiPace : 0.98) * (0.74 + player.stamina * 0.26);
    if (dist < 6) {
      player.vx *= 0.7; player.vy *= 0.7;
    } else {
      const speed = Math.min(pace, dist * 4.2);
      player.vx = (dx / dist) * speed;
      player.vy = (dy / dist) * speed;
      if (Math.abs(dx) > 4) player.facing = Math.sign(dx);
    }
    this.movePlayer(player, dt);
  }

  updateBall(dt) {
    const ball = this.ball;
    if (ball.owner) {
      this.dribbleBall(ball.owner);
      return;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.z > 0 || ball.vz > 0) {
      ball.z += ball.vz * dt;
      ball.vz -= 620 * dt;
      if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
    }
    const keep = Math.pow(BALL_FRICTION, dt);
    ball.vx *= keep;
    ball.vy *= keep;
    ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.05;

    if (this.trySave() || this.tryPickup()) return;
    this.checkPostsAndLines();
  }

  trySave() {
    const ball = this.ball;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 260) return false;
    for (const teamId of [0, 1]) {
      const keeper = this.keeper(teamId);
      const headingToGoal = TEAMS[teamId].attack === 1 ? ball.vx < 0 : ball.vx > 0;
      if (!headingToGoal) continue;
      if (distance(keeper, ball) < 34 && ball.z < 46) {
        keeper.dive = 1;
        keeper.facing = Math.sign(ball.y - keeper.y) || 1;
        ball.vx = -ball.vx * 0.42;
        ball.vy = (ball.y < PITCH.cy ? -1 : 1) * (190 + this.random() * 120);
        ball.vz = 60;
        ball.lastTouch = teamId;
        this.excitement = 1;
        this.showBanner(`Saved by the ${TEAMS[teamId].name} keeper!`, 1.5);
        sfx.save();
        return true;
      }
    }
    return false;
  }

  tryPickup() {
    const ball = this.ball;
    const speed = Math.hypot(ball.vx, ball.vy);
    let best = null;
    let bestDistance = Infinity;
    for (const player of this.players) {
      const d = distance(player, ball);
      const reach = player === ball.intended ? PICKUP_RADIUS + 13 : PICKUP_RADIUS;
      if (d < reach && d < bestDistance && (speed < 560 || player === ball.intended)) {
        best = player;
        bestDistance = d;
      }
    }
    if (!best) return false;
    ball.owner = best;
    ball.intended = null;
    ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
    ball.lastTouch = best.team;
    if (best.slot.role === 'GK') {
      // Keeper gathers, then launches it upfield.
      const ahead = { x: best.x + TEAMS[best.team].attack * 430, y: PITCH.cy + (this.random() - 0.5) * 220 };
      this.pass(best, ahead);
    } else if (best.team === 0) {
      this.controlled = best;
    }
    return true;
  }

  checkPostsAndLines() {
    const ball = this.ball;
    const inMouth = Math.abs(ball.y - PITCH.cy) < GOAL.mouth / 2;
    // Posts: a rising shot can clang away instead of scoring.
    for (const goalX of [PITCH.x, PITCH.right]) {
      for (const postY of [PITCH.cy - GOAL.mouth / 2, PITCH.cy + GOAL.mouth / 2]) {
        if (Math.hypot(ball.x - goalX, ball.y - postY) < 11 && ball.z < 52) {
          ball.vx = -ball.vx * 0.55;
          ball.vy += (ball.y < postY ? -1 : 1) * 130;
          this.excitement = 1;
          this.showBanner('Off the post!', 1.5);
          sfx.post();
          return;
        }
      }
    }
    if (ball.x <= PITCH.x && inMouth && ball.z < 54) return this.goalScored(1);
    if (ball.x >= PITCH.right && inMouth && ball.z < 54) return this.goalScored(0);
    if (ball.x < PITCH.x - 6 || ball.x > PITCH.right + 6) {
      const defendingTeam = ball.x < PITCH.x ? 0 : 1;
      const corner = ball.lastTouch === defendingTeam;
      if (corner) {
        this.restart(1 - defendingTeam,
          ball.x < PITCH.x ? PITCH.x + 26 : PITCH.right - 26,
          ball.y < PITCH.cy ? PITCH.y + 26 : PITCH.bottom - 26, 'Corner');
      } else {
        this.restart(defendingTeam,
          ball.x < PITCH.x ? PITCH.x + 92 : PITCH.right - 92, PITCH.cy, 'Goal kick');
      }
      sfx.whistle();
      return;
    }
    if (ball.y < PITCH.y - 6 || ball.y > PITCH.bottom + 6) {
      this.restart(1 - ball.lastTouch, ball.x,
        ball.y < PITCH.y ? PITCH.y + 22 : PITCH.bottom - 22, 'Throw-in');
      sfx.whistle();
    }
  }
}
