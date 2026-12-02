// Neon Void — tuning constants. One place for every number the game
// balances on, so difficulty and feel can be tuned without hunting
// through the update and render code.
export const VIEW = { w: 1280, h: 720 };

export const PLAYER = {
  y: 648,
  speed: 540,
  radius: 15,
  fireInterval: 0.16,
  rapidInterval: 0.085,
  invulnMs: 2000,
  maxLives: 3,
  maxBombs: 3,
};

export const ENEMY_TYPES = {
  darter: { hp: 1, radius: 13, speed: 165, score: 100, color: '#ff4d6d', glow: '#ff8fa3' },
  weaver: { hp: 2, radius: 18, speed: 115, score: 200, color: '#ffb703', glow: '#ffd60a' },
  bulwark: { hp: 4, radius: 26, speed: 58, score: 400, color: '#c77dff', glow: '#e0aaff' },
};

export const POWERUP_TYPES = {
  spread: { color: '#4cc9f0', label: 'S', seconds: 12, text: 'SPREAD SHOT' },
  rapid: { color: '#80ed99', label: 'R', seconds: 10, text: 'RAPID FIRE' },
  shield: { color: '#ffd60a', label: 'H', seconds: 0, text: 'SHIELD UP' },
};

export const COMBO = { max: 8, windowMs: 2600 };

export const WAVES = { baseCount: 5, perWave: 2, clearBonus: 500, breakMs: 2600 };

export const COLORS = {
  bgTop: '#04041a',
  bgBottom: '#0b0b33',
  nebulaA: 'rgba(112, 26, 117, 0.20)',
  nebulaB: 'rgba(13, 110, 139, 0.18)',
  hudPanel: 'rgba(4, 6, 28, 0.62)',
  hudLine: 'rgba(120, 200, 255, 0.35)',
  text: '#eaf6ff',
  dimText: '#9db8d6',
  score: '#ffffff',
  accent: '#00f5d4',
  danger: '#ff4d6d',
  gold: '#ffd60a',
};
