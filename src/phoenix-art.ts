import { key, part, put, stack, uOf, vOf, type Cap, type Cells } from './cells';
import { hash, lerp, noise } from './flame';
import type { Plot } from './penguin';

/**
 * Desenho da fênix, nas duas formas: a imperial, vermelha e dourada, e a renascida, de quatro asas e coroa de sol, em chamas.
 * As medidas são da ave parada de frente para `u`; `Rig` as encolhe, inclina e bate as asas antes de pintar.
 */
type P = readonly [u: number, v: number];
type Knot = readonly [u: number, v: number, r: number];
type Tones = readonly string[];

export type Form = 'royal' | 'fire';
export interface PhoenixPose {
  /** Giro do corpo em volta do peito: negativo aponta a cabeça para baixo. */
  tilt: number;
  /** Quanto cada asa gira no ombro: a de perto abaixa com o positivo, a de longe com o negativo. */
  near: number;
  far: number;
  /** Atraso das penas em relação ao braço. */
  lag: number;
}

export const FIRE = ['#7a1420', '#d8341c', '#ff7a1c', '#ffc53a', '#fff3b0'] as const;
export const ROYAL = ['#6a1230', '#d8382e', '#f4633a', '#ffd35a', '#fff2ae'] as const;

/** Tamanho em relação às medidas do desenho. */
const SIZE = 0.76;
/** Meio do peito nas medidas, e a linha dele na grade: sobra espaço embaixo para a cauda. */
const CHEST = 62;
export const PIVOT = 90;
const HEAD: P = [22, 88];

/** Do meio do peito ao meio da cabeça, já inclinada. */
export function phoenixHead(tilt: number): P {
  const [u, v] = [HEAD[0] * SIZE, (HEAD[1] - CHEST) * SIZE];
  return [u * Math.cos(tilt) - v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt)];
}

function curve(knots: readonly Knot[], steps = 5): Knot[] {
  const out: Knot[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [knots[Math.max(0, i - 1)]!, knots[i]!, knots[i + 1]!, knots[Math.min(knots.length - 1, i + 2)]!];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const mid = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([mid(0), mid(1), Math.max(0.5, mid(2))]);
    }
  }
  return [...out, knots[knots.length - 1]!];
}

/** Pena em (x, y), que se curva por `bend`; `blade` é em lâmina. */
function feather(cells: Cells, [x, y]: P, angle: number, long: number, wide: number, tones: Tones, tip: string | null, bend = 0, blade = false) {
  let [px, py] = [x, y];
  for (let k = 0; k <= long; k += 0.5) {
    const t = k / long;
    const a = angle + bend * t;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const half = blade ? wide * (t < 0.3 ? 0.6 + t * 1.3 : (1 - t) / 0.7) : wide * Math.sin(Math.min(1, t * 1.6 + 0.35) * Math.PI * 0.5) * (t > 0.75 ? Math.sqrt((1 - t) / 0.25) : 1);
    for (let o = -half; o <= half; o += 0.5) {
      const up = Math.abs(c) < 0.45 ? -o * Math.sign(s) : o * Math.sign(c);
      const n = Math.abs(o) < 0.3 && t < 0.7 ? 1 : up > half * 0.3 ? 4 : up > -half * 0.45 ? 3 : 1;
      put(cells, px - s * o, py + c * o, tip && t > 0.7 ? (up > 0 ? tip : tones[4]!) : tones[n]!);
    }
    px += c * 0.5;
    py += s * 0.5;
  }
}

interface WingSpec { s: P; e: P; w: P; prim: readonly [number, number]; long: number; root: number; short: number; count: number; wide: number; blade?: boolean }

class Rig {
  readonly out: Cells = new Map();
  private c: number;
  private s: number;

  /** `floor` é a linha do chão na grade: a cauda se deita nele. */
  constructor(readonly pose: PhoenixPose, readonly time: number, private floor: number, private outline: string, private soft: string) {
    this.c = Math.cos(pose.tilt);
    this.s = Math.sin(pose.tilt);
  }

  at(u: number, v: number): P {
    const [x, y] = [u * SIZE, (v - CHEST) * SIZE];
    return [x * this.c - y * this.s, PIVOT + x * this.s + y * this.c];
  }

