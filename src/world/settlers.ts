import { born, type Being, type Origin } from '../life/being';
import { KINDS, SPECIES, has, hunts, isApex, type ApexKind, type Kind } from '../life/species';
import { ROOMS, plan, type RegionKey } from './atlas';
import { exitsOf, roomFor } from './spots';
import { between, type Dice } from './random';

/**
 * Quem vivia onde quando o mundo começou. Depois daqui ninguém mais é posto no mundo: os outros nascem dele. Cada região
 * sorteia, para cada espécie, um tanto entre um mínimo e um máximo; os de bando ficam juntos e os solitários, separados.
 */

const { floor, max, min, round } = Math;
const REGIONS = [...new Set(ROOMS.map((r) => r.region))];

/** Quantos cabem na região, somando todos: o que a terra sustenta. Quem não é dali também pode chegar, em menor número. */
export function limits(kind: Kind, region: RegionKey): readonly [least: number, most: number] {
  const { homes, group, brood } = SPECIES[kind];
  const n = homes[region] ?? 0;
  const [lo, hi] = group;
  if (!n) return [0, hi + 1];
  if (!brood) return [n, n];
  // Dos solitários, pelo menos um par, para poderem se encontrar.
  return hi === 1 ? [2, max(2, n) + 1] : [max(2, n * lo), max(3, n * hi)];
}
/** O que uma região aguenta antes de os ninhos deixarem de vingar. */
export const most = (kind: Kind, region: RegionKey) => round(limits(kind, region)[1] * 1.4) + 1;
/** E o mundo inteiro: há terra de sobra, mas não comida e canto para todas as regiões ficarem cheias ao mesmo tempo. */
export function whole(kind: Kind): number {
  const { homes, group } = SPECIES[kind];
  const lands = REGIONS.filter((r) => homes[r]);
  // Os pinguins não têm região de bicho: cabem uns poucos bandos no mundo.
  const all = lands.reduce((n, r) => n + limits(kind, r)[1], 0) * 1.1;
  return lands.length ? max(4, round(all * (hunts(kind) ? 0.46 : 0.64)) + 1) : round(group[1] * 3.4);
}
/** Com quantos o mundo começa: menos do que aguenta, para haver terra em branco. Encontro com bicho perigoso é acontecimento, não rotina. */
export const first = (kind: Kind) => max(3, round(whole(kind) * 0.75));

/** Quanto um lugar serve para esta espécie morar, de 0 a 1. */
export function suits(kind: Kind, id: string): number {
  const { legs } = SPECIES[kind];
  const spots = roomFor(legs, id);
  if (spots.length < 3 || (!exitsOf(legs, id).length && !has(kind, 'rooted'))) return 0;
  return min(1, spots.length / 12);
}

/** As salas dos pinguins: os bichos grandes não moram nelas. */
const FOLKS = new Set(['co1', 'vi1', 'vi2', 'ca1', 'ca2', 'ca3']);
/** Onde manda cada um dos nove, e onde está enterrado cada um dos cinco. */
export const THRONES: Record<ApexKind, string> = { alfa: 'ru4', coral: 're4', mato: 'bo5', cebola: 'pa4', fardo: 'ct4', colosso: 'cr2', caveira: 'os2', semrosto: 'ru3', fenix: 'vu4', espiral: 'pi3', ursorei: 'va5', skraev: 'pi4', leviata: 'ab6', verme: 'du5', torre: 'pl3', eclipse: 'pl5', nocego: 'mi6', zagaia: 'cp5' };

/** Quem procura sala para morar numa região: com espaço, sem outro igual que more só, e sem ninguém demais. O que for posto nela conta para o próximo. */
function lodging(random: Dice, here: Iterable<Being>, not: string) {
  const crowd = new Map<string, number>();
  const where = new Map<string, Kind[]>();
  const fangs = new Map<string, number>();
  const settle = ({ kind, room }: { kind: Kind; room: string }, mine = true) => {
    crowd.set(room, (crowd.get(room) ?? 0) + SPECIES[kind].mass ** 0.4);
    if (hunts(kind) || isApex(kind)) fangs.set(room, (fangs.get(room) ?? 0) + 1);
    if (mine) (where.get(room) ?? where.set(room, []).get(room)!).push(kind);
  };
  for (const b of here) settle(b, false);
  const home = (kind: Kind, region: RegionKey) => {
    const s = SPECIES[kind];
    let best: string | null = null;
    let top = 0.02;
    for (const { id, quiet } of ROOMS) {
      if (plan(id).region !== region || id === not || (FOLKS.has(id) && s.mass > 1.2)) continue;
      const alone = (where.get(id) ?? []).filter((k) => k === kind).length;
      const k = suits(kind, id) * (quiet ? 0.1 : 1) * (0.6 + random() * 0.8) / (1 + (crowd.get(id) ?? 0) * 0.32) / (1 + alone * (s.group[1] === 1 ? 6 : 1.5))
        / (1 + (hunts(kind) ? (fangs.get(id) ?? 0) * 2.5 : 0));
      if (k > top) [best, top] = [id, k];
    }
    return best;
  };
  return { home, settle };
}

