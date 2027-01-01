import { hash } from './noise';

/**
 * Peças fundidas, de pelo e pena, com que o lobo, o urso e o Skraev são desenhados. `u` cresce para a frente do bicho e `v` para cima;
 * a origem fica no chão, entre os pés.
 */
export type Cap = readonly [x: number, y: number, r: number, x1?: number, y1?: number, r1?: number];
/**
 * Uma camada do desenho: cada casa e a sua cor, na ordem em que foram pintadas. Um bicho grande é refeito muitas vezes por
 * segundo, com dezenas de camadas: por isso elas são reaproveitadas, e nenhuma é criada de novo a cada quadro.
 */
export class Cells {
  /** De cada casa, o lugar dela na lista mais um; zero é vazia. */
  private readonly slots = new Uint16Array(1 << 20);
  readonly at: number[] = [];
  readonly colors: string[] = [];
  has(k: number) { return this.slots[k]! > 0; }
  get(k: number): string | undefined { const i = this.slots[k]!; return i ? this.colors[i - 1] : undefined; }
  set(k: number, color: string) {
    const i = this.slots[k]!;
    if (i) this.colors[i - 1] = color;
    else { this.at.push(k); this.colors.push(color); this.slots[k] = this.at.length; }
  }
  *[Symbol.iterator](): Generator<readonly [number, string]> { for (let i = 0; i < this.at.length; i++) yield [this.at[i]!, this.colors[i]!]; }
  clear() {
    for (const k of this.at) this.slots[k] = 0;
    this.at.length = this.colors.length = 0;
  }
}
const spare: Cells[] = [], busy = new Set<Cells>();
/** Uma camada em branco. Vale até ser juntada às outras (`stack`) ou até o desenho terminar. */
export function sheet(): Cells {
  const s = spare.pop() ?? new Cells();
  busy.add(s);
  return s;
}
function free(s: Cells) {
  if (!busy.delete(s)) return;
  s.clear();
  spare.push(s);
}
/** O desenho pronto. */
export interface Picture { readonly at: readonly number[]; readonly colors: readonly string[] }

export const key = (u: number, v: number) => (u + 512) * 1024 + v;
export const uOf = (k: number) => Math.floor(k / 1024) - 512;
export const vOf = (k: number) => k % 1024;

/** O tamanho em que se desenha agora: as formas encolhem, mas o pixel e o contorno continuam do mesmo tamanho. */
let unit = 1;
export function sized(size: number, draw: () => Cells): Picture {
  unit = size;
  try {
    const { at, colors } = draw();
    return { at: at.slice(), colors: colors.slice() };
  } finally {
    unit = 1;
    for (const s of busy) free(s);
  }
}
/** A casa de um ponto do desenho, no tamanho de agora. */
export const spot = (u: number, v: number) => key(Math.round(u * unit), Math.round(v * unit));

export function put(cells: Cells, u: number, v: number, color: string) {
  const row = Math.round(v * unit);
  if (row >= 0) cells.set(key(Math.round(u * unit), row), color);
}

/** Cápsulas fundidas numa peça só, com luz de cima e da frente e pelo irregular na borda. */
export function part(cells: Cells, shapes: readonly Cap[], tones: readonly string[], tuft = 1, edge = true) {
  // Números soltos, sete por cápsula: este é o laço mais quente do desenho.
  const count = shapes.length;
  const caps = new Float64Array(count * 7);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let c = 0; c < count; c++) {
    const q = shapes[c]!;
    const x = q[0] * unit, y = q[1] * unit, r = q[2] * unit, X = (q[3] ?? q[0]) * unit, Y = (q[4] ?? q[1]) * unit, R = (q[5] ?? q[2]) * unit;
    u0 = Math.min(u0, x - r, X - R);
    u1 = Math.max(u1, x + r, X + R);
    v0 = Math.min(v0, y - r, Y - R);
    v1 = Math.max(v1, y + r, Y + R);
    const dx = X - x, dy = Y - y;
    caps.set([x, y, r, R - r, dx, dy, dx * dx + dy * dy], c * 7);
  }
  u0 = Math.floor(u0) - 3;
  v0 = Math.max(-1, Math.floor(v0) - 3);
  const w = Math.ceil(u1) + 4 - u0;
  const h = Math.ceil(v1) + 4 - v0;
  if (h <= 0) return;
  const inside = new Uint8Array(w * h);
  const light = new Float32Array(w * h);
  /** De cada cápsula, a distância do ponto até ela e a direção. */
  const spots = new Float64Array(count * 3);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const u = u0 + i;
      const v = v0 + j;
      let sum = 0, nx = 0, ny = 0, near = Infinity, n = 0;
      for (let c = 0; c < caps.length; c += 7) {
        const du = u - caps[c]!, dv = v - caps[c + 1]!, dx = caps[c + 4]!, dy = caps[c + 5]!, long = caps[c + 6]!;
        const t = long ? Math.max(0, Math.min(1, (du * dx + dv * dy) / long)) : 0;
        const cu = du - dx * t;
        const cv = dv - dy * t;
        const cr = caps[c + 2]! + caps[c + 3]! * t;
        const d = Math.sqrt(cu * cu + cv * cv) - cr;
        if (d < near) near = d;
        spots[n++] = d;
        spots[n++] = cu / cr;
        spots[n++] = cv / cr;
      }
      // Longe de todas não há o que fundir.
      if (near > 3) continue;
      for (let m = 0; m < n; m += 3) {
        const k = Math.exp(-spots[m]! * 0.7);
        sum += k;
        nx += k * spots[m + 1]!;
        ny += k * spots[m + 2]!;
      }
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

/** As casas vizinhas: frente, trás, cima e baixo. */
const AROUND = [1024, -1024, 1, -1] as const;

/** Junta uma camada com contorno, e a gasta; `soft` é o contorno mais claro de onde ela passa sobre o próprio corpo. */
export function stack(out: Cells, cells: Cells, outline: string, soft: string | null) {
  const { at, colors } = cells;
  for (let i = 0; i < at.length; i++) {
    const k = at[i]!;
    for (let s = 0; s < 4; s++) {
      if (s === 3 && vOf(k) === 0) continue;
      const beside = k + AROUND[s]!;
      if (cells.has(beside)) continue;
      const under = out.get(beside);
      out.set(beside, soft && under !== undefined && under !== outline ? soft : outline);
    }
  }
  for (let i = 0; i < at.length; i++) out.set(at[i]!, colors[i]!);
  free(cells);
}
