import { T } from '../terrain';
import type { RegionKey } from '../world/atlas';
import type { Cap } from '../world/build';
import { between, chance, pick, wave, type Dice } from '../world/random';
import { BONE, CLOTH, GOLD, IRON, PALE, WOOD, arch, blades, block, boulder, cluster, curve, halo, lump, pole } from './brush';
import { amphora, barrel, brazier, bush, crate, dead, fence, fern, flowers, grounds, heap, items, log, ribs, rock, rubble, shrooms, stake, tint, tree, urn, weeds, type Draw, type Item } from './decor';
import { cloth, fire, kelp, lantern, smoke } from './props';
import type { Painter } from './room';
import { GLOW, as, blend, pack, ramp, tone, type Ramp } from './surface';

/** As regiões de fora: o que nasce no chão delas, o que se vê no fundo das suas paredes e as plantas em que se sobe. */
const { PI, round, floor, sin, cos, abs, max, min, sqrt } = Math;
const glow = (r: Ramp): Ramp => r.map((c) => as(c, GLOW));
export const SALT = ramp('#8a5c74 #bc8a9c #e6c2c6 #fcece6 #ffffff');
const LAMP = ramp('#b8483c #f0805c #ffc08c #fff0cc');
export const RUST = ramp('#2c1714 #5a2c1e #8c4a2c #bc7444 #e0a86c');
export const DRIFT = ramp('#4a3c44 #74646a #a49490 #d0c2b4 #f0e6d6');
export const STRAW = ramp('#7a5418 #b4842c #e0b84c #fbe288 #fffad0');
export const LEAF = ramp('#1f5230 #388440 #72b850 #c8ec78');
export const WAX = ramp('#8a4a0c #cc861c #f0bc3c #ffe68c #fffad4');
export const COAL = ramp('#0c0a0c #1a1618 #2e2729 #4c4143 #7a6a68');
export const SAND = ramp('#824830 #b26e42 #da9c60 #f8d498 #fff0c4');
export const GLAZE = ramp('#0f4450 #1c7c80 #44bcb0 #b4f4dc');
/** As três cores dos cogumelos e as das flores. */
export const HUES: readonly Ramp[] = [ramp('#4a1440 #8a2a6c #d85098 #ff9cc8 #ffe4f0'), ramp('#123c50 #1f7080 #3cb4a8 #94ecd0 #e8fff0'), ramp('#5a2c10 #a85c1c #eca034 #ffd878 #fff8d0')];
const PETALS: readonly Ramp[] = [ramp('#a8641c #e8a42c #ffd850 #fff4b0'), ramp('#8a2c18 #d85428 #ff9450 #ffd8a0'), ramp('#8c7ca8 #ccc0dc #f4ecf4 #ffffff')];
export const PALLID = ramp('#3c3458 #6c6090 #a89cc4 #dcd4ec #f8f4ff');

// ------------------------------------------------------------------ plantas em que se sobe

/** Cogumelo gigante: o pé de fibras, a saia, o chapéu de topo plano e as lamelas que brilham. */
export function toadstool(p: Painter, k: Cap, r: Dice) {
  const c = HUES[k.hue]!;
  const seed = floor(r() * 9999);
  const R = k.r + 4;
  const deep = 7 + R * 0.3;
  const w = max(3.4, min(8, R * 0.19));
  const long = k.base - k.y;
  const bend = (y: number) => sin(((y - k.y) / long) * PI) * 2.6 * k.side;
  for (let y = k.y + 4; y <= k.base; y++) {
    const u = (k.base - y) / long;
    const half = w * (0.86 + (1 - u) ** 5 * 0.9 + (u > 0.9 ? (u - 0.9) * 3 : 0));
    for (let i = -Math.ceil(half); i <= half; i++) {
      const fibre = wave(i * 1.3 + 40, seed) - 0.5 + (chance(round(k.x + i), y >> 2, seed) - 0.5) * 0.3;
      p.set(k.x + bend(y) + i, y, tone(PALLID, 0.6 - (i / half) * 0.44 + fibre * 0.34 - (u > 0.86 ? 0.24 : 0), round(k.x + i), y));
    }
  }
  const frill = k.y + deep + long * 0.16;
  for (let i = -w - 4; i <= w + 4; i++) { const v = (1 - (i / (w + 5)) ** 2) * 4; for (let j = 0; j < v; j++) p.set(k.x + bend(frill) + i, frill + j + abs(sin(i * 1.1)) * 1.4, PALLID[j < 1 ? 4 : j > v - 1.4 ? 1 : 2]!); }
  for (let i = -round(R); i <= R; i++) {
    const u = abs(i) / R;
    const top = k.y + (u > 0.8 ? ((u - 0.8) / 0.2) ** 2 * deep * 0.5 : 0);
    const skin = k.y + deep * (0.5 + 0.34 * u * u);
    const low = k.y + deep * (0.98 - 0.12 * u * u);
    p.column(k.x + i, top, low, (y) => {
      if (y >= skin) return as(abs((i * (1 - ((y - skin) / deep) * 0.5)) % 4) < 1.4 ? c[1]! : c[3]!, GLOW);
      const v = (y - top) / (skin - top);
      return y - top < 1 ? c[4]! : tone(c, 0.86 - v * 0.5 - (i / R) * 0.16 + (chance(round(k.x + i) >> 1, y, seed) - 0.5) * 0.12, round(k.x + i), y);
    });
  }
  for (let q = 0; q < R / 6; q++) p.oval(k.x + between(r, -0.72, 0.72) * R, k.y + deep * between(r, 0.18, 0.36), between(r, 1.4, 3.4), 1.3, c[4]!);
  p.lamps.push({ x: k.x, y: k.y + deep + 6, r: 54 + R * 1.5, power: 0.52, color: tint(c[2]!), kind: 'pulse' });
}

/** Orelha de cogumelo presa ao pé: grossa junto dele, fina na ponta. */
function bracket(p: Painter, k: Cap) {
  const c = HUES[k.hue]!;
  for (let i = -16; i < 16; i++) {
    const out = (i * k.side + 16) / 32;
    const thick = 2 + (1 - out ** 2) * 5;
    for (let v = 0; v < thick; v++) p.set(k.x + i, k.y + v, v < 1 ? c[4]! : v > thick - 1.6 ? as(c[2]!, GLOW) : c[(floor(out * 9 + v * 0.6) & 1) ? 1 : 2]!);
  }
}

