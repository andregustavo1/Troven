import { legendary, relics } from './relics';
import { MATERIALS, type Material } from './materials';
import { FRUITS, ROTS, type FruitKey } from './world/fruits';
import { DAY } from './world/sky';
import type { Kind } from './life/species';

/** O que se carrega: coisas para fazer lança, iluminar, comer, trocar e agradar. */
export type MaterialKey = string;
export type Trinket = 'shell' | 'feather' | 'flower' | 'pearl' | 'coin' | 'bell';
/** Os modelos de lanterna e a cor do fogo de cada um (0xAABBGGRR). É só aparência: todas iluminam e gastam igual. */
export const LAMPS = { ferro: 0xff6ac8ff, papel: 0xff5096ff, gelo: 0xffffe8c0, caveira: 0xff8cf07a, concha: 0xffc69cff, cristal: 0xffffa0d8 } as const;
export type LampKey = keyof typeof LAMPS;
export const LAMP_KEYS = Object.keys(LAMPS) as LampKey[];
export type Item =
  /** Material bruto: vira cabo ou ponta conforme o pedestal da forja em que for posto. */
  | { type: 'raw'; of: MaterialKey }
  | { type: 'spear'; shaft: MaterialKey; tip: MaterialKey; soul?: Kind }
  | { type: 'resin' }
  /** A resina rara, que solta as peças de uma lança lendária. */
  | { type: 'amber' }
  /** A alma de um predador apex: só há uma de cada. */
  | { type: 'soul'; of: Kind }
  | { type: 'lantern'; fuel: number; color: number; look?: LampKey }
  /** O mapa de pano: aberto na mão, mostra por onde já se passou. */
  | { type: 'map' }
  | { type: 'trinket'; what: Trinket }
  /** Comida: `age` são os segundos desde que foi colhida ou arrancada, e `left` o que sobrou dela depois das mordidas. */
  | { type: 'fruit'; of: FruitKey; age?: number; left?: number }
  /** Um pedaço tirado de um cadáver: de quem era, e quantas calorias tem. */
  | { type: 'meat'; from: Kind; food: number; age?: number };
export type Food = Extract<Item, { type: 'fruit' | 'meat' }>;
export const isFood = (item: Item | null | undefined): item is Food => item?.type === 'fruit' || item?.type === 'meat';
/** Quanto já passou do ponto, de 0 a 1: aí se desfaz. */
export const staleness = (item: Food) => Math.min(1, (item.age ?? 0) / ((item.type === 'fruit' ? ROTS : 0.5) * DAY));

const BY_KEY = new Map(MATERIALS.map((m) => [m.key, m]));
export function material(key: MaterialKey): Material {
  const found = BY_KEY.get(key) ?? relics.get(key)?.material;
  if (!found) throw new Error(`Material desconhecido: ${key}`);
  return found;
}

/** Quanto uma coisa vale para quem troca: o raro e o trabalhado valem mais. */
const WORTH: Record<string, number> = { bambu: 1, madeira: 1, osso: 1.2, espinha: 1.2, pedra: 1.2, concha: 1.5, gelo: 1.6, chifre: 1.8, coral: 1.8, ametista: 2.2, obsidiana: 2.4, ferro: 2.4, pyro: 2.6, ouro: 3.6, diamante: 4, meteorito: 4.2, fenix: 4.6, espeto: 0.4, rei: 5 };
const CHARM: Record<Trinket, number> = { shell: 0.8, feather: 0.8, flower: 0.6, pearl: 2.6, coin: 1.6, bell: 1.8 };
export const precious = (item: Item | null | undefined) => item?.type === 'soul' ||
  (item?.type === 'raw' && legendary(item.of)) || (item?.type === 'spear' && legendary(item.shaft));
export function worth(item: Item): number {
  if (precious(item)) return item.type === 'spear' ? 18 : 9;
  if (item.type === 'spear') return ((WORTH[item.shaft] ?? 1) + (WORTH[item.tip] ?? 1)) * 1.2 + (item.soul ? 9 : 0);
  if (item.type === 'soul') return 9;
  if (item.type === 'amber') return 5;
  if (item.type === 'resin') return 2;
  if (item.type === 'lantern') return 2.4;
  if (item.type === 'map') return 2;
  if (item.type === 'fruit') return 0.4 + FRUITS[item.of].food / 60 + (FRUITS[item.of].glow ?? 0) * 0.8;
  if (item.type === 'meat') return 0.3 + Math.min(1, item.food / 120);
  return item.type === 'trinket' ? CHARM[item.what] : WORTH[item.of] ?? 1;
}
/** Brilha: chama a atenção de ladrões e de quem gosta de luz. */
export const shiny = (item: Item) => item.type === 'lantern' || (item.type === 'fruit' ? (FRUITS[item.of].glow ?? 0) > 0.4 : item.type === 'trinket' ? item.what === 'pearl' || item.what === 'coin' || item.what === 'bell' : item.type !== 'meat' && item.type !== 'resin' && item.type !== 'map' && worth(item) >= 2.2);
export const same = (a: Item, b: Item) => JSON.stringify(a) === JSON.stringify(b);

/** O que está na forja agora. Vai guardado com o mundo. */
export interface ForgeState { shaft: string | null; tip: string | null; soul: Kind | null; /** As duas peças já são uma lança. */ done: boolean; blows: number }
export const coldForge = (): ForgeState => ({ shaft: null, tip: null, soul: null, done: false, blows: 0 });

/** O que foi guardado quando as peças já vinham prontas, em cabo ou ponta: cada uma volta a ser o material de que era feita. */
export function revive(_: string, v: unknown): unknown {
  const o = v as { type?: string; item?: Item; root?: boolean; angle?: number } | null;
  if (o && typeof o === 'object') {
    if (o.type === 'shaft' || o.type === 'tip') o.type = 'raw';
    if (o.item?.type === 'raw') o.angle = 0;
  }
  return v;
}
