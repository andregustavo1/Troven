import { part, put, stack, uOf, vOf, type Cap, type Cells } from './cells';
import { hash } from './flame';
import type { Plot } from './penguin';

/**
 * Desenho do Skraev, a coruja de chifres que ataca o passado e o futuro. Montado a cada quadro como os
 * outros chefes: `u` cresce para a frente dele e `v` para cima, com a origem no chão.
 */
type P = readonly [u: number, v: number];
/** Mão, direção das garras, e para onde apontam as penas da asa, da primeira à última. */
export type Arm = readonly [u: number, v: number, claw: number, from: number, to: number];

export interface SkraevPose {
  near: Arm;
  far: Arm;
  /** Quanto o corpo se abaixa e pende para a frente. */
  dip: number;
  lean: number;
  /** Cabeça para cima ou para baixo. */
  nod: number;
  /** Pernas recolhidas, no ar: de 0 a 1. */
  tuck: number;
}

export interface SkraevLook extends SkraevPose {
  time: number;
  /** Fase da passada; nula parado. */
  stride: number | null;
  /** Cor do tempo que ele chama, que acende chifres e olhos, e a força dela. */
  glow: Tense | 'both' | null;
  dazed: boolean;
  /** Risco do golpe, de 0 a 1. */
  sweep: number | null;
}

/** Passado azul, futuro dourado. */
export type Tense = 'past' | 'future';
export const TENSE = {
  past: { color: '#4fe3e6', light: '#d8fffb', dark: '#1a7fa0' },
  future: { color: '#ffc845', light: '#fff4c8', dark: '#b8741c' },
} as const;

export const SKRAEV_POSES = {
  rest: { near: [15, 13, -1.1, -2.5, -1.9], far: [31, 16, -0.8, -2.2, -1.7], dip: 0, lean: 0, nod: 0, tuck: 0 },
  /** Garra erguida, antes do golpe. */
  raise: { near: [-4, 60, 1.3, 2.9, 3.7], far: [30, 17, -0.6, -2.2, -1.7], dip: 2, lean: -4, nod: 2, tuck: 0 },
  swipe: { near: [36, 14, -0.4, -2.9, -2.2], far: [22, 16, -1, -2.4, -1.8], dip: 4, lean: 8, nod: -3, tuck: 0 },
  /** Asas abertas chamando o tempo. */
  call: { near: [-34, 55, 2.5, 4.5, 3.1], far: [46, 56, 0.7, -1.4, 0.1], dip: -2, lean: 0, nod: 4, tuck: 0 },
  crouch: { near: [-6, 14, -1.8, -3.2, -2.4], far: [27, 13, -1, -2.6, -2], dip: 11, lean: 5, nod: -4, tuck: 0 },
  up: { near: [-34, 34, 3.6, 4.6, 3.6], far: [46, 34, -0.4, -1.5, -0.5], dip: -4, lean: 0, nod: 5, tuck: 1 },
  /** Mergulho, com as garras na frente. */
  dive: { near: [22, 7, -1.3, 2.2, 3], far: [32, 8, -1.2, 1.8, 2.6], dip: 0, lean: 9, nod: -5, tuck: 0.7 },
  landed: { near: [26, 6, -0.7, -3.1, -2.5], far: [37, 7, -0.5, -2.8, -2.2], dip: 12, lean: 10, nod: -6, tuck: 0 },
  stun: { near: [-8, 20, -1.9, -2.6, -2], far: [25, 20, -1.2, -2, -1.5], dip: 5, lean: -7, nod: 5, tuck: 0 },
  fallen: { near: [24, 5, -0.2, -3, -2.7], far: [36, 5, 0, -2.9, -2.6], dip: 17, lean: 9, nod: -14, tuck: 0 },
} satisfies Record<string, SkraevPose>;

const BLUE = ['#0b1a4f', '#15317f', '#2350ab', '#3a70cf', '#76a2ec'];
const FAR = ['#081339', '#0f2360', '#193a82', '#274f9f', '#3b68ba'];
const FACE = ['#6582c9', '#8ba8e6', '#b6cbf6', '#dbe8fe', '#ffffff'];
const LEG = ['#22273c', '#363d56', '#515a75', '#737d99', '#9da7bf'];
const BROW = ['#2a1f2c', '#46363f', '#69535c', '#8d747c', '#b8a0a4'];
const ICE = ['#0f7f8c', '#1fb5bd', '#45dfe0', '#8ff5ee', '#e0fffb'];
const GOLD = ['#9a5a14', '#d08a22', '#ffc845', '#ffe48a', '#fffbe0'];
const OUTLINE = '#060b26';
const SOFT = '#0d1f5c';
const DARK = '#12091c';

