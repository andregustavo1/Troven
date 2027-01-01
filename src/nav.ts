import { AIR, LAVA, LEDGE, ROCK, T, WATER, height, type Terrain, type Vine } from './terrain';

/**
 * Os caminhos de uma sala. Serve para qualquer bicho: cada um diz o que o corpo dele consegue (`Legs`), e o mesmo
 * grafo responde por onde ele passa: andando, pulando, caindo, em cipós, paredes e tetos, na água, no ar e pelas tocas.
 */
/** O pulo de um gigante preso num buraco. */
const HEAVE = 90;
export interface Legs {
  /** Altura do pulo e velocidade para os lados que ele alcança pulando. */
  jump: number;
  leap: number;
  vines: boolean;
  /** Anda em paredes e tetos. */
  walls: boolean;
  /** `float` só atravessa pela superfície. */
  swim: 'no' | 'float' | 'dive' | 'only';
  fly: boolean;
  /** Tamanho, em tijolos: meia largura além do meio, e altura. */
  wide: number;
  tall: number;
  /** Altura de pé, em tijolos, de quem se curva para passar num teto baixo; `tall` é então o mais baixo que ele consegue. Quem tem isto também não entra onde não há volta. */
  stand?: number;
  /** Queda que aceita, em pixels. */
  drop: number;
  /** Não conta com o impulso na parede: é assim que se conferem as passagens, que nunca dependem dele. */
  plain?: boolean;
  /** Não se queima. */
  lava?: boolean;
}

export type Way = 'walk' | 'jump' | 'drop' | 'sink' | 'climb' | 'crawl' | 'swim' | 'fly' | 'hole';
/** Um trecho do caminho: como ir e até onde. */
export interface Leg {
  way: Way;
  x: number;
  y: number;
  /** Nos pulos, quanto subir acima de onde sai. */
  h: number;
  /** Tijolo em que chega. */
  tile: number;
  /** Toma impulso na parede deste lado, no meio do pulo, para subir mais. */
  wall?: -1 | 1;
  /** Chega agarrado num cipó. */
  vine?: Vine;
}
/** Uma toca: por onde se entra num túnel. `to` é a outra ponta, se ela for nesta mesma sala. */
export interface Mouth { x: number; y: number; to: number | null }

/** Gravidade dos pulos dos bichos; a mesma na conta e no pulo de verdade. */
export const LEAP_G = 900;
const GROUND = 0, VINE = 1, CLING = 2, WET = 3, SKY = 4;

interface Link { to: number; mode: number; way: Way; h: number; v: number; cost: number; wall?: -1 | 1; gap?: number }

/** No pulo com impulso na parede: a parte da subida que o primeiro pulo faz. */
export const KICK = 0.56;

/** Tempo e velocidade de um pulo que sobe `h` e termina `dy` abaixo de onde saiu. */
export function leapTime(h: number, dy: number) {
  return Math.sqrt((2 * h) / LEAP_G) + Math.sqrt((2 * Math.max(0, h + dy)) / LEAP_G);
}

export class Nav {
  readonly n: number;
  /** Altura dos pés em cada tijolo em que se pode ficar de pé; zero onde não dá. */
  readonly feet: Float32Array;
  /** Tijolos livres para cima, contando este. */
  private readonly room: Uint8Array;
  /** Água acumulada em cima de cada tijolo, contando este. */
  private readonly deep: Uint8Array;
  private links = new Map<number, Link[]>();
  private vineAt = new Map<number, Vine>();
  private fits = new Map<number, Uint8Array>();
  /** As saídas da sala: de onde não se alcança nenhuma, um gigante não entra. */
  exits: readonly { x: number; y: number }[] = [];
  private pits = new Map<string, Uint8Array | null>();
  /** Busca: custo, de onde veio e a rodada em que foi visto. */
  private cost: Float32Array;
  private prev: Int32Array;
  private by: (Link | null)[];
  private seen: Uint32Array;
  private round = 0;

