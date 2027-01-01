/**
 * O terreno de uma sala: tijolos de 8 pixels, com paredes, tetos, rampas, plataformas finas, cipós e água.
 * Tudo em pixels do jogo; y cresce para baixo, e a origem é o canto de cima, à esquerda.
 */
export const T = 8;

/** `LEDGE` é fina: sobe-se por dentro dela e pisa-se em cima. As rampas vão de um lado ao outro em um ou dois tijolos. */
export const AIR = 0, ROCK = 1, LEDGE = 2, RISE = 3, FALL = 4, RISE_LOW = 5, RISE_HIGH = 6, FALL_HIGH = 7, FALL_LOW = 8;
/** Altura do chão na beira esquerda e na direita de cada tijolo, a partir do fundo dele. */
const LIPS: readonly (readonly [number, number])[] = [[0, 0], [8, 8], [8, 8], [0, 8], [8, 0], [0, 4], [4, 8], [8, 4], [4, 0]];

export const WATER = 1, LAVA = 2;
/** A linha da água fica um pouco abaixo do alto do tijolo. */
const SURFACE = 2;
const EPS = 0.01;

/** Algo em que se sobe: cipó, corda, corrente, escada, haste de gelo. */
export interface Vine { x: number; y0: number; y1: number; /** Sem nada em cima que o segure, é uma planta: o chão de onde ela nasce. */ root?: number; /** A sala de baixo, de onde ela vem subindo: é a mesma planta nas duas. */ kin?: string }

/** O que um corpo precisa saber do lugar em que está. */
export interface Land {
  /** O chão mais alto que os pés em `x`, de meia largura `half`, encontram entre `from` e `to`. `drop` ignora as plataformas finas. */
  floor(x: number, half: number, from: number, to: number, drop?: boolean): number | null;
  /** O teto que a cabeça encontra subindo de `from` até `to`. */
  ceiling(x: number, half: number, from: number, to: number): number | null;
  /** Até onde um corpo de meia largura `half` e altura `tall` chega indo de `x` a `to`; sobe degraus de até `step`. */
  slide(x: number, to: number, half: number, y: number, tall: number, step: number): number;
  /** Encostado numa parede desse lado, na altura do tronco inteiro? */
  wall(x: number, half: number, y: number, tall: number, side: 1 | -1): boolean;
  /** Só há uma plataforma fina debaixo dos pés? */
  thin(x: number, half: number, y: number): boolean;
  /** O cipó ou a planta ao alcance, a até `reach` pixels para o lado. */
  vine(x: number, y: number, tall: number, reach?: number): Vine | null;
  /** Linha da água por cima deste ponto, se ele estiver dentro dela. */
  water(x: number, y: number): number | null;
  /** O ponto está dentro da rocha? */
  solid(x: number, y: number): boolean;
}

export class Terrain implements Land {
  readonly tiles: Uint8Array;
  readonly flood: Uint8Array;
  /** Colunas em que a água cai do alto até a linha d'água, em pixels. */
  readonly falls: { x0: number; x1: number; y1: number }[] = [];
  /** A linha d'água de costume desta sala, em pixels, e a de agora; negativa onde não há água. */
  base = -1;
  line = -1;
  readonly vines: Vine[] = [];

  constructor(readonly cols: number, readonly rows: number) {
    this.tiles = new Uint8Array(cols * rows);
    this.flood = new Uint8Array(cols * rows);
  }

  get width() {
    return this.cols * T;
  }

  get height() {
    return this.rows * T;
  }

  /** Fora da sala, continua o que há na beira: é por ali que se sai dela. */
  at(col: number, row: number): number {
    const c = col < 0 ? 0 : col >= this.cols ? this.cols - 1 : col;
    const r = row < 0 ? 0 : row >= this.rows ? this.rows - 1 : row;
    return this.tiles[r * this.cols + c]!;
  }

  set(col: number, row: number, tile: number) {
    if (col >= 0 && row >= 0 && col < this.cols && row < this.rows) this.tiles[row * this.cols + col] = tile;
  }

  fluid(x: number, y: number): number {
    const [c, r] = [Math.floor(x / T), Math.floor(y / T)];
    return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? 0 : this.flood[r * this.cols + c]!;
  }