  feather(cells: Cells, [u, v]: P, angle: number, long: number, wide: number, tones: Tones, tip: string | null, bend = 0, blade = false) {
    feather(cells, this.at(u, v), angle + this.pose.tilt, long * SIZE, Math.max(1.1, wide * (SIZE + 0.08)), tones, tip, bend, blade);
  }

  part(cells: Cells, caps: readonly Cap[], tones: Tones, tuft = 0) {
    part(cells, caps.map(([x, y, r, X = x, Y = y, R = r]): Cap => [...this.at(x, y), r * SIZE, ...this.at(X, Y), R * SIZE]), tones, tuft);
  }

  dot(u: number, v: number, color: string) {
    put(this.out, ...this.at(u, v), color);
  }

  /** Curva de cauda ou crista, já no lugar, que não passa do chão. */
  curve(knots: readonly Knot[]): Cap[] {
    const line = curve(knots.map(([u, v, r]) => {
      const [x, y] = this.at(u, v);
      return [x, Math.max(this.floor + r, y), r * SIZE] as const;
    }));
    return line.slice(1).map(([X, Y, R], i): Cap => [line[i]![0], line[i]![1], line[i]![2], X, Y, R]);
  }

  layer(cells: Cells, soft = true) {
    stack(this.out, cells, this.outline, soft ? this.soft : null);
  }

  /** Asa em três camadas: rêmiges, coberteiras e o braço, tudo girado no ombro. */
  wing(w: WingSpec, back: Tones, mid: Tones, arm: Tones, tip: string | null, turn: number, lag: number) {
    const { out, outline, soft, time } = this;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const spin = ([u, v]: P): P => [w.s[0] + (u - w.s[0]) * c - (v - w.s[1]) * s, w.s[1] + (u - w.s[0]) * s + (v - w.s[1]) * c];
    const [e, h] = [spin(w.e), spin(w.w)];
    const along = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    const root = (t: number): P => (t < 0.35 ? h : t < 0.7 ? along(h, e, (t - 0.35) / 0.35) : along(e, w.s, (t - 0.7) / 0.3));
    const angle = (t: number) => turn + lag * (1 - t * 0.6) + (t < 0.45 ? lerp(w.prim[0], w.prim[1], t / 0.45) : lerp(w.prim[1], w.root, (t - 0.45) / 0.55));
    for (let i = w.count - 1; i >= 0; i--) {
      const t = i / (w.count - 1);
      const one: Cells = new Map();
      const long = t < 0.45 ? lerp(w.long, w.long * 0.82, t / 0.45) * (i === 0 ? 0.86 : 1) : lerp(w.long * 0.82, w.short, (t - 0.45) / 0.55);
      this.feather(one, root(t), angle(t) + Math.sin(time * 3 + i) * 0.03, long, w.wide, back, t < 0.75 ? tip : null, (w.prim[1] - w.prim[0]) * 0.12, w.blade);
      stack(out, one, outline, soft);
    }
    const cover: Cells = new Map();
    for (let i = w.count - 1; i >= 0; i--) {
      const t = i / (w.count - 1);
      this.feather(cover, root(t), angle(t), lerp(w.long * 0.5, w.short * 0.55, t), w.wide * 0.95, mid, null, 0, w.blade);
    }
    stack(out, cover, soft, soft);
    const bone: Cells = new Map();
    this.part(bone, [[...w.s, 5, ...e, 3.8], [...e, 3.8, ...h, 2.4]], arm, 1);
    stack(out, bone, soft, soft);
  }
}

const GOLD = ['#8a4a16', '#c9781e', '#f2ae2e', '#ffd35a', '#fff2ae'];
/** Aponta as penas da cauda para onde ela vem, com um balanço que cresce até a ponta. */
const sway = (knots: readonly Knot[], time: number, i: number, amount: number) => knots.map(([u, v, r], n) => [u, v + Math.sin(time * 2.4 + n + i) * n * amount, r] as const);

const PLUMES: readonly (readonly Knot[])[] = [
  [[-9, 54, 1.4], [-26, 44, 1.3], [-42, 46, 1.2], [-54, 58, 1]], [[-9, 52, 1.4], [-24, 36, 1.3], [-42, 32, 1.2], [-58, 38, 1]],
  [[-7, 51, 1.5], [-18, 32, 1.4], [-32, 20, 1.3], [-50, 18, 1]], [[-6, 51, 1.4], [-12, 32, 1.3], [-20, 17, 1.2], [-34, 6, 1]],
];

