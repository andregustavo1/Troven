import { describe, expect, it } from 'vitest';
import { HALF_WIDTH, collides, moveBody, type Body, type SolidAt } from '../src/player/physics';

const body = (over: Partial<Body> = {}): Body => ({
  x: 0.5, y: 1, z: 0.5, vx: 0, vy: 0, vz: 0, onGround: true, ...over,
});
/** Chão em y < 1 e uma parede de `height` blocos a partir de x = 3. */
const wall = (height: number): SolidAt => (x, y) => y < 1 || (x >= 3 && y < 1 + height);

function simulate(b: Body, solid: SolidAt, vx: number, seconds: number) {
  for (let i = 0; i < seconds * 60; i++) {
    b.vx = vx;
    b.vy -= 28 / 60;
    moveBody(b, solid, 1 / 60);
    expect(collides(solid, b.x, b.y, b.z)).toBe(false);
  }
}

describe('moveBody', () => {
  it('cai e pousa no chão mesmo em alta velocidade', () => {
    const b = body({ y: 60, vy: -45, onGround: false });
    simulate(b, wall(0), 0, 3);
    expect(b.y).toBe(1);
    expect(b.onGround).toBe(true);
  });

  it('sobe sozinho um degrau de 1 bloco', () => {
    const b = body();
    simulate(b, wall(1), 8, 1);
    expect(b.x).toBeGreaterThan(4);
    expect(b.y).toBe(2);
  });

  it('para encostado numa parede de 2 blocos', () => {
    const b = body();
    simulate(b, wall(2), 8, 1);
    expect(b.x).toBeCloseTo(3 - HALF_WIDTH);
    expect(b.y).toBe(1);
  });

  it('para encostado também andando no sentido negativo', () => {
    const b = body();
    simulate(b, (x, y) => y < 1 || (x < -3 && y < 3), -8, 1);
    expect(b.x).toBeCloseTo(-3 + HALF_WIDTH);
  });
});
