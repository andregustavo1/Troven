import { key, part, put, stack, uOf, vOf, type Cap, type Cells } from './cells';
import { hash } from './flame';
import type { Plot } from './penguin';

/**
 * Desenho do Skraev, a coruja anciã que ataca o passado e o futuro: branca e de pé, de quatro olhos, com as asas
 * fechadas como um manto, um astro roxo entre os chifres e um relógio de luz atrás. Montado a cada quadro como os
 * outros chefes: `u` cresce para a frente dele e `v` para cima, com a origem no chão.
 */
type P = readonly [u: number, v: number];
/** Punho e ponta da asa, ângulo e comprimento das penas, do ombro à ponta, e para onde aponta a garra do punho. */
export type Wing = readonly [wristU: number, wristV: number, tipU: number, tipV: number, from: number, to: number, first: number, last: number, claw: number];

export interface SkraevPose {
  near: Wing;
  far: Wing;
  /** Quanto o corpo se abaixa e pende para a frente. */
  dip: number;
  lean: number;
  /** Cabeça para cima ou para baixo. */
  nod: number;
  /** Quanto a barra do manto se estica para trás, no ar: de 0 a 1. */
  tuck: number;
}

export interface SkraevLook extends SkraevPose {
  time: number;
  /** Cor do tempo que ele chama, que acende chifres, olhos e asas. */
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
  /** De pé, com as asas fechadas na frente do corpo, como um manto. */
  rest: { near: [-13, 34, -3, 25, -1.75, -1.35, 20, 19, -0.5], far: [17, 35, 12, 20, -1.75, -1.75, 16, 14, -1.2], dip: 0, lean: 0, nod: 0, tuck: 0 },
  /** Asa erguida atrás da cabeça, antes do golpe. */
  raise: { near: [-23, 58, -29, 79, -2, -3.5, 20, 25, -0.2], far: [19, 37, 19, 23, -1.6, -1.4, 16, 14, -0.6], dip: 2, lean: -4, nod: 2, tuck: 0 },
  /** A asa desce na frente, aberta como uma lâmina. */
  swipe: { near: [20, 41, 40, 33, -1.9, -0.95, 24, 24, -0.55], far: [19, 38, 23, 26, -1.5, -1.2, 15, 13, -0.6], dip: 4, lean: 8, nod: -3, tuck: 0 },
  /** Asas abertas chamando o tempo. */
  call: { near: [-22, 55, -37, 67, -1.55, -2.45, 22, 25, -2.3], far: [25, 54, 41, 66, -1.6, -0.75, 22, 25, -0.7], dip: -2, lean: 0, nod: 2, tuck: 0 },
  crouch: { near: [-20, 45, -32, 40, -1.8, -2.3, 20, 21, -2], far: [23, 45, 36, 40, -1.35, -0.85, 18, 20, -1], dip: 11, lean: 3, nod: -4, tuck: 0 },
  up: { near: [-24, 48, -43, 43, -1.75, -2.35, 23, 25, -1.8], far: [27, 48, 47, 43, -1.4, -0.8, 23, 25, -1.3], dip: 2, lean: 0, nod: 2, tuck: 1 },
  /** Mergulho: asas para o alto e o corpo reto, como uma flecha. */
  dive: { near: [-18, 61, -25, 79, -2.7, -4, 20, 24, -1.6], far: [22, 61, 30, 79, -0.4, 0.9, 20, 24, -1.6], dip: 0, lean: 0, nod: -5, tuck: 0.8 },
  landed: { near: [-18, 51, -29, 37, -1.75, -2.05, 24, 27, -2], far: [22, 51, 33, 37, -1.4, -1.1, 24, 27, -1.1], dip: 12, lean: 2, nod: -5, tuck: 0 },
  stun: { near: [-17, 36, -23, 19, -1.9, -1.9, 17, 14, -1.8], far: [21, 36, 26, 19, -1.3, -1.3, 16, 14, -1.3], dip: 5, lean: -7, nod: 3, tuck: 0 },
  /** Rente ao chão, de garras na frente: o espectro que corre atrás do rastro. */
  glide: { near: [22, 36, 5, 47, -2.6, -3.3, 20, 24, -0.25], far: [28, 41, 16, 53, -2.9, -3.5, 18, 22, -0.1], dip: 20, lean: 16, nod: -5, tuck: 1 },
  /** O espectro que espera: uma asa aberta por cima de quem vem, e a outra erguida atrás. */
  loom: { near: [-23, 57, -35, 71, -1.8, -2.8, 22, 25, -2.3], far: [27, 50, 43, 48, -1.6, -1, 21, 20, -1.1], dip: -2, lean: 6, nod: 1, tuck: 0 },
  fallen: { near: [-20, 36, -36, 30, -2.4, -2.9, 15, 16, -2.7], far: [25, 36, 41, 30, -0.7, -0.25, 15, 16, -0.4], dip: 29, lean: 7, nod: -11, tuck: 0 },
} satisfies Record<string, SkraevPose>;

