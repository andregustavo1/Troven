import { expect, it } from 'vitest';
import { ROOMS } from '../src/world/atlas';
import { Stage, MUTE } from '../src/life/stage';
import { hero, room, run } from './arena';

it('em todo túnel do mapa se entra empurrando contra a boca', () => {
  const stuck: string[] = [];
  let n = 0;
  for (const plan of ROOMS) for (const [i, b] of room(plan.id).burrows.entries()) {
    n++;
    const stage = new Stage(room(plan.id), 200, 7, MUTE);
    const h = hero(stage, b.x - b.side * 5, b.y);
    run(stage, 0.1, h);
    run(stage, 1.5, h, { axis: b.side, aimX: b.side }, () => (h.absent ? 'chega' : 0));
    if (!h.absent) stuck.push(`${plan.id} ${i} ${b.side} ${(h.player.x - b.x).toFixed(1)} ${(h.player.y - b.y).toFixed(1)}`);
  }
  expect(n).toBeGreaterThan(20);
  expect(stuck).toEqual([]);
}, 20_000);