/** Fênix imperial: crista, peito dourado e cauda de pavão. */
function imperial(rig: Rig) {
  const { out, pose, time } = rig;
  const back = ['#6a1230', '#a01f34', '#d8382e', '#f4633a', '#ff9c5a'];
  const far = ['#4a0e2c', '#7a1734', '#a82a38', '#c94436', '#e8663e'];
  rig.wing({ s: [6, 62], e: [18, 74], w: [27, 89], prim: [0.35, 1.75], long: 27, root: 2.3, short: 13, count: 9, wide: 2.7 }, far, far, far, GOLD[1]!, pose.far, -pose.lag);
  PLUMES.forEach((knots, i) => {
    const one: Cells = new Map();
    const stem = rig.curve(sway(knots, time, i, 0.9));
    // Barbas dos dois lados da haste, mais compridas perto da ponta.
    stem.forEach(([u, v, , X = u, Y = v], n) => {
      if (n % 2 || n < 3) return;
      const a = Math.atan2(Y - v, X - u);
      for (const side of [1, -1]) feather(one, [u, v], a + side * 0.75, (3.5 + n * 0.32) * SIZE, 1.1, i % 2 ? back : GOLD, null, -side * 0.5);
    });
    part(one, stem, i % 2 ? GOLD : back, 0);
    const [, , , ex = 0, ey = 0] = stem[stem.length - 1]!;
    part(one, [[ex, ey, 3.8]], GOLD, 0);
    part(one, [[ex, ey, 2.2]], ['#1a5a7a', '#1f8fa0', '#38c8c0', '#8ff5e0', '#ffffff'], 0);
    rig.layer(one);
  });
  legs(rig, GOLD);
  const body: Cells = new Map();
  rig.part(body, [[-7, 55, 7.5, 4, 62, 9]], back, 1.4);
  rig.part(body, [[7, 65, 7.5, 13, 70, 5.8], [13, 70, 5.8, 16, 79, 4.2], [16, 79, 4.2, 20, 87, 4.4]], back, 0.8);
  rig.layer(body);
  const chest: Cells = new Map();
  for (let r = 4; r >= 0; r--) for (let i = 0; i < 4; i++) rig.feather(chest, [15 - r * 2.6 - i * 2.7 + (r % 2), 73 - r * 4 + i * 0.5], -1.75, 5, 1.2, [GOLD[1]!, GOLD[1]!, GOLD[2]!, GOLD[3]!, GOLD[4]!], null);
  for (const k of [...chest.keys()]) if (!body.has(k)) chest.delete(k);
  stack(out, chest, '#a83a24', '#a83a24');
  const head: Cells = new Map();
  for (const [a, l] of [[2.95, 15], [2.4, 18], [1.85, 14]] as const) {
    rig.feather(head, [18, 90], a, l, 0.7, GOLD, null, 0.35);
    rig.part(head, [[18 + Math.cos(a + 0.2) * (l + 1), 90 + Math.sin(a + 0.2) * (l + 1), 2.2]], FIRE);
  }
  rig.part(head, [[20, 88, 5.8, 24, 87, 4.4]], back);
  rig.layer(head);
  beak(rig, ['#8a4a16', '#f2ae2e', '#ffd35a', '#fff2ae', '#ffffff']);
  eye(rig, '#2a0c22', '#38c8c0');
  rig.wing({ s: [-3, 64], e: [-14, 77], w: [-19, 93], prim: [1.45, 2.85], long: 30, root: 3.5, short: 15, count: 10, wide: 3 }, back, ['#8a1f34', '#c9382e', '#f4633a', '#ff8a4a', '#ffb87a'], GOLD, GOLD[2]!, pose.near, pose.lag);
}

const RIBBONS: readonly (readonly Knot[])[] = [
  [[-7, 50, 3], [-14, 34, 2.4], [-30, 26, 2], [-44, 34, 1.6], [-40, 44, 1.2], [-32, 41, 0.6]],
  [[-4, 48, 3], [-6, 30, 2.6], [-18, 14, 2.2], [-36, 10, 1.8], [-46, 18, 1.2], [-40, 23, 0.6]],
  [[-1, 48, 2.8], [4, 32, 2.2], [0, 16, 1.8], [-10, 6, 1.2], [-20, 3, 0.6]],
];

