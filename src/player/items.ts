import { MODELS, sword } from '../figure/models';
import type { Pieces, Slot } from '../figure/hero';

export interface Item {
  name: string;
  slot: Slot;
  /** Só armas têm dano. */
  damage?: number;
  pieces: Pieces;
}

const { adventurer, viking, knight } = MODELS;

const items = {
  woodenSword: {
    name: 'Espada de madeira',
    slot: 'weapon',
    damage: 5,
    pieces: { weapon: sword(0xc4935a, 0x8a5f35, 0x5f3f24, 0x8a5f35) },
  },
  adventurerArmor: { name: 'Túnica de aventureiro', slot: 'armor', pieces: adventurer.equipment.armor! },
  adventurerBoots: { name: 'Botas de couro', slot: 'boots', pieces: adventurer.equipment.boots! },
  vikingHelmet: { name: 'Elmo viking', slot: 'helmet', pieces: viking.equipment.helmet! },
  vikingArmor: { name: 'Túnica viking', slot: 'armor', pieces: viking.equipment.armor! },
  vikingBoots: { name: 'Botas vikings', slot: 'boots', pieces: viking.equipment.boots! },
  knightHelmet: { name: 'Tiara de prata', slot: 'helmet', pieces: knight.equipment.helmet! },
  knightArmor: { name: 'Armadura de cavaleiro', slot: 'armor', pieces: knight.equipment.armor! },
  knightBoots: { name: 'Botas de aço', slot: 'boots', pieces: knight.equipment.boots! },
} satisfies Record<string, Item>;

export type ItemId = keyof typeof items;
export const ITEMS: Record<ItemId, Item> = items;
