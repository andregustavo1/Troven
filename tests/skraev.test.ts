import { describe, expect, it } from 'vitest';
import { REND, SKRAEV, Skraev, type SkraevHit } from '../src/skraev';

const DT = 1 / 120;
const WIDTH = 363;
const RUN = 105;

interface Dummy { x: number; v: number; box: { x0: number; x1: number; y0: number; y1: number } }

/** Luta em que o primeiro ataque é sorteado por `roll` e `move` guia o alvo a cada passo. */
function fight(roll: number, wounded = false) {
  const skraev = new Skraev(() => roll);
  const dummy: Dummy = { x: 60, v: 0, get box() { return { x0: this.x - 7, x1: this.x + 7, y0: -22, y1: 0 }; } };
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

describe('Skraev', () => {
  it('o passado corta onde o alvo estava: parado, acerta; correndo, não', () => {
    for (const [v, struck] of [[0, true], [RUN, false]] as const) {
      const f = fight(PAST);
      f.until('call:past');
      f.dummy.v = v;
      f.step(2);
      expect(f.seen.filter((t) => t === 'rend:past')).toHaveLength(REND.past.count);
      expect(f.hits.some((h) => h.rend?.tense === 'past')).toBe(struck);
    }
  });

  it('o futuro corta onde o alvo vai estar: correndo sem mudar, acerta; mudando a cada marca, não', () => {
    for (const [turns, struck] of [[false, true], [true, false]] as const) {
      const f = fight(FUTURE);
      f.until('call:future');
      f.dummy.x = 100;
      f.dummy.v = RUN;
      f.step(2.2, (types) => { if (turns && types.includes('mark:future')) f.dummy.v *= -1; });
      expect(f.hits.some((h) => h.rend?.tense === 'future')).toBe(struck);
    }
  });

  it('mergulha onde o alvo vai estar, e lá em cima ninguém o acerta', () => {
    for (const [turns, struck] of [[false, true], [true, false]] as const) {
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
      expect(f.hits.some((h) => h.kind === 'dive')).toBe(struck);
    }
  });

  it('com metade da vida chama os dois tempos de uma vez', () => {
    const f = fight(0.99, true);
    f.until('mark:past');
    f.step(2);
    expect(f.seen).toContain('mark:future');
  });

  it('um teletransporte não conta como velocidade', () => {
    const f = fight(FUTURE);
    f.until('call:future');
    f.dummy.x = 200;
    f.until('mark:future');
    expect(Math.abs(f.skraev.rends[0]!.x - 200)).toBeLessThan(2);
  });

  it('nunca repete o ataque anterior, e de perto usa a garra', () => {
    const f = fight(0.05);
    f.dummy.x = 200;
    const attacks: string[] = [];
    f.step(40, (types) => attacks.push(...types.filter((t) => /^(call|claw|crouch)/.test(t))));
    expect(attacks.length).toBeGreaterThan(8);
    expect(attacks).toContain('claw');
    attacks.forEach((name, i) => i && expect(name).not.toBe(attacks[i - 1]));
  });

  it('golpe na cabeça tira 2 e não interrompe; o parry perfeito, sim', () => {
    const f = fight(PAST);
    f.until('mark:past');
    const { skraev } = f;
    const before = skraev.health.current;
    expect(skraev.hit(1, 0, -49, skraev.x + skraev.facing * 19).critical).toBe(true);
    expect(before - skraev.health.current).toBe(2);
    f.step(0.5);
    expect(f.seen.filter((t) => t === 'mark:past').length).toBeGreaterThan(2);
    const marks = f.seen.filter((t) => t === 'mark:past').length;
    skraev.punish(1);
    f.step(0.4);
    expect(f.seen.filter((t) => t === 'mark:past')).toHaveLength(marks);
  });

  it('caído, não deixa rasgos', () => {
    const f = fight(PAST);
    f.until('mark:past');
    while (f.skraev.alive) f.skraev.hit(1, 0, 0);
    expect(f.skraev.rends).toHaveLength(0);
  });
});