/** Os primeiros habitantes. `next` dá os números. Num mundo de antes, `only` são as espécies que ele ainda não conhecia: chegam uma vez só, longe de `not`. */
export function settlers(random: Dice, next: () => number, only?: ReadonlySet<Kind>, here: Iterable<Being> = [], not = ''): Being[] {
  const out: Being[] = [];
  const { home, settle } = lodging(random, here, not);
  const add = (o: Omit<Origin, 'id' | 'seed'>) => {
    const b = born({ id: next(), seed: floor(random() * 2 ** 31), ...o });
    out.push(b);
    settle(b);
    return b;
  };

  for (const [kind, room] of Object.entries(THRONES) as [Kind, string][]) if (!only || only.has(kind)) add({ kind, room });

  // Dos maiores para os menores: quem é grande escolhe primeiro.
  for (const kind of [...KINDS].sort((a, b) => SPECIES[b].mass - SPECIES[a].mass)) {
    const s = SPECIES[kind];
    if (isApex(kind) || kind === 'penguin' || (only && !only.has(kind))) continue;
    let spare = first(kind);
    // Cada espécie começa por uma das terras dela, sorteada: nem todas têm de todos.
    const lands = REGIONS.filter((r) => s.homes[r]).map((r) => [random(), r] as const).sort((a, b) => a[0] - b[0]);
    for (const [, region] of lands) {
      const [least, top] = limits(kind, region);
      let left = min(spare, round(between(random, least, top + 0.49)));
      spare -= left;
      while (left > 0) {
        const room = home(kind, region);
        if (!room) break;
        const n = min(left, round(between(random, s.group[0], s.group[1])));
        const pack = n > 1 ? next() : 0;
        for (let i = 0; i < n; i++) {
          // Uns poucos ainda são novos, e um ou outro já é velho e marcado.
          const grown = i > 0 && s.brood && random() < 0.2 ? between(random, 0.2, 0.8) : 1;
          add({ kind, room, pack, grown, rank: grown === 1 && s.brood && random() < 0.05 ? 'elder' : undefined });
        }
        left -= n;
      }
    }
  }
  if (!only) folk(random, next, add);
  return out;
}

/** Onde dormiam, no mapa pequeno de antes, os que só uma catástrofe acorda. */
const BEDS: Partial<Record<ApexKind, string>> = { leviata: 're2', verme: 'os3', torre: 'va3', eclipse: 'pi5', nocego: 'ct5' };
/**
 * O mapa cresceu depois de este mundo ter começado: parte de quem já vivia vai para a terra nova, sem que ninguém nasça ou
 * morra por isso. Vão primeiro os que estão longe do lugar deles, e cada bando vai inteiro. Quem `stay` não sai do lugar.
 */
export function spread(random: Dice, all: readonly Being[], fresh: ReadonlySet<RegionKey>, stay: (b: Being) => boolean): Map<Being, string> {
  const out = new Map<Being, string>();
  const people = all.filter((b) => b.died === null && b.kind !== 'penguin');
  const { home, settle } = lodging(random, people, '');
  for (const b of people) if (isApex(b.kind) && BEDS[b.kind] && b.room === BEDS[b.kind] && fresh.has(regionOf(THRONES[b.kind])) && !stay(b)) out.set(b, THRONES[b.kind]);
  for (const kind of [...KINDS].sort((a, b) => SPECIES[b].mass - SPECIES[a].mass)) {
    const mine = isApex(kind) ? [] : people.filter((b) => b.kind === kind);
    const homes = Object.keys(SPECIES[kind].homes) as RegionKey[];
    const lands = homes.filter((r) => fresh.has(r));
    if (!mine.length || !lands.length) continue;
    const packs = new Map<number, Being[]>();
    for (const b of mine) { const key = b.pack || b.parent || b.id; (packs.get(key) ?? packs.set(key, []).get(key)!).push(b); }
    const count = (r: RegionKey) => mine.filter((b) => regionOf(out.get(b) ?? b.room) === r).length;
    const share = mine.length / homes.length;
    for (const region of lands) {
      const [least, top] = limits(kind, region);
      let left = round(max(share, between(random, least, top + 0.49))) - count(region);
      // Os de fora do lugar deles, e depois os de onde há de sobra.
      const spare = [...packs.values()].map((p) => ({ p, from: regionOf(p[0]!.room), luck: random() })).filter(({ p, from }) => !p.some((b) => out.has(b) || stay(b)) && !fresh.has(from));
      const lost = (r: RegionKey) => !SPECIES[kind].homes[r];
      for (const { p, from } of spare.sort((a, b) => +lost(b.from) - +lost(a.from) || a.luck - b.luck)) {
        if (left <= 0) break;
        if (!lost(from) && count(from) - p.length < max(limits(kind, from)[0], share * 0.8)) continue;
        const room = home(kind, region);
        if (!room) break;
        for (const b of p) { out.set(b, room); settle({ kind, room }); }
        left -= p.length;
      }
    }
  }
  return out;
}

