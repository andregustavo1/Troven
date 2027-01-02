import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/life/actor';
import { Ink } from '../src/life/ink';
import { SPECIES, type Kind } from '../src/life/species';
import { spell } from '../src/life/spin';
import type { Screen } from '../src/screen';
import type { Haunt } from '../src/life/life';
import { arena, floorOf, put, run, someone, still } from './arena';

const ink = new Ink();
/** O que se vê dele agora, coluna a coluna. */
function seen(a: Actor) {
  let [l, r, n] = [Infinity, -Infinity, 0];
  const see = (x: number) => { n++; l = Math.min(l, x); r = Math.max(r, x); };
  a.draw({ put: see, plot: () => {}, sees: () => true, under: () => 0 } as unknown as Screen, ink);
  return { l, r, n };
}
const KINDS = (Object.keys(SPECIES) as Kind[]).filter((k) => k !== 'penguin' && SPECIES[k].legs.swim !== 'only');
const door = (x: number, y: number): Haunt => ({ kind: 'door', to: 'bo1', wide: 60, x, y, lush: 0, roofed: false, wet: false });

describe('virar de lado', () => {
  for (const part of [0, 1, 2, 3]) it(`o corpo grande gira: nenhum pula de um lado para o outro, e a cabeça já manda no lado novo (${part + 1} de 4)`, () => {
    for (const kind of KINDS.filter((_, i) => i % 4 === part)) {
      const stage = arena({ cols: 110, rows: 34 });
      const a = put(stage, someone(kind), 440);
      const mind = still(a);
      mind.intent.to = null;
      mind.intent.face = { x: 800, y: a.y };
      run(stage, 0.7);
      let was = seen(a);
      const width = was.r - was.l;
      if (width < 50) continue;
      mind.intent.face = { x: 80, y: a.y };
      let worst = 0;
      for (let t = 0; t < 1.2; t += 1 / 60) {
        run(stage, 1 / 60);
        const now = seen(a);
        // A ponta mais ligeira, por quadro: o espelho de antes a jogava de um lado a outro de uma vez.
        worst = Math.max(worst, Math.abs(now.l + now.r - was.l - was.r) / 2);
        expect(now.n, `${kind} não some no meio do giro`).toBeGreaterThan(30);
        was = now;
      }
      if (a.body.mode !== 'ground') continue;
      expect(a.facing, kind).toBe(-1);
      expect(a.p.facing, kind).toBe(-1);
      expect(worst, `${kind}, de ${width} de largura`).toBeLessThan(6 + width * 0.3);
    }
  });
  it('quanto maior, mais demora, e quem ataca termina antes do aviso acabar', () => {
    expect(spell(20)).toBeLessThan(spell(70));
    expect(spell(400) / 2.6).toBeLessThan(0.45);
  });
});

describe('passar de uma sala a outra', () => {
  for (const kind of ['lobo', 'alfa', 'veu', 'chifre', 'torre'] as Kind[]) it(`${kind} sai andando: some aos poucos, e já não está na sala para as regras`, () => {
    const stage = arena({ cols: 110, rows: 34 });
    const a = put(stage, someone(kind), 30);
    still(a);
    run(stage, 0.3);
    const before = seen(a).n;
    stage.leave(a, door(6, floorOf(stage)));
    expect(stage.lives).not.toContain(a);
    const counts: number[] = [];
    for (let t = 0; t < 5 && stage.leaving.length; t += 1 / 20) { run(stage, 1 / 20); const s = seen(a); counts.push(s.n); if (s.n) expect(s.l).toBeGreaterThanOrEqual(0); }
    expect(stage.leaving).toHaveLength(0);
    expect(counts.filter((n) => n > 0 && n < before * 0.85).length, 'quadros pela metade').toBeGreaterThan(2);
    expect(counts.at(-1)).toBeLessThan(before * 0.05 + 4);
  });
  for (const kind of ['lobo', 'alfa', 'veu', 'chifre', 'torre'] as Kind[]) it(`${kind} chega de fora para dentro, e logo está inteiro`, () => {
    const stage = arena({ cols: 110, rows: 34 });
    const a = put(stage, someone(kind), 20);
    still(a);
    a.emerge(stage.outward(door(6, floorOf(stage))));
    expect(seen(a).n, 'nada à vista no começo').toBeLessThan(30);
    run(stage, 0.15);
    const early = seen(a).n;
    run(stage, 2.2);
    const whole = seen(a);
    expect(whole.n).toBeGreaterThan(early + 100);
    expect(Math.abs((whole.l + whole.r) / 2 - a.x)).toBeLessThan(140);
  });
});
