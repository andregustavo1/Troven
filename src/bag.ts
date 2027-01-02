import { album, tapAlbum } from './album';
import { drawItem } from './goods';
import type { View } from './input';
import { precious, type Item } from './items';
import type { Hero } from './life/hero';
import type { Plot } from './penguin';
import { drawSoul } from './souls';

/** A bolsa na tela: um botão pequeno e, aberta, uma fileira no alto com os espaços e, à parte, a mão. O jogo não para. */
const ICON = ['.lllllll.', 'lllllllbk', 'bbbbbbbbk', 'bbbggbbbk', 'bkkggkkbk', 'bbbbbbbbk', '.kkkkkkk.'];
const LEATHER: Record<string, string> = { k: '#3a2218', b: '#8a5430', l: '#b5773f', g: '#f0c24a' };
const SLOT = 17, GAP = 1, RING = 11;

function layout({ width, safe }: View, extra: boolean, book=false) {
  const long = SLOT + 7 + 7 * (SLOT + GAP) + 8 + RING * 2;
  const start = Math.round((width - long + safe.left - safe.right) / 2);
  const left = start + SLOT + 7;
  const y = Math.round(safe.top) + 16 + ((extra || book) && width - safe.left - safe.right < long + (extra && book ? 184 : 128) ? 26 : 0);
  return { button: { x: Math.round(width - safe.right - 20), y: Math.round(safe.top) + 15 }, belt: { x: start + (SLOT >> 1), y }, slots: Array.from({ length: 7 }, (_, i) => ({ x: left + i * (SLOT + GAP) + (SLOT >> 1), y })), hand: { x: start + long - RING, y } };
}

/** Um toque aqui é da bolsa? Se for, já faz o que ele pede. */
export function tapBag(view: View, hero: Hero, x: number, y: number, book=false): boolean {
  const { button, slots, hand, belt } = layout(view, !!hero.being.souls?.length, book);
  const has = !!hero.being.souls?.length;
  if (has && Math.abs(x - button.x + 29) < 14.5 && Math.abs(y - button.y) < 14) {
    hero.album = !hero.album;
    hero.bagged = false;
    hero.page = 0;
    return true;
  }
  if (Math.hypot(x - button.x, y - button.y) < (has ? 14.5 : 18)) { hero.album = false; hero.bagged = !hero.bagged; return true; }
  if (hero.album) return tapAlbum(view, hero, x, y);
  if (!hero.bagged || Math.abs(y - hand.y) > 17) return false;
  if (Math.abs(x - hand.x) < RING + 3) { hero.clearHand(); return true; }
  if (Math.abs(x - belt.x) <= SLOT / 2 + 3) { hero.unhook(); return true; }
  const i = slots.findIndex((s) => Math.abs(x - s.x) <= SLOT / 2 + 0.5);
  if (i < 0) return false;
  hero.swap(i);
  return true;
}

export function drawBag(ctx: CanvasRenderingContext2D, view: View, hero: Hero, time: number, book=false) {
  const { button, slots, hand, belt } = layout(view, !!hero.being.souls?.length, book);
  const { being, combat, bagged } = hero;
  const box = (x: number, y: number, w: number, h: number, color: string, alpha = 1) => { ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  // A beira escura está sempre lá, em qualquer fundo.
  ICON.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') box(button.x - 5 + i, button.y - 4 + j, 3, 3, '#120e17', 1); }));
  ICON.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') box(button.x - 4 + i, button.y - 3 + j, 1, 1, LEATHER[c]!, 1); }));
  album(ctx, view, hero, time, button.x - 29, button.y);
  if (!bagged || hero.album) { ctx.globalAlpha = 1; return; }
  // Só o que cabe no espaço aparece: a peça atravessa o quadro na diagonal.
  const within = (cx: number, cy: number, r: number, round: boolean): Plot => (x, y, color, alpha = 1) => {
    const [u, v] = [Math.round(x) - cx, Math.round(y) - cy];
    if (round ? Math.hypot(u, v) > r : Math.abs(u) > r || Math.abs(v) > r) return;
    box(cx + u, cy + v, 1, 1, color, alpha);
  };
  const show = (item: Item, x: number, y: number, r: number, round: boolean) => {
    if (item.type === 'soul') { drawSoul(within(x, y, r, round), item.of, x, y + 1, time, 0.55); return; }
    const slim = item.type === 'spear';
    const back = item.type === 'spear' ? 9 : 0;
    drawItem(within(x, y, r, round), item, x - back, y + back, slim ? -Math.PI / 4 : 0, time);
  };
  // O encaixe da coxa, à parte: uma tira de couro com a argola, e a lanterna. Vazio, mostra a sombra do que cabe ali.
  {
    const { x, y } = belt;
    const h = SLOT >> 1;
    box(x - 1, y - h - 2, 3, 2, LEATHER.g!);
    box(x - h, y - h, SLOT, SLOT, LEATHER.b!, 0.95);
    box(x - h + 1, y - h + 1, SLOT - 2, SLOT - 2, '#2b2233', 0.95);
    const item = being.belt;
    if (item?.type === 'lantern') drawItem(within(x, y, h - 1, false), hero.wick.level > 0.2 ? item : { ...item, fuel: 0 }, x, y, 0, time);
    else drawItem((px, py) => { box(Math.round(px), Math.round(py), 1, 1, '#4a3c52'); }, { type: 'lantern', fuel: 0, color: 0 }, x, y, 0, time);
  }
  for (const [i, { x, y }] of slots.entries()) {
    const h = SLOT >> 1;
    const gold = precious(being.bag[i]);
    box(x - h, y - h, SLOT, SLOT, gold ? '#f6be46' : '#8d8aa3', gold ? 1 : 0.85);
    if (gold) {
      const start = (Math.floor(time * 10) + i * 5) % (SLOT - 2);
      box(x - h + start, y - h, 3, 1, '#fff6bd');
      box(x + h - start - 2, y + h, 3, 1, '#fff6bd');
    }
    box(x - h + 1, y - h + 1, SLOT - 2, SLOT - 2, '#2b2233', 0.92);
    const item = being.bag[i];
    if (item) show(item, x, y, h - 1, false);
  }
  const held: Item | null = being.carry ?? (being.spear && combat.owned ? { type: 'spear', ...being.spear } : null);
  for (let v = -RING; v <= RING; v++) {
    const half = Math.floor(Math.sqrt((RING + 0.4) ** 2 - v * v));
    box(hand.x - half, hand.y + v, half * 2 + 1, 1, precious(held) ? '#fbc84d' : '#bcdbec', 0.95);
    const inner = Math.abs(v) < RING - 1 ? Math.floor(Math.sqrt((RING - 0.9) ** 2 - v * v)) : -1;
    if (inner >= 0) box(hand.x - inner, hand.y + v, inner * 2 + 1, 1, '#2b2233');
  }
  if (held) show(held, hand.x, hand.y, RING - 2, true);
  ctx.globalAlpha = 1;
}
