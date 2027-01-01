import type { View } from './input';
import { LEDGE, ROCK } from './terrain';
import { BURROWS, DOORS, ROOMS, plan, type Landmark, type RegionKey, type RoomPlan } from './world/atlas';
import { MINIS } from './world/minis';
import { chance } from './world/random';

/**
 * O mapa de pano: aberto na tela, mostra só as salas por onde quem o segura já passou, cada uma em miniatura, com o relevo que
 * tem de verdade, as cores e as plantas da região e o que a marca; as passagens que dão no desconhecido; e onde ele está agora.
 * Sem palavras e sem números; o jogo não para. Com pouco conhecido, as salas aparecem maiores.
 */
const CELLS = [[12, 12], [10, 10], [8, 9], [7, 8]] as const;
/** Pontos de uma tela em cada miniatura guardada. */
export const FINE = 12;
const ACROSS = Math.max(...ROOMS.map((r) => r.x + r.w)), DOWN = Math.max(...ROOMS.map((r) => r.y + r.h));
const [PAGE_W, PAGE_H] = [ACROSS * 7 + 18, DOWN * 8 + 16];
const PAPER = { ink: '#4a2f22', old: '#c9a878', page: '#e6cfa0', light: '#f2e2bb', worn: '#b18d60' };
const EDGE = '#1f1620';

