import { describe, expect, it } from 'vitest';
import type { Act } from '../src/life/acts';
import { feel } from '../src/life/being';
import type { Kind } from '../src/life/species';
import { HABITS } from '../src/life/leisure';
import { T } from '../src/terrain';
import { World } from '../src/world/ecology';
import type { Stage } from '../src/life/stage';
import { arena, corners, floorOf, hero, put, run, someone, still } from './arena';

const KINDS: readonly Kind[] = ['bule', 'chifre', 'lobo', 'folha', 'penguin', 'lume'];
/** Segundos em cada coisa, somando vários indivíduos numa sala sossegada. */
function days(kind: Kind, seconds: number, { water = 0, from = 0, seeds = 4, before = (_: Stage) => {} } = {}) {
  const sums: Partial<Record<Act, number>> = {};
  for (let n = from; n < from + seeds; n++) {
    const st = arena({ cols: 120, water });
    st.time = 400;
    corners(st);
    if (water) st.haunts.push({ x: 480, y: floorOf(st) - water * T, kind: 'water', wide: 200, roofed: false, wet: true, lush: 0 });
    before(st);
    const a = put(st, someone(kind, { seed: 700 + n * 37, temper: { curious: 0.7 } }), 400);
    (a.mind as unknown as { grime: number }).grime = 1;
    run(st, seconds, undefined, {}, () => { a.being.fuel = Math.max(a.being.fuel, 1e3); const { act } = a.mind.intent; sums[act] = (sums[act] ?? 0) + 1 / 120; });
  }
  return sums;
}

describe('o tempo que sobra', () => {
  it('sozinho e sossegado, todo bicho se coça, se lava, olha em volta e tem suas manias', () => {
    const all: Partial<Record<Act, number>> = {};
    const acts = ['preen', 'wash', 'behold', 'habit'] as const;
    // Mania é coisa rara: junta gente até se ver de tudo, com um teto.
    for (let from = 0; from < 8 && acts.some((act) => (all[act] ?? 0) <= 3); from++) {
      for (const kind of KINDS) for (const [k, v] of Object.entries(days(kind, 150, { from, seeds: 1 })) as [Act, number][]) all[k] = (all[k] ?? 0) + v;
    }
    for (const act of acts) expect(all[act] ?? 0, act).toBeGreaterThan(3);
  }, 60000);
  it('faminto, ninguém perde tempo com isso', () => {
    const st = arena({ cols: 120 });
    st.time = 400;
    corners(st);
    const a = put(st, someone('chifre'), 400);
    let idle = 0;
    run(st, 90, undefined, {}, () => { a.being.fuel = 1; if (['wash', 'preen', 'behold', 'habit', 'nestle', 'frolic', 'trail'].includes(a.mind.intent.act)) idle++; });
    expect(idle).toBe(0);
  });
  it('dois amigos descansam encostados, e dois estranhos não', () => {
    const touch = (kind: Kind, other: Kind, like: number) => {
      let n = 0;
      for (let k = 0; k < 4; k++) {
        const st = arena({ cols: 120 });
        st.time = 400;
        corners(st);
        const [a, b] = [put(st, someone(kind, { seed: 40 + k }), 400), put(st, someone(other, { seed: 80 + k }), 520)];
        for (const [p, q] of [[a, b], [b, a]] as const) { feel(p.being, q.being.id, { like }); p.being.home = 'va1'; }
        run(st, 120, undefined, {}, () => { for (const p of [a, b]) p.being.fuel = Math.max(p.being.fuel, 1e3); const gap = Math.abs(a.x - b.x) - a.half - b.half; if (gap < 5 && gap > -9 && Math.hypot(a.vx, b.vx) < 5 && [a, b].some((p) => p.mind.intent.pose.lie > 0.4)) n += 1 / 120; });
      }
      return n;
    };
    expect(touch('lobo', 'lobo', 0.8)).toBeGreaterThan(12);
    expect(touch('chifre', 'bule', -0.1)).toBeLessThan(4);
  }, 60000);
  it('assustado, procura quem conhece e se acalma ao lado dele', () => {
    let [near, calm] = [0, 0];
    for (let k = 0; k < 6; k++) {
      const st = arena({ cols: 120 });
      st.time = 400;
      corners(st);
      const [a, b] = [put(st, someone('bule', { seed: 40 + k }), 300), put(st, someone('bule', { seed: 80 + k }), 440)];
      still(b);
      a.body.facing = 1;
      feel(a.being, b.being.id, { like: 0.8 });
      run(st, 2);
      a.mind.fright = 0.9;
      let met = false;
      run(st, 25, undefined, {}, () => { met ||= a.mind.intent.act === 'comfort' && Math.abs(a.x - b.x) < a.half + b.half + 8; });
      if (met) near++;
      if (a.mind.fright < 0.2) calm++;
    }
    expect(near).toBeGreaterThanOrEqual(5);
    expect(calm).toBeGreaterThanOrEqual(5);
  });
  it('o curioso segue de longe, sem encostar, seja quem for', () => {
    let [trail, close] = [0, 0];
    for (let k = 0; k < 6; k++) {
      const st = arena({ cols: 320 });
      st.time = 400;
      corners(st);
      const h = hero(st, 420);
      const a = put(st, someone('chifre', { seed: 60 + k, temper: { curious: 0.95, fierce: 0.1 } }), 300);
      // Anda um pouco, para um pouco, sempre para o mesmo lado.
      for (let i = 0; i < 24; i++) run(st, i % 2 ? 4 : 0.9, h, { axis: i % 2 ? 0 : 1 }, () => { a.being.fuel = Math.max(a.being.fuel, 1e3); if (a.mind.intent.act === 'trail') { trail += 1 / 120; if (Math.abs(a.x - h.x) < 40) close += 1 / 120; } });
    }
    expect(trail).toBeGreaterThan(8);
    expect(close).toBeLessThan(trail * 0.25);
  }, 60000);
  it('cada um acaba com a sua mania, e não é a mesma para todos', () => {
    const favorite = new Set<string>();
    for (let k = 0; k < 10; k++) {
      const st = arena({ cols: 90 });
      st.time = 400;
      const a = put(st, someone('chifre', { seed: 900 + k * 13 }), 300);
      a.mind.think = () => {};
      // Só a parte das manias, repetida muitas vezes.
      const mind = a.mind as unknown as { whimsy: unknown; indulge(s: Stage, dt: number, age: number): void };
      for (let i = 0; i < 30; i++) { mind.whimsy = null; mind.indulge(st, 0.1, 0); }
      const best = Object.entries(a.being.habits).sort((p, q) => q[1] - p[1])[0]!;
      expect(best[1]).toBeGreaterThan(0.5);
      favorite.add(best[0]);
    }
    expect(favorite.size).toBeGreaterThanOrEqual(3);
    for (const f of favorite) expect(HABITS as readonly string[]).toContain(f);
  });
  it('a mania fica guardada com o mundo, e um mundo antigo continua abrindo', () => {
    const w = new World(5);
    const b = [...w.beings.values()][3]!;
    b.habits = { nod: 0.7 };
    expect(World.load(w.save())!.beings.get(b.id)!.habits).toEqual({ nod: 0.7 });
    const old = JSON.parse(w.save());
    for (const q of old.beings) { delete q.habits; delete q.nook; }
    expect(World.load(JSON.stringify(old))!.beings.get(b.id)!.habits).toEqual({});
  });
});