const HEAD: P = [19, 45];
const SHOULDER = { near: [-1, 39], far: [13, 39] } as const;
const BONE = 19;

/** Leva um ponto do corpo reto para o corpo na pose. */
const frame = ({ dip, lean }: SkraevPose, breath = 0) => (u: number, v: number): P => [u + (lean * v) / 40, v - dip * Math.min(1, v / 26) + breath * (v > 28 ? 1 : 0.3)];

/** Meio da cabeça, a partir do meio do corpo. */
export function skraevHead(pose: SkraevPose): P {
  const [u, v] = frame(pose)(...HEAD);
  return [u, v + pose.nod];
}

/** Pena comprida: larga no meio, clara no miolo e acesa na ponta. */
function feather(cells: Cells, [x, y]: P, angle: number, long: number, wide: number, tones: readonly string[], tip: string | null) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (let k = 0; k <= long; k += 0.5) {
    const t = k / long;
    const half = wide * Math.sin(Math.min(1, t * 1.6 + 0.35) * Math.PI * 0.5) * (t > 0.7 ? (1 - t) / 0.3 : 1);
    for (let o = -half; o <= half; o += 0.5) {
      const color = tip && t > 0.72 ? tip : tones[o * c > half * 0.3 ? 4 : o * c > -half * 0.4 ? 3 : 1]!;
      put(cells, x + c * k - s * o, y + s * k + c * o, color);
    }
  }
}

function claws(cells: Cells, [x, y]: P, angle: number, tones: readonly string[]) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (let i = -1.5; i <= 1.5; i++) {
    for (let k = 0; k <= 10; k += 0.5) {
      const t = k / 10;
      const side = i * 2.2 - t * t * 3.4;
      for (const w of t < 0.55 ? [0, 0.9] : [0]) put(cells, x + c * (k + 2) - s * (side + w), y + s * (k + 2) + c * (side + w), tones[t < 0.3 ? 1 : t < 0.7 ? 2 : 4]!);
    }
  }
}

