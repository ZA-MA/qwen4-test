'use strict';

/**
 * Звук через Web Audio API — без внешних файлов.
 * AudioContext создаётся лениво, при первом взаимодействии (требование браузеров).
 */
const AudioFX = {
  ctx: null,
  muted: false,

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch { /* нет звука — не критично */ }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, dur, type = 'sine', vol = 0.18, slide = 0, delay = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },

  eat()   { this.tone(520, 0.09, 'square', 0.14, 200); },
  gold()  { this.tone(660, 0.10, 'triangle', 0.18, 220); this.tone(990, 0.12, 'triangle', 0.16, 220, 0.09); },
  level() { this.tone(440, 0.08, 'square', 0.10, 120); this.tone(587, 0.10, 'square', 0.10, 160, 0.08); },
  die()   { this.tone(240, 0.45, 'sawtooth', 0.22, -180); },
  turn()  { this.tone(300, 0.03, 'sine', 0.05, 60); },
};