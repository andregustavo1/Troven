/** Fogo azul, do mais frio ao mais quente: o das garras do urso. */
export const FLAME = ['#1b2f9e', '#2368ec', '#45b8ff', '#b5f1ff', '#ffffff'];

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Acaso fixo de cada ponto, guardado numa tabela porque é consultado milhares de vezes por quadro. */
const CHANCE = Float32Array.from({ length: 256 * 256 }, (_, i) => {
  const n = Math.sin(((i >> 8) - 128) * 127.1 + ((i & 255) - 128) * 311.7) * 43758.5;
  return n - Math.floor(n);
});
export const hash = (x: number, y: number) => CHANCE[(((x + 128) & 255) << 8) | ((y + 128) & 255)]!;

/** Ruído suave que se repete na vertical, para as labaredas fecharem o ciclo. */
export function noise(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const at = (a: number, b: number) => hash(a, ((b % 16) + 16) % 16);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const u = ease(x - i);
  return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), ease(y - j));
}
