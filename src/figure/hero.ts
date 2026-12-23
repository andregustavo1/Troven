import type * as THREE from 'three';
import type { BoneName } from './skeleton';
import { SKIN, Vox } from './vox';

/** Lado de cada cubo do corpo, nas unidades do esqueleto. */
const CUBE = 2.4;
/** A animação encolhe a cabeça; isto deixa os cubos dela iguais aos do corpo. */
const HEAD_CUBE = CUBE / 0.9;
const WEAPON_CUBE = 1.9;
const WEAPON_BOTTOM = -4.2;
const UNDERWEAR = 0xf4f4f6;

/** Trecho cortante da arma (cubos 4 a 11), para o rastro do golpe. */
export const BLADE = {
  base: 4 * WEAPON_CUBE + WEAPON_BOTTOM,
  tip: 12 * WEAPON_CUBE + WEAPON_BOTTOM,
};

/** Partes do corpo que um item pode cobrir. Braços e pernas têm 2 cubos. */
export interface Pieces {
  head?: Vox;
  chest?: Vox;
  hips?: Vox;
  arm?: Vox;
  leg?: Vox;
  weapon?: Vox;
}

export type Slot = 'helmet' | 'armor' | 'boots' | 'weapon';
export type Equipment = Partial<Record<Slot, Pieces>>;
export type FigureParts = Partial<Record<BoneName, THREE.BufferGeometry>>;

/** Ordem em que os itens são vestidos: os últimos ficam por cima. */
const SLOTS: Slot[] = ['armor', 'boots', 'helmet', 'weapon'];

/** Monta o personagem: a cabeça dada, um corpo só de cueca e os itens por cima. */
export function createHero(head: Vox, equipment: Equipment = {}): FigureParts {
  const body = {
    head: new Vox().wear(head),
    chest: new Vox().box([0, 3], [0, 2], [0, 2], SKIN),
    hips: new Vox().box([0, 3], [0, 2], 0, UNDERWEAR),
    arm: new Vox().box(0, 0, [0, 1], SKIN),
    leg: new Vox().box(0, 0, [0, 1], SKIN),
  };
  for (const slot of SLOTS) {
    const item = equipment[slot];
    for (const part of Object.keys(body) as (keyof typeof body)[]) body[part].wear(item?.[part]);
  }
  return assemble({ ...body, weapon: equipment.weapon?.weapon });
}

/** Transforma as peças em malhas, cada uma já posicionada em relação ao seu osso. */
export function assemble({ head, chest, hips, arm, leg, weapon }: Pieces): FigureParts {
  const hand = arm?.geometry(CUBE, [0.5, 0.5], -CUBE);
  const foot = leg?.geometry(CUBE, [0.5, 0.5], -2);
  return {
    head: head?.geometry(HEAD_CUBE, [2.5, 2.5], -4.2, 1.2),
    chest: chest?.geometry(CUBE, [2, 1.5], -1.45),
    belt: hips?.geometry(CUBE, [2, 1.5], -1.85),
    handL: hand,
    handR: hand,
    footL: foot,
    footR: foot,
    main: weapon?.geometry(WEAPON_CUBE, [0.5, 1.5], WEAPON_BOTTOM),
  };
}