function compose(look: SkraevLook): Cells {
  const { time, stride, tuck, glow } = look;
  const out: Cells = new Map();
  const at = frame(look, stride === null ? Math.sin(time * 4) * 0.6 : Math.abs(Math.sin(stride)) * 1.4 - 0.7);
  const layer = (cells: Cells, soft: boolean) => stack(out, cells, OUTLINE, soft ? SOFT : null);
  // Os dois tempos juntos acendem um chifre de cada cor.
  const lit = (far: boolean) => (glow === 'future' || (glow === 'both' && far) ? GOLD : ICE);

  const wing = (shoulder: P, [tu, tv, claw, from, to]: Arm, tones: readonly string[], far: boolean) => {
    const a = at(...shoulder);
    const [dx, dy] = [tu + look.lean * 0.4 - a[0], Math.max(4, tv) - a[1]];
    const long = Math.min(BONE * 2 - 0.1, Math.hypot(dx, dy) || 1);
    const way = Math.atan2(dy, dx);
    const bend = Math.acos(long / (BONE * 2)) * (dy > 0 ? 1 : -1);
    const elbow: P = [a[0] + Math.cos(way + bend) * BONE, Math.max(6, a[1] + Math.sin(way + bend) * BONE)];
    const hand: P = [a[0] + Math.cos(way) * long, Math.max(5, a[1] + Math.sin(way) * long)];
    const plumes: Cells = new Map();
    const count = 9;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const [p, q, k] = t < 0.5 ? [a, elbow, t * 2] : [elbow, hand, t * 2 - 1];
      const root: P = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      const sway = Math.sin(time * 3 + i * 0.7) * 0.05;
      feather(plumes, root, from + (to - from) * t + sway, 13 + Math.sin(t * Math.PI) * 9, 2.6, tones, i > 3 ? lit(far)[far ? 1 : 2]! : null);
    }
    const nails: Cells = new Map();
    claws(nails, hand, claw, lit(far));
    const limb: Cells = new Map();
    part(limb, [[...a, 7.5, ...elbow, 5.4], [...elbow, 5.4, ...hand, 4.2]], tones, 2);
    return { plumes, nails, limb };
  };

  const leg = (x: number, tones: readonly string[], phase: number) => {
    const cells: Cells = new Map();
    const du = stride === null ? 0 : Math.cos(stride + phase) * 5;
    const dv = (stride === null ? 0 : Math.max(0, -Math.sin(stride + phase)) * 4) + tuck * 9;
    const hip = at(x, 20);
    const foot: P = [x + 1 + du - tuck * 5, 4 + dv];
    part(cells, [[...hip, 8, (hip[0] + foot[0]) / 2 + 2, (hip[1] + foot[1]) / 2 + 1, 5.4], [(hip[0] + foot[0]) / 2 + 2, (hip[1] + foot[1]) / 2 + 1, 5.4, ...foot, 2.8]], tones, 2.2);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) put(cells, foot[0] + k * 0.8 + i * 2.6 - 2, foot[1] - 1 - k * (tuck ? 1 : 0.6), ICE[k < 2 ? 0 : k < 4 ? 2 : 4]!);
    return cells;
  };

  const far = wing(SHOULDER.far, look.far, FAR, true);
  const near = wing(SHOULDER.near, look.near, BLUE, false);

  // Do fundo para a frente.
  layer(far.plumes, false);
  layer(far.nails, false);
  layer(far.limb, false);
  const tail: Cells = new Map();
  for (let i = 0; i < 4; i++) feather(tail, at(-15 + i, 19 + i * 2.5), 3.65 - i * 0.18, 17 + i, 2.8, FAR, i % 2 ? ICE[1]! : null);
  layer(tail, false);
  layer(leg(9, LEG.map((_, i) => LEG[Math.max(0, i - 1)]!), Math.PI), false);

  const body: Cells = new Map();
  // Penas arrepiadas na corcova.
  for (let i = 0; i < 7; i++) feather(body, at(-17 + i * 4.2, 31 + Math.sin(i / 2.2) * 10), 2.75 - i * 0.16, 9 + hash(i, 3) * 4, 2.3, BLUE, null);
  part(body, [[...at(-6, 25), 14.5], [...at(-1, 34), 15], [...at(8, 38), 12]], BLUE, 3);
  layer(body, false);
  // Escamas de pena, em fileiras.
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) {
    const [u, v] = at(-15 + i * 5.4 + (r % 2) * 2.7, 17 + r * 6.5);
    for (const [a, b] of [[-1, 1], [0, 0], [1, 0], [2, 1]] as const) put(out, u + a, v + b, BLUE[r > 1 ? 2 : 1]!);
  }
  layer(leg(-6, LEG, 0), true);

  const [hu, hv] = skraevHead(look).map((n, i) => n + (i ? at(0, 40)[1] - frame(look)(0, 40)[1] : 0)) as [number, number];
  const h = (u: number, v: number): P => [hu + u, hv + v];
  const horn = (points: readonly (readonly [number, number, number])[], isFar: boolean) => {
    const base: Cells = new Map();
    const caps: Cap[] = points.slice(1).map(([X, Y, R], i) => [...h(points[i]![0], points[i]![1]), points[i]![2], ...h(X, Y), R] as Cap);
    part(base, caps.slice(0, 2), BROW, 0);
    const blade: Cells = new Map();
    part(blade, caps.slice(2), lit(isFar), 0);
    // Lascas atrás da curva, como na ponta de uma pena.
    const [cu, cv] = points[3]!;
    const side = isFar ? 1 : -1;
    for (let k = 0; k < 7; k++) for (let w = 0; w < 3 - k * 0.35; w++) put(blade, ...h(cu + side * (2.5 + w * 0.8 + Math.sin(k / 3) * 1.6), cv - 2 + k), lit(isFar)[w ? 1 : 2]!);
    layer(blade, isFar ? false : true);
    layer(base, true);
  };
  horn([[8, 5, 2.2], [12, 9, 2.5], [15.5, 14, 2.5], [17, 21, 2.2], [15.5, 29, 1.5], [11, 36, 0.5]], true);

  const skull: Cells = new Map();
  // Topete.
  for (let i = 0; i < 6; i++) feather(skull, h(-8 + i * 2.6, 5 + Math.sin(i / 1.7) * 3), 2.7 - i * 0.27, 7 + hash(i, 5) * 3, 1.9, FACE, null);
  part(skull, [[...h(-3, 0), 9.5], [...h(3, 0.5), 8.6]], FACE, 2);
  layer(skull, true);
  // Bigodes de pena, um de cada lado do bico.
  const beard: Cells = new Map();
  for (const [u, a, long] of [[8, -1.25, 15], [6, -1.4, 13], [-4, -2.05, 14], [-1, -1.85, 18], [1, -1.72, 15]] as const) {
    feather(beard, h(u, -4), a + Math.sin(time * 3 + u) * 0.05, long, 2.1, FACE, null);
  }
  layer(beard, true);
  horn([[0, 4, 2.2], [-6, 9, 2.8], [-10.5, 14, 2.9], [-13, 21, 2.5], [-12, 29.5, 1.7], [-7, 37, 0.5]], false);

  // Rosto: sobrancelhas em V, olhos acesos e o bico.
  const q = (u: number, v: number, color: string) => put(out, ...h(u, v), color);
  for (let i = 0; i < 6; i++) for (const w of [0, 1]) q(-3 + i, 5 - i * 0.75 + w, BROW[w ? 2 : 0]!);
  for (let i = 0; i < 4; i++) for (const w of [0, 1]) q(9 - i, 4.5 - i * 0.85 + w, BROW[w ? 2 : 0]!);
  const eye = lit(false);
  if (look.dazed) for (const [a, b] of [[-1, 1], [0, 0], [1, 0], [7, 1], [8, 0]] as const) q(a, b, DARK);
  else {
    for (const [a, b] of [[-2, 2], [-2, 1], [-1, 0], [0, -1], [1, -1], [2, 0], [3, 1], [6, 1], [6, 0], [7, -1], [8, 0], [9, 1], [9, 2]] as const) q(a, b, BLUE[0]!);
    for (const [a, b] of [[-1, 2], [0, 2], [1, 1], [2, 1], [-1, 1], [0, 1], [0, 0], [1, 0], [7, 1], [8, 1], [8, 2], [7, 0]] as const) q(a, b, eye[2]!);
    q(1, 1, eye[4]!);
    q(8, 1, eye[4]!);
  }
  const beak: Cells = new Map();
  for (let k = 0; k < 9; k++) for (let w = -Math.round(1.9 - k * 0.22); w <= Math.round(1.9 - k * 0.22); w++) put(beak, ...h(4.6 + w + k * 0.1, -0.5 - k), w < 0 ? '#5a5262' : w > 0 ? '#1f1826' : '#3a3244');
  layer(beak, false);

  layer(near.plumes, true);
  layer(near.nails, true);
  layer(near.limb, true);
  if (look.sweep !== null) drawSweep(out, at(...SHOULDER.near), look.sweep);
  return out;
}

