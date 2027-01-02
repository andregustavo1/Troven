import { LEDGE, ROCK, T, height } from '../terrain';
import { SCREEN, outdoor, plan as planOf } from '../world/atlas';
import type { Site } from '../world/build';
import { chance, dice, hills, seedOf, wave, type Dice } from '../world/random';
import { decorate } from './decor';
import { leaves } from './brush';
import { TILE, grain } from './grain';
import { landmark } from './marks';
import { FAR, GLOW, LIT, SKY, Surface, as, blend, dither, pack, ramp, tone, type Ramp } from './surface';
import { LIGHTS, WILDS, backdrop, fittings } from './wilds';
import { THEMES, type Cover, type Far, type Theme } from './themes';

/** Luz fixa ou viva: raio, força e cor (multiplicadores), e como ela tremula. */
export interface Lamp { x: number; y: number; r: number; power: number; color: readonly [number, number, number]; kind: 'steady' | 'fire' | 'pulse' }
/** O que se mexe sozinho no cenário, desenhado a cada quadro. */
export interface Prop {
  x: number; y: number; w: number; h: number; front?: boolean;
  /** `near` vai de 0 a 1 com alguém chegando perto: há plantas que se fecham. */
  draw(put: (x: number, y: number, color: number) => void, time: number, wind: number, near?: number): void;
}

export interface Picture {
  width: number;
  height: number;
  /** Tudo o que fica atrás dos corpos. */
  back: Uint32Array;
  /** O que passa na frente deles; zero é vazio. */
  front: Uint32Array;
  lamps: Lamp[];
  props: Prop[];
  /** Quanto do céu chega a cada tijolo, de 0 a 1. */
  open: Float32Array;
  theme: Theme;
  /** Cor média do fundo, em que os rastros somem. */
  air: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const BRICKED = ['built', 'temple'];
const BARK = ramp('#1a100c #301f16 #4e3424 #735038 #9c7450 #c8a070');
const WAX = ramp('#8a4a0c #d08c20 #f4c444 #fff2b0');

/** Ruído macio que se repete, para o que não precisa de mais. */
let soft: Uint8Array | null = null;
function softNoise() {
  if (soft) return soft;
  soft = new Uint8Array(TILE * TILE);
  const at = (x: number, y: number, n: number, s: number) => chance(((x % n) + n) % n, ((y % n) + n) % n, s);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const layer = (x: number, y: number, size: number, s: number) => {
    const n = TILE / size;
    const [i, j] = [Math.floor(x / size), Math.floor(y / size)];
    const [u, v] = [ease(x / size - i), ease(y / size - j)];
    return (at(i, j, n, s) * (1 - u) + at(i + 1, j, n, s) * u) * (1 - v) + (at(i, j + 1, n, s) * (1 - u) + at(i + 1, j + 1, n, s) * u) * v;
  };
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) soft[y * TILE + x] = 255 * (layer(x, y, 16, 1) * 0.6 + layer(x, y, 6, 2) * 0.4);
  return soft;
}

export class Painter extends Surface {
  readonly front: Surface;
  readonly theme: Theme;
  readonly random: Dice;
  readonly lamps: Lamp[] = [];
  readonly props: Prop[] = [];
  /** 1 onde há rocha, por pixel, já com as beiras gastas. */
  readonly rock: Uint8Array;
  readonly open: Float32Array;
  readonly bricked: boolean;
  readonly outside: boolean;
  /** Posição da sala no mundo, para o fundo de uma continuar no da outra. */
  readonly wx: number;
  readonly wy: number;
  /** Pontos pintados desde que `track` ligou. */
  readonly touched = new Set<number>();
  track = false;
  private inn: Uint8Array;
  private out: Uint8Array;
  private up: Uint8Array;

  constructor(readonly site: Site) {
    super(site.land.width, site.land.height);
    const { plan } = site;
    this.theme = THEMES[plan.region];
    this.front = new Surface(this.width, this.height);
    this.random = dice(seedOf(`${plan.id}*`));
    this.rock = new Uint8Array(this.width * this.height);
    this.inn = new Uint8Array(this.width * this.height);
    this.out = new Uint8Array(this.width * this.height);
    this.up = new Uint8Array(this.width * this.height);
    this.bricked = BRICKED.includes(plan.style);
    this.outside = outdoor(plan) || plan.region === 'ruins';
    this.wx = plan.x * SCREEN.cols * T;
    this.wy = plan.y * SCREEN.rows * T;
    this.open = this.daylight();
  }

  /** Pinta aos poucos: cada parada é um lugar em que dá para deixar o jogo andar um quadro. */
  *work(): Generator<void, Picture> {
    yield* this.mask();
    yield* this.sky();
    yield* this.walls();
    backdrop(this);
    yield;
    yield* this.ground();
    this.ledges();
    yield;
    fittings(this);
    yield;
    this.hanging();
    yield;
    for (const [mark, place] of this.site.marks) { landmark(this, mark, place); yield; }
    const { region } = this.site.plan;
    decorate(this, WILDS[region], LIGHTS[region]);
    yield;
    this.mouths();
    const { theme } = this;
    return {
      width: this.width, height: this.height, back: this.px, front: this.front.px, lamps: this.lamps, props: this.props, open: this.open, theme,
      air: this.outside ? theme.sky[theme.sky.length >> 1]! : theme.wall[theme.wall.length >> 1]!,
    };
  }

  override set(x: number, y: number, color: number) {
    super.set(x, y, color);
    if (this.track) this.touched.add(Math.round(y) * this.width + Math.round(x));
  }

