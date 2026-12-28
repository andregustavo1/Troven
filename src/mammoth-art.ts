import { key, part, put, stack, uOf, vOf, type Cap, type Cells } from './cells';
import { hash } from './flame';
import type { Plot } from './penguin';

/**
 * Desenho do mamute ancestral, montado a cada quadro como o do urso: `u` cresce para a frente
 * dele e `v` para cima, com a origem no chão.
 */
type Tones = readonly string[];
type P = readonly [u: number, v: number];
/** Pontos de uma peça comprida, cada um com o seu raio. */
type Chain = readonly (readonly [u: number, v: number, r: number])[];
type Limb = readonly [knee: P, foot: P];

export interface MammothPose {
  /** Quanto o corpo se ergue sobre as patas de trás e quanto a cabeça levanta, em radianos. */
  rear: number;
  tilt: number;
  /** Quanto o corpo se abaixa. */
  dip: number;
  trunk: Chain;
  /** Joelho e pé das patas da frente, a partir do ombro. */
  near: Limb;
  far: Limb;
  /** Para onde vão os pés de trás. */
  hind: number;
}

export interface MammothLook extends MammothPose {
  time: number;
  /** Fase da passada; nula parado. */
  stride: number | null;
  mask: boolean;
  /** Tamanho das presas: 1 na primeira fase. */
  tusks: number;
  dazed: boolean;
  /** Risco do golpe de presas, de 0 a 1. */
  sweep: number | null;
}

const HANGING: Chain = [[31, 45, 5.4], [35, 35, 4.6], [36, 25, 3.8], [34, 16, 3.2], [36, 10, 2.8], [41, 9, 2.4]];
const RAISED: Chain = [[31, 46, 5.4], [39, 47, 4.6], [46, 53, 3.8], [48, 60, 3.2], [44, 65, 2.7], [47, 68, 2.3]];
const TUCKED: Chain = [[31, 43, 5.4], [35, 36, 4.6], [35, 29, 3.8], [32, 24, 3.2], [28, 23, 2.8], [25, 26, 2.4]];
const STRAIGHT: Limb = [[1, -14], [1, -26]];

export const POSES = {
  rest: { rear: 0, tilt: 0, dip: 0, trunk: HANGING, near: STRAIGHT, far: STRAIGHT, hind: 0 },
  /** Antes do golpe de presas: a cabeça desce. */
  low: { rear: -0.05, tilt: -0.3, dip: 3, trunk: TUCKED, near: STRAIGHT, far: STRAIGHT, hind: -2 },
  slash: { rear: 0.08, tilt: 0.5, dip: 0, trunk: TUCKED, near: STRAIGHT, far: [[4, -11], [7, -23]], hind: -2 },
  stomp: { rear: 0.5, tilt: 0.24, dip: 0, trunk: RAISED, near: [[10, -13], [14, -27]], far: [[15, -3], [23, -15]], hind: 0 },
  landed: { rear: -0.08, tilt: -0.12, dip: 5, trunk: TUCKED, near: [[4, -12], [3, -26]], far: [[5, -12], [6, -26]], hind: -2 },
  charge: { rear: -0.05, tilt: -0.2, dip: 3, trunk: TUCKED, near: [[9, -12], [17, -25]], far: [[-5, -13], [-12, -25]], hind: -6 },
  /** Presas cravadas no chão. */
  dig: { rear: -0.13, tilt: -0.42, dip: 5, trunk: TUCKED, near: [[7, -12], [9, -26]], far: [[6, -12], [10, -26]], hind: -4 },
  stun: { rear: 0.12, tilt: 0.3, dip: 4, trunk: HANGING, near: [[-2, -13], [-6, -26]], far: [[5, -12], [8, -26]], hind: 3 },
  roar: { rear: 0.06, tilt: 0.34, dip: 0, trunk: RAISED, near: STRAIGHT, far: STRAIGHT, hind: 0 },
  fallen: { rear: -0.06, tilt: -0.1, dip: 22, trunk: [[31, 45, 5.4], [36, 38, 4.6], [41, 34, 3.8], [46, 32, 3.2], [51, 31, 2.8], [55, 31, 2.4]], near: [[10, -3], [20, -8]], far: [[12, -3], [24, -8]], hind: 6 },
} satisfies Record<string, MammothPose>;