/** Flor gigante das planícies: a haste felpuda, as pétalas que caem em volta e o miolo chato, virado para o céu. */
function blossom(p: Painter, k: Cap, r: Dice) {
  const c = PETALS[k.hue]!;
  const R = k.r;
  const long = k.base - k.y;
  const at = (y: number) => k.x + sin(((y - k.y) / long) * PI) * 3.4 * k.side;
  for (let y = k.y + 9; y < k.base; y++) {
    const half = 2 + ((y - k.y) / long) * 1.4 + (y > k.base - 6 ? (y - k.base + 6) * 0.5 : 0);
    for (let i = -round(half); i <= half; i++) p.set(at(y) + i, y, LEAF[i < -half * 0.4 ? 2 : i > half * 0.4 ? 0 : 1]!);
    if (y % 5 === 2) for (const s of [-1, 1]) p.set(at(y) + s * (round(half) + 1), y, LEAF[3]!);
  }
  /** Uma pétala: estreita na base, cheia no meio, redonda na ponta, com a nervura clara e a beira escura que a separa da vizinha. */
  const petal = (x: number, y: number, a: number, size: number, wide: number, dim: number) => {
    const [dx, dy] = [cos(a), sin(a)];
    for (let d = 0; d <= size; d += 0.5) {
      const t = d / size;
      const half = wide * sqrt(max(0, 1 - ((t - 0.58) / (t < 0.58 ? 0.74 : 0.43)) ** 2));
      for (let o = -half; o <= half; o += 0.5) p.set(x + dx * d - dy * o, y + dy * d + dx * o, c[max(0, min(3, o > half - 1 ? 0 : round(0.7 + t * 1.5 + (abs(o) < 0.6 ? 0.8 : 0) - (o / half) * 0.5 - dim)))]!);
    }
  };
  const n = round(R / 3.4);
  // As de trás espiam por cima do miolo; as dos lados abrem; as da frente caem.
  for (let q = 0; q < n; q++) { const u = (q / (n - 1)) * 2 - 1; petal(k.x + u * R * 0.86, k.y + 3, -PI / 2 + u * 0.9, 8, 3.6, 0.9); }
  for (const s of [-1, 1]) for (const [lift, a] of [[0, 0.02], [2, 0.34]] as const) petal(k.x + s * (R - 3), k.y + 3 + lift, s > 0 ? a : PI - a, 15, 3.8, 0);
  for (let q = 0; q < n; q++) { const u = ((q + 0.5) / n) * 2 - 1; petal(k.x + u * (R - 1), k.y + 5, PI / 2 - u * 0.62, 15 + (q & 1) * 2, 4, 0.4); }
  for (let q = 0; q <= n; q++) { const u = (q / n) * 2 - 1; petal(k.x + u * R, k.y + 4, PI / 2 - u * 0.8, 11 + (q & 1) * 2, 4, 0); }
  p.oval(k.x, k.y + 3, R, 3.6, (dx, dy, far) => (dy < -2.4 ? pack('#c88a3c') : far > 0.84 ? pack('#4a2a14') : (round(dx * 1.1 + dy * 3) + round(dy * 2)) % 3 === 0 ? pack('#4a2812') : pack(dy < 0 ? '#a06828' : '#7c4a1e')));
  for (let i = -R + 3; i <= R - 3; i++) p.set(k.x + i, k.y, pack(round(i) % 3 === 0 ? '#f0c060' : '#c88a3c'));
  void r;
}
function frond(p: Painter, k: Cap) {
  for (let i = -16; i < 16; i++) {
    const out = (i * k.side + 16) / 32;
    const thick = max(1, sin(min(1, out * 0.9 + 0.1) * PI) * 6);
    for (let v = 0; v < thick; v++) p.set(k.x + i, k.y + v + (out > 0.9 ? 1 : 0), v < 1 ? LEAF[3]! : v > thick - 1.5 ? LEAF[0]! : (round(out * 32) + v) % 5 === 0 ? LEAF[1]! : LEAF[2]!);
  }
}

/** As escoras da mina: dois esteios e a viga, com uma lanterna aqui e ali, e os trilhos no chão. */
function frames(p: Painter, r: Dice) {
  const { site } = p;
  site.props.forEach((f, n) => {
    for (const s of [-1, 1]) {
      pole(p, f.x + s * (f.r - 2), f.y1, f.x + s * (f.r - 3), f.y0 + 3, 5, 4, WOOD, n + s);
      pole(p, f.x + s * (f.r - 3), f.y0 + 15, f.x + s * (f.r - 11), f.y0 + 4, 3, 3, WOOD, n + 3);
      p.set(f.x + s * (f.r - 3), f.y0 + 5, IRON[4]!);
    }
    pole(p, f.x - f.r - 4, f.y0 + 2, f.x + f.r + 4, f.y0 + 2 + (n % 3 === 0 ? 1 : 0), 5, 5, WOOD, n + 7);
    if (r() < 0.3) p.props.push(lantern(f.x + round(between(r, -4, 4)), f.y0 + 5, round(between(r, 6, 13)), p.lamps));
  });
  if (site.plan.region !== 'mine') return;
  for (const g of grounds(p)) {
    if (g.ys.length < 16) continue;
    const seed = g.c0 + 7;
    for (let x = g.c0 * T + 6; x < (g.c0 + g.ys.length) * T - 6; x++) {
      const y = g.ys[floor(x / T) - g.c0]!;
      if (wave(x / 40, seed) < 0.42 || !p.solid(x, y) || p.solid(x, y - 1)) continue;
      if (x % 7 < 3) { p.set(x, y, WOOD[2]!); p.set(x, y + 1, WOOD[0]!); }
      p.set(x, y - 1, IRON[3]!);
      if (x % 7 < 3) p.set(x, y, WOOD[1]!);
    }
  }
}

/** O que a sala tem de seu, pintado depois do chão: cogumelos e flores gigantes, escoras, luz nas bolsas de ar. */
export function fittings(p: Painter) {
  const { site, random: r } = p;
  const flower = site.plan.region === 'plains';
  for (const k of site.caps) if (k.base) (flower ? blossom : toadstool)(p, k, r);
  for (const k of site.caps) if (!k.base) (flower ? frond : bracket)(p, k);
  if (site.props.length) frames(p, r);
  for (const b of site.air) {
    p.lamps.push({ x: b.x, y: b.y - 10, r: 46 + b.wide * 0.4, power: 0.62, color: [0.9, 1.12, 1.16], kind: 'pulse' });
    // O fio de bolhas que denuncia, de longe, onde há ar.
    p.props.push({ x: b.x - 24, y: b.y, w: 48, h: 120, draw(put, time) {
      for (let k = 0; k < 9; k++) {
        const life = (time * 0.16 + k / 9 + chance(k, round(b.x)) * 0.4) % 1;
        const [x, y] = [round(b.x + (chance(k, 3) - 0.5) * 30 + sin(life * 9 + k) * 4), round(b.y + 118 - life * 118)];
        if (p.solid(x, y)) continue;
        put(x, y, BUBBLE);
        if (k % 3 === 0) { put(x + 1, y, BUBBLE); put(x, y + 1, BUBBLE); }
      }
    } });
  }
}
const BUBBLE = as(pack('#a8f4ec'), GLOW);

// ------------------------------------------------------------------ o que se vê no fundo

/** O tronco que sobe para outra sala: embaixo do arco, continua por trás até o chão. */
function trunks(p: Painter) {
  const { land, wood } = p.site;
  const { cols, rows } = land;
  const c = ramp('#1a100c #2c1c14 #47301f #664630 #876341');
  const end = (x: number) => { for (let r = rows - 2; r >= 0; r--) if (wood![r * cols + x] === 2) return r + 1; return 0; };
  for (let a = 0; a < cols; a++) {
    if (!end(a)) continue;
    let b = a;
    while (b + 1 < cols && end(b + 1)) b++;
    // A largura é a do tronco embaixo, sem as raízes de cima.
    const low = max(...Array.from({ length: b - a + 1 }, (_, i) => end(a + i)));
    const at = Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((x) => end(x) >= low - 2);
    const [mid, half] = [((at[0]! + at.at(-1)! + 1) / 2) * T, (at.length * T) / 2 - 1];
    let y1 = low * T;
    while (y1 < p.height && !p.solid(mid, y1)) y1++;
    for (let y = low * T - 14; y < y1 + 5; y++) {
      const root = max(0, 1 - (y1 - y) / 30) ** 2;
      const w = half + root * 13;
      for (let i = -round(w); i <= w; i++) {
        if (root > 0.2 && abs(i) > half * 0.8 && wave(i / 4 + 30, mid) < root * 0.8) continue;
        const line = wave(i * 0.6 + wave(y / 15, mid) * 3 + 50, mid + 1);
        p.set(mid + i, y, tone(c, 0.52 - (i / w) * 0.34 + (line - 0.5) * 0.6, round(mid + i), y));
      }
    }
    a = b;
  }
}