  constructor(readonly land: Terrain, readonly mouths: readonly Mouth[] = []) {
    const { cols, rows } = land;
    const n = (this.n = cols * rows);
    this.feet = new Float32Array(n);
    this.room = new Uint8Array(n);
    this.deep = new Uint8Array(n);
    this.soak();
    for (let c = 0; c < cols; c++) {
      let free = 0;
      for (let r = 0; r < rows; r++) {
        const tile = land.at(c, r);
        const i = r * cols + c;
        if (tile === ROCK) {
          free = 0;
          continue;
        }
        free++;
        this.room[i] = Math.min(255, free + (r - free < 0 ? 8 : 0));
        if (tile > LEDGE) {
          this.feet[i] = (r + 1) * T - height(tile, T / 2);
          free = 0;
          continue;
        }
        const below = r + 1 < rows ? land.at(c, r + 1) : AIR;
        if (below === ROCK || below === LEDGE) this.feet[i] = (r + 1) * T;
      }
    }
    for (const v of land.vines) {
      const c = Math.floor(v.x / T);
      for (let r = Math.floor((v.y0 + 1) / T); r <= Math.floor((v.y1 - 1) / T); r++) if (r >= 0 && r < rows) this.vineAt.set(r * cols + c, v);
    }
    this.cost = new Float32Array(n * 5);
    this.prev = new Int32Array(n * 5);
    this.by = new Array(n * 5).fill(null);
    this.seen = new Uint32Array(n * 5);
    this.connect();
  }

  /** A água mudou de altura: refaz a fundura de cada tijolo. O resto lê a água na hora. */
  soak() {
    const { cols, rows, flood } = this.land;
    this.pits.clear();
    for (let c = 0; c < cols; c++) for (let r = 0, wet = 0, i = c; r < rows; r++, i += cols) this.deep[i] = Math.min(255, (wet = flood[i] ? wet + 1 : 0));
  }

  x(tile: number) {
    return (tile % this.land.cols) * T + T / 2;
  }

  y(tile: number) {
    return this.feet[tile] || (Math.floor(tile / this.land.cols) + 1) * T;
  }

  tile(x: number, y: number) {
    const { cols, rows } = this.land;
    const c = Math.max(0, Math.min(cols - 1, Math.floor(x / T)));
    const r = Math.max(0, Math.min(rows - 1, Math.floor((y - 0.5) / T)));
    return r * cols + c;
  }

