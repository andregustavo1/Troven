import { key, part, put, stack, uOf, vOf, type Cap, type Cells } from './cells';
import { hash, noise } from './flame';
import type { Plot } from './penguin';

/** Desenho do lobo, montado a cada quadro como o do urso: `u` cresce para a frente dele e `v` para cima. */
type P = readonly [u: number, v: number];
/** Joelho, jarrete e pé, medidos a partir do meio do corpo no chão. */
type Leg = readonly [knee: P, hock: P, foot: P];

export interface WolfPose {
  /** Quanto o corpo se ergue sobre as patas de trás, em radianos, e quanto se abaixa. */
  pitch: number;
  drop: number;
  head: P;
  /** Boca aberta, de 0 a 1. */
  open: number;
  tail: number;
  hindNear: Leg;
  hindFar: Leg;
  foreNear: Leg;
  foreFar: Leg;
}

export interface WolfLook extends WolfPose {
  time: number;
  stride: number | null;
  dazed: boolean;
  /** Quanto do corpo ainda é só aura, a partir da cauda: 0 inteiro, 2 sumido. */
  fade: number;
}

const REST: WolfPose = {
  pitch: 0, drop: 0, head: [0, 0], open: 0, tail: 0,
  hindNear: [[-11, 15], [-19, 9], [-16, 2]], hindFar: [[-6, 15], [-13, 9], [-9, 2]],
  foreNear: [[10, 13], [11, 7], [13, 2]], foreFar: [[17, 13], [18, 7], [20, 2]],
};
export const WOLF_POSES = {
  rest: REST,
  low: {
    ...REST, pitch: -0.2, drop: 5, head: [4, -7], open: 0.35, tail: 0.7,
    hindNear: [[-10, 13], [-20, 9], [-18, 2]], foreNear: [[14, 10], [17, 6], [21, 2]], foreFar: [[20, 10], [24, 6], [28, 2]],
  },
  leap: {
    pitch: 0.12, drop: -6, head: [4, 0], open: 1, tail: 0.3,
    hindNear: [[-20, 20], [-28, 17], [-34, 12]], hindFar: [[-16, 20], [-24, 19], [-30, 17]],
    foreNear: [[17, 22], [24, 20], [31, 18]], foreFar: [[21, 26], [28, 26], [35, 25]],
  },
  /** Erguido, com as garras no alto. */
  rear: {
    pitch: 0.42, drop: -3, head: [2, 0], open: 1, tail: 0.1,
    hindNear: [[-10, 16], [-18, 11], [-14, 4]], hindFar: [[-5, 16], [-12, 11], [-7, 4]],
    foreNear: [[21, 30], [29, 32], [35, 27]], foreFar: [[23, 36], [31, 41], [38, 39]],
  },
  /** As garras acabaram de descer. */
  swipe: {
    pitch: -0.12, drop: 3, head: [5, -5], open: 0.8, tail: 0.5,
    hindNear: [[-9, 15], [-18, 10], [-16, 2]], hindFar: [[-4, 15], [-11, 9], [-8, 2]],
    foreNear: [[19, 13], [26, 9], [33, 4]], foreFar: [[22, 14], [29, 10], [37, 5]],
  },
  stun: { ...REST, pitch: 0.1, drop: 3, head: [-3, 3], open: 0.5, tail: -0.4 },
  fallen: {
    pitch: -0.08, drop: 15, head: [5, -11], open: 0.3, tail: -0.1,
    hindNear: [[-14, 5], [-23, 4], [-29, 2]], hindFar: [[-8, 6], [-17, 4], [-22, 2]],
    foreNear: [[17, 6], [24, 4], [31, 2]], foreFar: [[21, 7], [29, 5], [36, 2]],
  },
} satisfies Record<string, WolfPose>;

