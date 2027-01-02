import { chance, noise } from '../world/random';
import type { Grain } from './themes';

/** Texturas de rocha, feitas uma vez e repetidas sem emenda: cada ponto é o relevo ali, de 0 (fenda) a 255 (aresta na luz). */
export const TILE = 192;
const MADE = new Map<string, Uint8Array>();

const wrap = (v: number, n: number) => ((v % n) + n) % n;
const clamp = (v: number) => Math.max(0, Math.min(255, v));

export function grain(kind: Grain): Uint8Array {
  let out = MADE.get(kind);
  if (!out) MADE.set(kind, (out = make(kind)));
  return out;
}

/** Ruído que se repete a cada `TILE`. */
function loop(x: number, y: number, size: number, seed: number) {
  const n = Math.round(TILE / size);
  const [u, v] = [(x / TILE) * n, (y / TILE) * n];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const s = (t: number) => t * t * (3 - 2 * t);
  const at = (a: number, b: number) => chance(wrap(a, n), wrap(b, n), seed);
  const [p, q] = [s(u - i), s(v - j)];
  return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q;
}

/** Pedras encaixadas: cada uma com o seu tom, luz no alto à esquerda e fenda em volta. */
function stones(cw: number, ch: number, seed: number, crack: number, relief: number, spread: number) {
  const [nx, ny] = [Math.round(TILE / cw), Math.round(TILE / ch)];
  const [w, h] = [TILE / nx, TILE / ny];
  const out = new Uint8Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const px = x + (loop(x, y, 12, seed + 5) - 0.5) * 7;
    const py = y + (loop(x, y, 12, seed + 6) - 0.5) * 7;
    const [i, j] = [Math.floor(px / w), Math.floor(py / h)];
    let [a, b] = [1e9, 1e9];
    let [dx, dy, id] = [0, 0, 0];
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
      const [ci, cj] = [i + p, j + q];
      const [ki, kj] = [wrap(ci, nx), wrap(cj, ny)];
      const ox = (ci + 0.2 + chance(ki, kj, seed) * 0.6 + (cj & 1 ? 0.25 : -0.25)) * w - px;
      const oy = (cj + 0.2 + chance(ki, kj, seed + 1) * 0.6) * h - py;
      const d = Math.hypot(ox / w, oy / h);
      if (d < a) [b, a, dx, dy, id] = [a, d, -ox / w, -oy / h, chance(ki, kj, seed + 2)];
      else if (d < b) b = d;
    }
    const edge = b - a;
    const lit = -(dx * 0.75 + dy * 1.1);
    let v = 120 + (id - 0.5) * spread + Math.max(-1, Math.min(1, lit * 1.7)) * relief + (chance(x, y, seed + 3) - 0.5) * 16;
    if (edge < crack) v = 22 + edge * 60;
    else if (edge < crack + 0.09) v += lit > 0 ? relief * 0.7 : -relief * 0.5;
    out[y * TILE + x] = clamp(v);
  }
  return out;
}

