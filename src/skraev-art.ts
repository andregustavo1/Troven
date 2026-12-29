import { part, put, stack, uOf, vOf, type Cap, type Cells } from './cells';
import { hash } from './flame';
import type { Plot } from './penguin';

/**
 * Desenho do Skraev, a coruja anciã que ataca o passado e o futuro: branca, de quatro olhos, com um astro
 * entre os chifres, um relógio de luz atrás e o corpo que acaba em névoa. Montado a cada quadro como os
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
  /** Quanto a névoa do corpo se estica para trás, no ar: de 0 a 1. */
  tuck: number;
}

export interface SkraevLook extends SkraevPose {
  time: number;
  /** Cor do tempo que ele chama, que acende chifres e olhos, e a força dela. */
  glow: Tense | 'both' | null;
  dazed: boolean;
  /** Risco do golpe, de 0 a 1. */
  sweep: number | null;
  /** Sem o relógio de luz atrás da cabeça. */
  bare?: boolean;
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
  /** Rente ao chão, de garras na frente e penas para trás: o espectro que corre atrás do rastro. */
  glide: { near: [41, 13, -0.15, 2.5, 3.3], far: [47, 19, -0.1, 2.3, 3], dip: 19, lean: 17, nod: -7, tuck: 1 },
  /** O espectro que espera: garras abertas à frente, por cima de quem vem, e a outra asa erguida atrás. */
  loom: { near: [-32, 58, 2.3, 4.4, 3.1], far: [52, 47, -1.1, 2.2, 0.9], dip: -2, lean: 7, nod: 1, tuck: 0 },
  fallen: { near: [24, 5, -0.2, -3, -2.7], far: [36, 5, 0, -2.9, -2.6], dip: 17, lean: 9, nod: -14, tuck: 0 },
} satisfies Record<string, SkraevPose>;

const WHITE = ['#7a78b0', '#a9a8d6', '#d0d0ee', '#eeeefb', '#ffffff'];
const FAR = ['#54528a', '#7a78b0', '#9c9bcb', '#bab9de', '#d2d1ec'];
const FACE = ['#9a98cc', '#c4c3e6', '#e4e4f6', '#f8f8ff', '#ffffff'];
const HORN = ['#6d6aa6', '#9c9ad0', '#cfceee', '#f0f0fc', '#ffffff'];
const BEAK = ['#e8b34a', '#b8741c', '#7a4a12'];
const ICE = ['#0f7f8c', '#1fb5bd', '#45dfe0', '#8ff5ee', '#e0fffb'];
const GOLD = ['#9a5a14', '#d08a22', '#ffc845', '#ffe48a', '#fffbe0'];
const OUTLINE = '#1c1840';
const SOFT = '#8c8ac0';

/** Meio do rosto. */
const HEAD: P = [23, 46];
/** Meia largura do rosto, de baixo para cima. */
const MASK = [2, 4, 5, 6, 7, 8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 8, 7, 5];
/** Um chifre, do pé à ponta, já curvo; o outro é o espelho dele. */
const CURL = curve([[-5, 5, 2.2], [-14, 10, 3], [-18.5, 19, 3.2], [-17.5, 30, 2.6], [-11, 38, 1.6], [-3, 41, 0.5]]);
/** Altura do astro sobre o rosto, e a do meio do relógio. */
const STAR = 26;
/** Do meio da cabeça ao meio do relógio de luz. */
const CLOCK = 16;
export { CLOCK as SKRAEV_CLOCK };
const SHOULDER = { near: [-1, 39], far: [13, 39] } as const;
const BONE = 19;