interface WolfDesign {
  fur: string[];
  far: string[];
  mane: string[];
  muzzle: string[];
  /** Da mais fria à mais quente. */
  aura: string[];
  eye: string;
  outline: string;
  soft: string;
  marks: 'embers' | 'paint' | 'bone';
}

/** Os três lobos da aventura. */
export const WOLF_DESIGNS = {
  /** Sombra: preto, com rachaduras em brasa e aura vermelha. */
  shadow: {
    fur: ['#0c0a14', '#17131f', '#241d30', '#372c45', '#54425f'], far: ['#08070e', '#0f0c16', '#181320', '#221a2c', '#2f2438'],
    mane: ['#0c0a14', '#1b1525', '#2c2239', '#6a2a3a'], muzzle: ['#17131f', '#241d30', '#372c45', '#4f3e5c', '#6a5674'],
    aura: ['#5c0f24', '#b01c34', '#ff4a50', '#ffb08a'], eye: '#ff4a50', outline: '#050409', soft: '#050409', marks: 'embers',
  },
  /** Espírito: branco, com marcas pintadas e aura roxa. */
  spirit: {
    fur: ['#6a6f96', '#98a0c4', '#c3cae4', '#e6eaf8', '#ffffff'], far: ['#4a4e74', '#646a92', '#8188ae', '#9ba2c4', '#b4bad6'],
    mane: ['#6a6f96', '#a5add0', '#d8def2', '#ffffff'], muzzle: ['#98a0c4', '#c3cae4', '#e6eaf8', '#ffffff', '#ffffff'],
    aura: ['#3a1688', '#7a2fe0', '#b45cff', '#e2b4ff'], eye: '#b45cff', outline: '#262544', soft: '#6a6f96', marks: 'paint',
  },
  /** Caçador: cinza, com máscara de osso, coleira de corrente partida e aura verde. */
  hunter: {
    fur: ['#20242c', '#363d49', '#525b6a', '#76818f', '#a1abb5'], far: ['#171a21', '#252a34', '#363d49', '#485160', '#5b6675'],
    mane: ['#20242c', '#363d49', '#5d6776', '#929ca8'], muzzle: ['#525b6a', '#8a949f', '#b9c0c6', '#dde1e2', '#f6f6f2'],
    aura: ['#06443f', '#0e8a72', '#2fd6a0', '#a8ffd8'], eye: '#2fd6a0', outline: '#101218', soft: '#20242c', marks: 'bone',
  },
} satisfies Record<string, WolfDesign>;
export type WolfKind = keyof typeof WOLF_DESIGNS;

const HIPS: P = [-14, 22];
const turn = ([u, v]: P, [cu, cv]: P, a: number): P => {
  const [x, y] = [u - cu, v - cv];
  return [cu + x * Math.cos(a) - y * Math.sin(a), cv + x * Math.sin(a) + y * Math.cos(a)];
};
/** Leva pontos do corpo parado para o corpo na pose. */
const place = ({ pitch, drop }: WolfPose) => (u: number, v: number): P => {
  const [x, y] = turn([u, v], HIPS, pitch);
  return [x, y - drop];
};

/** Meio da cabeça, a partir do meio do corpo no chão. */
export function wolfHead(pose: WolfPose): P {
  const [u, v] = place(pose)(28, 38);
  return [u + pose.head[0], v + pose.head[1]];
}

/** Meio do peito e do pescoço. */
export const wolfNeck = (pose: WolfPose): P => place(pose)(12, 33);

/** Tufo de pelo que sai de um ponto e afina até a ponta. */
function spike(cells: Cells, [u, v]: P, angle: number, long: number, thick: number, tones: readonly string[]) {
  for (let k = 0; k <= long; k += 0.5) {
    const r = thick * (1 - k / long);
    const a = angle + 0.25 * (k / long);
    for (let o = -r; o <= r; o += 0.5) {
      put(cells, u + Math.cos(a) * k - Math.sin(a) * o, v + Math.sin(a) * k + Math.cos(a) * o, tones[k > long - 2 ? 3 : o > r * 0.2 ? 2 : o < -r * 0.5 ? 0 : 1]!);
    }
  }
}

