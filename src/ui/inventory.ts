import type { FigureParts, Slot } from '../figure/hero';
import type { Inventory } from '../player/inventory';
import { ITEMS, type ItemId } from '../player/items';
import { Portrait } from './portrait';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const SLOTS: [Slot, string][] = [
  ['helmet', 'Capacete'],
  ['armor', 'Armadura'],
  ['boots', 'Bota'],
  ['weapon', 'Arma'],
];
/** Espaços mostrados na mochila; cresce se houver mais itens. */
const BAG_CELLS = 12;
const TURN_SPEED = 0.012;

/** Tela de inventário: tocar na mochila veste, tocar no espaço tira. */
export class InventoryScreen {
  private readonly screen = el('inventory');
  private readonly button = el('inventory-button');
  private readonly slots = el('slots');
  private readonly bag = el('bag');
  private readonly info = el('item-info');
  private readonly damage = el('damage');
  private readonly canvas = el<HTMLCanvasElement>('portrait');
  /** Criado só ao abrir, para não custar nada a quem não abre. */
  private portrait?: Portrait;

  constructor(
    private readonly inventory: Inventory,
    private readonly parts: () => FigureParts,
  ) {
    this.button.addEventListener('click', () => this.toggle(!!this.screen.hidden));
    el('inventory-close').addEventListener('click', () => this.toggle(false));
    this.screen.addEventListener('click', (e) => {
      if (e.target === this.screen) this.toggle(false);
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyI' && !e.repeat) this.toggle(!!this.screen.hidden);
      if (e.code === 'Escape') this.toggle(false);
    });

    let last: number | null = null;
    this.canvas.addEventListener('pointerdown', (e) => {
      last = e.clientX;
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (last === null || !this.portrait) return;
      this.portrait.turn += (e.clientX - last) * TURN_SPEED;
      last = e.clientX;
    });
    this.canvas.addEventListener('lostpointercapture', () => (last = null));
  }

  get open() {
    return !this.screen.hidden;
  }

  /** Chamar a cada quadro. */
  update(dt: number) {
    if (this.open) this.portrait?.render(dt);
  }

  private toggle(open: boolean) {
    this.screen.hidden = !open;
    this.button.setAttribute('aria-expanded', String(open));
    (document.activeElement as HTMLElement | null)?.blur();
    if (!open) return;
    if (this.portrait) this.portrait.wear(this.parts());
    else this.portrait = new Portrait(this.canvas, this.parts());
    this.show(this.inventory.equipped('weapon'));
  }

  private show(id?: ItemId) {
    const { inventory } = this;
    this.slots.replaceChildren(
      ...SLOTS.map(([slot, label]) => {
        const item = inventory.equipped(slot);
        const cell = this.cell(item, () => {
          inventory.unequip(slot);
          this.changed(item);
        });
        if (!item) cell.textContent = label;
        cell.setAttribute('aria-label', item ? `${label}: ${ITEMS[item].name}. Tirar` : `${label}: vazio`);
        return cell;
      }),
    );

    const { bag } = inventory;
    this.bag.replaceChildren(
      ...Array.from({ length: Math.max(BAG_CELLS, bag.length) }, (_, i) => {
        const item = bag[i] as ItemId | undefined;
        const cell = this.cell(item, () => {
          inventory.equip(item!);
          this.changed(item);
        });
        if (item) cell.setAttribute('aria-label', `${ITEMS[item].name}. Vestir`);
        return cell;
      }),
    );

    this.damage.textContent = String(inventory.damage);
    const item = id && ITEMS[id];
    this.info.textContent = item ? item.name + (item.damage ? ` · ${item.damage} de dano` : '') : '';
  }

  private changed(item?: ItemId) {
    this.portrait!.wear(this.parts());
    this.show(item);
  }

  private cell(item: ItemId | undefined, onClick: () => void) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cell';
    cell.disabled = !item;
    if (item) {
      const image = new Image();
      image.src = this.portrait!.icon(ITEMS[item]);
      image.alt = '';
      image.draggable = false;
      cell.append(image);
      cell.addEventListener('click', onClick);
    }
    return cell;
  }
}
