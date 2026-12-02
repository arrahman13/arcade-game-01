// Neon Void — the world update: movement, firing, the wave director,
// collisions, power-ups and the game-over trigger. Pure logic over the
// state object; it knows nothing about drawing or the DOM.
import { COMBO, ENEMY_TYPES, PLAYER, POWERUP_TYPES, VIEW, WAVES } from './config.js';
import { addScore, burst, resetCombo } from './state.js';
import { chance, pick, range } from './random.js';

export function spawnEnemy(state, type, x, y) {
  const def = ENEMY_TYPES[type];
  state.enemies.push({
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: def.hp,
    maxHp: def.hp,
    r: def.radius,
    t: range(state.rng, 0, Math.PI * 2),
    fireIn: range(state.rng, 1200, 2400),
    score: def.score,
    color: def.color,
    glow: def.glow,
  });
}

export function beginWave(state, n) {
  state.wave = n;
  const count = WAVES.baseCount + WAVES.perWave * n;
  const queue = [];
  for (let i = 0; i < count; i++) {
    const roll = state.rng();
    if (n >= 3 && roll < 0.14) queue.push('bulwark');
    else if (n >= 2 && roll < 0.42) queue.push('weaver');
    else queue.push('darter');
  }
  state.spawnQueue = queue;
  state.spawnIn = 500;
  state.banner = {
    text: `WAVE ${n}`,
    sub: n === 1 ? 'clear the void' : 'they keep coming',
    until: state.time + 1800,
  };
}

function killEnemy(state, enemy, sfx) {
  addScore(state, enemy.score);
  state.kills += 1;
  burst(state, enemy.x, enemy.y, enemy.color, enemy.type === 'bulwark' ? 26 : 14, 260);
  burst(state, enemy.x, enemy.y, '#ffffff', 6, 180);
  sfx.boom();
  if (chance(state.rng, 0.15)) {
    const kind = pick(state.rng, ['spread', 'spread', 'rapid', 'rapid', 'shield']);
    state.powerups.push({ kind, x: enemy.x, y: enemy.y, vy: 46, r: 14 });
  }
}

function damageEnemy(state, enemy, dmg, sfx) {
  enemy.hp -= dmg;
  if (enemy.hp <= 0) {
    const idx = state.enemies.indexOf(enemy);
    if (idx >= 0) state.enemies.splice(idx, 1);
    killEnemy(state, enemy, sfx);
    return true;
  }
  return false;
}

function playerHit(state, sfx) {
  const p = state.player;
  if (!p.alive || state.time < p.invulnUntil) return;
  if (p.shield) {
    p.shield = false;
    p.invulnUntil = state.time + 1200;
    burst(state, p.x, p.y, POWERUP_TYPES.shield.color, 18, 240);
    sfx.hit();
    return;
  }
  state.lives -= 1;
  resetCombo(state);
  burst(state, p.x, p.y, '#ff4d6d', 30, 320);
  state.shake = 16;
  state.flash = 160;
  sfx.hit();
  if (state.lives <= 0) {
    state.lives = 0;
    p.alive = false;
    state.phase = 'gameover';
    state.finalScore = state.score;
    burst(state, p.x, p.y, '#00f5d4', 46, 380);
    sfx.over();
    return;
  }
  p.invulnUntil = state.time + PLAYER.invulnMs;
}

function fireBomb(state, sfx) {
  if (state.bombs <= 0) return;
  state.bombs -= 1;
  state.flash = 220;
  state.shake = 10;
  for (const b of state.bullets) {
    if (!b.friendly) burst(state, b.x, b.y, '#ff4d6d', 3, 120);
  }
  state.bullets = state.bullets.filter((b) => b.friendly);
  for (const enemy of [...state.enemies]) damageEnemy(state, enemy, 2, sfx);
  sfx.boom();
}

