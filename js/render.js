'use strict';

/** Отрисовка на canvas: поле, еда, змейка. Логика здесь отсутствует. */
const Renderer = {
  cell: CONFIG.CELL,

  /** Клетка -> центр в пикселях. */
  px(c) {
    return { x: (c.x + 0.5) * this.cell, y: (c.y + 0.5) * this.cell };
  },

  drawBoard(ctx) {
    const W = CONFIG.COLS * this.cell;
    const H = CONFIG.ROWS * this.cell;
    ctx.fillStyle = '#10161f';
    ctx.fillRect(0, 0, W, H);
    // лёгкая шахматная сетка
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    for (let y = 0; y < CONFIG.ROWS; y++) {
      for (let x = 0; x < CONFIG.COLS; x++) {
        if ((x + y) % 2 === 0) ctx.fillRect(x * this.cell, y * this.cell, this.cell, this.cell);
      }
    }
  },

  drawApple(ctx, apple, now) {
    const c = this.px(apple);
    const r = this.cell * 0.30 + Math.sin(now / 280) * 1.2;
    const g = ctx.createRadialGradient(c.x - r * 0.35, c.y - r * 0.35, r * 0.2, c.x, c.y, r);
    g.addColorStop(0, '#ff8a80');
    g.addColorStop(1, '#d32f2f');
    ctx.shadowColor = 'rgba(255, 80, 80, 0.55)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(c.x - r * 0.35, c.y - r * 0.4, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  },

  drawGold(ctx, gold, now) {
    const c = this.px(gold);
    const remain = clamp((gold.expires - now) / CONFIG.GOLD_LIFETIME_MS, 0, 1);
    const pulse = 1 + Math.sin(now / 120) * 0.08;

    // кольцо оставшегося времени
    ctx.strokeStyle = 'rgba(255, 215, 94, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(c.x, c.y, this.cell * 0.46, -Math.PI / 2, -Math.PI / 2 + remain * Math.PI * 2);
    ctx.stroke();

    // звезда
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(now / 700);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd75e';
    ctx.shadowColor = 'rgba(255, 215, 94, 0.9)';
    ctx.shadowBlur = 14;
    this.traceStar(ctx, 0, 0, 5, this.cell * 0.30, this.cell * 0.13);
    ctx.fill();
    ctx.restore();
  },

  traceStar(ctx, cx, cy, spikes, outer, inner) {
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  },

  /**
   * Змейка рисуется одной скруглённой линией.
   * alpha ∈ [0,1) — доля прогресса до следующего тика: голова визуально
   * «выезжает» в новую клетку, хвост — «втягивается» из старой,
   * поэтому движение выглядит плавным, а не рывками.
   */
  drawSnake(ctx, snake, alpha, dead) {
    const cells = snake.cells;
    const pts = [];

    if (cells.length === 1) {
      pts.push(this.px(cells[0]));
    } else {
      // голова
      pts.push(this.px({
        x: lerp(cells[1].x, cells[0].x, alpha),
        y: lerp(cells[1].y, cells[0].y, alpha),
      }));
      // середина
      for (let i = 1; i < cells.length - 1; i++) pts.push(this.px(cells[i]));
      // хвост
      if (!snake.growing) {
        const tail = cells[cells.length - 1];
        const prev = cells[cells.length - 2];
        pts.push(this.px({
          x: lerp(tail.x, prev.x, alpha),
          y: lerp(tail.y, prev.y, alpha),
        }));
      } else {
        pts.push(this.px(cells[cells.length - 1]));
      }
    }

    const head = pts[0];
    const tail = pts[pts.length - 1];
    const grad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
    if (dead) {
      grad.addColorStop(0, '#98a2ad');
      grad.addColorStop(1, '#3a434e');
    } else {
      grad.addColorStop(0, '#54ffa1');
      grad.addColorStop(1, '#0f7a3d');
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // свечение
    ctx.strokeStyle = dead ? 'rgba(150,160,170,0.12)' : 'rgba(57,255,136,0.16)';
    ctx.lineWidth = this.cell * 0.98;
    this.tracePath(ctx, pts);
    ctx.stroke();

    // тело
    ctx.strokeStyle = grad;
    ctx.lineWidth = this.cell * 0.72;
    this.tracePath(ctx, pts);
    ctx.stroke();

    if (!dead) this.drawEyes(ctx, head, snake.dir);
  },

  tracePath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  },

  drawEyes(ctx, head, dir) {
    const c = this.cell;
    const px = -dir.y; // перпендикуляр
    const py = dir.x;
    for (const side of [-1, 1]) {
      const ex = head.x + dir.x * c * 0.16 + px * side * c * 0.15;
      const ey = head.y + dir.y * c * 0.16 + py * side * c * 0.15;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, ey, c * 0.10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b0f14';
      ctx.beginPath();
      ctx.arc(ex + dir.x * c * 0.035, ey + dir.y * c * 0.035, c * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  },
};