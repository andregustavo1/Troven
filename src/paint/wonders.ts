import type { Landmark } from '../world/atlas';
import type { Place } from '../world/build';
import { between, chance, noise, wave, type Dice } from '../world/random';
import { CLOTH, GOLD, IRON, WOOD, block, boulder, cluster, curve, halo, leaves, lump, planks, pole, shard } from './brush';
import { cloth, fire, kelp, lantern, smoke } from './props';
import { branch, type Painter } from './room';
import { GLOW, as, blend, pack, ramp, tone, type Ramp } from './surface';
import { COAL, DRIFT, GLAZE, HUES, LEAF, PALLID, SALT, SAND, STRAW, WAX, caplets, cart, fireweed, halite, honeyPool, saltHeap, shoot, toadstool, worms } from './wilds';

/** Os marcos das regiões de fora: cada um é o resto de alguma coisa que aconteceu ali. */
type Draw = (p: Painter, m: Place, r: Dice) => void;
const { PI, round, floor, sin, cos, abs, max, min, sqrt } = Math;
const glow = (r: Ramp): Ramp => r.map((c) => as(c, GLOW));
const BRASS = ramp('#2c1c12 #6a431c #a87430 #dcac50 #fce8a0');
const DROWNED = ramp('#0e1a28 #1a3040 #2c4c5a #487480 #74a8a4 #b0dccc');
const SAIL = ramp('#7a6a74 #aa9a9c #d8c8bc #f4e8d8');

/** Quanto há de vão em cima deste ponto, até `most`. */
const headroom = (p: Painter, x: number, y: number, most = 300) => { let v = 3; while (v < most && y - v > 0 && !p.solid(x, y - v)) v++; return v; };
/** O chão logo embaixo ou logo em cima deste ponto: o que é largo pisa em cada lado na altura certa. */
function foot(p: Painter, x: number, y: number) {
  let b = round(y) - 26;
  if (p.solid(x, b)) { while (b > y - 80 && p.solid(x, b)) b--; return b + 1; }
  while (b < y + 60 && !p.solid(x, b)) b++;
  return b;
}

/** Um pinguim de pedra (ou de sal): de pé, de perfil, olhando para `way`. */
function figure(p: Painter, x: number, y: number, h: number, way: 1 | -1, c: Ramp, seed: number, back = false) {
  for (let v = 0; v < h; v++) {
    const t = v / h;
    const half = h * (t < 0.64 ? 0.25 * sin(0.5 + (t / 0.64) * 2.1) + 0.03 : 0.155 * sqrt(max(0, 1 - ((t - 0.82) / 0.19) ** 2)) + 0.02);
    for (let i = -round(half); i <= round(half); i++) {
      const worn = noise((x + i) / 3, v / 3, seed);
      if (worn < 0.13 && abs(i) > half - 2) continue;
      p.set(x + i + way * t * h * 0.05, y - 1 - v, tone(c, 0.68 - (i / (half + 1)) * 0.36 + (worn - 0.5) * 0.34, round(x + i), y - v));
    }
  }
  const face = back ? -way : way;
  const [hx, hy] = [x + way * h * 0.04, y - h * 0.83];
  for (let d = 0; d < h * 0.13; d++) for (let o = 0; o < 2 + (h > 40 ? 2 : 0) - d * 0.12; o++) p.set(hx + face * (h * 0.14 + d), hy + o + d * 0.2, c[o ? 1 : 3]!);
  p.oval(hx + face * h * 0.07, hy - h * 0.015, max(1, h * 0.032), max(1, h * 0.04), c[0]!);
  curve(p, [[x - way * h * 0.02, y - h * 0.56], [x - way * h * 0.12, y - h * 0.38], [x - way * h * 0.2, y - h * 0.24]], h * 0.1, h * 0.05, c, seed);
  for (let i = -h * 0.17; i < h * 0.2; i++) p.set(x + way * i, y - 1, c[1]!);
}

/** A arca: encalhou de pé no dia em que o mar foi embora. */
const ark: Draw = (p, { x, y }, r) => {
  const W = 122;
  const top = (a: number) => y - 50 - abs((a - x) / W) ** 2.4 * (a > x ? 40 : 28) + (a - x) * 0.05;
  const low = (a: number) => y + 6 - max(0, abs(a - x) / (W + 5)) ** 5 * 60;
  for (const [a, lean, tall] of [[-52, -7, 128], [30, -6, 146]] as const) {
    pole(p, x + a, y - 46, x + a + lean, y - 46 - tall, 7, 4, WOOD, a);
    for (const [u, w] of [[0.5, 42], [0.86, 26]] as const) pole(p, x + a + lean * u - w, y - 46 - tall * u + 2, x + a + lean * u + w, y - 46 - tall * u, 3, 3, WOOD, 6);
    p.line([[x + a + lean, y - 46 - tall], [x + a - 58, y - 56]], DRIFT[0]!);
    p.line([[x + a + lean, y - 46 - tall], [x + a + 56, y - 54]], DRIFT[0]!);
    p.props.push(cloth(round(x + a + lean * 0.86 - 21), round(y - 44 - tall * 0.86), 40, 43, SAIL, 'banner', 0.62, a));
  }
  p.props.push(cloth(round(x - 92), round(y - 106), 50, 62, SAIL, 'banner', 0.8, 4));
  // A casa do convés, com uma janela que alguém ainda acende.
  planks(p, x - 22, x + 66, () => y - 92, (a) => top(a) + 4, WOOD, 5);
  for (let a = -28; a <= 72; a++) for (let v = 0; v < 6; v++) if (abs(a - 22) < 50 - v * 1.2) p.set(x + a, y - 92 - v, WOOD[v === 5 ? 4 : v & 1 ? 1 : 2]!);
  for (const [a, lit] of [[-10, 0], [12, 1], [34, 0], [54, 0]] as const) { p.rect(x + a - 5, y - 82, 11, 12, WOOD[0]!); p.rect(x + a - 4, y - 81, 9, 10, lit ? as(pack('#ffd884'), GLOW) : pack('#17101a')); p.rect(x + a, y - 81, 1, 10, WOOD[1]!); }
  p.lamps.push({ x: x + 12, y: y - 76, r: 70, power: 0.5, color: [1.12, 0.96, 0.72], kind: 'fire' });
  planks(p, x - W, x + W, top, low, ramp('#241820 #40292c #66423a #8e6248 #b88a62'), 9, (a, b) => (noise(a / 13, b / 9, 17) > 0.72 && b > y - 44) || (abs(a - x + 58) < 15 && b > y - 27 && b < y - 3));
  for (let k = 0; k < 4; k++) curve(p, [[x - 72 + k * 9, y - 2], [x - 74 + k * 9, y - 18], [x - 71 + k * 9, y - 32]], 4, 3, WOOD, k);
  for (let a = -W; a <= W; a++) { for (let v = 0; v < 4; v++) p.set(x + a, top(x + a) - v, WOOD[v === 3 ? 4 : v === 0 ? 1 : 3]!); if (a % 11 === 0 && (a < -26 || a > 70)) p.column(x + a, top(x + a) - 13, top(x + a) - 3, () => WOOD[2]!); }
  for (const [a, b] of [[-W, -30], [72, W]] as const) for (let i = a; i < b; i++) if (chance(floor(i / 11), 3, 5) > 0.25) p.set(x + i, top(x + i) - 13, WOOD[3]!);
  // As escotilhas dos bichos, aos pares.
  for (let k = 0; k < 5; k++) for (const d of [0, 9]) { const a = x - 30 + k * 27 + d; p.oval(a, y - 30 + (a - x) * 0.05, 3.4, 3.4, (dx, dy, far) => (far > 0.7 ? BRASS[dx + dy < 0 ? 3 : 1]! : pack('#150e18'))); }
  curve(p, [[x + W - 6, top(x + W - 6)], [x + W + 12, top(x + W) - 16], [x + W + 26, top(x + W) - 22]], 7, 3, WOOD, 8);
  p.line([[x + 92, top(x + 92)], [x + 104, y - 20], [x + 106, y]], DRIFT[1]!);
  for (let v = 0; v < 48; v += 6) { p.set(x - 92, y - 52 + v, DRIFT[3]!); p.line([[x - 95, y - 48 + v], [x - 88, y - 48 + v]], DRIFT[2]!); }
  for (const s of [-95, -88]) p.line([[x + s, y - 62], [x + s, y - 2]], DRIFT[1]!);
  for (const a of [-104, -34, 52, 98]) saltHeap(p, x + a, y + 2, r);
  for (const a of [-70, 20]) halite(p, x + a, y + 1, r);
};

