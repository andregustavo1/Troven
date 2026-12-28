import type { Plot } from './penguin';

/**
 * Desenho do urso polar, montado a cada quadro com peças arredondadas sobre um esqueleto simples.
 * Aqui `u` cresce para a frente do urso e `v` para cima; a origem fica no chão, entre os pés.
 */
export interface BearPose {
  /** Pata e direção das garras do braço de perto e do de trás. */
  near: Paw;
  far: Paw;
  /** Quanto o corpo pende para a frente e quanto ele se abaixa. */
  lean: number;
  drop: number;
  /** Cabeça para cima ou para baixo. */
  nod: number;
}
type Paw = readonly [u: number, v: number, angle: number];

export interface BearLook extends BearPose {
  /** Relógio das labaredas e da respiração, em segundos. */
  time: number;
  /** Fase da passada; nula parado. */
  stride: number | null;
  open: boolean;
  rage: boolean;
  dazed: boolean;
  /** Risco do golpe, de 0 a 1, e de qual braço. */
  swipe: { at: number; far: boolean } | null;
}

/** Onde cada braço se prende ao corpo. */
export const SHOULDER = { near: [-2, 41], far: [11, 41] } as const;
export const REST: BearPose = { near: [8, 21, -0.9], far: [25, 25, -0.5], lean: 0, drop: 0, nod: 0 };
/** Centro da cabeça, com o corpo reto. */
export const HEAD = [9, 54] as const;

const FUR = ['#7f88ad', '#aab3d0', '#d5dbeb', '#f3f4f8', '#ffffff'];
const FAR = ['#59618a', '#747da5', '#949dc1', '#b0b8d6', '#c3cae2'];
const BELLY = ['#aab3d0', '#c3cae0', '#d5dbeb', '#e4e8f2', '#f3f4f8'];
const CLAW = ['#4a5578', '#aeb9d6', '#ffffff'] as const;
const FLAME = ['#1b2f9e', '#2368ec', '#45b8ff', '#b5f1ff', '#ffffff'];
const OUTLINE = '#262a4a';
const SOFT = '#5d668f';
const DARK = '#17162a';
const SCAR = '#b8405a';
const ARM = 12;
const CLAW_LENGTH = 12;

type Cap = readonly [x: number, y: number, r: number, x1?: number, y1?: number, r1?: number];
type Cells = Map<number, string>;
type Point = readonly [number, number];
type Segment = readonly [number, number, number, number];

const key = (u: number, v: number) => (u + 512) * 1024 + v;
const uOf = (k: number) => Math.floor(k / 1024) - 512;
const vOf = (k: number) => k % 1024;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Acaso fixo de cada ponto, guardado numa tabela porque é consultado milhares de vezes por quadro. */
const CHANCE = Float32Array.from({ length: 256 * 256 }, (_, i) => {
  const n = Math.sin(((i >> 8) - 128) * 127.1 + ((i & 255) - 128) * 311.7) * 43758.5;
  return n - Math.floor(n);
});
const hash = (x: number, y: number) => CHANCE[(((x + 128) & 255) << 8) | ((y + 128) & 255)]!;

function put(cells: Cells, u: number, v: number, color: string) {
  const row = Math.round(v);
  if (row >= 0) cells.set(key(Math.round(u), row), color);
}

