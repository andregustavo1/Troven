import type { Life } from '../life/life';
import type { Plot } from '../penguin';
import { FRUITS, OVER, type Fruit, type FruitKey } from '../world/fruits';
import { chance } from '../world/random';

/** O desenho das frutas e dos seus pés: crescem, pegam cor, balançam com o vento e com quem passa. */
interface Art { rows: readonly string[]; colors: Readonly<Record<string, string>>; leaf: readonly [string, string]; green: string }
const ART: Readonly<Record<FruitKey, Art>> = {
  gota: { rows: ['...o...', '..oao..', '..oao..', '.oabao.', '.oabbo.', 'oabsbao', 'oabsbbo', '.obbbo.', '..ooo..'], colors: { o: '#0e3a4a', a: '#8af4e4', b: '#3ac0c0', s: '#fff08a' }, leaf: ['#1e5a5a', '#4aa08a'], green: '#3a7a6a' },
  bago: { rows: ['..www..', '.wwwwo.', '.owraro', 'orrarro', 'orrrrdo', '.orddo.', '..ooo..'], colors: { w: '#f4f8ff', o: '#4a1424', r: '#e0405a', a: '#ff9aa8', d: '#a02a40' }, leaf: ['#5a7a9a', '#c8e0f0'], green: '#7aa0a0' },
  sino: { rows: ['..ooo..', '.oaabo.', '.oawbo.', '.oabbo.', 'oaabbbo', 'oawbbbo', 'ooooooo', '...y...', '...y...'], colors: { a: '#d8f4ff', b: '#8ac8f0', w: '#ffffff', o: '#2a4a7a', y: '#ffd06a' }, leaf: ['#4a6a9a', '#a8d0f0'], green: '#6a90b8' },
  vagem: { rows: ['..oo...', '.ogGo..', '.ogpGo.', 'ogpPpGo', 'ogpppGo', 'ogpPpGo', 'ogpppGo', '.ogpGo.', '..oGo..', '...o...'], colors: { g: '#3a9a4a', G: '#1e6a34', p: '#e8ff8a', P: '#ffffff', o: '#0e2a1a' }, leaf: ['#1e5a2e', '#5ab04a'], green: '#2e7a3a' },
  figo: { rows: ['...g...', '..ogo..', '.obaao.', 'obbaabo', 'obmhabo', 'obmhbbo', 'obbmbbo', '.obbbo.', '..ooo..'], colors: { b: '#4a2a6a', a: '#8a5ab0', m: '#ff6a9a', h: '#ffd0a0', g: '#5a8a3a', o: '#1a0e2a' }, leaf: ['#2a4a2a', '#6a9a4a'], green: '#4a6a3a' },
  uva: { rows: ['.ooo.', 'obwbo', 'owbbo', 'obbdo', '.ooo.'], colors: { b: '#5ae0a0', w: '#e0fff0', d: '#2a9a7a', o: '#0e4a4a' }, leaf: ['#1a5a4a', '#3aa07a'], green: '#2a7a6a' },
  farol: { rows: ['..hhh..', '.hYYYh.', 'hYWWYYh', 'hYWWYYh', 'hYYYYYh', '.hYYYh.', '..hYh..', '...h...'], colors: { h: '#6a4a9a', Y: '#ffd86a', W: '#ffffff' }, leaf: ['#3a2a5a', '#8a6ac0'], green: '#5a4a7a' },
  ourico: { rows: ['....s....', '.s.ooo.s.', '..oraao..', '.orarrro.', 'sorrrrdos', '.orrrddo.', '..orddo..', '.s.ooo.s.', '....s....'], colors: { s: '#f0e0b0', r: '#f08a2a', a: '#ffd08a', d: '#b85a1a', o: '#4a2010' }, leaf: ['#5a4a2a', '#a88a4a'], green: '#7a7a3a' },
  brasa: { rows: ['..gg...', '.ogao..', 'oraao..', 'orrYo..', 'orrYro.', '.orrYo.', '.oorro.', '...orro', '....oo.'], colors: { r: '#d83a1a', a: '#ff9a4a', Y: '#ffe06a', g: '#5a5a3a', o: '#2a0a0a' }, leaf: ['#3a2a24', '#7a5a3a'], green: '#6a5a2a' },
};