type Tones = readonly string[];
const WHITE = ['#7a78b0', '#a9a8d6', '#d0d0ee', '#eeeefb', '#ffffff'];
const FAR = ['#4a4880', '#6a68a4', '#8b8ac0', '#aaa9d6', '#c6c5e8'];
const NIGHT = ['#1c1d42', '#2c2f5e', '#40467f', '#5a63a4', '#7f8aca'];
const SLATE = ['#252a4a', '#374066', '#4c5a82', '#6a7aa4', '#8fa0c4'];
const GREY = ['#54528a', '#6d6aa6', '#8c8ac0', '#a9a8d6', '#c4c3e6'];
/** As cores do tempo: turquesa e, no futuro, ouro; as da asa de trás são mais fechadas. */
const ICE = ['#0f7f8c', '#1fb5bd', '#45dfe0', '#8ff5ee', '#e0fffb'];
const GOLD = ['#9a5a14', '#d08a22', '#ffc845', '#ffe48a', '#fffbe0'];
const DEEP = new Map<Tones, Tones>([[ICE, ['#0b5866', '#137f8c', '#1fa5b0', '#45c4c8', '#8ff5ee']], [GOLD, ['#6e3e10', '#9a6216', '#cc8c26', '#e8b850', '#ffe48a']]]);
/** Garras: um tom acima das penas, para o espectro saber o que corta. */
const NAILS = new Map<Tones, Tones>([[ICE, ['#1fb6be', '#46dfe1', '#90f5ef', '#e1fffb']], [GOLD, ['#d18a22', '#ffc946', '#ffe48b', '#fffbe1']]]);
const OUTLINE = '#1c1840';
const SOFT = '#8c8ac0';
/** O astro entre os chifres, sempre roxo, e a luz em volta dele. */
const ORB = ['#5a16b8', '#7d2be0', '#a94bff', '#cf8cff', '#f6e4ff'];
const ORB_RIM = '#8f2ff0';
const ORB_GLOW = ['#a63cff', '#6a24c4'];

/** Meio do rosto. */
const HEAD: P = [3, 59];
/** Rosto igual dos dois lados do eixo, de cima para baixo; a primeira coluna é o meio. */
const FACE = ['..kkkk....', 'kkccccbk..', 'ccccccccbk', 'cckkccccbk', 'cckeekccbk', 'ccckkkccbk', 'cckkkkccbk', 'ccckeeekbk', 'ggkckkkcbk', 'gGkcccccbk', 'gGkccccbk.', 'gGkcccbk..', 'Gkcccbk...', 'kccbk.....', '.kkk......'];
const FACE_TOP = 8;
const INK: Record<string, string> = { k: OUTLINE, c: '#ffffff', b: '#c0b4d8', g: '#e8b34a', G: '#b8741c', q: '#c98f34' };
/** Um chifre, do pé à ponta, já curvo; o outro é o espelho dele. */
const HORN = curve([[4, 5, 2.2], [11, 8, 2.8], [15, 15, 2.8], [14, 24, 2.2], [9, 31, 1.4], [2.5, 33.5, 0.5]]);
/** Altura do astro e a do meio do relógio de luz, a partir do rosto, e o raio do relógio. */
const STAR = 20;
const CLOCK = 17;
const DIAL = 24;
export { CLOCK as SKRAEV_CLOCK, DIAL as SKRAEV_DIAL };
const SHOULDER = { near: [-8, 47], far: [11, 47] } as const;