  water(x: number, y: number): number | null {
    const c = Math.floor(x / T);
    let r = Math.floor(y / T);
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows || !this.flood[r * this.cols + c]) return null;
    while (r > 0 && this.flood[(r - 1) * this.cols + c]) r--;
    // Embaixo de um teto de pedra não há superfície: a água enche tudo.
    const line = this.line >= 0 && r === Math.floor(this.line / T) ? this.line : r * T + (r && this.tiles[(r - 1) * this.cols + c] !== ROCK ? SURFACE : 0);
    return y >= line ? line : null;
  }

  /** Enche a sala até esta linha de tijolos. */
  fill(row: number) {
    this.base = this.line = row * T + SURFACE;
    for (let i = row * this.cols; i < this.flood.length; i++) if (this.tiles[i] !== ROCK) this.flood[i] = WATER;
  }
  /** A água sobe ou baixa `rise` pixels em relação ao costume. Verdadeiro se passou de um tijolo a outro. */
  tide(rise: number): boolean {
    if (this.base < 0) return false;
    const { cols, flood, tiles } = this;
    const line = Math.max(3 * T, Math.min(this.height - 2 * T, Math.round(this.base - rise)));
    const [was, now] = [Math.floor(this.line / T), Math.floor(line / T)];
    this.line = line;
    if (was === now) return false;
    for (let r = Math.min(was, now); r < Math.max(was, now); r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (now < was) { if (tiles[i] !== ROCK) flood[i] = WATER; } else if (!this.falls.some((f) => c * T >= f.x0 && c * T < f.x1)) flood[i] = 0;
    }
    for (const f of this.falls) f.y1 = now * T;
    return true;
  }

  solid(x: number, y: number): boolean {
    const c = Math.floor(x / T);
    const r = Math.floor(y / T);
    const tile = this.at(c, r);
    if (tile === AIR || tile === LEDGE) return false;
    return tile === ROCK || (r + 1) * T - y <= height(tile, x - c * T);
  }

  /** O mesmo, para passar adiante. */
  readonly inside = (x: number, y: number) => this.solid(x, y);

  /** O primeiro chão na vertical de `x`, entre `from` e `to`; `flat` deixa as rampas de fora. */
  private under(x: number, from: number, to: number, drop: boolean, flat: boolean): number | null {
    const c = Math.floor(x / T);
    for (let r = Math.floor((from - EPS) / T); r * T <= to; r++) {
      const tile = this.at(c, r);
      if (tile === AIR || (tile === LEDGE && drop) || (flat && tile > LEDGE)) continue;
      const top = (r + 1) * T - height(tile, x - c * T);
      if (top < from - EPS || top > to + EPS) continue;
      // Enterrado: há rocha logo acima, então não é onde se pisa.
      if (tile !== LEDGE && top <= r * T + EPS && this.at(c, r - 1) === ROCK) continue;
      return top;
    }
    return null;
  }

  floor(x: number, half: number, from: number, to: number, drop = false): number | null {
    // Quem manda é o meio do corpo; os lados só o seguram na beira de um buraco.
    const middle = this.under(x, from, to, drop, false);
    if (middle !== null) return middle;
    const left = this.under(x - half, from, to, drop, true);
    const right = this.under(x + half, from, to, drop, true);
    return left === null ? right : right === null ? left : Math.min(left, right);
  }

  thin(x: number, half: number, y: number): boolean {
    return this.floor(x, half, y - 1, y + 1) !== null && this.floor(x, half, y - 1, y + 1, true) === null;
  }

  ceiling(x: number, half: number, from: number, to: number): number | null {
    let low: number | null = null;
    for (const at of [x - half, x, x + half]) {
      const c = Math.floor(at / T);
      for (let r = Math.floor((from - EPS) / T); (r + 1) * T >= to; r--) {
        const tile = this.at(c, r);
        if (tile === AIR || tile === LEDGE) continue;
        const bottom = (r + 1) * T;
        if (bottom <= from + EPS && (low === null || bottom > low)) low = bottom;
        break;
      }
    }
    return low;
  }

  slide(x: number, to: number, half: number, y: number, tall: number, step: number): number {
    if (to === x) return to;
    const right = to > x;
    const first = Math.floor((right ? x + half - EPS : x - half + EPS) / T);
    const last = Math.floor((right ? to + half - EPS : to - half + EPS) / T);
    const top = Math.floor((y - tall + EPS) / T);
    const bottom = Math.floor((y - EPS) / T);
    for (let c = right ? first + 1 : first - 1; right ? c <= last : c >= last; c += right ? 1 : -1) {
      for (let r = top; r <= bottom; r++) {
        const tile = this.at(c, r);
        if (tile === AIR || tile === LEDGE) continue;
        const lip = (r + 1) * T - LIPS[tile]![right ? 0 : 1]!;
        if (y - lip > step + EPS) return right ? c * T - half : (c + 1) * T + half;
      }
    }
    return to;
  }

  wall(x: number, half: number, y: number, tall: number, side: 1 | -1): boolean {
    const c = Math.floor((x + side * (half + 0.6)) / T);
    return this.at(c, Math.floor((y - 5) / T)) === ROCK && this.at(c, Math.floor((y - tall + 5) / T)) === ROCK;
  }

  vine(x: number, y: number, tall: number, reach = 8): Vine | null {
    let best: Vine | null = null;
    let near = reach;
    for (const v of this.vines) {
      const d = Math.abs(v.x - x);
      if (d < near && y - tall * 0.6 < v.y1 && y > v.y0 + 2) [best, near] = [v, d];
    }
    return best;
  }
}

/** Altura do chão dentro do tijolo, a `dx` pixels da beira esquerda. */
export function height(tile: number, dx: number): number {
  const [a, b] = LIPS[tile]!;
  return a === b ? a : a + ((b - a) * Math.min(T, Math.max(0, dx))) / T;
}

/** Um chão reto em y = 0 entre duas paredes sem fim: o lugar mais simples que existe. */
export function flat(minX: number, maxX: number): Land {
  return {
    floor: (_x, _half, from, to) => (from <= 0 && to >= 0 ? 0 : null),
    ceiling: () => null,
    slide: (_x, to, half) => Math.min(Math.max(minX + half, maxX - half), Math.max(minX + half, to)),
    wall: (x, half, _y, _tall, side) => (side < 0 ? x - half <= minX + EPS : x + half >= maxX - EPS),
    thin: () => false,
    vine: () => null,
    water: () => null,
    solid: (x, y) => y >= 0 || x < minX || x > maxX,
  };
}
