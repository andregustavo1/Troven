import { describe, expect, it } from 'vitest';
import { feel, fullLife, KING, preyFor } from '../src/life/being';
import { eat, eats, hunts, tear } from '../src/life/hunger';
import { ripen } from '../src/life/brood';
import { leftovers } from '../src/life/blows';
import { has, KINDS, type Kind } from '../src/life/species';
import { SOULS } from '../src/souls';
import { World } from '../src/world/ecology';
import { dice } from '../src/world/random';
import { arena, corners, floorOf, hero, put, run, someone } from './arena';

describe('toda briga tem desfecho', () => {
  const calm = new Set(['roam', 'comfort', 'idle', 'graze', 'travel', 'watch', 'sleep', 'preen', 'inspect', 'play', 'eat']);
  it('depois de um golpe, alguém morre, foge ou cede: ninguém sai andando ao lado do outro', () => {
    let [fights, flat, over] = [0, 0, 0];
    for (const [a, b] of [['furia', 'chifre'], ['lobo', 'urso'], ['lobo', 'lobo'], ['penguin', 'penguin'], ['penguin', 'lobo'], ['urso', 'chifre']] as [Kind, Kind][]) for (let n = 0; n < 4; n++) {
      const st = arena({ cols: 160 });
      st.random = dice(n + 3);
      st.time = 400 + n * 7;
      corners(st);
      const two = [put(st, someone(a, { seed: 50 + n * 13 }), 600), put(st, someone(b, { seed: 70 + n * 17 }), 640)] as const;
      for (const o of two) if (o.being.kind === 'penguin') o.being.spear = { shaft: 'espeto', tip: 'espeto' };
      // Entre iguais, o primeiro golpe passa por engano.
      for (let k = 0; k < (a === b ? 2 : 1); k++) two[1].take({ from: two[0], hurt: fullLife(two[1].being) * 0.08, x: two[1].x, y: two[1].y - 8, angle: 0, push: 40, how: 'bite', kind: 'bite' } as never);
      fights++;
      // Largados um ao lado do outro, como se nada tivesse havido, antes de qualquer desfecho.
      let idle = 0;
      let done = false;
      run(st, 25, undefined, {}, () => {
        const acts = two.map((o) => o.mind.intent.act);
        if (two.some((o) => o.dead || !st.lives.includes(o)) || Math.abs(two[0].x - two[1].x) > 170 || acts.some((x) => x === 'flee' || x === 'bow')) done = true;
        if (done) return 'chega';
        if (acts.every((x) => calm.has(x))) idle += 1 / 120;
        return null;
      });
      if (done) over++;
      if (idle > 4) flat++;
    }
    expect(over).toBeGreaterThanOrEqual(fights - 2);
    expect(flat).toBeLessThanOrEqual(1);
  }, 60000);
  it('entre dois adultos que se batem, a maioria das brigas só acaba com um morto', () => {
    let dead = 0;
    for (const [a, b] of [['agulha', 'agulha'], ['arco', 'furia'], ['penguin', 'elo']] as [Kind, Kind][]) for (let n = 0; n < 4; n++) {
      const st = arena({ cols: 160 });
      st.random = dice(n * 7 + 3);
      st.time = 400 + n * 9;
      corners(st);
      const two = [put(st, someone(a, { seed: 50 + n * 13 }), 600), put(st, someone(b, { seed: 70 + n * 17 }), 640)] as const;
      for (const o of two) if (o.being.kind === 'penguin') o.being.spear = { shaft: 'espeto', tip: 'espeto' };
      for (const [x, y] of [two, [two[1], two[0]]] as const) y.take({ from: x, hurt: fullLife(y.being) * 0.08, x: y.x, y: y.y - 8, angle: 0, push: 20, how: 'bite', kind: 'bite' } as never);
      for (let s = 0; s < 60 && !two.some((o) => o.dead); s++) run(st, 1);
      if (two.some((o) => o.dead)) dead++;
    }
    expect(dead).toBeGreaterThanOrEqual(7);
  }, 60000);
});