type Knot = readonly [u: number, v: number, r: number];
/** Curva suave que passa por todos os nós. */
function curve(knots: readonly Knot[], steps = 6): Knot[] {
  const points: Knot[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [knots[Math.max(0, i - 1)]!, knots[i]!, knots[i + 1]!, knots[Math.min(knots.length - 1, i + 2)]!];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const mid = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      points.push([mid(0), mid(1), Math.max(0.5, mid(2))]);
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

const between = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Pena comprida: larga no meio, clara no miolo e, com `tip`, acesa a partir da parte `from` dela. */
function feather(cells: Cells, [x, y]: P, angle: number, long: number, wide: number, tones: Tones, tip: string | null = null, from = 0.72) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (let k = 0; k <= long; k += 0.68) {
    const t = k / long;
    const half = wide * Math.sin(Math.min(1, t * 1.6 + 0.35) * Math.PI * 0.5) * (t > 0.7 ? (1 - t) / 0.3 : 1);
    for (let o = -half; o <= half; o += 0.68) {
      // Quase em pé, a luz vem do lado.
      const shade = Math.abs(c) < 0.6 ? (-o > half * 0.35 ? 4 : -o > -half * 0.25 ? 3 : -o > -half * 0.65 ? 2 : 1) : o * c > half * 0.3 ? 4 : o * c > -half * 0.4 ? 3 : 1;
      put(cells, x + c * k - s * o, y + s * k + c * o, tip && t > from ? tip : tones[shade]!);
    }
  }
}

function claws(cells: Cells, [x, y]: P, angle: number, tones: Tones) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (let i = -1; i <= 1; i++) for (let k = 0; k <= 9; k += 0.5) {
    const t = k / 9;
    const side = i * 2.8 - t * t * 2.8;
    for (const w of t < 0.6 ? [-0.5, 0.5] : [0]) put(cells, x + c * (k + 2) - s * (side + w), y + s * (k + 2) + c * (side + w), tones[t < 0.3 ? 1 : t < 0.7 ? 2 : 3]!);
  }
}

const mixed = new Map<string, string>();
/** A cor com um pouco da luz do astro. */
function kissed(color: string): string {
  let out = mixed.get(color);
  if (!out) {
    out = '#' + [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.7 + parseInt(ORB[2]!.slice(i, i + 2), 16) * 0.3).toString(16).padStart(2, '0')).join('');
    mixed.set(color, out);
  }
  return out;
}