/** As tintas dos desenhos miúdos. */
const TINTS: Record<string, string> = {
  k: '#1c1622', w: '#fffaf0', g: '#a9a3b6', d: '#574f63', r: '#dc443c', o: '#f4862a', y: '#ffdb5c', n: '#7a4a2c', t: '#cf9f64',
  l: '#62bc50', e: '#2f7442', b: '#3f86cc', c: '#86ecee', p: '#9a5ce4', m: '#ec74bc', s: '#efe6cc',
};
/** Um desenho miúdo para o que marca uma sala. */
const SIGNS: Partial<Record<Landmark, string[]>> = {
  wreck: ['..w....', '..ww...', 'n.wwr.n', 'nnnnnnn', '.ttttt.'],
  lighthouse: ['.yyy.', '.ryr.', '.www.', '.rrr.', '.www.', 'ggggg'],
  bridge: ['n.....n', 'nn...nn', 'ntnnntn', 'n.ttt.n'],
  camp: ['...o...', '..tto..', '.ttttt.', 'ttnnntt'],
  idol: ['.ggg.', 'gygyg', 'ggggg', '.gdg.', 'ddddd'],
  nest: ['.sss.s.', 'ssssss.', 'tntntnt', '.nntnn.'],
  igloos: ['..www..', '.wcwcw.', 'wwwwwww', 'wwwddww'],
  market: ['rwrwrwr', 'rwrwrwr', 'n.....n', 'ntttttn'],
  hearth: ['..o..', '.oyo.', '.yyy.', 'nnnnn'],
  gate: ['ggggg', 'gdgdg', 'gdydg', 'gdgdg', 'gdgdg'],
  statues: ['..g..', '.ggg.', '..g..', '.ggg.', 'ddddd'],
  throne: ['y.y.y', 'yyyyy', 'rryrr', 'rrrrr', 'y...y'],
  tower: ['g.g.g', 'ggggg', '.gyg.', '.ggg.', 'ggggg'],
  totem: ['r.r', '.o.', 'roo', 'oyo', '.n.', '.n.'],
  arena: ['d.....d', 'gd...dg', 'ggdddgg', '.ggggg.'],
  graves: ['.g...', '.ggg.', '.gdg.', '.ggg.', 'lllll'],
  lake: ['.ccccc.', 'bbcbbbb', '.bbbcb.'],
  torii: ['rrrrrrr', '.r...r.', 'rrrrrrr', '.r...r.', '.r...r.'],
  clock: ['.yyy.', 'ywdwy', 'ywddy', 'ywwwy', '.yyy.'],
  shrine: ['..y..', '.ggg.', 'ggggg', '.gog.', '.ggg.'],
  bigTree: ['..lll..', '.lleel.', 'lleelll', '.eeeee.', '...n...', '..nnn..'],
  bamboo: ['l.l.l', 'e.l.e', 'l.e.l', 'l.l.e', 'e.l.l'],
  giant: ['.sss.', 'sdsds', 'sssss', '.s.s.'],
  drowned: ['d...d', 'ddgdd', 'gdddg', '.bbb.', 'b.b.b'],
  spears: ['g...g', '.n.n.', '..n..', '.n.n.', 'n...n'],
  mural: ['ttttt', 'trtyt', 'tttot', 'tbttt', 'ttttt'],
  ribcage: ['s.s.s.s', 's.s.s.s', '.s.s.s.', 'sssssss'],
  geyser: ['.w.w.', '..w..', '.www.', '..c..', 'ddcdd'],
  meteor: ['....oy', '...oy.', '.ddo..', 'dpdd..', 'dddd..'],
  crystalHeart: ['..c..', '.cwc.', 'ccwcc', '.ccc.', '..c..'],
  web: ['w..w..w', '.w.w.w.', 'www.www', '.w.w.w.', 'w..w..w'],
  forge: ['..o..', '.oyo.', 'ooyoo', 'dddddd', '.ddd.', '.ddd.'],
  pier: ['nnnnnnn', '.n.n.n.', 'bnbnbnb', 'b.b.b.b'],
  ark: ['..tt...', '..ttt..', 'nnnnnnn', '.nnnnn.'],
  saltmen: ['w...w', 'w.w.w', 'wwwww', 'w.w.w'],
  city: ['..c....', 'c.g.c.g', 'g.g.g.g', 'gcggggg'],
  vents: ['..d.d..', '...d...', '..ooo..', '.ddodd.', 'ddddddd'],
  whale: ['.....b.b', 'bbbb..b.', 'bwbbbbb.', '.cccbb..'],
  bell: ['..y..', '.yyy.', '.yyy.', 'yyyyy', '..n..'],
  lift: ['d.d.d', 'ddddd', 'n...n', 'n.y.n', 'nnnnn'],
  rails: ['.ggggg.', '.ddddd.', '..y.y..', 'nnnnnnn'],
  cavein: ['..g...', '.ggd..', 'ggdgg.', 'gdggdg'],
  drill: ['gg....', 'ggyy..', 'ggyyyg', 'ggyy..', 'gg....'],
  eldercap: ['..mmm..', '.mwmmw.', 'mmmmmmm', '..sss..', '..sss..'],
  ring: ['..m..', 'm...m', '.....', 'm...m', '..m..'],
  queen: ['y.y.y', 'yyyyy', '.odo.', 'odood', '.odo.'],
  honeyfall: ['ooooo', 'yoyoy', 'y.y.y', 'y.y..', 'yyyyy'],
  treehouse: ['..rrr..', '.rrrrr.', '.tytyt.', 'ttttttt', '...n...'],
  bloom: ['.m.m.', 'mmymm', '.mym.', '..l..', '.lle.'],
  windmill: ['w...w', '.w.w.', '..r..', '.wtw.', 'wtttw', '..t..'],
  balloon: ['.ror.', 'rorro', 'rorro', '.ror.', '..n..', '.ttt.'],
  monoliths: ['dd...dd', 'ddddddd', 'dd.d.dd', 'dd.d.dd'],
  observatory: ['....yw', '..ddy.', '.ddgd.', 'ggggg.', 'gdddg.'],
  watch: ['nnnnn', 'n.y.n', 'nnnnn', '.n.n.', 'n...n'],
  hamlet: ['..d...', 'dddd..', 'dnyd.r', 'dnnnrn', 'dnnnnn'],
  sprout: ['l.l', '.l.', 'lll', '.l.', 'nnn'],
  fulgur: ['..y..', '.yy..', 'yyyy.', '..yy.', '.y...'],
  colossus: ['tt.....', 'tttt.t.', 'tdttttt', 'ttttttt'],
  tomb: ['...y...', '..yyt..', '.yyttt.', 'yyydttt'],
  oasis: ['ll.ll', '.lnl.', '..n..', 'cccnc', '.bbb.'],
  hourglass: ['ttttt', '.yyy.', '..y..', '.c.c.', '.yyy.', 'ttttt'],
};
/** A cara de cada região: o alto e o baixo do céu, o fundo das cavernas, a rocha, o que a cobre e o que nasce nela. */
const LOOKS: Record<RegionKey, { high: string; sky: string; cave: string; rock: string; top: string; often: number; grows: string[][] }> = {
  coast: { high: '#f6d2aa', sky: '#a4cbe0', cave: '#2c4668', rock: '#4d6a94', top: '#f6fbff', often: 0.1, grows: [['n', 'n'], ['g']] },
  reef: { high: '#7fd0c4', sky: '#3a93b0', cave: '#1b4a6e', rock: '#2f7088', top: '#f5dda4', often: 0.22, grows: [['m.m', 'mmm', '.m.'], ['o', 'o']] },
  village: { high: '#f4b48a', sky: '#8f84c0', cave: '#3a3566', rock: '#575c98', top: '#ffffff', often: 0.1, grows: [['y', 'n']] },
  valley: { high: '#d4ecf4', sky: '#7fb2d8', cave: '#2f4a70', rock: '#5b83ad', top: '#eaf6ff', often: 0.12, grows: [['g'], ['c']] },
  peaks: { high: '#eef3fa', sky: '#9db6dc', cave: '#414f78', rock: '#7c8fbc', top: '#ffffff', often: 0.12, grows: [['w', 'c']] },
  forest: { high: '#dcebb4', sky: '#7fb59a', cave: '#24402f', rock: '#4f5a38', top: '#5fae4e', often: 0.3, grows: [['.e.', '.e.', 'eee', 'eee', '.n.'], ['e', 'e']] },
  swamp: { high: '#c4c080', sky: '#6e8a5e', cave: '#26382c', rock: '#4c4a30', top: '#8aa43c', often: 0.3, grows: [['n', 'e', 'e'], ['l']] },
  ruins: { high: '#f4ca90', sky: '#cc8c6c', cave: '#4e3a3e', rock: '#8a6a5a', top: '#d0ae7c', often: 0.16, grows: [['s', 's', 's'], ['s']] },
  bones: { high: '#e0d4be', sky: '#a3958c', cave: '#3c3440', rock: '#7d7064', top: '#efe5cc', often: 0.2, grows: [['s..', 's.s', 's.s'], ['s']] },
  volcano: { high: '#a8453a', sky: '#5a2632', cave: '#3a1822', rock: '#4e2c32', top: '#ec6a2c', often: 0.16, grows: [['y', 'o'], ['o']] },
  crater: { high: '#8878c0', sky: '#453c78', cave: '#2a2450', rock: '#4c4678', top: '#74e4dc', often: 0.18, grows: [['c', 'c'], ['p']] },
  crystal: { high: '#7a58c8', sky: '#4a3288', cave: '#2c1a5c', rock: '#5a3ca0', top: '#bc90ff', often: 0.28, grows: [['c', 'p', 'p'], ['m', 'p'], ['c']] },
  temple: { high: '#c07848', sky: '#8a4e34', cave: '#5a3426', rock: '#9a5c38', top: '#f4b85c', often: 0.14, grows: [['y', 'o']] },
  salt: { high: '#fff0e4', sky: '#eebcb8', cave: '#86627a', rock: '#caa0a4', top: '#fff8f2', often: 0.12, grows: [['w', 'w'], ['w']] },
  abyss: { high: '#1c5478', sky: '#0f3050', cave: '#0a1e3c', rock: '#1c4662', top: '#4ae0cc', often: 0.16, grows: [['c'], ['b', 'b']] },
  mine: { high: '#6a4a3c', sky: '#4a342c', cave: '#33241f', rock: '#6e4c34', top: '#d4a050', often: 0.14, grows: [['n', 'n', 'n'], ['y', 'n']] },
  fungi: { high: '#5a4488', sky: '#3c2e64', cave: '#281e46', rock: '#4a3a6a', top: '#e47ec4', often: 0.3, grows: [['mmm', 'mwm', '.s.'], ['o', 's'], ['m']] },
  hive: { high: '#d8962c', sky: '#96601a', cave: '#623810', rock: '#b8741c', top: '#ffd64e', often: 0.2, grows: [['y'], ['o', 'o']] },
  canopy: { high: '#d4f2c8', sky: '#78c49a', cave: '#2c5a3a', rock: '#6a5230', top: '#5cc864', often: 0.34, grows: [['l', 'l'], ['m', 'l'], ['l']] },
  plains: { high: '#fdeaa8', sky: '#a8d8ec', cave: '#6a5a34', rock: '#9a7a44', top: '#ecce54', often: 0.3, grows: [['y', 't'], ['r', 'l']] },
  ashwood: { high: '#c4b8bc', sky: '#8a808e', cave: '#38323c', rock: '#5a5058', top: '#d4cccc', often: 0.24, grows: [['d.d', '.dd', '.d.', '.d.'], ['d', 'd']] },
  dunes: { high: '#ffd896', sky: '#f4945e', cave: '#7a4228', rock: '#d08c4a', top: '#ffe392', often: 0.08, grows: [['e.e', 'eee', '.e.'], ['s']] },
};