describe('o rei dos pinguins é um apex', () => {
  const king = () => someone('penguin', { rank: 'king', role: 'king', seed: 21, size: undefined, plain: false });
  it('aguenta como um, e deixa a alma só ele', () => {
    const k = king();
    expect(fullLife(k)).toBeGreaterThan(80);
    expect(leftovers(k, dice(1)).filter((i) => i.type === 'soul')).toEqual([{ type: 'soul', of: 'penguin' }]);
    expect(leftovers(someone('penguin'), dice(1)).some((i) => i.type === 'soul')).toBe(false);
    expect(SOULS.penguin!.face.every((r) => r.length === 9)).toBe(true);
  });
  it('num mundo guardado antes, ganha a força e fica com a mesma parte da vida', () => {
    const w = new World(5);
    const k = [...w.beings.values()].find((b) => b.rank === 'king')!;
    k.tough *= KING.before.tough / KING.tough;
    k.force *= KING.before.force / KING.force;
    k.life = fullLife(k) * 0.5;
    const back = [...World.load(w.save())!.beings.values()].find((b) => b.rank === 'king')!;
    expect(fullLife(back)).toBeGreaterThan(80);
    expect(back.life / fullLife(back)).toBeCloseTo(0.5, 2);
  });
});

describe('quem quase não vê os seus se reproduz mais depressa', () => {
  it('a vontade de ter filhotes cresce sempre, e mais para o raro', () => {
    const urge = (crowd: number) => { const b = someone('bule'); Object.assign(b, { crowd, urge: 0, grown: 1, fuel: 1e3 }); ripen(b, 60, 1, 1); return b.urge; };
    expect(urge(0.5)).toBeGreaterThan(0);
    expect(urge(0)).toBeGreaterThan(urge(0.5) * 2);
  });
});

