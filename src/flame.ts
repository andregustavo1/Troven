import type { Plot } from './penguin';

/** Fogo azul, do mais frio ao mais quente: o das garras do urso e o da lança da rosa gélida. */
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

/**
 * Labareda pequena em volta da lâmina de uma lança centrada em (cx, cy). `strength` é 1 com a força cheia,
 * e (rx, ry) é a direção para onde o fogo sobe: para cima parada, para trás no ar.
 */
export function drawFlame(plot: Plot, cx: number, cy: number, angle: number, time: number, strength: number, rx = 0, ry = -1) {
  const size = 1.6 + strength * 1.5;
  const points: [number, number][] = [];
  for (let d = 4; d <= 8.5; d += 1.5) points.push([cx + Math.cos(angle) * d, cy + Math.sin(angle) * d]);
  const reach = Math.ceil(size * 2.8) + 9;
  for (let y = Math.floor(cy) - reach; y <= cy + reach; y++) {
    for (let x = Math.floor(cx) - reach; x <= cx + reach; x++) {
      let heat = 0;
      for (const [px, py] of points) {
        const up = (x - px) * rx + (y - py) * ry;
        const rise = up > 0 ? up / 2.7 : -up * 1.1;
        if (rise > size) continue;
        const sway = up > 0 ? Math.sin(up * 0.6 - time * Math.PI * 4 + px * 0.3) * up * 0.14 : 0;
        const side = ((y - py) * rx - (x - px) * ry - sway) / 1.1;
        heat = Math.max(heat, 1 - Math.hypot(side, rise) / size);
      }
      if (heat <= 0) continue;
      const e = heat * 1.25 - noise(x / 2.1, -y / 2.8 - time * 16) * 0.72;
      if (e > 0.06) plot(x, y, FLAME[e > 0.75 ? 3 : e > 0.4 ? 2 : e > 0.16 ? 1 : 0]!);
    }
  }
  if (strength < 0.5) return;
  // Fagulhas que se soltam.
  for (let i = 0; i < 3; i++) {
    const t = (time * 1.4 + hash(i, 3)) % 1;
    const [px, py] = points[(i * 2) % points.length]!;
    const far = 4 + t * 11;
    const sway = Math.sin(t * 6 + i) * 2;
    plot(Math.round(px + rx * far - ry * sway), Math.round(py + ry * far + rx * sway), FLAME[t < 0.4 ? 3 : t < 0.75 ? 2 : 1]!);
  }
}