const { abs, floor, max, min, round, sin } = Math;
const MIXED = new Map<string, string>();
/** Mistura duas cores; o que já misturou, lembra. */
export function mix(a: string, b: string, k: number): string {
  const step = round(k * 8);
  if (!step) return a;
  if (step >= 8) return b;
  const key = a + b + step;
  let out = MIXED.get(key);
  if (!out) {
    const [p, q] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
    const at = (s: number) => round(((p >> s) & 255) + (((q >> s) & 255) - ((p >> s) & 255)) * (step / 8));
    MIXED.set(key, (out = `#${((at(16) << 16) | (at(8) << 8) | at(0)).toString(16).padStart(6, '0')}`));
  }
  return out;
}

/** A fruta sozinha, em volta de (x, y): inteira, na mão, no chão ou no pé. `ripe` de 0 a 1 é o quanto já cresceu. */
export function drawFruit(plot: Plot, kind: FruitKey, x: number, y: number, ripe = 1, stale = 0) {
  const { rows, colors, green } = ART[kind];
  const [cx, cy] = [round(x), round(y)];
  if (ripe < 0.3) {
    // Só um botão.
    plot(cx, cy, green);
    if (ripe > 0.12) { plot(cx, cy + 1, mix(green, '#ffffff', 0.3)); plot(cx - 1, cy, mix(green, '#000000', 0.4)); }
    return;
  }
  const k = ripe < 0.7 ? 0.5 + (ripe - 0.3) : 1;
  const raw = ripe >= 1 ? 0 : 0.75 - max(0, ripe - 0.75) * 2.4;
  const [w, h] = [rows[0]!.length, rows.length];
  const [ww, hh] = [max(3, round(w * k)), max(3, round(h * k))];
  const [ox, oy] = [cx - (ww >> 1), cy - (hh >> 1)];
  for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) {
    const c = rows[floor(((j + 0.5) * h) / hh)]![floor(((i + 0.5) * w) / ww)]!;
    const color = colors[c];
    if (color) plot(ox + i, oy + j, mix(raw > 0 ? mix(color, green, raw) : color, '#3a2420', stale));
  }
}
/** As cores dela, para os farelos e a luz. */
export const juice = (kind: FruitKey) => { const { colors } = ART[kind]; return colors.a ?? colors.Y ?? colors.p ?? colors.b ?? '#ffffff'; };

/** O balanço de cada pé da sala. */
export class Sway {
  private at = new Float32Array(0);
  private speed = new Float32Array(0);

  update(dt: number, fruits: readonly Fruit[], lives: readonly Life[]) {
    if (this.at.length !== fruits.length) { this.at = new Float32Array(fruits.length); this.speed = new Float32Array(fruits.length); }
    for (const [i, f] of fruits.entries()) {
      let push = 0;
      for (const l of lives) if (abs(l.x - f.x) < l.half + 9 && abs(l.y - f.y) < l.tall / 2 + 11) push += l.vx * 0.9 + sin(l.y) * abs(l.vy) * 0.2;
      this.speed[i]! += (push * 5 - this.at[i]! * 70 - this.speed[i]! * 4) * dt;
      this.at[i] = max(-9, min(9, this.at[i]! + this.speed[i]! * dt));
    }
  }
  /** Um tranco: alguém puxou dali. */
  pull(i: number, v: number) {
    if (i >= 0 && i < this.speed.length) this.speed[i]! += v;
  }
  of(i: number) {
    return this.at[i] ?? 0;
  }
}

