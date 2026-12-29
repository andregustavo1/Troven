import { describe, expect, it } from 'vitest';
import { Bear } from '../src/bear';
import { COMBAT } from '../src/combat';
import { Drop } from '../src/drop';
import { DUEL_SKINS, SKINS, SKIN_NAMES } from '../src/skins';
import { drawSpear } from '../src/spear';

const DT = 1 / 120;

function fallen() {
  const bear = new Bear();
  bear.enter(60, 363);
  bear.x = 200;
  while (bear.alive) bear.hit(1, 20, 0, 200);
  return { bear, drop: new Drop(bear.x, 'rose', () => bear.ashes()) };
}

describe('arma do chefe', () => {
  it('as partículas do corpo formam a lança, que só então pode ser pega', () => {
    const { bear, drop } = fallen();
    const events: string[] = [];
    let flying = 0;
    while (drop.time < 5) {
      bear.rot(DT);
      const event = drop.step(DT);
      if (event) events.push(event);
      if (!drop.ready) {
        expect(drop.near(200, 0)).toBe(false);
        let count = 0;
        drop.draw(() => count++, 0, false);
        flying = Math.max(flying, count);
      }
    }
    expect(events).toEqual(['gather', 'ready']);
    expect(flying).toBeGreaterThan(150);
    expect(drop.near(205, 0)).toBe(true);
    expect(drop.near(240, 0)).toBe(false);
  });

  it('espera o tempo que for, inteira acima do chão', () => {
    const { bear, drop } = fallen();
    while (drop.time < 60) {
      bear.rot(DT);
      drop.step(DT);
    }
    expect(drop.near(200, 0)).toBe(true);
    drop.draw((_, y) => expect(y).toBeLessThan(0), 0, true);
  });
});

it('toda lança tem o mesmo comprimento, em qualquer direção', () => {
  for (const name of [...SKIN_NAMES, ...DUEL_SKINS]) {
    for (const row of SKINS[name]?.rows ?? []) expect(row).toHaveLength(COMBAT.spearLength);
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      let tip = -Infinity;
      drawSpear((x, y) => { tip = Math.max(tip, (x + 0.5) * Math.cos(angle) + (y + 0.5) * Math.sin(angle)); }, 0, 0, angle, undefined, undefined, name);
      expect(Math.abs(tip - COMBAT.spearLength / 2)).toBeLessThan(1.5);
    }
  }
});

it('a lança do tempo é igual dos dois lados, deitada, em pé e na diagonal', () => {
  const cells = (angle: number) => {
    const all = new Set<string>();
    drawSpear((x, y) => all.add(`${x},${y}`), 0, 0, angle, undefined, undefined, 'horn');
    return [...all].map((c) => c.split(',').map(Number) as [number, number]);
  };
  const same = (angle: number, mirror: (x: number, y: number) => [number, number]) => {
    const all = cells(angle);
    const there = new Set(all.map(String));
    expect(all.every(([x, y]) => there.has(String(mirror(x, y))))).toBe(true);
  };
  same(0, (x, y) => [x, -1 - y]);
  same(-Math.PI / 2, (x, y) => [-1 - x, y]);
  same(-Math.PI / 4, (x, y) => [-1 - y, -1 - x]);
});