/** Silhuetas na parede do fundo, antes de a rocha da frente passar por cima. */
export function backdrop(p: Painter) {
  const { site, theme, random: r, width: w, height: h } = p;
  const { region } = site.plan;
  if (site.wood || region === 'ashwood') for (const t of site.trunks) tree(p, t, r);
  if (site.wood) trunks(p);
  const back = (x: number, y: number) => p.get(x, y) !== 0;
  // O vão mais alto de uma coluna.
  const gap = (x: number) => {
    let [best, top, from] = [0, 0, -1];
    for (let y = 0; y <= h; y++) { const free = y < h && !p.solid(x, y); if (free && from < 0) from = y; if (!free && from >= 0) { if (y - from > best) [best, top] = [y - from, from]; from = -1; } }
    return { top, base: top + best, tall: best };
  };
  if (region === 'fungi') for (let layer = 0; layer < 2; layer++) for (let x = 10; x < w; x += between(r, 34, 78)) {
    const g = gap(x);
    if (g.tall < 44) continue;
    const tall = g.tall * between(r, 0.4, 0.86) * (layer ? 0.72 : 1);
    const c = HUES[floor(r() * 3)]!;
    const faint = (k: number, y: number) => blend(theme.wall[k]!, c[2]!, (layer ? 0.21 : 0.11) + (y % 3 ? 0 : 0.03));
    const R = tall * between(r, 0.22, 0.34);
    const y0 = g.base - tall;
    for (let y = y0; y < g.base + 6; y++) for (let i = -R * 0.13 - 1; i <= R * 0.13 + 1; i++) if (back(x + i, y)) p.set(x + i, y, faint(i < 0 ? 3 : 2, y));
    for (let i = -R; i <= R; i++) { const u = abs(i) / R; for (let y = y0 - R * 0.42 * sqrt(1 - u * u); y < y0 + R * 0.16 * (1 - u * u); y++) if (back(x + i, y)) p.set(x + i, y, y > y0 - 1 ? blend(c[1]!, theme.wall[1]!, layer ? 0.52 : 0.72) : faint(y < y0 - R * 0.34 * sqrt(1 - u * u) ? 3 : i < 0 ? 3 : 2, y + 1)); }
  }
  if (region === 'hive') for (let k = 0; k < w * h / 5200; k++) {
    // Favos acesos: dentro deles alguma coisa dorme.
    const [cx, cy] = [round(between(r, 10, w - 10) / 12) * 12, round(between(r, 10, h - 10) / 13.714) * 13.714];
    if (p.solid(cx, cy) || p.solid(cx + 8, cy) || p.solid(cx - 8, cy) || p.solid(cx, cy + 9)) continue;
    const c = glow(ramp('#a8540c #f09c24 #ffd868 #fff8d0'));
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = max(abs(j), abs(i) * 0.87 + abs(j) * 0.5); if (d < 5.4) p.set(cx + i, cy + j, d > 4.2 ? c[0]! : tone(c, 0.72 - d * 0.1 - j * 0.05, cx + i, cy + j)); }
    if (r() < 0.6) { p.oval(cx, cy + 1, 2.4, 3.2, c[0]!); p.set(cx - 1, cy - 1, c[3]!); }
    p.lamps.push({ x: cx, y: cy, r: 38, power: 0.44, color: [1.14, 0.96, 0.66], kind: 'pulse' });
  }
  if (region === 'mine') {
    for (let k = 0; k < w / 54; k++) {
      // Veios que ninguém acabou de tirar.
      let [x, y] = [between(r, 10, w - 10), between(r, 10, h - 10)];
      const c = pick(r, [GOLD, ramp('#1c4a5c #3a8ca0 #8ce0e0 #f0ffff'), RUST]);
      let a = between(r, -0.5, 0.5);
      for (let q = 0; q < 40; q++) {
        x += cos(a) * 2; y += sin(a) * 2; a += between(r, -0.5, 0.5);
        if (p.solid(x, y) || !back(x, y)) continue;
        for (let n = 0; n < 2; n++) p.set(x + between(r, -2, 2), y + between(r, -1, 1), c[1 + floor(r() * 2)]!);
        if (r() < 0.16) p.set(x, y, c[3]!);
      }
    }
    for (let x = 30; x < w; x += between(r, 60, 120)) { const g = gap(x); if (g.tall < 46) continue; const c = WOOD.map((v) => blend(v, theme.wall[1]!, 0.55)); for (const s of [-13, 13]) pole(p, x + s, g.base, x + s * 0.9, g.top, 4, 4, c, 5); pole(p, x - 20, g.top + 9, x + 20, g.top + 8, 4, 4, c, 6); pole(p, x - 12, g.base - 4, x + 12, g.top + 14, 2, 2, c, 7); }
  }
  if (region === 'abyss') {
    for (let layer = 0; layer < 2; layer++) for (let x = 6; x < w; x += between(r, 16, 46)) {
      // Matas de alga e dedos de pedra, quase apagados.
      const g = gap(x);
      if (g.tall < 40) continue;
      const c = blend(theme.wall[3]!, theme.rock[4]!, layer ? 0.34 : 0.12);
      const tall = g.tall * between(r, 0.3, 0.8);
      if (r() < 0.4) for (let v = 0; v < tall; v++) { const half = (1 - v / tall) ** 0.7 * tall * 0.1 * (0.8 + wave(v / 6, round(x)) * 0.5); for (let i = -half; i <= half; i++) if (back(x + i, g.base - v)) p.set(x + i, g.base - v, c); }
      else for (let v = 0; v < tall; v++) { const s = sin(v * 0.09 + x) * 3; if (back(x + s, g.base - v)) { p.set(x + s, g.base - v, c); if (v % 7 < 3) p.set(x + s + (v % 14 < 7 ? 1 : -1), g.base - v, c); } }
    }
    // Luzinhas: alguém, longe, também se alumia.
    for (let k = 0; k < w * h / 2600; k++) { const [x, y] = [between(r, 4, w - 4), between(r, 4, h - 4)]; if (!p.solid(x, y)) { const c = pick(r, [pack('#5ff0dc'), pack('#62b4ff'), pack('#ff7ab8')]); p.set(x, y, as(blend(c, theme.wall[1]!, r() * 0.6), GLOW)); } }
  }
}

// ------------------------------------------------------------------ enfeites

/** Cubo de sal-gema, com três faces. */
function cube(p: Painter, x: number, y: number, s: number, c: Ramp, lit = false) {
  const k = (v: number) => (lit ? as(c[v]!, GLOW) : c[v]!);
  const up = round(s * 0.4);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) p.set(x + i, y - 1 - j, i === 0 || j === s - 1 ? k(3) : (i * 3 + j * 5) % 11 === 0 ? k(3) : k(2));
  for (let j = 0; j < up; j++) for (let i = 0; i < s; i++) p.set(x + i + j + 1, y - s - 1 - j, j === up - 1 ? k(c.length - 1) : k(c.length - 2));
  for (let i = 0; i < up; i++) for (let j = 0; j < s; j++) p.set(x + s + i, y - 1 - j - i, k(i === 0 ? 1 : 0));
}
export const halite: Draw = (p, x, y, r) => { const n = 2 + floor(r() * 3); for (let k = 0; k < n; k++) cube(p, round(x + between(r, -13, 7)), y + 1, round(between(r, 4, 10) * (1 - k * 0.14)), SALT); };
/** Sal que acende por dentro: a lâmpada das grutas do mar seco. */
const saltLamp: Draw = (p, x, y, r) => {
  cluster(p, x, y + 1, between(r, 13, 20), LAMP, r, true);
  halo(p, x, y - 7, 24, LAMP[1]!, 0.5);
  p.lamps.push({ x, y: y - 9, r: 84, power: 0.62, color: [1.16, 0.84, 0.7], kind: 'pulse' });
};
export const saltHeap: Draw = (p, x, y, r) => {
  const [w, h] = [between(r, 15, 24), between(r, 10, 17)];
  const seed = floor(r() * 99);
  for (let i = -w; i <= w; i++) { const top = y - h * max(0, 1 - abs(i / w) ** 1.15) - wave((x + i) / 4, seed) * 1.6; p.column(x + i, top, y, (v) => tone(SALT, v - top < 1 ? 1 : 0.84 - (i / w) * 0.34 - ((v - top) / h) * 0.34 + (chance(round(x + i), v, seed) - 0.5) * 0.2, round(x + i), v)); }
};
/** Costelas de um casco, brancas de sol. */
const hullBones: Draw = (p, x, y, r) => {
  const h = between(r, 22, 36);
  pole(p, x - 20, y - 1, x + 20, y - 2, 4, 4, DRIFT, 3);
  for (let k = 0; k < 5; k++) if (r() < 0.88) curve(p, arch(x - 16 + k * 8, y - 2, 9, h * between(r, 0.6, 1), -PI * 1.02, -PI * 0.42, 7), 3, 2, DRIFT, k);
};
const anchor: Draw = (p, x, y, r) => {
  const lean = between(r, -6, 6);
  pole(p, x, y - 1, x + lean, y - 24, 3, 3, RUST, 3);
  curve(p, arch(x, y - 10, 10, 10, 0.1, PI - 0.1, 8), 2, 3, RUST, 4);
  pole(p, x + lean * 0.8 - 6, y - 19, x + lean * 0.8 + 6, y - 20, 2, 2, RUST, 5);
  p.oval(x + lean, y - 26, 3, 3, (_, __, far) => (far > 0.6 ? RUST[3]! : null));
};
const fishBones: Draw = (p, x, y, r) => {
  const s = r() < 0.5 ? 1 : -1;
  for (let k = 0; k < 15; k++) p.set(x + s * k, y - 3, BONE[3]!);
  for (let k = 2; k < 13; k += 2) { const t = 3 - abs(k - 6) * 0.25; for (let v = 1; v <= t; v++) { p.set(x + s * (k - v * 0.5), y - 3 - v, BONE[2]!); p.set(x + s * (k - v * 0.5), y - 3 + min(2, v), BONE[1]!); } }
  p.oval(x + s * -3, y - 3, 3, 2.4, BONE[3]!); p.set(x + s * -4, y - 4, BONE[0]!);
  for (let v = -3; v <= 1; v++) p.set(x + s * (15 + abs(v + 1) * 0.6), y - 2 + v, BONE[3]!);
};
const pan: Draw = (p, x, y) => { const c = p.theme.water; for (let i = -14; i <= 14; i++) { const deep = sqrt(1 - (i / 14.5) ** 2) * 4; for (let v = 0; v < deep; v++) p.set(x + i, y + v, v < 1 ? c[4]! : (i + v * 3) % 9 < 2 ? c[3]! : c[2]!); } for (const s of [-1, 1]) p.oval(x + s * 15, y, 2, 1.4, SALT[3]!); };

