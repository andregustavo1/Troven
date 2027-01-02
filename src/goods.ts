import { relics } from './relics';
import { material, staleness, type Item, type LampKey, type Trinket } from './items';
import { drawFruit } from './paint/fruit';
import { drawMeat } from './paint/meat';
import { RAWS, type Art } from './paint/raw';
import type { Plot } from './penguin';
import { drawSoul } from './souls';
import { drawLance, lanceCells } from './spear';

/** O desenho das coisas que se carregam: no chão, na mão, na boca de um bicho e nos espaços da bolsa. */

const O = '#1b1420';
const RESIN: Art = { rows: ['..ooo..', '.oaabo.', 'oabwabo', 'oabbbco', 'obbbcco', '.occco.', '..ooo..'], colors: { o: '#4a2410', a: '#ffd06a', b: '#f09a2a', c: '#b8601a', w: '#fff4c8' } };
const AMBER: Art = { rows: ['...oo...', '..oawo..', '.oawabo.', 'oawabbco', 'oabbbcco', '.obbcco.', '..occo..', '...oo...'], colors: { o: '#1a2a4a', a: '#9af0ff', b: '#4ac0e8', c: '#2a7ab0', w: '#ffffff' } };
const TRINKETS: Record<Trinket, Art> = {
  shell: { rows: ['...o...', '.oobo..', 'obabao.', 'oabcabo', 'oabcabo', '.oabao.', '..ooo..'], colors: { o: '#5a3a5a', a: '#f8d8d8', b: '#e8a0b4', c: '#b86a8a' } },
  feather: { rows: ['.....oo', '...oabo', '..oabbo', '.oabbo.', '.obcbo.', 'owo.o..', 'o......'], colors: { o: '#1a3a4a', a: '#a0f0ff', b: '#4ab8d8', c: '#2a7a9a', w: '#f0ffff' } },
  flower: { rows: ['.aa.aa.', 'abbabba', '.abwba.', 'abwywba', '.abwba.', 'abbabba', '.aa.aa.'], colors: { a: '#7a2a6a', b: '#ff8ad0', w: '#ffd0f0', y: '#ffe06a' } },
  pearl: { rows: ['.ooo.', 'oawbo', 'owabo', 'obbco', '.ooo.'], colors: { o: '#5a5478', a: '#f8f0ff', b: '#d0c8ec', c: '#a098c8', w: '#ffffff' } },
  coin: { rows: ['.oooo.', 'oawabo', 'oaocbo', 'oaocbo', 'oabbbo', '.oooo.'], colors: { o: '#6e4312', a: '#ffe48a', b: '#dca32c', c: '#a8701c', w: '#ffffff' } },
  bell: { rows: ['...o...', '..oao..', '.oawbo.', '.oabbo.', 'oaabbco', 'ooooooo', '...y...'], colors: { o: '#5a3a12', a: '#ffe08a', b: '#e0a838', c: '#b07820', w: '#ffffff', y: '#8a5a1a' } },
};
/** O mapa dobrado: pano claro, um fio vermelho e um risco de caminho. */
const MAP: Art = { rows: ['.ooooooo.', 'owwaawwao', 'owkawwkao', 'owwkakwao', 'orrrrrrro', 'owwkawwao', 'owwwkkxao', 'oaaaaaabo', '.ooooooo.'], colors: { o: '#4a2f22', w: '#f2e2bb', a: '#d9bd8a', b: '#b18d60', k: '#7a5238', r: '#c8343c', x: '#c8343c' } };
/** A lanterna: um vidro numa armação, com o fogo da cor do que a alimenta. */
const LANTERN: Art = { rows: ['..ooo..', '.o...o.', '.ooooo.', 'obbbbbo', 'og...go', 'og...go', 'og...go', 'obbbbbo', '.ooooo.'], colors: { o: '#2a1e1a', b: '#a8804a', g: '#e8f4ff' } };

/** As outras: `f` é fogo, que oscila, e `w` o miolo dele; `g` é a cor dos dois apagados. */
const LANTERNS: Record<Exclude<LampKey, 'ferro'>, Art> = {
  papel: { rows: ['...o...', '..bbb..', '.orrro.', 'orpfpro', 'orfwfro', 'orpfpro', '.orrro.', '..bbb..', '...t...'], colors: { o: '#4a1220', b: '#8a5a2a', r: '#c8323c', p: '#f0705a', t: '#ffc85a', g: '#e08a78' } },
  gelo: { rows: ['..ooo..', '.o...o.', '.sssss.', 'osssaso', 'oaafaao', 'oafwfbo', 'oabwfbo', 'oabbbbo', '.ooooo.'], colors: { o: '#2a4a78', s: '#ffffff', a: '#b8e4f8', b: '#7ab4e0', g: '#4a88c8' } },
  caveira: { rows: ['...c...', '...c...', '.ooooo.', 'oaaaaao', 'offaffo', 'owfafwo', 'oaaoaao', '.oaoao.', '..o.o..'], colors: { o: '#3a2a2a', c: '#8a8094', a: '#e8dcc0', g: '#5a4a48' } },
  concha: { rows: ['..ooo..', '.o...o.', '.oaoao.', 'oabcbao', 'oabcbao', 'oaffcao', 'obfwfbo', '.obfbo.', '..ooo..'], colors: { o: '#5a3058', a: '#f8d8d8', b: '#e8a0b4', c: '#b86a8a', g: '#c890a8' } },
  cristal: { rows: ['...o...', '..obo..', '.ob.bo.', '.oafao.', 'oaffcao', 'oafwfco', 'oaffcco', '.bafcb.', '..bbb..'], colors: { o: '#2a1a4a', b: '#7a8094', a: '#d8b0ff', c: '#7a4ac8', g: '#6a3ab0' } },
};

