import type { Vine } from '../terrain';
import { chance, wave } from '../world/random';
import { FLAME, GOLD, IRON, WOOD } from './brush';
import type { Lamp, Prop } from './room';
import { GLOW, as, blend, dither, pack, ramp, type Ramp } from './surface';
import type { Theme, PlantStyle, VineStyle } from './themes';

/** O que se mexe sozinho: chamas, bandeiras, cipós, algas, fumaça, pingos. Cada um é desenhado a cada quadro. */

type Put = (x: number, y: number, color: number) => void;
const { PI, sin, round, floor, abs, max, min } = Math;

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

const SHADE = pack('#140c16'), POLE = ramp('#3a2418 #6e4a2c #a8744a');

/** Pano preso num mastro (de lado) ou pendurado de uma vara: grosso, de dobras fundas, com bainha e contorno. */
export function cloth(x: number, y: number, long: number, wide: number, colors: Ramp, style: 'flag' | 'banner', torn: number, seed: number, mark?: (u: number, v: number) => number | null): Prop {
  const flag = style === 'flag';
  // Três tons firmes de pano: o claro das cores é só o brilho da dobra.
  const [deep, body] = [colors[0]!, colors[min(1, colors.length - 1)]!];
  const tones = [blend(deep, SHADE, 0.45), deep, blend(deep, body, 0.55), body, blend(body, colors[colors.length - 1]!, 0.28)];
  const edge = blend(deep, SHADE, 0.72);
  const ends = (b: number) => (torn ? long * (1 - torn * wave(b / 2.3, seed)) : flag ? long : long - 5 + abs(b - (wide - 1) / 2) * (10 / wide));
  return {
    x: x - 6, y: y - 6, w: (flag ? long : wide) + 12, h: (flag ? wide : long) + 14,
    draw(put, time, wind) {
      const blow = 0.5 + abs(wind);
      if (!flag) {
        for (let b = -2; b < wide + 2; b++) { put(x + b, y - 2, POLE[2]!); put(x + b, y - 1, POLE[b & 3 ? 1 : 0]!); }
        for (const b of [-3, wide + 2]) for (let v = -3; v <= 0; v++) put(x + b, y + v, GOLD[v === -3 ? 4 : 2]!);
      }
      for (let b = 0; b < wide; b++) {
        const end = ends(b);
        // As dobras descem com o pano e só caminham um pouco, com o vento.
        for (let a = 0; a < end; a++) {
          const t = a / long;
          const last = a >= end - 1;
          if (flag) {
            const roll = time * 4.4 * blow - a * 0.42 + seed;
            const fold = Math.cos(roll) * min(1, t * 3);
            const rim = b === 0 || b === wide - 1 || last;
            const k = 2.5 + fold * 1.1 - (b / wide) * 0.8;
            put(round(x + a * (0.94 - (1 - min(1, blow)) * 0.1)), round(y + b + sin(roll) * t * 2 * min(1.4, blow) + a * 0.12), rim ? edge : mark?.(a, b) ?? tones[max(0, min(4, floor(k + dither(a, b))))]!);
          } else {
            const sway = sin(time * 1.1 * blow - a * 0.05 + seed) * t * t * 2.2 * min(1.6, blow);
            const u = b / (wide - 1);
            const fold = Math.cos(u * PI * 5 + seed + sway * 0.5 * t) * (0.35 + t * 0.65);
            const rim = b === 0 || b === wide - 1 || last;
            const hem = !torn && a >= end - 3;
            const k = 2.4 + fold * 1.25 - (a < 3 ? 1.4 : 0) - u * 0.5;
            const tone = tones[max(0, min(4, floor(k + dither(b, a))))]!;
            const own = mark?.(b, a) ?? null;
            put(round(x + b + sway), y + a, rim ? edge : hem ? GOLD[fold > 0 ? 3 : 2]! : own !== null ? (fold < -0.4 ? blend(own, SHADE, 0.3) : own) : tone);
          }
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
  honey: ramp('#a8600c #e89c1c #ffd04c #fff4b0'), hypha: ramp('#4a5a8c #8ca4cc #d0dcf0 #ffb0d8'),
};

/** As plantas que se escalam, uma por lugar: o talo, as folhas e o broto da ponta. */
const PLANTS: Record<PlantStyle, { stem: Ramp; leaf: Ramp; bud: Ramp; shape: 'broad' | 'thorn' | 'frond' | 'shard' }> = {
  rope: { stem: ramp('#223a34 #3a6450 #649a74 #a4d0a0'), leaf: ramp('#264e42 #468064 #84bc90 #f4f9ff'), bud: ramp('#8a2f4c #e8607a #ffc0c8'), shape: 'broad' },
  ice: { stem: ramp('#234a68 #3f7c9e #78b8ce #cdeef6'), leaf: ramp('#2f6890 #5fa6cc #aee0ee #ffffff'), bud: ramp('#4a3a9a #8a7ae8 #dcd4ff'), shape: 'broad' },
  ivy: { stem: ramp('#26361a #456226 #74963a #b4cc64'), leaf: ramp('#1b4222 #32702e #5ea23e #b0e060'), bud: ramp('#a8501c #f09a3a #ffe08a'), shape: 'broad' },
  root: { stem: ramp('#2c2118 #503a28 #7c5e3a #ac8c58'), leaf: ramp('#33284e #624484 #a070bc #e6bcf0'), bud: ramp('#2c6a6a #5fc0b0 #d0fff0'), shape: 'frond' },
  kelp: { stem: ramp('#123f3c #1f6b54 #3fa070 #93dc92'), leaf: ramp('#14484a #248068 #4cb888 #b4f0b4'), bud: ramp('#8a2f5c #e8607a #ffb09a'), shape: 'frond' },
  chain: { stem: ramp('#2c1a24 #523440 #84584e #bc8a68'), leaf: ramp('#4a2028 #8c3a30 #d0703a #ffc070'), bud: ramp('#a8281c #ff8a2a #ffe08a'), shape: 'thorn' },
  sinew: { stem: ramp('#4a2430 #844442 #b87262 #e2b090'), leaf: ramp('#24484e #3f8c86 #7accb4 #d8fff0'), bud: ramp('#8a6a2a #e0b04a #fff0b0'), shape: 'thorn' },
  crystal: { stem: ramp('#14584c #2a9a7c #6ce0b4 #d8fff0'), leaf: ramp('#1a7a68 #3cc89c #94f4cc #f0fff8'), bud: ramp('#6a3a9c #c080f0 #f8e0ff'), shape: 'shard' },
  honey: { stem: ramp('#4a3a14 #7c6420 #b09434 #e0cc68'), leaf: ramp('#4c5a1c #7c8c2c #b4bc48 #ecec98'), bud: ramp('#a8501c #f0a030 #fff4b0'), shape: 'broad' },
  glasswort: { stem: ramp('#5a2034 #9c3c4c #d86c64 #f8b494'), leaf: ramp('#6c2840 #b44854 #ec8474 #ffd4b0'), bud: ramp('#a87c94 #ecd0d4 #ffffff'), shape: 'thorn' },
  aloe: { stem: ramp('#35462c #64783c #a0ac5c #e0e494'), leaf: ramp('#28544a #448468 #84c08c #d4f4b8'), bud: ramp('#b03048 #ff7c54 #ffe0a0'), shape: 'thorn' },
  pale: { stem: ramp('#4a4234 #7c7054 #b0a47c #e4dcb4'), leaf: ramp('#465240 #76865c #b0bc88 #ecf4c8'), bud: ramp('#2c6a6a #5fc0b0 #d0fff0'), shape: 'frond' },
  hypha: { stem: ramp('#3c3468 #6c60a0 #a49cd0 #e0dcf4'), leaf: ramp('#1c4658 #2c7480 #54aeaa #b0f0d0'), bud: ramp('#8a2a6c #e860a0 #ffc0d8'), shape: 'frond' },
};

/** A planta nasce do chão e sobe: talo grosso de gomos, folhas firmes dos dois lados, que servem de degrau, e a ponta enrolada. */
function stalk(v: Vine, theme: Theme, seed: number): Prop {
  const { stem, leaf, bud, shape } = PLANTS[theme.plant ?? theme.vine];
  const x = floor(v.x);
  const top = round(v.y0);
  const base = round(v.root!);
  const long = base - top;
  const cells: [number, number, number][] = [];
  const glow = theme.vine === 'crystal';
  const put = (dx: number, up: number, c: number) => cells.push([dx, up, glow ? as(c, GLOW) : c]);
  const bend = (up: number) => round(sin(up * 0.045 + seed) * 1.2 * min(1, up / 30));
  // As folhas primeiro: o talo passa na frente delas.
  let side = seed & 1 ? 1 : -1;
  for (let up = 9 + (seed % 5); up < long - 7; up += 10 + floor(chance(up, seed, 7) * 5)) {
    const n = round((shape === 'thorn' ? 6 : 9) + chance(up, seed, 9) * 4 - (up / long) * 2);
    const b = bend(up);
    for (const s of chance(up, seed, 4) > 0.72 ? [side, -side] : [side]) for (let i = 1; i <= n; i++) {
      const k = i / n;
      const rise = shape === 'thorn' ? i * 0.55 : shape === 'shard' ? i * 0.8 : shape === 'frond' ? sin(k * 2.6) * 4 : sin(k * 2.2) * 4;
      const thick = shape === 'thorn' ? (k < 0.5 ? 2 : 1) : shape === 'frond' ? 2 - +(k > 0.85) : max(1, round(sin(k * PI * 0.92) * 4.4));
      for (let q = 0; q < thick; q++) put(b + s * (i + 1), up + round(rise) - q, leaf[q === 0 ? (k > 0.55 || i % 3 === 0 ? 3 : 2) : q === thick - 1 ? 0 : 1]!);
      if (shape === 'frond' && i % 2) put(b + s * (i + 1), up + round(rise) - 3, leaf[1]!);
    }
    side = -side;
  }
  for (let up = 0; up < long; up++) {
    const b = bend(up);
    const left = long - up;
    const half = up < 5 && !v.kin ? 3 - (up >> 1) * 0.5 : left < 12 ? 0.5 : up < long * 0.55 ? 1.5 : 1;
    const knot = (up + seed) % 11;
    const [l, r] = [-Math.ceil(half), floor(half)];
    for (let i = l; i <= r; i++) put(b + i, up, stem[i === r && r > l ? 0 : knot === 0 ? 0 : knot === 1 ? 3 : i === l ? 2 : 1]!);
    if (knot === 1 && left > 14) { put(b + l - 1, up, stem[1]!); put(b + r + 1, up, stem[0]!); }
  }
  // As raízes agarradas ao chão. A que vem da sala de baixo as tem lá.
  if (!v.kin) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { put(s * (2 + i), max(0, 2 - (i >> 1)), stem[s < 0 ? 2 : 1]!); if (i < 5) put(s * (2 + i), max(0, 1 - (i >> 1)), stem[0]!); }
  if (top > 0) {
    // A ponta se enrola, com um broto.
    const b = bend(long - 1);
    const s = seed & 2 ? 1 : -1;
    for (const [i, j] of [[1, 1], [2, 2], [3, 2], [4, 1], [4, 0]] as const) put(b + s * i, long - 1 + j, stem[2]!);
    for (const [i, j, c] of [[4, -1, 1], [3, -2, 1], [4, -2, 2], [5, -2, 0], [4, -3, 1], [3, -1, 0], [5, -1, 0]] as const) put(b + s * i, long - 1 + j, bud[c]!);
  }
  return {
    x: x - 17, y: top - 4, w: 34, h: long + 4,
    draw(put2, time, wind) {
      for (const [dx, up, color] of cells) {
        // Firme no pé; só o alto e as pontas das folhas cedem ao vento.
        const s = (sin(time * 0.9 + v.x * 0.13 + up * 0.03) * 0.7 + wind * 0.9) * min(1, up / 70) + (abs(dx) > 5 ? sin(time * 1.7 + up) * 0.5 : 0);
        put2(x + dx + round(s), base - 1 - up, color);
      }
    },
  };
}

/** O cipó em que se sobe: o desenho é montado uma vez, e só balança. */
export function vine(v: Vine, theme: Theme, seed: number): Prop {
  if (v.root !== undefined) return stalk(v, theme, seed);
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
    else if (style === 'honey') { const k = wave(y / 9, seed); put(0, y, k > 0.6 ? 3 : 2); put(1, y, 1); if (k > 0.4) put(-1, y, 2); if (k > 0.72) { put(2, y, 1); put(-2, y, 1); } }
    else if (style === 'hypha') { put(curl, y, 2); if (y % 3) put(-curl, y, 1); if (y % 19 === 9) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) put(curl + i, y + j, 3); }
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
  if (style === 'hypha') for (const cell of cells) if (cell[2] === c[3]) cell[2] = as(cell[2], GLOW);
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
