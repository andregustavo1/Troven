/** Lanças, cabos e pontas que `templo.py` põe em cena: `node pecas.ts saida.json`. */
import { MATERIALS, spearPixels } from '../src/materials.ts'; import { writeFileSync } from 'node:fs';
const N = 12, UP = -Math.PI / 2, out: Record<string, unknown> = {};
for (const m of MATERIALS) {
  const time = (i: number) => (i * 2) / N;
  const film = (angle: number) => Array.from({ length: N }, (_, i) => spearPixels(m, m, angle, time(i)));
  const upright = film(UP);
  // Em pé, a ponta fica acima deste ponto, e o cabo, abaixo.
  const cut = 17 - m.head.from;
  out[m.key] = { density: m.density, flat: film(0), hand: film(Number(process.argv[3])),
    shaft: upright.map((f) => f.filter(([x, y]) => y >= cut && Math.abs(x + 0.5) < 3)), head: upright.map((f) => f.filter(([, y]) => y < cut + 2)) };
}
writeFileSync(process.argv[2]!, JSON.stringify(out));
