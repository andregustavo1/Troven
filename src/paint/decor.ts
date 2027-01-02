import { T } from '../terrain';
import { plan as roomPlan, type RegionKey } from '../world/atlas';
import type { Place } from '../world/build';
import { between, chance, pick, wave, type Dice } from '../world/random';
import { BONE, CLOTH, GOLD, IRON, PALE, WOOD, arch, blades, block, bone, boulder, cluster, column, curve, fir, halo, leaves, lump, mushroom, pole, shard } from './brush';
import { beam, cloth, drip, fire, floater, kelp, lantern, smoke, vine } from './props';
import { branch, type Painter } from './room';
import { THEMES } from './themes';
import { GLOW, as, blend, pack, ramp, tone, type Ramp } from './surface';

export type Draw = (p: Painter, x: number, y: number, r: Dice) => void;
/** Um enfeite de chão: largura que pede, altura livre que pede, e com que frequência aparece. */
export interface Item { wide: number; tall: number; often: number; draw: Draw; inside?: boolean }

const { PI, round, floor } = Math;
const SNOW = ramp('#8fa6d0 #c3d3ec #eaf1fb #ffffff');
const FROND = ramp('#1f4a2c #35752f #62a83c #b4dc62');
const PINE = ramp('#14242e #1f3c40 #2f5a50 #4a7f62');
const MOSSY = ramp('#22301f #3d5430 #6d8444 #a5b766');
const CLAY = ramp('#4a2420 #7c3d2c #b0613c #da935a #f2c08a');
const CHAR = ramp('#0d0a0d #1b1418 #2c2126 #45353a');

/** Neve (ou outra coisa) por cima do que acabou de ser pintado entre `x0` e `x1`, logo acima do chão. */
function capped(p: Painter, x0: number, x1: number, top: number, base: number, c: Ramp, deep = 2) {
  for (let x = Math.ceil(x0); x <= x1; x++) for (let y = Math.max(1, round(top)); y < base - 1; y++) {
    if (p.touched.has(y * p.width + x) && !p.touched.has((y - 1) * p.width + x)) {
      const n = Math.max(1, round(deep * (0.4 + wave(x / 4, 3))));
      for (let v = 0; v < n; v++) p.set(x, y + v, c[Math.max(0, c.length - 1 - v)]!);
      break;
    }
  }
}

/** Pinta marcando o que foi pintado, para a neve saber onde pousar. */
function snowy(p: Painter, x0: number, x1: number, top: number, base: number, draw: () => void, deep = 2) {
  p.touched.clear();
  p.track = true;
  draw();
  p.track = false;
  capped(p, x0, x1, top, base, p.theme.cover.kind === 'snow' ? p.theme.cover.colors : SNOW, deep);
}

export const rock = (min: number, max: number): Draw => (p, x, y, r) => {
  const w = between(r, min, max);
  const h = w * between(r, 0.45, 0.8);
  const seed = floor(r() * 9999);
  const paint = () => boulder(p, x, y, w, h, p.theme.rock.slice(1), seed);
  if (p.theme.cover.kind === 'snow') snowy(p, x - w / 2, x + w / 2, y - h * 1.3, y, paint);
  else {
    paint();
    if (p.theme.cover.kind === 'grass' || p.theme.cover.kind === 'moss') for (let k = 0; k < w; k++) {
      const px = round(x - w / 2 + k);
      for (let v = round(y - h * 1.2); v < y; v++) if (p.get(px, v) && wave(px / 4, seed) > 0.5 && chance(px, v, seed) > 0.4 && v < y - h * 0.6 && p.solidish(px, v, seed)) { p.set(px, v, p.theme.cover.colors[2]!); break; }
    }
  }
};

const firs = (min: number, max: number): Draw => (p, x, y, r) => fir(p, x, y + 1, round(between(r, min, max)), PINE, SNOW, floor(r() * 9999));

export const dead: Draw = (p, x, y, r) => {
  const c = p.theme.cover.kind === 'snow' ? ramp('#1d1a28 #3a3346 #6a5f70') : p.theme.cover.kind === 'ash' ? CHAR : ramp('#1a1712 #37301f #6a5c3a');
  const seed = floor(r() * 9999);
  const tall = between(r, 14, 26);
  const paint = () => branch((a, b) => p.set(a, b, c[chance(a, b, seed) > 0.72 ? 2 : (a + b) % 3 ? 1 : 0]!), x, y, -PI / 2 + between(r, -0.18, 0.18), tall, between(r, 3, 5), 0, seed);
  if (p.theme.cover.kind === 'snow') snowy(p, x - 40, x + 40, y - 90, y, paint, 1);
  else paint();
  if (p.theme.hang === 'moss') for (let k = 0; k < 9; k++) {
    const a = round(x + between(r, -20, 20));
    for (let b = round(y - tall * 2.4); b < y - 12; b++) if (p.get(a, b) === c[1] || p.get(a, b) === c[0]) { for (let v = 1; v < 4 + r() * 12; v++) p.set(a, b + v, p.theme.hangColors[v % 4 ? 1 : 2]!); break; }
  }
};

export const stump: Draw = (p, x, y, r) => {
  const w = between(r, 9, 14);
  const h = between(r, 7, 12);
  pole(p, x, y, x + 1, y - h, w + 3, w, WOOD.slice(0, 4), 5, 0.4);
  for (let i = -w / 2; i <= w / 2; i++) for (let j = -1; j <= 1; j++) p.set(x + 1 + i, y - h + j, WOOD[Math.abs(i) % 3 < 1 ? 3 : 4]!);
  for (const s of [-1, 1]) pole(p, x + s * w * 0.4, y - 4, x + s * (w * 0.5 + 6), y, 4, 2, WOOD, 6);
};

export const log: Draw = (p, x, y, r) => {
  const long = between(r, 24, 38);
  pole(p, x - long / 2, y - 5, x + long / 2, y - 5, 10, 9, WOOD.slice(0, 4), floor(r() * 99), 0.45);
  p.oval(x + long / 2, y - 5, 2.4, 4.6, (dx, dy, far) => (far > 0.8 ? WOOD[1]! : round(Math.hypot(dx * 2, dy)) % 2 ? WOOD[4]! : WOOD[3]!));
  if (p.theme.cover.kind === 'snow') for (let i = -long / 2; i < long / 2; i++) p.set(x + i, y - 10 + (wave(i / 5, 3) > 0.7 ? 1 : 0), SNOW[3]!);
  else for (let i = -long / 2; i < long / 2; i++) if (wave(i / 4, 9) > 0.45) for (let v = 0; v < 1 + wave(i / 3, 4) * 3; v++) p.set(x + i, y - 10 + v, MOSSY[v ? 2 : 3]!);
  if (r() < 0.5) mushroom(p, x - long * 0.2, y - 10, 5, CLAY.slice(1), PALE);
};

