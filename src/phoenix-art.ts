import { key, part, put, stack, uOf, vOf, type Cap, type Cells } from './cells';
import { hash, noise } from './flame';

type P = readonly [u: number, v: number];
type Knot = readonly [u: number, v: number, r: number];
type Tones = readonly string[];
const FIRE = ['#7a1420', '#d8341c', '#ff7a1c', '#ffc53a', '#fff3b0'];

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
const tube = (knots: readonly Knot[]): Cap[] => curve(knots).slice(1).map((k, i, all) => { const a = i ? all[i - 1]! : knots[0]!; return [a[0], a[1], a[2], k[0], k[1], k[2]]; });

/** Pena: `shape` 'round' de pássaro, 'blade' em lasca. `bend` a curva. */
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

interface WingSpec { s: P; e: P; w: P; prim: [number, number]; long: number; root: number; short: number; count: number; wide: number; blade?: boolean }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Asa em três camadas: rêmiges, coberteiras e o braço. */
function wing(out: Cells, w: WingSpec, back: Tones, mid: Tones, arm: Tones, tip: string | null, outline: string, soft: string, time: number) {
  const at = (t: number): P => (t < 0.35 ? [w.w[0], w.w[1]] : t < 0.7 ? [lerp(w.w[0], w.e[0], (t - 0.35) / 0.35), lerp(w.w[1], w.e[1], (t - 0.35) / 0.35)] : [lerp(w.e[0], w.s[0], (t - 0.7) / 0.3), lerp(w.e[1], w.s[1], (t - 0.7) / 0.3)]);
  const angle = (t: number) => (t < 0.45 ? lerp(w.prim[0], w.prim[1], t / 0.45) : lerp(w.prim[1], w.root, (t - 0.45) / 0.55));
  for (let i = w.count - 1; i >= 0; i--) {
    const t = i / (w.count - 1);
    const one: Cells = new Map();
    const long = t < 0.45 ? lerp(w.long, w.long * 0.82, t / 0.45) * (i === 0 ? 0.86 : 1) : lerp(w.long * 0.82, w.short, (t - 0.45) / 0.55);
    feather(one, at(t), angle(t) + Math.sin(time * 3 + i) * 0.03, long, w.wide, back, t < 0.75 ? tip : null, (w.prim[1] - w.prim[0]) * 0.12, w.blade);
    stack(out, one, outline, soft);
  }
  const cover: Cells = new Map();
  for (let i = w.count - 1; i >= 0; i--) {
    const t = i / (w.count - 1);
    feather(cover, at(t), angle(t), lerp(w.long * 0.5, w.short * 0.55, t), w.wide * 0.95, mid, null, 0, w.blade);
  }
  stack(out, cover, soft, soft);
  const bone: Cells = new Map();
  part(bone, [[...w.s, 5, ...w.e, 3.8], [...w.e, 3.8, ...w.w, 2.4]], arm, 1.5);
  stack(out, bone, soft, soft);
}

/** Aura de chamas subindo da silhueta. */
function aura(cells: Cells, time: number, tones: Tones, tall = 15): Cells {
  const flame: Cells = new Map();
  const cols = new Map<number, number[]>();
  for (const k of cells.keys()) { const u = uOf(k); (cols.get(u) ?? cols.set(u, []).get(u)!).push(vOf(k)); }
  const solid = (u: number, v: number) => cells.has(key(u, v));
  const us = [...cols.keys()];
  const [u0, u1] = [Math.min(...us) - 5, Math.max(...us) + 5];
  const vs = [...cells.keys()].map(vOf);
  for (let u = u0; u <= u1; u++) for (let v = Math.max(0, Math.min(...vs) - 3); v < Math.max(...vs) + tall + 3; v++) {
    if (solid(u, v)) continue;
    let heat = 0;
    for (let d = 0; d <= tall && !heat; d++) {
      const sway = Math.round(Math.sin(d * 0.4 - time * 12 + u * 0.12) * d * 0.16);
      for (let o = 0; o <= (d < 3 ? 3 : 1); o++) if (solid(u + sway + o, v - d) || solid(u + sway - o, v - d)) { heat = 1 - d / tall - o * 0.13; break; }
    }
    if (!heat) for (let d = 1; d <= 3; d++) if (solid(u, v + d)) { heat = 0.55 - d * 0.1; break; }
    const e = heat * 1.2 - noise(u / 3, v / 4.5 - time * 13) * 0.78;
    if (e > 0.05) flame.set(key(u, v), tones[e > 0.72 ? 4 : e > 0.5 ? 3 : e > 0.3 ? 2 : e > 0.15 ? 1 : 0]!);
  }
  for (let i = 0; i < 22; i++) {
    const t = (time * 0.8 + hash(i, 3)) % 1;
    put(flame, lerp(u0 + 8, u1 - 8, hash(i, 5)) + Math.sin(t * 7 + i) * 3, Math.min(...vs) + 25 + hash(i, 9) * 40 + t * 40, tones[t < 0.4 ? 4 : t < 0.7 ? 3 : 1]!);
  }
  return flame;
}