/** Fecha-se quando alguém chega perto: `open` vai de 1 a 0. */
const shy = (near: number | undefined) => 1 - min(1, max(0, near ?? 0));

/** Vermes-tubo: penachos vermelhos que somem no tubo. */
export const worms: Draw = (p, x, y, r) => {
  const all = Array.from({ length: 5 + floor(r() * 4) }, (_, k) => ({ x: round(x + (k - 3) * 4 + between(r, -1, 1)), h: round(between(r, 9, 25)), s: r() * 9 }));
  for (const t of all) for (let v = 0; v < t.h; v++) for (const i of [0, 1]) p.set(t.x + i, y - v, tone(PALE, 0.5 + (i ? -0.2 : 0.3) + (v % 5 === 0 ? -0.3 : 0), i, v));
  const c = glow(p.theme.accent);
  p.lamps.push({ x, y: y - 20, r: 44, power: 0.34, color: tint(c[1]!), kind: 'pulse' });
  p.props.push({ x: x - 24, y: y - 42, w: 48, h: 44, draw(put, time, _, near) {
    for (const t of all) { const out = round(8 * shy(near)); for (let v = 0; v < out; v++) { const half = sin(((v + 1) / 9) * PI) * 2.6; for (let i = -round(half); i <= half; i++) put(round(t.x + 0.5 + i + sin(time * 1.3 + t.s + v * 0.3) * v * 0.16), y - t.h - v, c[i < 0 ? 2 : v & 1 ? 1 : 0]!); } }
  } });
};
/** Pena-do-mar: as luzes correm por ela, e ela se recolhe. */
const plume: Draw = (p, x, y, r) => {
  const h = round(between(r, 20, 38));
  const c = glow(pick(r, [ramp('#14506c #2c9cc0 #8ce8f4 #f0ffff'), ramp('#4a2a7c #9058d0 #d0a4f8 #fff0ff')]));
  const seed = r() * 9;
  p.lamps.push({ x, y: y - h * 0.6, r: 56, power: 0.46, color: tint(c[2]!), kind: 'pulse' });
  p.props.push({ x: x - 16, y: y - h - 2, w: 32, h: h + 4, draw(put, time, _, near) {
    const open = shy(near);
    const tall = round(h * (0.45 + open * 0.55));
    for (let v = 0; v < tall; v++) {
      const s = sin(time * 0.8 + v * 0.05 + seed) * (v / h) * 4;
      put(round(x + s), y - 1 - v, c[1]!);
      if (v < 5) continue;
      const wide = sin(((v - 4) / (tall - 3)) * PI) ** 0.7 * 8 * (0.25 + open * 0.75);
      const lit = (v - time * 16 + seed * 7) % 17;
      for (let i = 1; i < wide; i++) for (const d of [-1, 1]) if ((v + i) % 2) put(round(x + s + d * i), round(y - 1 - v - i * 0.5), c[(lit + 17) % 17 < 3 ? 3 : i > wide - 2 ? 2 : 0]!);
    }
  } });
};
/** Esponja de vidro: um vaso de renda que guarda a luz. */
const sponge: Draw = (p, x, y, r) => {
  const c = glow(ramp('#24546c #5cacc0 #b8f0f0 #ffffff'));
  const h = round(between(r, 16, 30));
  const lean = between(r, -0.16, 0.16);
  for (let v = 0; v < h; v++) { const half = 2 + sin((v / h) * 2.3) * 5; for (let i = -round(half); i <= half; i++) if (abs(i) > half - 1 || (v + i) % 4 === 0 || (v - i) % 4 === 0) p.set(x + i + v * lean, y - v, c[v > h - 2 ? 3 : abs(i) > half - 1 ? 2 : 1]!); }
  p.lamps.push({ x: x + h * lean * 0.5, y: y - h * 0.6, r: 58, power: 0.5, color: [0.74, 1.1, 1.16], kind: 'pulse' });
};
/** Águas-vivas presas ao fundo por um fio: sobem, pulsam, e recolhem-se quando alguém passa. */
const jellies: Draw = (p, x, y, r) => {
  const c = glow(pick(r, [ramp('#1c3c7c #3c78d0 #98c8ff #f4fcff'), ramp('#5c1c5c #b044a0 #f498d8 #fff0fc'), ramp('#125c58 #24a894 #8cf0d4 #f0fffa')]));
  const all = Array.from({ length: 3 }, (_, k) => ({ x: x + (k - 1) * 9 + between(r, -2, 2), h: between(r, 16, 42), s: r() * 9, w: between(r, 3.4, 5.4) }));
  p.lamps.push({ x, y: y - 26, r: 62, power: 0.5, color: tint(c[2]!), kind: 'pulse' });
  p.props.push({ x: x - 20, y: y - 54, w: 40, h: 54, draw(put, time, wind, near) {
    const open = shy(near);
    for (const j of all) {
      const beat = sin(time * 1.7 + j.s);
      const h = j.h * (0.5 + open * 0.5) + beat * 1.6;
      const sway = (v: number) => (sin(time * 0.6 + j.s + v * 0.05) * 2.4 + wind * 2) * (v / j.h);
      for (let v = 0; v < h - 3; v += 2) put(round(j.x + sway(v)), round(y - 1 - v), c[0]!);
      const [cx, cy, w] = [j.x + sway(h), y - h, j.w * (1 - beat * 0.12)];
      for (let i = -round(w); i <= w; i++) { const up = sqrt(1 - (i / (w + 0.6)) ** 2) * j.w * 0.9; for (let v = 0; v < up; v++) put(round(cx + i), round(cy - v), c[v > up - 1.4 ? 3 : abs(i) > w - 1.2 ? 1 : 2]!); if (round(i + 40) % 2 === 0) for (let v = 1; v < 4 + (i & 3); v++) put(round(cx + i + sin(time * 2 + v * 0.7 + i) * 0.7), round(cy + v), c[1]!); }
    }
  } });
};
const chimney: Draw = (p, x, y, r) => {
  const h = between(r, 18, 34);
  pole(p, x, y + 1, x + between(r, -3, 3), y - h, 11, 6, COAL, 5, 0.5);
  pole(p, x + 6, y + 1, x + 9, y - h * 0.5, 7, 4, COAL, 6, 0.5);
  p.props.push(smoke(x, y - h, 56, pack('#1c2a38'), 1.6));
};
const darkKelp: Draw = (p, x, y, r) => { for (let k = 0; k < 3; k++) p.props.push(kelp(x + (k - 1) * 7, y, round(between(r, 30, 74)), ramp('#0c2430 #15404c #24645c #4c9c7c'), r() * 9)); };