function compose(look: SkraevLook): Cells {
  const { time, tuck, glow, dazed } = look;
  const out: Cells = new Map();
  const breath = Math.sin(time * 2.6);
  const at = frame(look, breath);
  const layer = (draw: (cells: Cells) => void, soft = true) => {
    const cells: Cells = new Map();
    draw(cells);
    stack(out, cells, OUTLINE, soft ? SOFT : null);
  };
  // Os dois tempos juntos acendem um lado de cada cor.
  const lit = (far: boolean): Tones => (glow === 'future' || (glow === 'both' && far) ? GOLD : ICE);

  const wing = (far: boolean) => {
    const [wu, wv, tu, tv, from, to, first, last, claw] = far ? look.far : look.near;
    const [shoulder, wrist, tip] = [at(...(SHOULDER[far ? 'far' : 'near'] as P)), at(wu, wv), at(tu, tv)];
    const cover = far ? FAR : WHITE;
    const root = (t: number) => (t < 0.45 ? between(shoulder, wrist, t / 0.45) : between(wrist, tip, (t - 0.45) / 0.55));
    const row = (cells: Cells, i: number, t: number, part: number, wide: number, tones: Tones) =>
      feather(cells, root(t), from + (to - from) * t + Math.sin(time * 3 + i * 0.7) * 0.04, (first + (last - first) * t) * part, wide, tones);
    // Três fileiras de penas, da mais comprida à mais curta, e o braço por cima.
    const blades = far ? DEEP.get(lit(true))! : lit(false);
    for (let i = 0; i < 11; i++) layer((c) => row(c, i, i / 10, 1, 2.7, blades), i > 0);
    layer((c) => { for (let i = 0; i < 10; i++) row(c, i, i / 9, 0.52, 2.4, NIGHT); });
    layer((c) => { for (let i = 0; i < 9; i++) row(c, i, i / 8.5, 0.3, 2.3, cover); });
    const arm = () => layer((c) => part(c, [[...shoulder, 6, ...wrist, 4], [...wrist, 4, ...tip, 1.6]], cover, 1.5), wv < 45);
    const nails = () => layer((c) => claws(c, wrist, claw, NAILS.get(lit(far))!), false);
    // Estendida para a frente, a garra passa por cima da asa.
    if (wu > 14 && !far) (arm(), nails());
    else (nails(), arm());
  };

  const [hu, hv] = skraevHead(look);
  const h = (u: number, v: number): P => [hu + u, hv + breath + v];

  // Do fundo para a frente. Atordoado, o relógio se apaga.
  if (!dazed && !look.bare) drawClock(out, h, time, lit);
  // Aberta, a asa de trás sai de trás do corpo; fechada, passa na frente dele.
  const wrapped = look.far[0] < 20;
  if (!wrapped) wing(true);

  // A barra do manto, de penas compridas que balançam.
  layer((c) => {
    for (let i = 0; i < 9; i++) {
      const [u, v] = at(-13 + i * 4, 24);
      const angle = -1.95 + i * 0.1 - tuck * 0.3 + Math.sin(time * 2.4 + i * 0.8) * 0.05;
      feather(c, [u, v], angle, Math.max(4, Math.min((v - 1) / -Math.sin(angle) + tuck * 9, 21 + hash(i, 1) * 3 + tuck * 7)), 3.2, i % 2 ? NIGHT : SLATE, lit(i > 4)[i % 2 ? 1 : 2]!, 0.78);
    }
  }, false);
  layer((c) => part(c, [[...at(1, 24), 13], [...at(2, 36), 12.5], [...at(2, 46), 11]], WHITE, 2), false);
  layer((c) => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) {
      const [u, v] = at(-9 + i * 3.7 + (r % 2) * 1.8, 20 + r * 7);
      feather(c, [u, v], -1.9 + i * 0.1 - tuck * 0.15, Math.min(v, 11), 2.2, r % 2 ? WHITE : FAR);
    }
  });
  if (wrapped) wing(true);

  const horn = (far: boolean) => {
    const caps = HORN.slice(1).map(([X, Y, R], i): Cap => {
      const [x, y, r] = HORN[i]!;
      const side = far ? -1 : 1;
      return [...h(x * side, y), r, ...h(X * side, Y), R];
    });
    layer((c) => part(c, caps.slice(12), far ? DEEP.get(lit(true))! : lit(false), 0), false);
    layer((c) => part(c, caps.slice(0, 14), WHITE, 0));
  };
  horn(true);
  layer((c) => part(c, [[...h(0, 0), 10]], WHITE, 2));
  // Gola arrepiada em volta do rosto.
  layer((c) => {
    for (let i = 0; i < 13; i++) {
      const a = 3 + (3.4 * i) / 12;
      feather(c, h(Math.cos(a) * 6, Math.sin(a) * 5), a, 13 * (0.75 + 0.35 * hash(i, 7)), 2.2, WHITE);
    }
  });
  horn(false);
  drawStar(out, h(0, STAR), time, dazed, glow !== null);

  wing(false);
  // Peitoral de penas em ponta, por cima das asas.
  for (const [wide, long, white, n] of [[12.5, 17, false, 3], [8.5, 13, true, 2]] as const) {
    for (let i = n; i >= 0; i--) for (const side of i ? [-1, 1] : [1]) {
      const t = i / n;
      layer((c) => feather(c, h(side * t * wide, t * 2 - 4), -Math.PI / 2 + side * t * 0.42, long * (1.2 - t * 0.42), 3.3, white ? WHITE : NIGHT, white ? null : lit(side < 0)[2]!, 0.6), false);
    }
  }
  // O rosto é montado em pixels inteiros, igual dos dois lados do eixo.
  const [ax, ay] = h(0, 0).map(Math.round) as [number, number];
  FACE.forEach((row, j) => [...row].forEach((dot, i) => {
    if (dot === '.') return;
    for (const side of [1, -1]) put(out, ax + i * side, ay + FACE_TOP - j, dot === 'e' ? (dazed ? GREY[0]! : EYES.get(lit(side < 0))!) : INK[dot === 'g' && side < 0 ? 'q' : dot]!);
  }));
  if (look.sweep !== null) drawSweep(out, at(...SWEEP), look.sweep);
  return out;
}