const RED = ['#6a1230', '#a01f34', '#d8382e', '#f4633a', '#ff9c5a'];
const CRIMSON = ['#4a0e2c', '#7a1734', '#a82a38', '#c94436', '#e8663e'];
const GOLD = ['#8a4a16', '#c9781e', '#f2ae2e', '#ffd35a', '#fff2ae'];
const LINE = '#2a0c22';

function legs(out: Cells, at: P, far: P, tones: Tones, line: string, big: number) {
  for (const [x, y] of [far, at]) {
    const one: Cells = new Map();
    part(one, [[x, y, 2.6 * big, x + 2, y - 7 * big, 1.5], [x + 2, y - 7 * big, 1.4, x - 1, y - 12 * big, 1.2]], tones, 0);
    for (const a of [-1, -0.3, 0.4]) for (let k = 0; k < 6 * big; k += 0.5) put(one, x - 1 + Math.sin(a) * k + (k > 4 ? -0.6 : 0), y - 12 * big - Math.cos(a) * k * 0.9, tones[k > 4 * big ? 4 : 2]!);
    stack(out, one, line, null);
  }
}

/** 1: ave imperial, pescoço em S e cauda de pavão. */
function imperial(two: boolean, time: number): Cells {
  const out: Cells = new Map();
  const back = two ? ['#8a1a1e', '#d8341c', '#ff7a1c', '#ffa52e', '#ffd35a'] : RED;
  const far = two ? ['#6a1230', '#a01f34', '#d8482a', '#f0742a', '#ffa03a'] : CRIMSON;
  const tip = two ? '#fff3b0' : GOLD[2]!;
  const tails: Knot[][] = [
    [[-9, 54, 2], [-26, 44, 1.8], [-42, 46, 1.6], [-54, 58, 1.4]], [[-9, 52, 2], [-24, 36, 1.8], [-42, 32, 1.6], [-58, 38, 1.4]],
    [[-7, 51, 2.2], [-18, 32, 2], [-32, 20, 1.8], [-50, 18, 1.4]], [[-6, 51, 2], [-12, 32, 1.8], [-20, 17, 1.6], [-34, 6, 1.3]],
  ];
  wing(out, { s: [6, 62], e: [18, 74], w: [27, 89], prim: [0.35, 1.75], long: 27, root: 2.3, short: 13, count: 10, wide: 2.7 }, far, far, far, two ? '#ffd35a' : '#c9781e', LINE, '#4a0e2c', time);
  tails.forEach((knots, i) => {
    const one: Cells = new Map();
    const stem = tube(knots.map(([u, v, r], n) => [u, v + Math.sin(time * 2 + n + i) * n * 0.6, r * 0.7] as const));
    // Barbas dos dois lados da haste, mais compridas perto da ponta.
    stem.forEach(([u, v, , X = u, Y = v], n) => {
      if (n % 2 || n < 3) return;
      const a = Math.atan2(Y - v, X - u);
      for (const side of [1, -1]) feather(one, [u, v], a + side * 0.75, 3.5 + n * 0.32, 1.1, i % 2 ? back : GOLD, null, -side * 0.5);
    });
    part(one, stem, i % 2 ? GOLD : back, 0);
    const [eu, ev] = knots[3]!;
    const y = ev + Math.sin(time * 2 + 3 + i) * 1.8;
    part(one, [[eu - 2, y, 4.6]], GOLD, 0);
    part(one, [[eu - 2, y, 2.6]], two ? ['#d8341c', '#ff7a1c', '#ffd35a', '#fff3b0', '#ffffff'] : ['#1a5a7a', '#1f8fa0', '#38c8c0', '#8ff5e0', '#ffffff'], 0);
    stack(out, one, LINE, '#6a1230');
  });
  legs(out, [2, 50], [7, 51], GOLD, LINE, 0.85);
  const body: Cells = new Map();
  part(body, [[-7, 55, 7.5, 4, 62, 9]], back, 2);
  part(body, tube([[7, 65, 7.5], [15, 71, 5.2], [16, 80, 4], [20, 87, 4.4]]), back, 1);
  stack(out, body, LINE, '#6a1230');
  const chest: Cells = new Map();
  for (let r = 4; r >= 0; r--) for (let i = 0; i < 4; i++) feather(chest, [15 - r * 2.6 - i * 2.7 + (r % 2), 73 - r * 4 + i * 0.5], -1.75, 5, 1.6, [GOLD[1]!, GOLD[1]!, GOLD[2]!, GOLD[3]!, GOLD[4]!], null);
  for (const k of [...chest.keys()]) if (!body.has(k)) chest.delete(k);
  stack(out, chest, '#a83a24', '#a83a24');
  const head: Cells = new Map();
  for (const [a, l] of [[2.95, 15], [2.4, 18], [1.85, 14]] as const) {
    feather(head, [18, 90], a, l, 0.7, GOLD, null, 0.35);
    part(head, [[18 + Math.cos(a + 0.2) * (l + 1), 90 + Math.sin(a + 0.2) * (l + 1), 2]], two ? FIRE : RED, 0);
  }
  part(head, [[20, 88, 5.6], [24, 87, 4]], back, 0);
  stack(out, head, LINE, '#6a1230');
  const beak: Cells = new Map();
  [[88, 27, 32], [87, 27, 34], [86, 27, 35], [85, 28, 35], [84, 28, 30]].forEach(([v, a, b], i) => { for (let u = a!; u <= b!; u++) put(beak, u, v!, GOLD[i < 2 ? 4 : i < 4 ? 3 : 1]!); });
  put(beak, 35, 84, GOLD[2]!);
  stack(out, beak, LINE, null);
  for (const [u, v, c] of [[22, 89, LINE], [23, 89, LINE], [24, 89, LINE], [25, 88, LINE], [22, 88, '#ffffff'], [23, 88, two ? '#ffffff' : '#38c8c0'], [24, 88, two ? '#fff3b0' : '#1a5a7a'], [21, 88, LINE], [23, 87, LINE]] as const) put(out, u, v, c);
  wing(out, { s: [-3, 64], e: [-14, 77], w: [-19, 93], prim: [1.45, 2.85], long: 30, root: 3.5, short: 15, count: 11, wide: 3 }, back, two ? ['#c9481e', '#f07a1c', '#ffb02e', '#ffd35a', '#fff3b0'] : ['#8a1f34', '#c9382e', '#f4633a', '#ff8a4a', '#ffb87a'], GOLD, tip, LINE, '#6a1230', time);
  return out;
}

