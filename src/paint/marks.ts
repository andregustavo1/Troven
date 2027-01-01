import type { Landmark } from '../world/atlas';
import type { Place } from '../world/build';
import { between, chance, noise, wave, type Dice } from '../world/random';
import { BONE, CLOTH, GOLD, IRON, PALE, WOOD, arch, blades, block, bone, boulder, cluster, column, curve, halo, leaves, lump, mushroom, pole, shard } from './brush';
import { skull, tint } from './decor';
import { cloth, fire, lantern, smoke } from './props';
import type { Painter } from './room';
import { GLOW, as, blend, dither, pack, ramp, tone, type Ramp } from './surface';
import { forge } from './forge';

/** Os marcos: cada um conta um pedaço da história do lugar. */
type Draw = (p: Painter, m: Place, r: Dice) => void;
const { PI, round, floor, sin, cos, abs, max, min, sqrt } = Math;

const SNOW = ramp('#8fa6d0 #c3d3ec #eaf1fb #ffffff');
const ICE = ramp('#3f6a9c #6f9fcc #a8d0ea #dcf1fa #ffffff');
const RED = ramp('#4a1220 #86202c #c23a34 #e86a48');
const JADE = ramp('#14604e #2fb488 #86f4c0 #f0fff6');
const LILAC = ramp('#5a2a8c #9a4fd0 #dc94f4 #fff0ff');
const FROND = ramp('#1f4a2c #35752f #62a83c #b4dc62');
const HULL = ramp('#1c1418 #33232a #553a34 #7e5842 #a67c56');
const glow = (r: Ramp): Ramp => r.map((c) => as(c, GLOW));

/** Tábuas curvas: preenche entre duas curvas, de cima e de baixo, com juntas e cravos. */
function planks(p: Painter, x0: number, x1: number, top: (x: number) => number, low: (x: number) => number, c: Ramp, seed: number, hole?: (x: number, y: number) => boolean) {
  for (let x = round(x0); x <= x1; x++) p.column(x, top(x), low(x) + 1, (y) => {
    if (hole?.(x, y)) return null;
    const v = (y - top(x)) / max(1, low(x) - top(x));
    const row = floor((y - top(x)) / 6);
    const seam = (y - round(top(x))) % 6 === 0;
    const joint = (x + row * 17) % 37 === 0;
    return tone(c, seam || joint ? 0.12 : 0.74 - v * 0.42 + (chance(row, floor((x + row * 17) / 37), seed) - 0.5) * 0.24 + (noise(x / 9, y / 2, seed) - 0.5) * 0.2, x, y);
  });
}

/** Neve pousada no alto de tudo o que se acabou de pintar entre `x0` e `x1`. */
function dust(p: Painter, x0: number, x1: number, y0: number, y1: number, before: Uint32Array, c = SNOW, deep = 3) {
  if (p.theme.cover.kind !== 'snow') return;
  for (let x = max(0, round(x0)); x <= min(p.width - 1, x1); x++) for (let y = max(1, round(y0)); y < y1 - 1; y++) {
    const i = y * p.width + x;
    if (p.px[i] === before[i] || p.px[i - p.width] !== before[i - p.width]) continue;
    const n = max(1, round(deep * wave(x / 6, 3)));
    for (let v = 0; v < n; v++) p.set(x, y + v, c[max(0, 3 - v)]!);
    y += 14;
  }
}

const wreck: Draw = (p, { x, y }, r) => {
  const before = p.px.slice();
  const top = (a: number) => y - 40 - ((a - x) / 84) ** 2 * 24 + (a < x - 50 ? -6 : 0);
  const low = (a: number) => y + 4 - max(0, abs(a - x) / 92) ** 3 * 34;
  // Costelas do casco, onde as tábuas já caíram.
  for (let k = 0; k < 8; k++) { const a = x - 66 + k * 18; curve(p, [[a, low(a)], [a + 3, y - 20], [a + 1, top(a) - 8]], 5, 3, WOOD.slice(0, 4), k); }
  planks(p, x - 88, x + 88, top, low, HULL, 7, (a, b) => noise(a / 15, b / 10, 31) > 0.66 || (a > x + 14 && a < x + 58 && b > y - 34 && b < y + 3 - abs(a - x - 36) * 0.5));
  for (let a = x - 88; a <= x + 88; a++) for (let v = 0; v < 3; v++) p.set(a, top(a) - v, WOOD[v === 2 ? 4 : 2]!);
  // Mastro partido, a vela rasgada e as cordas.
  pole(p, x - 24, y - 38, x - 36, y - 122, 6, 4, WOOD, 5);
  pole(p, x - 62, y - 98, x + 2, y - 92, 3, 2, WOOD, 6);
  p.line([[x - 36, y - 120], [x - 80, y - 58]], WOOD[1]!);
  p.line([[x - 35, y - 118], [x + 30, y - 44]], WOOD[1]!);
  p.props.push(cloth(x - 58, y - 95, 46, 46, ramp('#5d5566 #948a92 #c9beb8 #efe6d6'), 'banner', 0.7, 3));
  pole(p, x + 52, y - 48, x + 104, y - 72, 4, 2, WOOD, 9);
  dust(p, x - 100, x + 104, y - 130, y, before);
  for (const [a, h] of [[-96, 16], [74, 18], [20, 9]] as const) cluster(p, x + a, y + 2, h + r() * 6, ICE, r);
  for (let k = 0; k < 3; k++) { const a = x + 30 + k * 13; p.rect(a, y - 6, 9, 6, WOOD[1]!); p.rect(a, y - 6, 9, 1, WOOD[4]!); }
  p.props.push(lantern(x + 40, y - 40, 9, p.lamps));
};

