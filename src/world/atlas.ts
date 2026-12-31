/**
 * O mapa do mundo. Cada sala é um retângulo de telas (`w` por `h`) numa grade só, então o que está em cima no mapa
 * está mesmo em cima: há caminho para os lados, para o alto, para o fundo e por tocas que cortam por dentro da terra.
 */
export type RegionKey =
  | 'coast' | 'reef' | 'village' | 'valley' | 'peaks' | 'forest' | 'swamp' | 'ruins' | 'bones' | 'volcano' | 'crater' | 'crystal' | 'temple';
export type Style = 'open' | 'forest' | 'cave' | 'shaft' | 'built' | 'flood' | 'bowl' | 'ribs' | 'cliff' | 'temple';

export interface RoomPlan {
  id: string;
  region: RegionKey;
  /** Canto de cima, à esquerda, em telas. */
  x: number;
  y: number;
  w: number;
  h: number;
  style: Style;
  /** O que há de próprio nesta sala, para o gerador e a pintura. */
  has?: readonly Landmark[];
  /** Quanto o chão sobe e desce, de 0 a 1. */
  rough?: number;
  /** Linha d'água, em fração da altura da sala. */
  water?: number;
  lava?: number;
  /** Semente escolhida a dedo, quando a primeira não ficou boa. */
  seed?: number;
}

export type Landmark =
  | 'wreck' | 'igloos' | 'market' | 'throne' | 'hearth' | 'tower' | 'totem' | 'torii' | 'giant' | 'ribcage' | 'gate' | 'shrine' | 'arena'
  | 'nest' | 'bigTree' | 'bamboo' | 'statues' | 'spears' | 'graves' | 'mural' | 'forge' | 'geyser' | 'idol' | 'camp' | 'web' | 'crystalHeart'
  | 'meteor' | 'bridge' | 'lighthouse' | 'clock' | 'lake';

const room = (id: string, region: RegionKey, x: number, y: number, w: number, h: number, style: Style, more: Partial<RoomPlan> = {}): RoomPlan => ({ id, region, x, y, w, h, style, ...more });

