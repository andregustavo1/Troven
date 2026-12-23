import { describe, expect, it } from 'vitest';
import { createHero } from '../src/figure/hero';
import { MODELS } from '../src/figure/models';
import { Inventory, parseInventory } from '../src/player/inventory';
import { ITEMS, type ItemId } from '../src/player/items';

describe('inventário', () => {
  it('começa só com a espada de madeira na mão, com 5 de dano', () => {
    const inventory = new Inventory();
    expect(inventory.equipped('weapon')).toBe('woodenSword');
    expect(Object.keys(inventory.equipment)).toEqual(['weapon']);
    expect(inventory.bag).toEqual([]);
    expect(inventory.damage).toBe(5);
  });

  it('tirar devolve à mochila e vestir troca o item do mesmo espaço', () => {
    const inventory = new Inventory({
      owned: ['woodenSword', 'vikingHelmet', 'knightHelmet'],
      equipped: { weapon: 'woodenSword' },
    });
    inventory.unequip('weapon');
    expect(inventory.bag).toContain('woodenSword');
    expect(inventory.damage).toBe(1);
    inventory.equip('vikingHelmet');
    inventory.equip('knightHelmet');
    expect(inventory.equipped('helmet')).toBe('knightHelmet');
    expect(inventory.bag).toEqual(['woodenSword', 'vikingHelmet']);
    inventory.equip('vikingArmor');
    expect(inventory.equipped('armor')).toBeUndefined();
  });

  it('ignora dados salvos inválidos', () => {
    expect(parseInventory('{')).toEqual(new Inventory()['data']);
    expect(parseInventory(null).owned).toEqual(['woodenSword']);
    const saved = { owned: ['x', 'vikingBoots', 'vikingBoots'], equipped: { helmet: 'vikingBoots', weapon: 'woodenSword' } };
    expect(parseInventory(JSON.stringify(saved))).toEqual({
      owned: ['vikingBoots'],
      equipped: { boots: 'vikingBoots' },
    });
  });

  it('todo item veste o personagem', () => {
    for (const id of Object.keys(ITEMS) as ItemId[]) {
      const inventory = new Inventory({ owned: [id], equipped: {} });
      inventory.equip(id);
      expect(inventory.equipment[ITEMS[id].slot]).toBe(ITEMS[id].pieces);
      expect(createHero(MODELS.adventurer.head, inventory.equipment).chest).toBeDefined();
    }
  });
});