function igloo(p: Painter, x: number, y: number, w: number, r: Dice, banner: boolean) {
  const h = w * 0.62;
  for (let j = 0; j <= h; j++) for (let i = -w / 2 - 2; i <= w / 2 + 2; i++) {
    const far = Math.hypot(i / (w / 2), (h - j) / h);
    if (far > 1) continue;
    const u = Math.asin(max(-1, min(1, i / (w / 2) / sqrt(max(0.02, 1 - ((h - j) / h) ** 2)))));
    const row = floor(((h - j) / h) ** 0.92 * 6);
    const seam = floor((u / PI + 0.5) * 7 + (row & 1) * 0.5) !== floor((u / PI + 0.5) * 7 + (row & 1) * 0.5 - 0.09) || row !== floor(((h - j + 1) / h) ** 0.92 * 6);
    const t = 0.78 - u * 0.3 - (j / h) * 0.24 - (seam ? 0.36 : 0) + (chance(row, floor((u / PI + 0.5) * 7 + (row & 1) * 0.5), 5) - 0.5) * 0.16;
    p.set(x + i, y - h + j, tone(ramp('#5f77ac #8ba4d2 #b9cfec #e2ecf9 #ffffff'), t, round(x + i), round(y - h + j)));
  }
  // O túnel da porta, com luz dentro.
  const d = x + w * 0.42;
  const s = w * 0.2;
  p.oval(d, y - s * 0.7, s * 1.25, s * 1.35, (dx, dy, far) => (dy > s * 0.7 ? null : far > 0.7 ? tone(ramp('#6f88bc #a3bade #d9e6f6 #ffffff'), 0.8 - dx / s * 0.3, round(d + dx), round(y + dy)) : as(blend(pack('#3a1a1c'), pack('#ffb450'), max(0, 1 - far * 1.35)), GLOW)));
  p.lamps.push({ x: d, y: y - 7, r: 46, power: 0.5, color: [1.14, 0.94, 0.68], kind: 'fire' });
  p.props.push(smoke(x - w * 0.1, y - h, 34, pack('#c8cfe4'), 0.7));
  if (banner) { pole(p, x - w * 0.3, y - h * 0.8, x - w * 0.3, y - h - 26, 2, 2, WOOD, 3); p.props.push(cloth(x - w * 0.3 + 1, y - h - 25, 16, 9, p.theme.accent, 'flag', 0, r() * 6)); }
}
const igloos: Draw = (p, m, r) => {
  const n = max(2, floor(m.wide / 72));
  for (let k = 0; k < n; k++) igloo(p, m.x + (k - (n - 1) / 2) * 74, m.y + 1, k === floor(n / 2) ? 68 : between(r, 46, 56), r, k === floor(n / 2));
};

const market: Draw = (p, m, r) => {
  const n = max(2, floor(m.wide / 52));
  for (let k = 0; k < n; k++) {
    const x = m.x + (k - (n - 1) / 2) * 52;
    const c = [CLOTH, ramp('#24407a #3f6ab0 #7aa8e0 #cfe4fa'), ramp('#6a4a1a #b8862c #ecc050 #fff0b0')][k % 3]!;
    for (const s of [-1, 1]) pole(p, x + s * 19, m.y, x + s * 19, m.y - 34, 3, 3, WOOD, k + s);
    for (let i = -22; i <= 22; i++) for (let j = 0; j < 9 + (abs(i + 40) % 8 < 4 ? 2 : 0); j++) p.set(x + i, m.y - 40 + j + abs(i) * 0.12, floor((i + 40) / 8) % 2 ? tone(c, 0.75 - j / 14, x + i, j) : tone(PALE, 0.9 - j / 16, x + i, j));
    p.rect(x - 20, m.y - 14, 41, 3, WOOD[3]!);
    p.rect(x - 20, m.y - 11, 41, 11, WOOD[1]!);
    for (let i = -18; i < 19; i += 6) p.rect(x + i, m.y - 11, 1, 11, WOOD[0]!);
    // O que se vende: peixes, potes, peles, contas.
    for (let i = 0; i < 6; i++) {
      const a = x - 16 + i * 6;
      if (k % 3 === 0) p.oval(a, m.y - 16, 2.6, 1.4, (dx) => (dx < 0 ? pack('#a8c0d8') : pack('#5a7490')));
      else if (k % 3 === 1) p.oval(a, m.y - 17, 2.2, 2.6, (dx, dy) => (dx + dy < -1 ? pack('#f0a878') : pack('#a8503a')));
      else shard(p, a, m.y - 14, 6, 3, -PI / 2 + between(r, -0.3, 0.3), i % 2 ? LILAC : JADE);
    }
    p.props.push(lantern(x + 14, m.y - 32, 4, p.lamps));
  }
};

const hearth: Draw = (p, m) => {
  for (let k = -4; k <= 4; k++) lump(p, m.x + k * 5, m.y - 2 - (4 - abs(k)) * 0.4, 3.4, 3, p.theme.rock.slice(2), k + 9, 0.08);
  for (const s of [-1, 1]) pole(p, m.x - s * 12, m.y - 2, m.x + s * 5, m.y - 11, 4, 3, WOOD, 5 + s);
  p.props.push(fire(m.x, m.y - 5, 22, p.lamps));
  for (const s of [-1, 1]) { pole(p, m.x + s * 26 - 9, m.y - 4, m.x + s * 26 + 9, m.y - 4, 7, 7, WOOD.slice(0, 4), 7); }
  // A panela de todos.
  for (const s of [-1, 1]) pole(p, m.x + s * 17, m.y, m.x + s * 13, m.y - 38, 2, 2, WOOD, 3);
  pole(p, m.x - 15, m.y - 37, m.x + 15, m.y - 37, 2, 2, WOOD, 4);
};

const throne: Draw = (p, { x, y }) => {
  const c = ramp('#3a4f86 #6a88c0 #a6c4e8 #dfeefb #ffffff');
  // Leque de lâminas de gelo atrás, encosto alto, braços e almofada.
  for (let k = -4; k <= 4; k++) shard(p, x + k * 5, y - 26, 62 - abs(k) * 7, 10, -PI / 2 + k * 0.13, c);
  block(p, x - 15, y - 48, 30, 48, c, 5, 0.05);
  block(p, x - 11, y - 44, 22, 26, RED, 6, 0);
  block(p, x - 19, y - 20, 7, 20, c, 7, 0.05);
  block(p, x + 12, y - 20, 7, 20, c, 8, 0.05);
  block(p, x - 12, y - 16, 24, 5, RED.slice(1), 9, 0);
  p.art(['g...g...g', 'gg.ggg.gg', 'ggggggggg', 'gygygygyg', 'ggggggggg'], x - 4, y - 58, { g: GOLD[2]!, y: GOLD[4]! });
  for (const s of [-1, 1]) {
    column(p, x + s * 44, y, min(84, 92), 12, p.theme.rock.slice(1), 9 + s);
    p.props.push(cloth(x + s * 44 - 7, y - 78, 46, 15, p.theme.accent, 'banner', 0, 2 + s, (u, v) => { const c = ['g...g...g', 'gg.ggg.gg', 'ggggggggg', 'ghghghghg', 'ggggggggg'][v - 14]?.[u - 3]; return c === 'g' ? GOLD[3]! : c === 'h' ? GOLD[4]! : null; }));
    p.props.push(fire(x + s * 28, y - 15, 9, p.lamps));
    pole(p, x + s * 28, y, x + s * 28, y - 13, 2, 2, IRON, 3);
    for (let i = -5; i <= 5; i++) p.set(x + s * 28 + i, y - 14, IRON[3]!);
  }
};

