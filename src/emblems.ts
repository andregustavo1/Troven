import { FLAME, hash, noise } from './flame';
import type { Mode } from './menu';
import type { Plot } from './penguin';
import type { SkinName } from './skins';
import { drawSpear } from './spear';

/** Cor que identifica cada modo: a borda do cartão e a luz atrás do desenho. */
export const MODE_COLORS: Record<Mode, string> = { snowman: '#45b8ff', clone: '#ff5a5f', practice: '#ffd25a' };

const OUTLINE = '#120c19';

/** Pontos de um desenho com o centro em (0, 0), contornados de uma vez no fim. */
class Sketch {
  private cells = new Map<number, string>();

  put(x: number, y: number, color: string) {
    this.cells.set((Math.round(x) + 64) * 128 + Math.round(y) + 64, color);
  }

  stamp(rows: string[], left: number, top: number, colors: Record<string, string>) {
    rows.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && this.put(left + x, top + y, colors[c]!)));
  }

  draw(plot: Plot, cx: number, cy: number) {
    const paint = (key: number, color: string) => plot(cx + Math.floor(key / 128) - 64, cy + (key % 128) - 64, color);
    for (const key of this.cells.keys()) for (const by of [1, -1, 128, -128]) if (!this.cells.has(key + by)) paint(key + by, OUTLINE);
    for (const [key, color] of this.cells) paint(key, color);
  }
}

/** Metade esquerda da caveira do urso; a direita é o espelho, um tom mais escura. */
const SKULL = [
  '..i..............',
  '..ii.............',
  '.iib.............',
  '.iibb......LLWWWW',
  '.iibb....LWWWWWWW',
  '.iibbb.LWWWWWWWWW',
  '..iibbLWWWWWWWWWW',
  '..iibbWWWWWWWWWWW',
  '...iibWWWWWWWWWWW',
  '....iLWWWWWWWWWWW',
  '....LWWWWWWWWWWWW',
  '....LWLLLWWWWWWWW',
  '....LLGGGGLLWWWWW',
  '....LGKKKKGGLWWWW',
  '....LGKKKKKKGLWWW',
  '....LGKKKKKKKGLWW',
  '....GGKKKKKKKGLWW',
  '....GLGKKKKKKGLWW',
  '.....GLGKKKKGLWWW',
  '.....GLLGGGGLWWGK',
  '......GLLLLWWWGKK',
  '......GGLLWWWWGKK',
  '.......GGLLWWWWGK',
  '........GLLWWWWWG',
  '.......TTGWWLWWLW',
  '.......TTTGTTGTTG',
  '.......TTTKTTKTTK',
  '.......GTT.......',
  '.......GTT.......',
  '........TT.......',
  '........GT.......',
  '.........T.......',
];
const JAW = [
  '.....GL..........',
  '.....GLL.........',
  '.....GLLKKKLKKLKK',
  '.....GGLLKKTLKTLT',
  '......GLLLKTLKTLT',
  '......GGLLLGLGLGL',
  '.......GGLLLLLLLL',
  '........GGGLLLLLL',
  '..........GGGGGGG',
];
const BONE: Record<string, string> = { W: '#f6f4ef', L: '#d3d6e4', G: '#9298b4', K: '#160d1f', T: '#fffdf5', i: '#b5f1ff', b: '#4fa3e8' };
const SHADED: Record<string, string> = { ...BONE, W: '#dfe1ec', L: '#b4b9d0', G: '#777d9c', T: '#e6e6ee', i: '#7cccf4', b: '#2f6fc4' };