/** Riscos em arco que acompanham as garras. */
function drawSweep(out: Cells, [su, sv]: P, at: number) {
  const end = 1.5 - Math.min(1, at / 0.6) * 2.3;
  const start = 1.5 - Math.max(0, (at - 0.3) / 0.7) * 2.3;
  for (let k = 0; k < 4; k++) {
    const r = 49 - k * 4;
    for (let a = start; a > end; a -= 0.014) {
      const [u, v] = [su + Math.cos(a) * r, sv - 4 + Math.sin(a) * r];
      if (v >= 0) put(out, u, v, a - end < 0.8 ? ICE[4]! : ICE[2]!);
    }
  }
}

/** O último desenho, reaproveitado até a próxima pose: 30 por segundo bastam. */
let last: { look: SkraevLook; cells: Cells } | null = null;

function cached(look: SkraevLook): Cells {
  const same = last && look.time >= last.look.time && look.time - last.look.time < 1 / 31 && look.glow === last.look.glow && look.dazed === last.look.dazed;
  if (!same) last = { look, cells: compose(look) };
  return last!.cells;
}

/** Desenha o Skraev em `x`, `up` acima do chão; `tint` muda a cor de cada ponto e `gone`, de 0 a 1, o desfaz em penas. */
export function drawSkraev(plot: Plot, x: number, groundY: number, facing: 1 | -1, look: SkraevLook, tint: ((color: string) => string) | null, up = 0, gone = 0) {
  const ox = Math.round(x);
  const oy = groundY - 1 - Math.round(up);
  for (const [k, color] of cached(look)) {
    const u = uOf(k);
    const v = vOf(k);
    let shown = tint ? tint(color) : color;
    if (gone > 0) {
      const left = hash(u, v) * 0.6 + (1 - v / 75) * 0.4 - gone * 1.1;
      if (left < 0) continue;
      if (left < 0.12) shown = ICE[3]!;
    }
    plot(ox + (facing > 0 ? u : -u - 1), oy - v, shown);
  }
}

/** Rasgo no tempo: três garras que cortam de cima para baixo em (x, y); `t` vai de 0 a 1. */
export function drawRend(plot: Plot, x: number, y: number, tense: Tense, t: number) {
  const { color, light, dark } = TENSE[tense];
  const [from, to] = [Math.max(0, (t - 0.35) / 0.65), Math.min(1, t / 0.3)];
  // O passado corta para trás; o futuro, para a frente.
  const side = tense === 'past' ? -1 : 1;
  for (let i = -1; i <= 1; i++) {
    for (let k = from; k < to; k += 0.02) {
      const half = 2.2 * Math.sin(k * Math.PI);
      const cx = x + i * 8 + side * (Math.sin(k * Math.PI) * 5 - 3);
      for (let o = -half; o <= half; o += 0.7) plot(Math.round(cx + o), Math.round(y - 29 + k * 28), Math.abs(o) < half * 0.45 ? light : o * side > 0 ? color : dark);
    }
  }
}
