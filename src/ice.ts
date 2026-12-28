import type { Plot } from './penguin';

/** Congelamento do cajado da rosa gélida: quanto dura e quanto antes do fim começa a trincar. */
export const FROST = { time: 5, warn: 1.4, grow: 0.28 };

/** Do contorno escuro ao brilho. */
const TONES = ['#1d5f9e', '#4a9fd4', '#8fd6f2', '#d2f4ff', '#ffffff'] as const;

/** Um cristal preso no contorno ou no chão; `a` é para onde aponta. */
interface Crystal { x: number; y: number; a: number; long: number; half: number; late: number }
/** Pedaço de gelo que voa quando ele se quebra. */
interface Chunk { x: number; y: number; vx: number; vy: number; angle: number; spin: number; size: number; tone: number; age: number; rested: boolean }

/** O que pode ser congelado. */
export interface Frozen { x: number; hold(dt: number): void }

const key = (x: number, y: number) => (x + 1024) * 4096 + y + 2048;
const unkey = (k: number) => [Math.floor(k / 4096) - 1024, (k % 4096) - 2048] as const;
const hash = (n: number) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;

/** A cor vista através do gelo: guarda o claro e o escuro, em tons de azul. */
const SEEN = new Map<string, string>();
function through(color: string): string {
  let tone = SEEN.get(color);
  if (tone) return tone;
  const parts = color[0] === '#' ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) : color.match(/\d+/g)!.map(Number);
  const [r, g, b] = parts as [number, number, number];
  const light = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
  const ice = [30 + light * 175, 84 + light * 155, 142 + light * 113];
  tone = `rgb(${[r, g, b].map((c, i) => Math.round(c * 0.28 + ice[i]! * 0.72)).join()})`;
  SEEN.set(color, tone);
  return tone;
}

/** O bloco de gelo que prende um chefe, com cristais que crescem, trincam e se quebram em pedaços. */
export class Ice<T extends Frozen> {
  foe: T | null = null;
  left = 0;
  age = 0;
  chunks: Chunk[] = [];
  /** Silhueta congelada: só muda se a tela mudar de tamanho. */
  private shape: { at: string; cells: Map<number, string>; shell: number[]; crystals: Crystal[] } | null = null;

  holds(foe: unknown) {
    return this.foe !== null && this.foe === foe;
  }

  freeze(foe: T) {
    this.foe = foe;
    this.left = FROST.time;
    this.age = 0;
    this.shape = null;
  }

  clear() {
    this.foe = this.shape = null;
    this.chunks = [];
  }

  /** Conta o tempo. `crack` avisa cada estalo do fim; `thaw`, que o gelo cedeu sozinho. */
  step(dt: number): 'crack' | 'thaw' | null {
    for (const c of this.chunks) {
      c.age += dt;
      if (c.rested) continue;
      c.vy += 520 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.angle += c.spin * dt;
      if (c.y < -c.size * 0.4 || c.vy < 0) continue;
      c.y = -c.size * 0.4;
      if (c.vy > 70) {
        c.vy *= -0.32;
        c.vx *= 0.55;
        c.spin *= 0.5;
      } else c.rested = true;
    }
    this.chunks = this.chunks.filter((c) => c.age < 1.5 + c.size * 0.06);
    if (!this.foe) return null;
    this.foe.hold(dt);
    const before = this.cracks;
    this.age += dt;
    this.left -= dt;
    if (this.left <= 0) return 'thaw';
    return this.cracks > before ? 'crack' : null;
  }

  /** Quantas vezes já estalou. */
  private get cracks() {
    return this.left > FROST.warn ? 0 : Math.min(3, 1 + Math.floor((1 - this.left / FROST.warn) * 3));
  }