const tower: Draw = (p, { x, y, tall }, r) => {
  const ruined = p.site.plan.region === 'ruins';
  const h = min(tall - 8, 150);
  const w = 34;
  for (let j = 0; j < h; j += 7) for (let i = -w / 2; i < w / 2; i += 9) {
    if (ruined && j > h * 0.55 && chance(floor(i / 9), floor(j / 7), 3) < (j / h - 0.4)) continue;
    block(p, x + i + ((j / 7) & 1 ? 4 : 0) - 2, y - j - 7, 9, 7, p.theme.rock.slice(1), floor(i * 3 + j));
  }
  for (let k = 0; k < 3; k++) { const b = y - 26 - k * 40; if (b < y - h + 12) break; p.oval(x, b, 4, 7, as(ruined ? pack('#1a1018') : pack('#ffc868'), GLOW)); if (!ruined) p.lamps.push({ x, y: b, r: 40, power: 0.4, color: [1.12, 0.94, 0.7], kind: 'fire' }); }
  if (!ruined) for (let i = -w / 2 - 2; i <= w / 2 + 4; i += 7) block(p, x + i - 2, y - h - 6, 5, 7, p.theme.rock.slice(1), i + 40);
  p.props.push(cloth(x + 2, y - h - 24 + (ruined ? 26 : 0), 20, 11, p.theme.accent, 'flag', ruined ? 0.5 : 0, r() * 7));
  pole(p, x + 1, y - h + (ruined ? 24 : 0), x + 1, y - h - 26 + (ruined ? 26 : 0), 2, 2, WOOD, 3);
};

/** Poste de carrancas: a de cima é de quem manda ali. */
const totem: Draw = (p, { x, y }) => {
  const c = WOOD.slice(0, 5);
  const face = (base: number, w: number, look: number) => {
    block(p, x - w / 2, base - 18, w, 18, c, look, 0.02);
    const white = look === 1 ? SNOW[3]! : look === 2 ? pack('#ffd060') : pack('#f07a40');
    for (const s of [-1, 1]) { p.rect(x + s * 4 - 1.5, base - 13, 3, 3, white); p.set(x + s * 4, base - 12, pack('#140f16')); p.line([[x + s * 7, base - 16 + (look === 2 ? 2 : 0)], [x + s * 2, base - 15 + (look === 3 ? 2 : 0)]], c[0]!); }
    if (look === 2) p.poly([{ x: x - 3, y: base - 9 }, { x: x + 3, y: base - 9 }, { x, y: base - 4 }], GOLD[2]!);
    else for (let i = -5; i <= 5; i++) { p.set(x + i, base - 6, c[0]!); if (i % 2) p.set(x + i, base - 5, SNOW[3]!); }
  };
  face(y, 20, 1);
  face(y - 18, 18, 3);
  face(y - 36, 19, 2);
  for (const s of [-1, 1]) curve(p, [[x + s * 8, y - 48], [x + s * 19, y - 54], [x + s * 28, y - 50]], 6, 2, RED, 4 + s);
  for (const s of [-1, 1]) p.poly([{ x: x + s * 9, y: y - 53 }, { x: x + s * 3, y: y - 54 }, { x: x + s * 8, y: y - 62 }], c[2]!);
  p.rect(x - 9, y - 56, 18, 2, p.theme.cover.colors[3]!);
};

const torii: Draw = (p, { x, y }) => {
  const before = p.px.slice();
  for (const s of [-1, 1]) { pole(p, x + s * 30, y, x + s * 26, y - 74, 7, 6, RED, 3 + s, 0.12); block(p, x + s * 30 - 6, y - 6, 12, 6, p.theme.rock.slice(1), 5); }
  pole(p, x - 36, y - 58, x + 36, y - 58, 5, 5, RED, 7, 0.12);
  curve(p, [[x - 48, y - 80], [x - 24, y - 75], [x + 24, y - 75], [x + 48, y - 80]], 8, 8, RED, 8);
  p.rect(x - 4, y - 72, 8, 13, GOLD[1]!);
  p.rect(x - 3, y - 71, 6, 11, pack('#241420'));
  dust(p, x - 52, x + 52, y - 92, y - 40, before);
  // A corda grossa, com papéis.
  for (let i = -26; i <= 26; i++) { const v = y - 50 + (1 - (i / 26) ** 2) * 8; p.rect(x + i, v, 1, 3, PALE[(i & 3) < 2 ? 3 : 2]!); if (abs(i) % 13 === 6) for (let k = 0; k < 9; k++) p.rect(x + i + (floor(k / 3) & 1), v + 3 + k, 3, 1, SNOW[3]!); }
};

