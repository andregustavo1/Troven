import type { Plot } from './penguin';

const OUTLINE = '#1b1420';
/** Cada parte tem três tons, de cima para baixo. */
const FULL = ['#ff6b62', '#d8343c', '#9c2036'];
const EMPTY = ['#38182a', '#4a2230', '#4a2230'];
const LOST = ['#ffffff', '#ffffff', '#ffd9d6'];

/** `normal`: barra compacta dos inimigos comuns. `boss`: fina, com pontas de lança. */
export type BarStyle = 'normal' | 'boss';

/** Vida com um rastro branco da parte recém-perdida. */
export class Health {
  current: number;
  private lost = 0;
  private flash = 0;

  constructor(readonly max: number) {
    this.current = max;
  }

  damage(amount: number) {
    const before = this.current;
    this.current = Math.max(0, before - amount);
    this.lost = before - this.current;
    this.flash = 0.22;
  }

  refill() {
    this.current = this.max;
    this.flash = 0;
  }

  update(dt: number) {
    this.flash = Math.max(0, this.flash - dt);
  }

  /** (cx, top) é o meio da borda de cima. */
  draw(plot: Plot, cx: number, top: number, style: BarStyle = 'normal') {
    const jolt = this.flash > 0.12 ? 1 : 0;
    const x0 = Math.round(cx) + jolt;
    const tone = (part: number, depth: number) => {
      const set = part < this.current ? FULL : this.flash > 0 && part < this.current + this.lost ? LOST : EMPTY;
      return set[depth]!;
    };
    if (style === 'normal') this.drawNormal(plot, x0, top, tone);
    else this.drawBoss(plot, x0, top, tone);
  }

  private drawNormal(plot: Plot, cx: number, top: number, tone: (part: number, depth: number) => string) {
    const width = this.max * 9 + 1;
    const left = cx - Math.floor(width / 2);
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < width; x++) {
        const sideEdge = x === 0 || x === width - 1;
        const edge = y === 0 || y === 5;
        if (sideEdge && edge) continue;
        const color = edge || x % 9 === 0 ? OUTLINE : tone(Math.floor(x / 9), y === 1 ? 0 : y === 4 ? 2 : 1);
        plot(left + x, top + y, color);
      }
    }
  }

  private drawBoss(plot: Plot, cx: number, top: number, tone: (part: number, depth: number) => string) {
    const width = this.max * 10 + 5;
    const left = cx - Math.floor(width / 2);
    for (let y = 0; y < 7; y++) {
      const cut = Math.abs(y - 3);
      for (let x = cut; x < width - cut; x++) {
        const mark = x > 2 && x < width - 3 && x % 10 === 2;
        if (cut === 3 && !mark) continue;
        const edge = cut === 2 || x < cut + 2 || x >= width - cut - 2;
        const part = Math.min(this.max - 1, Math.max(0, Math.floor((x - 2) / 10)));
        plot(left + x, top + y, edge || mark ? OUTLINE : tone(part, y - 2));
      }
    }
  }
}