/** Aventura: a caveira do chefe, com o fogo dele nas órbitas e em volta. */
function drawBossSkull(plot: Plot, cx: number, cy: number, time: number) {
  const breath = Math.round(Math.sin(time * 1.8) * 0.8);
  // De tempos em tempos a mandíbula bate.
  const beat = time % 3.4;
  const open = beat < 0.5 ? Math.round(Math.abs(Math.sin(beat * Math.PI * 4)) * 3) : 0;
  const y = cy - 16 + breath;
  const half = SKULL[0]!.length;

  // Fogo que sobe por trás, mais alto no meio.
  for (let dx = -19; dx <= 19; dx++) {
    const reach = Math.sqrt(1 - (dx / 20) ** 2);
    const tall = 8 + reach * 15 * (0.35 + noise(dx / 4 + 7, -time * 3.2) * 0.9);
    const base = y + 14 + Math.round(reach * 10);
    const top = base - Math.round(reach * 13) - tall;
    for (let py = Math.floor(top); py < base; py++) {
      const depth = (py - top) / (base - top);
      // Afina embaixo e nas beiradas, para não terminar numa linha.
      const body = Math.min(depth * 1.2, (1 - depth) * 2.6, reach * 1.1);
      const e = body * 0.85 + noise(dx / 2.4, py / 3 + time * 11) * 0.6 - 0.38;
      if (e > 0) plot(cx + dx, py, FLAME[e > 0.62 ? 2 : e > 0.3 ? 1 : 0]!);
    }
  }
  for (let i = 0; i < 7; i++) {
    const t = (time * 0.5 + hash(i, 5)) % 1;
    const dx = (hash(i, 9) - 0.5) * 34 + Math.sin(time * 3 + i) * 2;
    plot(Math.round(cx + dx), Math.round(y + 6 - t * 21), FLAME[t < 0.4 ? 3 : t < 0.75 ? 2 : 1]!);
  }

  const sketch = new Sketch();
  const both = (rows: string[], top: number) => rows.forEach((row, dy) => [...row].forEach((c, dx) => {
    if (c === '.') return;
    sketch.put(dx - half + 1, top + dy, BONE[c]!);
    if (dx < half - 1) sketch.put(half - 1 - dx, top + dy, SHADED[c]!);
  }));
  // O escuro da boca, entre a mandíbula e os dentes de cima.
  for (let dy = 26; dy < 29 + open; dy++) for (let dx = -8; dx <= 8; dx++) sketch.put(dx, dy, BONE.K!);
  both(JAW, 24 + open);
  both(SKULL, 0);
  // As cicatrizes do urso, no olho esquerdo.
  for (let i = 0; i < 6; i++) sketch.put(-6 - Math.floor(i / 3), 6 + i, i % 5 ? '#d8343c' : '#9c2036');
  for (let i = 0; i < 4; i++) sketch.put(-9 - Math.floor(i / 2), 19 + i, i % 3 ? '#d8343c' : '#9c2036');
  // Rachadura na testa.
  for (const [dx, dy] of [[5, 4], [5, 5], [6, 6], [5, 7], [6, 8], [7, 8]] as const) sketch.put(dx, dy, '#777d9c');
  sketch.draw(plot, cx, y);

  // Olhos de fogo, com um fio que escapa para cima.
  for (const side of [-1, 1]) {
    const flare = 0.75 + noise(side * 5, time * 6) * 0.5;
    for (let dy = -9; dy <= 3; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const sway = dy < 0 ? Math.sin(dy * 0.8 + time * 9) * -dy * 0.12 : 0;
        const d = Math.hypot((dx - sway) / 2.6, dy < 0 ? dy / (6.5 * flare) : dy / 2.4);
        if (d < 1) plot(cx + side * 7 + dx, y + 16 + dy, FLAME[d < 0.35 ? 4 : d < 0.6 ? 3 : d < 0.82 ? 2 : 1]!);
      }
    }
  }
}

interface Metal { shaft: [string, string]; wrap: [string, string]; blade: [string, string, string] }
const RED: Metal = { shaft: ['#6b4a5e', '#43293f'], wrap: ['#ff6b62', '#b3273a'], blade: ['#ffffff', '#c3c8dc', '#747a96'] };
const BLUE: Metal = { shaft: ['#3f5fa8', '#26386f'], wrap: ['#ffd25a', '#c98a2b'], blade: ['#ffffff', '#b5dcf6', '#5b8fc4'] };

