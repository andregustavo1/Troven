import { hauntsOf } from '../life/stage';
import { KINDS, SPECIES } from '../life/species';
import { AIR, LEDGE, ROCK, T } from '../terrain';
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
let last: { id: string; site: ReturnType<typeof build> } | null = null;
const built = (id: string) => (last?.id === id ? last : (last = { id, site: build(id) })).site;
const b36 = (v: number) => Math.round(v).toString(36);

/** Uma linha por sala: os lugares e, por jeito de corpo, quais deles se ligam entre si, em bits; depois, as frutas. */
export function survey(id: string): string {
  const site = built(id);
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
      const got = legs.stand ? nav.loop({ x: e.x, y: e.y }, legs) : nav.reach({ x: e.x, y: e.y }, legs);
      const near = (x: number, y: number) => {
        const [c, r] = [Math.floor(x / T), Math.floor(y / T)];
        for (let j = Math.max(0, r - 2); j <= Math.min(land.rows - 1, r + 2); j++) for (let i = Math.max(0, c - 2); i <= Math.min(land.cols - 1, c + 2); i++) if (got[j * land.cols + i]) return true;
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
/** A sala em miniatura, para o mapa: um ponto a cada quatro ladrilhos de largura e dois de altura (`a` ar livre, `b` rocha, `c` patamar, `d` fundo de caverna), e quantos seguidos. */
export function mini(id: string): string {
  const { land, back } = built(id);
  let out = '';
  let [kind, run] = ['', 0];
  const flush = () => { if (run) out += kind + (run > 1 ? run : ''); };
  for (let r = 0; r < land.rows; r += 2) for (let c = 0; c < land.cols; c += 4) {
    let [rock, ledge, inside] = [0, 0, 0];
    for (let y = r; y < r + 2; y++) for (let x = c; x < c + 4; x++) {
      const t = land.at(x, y);
      if (t === ROCK || (t !== AIR && t !== LEDGE)) rock++;
      else if (t === LEDGE) ledge++;
      if (back[y * land.cols + x]) inside++;
    }
    const k = rock >= 4 ? 'b' : ledge >= 3 ? 'c' : inside >= 4 ? 'd' : 'a';
    if (k === kind) run++;
    else { flush(); [kind, run] = [k, 1]; }
  }
  flush();
  return out;
}
export const writeMinis = (rows: ReadonlyMap<string, string>) => `/** As salas em miniatura, para o mapa. Feito por \`LUGARES=1 npm test -- places\`, a partir do terreno de verdade. Não editar à mão. */\nexport const MINIS: Readonly<Record<string, string>> = {\n${ROOMS.map((r) => `  ${r.id}: '${rows.get(r.id)!}',`).join('\n')}\n};\n`;

export function write(rows: ReadonlyMap<string, string>): string {
  const lines = ROOMS.map((r) => `  ${r.id}: '${rows.get(r.id)!}',`).join('\n');
  return `/** Feito por \`LUGARES=1 npm test -- places\`, a partir do terreno de verdade. Não editar à mão. */\nexport const BODIES: readonly string[] = [\n${LEGS.map(([k]) => `  '${k}',`).join('\n')}\n];\nexport const PLACES: Readonly<Record<string, string>> = {\n${lines}\n};\n`;
}