/** O cais de um mar que não existe mais, e o barco que ficou esperando. */
const pier: Draw = (p, { x, y }, r) => {
  for (let k = 0; k < 6; k++) pole(p, x - 64 + k * 20, y + 1, x - 64 + k * 20 + between(r, -1, 1), y - 32 - (k % 2) * 7, 5, 4, WOOD, k);
  for (let k = 0; k < 5; k++) pole(p, x - 63 + k * 20, y - 3, x - 46 + k * 20, y - 20, 2, 2, WOOD, k + 9);
  for (let a = -74; a <= 46; a++) for (let v = 0; v < 5; v++) if (chance(floor(a / 7), 1, 3) > 0.12) p.set(x + a, y - 25 + v + (chance(floor(a / 7), 2, 3) > 0.7 ? 1 : 0), WOOD[a % 7 === 0 ? 0 : v === 0 ? 4 : v > 3 ? 1 : 3]!);
  const low = (a: number) => y + 2 - abs((a - x - 46) / 30) ** 3 * 15 + (a - x - 46) * 0.14;
  planks(p, x + 18, x + 74, (a) => y - 13 - abs((a - x - 46) / 30) ** 2 * 7 + (a - x - 46) * 0.14, low, ramp('#2c3a4c #4a6478 #7494a0 #a8c4c0 #dce8dc'), 3);
  pole(p, x + 30, y - 12, x + 78, y - 33, 2, 3, WOOD, 4);
  // Rede pendurada, seca de sal.
  for (let i = 0; i < 26; i++) for (let j = 0; j < 20 - abs(i - 13) * 0.8; j++) if ((i + j) % 5 === 0 || (i - j + 40) % 5 === 0) p.set(x - 50 + i, y - 20 + j, DRIFT[3]!);
  p.props.push(lantern(x - 66, y - 40, 5, p.lamps));
  pole(p, x - 66, y - 30, x - 66, y - 43, 3, 2, WOOD, 3);
  saltHeap(p, x - 20, y + 1, r);
};

/** Os que andavam para o mar quando o sal os alcançou. Um olhou para trás. */
const saltmen: Draw = (p, { x, y }, r) => {
  const line: [number, number, boolean][] = [[-52, 27, false], [-30, 30, false], [-13, 17, false], [6, 29, false], [30, 26, true], [54, 31, false]];
  line.forEach(([a, h, back], k) => { const b = foot(p, x + a, y); figure(p, x + a, b, h, -1, SALT, k * 7 + 3, back); for (let q = 0; q < 5; q++) p.set(x + a + between(r, -6, 6), b - h * r(), SALT[4]!); saltHeap(p, x + a, b + 4, r); });
  halite(p, x + 43, y + 1, r);
  p.lamps.push({ x, y: y - 20, r: 120, power: 0.36, color: [1.14, 0.96, 0.92], kind: 'pulse' });
};

/** A cidade que o mar engoliu: as torres de pé, e uma janela ou outra ainda acesa. */
const city: Draw = (p, { x, y, tall }, r) => {
  const c = DROWNED;
  const H = min(tall - 8, 150);
  const towers: [number, number, number][] = [[-98, 26, 0.52], [-66, 34, 0.84], [-26, 24, 0.6], [26, 26, 0.66], [62, 36, 1], [100, 24, 0.5]];
  for (const [a, w, t] of towers) {
    const h = H * t;
    const seed = a + 200;
    for (let i = -w / 2; i < w / 2; i++) p.column(x + a + i, y - h + (t < 0.6 ? wave(i / 4, seed) * 14 : 0), y, (v) => tone(c, 0.56 - (i / w) * 0.5 + ((v + seed) % 13 < 1 ? -0.22 : 0) + (noise((x + i) / 5, v / 5, seed) - 0.5) * 0.24, round(x + a + i), v));
    if (t >= 0.6) { p.oval(x + a, y - h, w / 2 + 2, w * 0.46, (dx, dy, far) => (dy > 1 ? null : tone(GLAZE, 0.8 - (dx / w) * 0.8 - far * 0.2 + (round(dx) % 5 === 0 ? -0.2 : 0), round(x + a + dx), round(y + dy)))); pole(p, x + a, y - h - w * 0.4, x + a, y - h - w * 0.4 - 10, 2, 1, BRASS, 3); }
    for (let v = 14; v < h - 12; v += 17) for (let i = -w / 2 + 5; i < w / 2 - 4; i += 9) {
      const lit = chance(i, v, seed) > 0.8;
      for (let j = 0; j < 9; j++) for (let q = 0; q < 5; q++) if (j > 0 || (q > 0 && q < 4)) p.set(x + a + i + q, y - h + v + j, lit ? as(pack(j < 4 ? '#c8fff0' : '#5fd8cc'), GLOW) : pack('#050b18'));
      if (lit) p.lamps.push({ x: x + a + i + 2, y: y - h + v + 5, r: 40, power: 0.4, color: [0.72, 1.1, 1.1], kind: 'pulse' });
    }
    for (let q = 0; q < 16; q++) { const [i, v] = [between(r, -w / 2, w / 2), h * r()]; p.oval(x + a + i, y - v, 2, 1.4, blend(c[3]!, pack('#3f9a6c'), 0.5)); }
  }
  // O portão, com um rosto coroado em cima.
  for (let i = -17; i <= 17; i++) p.column(x + i, y - 44 - sqrt(max(0, 1 - (i / 18) ** 2)) * 12, y, (v) => { const hole = abs(i) < 10 && v > y - 32 - sqrt(max(0, 1 - (i / 10) ** 2)) * 9; return hole ? pack('#040914') : tone(c, 0.66 - (i / 40) + ((v & 7) === 0 ? -0.2 : 0), x + i, v); });
  p.oval(x, y - 50, 5, 5, c[5]!); for (const i of [-3, 0, 3]) p.rect(x + i, y - 59, 1, 4, BRASS[3]!);
  for (const a of [-82, -44, 44, 84]) p.props.push(kelp(x + a, y, round(between(r, 26, 64)), ramp('#0c2c30 #16504c #2c7c64 #6cbc88'), r() * 9));
};

/** As chaminés do fundo: água fervendo, e vida em volta. */
const vents: Draw = (p, { x, y, tall }, r) => {
  for (const [a, h, w] of [[-34, 46, 15], [2, 84, 21], [36, 60, 16]] as const) {
    const top = min(h, tall - 16);
    for (let v = 0; v < top; v++) { const half = (w * (1 - (v / top) * 0.55) + wave(v / 7, a + 50) * 5) / 2; for (let i = -round(half); i <= half; i++) p.set(x + a + i, y - v, tone(ramp('#0a0c14 #1a1c26 #30303a #545058 #8a7c70'), 0.56 - (i / half) * 0.42 + (wave(v / 3 + i * 0.4, 5) - 0.5) * 0.4, round(x + a + i), y - v)); }
    p.oval(x + a, y - top, w * 0.24, 1.6, as(pack('#ff8a4c'), GLOW));
    for (let k = 0; k < 7; k++) { const b = y - between(r, 6, top - 4); for (let q = 0; q < 4; q++) p.set(x + a + between(r, -w / 4, w / 4), b + q, as(pack(q ? '#c8401c' : '#ff9a50'), GLOW)); }
    p.lamps.push({ x: x + a, y: y - top + 4, r: 74, power: 0.52, color: [1.16, 0.8, 0.62], kind: 'fire' });
    p.props.push(smoke(x + a, y - top, 84, pack('#141c28'), 2.1));
  }
  for (const a of [-54, -16, 19, 56]) worms(p, x + a, foot(p, x + a, y), r);
};

/** A baleia: caiu há tanto tempo que virou casa de todo mundo. */
const whale: Draw = (p, { x, y, tall }, r) => {
  const c = ramp('#3c5460 #6c8a8c #a4bcb0 #d4e4d0 #f8fff0');
  const spine = (a: number) => y - 46 - sin(((a + 70) / 200) * PI) * 16 + max(0, a - 70) * 0.5;
  for (let k = 0; k < 12; k++) {
    const a = -52 + k * 12;
    const h = (34 + sin(((k + 1) / 13) * PI) * 26) * min(1, tall / 90);
    curve(p, [[x + a, spine(a)], [x + a + 9, spine(a) + h * 0.36], [x + a + 9, spine(a) + h * 0.74], [x + a + 1, min(y, spine(a) + h)]], 4, 2, c, k);
  }
  for (let a = -66; a < 128; a += 7) { lump(p, x + a, spine(a), 4.6 - max(0, a - 40) * 0.024, 4 - max(0, a - 40) * 0.02, c, a + 90, 0.1); p.rect(x + a - 1, spine(a) - 8 + max(0, a - 50) * 0.06, 2, 5, c[2]!); }
  // O crânio: a testa comprida, a órbita e o arco do queixo.
  for (let i = 0; i < 74; i++) { const u = i / 74; const top = y - 52 + u ** 1.5 * 34 + sin(u * 3) * -4; const low = y - 22 + u * 11; p.column(x - 62 - i, top, low, (v) => tone(c, 0.82 - (v - top) / 44 + (noise(i / 6, v / 5, 5) - 0.5) * 0.24, x - i, v)); }
  curve(p, [[x - 66, y - 18], [x - 92, y - 5], [x - 118, y - 4], [x - 138, y - 12]], 8, 3, c, 7);
  p.oval(x - 74, y - 34, 8, 7, (_, __, far) => (far > 0.8 ? c[1]! : as(pack(far < 0.35 ? '#a8fff0' : '#1c6c78'), GLOW)));
  p.lamps.push({ x: x - 74, y: y - 34, r: 90, power: 0.56, color: [0.66, 1.1, 1.14], kind: 'pulse' });
  curve(p, [[x - 40, y - 34], [x - 34, y - 12], [x - 20, y - 2]], 7, 3, c, 9);
  for (let k = 0; k < 4; k++) pole(p, x - 20, y - 3, x - 2 + k * 3, y - 6 + k * 3, 2, 1, c, k);
  for (const s of [-1, 1]) curve(p, [[x + 126, spine(126)], [x + 138, spine(126) + s * 5], [x + 150, spine(126) + s * 14]], 4, 2, c, 4);
  for (const a of [-100, 4, 78]) worms(p, x + a, foot(p, x + a, y), r);
};

