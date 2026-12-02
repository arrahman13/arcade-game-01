// Neon Void — the single game-state factory. Everything the update and
// render code needs lives in this one object, so a fresh run, a staged
// screenshot and a restart all start from the same clean shape.
import { COMBO, PLAYER, VIEW } from './config.js';
import { mulberry32, range } from './random.js';

export function createState(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng() * VIEW.w,
      y: rng() * VIEW.h,
      z: 0.25 + rng() * 0.75,
      tw: rng() * Math.PI * 2,
    });
  }
  return {
    seed,
    rng,
    time: 0,
    phase: 'title', // title | playing | paused | gameover
    showHelp: false,
    score: 0,
    lives: PLAYER.maxLives,
    wave: 0,
    combo: 1,
    comboMsLeft: 0,
    bestCombo: 1,
    bombs: PLAYER.maxBombs,
    kills: 0,
    player: {
      x: VIEW.w / 2,
      y: PLAYER.y,
      fireIn: 0,
      invulnUntil: 0,
      spreadUntil: 0,
      rapidUntil: 0,
      shield: false,
      alive: true,
    },
    enemies: [],
    bullets: [],
    particles: [],
    powerups: [],
    stars,
    spawnQueue: [],
    spawnIn: 0,
    waveBreakUntil: 0,
    banner: null,
    shake: 0,
    flash: 0,
    shotMode: null,
  };
}

export function startRun(state) {
  const fresh = createState(state.seed);
  fresh.phase = 'playing';
  fresh.wave = 1;
  Object.assign(state, fresh);
  state.banner = { text: 'WAVE 1', sub: 'clear the void', until: state.time + 1800 };
}

export function addScore(state, base) {
  const gained = base * state.combo;
  state.score += gained;
  state.comboMsLeft = COMBO.windowMs;
  if (state.combo < COMBO.max) state.combo += 1;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  return gained;
}

export function resetCombo(state) {
  state.combo = 1;
  state.comboMsLeft = 0;
}

export function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = state.rng() * Math.PI * 2;
    const v = range(state.rng, speed * 0.3, speed);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: range(state.rng, 350, 800),
      maxLife: 800,
      color,
      size: range(state.rng, 1.5, 3.5),
    });
  }
}
