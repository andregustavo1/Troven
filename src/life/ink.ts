import { GLOW, as, blend, pack, ramp, type Ramp } from '../paint/surface';
import { chance } from '../world/random';

/**
 * O pincel dos bichos: cada corpo é montado de cápsulas com luz de cima, tufos de pelo e contorno, num quadro só dele,
 * e depois carimbado na tela. É o que deixa o corpo mole e sem quadros prontos continuar com cara de pixel art.
 */

export interface Spot { x: number; y: number }
export type Coat = 'fur' | 'scale' | 'stone' | 'feather' | 'smooth' | 'shell';
export interface Skin {
  /** Da sombra à luz. */
  ramp: Ramp;
  coat: Coat;
  /** Desenho da pele: listras, pintas ou manchas, numa segunda escala. */
  mark?: 'stripe' | 'spot' | 'patch' | 'belly' | 'band' | 'none';
  second?: Ramp;
  seed: number;
}

/**
 * A pele dos bichos inventados: um corpo escuro que vira uma cor viva nas pontas. A tabela guarda os tons já misturados,
 * então a paleta de cada bicho é pequena, como em pixel art.
 */
export interface Hide {
  /** Da cor do corpo à da ponta, cada passo com a sua sombra e a sua luz. */
  table: Uint32Array;
  /** Desenho na pele, com a cor que brilha ou não. */
  pattern: Pattern;
  mark: number;
  seed: number;
  /** A cor viva, acesa. */
  glow: number;
  tip: number;
  dark: number;
}
export type Pattern = 'none' | 'dots' | 'rings' | 'lines' | 'bands' | 'scales' | 'patches' | 'net';
export const STEPS = 9, SHADES = 5;
const COLD = 0xff1c0a08;
const WARM = 0xffd8f4ff;
/** Cor de carne que passou do ponto. */
const WITHER = pack('#2a2226');

export function hide(dark: string, tip: string, seed = 1, pattern: Pattern = 'none', mark = tip, lit = false, sheen?: string): Hide {
  const light = sheen ? pack(sheen) : WARM;
  const [a, b] = [pack(dark), pack(tip)];
  const table = new Uint32Array(STEPS * SHADES);
  for (let i = 0; i < STEPS; i++) {
    const base = blend(a, b, i / (STEPS - 1));
    [blend(base, COLD, 0.5), blend(base, COLD, 0.24), base, blend(base, light, 0.12), blend(base, light, 0.3)].forEach((c, k) => { table[i * SHADES + k] = c; });
  }
  return { table, pattern, mark: lit ? as(pack(mark), GLOW) : pack(mark), seed, glow: as(b, GLOW), tip: b, dark: a };
}
/** A mesma pele do lado de lá, na sombra. */
export function shaded(h: Hide, amount = 0.42): Hide {
  const dim = (c: number) => as(blend(c, COLD, amount), 255);
  return { ...h, table: h.table.map(dim), mark: dim(h.mark), tip: dim(h.tip), dark: dim(h.dark) };
}
export const shade = (h: Hide, t: number, light: number) => h.table[max(0, min(STEPS - 1, round(t * (STEPS - 1)))) * SHADES + max(0, min(SHADES - 1, round(light * (SHADES - 1))))]!;

const W = 460;
const H = 300;
const { abs, ceil, floor, hypot, max, min, round, sqrt } = Math;
export const OUTLINE = pack('#0f0b16');

/** Quanto cada pele varia de um ponto a outro. */
const ROUGH: Record<Coat, number> = { fur: 0.42, feather: 0.34, scale: 0.2, stone: 0.5, shell: 0.24, smooth: 0.05 };

export interface Stamp {
  outline?: number;
  /** Clarão branco de quem levou um golpe. */
  flash?: boolean;
  /** Quanto o corpo se tinge do que está atrás dele, de 0 a 1. */
  camo?: number;
  under?: (x: number, y: number) => number;
  /** Some dentro da rocha. */
  hide?: (x: number, y: number) => boolean;
  tint?: { color: number; amount: number };
  /** Quanto o cadáver já se desfez, de 0 a 1. */
  gone?: number;
}

export class Ink {
  readonly px = new Uint32Array(W * H);
  private x0 = W;
  private y0 = H;
  private x1 = 0;
  private y1 = 0;
  /** Canto do quadro no mundo. */
  private ox = 0;
  private oy = 0;

  /** Começa um corpo em volta de (x, y), no mundo. */
  begin(x: number, y: number) {
    for (let r = this.y0; r < this.y1; r++) this.px.fill(0, r * W + this.x0, r * W + this.x1);
    [this.x0, this.y0, this.x1, this.y1] = [W, H, 0, 0];
    this.ox = round(x) - W / 2;
    this.oy = round(y) - round(H * 0.6);
  }