/** A árvore afogada: morreu de pé quando a água subiu, e o que floresceu nela brilha até hoje. */
const drowned: Draw = (p, { x, y, tall }, r) => {
  const c = ramp('#1a1a16 #34352a #565640 #82805c #b4ac80');
  const h = min(150, tall - 10);
  for (const s of [-1, 1]) for (const [d, w] of [[30, 9], [17, 7]] as const) curve(p, [[x + s * 4, y - h * 0.16], [x + s * d * 0.6, y - 9], [x + s * d, foot(p, x + s * d, y) + 1]], w, 3, c, d);
  curve(p, [[x, y], [x - 5, y - h * 0.35], [x + 5, y - h * 0.7], [x - 2, y - h]], 21, 7, c, 3);
  p.oval(x - 1, y - h * 0.34, 5, 8, (_, __, far) => (far > 0.75 ? c[3]! : pack('#06080a')));
  p.set(x - 3, y - h * 0.34, as(pack('#a8fff0'), GLOW)); p.set(x + 1, y - h * 0.34, as(pack('#a8fff0'), GLOW));
  const fruit = glow(ramp('#2a8a7a #5ae8c8 #e0fff4'));
  for (const [u, s, long] of [[0.5, -1, 44], [0.62, 1, 52], [0.8, -1, 34], [0.9, 1, 30], [1, -1, 20]] as const) {
    const [ax, ay] = [x + (u - 0.6) * 8, y - h * u];
    const tip: [number, number] = [ax + s * long, ay - 12 - long * 0.2];
    curve(p, [[ax, ay], [ax + s * long * 0.5, ay - 3], tip], 7 - u * 2, 2, c, long);
    for (const q of [0.55, 1]) {
      const [fx, fy] = [round(ax + s * long * q), round(ay - 3 - (9 + long * 0.2) * max(0, q - 0.5) * 2)];
      const hang = round(between(r, 9, 22));
      p.lamps.push({ x: fx, y: fy + hang, r: 70, power: 0.52, color: [0.7, 1.12, 1.04], kind: 'pulse' });
      const seed = r() * 9;
      p.props.push({ x: fx - 8, y: fy, w: 16, h: hang + 8, draw(put, time) {
        const sway = (v: number) => round(fx + sin(time * 0.9 + seed + v * 0.1) * (v / hang) * 2.4);
        for (let v = 0; v < hang; v++) put(sway(v), fy + v, c[2]!);
        for (let b = -3; b <= 3; b++) for (let a = -2; a <= 2; a++) if (a * a * 1.7 + b * b < 10) put(sway(hang) + a, fy + hang + b + 2, fruit[a < 0 && b < 0 ? 2 : b > 1 ? 0 : 1]!);
      } });
    }
  }
  for (const a of [-46, -14, 24, 50]) p.props.push(kelp(x + a, foot(p, x + a, y), round(between(r, 26, 62)), ramp('#123f3c #1f6b54 #3fa070 #93dc92'), r() * 9));
};

/** Sino de mergulho: desceu e ninguém puxou de volta. */
const bell: Draw = (p, { x, y }) => {
  const up = headroom(p, x, y) + 6;
  for (let v = 46; v < up; v++) { const k = v % 6; if (k < 4) { p.set(x - 1, y - v, IRON[3]!); p.set(x + 1, y - v, IRON[1]!); if (k === 0 || k === 3) p.set(x, y - v, IRON[2]!); } else p.set(x, y - v, IRON[4]!); }
  for (let v = 0; v < 44; v++) { const half = v < 30 ? 21 - v * 0.05 : 21 * sqrt(max(0, 1 - ((v - 30) / 15) ** 2)); for (let i = -round(half); i <= half; i++) p.set(x + i, y - 4 - v, v % 15 === 0 && abs(i) % 5 === 2 ? BRASS[4]! : tone(BRASS, 0.66 - (i / (half + 1)) * 0.44 + (v % 15 < 2 ? -0.2 : 0) + (noise(i / 4, v / 5, 3) - 0.5) * 0.3, round(x + i), v)); }
  for (const a of [-11, 10]) p.oval(x + a, y - 25, 6, 6, (dx, dy, far) => (far > 0.72 ? BRASS[dx + dy < 0 ? 4 : 1]! : as(pack(dx + dy < -2 ? '#fffbe0' : '#ffdc8c'), GLOW)));
  p.rect(x - 24, y - 5, 49, 5, BRASS[1]!); p.rect(x - 24, y - 5, 49, 1, BRASS[3]!);
  for (const s of [-19, 19]) p.rect(x + s - 2, y - 1, 5, 2, BRASS[0]!);
  p.lamps.push({ x, y: y - 25, r: 120, power: 0.7, color: [1.12, 1, 0.74], kind: 'steady' });
  halo(p, x, y - 25, 30, BRASS[3]!, 0.4);
};

/** O pátio dos trilhos: a última composição nunca saiu. */
const rails: Draw = (p, { x, y }, r) => {
  for (let i = -70; i <= 70; i++) { if (((i % 7) + 7) % 7 < 3) { p.set(x + i, y, WOOD[2]!); p.set(x + i, y + 1, WOOD[0]!); } p.set(x + i, y - 1, IRON[3]!); }
  for (const a of [-46, -14, 18]) { cart(p, x + a, y - 1, r); p.rect(x + a + 13, y - 8, 6, 2, IRON[2]!); }
  // O fim da linha, e a alavanca do desvio.
  for (const s of [-1, 1]) pole(p, x + 50 + s * 5, y, x + 50 + s * 3, y - 18, 4, 4, WOOD, 3 + s);
  pole(p, x + 41, y - 13, x + 59, y - 13, 6, 6, CLOTH, 4);
  pole(p, x + 68, y, x + 74, y - 17, 2, 2, IRON, 3); p.oval(x + 74, y - 18, 2, 2, CLOTH[2]!);
  pole(p, x - 70, y, x - 70, y - 40, 4, 3, WOOD, 5); pole(p, x - 70, y - 38, x - 56, y - 40, 3, 2, WOOD, 6);
  p.props.push(lantern(x - 57, y - 38, 5, p.lamps));
};

/** O elevador da mina: a gaiola parou aqui, e os cabos ainda sobem. */
const lift: Draw = (p, { x, y, tall }) => {
  const H = min(tall + 6, 118);
  for (const s of [-1, 1]) pole(p, x + s * 22, y, x + s * 22, y - H, 5, 5, WOOD, 3 + s);
  for (let v = 20; v < H - 8; v += 26) { pole(p, x - 22, y - v, x + 22, y - v - 20, 2, 2, WOOD, v); pole(p, x + 22, y - v, x - 22, y - v - 20, 2, 2, WOOD, v + 1); }
  pole(p, x - 30, y - H + 2, x + 30, y - H + 2, 6, 6, WOOD, 9);
  p.oval(x, y - H + 15, 11, 11, (dx, dy, far) => (far > 0.78 ? IRON[dx + dy < 0 ? 4 : 2]! : far < 0.24 ? IRON[3]! : abs(dx) < 1 || abs(dy) < 1 ? IRON[2]! : null));
  for (const s of [-10, 10]) p.line([[x + s, y - H + 15], [x + s * 0.5, y - 46]], IRON[1]!);
  for (const s of [-11, 11]) p.line([[x + s, y - H + 15], [x + s, y - headroom(p, x + s, y) - 4]], IRON[1]!);
  p.rect(x - 17, y - 46, 35, 4, IRON[3]!); p.rect(x - 17, y - 42, 35, 1, IRON[0]!);
  for (const a of [-16, -8, 8, 15]) p.rect(x + a, y - 41, 2, 37, IRON[abs(a) > 10 ? 2 : 1]!);
  for (let v = 0; v < 15; v++) for (let i = -14; i <= 14; i++) if ((i + v) % 5 === 0 || (i - v + 40) % 5 === 0) p.set(x + i, y - 19 + v, IRON[2]!);
  p.rect(x - 18, y - 5, 37, 5, WOOD[2]!); p.rect(x - 18, y - 5, 37, 1, WOOD[4]!);
  p.props.push(lantern(x, y - 42, 6, p.lamps));
  block(p, x + 31, y - 20, 11, 20, IRON, 5); pole(p, x + 36, y - 15, x + 43, y - 27, 2, 2, IRON, 3); p.oval(x + 43, y - 28, 2, 2, CLOTH[2]!);
};

