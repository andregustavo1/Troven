import { expect, it } from 'vitest';
import { Layer } from '../src/layer';
import { airTime, Player, TUNING } from '../src/player';
import { flat } from '../src/terrain';

const rotated = (angle: number) => {
  const layer = new Layer();
  for (let y = -6; y < 0; y++) for (let x = -2; x < 2; x++) layer.set(x, y, 'red');
  layer.set(-2, -6, 'blue');
  const out = new Map<string, string>();
  layer.rotate(angle, -3, (x, y, c) => out.set(`${x},${y}`, c));
  return out;
};

it('meia volta e um quarto de volta preservam todos os pixels', () => {
  expect(rotated(Math.PI).size).toBe(24);
  expect(rotated(Math.PI).get('1,-1')).toBe('blue');
  expect(rotated(Math.PI / 2).size).toBe(24);
  expect(rotated(Math.PI / 2).get('2,-5')).toBe('blue');
});

it('airTime bate com a duração real do pulo cheio', () => {
  const p = new Player();
  const dt = 1 / 120;
  const idle = { axis: 0, jumpPressed: false };
  p.step(dt, { ...idle, jumpPressed: true, jumpHeld: false }, flat(-100, 100));
  let steps = 1;
  for (; !p.grounded; steps++) p.step(dt, { ...idle, jumpHeld: false }, flat(-100, 100));
  expect(steps * dt).toBeCloseTo(airTime(TUNING.jumpHeight), 1);
});
