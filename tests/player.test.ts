import { describe, expect, it } from 'vitest';
import { stickAxis } from '../src/input';
import { airTime, jumpKind, Player, TUNING, type Controls, type JumpKind } from '../src/player';

const DT = 1 / 120;
const idle: Controls = { axis: 0, jumpPressed: false };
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
  const press = { jumpPressed: true };
  const up = { ...press, aimY: -1 };
  const down = { ...press, aimY: 1 };
  const side = (dir: 1 | -1) => ({ ...press, axis: dir, aimX: dir });

  it('o direcional escolhe o pulo', () => {
    const cases: [number, number, JumpKind][] = [
      [0, 0, 'jump'], [0, -1, 'highJump'], [0, 1, 'quickJump'], [1, 0, 'dashJump'], [-1, 0, 'dashJump'],
      [1, -0.4, 'dashJump'], [1, 0.4, 'dashJump'], [0.4, -1, 'highJump'], [1, -1, 'highJump'], [-1, 1, 'quickJump'],
    ];
    for (const [x, y, kind] of cases) {
      expect(jumpKind(x, y)).toBe(kind);
      expect(new Player().step(DT, { ...idle, ...press, aimX: x, aimY: y }, -1000, 1000)).toContain(kind);
    }
  });

  it('cada pulo tem sua altura', () => {
    for (const [c, height] of [
      [press, TUNING.jumpHeight], [side(1), TUNING.jumpHeight], [up, TUNING.highJumpHeight], [down, TUNING.quickJumpHeight],
    ] as const) {
      const p = new Player();
      expect(Math.abs(run(p, 1.5, c) - height)).toBeLessThan(0.6);
      expect(p.y).toBe(0);
    }
  });

  it('o rápido volta ao chão bem antes, e o pulo seguinte é normal', () => {
    const p = new Player();
    run(p, 0.32, down);
    expect(p.grounded).toBe(true);
    expect(airTime(TUNING.jumpHeight)).toBeGreaterThan(0.45);
    expect(Math.abs(run(p, 1.5, press) - TUNING.jumpHeight)).toBeLessThan(0.6);
  });

  it('o dos lados dá um impulso curto e volta à velocidade normal ainda no ar', () => {
    for (const dir of [1, -1] as const) {
      const p = new Player();
      run(p, 0.08, side(dir));
      expect(p.vx).toBe(dir * TUNING.dashSpeed);
      expect(p.facing).toBe(dir);
      run(p, 0.3, { axis: dir });
      expect(p.grounded).toBe(false);
      expect(p.vx).toBe(dir * TUNING.runSpeed);
    }
  });

  it('o impulso acrescenta uma distância pequena', () => {
    const distance = (c: Partial<Controls>) => {
      const p = new Player();
      run(p, 0.5, { axis: 1 });
      const from = p.x;
      run(p, airTime(TUNING.jumpHeight), { axis: 1, ...c });
      return p.x - from;
    };
    const extra = distance(side(1)) - distance({});
    expect(extra).toBeGreaterThan(18);
    expect(extra).toBeLessThan(35);
  });

  it('sem impulso, o ar não é mais rápido que o chão', () => {
    const p = new Player();
    run(p, 0.5, { axis: 1 });
    run(p, 0.2, { axis: 1, ...up });
    expect(p.grounded).toBe(false);
    expect(p.vx).toBe(TUNING.runSpeed);
  });

  it('bater na parede ou num inimigo acaba com o impulso', () => {
    const p = new Player();
    p.x = 95;
    for (let i = 0; i < 6; i++) p.step(DT, { ...idle, ...side(1), jumpPressed: i === 0 }, 0, 105);
    expect(p.dashing).toBe(false);
    const q = new Player();
    run(q, DT, side(1));
    expect(q.dashing).toBe(true);
    q.collide({ x0: q.x + 5, x1: q.x + 19, y0: -24, y1: 0 });
    expect(q.dashing).toBe(false);
    expect(q.vx).toBe(0);
  });

  it('não pula duas vezes no ar, mas apertar pouco antes de pousar vale', () => {
    const p = new Player();
    run(p, 0.1, press);
    expect(p.step(DT, { ...idle, ...up }, -1000, 1000)).toEqual([]);
    while (p.vy < 0 || p.y < -10) run(p, DT);
    run(p, 0.1, press);
    expect(p.vy).toBeLessThan(0);
  });
});

describe('direcional', () => {
  it('ou anda ou fica parado, sem meia velocidade', () => {
    expect([-20, -5, -2, 0, 2, 5, 20].map(stickAxis)).toEqual([-1, -1, 0, 0, 0, 1, 1]);
  });
});

describe('carregando o arremesso', () => {
  const run = (p: Player, seconds: number, slow: boolean) => {
    for (let t = 0; t < seconds; t += 1 / 120) p.step(1 / 120, { axis: 1, jumpPressed: false, slow }, 0, 5000);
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
    expect(slow.vx).toBe(TUNING.runSpeed / 2);
  });
});
