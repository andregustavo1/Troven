import { chance, noise, wave } from '../world/random';
import { GLOW, as, blend, dither, pack, ramp, tone, type Ramp, type Surface } from './surface';

/** Pincéis do cenário: cada um já pinta com volume, com a luz vindo do alto, à esquerda. */

type P = Surface;

/** Bolota com volume e beira irregular: pedra, moita, monte de neve. `flat` corta embaixo. */
export function lump(p: P, cx: number, cy: number, rx: number, ry: number, r: Ramp, seed = 1, rough = 0.18, base = Infinity) {
  for (let y = Math.floor(cy - ry - 2); y <= Math.min(base, cy + ry + 2); y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
    const [u, v] = [(x - cx) / rx, (y - cy) / ry];
    const far = Math.hypot(u, v) + (noise(x / 3.4, y / 3.4, seed) - 0.5) * rough * 2;
    if (far > 1) continue;
    const light = 0.5 - u * 0.24 - v * 0.42 - (far > 0.82 ? 0.1 : 0) + (noise(x / 2.2, y / 2.2, seed + 7) - 0.5) * rough;
    p.set(x, y, tone(r, light, x, y));
  }
}

/** Pedra de faces chapadas, com fio de luz em cima. */
export function boulder(p: P, cx: number, base: number, w: number, h: number, r: Ramp, seed: number) {
  const top = (x: number) => {
    const u = Math.abs(x - cx) / (w / 2);
    return base - h * Math.max(0, 1 - u ** (2.2 + chance(seed, 1) * 1.6)) * (0.86 + wave(x / 5, seed) * 0.24);
  };
  for (let x = Math.ceil(cx - w / 2); x <= cx + w / 2; x++) {
    const y0 = top(x);
    const facet = wave(x / (w * 0.22), seed + 3);
    const lean = (top(x - 1) - top(x + 1)) / 2;
    p.column(x, y0, base, (y) => {
      const v = (y - y0) / h;
      let t = 0.62 + lean * 0.16 - v * 0.42 + (facet - 0.5) * 0.3 + (chance(x, y, seed) - 0.5) * 0.08;
      if (y - y0 < 1) t += 0.3;
      if (Math.abs(x - cx - (y - y0) * (facet > 0.5 ? 0.4 : -0.5) - w * 0.1) < 0.6 && v > 0.15) t -= 0.35;
      return tone(r, t, x, y);
    });
  }
}

/** Haste redonda, com veios: tronco, poste, viga, cabo. */
export function pole(p: P, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, r: Ramp, seed = 1, grain = 0.22) {
  const long = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [ux, uy] = [(x1 - x0) / long, (y1 - y0) / long];
  const reach = Math.max(w0, w1) / 2 + 1;
  // A luz bate no lado de cima ou da esquerda.
  const side = -uy * -0.6 + ux * -0.8 > 0 ? 1 : -1;
  for (let y = Math.floor(Math.min(y0, y1) - reach); y <= Math.max(y0, y1) + reach; y++) for (let x = Math.floor(Math.min(x0, x1) - reach); x <= Math.max(x0, x1) + reach; x++) {
    const along = (x - x0) * ux + (y - y0) * uy;
    if (along < -0.5 || along > long + 0.5) continue;
    const half = (w0 + ((w1 - w0) * along) / long) / 2;
    const off = (-(x - x0) * uy + (y - y0) * ux);
    if (Math.abs(off) > half) continue;
    const u = half > 0.6 ? (off / half) * side : 0.2;
    const t = 0.52 + u * 0.4 + (wave(off * 1.1 + 40, seed) - 0.5) * grain + (noise(along / 7, off, seed) - 0.5) * grain * 1.4;
    p.set(x, y, tone(r, t, x, y));
  }
}

