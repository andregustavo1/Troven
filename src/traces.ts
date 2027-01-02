import type { Plot } from './penguin';
import { chance } from './world/random';
import type { Clutch } from './life/life';
import { SPECIES } from './life/species';
import type { Bones } from './world/ecology';
import { DAY } from './world/sky';

/** O que os vivos deixam no chão: ninhos com ovos e os ossos de quem morreu ali. */

const { abs, ceil, cos, floor, max, min, round, sin, sqrt, PI } = Math;
const TWIGS = ['#4a3626', '#6d5038', '#93714a'] as const;

/** Um ninho de gravetos com os ovos da cor dos pais; perto da hora, eles balançam. */
export function drawClutch(plot: Plot, c: Clutch, time: number) {
  const [dark, bright] = SPECIES[c.kind].tone(c.coat);
  const { mass, brood } = SPECIES[c.kind];
  const n = min(5, c.eggs.length);
  const r = max(2, min(6, round(1.6 + sqrt(mass) * 1.5)));
  const wide = n * r + 5;
  const [x0, y0] = [round(c.x), round(c.y)];
  const wet = brood?.nest.some((h) => h === 'deep' || h === 'water');
  const soon = max(0, 1 - (c.due - time) / (0.12 * DAY));
  for (let i = 0; i < n; i++) {
    const cx = x0 + round((i - (n - 1) / 2) * r * 1.7);
    const shake = soon > 0 ? round(sin(time * 17 + i * 2.4) * soon * max(0, sin(time * 1.7 + i))) : 0;
    const tall = r * 1.35;
    const cy = y0 - tall;
    for (let v = -ceil(tall); v <= tall; v++) for (let u = -r; u <= r; u++) {
      const d = (u / r) ** 2 + (v / tall) ** 2 * (v < 0 ? 0.86 : 1.1);
      if (d > 1) continue;
      const edge = d > 0.72;
      const spot = chance(u + 9 + i * 7, v + 9, c.id) > 0.8;
      plot(cx + u + shake, round(cy + v), edge ? dark : spot ? dark : u < 0 && v < 0 && d < 0.35 ? '#ffffff' : bright, edge && u > 0 ? 1 : undefined);
    }
  }
  // Os gravetos passam na frente dos ovos; na água, são algas.
  for (let u = -wide; u <= wide; u++) {
    const k = chance(u, 1, c.id);
    const tall = 2 + round((abs(u) / wide) * 3 + k * 2);
    for (let v = 0; v < tall; v++) if (chance(u, v + 3, c.id) > 0.22) plot(x0 + u, y0 - v, wet ? ['#1f4a44', '#2f6e5c', '#5aa884'][floor(chance(u, v, c.id + 1) * 3)]! : TWIGS[floor(chance(u, v, c.id + 1) * 3)]!);
  }
}

const BONE = ['#6e6470', '#b9ae9c', '#e8e0cc', '#fbf6e6'] as const;
/** Ossos no chão: quanto maior o bicho, maiores as costelas. Com os dias, vão se enterrando. */
export function drawBones(plot: Plot, b: Bones, time: number) {
  const mass = SPECIES[b.kind].mass * b.size ** 2;
  const old = min(1, (time - b.at) / (7 * DAY));
  const seed = round(b.x * 3 + b.at) & 0xffff;
  const way = chance(seed, 1) < 0.5 ? -1 : 1;
  const tone = (light: number) => BONE[max(0, min(3, floor(light * 4 - old * 1.2)))]!;
  const long = max(6, min(46, round(5 + sqrt(mass) * 9)));
  const high = max(2, min(20, round(1.5 + sqrt(mass) * 4)));
  // Costelas em arco, saindo do chão, umas quebradas.
  const n = max(2, round(long / 5));
  for (let i = 0; i < n; i++) {
    const at = b.x + way * (i / (n - 1) - 0.5) * long * 0.8;
    const tall = high * sin(((i + 0.7) / (n + 0.4)) * PI) * (1 - old * 0.55) * (chance(seed, i, 2) < 0.3 ? 0.45 : 1);
    const steps = ceil(tall * 2);
    for (let k = 0; k <= steps; k++) {
      const a = (k / steps) * 1.35;
      const [x, y] = [round(at - way * sin(a) * tall * 0.32), round(b.y - 1 - (1 - cos(a)) * 0 - (k / steps) * tall)];
      plot(x, y, tone(0.45 + (k / steps) * 0.5));
      if (mass > 8) plot(x + 1, y, tone(0.25 + (k / steps) * 0.4));
    }
  }
  for (let u = -long / 2; u <= long / 2; u++) if (chance(seed, round(u) + 60, 3) > 0.2 + old * 0.4) plot(round(b.x + u), round(b.y) - 1, tone(0.6));
  // O crânio, caído de lado.
  const r = max(2, min(9, round(1.4 + sqrt(mass) * 1.8)));
  const [cx, cy] = [round(b.x + way * (long / 2 + r * 0.7)), round(b.y - r * 0.8)];
  for (let v = -r; v <= r * 0.8; v++) for (let u = -r; u <= r * 1.5; u++) {
    const snout = u > 0 ? 1 - u / (r * 2.6) : 1;
    if ((u / (r * (u > 0 ? 1.5 : 1))) ** 2 + (v / (r * snout)) ** 2 > 1 || cy + v > b.y - 1) continue;
    const eye = abs(u - r * 0.15) <= max(0.6, r * 0.26) && abs(v + r * 0.2) <= max(0.6, r * 0.28);
    plot(cx + way * u, cy + v, eye ? '#1b1420' : tone(0.75 - (v / r) * 0.35 - (u < -r * 0.5 ? 0.2 : 0)));
  }
}