function triangle(cells: Cells, a: P, b: P, c: P, color: string) {
  const side = (p: P, q: P, r: P) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  for (let v = Math.floor(Math.min(a[1], b[1], c[1])); v <= Math.max(a[1], b[1], c[1]); v++) {
    for (let u = Math.floor(Math.min(a[0], b[0], c[0])); u <= Math.max(a[0], b[0], c[0]); u++) {
      const s = [side([u, v], a, b), side([u, v], b, c), side([u, v], c, a)];
      if (s.every((n) => n >= 0) || s.every((n) => n <= 0)) put(cells, u, v, color);
    }
  }
}

/** A aura que sobe de um pé. */
function exhale(cells: Cells, [pu, pv]: P, time: number, tones: readonly string[]) {
  const size = 6.2;
  const tall = size * 2.1;
  for (let v = -3; v < tall + 3; v++) {
    if (pv + v < 0) continue;
    for (let u = -9; u <= 9; u++) {
      const up = Math.max(0, v);
      const sway = Math.sin(up * 0.45 - time * 9 + pu) * up * 0.16 + up * 0.18;
      const heat = 1 - Math.hypot((u + sway) / size, v > 0 ? v / tall : v / (size * 0.7));
      if (heat <= 0) continue;
      const e = heat * 1.35 - noise((pu + u) / 2.4, (pv + v) / 3 - time * 12) * 0.75;
      if (e >= 0.05) put(cells, pu + u, pv + v, tones[e > 0.85 ? 3 : e > 0.45 ? 2 : e > 0.2 ? 1 : 0]!);
    }
  }
}

