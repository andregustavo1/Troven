import { describe, expect, it } from 'vitest';
import { SHATTER, Shatter, crackAt } from '../src/shatter';
import { SKIN_NAMES } from '../src/skins';
import { drawSpear } from '../src/spear';

describe('a lança que se quebra', () => {
  it('dura entre 2 e 3 s, range e depois se parte', () => {
    const now = new Shatter('wood');
    const seen: string[] = [];
    let t = 0;
    for (; !now.done; t += 1 / 120) {
      const event = now.step(1 / 120);
      if (event) seen.push(event);
    }
    expect(seen).toEqual(['crack', 'snap']);
    expect(t).toBeCloseTo(SHATTER.end, 1);
    expect(t >= 2 && t <= 3).toBe(true);
  });

  it('é a mesma arte do inventário, pixel por pixel, e se parte em duas metades cheias', () => {
    for (const skin of SKIN_NAMES) {
      const { cells } = new Shatter(skin);
      const drawn: unknown[] = [];
      drawSpear((x, y, color) => drawn.push({ x, y, color }), 0, 0, -Math.PI / 4, undefined, undefined, skin);
      expect(cells.map(({ x, y, color }) => ({ x, y, color }))).toEqual(drawn);
      const tip = cells.filter((c) => c.along > crackAt(c.side));
      expect(tip.length).toBeGreaterThan(20);
      expect(cells.length - tip.length).toBeGreaterThan(20);
    }
  });
});
