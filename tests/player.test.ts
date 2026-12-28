import { describe, expect, it } from 'vitest';
import { stickAxis } from '../src/input';
import { Player, TUNING, type Controls } from '../src/player';

const DT = 1 / 120;
const idle: Controls = { axis: 0, jumpHeld: false, jumpReleased: false };
const run = (p: Player, seconds: number, c: Partial<Controls> = {}) => {
  let top = 0;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    p.step(DT, { ...idle, ...c, jumpReleased: !!c.jumpReleased && i === 0 }, -1000, 1000);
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
  const hold = { jumpHeld: true };
  const release = { jumpReleased: true };

  it('só sai do chão ao soltar', () => {
    const p = new Player();
    expect(run(p, 2, hold)).toBeCloseTo(0);
    expect(p.charged).toBe(true);
  });

  it('toque curto dá o pulo simples', () => {
    const p = new Player();
    run(p, 0.08, hold);
    expect(run(p, 1.5, release)).toBeCloseTo(TUNING.jumpHeight, 0);
    expect(p.y).toBe(0);
  });

  it('quase carregado ainda é pulo simples; carregado é alto', () => {
    const p = new Player();
    run(p, TUNING.chargeTime - 0.05, hold);
    expect(run(p, 1.5, release)).toBeCloseTo(TUNING.jumpHeight, 0);
    run(p, TUNING.chargeTime + 0.05, hold);
    expect(run(p, 1.5, release)).toBeCloseTo(TUNING.highJumpHeight, 0);
  });

  it('toque cancelado não pula e perde a carga', () => {
    const p = new Player();
    run(p, 0.5, hold);
    expect(run(p, 0.5)).toBeCloseTo(0);
    expect(p.charge).toBe(0);
  });

  it('segurar no ar só começa a carregar no pouso', () => {
    const p = new Player();
    run(p, 0.1, release);
    run(p, 0.1, hold);
    expect(p.charge).toBe(0);
    while (!p.grounded) run(p, DT, hold);
    run(p, 0.1, hold);
    expect(p.charge).toBeGreaterThan(0);
    expect(p.charged).toBe(false);
  });

  it('não pula duas vezes no ar, mas um toque pouco antes de pousar vale', () => {
    const p = new Player();
    run(p, 0.1, release);
    expect(p.step(DT, { ...idle, ...release }, -1000, 1000)).not.toContain('jump');
    while (p.vy < 0 || p.y < -10) run(p, DT);
    run(p, 0.1, release);
    expect(p.vy).toBeLessThan(0);
  });

  it('no ar é ligeiramente mais rápido e volta ao normal no chão', () => {
    const p = new Player();
    run(p, 0.5, { axis: 1 });
    run(p, 0.2, { axis: 1, ...release });
    expect(p.vx).toBe(TUNING.airSpeed);
    run(p, 1, { axis: 1 });
    expect(p.vx).toBe(TUNING.runSpeed);
  });
});

describe('direcional', () => {
  it('ou anda ou fica parado, sem meia velocidade', () => {
    expect([-20, -5, -2, 0, 2, 5, 20].map(stickAxis)).toEqual([-1, -1, 0, 0, 0, 1, 1]);
  });
});

describe('carregando o arremesso', () => {
  const run = (p: Player, seconds: number, slow: boolean) => {
    for (let t = 0; t < seconds; t += 1 / 120) p.step(1 / 120, { axis: 1, jumpHeld: false, jumpReleased: false, slow }, 0, 5000);
  };

  it('anda com metade da velocidade', () => {
    const p = new Player();
    run(p, 1, false);
    run(p, 1, true);
    expect(p.vx).toBe(TUNING.runSpeed / 2);
  });

  it('não freia um pulo já embalado, nem deixa acelerar além da metade', () => {
    const fast = new Player();
    run(fast, 1, false);
    fast.grounded = false;
    fast.vy = -200;
    const before = fast.vx;
    run(fast, 0.3, true);
    expect(fast.vx).toBe(before);
    const slow = new Player();
    slow.grounded = false;
    slow.vy = -200;
    run(slow, 0.4, true);
    expect(slow.vx).toBe(TUNING.airSpeed / 2);
  });
});