export const fern: Draw = (p, x, y, r) => {
  const n = 5 + floor(r() * 4);
  const seed = floor(r() * 999);
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1) - 0.5;
    const long = between(r, 10, 17) * (1 - Math.abs(u) * 0.3);
    let [a, b, ang] = [x + u * 4, y, -PI / 2 + u * 1.5];
    for (let v = 0; v < long; v++) {
      a += Math.cos(ang);
      b += Math.sin(ang);
      ang += u * 0.13;
      p.set(a, b, FROND[1]!);
      const wide = Math.max(0, 3 - v / long * 3);
      if (v % 2) for (const s of [-1, 1]) for (let q = 1; q <= wide; q++) p.set(a - Math.sin(ang) * s * q, b + Math.cos(ang) * s * q, FROND[s < 0 ? 3 : 2 - (chance(k, v, seed) > 0.6 ? 1 : 0)]!);
    }
  }
};

export const bush: Draw = (p, x, y, r) => {
  const w = between(r, 12, 22);
  const c = p.theme.cover.kind === 'snow' ? PINE : FROND;
  leaves(p, x, y - w * 0.3, w, w * 0.5, c, floor(r() * 999), 6);
  if (c === FROND && r() < 0.6) for (let k = 0; k < 6; k++) p.set(x + between(r, -w, w) * 0.8, y - between(r, 2, w * 0.7), p.theme.accent[r() < 0.5 ? 1 : 2]!);
};

export const flowers: Draw = (p, x, y, r) => {
  const c = pick(r, [ramp('#c84a3a #ffb45a'), ramp('#7a5ac8 #d8b4ff'), ramp('#e8e4d0 #ffe08a')]);
  for (let k = 0; k < 6; k++) {
    const a = x + between(r, -9, 9);
    const h = between(r, 4, 9);
    for (let v = 0; v < h; v++) p.set(a, y - 1 - v, FROND[v % 3 ? 1 : 2]!);
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) p.set(a + i, y - h - 1 + j, c[0]!);
    p.set(a, y - h - 1, c[1]!);
  }
};

export const shrooms = (size: number, glow: boolean, cap?: Ramp): Draw => (p, x, y, r) => {
  const c = cap ?? pick(r, [ramp('#6a1f28 #b83a34 #ee7a4a #ffd8a0'), ramp('#6a4a24 #a8783a #dcb060 #fff0b0'), ramp('#3a2a5a #6a4a9a #a87ad0 #e8c8ff')]);
  const n = 2 + floor(r() * 3);
  for (let k = 0; k < n; k++) mushroom(p, x + (k - (n - 1) / 2) * size * between(r, 0.9, 1.4), y, size * between(r, 0.5, 1.1), c, PALE, glow);
  if (glow) p.lamps.push({ x, y: y - size, r: 26 + size * 3.4, power: 0.5, color: tint(c[2]!), kind: 'pulse' });
};

/** Multiplicador de luz na cor pedida. */
export function tint(color: number): readonly [number, number, number] {
  const [r, g, b] = [color & 255, (color >> 8) & 255, (color >> 16) & 255];
  const top = Math.max(r, g, b, 1);
  return [0.5 + (r / top) * 0.62, 0.5 + (g / top) * 0.62, 0.5 + (b / top) * 0.62];
}

export const barrel: Draw = (p, x, y) => {
  for (let j = 0; j < 13; j++) {
    const half = 5 + Math.sin((j / 12) * PI) * 1.4;
    for (let i = -round(half); i <= half; i++) p.set(x + i, y - 1 - j, j === 3 || j === 9 ? IRON[i < 0 ? 3 : 1]! : tone(WOOD, 0.72 - ((i + half) / half) * 0.3 - (i % 3 === 0 ? 0.18 : 0), x + i, y - j));
  }
  for (let i = -4; i <= 4; i++) p.set(x + i, y - 14, WOOD[3]!);
};
export const crate: Draw = (p, x, y, r) => {
  const box = (cx: number, base: number, s: number) => {
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const rim = i < 2 || j < 2 || i > s - 3 || j > s - 3 || Math.abs(i - j) < 1.5;
      p.set(cx - s / 2 + i, base - 1 - j, rim ? WOOD[i === 0 || j === s - 1 ? 4 : i === s - 1 || j === 0 ? 1 : 3]! : WOOD[(j % 4 === 0) ? 0 : 1]!);
    }
  };
  box(x, y, 13);
  if (r() < 0.6) box(x + 13, y, 10);
  if (r() < 0.4) box(x + 5, y - 13, 9);
  if (p.theme.cover.kind === 'snow') for (let i = -6; i <= 6; i++) if (p.get(x + i, y - 14) !== WOOD[4]) p.set(x + i, y - 14, SNOW[3]!);
};
export const fence: Draw = (p, x, y, r) => {
  const n = 3 + floor(r() * 3);
  for (let k = 0; k < n; k++) {
    const a = x + (k - (n - 1) / 2) * 9;
    pole(p, a, y, a + between(r, -1.5, 1.5), y - 12, 3, 3, WOOD, k);
    p.rect(a - 1, y - 13, 3, 1, SNOW[3]!);
  }
  const long = (n - 1) * 9;
  for (const h of [4, 9]) pole(p, x - long / 2 - 3, y - h, x + long / 2 + 3, y - h + between(r, -1, 1), 2, 2, WOOD, h);
};
export const post: Draw = (p, x, y) => {
  pole(p, x, y, x, y - 34, 3, 3, WOOD, 2);
  pole(p, x, y - 32, x + 9, y - 32, 2, 2, WOOD, 3);
  p.rect(x - 1, y - 35, 4, 1, SNOW[3]!);
  p.props.push(lantern(x + 8, y - 31, 5, p.lamps));
};
const rack: Draw = (p, x, y, r) => {
  for (const s of [-1, 1]) pole(p, x + s * 13, y, x + s * 11, y - 25, 3, 2, WOOD, 4 + s);
  pole(p, x - 14, y - 24, x + 14, y - 24, 2, 2, WOOD, 8);
  for (let k = -2; k <= 2; k++) {
    if (r() < 0.15) continue;
    const c = r() < 0.5 ? ramp('#5a6f8c #8fa9c0 #d8e6ee') : ramp('#8a4a34 #c97f56 #f0c090');
    const a = x + k * 5;
    for (let v = 0; v < 11; v++) { const w = v < 8 ? 1 + Math.sin((v / 8) * PI) * 1.2 : v - 8; for (let i = -round(w); i <= w; i++) p.set(a + i, y - 23 + v, c[i < 0 ? 2 : i > 0 ? 0 : 1]!); }
  }
};
const snowLamp: Draw = (p, x, y) => {
  // Uma lanterna de neve empilhada, com a chama dentro.
  for (let k = 0; k < 3; k++) for (const u of k < 2 ? [-1, 1] : [0]) lump(p, x + u * (5 - k), y - 3 - k * 4, 3.4, 3, SNOW, k + 3, 0.06);
  p.props.push(fire(x, y - 2, 5, p.lamps));
};
const pennant: Draw = (p, x, y, r) => {
  pole(p, x, y, x, y - 40, 3, 2, WOOD, 3);
  p.props.push(cloth(x + 1, y - 39, 17, 9, p.theme.accent, 'flag', 0, r() * 6));
};