/** O pé e a fruta. `bend` é o quanto ele está deitado agora. */
export function drawPlant(plot: Plot, f: Fruit, time: number, wind: number, bend: number) {
  const { leaf } = ART[f.kind];
  const [dark, lit] = leaf;
  const long = abs(f.stem);
  const wet = f.from === 'deep';
  const own = chance(f.x, f.y, 5);
  const drift = (wet ? sin(time * 0.9 + own * 9) * 3 : wind * (f.from === 'floor' ? 1.6 : 2.6) + sin(time * (1.2 + own) + own * 20) * 0.8) + bend;
  const base = f.y - f.stem;
  const grown = max(0.35, min(1, (f.ripe + 0.35) * 1.4));
  if (f.from === 'vine') {
    // Um cabinho curto, do lado do cipó.
    const way = own < 0.5 ? -1 : 1;
    for (let i = 1; i <= 5; i++) plot(round(f.x + way * i + drift * 0.3), f.y - 4 - (i > 2 ? 1 : 0), i % 2 ? dark : lit);
    plot(round(f.x + drift * 0.3), f.y - 5, dark);
  } else {
    const n = max(2, round(long * grown));
    const dir = f.stem > 0 ? 1 : -1;
    for (let i = 0; i <= n; i++) {
      const k = i / long;
      const x = f.x + drift * k * k * (long / 14) + (wet ? sin(i * 0.35 + time * 1.4 + own * 6) * 1.2 * k : 0);
      const y = base + dir * i;
      plot(round(x), round(y), i % 5 === 4 ? lit : dark);
      if (wet && i % 6 === 3) { const s = i % 12 < 6 ? 1 : -1; plot(round(x) + s, round(y), lit); plot(round(x) + s * 2, round(y) - 1, dark); }
    }
    if (f.lead) leaves(plot, f, base, dir, drift, dark, lit, own);
    else if (f.from !== 'deep') plot(round(f.x + 1), round(base + dir * 2), lit);
  }
  if (f.ripe <= 0) return;
  const k = f.from === 'vine' ? 0.3 : grown * (long / 14);
  // Pesada, puxa o pé para baixo.
  const heavy = f.stem < 0 && !wet ? min(2, max(0, f.ripe - 0.6) * 3) : 0;
  drawFruit(plot, f.kind, f.x + drift * k, (f.stem > 0 || f.from === 'vine' ? base + (f.from === 'vine' ? f.stem : long * grown) + (f.from === 'vine' ? 0 : 2) : base - long * grown - 1) + heavy, min(1, f.ripe), max(0, (f.ripe - (OVER - 0.25)) * 1.4));
}

/** Folhas no pé: abertas no chão, penduradas no teto. */
function leaves(plot: Plot, f: Fruit, base: number, dir: number, drift: number, dark: string, lit: string, own: number) {
  const n = f.from === 'floor' ? 5 : 3;
  for (let j = 0; j < n; j++) {
    const s = j % 2 ? 1 : -1;
    const long = (f.from === 'floor' ? 6 : 4) + floor(chance(f.x + j, f.y, 6) * 4);
    const steep = 0.35 + chance(f.x - j, f.y, 7) * (f.from === 'floor' ? 0.9 : 0.6);
    for (let i = 0; i < long; i++) {
      const k = i / long;
      const x = f.x + s * (i + 1) * (j < 2 ? 1 : 0.6) + drift * k * 0.4;
      const y = base + dir * (i * steep - k * k * 3.4 * steep) + (dir < 0 ? 0 : 1);
      plot(round(x), round(y), i > long * 0.55 ? lit : dark);
      if (k > 0.2 && k < 0.7) plot(round(x), round(y) + 1, dark);
    }
  }
  if (f.from === 'floor' && own > 0.5) plot(round(f.x), round(base - 1), lit);
}

/** A luz de uma fruta que brilha. */
export const shine = (f: Fruit) => (f.ripe >= 0.8 ? (FRUITS[f.kind].glow ?? 0) * min(1, (f.ripe - 0.8) * 5) : 0);
