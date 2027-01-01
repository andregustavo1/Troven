import type { RegionKey } from '../world/atlas';
import { YEAR, summerAt } from '../world/sky';
import { chance, wave } from '../world/random';
import type { Picture } from './room';
import { LIT, as, dither, ramp, type Ramp } from './surface';
import { THEMES } from './themes';

/**
 * As cores da época do ano. A sala é pintada uma vez só, com as cores de sempre; aqui as folhas, o mato e a neve trocam de
 * cor aos poucos, em manchas que crescem e encolhem com os dias. Nada disto muda o chão em que se pisa.
 */
const STEPS = 16;
/** Em que altura do ano está o mundo: as salas prontas valem enquanto isto não muda. */
export const turnOf = (time: number) => Math.floor((((time / YEAR) % 1) + 1) % 1 * STEPS);

const LEAVES: readonly Ramp[] = [ramp('#1f4a2c #35752f #62a83c #b4dc62'), ramp('#22301f #3d5430 #6d8444 #a5b766'), ramp('#24452c #3f7036 #74a43c #c4dc6a')];
const SNOWS: readonly Ramp[] = [ramp('#8fa6d0 #c3d3ec #eaf1fb #ffffff')];
const GOLD = ramp('#7a3320 #b85a26 #e0923a #f8d070'), RUST = ramp('#5c2420 #94382a #cc5a34 #f09a54'), FRESH = ramp('#2c6a3a #4fa044 #8fd052 #e0f48a');
const FROST = ramp('#6c8cae #a3c0d8 #d8e8f2 #ffffff'), TUNDRA = ramp('#3c5240 #5f7a4a #8ea45a #c8d488'), THAWED = ramp('#4a5048 #6c7a54 #98a860 #d4dc90');

interface Shift { from: readonly Ramp[]; to: Ramp; share: number; seed: number; open: number }
function shifts(region: RegionKey, turn: number): Shift[] {
  const at = ((turn + 0.5) / STEPS);
  const summer = summerAt(at * YEAR);
  const peak = (k: number) => Math.max(0, Math.cos(2 * Math.PI * (at - k)));
  const [spring, fall, winter] = [peak(0.125), peak(0.625), Math.max(0, -summer)];
  const { cover, floor } = THEMES[region];
  const out: Shift[] = [];
  const add = (from: readonly Ramp[], to: Ramp, share: number, seed: number, open = 0.3) => { if (share > 0.03) out.push({ from, to, share, seed, open }); };
  if (region === 'forest' || region === 'swamp' || region === 'canopy' || region === 'plains') {
    const green = [cover.colors, floor.colors, ...LEAVES];
    const k = region === 'swamp' ? 0.55 : region === 'plains' ? 0.7 : 1;
    add(green, FROST, winter * 0.8 * k, 31, 0.5);
    add(green, RUST, fall * 0.5 * k, 32);
    add(green, GOLD, fall * 1.1 * k, 33);
    add(green, FRESH, spring * 0.7 * k, 34);
  } else if (cover.kind === 'snow') {
    const k = region === 'peaks' ? 0.3 : region === 'coast' ? 0.6 : 0.7;
    add([cover.colors, ...SNOWS], summer > 0.2 ? TUNDRA : THAWED, Math.max(0, summer * 0.85 + spring * 0.25) * k, 35, 0.5);
  } else if (region === 'ruins') add([cover.colors], FROST, winter * 0.32, 36, 0.6);
  // Depois do fogo, o verde volta na primavera e no verão.
  else if (region === 'ashwood') add([cover.colors], FRESH, (spring * 0.6 + Math.max(0, summer) * 0.5) * 0.6, 37, 0.5);
  return out;
}

/** Veste a pintura com a época, aos pedaços. */
export function* dress(pic: Picture, region: RegionKey, turn: number): Generator<void, Picture> {
  const list = shifts(region, turn);
  if (!list.length) return pic;
  // De cada cor, a que escala e a que degrau ela pertence, para cada troca.
  const tables = list.map(({ from, to }) => {
    const table = new Map<number, number>();
    for (const r of from) r.forEach((c, i) => table.set(c & 0xffffff, as(to[Math.min(to.length - 1, i)]!, LIT)));
    return table;
  });
  const { width, height, open } = pic;
  const cols = Math.ceil(width / 8);
  for (const px of [pic.back, pic.front]) {
    const old = px.slice();
    for (let y = 0; y < height; y++) {
      if (y % 48 === 47) yield;
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const c = old[i]!;
        if (c >>> 24 !== LIT) continue;
        const rgb = c & 0xffffff;
        for (let k = 0; k < list.length; k++) {
          const next = tables[k]!.get(rgb);
          if (next === undefined) continue;
          // O branco puro também é de outras coisas: só conta como neve se houver neve encostada embaixo.
          if (rgb === 0xffffff && !(near(pic.back, i + width, tables[k]!) || near(pic.back, i + width * 2, tables[k]!) || near(px, i - 1, tables[k]!) || near(px, i + 1, tables[k]!))) continue;
          const { share, seed, open: needs } = list[k]!;
          if (open[(y >> 3) * cols + (x >> 3)]! < needs && open[Math.max(0, (y >> 3) - 2) * cols + (x >> 3)]! < needs) continue;
          const patch = wave(x / 23 + wave(y / 17, seed) * 1.5, seed) * 0.62 + wave(x / 7 + y / 9, seed + 4) * 0.26 + chance(x >> 1, y >> 1, seed) * 0.12;
          if (patch + (dither(x, y) - 0.5) * 0.08 > 0.14 + share * 0.72) continue;
          px[i] = next;
          break;
        }
      }
    }
  }
  return pic;
}
const near = (px: Uint32Array, i: number, table: Map<number, number>) => { const c = px[i]; return c !== undefined && (c & 0xffffff) !== 0xffffff && table.has(c & 0xffffff); };
