'use strict';

/**
 * Игровой автомат: состояния menu -> playing -> (paused) -> over.
 * Логика шагает с фиксированным интервалом (accumulator),
 * рендер interpolates между шагами — независимо от FPS монитора.
 */
class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.snake = new Snake();
    this.particles = new Particles();

    this.state = 'menu';
    this.score = 0;
    this.level = 1;
    this.applesEaten = 0;
    this.apple = null;
    this.gold = null;
    this.acc = 0;
    this.shakeUntil = 0;
    this.overAt = 0;

    this.dom = {
      score: document.getElementById('score'),
      level: document.getElementById('level'),
      best: document.getElementById('best'),
      menu: document.getElementById('overlay-menu'),
      pause: document.getElementById('overlay-pause'),
      over: document.getElementById('overlay-over'),
      finalScore: document.getElementById('final-score'),
      newRecord: document.getElementById('new-record'),
      menuBest: document.getElementById('menu-best'),
      muteHint: document.getElementById('mute-hint'),
    };

    this.setupCanvas();
    window.addEventListener('resize', () => this.setupCanvas());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.togglePause();
    });

    this.resetRun();
    this.refreshBest();
  }

  get W() { return CONFIG.COLS * CONFIG.CELL; }
  get H() { return CONFIG.ROWS * CONFIG.CELL; }

  get stepMs() {
    return Math.max(
      CONFIG.MIN_STEP_MS,
      CONFIG.BASE_STEP_MS - (this.level - 1) * CONFIG.STEP_DECREASE_PER_LEVEL
    );
  }

  /** Учёт devicePixelRatio — картинка чёткая на ретине. */
  setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.W * dpr;
    this.canvas.height = this.H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resetRun() {
    this.snake.reset();
    this.score = 0;
    this.level = 1;
    this.applesEaten = 0;
    this.gold = null;
    this.acc = 0;
    this.particles.list.length = 0;
    this.apple = this.spawnFood();
    this.updateHud();
  }

  refreshBest() {
    const best = Scores.best();
    this.dom.best.textContent = best;
    this.dom.menuBest.textContent = best > 0 ? `Твой рекорд: ${best}` : '';
  }

  occupied(x, y) {
    if (this.snake.cells.some((c) => c.x === x && c.y === y)) return true;
    if (this.apple && this.apple.x === x && this.apple.y === y) return true;
    if (this.gold && this.gold.x === x && this.gold.y === y) return true;
    return false;
  }

  /** Случажная свободная клетка. */
  spawnFood() {
    for (;;) {
      const x = randInt(CONFIG.COLS);
      const y = randInt(CONFIG.ROWS);
      if (!this.occupied(x, y)) return { x, y };
    }
  }

  // ---------- Управление состояниями ----------

  start() {
    this.resetRun();
    this.state = 'playing';
    this.showOverlay(null);
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.showOverlay('pause');
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.showOverlay(null);
    }
  }

  toggleMute() {
    AudioFX.muted = !AudioFX.muted;
    this.dom.muteHint.textContent = AudioFX.muted ? 'M — звук выкл.' : 'M — звук';
  }

  showOverlay(which) {
    this.dom.menu.classList.toggle('hidden', which !== 'menu');
    this.dom.pause.classList.toggle('hidden', which !== 'pause');
    this.dom.over.classList.toggle('hidden', which !== 'over');
  }

  die() {
    this.state = 'over';
    this.overAt = performance.now();
    this.shakeUntil = this.overAt + CONFIG.SHAKE_MS;
    AudioFX.die();

    const head = this.snake.cells[0];
    this.particles.burst(
      (head.x + 0.5) * CONFIG.CELL,
      (head.y + 0.5) * CONFIG.CELL,
      '#ff5252', 30, 220
    );

    const isRecord = Scores.submit(this.score);
    this.dom.finalScore.textContent = this.score;
    this.dom.newRecord.classList.toggle('hidden', !isRecord);
    this.refreshBest();
    this.showOverlay('over');
  }

  // ---------- Ввод ----------

  pushDirection(d) {
    if (this.state === 'menu') this.start();
    else if (this.state === 'over') {
      // защита от случайного мгновенного рестарта
      if (performance.now() - this.overAt > 400) this.start();
      return;
    }
    if (this.state !== 'playing') return;
    if (this.snake.pushDirection(d)) AudioFX.turn();
  }

  /** Enter / пробел / тап. */
  primaryAction() {
    if (this.state === 'menu') this.start();
    else if (this.state === 'over') {
      if (performance.now() - this.overAt > 400) this.start();
    } else {
      this.togglePause();
    }
  }

  // ---------- Игровой цикл ----------

  tick(now) {
    const res = this.snake.step();
    if (res.type === 'dead') {
      this.die();
      return;
    }
    const head = res.head;

    if (head.x === this.apple.x && head.y === this.apple.y) {
      this.score += CONFIG.SCORE_APPLE;
      this.applesEaten++;
      this.snake.grow(1);
      AudioFX.eat();
      this.particles.burst((head.x + 0.5) * CONFIG.CELL, (head.y + 0.5) * CONFIG.CELL, '#ff6b6b', 16);
      this.apple = this.spawnFood();

      if (this.applesEaten % CONFIG.APPLES_PER_LEVEL === 0) {
        this.level++;
        AudioFX.level();
      }
      if (!this.gold && Math.random() < CONFIG.GOLD_SPAWN_CHANCE) {
        const cell = this.spawnFood();
        this.gold = { x: cell.x, y: cell.y, expires: now + CONFIG.GOLD_LIFETIME_MS };
      }
      this.updateHud();
    } else if (this.gold && head.x === this.gold.x && head.y === this.gold.y) {
      this.score += CONFIG.SCORE_GOLD;
      AudioFX.gold();
      this.particles.burst((head.x + 0.5) * CONFIG.CELL, (head.y + 0.5) * CONFIG.CELL, '#ffd75e', 26);
      this.gold = null;
      this.updateHud();
    }
  }

  updateHud() {
    this.dom.score.textContent = this.score;
    this.dom.level.textContent = this.level;
  }

  /** Вызывается каждый кадр из requestAnimationFrame. */
  frame(dt, now) {
    this.particles.update(Math.min(dt, 100) / 1000);

    if (this.state === 'playing') {
      this.acc += dt;
      let guard = 0;
      while (this.acc >= this.stepMs && guard++ < 8) {
        this.acc -= this.stepMs;
        this.tick(now);
        if (this.state !== 'playing') {
          this.acc = 0;
          break;
        }
      }
      if (this.gold && now > this.gold.expires) this.gold = null;
    }

    this.render(now);
  }

  render(now) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    let ox = 0;
    let oy = 0;
    if (now < this.shakeUntil) {
      const k = (this.shakeUntil - now) / CONFIG.SHAKE_MS;
      ox = (Math.random() - 0.5) * 10 * k;
      oy = (Math.random() - 0.5) * 10 * k;
    }

    ctx.save();
    ctx.translate(ox, oy);
    Renderer.drawBoard(ctx);
    Renderer.drawApple(ctx, this.apple, now);
    if (this.gold) Renderer.drawGold(ctx, this.gold, now);
    const alpha = this.state === 'playing' ? clamp(this.acc / this.stepMs, 0, 1) : 0;
    Renderer.drawSnake(ctx, this.snake, alpha, this.state === 'over');
    this.particles.draw(ctx);
    ctx.restore();
  }
}