/** 2: ave de rapina de brasa, corpo de carvão rachado e garras enormes. */
function ember(two: boolean, time: number): Cells {
  const out: Cells = new Map();
  const line = two ? '#3a0a14' : '#0e0a18';
  const coal = two ? ['#2a1424', '#4a1c28', '#6a2a2c', '#8f3c2c', '#c9582e'] : ['#1a1626', '#2c2638', '#3f374c', '#574c62', '#7a6a7c'];
  const dark = two ? ['#24101e', '#3a1624', '#542028', '#74302a', '#a8482c'] : ['#141020', '#211c2e', '#302a3e', '#433b50', '#5c5066'];
  const lit = two ? ['#d8341c', '#ff7a1c', '#ffc53a', '#fff3b0', '#ffffff'] : ['#5a1420', '#9a2418', '#d8481c', '#ff7a1c', '#ffb03a'];
  const plume = two ? ['#a01f1c', '#d8341c', '#ff7a1c', '#ffa52e', '#ffc53a'] : coal;
  const bone = ['#6a5a5c', '#a8988c', '#d8cab4', '#f0e6d0', '#fffaf0'];
  const wingOf = (far: boolean): WingSpec => far
    ? { s: [8, 66], e: [23, 80], w: [40, 82], prim: [-0.15, -1.35], long: 27, root: -1.7, short: 15, count: 10, wide: 2.9, blade: true }
    : { s: [-4, 67], e: [-19, 84], w: [-39, 86], prim: [3.3, 4.5], long: 32, root: 4.6, short: 17, count: 11, wide: 3.2, blade: true };
  wing(out, wingOf(true), two ? ['#7a1a20', '#a82a1c', '#d8541c', '#f0802a', '#ffa03a'] : dark, dark, dark, lit[1]!, line, line, time);
  const tail: Cells = new Map();
  for (let i = 0; i < 6; i++) feather(tail, [-9 + i * 1.5, 50], 3.6 + i * 0.2, 27 - Math.abs(i - 2) * 2.5, 2.8, plume, lit[2]!, 0.15, true);
  stack(out, tail, line, line);
  legs(out, [0, 48], [9, 49], bone, line, 1.35);
  const body: Cells = new Map();
  part(body, [[-7, 54, 9, 5, 63, 11.5], [9, 68, 8, 17, 74, 6.5]], coal, 2.5);
  stack(out, body, line, line);
  // Rachaduras acesas.
  for (const [u0, v0, a0, seed] of [[-10, 57, 0.4, 1], [2, 71, -1.2, 2], [6, 60, 2.6, 3], [12, 68, -2, 4]] as const) {
    let [u, v, a] = [u0 as number, v0 as number, a0 as number];
    for (let i = 0; i < 15; i++) {
      if (body.has(key(Math.round(u), Math.round(v)))) { put(out, u, v, lit[i % 5 === 0 ? 4 : 3]!); if (two || i % 3 === 0) put(out, u, v - 1, lit[1]!); }
      a += (hash(i, seed) - 0.5) * 1.5;
      u += Math.cos(a);
      v += Math.sin(a);
    }
  }
  const ruff: Cells = new Map();
  for (let i = 0; i < 9; i++) feather(ruff, [15 - i * 0.6, 74 - i * 0.5], 1.9 + i * 0.36, 11 + (i % 3) * 2.5, 2, plume, lit[2]!, 0, true);
  stack(out, ruff, line, line);
  // Crânio de osso, com chifres para trás.
  const skull: Cells = new Map();
  part(skull, tube([[17, 82, 2.2], [8, 83, 1.9], [1, 88, 1.4], [-2, 96, 0.6]]), bone, 0);
  part(skull, tube([[19, 84, 2.2], [12, 89, 1.8], [8, 96, 1.2], [9, 103, 0.6]]), bone, 0);
  part(skull, [[20, 79, 6.4, 25, 78, 4.6]], bone, 0);
  part(skull, tube([[27, 79, 3.6], [33, 77, 2.6], [35, 71, 0.8]]), bone, 0);
  stack(out, skull, line, null);
  for (const [u, v] of [[21, 80], [22, 80], [23, 80], [24, 80], [22, 79], [23, 79], [24, 79], [23, 78], [24, 78], [21, 81]] as const) put(out, u, v, line);
  for (const [u, v, c] of [[23, 80, lit[4]!], [23, 79, lit[3]!], [22, 80, lit[2]!]] as const) put(out, u, v, c);
  for (let i = 0; i < 7; i++) put(out, 27 + i, 75.5 + (i > 4 ? -1 : 0), line);
  wing(out, wingOf(false), plume, coal, coal, lit[3]!, line, line, time);
  // Brasa correndo pelo braço da asa.
  for (let k = 0; k < 42; k++) {
    const t = k / 41;
    const [u, v] = t < 0.5 ? [lerp(-4, -19, t * 2), lerp(67, 84, t * 2)] : [lerp(-19, -39, t * 2 - 1), lerp(84, 86, t * 2 - 1)];
    if (hash(k, 6) > 0.3) put(out, u, v + (k % 5 === 0 ? 1 : 0), lit[hash(k, 8) > 0.6 ? 4 : 3]!);
  }
  return out;
}