const ORES: readonly Ramp[] = [GOLD, ramp('#4a2440 #8c4a7c #d088c0 #ffe0f4'), ramp('#1c4a5c #3a8ca0 #8ce0e0 #f0ffff'), RUST];
/** Vagonete, com o que sobrou da última viagem. */
export const cart: Draw = (p, x, y, r) => {
  const ore = pick(r, ORES);
  for (let k = 0; k < 7; k++) lump(p, x + between(r, -9, 9), y - 15 - r() * 3, 3.4, 2.8, k % 3 ? p.theme.rock.slice(1) : ore, k, 0.1);
  for (let j = 0; j < 10; j++) { const half = 13 - (j / 10) * 3; for (let i = -round(half); i <= half; i++) p.set(x + i, y - 14 + j, j === 0 ? IRON[4]! : tone(IRON, 0.6 - (i / half) * 0.26 - j * 0.03 + (abs(i) % 9 === 4 ? -0.2 : 0) + (chance(x + i, j, 3) > 0.9 ? -0.3 : 0), round(x + i), j)); }
  for (const s of [-7, 7]) p.oval(x + s, y - 3, 3.2, 3.2, (dx, dy, far) => IRON[far > 0.7 ? 1 : far < 0.3 ? 4 : dx + dy < 0 ? 3 : 2]!);
};
const timber: Draw = (p, x, y) => { for (const [i, j] of [[-10, 0], [0, 0], [10, 0], [-5, 1], [5, 1]] as const) p.oval(x + i, y - 4 - j * 7, 4.6, 4, (_, __, far) => WOOD[far > 0.8 ? 1 : far > 0.55 ? 3 : far > 0.3 ? 2 : 4]!); };
const hook: Draw = (p, x, y) => {
  pole(p, x, y, x, y - 32, 4, 3, WOOD, 4);
  pole(p, x, y - 31, x + 12, y - 33, 3, 2, WOOD, 5);
  p.props.push(lantern(x + 11, y - 31, 5, p.lamps));
};
const oreHeap: Draw = (p, x, y, r) => { const ore = pick(r, ORES); for (let k = 0; k < 9; k++) boulder(p, x + between(r, -11, 11), y - (k > 5 ? 5 : 0), between(r, 6, 11), between(r, 4, 7), k % 3 === 0 ? ore : p.theme.rock.slice(1), k * 7); };
const pick2: Draw = (p, x, y, r) => {
  const s = r() < 0.5 ? 1 : -1;
  pole(p, x - s * 5, y, x + s * 5, y - 20, 2, 2, WOOD.slice(1), 3);
  curve(p, [[x + s * 5 - 9, y - 17], [x + s * 5, y - 22], [x + s * 5 + 9, y - 18]], 2, 2, IRON.slice(1), 4);
};

export const caplets: Draw = (p, x, y, r) => shrooms(between(r, 7, 15), true, HUES[floor(r() * 3)]!)(p, x, y, r);
const puff: Draw = (p, x, y, r) => {
  for (let k = 0; k < 3; k++) { const s = between(r, 4, 8); const a = x + (k - 1) * 9; p.oval(a, y - s * 0.8, s, s * 0.9, (dx, dy, far) => tone(PALLID, 0.84 - far * 0.3 - (dx + dy) * 0.035 + ((round(dx * 1.3) + round(dy * 1.3)) % 4 === 0 ? -0.16 : 0), round(a + dx), round(y + dy))); }
  p.props.push({ x: x - 26, y: y - 34, w: 52, h: 34, draw(put, time, _, near) {
    // Assustado, solta uma nuvem de esporos.
    const k = near ?? 0;
    for (let q = 0; q < 14 * k; q++) { const life = (time * 0.5 + q / 14) % 1; put(round(x + (chance(q, 5) - 0.5) * 34 * life + sin(time + q) * 2), round(y - 9 - life * 22), SPORE); }
  } });
};
const SPORE = as(pack('#d8f8d8'), GLOW);
const morel: Draw = (p, x, y, r) => { const h = between(r, 13, 21); pole(p, x, y + 1, x, y - h * 0.5, 6, 5, PALLID, 3); for (let v = 0; v < h * 0.62; v++) { const half = sin((v / (h * 0.62)) * PI * 0.86 + 0.34) * 5.4; for (let i = -round(half); i <= half; i++) p.set(x + i, y - h + v, (round(i * 1.2) + (v >> 1) * 2) % 4 === 0 || v % 4 === 0 ? RUST[3]! : RUST[i < 0 ? 2 : 1]!); } };
const fingers: Draw = (p, x, y, r) => { const c = glow(pick(r, HUES).slice(1)); for (let k = 0; k < 7; k++) { const h = between(r, 7, 20); const a = (k - 3) * 0.16; curve(p, [[x + (k - 3) * 3, y + 1], [x + (k - 3) * 3.6 + a * h * 0.5, y - h * 0.6], [x + (k - 3) * 4 + a * h, y - h]], 3, 2, c, k); } p.lamps.push({ x, y: y - 9, r: 50, power: 0.42, color: tint(c[1]!), kind: 'pulse' }); };
const slime: Draw = (p, x, y, r) => { const c = glow(ramp('#4a7a1c #98d038 #e8ff8c')); for (let k = 0; k < 90; k++) { const a = r() * PI * 2; const d = r() ** 0.5; const [i, j] = [x + cos(a) * d * 17, y + 1 + abs(sin(a)) * d * 6]; if (p.solid(i, j)) p.set(i, j, c[floor(r() * 3)]!); } p.lamps.push({ x, y: y - 3, r: 40, power: 0.32, color: [0.96, 1.14, 0.66], kind: 'pulse' }); };

