import { hills, noise, wave } from '../world/random';

/**
 * Pixels guardados como números (ABGR), para pintar uma sala inteira de uma vez. O canal alfa não é transparência: diz
 * como a luz trata o ponto.
 */
export const LIT = 255, GLOW = 254, SKY = 253, FAR = 252;
/** Classe do ponto, já no lugar do canal alfa. */
export type Kind = typeof LIT | typeof GLOW | typeof SKY | typeof FAR;

const PACKED = new Map<string, number>();
/** Cor '#rrggbb' (ou '#rgb') como número, com a classe `LIT`. */
export function pack(color: string): number {
  let value = PACKED.get(color);
  if (value === undefined) {
    const long = color.length === 4 ? `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}` : color;
    const n = parseInt(long.slice(1, 7), 16);
    value = ((LIT << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    PACKED.set(color, value);
  }
  return value;
}
export const as = (color: number, kind: Kind) => ((color & 0xffffff) | (kind << 24)) >>> 0;
/** Mistura duas cores; fica com a classe da primeira. */
export function blend(a: number, b: number, t: number): number {
  const k = Math.round(Math.max(0, Math.min(1, t)) * 256);
  const rb = (((a & 0xff00ff) * (256 - k) + (b & 0xff00ff) * k) >>> 8) & 0xff00ff;
  const g = (((a & 0xff00) * (256 - k) + (b & 0xff00) * k) >>> 8) & 0xff00;
  return ((a & 0xff000000) | rb | g) >>> 0;
}
export function hex(color: number): string {
  return `#${(((color & 255) << 16) | (color & 0xff00) | ((color >> 16) & 255)).toString(16).padStart(6, '0')}`;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Limiar de 0 a 1 do pontilhado que mistura duas cores sem inventar uma terceira. */
export const dither = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

export type Ramp = readonly number[];
/** Escala de cores separadas por espaço, da mais escura para a mais clara. */
export const ramp = (colors: string): Ramp => colors.trim().split(/\s+/).map(pack);
/** O tom `t` (de 0 a 1) da escala, com pontilhado entre um degrau e outro. */
export function tone(r: Ramp, t: number, x: number, y: number, soft = 0.7): number {
  const v = Math.max(0, Math.min(1, t)) * (r.length - 1);
  return r[Math.min(r.length - 1, Math.floor(v + 0.5 + (dither(x, y) - 0.5) * soft))]!;
}

export interface Dot { x: number; y: number }

export class Surface {
  readonly px: Uint32Array;
  constructor(readonly width: number, readonly height: number, px?: Uint32Array) {
    this.px = px ?? new Uint32Array(width * height);
  }

  set(x: number, y: number, color: number) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.px[y * this.width + x] = color;
  }

  get(x: number, y: number): number {
    x = Math.round(x);
    y = Math.round(y);
    return x >= 0 && y >= 0 && x < this.width && y < this.height ? this.px[y * this.width + x]! : 0;
  }

  rect(x: number, y: number, w: number, h: number, color: number) {
    const [x0, y0] = [Math.max(0, Math.round(x)), Math.max(0, Math.round(y))];
    const [x1, y1] = [Math.min(this.width, Math.round(x) + Math.round(w)), Math.min(this.height, Math.round(y) + Math.round(h))];
    for (let r = y0; r < y1; r++) if (x1 > x0) this.px.fill(color, r * this.width + x0, r * this.width + x1);
  }

  /** Coluna de `y0` até antes de `y1`; a cor nula deixa como está. */
  column(x: number, y0: number, y1: number, color: (y: number) => number | null) {
    x = Math.round(x);
    if (x < 0 || x >= this.width) return;
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(this.height, y1); y++) {
      const c = color(y);
      if (c !== null) this.px[y * this.width + x] = c;
    }
  }

  poly(points: readonly Dot[], color: number | ((x: number, y: number) => number | null)) {
    let [top, base] = [Infinity, -Infinity];
    for (const p of points) [top, base] = [Math.min(top, p.y), Math.max(base, p.y)];
    for (let y = Math.max(0, Math.round(top)); y <= Math.min(this.height - 1, Math.round(base)); y++) {
      const cuts: number[] = [];
      const at = Math.min(base - 0.001, Math.max(top + 0.001, y));
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length]!;
        if ((a.y <= at && b.y > at) || (b.y <= at && a.y > at)) cuts.push(a.x + ((at - a.y) / (b.y - a.y)) * (b.x - a.x));
      });
      cuts.sort((p, q) => p - q);
      for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.round(cuts[i]!); x <= Math.round(cuts[i + 1]!); x++) {
        const c = typeof color === 'number' ? color : color(x, y);
        if (c !== null) this.set(x, y, c);
      }
    }
  }

  oval(cx: number, cy: number, rx: number, ry: number, color: number | ((dx: number, dy: number, far: number) => number | null)) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const far = Math.hypot((x - cx) / (rx + 0.3), (y - cy) / (ry + 0.3));
      if (far > 1) continue;
      const c = typeof color === 'number' ? color : color(x - cx, y - cy, far);
      if (c !== null) this.set(x, y, c);
    }
  }

  line(points: readonly (readonly [number, number])[], color: number, wide = 1) {
    for (let i = 0; i + 1 < points.length; i++) {
      const [[x0, y0], [x1, y1]] = [points[i]!, points[i + 1]!];
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let k = 0; k <= n; k++) {
        const [x, y] = [x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n];
        if (wide <= 1) this.set(x, y, color);
        else this.rect(x - (wide - 1) / 2, y - (wide - 1) / 2, wide, wide, color);
      }
    }
  }

  /** Desenho em caracteres, com o canto em (x, y). */
  art(rows: readonly string[], x: number, y: number, colors: Record<string, number>, flip = false) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = colors[row[flip ? row.length - 1 - i : i]!];
        if (c !== undefined) this.set(x + i, y + j, c);
      }
    });
  }

  /** Traço que afina de `w0` a `w1`, com luz de um lado e sombra do outro. */
  limb(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, [dark, mid, light]: Ramp) {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1;
    const flat = Math.abs(x1 - x0) > Math.abs(y1 - y0);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const [x, y, w] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (w0 + (w1 - w0) * t) / 2];
      for (let o = -w; o <= w; o += 0.5) this.set(flat ? x : x + o, flat ? y + o : y, o < -w * 0.45 && w > 0.8 ? light! : o > w * 0.35 ? dark! : mid!);
    }
  }
}

export { hills, noise, wave };