/** Copa ou moita, em cachos com luz em cima. */
export function leaves(p: P, cx: number, cy: number, rx: number, ry: number, r: Ramp, seed: number, size = 7) {
  const [dark, , , light] = [r[0]!, r[1]!, r[2]!, r[r.length - 1]!];
  for (let y = Math.floor(cy - ry - 3); y <= cy + ry + 3; y++) for (let x = Math.floor(cx - rx - 3); x <= cx + rx + 3; x++) {
    let [best, up, id] = [-9, 0, 0];
    const [i, j] = [Math.floor(x / size), Math.floor(y / (size * 0.75))];
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const px = (i + a + 0.2 + chance(i + a, j + b, seed) * 0.6) * size;
      const py = (j + b + 0.2 + chance(i + a, j + b, seed + 1) * 0.6) * size * 0.75;
      if (((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 > 1) continue;
      const d = size * (0.62 + chance(i + a, j + b, seed + 2) * 0.24) - Math.hypot(x - px, (y - py) * 1.25);
      if (d > best) [best, up, id] = [d, (py - y) / size + (px - x) / size / 2, chance(i + a, j + b, seed + 3)];
    }
    if (best < 0) continue;
    const high = (cy - y) / ry;
    const t = 0.42 + up * 0.62 + high * 0.24 + (id - 0.5) * 0.16 + (chance(x, y, seed) - 0.5) * 0.2;
    p.set(x, y, best < 0.8 && up < 0.1 ? dark : up > 0.52 && high > -0.2 && chance(x, y, seed + 5) > 0.45 ? light : tone(r, t, x, y));
  }
}

/** Cristal: um prisma de duas faces com a ponta clara. */
export function shard(p: P, x: number, y: number, long: number, wide: number, angle: number, r: Ramp, glow = false) {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const kind = (c: number) => (glow ? as(c, GLOW) : c);
  const reach = long + wide;
  for (let py = Math.floor(y - reach); py <= y + reach; py++) for (let px = Math.floor(x - reach); px <= x + reach; px++) {
    const along = (px - x) * ux + (py - y) * uy;
    const off = -(px - x) * uy + (py - y) * ux;
    if (along < -1 || along > long) continue;
    const tip = long - along;
    const half = Math.min(wide / 2, tip * 0.62) * (along < 2 ? 0.9 : 1);
    if (Math.abs(off) > half) continue;
    const lit = ux > 0 ? off < half * 0.15 : off > -half * 0.15;
    const t = (lit ? 0.7 : 0.26) + (along / long) * 0.26 + (Math.abs(off + half * 0.1) < 0.5 ? 0.16 : 0);
    p.set(px, py, kind(tip < 2 || (lit && Math.abs(Math.abs(off) - half) < 0.6 && along > long * 0.25) ? r[r.length - 1]! : tone(r, t, px, py, 0.5)));
  }
}

/** Leque de cristais saindo do chão (ou, com `up` negativo, do teto). */
export function cluster(p: P, x: number, y: number, size: number, r: Ramp, random: () => number, glow = false, up = 1) {
  const n = 3 + Math.floor(random() * 3 + size / 9);
  for (let k = 0; k < n; k++) {
    const u = n === 1 ? 0 : k / (n - 1) - 0.5;
    const long = size * (1 - Math.abs(u) * 1.1) * (0.7 + random() * 0.4);
    shard(p, x + u * size * 0.7, y, long, Math.max(2.4, size * (0.2 + random() * 0.12)), (-Math.PI / 2 + u * 1.5 + (random() - 0.5) * 0.2) * up, r, glow);
  }
}

/** Osso com as duas pontas grossas. */
export function bone(p: P, x0: number, y0: number, x1: number, y1: number, w: number, r: Ramp, seed = 1) {
  pole(p, x0, y0, x1, y1, w, w * 0.8, r, seed, 0.08);
  for (const [x, y] of [[x0, y0], [x1, y1]] as const) lump(p, x, y, w * 0.85, w * 0.75, r, seed, 0.05);
}

/** Costela ou presa: uma curva que afina. */
export function curve(p: P, points: readonly (readonly [number, number])[], w0: number, w1: number, r: Ramp, seed = 1) {
  const n = points.length - 1;
  for (let i = 0; i < n; i++) {
    const [a, b] = [points[i]!, points[i + 1]!];
    pole(p, a[0], a[1], b[0], b[1], w0 + ((w1 - w0) * i) / n, w0 + ((w1 - w0) * (i + 1)) / n, r, seed, 0.08);
  }
}

/** Arco de círculo em pontos, para `curve`. */
export const arch = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 10): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