  /** Cabe ali um corpo deste tamanho? */
  private fit(wide: number, tall: number): Uint8Array {
    const key = wide * 16 + tall;
    const known = this.fits.get(key);
    if (known) return known;
    const { cols, rows } = this.land;
    const out = new Uint8Array(this.n);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (this.land.at(c, r) === ROCK || this.room[i]! < tall) continue;
      let ok = 1;
      for (let d = -wide; d <= wide && ok; d++) {
        if (!d) continue;
        // O tijolo de baixo pode ser um degrau: ele sobe.
        for (let k = 1; k < tall; k++) if (this.land.at(c + d, r - k) === ROCK) { ok = 0; break; }
      }
      out[i] = ok;
    }
    this.fits.set(key, out);
    return out;
  }

  /** Pulos e quedas entre chãos separados: ligados uma vez, e cada bicho usa os que alcança. */
  private connect() {
    const { land, feet } = this;
    const { cols, rows } = land;
    const group = new Int32Array(this.n).fill(-1);
    const steps = (i: number) => {
      const c = i % cols;
      const out: number[] = [];
      for (const d of [-1, 1]) {
        if (c + d < 0 || c + d >= cols) continue;
        for (const k of [0, -1, 1]) {
          const j = i + d + k * cols;
          if (j >= 0 && j < this.n && feet[j] && Math.abs(feet[j]! - feet[i]!) <= 9) { out.push(j); break; }
        }
      }
      return out;
    };
    let count = 0;
    const spots: number[] = [];
    for (let i = 0; i < this.n; i++) {
      if (!feet[i]) continue;
      const near = steps(i);
      const c = i % cols;
      // Pontas de chão e um ponto a cada quatro tijolos: de onde se pula e onde se cai.
      if (near.length < 2 || c % 4 === 0) spots.push(i);
      if (group[i]! >= 0) continue;
      const stack = [i];
      group[i] = count;
      while (stack.length) for (const j of steps(stack.pop()!)) if (group[j]! < 0) {
        group[j] = count;
        stack.push(j);
      }
      count++;
    }
    const byCol: number[][] = Array.from({ length: cols }, () => []);
    for (const i of spots) byCol[i % cols]!.push(i);
    const add = (from: number, mode: number, link: Link) => {
      const key = mode * this.n + from;
      const list = this.links.get(key);
      if (list) list.push(link);
      else this.links.set(key, [link]);
    };

    const leaps = (from: number, mode: number, ax: number, ay: number, own: number) => {
      const found: { b: number; h: number; v: number; cost: number; mode: number }[] = [];
      const c = Math.floor(ax / T);
      for (let k = Math.max(0, c - 16); k <= Math.min(cols - 1, c + 16); k++) {
        for (const b of byCol[k]!) {
          if (group[b] === own) continue;
          const dy = feet[b]! - ay;
          if (dy < -76 || dy > 200) continue;
          const h = Math.max(-dy, 0) + 9;
          const v = Math.abs(this.x(b) - ax) / leapTime(h, dy);
          if (v < 260) found.push({ b, h, v, cost: h + v * 0.5 + Math.abs(dy) * 0.3, mode: GROUND });
        }
        // Do ar para um cipó.
        for (const vine of land.vines) {
          if (Math.floor(vine.x / T) !== k || (mode === VINE && vine === this.vineAt.get(from))) continue;
          const y = Math.max(vine.y0 + 14, Math.min(vine.y1 - 2, ay - (mode === VINE ? 0 : 16)));
          const dy = y - ay;
          if (dy < -60 || dy > 60 || Math.abs(vine.x - ax) < T) continue;
          const h = Math.max(-dy, 0) + 7;
          const v = Math.abs(vine.x - ax) / leapTime(h, dy);
          const b = this.tile(vine.x, y);
          if (v < 230 && this.vineAt.has(b)) found.push({ b, h, v, cost: h + v * 0.5 + 10, mode: VINE });
        }
      }
      found.sort((p, q) => p.cost - q.cost);
      const taken = new Map<number, number>();
      let tries = 0;
      for (const f of found) {
        const key = f.mode === VINE ? -2 - f.b % cols : group[f.b]!;
        if ((taken.get(key) ?? 0) >= 2) continue;
        if (++tries > 26) break;
        const [bx, by] = [this.x(f.b), f.mode === VINE ? this.y(f.b) : feet[f.b]!];
        let { h } = f;
        if (!this.arc(ax, ay, bx, by, h)) {
          h += 16;
          if (h > 84 || !this.arc(ax, ay, bx, by, h)) continue;
        }
        taken.set(key, (taken.get(key) ?? 0) + 1);
        const v = Math.abs(bx - ax) / leapTime(h, by - ay);
        add(from, mode, { to: f.b, mode: f.mode, way: 'jump', h, v, cost: Math.hypot(bx - ax, by - ay) * 1.15 + 16 });
      }
    };

    /** Rente a uma parede alta demais para um pulo só: sobe, toma impulso nela e chega em cima. */
    const kicks = (a: number) => {
      const c = a % cols;
      const r = Math.floor(a / cols);
      for (const d of [-1, 1] as const) for (let gap = 1; gap <= 4; gap++) {
        const w = c + d * gap;
        if (w < 0 || w >= cols) break;
        if (land.at(w, r) !== ROCK) continue;
        let top = r;
        while (top >= 0 && land.at(w, top) === ROCK) top--;
        const b = top * cols + w;
        const rise = top > 0 && feet[b] ? feet[a]! - feet[b]! : 0;
        // Acima da beira ainda precisa de ar, para passar o corpo.
        if (rise >= 24 && rise <= 128) {
          let open = true;
          for (let k = c; k !== w && open; k += d) for (let y = r; y >= Math.max(0, top - 2) && open; y--) open = land.at(k, y) !== ROCK;
          if (open) add(a, GROUND, { to: b, mode: GROUND, way: 'jump', h: rise, v: 0, cost: rise * 1.7 + 40, wall: d, gap });
        }
        break;
      }
    };

    for (let i = 0; i < this.n; i++) if (feet[i]) kicks(i);
    for (const a of spots) {
      const [ax, ay] = [this.x(a), feet[a]!];
      leaps(a, GROUND, ax, ay, group[a]!);
      const near = steps(a);
      const c = a % cols;
      const r = Math.floor(a / cols);
      for (const d of [-1, 1]) {
        if (c + d < 0 || c + d >= cols || near.some((j) => (j % cols) - c === d)) continue;
        // Sai pela beira e cai reto.
        for (let k = Math.max(0, r - 1); k < rows; k++) {
          const j = k * cols + c + d;
          if (land.at(c + d, k) === ROCK) break;
          if (!feet[j] || feet[j]! <= ay) continue;
          add(a, GROUND, { to: j, mode: GROUND, way: 'drop', h: feet[j]! - ay, v: 0, cost: 10 + (feet[j]! - ay) * 0.5 });
          break;
        }
      }
    }
    // De uma plataforma fina, desce por ela.
    for (let i = 0; i < this.n; i++) {
      const under = i + cols;
      if (!feet[i] || under >= this.n || land.tiles[under] !== LEDGE) continue;
      for (let j = under; j < this.n && land.tiles[j] !== ROCK; j += cols) {
        if (!feet[j] || feet[j]! <= feet[i]!) continue;
        add(i, GROUND, { to: j, mode: GROUND, way: 'sink', h: feet[j]! - feet[i]!, v: 0, cost: 14 + (feet[j]! - feet[i]!) * 0.5 });
        break;
      }
    }
    for (const v of land.vines) {
      const c = Math.floor(v.x / T);
      const [top, end] = [Math.floor((v.y0 + 1) / T), Math.floor((v.y1 - 1) / T)];
      for (let r = top; r <= end; r += 3) {
        if (r < 0 || r >= rows) continue;
        leaps(r * cols + c, VINE, v.x, (r + 1) * T, -1);
      }
    }
  }

  /** Um corpo médio passa por este arco sem bater em nada? */
  private arc(ax: number, ay: number, bx: number, by: number, h: number): boolean {
    const { land } = this;
    const time = leapTime(h, by - ay);
    const vx = (bx - ax) / time;
    const v0 = Math.sqrt(2 * LEAP_G * h);
    const dt = 1 / 45;
    let last = ay;
    for (let t = dt; t < time - dt / 2; t += dt) {
      const x = ax + vx * t;
      const y = ay - v0 * t + (LEAP_G * t * t) / 2;
      // Por extenso, sem listas: é a conta mais repetida de quem monta uma sala.
      if (land.solid(x - 5, y - 2) || land.solid(x - 5, y - 10) || land.solid(x - 5, y - 19) || land.solid(x + 5, y - 2) || land.solid(x + 5, y - 10) || land.solid(x + 5, y - 19)) return false;
      if (y > last && Math.abs(x - bx) > 10 && land.floor(x, 0, last, y) !== null) return false;
      last = y;
    }
    return true;
  }

  /** O nó em que está quem pisa, se agarra, nada ou voa em (x, y); nulo se ali não há onde ele ficar. */
  private place(x: number, y: number, legs: Legs): number | null {
    const { cols } = this.land;
    const at = this.tile(x, y);
    const c = at % cols;
    if (legs.fly) return SKY * this.n + at;
    if (legs.swim === 'only') return this.nearest(at, (i) => this.land.flood[i] === WATER, 6, WET);
    // Dentro d'água nada, mesmo quem prefere a parede.
    if (legs.walls && legs.swim !== 'no' && this.land.flood[at] === WATER && !this.feet[at]) return WET * this.n + at;
    if (legs.walls) return this.nearest(at, (i) => this.clings(i), 5, CLING);
    // Dentro d'água nada, mesmo com um cipó do lado.
    if (legs.swim !== 'no' && this.land.flood[at] === WATER && !this.feet[at]) return WET * this.n + at;
    if (legs.vines && this.vineAt.has(at) && !this.feet[at]) return VINE * this.n + at;
    // No ar, vale o chão em que vai cair.
    for (let j = at; j < this.n; j += cols) {
      if (this.land.tiles[j] === ROCK) break;
      if (this.feet[j]) return j;
      if (legs.swim !== 'no' && this.land.flood[j] === WATER) return WET * this.n + j;
    }
    return this.nearest(at, (i) => this.feet[i]! > 0 && i % cols !== -1, 4, GROUND) ?? (c >= 0 ? null : null);
  }

  private nearest(at: number, good: (i: number) => boolean, reach: number, mode: number): number | null {
    const { cols, rows } = this.land;
    const [c, r] = [at % cols, Math.floor(at / cols)];
    let best: number | null = null;
    let far = Infinity;
    for (let y = Math.max(0, r - reach); y <= Math.min(rows - 1, r + reach); y++) for (let x = Math.max(0, c - reach); x <= Math.min(cols - 1, c + reach); x++) {
      const i = y * cols + x;
      const d = (x - c) ** 2 + (y - r) ** 2;
      if (d < far && good(i)) [best, far] = [i, d];
    }
    return best === null ? null : mode * this.n + best;
  }

  /** Tijolo livre encostado em rocha ou em plataforma: onde quem anda em parede se segura. */
  private clings(i: number): boolean {
    const { land } = this;
    const [c, r] = [i % land.cols, Math.floor(i / land.cols)];
    if (land.at(c, r) === ROCK || land.flood[i]) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (land.at(c + dx, r + dy) !== AIR) return true;
    return false;
  }

  /** Quem boia não mergulha. Só quando não há outro jeito de sair (foi parar no fundo, embaixo de uma pedra ou num poço fechado) passa por baixo d'água; `reach` não conta com isso. */
  private sunk = false;

  private expand(node: number, legs: Legs, go: (to: number, cost: number, link: Link | null) => void) {
    const { land, n } = this;
    const { cols } = land;
    const mode = Math.floor(node / n);
    const i = node % n;
    const [c, r] = [i % cols, Math.floor(i / cols)];
    const fit = this.fit(legs.wide, legs.tall);
    const dry = (j: number) => land.flood[j] !== LAVA || legs.lava;
    /** Cabe passar de pé para esta coluna, na altura em que está? Um teto baixo logo ali segura o corpo. */
    const clear = (k: number) => {
      if (k !== c) for (let up = 0; up < legs.tall; up++) if (land.at(k, r - up) === ROCK) return false;
      return true;
    };
    if (mode === GROUND) {
      for (const d of [-1, 1]) {
        if (c + d < 0 || c + d >= cols) continue;
        for (const k of [0, -1, 1]) {
          const j = i + d + k * cols;
          if (j < 0 || j >= n || !this.feet[j] || Math.abs(this.feet[j]! - this.feet[i]!) > 9) continue;
          if (fit[j] && dry(j) && (legs.swim === 'dive' || this.deep[j]! <= legs.tall)) go(j, legs.stand && this.room[j]! < legs.stand ? T * 2.4 : T, null);
          break;
        }
      }
      if (legs.swim !== 'no') for (const d of [0, -1, 1]) {
        if (c + d < 0 || c + d >= cols || !clear(c + d)) continue;
        for (let j = i + d; j < n && land.tiles[j] !== ROCK; j += cols) {
          if (land.flood[j] !== WATER) continue;
          if (j - i > cols * 20) break;
          go(WET * n + j, 14 + ((j - i) / cols) * 4, null);
          break;
        }
      }
      if (legs.vines) for (const d of [0, -1, 1]) if (c + d >= 0 && c + d < cols && clear(c + d)) for (const k of [0, 1, -1]) {
        const j = i + d + k * cols;
        const vine = j >= 0 && j < n && !(legs.swim === 'dive' && land.flood[j] === WATER) ? this.vineAt.get(j) : undefined;
        // O de cima só vale se a ponta dele chegar à altura da mão.
        if (vine && (k >= 0 || vine.y1 > this.feet[i]! - 13)) { go(VINE * n + j, 10 + Math.abs(k) * 6, null); break; }
      }
    } else if (mode === VINE) {
      const vine = this.vineAt.get(i)!;
      for (const k of [-1, 1]) {
        const j = i + k * cols;
        if (j >= 0 && j < n && this.vineAt.get(j) === vine) go(VINE * n + j, T * 1.7, null);
      }
      for (const d of [0, -1, 1]) if (c + d >= 0 && c + d < cols) for (const k of [0, -1]) {
        const j = i + d + k * cols;
        if (j >= 0 && this.feet[j] && fit[j] && dry(j) && !(k && this.vineAt.get(j) === vine && !d)) { go(j, 10, null); break; }
      }
      if (legs.swim !== 'no' && land.flood[i] === WATER) go(WET * n + i, 4, null);
    } else if (mode === CLING) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || c + dx < 0 || c + dx >= cols || r + dy < 0 || r + dy >= land.rows) continue;
        const j = i + dx + dy * cols;
        if (!this.clings(j) || (dx && dy && land.at(c + dx, r) === ROCK && land.at(c, r + dy) === ROCK)) continue;
        if (this.room[j]! < Math.min(2, legs.tall) && land.at(c + dx, r + dy + 1) === ROCK) continue;
        go(CLING * n + j, T * Math.hypot(dx, dy) * (land.at(c + dx, r + dy + 1) === ROCK ? 1 : 1.35), null);
      }
      // Solta-se e cai até onde der para se segurar de novo.
      for (let j = i + cols, k = 1; j < n && k * T <= legs.drop && land.tiles[j] !== ROCK && !land.flood[j]; j += cols, k++) if (this.clings(j)) {
        if (k > 1) go(CLING * n + j, 20 + k * 4, { to: j, mode: CLING, way: 'drop', h: k * T, v: 0, cost: 20 + k * 4 });
        break;
      }
    } else if (mode === WET) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || c + dx < 0 || c + dx >= cols || r + dy < 0 || r + dy >= land.rows) continue;
        const j = i + dx + dy * cols;
        if (land.tiles[j] === ROCK || land.flood[j] !== WATER) continue;
        if (dx && dy && (land.tiles[i + dx] === ROCK || land.tiles[i + dy * cols] === ROCK)) continue;
        // No raso ele anda, não nada: um bicho alto não passa por baixo de um teto baixo.
        if (legs.tall > 3 && legs.swim !== 'only') {
          let low = j;
          for (let k = 0; k < legs.tall && low + cols < n && !this.feet[low]; k++) low += cols;
          if (this.feet[low] && this.deep[low]! <= legs.tall && !fit[low]) continue;
        }
        const surface = this.deep[j] === 1;
        if (legs.swim === 'float' && !surface && !this.sunk) continue;
        if (legs.swim === 'only' && surface) continue;
        go(WET * n + j, T * (dx && dy ? Math.SQRT2 : 1) * (legs.swim === 'float' ? (surface ? 2 : 4) : 1.1), null);
      }
      if (legs.swim !== 'only' && this.deep[i]! <= 2) {
        if (this.feet[i] && fit[i]) go(i, 6, null);
        // Dá pé: larga a boia e anda pelo fundo.
        else for (let j = i + cols; j < n && land.tiles[j] !== ROCK && this.deep[j]! <= legs.tall; j += cols) if (this.feet[j] && fit[j]) { go(j, 10, null); break; }
        for (const d of [-1, 1]) for (const k of [0, -1, -2, -3]) {
          const j = i + d + k * cols;
          if (j < 0 || c + d < 0 || c + d >= cols || land.tiles[j] === ROCK) break;
          if (this.feet[j] && fit[j] && -k * T <= Math.max(16, legs.jump)) { go(j, 12 - k * 6, null); break; }
        }
      }
      if (legs.walls) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const j = i + dx + dy * cols;
        if ((dx || dy) && c + dx >= 0 && c + dx < cols && r + dy >= 0 && r + dy < land.rows && this.clings(j)) go(CLING * n + j, 14, null);
      }
      if (legs.swim === 'dive' && legs.vines && this.vineAt.has(i)) go(VINE * n + i, 8, null);
    } else {
      const { tiles, flood, rows } = land;
      for (let dy = -1; dy <= 1; dy++) if (r + dy >= 0 && r + dy < rows) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || c + dx < 0 || c + dx >= cols) continue;
        const j = i + dx + dy * cols;
        if (tiles[j] === ROCK || (flood[j] && !(legs.lava && flood[j] === LAVA)) || (dx && dy && (tiles[i + dx] === ROCK || tiles[i + dy * cols] === ROCK))) continue;
        // Rente às paredes custa mais: voa pelo meio.
        go(SKY * n + j, T * (dx && dy ? Math.SQRT2 : 1) * (fit[j] ? 1 : 1.8), null);
      }
    }
    if (mode === SKY && !this.mouths.length) return;
    const links = mode === GROUND || (mode === VINE && legs.vines) ? this.links.get(node) : undefined;
    // Em água funda não se pula nem se cai: nada-se.
    const sunk = (j: number) => legs.swim !== 'no' && this.deep[j]! > legs.tall;
    if (links && !(mode === GROUND ? sunk(i) : land.flood[i] && legs.swim !== 'no')) for (const link of links) {
      if (link.mode === GROUND && link.way !== 'jump' && sunk(link.to)) continue;
      if (link.wall) { if (legs.plain || legs.walls || this.deep[i] || legs.jump < link.h * KICK || link.gap !== legs.wide + 1 || this.room[i]! < link.h / T + Math.min(3, legs.tall)) continue; }
      else if (link.way === 'jump' && (link.h > legs.jump || link.v > legs.leap || (link.mode === VINE && !legs.vines))) continue;
      if ((link.way === 'drop' || link.way === 'sink') && link.h > legs.drop) continue;
      if (link.way === 'drop' && !clear(link.to % cols)) continue;
      if (link.mode === GROUND && (!fit[link.to] || !dry(link.to) || (legs.swim === 'no' && this.deep[link.to]! > legs.tall))) continue;
      go(link.mode * n + link.to, link.cost, link);
    }
    if (this.mouths.length && legs.tall <= 4 && legs.wide <= 1) this.mouths.forEach((m, k) => {
      const other = m.to === null ? undefined : this.mouths[m.to];
      if (!other || Math.abs(m.x - this.x(i)) > T * 1.5 || Math.abs(m.y - this.y(i)) > T * 2) return;
      const there = this.place(other.x, other.y, legs);
      if (there !== null) go(there, 60, { to: there % n, mode: Math.floor(there / n), way: 'hole', h: k, v: 0, cost: 60 });
    });
  }

  /**
   * Caminho de um ponto a outro. Se não houver como chegar, vai até o lugar alcançável mais perto do destino, e
   * `whole` diz qual dos dois foi.
   */
  path(from: { x: number; y: number }, to: { x: number; y: number }, legs: Legs, limit = 5000, shun?: readonly { x: number; y: number }[]): { legs: Leg[]; whole: boolean } | null {
    const start = this.place(from.x, from.y, legs);
    const goal = this.place(to.x, to.y, legs);
    if (start === null) return null;
    const { n } = this;
    const aim = goal === null ? this.tile(to.x, to.y) : goal % n;
    const [gx, gy] = [this.x(aim), (Math.floor(aim / this.land.cols) + 1) * T];
    const guess = (node: number) => Math.hypot(this.x(node % n) - gx, (Math.floor((node % n) / this.land.cols) + 1) * T - gy);
    if (legs.stand) {
      // Um gigante não desce aonde não há volta. Já lá dentro, junta forças e pula como nunca, só para sair.
      const free = this.free(legs);
      if (free && !free[start]) legs = { ...legs, jump: HEAVE, leap: 220, drop: 400 };
      else this.pit = free;
      this.shun = shun?.length ? shun : null;
    }
    let found = this.search(start, legs, limit, guess, (node) => node % n === aim);
    // Nos labirintos o caminho dá muita volta: procura mais, antes de achar que não há.
    if (found.short && limit < 20000) found = this.search(start, legs, 20000, guess, (node) => node % n === aim);
    if (found.end % n !== aim && legs.swim === 'float' && (start / n | 0) === WET) {
      this.sunk = true;
      const under = this.search(start, legs, 20000, guess, (node) => node % n === aim);
      this.sunk = false;
      if (under.end % n === aim) found = under;
      else found = this.search(start, legs, limit, guess, (node) => node % n === aim);
    }
    this.pit = this.shun = null;
    const whole = found.end % n === aim;
    const nodes: number[] = [];
    for (let at = found.end; at !== start; at = this.prev[at]!) nodes.push(at);
    nodes.reverse();
    const out: Leg[] = [];
    let before = start;
    for (const node of nodes) {
      const link = this.by[node]!;
      const mode = Math.floor(node / n);
      const i = node % n;
      const way: Way = link?.way ?? (mode === VINE ? 'climb' : mode === CLING ? 'crawl' : mode === WET ? 'swim' : mode === SKY ? 'fly' : Math.floor(before / n) === VINE ? 'climb' : 'walk');
      const vine = mode === VINE ? this.vineAt.get(i) : undefined;
      out.push({ way, x: vine ? vine.x : this.x(i), y: mode === SKY || mode === WET || mode === CLING ? (Math.floor(i / this.land.cols) + 0.5) * T : this.y(i), h: link?.h ?? 0, tile: i, vine, wall: link?.wall });
      before = node;
    }
    return { legs: out, whole };
  }

  /** Quanto custa chegar a cada tijolo; infinito onde ele não chega. */
  spread(from: { x: number; y: number }, legs: Legs, limit = 60000): Float32Array {
    const out = new Float32Array(this.n).fill(Infinity);
    const start = this.place(from.x, from.y, legs);
    if (start === null) return out;
    this.search(start, legs, limit, () => 0, () => false, (node, cost) => {
      const i = node % this.n;
      if (cost < out[i]!) out[i] = cost;
    });
    return out;
  }

  /** De onde se consegue ir até um destes nós: o caminho ao contrário. */
  private back(legs: Legs, ends: (node: number) => boolean, from: readonly number[]): Uint8Array {
    const { n } = this;
    const good = new Uint8Array(n * 5);
    const came = new Map<number, number[]>();
    const known = new Uint8Array(n * 5);
    const line = [...from];
    for (const k of line) known[k] = 1;
    while (line.length) {
      const node = line.pop()!;
      this.expand(node, legs, (to) => {
        const list = came.get(to);
        if (list) list.push(node); else came.set(to, [node]);
        if (!known[to]) { known[to] = 1; line.push(to); }
      });
    }
    const open: number[] = [];
    for (let k = 0; k < n * 5; k++) if (known[k] && ends(k)) { good[k] = 1; open.push(k); }
    while (open.length) for (const k of came.get(open.pop()!) ?? []) if (!good[k]) { good[k] = 1; open.push(k); }
    return good;
  }
  /** Até onde ele vai e de onde ainda volta. */
  loop(from: { x: number; y: number }, legs: Legs): Uint8Array {
    const out = new Uint8Array(this.n);
    const start = this.place(from.x, from.y, legs);
    if (start === null) return out;
    const there = this.reach(from, legs);
    this.back(legs, (k) => k === start, [start]).forEach((v, k) => { if (v && there[k % this.n]) out[k % this.n] = 1; });
    return out;
  }
  /** Os nós de onde este corpo sai da sala; nulo se ela não tem saída que lhe sirva. */
  private free(legs: Legs): Uint8Array | null {
    const key = `${legs.jump}/${legs.leap}/${legs.tall}/${legs.wide}/${legs.swim}/${legs.drop}`;
    let out = this.pits.get(key);
    if (out !== undefined) return out;
    const from: number[] = [];
    for (let i = 0; i < this.n; i++) if (this.feet[i] && this.fit(legs.wide, legs.tall)[i]) from.push(i); else if (this.land.flood[i] === WATER && legs.swim !== 'no') from.push(WET * this.n + i);
    const near = (k: number) => this.exits.some((e) => Math.abs(this.x(k % this.n) - e.x) < T * 2.6 && Math.abs(this.y(k % this.n) - e.y) < T * 2.6);
    out = this.exits.length ? this.back(legs, near, from) : null;
    if (out && !out.some((v) => v)) out = null;
    this.pits.set(key, out);
    return out;
  }

  /** Só até onde ele chega, sem custos: o mesmo que `spread` finito, e bem mais barato. */
  reach(from: { x: number; y: number }, legs: Legs): Uint8Array {
    const out = new Uint8Array(this.n);
    const start = this.place(from.x, from.y, legs);
    if (start === null) return out;
    const { seen } = this;
    const round = (this.round += 2);
    const open = [start];
    seen[start] = round;
    const go = (to: number) => { if (seen[to] !== round) { seen[to] = round; open.push(to); } };
    while (open.length) {
      const node = open.pop()!;
      out[node % this.n] = 1;
      this.expand(node, legs, go);
    }
    return out;
  }

  /** Só durante a procura de um gigante: os nós de onde se sai, e os lugares em que ele acabou de se entalar. */
  private pit: Uint8Array | null = null;
  private shun: readonly { x: number; y: number }[] | null = null;

  private search(start: number, legs: Legs, limit: number, guess: (node: number) => number, done: (node: number) => boolean, visit?: (node: number, cost: number) => void) {
    const { cost, prev, by, seen } = this;
    const open = seen;
    const round = (this.round += 2);
    const heap = new Heap();
    cost[start] = 0;
    prev[start] = start;
    open[start] = round;
    heap.push(start, guess(start));
    let end = start;
    let near = guess(start);
    let short = true;
    for (let k = 0; k < limit; k++) {
      const node = heap.pop();
      if (node < 0) { short = false; break; }
      // Já fechado por um caminho melhor.
      if (open[node] === round + 1) continue;
      open[node] = round + 1;
      visit?.(node, cost[node]!);
      const left = guess(node);
      if (left < near) [near, end] = [left, node];
      if (done(node)) {
        end = node;
        short = false;
        break;
      }
      this.expand(node, legs, (to, step, link) => {
        if (open[to] === round + 1 || (this.pit && !this.pit[to])) return;
        if (this.shun?.some((q) => Math.abs(q.x - this.x(to % this.n)) < T * 1.2 && Math.abs(q.y - this.y(to % this.n)) < T * 1.6)) return;
        const total = cost[node]! + step;
        if (open[to] === round && total >= cost[to]!) return;
        open[to] = round;
        cost[to] = total;
        prev[to] = node;
        by[to] = link;
        heap.push(to, total + guess(to));
      });
    }
    return { end, short };
  }
}

