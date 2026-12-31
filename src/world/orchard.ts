import { seedOf, dice, between, type Dice } from './random';
import { FRUITS, FRUIT_KEYS, type Fruit, type FruitKey, type Stem } from './fruits';
import { AIR, LEDGE, ROCK, T, WATER } from '../terrain';
import type { Site } from './build';

/** Planta os pés de fruta de uma sala, sempre os mesmos, no terreno de verdade. Só o levantamento (`survey.ts`) usa. */
interface Spot { x: number; y: number; from: Stem; stem: number; low: number }

export function orchard(site: Site): Fruit[] {
  const { plan, land, floors, doors, burrows, marks } = site;
  const random = dice(seedOf(`pomar de ${plan.id}`));
  const out: Fruit[] = [];
  const taken: { x: number; y: number }[] = [];
  const mouths = [...burrows, ...doors.map((d) => (d.side === 'left' || d.side === 'right' ? { x: d.side === 'left' ? 0 : land.width, y: d.at * T } : { x: (d.at + 0.5) * T, y: d.side === 'up' ? 0 : land.height }))];
  const altar = marks.get('forge');
  const free = (s: Spot) => s.x > 20 && s.x < land.width - 20 && s.y > 16
    && !taken.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 74)
    && !mouths.some((q) => Math.hypot(q.x - s.x, q.y - s.low) < 42)
    && !(altar && Math.abs(altar.x - s.x) < altar.wide / 2 + 20);

  const found: Record<Stem, Spot[]> = { floor: [], roof: [], branch: [], vine: [], deep: [] };
  for (const f of floors) for (let x = f.x - f.wide / 2 + 9; x <= f.x + f.wide / 2 - 9; x += 13) {
    const low = land.floor(x, 0, f.y - 10, f.y + 10);
    if (low === null) continue;
    if (land.water(x, low - 4) === null && !land.solid(x, low - 30)) { const h = Math.round(between(random, 9, 16)); found.floor.push({ x, y: low - h, from: 'floor', stem: -h, low }); }
  }
  // No fundo d'água, onde houver fundura.
  for (let c = 3; c < land.cols - 3; c += 2) for (let r = 6; r < land.rows; r++) {
    const i = r * land.cols + c;
    if (land.at(c, r) !== ROCK || land.at(c, r - 1) !== AIR || [1, 3, 5].some((k) => land.flood[i - k * land.cols] !== WATER || land.at(c, r - k) !== AIR)) continue;
    const up = Math.round(between(random, 16, 32));
    found.deep.push({ x: c * T + 4, y: r * T - up, from: 'deep', stem: -up, low: r * T });
  }
  for (let c = 3; c < land.cols - 3; c++) for (let r = 2; r < land.rows - 3; r++) {
    const roof = land.at(c, r - 1);
    if ((roof !== ROCK && roof !== LEDGE) || land.at(c, r) !== AIR || land.at(c, r + 1) !== AIR || land.flood[r * land.cols + c]) continue;
    const x = c * T + 4;
    const long = Math.round(between(random, 9, 20));
    const y = r * T - (roof === LEDGE ? 4 : 0) + long;
    const low = land.floor(x, 0, y + 6, y + 200);
    if (low === null || low - y < 16 || low - y > 170 || land.water(x, low - 12) !== null) continue;
    found[roof === LEDGE ? 'branch' : 'roof'].push({ x, y, from: roof === LEDGE ? 'branch' : 'roof', stem: long, low });
  }
  for (const v of land.vines) for (const k of [0.45, 0.7, 0.92]) {
    const y = Math.round(v.y0 + (v.y1 - v.y0) * k);
    const x = Math.round(v.x + (random() < 0.5 ? -5 : 5));
    const low = land.floor(x, 0, y + 4, y + 240);
    if (y > v.y0 + 10 && low !== null && !land.solid(x, y) && land.water(x, y) === null) found.vine.push({ x, y, from: 'vine', stem: 5, low });
  }

  for (const kind of FRUIT_KEYS) {
    const { homes, stems, bunch } = FRUITS[kind];
    const left = (homes[plan.region] ?? 0) * plan.w * plan.h;
    for (let n = Math.floor(left + random()); n > 0; n--) {
      const s = choose(random, stems, found, free);
      if (!s) break;
      taken.push(s);
      const many = Math.round(between(random, bunch[0], bunch[1]));
      for (let i = 0; i < many; i++) out.push(hung(kind, s, i, many, random, site));
    }
  }
  return out.sort((a, b) => a.x - b.x || a.y - b.y);
}

/** Um lugar livre, dos jeitos de que a fruta gosta: o primeiro da lista sai mais vezes; os baixos, um pouco mais que os altos. */
function choose(random: Dice, stems: readonly Stem[], found: Record<Stem, Spot[]>, free: (s: Spot) => boolean): Spot | null {
  let best: Spot | null = null;
  let top = 0;
  for (const [i, from] of stems.entries()) {
    const list = found[from];
    for (let k = 0; k < 9 && list.length; k++) {
      const s = list[Math.floor(random() * list.length)]!;
      const score = random() * (1 - i * 0.18) * (s.low - s.y < 66 || from === 'deep' ? 1.25 : 1);
      if (score > top && free(s)) [best, top] = [s, score];
    }
  }
  return best;
}

/** As do mesmo pé se abrem em leque. */
function hung(kind: FruitKey, s: Spot, i: number, many: number, random: Dice, { land }: Site): Fruit {
  const side = i - (many - 1) / 2;
  let x = Math.round(s.x + side * between(random, 6, 8));
  let y = Math.round(s.y + (i ? between(random, -4, 5) : 0) * (s.from === 'deep' ? 2 : 1));
  if (land.solid(x, y) || land.solid(x + 3, y) || land.solid(x - 3, y)) [x, y] = [Math.round(s.x), Math.round(s.y)];
  const low = Math.round(land.floor(x, 0, y, y + 260) ?? s.low);
  return { kind, x, y, from: s.from, stem: s.stem < 0 ? Math.min(-4, y - low) : Math.max(3, Math.round(s.stem + y - s.y)), low, lead: i === 0, ripe: 0 };
}
