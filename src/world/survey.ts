import { hauntsOf } from '../life/stage';
import { KINDS, SPECIES } from '../life/species';
import { T } from '../terrain';
import { ROOMS } from './atlas';
import { build } from './build';
import { FRUIT_KEYS } from './fruits';
import { orchard } from './orchard';
import { FRUITY, LETTERS, STEMS, legsKey, stand, tooHigh } from './spots';

/**
 * O levantamento de cada sala: os lugares e os pés de fruta que ela tem, e a quais deles cada jeito de corpo chega,
 * medidos no terreno de verdade. Não vai para o jogo: `tests/places.test.ts` escreve o resultado em `places.ts` e confere
 * se continua valendo.
 */
export const LEGS = [...new Map(KINDS.map((k) => [legsKey(SPECIES[k].legs), SPECIES[k].legs]))].sort((a, b) => (a[0] < b[0] ? -1 : 1));
const b36 = (v: number) => Math.round(v).toString(36);

/** Uma linha por sala: os lugares e, por jeito de corpo, quais deles se ligam entre si, em bits; depois, as frutas. */
export function survey(id: string): string {
  const site = build(id);
  const { land, nav } = site;
  const haunts = hauntsOf(site, []);
  const fruits = orchard(site);
  const places = haunts.map((h) => `${LETTERS[h.kind]}${h.roofed ? (h.wet ? '3' : '2') : h.wet ? '1' : '0'}${b36(h.x)}.${b36(h.y)}.${b36(h.wide)}${h.to ? `>${h.to}` : ''}`).join(' ');
  const who = fruits.map(() => LEGS.map(() => false));
  const ways = LEGS.map(([, legs], row) => {
    const usable = haunts.map((h) => (h.kind === 'burrow' || h.kind === 'hollow' ? legs.tall <= 4 && !legs.wide : h.kind === 'roof' ? legs.walls || legs.fly : h.kind === 'deep' ? legs.swim === 'dive' || legs.swim === 'only' : h.kind === 'water' ? legs.swim !== 'no' : h.to ? true : legs.swim !== 'only'));
    let best: boolean[] = [];
    let top = 0;
    let inside = 0;
    let fruity: boolean[] = [];
    const done = new Set<number>();
    haunts.forEach((e, k) => {
      // Uma saída apertada, que só chega a ela mesma, não conta: a sala de verdade está do outro lado.
      if (!usable[k] || done.has(k) || (!e.to && inside > 2)) return;
      const cost = nav.spread({ x: e.x, y: e.y }, legs);
      const near = (x: number, y: number) => {
        const [c, r] = [Math.floor(x / T), Math.floor(y / T)];
        for (let j = Math.max(0, r - 2); j <= Math.min(land.rows - 1, r + 2); j++) for (let i = Math.max(0, c - 2); i <= Math.min(land.cols - 1, c + 2); i++) if (Number.isFinite(cost[j * land.cols + i]!)) return true;
        return false;
      };
      const reach = haunts.map((h, j) => usable[j]! && near(h.x, h.y));
      reach.forEach((v, j) => v && done.add(j));
      const spots = reach.filter((v, j) => v && !haunts[j]!.to).length;
      const n = spots + reach.filter((v, j) => v && haunts[j]!.to).length * 4;
      if (!reach[k] || (n <= top && !(spots > 2 && inside < 3))) return;
      [best, top, inside] = [reach, n, spots];
      fruity = fruits.map((f) => { const at = stand(f, legs); return !tooHigh(f, legs) && (f.from !== 'deep' || legs.swim === 'dive' || legs.swim === 'only') && near(at.x, at.y); });
    });
    fruity.forEach((v, i) => { who[i]![row] = v; });
    return pack(best, haunts.length);
  });
  // Muitos corpos chegam aos mesmos lugares: guarda cada conjunto uma vez.
  const sets = [...new Set(ways)];
  const trees = fruits.map((f, i) => {
    const letter = FRUITY[FRUIT_KEYS.indexOf(f.kind)]!;
    return `${f.lead ? letter.toUpperCase() : letter}${STEMS.indexOf(f.from)}${b36(f.x)}.${b36(f.y)}.${b36(f.stem)}.${b36(f.low)}.${pack(who[i]!, LEGS.length)}`;
  }).join(' ');
  return `${places}|${sets.join(' ')}|${ways.map((w) => sets.indexOf(w).toString(36)).join('')}|${trees}`;
}
/** Bits em base 16, de quatro em quatro. */
function pack(set: readonly boolean[], n: number): string {
  let out = '';
  for (let i = 0; i < n; i += 4) out += ((set[i] ? 1 : 0) | (set[i + 1] ? 2 : 0) | (set[i + 2] ? 4 : 0) | (set[i + 3] ? 8 : 0)).toString(16);
  return out;
}

/** O arquivo inteiro. */
export function write(rows: ReadonlyMap<string, string>): string {
  const lines = ROOMS.map((r) => `  ${r.id}: '${rows.get(r.id)!}',`).join('\n');
  return `/** Feito por \`LUGARES=1 npx vitest run tests/places.test.ts\`, a partir do terreno de verdade. Não editar à mão. */\nexport const BODIES: readonly string[] = [\n${LEGS.map(([k]) => `  '${k}',`).join('\n')}\n];\nexport const PLACES: Readonly<Record<string, string>> = {\n${lines}\n};\n`;
}