const FUR = ['#3a121c', '#5a1f24', '#83322c', '#ab4d36', '#cf7347'];
const FAR = ['#280d15', '#3f151b', '#592322', '#733029', '#8c4031'];
const HAIR = ['#3a121c', '#5a1f24', '#83322c', '#bb5b3c', '#dd8552'];
const TUSK = ['#8d7a68', '#c7b697', '#e8dcc0', '#fff6e2', '#ffffff'];
const TUSK_FAR = ['#6b5a50', '#8f7d69', '#ab9880', '#c4b295', '#d5c6a9'];
const THROAT = ['#8f2036', '#d99a84', '#f3c9a4', '#ffe6c2', '#fff6e2'];
/** Máscara de pedra escura, com pintura dourada. */
const MASK = ['#10192c', '#1c2b47', '#2b4468', '#3f658f', '#6b98ba'];
const PAINT = '#f2bd42';
const NAIL = '#f1e8d2';
const OUTLINE = '#1d0911';
const SOFT = '#32101a';

/** De onde as presas saem. */
const ROOT = [27, 42] as const;
const NEAR_TUSK: Chain = [[27, 42, 5], [31, 29, 5.2], [40, 20, 4.8], [51, 20, 4.2], [59, 28, 3.4], [61, 39, 2.4], [58, 47, 1.2]];
/** A de trás é quebrada. */
const FAR_TUSK: Chain = [[31, 44, 4.4], [38, 34, 4.6], [47, 30, 4.4], [54, 31, 4]];
const NECK: P = [13, 47];
const HIPS: P = [-20, 20];
/** O corpo desenhado fica um pouco à frente do meio dele. */
const SHIFT = 3;

const turn = ([u, v]: P, [cu, cv]: P, a: number): P => {
  const [x, y] = [u - cu, v - cv];
  return [cu + x * Math.cos(a) - y * Math.sin(a), cv + x * Math.sin(a) + y * Math.cos(a)];
};

/** Leva pontos do corpo reto para o corpo na pose: o tronco gira nos quadris, e a cabeça, no pescoço. */
function frame({ rear, tilt, dip }: MammothPose, breath = 0) {
  const body = (u: number, v: number): P => {
    const [x, y] = turn([u, v], HIPS, rear);
    return [x, y - dip + breath * (v > 30 ? 1 : 0.3)];
  };
  return { body, head: (u: number, v: number): P => body(...turn([u, v], NECK, tilt)) };
}

/** Onde fica a garganta, a partir do meio do corpo. */
export function throatOf(pose: MammothPose): P {
  const { body, head } = frame(pose);
  const [a, b] = [body(15, 36), head(21, 39)];
  return [(a[0] + b[0]) / 2 + SHIFT, (a[1] + b[1]) / 2];
}

/** Ponta mais baixa das presas, onde a pedra é arrancada. */
export function tuskOf(pose: MammothPose, size: number): P {
  const [u, v] = frame(pose).head(ROOT[0] + 23 * size, ROOT[1] - 22 * size);
  return [u + SHIFT, Math.max(2, v)];
}

const caps = (points: Chain): Cap[] => points.slice(1).map(([X, Y, R], i) => [...points[i]!, X, Y, R] as Cap);

/** Curva suave que passa por todos os pontos. */
function smooth(points: Chain): Chain {
  const out: [number, number, number][] = [];
  const last = points.length - 1;
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(last, i + 2)]!];
    for (let k = 0; k < 4; k++) {
      const t = k / 4;
      const at = (n: 0 | 1 | 2) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3);
      out.push([at(0), at(1), at(2)]);
    }
  }
  out.push([...points[last]!]);
  return out;
}