/** A máquina que furava a montanha, com a broca ainda cravada. */
const drill: Draw = (p, { x, y }, r) => {
  const c = ramp('#231613 #4c2c1c #80502c #b47c40 #dcb06c');
  for (let i = 0; i < 46; i++) { const half = 19 * (1 - i / 48); for (let j = -round(half); j <= half; j++) p.set(x - 34 - i, y - 25 + j, tone(IRON, 0.62 - (j / half) * 0.46 + ((i + j * 0.9 + 60) % 11 < 3 ? -0.34 : 0.1), x - i, y + j)); }
  boulder(p, x - 78, y + 1, 30, 26, p.theme.rock.slice(1), 4); boulder(p, x - 62, y + 1, 18, 11, p.theme.rock.slice(1), 9);
  for (let i = -34; i <= 46; i++) { const h = i > 40 ? 15 : 20; for (let j = -h; j <= h; j++) p.set(x + i, y - 27 + j, (i + 34) % 20 < 2 ? c[1]! : (i + 34) % 20 === 4 && j % 6 === 0 ? c[4]! : tone(c, 0.62 - (j / h) * 0.46 + (noise((x + i) / 6, j / 5, 8) - 0.5) * 0.34, round(x + i), y + j)); }
  p.rect(x + 20, y - 62, 9, 17, c[1]!); p.rect(x + 18, y - 65, 13, 4, c[3]!);
  p.oval(x - 4, y - 31, 7, 7, (dx, dy, far) => (far > 0.76 ? BRASS[3]! : abs(dx - dy * 0.6) < 0.8 && dy < 1 ? CLOTH[2]! : pack('#e8e0c8')));
  for (const a of [-22, 4, 30]) p.oval(x + a, y - 7, 7.5, 7.5, (dx, dy, far) => IRON[far > 0.8 ? 1 : far > 0.55 ? 3 : abs(dx) < 1 || abs(dy) < 1 ? 2 : 0]!);
  p.rect(x + 46, y - 36, 15, 3, IRON[2]!); pole(p, x + 60, y - 35, x + 60, y - 1, 3, 3, IRON, 4);
  for (let k = 0; k < 26; k++) { const a = x + between(r, -30, 44); const b = y - 47 + between(r, 0, 5); if (p.get(a, b)) p.set(a, b, p.theme.cover.colors[2]!); }
  p.props.push(lantern(x + 60, y - 33, 6, p.lamps));
};

/** O desabamento: alguém ficou do lado de lá, e a lanterna, do lado de cá. */
const cavein: Draw = (p, { x, y, tall }, r) => {
  const H = min(tall, 56);
  for (let k = 0; k < 26; k++) { const u = r(); const a = x - 46 + u * 78; boulder(p, a, y + 2 - r() * H * (1 - u) * 0.9, between(r, 12, 24), between(r, 8, 17), p.theme.rock.slice(1), k * 5); }
  pole(p, x - 30, y - H + 4, x + 12, y - 8, 6, 5, WOOD, 3); pole(p, x - 8, y - H * 0.7, x + 32, y - 2, 5, 4, WOOD, 5);
  // Uma mão de pinguim de luva: não, só a ponta do cachecol, presa na pedra.
  p.props.push(cloth(round(x + 9), round(y - 17), 17, 5, CLOTH, 'flag', 0.4, 3));
  p.oval(x + 34, y - 4, 6, 5, (dx, dy) => (dy > 1 ? null : tone(BRASS, 0.7 - dx * 0.07, x + dx, y + dy))); p.rect(x + 27, y - 4, 15, 2, BRASS[1]!); p.rect(x + 39, y - 8, 3, 3, as(pack('#fff4c0'), GLOW));
  p.lamps.push({ x: x + 42, y: y - 7, r: 84, power: 0.66, color: [1.12, 1.02, 0.78], kind: 'fire' });
  cart(p, x + 52, y, r);
};

/** O cogumelo mais velho de todos dorme em pé, de barba. */
const eldercap: Draw = (p, { x, y, wide, tall }, r) => {
  const h = min(tall - 12, 118);
  const R = min(wide * 0.46, 62);
  toadstool(p, { x, y: y - h, r: R, base: y, side: 1, hue: 0 }, r);
  for (let v = 0; v < h * 0.62; v++) { const half = 15 + (1 - v / (h * 0.62)) ** 2.4 * 13 + sin(v / 9) * 1.4; for (let i = -round(half); i <= half; i++) p.set(x + i, y - v, tone(PALLID, 0.64 - (i / half) * 0.4 + (wave(i * 0.8 + 40, 7) - 0.5) * 0.32, round(x + i), y - v)); }
  const e = y - h * 0.5;
  for (const s of [-1, 1]) { curve(p, [[x + s * 10, e - 1], [x + s * 6, e + 2], [x + s * 2.5, e]], 2, 2, [PALLID[0]!, PALLID[0]!, PALLID[1]!], 3); curve(p, [[x + s * 12, e - 6], [x + s * 6, e - 7], [x + s * 2, e - 5]], 3, 2, PALLID.slice(2), 4); }
  lump(p, x, e + 6, 4, 4.4, PALLID.slice(1), 3, 0.06);
  for (let k = -6; k <= 6; k++) { let a = x + k * 1.7; for (let v = 0; v < 30 - abs(k) * 2.4; v++) { a += (chance(k, v >> 1, 5) - 0.5) * 0.9; p.set(a, e + 11 + v, PALLID[v % 9 > 6 ? 4 : k & 1 ? 3 : 2]!); } }
  for (const [a, d] of [[-0.7, 20], [-0.38, 32], [0.4, 27], [0.74, 15]] as const) p.props.push(lantern(round(x + a * R), round(y - h + 23), d, p.lamps, HUES[2], [1.1, 0.96, 0.7]));
  for (const a of [-44, -30, 32, 47]) caplets(p, x + a, y, r);
};

/** A roda: nasceram em volta de quem parou para ouvir. */
const ring: Draw = (p, { x, y }, r) => {
  const all = Array.from({ length: 11 }, (_, k) => (k * PI * 2) / 11).sort((a, b) => sin(a) - sin(b));
  for (const a of all) if (sin(a) < 0) caplets(p, x + cos(a) * 46, y - 1 + sin(a) * 2, r);
  block(p, x - 15, y - 7, 31, 7, p.theme.rock.slice(1), 3);
  figure(p, x, y - 7, 34, 1, ramp('#1c2c34 #34545c #5c8c84 #98c4a8 #d8f4d0'), 9);
  for (const a of all) if (sin(a) >= 0) caplets(p, x + cos(a) * 46, y + sin(a) * 2, r);
  p.lamps.push({ x, y: y - 26, r: 130, power: 0.56, color: [0.8, 1.1, 1.04], kind: 'pulse' });
  p.props.push({ x: x - 50, y: y - 74, w: 100, h: 70, draw(put, time) { for (let k = 0; k < 16; k++) { const a = time * 0.5 + (k * PI) / 8; put(round(x + cos(a) * 40), round(y - 30 + sin(a) * 7 - ((time * 6 + k * 11) % 34)), as(HUES[k % 3]![3]!, GLOW)); } } });
};

/** A rainha: a casca ficou no trono, e ninguém teve coragem de tirar. */
const queen: Draw = (p, { x, y, tall }) => {
  const dark = ramp('#1c0c08 #3c1c0c #6c3814 #a86420 #e0a040');
  const c = glow(ramp('#8a440c #d88420 #ffc850 #fff0b0'));
  const R = min(56, tall * 0.5);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = max(abs(j), abs(i) * 0.87 + abs(j) * 0.5); if (d < R && y - R + 6 + j < y) p.set(x + i, y - R + 6 + j, d > R - 5 ? WAX[i + j < 0 ? 4 : 1]! : d > R - 8 ? WAX[0]! : blend(tone(c, 0.52 - (d / R) * 0.5, x + i, j), p.theme.wall[1]!, 0.34)); }
  p.lamps.push({ x, y: y - R, r: 160, power: 0.72, color: [1.16, 0.98, 0.68], kind: 'pulse' });
  for (let k = 0; k < 4; k++) block(p, x - 46 + k * 7, y - 6 - k * 4, 92 - k * 14, 5, WAX, k, 0.06);
  const b = y - 22;
  // Asas em farrapos, o ventre listrado, o peito de pelo e a cabeça com a coroa de antenas.
  for (const s of [-1, 1]) for (let d = 0; d < 46; d++) for (let o = 0; o < 15 * sin((d / 46) * PI) ** 0.7; o++) if (noise(d / 5, o / 4, 8) < 0.64) p.set(x + 4 + s * (d * 0.9 + 6), b - 24 - d * 0.5 + o, blend(tone(ramp('#a87838 #e0bc70 #fff0c0'), d % 7 === 0 || o < 1 ? 0.1 : 0.7, d, o), c[1]!, 0.3));
  p.oval(x + 20, b - 6, 27, 12, (dx, dy, far) => (floor((dx + 40 + dy * 0.3) / 7) % 2 ? tone(dark, 0.3 - dy * 0.03, x + dx, dy) : tone(dark, 0.86 - far * 0.24 - dy * 0.03, x + dx, dy)));
  lump(p, x - 10, b - 13, 12, 11, ramp('#6a3c10 #b8782c #ecb85c #ffeab0'), 5, 0.24);
  p.oval(x - 25, b - 17, 8, 8, (dx, dy, far) => tone(dark, 0.66 - far * 0.36 - dx * 0.02, round(x + dx), round(dy)));
  p.oval(x - 28, b - 18, 3, 3.6, pack('#0c0608'));
  for (const s of [-1, 0, 1]) curve(p, [[x - 25 + s * 3, b - 24], [x - 26 + s * 7, b - 33], [x - 25 + s * 11, b - 39]], 2, 1, GOLD, 3);
  for (let k = 0; k < 3; k++) curve(p, [[x - 14 + k * 9, b - 4], [x - 23 + k * 11, b + 3], [x - 20 + k * 11, b + 11]], 3, 1, dark, k);
};

