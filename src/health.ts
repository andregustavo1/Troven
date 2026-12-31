import type { Plot } from './penguin';

const OUTLINE = '#1b1420';
/** Dois tons, de cima para baixo. */
const FULL = ['#e8474a', '#a82438'];
const EMPTY = ['#3d2030', '#3d2030'];
const LOST = ['#ffffff', '#ffd9d6'];

/** Segundos que o inimigo fica atordoado quando um parry perfeito devolve o golpe dele: não perde vida, mas perde o ataque. */
export const STUN = 0.5;

/** Barra pequena e lisa: pixels por ponto de vida, com limites. */
const BAR = { point: 1.2, min: 20, max: 60 };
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
    return this.inner + 2;
  }

  /** Meio da barra de quem está em `x`, sempre inteira na tela. */
  barX(x: number, width: number) {
    const half = this.width / 2 + 2;
    return Math.max(half, Math.min(width - half, x));
  }

  /** Dois pixels de vida com contorno de cantos cortados; treme ao perder vida. (cx, top) é o meio da borda de cima. */
  draw(plot: Plot, cx: number, top: number) {
    const { width, inner } = this;
    const left = Math.round(cx) + (this.flash > 0.12 ? 1 : 0) - Math.floor(width / 2);
    // Enquanto houver vida, resta ao menos um pixel cheio.
    const full = Math.ceil((this.current / this.max) * inner);
    const trail = Math.ceil((this.trail / this.max) * inner);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < width; x++) {
        const [side, edge] = [x === 0 || x === width - 1, y === 0 || y === 3];
        if (side && edge) continue;
        const set = x <= full ? FULL : x <= trail ? LOST : EMPTY;
        plot(left + x, top + y, side || edge ? OUTLINE : set[y - 1]!);
      }
    }
  }
}