const grow = (points: Chain, size: number): Chain =>
  points.map(([u, v, r]) => [ROOT[0] + (u - ROOT[0]) * size, ROOT[1] + (v - ROOT[1]) * size, r * (0.5 + size * 0.5)] as const);

/** Mechas de pelo comprido que caem de uma linha, cada uma afinando até a ponta. */
function strands(cells: Cells, from: P, to: P, long: number, seed: number, time: number) {
  const steps = Math.round(Math.abs(to[0] - from[0]));
  const wide = long > 9 ? 6 : 4;
  for (let i = 0; i <= steps; i++) {
    const t = i / Math.max(1, steps);
    const u = Math.round(from[0] + (to[0] - from[0]) * t);
    const v = Math.round(from[1] + (to[1] - from[1]) * t);
    const lock = Math.floor(i / wide);
    const across = (i % wide) / (wide - 1);
    const len = long * (0.65 + hash(lock, seed) * 0.35) * (1 - Math.abs(across - 0.4) ** 1.5 * 1.3);
    const sway = Math.sin(time * 3 + lock) * 0.8;
    const tone = across < 0.2 ? 1 : across > 0.75 ? 3 : 2;
    for (let k = 0; k < len; k++) put(cells, u + (k > len * 0.6 ? sway : 0), v - k, HAIR[k > len - 2 ? tone - 1 : tone]!);
  }
}

function leg(at: P, knee: P, foot: P, r: number, tones: Tones): Cells {
  const cells: Cells = new Map();
  const [x, end] = foot;
  const y = Math.max(1.5, end - 3.5);
  part(cells, [[...at, r + 2, ...knee, r - 0.2], [...knee, r - 0.2, x, y + 5, r - 0.2], [x, y + 4, r - 0.2, x + 0.6, y, r + 0.6]], tones, 1.5);
  const sole = Math.max(0, Math.round(y - r + 0.5));
  for (let i = 0; i < 3; i++) for (const w of [0, 1]) for (const h of [0, 1]) put(cells, x + r - 6 + i * 3 + w, sole + h, h ? TUSK[2]! : NAIL);
  return cells;
}

/** A máscara, com `at` levando cada ponto da cabeça ao lugar dele. */
function maskCells(at: (u: number, v: number) => P): Cells {
  const cells: Cells = new Map();
  part(cells, [[...at(24, 61), 6, ...at(27, 50), 7], [...at(27, 50), 6.6, ...at(33, 42), 4.6]], MASK, 0);
  const [x, y] = at(27, 51);
  for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, b * 1.15) < 3.3) put(cells, x + a, y + b, '#1a0d14');
  for (let i = 0; i < 9; i++) {
    const [u, v] = at(25.5 + i * 0.1, 66 - i);
    for (const w of [0, 1]) put(cells, u + w, v, PAINT);
  }
  for (const low of [0, 3]) for (let i = 0; i < 5; i++) put(cells, ...at(29 + i, 46 - low - i * 0.4), PAINT);
  for (const [a, b] of [[20, 63], [21, 62], [21, 61], [22, 60], [22, 59]] as const) put(cells, ...at(a, b), MASK[0]!);
  return cells;
}