/** Bloco de pedra lavrada, com chanfro. */
export function block(p: P, x: number, y: number, w: number, h: number, r: Ramp, seed = 1, chip = 0.12) {
  [x, y, w, h] = [Math.round(x), Math.round(y), Math.round(w), Math.round(h)];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const corner = Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j);
    if (corner < 1 && chance(x + i, y + j, seed) < chip * 5) continue;
    if ((j === 0 || i === w - 1) && noise(i / 2.4, j / 2.4, seed) < chip) continue;
    const t = 0.46 + (j === 0 ? 0.34 : j === h - 1 ? -0.3 : 0) + (i === 0 ? 0.16 : i === w - 1 ? -0.22 : 0) + (noise((x + i) / 4, (y + j) / 3, seed) - 0.5) * 0.26;
    p.set(x + i, y + j, tone(r, t, x + i, y + j));
  }
}

/** Coluna de pedra, com base e capitel; `broken` corta o alto torto. */
export function column(p: P, x: number, base: number, h: number, w: number, r: Ramp, seed: number, broken = false) {
  for (let i = 0; i < w; i++) {
    const u = (i + 0.5) / w;
    const cut = broken ? wave(i / 3, seed) * w * 0.8 : 0;
    p.column(x - w / 2 + i, base - h + cut, base, (y) => tone(r, 0.76 - u * 0.62 + (i % 3 === 1 ? -0.12 : 0) + ((base - y) % 17 < 1 ? -0.3 : 0) + (noise(i / 2, y / 5, seed) - 0.5) * 0.16, x + i, y));
  }
  block(p, x - w / 2 - 2, base - 4, w + 4, 4, r, seed);
  if (!broken) {
    block(p, x - w / 2 - 2, base - h - 4, w + 4, 4, r, seed + 1);
    block(p, x - w / 2 - 1, base - h, w + 2, 2, r, seed + 2, 0);
  }
}

/** Cogumelo. */
export function mushroom(p: P, x: number, base: number, size: number, cap: Ramp, stem: Ramp, glow = false) {
  const h = size * 1.25;
  pole(p, x, base, x + size * 0.12, base - h, size * 0.34, size * 0.26, stem, 3);
  for (let y = 0; y <= size * 0.62; y++) {
    const half = size * 0.74 * Math.sqrt(1 - (1 - y / (size * 0.62)) ** 2);
    for (let i = -Math.round(half); i <= Math.round(half); i++) {
      const c = tone(cap, 0.62 - (i / size) * 0.4 - (y / size) * 0.4, x + i, base + y);
      p.set(x + i + size * 0.12, base - h - size * 0.3 + y, glow ? as(c, GLOW) : c);
    }
  }
  const under = blend(cap[0]!, stem[0]!, 0.4);
  for (let i = -Math.round(size * 0.6); i <= size * 0.6; i++) p.set(x + i + size * 0.12, base - h + size * 0.32, glow ? as(cap[1]!, GLOW) : under);
}

/** Tufo de folhas finas. */
export function blades(p: P, x: number, base: number, n: number, tall: number, colors: Ramp, seed: number, lean = 0) {
  for (let k = 0; k < n; k++) {
    const u = n > 1 ? k / (n - 1) - 0.5 : 0;
    const h = tall * (0.55 + chance(k, 1, seed) * 0.5) * (1 - Math.abs(u) * 0.5);
    const bend = u * tall * 0.7 + lean + (chance(k, 2, seed) - 0.5) * 2;
    for (let v = 0; v < h; v++) p.set(x + u * n * 0.7 + bend * (v / tall) ** 1.7, base - 1 - v, colors[Math.min(colors.length - 1, Math.floor((v / h) * colors.length + (chance(k, 3, seed) - 0.3)))] ?? colors[0]!);
  }
}