/** Lança grande, com a ponta em `angle` a partir do meio, e fitas que balançam na amarração. */
function longSpear(angle: number, metal: Metal, time: number): Sketch {
  const sketch = new Sketch();
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const HALF = 28;
  const [from, to] = [HALF - 14, HALF];
  for (let y = -32; y <= 32; y++) {
    for (let x = -32; x <= 32; x++) {
      const along = x * dx + y * dy;
      const side = x * -dy + y * dx;
      const left = side * Math.sign(dx) < 0;
      const wide = Math.abs(side);
      if (along > from && along <= to) {
        const t = (along - from) / (to - from);
        if (wide < 4.4 * Math.min(1, (1 - t) * 1.5) * Math.min(1, 0.45 + t * 3)) sketch.put(x, y, wide < 0.7 ? metal.blade[1] : left ? metal.blade[0] : metal.blade[2]);
      } else if (along > from - 5 && along <= from) {
        if (wide < 2.1) sketch.put(x, y, metal.wrap[Math.floor(along) % 2 ? 0 : 1]);
      } else if (along > -HALF && along <= from && wide < 1.3) sketch.put(x, y, metal.shaft[left ? 0 : 1]);
      else if (along <= -HALF && along > -HALF - 2 && wide < 1.8) sketch.put(x, y, metal.blade[2]);
    }
  }
  for (const tail of [0, 1]) {
    for (let i = 0; i < 9; i++) {
      const wave = Math.sin(time * 5 - i * 0.7 + tail * 1.4) * i * 0.22;
      const x = dx * (from - 4) - Math.sign(dx) * (i * 0.55 + tail * 2);
      sketch.put(x + wave, dy * (from - 4) + i + tail, metal.wrap[tail]);
    }
  }
  return sketch;
}