type Knot = readonly [u: number, v: number, r: number];
/** Curva suave que passa por todos os nós. */
function curve(knots: readonly Knot[], steps = 5): Knot[] {
  const points: Knot[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [knots[Math.max(0, i - 1)]!, knots[i]!, knots[i + 1]!, knots[Math.min(knots.length - 1, i + 2)]!];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const mid = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      points.push([mid(0), mid(1), Math.max(0.4, mid(2))]);
    }
  }
  return [...points, knots[knots.length - 1]!];
}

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
      // Quase em pé, a luz vem do lado.
      const shade = Math.abs(c) < 0.5 ? (-o > half * 0.35 ? 4 : -o > -half * 0.25 ? 3 : -o > -half * 0.65 ? 2 : 1) : o * c > half * 0.3 ? 4 : o * c > -half * 0.4 ? 3 : 1;
      const color = tip && t > 0.72 ? tip : tones[shade]!;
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
  const { time, tuck, glow, dazed } = look;
  const out: Cells = new Map();
  const breath = Math.sin(time * 2.6);
  const at = frame(look, breath);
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

  const far = wing(SHOULDER.far, look.far, FAR, true);
  const near = wing(SHOULDER.near, look.near, WHITE, false);

  const [hu, hv] = skraevHead(look);
  const h = (u: number, v: number): P => [hu + u, hv + breath + v];

  // Do fundo para a frente. Atordoado, o relógio se apaga.
  if (!dazed && !look.bare) drawClock(out, h, time, lit);
  layer(far.plumes, false);
  layer(far.nails, false);
  layer(far.limb, false);
  const tail: Cells = new Map();
  for (let i = 0; i < 4; i++) feather(tail, at(-15 + i, 19 + i * 2.5), 3.65 - i * 0.18, 17 + i, 2.8, FAR, i % 2 ? ICE[1]! : null);
  layer(tail, false);

  const body: Cells = new Map();
  // Penas arrepiadas na corcova.
  for (let i = 0; i < 7; i++) feather(body, at(-17 + i * 4.2, 31 + Math.sin(i / 2.2) * 10), 2.75 - i * 0.16, 9 + hash(i, 3) * 4, 2.3, WHITE, null);
  part(body, [[...at(-6, 25), 14.5], [...at(-1, 34), 15], [...at(8, 38), 12]], WHITE, 3);
  layer(body, false);
  // Escamas de pena, em fileiras.
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) {
    const [u, v] = at(-15 + i * 5.4 + (r % 2) * 2.7, 17 + r * 6.5);
    for (const [a, b] of [[-1, 1], [0, 0], [1, 0], [2, 1]] as const) put(out, u + a, v + b, WHITE[r > 1 ? 2 : 1]!);
  }
  drawTrain(out, at, time, tuck, lit);

  const horn = (isFar: boolean) => {
    const caps = CURL.slice(1).map(([X, Y, R], i): Cap => {
      const [x, y, r] = CURL[i]!;
      const side = isFar ? -1 : 1;
      return [...h(x * side, y), r, ...h(X * side, Y), R];
    });
    const base: Cells = new Map();
    const tip: Cells = new Map();
    part(tip, caps.slice(10), lit(isFar), 0);
    layer(tip, !isFar);
    part(base, caps.slice(0, 10), HORN, 0);
    layer(base, true);
  };
  horn(true);

  const skull: Cells = new Map();
  // Topete.
  for (let i = 0; i < 6; i++) feather(skull, h(-12 + i * 2.6, 4 + Math.sin(i / 1.7) * 3), 2.7 - i * 0.27, 7 + hash(i, 5) * 3, 1.9, FACE, null);
  part(skull, [[...h(-7, -1), 9.5], [...h(-1, -0.5), 8.6]], FACE, 2);
  layer(skull, true);

  // O astro entre os chifres, com as crateras.
  const eye = lit(false);
  const star: Cells = new Map();
  part(star, [[...h(0, STAR), 5.2]], dazed ? HORN : glow === 'both' ? [...ICE.slice(0, 2), ...GOLD.slice(2)] : eye, 0);
  layer(star, false);
  for (const [a, b] of [[-1, 2], [1, -1], [2, 1]] as const) put(out, ...h(a, STAR + b), dazed ? HORN[1]! : eye[1]!);

  // Juba em leque, embaixo do rosto.
  const ruff: Cells = new Map();
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    feather(ruff, h(Math.cos(a) * 8, Math.sin(a) * 6), a, 8 + Math.sin((i / 10) * Math.PI) * 9, 2, FACE, null);
  }
  layer(ruff, true);
  horn(false);

  // O rosto é montado em pixels inteiros, igual dos dois lados do eixo.
  const [ax, ay] = h(0, 0).map(Math.round) as [number, number];
  const mask: Cells = new Map();
  MASK.forEach((w, i) => {
    const rim = i === 0 || i === MASK.length - 1;
    for (let u = -w; u <= w; u++) put(mask, ax + u, ay - 10 + i, rim || Math.abs(u) === w ? FACE[1]! : u > w - 3 ? HORN[3]! : FACE[4]!);
  });
  layer(mask, false);
  // Quatro olhos, os de cima menores, com a borda sem os cantos.
  for (const [u, v, w, t] of [[3, 0, 3, 2], [5, 4, 2, 1]] as const) {
    for (let i = -1; i <= w; i++) for (let j = -1; j <= t; j++) {
      const [sideways, upright] = [i < 0 || i === w, j < 0 || j === t];
      if (sideways && upright) continue;
      const color = sideways || upright ? OUTLINE : dazed ? HORN[0]! : eye[t === 2 && j === 0 ? 4 : 2]!;
      for (const side of [1, -1]) put(out, ax + (u + i) * side, ay + v + j, color);
    }
  }
  const beak: Cells = new Map();
  for (let k = 0; k < 6; k++) for (let u = k < 4 ? -1 : 0; u <= (k < 4 ? 1 : 0); u++) put(beak, ax + u, ay - 3 - k, BEAK[u + 1]!);
  layer(beak, false);

  layer(near.plumes, true);
  layer(near.nails, true);
  layer(near.limb, true);
  if (look.sweep !== null) drawSweep(out, at(...SHOULDER.near), look.sweep);
  return out;
}

