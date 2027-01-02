import type { Item } from '../items';
import type { Haunt, Thing } from '../life/life';
import { SPECIES } from '../life/species';
import type { RegionKey } from './atlas';
import { plan } from './atlas';
import type { Dice } from './random';
import { roomFor } from './spots';

/**
 * Onde o mundo guarda o que serve para fazer lança: o bambu nasce no bosque, o gelo nas alturas, a obsidiana no vulcão.
 * Cada lugar dá o que é dele, e devolve devagar o que levaram. O raro está em poucos lugares, os mais difíceis de alcançar.
 * Chifre e espinha não nascem do chão: só do corpo de quem os tem. Pena de fênix, só dela e do ninho.
 */
type Lode = readonly [of: string, weight: number, where?: 'sea' | 'hard'];
const LODES: Readonly<Record<RegionKey, readonly Lode[]>> = {
  coast: [['madeira', 4], ['concha', 2]],
  reef: [['coral', 3, 'sea'], ['concha', 2.4, 'sea']],
  village: [['madeira', 2], ['pedra', 1]],
  valley: [['gelo', 2], ['pedra', 1], ['madeira', 1]],
  peaks: [['gelo', 3], ['pedra', 1]],
  forest: [['bambu', 3], ['madeira', 2.4], ['resin', 1.4]],
  swamp: [['madeira', 2], ['bambu', 1.4], ['resin', 1]],
  bones: [['osso', 4], ['pedra', 1]],
  ruins: [['pedra', 3], ['ferro', 2.2], ['ouro', 0.25, 'hard']],
  crystal: [['ametista', 3], ['pedra', 1], ['diamante', 0.22, 'hard']],
  volcano: [['obsidiana', 2], ['pyro', 2]],
  crater: [['pedra', 1.4], ['meteorito', 0.8, 'hard'], ['ferro', 0.6]],
  temple: [],
  salt: [['pedra', 1.6], ['concha', 1.2], ['madeira', 1], ['osso', 0.6]],
  abyss: [['coral', 2, 'sea'], ['concha', 1, 'sea'], ['obsidiana', 0.5, 'sea'], ['meteorito', 0.12, 'sea']],
  mine: [['ferro', 3], ['pedra', 2], ['madeira', 1.2], ['ouro', 0.4, 'hard'], ['diamante', 0.18, 'hard']],
  fungi: [['resin', 1.6], ['bambu', 1.2], ['madeira', 1]],
  hive: [['resin', 3], ['pedra', 0.8], ['madeira', 0.5]],
  canopy: [['bambu', 2.6], ['madeira', 2.4], ['resin', 1.6]],
  plains: [['madeira', 2], ['pedra', 1.6], ['bambu', 1]],
  ashwood: [['madeira', 1.6], ['pyro', 1], ['obsidiana', 0.6], ['osso', 0.8]],
  dunes: [['pedra', 2], ['osso', 1.4], ['ferro', 0.7], ['ouro', 0.22, 'hard'], ['meteorito', 0.16, 'hard']],
};
/** Só há destes nestas salas, desde o começo do mundo. */
export const TREASURES: readonly (readonly [room: string, item: Item])[] = [
  ['vu4', { type: 'raw', of: 'fenix' }],
  ['cr4', { type: 'raw', of: 'diamante' }], ['ct5', { type: 'raw', of: 'meteorito' }], ['ca3', { type: 'raw', of: 'ouro' }],
  ['bo5', { type: 'amber' }], ['pi5', { type: 'amber' }],
];
/** Lanças que alguém deixou para trás. Cada lugar tem a sua, mas quase nunca ela está lá. */
export const RELICS: readonly (readonly [room: string, shaft: string, tip: string])[] = [
  ['re2', 'coral', 'concha'], ['os2', 'osso', 'chifre'], ['ru3', 'ferro', 'obsidiana'], ['pi4', 'gelo', 'ametista'], ['bo5', 'bambu', 'chifre'], ['cr2', 'meteorito', 'pedra'],
  ['vu3', 'obsidiana', 'pyro'], ['ct5', 'ametista', 'diamante'], ['pa4', 'madeira', 'espinha'],
];
/** Quantas há no começo de um mundo, e a chance de uma aparecer num desses lugares a cada vez que a terra repõe o que dá. */
export const RELICS_AT_FIRST = 2;
const LUCK = 0.004;
/** A lança esquecida nesta sala; nulo se aqui não há nenhuma, ou se ainda está lá. */
export function relic(id: string, things: readonly Thing[], random: Dice, luck = LUCK): Thing | null {
  const here = RELICS.find(([room]) => room === id);
  if (!here || things.some((t) => t.item.type === 'spear') || random() >= luck) return null;
  return sprung(id, things, random, { type: 'spear', shaft: here[1], tip: here[2] });
}
export const relicRooms = () => RELICS.map(([room]) => room);
export const lodesOf = (region: RegionKey) => LODES[region];
/** Tudo o que a terra dá, contando os tesouros. */
export const mined = () => new Set([...Object.values(LODES).flat().map(([of]) => of), ...TREASURES.flatMap(([, i]) => ('of' in i ? [i.of as string] : [i.type]))]);