const cairn: Draw = (p, x, y, r) => {
  let base = y;
  const n = 3 + floor(r() * 3);
  for (let k = 0; k < n; k++) {
    const w = 15 - k * 2.6;
    const h = between(r, 3.4, 5);
    lump(p, x + between(r, -1.4, 1.4), base - h * 0.6, w / 2, h * 0.7, p.theme.rock.slice(1), k * 7 + 3, 0.08);
    base -= h;
  }
  p.rect(x - 2, base - 1, 5, 1, SNOW[3]!);
};
const prayers: Draw = (p, x, y, r) => {
  const w = between(r, 44, 70);
  for (const s of [-1, 1]) pole(p, x + s * w / 2, y, x + s * w / 2, y - 32, 3, 2, WOOD, 5 + s);
  const hues = [ramp('#8a1f2b #d8343c #ff8a5c'), ramp('#8a5a1a #e0a030 #ffe08a'), ramp('#1f5a4a #3a9a70 #a0e0a0'), ramp('#24407a #4a78c0 #a8d0f4'), ramp('#a8a8b8 #e0e4f0 #ffffff')];
  const seed = r() * 9;
  p.props.push({
    x: x - w / 2, y: y - 32, w, h: 24,
    draw(put, time, wind) {
      for (let a = 0; a <= w; a++) {
        const t = a / w;
        const sag = Math.sin(t * PI) * 9 + Math.sin(time * 1.7 + a * 0.08 + seed) * (0.6 + Math.abs(wind)) * Math.sin(t * PI);
        const yy = round(y - 31 + sag);
        put(round(x - w / 2 + a), yy, WOOD[3]!);
        const k = floor(a / 8);
        if (a % 8 < 6 && a > 3 && a < w - 4) for (let v = 1; v < 7; v++) put(round(x - w / 2 + a + Math.sin(time * 4 + a * 0.3) * v * 0.16 + wind * v * 0.3), yy + v, hues[k % 5]![v < 2 ? 2 : a % 8 < 3 ? 1 : v > 5 ? 0 : 1]!);
      }
    },
  });
};

const ice: Draw = (p, x, y, r) => cluster(p, x, y, between(r, 10, 22), ramp('#4f7fb4 #86b8de #c4e6f6 #ffffff'), r);
export const stake: Draw = (p, x, y, r) => {
  const a = -PI / 2 + between(r, -0.45, 0.45);
  const long = between(r, 18, 26);
  const [tx, ty] = [x + Math.cos(a) * long, y + Math.sin(a) * long];
  pole(p, x, y + 1, tx, ty, 2, 2, WOOD.slice(1), 3);
  if (r() < 0.5) shard(p, tx, ty, 7, 4, a, IRON);
  else for (let v = 0; v < 7; v++) p.set(tx + v * 0.9, ty + 3 + v * 0.5, CLOTH[v < 3 ? 2 : 1]!);
};

export const cattails: Draw = (p, x, y, r) => {
  blades(p, x, y, 7, 20, MOSSY, floor(r() * 999));
  for (let k = 0; k < 3; k++) { const a = x + between(r, -7, 7); const h = between(r, 15, 24); for (let v = 0; v < h; v++) p.set(a, y - v, MOSSY[1]!); p.rect(a - 1, y - h - 5, 3, 6, WOOD[2]!); p.rect(a - 1, y - h - 5, 1, 6, WOOD[3]!); }
};
const skullPole: Draw = (p, x, y, r) => {
  pole(p, x, y, x + between(r, -2, 2), y - 28, 3, 2, WOOD, 3);
  skull(p, x, y - 30, 5, BONE, r() < 0.5);
  for (const s of [-1, 1]) for (let v = 0; v < 8; v++) p.set(x + s * 3 + Math.sin(v) * 0.6, y - 24 + v, v % 3 ? CLOTH[1]! : GOLD[3]!);
};
export function skull(p: Painter, x: number, y: number, size: number, c: Ramp, flip = false) {
  const s = flip ? -1 : 1;
  lump(p, x, y, size, size * 0.8, c, 5, 0.05);
  lump(p, x + s * size * 0.8, y + size * 0.35, size * 0.6, size * 0.42, c, 6, 0.05);
  p.oval(x + s * size * 0.32, y, size * 0.24, size * 0.26, pack('#1c1620'));
  for (let k = 0; k < 3; k++) p.set(x + s * (size * 0.7 + k * 1.6), y + size * 0.72, c[0]!);
}

export const ribs: Draw = (p, x, y, r) => {
  const n = 3 + floor(r() * 3);
  const h = between(r, 14, 30);
  for (let k = 0; k < n; k++) curve(p, arch(x + (k - n / 2) * h * 0.4, y + 2, h * 0.62, h * (1 - Math.abs(k - n / 2) * 0.1), -PI * 0.98, -PI * 0.42, 7), h * 0.16, 1.4, BONE, k);
};
export const heap: Draw = (p, x, y, r) => {
  for (let k = 0; k < 7; k++) { const a = between(r, -0.5, 0.5) + (r() < 0.5 ? PI : 0); const [cx, cy] = [x + between(r, -11, 11), y - 2 - r() * 6]; bone(p, cx, cy, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 2, BONE, k); }
  if (r() < 0.6) skull(p, x + between(r, -5, 5), y - 6, 4.6, BONE, r() < 0.5);
};
export const candle: Draw = (p, x, y, r) => {
  skull(p, x, y - 4, 5, BONE, r() < 0.5);
  p.rect(x - 1, y - 13, 3, 5, PALE[3]!);
  p.set(x + 1, y - 11, PALE[1]!);
  p.props.push(fire(x, y - 14, 4, p.lamps, [pack('#2c7a6a'), pack('#4fd0a8'), pack('#b0ffd8'), pack('#ffffff')].map((c) => as(c, GLOW)), [0.72, 1.12, 1]));
};
export const fungi: Draw = (p, x, y, r) => shrooms(between(r, 5, 9), true, ramp('#1f5a5c #35a090 #7ce8c8 #dcfff0'))(p, x, y, r);