function compose(kind: WolfKind, look: WolfLook): Cells {
  const d: WolfDesign = WOLF_DESIGNS[kind];
  const { time, stride, fade } = look;
  if (fade >= 2) return new Map();
  const out: Cells = new Map();
  const breath = stride === null ? Math.sin(time * 4) * 0.4 : Math.abs(Math.sin(stride)) * 1.2;
  const base = place(look);
  const B = (u: number, v: number): P => {
    const [x, y] = base(u, v);
    return [x, y + breath * (v > 24 ? 1 : 0.4)];
  };
  const H = (u: number, v: number): P => {
    const [x, y] = B(u, v);
    return [x + look.head[0], y + look.head[1]];
  };
  const layer = (cells: Cells, soft: boolean) => stack(out, cells, d.outline, soft ? d.soft : null);
  const feet: P[] = [];

  const leg = (hip: P, [knee, hock, foot]: Leg, front: boolean, far: boolean, phase: number) => {
    const cells: Cells = new Map();
    const at = B(...hip);
    const [du, dv] = stride === null ? [0, 0] : [Math.cos(stride + phase) * 6, Math.max(0, -Math.sin(stride + phase)) * 5];
    const a: P = [knee[0] + du * 0.4, knee[1] + dv * 0.4];
    const b: P = [hock[0] + du * 0.75, hock[1] + dv];
    const f: P = [foot[0] + du, foot[1] + dv];
    part(cells, [
      [...at, front ? 5 : 6.6, ...a, front ? 3.3 : 4], [...a, front ? 3 : 3.4, ...b, 2.2],
      [...b, 2.1, f[0] - 1, f[1] + 0.6, 2.2], [f[0] - 1, f[1], 2.3, f[0] + 2.5, f[1] - 0.2, 2],
    ], far ? d.far : d.fur, 0.6);
    spike(cells, b, Math.PI * 0.85, 4, 1.4, far ? d.far : d.mane);
    for (const k of [0, 2, 4]) for (const w of front ? [0, 1] : [0]) put(cells, f[0] + 1 + k + w, f[1] - 2, '#efe6d2');
    feet.push(f);
    return cells;
  };

  layer(leg([-13, 24], look.hindFar, false, true, Math.PI), false);
  layer(leg([14, 24], look.foreFar, true, true, 0), false);

  const tail: Cells = new Map();
  const [tu, tv] = B(-21, 27);
  const chain = [2.2, 3.8, 4.8, 3.6, 0.8].map((r, i) => {
    const t = i / 4;
    return [tu - t * 21, Math.max(r, tv - 1 + (look.tail * 14 - 7) * t + Math.sin(t * 3 + time * 3) * 2.5), r] as const;
  });
  part(tail, chain.slice(1).map((c, i) => [...chain[i]!, ...c] as Cap), d.fur, 2.2);
  for (const [u, v] of chain.slice(1, 4)) spike(tail, [u, v - 1], Math.PI * 1.12, 8, 2, d.mane);
  layer(tail, false);

  const body: Cells = new Map();
  part(body, [
    [...B(-15, 25), 8], [...B(-4, 26), 7.4], [...B(9, 27), 10.4],
    [...B(9, 27), 9.5, ...B(18 + look.head[0] * 0.6, 34 + look.head[1] * 0.6), 7],
  ], d.fur, 1.8);
  layer(body, false);
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 5; k++) {
      const [u, v] = B(-3 + i * 3 - k * 0.3, 24 - k);
      if (out.has(key(Math.round(u), Math.round(v)))) put(out, u, v, d.fur[1]!);
    }
  }
  layer(leg([-15, 25], look.hindNear, false, false, 0), true);
  layer(leg([9, 24], look.foreNear, true, false, Math.PI), true);

  // Juba em lâminas, do lombo ao pescoço.
  const mane: Cells = new Map();
  for (let i = 0; i < 6; i++) spike(mane, B(-16 + i * 4.2, 33 + Math.max(0, i - 3) * 1.5), Math.PI - 0.55 + look.pitch, 6 + i * 0.8, 2.2, d.mane);
  for (let i = 0; i < 5; i++) spike(mane, H(15.5 + i * 1.1, 41 - i * 3.4), Math.PI - 0.35 + i * 0.25 + look.pitch, 12 - i * 0.6, 2.8, d.mane);
  layer(mane, true);

  drawHead(out, d, H, look, layer);
  drawMarks(out, d, B, H, look);

  const all: Cells = new Map();
  for (const [u, v] of feet) exhale(all, [u, v - 1], time, d.aura);
  const flicker = Math.floor(time * 9);
  for (const [k, color] of out) {
    // A aura também cobre as pontas das patas.
    const covered = all.has(k) && feet.some(([u, v]) => Math.hypot(uOf(k) - u, vOf(k) - v) < 5.5) && hash(uOf(k), vOf(k) + flicker) < 0.8;
    if (!covered) all.set(k, color);
  }
  if (!look.dazed) {
    const [eu, ev] = H(27, 40);
    for (let i = 1; i < 9; i++) put(all, eu - i, ev + i * 0.35 + Math.sin(i * 0.8 + time * 8) * 0.7, d.aura[i < 3 ? 2 : i < 6 ? 1 : 0]!);
  }
  if (fade > 0) dissolve(all, d.aura, fade);
  return all;
}

