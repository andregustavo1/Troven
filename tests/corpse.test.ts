import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/life/actor';
import { Ink } from '../src/life/ink';
import { KINDS, SPECIES } from '../src/life/species';
import { arena, floorOf, put, run, someone, still } from './arena';

const ink = new Ink();
/** Cada ponto que o corpo pinta. */
function seen(a: Actor): string {
  const dots: string[] = [];
  a.draw({ sees: () => true, put: (x: number, y: number, c: number) => dots.push(`${x},${y},${c}`) } as never, ink);
  return dots.sort().join(' ');
}

describe('cadáver', () => {
  for (const part of [0, 1, 2, 3]) it(`depois de assentar, não muda nem um ponto, em nenhuma espécie (${part + 1})`, () => {
    for (const kind of KINDS.filter((_, i) => i % 4 === part)) {
      const wet = SPECIES[kind].legs.swim === 'only';
      const stage = arena({ cols: 120, rows: 40, water: wet ? 30 : 0 });
      const a = put(stage, someone(kind), 480, floorOf(stage) - (wet ? 60 : 0));
      still(a);
      run(stage, 0.3);
      a.being.life = 0;
      a.die(null);
      run(stage, 14, undefined, {}, () => ((a as unknown as { still: number }).still >= 3 ? 'chega' : 0));
      const was = seen(a);
      expect(was.length, kind).toBeGreaterThan(20);
      const at = [a.x, a.y];
      for (let i = 0; i < 3; i++) { run(stage, 0.4); expect([a.x, a.y], kind).toEqual(at); expect(seen(a) === was, `${kind} se mexeu`).toBe(true); }
      // Assentou no chão ou, na água, à tona.
      if (wet) expect(a.body.y, kind).toBeLessThan(floorOf(stage) - 30 * 8 + 24);
      else expect(a.foot, kind).toBeGreaterThan(floorOf(stage) - 12);
    }
  }, 30_000);
  it('quem morre voando cai, e quem já estava morto no ar ou na água já aparece no lugar', () => {
    for (const kind of KINDS.filter((k) => SPECIES[k].legs.fly || SPECIES[k].legs.swim === 'only')) {
      const fish = SPECIES[kind].legs.swim === 'only';
      const stage = arena({ cols: 120, rows: 40, water: fish ? 30 : 0 });
      const a = put(stage, someone(kind), 480, floorOf(stage) - 90);
      still(a);
      if (!fish) a.body.mode = 'fly';
      run(stage, 0.2);
      a.being.life = 0;
      a.die(null);
      run(stage, 12);
      const ok = (d: Actor, what: string) => fish ? expect(d.body.y, what).toBeLessThan(floorOf(stage) - 30 * 8 + 24) : expect(d.foot, what).toBeGreaterThan(floorOf(stage) - 12);
      ok(a, `${kind} ficou no ar`);
      const b = someone(kind);
      b.died = 1;
      b.life = 0;
      b.flesh = b.whole = 50;
      ok(put(stage, b, 300, floorOf(stage) - 90), `${kind} já morto`);
    }
  }, 20_000);
  it('bicho de terra que morre na água também boia, para, e acompanha a água quando ela baixa', () => {
    for (const kind of ['lobo', 'penguin', 'urso', 'casario'] as const) {
      const stage = arena({ cols: 120, rows: 40, water: 14 });
      const a = put(stage, someone(kind), 480);
      still(a);
      run(stage, 0.1);
      a.being.life = 0;
      a.die(null);
      run(stage, 16);
      const line = stage.land.water(a.body.x, floorOf(stage) - 4)!;
      expect(Math.abs(a.body.y - line), `${kind} boiando`).toBeLessThan(a.body.tall);
      const was = seen(a);
      run(stage, 1);
      expect(seen(a) === was, `${kind} se mexeu`).toBe(true);
    }
  });
  it('embaixo de um teto de rocha, o que boia para encostado nele', () => {
    for (const kind of ['lobo', 'cardume', 'martelo'] as const) {
      const stage = arena({ cols: 120, rows: 40, water: 30, rock: [[40, 10, 80, 20]] });
      const a = put(stage, someone(kind), 480, floorOf(stage) - 30);
      still(a);
      a.being.life = 0;
      a.die(null);
      run(stage, 14);
      const at = [a.x, a.y];
      run(stage, 2);
      expect([a.x, a.y], kind).toEqual(at);
      expect(a.body.y, kind).toBeLessThan(21 * 8 + 24);
    }
  });
  it('quem morre no meio de um giro não continua virando para outro lado', () => {
    const stage = arena();
    const a = put(stage, someone('urso'), 300);
    still(a);
    run(stage, 0.2);
    a.being.life = 0;
    a.die(null);
    const { facing } = a.p;
    a.body.facing = facing > 0 ? -1 : 1;
    run(stage, 2);
    expect(a.p.facing).toBe(facing);
  });
});