/** Os gigantes: na mata, um de pedra que dorme; nas ruínas, um guerreiro caído; no cemitério, só os ossos. */
const giant: Draw = (p, m, r) => {
  const { x, y } = m;
  const { region } = p.site.plan;
  if (region === 'bones') {
    for (let k = 0; k < 8; k++) curve(p, arch(x - 64 + k * 19, y + 6, 26, 78 - abs(k - 3) * 6, -PI * 0.97, -PI * 0.36, 9), 9 - abs(k - 3) * 0.6, 2, BONE, k);
    curve(p, [[x - 92, y - 66], [x - 40, y - 82], [x + 30, y - 80], [x + 84, y - 52]], 9, 6, BONE, 3);
    skull(p, x + 104, y - 22, 26, BONE);
    return;
  }
  const c = p.theme.rock.slice(1);
  if (region === 'forest') {
    // Sentado, de braços caídos, com o bosque crescendo por cima.
    lump(p, x, y - 40, 46, 46, c, 3, 0.12);
    lump(p, x + 4, y - 98, 24, 21, c, 5, 0.1);
    for (const s of [-1, 1]) { curve(p, [[x + s * 40, y - 66], [x + s * 60, y - 34], [x + s * 52, y - 4]], 24, 18, c, 7 + s); curve(p, [[x + s * 20, y - 12], [x + s * 48, y - 24], [x + s * 70, y - 3]], 26, 18, c, 9 + s); }
    for (const s of [-1, 1]) p.rect(x + 4 + s * 9 - 3, y - 99, 7, 2, pack('#0c100c'));
    for (let k = 0; k < 7; k++) leaves(p, x + between(r, -44, 44), y - between(r, 62, 82) - (abs(k - 3) < 2 ? 30 : 0), between(r, 11, 20), between(r, 5, 9), p.theme.cover.colors, k, 6);
    for (let k = 0; k < 3; k++) mushroom(p, x - 30 + k * 26, y - 70 + k * 4, 7, ramp('#6a1f28 #b83a34 #ee7a4a #ffd8a0'), PALE);
    return;
  }
  // Caído de lado, crivado de lanças.
  curve(p, [[x - 92, y - 8], [x - 52, y - 20], [x - 26, y - 22]], 20, 28, c, 3);
  lump(p, x + 6, y - 28, 42, 30, c, 4, 0.1);
  curve(p, [[x + 26, y - 44], [x + 52, y - 26], [x + 88, y - 6]], 22, 14, c, 5);
  lump(p, x + 66, y - 26, 21, 20, c, 6, 0.1);
  for (const s of [0, 9]) p.rect(x + 66 + s, y - 30, 5, 3, as(pack('#7a2a24'), GLOW));
  block(p, x + 50, y - 48, 34, 9, IRON, 5, 0.3);
  for (let k = 0; k < 8; k++) { const a = -PI / 2 + between(r, -0.7, 0.7); const [bx, by] = [x - 28 + k * 11, y - 44 + abs(k - 3) * 3]; pole(p, bx, by, bx + cos(a) * 30, by + sin(a) * 30, 2, 2, WOOD.slice(1), k); if (k % 3 === 0) p.props.push(cloth(bx + cos(a) * 26, by + sin(a) * 26, 12, 7, p.theme.accent, 'flag', 0.6, k)); }
};

const ribcage: Draw = (p, { x, y, wide, tall }) => {
  const n = floor(wide / 20);
  const h = min(96, tall - 8);
  for (let k = 0; k < n; k++) { const u = k / (n - 1) - 0.5; curve(p, arch(x + u * wide * 0.8, y + 4, 24, h * (1 - abs(u) * 0.5), -PI * 0.98, -PI * 0.38, 9), 8, 2, BONE, k); }
  curve(p, [[x - wide * 0.42, y - h * 0.55], [x, y - h * 0.98], [x + wide * 0.42, y - h * 0.5]], 7, 5, BONE, 5);
};

const gate: Draw = (p, { x, y }) => {
  const c = p.theme.rock.slice(1);
  const h = 66;
  for (let j = 0; j < h; j++) for (let i = -21; i <= 21; i++) {
    const v = j < 21 ? sqrt(1 - ((21 - j) / 21.5) ** 2) * 21 : 21;
    if (abs(i) > v) continue;
    const bar = (i + 21) % 7 < 2 || j % 11 < 2;
    p.set(x + i, y - h + j, j < h - 26 ? (bar ? IRON[(i + 21) % 7 === 0 ? 3 : 2]! : pack('#0b0912')) : pack('#0b0912'));
  }
  for (let k = 0; k < 6; k++) p.poly([{ x: x - 21 + k * 7, y: y - 27 }, { x: x - 18 + k * 7, y: y - 27 }, { x: x - 20 + k * 7, y: y - 21 }], IRON[3]!);
  for (let k = 0; k <= 10; k++) { const a = PI + (k / 10) * PI; block(p, x + cos(a) * 25 - 4, y - h + 21 + sin(a) * 25 - 4, 9, 9, c, k + 3); }
  for (const s of [-1, 1]) { for (let j = 0; j < 6; j++) block(p, x + s * 25 - 5, y - 8 - j * 8, 10, 8, c, j * 3 + s + 9); p.props.push(fire(x + s * 38, y - 36, 7, p.lamps)); pole(p, x + s * 32, y - 30, x + s * 38, y - 35, 2, 3, IRON, 3); }
};

const shrine: Draw = (p, { x, y }, r) => {
  const before = p.px.slice();
  block(p, x - 24, y - 6, 48, 6, p.theme.rock.slice(1), 3);
  block(p, x - 18, y - 11, 36, 5, p.theme.rock.slice(1), 4);
  for (const s of [-1, 1]) pole(p, x + s * 14, y - 11, x + s * 14, y - 38, 3, 3, RED, 5 + s, 0.1);
  curve(p, [[x - 28, y - 36], [x - 12, y - 43], [x + 12, y - 43], [x + 28, y - 36]], 6, 6, ramp('#1f2a3c #33465c #54708a #86a8bc'), 6);
  p.rect(x - 3, y - 49, 6, 4, GOLD[2]!);
  dust(p, x - 30, x + 30, y - 52, y - 20, before);
  // Uma chama de pedra no meio, e o que deixaram para ela.
  p.oval(x, y - 19, 5, 7, (dx, dy, far) => as(tone(GOLD, 0.95 - far * 0.6 - dx * 0.03, round(x + dx), round(dy)), GLOW));
  p.lamps.push({ x, y: y - 20, r: 62, power: 0.55, color: [1.12, 0.96, 0.72], kind: 'pulse' });
  for (let k = 0; k < 6; k++) { const a = x - 21 + k * 8; if (k % 2) { p.rect(a, y - 9, 2, 3, PALE[4]!); p.set(a, y - 10, as(pack('#ffc24a'), GLOW)); } else lump(p, a, y - 8, 2.4, 2, k ? BONE : ICE, k, 0.05); }
  void r;
};

