'use strict';

/** Простая система частиц для эффектов поедания/смерти. */
class Particles {
  constructor() {
    this.list = [];
  }

  burst(x, y, color, count = 18, speed = 150) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const vel = speed * (0.3 + Math.random());
      this.list.push({
        x, y,
        vx: Math.cos(angle) * vel,
        vy: Math.sin(angle) * vel,
        age: 0,
        life: 0.45 + Math.random() * 0.4,
        r: 1.5 + Math.random() * 3,
        color,
      });
    }
  }

  update(dtSec) {
    for (const p of this.list) {
      p.age += dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vx *= 0.90;
      p.vy *= 0.90;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const k = 1 - p.age / p.life;
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, p.r * k), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}