export const ROOMS: readonly RoomPlan[] = [
  // Costa gelada: onde ele acorda.
  room('co1', 'coast', 0, 8, 3, 1, 'open', { has: ['wreck'], rough: 0.3, water: 0.72 }),
  room('co2', 'coast', 3, 8, 3, 1, 'open', { has: ['lighthouse'], rough: 0.6 }),
  room('co3', 'coast', 3, 6, 2, 2, 'cliff', { has: ['bridge'], rough: 0.6 }),
  room('co4', 'coast', 0, 9, 2, 1, 'flood', { water: 0.7 }),
  room('co5', 'coast', 2, 9, 4, 1, 'cave', { has: ['camp'] }),
  // Recife afundado, embaixo da costa.
  room('re1', 'reef', 0, 10, 3, 1, 'flood', { water: 0.42 }),
  room('re2', 'reef', 0, 11, 2, 2, 'flood', { water: 0.2, has: ['idol'] }),
  room('re3', 'reef', 2, 11, 3, 1, 'flood', { water: 0.38 }),
  room('re4', 'reef', 2, 12, 4, 2, 'flood', { water: 0.22, has: ['nest'] }),
  room('re5', 'reef', 3, 10, 3, 1, 'flood', { water: 0.42 }),
  // Vila dos pinguins e o castelo.
  room('vi1', 'village', 5, 7, 4, 1, 'open', { has: ['igloos', 'market', 'hearth'], rough: 0.25 }),
  room('vi2', 'village', 6, 8, 3, 1, 'cave', { has: ['camp'] }),
  room('ca1', 'village', 5, 5, 3, 2, 'built', { has: ['gate', 'statues'] }),
  room('ca2', 'village', 8, 5, 2, 2, 'built', { has: ['throne'] }),
  room('ca3', 'village', 7, 2, 1, 3, 'shaft', { has: ['tower'] }),
  // Vale nevado: bonecos de neve e lobos.
  room('va1', 'valley', 9, 7, 3, 1, 'open', { has: ['totem'], rough: 0.7 }),
  room('va2', 'valley', 12, 7, 3, 2, 'open', { has: ['arena'], rough: 1 }),
  room('va3', 'valley', 10, 5, 3, 2, 'open', { has: ['graves'], rough: 1 }),
  room('va4', 'valley', 9, 8, 3, 1, 'cave', { has: ['nest'] }),
  room('va5', 'valley', 13, 5, 3, 2, 'open', { has: ['lake'], rough: 0.8 }),
  // Picos.
  room('pi1', 'peaks', 10, 2, 2, 3, 'cliff', { has: ['bridge'] }),
  room('pi2', 'peaks', 12, 3, 3, 2, 'cliff', { has: ['torii'] }),
  room('pi3', 'peaks', 12, 0, 2, 3, 'cliff', { has: ['clock', 'nest'] }),
  room('pi4', 'peaks', 14, 1, 3, 2, 'cliff', { has: ['bridge', 'shrine'] }),
  room('pi5', 'peaks', 15, 3, 3, 2, 'cliff', { has: ['nest'] }),
  room('pi6', 'peaks', 8, 3, 2, 2, 'cliff', {}),
  // Bosque.
  room('bo1', 'forest', 15, 7, 3, 1, 'forest', { has: ['totem'], rough: 0.5 }),
  room('bo2', 'forest', 16, 5, 3, 2, 'forest', { has: ['bigTree'], rough: 0.5 }),
  room('bo3', 'forest', 18, 7, 3, 1, 'forest', { has: ['bamboo'], rough: 0.4 }),
  room('bo4', 'forest', 15, 8, 3, 1, 'cave', { has: ['camp'] }),
  room('bo5', 'forest', 19, 5, 2, 2, 'forest', { has: ['giant', 'nest'], rough: 0.3 }),
  // Pântano.
  room('pa1', 'swamp', 18, 8, 3, 1, 'open', { rough: 0.5, water: 0.74 }),
  room('pa2', 'swamp', 21, 8, 3, 2, 'forest', { rough: 0.6, water: 0.82, has: ['shrine'] }),
  room('pa3', 'swamp', 18, 9, 3, 2, 'flood', { water: 0.55, has: ['idol'] }),
  room('pa4', 'swamp', 21, 10, 2, 2, 'flood', { water: 0.22, has: ['nest'] }),
  // Ruínas da guerra.
  room('ru1', 'ruins', 21, 7, 3, 1, 'open', { has: ['spears', 'graves'], rough: 0.5 }),
  room('ru2', 'ruins', 21, 5, 2, 2, 'built', { has: ['tower'] }),
  room('ru3', 'ruins', 23, 5, 4, 2, 'built', { has: ['arena', 'statues'] }),
  room('ru4', 'ruins', 24, 7, 3, 1, 'open', { has: ['giant', 'spears'], rough: 0.6 }),
  room('ru5', 'ruins', 24, 8, 2, 2, 'built', { has: ['graves', 'mural'] }),
  // Cemitério dos gigantes.
  room('os1', 'bones', 23, 10, 3, 1, 'cave', { has: ['ribcage'] }),
  room('os2', 'bones', 26, 10, 3, 2, 'ribs', { has: ['giant', 'nest'] }),
  room('os3', 'bones', 23, 11, 3, 2, 'ribs', { has: ['ribcage'] }),
  room('os4', 'bones', 26, 12, 2, 1, 'cave', { has: ['idol'] }),
  // Vulcão.
  room('vu1', 'volcano', 27, 7, 3, 1, 'open', { rough: 0.8, has: ['geyser'] }),
  room('vu2', 'volcano', 27, 5, 2, 2, 'cliff', {}),
  room('vu3', 'volcano', 29, 5, 3, 2, 'cave', { lava: 0.88, has: ['geyser'] }),
  room('vu4', 'volcano', 28, 2, 3, 3, 'bowl', { has: ['nest'], lava: 0.94 }),
  room('vu5', 'volcano', 26, 8, 4, 2, 'cave', { lava: 0.9 }),
  // Cratera.
  room('cr1', 'crater', 30, 7, 2, 1, 'open', { rough: 0.7 }),
  room('cr2', 'crater', 32, 6, 4, 3, 'bowl', { has: ['meteor'] }),
  room('cr3', 'crater', 30, 8, 2, 2, 'cave', {}),
  room('cr4', 'crater', 32, 9, 3, 2, 'cave', { has: ['crystalHeart', 'nest'] }),
  // Cavernas de cristal.
  room('cr5', 'crystal', 6, 9, 3, 1, 'cave', {}),
  room('ct1', 'crystal', 9, 9, 3, 2, 'cave', { has: ['crystalHeart'] }),
  room('ct2', 'crystal', 12, 9, 3, 1, 'cave', {}),
  room('ct3', 'crystal', 7, 10, 2, 3, 'shaft', { water: 0.78 }),
  room('ct4', 'crystal', 12, 10, 3, 2, 'cave', { has: ['web', 'nest'] }),
  room('ct5', 'crystal', 9, 11, 3, 2, 'flood', { water: 0.66, has: ['lake'] }),
  room('ct6', 'crystal', 15, 9, 3, 1, 'cave', { has: ['camp'] }),
  // O templo do último fogo.
  room('te1', 'temple', 15, 10, 3, 1, 'built', { has: ['mural', 'gate'] }),
  room('te2', 'temple', 15, 11, 2, 1, 'temple', { has: ['forge'] }),
];