/** Fila de prioridade: o menor sai primeiro. */
class Heap {
  private items: number[] = [];
  private keys: number[] = [];

  push(item: number, key: number) {
    const { items, keys } = this;
    let i = items.length;
    items.push(item);
    keys.push(key);
    while (i) {
      const up = (i - 1) >> 1;
      if (keys[up]! <= key) break;
      items[i] = items[up]!;
      keys[i] = keys[up]!;
      i = up;
    }
    items[i] = item;
    keys[i] = key;
  }

  pop(): number {
    const { items, keys } = this;
    if (!items.length) return -1;
    const top = items[0]!;
    const item = items.pop()!;
    const key = keys.pop()!;
    const size = items.length;
    if (!size) return top;
    let i = 0;
    for (;;) {
      let k = i * 2 + 1;
      if (k >= size) break;
      if (k + 1 < size && keys[k + 1]! < keys[k]!) k++;
      if (keys[k]! >= key) break;
      items[i] = items[k]!;
      keys[i] = keys[k]!;
      i = k;
    }
    items[i] = item;
    keys[i] = key;
    return top;
  }
}

/** O que o pinguim alcança com o próprio corpo, com folga: é a régua que confere se dá para passar por todas as salas. */
export const PENGUIN_LEGS: Legs = { jump: 43, leap: 104, vines: true, walls: false, swim: 'dive', fly: false, wide: 0, tall: 3, drop: 2000, plain: true };