describe('a espécie coopera', () => {
  const meat = (from: Kind) => ({ type: 'meat', from, food: 30 }) as const;
  it('ninguém come carne dos seus, nem com fome, a não ser os canibais', () => {
    for (const kind of KINDS) expect(eats(kind, meat(kind)) > 0).toBe(has(kind, 'cannibal') && hunts(someone(kind)) > 0);
    expect(KINDS.filter((k) => has(k, 'cannibal')).length).toBeLessThan(8);
    for (const kind of ['penguin', 'lobo', 'urso'] as Kind[]) {
      const [b, dead] = [someone(kind), someone(kind, { seed: 9 })];
      b.fuel = 1;
      dead.flesh = 50;
      expect(eat(b, dead, 1)).toBe(0);
      expect(tear(b, dead)).toBeNull();
      expect(preyFor(kind, 2, kind, 0.5)).toBe(0);
    }
  });
  it('um esbarrão de lança entre pinguins é aviso; insistir vira briga', () => {
    let [first, second] = [0, 0];
    for (let n = 0; n < 6; n++) {
      const st = arena({ cols: 120 });
      st.time = 400;
      corners(st);
      const h = hero(st, 430);
      const v = put(st, someone('penguin', { seed: 30 + n, role: 'villager' }), 460);
      v.being.spear = { shaft: 'espeto', tip: 'espeto' };
      run(st, 1, h);
      const hit = () => v.take({ from: h, hurt: 0.8, x: v.x, y: v.y - 8, angle: 0, push: 30, how: 'throw', kind: 'spear' } as never);
      hit();
      run(st, 2.5, h);
      if (v.mind.intent.act === 'fight') first++;
      hit();
      let fought = false;
      run(st, 2, h, {}, () => { if (['fight', 'flee', 'bow'].includes(v.mind.intent.act)) fought = true; });
      if (fought) second++;
    }
    expect(first).toBeLessThanOrEqual(1);
    expect(second).toBeGreaterThanOrEqual(5);
  }, 30000);
  it('o rei aparta a briga dos seus, e o bando anda atrás dele', () => {
    const BOLD = { brave: 1, fierce: 0.8, curious: 0.5, tolerant: 0.2, loyal: 0.5, greedy: 0.3 };
    let [parted, led] = [0, 0];
    for (let n = 0; n < 4; n++) {
      const st = arena({ cols: 160 });
      st.random = dice(n + 1);
      st.time = 400;
      corners(st);
      const mk = (seed: number, x: number, more = {}) => { const a = put(st, someone('penguin', { seed, role: 'villager', pack: 77, ...more }), x); a.being.spear = { shaft: 'espeto', tip: 'espeto' }; return a; };
      const k = mk(21, 500, { rank: 'king', role: 'king', size: undefined, plain: false });
      const [a, b] = [mk(50 + n, 560, { pack: 5, temper: BOLD }), mk(70 + n, 600, { pack: 6, temper: BOLD })];
      const c = mk(90 + n, 470);
      run(st, 1.5);
      for (const [x, y] of [[a, b], [b, a], [a, b], [b, a]] as const) y.take({ from: x, hurt: 0.3, x: y.x, y: y.y - 8, angle: 0, push: 20, how: 'throw', kind: 'spear' } as never);
      let step = false;
      run(st, 12, undefined, {}, () => { const i = k.mind.intent; if (i.act === 'fight' || [a, b].some((p) => p.mind.intent.act === 'bow')) step = true; });
      if (step) parted++;
      if ((c.mind as unknown as { leader(): { life: unknown } | null }).leader()?.life === k) led++;
    }
    expect(parted).toBeGreaterThanOrEqual(3);
    expect(led).toBeGreaterThanOrEqual(3);
  }, 30000);
  it('o rei não segue ninguém, por mais que goste: vai na frente, e espera quem ficou para trás', () => {
    const acts = (king: boolean) => {
      const seen = new Set<string>();
      let errand = false;
      for (let n = 0; n < 3; n++) {
        const st = arena({ cols: 160 });
        st.random = dice(n + 1);
        st.time = 400;
        corners(st);
        const k = put(st, someone('penguin', { seed: 21, role: king ? 'king' : 'explorer', pack: 77, ...(king ? { rank: 'king' as const } : {}) }), 500);
        const h = hero(st, 560);
        feel(k.being, h.badge.id, { like: 1 }, st.time);
        run(st, 1, h);
        run(st, 8, h, { axis: 1, aimX: 1 }, () => { seen.add(k.mind.intent.act); });
        k.being.errand = null;
        k.mind.lost(h, { to: 'bo1' } as never, st.time);
        errand ||= (k.being as { errand: unknown }).errand !== null;
      }
      return { follows: seen.has('follow'), errand };
    };
    expect(acts(true)).toEqual({ follows: false, errand: false });
    expect(acts(false)).toEqual({ follows: true, errand: true });
    // Com destino, e um amigo parado lá atrás: espera um tempo, e depois vai.
    const go = (friend: boolean) => {
      const st = arena({ cols: 160 });
      st.time = 400;
      corners(st);
      st.haunts.push({ kind: 'door', to: 'bo1', wide: 60, x: 1270, y: floorOf(st), lush: 0, roofed: false, wet: false });
      const k = put(st, someone('penguin', { seed: 21, rank: 'king', role: 'king', pack: 77 }), 700);
      const h = hero(st, 500);
      if (friend) feel(k.being, h.badge.id, { like: 1 }, st.time);
      run(st, 1, h);
      k.being.errand = { to: 'bo1', at: st.time - 1 };
      const from = k.x;
      run(st, 5, h);
      const early = k.x - from;
      run(st, 14, h);
      return { early, late: k.x - from };
    };
    const [alone, kept] = [go(false), go(true)];
    expect(kept.early).toBeLessThan(alone.early - 40);
    expect(kept.late).toBeGreaterThan(100);
  }, 30000);
});
