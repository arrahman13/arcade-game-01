// Neon Void — tiny WebAudio synth for arcade sounds. No audio files:
// every effect is an oscillator or a burst of filtered noise, built on
// the first user gesture. All calls are guarded so the game never breaks
// when audio is unavailable (for example in a headless screenshot run).
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.lastShoot = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  shoot() {
    const now = performance.now();
    if (now - this.lastShoot < 70) return;
    this.lastShoot = now;
    this.tone(880, 0.07, 'square', 0.10, 440);
  }

  boom() {
    this.noise(0.28, 0.5, 900);
    this.tone(160, 0.22, 'sawtooth', 0.22, 40);
  }

  hit() {
    this.tone(220, 0.3, 'sawtooth', 0.3, 55);
    this.noise(0.18, 0.35, 600);
  }

  power() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.12, 'triangle', 0.22), i * 55);
    });
  }

  clear() {
    [392, 523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.16, 'triangle', 0.2), i * 70);
    });
  }

  wave() {
    this.tone(330, 0.14, 'triangle', 0.2, 660);
  }

  over() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.3, 'sawtooth', 0.2), i * 160);
    });
  }
}
