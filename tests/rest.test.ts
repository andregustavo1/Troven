import { expect, it } from 'vitest';
import { arena, hero, put, run, someone, still } from './arena';

it('na espera entre espetos ele não descansa a lança: só uns segundos depois da luta', () => {
  const stage = arena();
  const h = hero(stage, 200, undefined, true);
  run(stage, 1, h);
  expect(h.restingWeapon).toBe(true);
  let rested = false;
  for (let i = 0; i < 3; i++) {
    run(stage, 0.05, h, { attackPressed: true, attackHeld: true });
    run(stage, 0.02, h, { attackReleased: true });
    run(stage, 2, h, {}, () => { rested ||= h.restingWeapon; });
  }
  expect(rested).toBe(false);
  run(stage, 5, h);
  expect(h.restingWeapon).toBe(true);
});
it('apanhar, ou ter por perto alguém que golpeia, também é luta; longe, não', () => {
  const stage = arena();
  const h = hero(stage, 200, undefined, true);
  run(stage, 1, h);
  h.take({ from: null, hurt: 0.1, x: 200, y: h.y, angle: 0, push: 0, how: 'body', part: 'body' });
  run(stage, 2, h);
  expect(h.restingWeapon).toBe(false);
  run(stage, 6, h);
  expect(h.restingWeapon).toBe(true);
  const foe = put(stage, someone('lobo'), 300);
  still(foe);
  for (const [x, rests] of [[620, true], [300, false]] as const) {
    foe.body.x = x;
    Object.defineProperty(foe, 'striking', { get: () => 'warn', configurable: true });
    run(stage, 0.2, h);
    expect(h.restingWeapon).toBe(rests);
  }
});