const jar: Draw = (p, x, y, r) => {
  for (let k = 0; k < 2 + floor(r() * 2); k++) {
    const [a, h] = [x + (k - 1) * 12, round(between(r, 9, 15))];
    for (let v = 0; v < h; v++) { const half = 2.4 + sin((v / h) * PI * 0.84) * 4.2; for (let i = -round(half); i <= half; i++) p.set(a + i, y - 1 - v, tone(WAX, 0.66 - (i / half) * 0.36 - (v % 4 === 0 ? 0.14 : 0), round(a + i), v)); }
    for (let i = -3; i <= 3; i++) p.set(a + i, y - h - 1, as(WAX[i < 0 ? 4 : 3]!, GLOW));
    for (let v = 0; v < h * 0.7; v++) p.set(a + 2, y - h + v, as(WAX[3]!, GLOW));
  }
};
const candleWax: Draw = (p, x, y, r) => { for (let k = 0; k < 4; k++) { const h = between(r, 8, 26) * (k === 1 ? 1.2 : 0.8); pole(p, x + (k - 1.5) * 6, y + 1, x + (k - 1.5) * 6, y - h, 7, 1.6, WAX, k, 0.16); } };
const larder: Draw = (p, x, y, r) => {
  // Um berço de cera com alguém dentro.
  const c = glow(ramp('#a8540c #f09c24 #ffd868 #fff8d0'));
  for (let j = -10; j <= 10; j++) for (let i = -11; i <= 11; i++) { const d = max(abs(j), abs(i) * 0.87 + abs(j) * 0.5); if (d < 10) p.set(x + i, y - 10 + j, d > 7.6 ? WAX[i < 0 ? 3 : 1]! : tone(c, 0.7 - d * 0.07, x + i, y + j)); }
  curve(p, arch(x, y - 9, 4, 4, -0.6, PI * 1.1, 8), 4, 2, glow(ramp('#c08a4c #ecd09c #fffbe8')), 3);
  p.lamps.push({ x, y: y - 10, r: 62, power: 0.52, color: [1.14, 0.96, 0.66], kind: 'pulse' });
  void r;
};
export const honeyPool: Draw = (p, x, y) => { const c = glow(p.theme.water.slice(1)); for (let i = -15; i <= 15; i++) { const deep = sqrt(1 - (i / 15.5) ** 2) * 4; for (let v = 0; v < deep; v++) p.set(x + i, y + v, v < 1 ? c[3]! : (i + v * 2) % 8 < 2 ? c[2]! : c[1]!); } p.lamps.push({ x, y: y - 2, r: 52, power: 0.42, color: [1.14, 0.94, 0.6], kind: 'pulse' }); };
const pollen: Draw = (p, x, y, r) => { for (let k = 0; k < 5; k++) { const s = between(r, 2.4, 4.6); lump(p, x + between(r, -9, 9), y - s * 0.8 - (k > 2 ? 4 : 0), s, s, pick(r, [STRAW, ramp('#a8501c #e88838 #ffc874 #fff0c8'), ramp('#8c7420 #ccbc3c #f4f08c #ffffe0')]), k, 0.14); } };

/** Bromélia: guarda água no meio das folhas. */
const bromeliad: Draw = (p, x, y, r) => {
  const c = r() < 0.5 ? ramp('#6a1c3c #b83c5c #f4849c #ffd8d0') : ramp('#7a3c10 #d8782c #ffbc5c #fff0c0');
  for (let k = 0; k < 9; k++) { const a = -PI / 2 + (k - 4) * 0.34; const long = 15 - abs(k - 4) * 0.9; curve(p, [[x, y], [x + cos(a) * long * 0.6, y + sin(a) * long * 0.7], [x + cos(a) * long * 1.05, y + sin(a) * long * 0.78 + abs(k - 4)]], 4, 1, k % 4 === 0 ? c : LEAF, k); }
  p.oval(x, y - 4, 3, 1.6, p.theme.water[4]!);
};
/** Orquídea que dorme quando alguém chega. */
const orchid: Draw = (p, x, y, r) => {
  const c = pick(r, [ramp('#8a2c70 #e070b4 #ffc4e4 #ffffff'), ramp('#4c3c9c #9488ec #d8d0ff #ffffff'), ramp('#a8541c #f49c3c #ffdc8c #ffffff')]);
  const heads = Array.from({ length: 3 }, (_, k) => ({ x: x + (k - 1) * 8 + between(r, -2, 2), y: y - between(r, 10, 24), s: r() * 9 }));
  for (const f of heads) { curve(p, [[x, y], [(x + f.x) / 2, (y + f.y) / 2 - 3], [f.x, f.y]], 2, 1, LEAF, 4); }
  blades(p, x, y, 6, 9, LEAF, 5);
  p.props.push({ x: x - 18, y: y - 32, w: 36, h: 30, draw(put, time, wind, near) {
    const open = shy(near);
    for (const f of heads) {
      const s = round(sin(time * 0.9 + f.s) * 0.7 + wind);
      const n = 1 + 3.4 * open;
      for (let q = 0; q < 5; q++) { const a = -PI / 2 + (q * PI * 2) / 5; for (let d = 1; d < n; d++) for (const o of [0, 1]) put(round(f.x + s + cos(a) * d - sin(a) * o), round(f.y + sin(a) * d + cos(a) * o), c[d > 2.4 ? 2 : 1]!); }
      put(f.x + s, f.y, c[3]!); put(f.x + s, f.y + 1, c[0]!);
    }
  } });
};
const broadleaf: Draw = (p, x, y, r) => { for (let k = 0; k < 4; k++) { const s = k & 1 ? 1 : -1; const long = between(r, 12, 20); const tall = between(r, 9, 20); for (let d = 0; d < long; d++) { const u = d / long; const half = sin(u * PI * 0.96) * 4.2; const [cx, cy] = [x + s * d, y - tall * sin(u * 1.9)]; for (let o = -half; o <= half; o++) p.set(cx, cy + o, abs(o) < 0.6 ? LEAF[3]! : o < 0 ? LEAF[2]! : LEAF[(d >> 1) % 3 ? 1 : 0]!); } } };
const cradle: Draw = (p, x, y, r) => { for (let k = 0; k < 30; k++) { const a = between(r, 0, PI); p.line([[x + cos(a) * 12, y - 2 + sin(a) * -7], [x + cos(a + 0.5) * 11, y - 2 - sin(a + 0.5) * 6]], DRIFT[floor(r() * 4)]!); } for (let k = 0; k < 3; k++) p.oval(x - 5 + k * 5, y - 6, 2.6, 3.2, (dx, dy) => PETALS[2]![dx + dy < 0 ? 3 : 1]!); };