/** Cápsulas fundidas numa peça só, com luz de cima e da frente e pelo irregular na borda. */
function part(cells: Cells, caps: readonly Cap[], tones: readonly string[], tuft = 1, edge = true) {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [x, y, r, X = x, Y = y, R = r] of caps) {
    u0 = Math.min(u0, x - r, X - R);
    u1 = Math.max(u1, x + r, X + R);
    v0 = Math.min(v0, y - r, Y - R);
    v1 = Math.max(v1, y + r, Y + R);
  }
  u0 = Math.floor(u0) - 3;
  v0 = Math.max(-1, Math.floor(v0) - 3);
  const w = Math.ceil(u1) + 4 - u0;
  const h = Math.ceil(v1) + 4 - v0;
  if (h <= 0) return;
  const inside = new Uint8Array(w * h);
  const light = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const u = u0 + i;
      const v = v0 + j;
      let sum = 0, nx = 0, ny = 0, near = Infinity;
      for (const [x, y, r, X = x, Y = y, R = r] of caps) {
        const dx = X - x;
        const dy = Y - y;
        const long = dx * dx + dy * dy;
        const t = long ? Math.max(0, Math.min(1, ((u - x) * dx + (v - y) * dy) / long)) : 0;
        const cu = u - x - dx * t;
        const cv = v - y - dy * t;
        const cr = r + (R - r) * t;
        const d = Math.sqrt(cu * cu + cv * cv) - cr;
        near = Math.min(near, d);
        const k = Math.exp(-d * 0.7);
        sum += k;
        nx += (k * cu) / cr;
        ny += (k * cv) / cr;
      }
      if (near > 3) continue;
      const d = near - Math.min(1.2, (Math.log(sum) + near * 0.7) * 1.1);
      const rough = tuft ? (hash(Math.floor((u - v) / 2), Math.floor(v / 3)) - 0.5) * tuft : 0;
      if (d + rough >= 0) continue;
      inside[j * w + i] = 1;
      light[j * w + i] = (nx / sum) * 0.38 + (ny / sum) * 0.85 + (tuft ? (hash(Math.floor((u + v) / 2), Math.floor(v / 3)) - 0.5) * 0.22 : 0);
    }
  }
  for (let j = Math.max(1, -v0); j < h - 1; j++) {
    for (let i = 1; i < w - 1; i++) {
      const n = j * w + i;
      if (!inside[n]) continue;
      const s = light[n]!;
      const rim = edge && s < 0.25 && !(inside[n - w] && inside[n - 1] && inside[n + 1]);
      cells.set(key(u0 + i, v0 + j), tones[rim ? 0 : s > 0.62 ? 4 : s > 0.12 ? 3 : s > -0.28 ? 2 : s > -0.62 ? 1 : 0]!);
    }
  }
}

/** Quatro garras curvas saindo da pata; devolve as pontas. */
function claws(cells: Cells, x: number, y: number, angle: number, r: number): Point[] {
  const ax = Math.cos(angle);
  const ay = Math.sin(angle);
  const tips: Point[] = [];
  for (let i = 0; i < 4; i++) {
    const off = i - 1.5;
    const o = off * (r / 2 + 0.35);
    const long = CLAW_LENGTH * (1 - 0.1 * Math.abs(off));
    let tip: Point = [x, y];
    for (let k = 0; k <= long; k += 0.5) {
      const t = k / long;
      const side = o - t * t * CLAW_LENGTH * 0.28;
      const u = x + ax * (r - 1 + k) - ay * side;
      const v = y + ay * (r - 1 + k) + ax * side;
      put(cells, u, v, t < 0.25 ? CLAW[0] : t < 0.7 ? CLAW[1] : CLAW[2]);
      const steep = Math.abs(ay) > 0.7;
      if (t < 0.45) put(cells, u + (steep ? 1 : 0), v + (steep ? 0 : 1), CLAW[1]);
      tip = [u, v];
    }
    tips.push(tip);
  }
  return tips;
}

function crystal(cells: Cells, [x, y]: Point, [X, Y]: Point, w: number) {
  const long = Math.hypot(X - x, Y - y);
  const ax = (X - x) / long;
  const ay = (Y - y) / long;
  for (let k = 0; k <= long; k += 0.4) {
    const t = k / long;
    const half = t < 0.55 ? w : (w * (1 - t)) / 0.45;
    for (let o = -half; o <= half; o += 0.4) {
      put(cells, x + ax * k - ay * o, y + ay * k + ax * o, o > half * 0.35 ? '#4d9be0' : o > -half * 0.3 ? '#a5e2ff' : '#eafaff');
    }
  }
}

/** Ruído suave que se repete na vertical, para as labaredas fecharem o ciclo. */
function noise(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const at = (a: number, b: number) => hash(a, ((b % 16) + 16) % 16);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const u = ease(x - i);
  return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), ease(y - j));
}

