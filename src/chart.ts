import { pack } from './paint/surface';
import type { View } from './input';
import { THEMES } from './paint/themes';
import { BURROWS, DOORS, ROOMS, plan, type Landmark, type RoomPlan } from './world/atlas';

/**
 * O mapa de pano: aberto na tela, mostra só as salas por onde quem o segura já passou, com a cor de cada região, as
 * passagens que dão no desconhecido e onde ele está agora. Sem palavras e sem números; o jogo não para.
 */
const CELL = { w: 7, h: 8 };
const ACROSS = Math.max(...ROOMS.map((r) => r.x + r.w)), DOWN = Math.max(...ROOMS.map((r) => r.y + r.h));
const PAPER = { ink: '#4a2f22', old: '#c9a878', page: '#e6cfa0', light: '#f2e2bb', worn: '#b18d60' };

/** Um desenho miúdo para o que marca uma sala. */
const SIGNS: Partial<Record<Landmark, string[]>> = {
  forge: ['..#..', '.##..', '.###.', '##.##', '.###.'],
  throne: ['#.#.#', '#####', '#####'],
  igloos: ['.###.', '#####', '##.##'],
  camp: ['..#..', '.###.', '##.##'],
  lighthouse: ['.#.', '###', '.#.', '.#.', '###'],
  bigTree: ['.###.', '#####', '.###.', '..#..', '..#..'],
  meteor: ['..##', '.###', '#.##', '#...'],
  wreck: ['..#..', '..##.', '#.#.#', '.###.'],
  crystalHeart: ['..#..', '.###.', '.###.', '..#..'],
  ribcage: ['#.#.#', '#.#.#', '.###.'],
  ark: ['.#.#.', '.#.#.', '#####', '.###.'],
  pier: ['#####', '#.#.#', '#.#.#'],
  city: ['.#.#.', '#####', '#.#.#'],
  vents: ['..#..', '.#.#.', '.###.', '#####'],
  whale: ['##...', '####.', '#.###', '....#'],
  rails: ['.###.', '#####', '.#.#.'],
  eldercap: ['.###.', '#####', '..#..', '..#..'],
  queen: ['#.#.#', '.###.', '#####', '.###.'],
  bloom: ['.#.#.', '##.##', '.#.#.', '..#..'],
  treehouse: ['..#..', '.###.', '##.##', '.#.#.'],
  windmill: ['#...#', '.#.#.', '..#..', '.###.', '.###.'],
  observatory: ['....#', '.###.', '#####', '#####'],
  monoliths: ['#####', '#.#.#', '#.#.#'],
  hamlet: ['#...#', '#.#.#', '#####'],
  sprout: ['.#.#.', '..#..', '..#..'],
  colossus: ['#.#..', '####.', '######', '####.'],
  hourglass: ['#####', '.###.', '..#..', '.###.', '#####'],
  oasis: ['##.##', '..#..', '..#..', '.###.'],
  tomb: ['..#..', '.###.', '#####'],
};
/** Regiões que se reconhecem mais pela cor do que brilha nelas que pela do chão. */
const BY_ACCENT: readonly string[] = ['crystal', 'temple', 'volcano', 'fungi', 'hive'];
const hex = (n: number, k: number) => `rgb(${[n & 255, (n >> 8) & 255, (n >> 16) & 255].map((v) => Math.round(Math.min(255, v * k))).join()})`;
const INKS = new Map<string, { fill: string; edge: string; low: string }>();
function inkOf({ region }: RoomPlan) {
  let c = INKS.get(region);
  if (!c) {
    const { rock, cover, accent } = THEMES[region];
    const tone = BY_ACCENT.includes(region) ? accent[1]! : region === 'reef' || region === 'abyss' ? THEMES[region].sky[2]! : region === 'ruins' || region === 'bones' || region === 'mine' ? rock[4]! : region === 'ashwood' ? pack('#8c7c84') : region === 'salt' ? cover.colors[0]! : cover.colors[1]!;
    INKS.set(region, (c = { fill: hex(tone, 1), edge: hex(rock[1]!, 1), low: hex(tone, 0.82) }));
  }
  return c;
}

