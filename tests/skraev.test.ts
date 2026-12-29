import { describe, expect, it } from 'vitest';
import { SKRAEV, Skraev, type SkraevHit } from '../src/skraev';
import { SPECTRE } from '../src/spectre';

const DT = 1 / 120;
const WIDTH = 363;
const RUN = 105;

interface Dummy { x: number; y: number; v: number; box: { x0: number; x1: number; y0: number; y1: number } }

/** Luta em que o primeiro ataque é sorteado por `roll` e `move` guia o alvo a cada passo. */
function fight(roll: number, wounded = false) {
  const skraev = new Skraev(() => roll);
  const dummy: Dummy = { x: 60, y: 0, v: 0, get box() { return { x0: this.x - 7, x1: this.x + 7, y0: this.y - 22, y1: this.y }; } };
  skraev.enter(dummy.x, WIDTH);
  if (wounded) while (skraev.health.current > skraev.health.max * SKRAEV.rageAt) skraev.hit(1, 0, 0);
  const hits: SkraevHit<Dummy>[] = [];
  const seen: string[] = [];
  const step = (seconds: number, move?: (types: string[]) => void) => {
    for (let i = 0; i < seconds / DT; i++) {
      dummy.x += dummy.v * DT;
      if (dummy.x < 7 || dummy.x > WIDTH - 7) dummy.v *= -1;
      const out = skraev.step(DT, [dummy], WIDTH);
      hits.push(...out.hits);
      const types = out.events.map((e) => ('tense' in e ? `${e.type}:${e.tense}` : e.type));
      seen.push(...types);
      move?.(types);
    }
  };
  /** Vai até o começo do ataque. */
  const until = (type: string) => {
    for (let i = 0; i < 15 / DT && !seen.includes(type); i++) step(DT);
    expect(seen).toContain(type);
  };
  return { skraev, dummy, hits, seen, step, until };
}
const [PAST, FUTURE, DIVE] = [0.1, 0.5, 0.95];

const struck = (hits: SkraevHit<Dummy>[], tense: string) => hits.some((h) => h.spectre?.tense === tense);

