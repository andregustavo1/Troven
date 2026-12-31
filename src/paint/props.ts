import type { Vine } from '../terrain';
import { chance, wave } from '../world/random';
import { FLAME, GOLD, IRON, WOOD } from './brush';
import type { Lamp, Prop } from './room';
import { GLOW, as, blend, dither, pack, ramp, type Ramp } from './surface';
import type { Theme, VineStyle } from './themes';

/** O que se mexe sozinho: chamas, bandeiras, cipós, algas, fumaça, pingos. Cada um é desenhado a cada quadro. */

type Put = (x: number, y: number, color: number) => void;
const { sin, round, floor, abs, max, min } = Math;

export const HEAT = [FLAME.deep, FLAME.red, FLAME.warm, FLAME.hot].map((c) => as(c, GLOW));

/** Labaredas: `size` é a altura; as cores vão da ponta para a base. */
export function flame(put: Put, x: number, y: number, size: number, time: number, colors: readonly number[] = HEAT, wild = 1) {
  const w = max(1.5, size * 0.36);
  for (let u = -Math.ceil(w); u <= w; u++) {
    const lick = wave(time * 7 * wild + u * 0.55 + x, 3) * 0.62 + wave(time * 13 * wild - u * 0.9, 7) * 0.38;
    const h = size * (1 - (abs(u) / (w + 0.6)) ** 1.7) * (0.45 + lick * 0.8);
    for (let v = 0; v < h; v++) {
      const t = v / size + (abs(u) / w) * 0.34;
      const lean = sin(time * 5 + v * 0.35 + x) * (v / size) * 1.8;
      put(round(x + u + lean), round(y - v), colors[t < 0.2 ? 3 : t < 0.46 ? 2 : t < 0.8 ? 1 : 0]!);
    }
  }
  // Fagulhas que se soltam.
  for (let k = 0; k < 2; k++) {
    const life = (time * (0.7 + k * 0.23) + chance(round(x), k) * 9) % 1;
    if (life < 0.8) put(round(x + sin(life * 9 + k * 4) * w * 0.8), round(y - size * (0.8 + life * 1.2)), colors[life < 0.4 ? 2 : 1]!);
  }
}

export function fire(x: number, y: number, size: number, lamps: Lamp[], colors?: readonly number[], glow: readonly [number, number, number] = [1.12, 0.92, 0.66]): Prop {
  lamps.push({ x, y: y - size * 0.7, r: 34 + size * 5, power: 0.72, color: glow, kind: 'fire' });
  return { x: x - size, y: y - size * 2.2, w: size * 2, h: size * 2.4, draw: (put, time) => flame(put, x, y, size, time, colors) };
}

/** Fumaça que sobe e se desfaz. */
export function smoke(x: number, y: number, tall: number, color: number, speed = 1): Prop {
  return {
    x: x - 20, y: y - tall, w: 40, h: tall,
    draw(put, time, wind) {
      for (let k = 0; k < 7; k++) {
        const life = (time * 0.11 * speed + k / 7 + chance(round(x), k)) % 1;
        const r = 2 + life * 6;
        const cx = x + sin(life * 5 + k * 2) * 3 + wind * life * 14;
        const cy = y - life * tall;
        const thin = 0.2 + life * 0.85;
        for (let j = -floor(r); j <= r; j++) for (let i = -floor(r); i <= r; i++) if (i * i + j * j < r * r && dither(round(cx + i), round(cy + j)) > thin) put(round(cx + i), round(cy + j), color);
      }
    },
  };
}

/** Pano preso num mastro (de lado) ou numa viga (pendurado). */
export function cloth(x: number, y: number, long: number, wide: number, colors: Ramp, style: 'flag' | 'banner', torn: number, seed: number, mark?: (u: number, v: number) => number | null): Prop {
  const flag = style === 'flag';
  return {
    x: x - 6, y: y - 6, w: (flag ? long : wide) + 12, h: (flag ? wide : long) + 14,
    draw(put, time, wind) {
      const blow = 0.6 + abs(wind);
      for (let a = 0; a < long; a++) {
        const t = a / long;
        const swing = sin(time * (flag ? 5.2 : 1.7) * blow - a * (flag ? 0.42 : 0.16) + seed) * t * (flag ? 2.2 : 1.3) * blow;
        const lit = Math.cos(time * (flag ? 5.2 : 1.7) * blow - a * (flag ? 0.42 : 0.16) + seed);
        for (let b = 0; b < wide; b++) {
          if (torn && a > long * (1 - torn * wave(b / 2.3, seed))) continue;
          if (!torn && !flag && a > long - 4 && abs(b - (wide - 1) / 2) > (long - a) * (wide / 8)) continue;
          const own = mark?.(flag ? a : b, flag ? b : a);
          const edge = b === 0 || b === wide - 1;
          const c = own ?? colors[max(0, min(colors.length - 1, round(1.7 + lit * 0.9 + (edge ? -0.9 : 0) - t * 0.3)))]!;
          if (flag) put(round(x + a * (0.94 - (1 - blow) * 0.1)), round(y + b + swing + a * 0.12), c);
          else put(round(x + b + swing), round(y + a), c);
        }
      }
    },
  };
}

