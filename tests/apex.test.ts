import { describe, expect, it } from 'vitest';
import type { Being } from '../src/life/being';
import { APEXES, KINDS, SPECIES, isApex, rangeOf } from '../src/life/species';
import { plan } from '../src/world/atlas';
import { World } from '../src/world/ecology';
import { THRONES } from '../src/world/settlers';
import { DAY } from '../src/world/sky';
import { exitsOf, roomFor } from '../src/world/spots';

const kinds = Object.keys(APEXES) as (keyof typeof APEXES)[];
const souls = (w: World) => [...w.fields.values()].flatMap((f) => f.things.filter((t) => t.item.type === 'soul').map((t) => ({ ...t, room: f.id })))
  .concat([...w.beings.values()].filter((b) => b.died === null).flatMap((b) => [b.carry, ...b.bag].filter((i) => i?.type === 'soul').map((item) => ({ item, room: b.room }) as never)));
/** Alguém bem mais forte acaba com ele. */
const slay = (w: World, b: Being) => {
  const ghost = [...w.field(b.room).lives].find((g) => g.being === b)!;
  for (let i = 0; i < 4000 && b.died === null; i++) ghost.take({ from: null, hurt: 40, x: ghost.x, y: ghost.y, angle: 0, push: 0, how: 'spear' });
};

describe('predadores apex', () => {
  it('há exatamente um de cada no mundo, cada um no seu lugar, e a casa lhe serve', () => {
    for (const seed of [1, 2, 3]) {
      const w = new World(seed);
      for (const k of kinds) {
        const all = [...w.beings.values()].filter((b) => b.kind === k);
        expect(all, k).toHaveLength(1);
        expect(all[0]!.rank).toBe('apex');
        expect(roomFor(SPECIES[k].legs, THRONES[k]).length, `${k} em ${THRONES[k]}`).toBeGreaterThan(2);
      }
    }
    expect(Object.keys(THRONES).sort()).toEqual([...kinds].sort());
    expect(new Set(Object.values(THRONES)).size).toBe(kinds.length);
  });
  it('nenhum tem filhotes, e o mundo não aceita outro', () => {
    const w = new World(4);
    for (const k of kinds) { expect(SPECIES[k].brood, k).toBeNull(); expect(w.fits(k, w.field('vi1')), k).toBe(false); }
  });
  it('são bem mais fortes do que qualquer outro bicho', () => {
    const life = (k: keyof typeof SPECIES) => SPECIES[k].life;
    const common = Math.max(...KINDS.filter((k) => !isApex(k)).map(life));
    for (const k of kinds) expect(life(k), k).toBeGreaterThan(common * 1.2);
    // Um golpe dos fortes mata um pinguim de uma vez.
    for (const k of kinds) expect(Math.max(...SPECIES[k].attacks.map((a) => a.hurt)), k).toBeGreaterThanOrEqual(SPECIES.penguin.life);
  });
  it('morto, longe de todo mundo, cada um deixa uma alma só, num lugar a que um pinguim chega', () => {
    const w = new World(5);
    for (const k of kinds) {
      const b = [...w.beings.values()].find((q) => q.kind === k)!;
      const { room } = b;
      slay(w, b);
      expect(b.died, k).not.toBeNull();
      const mine = souls(w).filter((s) => s.item.type === 'soul' && s.item.of === k);
      expect(mine, k).toHaveLength(1);
      expect(mine[0]!.room).toBe(room);
      if (roomFor(SPECIES.penguin.legs, room).some((h) => !h.to && h.kind !== 'water' && h.kind !== 'deep')) expect(roomFor(SPECIES.penguin.legs, room).some((h) => Math.hypot(h.x - mine[0]!.x, h.y - mine[0]!.y) < 4), `${k} em ${room}`).toBe(true);
    }
    expect(souls(w)).toHaveLength(kinds.length);
  });
  it('as almas não se perdem nem se repetem com o passar dos dias, mesmo se alguém as levar', () => {
    const w = new World(6);
    for (const k of kinds) slay(w, [...w.beings.values()].find((q) => q.kind === k)!);
    for (let i = 0; i < 12; i++) { w.time += DAY / 12; w.step(DAY / 12); }
    expect(souls(w).map((s) => (s.item.type === 'soul' ? s.item.of : '')).sort()).toEqual([...kinds].sort());
    const back = World.load(w.save());
    expect(back && souls(back)).toHaveLength(kinds.length);
  }, 60000);
  it('todo lugar tem saída para quem sai de casa', () => {
    for (const k of kinds) if (rangeOf(k) === 'roamer' || rangeOf(k) === 'hunter') {
      const home = plan(THRONES[k]);
      expect(exitsOf(SPECIES[k].legs, home.id).length > 0, k).toBe(true);
    }
  });
});
