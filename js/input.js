'use strict';

/** Клавиатура + свайпы. Звук будится при первом взаимодействии. */
const Input = {
  init(game) {
    const DIRS = {
      ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
    };

    window.addEventListener('keydown', (e) => {
      AudioFX.ensure();
      if (DIRS[e.code]) {
        e.preventDefault();
        game.pushDirection(DIRS[e.code]);
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        game.primaryAction();
        return;
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        game.togglePause();
        return;
      }
      if (e.code === 'KeyM') game.toggleMute();
    });

    let touchStart = null;
    window.addEventListener('touchstart', (e) => {
      AudioFX.ensure();
      touchStart = e.touches[0];
      if (game.state !== 'playing') game.primaryAction();
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!touchStart) return;
      const t = e.touches[0];
      const dx = t.clientX - touchStart.clientX;
      const dy = t.clientY - touchStart.clientY;
      if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
      const dir = Math.abs(dx) > Math.abs(dy)
        ? { x: Math.sign(dx), y: 0 }
        : { x: 0, y: Math.sign(dy) };
      game.pushDirection(dir);
      touchStart = t;
    }, { passive: true });
  },
};