/** Pinheiro com volume, em saias, com neve por cima quando houver. */
export function fir(p: P, x: number, base: number, tall: number, r: Ramp, snow: Ramp | null, seed: number) {
  pole(p, x, base, x, base - tall * 0.3, 3, 3, ramp('#2a1c1a #4a3228 #6e4c36'), seed);
  const skirts = Math.max(3, Math.round(tall / 9));
  for (let s = 0; s < skirts; s++) {
    const t = (s + 1) / skirts;
    const y1 = base - 3 - (1 - t) * (tall - 10);
    const wide = (2 + t * tall * 0.27) * (0.9 + chance(s, 1, seed) * 0.2);
    const h = (tall / skirts) * 1.55;
    for (let v = 0; v < h; v++) {
      const half = (v / h) ** 0.86 * wide;
      const y = y1 - h + v;
      for (let u = -half; u <= half; u++) {
        const edge = half - Math.abs(u);
        const droop = v > h - 3 && chance(Math.round(x + u), s, seed) > 0.5;
        if (droop && v > h - 2) continue;
        const top = v < h * 0.42 + (chance(Math.round(u) >> 1, s, seed + 2) - 0.5) * h * 0.4;
        const c = snow && top && u < half * 0.55 ? tone(snow, 0.85 - (u / wide) * 0.4 - v / h / 2, x + u, y) : tone(r, 0.52 - (u / wide) * 0.42 - (v / h) * 0.22 + (chance(Math.round(x + u), Math.round(y), seed) - 0.5) * 0.3 - (edge < 1 ? 0.1 : 0), x + u, y);
        p.set(x + u, y, c);
      }
    }
  }
}

/** Brilho em volta de uma fonte de luz, em pontilhado, por cima do que já está pintado. */
export function halo(p: P, x: number, y: number, radius: number, color: number, power = 0.5) {
  for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) {
    const k = (1 - Math.hypot(i, j) / radius) * power;
    if (k <= 0 || k < dither(Math.round(x + i), Math.round(y + j)) * 0.6) continue;
    const under = p.get(x + i, y + j);
    if (under) p.set(x + i, y + j, blend(under, color, k * 0.6));
  }
}

/** Tábuas curvas: preenche entre duas curvas, de cima e de baixo, com juntas e cravos. */
export function planks(p: P, x0: number, x1: number, top: (x: number) => number, low: (x: number) => number, c: Ramp, seed: number, hole?: (x: number, y: number) => boolean) {
  for (let x = Math.round(x0); x <= x1; x++) p.column(x, top(x), low(x) + 1, (y) => {
    if (hole?.(x, y)) return null;
    const v = (y - top(x)) / Math.max(1, low(x) - top(x));
    const row = Math.floor((y - top(x)) / 6);
    const seam = (y - Math.round(top(x))) % 6 === 0;
    const joint = (x + row * 17) % 37 === 0;
    return tone(c, seam || joint ? 0.12 : 0.74 - v * 0.42 + (chance(row, Math.floor((x + row * 17) / 37), seed) - 0.5) * 0.24 + (noise(x / 9, y / 2, seed) - 0.5) * 0.2, x, y);
  });
}

export const WOOD = ramp('#2f1f1c #4a3128 #6f4a35 #986a48 #c4935f');
export const PALE = ramp('#5b4a42 #83705f #ab9880 #d0c0a2 #f0e6c8');
export const BONE = ramp('#5d5560 #8f8478 #bfb396 #e2d8b8 #fbf6e2');
export const IRON = ramp('#1f1d28 #363443 #54525f #7d7c88 #b4b6bd');
export const GOLD = ramp('#5a3418 #94601f #cf9a34 #f2cf63 #fff4ba');
export const CLOTH = ramp('#4d1220 #8a1f2b #c93038 #ee5a4c');
export const FLAME = { hot: pack('#fff3b0'), warm: pack('#ffc24a'), red: pack('#f0702a'), deep: pack('#a83222') };
