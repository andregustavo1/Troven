import type { Plot } from '../penguin';

/** Fogo vivo, do conceito aprovado (`plano/templo.py`): labaredas em camadas e o que cada material solta ao queimar. */
const { abs, cos, floor, max, min, round, sin, PI } = Math;

export type Ramp = readonly [string, string, string, string];
type Mote = 'leaf' | 'ember' | 'bubble' | 'flake' | 'glint' | 'spark' | 'orbit';

/** `y` é a base; as cores vão de fora para dentro. `wild` é o quanto ela se debate. */
export function flame(plot: Plot, x: number, y: number, h: number, w: number, time: number, ramp: Ramp, { seed = 0, thin = 0.23, wild = 1 } = {}) {
  const t = time * 5.2;
  for (const [k, color] of ramp.entries()) {
    const z = 1 - k * thin;
    const [hh, ww] = [h * z, w * z];
    for (let j = 0; j < floor(hh); j++) {
      const u = j / hh;
      const half = ww * (1 - u) ** 0.75 * (0.72 + 0.5 * sin((min(1, u * 2.4) * PI) / 1.55)) * (1 + 0.16 * wild * sin(u * 9 - t * 2 + seed));
      if (half < 0.4) continue;
      const off = sin(u * 5 - t + seed) * u * w * 0.34 * wild + sin(u * 11 - 2 * t + k) * u * 1.6 * wild;
      const from = round(x + off - half);
      for (let i = 0; i < max(1, round(half * 2)); i++) plot(from + i, y - j, color);
    }
  }
}

const burn = (colors: string, mote: Mote) => ({ ramp: colors.split(' ') as unknown as Ramp, mote });
/** Como queima cada material: as cores e o que ele solta. */
export const BURN: Readonly<Record<string, { ramp: Ramp; mote: Mote }>> = {
  bambu: burn('#4d8a3a #8cc152 #dceba0 #fffbe0', 'leaf'), fenix: burn('#b8321f #f8a72c #ffe489 #ffffff', 'ember'), espinha: burn('#5f7f98 #a9c4cf #ece7d6 #ffffff', 'bubble'),
  gelo: burn('#3f74a6 #6fb4dc #c6eef8 #ffffff', 'flake'), osso: burn('#b8303a #d8c9a8 #f0e6cc #fffdf2', 'ember'), chifre: burn('#8f5a30 #c98a24 #ffe07a #fff6d8', 'ember'),
  madeira: burn('#d8401c #ff8420 #ffc23c #fff0a8', 'ember'), espeto: burn('#d8401c #ff8420 #ffc23c #fff0a8', 'ember'), ametista: burn('#5f3591 #8d57c4 #d9b3f5 #ffffff', 'glint'),
  coral: burn('#b03a48 #f5907c #ffd0bc #5fe0c8', 'bubble'), concha: burn('#c2718f #f3b6c6 #a8d8d0 #ffffff', 'bubble'), pedra: burn('#6e6a76 #aaa6ab #5fd6cc #d8fff6', 'spark'),
  pyro: burn('#8a1e10 #d43c14 #ff7a1c #ffe27a', 'spark'), obsidiana: burn('#37304e #6a4fa8 #b6a2ea #ffffff', 'glint'), diamante: burn('#86b8cc #d8f4ff #ffd9f0 #ffffff', 'glint'),
  ferro: burn('#6a7488 #ff7a1c #ffd08a #ffffff', 'spark'), ouro: burn('#a8701c #f7cf4e #fff3b0 #ffffff', 'glint'), rei: burn('#a8701c #f7cf4e #fff3b0 #ffffff', 'glint'), meteorito: burn('#4e485c #1f7f68 #3fd6a0 #c8ffe4', 'orbit'),
};

const CROSS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** O que a chama solta, e como anda: a segunda pista de quem está queimando. */
export function motes(plot: Plot, x: number, y: number, h: number, w: number, time: number, of: string, n = 7, seed = 0) {
  const { ramp: c, mote } = BURN[of] ?? BURN.madeira!;
  for (let i = 0; i < n; i++) {
    const u = (time / 1.9 + i / n + 0.07 * seed) % 1;
    const a = i * 2.4 + seed;
    if (mote === 'ember') plot(x + sin(a + u * 4) * w * 0.9, y - h * 0.5 - u * h * 0.8, u < 0.6 ? c[1] : c[0]);
    else if (mote === 'leaf') {
      const [px, py, q] = [x + sin(a + u * 5) * (w + 6), y - h * 0.3 - u * h, floor(u * 8 + i) % 2];
      plot(px, py, c[1]); plot(px + 1, py - q, c[2]); plot(px - 1, py + q, c[0]);
    } else if (mote === 'flake') {
      const [px, py] = [x + sin(a * 1.7 + u * 3) * (w + 9), y - h * 1.15 + u * h * 1.1];
      plot(px, py, '#ffffff');
      if (i % 3 === 0) for (const [p, q] of CROSS) plot(px + p, py + q, c[2]);
    } else if (mote === 'bubble') {
      const [px, py] = [x + sin(a + u * 3) * (w + 3), y - h * 0.35 - u * h * 0.9];
      if (u < 0.86) for (const [p, q] of CROSS) plot(px + p, py + q, c[2]);
      else for (const [p, q] of [[2, 2], [-2, 2], [2, -2], [-2, -2]] as const) plot(px + p, py + q, c[3]);
    } else if (mote === 'glint') {
      const [px, py, v] = [x + sin(a * 1.9) * (w + 6), y - h * 0.25 - (i / n) * h * 0.95, abs(u - 0.5) * 2];
      if (v > 0.45) plot(px, py, c[2]);
      if (v > 0.75) for (const [p, q] of CROSS) plot(px + p, py + q, v < 0.9 ? c[2] : '#ffffff');
    } else if (mote === 'spark') {
      const q = (i % 2 ? -1 : 1) * (0.5 + ((i * 7) % 5) / 5);
      const [px, py] = [x + q * u * (w + 13), y - h * 0.45 - sin(min(1, u * 1.25) * PI * 0.8) * h * 0.62 + u * u * 8];
      plot(px, py, u < 0.5 ? c[3] : c[2]); plot(px - q * 1.2, py + 1, c[1]);
    } else {
      const b = (time / 1.9 + i / n) * 2 * PI;
      const [px, py] = [x + cos(b) * (w + 7), y - h * 0.5 + sin(b) * h * 0.16 + ((i % 3) - 1) * 3];
      if (sin(b) < -0.55 && abs(cos(b)) < 0.7) continue;
      for (let k = 0; k < 4; k++) plot(px + (k & 1), py + (k >> 1), '#7d768c');
      plot(px, py, i % 2 ? c[3] : c[2]);
    }
  }
}