function compose(look: MammothLook): Cells {
  const { time, stride, tusks } = look;
  const out: Cells = new Map();
  const { body: B, head: H } = frame(look, stride === null ? Math.sin(time * 4) * 0.5 : Math.abs(Math.sin(stride)) * 1.4 - 0.7);
  const layer = (cells: Cells, soft: boolean) => stack(out, cells, OUTLINE, soft ? SOFT : null);
  const map = (at: typeof B, points: Chain): Chain => points.map(([u, v, r]) => [...at(u, v), r] as const);
  const walk = (phase: number): P => (stride === null ? [0, 0] : [Math.cos(stride + phase) * 5, Math.max(0, -Math.sin(stride + phase)) * 5]);

  const front = (u: number, [knee, foot]: Limb, r: number, tones: Tones, phase: number) => {
    const at = B(u, 31);
    const [du, dv] = walk(phase);
    return leg(at, [at[0] + knee[0] + du * 0.5, Math.max(8, at[1] + knee[1] + dv * 0.5)], [at[0] + foot[0] + du, Math.max(5, at[1] + foot[1]) + dv], r, tones);
  };
  const back = (u: number, shift: number, r: number, tones: Tones, phase: number) => {
    const [du, dv] = walk(phase);
    return leg([u, Math.max(8, 27 - look.dip)], [u + 2 + (shift + du) * 0.5, Math.max(8, 16 - look.dip * 0.4) + dv * 0.5], [u - 1 + shift + du, 5 + dv], r, tones);
  };

  // Do fundo para a frente.
  layer(back(-13, look.hind + 2, 6.4, FAR, 1.6), false);
  layer(front(14, look.far, 6, FAR, Math.PI), false);
  const farTusk: Cells = new Map();
  part(farTusk, caps(map(H, smooth(grow(FAR_TUSK, tusks)))), TUSK_FAR, 0);
  layer(farTusk, false);

  const tail: Cells = new Map();
  part(tail, caps(map(B, [[-33, 42, 2.4], [-39, 35, 1.8], [-40, 27, 1.5]])), FUR, 0);
  const [tu, tv] = B(-41, 28);
  strands(tail, [tu, tv], [tu + 3, tv], 9, 4, time);
  layer(tail, false);

  const trunkBody: Cells = new Map();
  part(trunkBody, [[...B(-20, 36), 15.5], [...B(-7, 37), 16], [...B(4, 43), 17], [...B(3, 52), 11]], FUR, 2.6);
  // O pescoço liga o ombro à cabeça.
  part(trunkBody, [[...B(6, 44), 14, ...H(18, 45), 10.5]], FUR, 2.2, false);
  layer(trunkBody, false);
  drawWounds(out, B);

  // Ponto fraco: a garganta clara, embaixo da cabeça, com uma cicatriz.
  const throat: Cells = new Map();
  part(throat, [[...B(15, 36), 6.4, ...H(21, 39), 6.4]], THROAT, 1.2, false);
  for (const [k, color] of throat) if (out.has(k)) out.set(k, color);
  const [cu, cv] = throatOf(look);
  for (const [a, b] of [[-3, 2], [-2, 1], [-1, 1], [0, 0], [1, -1], [2, -1], [0, 2], [1, 1], [-1, -1], [-2, -2]] as const) put(out, cu - SHIFT + a, cv + b, THROAT[0]!);

  layer(back(-22, look.hind, 7.4, FUR, Math.PI * 1.5), true);
  layer(front(5, look.near, 7, FUR, 0), true);
  // A franja da barriga cobre o alto das pernas.
  const fringe: Cells = new Map();
  strands(fringe, B(-31, 30), B(-8, 25), 20, 1, time);
  strands(fringe, B(-8, 25), B(10, 29), 18, 2, time);
  for (const [k, color] of fringe) out.set(k, color);

  const nose: Cells = new Map();
  const curve = smooth(look.trunk);
  part(nose, caps(map(H, curve)), FUR, 0.6);
  for (let i = 5; i < curve.length - 1; i += 2) {
    const [u, v, r] = curve[i]!;
    const [nu, nv] = curve[i + 1]!;
    const long = Math.hypot(nu - u, nv - v) || 1;
    for (let o = -r + 1; o < r * 0.4; o++) {
      const [x, y] = H(u - ((nv - v) / long) * o, v + ((nu - u) / long) * o);
      if (nose.has(key(Math.round(x), Math.round(y)))) put(nose, x, y, FUR[1]!);
    }
  }
  layer(nose, true);

  const skull: Cells = new Map();
  part(skull, [[...H(22, 50), 11.5], [...H(20, 59), 8.5], [...H(29, 45), 7]], FUR, 1.8);
  for (let i = 0; i < 7; i++) {
    const [u, v] = H(12 + i * 2.4, 66 - Math.abs(i - 3) * 0.9);
    for (let k = 0; k < 4 + hash(i, 8) * 4; k++) put(skull, u - k * 0.7, v - 1 + (k < 3 ? k * 0.7 : 2.1 - (k - 3) * 0.6), HAIR[k % 2 ? 2 : 3]!);
  }
  layer(skull, true);
  if (look.mask) layer(maskCells(H), true);
  drawEye(out, H, look);

  const ear: Cells = new Map();
  part(ear, [[...H(12, 54), 4.6, ...H(9, 46), 3.4]], FAR, 1.4);
  strands(ear, H(6, 44), H(12, 44), 5, 6, time);
  layer(ear, true);

  const tusk: Cells = new Map();
  const bend = smooth(grow(NEAR_TUSK, tusks));
  part(tusk, caps(map(H, bend)), TUSK, 0);
  // Anéis pintados.
  for (const i of [5, 6, 10]) {
    const [u, v, r] = bend[i]!;
    const [before, after] = [bend[i - 1]!, bend[i + 1]!];
    const long = Math.hypot(after[0] - before[0], after[1] - before[1]);
    const [x, y] = H(u, v);
    const [dx, dy] = turn([(after[0] - before[0]) / long, (after[1] - before[1]) / long], [0, 0], look.tilt + look.rear);
    for (let a = -r - 1; a <= r + 1; a++) {
      for (let b = -r - 1; b <= r + 1; b++) {
        if (Math.abs(a * dx + b * dy) < 0.8 && tusk.has(key(Math.round(x + a), Math.round(y + b)))) put(tusk, x + a, y + b, i === 6 ? '#8f2036' : '#d8343c');
      }
    }
  }
  layer(tusk, true);
  // Pelo sobre a raiz da presa.
  const [ru, rv] = H(27, 43);
  const cover: Cells = new Map();
  strands(cover, [ru - 6, rv + 4], [ru + 5, rv + 4], 6, 9, time);
  for (const [k, color] of cover) out.set(k, color);

  if (look.sweep !== null) drawSweep(out, B(...NECK), look.sweep, tusks);
  return out;
}

