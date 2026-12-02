// Neon Void — bootstrap and the frame loop. It reads the URL for a
// staged screenshot (?shot=<name>&seed=<n>), otherwise opens on the title
// screen; it owns the phase keys (start, pause, mute, help, restart) and
// hands the live update to world.js and every pixel to render.js.
import { createState, startRun } from './state.js';
import { beginWave, update } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { Sfx } from './audio.js';
import { applyShot } from './shots.js';
import { hashSeed } from './random.js';

const params = new URLSearchParams(location.search);
const seedText = params.get('seed') || String(Date.now());
const seed = Number(seedText) || hashSeed(seedText);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createState(seed);
const sfx = new Sfx();
const input = attachInput(canvas, () => sfx.unlock());
window.__game = { state };

if (shot) applyShot(state, shot);

function startPlaying() {
  sfx.unlock();
  startRun(state);
  beginWave(state, 1);
  sfx.wave();
}

function handlePhaseKeys() {
  if (input.consume('m')) sfx.muted = !sfx.muted;
  if (input.consume('h')) state.showHelp = !state.showHelp;
  if (state.showHelp) return;

  if (state.phase === 'title') {
    if (input.consume('Enter') || input.consume('click') || input.consume(' ')) startPlaying();
    return;
  }
  if (state.phase === 'playing') {
    if (input.consume('p') || input.consume('P')) state.phase = 'paused';
    return;
  }
  if (state.phase === 'paused') {
    if (input.consume('p') || input.consume('P') || input.consume('Enter')) state.phase = 'playing';
    return;
  }
  if (state.phase === 'gameover') {
    if (input.consume('r') || input.consume('R') || input.consume('Enter')) startPlaying();
  }
}

let last = performance.now();
let ready = false;

function frame(now) {
  const dt = Math.min(33, now - last);
  last = now;
  if (!state.shotMode) {
    handlePhaseKeys();
    if (state.phase === 'playing') update(state, dt, input, sfx);
    else state.time += dt;
  }
  draw(ctx, state);
  input.endFrame();
  if (!ready) {
    ready = true;
    window.__NEON_READY__ = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