/** Cascata de mel, devagar, desde sempre. */
const honeyfall: Draw = (p, { x, y }, r) => {
  const tall = headroom(p, x, y) + 3;
  const c = glow(ramp('#a85c0c #e8981c #ffcc48 #fff2b0'));
  const top = y - tall;
  for (const a of [-14, 13]) honeyPool(p, x + a, y, r);
  p.lamps.push({ x, y: y - tall * 0.5, r: 120, power: 0.6, color: [1.16, 0.98, 0.62], kind: 'steady' });
  p.props.push({ x: x - 14, y: top, w: 28, h: tall + 2, draw(put, time) {
    for (let v = 0; v < tall + 1; v++) {
      const half = 5 + sin(v * 0.07 - time * 0.9) * 1.4 + max(0, 5 - v) + max(0, v - tall + 7) * 1.1;
      for (let i = -round(half); i <= half; i++) { const k = (v - time * 11 + abs(i) * 3 + 900) % 23; put(round(x + i + sin(v * 0.05) * 1.5), round(top + v), c[i <= -half + 1.4 ? 3 : k < 3 ? 3 : i > half - 2 ? 0 : k < 12 ? 2 : 1]!); }
    }
  } });
};

/** A flor das copas: abre inteira só para quem fica longe. */
const bloom: Draw = (p, { x, y, tall }) => {
  const c = ramp('#7a1c5c #c8408c #f884b8 #ffd0e0 #ffffff');
  const h = min(54, tall * 0.5);
  curve(p, [[x - 3, y], [x + 4, y - h * 0.4], [x - 2, y - h * 0.75], [x, y - h]], 9, 6, LEAF, 5);
  for (const s of [-1, 1]) for (let d = 0; d < 32; d++) { const half = sin((d / 32) * PI) * 6; for (let o = -half; o <= half; o++) p.set(x + s * (4 + d), y - 8 - sin(d / 14) * 9 + o, LEAF[abs(o) < 0.6 ? 3 : o < 0 ? 2 : 1]!); }
  p.lamps.push({ x, y: y - h - 8, r: 130, power: 0.62, color: [1.1, 0.96, 1], kind: 'pulse' });
  const heart = glow(ramp('#e8982c #ffe070 #fffbd8'));
  p.props.push({ x: x - 48, y: round(y - h - 48), w: 96, h: 74, draw(put, time, wind, near) {
    const open = 1 - min(1, near ?? 0);
    const breath = 0.94 + sin(time * 0.7) * 0.05;
    const [bx, by] = [x + wind * 2, y - h - 4];
    for (const [n, size, lift, dim] of [[7, 40, 0, 1], [6, 29, 5, 0]] as const) for (let q = 0; q < n; q++) {
      const a = -PI / 2 + (q - (n - 1) / 2) * (0.16 + open * 0.36);
      for (let d = 2; d < size * breath; d++) { const half = sin((d / size) * PI * 0.92) * 7 * (0.5 + open * 0.5); for (let o = -half; o <= half; o++) put(round(bx + cos(a) * d - sin(a) * o), round(by - lift + sin(a) * d * 0.9 + cos(a) * o + (d / size) ** 3 * 9 * open), c[max(0, min(4, round((d / size) * 3 - dim + (abs(o) < 0.7 ? 1 : 0) + (o < 0 ? 0.5 : 0))))]!); }
    }
    for (let q = 0; q < 9 * open; q++) { const a = -PI / 2 + (q - 4) * 0.2; const d = 15 + (q % 3) * 3; for (let v = 4; v < d; v++) put(round(bx + cos(a) * v), round(by - 4 + sin(a) * v), heart[0]!); put(round(bx + cos(a) * d), round(by - 4 + sin(a) * d), heart[2]!); put(round(bx + cos(a) * d + 1), round(by - 4 + sin(a) * d), heart[1]!); }
  } });
};

/** Casa na árvore: a porta é pequena, e a chaleira ainda está no fogo. */
const treehouse: Draw = (p, { x, y }, r) => {
  for (const [a, b] of [[-34, -28], [34, 28], [-12, -10], [14, 11]] as const) pole(p, x + a, y, x + b, y - 24, 4, 4, WOOD, a);
  planks(p, x - 38, x + 38, () => y - 28, () => y - 23, WOOD, 4);
  planks(p, x - 28, x + 28, () => y - 62, () => y - 29, ramp('#3a2620 #61422f #8c6546 #b88f62 #dcba88'), 6);
  for (let v = 0; v < 24; v++) { const half = 38 - v * 1.5; for (let i = -half; i <= half; i++) p.set(x + i, y - 61 - v, p.leaf(x + i, v, 9, LEAF[0]!, LEAF[1]!, LEAF[2]!)); }
  p.oval(x - 10, y - 39, 7, 10, (_, __, far) => (far > 0.76 ? WOOD[4]! : WOOD[1]!)); p.set(x - 6, y - 38, GOLD[3]!);
  for (const a of [10, 21]) { p.rect(x + a - 4, y - 52, 9, 10, WOOD[0]!); p.rect(x + a - 3, y - 51, 7, 8, as(pack('#ffdc8c'), GLOW)); p.rect(x + a, y - 51, 1, 8, WOOD[1]!); }
  p.lamps.push({ x: x + 15, y: y - 46, r: 90, power: 0.6, color: [1.12, 0.98, 0.74], kind: 'fire' });
  for (let i = -36; i <= 36; i++) if (i < -20 || i > -2) { p.set(x + i, y - 38, WOOD[3]!); if (i % 8 === 0) p.column(x + i, y - 38, y - 28, () => WOOD[2]!); }
  for (const s of [-19, -12]) p.line([[x + s, y - 27], [x + s - 1, y]], DRIFT[2]!);
  for (let v = 3; v < 26; v += 5) p.line([[x - 20, y - v], [x - 12, y - v]], DRIFT[3]!);
  p.rect(x + 16, y - 92, 6, 16, WOOD[1]!); p.props.push(smoke(x + 19, y - 92, 46, pack('#e8ecdc'), 0.8));
  p.props.push(cloth(round(x - 26), round(y - 100), 18, 11, CLOTH, 'flag', 0.1, r() * 9)); pole(p, x - 27, y - 72, x - 27, y - 102, 2, 2, WOOD, 3);
};

/** O moinho: gira com vento de verdade. */
const windmill: Draw = (p, { x, y }, r) => {
  const c = ramp('#5c4636 #8c7054 #bca078 #e4cca0 #fbf0d4');
  const H = 74;
  for (let v = 0; v < H; v++) { const half = 21 - (v / H) * 8; for (let i = -round(half); i <= half; i++) p.set(x + i, y - 1 - v, tone(c, 0.72 - (i / half) * 0.36 + ((v % 9 === 0 || (i + floor(v / 9) * 5 + 40) % 13 === 0) ? -0.16 : 0) + (noise((x + i) / 4, v / 4, 5) - 0.5) * 0.2, round(x + i), y - v)); }
  for (let v = 0; v < 19; v++) { const half = 17 * (1 - v / 20) + 1; for (let i = -round(half); i <= half; i++) p.set(x + i, y - H - v, tone(ramp('#4c1c18 #8c3424 #c85c34 #f0945c'), 0.74 - (i / half) * 0.3 + (v % 4 === 0 ? -0.24 : 0), round(x + i), v)); }
  p.oval(x, y - 10, 7, 11, (dx, dy, far) => (y - 10 + dy > y - 1 ? null : far > 0.76 ? WOOD[3]! : WOOD[dx > 0 ? 0 : 1]!));
  for (const v of [34, 54]) { p.rect(x - 4, y - v - 5, 8, 9, WOOD[1]!); p.rect(x - 3, y - v - 4, 6, 7, as(pack('#ffe09c'), GLOW)); p.rect(x, y - v - 4, 1, 7, WOOD[1]!); }
  p.lamps.push({ x, y: y - 40, r: 70, power: 0.4, color: [1.1, 0.98, 0.76], kind: 'fire' });
  const sail = [pack('#f4ecd8'), pack('#d4c4a4')];
  const own = r() * 6;
  p.props.push({ x: x - 52, y: y - H - 56, w: 104, h: 104, draw(put, time, wind) {
    const a = own + time * 0.42 + wind * 0.3;
    for (let q = 0; q < 4; q++) {
      const [ux, uy] = [cos(a + q * PI / 2), sin(a + q * PI / 2)];
      for (let d = 2; d < 49; d++) {
        put(round(x + ux * d), round(y - H - 4 + uy * d), WOOD[d & 1 ? 3 : 2]!);
        if (d > 10) for (let o = 1; o < 11; o++) if (d % 8 === 2 || o === 10) put(round(x + ux * d - uy * o), round(y - H - 4 + uy * d + ux * o), WOOD[3]!); else if (chance(floor(d / 8), q, 7) > 0.14) put(round(x + ux * d - uy * o), round(y - H - 4 + uy * d + ux * o), sail[(d + o) % 7 === 0 ? 1 : 0]!);
      }
    }
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) put(x + i, y - H - 4 + j, IRON[abs(i) + abs(j) < 2 ? 4 : 2]!);
  } });
  for (const a of [-30, 29]) lump(p, x + a, y - 5, 6, 6, ramp('#7a6444 #ac9468 #d8c498 #f4e8c8'), a + 40, 0.12);
};