/** Brasa no fundo da máscara; sem ela, o olho em chamas e as cicatrizes. */
function drawEye(out: Cells, H: (u: number, v: number) => P, { mask, dazed, time }: MammothLook) {
  const [x, y] = H(27, 51).map(Math.round) as [number, number];
  if (dazed) {
    for (const [a, b] of [[-1, 1], [0, 0], [1, 0], [2, 1]] as const) put(out, x + a, y + b, mask ? '#d8343c' : OUTLINE);
    return;
  }
  if (mask) {
    for (const [a, b, color] of [[0, 0, '#ffd25a'], [1, 0, '#ff8a3a'], [0, -1, '#ff8a3a'], [1, -1, '#d8343c']] as const) put(out, x + a, y + b, color);
    return;
  }
  for (let i = 0; i < 9; i++) if (i < 3 || i > 5) for (const w of [0, 1]) put(out, x - 2 + i * 0.5 + w, y + 6 - i * 1.4, w ? '#d99a84' : '#8f2036');
  for (let b = -2; b < 10; b++) {
    for (let a = -4; a < 5; a++) {
      const sway = b > 0 ? Math.sin(b * 0.8 + time * 9) * b * 0.14 : 0;
      const d = Math.hypot((a + b * 0.3 - sway) / 2.5, b > 0 ? b / (6 + Math.sin(time * 13) * 1.5) : b / 2);
      if (d < 1) put(out, x + a, y + b, d < 0.35 ? '#fff6c2' : d < 0.6 ? '#ffd25a' : d < 0.82 ? '#ff8a3a' : '#d8343c');
    }
  }
}