const hex = (n: number) => `#${((n & 255) << 16 | (n & 0xff00) | ((n >> 16) & 255)).toString(16).padStart(6, '0')}`;

function art(plot: Plot, { rows, colors }: Art, x: number, y: number, edge: boolean) {
  const [ox, oy] = [Math.round(x - rows[0]!.length / 2), Math.round(y - rows.length / 2)];
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    const color = colors[c];
    if (color) plot(ox + i, oy + j, color);
    else if (edge && c === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => colors[rows[j + b!]?.[i + a!] ?? '.'])) plot(ox + i, oy + j, O);
  }));
}

/** O que o material vira no pedestal: só o cabo ou só a ponta, em volta do próprio meio. */
export function drawPiece(plot: Plot, part: 'shaft' | 'tip', of: string, x: number, y: number, angle: number, time: number) {
  const m = material(of);
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const cut = m.head.from - 17;
  const tip = part === 'tip';
  // O meio da peça, contado do meio da lança inteira.
  const middle = tip ? (cut + (relics.has(of) ? 22 : 17)) / 2 : (cut - 24) / 2;
  const [ox, oy] = [Math.round(x - dx * middle), Math.round(y - dy * middle)];
  for (const [px, py, color] of lanceCells(m, m, angle, time, tip)) {
    const along = (px + 0.5) * dx + (py + 0.5) * dy;
    if (tip ? along > cut - 2 : along <= cut && Math.abs((py + 0.5) * dx - (px + 0.5) * dy) < 3.2) plot(ox + px, oy + py, color);
  }
}

/** (x, y) é o meio. `angle` só conta para o que tem ponta. */
export function drawItem(plot: Plot, item: Item, x: number, y: number, angle: number, time: number, edge = false) {
  if (item.type === 'spear') drawLance(plot, x, y, angle, material(item.shaft), material(item.tip), time);
  else if (item.type === 'raw') {
    const part = relics.get(item.of);
    if (!part) art(plot, RAWS[item.of] ?? RAWS.madeira!, x, y, edge);
    else {
      const stem = part.side === 'shaft';
      const seen = new Set<number>();
      drawPiece((u, v, color) => {
        const dx = Math.round((u - x) * (stem ? 0.46 : 0.9)), dy = Math.round((v - y) * (stem ? 0.46 : 0.9));
        const key = dx * 100 + dy;
        if (seen.has(key)) return;
        seen.add(key);
        plot(x + dx, y + dy, color);
      }, part.side, item.of, x, y, -Math.PI / 4, time);
    }
  }
  else if (item.type === 'fruit') drawFruit(plot, item.of, x, y, 1, Math.max(0, staleness(item) - 0.35));
  else if (item.type === 'meat') drawMeat(plot, item.from, item.food, x, y, staleness(item));
  else if (item.type === 'resin') art(plot, RESIN, x, y, edge);
  else if (item.type === 'amber') art(plot, AMBER, x, y, edge);
  else if (item.type === 'soul') drawSoul(plot, item.of, x, y - 6, time, 0.8);
  else if (item.type === 'map') art(plot, MAP, x, y, edge);
  else if (item.type === 'trinket') art(plot, TRINKETS[item.what], x, y, edge);
  else if (item.look && item.look !== 'ferro') {
    const base = LANTERNS[item.look];
    const lit = item.fuel > 0;
    const flick = Math.floor(time * 9) % 3;
    const [fire, off] = [hex(item.color), base.colors.g!];
    art(plot, { rows: base.rows, colors: { ...base.colors, f: lit ? fire : off, w: lit ? '#ffffff' : off } }, x, y, edge);
    if (!lit) return;
    const [ox, oy] = [Math.round(x - 3.5), Math.round(y - 4.5)];
    base.rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'f' && (Math.abs(i - 3) * 2 + j + flick) % 3 === 0) plot(ox + i, oy + j, off); }));
  } else {
    art(plot, LANTERN, x, y, edge);
    if (item.fuel <= 0) return;
    // O fogo dentro do vidro, vivo.
    const flick = Math.floor(time * 9) % 3;
    const [cx, cy] = [Math.round(x - 3.5), Math.round(y - 4.5)];
    const c = hex(item.color);
    for (let i = 2; i <= 4; i++) for (let j = 4; j <= 6; j++) if (i === 3 || j === 6 || (j === 5 && (i + flick) % 2)) plot(cx + i, cy + j, i === 3 && j > 4 ? '#ffffff' : c);
  }
}

/** Meia altura de cada coisa deitada no chão. */
export const lift = (item: Item) => (item.type === 'lantern' || item.type === 'fruit' || item.type === 'meat' || item.type === 'map' ? 4 : item.type === 'spear' ? 2 : item.type === 'raw' ? (RAWS[item.of] ?? RAWS.madeira!).rows.length / 2 - 0.5 : 3);
