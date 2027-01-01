import { describe, expect, it } from 'vitest';
import { stickAxis } from '../src/input';
import { jumpKind, Player, TUNING, type Controls, type JumpKind } from '../src/player';
import { flat, ROCK, Terrain } from '../src/terrain';

const DT = 1 / 120;
const idle: Controls = { axis: 0, jumpPressed: false };
const run = (p: Player, seconds: number, c: Partial<Controls> = {}) => {
  let top = 0;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    p.step(DT, { ...idle, ...c, jumpPressed: !!c.jumpPressed && i === 0 }, flat(-1000, 1000));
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
    for (let i = 0; i < 600; i++) p.step(DT, { ...idle, axis: 1 }, flat(0, 100));
    expect(p.x).toBe(100 - TUNING.halfWidth);
  });
});

describe('pulo', () => {
  const press = { jumpPressed: true };
  const hold = { ...press, jumpHeld: true };
  const slide = { ...press, aimX: 1, aimY: 1 };
  const down = { ...press, aimY: 1 };
  /** Aperta uma vez, segura o botão por `held` segundos e vai até o pouso. */
  const jump = (p: Player, held: number, c: Partial<Controls> = {}) => {
    const from = p.x;
    let top = 0;
    const seen: string[] = [];
    for (let i = 0; i < 200; i++) {
      seen.push(...p.step(DT, { ...idle, ...c, jumpPressed: i === 0, jumpHeld: i * DT < held }, flat(-5000, 5000)));
      top = Math.max(top, -p.y);
      if (seen.includes('land')) break;
    }
    return { far: p.x - from, top, speed: p.vx, seen };
  };
  const running = () => {
    const p = new Player();
    run(p, 0.5, { axis: 1 });
    return p;
  };

  it('só para baixo muda o que o botão faz; no resto é o mesmo pulo', () => {
    const cases: [number, number, JumpKind][] = [
      [0, 0, 'jump'], [0, -1, 'jump'], [1, 0, 'jump'], [-1, 0, 'jump'], [1, -1, 'jump'], [1, 0.4, 'jump'],
      [0, 1, 'duck'], [0.4, 1, 'duck'], [-1, 1, 'slide'], [1, 1, 'slide'], [1, 0.5, 'slide'], [0.5, 1, 'slide'],
    ];
    for (const [x, y, kind] of cases) {
      expect(jumpKind(x, y)).toBe(kind);
      expect(new Player().step(DT, { ...idle, ...press, aimX: x, aimY: y }, flat(-1000, 1000))).toContain(kind);
    }
  });

  it('sobe sempre o mesmo, com toque ou segurando, em qualquer direção', () => {
    for (const c of [{}, { axis: 1, aimX: 1 }, { aimY: -1 }]) for (const held of [0.05, 1]) {
      expect(Math.abs(jump(new Player(), held, c).top - TUNING.jumpHeight)).toBeLessThan(0.6);
    }
  });

  it('só leva a velocidade que ele já tinha', () => {
    const p = new Player();
    run(p, DT, { ...hold, axis: 1, aimX: 1 });
    expect(p.vx).toBeLessThan(10);
    const q = running();
    let fastest = 0;
    for (let i = 0; i < 60; i++) {
      q.step(DT, { ...idle, axis: 1, aimX: 1, jumpHeld: true, jumpPressed: i === 0 }, flat(-1000, 1000));
      fastest = Math.max(fastest, q.vx);
    }
    expect(fastest).toBe(TUNING.runSpeed);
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
    expect([held.ducking, held.charge]).toEqual([false, 0]);
  });

  it('para baixo abaixa enquanto segura, sem sair do chão nem andar', () => {
    const p = running();
    p.step(DT, { ...idle, ...down, axis: 1, jumpHeld: true }, flat(-1000, 1000));
    expect(p.height).toBe(TUNING.duckHeight);
    expect(run(p, 1, { axis: 1, jumpHeld: true })).toBeCloseTo(0);
    expect([p.ducking, p.vx]).toEqual([true, 0]);
    run(p, 2 * DT);
    expect([p.ducking, p.height]).toEqual([false, TUNING.height]);
  });

  it('um toque curto abaixa por um instante, e outro pulo o interrompe', () => {
    const p = new Player();
    run(p, TUNING.duckTime - 0.05, down);
    expect(p.ducking).toBe(true);
    run(p, 0.1);
    expect(p.ducking).toBe(false);
    run(p, 0.1, down);
    expect(run(p, 1.5, hold)).toBeGreaterThan(TUNING.jumpHeight - 1);
    expect(p.ducking).toBe(false);
  });

  it('pula de novo assim que toca o chão', () => {
    const p = new Player();
    let landed = -1;
    let jumps = 0;
    for (let i = 0; i < 4 / DT; i++) {
      const events = p.step(DT, { ...idle, axis: 1, aimX: 1, jumpPressed: i % 4 === 0 }, flat(-5000, 5000));
      if (events.includes('jump')) {
        // Um passo depois do pouso, com o botão já pedido.
        if (landed >= 0) expect(i - landed).toBe(1);
        jumps++;
      }
      if (events.includes('land')) landed = i;
    }
    expect(jumps).toBeGreaterThan(4);
  });

  describe('bote', () => {
    /** Abaixa, segura e solta apontando. */
    const pounce = (held: number, release: Partial<Controls>) => {
      const p = new Player();
      run(p, held, { ...down, jumpHeld: true });
      const { charge } = p;
      const flight = jump2(p, release);
      return { p, charge, ...flight };
    };
    const jump2 = (p: Player, c: Partial<Controls>) => {
      const seen: string[] = [];
      const from = p.x;
      for (let i = 0; i < 120 && !seen.includes('land'); i++) seen.push(...p.step(DT, { ...idle, ...c }, flat(-5000, 5000)));
      return { seen, far: p.x - from };
    };

    it('armado, soltar para um lado dispara mais rápido que o deslize, sem ir mais longe que o salto dele', () => {
      for (const dir of [1, -1]) {
        const { charge, seen, far, p } = pounce(TUNING.pounceCharge + 0.05, { axis: dir, aimX: dir });
        expect([charge, seen.includes('pounce'), p.facing]).toEqual([1, true, dir]);
        expect(far * dir).toBeGreaterThan(80);
        expect(far * dir).toBeLessThan(95);
      }
      const p = new Player();
      run(p, 0.5, { ...down, jumpHeld: true });
      p.step(DT, { ...idle, axis: 1, aimX: 1 }, flat(-5000, 5000));
      let fast = 0;
      for (; !p.grounded; p.step(DT, { ...idle, axis: 1, aimX: 1 }, flat(-5000, 5000))) if (p.vx > TUNING.slideSpeed) fast += DT;
      expect(fast).toBeGreaterThan(0.18);
    });

    it('sem armar, ou sem apontar para um lado, só se levanta', () => {
      expect(pounce(0.2, { axis: 1, aimX: 1 }).seen).not.toContain('pounce');
      for (const c of [{}, { aimY: 1 }, { aimY: -1 }]) {
        const { seen, p } = pounce(0.6, c);
        expect([seen.length, p.ducking]).toEqual([0, false]);
      }
    });
  });

  describe('no meio do deslize', () => {
    const slid = () => {
      const p = running();
      run(p, 0.2, { ...slide, axis: 1 });
      return p;
    };

    it('é o salto mais longo, mais baixo que o pulo', () => {
      const normal = jump(running(), 1, { axis: 1, aimX: 1 });
      for (const aim of [{ aimX: 1 }, { aimX: 1, aimY: 1 }, { aimX: 1, aimY: -1 }, {}]) {
        const flung = jump(slid(), 0, { axis: 1, ...aim });
        expect(flung.seen).toContain('slideJump');
        expect(flung.far).toBeGreaterThan(normal.far * 1.2);
        expect(flung.far).toBeLessThan(normal.far * 1.8);
        expect(flung.top).toBeLessThan(normal.top * 0.8);
      }
      const p = new Player();
      run(p, 0.5, { ...down, jumpHeld: true });
      const from = p.x;
      for (let i = 0; i < 120 && (i < 3 || !p.grounded); i++) p.step(DT, { ...idle, axis: 1, aimX: 1 }, flat(-5000, 5000));
      expect(jump(slid(), 0, { axis: 1, aimX: 1 }).far).toBeGreaterThan(p.x - from);
    });

    it('só dá para pular depois de um pedaço dele, e o botão avisa', () => {
      const p = new Player();
      run(p, 0.05, slide);
      const lit: boolean[] = [];
      while (p.grounded && lit.length < 60) {
        lit.push(p.canJump(p.nextJump(1, 0)));
        p.step(DT, { ...idle, ...press, aimX: 1 }, flat(-5000, 5000));
      }
      const wait = lit.length * DT + 0.05;
      expect(wait).toBeGreaterThan(TUNING.slideJumpWait - DT);
      expect(wait).toBeLessThan(TUNING.slideJumpWait + 3 * DT);
      // Apagado até a hora; o próprio passo do pulo pode ser o que o libera.
      expect(lit.slice(0, -1).some(Boolean)).toBe(false);
      const q = new Player();
      run(q, 0.5, slide);
      expect([q.canJump('slide'), q.canJump('jump')]).toEqual([false, true]);
    });

    it('para trás, é um pulo comum que perde o embalo', () => {
      const p = slid();
      const { seen, speed } = jump(p, 1, { axis: -1, aimX: -1 });
      expect(seen).toContain('jump');
      expect(speed).toBeGreaterThanOrEqual(-TUNING.runSpeed);
      expect(speed).toBeLessThan(0);
    });

    it('emendar pulos depois dele não mantém a velocidade para sempre', () => {
      const p = slid();
      for (let i = 0; i < 4 / DT; i++) p.step(DT, { ...idle, axis: 1, jumpPressed: i % 4 === 0 }, flat(-5000, 5000));
      expect(p.vx).toBe(TUNING.runSpeed);
    });

    it('bater num inimigo ou na parede acaba com o embalo', () => {
      const p = slid();
      run(p, DT, { ...press, aimX: 1 });
      expect(p.leaping).toBe(true);
      p.collide({ x0: p.x + 5, x1: p.x + 19, y0: -24, y1: 0 });
      expect(p.vx).toBe(0);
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
    for (let t = 0; t < seconds; t += 1 / 120) p.step(1 / 120, { axis: 1, jumpPressed: false, slow }, flat(0, 5000));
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
  const climb = (presses: number[], x = WIDTH - TUNING.halfWidth, axis = 1, after = axis) => {
    const p = new Player();
    p.x = x;
    const events: string[] = [];
    let top = 0;
    for (let i = 0; i < 320; i++) {
      const jumpPressed = i === 0 || presses.includes(i);
      const way = presses.length && i >= presses[0]! ? after : axis;
      events.push(...p.step(DT, { axis: way, jumpPressed, jumpHeld: true, aimX: i ? way : 0, aimY: i ? 0 : -1 }, flat(0, WIDTH)));
      top = Math.max(top, -p.y);
      if (events.includes('land')) break;
    }
    return { p, events, top };
  };
  const kicks = (events: string[]) => events.filter((e) => e === 'wallJump').length;

  it('o segundo pulo sobe rente à parede, e leva para cima de onde um só não chega', () => {
    const { p, events, top } = climb([30]);
    expect(kicks(events)).toBe(1);
    expect(top).toBeGreaterThan(TUNING.jumpHeight + 35);
    expect(p.x).toBeCloseTo(WIDTH - TUNING.halfWidth, 0);
    expect(p.facing).toBe(1);
    for (const [rise, gets] of [[64, true], [104, false]] as const) {
      const land = new Terrain(60, 40);
      for (let c = 0; c < 60; c++) for (let r = c < 30 ? 30 : 30 - rise / 8; r < 40; r++) land.set(c, r, ROCK);
      const q = new Player();
      q.revive(232, 1, 240);
      for (let i = 0; i < 360; i++) q.step(DT, { axis: 1, jumpPressed: i === 0 || i === 40, jumpHeld: true, aimX: 1, aimY: 0 }, land);
      expect(q.grounded && q.y < 240 - rise + 2, String(rise)).toBe(gets);
    }
  });

  it('apontando para o outro lado, sai para longe dela', () => {
    const { p, events, top } = climb([35], undefined, 1, -1);
    expect(kicks(events)).toBe(1);
    expect(top).toBeGreaterThan(TUNING.jumpHeight + 25);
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
    q.step(DT, { axis: -1, jumpPressed: true, jumpHeld: true, aimX: 0, aimY: -1 }, flat(0, WIDTH));
    for (let i = 0; i < 80; i++) q.step(DT, { axis: -1, jumpPressed: false, jumpHeld: true }, flat(0, WIDTH));
    expect(q.step(DT, { axis: -1, jumpPressed: true, aimX: -1 }, flat(0, WIDTH))).toContain('wallJump');
    expect(q.facing).toBe(-1);
  });

  it('agarrado na parede, desce devagar, mesmo sem o segundo pulo', () => {
    for (const kick of [false, true]) {
      const p = new Player();
      p.x = 9;
      let slow = 0;
      for (let i = 0; i < 300; i++) {
        p.step(DT, { axis: kick && i > 30 ? 1 : -1, jumpPressed: i === 0 || (kick && i === 30), jumpHeld: true, aimX: 0, aimY: -1 }, flat(0, 60));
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
      p.step(DT, { axis: i < 40 ? -1 : 1, jumpPressed: i === 0 || i === 40, jumpHeld: true, aimX: i ? 1 : 0, aimY: i ? 0 : -1 }, flat(0, WIDTH));
      if (p.collide(bear)) bounced = true;
    }
    expect([bounced, p.x > bear.x1]).toEqual([false, true]);
  });
});

describe('o pulo atravessa inimigos', () => {
  const foe = { x0: 150, x1: 180, y0: -62, y1: 0 };
  /** Colado nele, corre e pula para a direita. */
  const cross = (axis: number, start: (p: Player) => void = () => {}) => {
    const p = new Player();
    p.x = foe.x0 - TUNING.halfWidth;
    p.vx = axis * TUNING.runSpeed;
    start(p);
    let jolt = 0;
    for (let i = 0; i < 130; i++) {
      const before = p.x;
      p.step(DT, { axis: p.grounded && i ? 0 : axis, jumpPressed: i === 0, aimX: axis }, flat(0, 363));
      p.collide(foe);
      jolt = Math.max(jolt, Math.abs(p.x - before));
    }
    return { p, jolt };
  };

  it('sai do outro lado, ou desliza para fora se pousar dentro, sem saltos bruscos', () => {
    const far = cross(1);
    expect(far.p.x).toBeGreaterThanOrEqual(foe.x1 + TUNING.halfWidth);
    const inside = cross(0.3);
    expect(inside.p.x <= foe.x0 - TUNING.halfWidth || inside.p.x >= foe.x1 + TUNING.halfWidth).toBe(true);
    for (const { p, jolt } of [far, inside]) expect([jolt < 5, p.passing]).toEqual([true, false]);
  });

  it('o bote e o salto do deslize esbarram', () => {
    const pounce = new Player();
    run(pounce, 0.5, { jumpPressed: true, jumpHeld: true, aimY: 1 });
    const slide = new Player();
    run(slide, 0.2, { jumpPressed: true, aimX: 1, aimY: 1 });
    for (const [p, jumpPressed] of [[pounce, false], [slide, true]] as const) {
      p.x = foe.x0 - 20;
      for (let i = 0; i < 60; i++) {
        p.step(DT, { axis: 1, aimX: 1, jumpPressed: jumpPressed && i === 0 }, flat(0, 363));
        p.collide(foe);
      }
      expect(p.x).toBeLessThanOrEqual(foe.x0 - TUNING.halfWidth);
    }
  });
});