const basalt: Draw = (p, x, y, r) => {
  const n = 3 + floor(r() * 4);
  for (let k = 0; k < n; k++) { const h = between(r, 8, 30) * (1 - Math.abs(k / (n - 1) - 0.5)); column6(p, x + (k - n / 2) * 7, y, h, 7, k); }
};
function column6(p: Painter, x: number, y: number, h: number, w: number, seed: number) {
  const c = p.theme.rock;
  for (let i = 0; i < w; i++) p.column(x + i, y - h, y, (v) => tone(c, (i < 2 ? 0.78 : i > w - 3 ? 0.22 : 0.5) + (v < y - h + 2 ? 0.25 : 0) + ((v + seed * 5) % 13 < 1 ? -0.3 : 0), x + i, v));
}
export const crack: Draw = (p, x, y, r) => {
  let [a, b] = [x - 12, y];
  const c = p.theme.accent;
  for (let k = 0; k < 26; k++) {
    a += 1;
    if (r() < 0.4) b = Math.max(y, Math.min(y + 9, b + (r() < 0.55 ? 1 : -1)));
    p.set(a, b, as(c[2]!, GLOW));
    p.set(a, b + 1, as(c[1]!, GLOW));
    if (r() < 0.3) for (let v = 2; v < 2 + r() * 8; v++) p.set(a, b + v, as(c[v < 4 ? 1 : 0]!, GLOW));
  }
  halo(p, x, y + 3, 15, c[1]!, 0.7);
  p.lamps.push({ x, y, r: 52, power: 0.5, color: [1.16, 0.74, 0.5], kind: 'pulse' });
};
export const vent: Draw = (p, x, y, r) => {
  boulder(p, x, y, 20, 8, p.theme.rock, floor(r() * 99));
  p.oval(x, y - 7, 5, 1.6, as(p.theme.accent[1]!, GLOW));
  p.lamps.push({ x, y: y - 8, r: 40, power: 0.45, color: [1.16, 0.74, 0.5], kind: 'pulse' });
  p.props.push(smoke(x, y - 8, 62, blend(p.theme.rock[3]!, pack('#ffffff'), 0.14)));
};
const obsidian: Draw = (p, x, y, r) => cluster(p, x, y, between(r, 10, 20), ramp('#0d0a16 #2a2040 #5c4a86 #e4d4ff'), r);

export const gems = (c: Ramp, big: number): Draw => (p, x, y, r) => {
  const size = between(r, big * 0.55, big);
  cluster(p, x, y + 1, size, c, r, true);
  halo(p, x, y - size * 0.4, round(size * 1.4), c[1]!, 0.5);
  p.lamps.push({ x, y: y - size * 0.5, r: 30 + size * 2.6, power: 0.56, color: tint(c[Math.min(c.length - 1, 2)]!), kind: 'pulse' });
};
const LILAC = ramp('#5a2a8c #9a4fd0 #dc94f4 #fff0ff');
const AZURE = ramp('#1f4f8c #3f95d8 #92dcf8 #f4ffff');
const JADE = ramp('#14604e #2fb488 #86f4c0 #f0fff6');

const bulb: Draw = (p, x, y, r) => {
  const h = between(r, 10, 22);
  curve(p, [[x, y], [x + 2, y - h * 0.5], [x + 5, y - h]], 3, 2, ramp('#1a3a44 #2a6a64 #5ab48c'), 4);
  p.oval(x + 5, y - h - 3, 4, 5, (dx, dy, far) => as(far > 0.8 ? JADE[1]! : dx + dy < -1 ? JADE[3]! : JADE[2]!, GLOW));
  p.lamps.push({ x: x + 5, y: y - h - 3, r: 40, power: 0.42, color: tint(JADE[2]!), kind: 'pulse' });
};
const stone: Draw = (p, x, y, r) => { p.props.push(floater(x, y - between(r, 26, 52), round(between(r, 5, 11)), p.theme.rock, r() * 9)); };

const coral = (c: Ramp): Draw => (p, x, y, r) => {
  const grow = (ax: number, ay: number, a: number, long: number, w: number, depth: number) => {
    const [bx, by] = [ax + Math.cos(a) * long, ay + Math.sin(a) * long];
    pole(p, ax, ay, bx, by, w, w * 0.8, c, depth, 0.12);
    if (depth > 3 || w < 1.6) { p.oval(bx, by, w * 0.8, w * 0.8, c[c.length - 1]!); return; }
    for (const s of [-1, 1]) grow(bx, by, a + s * between(r, 0.25, 0.6), long * between(r, 0.65, 0.9), w * 0.76, depth + 1);
  };
  grow(x, y + 1, -PI / 2, between(r, 6, 10), between(r, 4, 5.5), 0);
};
const brain: Draw = (p, x, y, r) => {
  const w = between(r, 9, 15);
  const c = ramp('#6a3a5c #a85a78 #e08a8a #ffc8a8');
  p.oval(x, y, w, w * 0.8, (dx, dy, far) => (dy > 0 ? null : tone(c, 0.75 - dx / w * 0.3 - far * 0.3 + (Math.sin(dx * 0.9 + Math.sin(dy * 0.8) * 2) > 0.3 ? 0.16 : -0.2), x + dx, y + dy)));
};
export const anemone: Draw = (p, x, y, r) => {
  const c = pick(r, [ramp('#5a2a7a #b05ad0 #f4b0ff'), ramp('#1f6a7a #35c0c0 #c0fff0'), ramp('#8a3a24 #f0803a #ffe08a')]).map((k) => as(k, GLOW));
  const n = 9;
  const seed = r() * 9;
  p.oval(x, y - 2, 6, 4, (_, dy) => c[dy < 0 ? 1 : 0]!);
  p.lamps.push({ x, y: y - 8, r: 50, power: 0.52, color: tint(c[1]!), kind: 'pulse' });
  p.props.push({ x: x - 14, y: y - 18, w: 28, h: 18, draw(put, time) {
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1) - 0.5;
      for (let v = 0; v < 11 - Math.abs(u) * 5; v++) put(round(x + u * 9 + u * v * 1.1 + Math.sin(time * 1.6 + k + v * 0.3 + seed) * v * 0.16), y - 4 - v, c[v > 7 ? 2 : 1]!);
    }
  } });
};
export const weeds: Draw = (p, x, y, r) => { for (let k = 0; k < 3; k++) p.props.push(kelp(x + (k - 1) * 6, y, round(between(r, 22, 58)), ramp('#123f3c #1f6b54 #3fa070 #93dc92'), r() * 9)); };
export const amphora: Draw = (p, x, y, r) => {
  const c = r() < 0.5 ? CLAY : ramp('#24343c #3f5a5c #7a9a8c #c0d0b0');
  const h = 15;
  for (let j = 0; j < h; j++) { const t = j / h; const half = t < 0.62 ? 1.6 + Math.sin((t / 0.62) * PI * 0.62) * 4.6 : t < 0.86 ? 2.4 : 3.4; for (let i = -round(half); i <= half; i++) p.set(x + i, y - 1 - j, tone(c, 0.7 - (i / half) * 0.36 - (j === 7 || j === 4 ? 0.3 : 0), x + i, y - j)); }
  for (const s of [-1, 1]) p.line([[x + s * 3, y - 13], [x + s * 5, y - 12], [x + s * 5, y - 9]], c[1]!);
};

