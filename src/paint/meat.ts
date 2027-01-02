import type { Item } from '../items';
import { SPECIES, type Kind } from '../life/species';
import type { Plot } from '../penguin';
import { juice, mix } from './fruit';

/** Um pedaço de carne, na cor da carne de quem era: bicho de sangue, peixe ou inseto. */
const BIG = ['...oooo..', '..oaaabo.', '.oawaabbo', 'oaaabbbco', 'obabbwwco', '.obbwkwo.', '..occwo..', '...ooo...'];
const SMALL = ['.ooo..', 'oaabo.', 'oabbwo', 'obbwko', '.occo.', '..oo..'];
const TONES: Record<string, Readonly<Record<string, string>>> = {
  meat: { o: '#3a0e18', a: '#e0605a', b: '#b8343c', c: '#7e1f2c', w: '#f6e2d0', k: '#c8a890' },
  fish: { o: '#14304a', a: '#ffc8b4', b: '#f09080', c: '#b85a5c', w: '#dceaf4', k: '#8ab0c8' },
  bug: { o: '#22300e', a: '#dcec8a', b: '#9cc04a', c: '#5e7e28', w: '#f4f0c8', k: '#b8b070' },
};
const tones = (from: Kind) => TONES[SPECIES[from].made] ?? TONES.meat!;

/** `stale` vai de 0, fresca, a 1, desfazendo-se. */
export function drawMeat(plot: Plot, from: Kind, food: number, x: number, y: number, stale: number) {
  const rows = food < 32 ? SMALL : BIG;
  const colors = tones(from);
  const [ox, oy] = [Math.round(x - rows[0]!.length / 2), Math.round(y - rows.length / 2)];
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    const color = colors[c];
    // No fim, vai sumindo aos poucos pelas beiradas.
    if (color && !(stale > 0.85 && (i * 5 + j * 3) % 7 < (stale - 0.85) * 30)) plot(ox + i, oy + j, mix(color, '#4a4a2a', Math.max(0, stale - 0.35) * 1.1));
  }));
}
/** A cor dos farelos de qualquer comida. */
export const crumbs = (item: Item) => (item.type === 'fruit' ? juice(item.of) : item.type === 'meat' ? tones(item.from).b! : '#ffffff');
