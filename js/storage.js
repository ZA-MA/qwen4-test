'use strict';

/** Таблица рекордов в localStorage (топ-5). */
const Scores = {
  KEY: 'snake.neon.scores.v1',

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  },

  best() {
    const s = this.load();
    return s.length ? s[0].score : 0;
  },

  /** Добавляет результат, возвращает true если это новый рекорд. */
  submit(score) {
    const isRecord = score > this.best();
    const list = this.load();
    list.push({ score, date: new Date().toISOString().slice(0, 10) });
    list.sort((a, b) => b.score - a.score);
    list.length = Math.min(list.length, 5);
    try {
      localStorage.setItem(this.KEY, JSON.stringify(list));
    } catch { /* localStorage может быть недоступен — не критично */ }
    return isRecord;
  },
};