const arena: Draw = (p, m, r) => {
  const { x, y, wide } = m;
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const a = x + s * (wide / 2 - k * 11); curve(p, [[a, y + 2], [a - s * 3, y - 16], [a - s * (12 + k), y - 32 + k * 4]], 6, 1, BONE, k); }
  for (let k = 0; k < wide / 26; k++) { const a = x + between(r, -0.42, 0.42) * wide; const kind = r(); if (kind < 0.4) bone(p, a, y - 2, a + 9, y - 3, 2, BONE, k); else if (kind < 0.6) skull(p, a, y - 4, 4.6, BONE, r() < 0.5); else for (let q = 0; q < 3; q++) p.line([[a + q * 4, y + 1], [a + q * 4 + 6, y + 6]], p.theme.rock[0]!); }
  for (const s of [-1, 1]) { pole(p, x + s * wide * 0.4, y, x + s * wide * 0.4, y - 50, 4, 3, WOOD, 4); p.props.push(cloth(x + s * wide * 0.4 - 6, y - 48, 26, 12, p.theme.accent, 'banner', 0.5, s + 3)); }
};

const nest: Draw = (p, { x, y, wide }, r) => {
  const w = min(wide, 70) / 2;
  const { region } = p.site.plan;
  const c = region === 'crystal' || region === 'crater' ? ramp('#2a2444 #4a3f74 #7c6cac #c0b0e8') : region === 'volcano' || region === 'bones' ? BONE.slice(0, 4) : region === 'reef' ? ramp('#5a2f3a #94504c #cc8a68 #f0c896') : WOOD.slice(0, 4);
  for (let layer = 0; layer < 3; layer++) {
    if (layer === 1) for (let k = -1; k <= 1; k++) p.oval(x + k * 11, y - 11 - (k ? 0 : 2), 5.4, 7, (dx, dy, far) => tone(region === 'crystal' ? LILAC : region === 'crater' ? JADE : region === 'volcano' ? ramp('#8a3220 #d86a34 #ffc070 #fff0c8') : PALE.slice(1), 0.86 - far * 0.3 - dx * 0.05 - dy * 0.04 - (chance(round(dx) >> 1, round(dy) >> 1, k + 5) > 0.8 ? 0.3 : 0), round(x + dx), round(dy)));
    for (let k = 0; k < w * 1.5; k++) {
      const u = between(r, -1, 1);
      const [a, b] = [x + u * w, y - 1 - r() * (6 + layer * 2) * (0.5 + abs(u) * 0.9) + (layer === 2 ? 2 : 0)];
      const t = between(r, -0.35, 0.35) - u * 0.4;
      pole(p, a - 7 * cos(t), b - 7 * sin(t), a + 7 * cos(t), b + 7 * sin(t), 2, 1.4, c, k);
    }
  }
};

const bigTree: Draw = (p, { x, y }, r) => {
  const trunk = p.site.trunks.reduce<{ x: number; y1: number; r: number } | null>((a, t) => (!a || t.r > a.r ? t : a), null);
  const [cx, cy] = trunk ? [trunk.x, trunk.y1] : [x, y];
  // Uma casa no oco da maior árvore: porta, janelas acesas e uma varanda.
  p.oval(cx - 2, cy - 14, 8, 13, (dx, dy, far) => (far > 0.8 ? WOOD[4]! : far > 0.66 ? WOOD[0]! : dx > 3 && abs(dy) < 1 ? GOLD[3]! : tone(WOOD.slice(1), 0.6 - dx * 0.03 - (round(dx + 20) % 4 === 0 ? 0.3 : 0), round(dx), round(dy))));
  for (const [i, j] of [[-6, -52], [6, -84], [-3, -120]] as const) { p.oval(cx + i, cy + j, 4.4, 5, (dx, dy, far) => (far > 0.72 ? WOOD[1]! : abs(dx) < 0.6 || abs(dy) < 0.6 ? WOOD[2]! : as(pack('#ffcf6a'), GLOW))); p.lamps.push({ x: cx + i, y: cy + j, r: 50, power: 0.42, color: [1.12, 0.96, 0.7], kind: 'fire' }); }
  p.props.push(lantern(cx + 20, cy - 40, 12, p.lamps));
  pole(p, cx + 6, cy - 42, cx + 24, cy - 40, 3, 2, WOOD, 3);
  for (let k = 0; k < 6; k++) mushroom(p, cx + between(r, -34, 34), cy, between(r, 4, 8), ramp('#6a1f28 #b83a34 #ee7a4a #ffd8a0'), PALE);
};

const bamboo: Draw = (p, { x, y, wide, tall }, r) => {
  const c = ramp('#24452c #3f7036 #74a43c #c4dc6a');
  for (let k = 0; k < wide / 5; k++) {
    const a = x + between(r, -0.5, 0.5) * wide;
    const h = min(tall + 60, between(r, 70, 150));
    const lean = between(r, -0.06, 0.06);
    const w = 2 + floor(r() * 3);
    for (let v = 0; v < h; v++) { const knot = v % 15 === 0; for (let i = 0; i < w; i++) p.set(a + i + lean * v + (v / h) ** 3 * lean * 90, y - v, knot ? c[0]! : c[i === 0 ? 3 : i === w - 1 ? 1 : 2]!); }
    for (let q = 0; q < 5; q++) { const v = between(r, h * 0.45, h); const s = r() < 0.5 ? -1 : 1; for (let i = 0; i < 8; i++) { p.set(a + lean * v + s * i, y - v + i * 0.6, c[i < 5 ? 2 : 1]!); if (i > 1 && i < 6) p.set(a + lean * v + s * i, y - v + i * 0.6 + 1, c[1]!); } }
  }
};

/** Guerreiros pinguins de pedra, de lança em pé. */
const statues: Draw = (p, { x, y, wide }, r) => {
  const n = max(2, floor(wide / 40));
  const c = p.theme.rock.slice(1);
  for (let k = 0; k < n; k++) {
    const a = x + (k - (n - 1) / 2) * 38;
    const broken = p.site.plan.region === 'ruins' && r() < 0.5;
    block(p, a - 12, y - 9, 24, 9, c, k);
    lump(p, a, y - 24, 10, 15, c, k + 3, 0.05);
    if (!broken) { lump(p, a, y - 41, 8, 7.4, c, k + 5, 0.05); p.poly([{ x: a + 6, y: y - 42 }, { x: a + 13, y: y - 39 }, { x: a + 6, y: y - 37 }], c[2]!); p.rect(a + 2, y - 44, 3, 3, c[0]!); }
    lump(p, a, y - 34, 10, 3, c.slice(1), 8, 0.05);
    pole(p, a + 13, y - 9, a + 13, y - (broken ? 32 : 58), 2, 2, c, 6);
    if (!broken) shard(p, a + 13, y - 57, 10, 6, -PI / 2, c);
    else for (let q = 0; q < 3; q++) lump(p, a + 18 + q * 5, y - 2, 3, 2.4, c, q, 0.1);
  }
};