/** Combate: a lança do jogador e a do clone se afastam e se chocam. */
function drawCrossed(plot: Plot, cx: number, cy: number, time: number) {
  const t = time % 2.6;
  // Recuam devagar, voltam de uma vez e tremem com a pancada.
  const back = t < 0.45 ? (t / 0.45) ** 0.6 : t < 0.53 ? 1 - (t - 0.45) / 0.08 : 0;
  const after = t - 0.53;
  const shiver = after > 0 && after < 0.35 ? Math.sin(after * 90) * 0.05 * (1 - after / 0.35) : 0;
  const lean = 0.95 + back * 0.3 + shiver + (back ? 0 : Math.sin(time * 2) * 0.012);
  const gap = Math.round(back * 5);
  longSpear(-Math.PI + lean, BLUE, time).draw(plot, cx + gap, cy);
  longSpear(-lean, RED, time).draw(plot, cx - gap, cy);
  if (after < 0 || after > 0.55) return;
  const fade = after / 0.55;
  if (fade < 0.45) {
    const long = Math.round(12 * (1 - fade));
    for (let i = -long; i <= long; i++) {
      const warm = Math.abs(i) < long / 2 ? '#ffffff' : '#ffd25a';
      plot(cx + i, cy, warm);
      plot(cx, cy + i, warm);
      if (Math.abs(i) < long * 0.55) for (const f of [1, -1]) plot(cx + i, cy + i * f, '#ffe9a8');
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = hash(i, 21) * Math.PI * 2;
    const far = (8 + hash(i, 22) * 18) * (1 - (1 - fade) ** 2);
    if (hash(i, 23) > fade) plot(Math.round(cx + Math.cos(a) * far), Math.round(cy + Math.sin(a) * far + fade * fade * 8), i % 3 ? '#ffd25a' : '#ffffff');
  }
}

const RINGS = [
  ['#ffd25a', '#e0a83a'], ['#d8343c', '#a82438'], ['#f6f4ef', '#cfd2e0'], ['#d8343c', '#a82438'], ['#f6f4ef', '#cfd2e0'],
] as const;

/** Prática: a lança equipada voa até o alvo, crava no centro e ele balança. */
function drawTarget(plot: Plot, cx: number, cy: number, time: number, skin: SkinName) {
  const t = time % 3;
  const HIT = 0.32;
  const OUT = 2.45;
  const after = t - HIT;
  const wobble = after > 0 ? Math.sin(after * 26) * Math.exp(-after * 4.5) : 0;
  const y = cy - 5 + Math.round(Math.abs(wobble) * 1.2);
  const lean = wobble * 0.11;

  const stand = new Sketch();
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 32; i++) {
      const x = side * (5 + i * 0.32);
      for (const w of [0, 1, 2]) stand.put(x + w - 1, i - 4, w ? '#6e4a34' : '#94694a');
    }
  }
  for (let x = -10; x <= 10; x++) for (const w of [0, 1]) stand.put(x, 21 + w, w ? '#543626' : '#94694a');
  stand.draw(plot, cx, cy);
  // Montinhos de neve nos pés.
  for (let x = -21; x <= 21; x++) {
    const tall = Math.max(0, 3.4 - Math.abs(Math.abs(x) - 14) * 0.5) + (Math.abs(x) < 19 ? 1 : 0);
    for (let i = 0; i < tall; i++) plot(cx + x, cy + 29 - i, i > tall - 2 ? '#f6f4ef' : '#c9cddb');
  }

  const face = new Sketch();
  const R = 19;
  for (let py = -R; py <= R; py++) {
    for (let px = -R; px <= R; px++) {
      const d = Math.hypot(px, py);
      if (d > R + 0.3) continue;
      const ring = d < 3.4 ? 0 : d < 7.4 ? 1 : d < 11.4 ? 2 : d < 15.4 ? 3 : 4;
      // Gira um pouco em torno do centro: só a luz e a neve mostram.
      const light = px * Math.cos(2.2 + lean) - py * Math.sin(2.2 + lean) < -d * 0.35;
      const straw = d > 3.4 && hash(px * 3, py) > 0.9;
      face.put(px + Math.round(wobble * 1.6), py, RINGS[ring]![light || straw ? 1 : 0]);
    }
  }
  // Neve acumulada em cima.
  for (let px = -13; px <= 13; px++) {
    const edge = -Math.sqrt(R * R - px * px);
    const thick = 3 + Math.round(Math.sin(px * 0.9) + (1 - Math.abs(px) / 13) * 1.6);
    for (let i = -1; i < thick; i++) face.put(px + Math.round(wobble * 1.6), edge + i, i > thick - 2 ? '#c9cddb' : '#ffffff');
  }
  face.draw(plot, cx, y);

  // A ponta entra no centro; o cabo vibra com a pancada.
  const aim = Math.PI - 0.62 + wobble * 0.16;
  const angle = t > OUT ? aim + (t - OUT) * 5 : aim;
  const far = t < HIT ? 60 * (1 - t / HIT) : 0;
  const reach = 11 + far;
  const fall = t > OUT ? 190 * (t - OUT) ** 2 : 0;
  const sx = cx - Math.cos(aim) * reach + (t > OUT ? (t - OUT) * 22 : 0);
  const sy = y - Math.sin(aim) * reach + fall;
  if (far) for (let i = 14; i < 40; i += i > 26 ? 2 : 1) plot(Math.round(sx - Math.cos(aim) * i), Math.round(sy - Math.sin(aim) * i), i < 26 ? '#f6f4ef' : '#8d8aa3');
  drawSpear(plot, sx, sy, angle, OUTLINE, undefined, skin);
  if (after < 0 || after > 0.7) return;
  for (let i = 0; i < 14; i++) {
    const a = hash(i, 31) * Math.PI * 2;
    const speed = 16 + hash(i, 32) * 34;
    const snow = i % 2;
    plot(
      Math.round(cx + Math.cos(a) * after * speed + (snow ? (hash(i, 33) - 0.5) * 22 : 0)),
      Math.round(y + (snow ? -17 : Math.sin(a) * after * speed) + 70 * after * after),
      snow ? '#ffffff' : '#ffd25a',
    );
  }
}

/** O desenho de um modo, com o meio em (cx, cy), sobre uma luz da cor dele e neve caindo. */
export function drawEmblem(plot: Plot, mode: Mode, cx: number, cy: number, width: number, height: number, time: number, skin: SkinName) {
  for (let i = 0; i < 14; i++) {
    const t = (time * (0.07 + hash(i, 41) * 0.08) + hash(i, 42)) % 1;
    const x = (hash(i, 43) - 0.5) * width + Math.sin(time + i) * 3;
    plot(Math.round(cx + x), Math.round(cy + (t - 0.5) * height), i % 3 ? '#4a4460' : '#77728f');
  }
  if (mode === 'snowman') drawBossSkull(plot, cx, cy, time);
  else if (mode === 'clone') drawCrossed(plot, cx, cy, time);
  else drawTarget(plot, cx, cy, time, skin);
}