/** Fênix renascida: quatro asas de lâminas em brasa, coroa de sol e fitas por cauda. */
function solar(rig: Rig) {
  const { out, pose, time } = rig;
  const near = ['#c9481e', '#f07a1c', '#ffb02e', '#ffdc6a', '#fffbe0'];
  const far = ['#8a1a1e', '#c9381c', '#ee6a1c', '#ff962a', '#ffc04a'];
  const gem = ['#d8341c', '#ff7a1c', '#ffd35a', '#fff3b0', '#ffffff'] as const;
  const [hu, hv] = [21, 88];
  const halo: Cells = new Map();
  for (let a = 0; a < Math.PI * 2; a += 0.04) for (const r of [12.6, 14]) put(halo, ...rig.at(hu + Math.cos(a) * r, hv + Math.sin(a) * r), r === 14 ? gem[3] : gem[1]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + time * 0.4;
    rig.feather(halo, [hu + Math.cos(a) * 16, hv + Math.sin(a) * 16], a, i % 2 ? 4 : 9, 1.4, gem, null, 0, true);
  }
  rig.layer(halo, false);
  rig.wing({ s: [4, 58], e: [17, 57], w: [29, 50], prim: [-0.7, -1.7], long: 20, root: -2, short: 9, count: 7, wide: 2.2, blade: true }, far, far, far, gem[2], pose.far * 0.55, -pose.lag);
  rig.wing({ s: [7, 68], e: [20, 81], w: [36, 91], prim: [0.55, -0.75], long: 27, root: -1.2, short: 11, count: 9, wide: 2.4, blade: true }, far, far, far, gem[2], pose.far, -pose.lag);
  RIBBONS.forEach((knots, i) => {
    const one: Cells = new Map();
    part(one, rig.curve(sway(knots, time, i, 0.7)), i === 1 ? gem : i ? far : near, 0);
    rig.layer(one);
  });
  const body: Cells = new Map();
  rig.part(body, [[-5, 49, 6, 0, 60, 8], [0, 60, 8, 9, 70, 7], [9, 70, 7, 13, 78, 4.6], [13, 78, 4.6, 19, 86, 4.4]], near, 0.6);
  rig.layer(body);
  for (const [u, v, r] of [[8, 68, 3], [2, 59, 2]] as const) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const [cu, cv] = rig.at(u, v);
    const d = Math.abs(x) + Math.abs(y);
    if (d <= r) put(out, cu + x, cv + y, d === r ? gem[0] : x + y > 0 ? gem[3] : gem[2]);
  }
  const head: Cells = new Map();
  for (const [a, l] of [[2.9, 14], [2.45, 17], [2, 13]] as const) rig.feather(head, [19, 89], a, l, 1.7, near, gem[2], -0.2, true);
  rig.part(head, [[20, 87, 5.6, 25, 86, 4]], near);
  rig.layer(head);
  beak(rig, GOLD);
  eye(rig, '#4a1020', '#ff7a1c');
  rig.wing({ s: [-3, 58], e: [-17, 58], w: [-30, 52], prim: [3.7, 4.7], long: 22, root: 4.9, short: 10, count: 7, wide: 2.4, blade: true }, near, near, near, gem[2], pose.near * 0.55, pose.lag);
  rig.wing({ s: [-1, 68], e: [-15, 83], w: [-33, 93], prim: [2.6, 3.9], long: 30, root: 4.3, short: 13, count: 10, wide: 2.6, blade: true }, near, near, near, gem[2], pose.near, pose.lag);
}

function beak(rig: Rig, tones: Tones) {
  const cells: Cells = new Map();
  rig.part(cells, [[27, 86.5, 3, 33, 85.5, 1.8], [33, 85.5, 1.8, 36, 82.5, 0.7]], tones);
  rig.layer(cells, false);
}

/** Olho de três pixels, sempre inteiro, com a sobrancelha brava. */
function eye(rig: Rig, line: string, color: string) {
  const [u, v] = rig.at(23, 88).map(Math.round) as [number, number];
  for (const [a, b, c] of [[-1, 1, line], [0, 1, line], [1, 0, line], [-1, 0, color], [0, 0, '#ffffff'], [-2, 0, line], [0, -1, line], [-1, -1, line]] as const) put(rig.out, u + a, v + b, c);
}

