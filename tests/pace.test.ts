import { expect, it } from 'vitest';
import { COMBAT } from '../src/combat';
import { PACE } from '../src/pace';

it('o jogo anda um pouco mais devagar, e a janela do parry não muda', () => {
  expect(PACE).toBeLessThan(1);
  expect(COMBAT.parryWindow / PACE).toBeCloseTo(0.2);
  expect(COMBAT.perfectWindow / PACE).toBeCloseTo(0.1);
});