  /** Solta o chefe e espalha os pedaços a partir do que estava desenhado. */
  shatter(groundY: number) {
    const { foe, shape } = this;
    if (!foe) return;
    const spots = shape ? [...shape.cells.keys()] : [];
    for (let i = 0; i < 34; i++) {
      const [x, y] = spots.length ? unkey(spots[Math.floor(Math.random() * spots.length)]!) : [foe.x, groundY - 14];
      const side = Math.sign(x - foe.x) || (Math.random() < 0.5 ? -1 : 1);
      const size = i < 9 ? 7 + Math.random() * 5 : 3 + Math.random() * 3;
      this.chunks.push({ x, y: Math.min(-4, y - groundY), vx: side * (30 + Math.random() * 120), vy: -70 - Math.random() * 150, angle: Math.random() * 6, spin: side * (3 + Math.random() * 9), size, tone: i % 3, age: 0, rested: false });
    }
    this.foe = this.shape = null;
  }

  /** `body` desenha o chefe parado; o gelo entra em volta e por cima. */
  draw(plot: Plot, groundY: number, body: (plot: Plot) => void) {
    const at = `${groundY},${this.foe!.x}`;
    if (this.shape?.at !== at) this.shape = this.mould(at, groundY, body);
    const { cells, shell, crystals } = this.shape;
    // Nos estalos, o bloco treme.
    const jolt = this.cracks && this.left % 0.12 < 0.05 ? 1 : 0;
    const put: Plot = (x, y, color) => y < groundY && plot(x + jolt, y, color);
    const grown = Math.min(1, this.age / FROST.grow);
    const back = crystals.filter((c) => c.y < groundY - 1);
    for (const c of back) this.crystal(put, c, grown);
    if (grown > 0.4) for (const k of shell) {
      const [x, y] = unkey(k);
      const up = !cells.has(key(x, y + 1)) || cells.has(key(x + 1, y + 2));
      put(x, y, TONES[up ? 3 : 1]);
    }
    // Um brilho atravessa o gelo de tempos em tempos.
    const glare = ((this.age * 70) % 190) - 50;
    const x0 = this.foe!.x - 50;
    for (const [k, color] of cells) {
      const [x, y] = unkey(k);
      const across = x - x0 + (y - groundY) * 0.6;
      const vein = Math.floor(across + 400) % 26;
      put(x, y, Math.abs(across - glare) < 2.5 ? TONES[4] : vein === 0 ? TONES[3] : vein === 1 ? TONES[2] : through(color));
    }
    this.fissures(put, groundY, cells);
    for (const c of crystals) if (c.y >= groundY - 1) this.crystal(put, c, grown);
    // Pontos que cintilam.
    for (let i = 0; i < 5; i++) {
      const c = crystals[Math.floor(hash(i + Math.floor(this.age * 2.5 + i * 0.4) * 7) * crystals.length)];
      const t = (this.age * 2.5 + i * 0.4) % 1;
      if (!c || t > 0.6 || grown < 1) continue;
      const [x, y] = [Math.round(c.x + Math.cos(c.a) * c.long * 0.7), Math.round(c.y + Math.sin(c.a) * c.long * 0.7)];
      const arm = t > 0.15 && t < 0.45 ? 2 : 1;
      for (let d = -arm; d <= arm; d++) {
        put(x + d, y, TONES[4]);
        put(x, y + d, TONES[4]);
      }
    }
  }