const spears: Draw = (p, { x, y, wide }, r) => {
  for (let k = 0; k < wide / 7; k++) {
    const a = x + between(r, -0.5, 0.5) * wide;
    const t = -PI / 2 + between(r, -0.55, 0.55);
    const long = between(r, 18, 34);
    pole(p, a, y + 2, a + cos(t) * long, y + sin(t) * long, 2, 2, WOOD.slice(1), k);
    if (r() < 0.24) p.props.push(cloth(a + cos(t) * long, y + sin(t) * long, 13, 7, r() < 0.5 ? p.theme.accent : ramp('#24304a #3a4f78 #6a88b0'), 'flag', 0.6, k));
    else if (r() < 0.5) shard(p, a + cos(t) * long, y + sin(t) * long, 6, 4, t, IRON);
  }
  for (let k = 0; k < 4; k++) { const a = x + between(r, -0.45, 0.45) * wide; p.oval(a, y - 5, 6, 6, (dx, dy, far) => (dy > 5 ? null : far > 0.78 ? IRON[3]! : far < 0.3 ? GOLD[2]! : tone(RED, 0.8 - far * 0.4 - dx * 0.04, round(a + dx), round(dy)))); }
};

const graves: Draw = (p, { x, y, wide }, r) => {
  const n = max(2, floor(wide / 26));
  for (let k = 0; k < n; k++) {
    const a = x + (k - (n - 1) / 2) * 26 + between(r, -4, 4);
    const kind = r();
    if (kind < 0.5) { const h = between(r, 15, 22); for (let j = 0; j < h; j++) { const w = j < 6 ? sqrt(1 - ((6 - j) / 6.5) ** 2) * 7 : 7; for (let i = -round(w); i <= w; i++) p.set(a + i + (h - j) * 0.08 * (k % 2 ? 1 : -1), y - h + j, tone(p.theme.rock.slice(1), 0.74 - (i / 7) * 0.3 - (j > 7 && j < 13 && abs(i) < 4 && j % 3 === 0 ? 0.4 : 0), round(a + i), j)); } }
    else { pole(p, a, y, a + 2, y - 26, 2, 2, WOOD, k); for (let q = 0; q < 5; q++) lump(p, a - 6 + q * 3, y - 2, 3, 2.6, p.theme.rock.slice(1), q, 0.1); }
    // O cachecol de quem ficou.
    if (r() < 0.6) { const c = [CLOTH, ramp('#24407a #3f6ab0 #7aa8e0'), ramp('#2a5a3a #4a9a50 #a0e070')][floor(r() * 3)]!; p.rect(a - 4, y - 14, 9, 3, c[1]!); p.rect(a - 4, y - 14, 9, 1, c[2]!); for (let v = 0; v < 6; v++) p.set(a + 4 + (v >> 2), y - 11 + v, c[1]!); }
  }
};

/** Parede pintada: o fogo que desceu, os pinguins em volta e a fera do alto. */
const mural: Draw = (p, { x, y, wide, tall }) => {
  const [w, h] = [min(150, max(90, wide * 1.4)), min(62, tall - 24)];
  const [ox, oy] = [x - w / 2, y - 16 - h];
  const [red, sand, ink, gold] = [pack('#b8503a'), pack('#e0b478'), pack('#2a1c26'), pack('#f0c050')];
  for (let j = -3; j < h + 3; j++) for (let i = -3; i < w + 3; i++) { const rim = i < 0 || j < 0 || i >= w || j >= h; if (!rim && noise((ox + i) / 11, j / 9, 5) > 0.76) continue; if (rim) p.set(ox + i, oy + j, tone(p.theme.rock.slice(1), 0.8 - (j > 0 ? 0.4 : 0), i, j)); else p.set(ox + i, oy + j, blend(p.get(ox + i, oy + j) || sand, sand, 0.34 + dither(i, j) * 0.1)); }
  const dot = (a: number, b: number, c: number) => { if (a >= 0 && b >= 0 && a < w && b < h && chance(round(a), round(b), 9) > 0.13) p.set(ox + a, oy + b, c); };
  const bird = (a: number, b: number, s: number, c: number) => { for (let v = 0; v < 9 * s; v++) for (let u = -3 * s; u <= 3 * s; u++) if ((u / (3 * s)) ** 2 + ((v - 4.5 * s) / (4.8 * s)) ** 2 < 1) dot(a + u, b - v, c); for (let v = 0; v < 13 * s; v++) dot(a + 5 * s, b - v, c); };
  for (let k = 0; k < 4; k++) { bird(w * 0.1 + k * 12, h - 5, 1, ink); bird(w * 0.62 + k * 12, h - 5, 1, k === 3 ? red : ink); }
  for (let v = 0; v < 22; v++) for (let u = -8; u <= 8; u++) if (abs(u) < (v < 14 ? v * 0.55 : (22 - v) * 0.95)) dot(w * 0.47 + u, h - 28 + v, abs(u) < 3 && v > 9 ? gold : red);
  for (let u = -44; u <= 44; u++) for (let v = 0; v < 7 - abs(u) * 0.13; v++) dot(w * 0.5 + u, 8 + abs(u) * 0.24 - v + sin(u * 0.3) * 1.4, ink);
  for (const s of [-1, 1]) for (let q = 0; q < 2; q++) dot(w * 0.5 + s * 4 + q, 7, gold);
};

const geyser: Draw = (p, { x, y }) => {
  for (let k = 0; k < 3; k++) { const a = x + (k - 1) * 26; boulder(p, a, y, 24 - k * 3, 9, p.theme.rock, k); p.oval(a, y - 8, 5, 1.6, pack('#120a10'));
    const every = 6 + k * 1.7;
    p.lamps.push({ x: a, y: y - 8, r: 34, power: 0.3, color: [1.14, 0.8, 0.6], kind: 'pulse' });
    p.props.push({ x: a - 14, y: y - 96, w: 28, h: 96, draw(put, time) {
      const t = (time + k * 2.6) % every;
      const force = t < 1.7 ? sin((t / 1.7) * PI) : 0;
      const n = force > 0 ? 46 : 5;
      for (let q = 0; q < n; q++) { const life = (time * (force ? 1.7 : 0.4) + chance(q, k)) % 1; const h = life * (force ? 88 * force : 18); const s = (chance(q, k + 3) - 0.5) * (3 + life * 16); const size = force ? 1 + life * 2 : 1; for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) put(round(a + s + i), round(y - 9 - h + j), life < 0.3 ? 0xffffffff : 0xffe0d4d8); }
    } }); }
};