function drawHead(out: Cells, d: WolfDesign, H: (u: number, v: number) => P, { open, dazed }: WolfLook, layer: (cells: Cells, soft: boolean) => void) {
  const head: Cells = new Map();
  const ear = (u: number, tones: string[]) => {
    triangle(head, H(u - 3, 41), H(u + 3, 42), H(u - 4, 53), tones[2]!);
    triangle(head, H(u - 3, 42), H(u - 1, 42), H(u - 4, 53), tones[1]!);
  };
  ear(27, d.far);
  part(head, [[...H(25, 35), 3.2, ...H(34 - open * 2, 32.5 - open * 5), 1.7]], d.muzzle, 0, false);
  if (open > 0.2) triangle(head, H(27, 36), H(37, 34.5), H(33 - open * 2, 33 - open * 4.5), '#5a1024');
  part(head, [[...H(22, 38), 6.8, ...H(26, 39), 5.2], [...H(27, 38), 4.6, ...H(37, 36), 2.3]], d.fur, 0.6);
  part(head, [[...H(29, 35.6), 2, ...H(37, 35), 1.6]], d.muzzle, 0, false);
  ear(22, d.fur);
  layer(head, true);
  if (open > 0.2) for (const [u, long] of [[36, 3], [33, 2], [30, 2]] as const) for (let k = 0; k < long; k++) put(out, ...H(u, 33.4 - k), '#fff6e2');
  else for (let i = 0; i < 8; i++) put(out, ...H(30 + i, i < 2 ? 34.6 : 34), d.outline);
  if (open > 0.6) for (const u of [31, 28.5]) for (const k of [0, 1]) put(out, ...H(u - open, 34.5 - open * 4.6 + k + (31 - u) * 0.5), '#fff6e2');
  for (const [a, b] of [[38, 37], [39, 37], [39, 36], [38, 38]] as const) put(out, ...H(a, b), '#0a0810');
  if (dazed) for (const a of [27, 28, 29]) put(out, ...H(a, 40), d.outline);
  else for (const [a, b, c] of [[28, 41, d.outline], [29, 41, d.outline], [30, 40, d.outline], [27, 40, d.eye], [28, 40, d.eye], [29, 40, d.aura[3]!], [29, 39, d.eye], [28, 39, d.eye]] as const) put(out, ...H(a, b), c);
}

function drawMarks(out: Cells, d: WolfDesign, B: (u: number, v: number) => P, H: (u: number, v: number) => P, { head, time, dazed }: WolfLook) {
  if (d.marks === 'embers') {
    // Rachaduras em brasa no ombro e no flanco.
    const lines: P[][] = [[[4, 33], [7, 30], [6, 27], [10, 24], [9, 21]], [[-17, 30], [-14, 27], [-16, 24], [-13, 21]]];
    for (const line of lines) {
      line.slice(1).forEach(([x, y], i) => {
        const [u, v] = line[i]!;
        for (let t = 0; t <= 1; t += 0.15) put(out, ...B(u + (x - u) * t, v + (y - v) * t), d.aura[t > 0.4 && t < 0.7 ? 3 : 2]!);
      });
    }
  } else if (d.marks === 'paint') {
    // Espiral no ombro, listras na anca e lua na testa.
    for (let a = 0; a < 11; a += 0.18) put(out, ...B(8 + Math.cos(a) * (0.6 + a * 0.42), 27 + Math.sin(a) * (0.6 + a * 0.42)), d.aura[a > 7 ? 1 : 2]!);
    for (const u of [-18, -14.5, -11]) for (let k = 0; k < 7; k++) put(out, ...B(u + k * 0.4, 31 - k), d.aura[1]!);
    for (const [a, b] of [[24, 44], [23, 43], [23, 42], [24, 41]] as const) put(out, ...H(a, b), d.aura[1]!);
  } else {
    const bone: Cells = new Map();
    part(bone, [[...H(24, 42), 3.4, ...H(36, 38.4), 2]], ['#8d7a68', '#b9a68c', '#dccdb0', '#f1e8d2', '#fffaf0'], 0);
    stack(out, bone, d.outline, d.soft);
    const eye = dazed ? '#0a0810' : d.eye;
    for (const [a, b, c] of [[27, 41, '#0a0810'], [28, 41, eye], [29, 41, dazed ? eye : d.aura[3]!], [28, 40, eye], [27, 40, '#0a0810'], [29, 40, '#0a0810'], [33, 39, '#8d7a68'], [34, 38, '#8d7a68']] as const) put(out, ...H(a, b), c);
    const collar: Cells = new Map();
    for (let k = -9; k <= 8; k += 0.5) for (const w of [0, 1, 2]) put(collar, ...B(15 + w - k * 0.45 + head[0] * 0.4, 32 + k * 0.75 + head[1] * 0.4), ['#4a3038', '#7a4a44', '#9c6650'][w]!);
    for (const [k, color] of collar) if (out.has(k)) out.set(k, color);
    const [cu, cv] = B(19 + head[0] * 0.4, 25 + head[1] * 0.4);
    for (let i = 0; i < 4; i++) {
      for (const [a, b] of [[0, 0], [1, 0], [0, -1], [1, -1]] as const) {
        if (i % 2 || a !== b) put(out, cu + a + Math.sin(time * 4 + i) * 0.6, cv - i * 2 + b, i % 2 ? '#c9cddb' : '#747a96');
      }
    }
  }
}