function legs(rig: Rig, tones: Tones) {
  for (const [x, y] of [[7, 51], [2, 50]] as const) {
    const one: Cells = new Map();
    rig.part(one, [[x, y, 2.4, x + 2, y - 6, 1.6], [x + 2, y - 6, 1.5, x - 1, y - 11, 1.3]], tones);
    for (const a of [-1, -0.2, 0.6]) rig.part(one, [[x - 1, y - 11, 1, x - 1 + Math.sin(a) * 5, y - 11 - Math.cos(a) * 4, 0.7]], tones);
    rig.layer(one, false);
  }
}

/** Aura de chamas que sobe da silhueta. */
function aura(cells: Cells, time: number, tones: Tones, tall: number): Cells {
  const flame: Cells = new Map();
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const k of cells.keys()) {
    const [u, v] = [uOf(k), vOf(k)];
    if (u < u0) u0 = u;
    if (u > u1) u1 = u;
    if (v < v0) v0 = v;
    if (v > v1) v1 = v;
  }
  u0 -= 5;
  v0 = Math.max(0, v0 - 3);
  const w = u1 + 6 - u0;
  const h = v1 + tall + 3 - v0;
  // Quanto cada ponto está acima do corpo, coluna por coluna.
  const above = new Uint8Array(w * h).fill(99);
  for (const k of cells.keys()) above[(vOf(k) - v0) * w + uOf(k) - u0] = 0;
  for (let j = 1; j < h; j++) for (let i = 0; i < w; i++) {
    const n = j * w + i;
    if (above[n]) above[n] = Math.min(99, above[n - w]! + 1);
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!above[j * w + i]) continue;
    const lean = Math.round(Math.sin(j * 0.32 - time * 12 + i * 0.12) * 1.6);
    let heat = 0;
    for (let o = -3; o <= 3; o++) {
      const x = i + o + lean;
      if (x < 0 || x >= w) continue;
      heat = Math.max(heat, 1 - above[j * w + x]! / tall - Math.abs(o) * 0.15);
    }
    // Uma beirada fina também por baixo.
    if (j + 2 < h && (!above[(j + 1) * w + i] || !above[(j + 2) * w + i])) heat = Math.max(heat, 0.45);
    if (heat <= 0) continue;
    const e = heat * 1.2 - noise((i + u0) / 3, (j + v0) / 4.5 - time * 13) * 0.78;
    if (e > 0.05) flame.set(key(i + u0, j + v0), tones[e > 0.72 ? 4 : e > 0.5 ? 3 : e > 0.3 ? 2 : e > 0.15 ? 1 : 0]!);
  }
  for (let i = 0; i < 14; i++) {
    const t = (time * 0.8 + hash(i, 3)) % 1;
    put(flame, lerp(u0 + 8, u1 - 4, hash(i, 5)) + Math.sin(t * 7 + i) * 3, v0 + (v1 - v0) * (0.3 + hash(i, 9) * 0.4) + t * 38, tones[t < 0.4 ? 4 : t < 0.7 ? 3 : 1]!);
  }
  return flame;
}

export interface PhoenixLook extends PhoenixPose { form: Form; time: number; up: number }

/** O último desenho, reaproveitado até a próxima pose: 30 por segundo bastam. */
let last: { look: PhoenixLook; cells: Cells } | null = null;

export function phoenixCells(look: PhoenixLook): Cells {
  if (last && last.look.form === look.form && look.time >= last.look.time && look.time - last.look.time < 1 / 31) return last.cells;
  const fire = look.form === 'fire';
  const rig = new Rig(look, look.time, PIVOT - look.up, fire ? '#4a1020' : '#2a0c22', fire ? '#b8401e' : '#6a1230');
  (fire ? solar : imperial)(rig);
  let cells = rig.out;
  if (fire) {
    cells = aura(rig.out, look.time, FIRE, 13);
    for (const [k, c] of rig.out) cells.set(k, c);
  }
  last = { look, cells };
  return cells;
}

/** Desenha a fênix com o peito `look.up` acima do chão, em `x`; `tint` devolve nulo para o ponto não aparecer. */
export function drawPhoenix(plot: Plot, x: number, groundY: number, facing: 1 | -1, look: PhoenixLook, tint: ((color: string, u: number, v: number) => string | null) | null) {
  const ox = Math.round(x);
  const oy = groundY - Math.round(look.up);
  for (const [k, color] of phoenixCells(look)) {
    const [u, v] = [uOf(k), vOf(k) - PIVOT];
    const y = oy - v;
    if (y >= groundY) continue;
    const shown = tint ? tint(color, u, v) : color;
    if (shown) plot(ox + (facing > 0 ? u : -u - 1), y, shown);
  }
}