/** O observatório: alguém passou a vida olhando para cima, e parou no meio de uma conta. */
const observatory: Draw = (p, { x, y }, r) => {
  const c = ramp('#2c3448 #4c5870 #7c8ca0 #b0bcc4 #e4e8e0');
  block(p, x - 62, y - 6, 124, 6, c, 3); block(p, x - 54, y - 12, 108, 6, c, 4);
  for (let i = -45; i <= 45; i++) p.column(x + i, y - 44, y - 12, (v) => tone(c, 0.64 - (i / 110) + ((v - y) % 8 === 0 || (i + ((v - y) >> 3) * 7 + 200) % 15 === 0 ? -0.2 : 0) + (noise(i / 5, v / 4, 6) - 0.5) * 0.18, x + i, v));
  for (let j = 0; j < 42; j++) { const half = 46 * sqrt(1 - (j / 43) ** 2); for (let i = -round(half); i <= half; i++) { const slit = i > 8 - j * 0.12 && i < 21 - j * 0.34; p.set(x + i, y - 45 - j, slit ? pack('#0c1428') : tone(ramp('#1c4450 #2c6c74 #4c9c98 #8cccb8 #d8f4dc'), 0.74 - (i / 46) * 0.36 - (j % 14 === 0 ? 0.2 : 0) + (noise((x + i) / 6, j / 5, 4) - 0.5) * 0.26, round(x + i), j)); } }
  // A luneta, apontada para o mesmo lugar há cem anos.
  pole(p, x + 2, y - 46, x + 34, y - 104, 11, 8, BRASS, 3, 0.1); pole(p, x + 27, y - 92, x + 37, y - 110, 11, 12, BRASS, 5, 0.1);
  p.oval(x + 37, y - 110, 5, 3, as(pack('#c8f4ff'), GLOW));
  p.lamps.push({ x: x + 37, y: y - 110, r: 80, power: 0.44, color: [0.84, 1.04, 1.16], kind: 'pulse' });
  p.oval(x - 22, y - 24, 8, 12, (_, dy, far) => (y - 24 + dy > y - 13 ? null : far > 0.8 ? c[4]! : pack('#10131f')));
  for (const a of [4, 24]) { p.oval(x + a, y - 31, 6, 7, (dx, dy, far) => (far > 0.76 ? BRASS[3]! : as(pack((round(dx * 3 + dy * 5) % 7) === 0 ? '#fff8d8' : '#284c84'), GLOW))); p.lamps.push({ x: x + a, y: y - 31, r: 50, power: 0.4, color: [0.84, 0.98, 1.16], kind: 'pulse' }); }
  // Os astros de latão, no pátio.
  for (const [a, s] of [[-68, 5], [66, 4]] as const) { pole(p, x + a, y, x + a, y - 20, 3, 2, BRASS, 3); p.oval(x + a, y - 24, s + 4, s + 1, (_, __, far) => (far > 0.84 ? BRASS[2]! : null)); p.oval(x + a, y - 24, s, s, (dx, dy) => tone(BRASS, 0.66 - (dx + dy) * 0.06, x + dx, y + dy)); }
  void r;
};

/** As pedras em pé: marcam alguma coisa, e acendem quando ninguém olha. */
const monoliths: Draw = (p, { x, y }, r) => {
  const c = ramp('#3c3430 #665a50 #948470 #c0ae90 #e8dabc');
  const ink = glow(ramp('#2c8c8c #7ce8d0 #e0fff0'));
  const at = [-92, -62, -33, 0, 33, 62, 92];
  at.forEach((a, k) => {
    const low = foot(p, x + a, y);
    const h = low - y + [34, 52, 67, 50, 67, 50, 30][k]! + ([2, 4].includes(k) ? 0 : between(r, -4, 4));
    const w = k === 3 ? 20 : 15;
    const lean = k === 6 ? 0.34 : [2, 4].includes(k) ? 0 : between(r, -0.05, 0.05);
    for (let v = -2; v < h; v++) { const half = (w / 2) * (1 - (max(0, v) / h) ** 6 * 0.6) * (0.9 + wave(v / 9 + 9, k * 7) * 0.2); for (let i = -round(half); i <= half; i++) p.set(x + a + i + lean * v, low - v, tone(c, 0.7 - (i / half) * 0.4 + (noise((x + a + i) / 4, v / 4, k) - 0.5) * 0.4, round(x + a + i), low - v)); }
    for (let q = 0; q < 3; q++) { const b = low - h * (0.34 + q * 0.17); p.line([[x + a + lean * (low - b) - 3, b], [x + a + lean * (low - b) + (q & 1 ? -1 : 3), b - 3], [x + a + lean * (low - b) + 3, b + 1]], ink[1]!); p.set(x + a + lean * (low - b), b + 2, ink[2]!); }
    p.lamps.push({ x: x + a, y: low - h * 0.5, r: 54, power: 0.36, color: [0.76, 1.1, 1.06], kind: 'pulse' });
  });
  for (const a of [-47.5, 47.5]) block(p, x + a - 24, y - 75, 48, 9, c, a + 60, 0.2);
  block(p, x - 15, y - 11, 31, 5, c, 7); for (const s of [-10, 7]) block(p, x + s, y - 6, 5, 6, c, 8);
};

/** O balão caiu de mansinho. A cesta está vazia. */
const balloon: Draw = (p, { x, y }, r) => {
  const bands = [ramp('#6a1820 #b03030 #e0584c #ff9c80'), ramp('#a8803c #dcb864 #f8e4a4 #fffbe4'), ramp('#1c4c64 #2c7c94 #58b4bc #b0ecdc')];
  for (let i = -62; i <= 40; i++) {
    const u = (i + 62) / 102;
    const top = y - sin(u * PI) ** 0.6 * (26 + sin(u * 9) * 5) - (u > 0.3 && u < 0.72 ? 9 : 0);
    const band = bands[floor(u * 9 + sin(u * 20) * 0.3) % 3]!;
    p.column(x + i, top, y + 1, (v) => tone(band, 0.82 - ((v - top) / 36) * 0.5 + sin(u * 50 + (v - top) * 0.14) * 0.24, x + i, v));
  }
  for (const [a, b] of [[-20, -32], [6, -34], [30, -20]] as const) p.line([[x + a, y + b], [x + 52, y - 18]], DRIFT[1]!);
  for (let j = 0; j < 19; j++) for (let i = 0; i < 24; i++) { const [a, b] = [x + 44 + i + j * 0.34, y - 20 + j - i * 0.2 + 2]; if (b < y + 1) p.set(a, b, j < 2 ? WOOD[4]! : (floor(i / 3) + floor(j / 3)) % 2 ? STRAW[1]! : STRAW[0]!); }
  for (const a of [33, 80]) lump(p, x + a, y - 3, 4, 4, ramp('#6a5438 #9c8058 #c8ac7c'), a, 0.1);
  p.props.push(cloth(round(x - 30), round(y - 42), 15, 10, CLOTH, 'flag', 0.5, 4)); pole(p, x - 31, y - 30, x - 31, y - 44, 2, 2, WOOD, 3);
  void r;
};

/** O vilarejo que queimou. As chaminés sobraram. */
const hamlet: Draw = (p, { x, y: level }, r) => {
  let y = level;
  for (const [a, w, h] of [[-72, 44, 36], [2, 54, 44], [78, 42, 33]] as const) {
    y = foot(p, x + a, level);
    for (const s of [-1, 1]) pole(p, x + a + s * w / 2, y, x + a + s * (w / 2 - 1), y - h * between(r, 0.7, 1.1), 5, 4, COAL, a + s);
    pole(p, x + a - w / 2, y - h * 0.84, x + a + w * 0.2, y - h * 1.26, 4, 3, COAL, 4); pole(p, x + a - 2, y - h * 1.28, x + a + w * 0.44, y - h * 0.5, 4, 3, COAL, 5);
    pole(p, x + a - w / 2, y - h * 0.44, x + a + w / 2, y - h * 0.5, 3, 3, COAL, 6);
    planks(p, x + a - w / 2, x + a - 4, () => y - h * 0.44, () => y, COAL.slice(1), a + 90, (b, v) => noise(b / 6, v / 6, 9) > 0.46);
    const s = a < 0 ? 1 : -1;
    for (let v = 0; v < h * 1.5; v += 5) block(p, x + a + s * (w / 2 - 12) - 5, y - 5 - v, 12, 5, ramp('#2c2224 #54403c #806058 #a88878'), v + a, 0.14);
    for (let k = 0; k < 7; k++) { const b = x + a + between(r, -w / 2, w / 2); p.set(b, y - 1, as(p.theme.accent[1]!, GLOW)); p.set(b + 1, y - 2, as(p.theme.accent[2]!, GLOW)); }
    p.props.push(smoke(x + a + s * (w / 2 - 11), y - h * 1.5 - 4, 54, pack('#8c807c'), 0.7));
  }
  p.lamps.push({ x, y: y - 8, r: 150, power: 0.42, color: [1.14, 0.84, 0.62], kind: 'fire' });
  y = foot(p, x + 44, level);
  // O poço, inteiro, e um cachecol pequeno amarrado nele.
  block(p, x + 34, y - 12, 20, 12, p.theme.rock.slice(1), 5); for (const s of [35, 52]) pole(p, x + s, y - 12, x + s, y - 30, 2, 2, COAL, s); pole(p, x + 32, y - 31, x + 56, y - 31, 4, 4, COAL, 6);
  p.props.push(cloth(round(x + 53), round(y - 27), 13, 5, CLOTH, 'flag', 0.2, 2));
  fireweed(p, x - 34, y, r);
};