export const pillar = (min: number, max: number, broken: number): Draw => (p, x, y, r) => column(p, x, y, between(r, min, max), 10, p.theme.rock.slice(1), floor(r() * 999), r() < broken);
export const rubble: Draw = (p, x, y, r) => { for (let k = 0; k < 6; k++) { const w = between(r, 4, 9); block(p, x + between(r, -14, 14) - w / 2, y - w * 0.7 - (k > 3 ? 5 : 0), w, w * 0.7, p.theme.rock.slice(1), k, 0.2); } };
export const brazier: Draw = (p, x, y) => {
  for (const s of [-1, 1]) pole(p, x + s * 5, y, x + s * 1.5, y - 9, 2, 2, IRON, 3);
  for (let j = 0; j < 5; j++) for (let i = -7 + j; i <= 7 - j; i++) p.set(x + i, y - 13 + j, IRON[j === 0 ? 3 : i < 0 ? 2 : 1]!);
  p.props.push(fire(x, y - 13, 9, p.lamps));
};
const weapons: Draw = (p, x, y, r) => {
  pole(p, x - 12, y - 14, x + 12, y - 14, 3, 3, WOOD, 3);
  for (const s of [-1, 1]) pole(p, x + s * 11, y, x + s * 11, y - 16, 3, 3, WOOD, 4);
  for (let k = -2; k <= 2; k++) { if (r() < 0.25) continue; pole(p, x + k * 4.4, y, x + k * 4.4 + 2, y - 26, 2, 2, WOOD.slice(1), k + 5); shard(p, x + k * 4.4 + 2, y - 26, 7, 4, -PI / 2 + 0.08, k % 2 ? IRON : ramp('#6f5a4a #a89478 #e0d0b0')); }
};
export const urn: Draw = (p, x, y, r) => { amphora(p, x, y, r); if (r() < 0.6) amphora(p, x + 11, y, r); };

export const items = (list: [number, number, number, Draw, boolean?][]): Item[] => list.map(([wide, tall, often, draw, inside]) => ({ wide, tall, often, draw, inside }));
const LOTUS = [ramp('#8a3a9a #e07ad8 #ffc0f0 #fff4ff'), ramp('#2a7a8a #4ad0c8 #b0fff0 #f4ffff'), ramp('#a8782a #f0c84a #fff0a0 #fffff0')];
/** Lótus do fundo: o caule procura a superfície, e a flor acesa balança com a água. */
export const lotus: Draw = (p, x, y, r) => {
  const { land } = p.site;
  let most = 6;
  while (most < 132 && !p.solid(x, y - most - 20) && land.water(x, y - most - 14) !== null) most += 2;
  const c = LOTUS[floor(r() * 3)]!.map((k) => as(k, GLOW));
  const stem = ramp('#1c3a2c #3a6a44 #78a860');
  const n = most > 50 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    const h = most * (k === 0 ? 1 : between(r, 0.35, 0.75));
    const [side, seed] = [(k - (n - 1) / 2) * 11, r() * 9];
    const sway = (v: number, time: number) => side * Math.min(1, v / 22) + Math.sin(time * 0.8 + v * 0.05 + seed) * (v / h) * 5;
    p.lamps.push({ x: x + side, y: y - h, r: k ? 62 : 96, power: k ? 0.5 : 0.62, color: tint(c[1]!), kind: 'pulse' });
    p.props.push({ x: round(x + side - 26), y: round(y - h - 10), w: 52, h: round(h + 12), draw(put, time) {
      for (let v = 0; v < h; v++) {
        const at = round(x + sway(v, time));
        put(at, round(y - v), stem[v % 7 < 5 ? 1 : 2]!);
        if (v % 26 === 13 && v < h - 10) for (let q = 1; q < 7; q++) put(at + (v % 52 < 26 ? q : -q), round(y - v - Math.sin(q / 2.4) * 2), stem[q < 5 ? 1 : 2]!);
      }
      const [bx, by] = [round(x + sway(h, time)), round(y - h)];
      for (let q = -3; q <= 3; q++) { const a = -PI / 2 + q * 0.42; for (let d = 1; d < 8 - Math.abs(q) * 0.5; d++) { put(round(bx + Math.cos(a) * d), round(by + Math.sin(a) * d), c[d > 5 ? 2 : q % 2 ? 0 : 1]!); put(round(bx + Math.cos(a) * d + 1), round(by + Math.sin(a) * d), c[d > 4 ? 2 : 1]!); } }
      put(bx, by - 2, c[3]!); put(bx + 1, by - 2, c[3]!);
      // Pólen aceso que se solta e sobe.
      const t = (time * 0.16 + seed) % 1;
      if (t < 0.8) put(round(bx + Math.sin(t * 9 + seed) * 5), round(by - 6 - t * 16), c[2]!);
    } });
  }
};
/** Largura, altura livre, frequência, e se só nasce coberto (`true`) ou só a céu aberto (`false`). */
export const DECOR: Partial<Record<RegionKey, Item[]>> = {
  coast: items([[18, 20, 4, rock(8, 20)], [30, 30, 2, ice], [16, 18, 1, barrel], [42, 16, 1.2, log], [34, 40, 1.4, firs(26, 44)], [26, 30, 0.8, stake], [22, 14, 0.6, (p, x, y, r) => { bone(p, x - 8, y - 3, x + 6, y - 2, 2, BONE); skull(p, x + 10, y - 4, 4, BONE, r() < 0.5); }]]),
  reef: items([[26, 34, 3, coral(ramp('#7a2a4c #d0506a #ff9a8a #ffe0c0'))], [24, 34, 2, coral(ramp('#8a4a1a #e08a30 #ffd070 #fff6c8'))], [26, 14, 2, brain], [22, 20, 2.4, anemone], [22, 60, 3.4, weeds], [16, 20, 1, amphora], [18, 16, 1.4, rock(8, 18)]]),
  village: items([[24, 40, 2.2, post], [40, 16, 2, fence], [30, 28, 1.4, crate], [16, 18, 1.4, barrel], [34, 30, 1.6, rack], [22, 20, 1.6, snowLamp], [28, 46, 1, pennant], [30, 50, 2, firs(30, 58)], [18, 16, 1, rock(8, 14)]]),
  valley: items([[30, 60, 4, firs(28, 74)], [36, 60, 2, firs(44, 84)], [44, 70, 1.4, dead], [22, 24, 2.4, rock(10, 26)], [40, 14, 1, log], [16, 28, 1, stake], [26, 26, 1, ice], [18, 14, 0.6, heap]]),
  peaks: items([[20, 24, 2.4, cairn], [74, 40, 1.6, prayers], [22, 24, 2, rock(10, 24)], [26, 28, 2, ice], [30, 50, 1, firs(20, 40)], [28, 50, 1, pennant]]),
  forest: items([[24, 22, 4, fern], [30, 24, 2.4, bush], [22, 14, 2.4, flowers], [22, 20, 2, shrooms(8, false)], [24, 18, 1.2, stump], [46, 18, 1, log], [22, 18, 1.8, rock(9, 22)], [40, 70, 0.8, (p, x, y, r) => sapling(p, x, y, r)]]),
  swamp: items([[22, 30, 3, cattails], [40, 70, 2, dead], [28, 34, 2.4, shrooms(13, true, ramp('#3a2a5c #7a4aa0 #c48ae0 #ffe0ff'))], [24, 20, 1.6, fern], [18, 34, 0.8, skullPole], [24, 18, 1.6, rock(9, 20)], [46, 18, 0.9, log], [22, 20, 2, shrooms(7, true, ramp('#4a5a1a #8aa030 #d0e060 #fcffc0'))]]),
  ruins: items([[24, 60, 2.4, pillar(22, 62, 0.8)], [34, 16, 2.4, rubble], [26, 24, 1.6, brazier], [30, 30, 1, weapons], [28, 18, 1.4, urn], [18, 28, 1.6, stake], [24, 14, 1, heap], [40, 60, 0.7, dead], [16, 16, 0.8, barrel]]),
  bones: items([[44, 40, 2.4, ribs], [30, 16, 2, heap], [18, 24, 2, candle], [24, 20, 2.6, fungi], [22, 18, 1.4, rock(9, 22)], [24, 16, 1.4, (p, x, y, r) => skull(p, x, y - 7, between(r, 6, 11), BONE, r() < 0.5)]]),
  volcano: items([[44, 34, 3, basalt], [30, 10, 2, crack], [26, 70, 1.4, vent], [26, 24, 1.8, obsidian], [40, 60, 1.2, dead], [22, 18, 1.4, rock(9, 22)], [24, 14, 0.7, heap]]),
  crater: items([[30, 30, 3, gems(JADE, 22)], [18, 28, 2, bulb], [30, 60, 2, stone], [24, 20, 2, rock(9, 24)], [26, 24, 1, obsidian]]),
  crystal: items([[34, 34, 3, gems(LILAC, 26)], [30, 30, 2.4, gems(AZURE, 22)], [22, 20, 2, shrooms(7, true, AZURE)], [24, 20, 2, rock(9, 22)]]),
  temple: items([[24, 26, 2, brazier], [28, 18, 2, urn], [24, 80, 1.6, pillar(46, 72, 0.2)], [30, 30, 0.6, weapons], [30, 16, 0.6, rubble]]),
};

