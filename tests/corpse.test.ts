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
      // Assentou no chão, seco ou no fundo.
      expect(a.foot, kind).toBeGreaterThan(floorOf(stage) - 12);
    }
  }, 30_000);
  it('quem morre voando cai, e quem já estava morto no ar ou na água aparece pousado', () => {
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
      expect(a.foot, `${kind} ficou no ar`).toBeGreaterThan(floorOf(stage) - 12);
      const b = someone(kind);
      b.died = 1;
      b.life = 0;
      b.flesh = b.whole = 50;
      expect(put(stage, b, 300, floorOf(stage) - 90).foot, `${kind} já morto`).toBeGreaterThan(floorOf(stage) - 12);
    }
  }, 20_000);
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
