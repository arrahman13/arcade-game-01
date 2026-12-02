// Neon Void — every pixel the player sees: the starfield, the ships, the
// bullets, the particles, and the whole HUD (score top centre, lives top
// left, wave top right, plus the title, pause and game-over screens).
// Nothing here mutates state; it only reads it.
import { COLORS, COMBO, PLAYER, POWERUP_TYPES, VIEW } from './config.js';

function font(size, weight = 700) {
  return `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
}

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

function drawShip(ctx, x, y, scale, color, glowColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  glow(ctx, glowColor, 14);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(12, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const drift = state.shotMode ? 0 : state.time * 0.004;
  const nebA = ctx.createRadialGradient(300 + drift * 20, 170, 20, 300 + drift * 20, 170, 430);
  nebA.addColorStop(0, COLORS.nebulaA);
  nebA.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = nebA;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const nebB = ctx.createRadialGradient(1010 - drift * 14, 540, 20, 1010 - drift * 14, 540, 470);
  nebB.addColorStop(0, COLORS.nebulaB);
  nebB.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = nebB;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  for (const s of state.stars) {
    const y = (s.y + state.time * 0.02 * s.z) % VIEW.h;
    const a = 0.3 + 0.6 * Math.abs(Math.sin(state.time / 480 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = s.z > 0.7 ? '#cfe9ff' : '#8fb4d8';
    const size = s.z * 2.2;
    ctx.fillRect(s.x, y, size, size);
  }
  ctx.globalAlpha = 1;
}

function drawEnemies(ctx, state) {
  for (const e of state.enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    glow(ctx, e.glow, 16);
    ctx.fillStyle = e.color;
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 2;
    if (e.type === 'darter') {
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
    } else if (e.type === 'weaver') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + e.t;
        const px = Math.cos(a) * e.r;
        const py = Math.sin(a) * e.r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      noGlow(ctx);
      ctx.fillStyle = '#1a1a2e';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * e.r;
        const py = Math.sin(a) * e.r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      noGlow(ctx);
      const pulse = 0.6 + 0.4 * Math.sin(e.t * 5);
      ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.4 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, 7 + 2 * pulse, 0, Math.PI * 2);
      ctx.fill();
      if (e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(-e.r, -e.r - 10, e.r * 2, 4);
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(-e.r, -e.r - 10, (e.r * 2 * e.hp) / e.maxHp, 4);
      }
    }
    noGlow(ctx);
    ctx.restore();
  }
}

function drawBullets(ctx, state) {
  for (const b of state.bullets) {
    if (b.friendly) {
      glow(ctx, '#00f5d4', 10);
      ctx.fillStyle = '#a7fff2';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      glow(ctx, '#ff4d6d', 12);
      ctx.fillStyle = '#ff8fa3';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  noGlow(ctx);
}

function drawPowerups(ctx, state) {
  for (const pu of state.powerups) {
    const def = POWERUP_TYPES[pu.kind];
    const bob = Math.sin(state.time / 240 + pu.x) * 3;
    ctx.save();
    ctx.translate(pu.x, pu.y + bob);
    glow(ctx, def.color, 14);
    ctx.fillStyle = 'rgba(4, 8, 30, 0.9)';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, pu.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = def.color;
    ctx.font = font(15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.label, 0, 1);
    ctx.restore();
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  if (!p.alive) return;
  if (state.time < p.invulnUntil && Math.floor(state.time / 110) % 2 === 0) return;
  const flame = 10 + Math.sin(state.time / 40) * 4;
  ctx.save();
  glow(ctx, '#ff9f1c', 12);
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.moveTo(p.x - 5, p.y + 12);
  ctx.lineTo(p.x, p.y + 12 + flame);
  ctx.lineTo(p.x + 5, p.y + 12);
  ctx.closePath();
  ctx.fill();
  noGlow(ctx);
  ctx.restore();
  drawShip(ctx, p.x, p.y, 1, '#00f5d4', '#00f5d4');
  if (p.shield) {
    ctx.save();
    glow(ctx, '#ffd60a', 16);
    ctx.strokeStyle = 'rgba(255, 214, 10, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30 + Math.sin(state.time / 200) * 2, 0, Math.PI * 2);
    ctx.stroke();
    noGlow(ctx);
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(0, 0, VIEW.w, 64);
  ctx.fillStyle = COLORS.hudLine;
  ctx.fillRect(0, 64, VIEW.w, 1);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = font(12);
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 24, 22);
  for (let i = 0; i < state.lives; i++) {
    drawShip(ctx, 40 + i * 28, 46, 0.62, '#00f5d4', '#00f5d4');
  }
  if (state.lives === 0) {
    ctx.fillStyle = COLORS.danger;
    ctx.font = font(15);
    ctx.fillText('—', 40, 50);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = font(12);
  ctx.fillText('SCORE', VIEW.w / 2, 22);
  ctx.fillStyle = COLORS.score;
  ctx.font = font(34);
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW.w / 2, 52);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = font(12);
  ctx.fillText('WAVE', VIEW.w - 24, 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = font(30);
  ctx.fillText(String(state.wave), VIEW.w - 24, 52);

  if (state.combo > 1 && state.phase === 'playing') {
    const frac = Math.max(0, state.comboMsLeft / COMBO.windowMs);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.font = font(17);
    ctx.fillText(`COMBO x${state.combo}`, VIEW.w / 2, 92);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(VIEW.w / 2 - 60, 100, 120, 5);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(VIEW.w / 2 - 60, 100, 120 * frac, 5);
  }

  const chips = [];
  const p = state.player;
  if (p.spreadUntil > state.time) chips.push(`SPREAD ${Math.ceil((p.spreadUntil - state.time) / 1000)}s`);
  if (p.rapidUntil > state.time) chips.push(`RAPID ${Math.ceil((p.rapidUntil - state.time) / 1000)}s`);
  if (p.shield) chips.push('SHIELD');
  ctx.font = font(13);
  ctx.textAlign = 'left';
  let cx = 24;
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 18;
    ctx.fillStyle = 'rgba(4, 8, 30, 0.75)';
    ctx.strokeStyle = COLORS.hudLine;
    ctx.beginPath();
    ctx.roundRect(cx, VIEW.h - 36, w, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(chip, cx + 9, VIEW.h - 19);
    cx += w + 8;
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = font(13);
  ctx.fillText('BOMBS', VIEW.w - 24, VIEW.h - 44);
  for (let i = 0; i < state.bombs; i++) {
    glow(ctx, '#ff4d6d', 8);
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(VIEW.w - 34 - i * 24, VIEW.h - 24, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  noGlow(ctx);
}

function drawBanner(ctx, state) {
  const b = state.banner;
  if (!b) return;
  const left = b.until - state.time;
  const alpha = left < 400 ? Math.max(0, left / 400) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  glow(ctx, '#00f5d4', 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(52);
  ctx.fillText(b.text, VIEW.w / 2, 300);
  noGlow(ctx);
  if (b.sub) {
    ctx.fillStyle = COLORS.dimText;
    ctx.font = font(20, 600);
    ctx.fillText(b.sub, VIEW.w / 2, 336);
  }
  ctx.restore();
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(2, 4, 20, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function blink(time, state) {
  if (state && state.shotMode) return 1;
  return 0.55 + 0.45 * Math.sin(time / 260);
}

function drawTitle(ctx, state) {
  overlay(ctx, 0.72);
  ctx.textAlign = 'center';
  const grad = ctx.createLinearGradient(360, 0, 920, 0);
  grad.addColorStop(0, '#00f5d4');
  grad.addColorStop(0.5, '#4cc9f0');
  grad.addColorStop(1, '#f72585');
  glow(ctx, '#00f5d4', 26);
  ctx.fillStyle = grad;
  ctx.font = font(96);
  ctx.fillText('NEON VOID', VIEW.w / 2, 250);
  noGlow(ctx);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = font(22, 600);
  ctx.fillText('A NEON ARCADE SHOOTER', VIEW.w / 2, 296);
  ctx.fillStyle = COLORS.text;
  ctx.font = font(18, 500);
  ctx.fillText('Move — mouse or arrows / WASD      Fire — automatic', VIEW.w / 2, 380);
  ctx.fillText('Bomb — SPACE or click      Pause — P      Mute — M', VIEW.w / 2, 410);
  ctx.fillText('Grab S / R / H capsules: spread shot, rapid fire, shield', VIEW.w / 2, 440);
  ctx.save();
  ctx.globalAlpha = blink(state.time, state);
  ctx.fillStyle = COLORS.accent;
  ctx.font = font(24);
  ctx.fillText('CLICK OR PRESS ENTER TO START', VIEW.w / 2, 530);
  ctx.restore();
  ctx.fillStyle = COLORS.dimText;
  ctx.font = font(15, 500);
  ctx.fillText('H — help', VIEW.w / 2, 576);
}

function drawHelp(ctx, state) {
  overlay(ctx, 0.8);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = font(40);
  ctx.fillText('HOW TO PLAY', VIEW.w / 2, 150);
  const lines = [
    ['MOVE', 'Mouse, arrow keys or WASD — steer the ship anywhere on screen'],
    ['FIRE', 'Automatic — hold position and let the cannons work'],
    ['BOMB', 'SPACE or click — clears enemy bullets, hurts every enemy (3 per run)'],
    ['WAVES', 'Each wave sends more and tougher ships; bulwarks shoot back from wave 3'],
    ['COMBO', 'Kills in a row raise the multiplier up to x8 — getting hit resets it'],
    ['CAPSULES', 'S spread shot · R rapid fire · H shield that blocks one hit'],
    ['GOAL', 'Survive, chain kills, chase the high score'],
  ];
  ctx.font = font(18, 500);
  let y = 220;
  for (const [head, body] of lines) {
    ctx.fillStyle = COLORS.accent;
    ctx.textAlign = 'right';
    ctx.fillText(head, 520, y);
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'left';
    ctx.fillText(body, 540, y);
    y += 42;
  }
  ctx.save();
  ctx.globalAlpha = blink(state.time, state);
  ctx.fillStyle = COLORS.dimText;
  ctx.textAlign = 'center';
  ctx.font = font(18);
  ctx.fillText('Press H to close', VIEW.w / 2, 580);
  ctx.restore();
}

function drawPaused(ctx, state) {
  overlay(ctx, 0.6);
  ctx.textAlign = 'center';
  glow(ctx, '#ffffff', 18);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(64);
  ctx.fillText('PAUSED', VIEW.w / 2, 360);
  noGlow(ctx);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = font(20, 500);
  ctx.fillText('Press P to resume', VIEW.w / 2, 410);
}

function drawGameOver(ctx, state) {
  overlay(ctx, 0.8);
  ctx.textAlign = 'center';
  glow(ctx, '#ff4d6d', 26);
  ctx.fillStyle = '#ff4d6d';
  ctx.font = font(84);
  ctx.fillText('GAME OVER', VIEW.w / 2, 220);
  noGlow(ctx);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = font(18);
  ctx.fillText('FINAL SCORE', VIEW.w / 2, 300);
  glow(ctx, '#ffd60a', 20);
  ctx.fillStyle = COLORS.gold;
  ctx.font = font(76);
  ctx.fillText(String(state.finalScore ?? state.score), VIEW.w / 2, 384);
  noGlow(ctx);
  ctx.fillStyle = COLORS.text;
  ctx.font = font(21, 600);
  ctx.fillText(
    `WAVE REACHED ${state.wave}    ·    BEST COMBO x${state.bestCombo}    ·    SHIPS DOWN ${state.kills}`,
    VIEW.w / 2,
    448,
  );
  ctx.save();
  ctx.globalAlpha = blink(state.time, state);
  ctx.fillStyle = COLORS.accent;
  ctx.font = font(24);
  ctx.fillText('PRESS R TO PLAY AGAIN', VIEW.w / 2, 540);
  ctx.restore();
}

export function draw(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);
  drawPowerups(ctx, state);
  drawEnemies(ctx, state);
  drawBullets(ctx, state);
  drawPlayer(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();

  drawHud(ctx, state);
  drawBanner(ctx, state);

  if (state.showHelp) drawHelp(ctx, state);
  else if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'paused') drawPaused(ctx, state);
  else if (state.phase === 'gameover') drawGameOver(ctx, state);

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.45, state.flash / 400)})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}
