import { describe, expect, it } from 'vitest';
import { ROOMS } from '../src/world/atlas';
import { build } from '../src/world/build';
import { World } from '../src/world/ecology';
import { hunts, isApex } from '../src/life/species';

describe('uma planta só', () => {
  it('nenhuma nasce em cima da boca por onde já sobe a da sala de baixo', () => {
    for (const { id } of ROOMS) {
      const { vines } = build(id).land;
      for (const low of vines) if (low.kin) expect(vines.filter((v) => v !== low && Math.abs(v.x - low.x) <= 16 && v.root !== undefined && (Math.abs(v.root - low.y0) <= 8 || (v.x === low.x && v.y1 >= low.y0 && v.y0 <= low.y1))), id).toEqual([]);
    }
  }, 30_000);
});

describe('terra em branco', () => {
  it('no começo do mundo, três caçadores numa sala são exceção', () => {
    for (const seed of [1, 2]) {
      const rooms = new Map<string, number>();
      for (const b of new World(seed).beings.values()) if (hunts(b.kind) || isApex(b.kind)) rooms.set(b.room, (rooms.get(b.room) ?? 0) + 1);
      expect([...rooms.values()].filter((n) => n > 2).length / ROOMS.length).toBeLessThan(0.1);
    }
  });
});
