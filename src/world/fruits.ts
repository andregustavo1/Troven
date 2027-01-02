import type { RegionKey } from './atlas';

/**
 * As frutas. Cada região tem as suas, umas com fartura e outras quase sem nenhuma: crescem com a luz e a chuva,
 * amadurecem, e quem passa do ponto cai e apodrece. O pé esvaziado leva dias para dar outra.
 */
export type FruitKey = 'gota' | 'bago' | 'sino' | 'vagem' | 'figo' | 'uva' | 'farol' | 'ourico' | 'brasa';
/** De onde ela sai: do chão, de um teto de pedra, de um galho, do lado de um cipó ou do fundo d'água. */
export type Stem = 'floor' | 'roof' | 'branch' | 'vine' | 'deep';

export interface FruitKind {
  /** Pés por tela, em cada região. */
  homes: Partial<Record<RegionKey, number>>;
  stems: readonly Stem[];
  /** Quantas dão juntas no mesmo pé. */
  bunch: readonly [number, number];
  /** Dias até amadurecer; `dark` cresce no escuro. */
  days: number;
  dark?: boolean;
  /** Calorias. */
  food: number;
  /** Cheia de ar: quem a morde debaixo d'água volta a ter fôlego. */
  air?: boolean;
  /** Quanto brilha, madura. */
  glow?: number;
}

export const FRUITS: Readonly<Record<FruitKey, FruitKind>> = {
  gota: { homes: { coast: 0.33, village: 0.28, salt: 0.1 }, stems: ['floor', 'branch', 'vine'], bunch: [1, 2], days: 2.1, food: 26 },
  bago: { homes: { valley: 0.3, coast: 0.08, village: 0.07, plains: 0.3, ashwood: 0.1 }, stems: ['floor'], bunch: [2, 3], days: 2.3, food: 18 },
  sino: { homes: { peaks: 0.2, valley: 0.04, canopy: 0.14 }, stems: ['roof', 'branch', 'vine'], bunch: [1, 2], days: 2.6, food: 26 },
  vagem: { homes: { forest: 0.66, swamp: 0.14, ruins: 0.07, canopy: 0.5, plains: 0.12 }, stems: ['branch', 'vine', 'roof'], bunch: [1, 3], days: 2, food: 22 },
  figo: { homes: { swamp: 0.52, ruins: 0.19, village: 0.07, forest: 0.19, hive: 0.4, canopy: 0.16, dunes: 0.07 }, stems: ['vine', 'roof', 'branch', 'floor'], bunch: [1, 2], days: 2.2, food: 30 },
  uva: { homes: { reef: 0.44, coast: 0.17, swamp: 0.14, crystal: 0.08, abyss: 0.34, mine: 0.06, dunes: 0.05 }, stems: ['deep'], bunch: [2, 3], days: 2.1, dark: true, food: 16, air: true },
  farol: { homes: { crystal: 0.25, bones: 0.07, crater: 0.08, forest: 0.06, temple: 0.17, fungi: 0.46, mine: 0.18, salt: 0.06 }, stems: ['roof', 'floor'], bunch: [1, 2], days: 2.6, dark: true, food: 24, glow: 0.5 },
  ourico: { homes: { bones: 0.19, crater: 0.19, ruins: 0.11, dunes: 0.16, salt: 0.1, mine: 0.06 }, stems: ['floor', 'roof'], bunch: [1, 1], days: 2.8, food: 34 },
  brasa: { homes: { volcano: 0.22, crater: 0.06, ashwood: 0.14 }, stems: ['floor'], bunch: [1, 2], days: 2.4, dark: true, food: 28, glow: 0.3 },
};
export const FRUIT_KEYS = Object.keys(FRUITS) as FruitKey[];

/** Uma fruta no pé. */
export interface Fruit {
  readonly kind: FruitKey;
  readonly x: number;
  readonly y: number;
  readonly from: Stem;
  /** O tamanho do cabinho: positivo, pende; negativo, sai do chão. */
  readonly stem: number;
  /** O chão embaixo dela. */
  readonly low: number;
  /** A primeira do pé, que leva as folhas. */
  readonly lead: boolean;
  /** De 0 a 1 cresce; daí em diante está madura; passada de `OVER`, cai. Negativa, o pé descansa. */
  ripe: number;
}
/** Passada a esta altura, solta-se sozinha. */
export const OVER = 1.7;
/** Dias que uma fruta caída leva para apodrecer, e quantas caídas uma sala guarda. */
export const ROTS = 0.6, FALLEN = 5;