/** Aura de fogo azul em volta das garras. Devolve os brilhos que passam na frente delas. */
function flames(cells: Cells, segments: readonly Segment[], time: number): Cells {
  const front: Cells = new Map();
  const points: Point[] = [];
  for (const [x, y, X, Y] of segments) for (let t = 0; t <= 1; t += 0.25) points.push([lerp(x, X, t), lerp(y, Y, t)]);
  const us = points.map((p) => p[0]);
  const vs = points.map((p) => p[1]);
  const top = Math.max(...vs) + 20;
  const right = Math.max(...us) + 8;
  for (let v = Math.max(0, Math.floor(Math.min(...vs)) - 4); v < top; v++) {
    for (let u = Math.floor(Math.min(...us)) - 7; u < right; u++) {
      let heat = 0;
      for (const [cx, cy] of points) {
        const dy = v - cy;
        const rise = dy > 0 ? dy / 3.6 : -dy * 1.1;
        if (rise > 4.6) continue;
        const sway = dy > 0 ? Math.sin(dy * 0.45 - time * Math.PI * 4 + cx * 0.3) * dy * 0.14 : 0;
        const side = (u - cx - sway) / 1.15;
        heat = Math.max(heat, 1 - Math.sqrt(side * side + rise * rise) / 4.6);
      }
      if (heat <= 0) continue;
      const n = noise(u / 2.6, v / 3.4 - time * 16);
      const e = heat * 1.25 - n * 0.72;
      if (e > 0.04) put(cells, u, v, FLAME[e > 0.66 ? 4 : e > 0.47 ? 3 : e > 0.28 ? 2 : e > 0.14 ? 1 : 0]!);
      if (e > 0.62 && n < 0.35) put(front, u, v, FLAME[3]!);
    }
  }
  for (let i = 0; i < 9; i++) {
    const t = (time + hash(i, 3)) % 1;
    const [x, y] = segments[i % segments.length]!;
    put(cells, x + (hash(i, 7) - 0.5) * 14 + Math.sin(t * 6 + i) * 2, y + 4 + t * 24, FLAME[t < 0.4 ? 3 : t < 0.75 ? 2 : 1]!);
  }
  return front;
}

function drawHead(cells: Cells, x: number, y: number, { open, rage, dazed }: BearLook) {
  const q = (u: number, v: number, color: string) => put(cells, x + u, y + v, color);
  part(cells, [[x - 5, y + 7.56, 2.8]], FAR, 0);
  part(cells, [[x, y, 8.2], [x - 4, y - 4, 7]], FUR, 1.6);
  if (open) {
    part(cells, [[x + 5, y - 6.5, 2.6, x + 9.5, y - 8, 2]], FAR, 0);
    for (let u = 5; u < 12; u++) for (let v = -6; v < -3; v++) q(u, v, v < -4 ? '#a8283e' : '#5b1230');
  }
  part(cells, [[x + 5, y - 1.2, 4.64, x + 10, y - 2.2, 3.24]], FUR, 0);
  part(cells, [[x - 2, y + 8.1, 3]], FUR, 0);
  q(-2, 7.56, '#8d7fa6');
  q(-1, 7.56, '#8d7fa6');
  q(-2, 8.64, '#8d7fa6');
  // Focinho e boca.
  const end = 13;
  for (const [u, v] of [[0, 1], [1, 1], [2, 1], [1, 0], [2, 0], [2, -1]] as const) q(end + u - 1, v - 1, DARK);
  q(end + 1, 0, '#6d7294');
  const mouth = open ? -4 : -5;
  for (let u = 5; u <= end; u++) q(u, mouth + (u < 7 ? 1 : 0), DARK);
  const teeth = open ? [[7, -5], [8, -5], [11, -5], [11, -6], [8, -7]] : [[11, -6], [11, -7]];
  for (const [u, v] of teeth) q(u!, v!, '#ffffff');
  // Sobrancelha, cicatriz atravessando o olho e o olho por cima.
  for (let u = 0; u < 5; u++) q(3 + u, Math.round(3.6 - u * 0.55), FUR[0]!);
  for (const [u, v] of [[3, 6], [3, 5], [4, 4], [4, 3], [5, 2], [6, -1], [7, -2], [7, -3]] as const) q(u, v, SCAR);
  if (dazed) {
    for (const [u, v] of [[4, 1], [5, 0], [6, 0], [7, 1]] as const) q(u, v, DARK);
    return;
  }
  q(5, 1, rage ? '#eaffff' : DARK);
  q(6, 1, rage ? '#4cc8ff' : DARK);
  q(5, 0, rage ? '#4cc8ff' : DARK);
  if (rage) {
    q(4, 1, '#1f78f0');
    q(6, 0, '#1f78f0');
  }
}