/** Abre uma miniatura: um número por ponto (ar livre, rocha, patamar, fundo de caverna). */
export const OPEN = 0, INSIDE = 3;
const GRIDS = new Map<string, Uint8Array>();
function gridOf({ id, w, h }: RoomPlan) {
  let g = GRIDS.get(id);
  if (!g) {
    g = new Uint8Array(w * h * FINE * FINE);
    let i = 0;
    for (const [, kind, run] of (MINIS[id] ?? '').matchAll(/([a-d])([0-9]*)/g)) { const n = Number(run || 1); g.fill(kind!.charCodeAt(0) - 97, i, i + n); i += n; }
    GRIDS.set(id, g);
  }
  return g;
}

type Box = (x: number, y: number, w: number, h: number, color: string) => void;
interface Sheet { w: number; h: number; x0: number; y0: number }
/** O maior tamanho em que tudo o que se conhece cabe na folha. */
function sheetOf(known: ReadonlySet<string>): Sheet {
  const seen = ROOMS.filter((r) => known.has(r.id));
  const [x0, y0] = [Math.min(...seen.map((r) => r.x)), Math.min(...seen.map((r) => r.y))];
  const [x1, y1] = [Math.max(...seen.map((r) => r.x + r.w)), Math.max(...seen.map((r) => r.y + r.h))];
  const [w, h] = CELLS.find(([cw, ch]) => (x1 - x0) * cw <= PAGE_W - 30 && (y1 - y0) * ch <= PAGE_H - 22) ?? CELLS[CELLS.length - 1]!;
  if (w === 7) return { w, h, x0: 9, y0: 8 };
  return { w, h, x0: Math.round((PAGE_W - (x1 - x0) * w) / 2 - x0 * w), y0: Math.round((PAGE_H - (y1 - y0) * h) / 2 - y0 * h) };
}

