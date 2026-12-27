import { describe, expect, it } from 'vitest';
import { stickAxis } from '../src/input';
import { Player, TUNING, type Controls } from '../src/player';

const DT = 1 / 120;
const idle: Controls = { axis: 0, jumpHeld: false, jumpPressed: false };
const run = (p: Player, seconds: number, c: Partial<Controls> = {}) => {
  let top = 0;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    p.step(DT, { ...idle, ...c, jumpPressed: !!c.jumpPressed && i === 0 }, -1000, 1000);
    top = Math.min(top, p.y);
  }
  return -top;
};

describe('movimento', () => {
  it('chega à velocidade máxima e para ao soltar', () => {
    const p = new Player();
    run(p, 0.5, { axis: 1 });
    expect(p.vx).toBe(TUNING.runSpeed);
    run(p, 0.2);
    expect(p.vx).toBe(0);
  });

  it('vira para o lado em que anda', () => {
    const p = new Player();
    run(p, 0.5, { axis: -1 });
    expect(p.vx).toBe(-TUNING.runSpeed);
    expect(p.facing).toBe(-1);
  });

  it('não sai da tela', () => {
    const p = new Player();
    for (let i = 0; i < 600; i++) p.step(DT, { ...idle, axis: 1 }, 0, 100);
    expect(p.x).toBe(100 - TUNING.halfWidth);
  });
});

describe('pulo', () => {
  it('segurado chega à altura configurada e volta ao chão', () => {
    const p = new Player();
    expect(run(p, 1, { jumpPressed: true, jumpHeld: true })).toBeCloseTo(TUNING.jumpHeight, 0);
    expect(p.grounded).toBe(true);
    expect(p.y).toBe(0);
  });

  it('toque curto pula mais baixo', () => {
    const p = new Player();
    const top = run(p, 1, { jumpPressed: true });
    expect(top).toBeGreaterThan(8);
    expect(top).toBeLessThan(TUNING.jumpHeight * 0.6);
  });

  it('não pula duas vezes no ar', () => {
    const p = new Player();
    run(p, 0.2, { jumpPressed: true, jumpHeld: true });
    const events = p.step(DT, { axis: 0, jumpHeld: true, jumpPressed: true }, -1000, 1000);
    expect(events).not.toContain('jump');
  });

  it('um toque pouco antes de pousar vale como pulo', () => {
    const p = new Player();
    p.step(DT, { axis: 0, jumpHeld: true, jumpPressed: true }, -1000, 1000);
    while (p.vy < 0 || p.y < -10) p.step(DT, { ...idle, jumpHeld: true }, -1000, 1000);
    p.step(DT, { axis: 0, jumpHeld: true, jumpPressed: true }, -1000, 1000);
    run(p, 0.1, { jumpHeld: true });
    expect(p.vy).toBeLessThan(0);
  });
});

describe('direcional', () => {
  it('ou anda ou fica parado, sem meia velocidade', () => {
    expect([-20, -5, -2, 0, 2, 5, 20].map(stickAxis)).toEqual([-1, -1, 0, 0, 0, 1, 1]);
  });
});
