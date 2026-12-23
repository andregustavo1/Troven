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
    expect(record((t) => t === 0, 1)).toEqual(['0:buildup', '0:action', '0:recover', 'livre']);
  });

  it('segurar emenda o segundo golpe sem recuperar do primeiro e recomeça', () => {
    expect(record(() => true, 0.9).slice(0, 7)).toEqual([
      '0:buildup', '0:action', '1:buildup', '1:action', '1:recover', 'livre', '0:buildup',
    ]);
  });

  it('só consome o toque guardado quando ele vira golpe', () => {
    const attack = new Attack();
    expect(attack.step(true, DT)).toBe(true);
    expect(attack.step(true, DT)).toBe(false);
    while (attack.strike === 0) if (attack.step(true, DT)) break;
    expect(attack).toMatchObject({ active: true, strike: 1, stage: 'buildup' });
  });
});