const EYES = new Map<Tones, string>([[ICE, '#9ffcf6'], [GOLD, '#ffe99a']]);
/** De onde sai o risco do golpe. */
const SWEEP: P = [-1, 39];

type Lit = (far: boolean) => Tones;
type Place = (u: number, v: number) => P;

/** O astro roxo, com crateras e um brilho pontilhado que pulsa; chamando o tempo, ele pulsa mais forte. */
function drawStar(out: Cells, [u, v]: P, time: number, dazed: boolean, calling: boolean) {
  const [cx, cy] = [Math.round(u), Math.round(v)];
  const reach = 8.2 + Math.sin(time * (calling ? 11 : 3)) * 0.9 + (calling ? 1.2 : 0);
  if (!dazed) for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) {
    const d = Math.hypot(x, y);
    const k = key(cx + x, cy + y);
    const under = out.get(k);
    if (under !== undefined && under !== OUTLINE) {
      if (d < 13.5) out.set(k, kissed(under));
    } else if (under === undefined && d < reach && (x + y) % 2 === 0) out.set(k, ORB_GLOW[d < 7.3 ? 0 : 1]!);
  }
  const cells: Cells = new Map();
  part(cells, [[cx, cy, 5]], dazed ? GREY : ORB, 0);
  stack(out, cells, dazed ? OUTLINE : ORB_RIM, null);
  for (const [a, b] of [[-1, 1], [1, -1], [2, 1]] as const) put(out, cx + a, cy + b, dazed ? GREY[1]! : ORB[1]!);
}

/** Relógio de luz atrás da cabeça: aro e marcas das horas, que giram devagar. */
function drawClock(out: Cells, h: Place, time: number, lit: Lit) {
  const dot = (a: number, r: number, tone: number) => put(out, ...h(Math.cos(a) * r, CLOCK + Math.sin(a) * r), lit(Math.cos(a) < 0)[tone]!);
  for (let a = 0; a < Math.PI * 2; a += 0.03) dot(a, DIAL, 2);
  for (let i = 0; i < 12; i++) for (let k = DIAL - (i % 3 ? 3 : 5); k < DIAL + (i % 3 ? 0 : 3); k += 0.5) dot((i / 12) * Math.PI * 2 + time * 0.2, k, i % 3 ? 2 : 4);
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

const LIT = new Set([...NAILS.get(ICE)!, ...ORB, EYES.get(ICE)!]);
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
  drawSweep(cells, SWEEP, sweep);
  for (const [k, tone] of cells) at(uOf(k), vOf(k), tone === ICE[4] ? '#ffffff' : light);
}