/** Do meio de uma coisa cravada até o chão, mais o que fica enterrado: a lança espera de ponta para baixo. */
export const halfOf = (item: Item) => (item.type === 'spear' ? 17 : 4);
/** Quantas peças uma sala tem quando ninguém mexeu nela. */
export const plenty = (id: string) => {
  const { w, h, region, x, y } = plan(id);
  if (region === 'temple') return 0;
  if (id === 'vi1' || id === 'co2') return 2;
  if ((x * 7 + y * 3 + id.charCodeAt(2)) % 5 < 2) return 0;
  return w * h >= 4 ? 2 : 1;
 };
export const isPiece = (t: Thing) => t.item.type === 'raw' || t.item.type === 'resin' || t.item.type === 'amber';

/** Um material brotado num canto desta sala, ou uma lança cravada, à espera de quem a arranque. */
export function sprung(id: string, things: readonly Thing[], random: Dice, item: Item | null = null): Thing | null {
  const lodes = LODES[plan(id).region];
  if (!lodes.length) return null;
  let where: Lode[2] = item ? 'hard' : undefined;
  if (!item) {
    let left = random() * lodes.reduce((s, [, w]) => s + w, 0);
    const [of, , at] = lodes.find(([, w]) => (left -= w) <= 0) ?? lodes[0]!;
    where = at;
    item = of === 'resin' ? { type: 'resin' } : { type: 'raw', of };
  }
  const all = roomFor(SPECIES.penguin.legs, id).filter((h) => !h.to && h.wide > 14);
  const fits = (h: Haunt) => (where === 'sea' ? h.kind === 'deep' : (h.kind === 'floor' || h.kind === 'high' || h.kind === 'hollow') && !h.wet);
  let spots = all.filter(fits);
  // O que está numa sala toda alagada fica no fundo.
  if (item && where === 'hard' && !spots.length) spots = all.filter((h) => h.kind === 'deep');
  if (where === 'sea' && !spots.length) spots = all.filter((h) => h.kind === 'floor');
  if (where === 'hard') { const far = spots.filter((h) => h.kind !== 'floor'); if (far.length) spots = far; }
  const found = item as Item;
  const slim = found.type === 'spear';
  for (let i = 0; i < 9 && spots.length; i++) {
    const h = spots[Math.floor(random() * spots.length)]!;
    const x = Math.round(h.x + (random() - 0.5) * Math.max(0, h.wide - 26));
    if (things.some((t) => Math.hypot(t.x - x, t.y - h.y) < (isPiece(t) ? 185 : 30))) continue;
    return { item: found, x, y: h.y - (slim ? halfOf(found) - 4 : 0), vx: 0, vy: 0, angle: slim ? Math.PI / 2 + (random() - 0.5) * 0.7 : 0, still: true, stuck: true, root: slim || found.type === 'raw', by: 0, age: 0, kept: false };
  }
  return null;
}
export const treasures = () => TREASURES;
