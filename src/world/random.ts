/** Acaso com semente: a mesma semente dá sempre a mesma sequência, então o lugar é igual para todos. */
export type Dice = () => number;

export function dice(seed: number): Dice {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Acaso fixo de 0 a 1 para um ponto da grade. */
export function chance(x: number, y: number, seed = 0): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const ease = (t: number) => t * t * (3 - 2 * t);

/** Ruído suave numa linha. */
export function wave(x: number, seed: number): number {
  const i = Math.floor(x);
  const k = ease(x - i);
  return chance(i, 0, seed) * (1 - k) + chance(i + 1, 0, seed) * k;
}

/** Morros: três ondas somadas, de 0 a 1. */
export const hills = (x: number, seed: number) => wave(x, seed) * 0.6 + wave(x * 2.3, seed + 1) * 0.27 + wave(x * 5.1, seed + 2) * 0.13;

/** Ruído suave num plano. */
export function noise(x: number, y: number, seed = 0): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [ease(x - i), ease(y - j)];
  const top = chance(i, j, seed) * (1 - u) + chance(i + 1, j, seed) * u;
  const low = chance(i, j + 1, seed) * (1 - u) + chance(i + 1, j + 1, seed) * u;
  return top * (1 - v) + low * v;
}

export const pick = <V>(random: Dice, list: readonly V[]): V => list[Math.floor(random() * list.length)]!;
export const between = (random: Dice, lo: number, hi: number) => lo + random() * (hi - lo);