/** O chão do pântano que a água cobriu. */
const SUNK: Item[] = items([[34, 40, 3, lotus], [22, 50, 3, weeds], [46, 18, 1.4, log], [30, 50, 1, dead], [18, 34, 0.7, skullPole], [24, 18, 1.4, rock(9, 20)], [22, 18, 1.4, shrooms(8, true, ramp('#1f5a5a #35a89a #a0f0d0 #f0fff8'))]]);

function sapling(p: Painter, x: number, y: number, r: Dice) {
  const h = between(r, 26, 46);
  curve(p, [[x, y], [x + 1, y - h * 0.5], [x + between(r, -3, 4), y - h]], 4, 2, WOOD, 3);
  leaves(p, x + 1, y - h - 4, 15, 10, FROND, floor(r() * 999), 7);
}

/** Árvore grande: o tronco vai ao fundo, com raízes, galhos e copa. */
export function tree(p: Painter, t: { x: number; y0: number; y1: number; r: number }, r: Dice) {
  const swamp = p.site.plan.region === 'swamp';
  const burnt = p.site.plan.region === 'ashwood';
  const bark = swamp ? ramp('#12140f #23271a #3c3f28 #5e5c3a #7d7a4e') : burnt ? ramp('#0a080a #171315 #2a2324 #43383a #665656') : ramp('#1f1614 #38281f #5a4130 #7f6044 #a8875c');
  const seed = floor(r() * 9999);
  for (let y = round(t.y0); y < t.y1; y++) {
    const low = Math.max(0, 1 - (t.y1 - y) / (t.r * 2.4));
    const half = t.r * (0.72 + 0.28 * ((y - t.y0) / (t.y1 - t.y0))) + low ** 2 * t.r * 1.1;
    const bend = Math.sin(y / 46 + seed) * t.r * 0.16;
    for (let u = -Math.ceil(half); u <= half; u++) {
      const v = u / half;
      if (low > 0.35 && Math.abs(v) > 0.55 && wave(u / 4 + 30, seed) < low * 0.7) continue;
      const line = wave(u * 0.7 + wave(y / 14, seed) * 3 + 50, seed + 1);
      const k = 0.6 - v * 0.42 + (line - 0.5) * 0.62 + (line < 0.2 ? -0.25 : 0) + (chance(round(t.x + u), y >> 1, seed) - 0.5) * 0.1;
      p.set(t.x + u + bend, y, tone(bark, k, round(t.x + u), y));
    }
  }
  // Nós e musgo no tronco.
  for (let k = 0; k < 2 + t.r / 6; k++) {
    const y = between(r, t.y0 + 20, t.y1 - 20);
    if (r() < 0.4) p.oval(t.x + between(r, -0.3, 0.3) * t.r, y, t.r * 0.3, t.r * 0.38, (_, __, far) => bark[far > 0.72 ? 3 : 0]!);
    else for (let q = 0; q < 26; q++) { const a = t.x - t.r * between(r, 0.2, 0.95); const b = y + between(r, -8, 8); if (p.get(a, b)) p.set(a, b, p.theme.cover.colors[r() < 0.5 ? 1 : 2]!); }
  }
  if (burnt) {
    // Queimada: brasas nas fendas, nenhuma folha, e a ponta partida.
    for (let k = 0; k < t.r * 1.4; k++) { const [a, b] = [t.x + between(r, -0.6, 0.6) * t.r, between(r, t.y0 + 10, t.y1 - 4)]; for (let v = 0; v < between(r, 2, 6); v++) p.set(a, b + v, as(p.theme.accent[v % 3 ? 0 : 1]!, GLOW)); }
    for (let k = 0; k < 4; k++) branch((a, b) => p.set(a, b, bark[2]!), t.x + between(r, -0.5, 0.5) * t.r, t.y0 + 8 + k * 9, -PI / 2 + (k % 2 ? 1 : -1) * between(r, 0.3, 1.1), between(r, 10, 20), t.r * 0.5, 2, seed + k);
    return;
  }
  // A copa, acima de tudo.
  const crown = swamp ? MOSSY : FROND;
  for (let k = 0; k < 4; k++) leaves(p, t.x + between(r, -1, 1) * t.r * 3.4, t.y0 + between(r, -4, 12), t.r * between(r, 2.2, 3.6), between(r, 9, 15), crown, seed + k, 8);
}

/** Pontas de galho com folhas, em cada plataforma viva. */
function boughs(p: Painter, r: Dice) {
  const { land } = p.site;
  for (const v of land.vines) if (r() < 0.6 && v.root === undefined) leaves(p, v.x + between(r, -4, 4), v.y0 + 1, 8, 4, p.theme.cover.colors, floor(r() * 999), 5);
}

/** O que há dentro do esconderijo: uma cama, e uma luz pequena na entrada. */
function den(p: Painter, h: Place, r: Dice) {
  const snow = p.theme.cover.kind === 'snow';
  const bed = snow ? ramp('#5a4a3a #94805c #ccb684 #efe0b0') : p.site.plan.region === 'crystal' ? ramp('#3a4a7a #6a8ab8 #a8cce4 #e8fbff') : ramp('#4a3a22 #84683a #c0a05c #ead494');
  for (let i = -15; i <= 15; i++) {
    const tall = 5 * Math.sqrt(1 - (i / 15.5) ** 2) - (Math.abs(i) < 8 ? 1.6 : 0) + chance(i, 1, 9) * 1.6;
    for (let v = 0; v < tall; v++) p.set(h.x + i, h.y - 1 - v, tone(bed, 0.3 + (v / 5) * 0.6 + (chance(i, v, 4) - 0.5) * 0.5, round(h.x + i), v));
  }
  for (let k = 0; k < 9; k++) { const a = h.x + between(r, -16, 16); p.line([[a, h.y - 3], [a + between(r, -4, 4), h.y - 6 - r() * 2]], bed[2 + floor(r() * 2)]!); }
  // Desenhos de quem já dormiu ali.
  const ink = p.theme.rock[5]!;
  const [mx, my] = [h.x + between(r, -14, 6), h.y - 22];
  for (let k = 0; k < 4 + r() * 5; k++) p.line([[mx + k * 2, my], [mx + k * 2, my + 4]], blend(ink, p.theme.wall[2]!, 0.35));
  p.props.push(fire(h.x + (r() < 0.5 ? -21 : 21), h.y - 1, 3, p.lamps));
}

