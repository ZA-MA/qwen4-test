'use strict';

/**
 * Логика змейки: движение по сетке с очередью поворотов.
 * Очередь на 2 направления позволяет быстро «вписаться» в двойной поворот,
 * при этом разворот на 180° и дубликаты отбрасываются.
 */
class Snake {
  constructor() {
    this.cols = CONFIG.COLS;
    this.rows = CONFIG.ROWS;
    this.reset();
  }

  reset() {
    const cy = Math.floor(this.rows / 2);
    const cx = Math.floor(this.cols / 4);
    // голова — первая в массиве
    this.cells = [
      { x: cx, y: cy },
      { x: cx - 1, y: cy },
      { x: cx - 2, y: cy },
    ];
    this.dir = { x: 1, y: 0 };
    this.queue = [];
    this.pendingGrow = 0;
  }

  get growing() {
    return this.pendingGrow > 0;
  }

  grow(n = 1) {
    this.pendingGrow += n;
  }

  /** Ставит направление в очередь. Возвращает true, если принято. */
  pushDirection(d) {
    const last = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
    if (d.x === -last.x && d.y === -last.y) return false; // разворот запрещён
    if (d.x === last.x && d.y === last.y) return false;   // дубликат
    if (this.queue.length >= 2) return false;
    this.queue.push(d);
    return true;
  }

  /**
   * Один логический шаг.
   * @returns {{type: 'moved'|'dead', head: {x:number,y:number}}}
   */
  step() {
    if (this.queue.length) this.dir = this.queue.shift();

    const head = this.cells[0];
    const nh = { x: head.x + this.dir.x, y: head.y + this.dir.y };

    // Столкновение с собой. Если хвост сейчас уйдёт (не растём),
    // клетка хвоста свободна — классическое правило.
    const limit = this.pendingGrow > 0 ? this.cells.length : this.cells.length - 1;
    for (let i = 0; i < limit; i++) {
      if (this.cells[i].x === nh.x && this.cells[i].y === nh.y) {
        return { type: 'dead', head: nh };
      }
    }

    // Столкновение со стеной
    if (nh.x < 0 || nh.y < 0 || nh.x >= this.cols || nh.y >= this.rows) {
      return { type: 'dead', head: nh };
    }

    this.cells.unshift(nh);
    if (this.pendingGrow > 0) this.pendingGrow--;
    else this.cells.pop();

    return { type: 'moved', head: nh };
  }
}