/** Lanças quebradas de quem tentou antes. */
function drawWounds(out: Cells, B: (u: number, v: number) => P) {
  for (const [u, v, a, long] of [[-24, 50, 2.2, 15], [-14, 53, 1.8, 19], [-19, 40, 2.6, 12]] as const) {
    for (let k = -2; k <= long; k += 0.5) {
      const [x, y] = B(u + Math.cos(a) * k, v + Math.sin(a) * k);
      for (const w of [0, 1]) put(out, x + w, y, k > long - 2 ? '#d9b98a' : k > 1 && k < 3 ? (w ? '#9c2036' : '#d8343c') : w ? '#2a1c22' : '#6e4a34');
    }
  }
}

/** Riscos em arco que sobem com as presas. */
function drawSweep(out: Cells, [cu, cv]: P, at: number, size: number) {
  const end = -0.95 + Math.min(1, at / 0.5) * 1.75;
  const start = -0.95 + Math.max(0, (at - 0.3) / 0.7) * 1.75;
  for (let k = 0; k < 4; k++) {
    const r = 20 + 34 * size - k * 5;
    for (let a = start; a < end; a += 0.012) {
      const u = cu + Math.cos(a) * r;
      const v = cv + Math.sin(a) * r;
      if (v < 0 || out.has(key(Math.round(u), Math.round(v)))) continue;
      put(out, u, v, end - a < 0.7 ? '#ffffff' : '#ecdcc4');
    }
  }
}

/** O último desenho, reaproveitado até a próxima pose: 30 por segundo bastam. */
let last: { look: MammothLook; cells: Cells } | null = null;

function cached(look: MammothLook): Cells {
  const same = last && look.time >= last.look.time && look.time - last.look.time < 1 / 31
    && look.mask === last.look.mask && look.dazed === last.look.dazed;
  if (!same) last = { look, cells: compose(look) };
  return last!.cells;
}

/** Desenha o mamute em `x`; `tint` muda a cor de cada ponto e `gone`, de 0 a 1, o desfaz em pó. */
export function drawMammoth(plot: Plot, x: number, groundY: number, facing: 1 | -1, look: MammothLook, tint: ((color: string) => string) | null, gone = 0) {
  const ox = Math.round(x);
  for (const [k, color] of cached(look)) {
    const u = uOf(k) + SHIFT;
    const v = vOf(k);
    let shown = tint ? tint(color) : color;
    if (gone > 0) {
      const left = hash(u, v) * 0.6 + (1 - v / 60) * 0.4 - gone * 1.1;
      if (left < 0) continue;
      if (left < 0.12) shown = '#e8dcc0';
    }
    plot(ox + (facing > 0 ? u : -u - 1), groundY - 1 - v, shown);
  }
}

/** Meio da máscara na cabeça, a partir do meio do corpo. */
export function maskOf(pose: MammothPose): P {
  const [u, v] = frame(pose).head(27, 52);
  return [u + SHIFT, v];
}

/** A máscara solta, girando; `gone` a desfaz. */
export function drawMask(plot: Plot, x: number, y: number, angle: number, facing: 1 | -1, gone: number) {
  const cells: Cells = new Map();
  // `put` não desenha abaixo do chão: monta no alto e desce depois.
  stack(cells, maskCells((u, v) => { const [a, b] = turn([u, v], [27, 52], angle); return [a - 27, b - 52 + 40]; }), OUTLINE, null);
  for (const [k, color] of cells) {
    if (gone > 0 && hash(uOf(k), vOf(k)) < gone) continue;
    const up = vOf(k) - 40;
    plot(Math.round(x) + (facing > 0 ? uOf(k) : -uOf(k) - 1), Math.round(y) - up, color);
  }
}