/** O broto: a floresta começa de novo por aqui. */
const sprout: Draw = (p, { x, y }, r) => {
  for (let i = -19; i <= 19; i++) { const top = y - 13 - wave(i / 5, 4) * 8 + abs(i) * 0.24; p.column(x + i, top, y + 1, (v) => tone(COAL, 0.6 - i / 60 + (wave(i * 0.8 + 30, 7) - 0.5) * 0.4 + (v - top < 1 ? 0.3 : 0), x + i, v)); }
  curve(p, [[x - 1, y - 14], [x + 2, y - 30], [x - 1, y - 46]], 5, 3, ramp('#3c5424 #64843c #98b85c #d0e490'), 4);
  for (const [a, b, s] of [[-12, -44, 12], [11, -48, 13], [0, -58, 14], [-5, -36, 8]] as const) leaves(p, x + a, y + b, s, s * 0.66, ramp('#2f7a3a #58ac48 #98dc64 #e8ffa8'), b + 90, 6);
  halo(p, x, y - 48, 30, pack('#d0ff9a'), 0.34);
  p.lamps.push({ x, y: y - 46, r: 130, power: 0.66, color: [0.98, 1.16, 0.8], kind: 'pulse' });
  for (const a of [-29, 29]) { fireweed(p, x + a, y, r); shoot(p, x + a * 0.8, y, r); }
  p.props.push({ x: x - 34, y: y - 76, w: 68, h: 74, draw(put, time) { for (let k = 0; k < 9; k++) { const life = (time * 0.1 + k / 9) % 1; put(round(x + sin(k * 7 + time * 0.6) * 26), round(y - 8 - life * 62), as(pack(k & 1 ? '#e8ffa8' : '#b0f07c'), GLOW)); } } });
};

/** A torre de quem vigiava o fogo. Ele viu, e tocou o sino. */
const watch: Draw = (p, { x, y, tall }) => {
  const H = min(84, tall - 6);
  const lean = 7;
  const at = (v: number) => (v / H) * lean;
  for (const s of [-15, 15]) pole(p, x + s, y, x + s * 0.7 + lean, y - H, 4, 3, COAL, s);
  for (let v = 8; v < H - 12; v += 21) { pole(p, x - 14 + at(v), y - v, x + 11 + at(v + 19), y - v - 19, 2, 2, COAL, v); pole(p, x + 14 + at(v), y - v, x - 11 + at(v + 19), y - v - 19, 2, 2, COAL, v + 1); }
  planks(p, x + lean - 20, x + lean + 20, () => y - H - 3, () => y - H + 2, COAL.slice(1), 3);
  for (const s of [-15, 15]) pole(p, x + lean + s, y - H, x + lean + s, y - H - 26, 3, 3, COAL, s + 5);
  for (let v = 0; v < 13; v++) for (let i = -23 + v * 1.5; i <= 23 - v * 1.5; i++) if (noise(i / 4, v / 3, 7) < 0.7) p.set(x + lean + i, y - H - 26 - v, tone(COAL, 0.66 - i / 60 + (v % 4 === 0 ? -0.2 : 0), round(x + i), v));
  for (let i = -18; i <= 18; i++) { p.set(x + lean + i, y - H - 11, COAL[3]!); if (i % 6 === 0) p.column(x + lean + i, y - H - 11, y - H - 2, () => COAL[2]!); }
  for (let j = 0; j < 9; j++) for (let i = -2 - j * 0.34; i <= 2 + j * 0.34; i++) p.set(x + lean + i, y - H - 24 + j, BRASS[i < 0 ? 3 : 1]!);
  for (const s of [-4, 3]) p.line([[x + s, y], [x + s + lean * 0.9, y - H]], COAL[3]!);
  for (let v = 5; v < H; v += 6) if (chance(v, 3, 3) > 0.2) p.line([[x - 4 + at(v), y - v], [x + 3 + at(v), y - v]], COAL[4]!);
};

/** O colosso: a cabeça do rei, tombada, e a ponta de uma nadadeira pedindo para sair. */
const colossus: Draw = (p, { x, y }, r) => {
  const c = SAND;
  const [cx, cy, R] = [x - 22, y - 34, 52];
  const a0 = -0.22;
  for (let j = -R; j <= 44; j++) for (let i = -R - 4; i <= R + 4; i++) {
    const [u, v] = [(i * cos(a0) + j * sin(a0)) / (R + 2), (-i * sin(a0) + j * cos(a0)) / (R - 4)];
    const far = Math.hypot(u, v) + (noise((cx + i) / 9, (cy + j) / 9, 4) - 0.5) * 0.08;
    if (far > 1 || cy + j > y + 2) continue;
    const crackle = abs(noise((cx + i) / 15, (cy + j) / 15, 9) - 0.5) < 0.016;
    p.set(cx + i, cy + j, crackle ? c[0]! : tone(c, 0.64 - u * 0.24 - v * 0.36 + (noise((cx + i) / 3, (cy + j) / 3, 6) - 0.5) * 0.2 + ((round(v * 44) + 99) % 11 === 0 ? -0.12 : 0), cx + i, cy + j));
  }
  // O bico partido, o olho fundo e a faixa vidrada da coroa.
  p.poly([{ x: cx + 42, y: cy - 8 }, { x: cx + 84, y: cy + 12 }, { x: cx + 76, y: cy + 20 }, { x: cx + 40, y: cy + 16 }], (a, b) => tone(ramp('#6a341c #a85c28 #e09040 #fcc878'), 0.84 - (b - cy + 8) / 40 + (noise(a / 4, b / 4, 3) - 0.5) * 0.3, a, b));
  p.oval(cx + 22, cy - 9, 9, 11, (_, __, far) => (far > 0.84 ? c[4]! : far > 0.6 ? c[1]! : pack('#2a1414')));
  for (let i = -40; i <= 42; i++) { const b = cy - 31 - sqrt(max(0, 1 - (i / 50) ** 2)) * 12 - i * 0.22; for (let v = 0; v < 9; v++) p.set(cx + i - 2, b + v, v === 0 || v === 8 ? GOLD[3]! : (i + 60) % 12 < 5 ? GLAZE[v < 4 ? 3 : 2]! : GLAZE[1]!); if ((i + 60) % 17 === 0) for (let v = 0; v < 15; v++) for (let q = -3 + v * 0.2; q <= 3 - v * 0.2; q++) p.set(cx + i + q - v * 0.2, b - v, v > 12 ? GOLD[4]! : tone(GOLD, 0.6 - q * 0.1, cx + i + q, v)); }
  curve(p, [[x + 92, y + 4], [x + 99, y - 18], [x + 93, y - 40], [x + 82, y - 52]], 22, 9, c, 5);
  for (let k = 0; k < 3; k++) p.line([[x + 82 + k * 5, y - 44 + k * 10], [x + 95 + k * 3, y - 40 + k * 10]], c[1]!);
  for (const [a, w, h] of [[-78, 26, 11], [-20, 44, 7], [40, 30, 9], [94, 27, 9]] as const) lump(p, x + a, y + 2, w, h, p.theme.cover.colors, a + 90, 0.08, y);
  block(p, x + 52, y - 9, 15, 10, c, 4, 0.3); block(p, x - 112, y - 7, 13, 8, c, 6, 0.3);
  void r;
};