/** Fachos, pingos, luzes e o que se prende às paredes. */
function interior(p: Painter, r: Dice, taken: (x: number, y: number, w: number) => boolean, light?: Draw) {
  const { site, theme } = p;
  const { land, plan } = site;
  const region = plan.region;
  for (let c = 4; c < land.cols - 4; c += 1 + floor(r() * 7)) for (let q = 3; q < land.rows - 4; q++) {
    if (!p.solid(c * T + 4, q * T - 1) || p.solid(c * T + 4, q * T + 1)) continue;
    let free = 0;
    while (free < 26 && !p.solid(c * T + 4, (q + free) * T + 4)) free++;
    if (free < 6 || land.flood[(q + 1) * land.cols + c]) continue;
    const x = c * T + 4;
    let y = q * T;
    while (y > 0 && !p.solid(x, y)) y--;
    const dice = r();
    if (p.bricked) {
      if (dice < 0.16) p.props.push(lantern(x, y + 1, round(between(r, 10, Math.min(46, free * 5))), p.lamps));
      else if (dice < 0.34 && free > 9) {
        const mark = region === 'village' ? crown : region === 'temple' ? ember : undefined;
        p.props.push(cloth(x - 6, y + 2, round(between(r, 26, Math.min(56, free * 5))), 13, region === 'ruins' ? ramp('#2a1620 #4a2028 #7a2c30 #a8483c') : region === 'temple' ? ramp('#4a1f2a #8a3230 #c2603c #e8a860') : theme.accent, 'banner', region === 'ruins' ? 0.7 : 0, r() * 9, region === 'ruins' ? undefined : mark));
      } else if (dice < 0.42) for (let v = 0; v < between(r, 10, free * 5); v++) if (v % 5 !== 4) p.set(x + (v % 5 === 0 || v % 5 === 3 ? 0 : v % 2 ? -1 : 1), y + v, IRON[v % 5 === 0 ? 3 : 1]!);
    } else if (dice < 0.1) p.props.push(drip(x, y + 6, (q + free) * T - y - 8, theme.water[3]!, floor(r() * 999)));
    else if (dice < 0.15 && (region === 'crystal' || region === 'crater')) {
      const c2 = region === 'crater' ? JADE : r() < 0.5 ? LILAC : AZURE;
      const size = between(r, 12, 22);
      cluster(p, x, y - 1, size, c2, r, true, -1);
      p.lamps.push({ x, y: y + size * 0.5, r: 60, power: 0.5, color: tint(c2[2]!), kind: 'pulse' });
    } else if (dice < 0.14 && region === 'coast') beam(x, y, free * T * 0.8, 20, between(r, -0.3, 0.3), p.lamps, [0.8, 0.98, 1.16]);
    q += 3;
  }
  // Uma fonte de luz a cada tanto, para nada ficar num breu só.
  const source: Partial<Record<RegionKey, Draw>> = { coast: ice, reef: anemone, village: brazier, valley: (g, x, y) => glowMoss(g, x, y, r), peaks: snowLamp, forest: shrooms(8, true, ramp('#2a5a3a #4a9a50 #a0e070 #f4ffc8')), swamp: shrooms(9, true, ramp('#3a2a5c #7a4aa0 #c48ae0 #ffe0ff')), ruins: brazier, bones: candle, volcano: crack, crater: gems(JADE, 18), crystal: gems(r() < 0.5 ? LILAC : AZURE, 20), temple: brazier };
  const own = light ?? source[region];
  const lit = (x: number, y: number) => p.lamps.some((l) => Math.hypot(l.x - x, (l.y - y) * 1.3) < l.r * 1.3) || p.open[floor((y - 6) / T) * land.cols + floor(x / T)]! > 0.6;
  for (const f of [...site.floors, ...(WET.includes(region) ? site.beds : [])]) for (let x = f.x - f.wide / 2 + 16; x < f.x + f.wide / 2 - 14; x += 26) {
    if (f.tall < 26 || lit(x, f.y) || taken(x, f.y, 20)) continue;
    (region === 'swamp' && land.water(x, f.y - 4) !== null ? lotus : own)?.(p, x, f.y, r);
    if (region === 'coast') p.lamps.push({ x, y: f.y - 8, r: 66, power: 0.44, color: [0.7, 0.96, 1.16], kind: 'pulse' });
  }
}

function glowMoss(p: Painter, x: number, y: number, r: Dice) {
  const c = ramp('#1f6a7a #45b8c8 #b0f4f4');
  for (let k = 0; k < 40; k++) { const [a, b] = [x + between(r, -13, 13), y + between(r, 0, 4)]; if (p.solid(a, b)) p.set(a, b, as(c[floor(r() * 3)]!, GLOW)); }
  blades(p, x, y, 6, 7, c.map((k) => as(k, GLOW)), floor(r() * 99));
  p.lamps.push({ x, y: y - 4, r: 58, power: 0.46, color: [0.68, 1.02, 1.12], kind: 'pulse' });
}

/** Coroa bordada nos estandartes da vila. */
function crown(u: number, v: number): number | null {
  const [i, j] = [u - 6, v - 9];
  if (j < 0 || j > 5 || Math.abs(i) > 4) return null;
  return j > 3 || (Math.abs(i) % 4 === 0) || (j > 1 && Math.abs(i) !== 2) ? GOLD[j > 3 ? 2 : 3]! : null;
}
/** Chama bordada nos do templo. */
function ember(u: number, v: number): number | null {
  const [i, j] = [u - 6, v - 7];
  if (j < 0 || j > 11) return null;
  return Math.abs(i) < (j < 7 ? j * 0.55 : (11.5 - j) * 0.9) ? GOLD[Math.abs(i) < 2 && j > 5 ? 4 : 3]! : null;
}

