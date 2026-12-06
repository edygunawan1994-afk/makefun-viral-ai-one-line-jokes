// Emerald Derby rendering: floodlit pitch, two readable kits, a ball
// that rises on a shot, stands that bounce when the net ripples, and a
// scoreboard with a clock. Pure drawing — the match lives elsewhere.

import { VIEW, PITCH, GOAL, TEAMS, SKIN_TONES, HAIR, clamp, seededRandom } from './config.js';
import { isMuted } from './audio.js';

const crowdRandom = seededRandom(987654);
const CROWD = Array.from({ length: 900 }, () => ({
  x: crowdRandom(), row: crowdRandom(), hue: crowdRandom(),
  phase: crowdRandom() * Math.PI * 2,
}));

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  draw(match, dt) {
    this.time += dt;
    const ctx = this.ctx;
    this.drawStands(match);
    this.drawPitch();
    this.drawGoals();
    const actors = [...match.players].sort((a, b) => a.y - b.y);
    for (const player of actors) this.drawPlayer(match, player);
    this.drawBall(match);
    this.drawConfetti(match);
    this.drawHud(match);
    if (match.mode === 'menu') this.drawMenu(match);
    if (match.mode === 'fulltime') this.drawFullTime(match);
    if (match.paused) this.centreCard('PAUSED', 'Press P to play on');
    if (match.bannerTimer > 0 && match.mode !== 'fulltime') this.drawBanner(match);
    ctx.restore?.();
  }

  drawStands(match) {
    const ctx = this.ctx;
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#0b1026');
    sky.addColorStop(0.55, '#132a1e');
    sky.addColorStop(1, '#0a1f14');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Floodlight glow in the four corners.
    for (const [x, y] of [[40, 30], [1240, 30], [40, 690], [1240, 690]]) {
      const glow = ctx.createRadialGradient(x, y, 4, x, y, 240);
      glow.addColorStop(0, 'rgba(255,244,190,0.55)');
      glow.addColorStop(1, 'rgba(255,244,190,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 240, y - 240, 480, 480);
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    }
    this.crowdBand(match, 58, 52);
    this.crowdBand(match, 652, 52);
    // Advertising hoardings with invented local sponsors.
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    const boards = ['KITE COLA', 'EMBER BAKERY', 'RIVER FERRY Co.', 'EMERALD DERBY'];
    boards.forEach((text, i) => {
      const x = 190 + i * 300;
      ctx.fillStyle = i % 2 ? '#7c2d12' : '#164e63';
      ctx.fillRect(x - 118, 84, 236, 24);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(text, x, 101);
    });
  }

  crowdBand(match, top, height) {
    const ctx = this.ctx;
    const bounce = 1.5 + match.excitement * 7;
    for (const fan of CROWD) {
      const x = 24 + fan.x * (VIEW.width - 48);
      const y = top + fan.row * height +
        Math.abs(Math.sin(this.time * (2 + match.excitement * 5) + fan.phase)) * -bounce;
      ctx.fillStyle = `hsl(${Math.floor(fan.hue * 360)} 55% ${38 + fan.row * 22}%)`;
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPitch() {
    const ctx = this.ctx;
    // Mowing stripes, alternating emerald bands.
    const stripes = 14;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? '#15803d' : '#16a34a';
      ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
    }
    const sheen = ctx.createLinearGradient(PITCH.x, PITCH.y, PITCH.right, PITCH.bottom);
    sheen.addColorStop(0, 'rgba(255,255,220,0.10)');
    sheen.addColorStop(0.5, 'rgba(255,255,220,0)');
    sheen.addColorStop(1, 'rgba(0,40,0,0.14)');
    ctx.fillStyle = sheen;
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

    ctx.strokeStyle = 'rgba(248,250,252,0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    this.line(PITCH.cx, PITCH.y, PITCH.cx, PITCH.bottom);
    ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2); ctx.fill();
    this.penaltyBox(1);
    this.penaltyBox(-1);
    // Corner arcs and flags.
    for (const [x, y, start] of [
      [PITCH.x, PITCH.y, 0], [PITCH.right, PITCH.y, Math.PI / 2],
      [PITCH.right, PITCH.bottom, Math.PI], [PITCH.x, PITCH.bottom, -Math.PI / 2],
    ]) {
      ctx.beginPath(); ctx.arc(x, y, 16, start, start + Math.PI / 2); ctx.stroke();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
      this.line(x, y, x, y - 22);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(x, y - 22); ctx.lineTo(x + 13, y - 17); ctx.lineTo(x, y - 12);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(248,250,252,0.92)'; ctx.lineWidth = 3;
    }
  }

  penaltyBox(side) {
    const ctx = this.ctx;
    const goalX = side === 1 ? PITCH.x : PITCH.right;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(
      Math.min(goalX, goalX + dir * 150), PITCH.cy - 138, 150, 276);
    ctx.strokeRect(
      Math.min(goalX, goalX + dir * 58), PITCH.cy - 66, 58, 132);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(goalX + dir * 108, PITCH.cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(goalX + dir * 108, PITCH.cy, 62,
      side === 1 ? -0.93 : Math.PI - 0.93, side === 1 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }

  line(x1, y1, x2, y2) {
    const ctx = this.ctx;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  drawGoals() {
    const ctx = this.ctx;
    for (const side of [1, -1]) {
      const goalX = side === 1 ? PITCH.x : PITCH.right;
      const backX = goalX - side * GOAL.depth;
      const top = PITCH.cy - GOAL.mouth / 2;
      const bottom = PITCH.cy + GOAL.mouth / 2;
      ctx.fillStyle = 'rgba(248,250,252,0.16)';
      ctx.fillRect(Math.min(goalX, backX), top, GOAL.depth, GOAL.mouth);
      ctx.strokeStyle = 'rgba(248,250,252,0.55)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        const x = goalX - side * (GOAL.depth / 5) * i;
        this.line(x, top, x, bottom);
      }
      for (let i = 1; i < 7; i++) {
        const y = top + (GOAL.mouth / 7) * i;
        this.line(Math.min(goalX, backX), y, Math.max(goalX, backX), y);
      }
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 5;
      this.line(goalX, top, goalX, bottom);
      this.line(goalX, top, backX, top + 8);
      this.line(goalX, bottom, backX, bottom - 8);
      this.line(backX, top + 8, backX, bottom - 8);
    }
  }

  drawPlayer(match, player) {
    const ctx = this.ctx;
    const team = TEAMS[player.team];
    const shirt = player.slot.role === 'GK' ? team.keeper : team.shirt;
    const speed = Math.hypot(player.vx, player.vy);
    const stride = Math.sin(player.runPhase) * clamp(speed / 22, 0, 9);
    const bob = Math.abs(Math.cos(player.runPhase)) * clamp(speed / 60, 0, 3);
    const diveLean = player.dive * 16;

    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(player.x + 4, player.y + 17, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (player === match.controlled && match.mode === 'playing') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + 16, 19, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(player.x + player.facing * 24, player.y - 30 - bob);
      ctx.lineTo(player.x + player.facing * 13, player.y - 36 - bob);
      ctx.lineTo(player.x + player.facing * 13, player.y - 24 - bob);
      ctx.closePath(); ctx.fill();
    }

    // Legs in socks and boots, swinging with the run cycle.
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const sign of [1, -1]) {
      ctx.strokeStyle = team.socks;
      this.line(player.x + sign * 4, player.y + 4 - bob,
        player.x + sign * 5 + stride * sign, player.y + 15);
      ctx.strokeStyle = '#111827';
      this.line(player.x + sign * 5 + stride * sign, player.y + 15,
        player.x + sign * 5 + stride * sign + player.facing * 5, player.y + 16);
    }
    // Shorts, shirt with its stripe, arms.
    ctx.fillStyle = team.shorts;
    ctx.fillRect(player.x - 8, player.y - 4 - bob, 16, 10);
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.roundRect(player.x - 10 + diveLean * 0.3, player.y - 24 - bob, 20, 22, 6);
    ctx.fill();
    ctx.fillStyle = team.stripe;
    ctx.fillRect(player.x - 10 + diveLean * 0.3, player.y - 16 - bob, 20, 5);
    ctx.strokeStyle = SKIN_TONES[player.skin];
    ctx.lineWidth = 4.5;
    const armSwing = player.dive > 0 ? -14 : stride * 0.8;
    this.line(player.x - 9, player.y - 20 - bob, player.x - 14, player.y - 8 - bob + armSwing * 0.4);
    this.line(player.x + 9, player.y - 20 - bob, player.x + 14, player.y - 8 - bob - armSwing * 0.4);
    // Head, hair and shirt number.
    ctx.fillStyle = SKIN_TONES[player.skin];
    ctx.beginPath();
    ctx.arc(player.x + diveLean * 0.4, player.y - 31 - bob, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = HAIR[player.hair];
    ctx.beginPath();
    ctx.arc(player.x + diveLean * 0.4, player.y - 34 - bob, 7.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(player.slot.number), player.x, player.y - 5 - bob);
  }

  drawBall(match) {
    const ctx = this.ctx;
    const ball = match.ball;
    const lift = ball.z * 0.55;
    const radius = 8 + ball.z * 0.045;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(ball.x + 3 + ball.z * 0.18, ball.y + 8, radius * 0.95, radius * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - lift, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#111827';
    for (let i = 0; i < 5; i++) {
      const angle = ball.spin + (i / 5) * Math.PI * 2;
      const px = ball.x + Math.cos(angle) * radius * 0.58;
      const py = ball.y - lift + Math.sin(angle) * radius * 0.58;
      ctx.beginPath();
      ctx.arc(px, py, radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - lift, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawConfetti(match) {
    const ctx = this.ctx;
    for (const piece of match.confetti) {
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.spin);
      ctx.fillStyle = `hsl(${piece.hue} 85% 62%)`;
      ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
      ctx.restore();
    }
  }

  clockText(match) {
    const seconds = Math.floor(match.clock % 60);
    return `${String(match.minute).padStart(2, '0')}'  ${Math.floor(match.clock / 60)}:${String(seconds).padStart(2, '0')}`;
  }

  drawHud(match) {
    const ctx = this.ctx;
    // Scoreboard: kits, names, score and the match clock.
    ctx.fillStyle = 'rgba(6,20,14,0.88)';
    ctx.beginPath(); ctx.roundRect(332, 12, 616, 46, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(250,204,21,0.75)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText(TEAMS[0].short, 428, 43);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`${match.score[0]} — ${match.score[1]}`, 545, 43);
    ctx.fillStyle = '#fdba74';
    ctx.fillText(TEAMS[1].short, 662, 43);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(this.clockText(match), 822, 43);

    if (match.mode === 'menu' || match.mode === 'fulltime') return;
    // Stamina and shot-charge bars for the controlled player.
    const me = match.controlled;
    if (me) {
      this.bar(24, 676, 190, 12, me.stamina, '#22c55e', `STAMINA  #${me.slot.number}`);
      if (match.charge > 0) {
        this.bar(24, 646, 190, 14, match.charge, '#f97316', 'SHOT POWER');
      }
    }
    ctx.textAlign = 'right';
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = 'rgba(248,250,252,0.92)';
    ctx.fillText(
      `WASD move · Shift sprint · Space/click pass or tackle · hold K shoot · Q switch · P pause · M ${isMuted() ? 'unmute' : 'mute'}`,
      1256, 704);
    ctx.textAlign = 'left';
    ctx.fillText(
      `Shots ${match.stats.shots[0]}–${match.stats.shots[1]} · Passes ${match.stats.passes[0]}–${match.stats.passes[1]}`,
      24, 704);
  }

  bar(x, y, w, h, fraction, colour, label) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(6,20,14,0.82)';
    ctx.beginPath(); ctx.roundRect(x - 4, y - 16, w + 8, h + 22, 7); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 4);
    ctx.fillStyle = 'rgba(248,250,252,0.25)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w * clamp(fraction, 0, 1), h);
  }

  drawBanner(match) {
    const ctx = this.ctx;
    const alpha = clamp(match.bannerTimer, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 44px Georgia, serif';
    const width = ctx.measureText(match.banner).width + 64;
    ctx.fillStyle = 'rgba(6,20,14,0.86)';
    ctx.beginPath();
    ctx.roundRect((VIEW.width - width) / 2, 150, width, 68, 16);
    ctx.fill();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.textAlign = 'center';
    ctx.fillText(match.banner, VIEW.width / 2, 196);
    ctx.restore();
  }

  centreCard(title, subtitle) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4,14,9,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText(title, VIEW.width / 2, 350);
    ctx.font = '22px Georgia, serif';
    ctx.fillStyle = '#d1fae5';
    ctx.fillText(subtitle, VIEW.width / 2, 396);
  }

  drawMenu(match) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4,14,9,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 82px Georgia, serif';
    ctx.fillText('EMERALD DERBY', VIEW.width / 2, 252);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '27px Georgia, serif';
    ctx.fillText('Kite Rovers  v  Ember United', VIEW.width / 2, 300);
    ctx.font = '20px Georgia, serif';
    ctx.fillStyle = '#d1fae5';
    ctx.fillText('Shape the move: pass into lanes, press to win it back,', VIEW.width / 2, 348);
    ctx.fillText('mind your stamina, and lift the shot past the keeper.', VIEW.width / 2, 376);
    ctx.fillStyle = 'rgba(6,20,14,0.88)';
    ctx.beginPath(); ctx.roundRect(390, 408, 500, 150, 16); ctx.fill();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('ENTER — kick off', VIEW.width / 2, 448);
    ctx.font = '19px Georgia, serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`1 / 2 / 3 — difficulty: ${match.difficulty.name}`, VIEW.width / 2, 486);
    ctx.fillText(`T — match length: ${match.matchLength / 60} min (90' clock)`, VIEW.width / 2, 518);
  }

  drawFullTime(match) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4,14,9,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 70px Georgia, serif';
    ctx.fillText('FULL TIME', VIEW.width / 2, 262);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText(
      `${TEAMS[0].name}  ${match.score[0]} — ${match.score[1]}  ${TEAMS[1].name}`,
      VIEW.width / 2, 336);
    ctx.font = '22px Georgia, serif';
    ctx.fillStyle = '#d1fae5';
    const [home, away] = match.score;
    ctx.fillText(
      home > away ? 'The Kites take the derby. The crowd goes home singing.'
        : away > home ? 'Ember take the derby. The Kites applaud their fans.'
        : 'Honours even. Both ends applaud a proper derby.',
      VIEW.width / 2, 384);
    ctx.font = '19px Georgia, serif';
    ctx.fillText(
      `Shots ${match.stats.shots[0]}–${match.stats.shots[1]} · Passes ${match.stats.passes[0]}–${match.stats.passes[1]} · Tackles ${match.stats.tackles[0]}–${match.stats.tackles[1]}`,
      VIEW.width / 2, 430);
    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('ENTER — play the derby again', VIEW.width / 2, 486);
  }
}
