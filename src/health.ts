import type { Plot } from './penguin';

const OUTLINE = '#1b1420';
/** Cada parte tem três tons, de cima para baixo. */
const FULL = ['#ff6b62', '#d8343c', '#9c2036'];
const EMPTY = ['#38182a', '#4a2230', '#4a2230'];
const LOST = ['#ffffff', '#ffffff', '#ffd9d6'];

/** Segundos que o inimigo fica atordoado quando um parry perfeito devolve o golpe dele: não perde vida, mas perde o ataque. */
export const STUN = 0.5;

/** Barra: pixels por ponto de vida, com limites para caber na tela, e uma marca a cada tantos pontos. */
const BAR = { point: 4, min: 60, max: 150, mark: 5 };
/** O rastro branco espera um instante e depois escorre até a vida atual, em barras por segundo. */
const TRAIL = { wait: 0.22, speed: 0.9 };

/** Vida contínua, com um rastro branco da parte recém-perdida. */
export class Health {
  current: number;
  private trail: number;
  private flash = 0;

  constructor(readonly max: number) {
    this.current = this.trail = max;
  }

  damage(amount: number) {
    const left = this.current - amount;
    // Sobra de arredondamento não segura ninguém de pé.
    this.current = left < 1e-6 ? 0 : left;
    this.flash = TRAIL.wait;
  }

  refill() {
    this.current = this.trail = this.max;
    this.flash = 0;
  }

  update(dt: number) {
    this.flash = Math.max(0, this.flash - dt);
    if (!this.flash) this.trail = Math.max(this.current, this.trail - this.max * TRAIL.speed * dt);
  }

  private get inner() {
    return Math.round(Math.max(BAR.min, Math.min(BAR.max, this.max * BAR.point)));
  }

  private get width() {
    return this.inner + 4;
  }

  /** Meio da barra de quem está em `x`, sempre inteira na tela. */
  barX(x: number, width: number) {
    const half = this.width / 2 + 2;
    return Math.max(half, Math.min(width - half, x));
  }

  /** Fina, com pontas de lança; treme ao perder vida. (cx, top) é o meio da borda de cima. */
  draw(plot: Plot, cx: number, top: number) {
    const { width, inner } = this;
    const left = Math.round(cx) + (this.flash > 0.12 ? 1 : 0) - Math.floor(width / 2);
    // Enquanto houver vida, resta ao menos um pixel cheio.
    const full = Math.ceil((this.current / this.max) * inner);
    const trail = Math.ceil((this.trail / this.max) * inner);
    const marks = new Set<number>();
    for (let v = BAR.mark; v < this.max; v += BAR.mark) marks.add(2 + Math.round((v / this.max) * inner));
    for (let y = 0; y < 7; y++) {
      const cut = Math.abs(y - 3);
      for (let x = cut; x < width - cut; x++) {
        const mark = marks.has(x);
        if (cut === 3 && !mark) continue;
        const edge = cut === 2 || x < cut + 2 || x >= width - cut - 2;
        const set = x - 2 < full ? FULL : x - 2 < trail ? LOST : EMPTY;
        plot(left + x, top + y, edge || mark ? OUTLINE : set[y - 2]!);
      }
    }
  }
}