/** Janelas altas nos salões do castelo: luz de fora caindo no chão. */
function windows(p: Painter, r: Dice) {
  const { site, theme } = p;
  if (site.plan.style !== 'built' || ['temple', 'dunes', 'abyss'].includes(site.plan.region)) return;
  const glass = site.plan.region === 'ruins' ? theme.sky.slice(1, 5) : ramp('#3a5a9c #6a90cc #a8c8ec #f0f6ff');
  for (const f of site.floors) {
    if (f.tall < 70 || f.wide < 90) continue;
    for (let x = f.x - f.wide / 2 + 40; x < f.x + f.wide / 2 - 30; x += 74 + floor(r() * 20)) {
      const y = f.y - 34;
      const h = Math.min(44, f.tall - 34);
      if ([-10, 0, 10].some((d) => p.solid(x + d, y) || p.solid(x + d, y - h) || p.solid(x + d, y - h / 2))) continue;
      // Nada de janela atrás do que já ocupa a parede: um mural, uma torre, um trono.
      if (site.plan.region !== 'village' && [...site.marks.values()].some((m) => Math.abs(m.x - x) < m.wide / 2 + 14 && y < m.y + 8 && y > m.y - 130)) continue;
      for (let v = 0; v < h + 7; v++) {
        const half = v < 8 ? Math.sqrt(1 - ((8 - v) / 8.5) ** 2) * 8 : 8;
        for (let i = -round(half) - 2; i <= half + 2; i++) {
          const rim = Math.abs(i) > half || v > h + 3;
          const bar = !rim && (i === 0 || (v > 8 && v % 11 === 0));
          const gone = site.plan.region === 'ruins' && chance(floor(i / 5), floor(v / 7), round(x)) > 0.6;
          p.set(x + i, y - h + v, rim ? theme.rock[i < 0 ? 5 : 3]! : bar ? theme.rock[1]! : gone ? as(glass[0]!, GLOW) : as(tone(glass, 0.3 + v / h * 0.5 + (chance((i + 9) >> 2, v >> 3, round(x)) - 0.5) * 0.5, round(x + i), v), GLOW));
        }
      }
      beam(x, y - h / 2, h + 40, 16, 0.35, p.lamps, site.plan.region === 'ruins' ? [1.1, 0.92, 0.72] : [0.86, 0.96, 1.16]);
    }
  }
}

/** Regiões de mar: o que vive no chão vive também no fundo. */
/** Onde o fundo também é enfeitado. */
const WET: readonly RegionKey[] = ['reef', 'abyss', 'swamp'];

/** Os trechos de chão de rocha em que se anda sem pular, com as rampas: altura do chão e espaço livre em cada coluna. */
export function grounds(p: Painter) {
  const { land, nav } = p.site;
  const { cols, rows } = land;
  const seen = new Uint8Array(cols * rows);
  const out: { c0: number; ys: number[]; free: number[] }[] = [];
  const wet = WET.includes(p.site.plan.region);
  const good = (i: number) => nav.feet[i]! > 0 && (!land.flood[i] || wet) && land.tiles[i + cols] !== 2;
  for (let c = 0; c < cols; c++) for (let q = 2; q < rows - 1; q++) {
    let i = q * cols + c;
    if (seen[i] || !good(i)) continue;
    const run = { c0: c, ys: [] as number[], free: [] as number[] };
    for (let x = c; x < cols; x++) {
      seen[i] = 1;
      run.ys.push(nav.feet[i]!);
      let up = 1;
      while (up < 14 && i - up * cols > 0 && land.tiles[i - up * cols] !== 1) up++;
      run.free.push(up * T);
      const next: number | undefined = [0, -cols, cols].map((k) => i + 1 + k).find((j) => x + 1 < cols && j > 0 && j < cols * rows - cols && !seen[j] && good(j) && Math.abs(nav.feet[j]! - nav.feet[i]!) <= 9);
      if (next === undefined) break;
      i = next;
    }
    if (run.ys.length > 2) out.push(run);
  }
  return out;
}

/** Enfeita a sala. `own` e `light` são o que nasce no chão da região e o que a alumia por dentro, quando não vêm daqui. */
export function decorate(p: Painter, own?: readonly Item[], light?: Draw) {
  const { site, theme } = p;
  const r = p.random;
  const { land, plan } = site;
  if (!site.wood && plan.region !== 'ashwood') for (const t of site.trunks) tree(p, t, r);
  if (theme.vine === 'ivy' || theme.vine === 'root') boughs(p, r);
  windows(p, r);

  // Onde já há alguma coisa.
  const used: { x0: number; x1: number; y: number }[] = [];
  for (const d of site.doors) if (d.side === 'up' || d.side === 'down') used.push({ x0: d.at * T - 26, x1: d.at * T + 34, y: -1 });
  for (const b of site.burrows) used.push({ x0: b.x - (b.side > 0 ? 72 : 20), x1: b.x + (b.side > 0 ? 20 : 72), y: b.y });
  for (const h of site.hollows) used.push({ x0: h.x - 46, x1: h.x + 46, y: h.y });
  for (const [, m] of site.marks) used.push({ x0: m.x - m.wide / 2 - 4, x1: m.x + m.wide / 2 + 4, y: m.y });
  for (const v of land.vines) used.push({ x0: v.x - 5, x1: v.x + 5, y: v.y1 });
  // Manter livre também a boca superior das cordas do castelo.
  if (plan.id === 'ca1' || plan.id === 'ca2') for (const v of land.vines) used.push({ x0: v.x - 10, x1: v.x + 10, y: v.y0 });
  if (plan.id === 'ca1') used.push({x0:264,x1:286,y:448});
  const taken = (x: number, y: number, w: number) => used.some((u) => (u.y < 0 || Math.abs(u.y - y) < 40) && u.x1 > x - w / 2 && u.x0 < x + w / 2);

  if (!p.outside || p.bricked) interior(p, r, taken, light);
  const list = own ?? DECOR[plan.region]!;
  for (const g of grounds(p)) {
    const end = (g.c0 + g.ys.length) * T;
    for (let x = g.c0 * T + between(r, 3, 24); x < end - 8;) {
      // No pântano, o que nasce no fundo é outra coisa.
      const here = plan.region === 'swamp' && land.water(x, g.ys[floor(x / T) - g.c0]! - 4) !== null ? SUNK : list;
      let k = r() * here.reduce((s, i) => s + i.often, 0);
      const item = here.find((i) => (k -= i.often) < 0) ?? here[0]!;
      const [a, b] = [floor(x / T) - g.c0, floor((x + item.wide) / T) - g.c0];
      const span = g.ys.slice(a, b + 1);
      const at = x + item.wide / 2;
      const y = Math.max(...span);
      const sky = p.outside && !p.bricked && !site.back[Math.max(0, (y >> 3) - 2) * land.cols + (at >> 3)];
      if ((item.inside === undefined || item.inside !== sky) && b < g.ys.length && y - Math.min(...span) <= 8 && item.tall < Math.min(...g.free.slice(a, b + 1)) && !taken(at, y, item.wide)) {
        item.draw(p, round(at), round((g.ys[floor(at / T) - g.c0] ?? y) + (y - Math.min(...span) > 3 ? 2 : 0)), r);
        x += item.wide;
      }
      x += between(r, 4, plan.quiet ? 120 : p.bricked ? 60 : 30);
    }
  }
  for (const h of site.hollows) den(p, h, r);
  for (const v of land.vines) p.props.push(vine(v, v.kin ? THEMES[roomPlan(v.kin).region] : theme, round(v.x)));
  if (plan.lava !== undefined) for (let x = 20; x < p.width; x += 56) {
    const y = round(plan.lava * land.rows) * T;
    if (!p.solid(x, y + 4)) p.lamps.push({ x, y: y - 4, r: 104, power: 0.62, color: [1.2, 0.72, 0.44], kind: 'pulse' });
  }
}