const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** O último desenho, reaproveitado até a próxima pose: 30 por segundo bastam para o urso. */
let last: { look: BearLook; cells: Cells } | null = null;

function cached(look: BearLook): Cells {
  const same = last && look.time >= last.look.time && look.time - last.look.time < 1 / 31
    && look.open === last.look.open && look.rage === last.look.rage && look.dazed === last.look.dazed;
  if (!same) last = { look, cells: compose(look) };
  return last!.cells;
}

/** Junta uma camada com contorno; `soft` clareia o contorno onde ela passa sobre o próprio corpo. */
function layer(out: Cells, cells: Cells, soft: boolean) {
  for (const k of cells.keys()) {
    for (const [a, b] of AROUND) {
      if (vOf(k) + b < 0) continue;
      const beside = key(uOf(k) + a, vOf(k) + b);
      if (cells.has(beside)) continue;
      const under = out.get(beside);
      out.set(beside, soft && under !== undefined && under !== OUTLINE ? SOFT : OUTLINE);
    }
  }
  for (const [k, color] of cells) out.set(k, color);
}

function compose(look: BearLook): Cells {
  const { lean, drop, rage, time, stride } = look;
  const breath = stride === null ? Math.sin(time * Math.PI * 2) * 0.6 : Math.abs(Math.sin(stride)) * 1.2 - 0.6;
  const up = (u: number, v: number): Point => [u + (lean * v) / 40, v + breath * (v > 30 ? 1 : 0.3) - drop];

  const arm = ([su, sv]: readonly [number, number], [tu, tv, angle]: Paw, tones: readonly string[]) => {
    const [x, y] = up(su, sv);
    const dx = tu + lean * 0.5 - x;
    const dy = tv + breath - y;
    const long = Math.min(ARM * 2 - 0.1, Math.hypot(dx, dy) || 1);
    const a = Math.atan2(dy, dx);
    const bend = Math.acos(long / (ARM * 2));
    const ex = x + Math.cos(a - bend) * ARM;
    const ey = y + Math.sin(a - bend) * ARM;
    const hx = x + Math.cos(a) * long;
    // A pata nunca entra no chão.
    const hy = Math.max(5, y + Math.sin(a) * long);
    const nails: Cells = new Map();
    const tips = claws(nails, hx, hy, angle, 5.6);
    const limb: Cells = new Map();
    part(limb, [[x, y, 7, ex, ey, 5.6], [ex, ey, 5.6, hx, hy, 4.8], [hx, hy, 5.6]], tones, 1.6);
    const segments = tips.map(([u, v]): Segment => [hx + Math.cos(angle) * 3, hy + Math.sin(angle) * 3, u, v]);
    return { nails, limb, segments };
  };
  const near = arm(SHOULDER.near, look.near, FUR);
  const far = arm(SHOULDER.far, look.far, FAR);

  const leg = (cells: Cells, x: number, y: number, r: number, X: number, R: number, tones: readonly string[], phase: number) => {
    const du = stride === null ? 0 : Math.cos(stride + phase) * 5;
    const dv = stride === null ? 0 : Math.max(0, -Math.sin(stride + phase)) * 4;
    const hip = Math.max(r, y - drop);
    const fx = X + du;
    // Abaixado, o joelho avança.
    part(cells, [[x + (lean * y) / 40, hip, r, fx + drop * 0.4, 5 + dv + drop * 0.3, R], [fx, 3.2 + dv, 3.4, fx + 6, 2.4 + dv, 2.9]], tones, 1.2);
    for (let i = 0; i < 3; i++) {
      const u = fx + 7 + i * 1.6;
      put(cells, u, 2 + dv, CLAW[1]);
      put(cells, u, 1 + dv, CLAW[1]);
      put(cells, u + 1, dv, CLAW[2]);
    }
  };
  const farLeg: Cells = new Map();
  leg(farLeg, 5, 17, 7.5, 8, 5, FAR, Math.PI);
  const nearLeg: Cells = new Map();
  leg(nearLeg, -5, 17, 8, -8, 5.3, FUR, 0);

  const body: Cells = new Map();
  for (const [x, y, X, Y, w] of [[-7, 25, -15.5, 28, 1.5], [-8, 32, -18, 36.5, 1.8], [-8, 39, -18.5, 45.5, 2], [-5, 45, -13, 54, 1.9]] as const) {
    crystal(body, up(x, y), up(X, Y), w);
  }
  const hips = up(-1, 20);
  part(body, [[hips[0] - 11, hips[1] - 3, 3]], FUR);
  part(body, [[...hips, 10.5], [...up(1, 29), 12], [...up(2, 39), 13.5]], FUR, 2);
  const belly: Cells = new Map();
  part(belly, [[...up(6, 25), 7], [...up(8, 34), 6]], BELLY, 1.5, false);
  for (const [k, color] of belly) if (body.has(k)) body.set(k, color);

  const head: Cells = new Map();
  const [hu, hv] = up(HEAD[0], HEAD[1]);
  drawHead(head, Math.round(hu), Math.round(hv + look.nod), look);

  const out: Cells = new Map();
  if (rage) flames(out, far.segments, time + 0.37);
  layer(out, far.nails, false);
  layer(out, far.limb, false);
  layer(out, farLeg, false);
  layer(out, body, false);
  layer(out, nearLeg, true);
  layer(out, head, true);
  const glow = rage ? flames(out, near.segments, time) : null;
  layer(out, near.nails, true);
  layer(out, near.limb, true);
  if (glow) for (const [k, color] of glow) out.set(k, color);
  if (look.swipe) drawSwipe(out, look.swipe, rage, lean, drop);
  return out;
}