  private grow(x0: number, y0: number, x1: number, y1: number) {
    if (x0 < this.x0) this.x0 = x0;
    if (y0 < this.y0) this.y0 = y0;
    if (x1 > this.x1) this.x1 = x1;
    if (y1 > this.y1) this.y1 = y1;
  }

  dot(x: number, y: number, color: number) {
    x = floor(x) - this.ox;
    y = floor(y) - this.oy;
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return;
    this.px[y * W + x] = color;
    this.grow(x, y, x + 1, y + 1);
  }

  /** Só pinta por cima do que já é corpo. */
  mark(x: number, y: number, color: number) {
    x = floor(x) - this.ox;
    y = floor(y) - this.oy;
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || !this.px[y * W + x]) return;
    this.px[y * W + x] = color;
  }

  filled(x: number, y: number) {
    x = floor(x) - this.ox;
    y = floor(y) - this.oy;
    return x >= 0 && y >= 0 && x < W && y < H && this.px[y * W + x] !== 0;
  }

  line(a: Spot, b: Spot, color: number, wide = 1) {
    const n = max(1, ceil(max(abs(b.x - a.x), abs(b.y - a.y))));
    for (let k = 0; k <= n; k++) {
      const [x, y] = [a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n];
      for (let v = 0; v < wide; v++) for (let u = 0; u < wide; u++) this.dot(x + u - (wide - 1) / 2, y + v - (wide - 1) / 2, color);
    }
  }

  /** Cápsula de `a` a `b`, com luz, sombra e a textura da pele. `lift` clareia ou escurece; `u0` continua o desenho de outro pedaço. */
  limb(a: Spot, b: Spot, ra: number, rb: number, skin: Skin, lift = 0, u0 = 0, tuft = 0) {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const size = dx * dx + dy * dy || 1e-6;
    const long = sqrt(size);
    const r = max(ra, rb) + tuft;
    const { ramp: tones, second, coat, mark, seed } = skin;
    const last = tones.length - 1;
    const rough = ROUGH[coat];
    const [left, top] = [max(1, floor(min(a.x, b.x) - r) - this.ox), max(1, floor(min(a.y, b.y) - r) - this.oy)];
    const [right, base] = [min(W - 1, ceil(max(a.x, b.x) + r) + 1 - this.ox), min(H - 1, ceil(max(a.y, b.y) + r) + 1 - this.oy)];
    if (right <= left || base <= top) return;
    this.grow(left, top, right, base);
    const [ux, uy] = [dx / long, dy / long];
    // A luz vem de cima, qualquer que seja o lado para onde ele vira.
    for (let j = top; j < base; j++) for (let i = left; i < right; i++) {
      const [px, py] = [i + this.ox + 0.5 - a.x, j + this.oy + 0.5 - a.y];
      let t = (px * dx + py * dy) / size;
      const along = px * ux + py * uy;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const [qx, qy] = [px - dx * t, py - dy * t];
      const d = sqrt(qx * qx + qy * qy);
      let wide = ra + (rb - ra) * t;
      if (tuft && d > wide - 1) wide += chance(round((along + u0) / 1.7), qy > 0 ? 1 : 0, seed) > 0.45 ? tuft * chance(round((along + u0) / 1.7), 3, seed) : 0;
      if (d > wide) continue;
      const k = wide > 0.5 ? d / wide : 0;
      let v = 0.56 + lift - ((qx * 0.36 + qy * 0.93) / max(1, wide)) * 0.5 + (1 - k * k) * 0.08;
      const side = -qx * uy + qy * ux;
      if (wide > 1.6) {
        const cell = coat === 'scale' ? chance(floor((along + u0) / 2.6 + (floor(side / 2) & 1) * 0.5), floor(side / 2), seed)
          : coat === 'stone' ? chance(floor((along + u0 + side * 0.3) / 5), floor((side + 40) / 4.4), seed)
          : coat === 'feather' ? chance(floor((along + u0 + abs(side) * 0.8) / 3.4), floor((side + 60) / 2.6), seed)
          : chance(floor((along + u0 + side * 0.65) / 3.3), floor((side + 60 + chance(floor(along + u0), 5, seed) * 1.6) / 2.1), seed);
        v += (cell - 0.5) * rough;
      }
      let use = tones;
      if (second && mark && mark !== 'none') {
        const u = along + u0;
        const hit = mark === 'stripe' ? Math.sin(u * 0.62 + side * 0.25 + seed) > 0.42 && side < wide * 0.55
          : mark === 'band' ? Math.sin(u * 0.4 + seed) > 0.1
          : mark === 'spot' ? chance(floor((u + 90) / 4), floor((side + 90) / 3.6), seed + 3) > 0.62 && k < 0.8
          : mark === 'patch' ? chance(floor((u + 90) / 9), floor((side + 90) / 8), seed + 5) > 0.56
          : qy > wide * 0.28;
        if (hit) use = second;
      }
      const n = use === tones ? last : use.length - 1;
      this.px[j * W + i] = use[v <= 0 ? 0 : v >= 1 ? n : round(v * n)]!;
    }
  }

  /** Cápsula de `a` a `b` numa pele que muda de cor: `ta` e `tb` vão de 0, o corpo, a 1, a ponta viva. */
  flow(a: Spot, b: Spot, ra: number, rb: number, skin: Hide, ta: number, tb: number, lift = 0, u0 = 0) {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const size = dx * dx + dy * dy || 1e-6;
    const long = sqrt(size);
    const r = max(ra, rb);
    const { table, pattern, mark, seed } = skin;
    const [left, top] = [max(1, floor(min(a.x, b.x) - r) - this.ox), max(1, floor(min(a.y, b.y) - r) - this.oy)];
    const [right, base] = [min(W - 1, ceil(max(a.x, b.x) + r) + 1 - this.ox), min(H - 1, ceil(max(a.y, b.y) + r) + 1 - this.oy)];
    if (right <= left || base <= top) return;
    this.grow(left, top, right, base);
    const [ux, uy] = [dx / long, dy / long];
    for (let j = top; j < base; j++) for (let i = left; i < right; i++) {
      const [px, py] = [i + this.ox + 0.5 - a.x, j + this.oy + 0.5 - a.y];
      let t = (px * dx + py * dy) / size;
      const along = px * ux + py * uy;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const [qx, qy] = [px - dx * t, py - dy * t];
      const d = sqrt(qx * qx + qy * qy);
      const wide = ra + (rb - ra) * t;
      if (d > wide) continue;
      const k = wide > 0.5 ? d / wide : 0;
      // Miolo liso, um fio de luz em cima e a barriga na sombra.
      const lie = (qx * 0.3 + qy * 0.95) / max(1, wide);
      let light = 2 + lift * 4 - lie * 1.7 + (lie < -0.55 && wide > 1.8 ? 0.7 : 0);
      const at = (ta + (tb - ta) * t) * (STEPS - 1);
      const near = floor(at);
      const step = min(STEPS - 1, near + (at - near > (((i + this.ox) & 1) ^ ((j + this.oy) & 1) ? 0.66 : 0.33) ? 1 : 0));
      if (pattern !== 'none' && wide > 1.7) {
        const side = -qx * uy + qy * ux;
        const u = along + u0;
        const v = side / wide;
        if (stamped(pattern, u, v, side, wide, k, seed)) {
          this.px[j * W + i] = mark;
          continue;
        }
        if (pattern === 'scales') light += (chance(floor(u / 2.4 + (floor(side / 2) & 1) * 0.5), floor(side / 2), seed) - 0.5) * 1.5;
      }
      this.px[j * W + i] = table[step * SHADES + (light <= 0 ? 0 : light >= SHADES - 1 ? SHADES - 1 : round(light))]!;
    }
  }

  /** Bolinha na mesma pele. */
  drop(p: Spot, r: number, skin: Hide, t: number, lift = 0) {
    this.flow(p, { x: p.x + 0.01, y: p.y }, r, r, skin, t, t, lift);
  }

  /** Lâmina, pena, folha ou dedo: grossa no meio e fina na ponta, da cor do corpo à viva. */
  blade(a: Spot, b: Spot, wide: number, skin: Hide, ta: number, tb: number, belly = 0.4) {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const long = hypot(dx, dy) || 1;
    const [nx, ny] = [-dy / long, dx / long];
    const n = max(1, ceil(long * 1.2));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const w = wide * (t < belly ? 0.5 + 0.5 * sin1(t / belly) : 1 - ((t - belly) / (1 - belly)) ** 1.4) * 0.5;
      const [x, y] = [a.x + dx * t, a.y + dy * t];
      const c = max(0, ceil(w * 2));
      for (let s = 0; s <= c; s++) {
        const v = c ? (s / c - 0.5) * 2 * w : 0;
        this.dot(x + nx * v, y + ny * v, shade(skin, ta + (tb - ta) * t, 0.5 + (ny * v < 0 ? 0.25 : ny * v > 0 ? -0.2 : 0)));
      }
    }
  }

  ball(p: Spot, r: number, skin: Skin, lift = 0, tuft = 0) {
    this.limb(p, { x: p.x + 0.01, y: p.y }, r, r, skin, lift, 0, tuft);
  }

  /** Polígono liso, para orelhas, chifres, asas e placas. */
  poly(points: readonly Spot[], color: number | ((x: number, y: number) => number)) {
    let [top, base] = [Infinity, -Infinity];
    for (const p of points) [top, base] = [min(top, p.y), max(base, p.y)];
    for (let y = floor(top); y <= floor(base); y++) {
      const at = min(base - 1e-3, max(top + 1e-3, y + 0.5));
      const cuts: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [p, q] = [points[i]!, points[(i + 1) % points.length]!];
        if ((p.y <= at && q.y > at) || (q.y <= at && p.y > at)) cuts.push(p.x + ((at - p.y) / (q.y - p.y)) * (q.x - p.x));
      }
      cuts.sort((p, q) => p - q);
      for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = round(cuts[i]!); x < max(round(cuts[i]!) + 1, round(cuts[i + 1]!)); x++) this.dot(x, y, typeof color === 'number' ? color : color(x, y));
    }
  }

  /** Passa para a tela, com o contorno em volta. */
  stamp(put: (x: number, y: number, color: number) => void, { outline = OUTLINE, flash, camo = 0, under, hide, tint, gone = 0 }: Stamp = {}) {
    const { px, ox, oy } = this;
    const [x0, y0, x1, y1] = [max(1, this.x0 - 1), max(1, this.y0 - 1), min(W - 1, this.x1 + 1), min(H - 1, this.y1 + 1)];
    const white = WHITE;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x;
      let c = px[i]!;
      if (!c) {
        if (!outline || (!px[i - 1] && !px[i + 1] && !px[i - W] && !px[i + W])) continue;
        // Camuflado, o contorno some primeiro.
        if (camo > 0.5) continue;
        c = outline;
      } else if (flash) c = white;
      else if (tint) c = blend(c, tint.color, tint.amount);
      const [wx, wy] = [x + ox, y + oy];
      if (hide?.(wx, wy)) continue;
      // O cadáver se desfaz: escurece e vai perdendo pedaços, de fora para dentro.
      if (gone > 0) {
        const left = chance(wx, wy, 5) * 0.6 + chance(wx >> 1, wy >> 1, 6) * 0.4 - (px[i - W] ? 0 : 0.14);
        if (left < gone * 1.1 - 0.1) continue;
        c = blend(c, WITHER, min(0.62, gone * 0.7));
      }
      if (camo && under && !flash && c >>> 24 !== GLOW >>> 0) c = as(blend(c, under(wx, wy), camo), 255);
      put(wx, wy, c);
    }
  }

  /** Caixa do que foi pintado, no mundo. */
  get bounds() {
    return { x0: this.x0 + this.ox, y0: this.y0 + this.oy, x1: this.x1 + this.ox, y1: this.y1 + this.oy };
  }
}
const sin1 = (t: number) => Math.sin(t * Math.PI * 0.5);