describe('Skraev', () => {
  it('o espectro do passado persegue pelo rastro: parado, alcança; correndo, não', () => {
    for (const [v, caught] of [[0, true], [RUN, false]] as const) {
      const f = fight(PAST);
      f.until('chase:past');
      f.dummy.v = v;
      f.step(1.4);
      expect(f.seen).toContain('cut:past');
      expect(struck(f.hits, 'past')).toBe(caught);
    }
  });

  it('voltar pelo próprio caminho é ir de encontro a ele, a não ser por cima', () => {
    for (const [high, caught] of [[0, true], [-40, false]] as const) {
      const f = fight(PAST);
      f.until('chase:past');
      f.dummy.v = RUN;
      f.step(1);
      f.dummy.v = -RUN;
      f.dummy.y = high;
      f.step(0.5);
      expect(struck(f.hits, 'past')).toBe(caught);
    }
  });

  it('o espectro do passado repete também a altura', () => {
    const f = fight(PAST);
    f.until('chase:past');
    f.dummy.v = RUN;
    f.dummy.y = -40;
    f.step(1.2);
    expect(f.skraev.spectres[0]!.up).toBe(40);
  });

  it('o do futuro espera onde o alvo vai estar: correndo sem mudar, acerta; mudando a cada sinal, não', () => {
    for (const [turns, caught] of [[false, true], [true, false]] as const) {
      const f = fight(FUTURE);
      f.until('call:future');
      f.dummy.x = 100;
      f.dummy.v = RUN;
      f.step(3.3, (types) => { if (turns && types.includes('mark:future')) f.dummy.v *= -1; });
      expect(f.seen.filter((t) => t === 'cut:future')).toHaveLength(SKRAEV.future.count);
      expect(struck(f.hits, 'future')).toBe(caught);
    }
  });

  it('mergulha onde o alvo vai estar, e lá em cima ninguém o acerta', () => {
    for (const [turns, caught] of [[false, true], [true, false]] as const) {
      const f = fight(DIVE);
      f.until('crouch');
      f.dummy.x = 100;
      f.dummy.v = RUN;
      let high = false;
      f.step(1.8, (types) => {
        if (types.includes('lock')) {
          high = f.skraev.gone && !f.skraev.solid && f.skraev.box.y1 < -100;
          if (turns) f.dummy.v *= -1;
        }
      });
      expect(high).toBe(true);
      expect(f.hits.some((h) => h.kind === 'dive')).toBe(caught);
    }
  });

  it('com metade da vida o tempo se parte, uma vez só, e os dois espectros atacam juntos', () => {
    const f = fight(0.99, true);
    f.until('split');
    f.step(4);
    expect(f.seen).toContain('chase:past');
    expect(f.seen).toContain('mark:future');
    f.step(30);
    expect(f.seen.filter((t) => t === 'split')).toHaveLength(1);
  });

  it('nos três tempos, passado e futuro caem dos lados de quem para; o corpo cai em cima', () => {
    for (const leaves of [true, false]) {
      let before = Infinity;
      const f = fight(0.7, true);
      f.until('split');
      f.until('crouch');
      f.hits.length = 0;
      f.dummy.x = 120;
      f.dummy.v = RUN;
      f.step(3, (types) => {
        if (types.includes('mark:past')) f.dummy.v = 0;
        if (types.includes('land') || f.hits.length) f.dummy.v = 0;
        // Depois dos espectros, quem não sai do lugar leva o corpo.
        else if (leaves && f.seen.filter((t) => t.startsWith('cut')).length >= before + 2) f.dummy.v = RUN;
        if (types.includes('mark:past')) before = f.seen.filter((t) => t.startsWith('cut')).length;
      });
      expect(f.hits.map((h) => h.kind)).toEqual(leaves ? [] : ['dive']);
    }
  });

  it('partido o tempo, o passado repete a garra no mesmo lugar', () => {
    const f = fight(0, true);
    f.until('split');
    f.dummy.x = f.skraev.x - 40;
    f.seen.length = 0;
    f.until('claw');
    const [echo] = f.skraev.spectres;
    expect(echo).toMatchObject({ act: 'claw', tense: 'past' });
    f.step(SKRAEV.echo + 0.05);
    expect(f.seen).toContain('cut:past');
  });

  it('um teletransporte não conta como velocidade', () => {
    const f = fight(FUTURE);
    f.until('call:future');
    f.dummy.x = 200;
    f.until('mark:future');
    expect(Math.abs(f.skraev.spectres[0]!.x - 200)).toBeLessThan(2);
  });

  it('nunca repete o ataque anterior, e de perto usa a garra', () => {
    const f = fight(0.05);
    f.dummy.x = 200;
    const attacks: string[] = [];
    f.step(60, (types) => attacks.push(...types.filter((t) => /^(call|claw|crouch)/.test(t))));
    expect(attacks.length).toBeGreaterThan(8);
    expect(attacks).toContain('claw');
    attacks.forEach((name, i) => i && expect(name).not.toBe(attacks[i - 1]));
  });

  it('golpe no astro tira 2 e não interrompe; o parry perfeito quebra os espectros', () => {
    const f = fight(FUTURE);
    f.until('mark:future');
    const { skraev } = f;
    const before = skraev.health.current;
    expect(skraev.hit(1, 0, skraev.crown.y1 - 9, (skraev.crown.x0 + skraev.crown.x1) / 2).critical).toBe(true);
    expect(before - skraev.health.current).toBe(2);
    f.step(1.4);
    const marks = f.seen.filter((t) => t === 'mark:future').length;
    expect(marks).toBeGreaterThan(2);
    const left = skraev.health.current;
    skraev.punish(1);
    expect(skraev.health.current).toBe(left);
    expect(skraev.spectres).toHaveLength(0);
    f.step(0.4);
    expect(f.seen.filter((t) => t === 'mark:future')).toHaveLength(marks);
  });

  it('a perseguição aparada volta a ferir só depois de um instante', () => {
    const f = fight(PAST);
    f.until('chase:past');
    f.step(SPECTRE.chase.fly + 0.9);
    const [a, b] = f.hits;
    expect(a!.kind).toBe('spectre');
    expect(b!.kind).toBe('spectre');
    expect(f.hits.length).toBeLessThan(4);
  });

  it('caído, não deixa espectros', () => {
    const f = fight(FUTURE);
    f.until('mark:future');
    while (f.skraev.alive) f.skraev.hit(1, 0, 0);
    expect(f.skraev.spectres).toHaveLength(0);
  });
});
