import { hash } from './flame';

/**
 * Peças com que os chefes são desenhados. `u` cresce para a frente do bicho e `v` para cima;
 * a origem fica no chão, entre os pés.
 */
export type Cap = readonly [x: number, y: number, r: number, x1?: number, y1?: number, r1?: number];
export type Cells = Map<number, string>;

export const key = (u: number, v: number) => (u + 512) * 1024 + v;
export const uOf = (k: number) => Math.floor(k / 1024) - 512;
export const vOf = (k: number) => k % 1024;

export function put(cells: Cells, u: number, v: number, color: string) {
  const row = Math.round(v);
  if (row >= 0) cells.set(key(Math.round(u), row), color);
}

/** Cápsulas fundidas numa peça só, com luz de cima e da frente e pelo irregular na borda. */
export function part(cells: Cells, caps: readonly Cap[], tones: readonly string[], tuft = 1, edge = true) {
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
  /** De cada cápsula, a distância do ponto até ela e a direção. */
  const spots = new Float64Array(caps.length * 3);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const u = u0 + i;
      const v = v0 + j;
      let sum = 0, nx = 0, ny = 0, near = Infinity, n = 0;
      for (const [x, y, r, X = x, Y = y, R = r] of caps) {
        const dx = X - x;
        const dy = Y - y;
        const long = dx * dx + dy * dy;
        const t = long ? Math.max(0, Math.min(1, ((u - x) * dx + (v - y) * dy) / long)) : 0;
        const cu = u - x - dx * t;
        const cv = v - y - dy * t;
        const cr = r + (R - r) * t;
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

const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Junta uma camada com contorno; `soft` é o contorno mais claro de onde ela passa sobre o próprio corpo. */
export function stack(out: Cells, cells: Cells, outline: string, soft: string | null) {
  for (const k of cells.keys()) {
    for (const [a, b] of AROUND) {
      if (vOf(k) + b < 0) continue;
      const beside = key(uOf(k) + a, vOf(k) + b);
      if (cells.has(beside)) continue;
      const under = out.get(beside);
      out.set(beside, soft && under !== undefined && under !== outline ? soft : outline);
    }
  }
  for (const [k, color] of cells) out.set(k, color);
}
