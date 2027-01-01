import { describe, expect, it } from 'vitest';
import { fullLife, KING } from '../src/life/being';
import { ripen } from '../src/life/brood';
import { leftovers } from '../src/life/blows';
import type { Kind } from '../src/life/species';
import { SOULS } from '../src/souls';
import { World } from '../src/world/ecology';
import { dice } from '../src/world/random';
import { arena, corners, put, run, someone } from './arena';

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
      two[1].take({ from: two[0], hurt: fullLife(two[1].being) * 0.08, x: two[1].x, y: two[1].y - 8, angle: 0, push: 40, how: 'bite', kind: 'bite' } as never);
      fights++;
      // Largados um ao lado do outro, como se nada tivesse havido, antes de qualquer desfecho.
      let idle = 0;
      let done = false;
      run(st, 25, undefined, {}, () => {
        const acts = two.map((o) => o.mind.intent.act);
        if (two.some((o) => o.dead || !st.lives.includes(o)) || Math.abs(two[0].x - two[1].x) > 170 || acts.some((x) => x === 'flee' || x === 'bow')) done = true;
        if (!done && acts.every((x) => calm.has(x))) idle += 1 / 120;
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