/** A ampulheta: ainda conta. Ninguém sabe o quê. */
const hourglass: Draw = (p, { x, y, tall }) => {
  const H = min(92, tall - 8);
  const mid = y - 9 - H / 2;
  const half = (v: number) => 2 + abs(v) ** 0.8 * 24;
  block(p, x - 44, y - 5, 88, 5, SAND, 2);
  for (const b of [y - 11, y - 9 - H]) { block(p, x - 33, b, 66, 6, GOLD, b, 0.02); p.rect(x - 33, b + 2, 66, 1, GLAZE[1]!); }
  for (const s of [-29, 29]) pole(p, x + s, y - 8, x + s, y - 6 - H, 4, 4, GOLD, s);
  for (let j = -H / 2 + 4; j <= H / 2 - 4; j++) { const v = (j / (H / 2)); const w = half(v); for (let i = -round(w); i <= w; i++) { const rim = abs(i) > w - 1.4; p.set(x + i, mid + j, rim ? as(pack(i < 0 ? '#e8fff8' : '#7cc8c0'), GLOW) : i < -w * 0.5 && i > -w * 0.72 ? as(pack('#a8e8dc'), GLOW) : blend(p.get(x + i, mid + j) || p.theme.wall[1]!, pack('#4c9c98'), 0.34)); } }
  p.lamps.push({ x, y: mid, r: 140, power: 0.62, color: [1.1, 1.04, 0.84], kind: 'pulse' });
  const grain = glow(ramp('#c8843c #f0bc60 #ffe8a0'));
  p.props.push({ x: x - 28, y: round(mid - H / 2), w: 56, h: round(H), draw(put, time) {
    const level = 0.5 + sin(time * 0.02) * 0.3;
    for (let j = -H / 2 + 5; j <= H / 2 - 5; j++) {
      const v = j / (H / 2);
      const w = half(v) - 2;
      if (j < 0 ? -v > 1 - level * 0.9 : false) continue;
      for (let i = -round(w); i <= w; i++) { const fill = j < 0 ? true : v > 1 - (1 - level) * 0.8 + (abs(i) / 24) * 0.3; if (fill) put(round(x + i), round(mid + j), grain[(i * 7 + round(j) * 5 + 300) % 11 === 0 ? 2 : (i + round(j) + 300) % 4 === 0 ? 0 : 1]!); }
      if (j >= 0) put(round(x + sin(j + time * 20) * 0.6), round(mid + j), grain[2]!);
    }
  } });
};

/** O oásis: três palmeiras, e a barraca de quem achou que ia parar só uma noite. */
const oasis: Draw = (p, { x, y: level }, r) => {
  let y = level;
  const green = ramp('#1c4a30 #34784a #6cb058 #c4e880');
  for (const [a, h, lean] of [[-56, 54, -12], [-38, 70, 9], [60, 60, 14]] as const) {
    y = foot(p, x + a, level);
    if (abs(y - level) > 12) continue;
    const top = [x + a + lean, y - h] as const;
    curve(p, [[x + a, y + 1], [x + a + lean * 0.2, y - h * 0.5], top], 7, 4, ramp('#3c2418 #6a4428 #9c6c3c #cc9c5c'), a);
    for (let v = 6; v < h; v += 6) p.line([[x + a + lean * (v / h) ** 2 - 3, y - v], [x + a + lean * (v / h) ** 2 + 2, y - v - 1]], pack('#3c2418'));
    for (let k = 0; k < 8; k++) { const t = -PI * (0.02 + k * 0.137); const long = 26 + (k % 2) * 5; for (let d = 0; d < long; d++) { const [px, py] = [top[0] + cos(t) * d, top[1] + sin(t) * d * 0.7 + (d / long) ** 2 * 20]; p.set(px, py, green[3]!); for (let o = 1; o < 6 * sin((d / long) * 2.8) + 1; o++) p.set(px + (cos(t) < 0 ? 1 : -1) * o * 0.4, py + o, green[o < 2 ? 2 : (d + o) % 3 ? 1 : 0]!); } }
    for (const q of [-3, 1, 4]) p.oval(top[0] + q, top[1] + 4, 2.4, 2.4, pack(q > 0 ? '#8a4c1c' : '#c47830'));
  }
  y = level;
  // A barraca listrada, a esteira e os potes.
  for (let j = 0; j < 31; j++) { const half = 2 + j * 0.84; for (let i = -round(half); i <= half; i++) { const door = abs(i - 3) < (j - 11) * 0.32; p.set(x + 13 + i, y - 31 + j, door ? pack('#2a1414') : (floor((i / half) * 3.4 + 20) % 2 ? tone(ramp('#a8803c #e4c070 #fff0c0'), 0.7 - i / 60, x + i, j) : tone(GLAZE, 0.66 - i / 60, x + i, j))); } }
  pole(p, x + 13, y - 29, x + 13, y - 39, 2, 2, WOOD, 3); p.props.push(cloth(round(x + 14), round(y - 40), 11, 6, CLOTH, 'flag', 0.1, 3));
  p.props.push(fire(x - 17, y - 1, 7, p.lamps)); for (const s of [-1, 1]) pole(p, x - 17 - s * 6, y, x - 17 + s * 4, y - 3, 3, 2, WOOD, s + 3);
  void r;
};

/** Vidro de raio: a areia guardou o desenho da tempestade. */
const fulgur: Draw = (p, { x, y, tall }, r) => {
  const c = glow(ramp('#1c6c74 #4cc4b8 #b0fff0 #ffffff'));
  for (let k = 0; k < 90; k++) { const a = between(r, -1, 1); p.set(x + a * 34, y + r() * 3, COAL[1 + floor(r() * 3)]!); }
  for (const [a, s, t] of [[-20, 0.66, -1.9], [3, 1, -1.5], [23, 0.56, -1.2]] as const) {
    const size = min(30, tall * 0.34) * s;
    branch((i, j) => p.set(i, j, c[(i + j * 2) % 5 === 0 ? 3 : i < x + a ? 2 : 1]!), x + a, y + 1, t, size, 6 * s, 0, 41 + a);
    p.lamps.push({ x: x + a, y: y - size, r: 92 * s + 20, power: 0.54, color: [0.8, 1.14, 1.14], kind: 'pulse' });
  }
  cluster(p, x - 32, y + 1, 9, c, r, true); cluster(p, x + 35, y + 1, 8, c, r, true);
};

/** O túmulo do primeiro rei, com a máscara de ouro e a comida para a viagem. */
const tomb: Draw = (p, { x, y, tall }, r) => {
  const c = SAND;
  for (let k = 0; k < 3; k++) block(p, x - 60 + k * 9, y - 5 - k * 5, 120 - k * 18, 5, c, k, 0.08);
  const b = y - 15;
  for (let i = -38; i <= 38; i++) { const top = b - 19 - (i < -18 ? 4 : 0); p.column(x + i, top, b, (v) => (v - top < 2 ? GOLD[i < 20 ? 4 : 3]! : (i + 50) % 15 < 3 ? GLAZE[2]! : v > b - 4 ? GOLD[2]! : tone(c, 0.64 - (v - top) / 40, x + i, v))); }
  // A máscara: o bico de ouro, o olho pintado, o pano listrado.
  p.oval(x - 26, b - 23, 11, 9, (dx, dy, far) => (dy > 5 ? null : dx > 3 ? (round(dy) & 1 ? GLAZE[1]! : GOLD[3]!) : tone(GOLD, 0.84 - far * 0.3 - dx * 0.02, round(x + dx), round(dy)))); p.poly([{ x: x - 35, y: b - 25 }, { x: x - 45, y: b - 21 }, { x: x - 35, y: b - 20 }], GOLD[2]!); p.oval(x - 30, b - 25, 2, 2, pack('#ffffff')); p.rect(x - 33, b - 28, 7, 1, GLAZE[0]!);
  for (const s of [-1, 1]) { figure(p, x + s * 78, y - 7, 42, -s as 1 | -1, c, s + 5); block(p, x + s * 78 - 15, y - 7, 30, 7, c, s + 9); pole(p, x + s * 69, y - 7, x + s * 69, y - 54, 2, 2, GOLD, 3); shard(p, x + s * 69, y - 54, 9, 5, -PI / 2, GOLD); }
  for (const s of [-51, 51]) { for (let j = 0; j < 5; j++) for (let i = -6 + j; i <= 6 - j; i++) p.set(x + s + i, y - 15 + j, GOLD[j === 0 ? 4 : i < 0 ? 2 : 1]!); pole(p, x + s, y - 5, x + s, y - 11, 3, 2, GOLD, 4); p.props.push(fire(x + s, y - 15, 9, p.lamps)); }
  if (tall > 64) for (let i = -56; i <= 56; i++) if (!p.solid(x + i, y - 62)) { p.set(x + i, y - 67, c[3]!); p.set(x + i, y - 52, c[3]!); if ((i + 70) % 14 < 9) for (let v = 0; v < 9; v++) if (chance(floor((i + 70) / 14) * 5 + ((i + 70) % 14), v, 4) > 0.5) p.set(x + i, y - 64 + v, v & 1 ? GLAZE[2]! : CLOTH[2]!); }
  void r;
};

const ALL = { ark, pier, saltmen, city, vents, whale, bell, rails, lift, drill, cavein, eldercap, ring, queen, honeyfall, bloom, treehouse, windmill, observatory, monoliths, balloon, hamlet, drowned, sprout, watch, colossus, hourglass, oasis, fulgur, tomb } satisfies Partial<Record<Landmark, Draw>>;
/** Cada um recebe a altura que há de fato em cima dele. */
const grown = (draw: Draw): Draw => (p, m, r) => draw(p, { ...m, tall: min(...[-0.3, -0.15, 0, 0.15, 0.3].map((k) => headroom(p, m.x + m.wide * k, m.y))) }, r);
export const WONDERS = Object.fromEntries(Object.entries(ALL).map(([key, draw]) => [key, grown(draw)])) as Record<keyof typeof ALL, Draw>;
