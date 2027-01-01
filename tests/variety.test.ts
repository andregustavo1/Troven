import { describe, expect, it } from 'vitest';
import { born } from '../src/life/being';
import { conceive, hatch } from '../src/life/brood';
import { suffer } from '../src/life/blows';
import { KINDS, SPECIES } from '../src/life/species';
import { inherit, recolor } from '../src/life/variety';
import { World } from '../src/world/ecology';

const one = (seed: number, kind: 'raio' | 'penguin' | 'alfa' = 'raio') => born({ id: seed, kind, seed: seed * 7919, room: 'co1' });
const many = Array.from({ length: 4000 }, (_, i) => one(i + 1));

describe('cada indivíduo é um só', () => {
  it('não há dois iguais, e a mesma semente dá sempre o mesmo', () => {
    expect(new Set(many.slice(0, 200).map((b) => `${b.build.tail}${b.build.hue}`)).size).toBe(200);
    expect(one(5).build).toEqual(one(5).build);
  });
  it('o raro é raro, e existe', () => {
    for (const rare of ['shiny', 'pale', 'dark'] as const) {
      const n = many.filter((b) => b.build.rare === rare).length;
      expect(n).toBeGreaterThan(2);
      expect(n).toBeLessThan(80);
    }
  });
  it('o apex e o pinguim do jogador guardam o desenho aprovado', () => {
    const hero = born({ id: 1, kind: 'penguin', seed: 9, room: 'co1', role: 'hero' });
    for (const b of [one(3, 'alfa'), hero]) expect([b.build.tail, b.build.hue, b.build.rare, b.build.mark]).toEqual([1, 0, 'none', 'none']);
    expect(recolor('#14101a', one(3, 'alfa').build)).toBe('#14101a');
  });
  it('a cor mudada é sempre uma cor de verdade', () => {
    for (const b of many.slice(0, 60)) for (const kind of ['', 'raio']) for (const hex of ['#000000', '#16151f', '#f39a2d', '#ffffff']) expect(recolor(hex, b.build, kind)).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('o filho puxa aos pais', () => {
    const [a, b] = [one(1), one(2)];
    a.build.tail = b.build.tail = 1.4;
    const kids = Array.from({ length: 200 }, (_, i) => hatch(conceive(a, b, i), 9000 + i, 'co1', 0));
    expect(kids.reduce((s, k) => s + k.build.tail, 0) / kids.length).toBeGreaterThan(1.3);
    a.build.rare = 'shiny';
    const lucky = Array.from({ length: 1000 }, (_, i) => inherit(a.build, b.build, i)).filter((k) => k.rare === 'shiny').length;
    expect(lucky).toBeGreaterThan(80);
    expect(lucky).toBeLessThan(250);
  });
  it('o que se quebra fica para sempre, e não passa aos filhos', () => {
    const a = one(4);
    for (let i = 0; i < 30 && (a.limbs.tail ?? 0) < 1; i++) suffer(a, 1, 'tail', () => 0.5);
    expect(a.build.lost.tail).toBeLessThan(1);
    expect(a.scars.length).toBeGreaterThan(0);
    expect(hatch(conceive(a, one(6), 3), 77, 'co1', 0).build.lost.tail).toBe(1);
  });
  it('toda espécie se desenha em todas as raridades', () => {
    for (const kind of KINDS) if (kind !== 'penguin') for (const rare of ['none', 'shiny', 'pale', 'dark'] as const) {
      const b = one(8).build;
      expect(() => SPECIES[kind].rig(1, 5, { ...b, rare })).not.toThrow();
    }
  });
  it('um mundo guardado antes disto ganha os corpos ao abrir', () => {
    const w = new World(4);
    const old = JSON.parse(w.save());
    for (const b of old.beings) delete b.build;
    const back = World.load(JSON.stringify(old))!;
    for (const b of back.beings.values()) expect(b.build.tail).toBeGreaterThan(0.3);
  }, 20000);
});
