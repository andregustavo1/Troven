import { expect, it } from 'vitest';
import { MUTE, Stage } from '../src/life/stage';
import { PENGUIN_LEGS } from '../src/nav';
import { ROCK, T } from '../src/terrain';
import { BURROWS, ROOMS } from '../src/world/atlas';
import { hero, room, run } from './arena';

const sites = ROOMS.map((r) => room(r.id)).filter((s) => s.burrows.length);

it('todo túnel do mapa tem as duas bocas, e em cada uma se entra empurrando contra ela', () => {
  expect(sites.reduce((n, s) => n + s.burrows.length, 0)).toBe(BURROWS.length * 2);
  const stuck: string[] = [];
  for (const site of sites) for (const b of site.burrows) {
    const stage = new Stage(site, 200, 7, MUTE);
    const h = hero(stage, b.x - b.side * 5, b.y);
    run(stage, 0.1, h);
    run(stage, 1.5, h, { axis: b.side, aimX: b.side }, () => (h.absent ? 'chega' : 0));
    if (!h.absent) stuck.push(`${site.plan.id} ${b.key} ${(h.player.x - b.x).toFixed(1)} ${(h.player.y - b.y).toFixed(1)}`);
  }
  expect(stuck).toEqual([]);
}, 20_000);
it('nenhuma boca fica no caminho de quem só vai de uma saída a outra, e atrás de toda boca há rocha', () => {
  const bad: string[] = [];
  for (const { plan, land, doors, burrows, nav } of sites) {
    const ends = doors.map((d) => ({ x: d.side === 'left' ? 12 : d.side === 'right' ? land.width - 12 : (d.at + 0.5) * T, y: d.side === 'left' || d.side === 'right' ? d.at * T : d.side === 'up' ? 10 : land.height - 2 }));
    for (const a of ends) for (const b of ends) if (a !== b) {
      let q: { x: number; y: number } = a;
      for (const leg of nav.path(a, b, PENGUIN_LEGS, 60000)?.legs ?? []) {
        for (let i = 0; i <= 20; i++) {
          const [x, y] = [q.x + ((leg.x - q.x) * i) / 20, q.y + ((leg.y - q.y) * i) / 20];
          for (const m of burrows) if (Math.abs(m.x - x) < 12 && Math.abs(m.y - y) < 12) bad.push(`${plan.id} ${m.key}`);
        }
        q = leg;
      }
    }
    for (const m of burrows) for (let k = 1; k <= 2; k++) for (let y = 1; y <= 3; y++) if (land.at(Math.floor(m.x / T) + m.side * k, m.y / T - y) !== ROCK) bad.push(`${plan.id} ${m.key} sem parede`);
  }
  expect([...new Set(bad)]).toEqual([]);
}, 20_000);
