import { describe, expect, it } from 'vitest';
import { Combat, COMBAT, type CombatEvent } from '../src/combat';
import { damageOf, weightOf } from '../src/damage';
import { Player, TUNING } from '../src/player';
import { flat } from '../src/terrain';

const none = { aimX: 0, aimY: 0, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false };
type Hit = Extract<CombatEvent, { type: 'hit' }>;

/** Golpeia para a direita com o corpo nesta velocidade; `hold` em passos. */
function strike(vx: number, vy: number, hold: number, aim = { aimX: 1, aimY: 0 }) {
  const player = new Player();
  Object.assign(player, { x: 100, y: -40, grounded: false });
  const combat = new Combat();
  for (let n = 0; n < 300; n++) {
    Object.assign(player, { vx, vy });
    const events = combat.step(1 / 120, { ...none, ...aim, attackPressed: n === 0, attackHeld: n < hold, attackReleased: n === hold }, player, flat(0, 900), [
      { x0: 112, x1: 140, y0: -120, y1: 0 }, { x0: 60, x1: 95, y0: -120, y1: 0 },
    ]);
    const hit = events.find((e): e is Hit => e.type === 'hit');
    if (hit) return hit;
  }
  throw new Error('não acertou');
}

describe('dano', () => {
  it('cresce com a velocidade do encontro e com o ponto fraco, e nunca fica abaixo da base', () => {
    expect(damageOf(0, false)).toBe(1);
    expect(damageOf(-200, false)).toBe(1);
    expect(damageOf(225, false)).toBe(2);
    expect(damageOf(225, true)).toBe(3);
    expect([weightOf(1), weightOf(3), weightOf(99)]).toEqual([0, 0.5, 1]);
  });

  it('só conta o embalo na direção do golpe', () => {
    expect(strike(0, 0, 3).speed).toBe(0);
    expect(strike(TUNING.pounceSpeed, 0, 3).speed).toBeCloseTo(TUNING.pounceSpeed);
    expect(strike(-TUNING.pounceSpeed, 0, 3).speed).toBe(0);
    expect(strike(0, 200, 3).speed).toBeCloseTo(0);
  });

  it('o arremesso soma o embalo do pinguim; para trás, não perde nada', () => {
    const still = strike(0, 0, 90).speed;
    expect(still).toBeGreaterThan(COMBAT.throwMaxSpeed - 5);
    expect(strike(110, 0, 90).speed).toBeCloseTo(still + 110, -1);
    expect(strike(-110, 0, 90).speed).toBeCloseTo(still, -1);
  });
});