/** Uma sala em miniatura. */
function paintRoom(box: Box, r: RoomPlan, x0: number, y0: number, w: number, h: number) {
  const look = LOOKS[r.region];
  const grid = gridOf(r);
  const [gw, gh] = [r.w * FINE, r.h * FINE];
  const at = (x: number, y: number) => (y < 0 ? OPEN : grid[Math.min(gh - 1, Math.floor(((y + 0.5) * gh) / h)) * gw + Math.min(gw - 1, Math.floor(((x + 0.5) * gw) / w))]!);
  const wet = r.water ?? r.lava;
  const line = wet === undefined ? h : Math.round(h * wet);
  const horizon = h * 0.55;
  const seed = r.x * 31 + r.y * 7;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = at(x, y);
    let color = k === ROCK ? (at(x, y - 1) !== ROCK && y > 0 ? look.top : look.rock) : k === LEDGE ? look.top : k === INSIDE ? look.cave : y + ((x & 1) ? 0.5 : 0) < horizon ? look.sky : look.high;
    if (k !== ROCK && y >= line) color = r.lava !== undefined ? (y === line ? '#ffd257' : '#ee5a24') : y === line ? '#a6ecf4' : (x + y) & 1 || r.region === 'abyss' ? (r.region === 'abyss' || r.region === 'reef' ? color : '#3a86bc') : '#2f74b0';
    box(x0 + x, y0 + y, 1, 1, color);
  }
  // O que nasce no chão dela.
  let free = 0;
  for (let x = 1; x < w - 1; x++) for (let y = 3; y < h; y++) {
    if (at(x, y) !== ROCK || at(x, y - 1) === ROCK || at(x, y - 1) === LEDGE || x < free || chance(x, y, seed) > look.often) continue;
    const plant = look.grows[Math.floor(chance(y, x, seed + 1) * look.grows.length)]!;
    const wide = plant[0]!.length;
    if (x + wide >= w || plant.some((row, j) => [...row].some((c, i) => c !== '.' && at(x + i, y - plant.length + j) === ROCK)) || y < plant.length) continue;
    plant.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') box(x0 + x + i, y0 + y - plant.length + j, 1, 1, TINTS[c]!); }));
    free = x + wide + 1;
  }
}
/** Um desenho com a sua beira escura, para se destacar de qualquer fundo. */
function stampSign(box: Box, rows: string[], x: number, y: number) {
  const on = (i: number, j: number) => (rows[j]?.[i] ?? '.') !== '.';
  for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= Math.max(...rows.map((r) => r.length)); i++) {
    if (on(i, j)) box(x + i, y + j, 1, 1, TINTS[rows[j]![i]!]!);
    else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) box(x + i, y + j, 1, 1, EDGE);
  }
}