/** Troca o corpo por aura, da cauda para a cabeça, e depois a apaga. */
function dissolve(cells: Cells, aura: readonly string[], fade: number) {
  const shift = (fade - 1) * 1.7;
  for (const k of [...cells.keys()]) {
    const u = uOf(k);
    const v = vOf(k);
    const solid = (u + 26) / 34 + (hash(u >> 1, v >> 1) - 0.5) * 0.7 - shift;
    if (solid < 0.15) cells.delete(k);
    else if (solid < 0.75) cells.set(k, aura[solid < 0.32 ? 0 : solid < 0.5 ? 1 : 2]!);
  }
}

/** O último desenho de cada lobo ou cópia, reaproveitado até a próxima pose: 30 por segundo bastam. */
export interface WolfSprite { look: WolfLook; cells: Cells }

/**
 * Desenha o lobo em `x`, a `up` pixels do chão; `tint` muda a cor de cada ponto e `gone`, de 0 a 1, o desfaz.
 * Devolve o desenho, para ser passado de novo em `last` no quadro seguinte.
 */
export function drawWolf(plot: Plot, x: number, groundY: number, facing: 1 | -1, kind: WolfKind, look: WolfLook, tint: ((color: string) => string) | null, last: WolfSprite | null, up = 0, gone = 0): WolfSprite {
  const same = last && look.time >= last.look.time && look.time - last.look.time < 1 / 31
    && look.dazed === last.look.dazed && Math.abs(look.fade - last.look.fade) < 0.1;
  const sprite = same ? last : { look, cells: compose(kind, look) };
  const { aura } = WOLF_DESIGNS[kind];
  const ox = Math.round(x);
  for (const [k, color] of sprite.cells) {
    const u = uOf(k);
    const v = vOf(k);
    let shown = tint ? tint(color) : color;
    if (gone > 0) {
      const left = hash(u, v) * 0.6 + (1 - v / 40) * 0.4 - gone * 1.1;
      if (left < 0) continue;
      if (left < 0.15) shown = aura[2]!;
    }
    plot(ox + (facing > 0 ? u : -u - 1), groundY - 1 - v - Math.round(up), shown);
  }
  return sprite;
}

/** Garra ou presa solta, apontada para `angle`, com um rastro de aura. */
export function drawShard(plot: Plot, x: number, y: number, angle: number, fang: boolean, time: number, aura: readonly string[]) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (let k = 0; k < 13; k++) {
    const far = 6 + k * 1.6;
    const wave = Math.sin(k * 0.8 - time * 20) * 1.2;
    plot(Math.round(x - c * far - s * wave), Math.round(y - s * far + c * wave), aura[2 - Math.floor(k / 4.4)]!);
  }
  for (let u = -5; u <= 5; u += 0.5) {
    const r = (fang ? 2.6 : 1.9) * (1 - (u + 5) / 10.5);
    for (let o = -r; o <= r; o += 0.5) {
      const bend = o + u * u * 0.05;
      plot(Math.round(x + c * u - s * bend), Math.round(y + s * u + c * bend), o > r * 0.3 ? '#8d7a68' : '#fffaf0');
    }
  }
}