const idol: Draw = (p, { x, y }) => {
  const c = p.theme.rock.slice(1);
  const eye = p.site.plan.region === 'reef' ? pack('#7ff0e0') : p.site.plan.region === 'bones' ? pack('#90ffc8') : pack('#d0f060');
  for (let j = 0; j < 64; j++) for (let i = -21; i <= 21; i++) {
    const w = 21 - max(0, 12 - j) ** 1.3 * 0.42 - max(0, j - 50) * 0.3;
    if (abs(i) > w) continue;
    let t = 0.6 - (i / w) * 0.3 + (noise((x + i) / 6, j / 6, 5) - 0.5) * 0.3;
    if (j > 16 && j < 21) t += abs(i) > 2 ? 0.26 : 0;
    if (j >= 21 && j < 28 && abs(abs(i) - 9) < 5) t = 0.05;
    if (abs(i) < 5 && j > 20 && j < 42) t += i < 0 ? 0.26 : -0.2;
    if (j > 46 && j < 51 && abs(i) < 13) t = 0.06;
    p.set(x + i, y - 64 + j, tone(c, t, round(x + i), j));
  }
  for (const s of [-1, 1]) p.rect(x + s * 9 - 2, y - 41, 4, 2, as(eye, GLOW));
  p.lamps.push({ x, y: y - 40, r: 64, power: 0.42, color: tint(eye), kind: 'pulse' });
  leaves(p, x - 8, y - 63, 15, 5, p.theme.cover.kind === 'moss' ? p.theme.cover.colors : FROND, 5, 6);
};

const camp: Draw = (p, { x, y }, r) => {
  const c = r() < 0.5 ? ramp('#5a3a2a #94603c #c89058 #ecc890') : ramp('#24344c #3f5a78 #6a8cac #b0cce0');
  for (let j = 0; j < 30; j++) for (let i = -j * 0.72; i <= j * 0.72; i++) { const gap = i > 1 && i < j * 0.4; p.set(x - 16 + i, y - 30 + j, gap ? pack('#120d14') : tone(c, 0.74 - (i / 24) * 0.42 - (round(i - j * 0.3 + 60) % 11 === 0 ? 0.3 : 0), round(x + i), j)); }
  for (const s of [-1, 1]) p.line([[x - 16, y - 32], [x - 16 + s * 4, y - 37]], WOOD[3]!);
  p.props.push(fire(x + 24, y - 1, 9, p.lamps));
  for (let k = -2; k <= 2; k++) lump(p, x + 24 + k * 4, y - 1, 2.4, 2, p.theme.rock.slice(1), k + 5, 0.1);
  p.oval(x + 24, y - 20, 5, 4, (dx, dy) => (dy < -2 ? IRON[3]! : dx < 0 ? IRON[2]! : IRON[1]!));
  p.line([[x + 14, y], [x + 24, y - 30], [x + 34, y]], WOOD[2]!);
  p.line([[x + 24, y - 30], [x + 24, y - 23]], IRON[2]!);
  pole(p, x + 40, y - 3, x + 58, y - 3, 6, 6, RED, 3, 0.1);
};

const web: Draw = (p, { x, y, tall }) => {
  const [cx, cy, R] = [x, y - min(70, tall * 0.55), min(78, tall * 0.6)];
  const c = ramp('#5a5480 #9a94c0 #dcd8f4');
  const spokes = 11;
  const reach = (k: number) => { const a = (k / spokes) * PI * 2 + 0.2; let d = 10; while (d < R * 1.6 && !p.solid(cx + cos(a) * d, cy + sin(a) * d)) d++; return [a, d] as const; };
  const ends = Array.from({ length: spokes }, (_, k) => reach(k));
  ends.forEach(([a, d], k) => {
    p.line([[cx, cy], [cx + cos(a) * d, cy + sin(a) * d]], c[1]!);
    const [b, e] = ends[(k + 1) % spokes]!;
    for (let q = 1; q < 9; q++) { const [u, v] = [min(d, R) * (q / 8) ** 1.1, min(e, R) * (q / 8) ** 1.1]; const [x0, y0, x1, y1] = [cx + cos(a) * u, cy + sin(a) * u, cx + cos(b) * v, cy + sin(b) * v]; const [mx, my] = [(x0 + x1) / 2 + (cx - (x0 + x1) / 2) * 0.14, (y0 + y1) / 2 + (cy - (y0 + y1) / 2) * 0.14]; p.line([[x0, y0], [mx, my], [x1, y1]], c[q % 3 ? 0 : 1]!); if (chance(k, q) > 0.8) p.set(mx, my, c[2]!); }
  });
  for (let k = 0; k < 4; k++) { const a = x - 40 + k * 26; const top = y - 14 - chance(k, 3) * 10; p.line([[a, top - 24], [a, top]], c[0]!); lump(p, a, top + 5, 4, 8, ramp('#6a6488 #a8a2c4 #e4e0f4'), k, 0.1); }
};

const heart = (p: Painter, x: number, y: number, size: number, c: Ramp, r: Dice) => {
  cluster(p, x, y + 2, size, c, r, true);
  shard(p, x, y + 2, size * 1.25, size * 0.36, -PI / 2, c, true);
  halo(p, x, y - size * 0.5, round(size * 1.3), c[1]!, 0.55);
  p.lamps.push({ x, y: y - size * 0.6, r: size * 3.6, power: 0.85, color: tint(c[2]!), kind: 'pulse' });
};
const crystalHeart: Draw = (p, { x, y, tall }, r) => heart(p, x, y, min(66, tall * 0.62), p.site.plan.region === 'crater' ? JADE : LILAC, r);