/** A folha inteira; só se refaz quando se descobre uma sala. */
function paintSheet(box: Box, known: ReadonlySet<string>, sheet: Sheet) {
  for (let x = 0; x < PAGE_W; x++) {
    const ragged = (x * 37) % 11 < 3 ? 1 : 0;
    box(x, ragged, 1, PAGE_H - ragged * 2, PAPER.worn);
    box(x, ragged + 1, 1, PAGE_H - ragged * 2 - 2, x < 1 || x > PAGE_W - 2 ? PAPER.worn : PAPER.page);
  }
  for (const fold of [0.25, 0.5, 0.75]) { box(PAGE_W * fold, 2, 1, PAGE_H - 4, PAPER.old); box(PAGE_W * fold + 1, 2, 1, PAGE_H - 4, PAPER.light); }
  for (let i = 0; i < 46; i++) box(4 + ((i * 7919) % (PAGE_W - 8)), 4 + ((i * 104729) % (PAGE_H - 8)), 1 + (i % 2), 1, PAPER.old);

  const { w: cw, h: ch, x0: ox, y0: oy } = sheet;
  const rect = (r: RoomPlan) => ({ x: ox + r.x * cw, y: oy + r.y * ch, w: r.w * cw, h: r.h * ch });
  const seen = ROOMS.filter((r) => known.has(r.id));
  for (const r of seen) { const q = rect(r); box(q.x - 1, q.y - 1, q.w + 1, q.h + 1, EDGE); box(q.x, q.y + q.h - 1, q.w, 1, EDGE); box(q.x + q.w - 1, q.y, 1, q.h, EDGE); }
  for (const r of seen) { const q = rect(r); paintRoom(box, r, q.x, q.y, q.w - 1, q.h - 1); }
  for (const r of seen) {
    const q = rect(r);
    const signs = (r.has ?? []).map((k) => SIGNS[k]).filter((s) => s !== undefined).slice(0, q.w >= 34 ? 2 : 1);
    signs.forEach((sign, n) => stampSign(box, sign, Math.round(q.x + (q.w * (n + 1)) / (signs.length + 1) - sign[0]!.length / 2), Math.round(q.y + (q.h - sign.length) / 2)));
  }
  // As passagens: uma brecha entre duas salas conhecidas; um traço que se perde quando o outro lado ainda não foi visto.
  for (const [a, b, k = 0.5] of DOORS) {
    const [ka, kb] = [known.has(a), known.has(b)];
    if (!ka && !kb) continue;
    const [p, q] = [plan(a), plan(b)];
    const side = p.x + p.w === q.x || q.x + q.w === p.x;
    const [lo, hi] = side ? [Math.max(p.y, q.y), Math.min(p.y + p.h, q.y + q.h)] : [Math.max(p.x, q.x), Math.min(p.x + p.w, q.x + q.w)];
    const along = lo + Math.min(0.999, Math.max(0.001, k)) * (hi - lo);
    const border = side ? Math.max(p.x, q.x) : Math.max(p.y, q.y);
    const [x, y] = side ? [ox + border * cw - 1, Math.round(oy + (Math.floor(along) + 0.62) * ch)] : [Math.round(ox + along * cw), oy + border * ch - 1];
    if (ka && kb) { box(x - (side ? 0 : 1), y - (side ? 1 : 0), side ? 1 : 3, side ? 3 : 1, PAPER.light); continue; }
    const here = ka ? p : q;
    const out = (side ? here.x < (ka ? q : p).x : here.y < (ka ? q : p).y) ? 1 : -1;
    for (const d of [1, 3]) box(side ? x + d * out : x, side ? y : y + d * out, 1, 1, PAPER.ink);
  }
  for (const [a, b] of BURROWS) if (known.has(a) && known.has(b)) for (const [id, other] of [[a, b], [b, a]] as const) {
    const [q, o] = [rect(plan(id)), rect(plan(other))];
    const x = o.x > q.x ? q.x + q.w - 4 : q.x + 2;
    if (cw < 10) { box(x, q.y + q.h - 4, 2, 2, EDGE); box(x, q.y + q.h - 4, 1, 1, PAPER.light); continue; }
    box(x - 1, q.y + q.h - 5, 3, 3, PAPER.light);
    box(x, q.y + q.h - 4, 1, 1, EDGE);
  }
}