  /** Já não é o fundo do céu ali? */
  solidish(x: number, y: number, _seed = 0) {
    const kind = this.get(x, y) >>> 24;
    return kind === LIT;
  }

  solid(x: number, y: number) {
    x = Math.round(x);
    y = Math.round(y);
    return x < 0 || y < 0 || x >= this.width || y >= this.height || this.rock[y * this.width + x] === 1;
  }

  /** Luz do céu, que entra pelas aberturas e some para dentro. */
  private daylight() {
    const { land, back, doors, plan } = this.site;
    const { cols, rows } = land;
    const open = new Float32Array(cols * rows);
    for (let i = 0; i < open.length; i++) if (land.tiles[i] !== ROCK && !back[i]) open[i] = 1;
    for (const d of doors) {
      const light = outdoor(planOf(d.to)) && !outdoor(plan) ? 0.95 : 0;
      if (!light) continue;
      if (d.side === 'left' || d.side === 'right') for (let r = d.at - d.size; r < d.at; r++) open[Math.max(0, r) * cols + (d.side === 'left' ? 0 : cols - 1)] = light;
      else for (let c = d.at - 2; c <= d.at + 2; c++) if (d.side === 'up') open[c] = light;
    }
    const cost = Float32Array.from(land.tiles, (t, i) => (t === ROCK ? 0.26 : land.flood[i] ? 0.09 : 0.05));
    for (let pass = 0; pass < 3; pass++) {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        let v = open[i]!;
        const k = cost[i]!;
        if (c) v = Math.max(v, open[i - 1]! - k);
        if (r) v = Math.max(v, open[i - cols]! - k * 0.8);
        if (c && r) v = Math.max(v, open[i - cols - 1]! - k * 1.3);
        if (r && c < cols - 1) v = Math.max(v, open[i - cols + 1]! - k * 1.3);
        open[i] = v;
      }
      for (let r = rows - 1; r >= 0; r--) for (let c = cols - 1; c >= 0; c--) {
        const i = r * cols + c;
        let v = open[i]!;
        const k = cost[i]!;
        if (c < cols - 1) v = Math.max(v, open[i + 1]! - k);
        if (r < rows - 1) v = Math.max(v, open[i + cols]! - k);
        if (c < cols - 1 && r < rows - 1) v = Math.max(v, open[i + cols + 1]! - k * 1.4);
        if (c && r < rows - 1) v = Math.max(v, open[i + cols - 1]! - k * 1.4);
        open[i] = v;
      }
    }
    return open;
  }

  /** A forma da rocha por pixel, com as beiras gastas, e a que distância da borda está cada ponto. */
  private *mask(): Generator<void, void> {
    const { land } = this.site;
    const { width: w, height: h, rock, up } = this;
    for (let r = 0; r < land.rows; r++) for (let c = 0; c < land.cols; c++) {
      const tile = land.tiles[r * land.cols + c]!;
      if (tile === 0 || tile === LEDGE) continue;
      for (let dx = 0; dx < T; dx++) {
        const tall = tile === ROCK ? T : Math.round(height(tile, dx + 0.5));
        for (let dy = T - tall; dy < T; dy++) rock[(r * T + dy) * w + c * T + dx] = 1;
      }
    }
    const tall = () => {
      for (let x = 0; x < w; x++) {
        let n = 90;
        for (let y = 0; y < h; y++) {
          const i = y * w + x;
          n = rock[i] ? Math.min(255, n + 1) : 0;
          up[i] = n;
        }
      }
    };
    tall();
    yield;
    this.spread(this.inn, 1);
    yield;
    if (!this.bricked) {
      const n = softNoise();
      const worn: number[] = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!rock[i] || up[i]! <= 3 || this.inn[i]! > 12) continue;
        if (this.inn[i]! <= 3 + (n[(y % TILE) * TILE + (x % TILE)]! / 255 - 0.42) * 19) worn.push(i);
      }
      for (const i of worn) rock[i] = 0;
      // Cantos de cima arredondados.
      for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (rock[i] && !rock[i - w] && (!rock[i - 1] || !rock[i + 1]) && rock[i + w]) worn.push(i);
      }
      for (const i of worn) rock[i] = 0;
      yield;
      tall();
      this.spread(this.inn, 1);
      yield;
    }
    this.spread(this.out, 0);
    yield;
  }

  /** Distância até a borda, em terços de pixel, para os pontos do tipo `kind`. */
  private spread(to: Uint8Array, kind: 0 | 1) {
    const { width: w, height: h, rock } = this;
    for (let i = 0; i < to.length; i++) to[i] = rock[i] === kind ? 120 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = to[i]!;
      if (!v) continue;
      if (x) v = Math.min(v, to[i - 1]! + 3);
      if (y) v = Math.min(v, to[i - w]! + 3);
      if (x && y) v = Math.min(v, to[i - w - 1]! + 4);
      if (y && x < w - 1) v = Math.min(v, to[i - w + 1]! + 4);
      to[i] = v;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = to[i]!;
      if (!v) continue;
      if (x < w - 1) v = Math.min(v, to[i + 1]! + 3);
      if (y < h - 1) v = Math.min(v, to[i + w]! + 3);
      if (x < w - 1 && y < h - 1) v = Math.min(v, to[i + w + 1]! + 4);
      if (x && y < h - 1) v = Math.min(v, to[i + w - 1]! + 4);
      to[i] = v;
    }
  }

  // ------------------------------------------------------------------ fundo

  private *sky(): Generator<void, void> {
    const { theme, width: w, height: h, px, wx } = this;
    if (this.site.back.every((b, i) => b || this.site.land.tiles[i] === ROCK)) return;
    const n = softNoise();
    const r = theme.sky;
    const cloud = theme.cloud;
    for (let y = 0; y < h; y++) {
      if (y % 24 === 23) yield;
      const t = (y / (h * 0.86)) ** 1.1 * (r.length - 1);
      for (let x = 0; x < w; x++) {
        const base = r[Math.min(r.length - 1, Math.floor(t + dither(x, y)))]!;
        // Nuvens compridas, mais juntas perto do horizonte.
        const v = n[(((y * 2.6) | 0) % TILE) * TILE + ((((x + wx) * 0.55 + y * 0.9) | 0) % TILE)]! / 255 + n[(((y * 5) | 0) % TILE) * TILE + ((((x + wx) * 1.3) | 0) % TILE)]! / 1000;
        const thick = v - 0.74 + (y / h) * 0.06;
        px[y * w + x] = thick > 0 ? as(blend(base, cloud, thick > 0.09 || thick * 11 > dither(x, y) ? 0.62 : 0.3), FAR) : as(base, SKY);
      }
    }
    for (const f of theme.far) { this.far(f); yield; }
  }

  private far(f: Far) {
    const { width: w, height: h, wx, theme } = this;
    const seed = f.size * 7 + f.tall;
    const [a, b, c] = [f.colors[0]!, f.colors[1] ?? f.colors[0]!, f.colors[2] ?? f.colors[1] ?? f.colors[0]!];
    const haze = theme.sky[theme.sky.length - 2]!;
    const base = h;
    const put = (x: number, y: number, color: number) => this.set(x, y, as(color, FAR));
    if (f.kind === 'range' || f.kind === 'spires') {
      const top = (x: number) => {
        const n = hills(x / f.size, seed);
        const fold = Math.abs((((x / f.size) * 1.35 + wave(x / f.size, seed + 9) * 0.6) % 1) * 2 - 1);
        const peak = f.kind === 'spires' ? (1 - fold) ** 2.4 : 1 - fold;
        return base - f.low - f.tall * (n * 0.45 + peak * 0.55);
      };
      for (let x = 0; x < w; x++) {
        const y0 = top(x + wx);
        const lit = top(x + wx + 2) - top(x + wx - 2) < 0.4;
        this.column(x, y0, base, (y) => {
          const d = y - y0;
          const facet = wave((x + wx + d * (lit ? 0.7 : -0.7)) / 6, seed + 3) > 0.52 ? !lit : lit;
          if (f.snow && d < (base - y0 - f.low * 0.6) * 0.42 + wave((x + wx) / 3, seed + 5) * 7 - 3) return as(facet ? f.snow[1]! : f.snow[0]!, FAR);
          const tone = facet ? (f.kind === 'spires' && d < 3 ? c : b) : a;
          return as(d / (base - y0) > dither(x, y) * 0.9 + 0.35 ? blend(tone, haze, 0.32) : tone, FAR);
        });
      }
    } else if (f.kind === 'dunes') {
      // Cristas mansas de um lado e cortadas do outro, com a sombra no lado cortado.
      const top = (x: number) => {
        const u = x / f.size + wave(x / (f.size * 2.3), seed) * 1.4;
        const t = u - Math.floor(u);
        const s = (v: number) => v * v * (3 - 2 * v);
        return base - f.low - f.tall * (t < 0.68 ? s(t / 0.68) : s((1 - t) / 0.32)) * (0.5 + chance(Math.floor(u), 3, seed) * 0.5);
      };
      for (let x = 0; x < w; x++) {
        const y0 = top(x + wx);
        const shade = top(x + wx + 2) - y0 > 0.35;
        this.column(x, y0, base, (y) => as(y - y0 < 1 ? c : shade && (y - y0) / 26 < 0.5 + dither(x, y) * 0.6 ? a : (y - y0 + Math.sin((x + wx) / 9) * 2) % 9 < 1 && !shade ? a : b, FAR));
      }
    } else if (f.kind === 'masts' || f.kind === 'mills') {
      const ground = (x: number) => base - f.low - (f.kind === 'mills' ? hills(x / f.size, seed) * f.tall : 0);
      for (let x = 0; x < w; x++) this.column(x, ground(x + wx), base, (y) => as(y - ground(x + wx) < 1.5 ? c : (y - ground(x + wx)) / 24 > dither(x, y) ? a : b, FAR));
      for (let k = Math.floor((wx - 90) / f.size); k <= (wx + w + 90) / f.size; k++) {
        if (chance(k, 5, seed) < 0.3) continue;
        const gx = k * f.size + chance(k, 6, seed) * f.size * 0.6;
        const [x, y] = [Math.round(gx - wx), Math.round(ground(gx)) + 2];
        if (f.kind === 'mills') {
          // Moinho parado ao longe: a torre e quatro pás.
          for (let v = 0; v < 17; v++) for (let u = -2 - (v >> 3); u <= 2 + (v >> 3); u++) put(x + u, y - 17 + v, u < 0 ? b : a);
          const turn = chance(k, 7, seed) * 1.5;
          for (let q = 0; q < 4; q++) for (let d = 1; d < 13; d++) for (let o = 0; o < (d > 4 ? 3 : 1); o++) put(x + Math.cos(turn + q * Math.PI / 2) * d - Math.sin(turn + q * Math.PI / 2) * o, y - 17 + Math.sin(turn + q * Math.PI / 2) * d + Math.cos(turn + q * Math.PI / 2) * o, o ? c : a);
        } else {
          // Um casco tombado no horizonte, com os mastros para o lado.
          const lean = (chance(k, 7, seed) - 0.5) * 0.5;
          const long = 26 + chance(k, 8, seed) * 22;
          for (let u = -long; u <= long; u++) for (let v = 0; v < 11 - (Math.abs(u) / long) ** 3 * 9 + lean * u * 0.16; v++) put(x + u, y - v, v > 8 ? b : a);
          for (let m = -1; m <= 1; m++) {
            const tall = f.tall * (1 - Math.abs(m) * 0.25);
            for (let v = 0; v < tall; v++) put(x + m * long * 0.45 + lean * v, y - 9 - v, a);
            for (let u = -7; u <= 7; u++) put(x + m * long * 0.45 + lean * tall * 0.72 + u, y - 9 - tall * 0.72 + u * lean, a);
          }
        }
      }
    } else if (f.kind === 'mound' || f.kind === 'clouds') {
      const cloud = f.kind === 'clouds';
      const top = (x: number) => base - f.low - (cloud ? Math.abs(Math.sin(x / 13 + wave(x / 31, seed) * 9)) * f.tall * 0.24 + hills(x / f.size, seed) * f.tall : hills(x / f.size, seed) * f.tall);
      for (let x = 0; x < w; x++) {
        const y0 = top(x + wx);
        const lean = (top(x + wx - 3) - top(x + wx + 3)) / f.tall;
        this.column(x, y0, base, (y) => as(y - y0 < 1.5 ? c : lean * -5 + (y - y0) / 30 > dither(x, y) ? a : b, FAR));
      }
    } else if (f.kind === 'pines') {
      const ground = (x: number) => base - f.low - hills(x / f.size, seed) * 13;
      for (let k = Math.floor((wx - 20) / 9); k <= (wx + w + 20) / 9; k++) {
        const x = Math.round(k * 9 + chance(k, 1, seed) * 7 - wx);
        pine((px, py, col) => put(px, py, col), x, ground(x + wx) + 3, Math.round(f.tall * (0.55 + chance(k, 2, seed) * 0.6)), [a, b, b], c);
      }
      for (let x = 0; x < w; x++) this.column(x, ground(x + wx), base, (y) => as(y - ground(x + wx) < 2 ? c : blend(a, c, 0.35 + ((y - ground(x + wx)) / 60)), FAR));
    } else if (f.kind === 'trunks') {
      for (let k = Math.floor((wx - 60) / f.size); k <= (wx + w + 60) / f.size; k++) {
        const x = k * f.size + chance(k, 3, seed) * f.size * 0.7 - wx;
        const r = f.size * (0.08 + chance(k, 4, seed) * 0.13);
        for (let y = 0; y < base; y++) {
          const bend = Math.sin(y / 70 + k) * 3 + (y > base - 26 ? 0 : 0);
          const wide = r * (1 + Math.max(0, y - base + 40) / 60);
          for (let u = -wide; u <= wide; u++) put(x + u + bend, y, u < -wide * 0.4 ? c : u > wide * 0.35 ? a : b);
        }
      }
      // Copas em cima, em cachos.
      for (let x = 0; x < w; x++) {
        const low = 10 + hills((x + wx) / f.size, seed + 4) * (h > 200 ? 60 : 42) + Math.abs(Math.sin((x + wx) / 7)) * 5;
        this.column(x, 0, low, (y) => as(low - y < 2 ? a : this.leaf(x + wx, y, seed, a, b, c), FAR));
      }
    } else if (f.kind === 'ruins') {
      for (let k = Math.floor((wx - 60) / f.size); k <= (wx + w + 60) / f.size; k++) {
        if (chance(k, 5, seed) < 0.25) continue;
        const x = Math.round(k * f.size + chance(k, 6, seed) * 30 - wx);
        const wide = Math.round(12 + chance(k, 7, seed) * 22);
        const tall = f.tall * (0.35 + chance(k, 8, seed) * 0.75);
        for (let u = 0; u < wide; u++) {
          const broken = hills((x + u + wx) / 7, seed + 11) * tall * 0.35;
          this.column(x + u, base - f.low - tall + broken, base, (y) => {
            const v = y - (base - f.low - tall);
            const hole = u > 3 && u < wide - 4 && (u - 3) % 8 < 3 && v % 17 > 8 && v % 17 < 15 && v < tall - 6;
            return hole ? null : as(u < 2 ? c : u > wide * 0.6 ? a : b, FAR);
          });
        }
      }
      for (let x = 0; x < w; x++) this.column(x, base - f.low - hills((x + wx) / 40, seed) * 12, base, () => as(a, FAR));
    } else if (f.kind === 'cone') {
      // O vulcão, uma vez só no mundo: o mesmo de qualquer sala.
      const peak = 29.4 * SCREEN.cols * T;
      for (let x = 0; x < w; x++) {
        const d = Math.abs(x + wx - peak);
        const y0 = base - f.low - f.tall * Math.max(0.12, 1.12 - (d / f.size) ** 0.8) + wave((x + wx) / 9, seed) * 7 + (d < 26 ? 9 - d * 0.2 : 0);
        this.column(x, y0, base, (y) => {
          const v = (y - y0) / 60;
          const stream = d < f.size && Math.abs(((x + wx - peak) / (1 + (y - y0) / 26)) % 19) < 1.1 && chance(Math.round((x + wx - peak) / (1 + (y - y0) / 26) / 19), 2, seed) < 0.6 && v < 1.4;
          return as(stream ? c : x + wx < peak ? (v > dither(x, y) ? a : b) : a, FAR);
        });
      }
    } else {
      for (let k = Math.floor((wx - 60) / f.size); k <= (wx + w + 60) / f.size; k++) {
        const x = k * f.size + chance(k, 5, seed) * f.size * 0.6 - wx;
        const tall = f.tall * (0.6 + chance(k, 6, seed) * 0.6);
        branch((px, py) => put(px, py, py % 5 < 1 ? b : a), x, base - f.low + 8, -Math.PI / 2 + (chance(k, 7, seed) - 0.5) * 0.4, tall * 0.42, f.size * 0.1, 0, k * 13 + seed);
      }
      for (let x = 0; x < w; x++) this.column(x, base - f.low - hills((x + wx) / 50, seed) * 9, base, () => as(a, FAR));
    }
  }

  /** Um ponto de folhagem: tufos redondos, cada um com luz em cima e sombra embaixo. */
  leaf(x: number, y: number, seed: number, dark: number, mid: number, light: number) {
    let best = -9;
    let up = 0;
    const [i, j] = [Math.floor(x / 11), Math.floor(y / 8)];
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
      const cx = (i + p + 0.2 + chance(i + p, j + q, seed) * 0.6) * 11;
      const cy = (j + q + 0.2 + chance(i + p, j + q, seed + 1) * 0.6) * 8;
      const d = 7.5 - Math.hypot(x - cx, (y - cy) * 1.25) + chance(i + p, j + q, seed + 2) * 3;
      if (d > best) [best, up] = [d, (cy - y) * 0.9 + (cx - x) * 0.4];
    }
    const v = up + (dither(x, y) - 0.5) * 2.4;
    return best < 1.4 ? dark : v > 2.4 ? light : v > -2 ? mid : dark;
  }

  /** Parede do fundo de cavernas, salões e torres de pedra. */
  private *walls(): Generator<void, void> {
    const { site: { land, back }, theme, width: w, height: h, px, rock, out, open } = this;
    const { cols, rows } = land;
    const tex = grain(this.bricked ? 'brick' : theme.wallGrain);
    const n = softNoise();
    const hazy = theme.sky[theme.sky.length >> 1]!;
    const near = theme.wall;
    const airy = near.map((c) => blend(c, hazy, 0.34));
    const inside = this.bricked ? 0 : 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!x && y % 24 === 23) yield;
      const i = y * w + x;
      if (rock[i] && !(this.inn[i]! < 9)) continue;
      const k = n[((y * 2) % TILE) * TILE + ((x * 2) % TILE)]! / 255 - 0.5;
      const q = n[((y * 2 + 90) % TILE) * TILE + ((x * 2 + 51) % TILE)]! / 255 - 0.5;
      const c = clamp(Math.floor((x + k * 13 * inside) / T), 0, cols - 1);
      const r = clamp(Math.floor((y + q * 13 * inside) / T), 0, rows - 1);
      const at = r * cols + c;
      // Rocha ao lado da parede conta como parede; ao lado do céu, não.
      if (!back[at] && !(land.tiles[at] === ROCK && back[Math.floor(y / T) * cols + Math.floor(x / T)])) continue;
      const v = tex[(y % TILE) * TILE + (x % TILE)]! / 255;
      const far = n[((y >> 1) % TILE) * TILE + (((x >> 1) + 77) % TILE)]! / 255;
      // Mais escura perto da rocha da frente, e com vãos ao fundo.
      let t = 0.2 + v * 0.62 - Math.max(0, 1 - out[i]! / 30) * 0.3;
      if (!this.bricked && far > 0.6) t -= 0.3;
      else if (!this.bricked && far > 0.575) t += 0.12;
      px[i] = tone(open[Math.floor(y / T) * cols + Math.floor(x / T)]! > 0.88 && !this.bricked ? airy : near, t, x, y);
    }
  }

  // ------------------------------------------------------------------ rocha

  private *ground(): Generator<void, void> {
    const { theme, width: w, height: h, px, rock, inn, up, open } = this;
    const { cols } = this.site.land;
    const tex = grain(this.bricked ? 'brick' : theme.grain);
    const n = softNoise();
    const { rock: colors } = theme;
    const { wood } = this.site;
    const bark = wood ? grain('bark') : tex;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!x && y % 24 === 23) yield;
      const i = y * w + x;
      if (!rock[i]) continue;
      const limb = wood ? wood[Math.floor(y / T) * cols + Math.floor(x / T)]! : 0;
      if (limb) {
        // Galho: as fibras correm deitadas; tronco, em pé. O musgo mora em cima.
        const fibre = (limb > 1 ? bark[(y % TILE) * TILE + (x % TILE)]! : bark[(x % TILE) * TILE + ((y * 2) % TILE)]!) / 255 - 0.45;
        const above = up[i]!;
        const moss = limb === 1 && above <= (n[((x >> 1) % TILE) + TILE * 9]! > 120 ? 3 : 1);
        const round = limb > 1 ? (x && rock[i - 1] ? 0 : 0.24) - (x < w - 1 && rock[i + 1] ? 0 : 0.24) : above === 1 ? 0.3 : y < h - 1 && !rock[i + w] ? -0.34 : 0.1 - Math.min(0.34, above * 0.02);
        px[i] = moss ? tone(theme.cover.colors, above === 1 ? 0.9 : 0.4, x, y) : tone(BARK, 0.44 + fibre * 0.62 + round, x, y);
        continue;
      }
      const d = inn[i]! / 3;
      const v = tex[(y % TILE) * TILE + (x % TILE)]! / 255 - 0.43;
      const e = Math.max(0, 1 - d / 24);
      let t = 0.05 + e * 0.4 + v * (0.12 + e * 0.5);
      const above = up[i]!;
      if (above < 90 || y > 90) {
        if (above === 1) t += 0.34;
        else if (above === 2) t += 0.14;
      }
      if (x > 1 && !rock[i - 1]) t += 0.2;
      else if (x > 2 && !rock[i - 2]) t += 0.08;
      if (x < w - 1 && !rock[i + 1]) t -= 0.12;
      if (y < h - 1 && !rock[i + w]) t -= 0.2;
      const lit = open[Math.min(this.site.land.rows - 1, Math.max(0, Math.floor((y - above - 2) / T))) * cols + Math.floor(x / T)]!;
      const cover = lit > 0.62 && !this.bricked ? theme.cover : theme.floor;
      const deep = cover.kind === 'none' ? 0 : this.depth(cover, x, n[((x >> 1) % TILE) + TILE * 7]! / 255);
      if (above <= deep && above < 80) {
        px[i] = this.covered(cover, x, y, above, deep);
        continue;
      }
      px[i] = tone(colors, t, x, y);
    }
    // O que cobre o chão passa um pouco na frente dos pés.
    for (let x = 0; x < w; x++) for (let y = 1; y < h; y++) {
      const i = y * w + x;
      if (!rock[i] || rock[i - w]) continue;
      const lit = open[Math.floor((y - 1) / T) * cols + Math.floor(x / T)]!;
      this.fringe(lit > 0.62 && !this.bricked ? theme.cover : theme.floor, x, y);
    }
  }

  private depth(cover: Cover, x: number, n: number) {
    if (cover.kind === 'grass') return 2 + Math.floor(chance(x, 3, 5) * cover.deep) + (n > 0.6 ? 1 : 0);
    if (cover.kind === 'moss') return n > 0.38 ? 1 + Math.floor((n - 0.38) * cover.deep * 2.6 + chance(x, 3, 6) * 1.6) : 0;
    if (cover.kind === 'tile') return cover.deep;
    return Math.max(1, Math.round(cover.deep * (0.45 + n)) + (chance(x >> 1, 4, 7) > 0.86 ? 2 : 0));
  }

  private covered(cover: Cover, x: number, y: number, above: number, deep: number): number {
    const c = cover.colors;
    if (cover.kind === 'tile') return above === 1 ? c[3]! : (x + (y >> 3) * 13) % 21 === 0 ? c[0]! : above === 2 ? c[2]! : c[1]!;
    const t = 1 - (above - 1) / Math.max(1, deep);
    if (above === deep && deep > 2) return c[0]!;
    return tone(c, above === 1 ? 1 : 0.2 + t * 0.7, x, y);
  }

  private fringe(cover: Cover, x: number, y: number) {
    const c = cover.colors;
    if (cover.kind === 'snow' && wave(x / 9, 5) > 0.5) this.front.set(x, y - 1, c[3]!);
    if (cover.kind === 'sand' && wave(x / 11, 8) > 0.62) this.front.set(x, y - 1, c[2]!);
    if (cover.kind === 'grass') {
      const k = chance(x, 9, 11);
      if (k > 0.42) {
        const tall = 1 + Math.floor(((k - 0.42) / 0.58) * 5 * (0.4 + wave(x / 13, 12)));
        for (let v = 0; v < tall; v++) this.front.set(x + (v > 2 ? (k > 0.7 ? 1 : -1) : 0), y - 1 - v, v === tall - 1 ? c[3]! : c[2]!);
      }
    }
    if (cover.kind === 'moss' && chance(x, 9, 13) > 0.8 && wave(x / 11, 3) > 0.45) this.front.set(x, y - 1, c[2]!);
  }

  private mouths() {
    const { theme } = this;
    for (const b of this.site.burrows) {
      const x = b.x + b.side * 11;
      const y = b.y - 10;
      const rim = theme.rock;
      this.oval(x, y, 10, 10, (_, dy, far) => (far > 0.86 ? rim[dy < 0 ? 5 : 3]! : far > 0.68 ? rim[1]! : pack('#07060c')));
      for (let u = -9; u <= 9; u++) this.set(x + u, b.y - 1, rim[2]!);
      // Marcas de quem vive entrando e saindo.
      for (let k = 0; k < 5; k++) this.set(x - b.side * (10 + k * 3), b.y - (k % 2), rim[1]!);
    }
  }

  // ------------------------------------------------------------------ plataformas e o que pende

  private ledges() {
    const { land } = this.site;
    for (let r = 0; r < land.rows; r++) for (let c = 0; c < land.cols; c++) {
      if (land.at(c, r) !== LEDGE || (c && land.at(c - 1, r) === LEDGE)) continue;
      let end = c;
      while (end + 1 < land.cols && land.at(end + 1, r) === LEDGE) end++;
      if (!this.site.caps.some((k) => k.y === r * T && k.x > c * T && k.x < (end + 1) * T)) this.ledge(c * T, (end + 1) * T, r * T);
      c = end;
    }
  }

  private ledge(x0: number, x1: number, y: number) {
    const { theme, random } = this;
    const { accent, rock } = theme;
    const seed = Math.floor(random() * 9999);
    const style = theme.ledge;
    const wide = x1 - x0;
    if (style === 'plank' || style === 'iron') {
      const [dark, mid, light] = style === 'plank' ? [pack('#4a3024'), pack('#8a5f3c'), pack('#c99a5e')] : [pack('#26232e'), pack('#4c4858'), pack('#8a8698')];
      for (let x = x0; x < x1; x++) {
        const board = Math.floor((x - x0) / 11);
        const gap = (x - x0) % 11 === 10;
        const sag = chance(board, 1, seed) < 0.3 ? 1 : 0;
        for (let v = 0; v < 4; v++) this.set(x, y + v + (v ? sag : 0), gap ? dark : v === 0 ? light : v === 3 ? dark : chance(x >> 2, y + v, seed) > 0.8 ? dark : mid);
      }
      for (const x of [x0 + 3, x1 - 4]) {
        this.rect(x, y + 4, 2, 3, dark);
        this.set(x, y + 1, light);
      }
    } else if (style === 'wax' || style === 'shelf') {
      // Cera que escorre, ou orelhas de cogumelo encostadas umas nas outras.
      const c = style === 'wax' ? WAX : ramp('#2c2450 #6a5aa0 #b8a8e0 #f4ecff');
      for (let x = x0; x < x1; x++) {
        const u = Math.min(x - x0, x1 - 1 - x);
        const lobe = Math.abs(Math.sin((x - x0) / (wide / Math.max(1, Math.round(wide / 15))) * Math.PI));
        const thick = Math.min(3 + u, style === 'wax' ? 4 + wave(x / 4, seed) * 3 : 3 + lobe * 4);
        for (let v = 0; v < thick; v++) this.set(x, y + v, v === 0 ? c[3]! : v > thick - 2 ? c[0]! : v === 1 ? c[2]! : c[1]!);
        if (style === 'wax' && chance(x, 6, seed) > 0.84 && u > 1) for (let v = 0, drop = 3 + chance(x, 7, seed) * 11; v < drop; v++) this.set(x, y + thick + v, v > drop - 3 ? as(c[3]!, GLOW) : c[1]!);
        if (style === 'shelf' && lobe > 0.5 && (x & 1)) this.set(x, y + thick, as(theme.cover.colors[2]!, GLOW));
      }
    } else if (style === 'branch' || style === 'root') {
      const burnt = this.site.plan.region === 'ashwood';
      const [dark, mid, light] = burnt ? [pack('#0e0b0d'), pack('#2a2325'), pack('#544748')] : style === 'branch' ? [pack('#33241a'), pack('#5f4530'), pack('#93714a')] : [pack('#1f2016'), pack('#3f3d28'), pack('#6c6540')];
      for (let x = x0 - 2; x < x1 + 2; x++) {
        const u = Math.min(x - x0 + 3, x1 + 2 - x);
        const thick = clamp(2 + u * 0.22 + wave(x / 7, seed) * 2, 2, 5);
        for (let v = 0; v < thick; v++) this.set(x, y + v, v < 1 ? light : v > thick - 2 ? dark : chance(x >> 2, v, seed) > 0.7 ? dark : mid);
      }
      const leaf = theme.cover.colors;
      for (let x = x0; x < x1; x++) {
        const k = chance(x, 5, seed);
        if (k > 0.55) this.set(x, y, leaf[k > 0.8 ? 3 : 2]!);
        if (k > 0.72 && !burnt) for (let v = 1; v < 2 + (k - 0.72) * 22; v++) this.set(x, y + 3 + v, leaf[v % 3 === 0 ? 2 : 1]!);
      }
      // Nas copas, a ponta do galho é um tufo.
      if (this.site.wood && wide < 90) leaves(this, (x0 + x1) / 2, y + 5, wide * 0.62, 7, theme.rock.slice(1), seed, 7);
    } else if (style === 'bone') {
      const c = theme.cover.colors;
      for (let x = x0; x < x1; x++) {
        const bow = Math.round(((x - (x0 + x1) / 2) / wide) ** 2 * 6);
        for (let v = 0; v < 4; v++) this.set(x, y + v + (v ? bow : 0), c[v === 0 ? 3 : v === 1 ? 2 : v === 2 ? 1 : 0]!);
      }
      for (const [x, s] of [[x0, -1], [x1 - 1, 1]] as const) this.oval(x + s, y + 3, 3, 2.6, (_, dy) => c[dy < 0 ? 3 : 1]!);
    } else if (style === 'coral') {
      const c = accent;
      for (let x = x0; x < x1; x++) {
        const thick = 3 + wave(x / 5, seed) * 4;
        for (let v = 0; v < thick; v++) this.set(x, y + v, chance(x >> 1, (y + v) >> 1, seed) > 0.84 ? c[0]! : v < 1 ? c[2]! : v > thick - 2 ? c[0]! : c[1]!);
      }
    } else if (style === 'ice' || style === 'crystal') {
      const c = style === 'ice' ? theme.hangColors : theme.hangColors;
      for (let x = x0; x < x1; x++) {
        const u = Math.min(x - x0, x1 - 1 - x);
        const thick = Math.min(3 + u, 4 + Math.round(wave(x / 5, seed) * 3));
        for (let v = 0; v < thick; v++) this.set(x, y + v, v === 0 ? c[2]! : (x + v * 2) % 13 < 2 ? c[2]! : v > thick - 2 ? blend(c[0]!, rock[1]!, 0.4) : v > thick * 0.55 ? c[0]! : c[1]!);
        if (chance(x, 6, seed) > 0.86 && u > 2) for (let v = 0; v < 3 + chance(x, 7, seed) * 7; v++) this.set(x, y + thick + v, v < 2 ? c[1]! : c[2]!);
      }
    } else {
      for (let x = x0; x < x1; x++) {
        const u = Math.min(x - x0, x1 - 1 - x);
        const thick = Math.min(3 + u, 6);
        for (let v = 0; v < thick; v++) this.set(x, y + v, v === 0 ? rock[5]! : (x - x0) % 16 === 15 ? rock[1]! : v > thick - 2 ? rock[1]! : v === 1 ? rock[4]! : rock[3]!);
      }
    }
    if (theme.cover.kind === 'snow' && !this.bricked && this.open[Math.floor((y - 4) / T) * this.site.land.cols + Math.floor(((x0 + x1) / 2) / T)]! > 0.62) {
      for (let x = x0; x < x1; x++) {
        const c = theme.cover.colors;
        this.set(x, y, c[3]!);
        if (wave(x / 6, seed) > 0.35) this.set(x, y + 1, c[2]!);
        if (wave(x / 6, seed) > 0.7) this.set(x, y + 2, c[1]!);
      }
    }
  }

  /** Estalactites, raízes e musgo no teto. */
  private hanging() {
    const { theme, width: w, height: h, rock, random } = this;
    if (theme.hang === 'none' || this.bricked) return;
    const c = theme.hangColors;
    for (let x = 4; x < w - 4; x += 2 + Math.floor(random() * 7)) for (let y = 6; y < h - 20; y++) {
      const i = y * w + x;
      if (rock[i] || !rock[i - w]) continue;
      let free = 0;
      while (free < 60 && y + free < h && !rock[i + free * w]) free++;
      if (free < 22 || random() < 0.35) continue;
      const long = Math.min(free * 0.45, 3 + random() ** 2 * (theme.hang === 'moss' ? 26 : 20));
      if (theme.hang === 'root' || theme.hang === 'moss') {
        let at = x;
        for (let v = -1; v < long; v++) {
          if (random() < 0.18) at += random() < 0.5 ? -1 : 1;
          this.set(at, y + v, c[v > long * 0.7 ? 2 : v > long * 0.35 ? 1 : 0]!);
          if (theme.hang === 'moss' && v % 4 === 1) this.set(at + (v % 8 === 1 ? 1 : -1), y + v, c[1]!);
        }
      } else {
        const wide = theme.hang === 'crystal' ? 2 + random() * 2.5 : 1 + random() * 2;
        const lean = theme.hang === 'crystal' ? (random() - 0.5) * 0.6 : 0;
        for (let v = -2; v < long; v++) {
          const half = wide * (1 - Math.max(0, v) / long);
          for (let u = -half; u <= half; u++) this.set(x + u + v * lean, y + v, u < -half * 0.3 ? c[2]! : u > half * 0.4 ? c[0]! : c[1]!);
        }
      }
      y += 20;
    }
  }
}

