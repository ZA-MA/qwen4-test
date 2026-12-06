'use strict';

/** Точка входа: сборка игры и цикл requestAnimationFrame. */
window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  Input.init(game);

  let last = performance.now();
  function frame(now) {
    // ограничение dt: после сворачивания вкладки не должно быть «пакета» шагов
    const dt = clamp(now - last, 0, 100);
    last = now;
    game.frame(dt, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
});