function make(kind: Grain): Uint8Array {
  const out = new Uint8Array(TILE * TILE);
  const each = (f: (x: number, y: number) => number) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) out[y * TILE + x] = clamp(f(x, y));
    return out;
  };
  if (kind === 'stone') return stones(17, 12, 11, 0.07, 46, 50);
  if (kind === 'ice') return stones(27, 19, 23, 0.045, 60, 70);
  if (kind === 'coral') {
    const base = stones(14, 12, 31, 0.05, 30, 40);
    // Furinhos por toda parte.
    return each((x, y) => {
      const cell = 6;
      const [i, j] = [Math.floor(x / cell), Math.floor(y / cell)];
      const [cx, cy] = [(i + 0.3 + chance(i, j, 41) * 0.4) * cell, (j + 0.3 + chance(i, j, 42) * 0.4) * cell];
      const r = chance(i, j, 43) * 2.4;
      const d = Math.hypot(x - cx, y - cy);
      return d < r ? 30 : d < r + 1 && y > cy ? base[y * TILE + x]! + 50 : base[y * TILE + x]!;
    });
  }
  if (kind === 'earth') {
    const pebbles = stones(9, 7, 53, 0.02, 40, 90);
    return each((x, y) => {
      const n = loop(x, y, 26, 61) * 0.55 + loop(x, y, 9, 62) * 0.45;
      const stone = loop(x, y, 16, 63) > 0.66;
      return stone ? pebbles[y * TILE + x]! + 26 : 66 + n * 90 + (chance(x, y, 64) - 0.5) * 34;
    });
  }
  if (kind === 'slab') {
    // Camadas deitadas, partidas aqui e ali.
    return each((x, y) => {
      const yy = y + loop(x, y, 48, 71) * 13 + loop(x, y, 12, 72) * 3;
      const h = 12;
      const row = Math.floor(yy / h);
      const v = yy - row * h;
      const id = chance(wrap(row, TILE / h), 3, 73);
      const w = 32;
      const u = wrap(x + Math.floor(id * 40), TILE);
      const block = Math.floor(u / w);
      const seam = Math.abs(u - block * w - chance(block, wrap(row, TILE / h), 74) * 14 - 6);
      if (v < 1 || (seam < 0.8 && chance(block, wrap(row, TILE / h), 75) < 0.7)) return 24;
      return 92 + id * 56 + (v < 2.6 ? 62 : v > h - 3 ? -34 : 0) + (seam < 1.8 ? 24 : 0) + (chance(x >> 1, y, 76) - 0.5) * 22;
    });
  }
  if (kind === 'brick') {
    const [bw, bh] = [24, 12];
    return each((x, y) => {
      const row = Math.floor(y / bh);
      const u = wrap(x + (row & 1 ? bw / 2 : 0) + Math.floor(chance(row, 1, 81) * 6), TILE);
      const col = Math.floor(u / bw);
      const [dx, dy] = [u - col * bw, y - row * bh];
      const id = chance(col, row, 82);
      if (dx < 1 || dy < 1) return 26;
      let v = 96 + id * 62 + (dy < 2 ? 52 : dy > bh - 3 ? -26 : 0) + (dx < 2 ? 20 : dx > bw - 3 ? -22 : 0) + (chance(x, y, 83) - 0.5) * 12;
      // Rachadura em um ou outro tijolo.
      if (id > 0.82 && Math.abs(dx - 8 - dy * 0.6 - Math.round(chance(row, dy, 84) * 2)) < 0.8) v = 44;
      return v;
    });
  }
  if (kind === 'column') {
    // Basalto: colunas em pé, quebradas em alturas diferentes.
    const w = 12;
    return each((x, y) => {
      const xx = wrap(x + (loop(0, y, 64, 91) - 0.5) * 4, TILE);
      const col = Math.floor(xx / w);
      const u = xx - col * w;
      const id = chance(col, 7, 92);
      const cut = wrap(y + Math.floor(id * 60), 48);
      if (u < 1 || cut < 1) return 20;
      return 84 + chance(col, Math.floor((y + Math.floor(id * 60)) / 48) % 4, 93) * 50 + (u < 3.4 ? 60 : u > w - 3 ? -34 : 0) + (cut < 3 ? 46 : 0) + (chance(x, y >> 1, 94) - 0.5) * 16;
    });
  }
  if (kind === 'bark') {
    // Casca: fibras em pé, com fendas compridas e nós.
    return each((x, y) => {
      const u = x + (loop(x, y, 48, 101) - 0.5) * 12;
      const line = loop(u * 3, y, 24, 102) * 0.6 + loop(u * 6, y, 48, 103) * 0.4;
      const knot = loop(x, y, 32, 104);
      return 40 + line * 170 + (line < 0.36 ? -44 : line > 0.62 ? 26 : 0) + (knot > 0.82 ? -40 : 0) + (chance(x, y >> 1, 105) - 0.5) * 18;
    });
  }
  if (kind === 'leaf') {
    // Folhagem: tufos redondos, com luz em cima e sombra embaixo.
    const [cw, ch] = [12, 8];
    return each((x, y) => {
      let [best, up, id] = [-9, 0, 0];
      const [i, j] = [Math.floor(x / cw), Math.floor(y / ch)];
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        const [a, b] = [wrap(i + p, TILE / cw), wrap(j + q, TILE / ch)];
        const [px, py] = [(i + p + 0.2 + chance(a, b, 111) * 0.6) * cw, (j + q + 0.2 + chance(a, b, 112) * 0.6) * ch];
        const d = 8 - Math.hypot(x - px, (y - py) * 1.3) + chance(a, b, 113) * 3;
        if (d > best) [best, up, id] = [d, (py - y) * 0.9 + (px - x) * 0.35, chance(a, b, 114)];
      }
      return best < 1.4 ? 24 : 112 + up * 17 + (id - 0.5) * 56 + (chance(x, y, 115) - 0.5) * 34;
    });
  }
  if (kind === 'comb') {
    // Favo: alvéolos de seis lados, de parede clara; uns cheios, uns tampados.
    const [w, h] = [12, TILE / 14];
    return each((x, y) => {
      let [a, b, id, dx, dy] = [1e9, 1e9, 0, 0, 0];
      const i = Math.floor(x / w);
      for (let p = -1; p <= 2; p++) for (let q = -1; q <= 2; q++) {
        const col = i + p;
        const row = Math.floor(y / h) + q;
        const [cx, cy] = [col * w, (row + (col & 1 ? 0.5 : 0)) * h];
        const [ex, ey] = [x - cx, y - cy];
        // Distância em seis lados.
        const d = Math.max(Math.abs(ey), Math.abs(ex) * 0.87 + Math.abs(ey) * 0.5);
        if (d < a) [b, a, id, dx, dy] = [a, d, chance(wrap(col, 16), wrap(row, 14), 121), ex, ey];
        else if (d < b) b = d;
      }
      const edge = b - a;
      if (edge < 1.3) return 208 + (chance(x, y, 122) - 0.5) * 30;
      if (edge < 2.6) return dy < 0 ? 40 : 150;
      if (id > 0.62) return 150 + (id - 0.62) * 90 - dy * 6 - dx * 3;
      return 58 + id * 60 - dy * 7 + (dx < -1 && dy > 1 ? 40 : 0);
    });
  }
  if (kind === 'salt') {
    // Crosta de sal: placas claras, de borda levantada.
    const plates = stones(21, 13, 131, 0.05, 20, 50);
    return each((x, y) => {
      const v = plates[y * TILE + x]!;
      return v < 40 ? 226 : v * 0.8 + 18 + (loop(x, y, 24, 132) - 0.5) * 60 + (chance(x, y, 133) > 0.965 ? 60 : 0);
    });
  }
  // Cristal: facetas grandes, chapadas, com um fio de luz na aresta.
  const cells = stones(24, 26, 97, 0.028, 14, 130);
  return each((x, y) => {
    const v = cells[y * TILE + x]!;
    return v + (wrap(x + y, 24) < 2 && noise(x / 9, y / 9, 98) > 0.55 ? 46 : 0);
  });
}