/** O desenho da pele cai neste ponto? `u` corre ao longo do corpo e `v`, de -1 a 1, de lado a lado. */
function stamped(pattern: Pattern, u: number, v: number, side: number, wide: number, k: number, seed: number): boolean {
  if (pattern === 'dots') {
    const c = floor(u / 5);
    const [mu, mv] = [(c + 0.5 + (chance(c, 1, seed) - 0.5) * 0.5) * 5, (chance(c, 2, seed) - 0.5) * wide];
    return (u - mu) ** 2 + (side - mv) ** 2 < 1.1 + chance(c, 3, seed) * 1.4;
  }
  if (pattern === 'rings') {
    const c = floor(u / 9);
    const d = hypot(u - (c + 0.5) * 9, side * 1.05);
    const r = min(3.2, wide * 0.62) * (0.75 + chance(c, 4, seed) * 0.4);
    return abs(d - r) < 0.62;
  }
  if (pattern === 'lines') return (abs(v - 0.12) < 0.13 || abs(v + 0.46) < 0.1) && Math.sin(u * 0.21 + seed) > -0.75;
  if (pattern === 'bands') return Math.sin(u * 0.72 + v * 0.9 + seed) > 0.5;
  if (pattern === 'patches') return chance(floor((u + 60) / 7), floor((side + 60) / 5), seed) > 0.62 && k < 0.9;
  if (pattern === 'net') {
    // Rachaduras em ziguezague.
    const a = (u + side * 0.9 + Math.sin(u * 0.55 + seed) * 1.6 + 200) / 9.5;
    const b = (u - side * 0.8 + Math.sin(u * 0.4 + side * 0.5) * 1.8 + 200) / 13;
    return abs(a - round(a)) < 0.07 || abs(b - round(b)) < 0.055;
  }
  return false;
}
const WHITE = as(pack('#ffffff'), GLOW);

/** A mesma pele na sombra, para as partes do lado de lá. */
export function dim(skin: Skin, amount = 0.34): Skin {
  const dark = pack('#0b0912');
  return { ...skin, ramp: skin.ramp.map((c) => blend(c, dark, amount)), second: skin.second?.map((c) => blend(c, dark, amount)) };
}
export { hypot, ramp, blend, pack, as, GLOW, type Ramp };
