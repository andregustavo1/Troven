import { describe, expect, it } from 'vitest';
import { Combat } from '../src/combat';
import { fullLife } from '../src/life/being';
import { mend, pace, reserveOf } from '../src/life/hunger';
import { KINDS } from '../src/life/species';
import { Player } from '../src/player';
import { flat } from '../src/terrain';
import { arena, corners, put, run, someone } from './arena';

const IDLE = { axis: 0, jumpPressed: false }, FLAT = flat(-1000, 1000);

const body = (kind: (typeof KINDS)[number], life: number, fed: number) => { const b = someone(kind, { seed: 40 }); b.life = fullLife(b) * life; b.fuel = reserveOf(b) * fed; return b; };

describe('fome e ferida pesam no corpo de todos', () => {
  it('a agilidade cai aos poucos com cada uma, e mais com as duas', () => {
    for (const kind of KINDS) {
      const at = (life: number, fed: number) => pace(body(kind, life, fed));
      expect(at(1, 1)).toBe(1);
      const [hungry, hurt] = [[0.5, 0.35, 0.2, 0.05, 0].map((v) => at(1, v)), [0.9, 0.7, 0.5, 0.3, 0.1].map((v) => at(v, 1))];
      for (const list of [hungry, hurt]) for (let i = 1; i < list.length; i++) expect(list[i]!, kind).toBeLessThan(list[i - 1]!);
      expect(at(0.1, 0)).toBeLessThan(Math.min(at(1, 0), at(0.1, 1)));
      expect(at(0.1, 0)).toBeGreaterThan(0.35);
    }
  });
  it('de barriga vazia nenhuma ferida sara, nem a das partes; comendo, volta a sarar', () => {
    for (const kind of ['penguin', 'folha', 'lobo'] as const) {
      const b = body(kind, 0.5, 0.15);
      b.limbs.leg = 0.5;
      const was = b.life;
      mend(b, fullLife(b), 60, 160);
      expect([b.life, b.limbs.leg]).toEqual([was, 0.5]);
      b.fuel = reserveOf(b) * 0.8;
      mend(b, fullLife(b), 60, 160);
      expect(b.life).toBeGreaterThan(was);
      expect(b.limbs.leg).toBeLessThan(0.5);
    }
  });
  it('fraco, o pulo chega à mesma altura, mais devagar', () => {
    const leap = (spring: number) => {
      const p = new Player();
      p.spring = spring;
      let [top, time] = [0, 0];
      const y0 = p.y;
      p.step(1 / 120, { ...IDLE, jumpPressed: true }, FLAT);
      while (!p.grounded && time < 3) { p.step(1 / 120, IDLE, FLAT); time += 1 / 120; top = Math.max(top, y0 - p.y); }
      return { top, time };
    };
    const [well, weak] = [leap(1), leap(0.7)];
    expect(weak.top).toBeCloseTo(well.top, 0);
    expect(weak.time).toBeGreaterThan(well.time * 1.3);
  });
  it('a espera entre os golpes se alonga', () => {
    const c = new Combat();
    c.stabAge = 0.75;
    expect(c.stabReady).toBe(true);
    c.vigor = 0.6;
    expect(c.stabReady).toBe(false);
  });
  it('um bicho fraco anda menos no mesmo tempo', () => {
    const went = (life: number, fed: number) => {
      const st = arena({ cols: 150 });
      corners(st);
      const me = put(st, body('lobo', life, fed), 200);
      run(st, 0.1);
      return me.body.run;
    };
    expect(went(0.3, 0.1)).toBeLessThan(went(1, 1) * 0.75);
  });
});
