import type { Plot } from './penguin';

const OUTLINE = '#1b1420';
/** Cada parte tem três tons, de cima para baixo. */
const FULL = ['#ff6b62', '#d8343c', '#9c2036'];
const EMPTY = ['#38182a', '#4a2230', '#4a2230'];
const LOST = ['#ffffff', '#ffffff', '#ffd9d6'];

/** Segundos que o inimigo fica atordoado quando um parry perfeito devolve o golpe dele: não perde vida, mas perde o ataque. */
export const STUN = 0.5;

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

  /** Largura de cada parte: encolhe quando a vida é grande, para a barra caber na tela. */
  private get part() {
    return Math.max(3, Math.min(10, Math.floor(150 / this.max)));
  }

  private get width() {
    return this.max * this.part + 5;
  }

  /** Meio da barra de quem está em `x`, sempre inteira na tela. */
  barX(x: number, width: number) {
    const half = this.width / 2 + 2;
    return Math.max(half, Math.min(width - half, x));
  }

  /** Fina, com pontas de lança; treme ao perder vida. (cx, top) é o meio da borda de cima. */
  draw(plot: Plot, cx: number, top: number) {
    const { part: size, width } = this;
    const left = Math.round(cx) + (this.flash > 0.12 ? 1 : 0) - Math.floor(width / 2);
    const tone = (part: number, depth: number) => {
      const set = part < this.current ? FULL : this.flash > 0 && part < this.current + this.lost ? LOST : EMPTY;
      return set[depth]!;
    };
    for (let y = 0; y < 7; y++) {
      const cut = Math.abs(y - 3);
      for (let x = cut; x < width - cut; x++) {
        const mark = x > 2 && x < width - 3 && (x - 2) % size === 0;
        if (cut === 3 && !mark) continue;
        const edge = cut === 2 || x < cut + 2 || x >= width - cut - 2;
        const part = Math.min(this.max - 1, Math.max(0, Math.floor((x - 2) / size)));
        plot(left + x, top + y, edge || mark ? OUTLINE : tone(part, y - 2));
      }
    }
  }
}