/** Salas vizinhas que se ligam pela beira. O lado sai da posição das duas; `at` escolhe o ponto, de 0 a 1, no trecho em comum. */
export const DOORS: readonly (readonly [string, string, number?])[] = [
  ['co1', 'co2'], ['co2', 'vi2'], ['co2', 'co3', 0.4], ['co3', 'vi1', 0.75], ['co1', 'co4', 0.62], ['co4', 'co5'], ['co2', 'co5', 0.55], ['co4', 're1', 0.3], ['co5', 're5', 0.4], ['co5', 'cr5'],
  ['re1', 're5'], ['re1', 're2', 0.3], ['re2', 're3', 0.25], ['re3', 're5', 0.5], ['re3', 're4', 0.6], ['re2', 're4', 0.75],
  ['vi1', 'vi2', 0.6], ['vi1', 'ca1', 0.35], ['vi1', 'va1'], ['ca1', 'ca2', 0.8], ['ca1', 'ca3', 0.5], ['ca2', 'va3', 0.8], ['ca3', 'pi6', 0.4], ['vi2', 'cr5', 0.4], ['vi2', 'va4'],
  ['va1', 'va2', 0.3], ['va1', 'va3', 0.7], ['va1', 'va4', 0.4], ['va3', 'va5', 0.7], ['va3', 'pi1', 0.4], ['va4', 'va2', 0.7], ['va4', 'ct1', 0.6], ['va2', 'va5', 0.6], ['va2', 'bo1', 0.3], ['va2', 'bo4', 0.8], ['va2', 'ct2', 0.35], ['va5', 'bo2', 0.8], ['va5', 'pi2', 0.4],
  ['pi6', 'pi1', 0.7], ['pi1', 'pi2', 0.75], ['pi1', 'pi3', 0.25], ['pi2', 'pi3', 0.3], ['pi2', 'pi5', 0.6], ['pi3', 'pi4', 0.7], ['pi4', 'pi5', 0.6], ['pi5', 'bo2', 0.7],
  ['bo1', 'bo3'], ['bo1', 'bo2', 0.5], ['bo1', 'bo4', 0.25], ['bo2', 'bo5', 0.8], ['bo3', 'bo5', 0.6], ['bo3', 'pa1', 0.6], ['bo3', 'ru1'], ['bo4', 'pa1'], ['bo4', 'ct6', 0.7], ['bo5', 'ru2', 0.8],
  ['pa1', 'pa2', 0.5], ['pa1', 'pa3', 0.3], ['pa2', 'pa3', 0.5], ['pa2', 'ru1', 0.4], ['pa2', 'pa4', 0.4], ['pa3', 'pa4', 0.5], ['pa3', 'ct6', 0.3], ['pa2', 'ru5', 0.6], ['pa4', 'os1', 0.3], ['pa4', 'os3', 0.7],
  ['ru1', 'ru4'], ['ru1', 'ru2', 0.4], ['ru2', 'ru3', 0.8], ['ru3', 'ru4', 0.6], ['ru4', 'ru5', 0.4], ['ru4', 'vu1'], ['ru3', 'vu2', 0.8], ['ru5', 'os1', 0.4], ['ru5', 'vu5', 0.7],
  ['os1', 'os2', 0.4], ['os1', 'os3', 0.6], ['os2', 'os3', 0.75], ['os2', 'os4', 0.4], ['os3', 'os4', 0.8], ['os2', 'vu5', 0.5],
  ['vu1', 'vu2', 0.4], ['vu1', 'vu5', 0.6], ['vu2', 'vu3', 0.6], ['vu2', 'vu4', 0.5], ['vu3', 'vu4', 0.5], ['vu1', 'cr1'], ['vu3', 'cr1', 0.6], ['vu5', 'cr3', 0.4],
  ['cr1', 'cr2', 0.5], ['cr1', 'cr3', 0.5], ['cr3', 'cr4', 0.6], ['cr2', 'cr4', 0.4],
  ['cr5', 'ct1', 0.4], ['cr5', 'ct3', 0.6], ['ct1', 'ct2', 0.3], ['ct1', 'ct3', 0.7], ['ct1', 'ct4', 0.7], ['ct1', 'ct5', 0.4], ['ct2', 'ct4', 0.6], ['ct2', 'ct6'], ['ct3', 'ct5', 0.5], ['ct4', 'ct5', 0.8],
  ['ct6', 'te1', 0.5], ['ct4', 'te1', 0.3], ['te1', 'te2', 0.3],
];

/** Passagens por onde a água de cima cai na sala de baixo: quem nada sobe e desce por elas. */
export const FALLS: readonly string[] = ['co1-co4', 'co4-re1', 're1-re2', 're3-re5', 're3-re4', 'pa1-pa3', 'pa2-pa4'];

