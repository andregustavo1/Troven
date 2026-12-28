import { hash } from './flame';

/** Sobra pintada de cada lado, para as camadas poderem deslizar sem mostrar o fim. */
export const SLACK = 14;

const PACKED = new Map<string, number>();
function pack(color: string): number {
  let value = PACKED.get(color);
  if (value === undefined) {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)) as [number, number, number];
    value = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    PACKED.set(color, value);
  }
  return value;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Limiar de 0 a 1 do pontilhado que mistura duas cores sem inventar uma terceira. */
export const dither = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

/** Ruído suave numa linha; `seed` escolhe outra linha. */
export function wave(x: number, seed: number): number {
  const i = Math.floor(x);
  const t = x - i;
  const k = t * t * (3 - 2 * t);
  return hash(i, seed) * (1 - k) + hash(i + 1, seed) * k;
}
export const hills = (x: number, seed: number) => wave(x, seed) * 0.6 + wave(x * 2.3, seed + 1) * 0.27 + wave(x * 5.1, seed + 2) * 0.13;

/** Uma camada do cenário, pintada ponto a ponto uma vez só. */
export class Sheet {
  private image: ImageData;
  private cells: Uint32Array;
  constructor(readonly width: number, readonly height: number) {
    this.image = new ImageData(width + SLACK * 2, height);
    this.cells = new Uint32Array(this.image.data.buffer);
  }

  set(x: number, y: number, color: string) {
    const [px, py] = [Math.round(x) + SLACK, Math.round(y)];
    if (px >= 0 && px < this.image.width && py >= 0 && py < this.height) this.cells[py * this.image.width + px] = pack(color);
  }

  filled(x: number, y: number) {
    const [px, py] = [Math.round(x) + SLACK, Math.round(y)];
    return px >= 0 && px < this.image.width && py >= 0 && py < this.height && this.cells[py * this.image.width + px] !== 0;
  }

  /** Percorre a largura toda, contando a sobra. */
  across(each: (x: number) => void) {
    for (let x = -SLACK; x < this.width + SLACK; x++) each(x);
  }

  /** Coluna de `y0` até antes de `y1`. */
  column(x: number, y0: number, y1: number, color: (y: number) => string | null) {
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(this.height, y1); y++) {
      const c = color(y);
      if (c) this.set(x, y, c);
    }
  }

  /** De cima (0) até `bottom`, passando pelas cores com pontilhado entre elas. */
  gradient(top: number, bottom: number, colors: readonly string[], curve = 1) {
    this.across((x) => this.column(x, top, bottom, (y) => {
      const t = ((y - top) / Math.max(1, bottom - top)) ** curve * (colors.length - 1);
      return colors[Math.min(colors.length - 1, Math.floor(t + dither(x, y)))]!;
    }));
  }

  disc(cx: number, cy: number, r: number, color: (dx: number, dy: number, far: number) => string | null) {
    for (let dy = -Math.ceil(r); dy <= r; dy++) for (let dx = -Math.ceil(r); dx <= r; dx++) {
      const far = Math.hypot(dx, dy) / r;
      const c = far <= 1 ? color(dx, dy, far) : null;
      if (c) this.set(cx + dx, cy + dy, c);
    }
  }

  /** Traço que afina de `w0` a `w1`; o lado esquerdo pega a luz. */
  limb(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, [dark, tone, light]: readonly [string, string, string]) {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const [x, y, w] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (w0 + (w1 - w0) * t) / 2];
      const flat = Math.abs(x1 - x0) > Math.abs(y1 - y0);
      for (let o = -w; o <= w; o += 0.5) this.set(flat ? x : x + o, flat ? y + o : y, o < -w * 0.45 && w > 0.8 ? light : o > w * 0.35 ? dark : tone);
    }
  }

  /** Repete a linha de cima do que já está pintado com outra cor: neve ou luz nas bordas. */
  crown(color: string, depth: (x: number) => number, only?: (x: number, y: number) => boolean) {
    this.across((x) => {
      for (let y = 1; y < this.height; y++) {
        if (!this.filled(x, y) || this.filled(x, y - 1) || (only && !only(x, y))) continue;
        for (let k = 0; k < depth(x); k++) if (this.filled(x, y + k)) this.set(x, y + k, color);
        break;
      }
    });
  }

  canvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.image.width;
    canvas.height = this.height;
    canvas.getContext('2d')!.putImageData(this.image, 0, 0);
    return canvas;
  }
}

/** Largura de um rolo de névoa ou nuvem, que se repete sem emenda. */
export const ROLL = 256;

/** Faixa de névoa: `cells` nuvens por volta, mais densa embaixo (ou no meio, se `cloud`). */
export function roll(height: number, colors: readonly string[], cells: number, thick: number, seed: number, cloud = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = ROLL;
  canvas.height = height;
  const image = new ImageData(ROLL, height);
  const out = new Uint32Array(image.data.buffer);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number, n: number, s: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [ease(x - i), ease(y - j)];
    const at = (a: number, b: number) => hash(a % n, b * 7 + s);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  for (let y = 0; y < height; y++) {
    const up = y / height;
    const body = cloud ? Math.sin(up * Math.PI) : up;
    for (let x = 0; x < ROLL; x++) {
      const n = noise((x / ROLL) * cells, y / 7, cells, seed) * 0.65 + noise((x / ROLL) * cells * 3, y / 3, cells * 3, seed + 31) * 0.35;
      const d = n * 0.9 + body * 0.75 - 1 + thick;
      if (d <= 0) continue;
      const level = Math.min(colors.length - 1, d * 3.2 + dither(x, y) - 0.5);
      if (level < 0) continue;
      out[y * ROLL + x] = pack(colors[Math.floor(level)]!);
    }
  }
  canvas.getContext('2d')!.putImageData(image, 0, 0);
  return canvas;
}
