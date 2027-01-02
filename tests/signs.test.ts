import { describe, expect, it } from 'vitest';
import { fullLife, type Being } from '../src/life/being';
import { reserveOf } from '../src/life/hunger';
import { Ink } from '../src/life/ink';
import { Pulse, gauntOf, goreOf, signsOf, stepOf, type Beat } from '../src/life/signs';
import { KINDS } from '../src/life/species';
import { Ghost, Field } from '../src/world/field';
import { arena, hero, put, run, someone, still } from './arena';

const set = (b: Being, life: number, food: number) => { b.life = fullLife(b) * life; b.fuel = reserveOf(b) * food; return b; };

describe('os sinais do corpo', () => {
  it('inteiro e de barriga cheia, nada aparece', () => {
    expect(signsOf(set(someone('raio'), 1, 0.9))).toEqual({ gore: 0, gaunt: 0, ebb: 0, lack: 0 });
  });
  it('ferida e fome aparecem antes de atrapalhar, e não se confundem', () => {
    const cut = signsOf(set(someone('raio'), 0.75, 0.9));
    expect(cut.gore).toBeGreaterThan(0.1);
    expect([cut.ebb, cut.gaunt]).toEqual([0, 0]);
    const thin = signsOf(set(someone('raio'), 1, 0.3));
    expect(thin.gaunt).toBeGreaterThan(0.3);
    expect([thin.lack, thin.gore]).toEqual([0, 0]);
  });
  it('a virada acontece uma vez só, mesmo tremendo na beira', () => {
    let was = 0;
    let turns = 0;
    for (let i = 0; i < 50; i++) { const now = stepOf(0.42 + (i % 2 ? 0.02 : -0.02), was); if (now !== was) turns++; was = now; }
    expect(turns).toBeLessThanOrEqual(2);
  });
  it('piorar, doer e melhorar têm cada um o seu momento', () => {
    const b = set(someone('raio'), 1, 0.9);
    const p = new Pulse();
    const go = (s: number) => { const out: Beat[] = []; for (let i = 0; i < s * 20; i++) { const q = p.step(0.05, signsOf(b), () => 0.5); if (q) out.push(q); } return out; };
    expect(go(30)).toEqual([]);
    set(b, 0.3, 0.9);
    const bad = go(40);
    expect(bad[0]).toBe('hurt');
    expect(bad).toContain('ache');
    set(b, 1, 0.9);
    expect(go(1)).toEqual(['better']);
    set(b, 1, 0.05);
    expect(go(40)).toEqual(expect.arrayContaining(['starve', 'pang']));
  });
  it('todo bicho muda de cara, ferido ou com fome', () => {
    const ink = new Ink();
    const plain: string[] = [];
    for (const kind of KINDS) {
      const look = (life: number, food: number) => {
        const stage = arena({ water: 8 });
        const a = put(stage, set(someone(kind, { id: 5, seed: 4242 }), life, food), 300);
        still(a);
        run(stage, 0.05);
        const seen = new Map<number, number>();
        const mark = (_x: number, _y: number, c: number) => { seen.set(c, (seen.get(c) ?? 0) + 1); };
        a.draw({ sees: () => true, put: mark, plot: () => {}, under: () => 0 } as never, ink);
        return seen;
      };
      const differ = (a: Map<number, number>, b: Map<number, number>) => [...b.keys()].filter((c) => !a.has(c)).length;
      const well = look(1, 0.9);
      if (differ(well, look(0.3, 0.9)) < 2 || differ(well, look(1, 0.05)) < 2) plain.push(kind);
    }
    expect(plain).toEqual([]);
  }, 30000);
});

describe('os outros leem os sinais', () => {
  const seen = (life: number, food: number) => {
    const stage = arena();
    stage.time = 390;
    const a = put(stage, someone('penguin'), 300);
    a.body.facing = 1;
    a.being.temper.curious = 0.8;
    const b = put(stage, set(someone('penguin'), life, food), 380);
    still(b);
    run(stage, 6, undefined, {}, () => { set(b.being, life, food); });
    return a.mind.tracks.get(b.being.id)!;
  };
  it('sabem se é ferida ou fome', () => {
    const [cut, thin] = [seen(0.3, 0.9), seen(1, 0.1)];
    expect(cut.sore).toBeGreaterThan(0.4);
    expect(cut.lean).toBeLessThan(0.2);
    expect(thin.lean).toBeGreaterThan(0.3);
    expect(thin.sore).toBeLessThan(0.05);
  });
  it('longe do jogador o corpo mostra o mesmo', () => {
    const b = set(someone('raio'), 0.4, 0.1);
    const g = new Ghost(b, new Field('vi1', 390, 5, null), 200, 100);
    expect([g.gore, g.gaunt]).toEqual([goreOf(b), gauntOf(b)]);
  });
  it('o do jogador mostra como qualquer um', () => {
    const stage = arena();
    const h = hero(stage, 200);
    set(h.being, 0.4, 0.1);
    run(stage, 0.1, h);
    expect(h.gore).toBeCloseTo(goreOf(h.being), 1);
    expect(h.gaunt).toBeCloseTo(gauntOf(h.being), 1);
  });
});