  drawChunks(plot: Plot, groundY: number) {
    for (const c of this.chunks) {
      // No fim, derretem piscando.
      if (c.age > 1.1 && Math.floor(c.age / 0.06) % 2) continue;
      const [cos, sin] = [Math.cos(c.angle), Math.sin(c.angle)];
      const r = Math.ceil(c.size);
      for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
        // Losango comprido, com uma face clara e outra escura.
        const [a, b] = [u * cos + v * sin, v * cos - u * sin];
        const far = Math.abs(a) / c.size + Math.abs(b) / (c.size * 0.45);
        if (far > 1) continue;
        const y = Math.round(groundY + c.y + v);
        if (y < groundY) plot(Math.round(c.x + u), y, TONES[b < -0.4 ? 3 : b < 0.6 ? 4 - (c.tone % 3) : 1]!);
      }
    }
  }

  private mould(at: string, groundY: number, body: (plot: Plot) => void) {
    const cells = new Map<number, string>();
    body((x, y, color) => y < groundY && cells.set(key(Math.round(x), Math.round(y)), color));
    const edge = new Set<number>();
    for (const k of cells.keys()) {
      const [x, y] = unkey(k);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1], [2, 0], [-2, 0], [0, -2]] as const) {
        const beside = key(x + dx, y + dy);
        if (y + dy < groundY && !cells.has(beside)) edge.add(beside);
      }
    }
    const shell = [...edge];
    const spots = shell.map(unkey);
    const crystals: Crystal[] = [];
    if (!spots.length) return { at, cells, shell, crystals };
    const xs = spots.map(([x]) => x);
    const ys = spots.map(([, y]) => y);
    const [left, right, top] = [xs.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b)), ys.reduce((a, b) => Math.min(a, b))];
    const [cx, cy] = [(left + right) / 2, (top + groundY) / 2];
    const wide = right - left;
    const tall = groundY - top;
    // No contorno, apontando para fora, em volta de todo o corpo.
    const around = Math.round(8 + wide / 12);
    for (let i = 0; i < around; i++) {
      const a = -Math.PI * (0.04 + (i / (around - 1)) * 0.92);
      const reach = ([x, y]: readonly [number, number]) => (x - cx) * Math.cos(a) + (y - cy) * Math.sin(a) - Math.abs((x - cx) * Math.sin(a) - (y - cy) * Math.cos(a)) * 1.6;
      const [x, y] = spots.reduce((p, q) => (reach(q) > reach(p) ? q : p));
      const long = 6 + hash(i + wide) * (5 + tall * 0.09);
      crystals.push({ x: x - Math.cos(a) * 3, y: Math.min(groundY - 2, y - Math.sin(a) * 3), a: a + (hash(i + 40) - 0.5) * 0.5, long, half: 1.8 + long * 0.13, late: hash(i + 9) * 0.35 });
    }
    // Na base, um punhado de pontas que brotam do chão e abrem para os lados.
    const base = Math.round(5 + wide / 11);
    for (let i = 0; i < base; i++) {
      const t = i / (base - 1) - 0.5;
      const long = (9 + hash(i + 70) * 7) * (0.8 + Math.abs(t) * 1.1) * Math.min(1.3, 0.3 + tall / 80);
      crystals.push({ x: cx + t * (wide * 0.92 + 4), y: groundY, a: -Math.PI / 2 + t * 1.3 + (hash(i + 90) - 0.5) * 0.3, long, half: 2.6 + long * 0.13, late: Math.abs(t) * 0.6 });
    }
    return { at, cells, shell, crystals };
  }

  /** Prisma com ponta: face clara, face escura, aresta branca e contorno. */
  private crystal(plot: Plot, { x, y, a, long, half, late }: Crystal, grown: number) {
    const t = Math.max(0, Math.min(1, (grown - late) / (1 - late)));
    // Passa um pouco do tamanho e volta.
    const size = long * (t + Math.sin(t * Math.PI) * 0.18);
    if (size < 1) return;
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    const r = Math.ceil(size + half) + 1;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const along = dx * cos + dy * sin;
      const side = dy * cos - dx * sin;
      if (along < -1 || along > size) continue;
      const room = Math.min(half, (size - along) * 0.6);
      if (Math.abs(side) > room + 0.4) continue;
      const tone = Math.abs(side) > room - 0.6 ? (side < 0 === cos >= 0 ? 2 : 0) : Math.abs(side + half * 0.15) < 0.55 ? 4 : side < 0 === cos >= 0 ? 3 : 1;
      plot(Math.round(x + dx), Math.round(y + dy), TONES[tone]!);
    }
  }

  /** Trincas que se espalham pelo gelo pouco antes de ele ceder. */
  private fissures(plot: Plot, groundY: number, cells: Map<number, string>) {
    const all = this.cracks * 4;
    for (let n = 0; n < all; n++) {
      let [x, y, a] = [this.foe!.x, groundY - 16, n * 2.1 + 0.4];
      for (let i = 0; i < 20 + (n % 3) * 10; i++) {
        a += (hash((i >> 1) + n * 61) - 0.5) * 0.9;
        x += Math.cos(a);
        y += Math.sin(a);
        if (cells.has(key(Math.round(x), Math.round(y)))) plot(Math.round(x), Math.round(y), i % 4 ? '#0f3f70' : TONES[4]);
      }
    }
  }
}