/** Asas de fogo abertas atrás de quem renasce em (x, y): `open` de 0 a 1 as desdobra, `gone` as apaga. */
export function drawFireWings(plot: Plot, x: number, y: number, open: number, gone: number, time: number) {
  const half: Cells = new Map();
  const size = 0.5 + open * 0.5;
  for (let i = 8; i >= 0; i--) {
    const t = i / 8;
    const a = lerp(1.35, -0.75, t * open) + Math.sin(time * 9 + i * 0.5) * 0.05;
    const one: Cells = new Map();
    feather(one, [2 + (1 - t) * 13 * open, 60 + (1 - t) * 9 * open], a, (22 - t * 9) * size, 1.9, ['#d8341c', '#ff7a1c', '#ffa52e', '#ffc53a', '#fff3b0'], '#fff3b0', -0.25);
    stack(half, one, '#a01f1c', '#d8341c');
  }
  const both: Cells = new Map();
  for (const [k, c] of half) for (const u of [uOf(k), -uOf(k) - 1]) both.set(key(u, vOf(k)), c);
  const cells = aura(both, time, FIRE, 9);
  for (const [k, c] of both) cells.set(k, c);
  for (const [k, c] of cells) {
    const [u, v] = [uOf(k), vOf(k) - 60];
    if (hash(u, v) < gone * 1.1 - Math.abs(u) * 0.006) continue;
    plot(Math.round(x) + u, Math.round(y) - v, c);
  }
}

/** Ovo de lava em (x, y): cresce com `size` e incha a cada batida, `beat` de 0 a 1. */
export function drawEgg(plot: Plot, x: number, y: number, size: number, beat: number, cracks: number, time: number) {
  const [rx, ry] = [(9 + beat * 3) * size, (12 + beat * 3) * size];
  const reach = Math.ceil(ry * 1.9) + 3;
  for (let v = -reach; v <= reach + 8; v++) for (let u = -reach; u <= reach; u++) {
    // Mais estreito em cima.
    const d = Math.hypot(u / (rx * (v > 0 ? 1 - (v / ry) * 0.18 : 1)), v / ry);
    const n = noise((u + 40) / 3.2, (v + 40) / 3.2 - (d > 1 ? time * 12 : 0));
    if (d > 1) {
      const e = 1.75 - d + (v > 0 ? 0.18 : 0) - n * 0.75;
      if (e > 0.1) plot(Math.round(x) + u, Math.round(y) - v, FIRE[e > 0.6 ? 3 : e > 0.35 ? 2 : e > 0.2 ? 1 : 0]);
      continue;
    }
    const vein = Math.abs(n - 0.5) < 0.05 + cracks * 0.12;
    const light = (-u / rx) * 0.4 + (v / ry) * 0.6;
    plot(Math.round(x) + u, Math.round(y) - v, d > 0.9 ? '#4a0e1c' : vein ? (cracks > 0.6 ? '#ffffff' : '#fff3b0') : beat > 0.5 || light > 0.35 ? '#ff7a1c' : light > -0.2 ? '#d8341c' : '#8a1a1e');
  }
}

/** Coluna de fogo do chão ao céu, que afina com `t` de 0 a 1. */
export function drawPillar(plot: Plot, x: number, groundY: number, t: number, time: number) {
  const half = 26 * Math.min(1, t * 8) * (1 - t) ** 0.7;
  for (let y = 0; y < groundY; y++) for (let u = -Math.ceil(half * 1.4); u <= half * 1.4; u++) {
    const flare = 1 + Math.max(0, 1 - (groundY - y) / 16) * 0.7;
    const e = 1.25 - Math.abs(u) / (half * flare + 0.1) - noise((u + 60) / 4, y / 7 + time * 26) * 0.6;
    if (e > 0) plot(Math.round(x) + u, y, FIRE[e > 0.6 ? 4 : e > 0.4 ? 3 : e > 0.22 ? 2 : e > 0.1 ? 1 : 0]);
  }
}
