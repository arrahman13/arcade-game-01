// Neon Void — deterministic screenshot staging. When the page is opened
// with ?shot=<name>&seed=<n>, the game is frozen in a composed state so
// the screenshots are real renders of the game's own code, repeatable
// shot for shot. Live play never touches this module.
import { VIEW } from './config.js';
import { spawnEnemy } from './world.js';
import { burst } from './state.js';
import { range } from './random.js';

function addBullets(state, list) {
  for (const [x, y, vx, vy, friendly] of list) {
    state.bullets.push({ x, y, vx, vy, r: friendly ? 4 : 5, friendly, dmg: 1 });
  }
}

export function applyShot(state, name) {
  state.phase = 'playing';
  state.time = 1200;
  state.shotMode = name;
  state.banner = null;
  const p = state.player;

  if (name === 'cover') {
    state.wave = 2;
    state.score = 2450;
    state.combo = 3;
    state.comboMsLeft = 2000;
    state.bestCombo = 3;
    state.lives = 3;
    state.bombs = 2;
    p.x = 640;
    p.y = 648;
    p.spreadUntil = state.time + 8000;
    spawnEnemy(state, 'darter', 300, 200);
    spawnEnemy(state, 'darter', 520, 140);
    spawnEnemy(state, 'weaver', 770, 180);
    spawnEnemy(state, 'weaver', 980, 250);
    spawnEnemy(state, 'bulwark', 640, 110);
    addBullets(state, [
      [640, 520, 0, -720, true],
      [624, 540, -115, -710, true],
      [656, 540, 115, -710, true],
      [640, 470, 0, -720, true],
      [300, 260, 0, -720, true],
    ]);
    state.powerups.push({ kind: 'spread', x: 880, y: 400, vy: 0, r: 14 });
    state.banner = { text: 'WAVE 2', sub: '', until: state.time + 900 };
    return;
  }

  if (name === 'wave') {
    state.wave = 5;
    state.score = 12300;
    state.combo = 5;
    state.comboMsLeft = 1700;
    state.bestCombo = 5;
    state.lives = 2;
    state.bombs = 1;
    p.x = 420;
    p.y = 620;
    p.shield = true;
    spawnEnemy(state, 'darter', 200, 150);
    spawnEnemy(state, 'darter', 430, 230);
    spawnEnemy(state, 'weaver', 620, 140);
    spawnEnemy(state, 'weaver', 850, 210);
    spawnEnemy(state, 'bulwark', 1050, 130);
    spawnEnemy(state, 'bulwark', 180, 320);
    addBullets(state, [
      [420, 500, 0, -720, true],
      [420, 450, 0, -720, true],
      [620, 300, -40, 260, false],
      [1050, 260, -60, 250, false],
      [850, 330, 30, 260, false],
    ]);
    burst(state, 980, 300, '#ffb703', 12, 200);
    return;
  }

  if (name === 'frenzy') {
    state.wave = 8;
    state.score = 18450;
    state.combo = 8;
    state.comboMsLeft = 2400;
    state.bestCombo = 8;
    state.lives = 2;
    state.bombs = 3;
    p.x = 640;
    p.y = 640;
    p.spreadUntil = state.time + 9000;
    p.rapidUntil = state.time + 6000;
    for (let i = 0; i < 8; i++) {
      const type = i % 3 === 0 ? 'bulwark' : i % 3 === 1 ? 'weaver' : 'darter';
      spawnEnemy(state, type, range(state.rng, 90, VIEW.w - 90), range(state.rng, 90, 320));
    }
    addBullets(state, [
      [640, 520, 0, -720, true],
      [624, 540, -115, -710, true],
      [656, 540, 115, -710, true],
      [640, 470, 0, -720, true],
      [624, 490, -115, -710, true],
      [656, 490, 115, -710, true],
      [300, 300, 40, 250, false],
      [980, 280, -50, 260, false],
      [760, 350, 0, 260, false],
    ]);
    burst(state, 500, 220, '#ff4d6d', 22, 300);
    burst(state, 820, 180, '#ffb703', 18, 260);
    return;
  }

  if (name === 'gameover') {
    state.phase = 'gameover';
    state.wave = 9;
    state.score = 24680;
    state.finalScore = 24680;
    state.bestCombo = 8;
    state.kills = 47;
    state.lives = 0;
    state.bombs = 0;
    p.alive = false;
    spawnEnemy(state, 'darter', 260, 180);
    spawnEnemy(state, 'weaver', 1020, 220);
    spawnEnemy(state, 'bulwark', 640, 140);
    burst(state, 640, 620, '#00f5d4', 20, 260);
    burst(state, 640, 620, '#ff4d6d', 14, 220);
    return;
  }

  state.phase = 'title';
}