/** 3: fênix de gelo de quatro asas, que renasce em fogo; coroa de sol e corpo de serpente. */
function frozen(two: boolean, time: number): Cells {
  const out: Cells = new Map();
  const line = two ? '#4a1020' : '#14204a';
  const soft = two ? '#b8401e' : '#3f78b8';
  const near = two ? ['#c9481e', '#f07a1c', '#ffb02e', '#ffdc6a', '#fffbe0'] : ['#3a6ab0', '#6aa4dc', '#a4d6f6', '#d8f2ff', '#ffffff'];
  const far = two ? ['#8a1a1e', '#c9381c', '#ee6a1c', '#ff962a', '#ffc04a'] : ['#2c4a8c', '#4a78b8', '#6fa4d8', '#98c8ee', '#c0e4fa'];
  const gem = two ? ['#d8341c', '#ff7a1c', '#ffd35a', '#fff3b0', '#ffffff'] : ['#1a4aa8', '#2a7ae0', '#4ab4ff', '#a0e4ff', '#ffffff'];
  // Coroa solar atrás da cabeça.
  const [hu, hv] = [21, 88];
  const halo: Cells = new Map();
  for (let a = 0; a < Math.PI * 2; a += 0.03) for (const r of [13, 14]) put(halo, hu + Math.cos(a) * r, hv + Math.sin(a) * r, r === 14 ? gem[3]! : gem[1]!);
  for (let i = 0; i < 12; i++) feather(halo, [hu + Math.cos((i / 12) * 6.283 + time * 0.4) * 16, hv + Math.sin((i / 12) * 6.283 + time * 0.4) * 16], (i / 12) * 6.283 + time * 0.4, i % 2 ? 4 : 8, 1.4, gem, null, 0, true);
  stack(out, halo, line, null);
  wing(out, { s: [4, 58], e: [17, 57], w: [29, 50], prim: [-0.7, -1.7], long: 20, root: -2, short: 9, count: 8, wide: 2.2, blade: true }, far, far, far, gem[2]!, line, soft, time);
  wing(out, { s: [7, 68], e: [20, 81], w: [36, 91], prim: [0.55, -0.75], long: 27, root: -1.2, short: 11, count: 10, wide: 2.4, blade: true }, far, far, far, gem[2]!, line, soft, time);
  // Cauda em fitas que se enrolam.
  ([[[-7, 50, 3], [-14, 34, 2.4], [-30, 26, 2], [-44, 34, 1.6], [-40, 44, 1.2], [-32, 41, 0.6]], [[-4, 48, 3], [-6, 30, 2.6], [-18, 14, 2.2], [-36, 10, 1.8], [-46, 18, 1.2], [-40, 23, 0.6]], [[-1, 48, 2.8], [4, 32, 2.2], [0, 16, 1.8], [-10, 6, 1.2], [-20, 3, 0.6]]] as Knot[][]).forEach((knots, i) => {
    const one: Cells = new Map();
    part(one, tube(knots.map(([u, v, r], n) => [u + Math.sin(time * 2 + n + i) * n * 0.5, v, r] as const)), i === 1 ? gem : i ? far : near, 0);
    stack(out, one, line, soft);
  });
  const body: Cells = new Map();
  part(body, tube([[-5, 49, 6], [0, 60, 8], [9, 70, 7], [13, 78, 4.4], [19, 86, 4.4]]), near, 0.6);
  stack(out, body, line, soft);
  // Cristais (ou brasas) no peito.
  for (const [u, v, r] of [[8, 68, 3], [3, 60, 2.4], [-2, 53, 1.8]] as const) for (let y = -r - 1; y <= r + 1; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(y) * 0.8 <= r) put(out, u + x, v + y, Math.abs(x) + Math.abs(y) * 0.8 > r - 0.9 ? gem[0]! : x + y > 0 ? gem[3]! : gem[2]!);
  const head: Cells = new Map();
  for (const [a, l] of [[2.9, 14], [2.45, 17], [2, 13]] as const) feather(head, [19, 89], a, l, 1.7, near, gem[2]!, -0.2, true);
  part(head, [[20, 87, 5.2, 25, 86, 3.6]], near, 0);
  stack(out, head, line, soft);
  const beak: Cells = new Map();
  part(beak, [[27, 86, 2.4, 36, 83, 0.6]], two ? GOLD : ['#8a6a30', '#c99a3a', '#f0c85a', '#ffe48a', '#fff6cc'], 0);
  stack(out, beak, line, null);
  for (const [u, v, c] of [[22, 88, line], [23, 88, line], [24, 87, line], [21, 88, line], [22, 87, gem[2]!], [23, 87, '#ffffff'], [21, 87, gem[1]!], [22, 86, line], [20, 87, line]] as const) put(out, u, v, c);
  wing(out, { s: [-3, 58], e: [-17, 58], w: [-30, 52], prim: [3.7, 4.7], long: 22, root: 4.9, short: 10, count: 8, wide: 2.4, blade: true }, near, near, near, gem[2]!, line, soft, time);
  wing(out, { s: [-1, 68], e: [-15, 83], w: [-33, 93], prim: [2.6, 3.9], long: 30, root: 4.3, short: 13, count: 11, wide: 2.6, blade: true }, near, near, near, gem[2]!, line, soft, time);
  return out;
}

export function sketch(which: number, two: boolean, time: number): Cells {
  const body = [imperial, ember, frozen][which]!(two, time);
  if (!two) return body;
  const out = aura(body, time, FIRE, which === 1 ? 17 : 14);
  for (const [k, c] of body) out.set(k, c);
  return out;
}