/** Trigo dourado: inteiro de enfeite, e balança. */
const wheat: Draw = (p, x, y, r) => {
  const seed = floor(r() * 999);
  const n = 17;
  p.props.push({ x: x - 24, y: y - 28, w: 48, h: 30, front: true, draw(put, time, wind, near) {
    for (let k = 0; k < n; k++) {
      const h = 12 + chance(k, 1, seed) * 12;
      const push = (near ?? 0) * (k < n / 2 ? -5 : 5);
      for (let v = 0; v < h; v++) {
        const s = (sin(time * 1.5 + x * 0.05 + k * 0.4) * 1.6 + wind * 3 + push) * (v / h) ** 2;
        const head = v > h - 7;
        const at = round(x + (k - n / 2) * 2.5 + s);
        put(at, y - 1 - v, STRAW[head ? (v & 1 ? 3 : 2) : v < 4 ? 0 : 1]!);
        if (head && v & 1) { put(at + 1, y - 1 - v, STRAW[1]!); put(at - 1, y - 1 - v, STRAW[2]!); }
      }
    }
  } });
};
/** Papoulas: cálices que se fecham. */
const poppies: Draw = (p, x, y, r) => {
  const all = Array.from({ length: 5 }, (_, k) => ({ x: round(x + (k - 2) * 7 + between(r, -2, 2)), h: round(between(r, 9, 17)), s: r() * 9 }));
  const c = ramp('#7a1410 #c82c20 #f8603c #ffb080');
  p.props.push({ x: x - 24, y: y - 26, w: 48, h: 28, draw(put, time, wind, near) {
    const open = shy(near);
    for (const f of all) {
      const s = sin(time * 1.2 + f.s) * 1.2 + wind * 2;
      for (let v = 0; v < f.h; v++) put(round(f.x + s * (v / f.h) ** 2), y - 1 - v, LEAF[v & 1 ? 1 : 2]!);
      const half = 1 + 2.4 * open;
      for (let j = 0; j < 4; j++) for (let i = -round(half * (j < 1 ? 1 : 1 - j * 0.14)); i <= half * (j < 1 ? 1 : 1 - j * 0.14); i++) put(round(f.x + s + i), y - f.h - 4 + j + (abs(i) > 1 && open > 0.5 ? 0 : 0), j === 0 ? c[3]! : i < 0 ? c[2]! : j > 2 ? c[0]! : c[1]!);
    }
  } });
};
const hay: Draw = (p, x, y, r) => { const [w, h] = [between(r, 12, 17), between(r, 15, 22)]; const seed = floor(r() * 99); for (let v = 0; v < h; v++) { const half = w * sqrt(max(0, 1 - ((v / h) ** 1.7))) * (v < 3 ? 0.94 : 1); for (let i = -round(half); i <= half; i++) p.set(x + i, y - 1 - v, tone(STRAW, 0.62 - (i / w) * 0.3 + (v / h) * 0.2 + (chance(round(x + i), (y - v) >> 1, seed) - 0.5) * 0.5 + (v % 6 === 0 ? -0.14 : 0), round(x + i), v)); } pole(p, x, y - h + 2, x + 1, y - h - 6, 2, 2, WOOD, 3); };
/** Espantalho de chapéu e cachecol: alguém o fez à sua imagem. */
const scarecrow: Draw = (p, x, y, r) => {
  pole(p, x, y, x, y - 32, 3, 3, WOOD, 3);
  pole(p, x - 13, y - 24, x + 13, y - 25, 2, 2, WOOD, 4);
  for (let v = 0; v < 15; v++) { const half = 5 + v * 0.12; for (let i = -round(half); i <= half; i++) if (v < 13 || (i & 1)) p.set(x + i, y - 27 + v, tone(ramp('#2c3a4c #44586c #647c8c'), 0.6 - (i / half) * 0.4, x + i, v)); }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) p.line([[x + s * 12, y - 25], [x + s * (15 + r() * 3), y - 28 + k * 2]], STRAW[2]!);
  p.oval(x, y - 32, 5, 5, (dx, dy) => STRAW[dx + dy < -2 ? 3 : dx > 2 ? 1 : 2]!);
  p.rect(x - 3, y - 33, 2, 2, pack('#ffffff')); p.rect(x + 2, y - 33, 2, 2, pack('#ffffff'));
  p.poly([{ x: x - 2, y: y - 31 }, { x: x + 3, y: y - 31 }, { x, y: y - 28 }], GOLD[2]!);
  p.rect(x - 8, y - 37, 17, 2, WOOD[2]!); p.rect(x - 4, y - 42, 9, 5, WOOD[3]!);
  p.rect(x - 4, y - 28, 9, 2, CLOTH[2]!);
  p.props.push(cloth(x + 3, y - 28, 11, 4, CLOTH, 'flag', 0.3, r() * 9));
};
/** Cata-vento de brinquedo. */
const pinwheel: Draw = (p, x, y, r) => {
  const h = round(between(r, 18, 30));
  pole(p, x, y, x, y - h, 2, 2, WOOD, 3);
  const c = [pack('#d8343c'), pack('#f0c24a'), pack('#3fa0c0'), pack('#f4f0e4')];
  p.props.push({ x: x - 10, y: y - h - 10, w: 20, h: 20, draw(put, time, wind) {
    const a = time * 1.6 + wind * 3;
    for (let q = 0; q < 4; q++) for (let d = 1; d < 9; d++) for (let o = 0; o < 5 - d * 0.5; o++) put(round(x + cos(a + q * PI / 2) * d - sin(a + q * PI / 2) * o), round(y - h + sin(a + q * PI / 2) * d + cos(a + q * PI / 2) * o), c[q]!);
    put(x, y - h, pack('#ffffff'));
  } });
};

const burntStump: Draw = (p, x, y, r) => {
  const h = between(r, 7, 20);
  const w = between(r, 8, 13);
  for (let i = -round(w / 2) - 2; i <= w / 2 + 2; i++) { const edge = abs(i) > w / 2; const top = y - (edge ? 2 : h - wave(i / 2, 5) * h * 0.6); p.column(x + i, top, y + 1, (v) => tone(COAL, 0.62 - (i / w) * 0.6 + (v - top < 1 ? 0.3 : 0) + (wave(i * 1.2, 7) - 0.5) * 0.4, round(x + i), v)); }
  for (let k = 0; k < 4; k++) { const a = x + between(r, -3, 3); const b = y - between(r, 2, h * 0.6); p.set(a, b, as(p.theme.accent[2]!, GLOW)); p.set(a, b + 1, as(p.theme.accent[1]!, GLOW)); }
};
const ember: Draw = (p, x, y, r) => {
  pole(p, x - 18, y - 3, x + 18, y - 4, 8, 7, COAL, 5, 0.4);
  const c = glow(p.theme.accent);
  for (let k = 0; k < 22; k++) { const a = x + between(r, -17, 17); p.set(a, y - 2 - r() * 4, c[floor(r() * 2.4)]!); }
  halo(p, x, y - 3, 17, c[1]!, 0.42);
  p.lamps.push({ x, y: y - 4, r: 62, power: 0.5, color: [1.16, 0.78, 0.52], kind: 'pulse' });
  p.props.push(smoke(x + between(r, -8, 8), y - 6, 40, blend(COAL[4]!, pack('#ffffff'), 0.16), 0.7));
};
const ashHeap: Draw = (p, x, y, r) => lump(p, x, y + 1, between(r, 10, 17), between(r, 4, 8), p.theme.cover.colors, floor(r() * 99), 0.2, y);
/** Broto: o verde de volta. */
export const shoot: Draw = (p, x, y, r) => { const h = between(r, 5, 13); pole(p, x, y, x + 1, y - h, 2, 1, LEAF, 3); for (const s of [-1, 1]) for (let d = 1; d < 6; d++) for (let o = 0; o < 2.6 - abs(d - 3) * 0.6; o++) p.set(x + s * d, y - h * 0.7 - d * 0.5 + o, LEAF[o ? 2 : 3]!); };
/** A flor que nasce primeiro depois do fogo. */
export const fireweed: Draw = (p, x, y, r) => { const c = ramp('#7a1c54 #c8489c #f48cc8 #ffdcf0'); for (let k = 0; k < 5; k++) { const h = between(r, 13, 27); const a = x + (k - 2) * 5; const lean = between(r, -3, 3); for (let v = 0; v < h; v++) { const s = lean * (v / h) ** 2; if (v < h * 0.45) { p.set(a + s, y - v, LEAF[v & 1 ? 1 : 2]!); if (v % 4 === 1) p.set(a + s + (v % 8 === 1 ? 1 : -1), y - v, LEAF[2]!); } else { const half = (1 - (v / h - 0.45) / 0.6) * 2.4; for (let i = -round(half); i <= half; i++) p.set(a + s + i, y - v, c[(v + i) % 3 === 0 ? 3 : i < 0 ? 2 : 1]!); } } } };
const beams: Draw = (p, x, y, r) => { pole(p, x - 14, y, x - 12, y - between(r, 20, 32), 5, 3, COAL, 3); pole(p, x + 13, y, x + 15, y - between(r, 12, 26), 5, 3, COAL, 4); pole(p, x - 15, y - 17, x + 17, y - 9, 4, 3, COAL, 5); };

