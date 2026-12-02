// Neon Void — keyboard and mouse input. Keys are tracked as a live set
// plus a per-frame "pressed" set the game loop consumes once, so a tap
// (pause, bomb, restart) fires exactly once however long the frame is.
import { PLAYER, VIEW } from './config.js';

export function attachInput(canvas, onGesture) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: VIEW.w / 2, y: PLAYER.y, active: false };

  function normalize(e) {
    if (e.key === ' ') return ' ';
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
    const code = normalize(e);
    if (!e.repeat) pressed.add(code);
    keys.add(code);
    onGesture();
  });
  window.addEventListener('keyup', (e) => keys.delete(normalize(e)));

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * VIEW.w;
    mouse.y = ((e.clientY - rect.top) / rect.height) * VIEW.h;
    mouse.active = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    pressed.add('click');
    onGesture();
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.active = false;
  });

  return {
    keys,
    mouse,
    consume(code) {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