/** Lanterna pendurada, que balança. */
export function lantern(x: number, y: number, drop: number, lamps: Lamp[], colors: Ramp = GOLD, light: readonly [number, number, number] = [1.1, 0.94, 0.7], frame: Ramp = IRON): Prop {
  lamps.push({ x, y: y + drop + 4, r: 74, power: 0.66, color: light, kind: 'fire' });
  return {
    x: x - 8, y, w: 16, h: drop + 12,
    draw(put, time, wind) {
      const a = sin(time * 1.25 + x) * 0.05 + wind * 0.07;
      for (let v = 0; v < drop; v++) if (v % 3) put(round(x + sin(a) * v), y + v, frame[2]!);
      const [cx, cy] = [round(x + sin(a) * drop), y + drop];
      const flick = wave(time * 6 + x, 5);
      for (let j = 0; j < 8; j++) for (let i = -3; i <= 3; i++) {
        if ((j === 0 || j === 7) && abs(i) > 1) continue;
        const rim = j === 0 || j === 7 || abs(i) === 3;
        put(cx + i, cy + j, rim ? frame[j < 2 ? 3 : 1]! : as(colors[min(colors.length - 1, 2 + (abs(i) + abs(j - 4) < 2 + flick * 1.6 ? 2 : flick > 0.5 ? 1 : 0))]!, GLOW));
      }
    },
  };
}

/** Pingo que se solta do teto de tempos em tempos. */
export function drip(x: number, y: number, drop: number, color: number, seed: number): Prop {
  const every = 2.4 + chance(seed, 1) * 4;
  return {
    x: x - 3, y, w: 6, h: drop + 2,
    draw(put, time) {
      const t = (time + chance(seed, 2) * 9) % every;
      if (t < 0.9) { if (t > 0.3) put(x, y, color); return; }
      const fall = 300 * (t - 0.9) ** 2;
      if (fall < drop) for (let k = 0; k < 2 + min(2, fall / 40); k++) put(x, round(y + fall - k), color);
      else if (fall < drop + 90) for (const s of [-1, 1]) put(round(x + s * (1 + (fall - drop) / 30)), round(y + drop - sin(((fall - drop) / 90) * 3.14) * 3), color);
    },
  };
}

/** Alga comprida que ondula. */
export function kelp(x: number, base: number, tall: number, colors: Ramp, seed: number): Prop {
  return {
    x: x - 12, y: base - tall, w: 24, h: tall,
    draw(put, time) {
      for (let v = 0; v < tall; v++) {
        const s = sin(time * 0.9 + v * 0.07 + seed) * (v / tall) * 6;
        const c = colors[min(colors.length - 1, floor((v / tall) * colors.length))]!;
        put(round(x + s), base - 1 - v, c);
        if (v % 6 < 3) put(round(x + s + (v % 12 < 6 ? 1 : -1)), base - 1 - v, c);
        if (v % 6 === 1) put(round(x + s + (v % 12 < 6 ? 2 : -2)), base - 1 - v, colors[min(colors.length - 1, 1)]!);
      }
    },
  };
}

/** Pedra que flutua. */
export function floater(x: number, y: number, r: number, colors: Ramp, seed: number): Prop {
  return {
    x: x - r - 2, y: y - r - 8, w: r * 2 + 4, h: r * 2 + 16,
    draw(put, time) {
      const lift = round(sin(time * 0.8 + seed) * 3);
      for (let j = -r; j <= r * 1.5; j++) {
        const half = j < 0 ? r * Math.sqrt(1 - (j / r) ** 2 * 0.7) : r * (1 - j / (r * 1.6));
        for (let i = -floor(half); i <= half; i++) put(round(x + i), round(y + j + lift), colors[j < -r * 0.5 ? 4 : i < -half * 0.2 ? 3 : i > half * 0.4 ? 1 : 2]!);
      }
    },
  };
}

