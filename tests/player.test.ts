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
    run(p, 0.3);
    expect(p.vx).toBe(0);
  });

  it('tem peso: arranca forte e custa a chegar ao máximo; solto, escorrega um pouco', () => {
    const p = new Player();
    run(p, 0.08, { axis: 1 });
    expect(p.vx).toBeGreaterThan(TUNING.runSpeed * 0.4);
    run(p, 0.07, { axis: 1 });
    expect(p.vx).toBeLessThan(TUNING.runSpeed);
    run(p, 0.5, { axis: 1 });
    const from = p.x;
    run(p, 0.5);
    expect(p.x - from).toBeGreaterThan(7);
    expect(p.x - from).toBeLessThan(13);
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
      [0, 0, 'jump'], [0, -1, 'highJump'], [0, 1, 'duck'], [1, 0, 'dashJump'], [-1, 0, 'dashJump'],
      [1, -0.5, 'highJump'], [-1, -0.5, 'highJump'], [1, -0.4, 'dashJump'], [-1, -0.4, 'dashJump'], [1, 0.4, 'dashJump'], [0.4, -1, 'highJump'], [1, -1, 'highJump'], [-1, 1, 'slide'], [1, 1, 'slide'], [1, 0.5, 'slide'], [0.5, 1, 'slide'], [0.4, 1, 'duck'],
    ];
    for (const [x, y, kind] of cases) {
      expect(jumpKind(x, y)).toBe(kind);
      expect(new Player().step(DT, { ...idle, ...press, aimX: x, aimY: y }, -1000, 1000)).toContain(kind);
    }
  });

  it('na diagonal para baixo, desliza abaixado e para o lado apontado', () => {
    for (const dir of [1, -1] as const) {
      const p = new Player();
      p.facing = -dir as 1 | -1;
      run(p, 0.2, { ...press, aimX: dir, aimY: 1 });
      expect([p.sliding, p.ducking, p.grounded, p.facing]).toEqual([true, true, true, dir]);
      expect(p.hurtbox.y0).toBe(-TUNING.duckHurtHeight);
      // Virar o direcional no meio não muda o rumo.
      run(p, 0.1, { axis: -dir });
      expect(p.facing).toBe(dir);
      run(p, 0.3);
      expect([p.sliding, p.ducking]).toEqual([false, false]);
      expect(p.x * dir).toBeGreaterThan(60);
      expect(p.x * dir).toBeLessThan(85);
    }
  });

  it('o deslize espera para se repetir, esbarra nos corpos e segue abaixado se segurar', () => {
    const slide = { ...press, aimX: 1, aimY: 1 };
    const p = new Player();
    run(p, 0.45, slide);
    const { x } = p;
    run(p, 0.2, slide);
    expect([p.sliding, p.x - x < 25]).toEqual([false, true]);
    run(p, 0.4);
    run(p, 0.1, slide);
    expect(p.sliding).toBe(true);
    p.collide({ x0: p.x + 6, x1: p.x + 30, y0: -20, y1: 0 });
    expect([p.sliding, p.vx]).toEqual([false, 0]);

    const held = new Player();
    run(held, 0.6, { ...slide, jumpHeld: true });
    expect([held.sliding, held.ducking, held.vx]).toEqual([false, true, 0]);
    held.knock(50, -50, 0.2);
    expect(held.ducking).toBe(false);
  });

  it('cada pulo tem sua altura', () => {
    for (const [c, height] of [
      [press, TUNING.jumpHeight], [side(1), TUNING.jumpHeight], [up, TUNING.highJumpHeight],
    ] as const) {
      const p = new Player();
      expect(Math.abs(run(p, 1.5, c) - height)).toBeLessThan(0.6);
      expect(p.y).toBe(0);
    }
  });

  it('para baixo abaixa enquanto segura, sem sair do chão nem andar', () => {
    const p = new Player();
    run(p, 0.5, { axis: 1 });
    p.step(DT, { ...idle, ...down, axis: 1, jumpHeld: true }, -1000, 1000);
    expect(p.height).toBe(TUNING.duckHeight);
    expect(run(p, 1, { axis: 1, jumpHeld: true })).toBeCloseTo(0);
    expect(p.ducking).toBe(true);
    expect(p.vx).toBe(0);
    run(p, 2 * DT);
    expect(p.ducking).toBe(false);
    expect(p.height).toBe(TUNING.height);
  });

  it('um toque curto abaixa por um instante, e outro pulo o interrompe', () => {
    const p = new Player();
    run(p, TUNING.duckTime - 0.05, down);
    expect(p.ducking).toBe(true);
    run(p, 0.1);
    expect(p.ducking).toBe(false);
    run(p, 0.1, down);
    expect(run(p, 1.5, up)).toBeGreaterThan(50);
    expect(p.ducking).toBe(false);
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

  it('pula de novo assim que toca o chão, qualquer pulo', () => {
    for (const c of [press, side(1), up]) {
      const p = new Player();
      let landed = -1;
      let jumps = 0;
      for (let i = 0; i < 4 / DT; i++) {
        const events = p.step(DT, { ...idle, ...c, jumpPressed: i % 4 === 0 }, -5000, 5000);
        if (events.some((e) => e === 'jump' || e === 'dashJump' || e === 'highJump')) {
          // Um passo depois do pouso, com o botão já pedido.
          if (landed >= 0) expect(i - landed).toBe(1);
          jumps++;
        }
        if (events.includes('land')) landed = i;
      }
      expect(jumps).toBeGreaterThan(4);
    }
  });

  it('o deslize espera só outro deslize, não um pulo', () => {
    const slide = { ...press, aimX: 1, aimY: 1 };
    const p = new Player();
    run(p, 0.5, slide);
    expect(p.canJump('slide')).toBe(false);
    run(p, DT, slide);
    expect(p.sliding).toBe(false);
    run(p, 0.05, press);
    expect(p.grounded).toBe(false);
  });

  describe('no meio do deslize', () => {
    const slide = { ...press, aimX: 1, aimY: 1 };
    /** Corre, faz o que vier e devolve até onde chegou no pulo e a velocidade no pouso. */
    const leap = (slideFirst: boolean, c: Partial<Controls>) => {
      const p = new Player();
      run(p, 0.5, { axis: 1 });
      if (slideFirst) run(p, 0.2, { ...slide, axis: 1 });
      const from = p.x;
      let top = 0;
      for (let i = 0; i < 200; i++) {
        const events = p.step(DT, { ...idle, axis: 1, ...c, jumpPressed: i === 0 }, -5000, 5000);
        top = Math.min(top, p.y);
        if (events.includes('land')) break;
      }
      return { far: p.x - from, speed: p.vx, top: -top };
    };

    it('o pulo sai mais longe e mais rápido, na mesma altura', () => {
      const normal = leap(false, side(1));
      for (const aim of [side(1), { ...press, aimX: 1, aimY: 1 }, press]) {
        const flung = leap(true, aim);
        expect(flung.far).toBeGreaterThan(normal.far * 1.1);
        expect(flung.far).toBeLessThan(normal.far * 1.35);
        expect(flung.speed).toBeGreaterThan(normal.speed * 1.1);
        expect(flung.top).toBeCloseTo(normal.top, 0);
      }
    });

    it('só dá para pular depois de um pedaço dele, e o botão avisa', () => {
      for (const c of [press, side(1), up] as Partial<Controls>[]) {
        const p = new Player();
        run(p, 0.05, slide);
        const lit: boolean[] = [];
        const jumped: boolean[] = [];
        for (let t = 0; t < 0.25; t += DT) {
          lit.push(p.canJump(p.nextJump(c.aimX, c.aimY)));
          p.step(DT, { ...idle, ...c }, -5000, 5000);
          jumped.push(!p.grounded);
          if (!p.grounded) break;
        }
        const wait = jumped.length * DT + 0.05;
        expect(wait).toBeGreaterThan(TUNING.slideJumpWait - DT);
        expect(wait).toBeLessThan(TUNING.slideJumpWait + 3 * DT);
        // Apagado até a hora; o próprio passo do pulo pode ser o que o libera.
        expect(lit.slice(0, -1).some(Boolean)).toBe(false);
        const q = new Player();
        run(q, TUNING.slideJumpWait + 2 * DT, slide);
        expect([q.sliding, q.canJump(q.nextJump(c.aimX, c.aimY))]).toEqual([true, true]);
      }
    });

    it('o pulo alto também leva o embalo', () => {
      expect(leap(true, up).far).toBeGreaterThan(leap(false, up).far * 1.15);
    });

    it('virar para trás corta o embalo', () => {
      const p = new Player();
      run(p, 0.2, slide);
      run(p, DT, side(-1));
      expect([p.facing, p.vx]).toEqual([-1, -TUNING.dashSpeed]);
      const q = new Player();
      run(q, 0.2, slide);
      run(q, 0.15, side(1));
      run(q, 0.2, { axis: -1 });
      expect(q.vx).toBeLessThan(TUNING.runSpeed);
    });

    it('emendar pulos depois dele não mantém a velocidade para sempre', () => {
      const p = new Player();
      run(p, 0.2, slide);
      for (let i = 0; i < 4 / DT; i++) p.step(DT, { ...idle, axis: 1, jumpPressed: i % 4 === 0 }, -5000, 5000);
      expect(p.vx).toBe(TUNING.runSpeed);
    });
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

  it('para de andar, mas ainda pode se virar', () => {
    const p = new Player();
    run(p, 1, false);
    run(p, 0.3, true);
    expect(p.vx).toBe(0);
    const { x } = p;
    p.facing = -1;
    run(p, 1, true);
    expect(p.x).toBe(x);
    expect(p.facing).toBe(1);
  });

  it('não freia um pulo já embalado, nem deixa acelerar no ar', () => {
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
    expect(slow.vx).toBe(0);
  });
});

describe('pulo na parede', () => {
  const WIDTH = 363;
  /** Pula alto encostado na parede direita e repete o botão nos passos dados. */
  const climb = (presses: number[], x = WIDTH - TUNING.halfWidth, axis = 1) => {
    const p = new Player();
    p.x = x;
    const events: string[] = [];
    let top = 0;
    for (let i = 0; i < 240; i++) {
      const jumpPressed = i === 0 || presses.includes(i);
      events.push(...p.step(DT, { axis, jumpPressed, aimX: i ? axis : 0, aimY: i ? 0 : -1 }, 0, WIDTH));
      top = Math.max(top, -p.y);
      if (events.includes('land')) break;
    }
    return { p, events, top };
  };
  const kicks = (events: string[]) => events.filter((e) => e === 'wallJump').length;

  it('dá um segundo pulo, para longe da parede', () => {
    const { p, events, top } = climb([35]);
    expect(kicks(events)).toBe(1);
    expect(top).toBeGreaterThan(TUNING.highJumpHeight + 25);
    expect(p.x).toBeLessThan(WIDTH - TUNING.halfWidth);
  });

  it('só vale uma vez por salto, e só com a parede ao lado', () => {
    expect(kicks(climb([20, 60, 70, 80, 90]).events)).toBe(1);
    expect(kicks(climb([20, 40, 60], WIDTH / 2, 0).events)).toBe(0);
  });

  it('volta a valer depois do pouso', () => {
    const { p } = climb([60]);
    expect(p.grounded).toBe(true);
    expect(p.wallReady).toBe(false);
    const q = new Player();
    q.x = TUNING.halfWidth;
    q.step(DT, { axis: -1, jumpPressed: true, aimX: 0, aimY: -1 }, 0, WIDTH);
    for (let i = 0; i < 80; i++) q.step(DT, { axis: -1, jumpPressed: false }, 0, WIDTH);
    expect(q.step(DT, { axis: -1, jumpPressed: true, aimX: -1 }, 0, WIDTH)).toContain('wallJump');
    expect(q.facing).toBe(1);
  });

  it('agarrado na parede, desce devagar, mesmo sem o segundo pulo', () => {
    for (const kick of [false, true]) {
      const p = new Player();
      p.x = 9;
      let slow = 0;
      for (let i = 0; i < 300; i++) {
        p.step(DT, { axis: kick && i > 30 ? 1 : -1, jumpPressed: i === 0 || (kick && i === 30), aimX: 0, aimY: -1 }, 0, 60);
        if (p.leaning && p.vy > 0) slow = Math.max(slow, i);
        if (p.leaning && i > 110) expect(p.vy).toBeLessThanOrEqual(TUNING.wallFall);
        if (p.grounded && i > 5) break;
      }
      expect(slow).toBeGreaterThan(130);
    }
  });

  it('com o impulso, passa por cima do urso de dentro do canto', () => {
    const bear = { x0: 32, x1: 62, y0: -62, y1: 0 };
    const p = new Player();
    p.x = TUNING.halfWidth;
    let bounced = false;
    for (let i = 0; i < 160; i++) {
      p.step(DT, { axis: i < 40 ? -1 : 1, jumpPressed: i === 0 || i === 40, aimX: i ? 1 : 0, aimY: i ? 0 : -1 }, 0, WIDTH);
      if (p.collide(bear)) bounced = true;
    }
    expect([bounced, p.x > bear.x1]).toEqual([false, true]);
  });
});

describe('pulo alto atravessa inimigos', () => {
  const bear = { x0: 150, x1: 180, y0: -62, y1: 0 };
  /** Corre para a direita e pula do lado do urso. */
  const leap = (aimY: number, axis = 1) => {
    const p = new Player();
    p.x = bear.x0 - TUNING.halfWidth;
    p.vx = axis * TUNING.runSpeed;
    let jolt = 0;
    for (let i = 0; i < 130; i++) {
      const before = p.x;
      p.step(DT, { axis: p.grounded && i ? 0 : axis, jumpPressed: i === 0, aimX: 0, aimY }, 0, 363);
      p.collide(bear);
      jolt = Math.max(jolt, Math.abs(p.x - before));
    }
    return { p, jolt };
  };

  it('sai do outro lado, sem saltos bruscos', () => {
    const { p, jolt } = leap(-1);
    expect(p.x).toBeGreaterThanOrEqual(bear.x1 + TUNING.halfWidth);
    expect(jolt).toBeLessThan(5);
  });

  it('o pulo médio continua barrado', () => {
    expect(leap(0).p.x).toBeLessThanOrEqual(bear.x0 - TUNING.halfWidth);
  });

  it('pousando dentro dele, desliza para fora e volta a esbarrar', () => {
    const { p, jolt } = leap(-1, 0.3);
    expect(p.x <= bear.x0 - TUNING.halfWidth || p.x >= bear.x1 + TUNING.halfWidth).toBe(true);
    expect(jolt).toBeLessThan(5);
    expect(p.passing).toBe(false);
  });
});