let drawn: { key: string; page: HTMLCanvasElement; sheet: Sheet } | null = null;
/** Onde a folha fica na tela. */
export function chartArea({ width, height, safe }: View) {
  return { x: Math.round((width + safe.left - safe.right - PAGE_W) / 2), y: Math.round((height - PAGE_H) / 2), w: PAGE_W, h: PAGE_H };
}

export function drawChart(ctx: CanvasRenderingContext2D, view: View, known: ReadonlySet<string>, at: { room: string; u: number; v: number }, time: number, unfold: number) {
  const key = [...known].sort().join();
  if (drawn?.key !== key) {
    const page = document.createElement('canvas');
    [page.width, page.height] = [PAGE_W, PAGE_H];
    const on = page.getContext('2d')!;
    const sheet = sheetOf(known);
    paintSheet((x, y, w, h, color) => { on.fillStyle = color; on.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, known, sheet);
    drawn = { key, page, sheet };
  }
  const { page, sheet } = drawn;
  const { x: left, y: top, w, h } = chartArea(view);
  const box: Box = (x, y, bw, bh, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); };
  ctx.globalAlpha = 1;
  // Desenrola do meio para os lados, com a beira gasta.
  const half = Math.round((w / 2) * Math.min(1, unfold));
  const mid = left + Math.round(w / 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(mid - half, 0, half * 2, view.height);
  ctx.clip();
  ctx.drawImage(page, left, top);
  // Ele: um ponto vermelho, de onde saem outros quatro, clarinhos.
  const r = plan(at.room);
  const [rw, rh] = [r.w * sheet.w, r.h * sheet.h];
  const px = Math.round(left + sheet.x0 + r.x * sheet.w + 1 + at.u * (rw - 4)), py = Math.round(top + sheet.y0 + r.y * sheet.h + 1 + Math.min(1, at.v) * (rh - 4));
  box(px - 1, py - 1, 4, 4, EDGE);
  box(px, py, 2, 2, '#ff3b30');
  const far = 2 + Math.floor((time * 1.4) % 1 * 4);
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { const [x, y] = [px + (dx > 0 ? far : 1 - far), py + (dy > 0 ? far : 1 - far)]; box(x, y, 1, 1, '#ffffff'); }
  ctx.restore();
  for (const s of [-1, 1]) if (half < w / 2 || unfold < 1) box(mid + s * half - 1, top, 3, h, PAPER.worn);
}