export function update(state, dtMs, input, sfx) {
  const dt = dtMs / 1000;
  state.time += dtMs;

  for (const s of state.stars) {
    s.y += s.z * 14 * dt;
    if (s.y > VIEW.h) {
      s.y = -2;
      s.x = state.rng() * VIEW.w;
    }
  }
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.985;
    pt.vy *= 0.985;
    pt.life -= dtMs;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dtMs * 0.03);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dtMs);
  if (state.banner && state.time > state.banner.until) state.banner = null;
  if (state.phase !== 'playing') return;

  const p = state.player;

  if (state.combo > 1) {
    state.comboMsLeft -= dtMs;
    if (state.comboMsLeft <= 0) resetCombo(state);
  }
  if (p.spreadUntil && state.time > p.spreadUntil) p.spreadUntil = 0;
  if (p.rapidUntil && state.time > p.rapidUntil) p.rapidUntil = 0;

  // --- player movement: keys, plus easing toward the mouse when it moves.
  let mx = 0;
  let my = 0;
  if (input.keys.has('ArrowLeft') || input.keys.has('a')) mx -= 1;
  if (input.keys.has('ArrowRight') || input.keys.has('d')) mx += 1;
  if (input.keys.has('ArrowUp') || input.keys.has('w')) my -= 1;
  if (input.keys.has('ArrowDown') || input.keys.has('s')) my += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * PLAYER.speed * dt;
    p.y += (my / len) * PLAYER.speed * dt;
    input.mouse.active = false;
  } else if (input.mouse.active) {
    p.x += (input.mouse.x - p.x) * Math.min(1, dt * 14);
    p.y += (input.mouse.y - p.y) * Math.min(1, dt * 14);
  }
  p.x = Math.max(28, Math.min(VIEW.w - 28, p.x));
  p.y = Math.max(120, Math.min(VIEW.h - 30, p.y));

  // --- firing (auto-fire; rapid shortens the interval).
  p.fireIn -= dtMs;
  const interval = p.rapidUntil > state.time ? PLAYER.rapidInterval * 1000 : PLAYER.fireInterval * 1000;
  if (p.fireIn <= 0 && p.alive) {
    p.fireIn = interval;
    const spread = p.spreadUntil > state.time;
    const shots = spread ? [-0.16, 0, 0.16] : [0];
    for (const angle of shots) {
      state.bullets.push({
        x: p.x,
        y: p.y - 20,
        vx: Math.sin(angle) * 720,
        vy: -Math.cos(angle) * 720,
        r: 4,
        friendly: true,
        dmg: 1,
      });
    }
    sfx.shoot();
  }

  if (input.consume(' ') || input.consume('click')) fireBomb(state, sfx);

  // --- wave director: trickle the queue in, then the clear bonus.
  if (state.spawnQueue.length > 0) {
    state.spawnIn -= dtMs;
    if (state.spawnIn <= 0) {
      const type = state.spawnQueue.shift();
      spawnEnemy(state, type, range(state.rng, 70, VIEW.w - 70), -30);
      state.spawnIn = Math.max(200, 680 - state.wave * 35);
    }
  } else if (state.enemies.length === 0 && state.wave > 0) {
    if (!state.waveBreakUntil) {
      state.score += WAVES.clearBonus;
      state.banner = { text: `WAVE ${state.wave} CLEAR`, sub: `+${WAVES.clearBonus} bonus`, until: state.time + 2000 };
      state.waveBreakUntil = state.time + WAVES.breakMs;
      sfx.clear();
    } else if (state.time >= state.waveBreakUntil) {
      state.waveBreakUntil = 0;
      beginWave(state, state.wave + 1);
      sfx.wave();
    }
  }

  // --- enemies: drift patterns, bulwarks shoot back from wave 3.
  for (const e of state.enemies) {
    e.t += dt;
    const def = ENEMY_TYPES[e.type];
    if (e.type === 'darter') {
      e.vy = def.speed;
      e.vx = Math.sin(e.t * 3.2) * 70;
    } else if (e.type === 'weaver') {
      e.vy = def.speed;
      e.vx = Math.sin(e.t * 2.1) * 150;
    } else {
      e.vy = def.speed;
      e.vx = Math.sin(e.t * 1.2) * 40;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.x < e.r) e.x = e.r;
    if (e.x > VIEW.w - e.r) e.x = VIEW.w - e.r;
    if (e.type === 'bulwark' && state.wave >= 3 && e.y > 0 && e.y < 420) {
      e.fireIn -= dtMs;
      if (e.fireIn <= 0) {
        e.fireIn = range(state.rng, 1500, 2300);
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const len = Math.hypot(dx, dy) || 1;
        state.bullets.push({
          x: e.x,
          y: e.y + e.r,
          vx: (dx / len) * 265,
          vy: (dy / len) * 265,
          r: 5,
          friendly: false,
          dmg: 1,
        });
      }
    }
  }
  state.enemies = state.enemies.filter((e) => e.y < VIEW.h + 60);

  // --- bullets move.
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  state.bullets = state.bullets.filter((b) => b.y > -24 && b.y < VIEW.h + 24 && b.x > -24 && b.x < VIEW.w + 24);

  // --- power-ups drift down and get collected.
  for (const pu of state.powerups) pu.y += pu.vy * dt;
  state.powerups = state.powerups.filter((pu) => pu.y < VIEW.h + 20);
  for (const pu of [...state.powerups]) {
    const dx = pu.x - p.x;
    const dy = pu.y - p.y;
    if (p.alive && Math.hypot(dx, dy) < pu.r + PLAYER.radius) {
      const def = POWERUP_TYPES[pu.kind];
      if (pu.kind === 'spread') p.spreadUntil = state.time + def.seconds * 1000;
      if (pu.kind === 'rapid') p.rapidUntil = state.time + def.seconds * 1000;
      if (pu.kind === 'shield') p.shield = true;
      state.powerups.splice(state.powerups.indexOf(pu), 1);
      state.banner = { text: def.text, sub: '', until: state.time + 1300 };
      burst(state, pu.x, pu.y, def.color, 16, 220);
      sfx.power();
    }
  }

  // --- collisions: friendly fire vs enemies.
  for (const b of [...state.bullets]) {
    if (!b.friendly) continue;
    for (const e of [...state.enemies]) {
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      if (dx * dx + dy * dy < (b.r + e.r) * (b.r + e.r)) {
        state.bullets.splice(state.bullets.indexOf(b), 1);
        damageEnemy(state, e, b.dmg, sfx);
        break;
      }
    }
  }

  // --- collisions: anything hostile vs the player.
  if (p.alive && state.time >= p.invulnUntil) {
    let hit = false;
    for (const b of state.bullets) {
      if (b.friendly) continue;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      if (dx * dx + dy * dy < (b.r + PLAYER.radius - 3) * (b.r + PLAYER.radius - 3)) {
        hit = true;
        break;
      }
    }
    if (!hit) {
      for (const e of state.enemies) {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (dx * dx + dy * dy < (e.r + PLAYER.radius - 4) * (e.r + PLAYER.radius - 4)) {
          hit = true;
          break;
        }
      }
    }
    if (hit) playerHit(state, sfx);
  }
}
