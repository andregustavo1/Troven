import type { Equipment, Slot } from '../figure/hero';
import { ITEMS, type ItemId } from './items';

const KEY = 'troven:inventory';
/** Dano de um soco, sem arma na mão. */
const UNARMED_DAMAGE = 1;

export interface InventoryData {
  owned: ItemId[];
  equipped: Partial<Record<Slot, ItemId>>;
}

/** O que o personagem tem ao começar. */
const starter = (): InventoryData => ({ owned: ['woodenSword'], equipped: { weapon: 'woodenSword' } });

const isItem = (id: unknown): id is ItemId => typeof id === 'string' && Object.hasOwn(ITEMS, id);

/** Aproveita só o que ainda é válido num inventário salvo. */
export function parseInventory(json: string | null): InventoryData {
  try {
    const data = JSON.parse(json ?? 'null') as Partial<InventoryData> | null;
    if (!Array.isArray(data?.owned)) return starter();
    const owned = [...new Set(data.owned.filter(isItem))];
    const equipped: InventoryData['equipped'] = {};
    for (const id of Object.values(data.equipped ?? {})) {
      if (isItem(id) && owned.includes(id)) equipped[ITEMS[id].slot] = id;
    }
    return { owned, equipped };
  } catch {
    return starter();
  }
}

export function loadInventory() {
  let json: string | null = null;
  try {
    json = localStorage.getItem(KEY);
  } catch {
    // Sem armazenamento, começa do zero.
  }
  return new Inventory(parseInventory(json));
}

/** Itens do personagem e o que ele está usando em cada espaço. */
export class Inventory {
  onChange?: () => void;

  constructor(private readonly data: InventoryData = starter()) {}

  /** Itens guardados, fora os que estão em uso. */
  get bag() {
    return this.data.owned.filter((id) => this.data.equipped[ITEMS[id].slot] !== id);
  }

  get damage() {
    const { weapon } = this.data.equipped;
    return (weapon && ITEMS[weapon].damage) ?? UNARMED_DAMAGE;
  }

  get equipment(): Equipment {
    return Object.fromEntries(
      Object.entries(this.data.equipped).map(([slot, id]) => [slot, ITEMS[id].pieces]),
    );
  }

  equipped(slot: Slot) {
    return this.data.equipped[slot];
  }

  /** Veste o item no espaço dele; o que estava lá volta para a mochila. */
  equip(id: ItemId) {
    if (!this.data.owned.includes(id)) return;
    this.data.equipped[ITEMS[id].slot] = id;
    this.changed();
  }

  unequip(slot: Slot) {
    delete this.data.equipped[slot];
    this.changed();
  }

  private changed() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch (error) {
      console.warn('Não foi possível salvar o inventário', error);
    }
    this.onChange?.();
  }
}