const VINES: Record<VineStyle, Ramp> = {
  ivy: ramp('#1f3d22 #35662f #5d9a40 #a5d45e'), rope: ramp('#4a3427 #7c5a3c #b08a58 #dcc08a'), chain: ramp('#1c1a24 #3d3a4a #6c6a78 #a9aab4'), ice: ramp('#5d86ba #93c0e2 #cbe8f6 #ffffff'),
  root: ramp('#1d1a12 #3a3322 #5e5236 #8a7a50'), kelp: ramp('#123f3c #1f6b54 #3fa070 #93dc92'), sinew: ramp('#5a2c34 #8f4a48 #c07a68 #e6b494'), crystal: ramp('#176a58 #35b890 #8ff0c4 #e8fff4'),
};

/** O cipó em que se sobe: o desenho é montado uma vez, e só balança. */
export function vine(v: Vine, theme: Theme, seed: number): Prop {
  const c = VINES[theme.vine];
  const cells: [number, number, number][] = [];
  const long = round(v.y1 - v.y0);
  const put = (x: number, y: number, k: number) => { if (y >= 0 && y < long) cells.push([x, y, c[k]!]); };
  const style = theme.vine;
  for (let y = 0; y < long; y++) {
    const curl = round(sin(y * 0.22 + seed) * 1.1);
    if (style === 'rope') { put(0, y, y % 4 < 2 ? 2 : 1); put(1, y, y % 4 < 2 ? 1 : 0); if (y % 24 === 11) for (const d of [-1, 0, 1, 2]) { put(d, y, 3); put(d, y + 1, 1); } }
    else if (style === 'chain') { const k = y % 6; if (k < 4) { put(-1, y, k === 0 ? 3 : 2); put(1, y, 1); if (k === 0 || k === 3) put(0, y, 2); } else { put(0, y, 3); } }
    else if (style === 'ice') { put(0, y, y % 13 < 5 ? 3 : 2); put(1, y, 1); if (y % 9 < 6) put(-1, y, 2); if (y % 13 === 6) { put(2, y, 1); put(2, y + 1, 2); put(-2, y, 3); } }
    else if (style === 'crystal') { put(0, y, y % 7 < 3 ? 3 : 2); put(y % 14 < 7 ? 1 : -1, y, 1); if (y % 11 === 4) { put(2, y, 2); put(3, y - 1, 3); } if (y % 11 === 9) { put(-2, y, 2); put(-3, y - 1, 3); } }
    else if (style === 'sinew') { put(0, y, 2); put(1, y, y % 5 < 2 ? 0 : 1); if (y % 17 < 2) { put(-1, y, 3); put(2, y, 1); } }
    else {
      put(curl, y, 1);
      put(curl + 1, y, y % 5 < 2 ? 2 : 0);
      const k = chance(y, seed, 3);
      if (k > 0.72) { const s = chance(y, seed, 5) > 0.5 ? 1 : -1; const at = curl + (s > 0 ? 2 : -1); for (let q = 0; q < 3; q++) put(at + s * q, y + (q >> 1), k > 0.88 ? 3 : 2); put(at + s, y + 1, 1); }
    }
  }
  const x = floor(v.x) - (style === 'rope' ? 1 : 0);
  if (style === 'crystal') for (const cell of cells) cell[2] = as(cell[2], GLOW);
  return {
    x: x - 6, y: v.y0, w: 12, h: long,
    draw(put2, time, wind) {
      let [last, s] = [-99, 0];
      for (const [dx, dy, color] of cells) {
        if (dy !== last) [last, s] = [dy, round((sin(time * 1.1 + v.x * 0.13 + dy * 0.02) * 0.8 + wind * 0.8) * min(1, dy / 50) * min(1, (long - dy) / 14 + 0.5))];
        put2(x + dx + s, v.y0 + dy, color);
      }
    },
  };
}

/** Raio de sol ou de luar entrando por uma fresta. */
export function beam(x: number, y: number, tall: number, wide: number, lean: number, lamps: Lamp[], color: readonly [number, number, number]) {
  for (let k = 0; k < 3; k++) lamps.push({ x: x + lean * tall * (0.25 + k * 0.3), y: y + tall * (0.25 + k * 0.3), r: wide * (1.6 + k * 0.5), power: 0.3, color, kind: 'steady' });
}

export const BROWN = WOOD;
export const mixGlow = (a: number, b: number, t: number) => as(blend(a, b, t), GLOW);
export const pale = pack('#ffffff');