export function drawChart(ctx: CanvasRenderingContext2D, view: View, known: ReadonlySet<string>, at: { room: string; u: number; v: number }, time: number, unfold: number) {
  const { width, height, safe } = view;
  const [w, h] = [ACROSS * CELL.w + 18, DOWN * CELL.h + 16];
  const left = Math.round((width + safe.left - safe.right - w) / 2);
  const top = Math.round((height - h) / 2);
  const box = (x: number, y: number, bw: number, bh: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); };
  ctx.globalAlpha = 1;
  // Desenrola do meio para os lados, com a beira gasta.
  const half = Math.round((w / 2) * Math.min(1, unfold));
  const mid = left + Math.round(w / 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(mid - half, 0, half * 2, height);
  ctx.clip();
  for (let x = 0; x < w; x++) {
    const ragged = (x * 37) % 11 < 3 ? 1 : 0;
    box(left + x, top + ragged, 1, h - ragged * 2, PAPER.worn);
    box(left + x, top + ragged + 1, 1, h - ragged * 2 - 2, x < 1 || x > w - 2 ? PAPER.worn : PAPER.page);
  }
  for (const fold of [0.25, 0.5, 0.75]) { box(left + w * fold, top + 2, 1, h - 4, PAPER.old); box(left + w * fold + 1, top + 2, 1, h - 4, PAPER.light); }
  for (let i = 0; i < 46; i++) box(left + 4 + ((i * 7919) % (w - 8)), top + 4 + ((i * 104729) % (h - 8)), 1 + (i % 2), 1, PAPER.old);

  const [ox, oy] = [left + 9, top + 8];
  const rect = (r: RoomPlan) => ({ x: ox + r.x * CELL.w, y: oy + r.y * CELL.h, w: r.w * CELL.w, h: r.h * CELL.h });
  for (const r of ROOMS) {
    if (!known.has(r.id)) continue;
    const q = rect(r);
    const { fill, edge, low } = inkOf(r);
    box(q.x, q.y, q.w, q.h, edge);
    box(q.x + 1, q.y + 1, q.w - 1, q.h - 1, fill);
    box(q.x + 1, q.y + q.h - 2, q.w - 1, 1, low);
    const wet = r.water ?? r.lava;
    if (wet !== undefined) { const line = Math.round(q.h * wet); for (let y = line; y < q.h - 1; y++) for (let x = 1 + ((y + line) % 2); x < q.w; x += 2) box(q.x + x, q.y + y, 1, 1, r.lava ? '#e8642a' : '#3a78b0'); }
    const sign = (r.has ?? []).map((k) => SIGNS[k]).find(Boolean);
    if (sign) { const [sx, sy] = [Math.round(q.x + (q.w - sign[0]!.length) / 2) + 1, Math.round(q.y + (q.h - sign.length) / 2)]; sign.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') box(sx + i, sy + j, 1, 1, PAPER.ink); })); }
  }
  // As passagens: abertas entre duas salas conhecidas; um traço que se perde quando o outro lado ainda não foi visto.
  for (const [a, b, k = 0.5] of DOORS) {
    const [ka, kb] = [known.has(a), known.has(b)];
    if (!ka && !kb) continue;
    const [p, q] = [plan(a), plan(b)];
    const side = p.x + p.w === q.x || q.x + q.w === p.x;
    const [lo, hi] = side ? [Math.max(p.y, q.y), Math.min(p.y + p.h, q.y + q.h)] : [Math.max(p.x, q.x), Math.min(p.x + p.w, q.x + q.w)];
    const along = lo + Math.min(0.999, Math.max(0.001, k)) * (hi - lo);
    const line = side ? Math.max(p.x, q.x) : Math.max(p.y, q.y);
    const [x, y] = side ? [ox + line * CELL.w, Math.round(oy + (Math.floor(along) + 0.62) * CELL.h)] : [Math.round(ox + along * CELL.w), oy + line * CELL.h];
    if (ka && kb) { box(x - (side ? 0 : 1), y - (side ? 1 : 0), side ? 1 : 3, side ? 3 : 1, PAPER.light); continue; }
    const here = ka ? p : q;
    const out = (side ? here.x < (ka ? q : p).x : here.y < (ka ? q : p).y) ? 1 : -1;
    for (const d of [1, 3]) box(side ? x + d * out - (out < 0 ? 1 : 0) : x, side ? y : y + d * out - (out < 0 ? 1 : 0), 1, 1, PAPER.ink);
  }
  for (const [a, b] of BURROWS) if (known.has(a) && known.has(b)) for (const [id, other] of [[a, b], [b, a]] as const) {
    const [q, o] = [rect(plan(id)), rect(plan(other))];
    box(o.x > q.x ? q.x + q.w - 2 : q.x + 2, q.y + q.h - 3, 1, 1, PAPER.ink);
  }
  // Ele: um pinguinzinho de cachecol.
  const here = rect(plan(at.room));
  const [px, py] = [Math.round(here.x + 2 + at.u * (here.w - 4)), Math.round(here.y + 2 + at.v * (here.h - 4)) - (Math.sin(time * 4) > 0 ? 1 : 0)];
  box(px - 2, py - 4, 5, 7, PAPER.light);
  box(px - 1, py - 3, 3, 5, '#15131c');
  box(px - 1, py - 1, 3, 1, '#e0343c');
  box(px + 1, py - 3, 1, 1, '#ffffff');
  box(px - 1, py + 2, 3, 1, '#f09a2a');
  ctx.restore();
  for (const s of [-1, 1]) if (half < w / 2 || unfold < 1) box(mid + s * half - 1, top, 3, h, PAPER.worn);
}
