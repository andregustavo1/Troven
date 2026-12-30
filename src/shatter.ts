import { hash } from './flame';
import type { Plot } from './penguin';
import { STAFF_GLOW, type SkinName } from './skins';
import { drawSpear, mix } from './spear';

/** Instantes, em segundos, da lança que se quebra: ela aparece, racha, parte ao meio, cai e some. */
export const SHATTER = { show: 0.22, crack: 0.42, snap: 0.85, fade: 1.85, end: 2.2 };

/** Cada pixel da lança vira um quadrado deste lado: é a mesma arte da luta e do inventário, só ampliada. */
const ZOOM = 4;
const TILT = -Math.PI / 4;
const DARK = '#0d0b1a';

/** `along` vai do cabo à ponta, a partir do meio; `side`, de um gume ao outro. */
interface Cell { x: number; y: number; along: number; side: number; color: string }

/** Onde a rachadura corta a lança, de um gume ao outro: um zigue-zague em volta do meio. */
export const crackAt = (side: number) => (Math.abs(Math.floor(side)) % 2 ? 0.9 : -0.9);

/** A lança do jogo neste ângulo, pixel por pixel. */
function cellsAt(skin: SkinName, angle: number): Cell[] {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const cells: Cell[] = [];
  drawSpear((x, y, color) => {
    const [px, py] = [x + 0.5, y + 0.5];
    cells.push({ x, y, along: px * cos + py * sin, side: py * cos - px * sin, color });
  }, 0, 0, angle, undefined, undefined, skin);
  return cells;
}

/** A lança que acabou de se perder, na diagonal e grande no meio da tela, se parte em duas. */
export class Shatter {
  time = 0;
  readonly cells: readonly Cell[];

  constructor(readonly skin: SkinName) {
    this.cells = cellsAt(skin, TILT);
  }

  get done() {
    return this.time >= SHATTER.end;
  }

  /** Avança; diz quando ela racha e quando se parte. */
  step(dt: number): 'crack' | 'snap' | null {
    const before = this.time;
    this.time += dt;
    const passed = (at: number) => before < at && this.time >= at;
    return passed(SHATTER.crack) ? 'crack' : passed(SHATTER.snap) ? 'snap' : null;
  }

  draw(ctx: CanvasRenderingContext2D, plot: Plot, width: number, height: number) {
    const { time, skin } = this;
    const [cx, cy] = [Math.round(width / 2), Math.round(height * 0.53)];
    const glow = STAFF_GLOW[skin];
    const open = Math.min(1, time / SHATTER.show);
    const close = Math.max(0, Math.min(1, (time - SHATTER.fade) / (SHATTER.end - SHATTER.fade)));
    ctx.globalAlpha = 0.8 * open * (1 - close);
    ctx.fillStyle = DARK;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    const block = (x: number, y: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, ZOOM, ZOOM);
    };
    const fall = time - SHATTER.snap;
    if (fall < 0) this.whole(block, cx, cy, open, glow);
    else this.broken(block, plot, cx, cy, fall, glow);
  }

  private whole(block: Plot, cx: number, cy: number, open: number, glow: string) {
    const strain = Math.max(0, (this.time - SHATTER.crack) / (SHATTER.snap - SHATTER.crack));
    // Treme cada vez mais, até ceder.
    const beat = Math.floor(this.time * 40);
    const [sx, sy] = strain > 0 ? [Math.round((hash(beat, 1) - 0.5) * 3 * strain), Math.round((hash(beat, 2) - 0.5) * 3 * strain)] : [0, 0];
    const reach = 20 * open ** 0.5;
    for (const { x, y, along, side, color } of this.cells) {
      if (Math.abs(along) > reach) continue;
      // A rachadura acesa abre do meio para os gumes.
      const far = Math.abs(along - crackAt(side));
      const lit = strain > 0 && Math.abs(side) < 0.8 + strain * 8;
      const tone = open < 1 ? mix(color, '#ffffff', 1 - open) : lit && far < 0.6 ? '#ffffff' : lit && strain > 0.5 && far < 1.3 ? mix(color, glow, 0.6) : color;
      block(cx + x * ZOOM + sx, cy + y * ZOOM + sy, tone);
    }
  }

  private broken(block: Plot, plot: Plot, cx: number, cy: number, fall: number, glow: string) {
    const gone = (this.time - SHATTER.fade + 0.35) / (SHATTER.end - SHATTER.fade + 0.25);
    const flash = Math.max(0, 1 - fall / 0.12);
    // A ponta salta para a direita e o cabo, para a esquerda, tombando enquanto caem.
    for (const way of [1, -1]) {
      const out = 1 - Math.exp(-fall * 3);
      const angle = TILT + way * Math.round((fall * 0.4) / 0.1) * 0.1;
      // Cada metade gira em torno do próprio meio.
      const middle = way * 8.5 * ZOOM;
      const left = Math.round(cx + way * (4 + 24 * out) + middle * (Math.cos(TILT) - Math.cos(angle)));
      const top = Math.round(cy + (way > 0 ? -4 : 3) - 26 * fall + 46 * fall * fall + middle * (Math.sin(TILT) - Math.sin(angle)));
      for (const { x, y, along, side, color } of cellsAt(this.skin, angle)) {
        const cut = along - crackAt(side);
        if (cut * way <= 0 || hash(x, y) < gone) continue;
        // O corte fica em brasa e esfria.
        const hot = Math.abs(cut) < 1.2 ? Math.max(0, 1 - fall * 1.1) : 0;
        block(left + x * ZOOM, top + y * ZOOM, flash > 0 ? mix(color, '#ffffff', flash) : hot > 0 ? mix(color, glow, hot) : color);
      }
    }
    // Estilhaços do corte, com as cores da lança.
    for (let i = 0; i < 34; i++) {
      const life = 0.45 + hash(i, 22) * 0.75;
      if (fall > life) continue;
      const cell = this.cells[Math.floor(hash(i, 21) * this.cells.length)]!;
      const angle = hash(i, 23) * Math.PI * 2;
      const speed = 30 + hash(i, 24) * 120;
      const x = Math.round(cx + Math.cos(angle) * speed * fall);
      const y = Math.round(cy + Math.sin(angle) * speed * 0.7 * fall - 30 * fall + 110 * fall * fall);
      const size = i % 3 === 0 && fall < life * 0.6 ? ZOOM : 2;
      for (let u = 0; u < size; u++) for (let v = 0; v < size; v++) plot(x + u, y + v, fall < 0.12 ? '#ffffff' : i % 2 ? cell.color : glow);
    }
  }
}
