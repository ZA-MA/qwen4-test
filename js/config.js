'use strict';

/** Все игровые константы в одном месте. */
const CONFIG = Object.freeze({
  COLS: 28,               // размер поля по X (в клетках)
  ROWS: 20,               // размер поля по Y (в клетках)
  CELL: 32,               // размер клетки в пикселях (логический)

  BASE_STEP_MS: 150,      // шаг змейки на 1-м уровне, мс
  MIN_STEP_MS: 65,        // самый быстрый шаг
  STEP_DECREASE_PER_LEVEL: 7,

  APPLES_PER_LEVEL: 5,    // яблок на повышение уровня

  GOLD_SPAWN_CHANCE: 0.18, // шанс появления бонуса после яблока
  GOLD_LIFETIME_MS: 7000,  // время жизни бонуса

  SCORE_APPLE: 10,
  SCORE_GOLD: 50,

  SHAKE_MS: 320,          // длительность тряски при смерти
});