/**
 * Um mundo de quando havia bicho demais: quem passa da conta com que um mundo começa vai embora, uma vez só. Saem primeiro
 * os dos lugares mais cheios de caçador, família inteira quando dá. Quem `stay` fica, e de ninguém sobra menos do que o começo teria.
 */
export function thin(all: readonly Being[], stay: (b: Being) => boolean): Being[] {
  const live = all.filter((b) => b.died === null);
  const crowd = new Map<string, number>();
  const count = (b: Being, n: number) => crowd.set(b.room, (crowd.get(b.room) ?? 0) + n * (hunts(b.kind) ? 3 : 1));
  for (const b of live) count(b, 1);
  const out: Being[] = [];
  for (const kind of KINDS) {
    if (isApex(kind) || kind === 'penguin') continue;
    const mine = live.filter((b) => b.kind === kind);
    let extra = mine.length - first(kind);
    const packs = new Map<number, Being[]>();
    for (const b of mine) { const key = b.pack || b.parent || b.id; (packs.get(key) ?? packs.set(key, []).get(key)!).push(b); }
    const groups = [...packs.values()].filter((p) => !p.some(stay));
    while (extra > 0 && groups.length) {
      const full = (p: Being[]) => max(...p.map((b) => crowd.get(b.room) ?? 0));
      groups.sort((a, b) => full(a) - full(b));
      for (const b of groups.pop()!.slice(0, extra)) { out.push(b); count(b, -1); extra--; }
    }
  }
  return out;
}

/** Os pinguins: a vila com o seu rei, os que andam pelo mundo, e os que foram embora. Todo adulto carrega o mesmo espeto de madeira; a lança do rei é só dele. */
function folk(random: Dice, next: () => number, add: (o: Omit<Origin, 'id' | 'seed'>) => Being) {
  const kind = 'penguin';
  const arm = (b: Being, of = 'espeto') => { b.spear = { shaft: of, tip: of }; return b; };
  const village = next();
  arm(add({ kind, room: 'ca2', pack: village, rank: 'king', role: 'king', temper: { brave: 0.95, loyal: 0.95, tolerant: 0.62 } }), 'rei');
  for (const room of ['ca2', 'ca1', 'vi1']) arm(add({ kind, room, pack: village, role: 'guard', temper: { brave: 0.85, fierce: 0.5, loyal: 0.95 } }));
  for (const room of ['vi1', 'vi1', 'vi1', 'vi2', 'vi2', 'ca1', 'vi1']) arm(add({ kind, room, pack: village, role: 'villager' }));
  for (const room of ['vi1', 'vi2']) add({ kind, room, pack: village, role: 'villager', grown: between(random, 0.2, 0.7) });
  // Os exploradores: cada um por si, bons de lança, longe de casa.
  for (const room of ['co5', 'mi1', 'cp2', 'du4', 'pl2', 'ct6']) arm(add({ kind, room, pack: random() < 0.5 ? village : 0, role: 'explorer', temper: { brave: 0.8, curious: 0.9 } }));
  // Os que brigaram com a vila e vivem nas ruínas.
  const exiles = next();
  for (const room of ['ru5', 'ru5', 'ru2', 'ru1']) arm(add({ kind, room, pack: exiles, role: 'exile', temper: { fierce: 0.75, tolerant: 0.2 } }));
}
/** A região em que cada um está. */
export const regionOf = (id: string) => plan(id).region;