/** Tocas que cortam caminho por dentro da terra, entre duas salas quaisquer. */
export const BURROWS: readonly (readonly [string, string])[] = [
  ['co1', 'vi1'], ['co2', 're3'], ['vi1', 'cr5'], ['ca1', 'co3'], ['ca2', 'vi2'], ['va1', 'pi6'], ['va2', 'va3'], ['va4', 'ct3'], ['va5', 'pi4'], ['bo1', 'ct2'], ['bo2', 'pi4'], ['bo4', 'pa3'],
  ['bo5', 'pa1'], ['pa2', 'os3'], ['ru1', 'os1'], ['ru2', 'bo3'], ['ru3', 'ru5'], ['ru4', 'vu2'], ['os2', 'cr3'], ['os4', 'cr4'], ['vu1', 'vu3'], ['vu4', 'cr2'], ['cr1', 'vu5'], ['ct5', 're5'], ['ct6', 'os1'],
  ['re4', 'ct3'], ['re2', 'co5'], ['pi3', 'pi5'], ['te1', 'va2'], ['pi2', 'va1'],
];

/** Salas com um esconderijo onde dá para dormir. */
export const SHELTERS: readonly string[] = [
  'co1', 'co2', 'co5', 're1', 're5', 'vi2', 'va1', 'va3', 'va4', 'pi1', 'pi3', 'pi5', 'bo1', 'bo4', 'pa1', 'pa3', 'ru1', 'ru4', 'os1', 'os4', 'vu1', 'vu3', 'vu5', 'cr1', 'cr3', 'cr5', 'ct1', 'ct2', 'ct4', 'ct6',
];

/** Uma tela, em tijolos. */
export const SCREEN = { cols: 48, rows: 24 } as const;

const BY_ID = new Map(ROOMS.map((r) => [r.id, r]));
export function plan(id: string): RoomPlan {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Sala desconhecida: ${id}`);
  return found;
}

export type Side = 'left' | 'right' | 'up' | 'down';
export interface Door {
  /** O mesmo nas duas salas. */
  key: string;
  to: string;
  side: Side;
  /** Nos lados, a linha de tijolos do chão; em cima e embaixo, a coluna do meio. Contada nesta sala. */
  at: number;
  /** Altura ou largura da abertura, em tijolos. */
  size: number;
  /** Cai água por ela, da sala de cima. */
  fall?: boolean;
}

const OUTDOOR: readonly Style[] = ['open', 'forest', 'bowl', 'cliff'];
export const outdoor = (r: RoomPlan) => OUTDOOR.includes(r.style);

/** As saídas de uma sala. A altura do chão de cada passagem sai das duas salas juntas, para as duas concordarem. */
export function doorsOf(id: string): Door[] {
  const out: Door[] = [];
  for (const [a, b, at = 0.5] of DOORS) {
    if (a !== id && b !== id) continue;
    const [p, q] = [plan(a), plan(b)];
    const [me, other] = a === id ? [p, q] : [q, p];
    const key = `${a}-${b}`;
    const open = outdoor(p) && outdoor(q);
    if (p.x + p.w === q.x || q.x + q.w === p.x) {
      const [lo, hi] = [Math.max(p.y, q.y), Math.min(p.y + p.h, q.y + q.h)];
      if (hi <= lo) throw new Error(`Porta sem parede em comum: ${key}`);
      // Dentro de uma tela, o chão fica nesta faixa: nem rente ao teto, nem no fundo.
      const screen = Math.min(hi - lo - 1, Math.floor(at * (hi - lo)));
      const within = hi - lo > 1 ? 15 + Math.round(((at * (hi - lo)) % 1 - 0.5) * 6) : 13 + Math.round(at * 5);
      const row = (lo + screen) * SCREEN.rows + within;
      out.push({ key, to: other.id, side: me.x < other.x ? 'right' : 'left', at: row - me.y * SCREEN.rows, size: open ? 14 : 6 });
    } else if (p.y + p.h === q.y || q.y + q.h === p.y) {
      const [lo, hi] = [Math.max(p.x, q.x), Math.min(p.x + p.w, q.x + q.w)];
      if (hi <= lo) throw new Error(`Porta sem chão em comum: ${key}`);
      const col = lo * SCREEN.cols + Math.round(8 + at * ((hi - lo) * SCREEN.cols - 16));
      out.push({ key, to: other.id, side: me.y < other.y ? 'down' : 'up', at: col - me.x * SCREEN.cols, size: 5, fall: FALLS.includes(key) });
    } else throw new Error(`Salas que não se encostam: ${key}`);
  }
  return out;
}