type Lit = (far: boolean) => readonly string[];
type Place = (u: number, v: number) => P;

/** Relógio de luz atrás da cabeça: aro, marcas das horas e dois ponteiros, que correm em sentidos opostos. */
function drawClock(out: Cells, h: Place, time: number, lit: Lit) {
  const dot = (a: number, r: number, color: string) => put(out, ...h(Math.cos(a) * r, CLOCK + Math.sin(a) * r), color);
  const half = (a: number) => lit(Math.cos(a) > 0);
  for (const [r, gap, tone] of [[35, 0.03, 2], [29, 0.07, 1]] as const) for (let a = 0; a < Math.PI * 2; a += gap) dot(a, r, half(a)[tone]!);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    for (let k = 30; k < (i % 3 ? 33 : 38); k += 0.5) dot(a, k, half(a)[i % 3 ? 2 : 4]!);
  }
  for (const [a, long] of [[time * 0.6, 26], [1.2 - time * 0.3, 19]] as const) for (let k = 0; k < long; k += 0.5) dot(a, k, lit(false)[2]!);
}

/** Em vez de pernas, penas compridas que se desfazem em névoa perto do chão. */
function drawTrain(out: Cells, at: Place, time: number, tuck: number, lit: Lit) {
  const train: Cells = new Map();
  for (let i = 0; i < 11; i++) {
    const [u, v] = at(-19 + i * 3.1, 21 - Math.abs(i - 5) * 0.6);
    const long = Math.max(3, Math.min(v - 1, 15 + hash(i, 2) * 5) + tuck * 5);
    const angle = -Math.PI / 2 - (5 - i) * 0.07 - tuck * 0.4 + Math.sin(time * 2.4 + i) * 0.07;
    feather(train, [u, v], angle, long, 2.6, WHITE, null);
    const [tu, tv] = [u + Math.cos(angle) * long, v + Math.sin(angle) * long];
    for (let j = 0; j < 4; j++) put(out, tu + (hash(i, j) - 0.5) * 9, Math.max(0, tv + hash(j, i) * 7 - 2), lit(i > 5)[j % 2 ? 3 : 1]!);
  }
  for (const [k, color] of train) if (vOf(k) >= 9 || hash(uOf(k), vOf(k)) <= vOf(k) / 9) out.set(k, color);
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
      const left = hash(u, v) * 0.6 + (1 - v / 100) * 0.4 - gone * 1.1;
      if (left < 0) continue;
      if (left < 0.12) shown = ICE[3]!;
    }
    plot(ox + (facing > 0 ? u : -u - 1), oy - v, shown);
  }
}

