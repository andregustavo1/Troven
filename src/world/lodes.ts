import { material, type Item } from '../items';
import type { Haunt, Thing } from '../life/life';
import { SPECIES } from '../life/species';
import type { RegionKey } from './atlas';
import { plan } from './atlas';
import type { Dice } from './random';
import { roomFor } from './spots';

/**
 * Onde o mundo guarda o que serve para fazer lança: o bambu nasce no bosque, o gelo nas alturas, a obsidiana no vulcão.
 * Cada lugar dá o que é dele, e devolve devagar o que levaram. O raro está em poucos lugares, os mais difíceis de alcançar.
 */
type Lode = readonly [of: string, weight: number, where?: 'sea' | 'hard'];
const LODES: Readonly<Record<RegionKey, readonly Lode[]>> = {
  coast: [['madeira', 4], ['espinha', 2], ['concha', 1]],
  reef: [['coral', 3, 'sea'], ['concha', 3, 'sea'], ['espinha', 1.4, 'sea']],
  village: [['madeira', 2], ['espinha', 0.8]],
  valley: [['gelo', 2], ['pedra', 1], ['madeira', 1]],
  peaks: [['gelo', 3], ['chifre', 1.2, 'hard'], ['pedra', 1]],
  forest: [['bambu', 3], ['madeira', 2.4], ['chifre', 0.6, 'hard'], ['resin', 1.4]],
  swamp: [['madeira', 2], ['osso', 1], ['bambu', 1], ['resin', 1]],
  bones: [['osso', 4], ['chifre', 1, 'hard'], ['espinha', 1]],
  ruins: [['pedra', 3], ['ferro', 2.2], ['ouro', 0.25, 'hard']],
  crystal: [['ametista', 3], ['pedra', 1], ['diamante', 0.22, 'hard']],
  volcano: [['obsidiana', 2], ['pyro', 2]],
  crater: [['pedra', 1.4], ['meteorito', 0.8, 'hard'], ['ferro', 0.6]],
  temple: [['pedra', 1.6], ['ouro', 0.5, 'hard']],
};
/** Só há destes nestas salas, desde o começo do mundo. */
const TREASURES: readonly (readonly [room: string, item: Item])[] = [
  ['vu4', { type: 'tip', of: 'fenix' }], ['vu3', { type: 'shaft', of: 'fenix' }],
  ['cr4', { type: 'shaft', of: 'diamante' }], ['cr2', { type: 'tip', of: 'diamante' }],
  ['ct5', { type: 'shaft', of: 'meteorito' }], ['ct4', { type: 'tip', of: 'meteorito' }],
  ['ca3', { type: 'tip', of: 'ouro' }], ['ru5', { type: 'shaft', of: 'ouro' }],
  ['bo5', { type: 'amber' }], ['pi5', { type: 'amber' }],
];
export const lodesOf = (region: RegionKey) => LODES[region];
/** Tudo o que a terra dá, contando os tesouros. */
export const mined = () => new Set([...Object.values(LODES).flat().map(([of]) => of), ...TREASURES.flatMap(([, i]) => ('of' in i ? [i.of as string] : [i.type]))]);

/** Meio comprimento de uma peça solta: a ponta é curta, o cabo é quase a lança toda. */
export function halfOf(item: Item): number {
  if (item.type !== 'shaft' && item.type !== 'tip') return 3;
  const cut = material(item.of).head.from - 17;
  return item.type === 'tip' ? (17 - cut) / 2 : (cut + 24) / 2;
}
/** Quantas peças uma sala tem quando ninguém mexeu nela. */
export const plenty = (id: string) => { const { w, h } = plan(id); return Math.max(1, Math.round(w * h * 0.75)); };
export const isPiece = (t: Thing) => t.item.type === 'shaft' || t.item.type === 'tip' || t.item.type === 'resin' || t.item.type === 'amber';

/** Uma peça brotada num canto desta sala: cravada no chão, à espera de quem a arranque. */
export function sprung(id: string, things: readonly Thing[], random: Dice, item: Item | null = null): Thing | null {
  const lodes = LODES[plan(id).region];
  let where: Lode[2] = item ? 'hard' : undefined;
  if (!item) {
    let left = random() * lodes.reduce((s, [, w]) => s + w, 0);
    const [of, , at] = lodes.find(([, w]) => (left -= w) <= 0) ?? lodes[0]!;
    where = at;
    // De cada material, cabo e ponta se alternam: nunca sobra só um dos dois.
    const shafts = things.filter((t) => t.item.type === 'shaft' && t.item.of === of).length;
    const tips = things.filter((t) => t.item.type === 'tip' && t.item.of === of).length;
    item = of === 'resin' ? { type: 'resin' } : { type: shafts === tips ? (random() < 0.5 ? 'shaft' : 'tip') : shafts < tips ? 'shaft' : 'tip', of };
  }
  const all = roomFor(SPECIES.penguin.legs, id).filter((h) => !h.to && h.wide > 14);
  const fits = (h: Haunt) => (where === 'sea' ? h.kind === 'deep' : (h.kind === 'floor' || h.kind === 'high' || h.kind === 'hollow') && !h.wet);
  let spots = all.filter(fits);
  if (where === 'sea' && !spots.length) spots = all.filter((h) => h.kind === 'floor');
  if (where === 'hard') { const far = spots.filter((h) => h.kind !== 'floor'); if (far.length) spots = far; }
  const found = item as Item;
  const slim = found.type === 'shaft' || found.type === 'tip';
  for (let i = 0; i < 9 && spots.length; i++) {
    const h = spots[Math.floor(random() * spots.length)]!;
    const x = Math.round(h.x + (random() - 0.5) * Math.max(0, h.wide - 26));
    if (things.some((t) => Math.hypot(t.x - x, t.y - h.y) < 30)) continue;
    return { item: found, x, y: h.y - (slim ? halfOf(found) - 4 : 0), vx: 0, vy: 0, angle: slim ? -Math.PI / 2 + (random() - 0.5) * 0.7 : 0, still: true, stuck: true, root: slim, by: 0, age: 0, kept: false };
  }
  return null;
}
export const treasures = () => TREASURES;
