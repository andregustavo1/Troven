import { describe, expect, it } from 'vitest';
import { Attack } from '../src/player/attack';

const DT = 1 / 240;
/** Roda o ataque e devolve as etapas por que passou, na ordem. */
function record(wanted: (time: number) => boolean, seconds: number) {
  const attack = new Attack();
  const log: string[] = [];
  for (let t = 0; t < seconds; t += DT) {
    attack.step(wanted(t), DT);
    const now = attack.active ? `${attack.strike}:${attack.stage}` : 'livre';
    if (log[log.length - 1] !== now) log.push(now);
  }
  return log;
}

describe('Attack', () => {
  it('um toque dá um golpe só, com recuperação', () => {
    expect(record((t) => t === 0, 2)).toEqual(['0:buildup', '0:action', '0:recover', 'livre']);
  });

  it('segurando, dá um golpe por segundo e alterna as 3 variações', () => {
    const attack = new Attack();
    const hits: { time: number; strike: number }[] = [];
    for (let t = 0; t < 4.5; t += DT) {
      attack.step(true, DT);
      if (attack.landed) hits.push({ time: t, strike: attack.strike });
    }
    expect(hits.map((h) => h.strike)).toEqual([0, 1, 2, 0, 1]);
    for (let i = 1; i < hits.length; i++) expect(hits[i].time - hits[i - 1].time).toBeCloseTo(1, 1);
  });

  it('guarda o toque pouco adiantado e esquece o que veio cedo demais', () => {
    const attack = new Attack();
    expect(attack.step(true, DT)).toBe(true);
    const wait = (seconds: number) => {
      for (let t = 0; t < seconds; t += DT) attack.step(false, DT);
    };
    wait(0.5);
    expect(attack.step(true, DT)).toBe(true);
    expect(attack.active && attack.strike === 1).toBe(false);
    wait(0.35);
    expect(attack.step(true, DT)).toBe(false);
    wait(0.2);
    expect(attack.step(true, DT)).toBe(true);
    expect(attack).toMatchObject({ active: true, strike: 1 });
  });
});