/** Poses dos espectros. Cada uma é montada uma vez só: o que se mexe neles é a luz. */
export type SpectrePose = 'call' | 'glide' | 'loom' | 'raise' | 'swipe' | 'dive' | 'landed';
/** Quanto de luz cada ponto do corpo tem, de 0 a 3; 4 é o que corta e o que olha: garras, olhos e pontas. */
interface Shade { u: number; v: number; lit: number; edge: boolean }

const LIT = new Set(ICE);
const shades = new Map<SpectrePose, Shade[]>();

function shadeOf(pose: SpectrePose): Shade[] {
  let list = shades.get(pose);
  if (!list) {
    const cells = compose({ ...SKRAEV_POSES[pose], time: 0.4, glow: null, dazed: false, sweep: null, bare: true });
    list = [...cells].map(([k, color]) => {
      const n = parseInt(color.slice(1), 16);
      const light = ((n >> 16) * 2 + ((n >> 8) & 255) * 3 + (n & 255)) / 6;
      return { u: uOf(k), v: vOf(k), lit: LIT.has(color) ? 4 : color === OUTLINE ? 0 : light > 225 ? 3 : light > 160 ? 2 : 1, edge: [k + 1, k - 1, k + 1024, k - 1024].some((near) => !cells.has(near)) };
    });
    shades.set(pose, list);
  }
  return list;
}

const SPECTRE_POSES: readonly SpectrePose[] = ['call', 'glide', 'loom', 'swipe', 'raise', 'dive', 'landed'];
/** Monta a pose de número `i` antes da hora, para a luta não engasgar na primeira vez que ela aparece. */
export function prepareSpectre(i: number) {
  const pose = SPECTRE_POSES[i];
  if (pose) shadeOf(pose);
}

export interface SpectreLook {
  pose: SpectrePose;
  time: number;
  /** De 0, quase transparente, a 1, na hora em que corta. */
  near: number;
  /** De 0, inteiro, a 1, desfeito. */
  gone: number;
  sweep?: number | null;
}

/**
 * O Skraev de outro tempo, só de luz: o corpo é pontilhado e o que corta é cheio. O do passado se desfaz para
 * trás, como fumaça; o do futuro se junta a partir da frente.
 */
export function drawSpectre(plot: Plot, x: number, groundY: number, facing: 1 | -1, tense: Tense, { pose, time, near, gone, sweep }: SpectreLook, up = 0) {
  const { color, light, dark } = TENSE[tense];
  const ox = Math.round(x);
  const oy = groundY - 1 - Math.round(up);
  const drift = tense === 'past' ? -1 : 1;
  const at = (u: number, v: number, tone: string) => plot(ox + (facing > 0 ? u : -u - 1), oy - v, tone);
  for (const { u, v, lit, edge } of shadeOf(pose)) {
    if (gone > 0 && hash(u, v) * 0.55 + (0.5 + (u * drift) / 130) * 0.45 < gone * 1.05) continue;
    // A luz corre pelo corpo em faixas: para baixo no passado, para cima no futuro.
    const band = Math.sin(v * 0.42 + time * 11 * -drift) > 0.75;
    const wave = v < 16 ? Math.round(Math.sin(v * 0.6 + time * 9) * (1 - v / 16) * 2) : 0;
    const spot = (u + v) & 1;
    if (lit === 4) at(u + wave, v, near > 0.8 ? '#ffffff' : light);
    else if (edge) at(u + wave, v, near > 0.8 ? light : color);
    else if (lit === 3 ? spot || near > 0.8 : lit === 2 ? spot && (near > 0.35 || v & 1) : lit === 1 && spot && near > 0.8) at(u + wave, v, band ? light : lit === 3 && near > 0.35 ? color : dark);
    else if (band && spot) at(u + wave, v, color);
  }
  if (sweep === null || sweep === undefined) return;
  const cells: Cells = new Map();
  drawSweep(cells, [-1, 39], sweep);
  for (const [k, tone] of cells) at(uOf(k), vOf(k), tone === ICE[4] ? '#ffffff' : light);
}