type Put = (x: number, y: number, color: number) => void;

export function pine(put: Put, x: number, base: number, tall: number, [dark, mid, light]: readonly [number, number, number], snow: number | null) {
  for (let v = 0; v < 4; v++) put(x, base - v, dark);
  const tier = Math.max(4, Math.round(tall / 5));
  for (let k = 0; k < tall - 3; k++) {
    const y = base - tall + k;
    const half = k * 0.2 + ((k % tier) / tier) * tall * 0.15;
    for (let u = -Math.round(half); u <= Math.round(half); u++) {
      const edge = k % tier < 2 && k > 1;
      put(x + u, y, snow !== null && (k < 3 || (edge && u < half * 0.3 && chance(u + k, tall, 3) > 0.3)) ? snow : u < -half * 0.35 ? light : u > half * 0.3 ? dark : mid);
    }
  }
}

/** Galho seco que se divide; devolve nada, só pinta. */
export function branch(put: (x: number, y: number) => void, x: number, y: number, angle: number, long: number, wide: number, depth: number, seed: number) {
  const bend = (chance(seed, depth, 3) - 0.5) * 0.5;
  let [cx, cy] = [x, y];
  const steps = Math.ceil(long);
  for (let i = 0; i <= steps; i++) {
    const a = angle + (bend * i) / steps;
    const w = (wide * (1 - (i / steps) * 0.45)) / 2;
    for (let o = -w; o <= w; o += 0.6) put(Math.round(cx + Math.sin(a) * o), Math.round(cy - Math.cos(a) * o));
    cx += Math.cos(a);
    cy += Math.sin(a);
  }
  if (depth >= 4 || wide < 0.9) return;
  const count = depth ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const spread = (i / (count - 1) - 0.5) * (1.5 + chance(seed, i, 5) * 0.7);
    branch(put, cx, cy, angle + bend + spread, long * (0.5 + chance(seed, i, 7) * 0.28), wide * 0.55, depth + 1, seed * 3 + i + 1);
  }
}

export function paintRoom(site: Site): Picture {
  const work = new Painter(site).work();
  for (;;) { const step = work.next(); if (step.done) return step.value; }
}
/** A mesma pintura, para ser feita em pedaços: chame `next` até acabar. */
export const paintSlowly = (site: Site) => new Painter(site).work();
export type { Ramp };