/** Riscos em arco que acompanham as garras. */
function drawSwipe(out: Cells, { at, far }: { at: number; far: boolean }, rage: boolean, lean: number, drop: number) {
  const end = 1.15 - Math.min(1, at / 0.6) * 2.1;
  const start = 1.15 - Math.max(0, (at - 0.3) / 0.7) * 2.1;
  const [su, sv] = far ? [SHOULDER.far[0] - 11, SHOULDER.far[1]] : SHOULDER.near;
  for (let k = 0; k < 3; k++) {
    const r = ARM * 2 + CLAW_LENGTH + 1 - k * 4;
    for (let a = start; a > end; a -= 0.015) {
      const u = su + lean + Math.cos(a) * r;
      const v = sv - 2 - drop + Math.sin(a) * r;
      if (v < 0 || out.has(key(Math.round(u), Math.round(v)))) continue;
      const fresh = a - end < 0.8;
      put(out, u, v, rage ? (fresh ? '#b5f1ff' : '#45b8ff') : fresh ? '#ffffff' : '#dfe6f2');
    }
  }
}

/** Desenha o urso em `x`; `tint` muda a cor de cada ponto e `gone`, de 0 a 1, o desfaz em gelo. */
export function drawBear(plot: Plot, x: number, groundY: number, facing: 1 | -1, look: BearLook, tint: ((color: string) => string) | null, gone = 0) {
  const ox = Math.round(x);
  for (const [k, color] of cached(look)) {
    const u = uOf(k);
    const v = vOf(k);
    let shown = tint ? tint(color) : color;
    if (gone > 0) {
      const left = hash(u, v) * 0.6 + (1 - v / 70) * 0.4 - gone * 1.1;
      if (left < 0) continue;
      if (left < 0.12) shown = '#a5e2ff';
    }
    plot(ox + (facing > 0 ? u : -u - 1), groundY - 1 - v, shown);
  }
}
