import { prism } from './ice';
import type { Plot } from './penguin';
import { CHILL } from './snowman';

/** Um cristal no corpo: onde, em frações da largura (para a frente) e da altura, para onde aponta e o tamanho. */
type Shard = readonly [u: number, v: number, a: number, long: number];

/** Em alturas, ângulos e tamanhos variados, para não parecerem enfeite. */
const FOE: readonly Shard[] = [
  [-0.3, 0.86, -2.1, 9], [0.02, 0.95, -1.4, 6], [0.3, 0.72, -0.7, 7], [-0.42, 0.55, -2.7, 7], [-0.1, 0.62, -1.9, 10],
  [-0.05, 0.6, -1.1, 6], [0.18, 0.42, -0.4, 8], [-0.28, 0.3, -2.4, 6], [0.36, 0.25, -0.9, 5], [0.05, 0.16, -1.7, 7],
];

/** Quanto os cristais já cresceram: brotam depressa e encolhem quando o frio passa. */
const grown = (left: number) => Math.max(0, Math.min(1, (CHILL.time - left) / 0.2, left / 0.35));

/** Desenha quem está lento pelo frio e, por cima, os cristais presos ao corpo dele. */
export function drawRimed(plot: Plot, groundY: number, foe: { x: number; facing: 1 | -1; chill: number; box: { x0: number; x1: number; y0: number; y1: number } }, body: (plot: Plot) => void) {
  const cells = new Set<number>();
  const key = (x: number, y: number) => (x + 512) * 4096 + y + 1024;
  body((x, y, color) => {
    cells.add(key(x, y));
    plot(x, y, color);
  });
  const { x0, x1, y0, y1 } = foe.box;
  const [wide, tall] = [x1 - x0, y1 - y0];
  const size = Math.max(0.55, Math.min(1.25, tall / 44));
  FOE.forEach(([u, v, a, long], i) => {
    // Corpo pequeno, menos cristais.
    if (tall < 36 && i % 2) return;
    const x = Math.round((x0 + x1) / 2 + u * wide * foe.facing);
    let y = Math.round(groundY + y1 - v * tall);
    // Sem corpo ali, o cristal desce até encontrá-lo.
    for (let n = 0; n < 16 && !cells.has(key(x, y)); n++) y++;
    if (!cells.has(key(x, y))) return;
    spike(plot, groundY, x, y + 1, foe.facing > 0 ? a : -Math.PI - a, long * size, foe.chill);
  });
}

/** No corpo do pinguim, em coordenadas dele: x para a frente, y para baixo, 0 no chão. */
const PENGUIN: readonly Shard[] = [[-6, -18, -2.5, 5.5], [-2, -25, -1.8, 4.5], [-7, -9, -2.8, 6], [4, -11, -0.6, 4.5], [-2, -5, -1.9, 4]];

/** Os cristais no pinguim, que giram e se abaixam com ele. */
export function drawPenguinRime(plot: Plot, groundY: number, chill: number, low: boolean, at: (x: number, y: number) => { x: number; y: number; spin: number }, facing: 1 | -1) {
  for (const [x, y, a, long] of PENGUIN) {
    const spot = at(x, low ? y * 0.6 : y);
    spike(plot, groundY, spot.x, spot.y, (facing > 0 ? a : -Math.PI - a) + spot.spin, long, chill);
  }
}

function spike(plot: Plot, groundY: number, x: number, y: number, a: number, long: number, chill: number) {
  prism((px, py, color) => py < groundY && plot(px, py, color), { x, y, a, long, half: 1.2 + long * 0.12, late: 0 }, grown(chill));
}