const cactus: Draw = (p, x, y, r) => {
  const c = ramp('#1c4434 #2f6c48 #5c9c58 #a8d07c');
  const h = between(r, 20, 40);
  const limb = (a: number, b: number, tall: number, w: number) => { for (let v = 0; v < tall; v++) { const half = w * (v > tall - 3 ? 0.7 : 1); for (let i = -round(half); i <= half; i++) p.set(a + i, b - v, (i + 9) % 3 === 0 ? c[0]! : tone(c, 0.72 - (i / half) * 0.4, round(a + i), v)); if (v % 5 === 2) for (const s of [-1, 1]) p.set(a + s * (round(half) + 1), b - v, c[3]!); } };
  limb(x, y, h, 3.4);
  for (const s of [-1, 1]) if (r() < 0.8) { const b = y - h * between(r, 0.3, 0.55); for (let i = 0; i < 9; i++) for (let v = 0; v < 4; v++) p.set(x + s * i, b - v, c[v === 3 ? 3 : v === 0 ? 0 : 1]!); limb(x + s * 9, b, h * between(r, 0.26, 0.45), 2); }
  if (r() < 0.6) { p.oval(x, y - h - 1, 3, 2, pack('#f070a0')); p.set(x, y - h - 2, pack('#ffe0c0')); }
};
const barrelCactus: Draw = (p, x, y, r) => { const s = between(r, 6, 10); p.oval(x, y - s * 0.8, s, s * 0.9, (dx, dy, far) => tone(ramp('#1c4434 #2f6c48 #5c9c58 #a8d07c'), 0.7 - dx / s * 0.3 - dy / s * 0.2 - (round(dx * 1.2 * (1 + far * 0.2)) % 3 === 0 ? 0.3 : 0), round(x + dx), round(y + dy))); for (let k = 0; k < 9; k++) p.set(x + between(r, -s, s), y - s * 0.8 + between(r, -s, s * 0.6), pack('#fff0c0')); p.oval(x, y - s * 1.7, 2.6, 1.6, pack('#ffb04c')); };
const buried: Draw = (p, x, y, r) => { const lean = between(r, -0.3, 0.3); const h = between(r, 18, 42); pole(p, x, y + 2, x + lean * h, y - h, 11, 10, SAND, 5, 0.3); block(p, x + lean * h - 8, y - h - 5, 16, 5, SAND, 4); for (let v = 8; v < h; v += 9) { p.line([[x + lean * v - 5, y - v], [x + lean * v + 5, y - v]], GLAZE[2]!); } lump(p, x, y + 1, 15, 5, p.theme.cover.colors, 5, 0.16, y); };
/** Lamparina de barro, ainda acesa. */
const lamp: Draw = (p, x, y) => {
  const c = ramp('#5a2c1c #96502c #c8803c #f0b868');
  p.oval(x, y - 3, 6, 3.4, (dx, dy) => (dy < -2 ? c[3]! : tone(c, 0.66 - dx * 0.06 - dy * 0.05, x + dx, y + dy)));
  p.rect(x + 5, y - 5, 4, 2, c[2]!); p.rect(x - 8, y - 5, 2, 3, c[1]!); p.rect(x - 4, y - 1, 9, 1, c[0]!);
  p.props.push(fire(x + 9, y - 5, 5, p.lamps));
};
/** Estela de sinais vidrados, com o canto partido. */
const stele: Draw = (p, x, y, r) => {
  const h = round(between(r, 24, 36));
  block(p, x - 8, y - h, 17, h, SAND, floor(r() * 99), 0.2);
  for (let v = 5; v < h - 4; v += 5) for (let i = -5; i <= 5; i++) if (chance(i, v, round(x)) > 0.46) { p.set(x + i, y - h + v, GLAZE[2]!); if (chance(i, v, 3) > 0.5) p.set(x + i, y - h + v + 1, GLAZE[1]!); }
  p.oval(x, y - h + 3, 2.4, 2, GLAZE[3]!);
};
const shell: Draw = (p, x, y, r) => { const s = between(r, 8, 13); p.oval(x, y, s, s * 0.8, (dx, dy, far) => (dy > 0 ? null : abs(dx) < 0.7 ? GLAZE[0]! : tone(GLAZE, 0.8 - (dx / s) * 0.36 - far * 0.3, round(x + dx), round(y + dy)))); for (const d of [-1, 1]) curve(p, [[x + d * s * 0.8, y - 1], [x + d * (s + 5), y - 6], [x + d * (s + 3), y - 11]], 2, 1, GLAZE, 3); };
const scrub: Draw = (p, x, y, r) => { for (let k = 0; k < 13; k++) { const a = -PI * between(r, 0.08, 0.92); const d = between(r, 7, 15); p.line([[x, y], [x + cos(a) * d * 0.6, y + sin(a) * d * 0.5], [x + cos(a) * d, y + sin(a) * d]], RUST[1 + (k % 3)]!); } };
const dune: Draw = (p, x, y, r) => { const [w, h] = [between(r, 16, 26), between(r, 5, 9)]; for (let i = -w; i <= w; i++) { const u = (i + w) / (2 * w); const top = y - h * (u < 0.66 ? sin((u / 0.66) * PI / 2) ** 1.6 : cos(((u - 0.66) / 0.34) * PI / 2)); p.column(x + i, top, y, (v) => p.theme.cover.colors[v - top < 1 ? 3 : u > 0.66 ? 1 : (v + round(i / 5)) % 4 === 0 ? 1 : 2]!); } };

/** O que nasce no chão de cada região nova: largura, altura livre, frequência, desenho. */
export const WILDS: Partial<Record<RegionKey, Item[]>> = {
  salt: items([[34, 24, 3, halite], [44, 20, 1.8, saltHeap], [46, 40, 1.2, hullBones], [26, 30, 0.8, anchor], [30, 12, 1.4, fishBones], [34, 8, 1.8, pan], [26, 30, 0.7, stake], [16, 18, 0.7, barrel], [30, 28, 0.6, crate], [24, 24, 1, saltLamp]]),
  abyss: items([[40, 44, 3, worms], [24, 44, 2.4, plume], [22, 34, 2.4, sponge], [30, 70, 1, chimney], [30, 80, 2.4, darkKelp], [44, 40, 0.9, ribs], [20, 20, 0.7, amphora], [26, 22, 1.8, rock(9, 22)], [22, 62, 0.8, weeds]]),
  mine: items([[34, 24, 1.8, cart], [36, 22, 1.4, timber], [26, 40, 1.8, hook], [32, 18, 2.4, oreHeap], [24, 26, 1.2, pick2], [30, 30, 1.2, crate], [16, 18, 1.4, barrel], [34, 16, 1.4, rubble], [24, 20, 1.8, rock(8, 20)]]),
  fungi: items([[30, 40, 4, caplets], [36, 24, 2, puff], [18, 26, 1.4, morel], [34, 26, 2.2, fingers], [38, 8, 1.8, slime], [26, 30, 1.6, fern], [46, 20, 0.9, log], [22, 20, 1.2, rock(8, 18)]]),
  hive: items([[40, 22, 2.4, jar], [32, 34, 2.2, candleWax], [28, 26, 2, larder], [34, 8, 1.8, honeyPool], [28, 16, 1.8, pollen], [24, 20, 0.9, flowers]]),
  canopy: items([[30, 24, 2.6, bromeliad], [34, 34, 2.6, orchid], [44, 26, 2.2, broadleaf], [26, 24, 2, fern], [30, 20, 0.8, cradle], [28, 26, 1.4, bush], [24, 22, 1.4, shrooms(8, false)], [24, 16, 1.4, flowers]]),
  plains: items([[40, 30, 9, wheat, false], [40, 28, 2.6, poppies, false], [36, 34, 1, hay, false], [34, 48, 0.5, scarecrow, false], [42, 18, 1, fence, false], [22, 42, 0.5, pinwheel, false], [26, 26, 1.6, bush, true], [24, 20, 1, rock(8, 18)], [24, 16, 1.6, flowers]]),
  ashwood: items([[24, 26, 2.6, burntStump], [44, 18, 1.4, ember], [34, 12, 2, ashHeap], [18, 18, 1.8, shoot], [34, 32, 2, fireweed, false], [40, 40, 0.8, beams], [44, 70, 1, dead], [24, 20, 1.2, rock(8, 20)], [26, 14, 0.5, heap]]),
  dunes: items([[30, 50, 2, cactus, false], [24, 24, 1.6, barrelCactus, false], [34, 50, 1, buried], [24, 42, 0.8, stele], [36, 18, 0.9, shell], [32, 20, 1.6, scrub], [54, 14, 2.4, dune], [44, 40, 0.8, ribs], [28, 18, 0.7, urn], [34, 16, 0.9, rubble], [24, 20, 1.2, rock(9, 20)]]),
};
/** E o que alumia por dentro. */
export const LIGHTS: Partial<Record<RegionKey, Draw>> = {
  salt: saltLamp, mine: hook,
  abyss: (p, x, y, r) => pick(r, [sponge, plume, jellies, plume])(p, x, y, r), fungi: fingers, hive: larder, canopy: (p, x, y, r) => shrooms(8, true, ramp('#4a7a1c #98d038 #e8ff8c #ffffff'))(p, x, y, r), plains: brazier, ashwood: ember, dunes: (p, x, y, r) => (r() < 0.55 ? lamp : brazier)(p, x, y, r),
};