const meteor: Draw = (p, { x, y }, r) => {
  const c = ramp('#0f0c1c #1f1a34 #362e54 #57497c #8a78b0');
  lump(p, x, y - 26, 58, 40, c, 9, 0.2);
  // Veios acesos por onde ela rachou.
  for (let k = 0; k < 9; k++) { let [a, b, t] = [x + between(r, -34, 34), y - between(r, 14, 48), between(r, 0, 6.3)]; for (let q = 0; q < 26; q++) { t += between(r, -0.5, 0.5); a += cos(t); b += sin(t) * 0.8; if (((a - x) / 54) ** 2 + ((b - y + 26) / 36) ** 2 < 1) { p.set(a, b, glow(JADE)[q % 5 ? 2 : 3]!); p.set(a, b + 1, glow(JADE)[1]!); } } }
  for (const s of [-1, 1]) cluster(p, x + s * 52, y + 3, 26, JADE, r, true);
  halo(p, x, y - 24, 80, JADE[1]!, 0.3);
  p.lamps.push({ x, y: y - 24, r: 190, power: 0.8, color: tint(JADE[2]!), kind: 'pulse' });
};

const bridge: Draw = (p, { x, y, wide }) => {
  const w = min(90, wide);
  for (const s of [-1, 1]) { pole(p, x + s * w / 2, y, x + s * w / 2, y - 20, 4, 3, WOOD, 3 + s); p.rect(x + s * w / 2 - 2, y - 21, 4, 1, SNOW[3]!); }
  for (let i = -w / 2; i <= w / 2; i++) { const v = y - 18 + (1 - (i / (w / 2)) ** 2) * 9; p.set(x + i, v, PALE[2]!); if (round(i) % 11 === 0) p.line([[x + i, v], [x + i, y]], PALE[1]!); }
};

const lighthouse: Draw = (p, { x, y }) => {
  const h = 112;
  for (let j = 0; j < h; j++) { const w = 13 + (j / h) * 7; const red = floor(j / 19) % 2 === 1; for (let i = -round(w); i <= w; i++) p.set(x + i, y - h + j, tone(red ? RED : ramp('#5a6288 #8f9ab8 #c8d0e0 #f2f2f0'), 0.82 - ((i + w) / (2 * w)) * 0.66 + (noise((x + i) / 5, j / 5, 3) - 0.5) * 0.14, round(x + i), j)); }
  p.rect(x - 18, y - h - 3, 37, 4, IRON[2]!);
  p.rect(x - 9, y - h - 19, 19, 16, as(pack('#ffe79a'), GLOW));
  for (const i of [-10, -4, 4, 9]) p.rect(x + i, y - h - 20, 1, 17, IRON[1]!);
  p.poly([{ x: x - 14, y: y - h - 19 }, { x: x + 14, y: y - h - 19 }, { x, y: y - h - 32 }], (a, b) => tone(RED, 0.7 - (a - x) / 40, a, b));
  p.oval(x + 1, y - 11, 6, 11, (dx, dy, far) => (far > 0.74 ? WOOD[3]! : pack('#170f18') + (dx + dy) * 0));
  p.lamps.push({ x, y: y - h - 11, r: 150, power: 0.7, color: [1.12, 1.02, 0.78], kind: 'pulse' });
  p.props.push({ x: x - 230, y: y - h - 60, w: 460, h: 110, draw(put, time) {
    const a = sin(time * 0.35) * 0.3 + (cos(time * 0.35) > 0 ? 0 : PI);
    for (let d = 14; d < 220; d++) for (let o = -d * 0.09; o <= d * 0.09; o++) { const [px, py] = [round(x + cos(a) * d - sin(a) * o), round(y - h - 11 + sin(a) * d + cos(a) * o)]; if (dither(px, py) > 0.52 + d / 330) put(px, py, 0xfd9fe9ff); }
  } });
};

/** O sino dos antigos: quem o toca acorda o vale inteiro. */
const clock: Draw = (p, { x, y }) => {
  const before = p.px.slice();
  for (const s of [-1, 1]) curve(p, [[x + s * 34, y], [x + s * 27, y - 40], [x + s * 20, y - 78]], 9, 6, p.theme.rock.slice(1), 5 + s);
  pole(p, x - 32, y - 76, x + 32, y - 76, 8, 8, p.theme.rock.slice(1), 8);
  dust(p, x - 40, x + 40, y - 86, y, before);
  p.rect(x - 1, y - 72, 3, 8, IRON[2]!);
  for (let j = 0; j < 36; j++) { const w = j < 6 ? 5 + j * 1.4 : 13 + ((j - 6) / 30) ** 2.4 * 8; for (let i = -round(w); i <= w; i++) p.set(x + i, y - 65 + j, tone(ramp('#2a2420 #5c4a2c #94773a #cda654 #f6e29a'), 0.78 - ((i + w) / (2 * w)) * 0.7 + (j === 8 || j === 28 || j === 30 ? 0.2 : 0) + (noise((x + i) / 4, j / 5, 6) - 0.5) * 0.3, round(x + i), j)); }
  p.oval(x, y - 28, 3, 3.4, IRON[1]!);
};

const lake: Draw = (p, { x, y, wide }, r) => {
  const w = wide / 2;
  for (let i = -w; i <= w; i++) { const deep = sqrt(max(0, 1 - (i / w) ** 2)) * 9; for (let v = 0; v < deep; v++) p.set(x + i, y + v, tone(ramp('#2a4f80 #4a7cae #86b4d8 #c8e6f4 #ffffff'), v < 1 ? 0.95 : 0.72 - v / 13 + (round(i + v * 2) % 23 < 2 ? 0.24 : 0) + (noise((x + i) / 9, v / 2, 5) - 0.5) * 0.3, round(x + i), y + v)); }
  for (let k = 0; k < 5; k++) { let [a, b] = [x + between(r, -0.8, 0.8) * w, y + 1]; for (let q = 0; q < 14; q++) { p.set(a, b, ICE[4]!); a += between(r, -1.4, 1.4); b += r() < 0.4 ? 1 : 0; } }
  blades(p, x - w - 3, y, 6, 14, WOOD.slice(2), 5);
  blades(p, x + w + 3, y, 6, 12, WOOD.slice(2), 6);
};

const MARKS: Record<Landmark, Draw> = { wreck, igloos, market, throne, hearth, tower, totem, torii, giant, ribcage, gate, shrine, arena, nest, bigTree, bamboo, statues, spears, graves, mural, forge, geyser, idol, camp, web, crystalHeart, meteor, bridge, lighthouse, clock, lake };

export function landmark(p: Painter, mark: Landmark, place: Place) {
  MARKS[mark](p, place, p.random);
}
