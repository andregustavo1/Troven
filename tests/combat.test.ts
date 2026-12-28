import { describe, expect, it } from 'vitest';
import { COMBAT, Combat, stabDirection, type CombatControls, type CombatEvent } from '../src/combat';
import { stickAxis } from '../src/input';
import { Player, TUNING, type Box } from '../src/player';
import { CHRONOS } from '../src/skills';
import { Ally, CHILL, DODGE, Snowman } from '../src/snowman';

const DT = 1 / 120;
const none: CombatControls = {
  aimX: 0, aimY: 0, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false,
};

function arena(targets: Box[] = []) {
  const player = new Player();
  player.x = 100;
  const combat = new Combat();
  const events: CombatEvent[] = [];
  const step = (c: Partial<CombatControls> = {}) => events.push(...combat.step(DT, { ...none, ...c }, player, 390, targets));
  const wait = (seconds: number, c: Partial<CombatControls> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) step(c);
  };
  const attack = (hold: number, aim: Partial<CombatControls> = {}) => {
    step({ ...aim, attackPressed: true, attackHeld: true });
    wait(hold, { ...aim, attackHeld: true });
    step({ ...aim, attackReleased: true });
  };
  return { player, combat, events, step, wait, attack, types: () => events.map((e) => e.type) };
}

describe('ataque', () => {
  it('toque espeta e a lança continua na mão', () => {
    const a = arena();
    a.attack(0.08);
    expect(a.types()).toEqual(['stab']);
    expect(a.combat.armed).toBe(true);
  });

  it('a velocidade do arremesso sobe sem degraus de 0,2 s a 1 s', () => {
    const speeds = [0.2, 0.4, 0.6, 0.8, 1, 1.5].map((hold) => {
      const a = arena();
      a.attack(hold);
      return Math.hypot(a.combat.spear.vx, a.combat.spear.vy);
    });
    const { throwMinSpeed: min, throwMaxSpeed: max } = COMBAT;
    [0, 0.25, 0.5, 0.75, 1, 1].forEach((power, i) => {
      expect(Math.abs(speeds[i]! - (min + (max - min) * power ** COMBAT.throwCurve))).toBeLessThan(8);
    });
  });

  it('soltar o direcional enquanto carrega mantém a última mira', () => {
    const up = { aimY: -1, attackHeld: true };
    const a = arena();
    a.step({ ...up, attackPressed: true });
    a.wait(0.4, up);
    a.wait(2, { attackHeld: true });
    a.step({ attackReleased: true });
    expect(a.combat.spear.vx).toBeCloseTo(0);
    expect(a.combat.spear.vy).toBeLessThan(0);
  });

  it('espeto e arremesso saem na última direção apontada, com o direcional já solto', () => {
    for (const [aimX, aimY] of [[0, -1], [-1, 0], [1, -1], [-1, -1]] as const) {
      const a = arena();
      a.step({ aimX, aimY });
      a.wait(1);
      a.attack(0.08);
      a.step();
      expect(a.combat.stabAngle).toBeCloseTo(Math.atan2(aimY, aimX));
      a.wait(1);
      a.attack(0.5);
      expect(a.combat.spear.angle).toBeCloseTo(Math.atan2(aimY, aimX), 1);
    }
  });

  it('recomeçar a luta esquece a direção apontada', () => {
    const a = arena();
    a.step({ aimY: -1 });
    a.combat.reset();
    a.attack(0.08);
    a.step();
    expect(a.combat.stabAngle).toBeCloseTo(0);
  });

  it('espera 0,5 s entre espetos', () => {
    const a = arena();
    a.attack(0.02);
    a.wait(0.2);
    a.attack(0.02);
    a.wait(0.5);
    expect(a.types()).toEqual(['stab']);
    a.attack(0.02);
    a.wait(0.1);
    expect(a.types()).toEqual(['stab', 'stab']);
  });

  it('o espeto acerta uma única vez por golpe', () => {
    const a = arena([{ x0: 115, x1: 130, y0: -24, y1: 0 }]);
    a.attack(0.05);
    a.wait(0.3);
    expect(a.types()).toEqual(['stab', 'hit']);
  });

  it('acerta um alvo acima e, no ar, um abaixo', () => {
    const up = arena([{ x0: 95, x1: 105, y0: -45, y1: -30 }]);
    up.attack(0.05, { aimY: -1 });
    up.wait(0.3);
    expect(up.types()).toContain('hit');

    const down = arena([{ x0: 95, x1: 105, y0: -24, y1: 0 }]);
    down.player.y = -45;
    down.player.grounded = false;
    down.attack(0.05, { aimY: 1 });
    down.wait(0.3);
    expect(down.types()).toContain('hit');
  });

  it('o espeto encaixa em 16 direções; no chão, para baixo vira para a frente', () => {
    const deg = (x: number, y: number, grounded: boolean) =>
      Math.round((stabDirection({ ...none, aimX: x, aimY: y }, 1, grounded) * 180) / Math.PI);
    expect(deg(1, -0.8, true)).toBe(-45);
    expect(deg(0.1, -1, true)).toBe(-90);
    expect(deg(1, -0.4, true)).toBe(-22);
    expect(deg(0.4, -1, true)).toBe(-67);
    expect(deg(-1, -0.4, true)).toBe(-157);
    expect(deg(1, 0.4, false)).toBe(23);
    expect(deg(1, 0.4, true)).toBe(0);
    const all = Array.from({ length: 360 }, (_, i) => deg(Math.cos((i * Math.PI) / 180), Math.sin((i * Math.PI) / 180), false));
    expect(new Set(all.map((d) => (d + 360) % 360)).size).toBe(16);
    expect(deg(0.1, 1, false)).toBe(90);
    expect(deg(0.1, 1, true)).toBe(0);
    expect(deg(0, 0, true)).toBe(0);
  });
});

describe('alcance do arremesso', () => {
  const range = (seconds: number, aimY: number) => {
    const a = arena();
    a.player.x = 20;
    a.attack(seconds, { aimX: 1, aimY });
    a.wait(3, {});
    return a.combat.spear.x - 20;
  };

  it('pouca carga vai perto; só a carga cheia atravessa boa parte da tela', () => {
    expect(range(0.3, -1)).toBeLessThan(75);
    expect(range(0.6, -1)).toBeLessThan(150);
    expect(range(1.05, -0.36)).toBeGreaterThan(260);
  });
});

describe('lança no chão', () => {
  it('cai, só pode ser pega de perto e volta para a mão sem golpear', () => {
    const a = arena();
    a.attack(0.3);
    a.wait(3);
    expect(a.combat.spear.state).toBe('grounded');
    expect(a.combat.canPick).toBe(false);
    a.attack(0.05);
    expect(a.combat.armed).toBe(false);

    a.player.x = a.combat.spear.x;
    a.step();
    expect(a.combat.canPick).toBe(true);
    a.attack(0.05);
    a.wait(0.3);
    expect(a.combat.armed).toBe(true);
    expect(a.types().filter((t) => t === 'stab')).toEqual([]);
  });

  it('nunca some: qualquer ângulo e força termina no chão, dentro da tela', () => {
    for (let deg = 0; deg < 360; deg += 15) {
      for (const hold of [0.3, 0.7, 1.2]) {
        const a = arena();
        a.attack(hold, { aimX: Math.cos((deg * Math.PI) / 180), aimY: Math.sin((deg * Math.PI) / 180) });
        a.wait(4);
        expect(a.combat.spear.state, `${deg} graus`).toBe('grounded');
        expect(a.combat.spear.x).toBeGreaterThanOrEqual(0);
        expect(a.combat.spear.x).toBeLessThanOrEqual(390);
      }
    }
  });
});

describe('parry', () => {
  const after = (seconds: number) => {
    const a = arena();
    a.step({ parryPressed: true });
    a.wait(seconds);
    return a.combat.defend(1, 1);
  };

  it('é perfeito até 0,1 s, normal até 0,2 s e depois não defende', () => {
    expect([0, 0.09, 0.11, 0.19, 0.21].map(after)).toEqual(['perfect', 'perfect', 'block', 'block', null]);
  });

  it('apertar sem parar não mantém a defesa ligada', () => {
    const a = arena();
    a.step({ parryPressed: true });
    a.wait(0.25);
    a.step({ parryPressed: true });
    expect(a.combat.defend(1, 1)).toBe(null);
  });

  it('errar custa 0,5 s; acertar libera na hora', () => {
    const missed = arena();
    missed.step({ parryPressed: true });
    missed.wait(COMBAT.parryWindow + 0.45);
    expect(missed.combat.parryReady).toBe(false);
    missed.wait(0.07);
    expect(missed.combat.parryReady).toBe(true);

    const landed = arena();
    landed.step({ parryPressed: true });
    landed.wait(0.15);
    expect(landed.combat.defend(1, 1)).toBe('block');
    expect(landed.combat.parryReady).toBe(true);
  });

  it('só funciona com a lança na mão', () => {
    const a = arena();
    a.attack(0.3);
    a.step({ parryPressed: true });
    expect(a.combat.defend(1, 1)).toBe(null);
    expect(a.types()).not.toContain('parry');
  });

  it('cancela um arremesso que estava sendo carregado', () => {
    const a = arena();
    a.step({ attackPressed: true, attackHeld: true });
    a.wait(0.5, { attackHeld: true });
    a.step({ attackHeld: true, parryPressed: true });
    a.step({ attackReleased: true });
    expect(a.combat.armed).toBe(true);
  });
});

it('apontar para cima não faz andar', () => {
  expect(stickAxis(5, -19)).toBe(0);
  expect(stickAxis(14, -14)).toBe(1);
});

describe('lado do parry', () => {
  it('só defende de frente para o ataque, e de costas não gasta o parry', () => {
    const c = new Combat();
    c.parryAge = 0.05;
    expect(c.defend(1, -1)).toBeNull();
    expect(c.defend(-1, 1)).toBeNull();
    expect(c.parrying).toBe(true);
    expect(c.defend(-1, -1)).toBe('perfect');
  });
});

describe('pose depois do parry', () => {
  it('o contragolpe do perfeito dura mais que o tranco do bloqueio, e um novo parry a interrompe', () => {
    for (const [delay, kind, stillAt] of [[0.04, 'perfect', true], [0.15, 'block', false]] as const) {
      const c = new Combat();
      const p = new Player();
      const go = (seconds: number, parryPressed = false) => {
        for (let t = 0; t < seconds - 1e-9; t += DT) {
          c.step(DT, {
            aimX: 0, aimY: 0, attackPressed: false, attackHeld: false, attackReleased: false,
            parryPressed: parryPressed && t === 0,
          }, p, 390, []);
        }
      };
      go(delay, true);
      expect(c.defend(1, 1)).toBe(kind);
      go(0.2);
      expect(c.guarding).toBe(stillAt);
      go(DT, true);
      expect(c.parrying).toBe(true);
      expect(c.recovering).toBe(false);
    }
  });
});

describe('inimigo', () => {
  const setup = () => {
    const snowman = new Snowman();
    snowman.walks = snowman.pair = false;
    snowman.home = snowman.x = 300;
    const player = new Player();
    player.x = 60;
    const wait = (seconds: number) => {
      for (let i = 0; i < seconds / DT; i++) snowman.step(DT, player, 390);
    };
    return { snowman, player, wait };
  };

  it('joga duas bolas por ataque, em sequência ou de uma vez', () => {
    for (const [roll, gap] of [[0.1, 0.34], [0.9, 0]] as const) {
      const snowman = new Snowman(() => roll);
      snowman.walks = false;
      snowman.home = snowman.x = 300;
      const player = new Player();
      player.x = 60;
      const times: number[] = [];
      const landed: number[] = [];
      let seen = 0;
      for (let i = 0; i < 3.6 / DT; i++) {
        const { hitPlayer } = snowman.step(DT, player, 390);
        for (; seen < snowman.balls.length; seen++) times.push(i * DT);
        if (hitPlayer) {
          landed.push(i * DT);
          hitPlayer.dead = true;
          seen--;
        }
      }
      expect(times).toHaveLength(2);
      expect(times[1]! - times[0]!).toBeCloseTo(gap, 1);
      // Mesmo jogadas juntas, chegam separadas: dá para aparar as duas.
      expect(landed).toHaveLength(2);
      expect(landed[1]! - landed[0]!).toBeGreaterThan(0.2);
    }
  });

  it('ao pular de quem chegou perto deixa uma névoa, que pega uma vez quem está nela e não quem pula ou recua', () => {
    for (const [x, y, caught] of [[270, 0, 1], [270, -24, 0], [240, 0, 0]] as const) {
      const { snowman, player } = setup();
      const rival = { player, combat: new Combat() };
      player.x = 270;
      let [misted, chilled] = [0, 0];
      for (let i = 0; i < 1.6 / DT; i++) {
        const out = snowman.step(DT, player, 390, null, [rival]);
        if (out.misted) misted++;
        if (out.chilled) chilled++;
        player.x = x;
        player.y = y;
      }
      expect([x, y, misted, chilled]).toEqual([x, y, 1, caught]);
    }
  });

  it('desvia num pulinho de quem chega perto e da lança que vem, com espera entre um e outro', () => {
    const { snowman, player } = setup();
    const rival = { player, combat: new Combat() };
    const run = (seconds: number) => {
      let dodges = 0;
      for (let i = 0; i < seconds / DT; i++) if (snowman.step(DT, player, 390, null, [rival]).dodged) dodges++;
      return dodges;
    };
    expect(run(0.5)).toBe(0);
    player.x = snowman.x - 30;
    const before = snowman.x;
    expect(run(DODGE.time + 0.05)).toBe(1);
    expect(Math.abs(snowman.x - before)).toBeGreaterThan(40);
    player.x = snowman.x - 30;
    expect(run(DODGE.cooldown - DODGE.time - 0.2)).toBe(0);

    snowman.reset();
    player.x = 60;
    Object.assign(rival.combat.spear, { state: 'flying', x: 200, y: -12, vx: 400, vy: 0, age: 1 });
    let dodged = false;
    for (let i = 0; i < 0.25 / DT; i++) {
      rival.combat.spear.x += 400 * DT;
      const out = snowman.step(DT, player, 390, null, [rival]);
      dodged ||= out.dodged;
      // Da lança ele só desvia.
      expect(out.misted).toBe(false);
    }
    expect(dodged).toBe(true);
  });

  it('perde 1 no corpo e 2 na cabeça', () => {
    const { snowman } = setup();
    expect(snowman.hit(1, 70, -8)).toEqual({ critical: false, destroyed: false });
    expect(snowman.health.current).toBe(4);
    expect(snowman.hit(1, 70, -20)).toEqual({ critical: true, destroyed: false });
    expect(snowman.hit(1, 70, -20)).toEqual({ critical: true, destroyed: true });
    expect(snowman.alive).toBe(false);
  });

  it('nem o crítico interrompe o ataque; só o parry perfeito atordoa e zera', () => {
    const nextToss = (blow: (snowman: Snowman) => void) => {
      const { snowman, player } = setup();
      for (let t = 0; t < 1.9; t += DT) snowman.step(DT, player, 390);
      blow(snowman);
      for (let i = 1; i < 5 / DT; i++) if (snowman.step(DT, player, 390).tossed) return i * DT;
      return Infinity;
    };
    expect(nextToss((s) => s.hit(1, 70, -8))).toBeLessThan(0.15);
    expect(nextToss((s) => s.hit(1, 70, -20))).toBeLessThan(0.15);
    // 0,2 s atordoado mais uma contagem inteira.
    expect(nextToss((s) => s.daze())).toBeCloseTo(2.3, 1);
  });

  /** Joga uma bola a cada distância; `duckAt` é quando ele se abaixa em relação ao arremesso (nulo: fica de pé). */
  const throwAt = (x: number, duckAt: number | null, jump = false) => {
    const { snowman, player } = setup();
    player.x = x;
    const tossTime = 2;
    let hit = false;
    let jumped = false;
    for (let i = 0; i < 4 / DT; i++) {
      const t = i * DT;
      const start = duckAt !== null && Math.abs(t - Math.max(0, tossTime + duckAt)) < DT / 2;
      // Pula quando a bola está chegando.
      const near = snowman.balls.some((b) => Math.abs(b.x - player.x) < 45);
      const leap = jump && near && !jumped;
      if (leap) jumped = true;
      player.step(DT, {
        axis: 0, jumpPressed: start || leap, jumpHeld: duckAt !== null && !jumped, aimX: 0, aimY: leap ? 0 : 1,
      }, 0, 390);
      const { hitPlayer } = snowman.step(DT, player, 390);
      if (hitPlayer) hit = true;
    }
    return hit;
  };

  it('de pé, a bola acerta; abaixar logo depois do arremesso desvia', () => {
    for (let x = 9; x <= 285; x += 6) expect([x, throwAt(x, null)]).toEqual([x, true]);
    // De perto demais a bola chega antes de dar tempo.
    for (let x = 9; x <= 255; x += 6) expect([x, throwAt(x, 0.05)]).toEqual([x, false]);
  });

  it('quem já está abaixado no arremesso é atingido, de qualquer distância', () => {
    for (let x = 9; x <= 285; x += 6) {
      expect([x, throwAt(x, -0.1)]).toEqual([x, true]);
      expect([x, throwAt(x, -2)]).toEqual([x, true]);
    }
  });

  it('dá para pular a bola mirada em quem está abaixado', () => {
    for (let x = 60; x <= 240; x += 12) expect([x, throwAt(x, -1, true)]).toEqual([x, false]);
  });

  it('anda, mas mantém distância e fica parado para arremessar', () => {
    for (const x of [60, 150, 330]) {
      const { snowman, player } = setup();
      snowman.walks = true;
      player.x = x;
      let traveled = 0;
      const positions: number[] = [];
      for (let i = 0; i < 20 / DT; i++) {
        const before = snowman.x;
        const { tossed } = snowman.step(DT, player, 390);
        traveled += Math.abs(snowman.x - before);
        positions.push(snowman.x);
        if (tossed) expect(positions.at(-60)).toBeCloseTo(snowman.x, 5);
        if (i > 6 / DT) expect(Math.abs(snowman.x - x)).toBeGreaterThan(50);
      }
      expect(traveled).toBeGreaterThan(80);
    }
  });

  it('o parry perfeito só atordoa quando a bola devolvida acerta', () => {
    const { snowman, player } = setup();
    const stunned = () => (snowman as unknown as { stun: number }).stun > 0;
    let reflected = false;
    let landed = false;
    for (let i = 0; i < 5 / DT && !landed; i++) {
      const { hitPlayer, hitSelf } = snowman.step(DT, player, 390);
      if (hitPlayer) {
        snowman.reflect(hitPlayer);
        reflected = true;
      }
      landed = hitSelf !== null;
      expect(stunned()).toBe(landed);
    }
    expect([reflected, landed]).toEqual([true, true]);
  });

  it('uma bola aparada não acerta de novo', () => {
    const { snowman, player } = setup();
    let hits = 0;
    for (let i = 0; i < 4.5 / DT; i++) {
      const { hitPlayer } = snowman.step(DT, player, 390);
      if (hitPlayer) {
        hits++;
        hitPlayer.dead = true;
      }
    }
    expect(hits).toBe(1);
  });

  it('se remonta inteiro no lugar depois de 3 s', () => {
    const { snowman, wait } = setup();
    for (let i = 0; i < 3; i++) snowman.hit(1, 200, -20);
    wait(2.9);
    expect(snowman.alive).toBe(false);
    wait(0.6);
    expect(snowman.alive).toBe(true);
    expect(snowman.health.current).toBe(5);
    expect(snowman.x).toBe(300);
  });

  it('não se remonta em cima do pinguim', () => {
    const { snowman, player, wait } = setup();
    for (let i = 0; i < 3; i++) snowman.hit(1, 70, -20);
    player.x = 305;
    wait(6);
    expect(snowman.alive).toBe(false);
    player.x = 100;
    wait(0.5);
    expect(snowman.alive).toBe(true);
  });

  it('empurrado contra a parede, ainda deixa espaço para o pinguim', () => {
    const { snowman, wait } = setup();
    snowman.health = new (snowman.health.constructor as typeof import('../src/health').Health)(99);
    for (let i = 0; i < 30; i++) {
      snowman.hit(1, 195, -8);
      wait(0.1);
    }
    expect(390 - snowman.box.x1).toBeGreaterThanOrEqual(TUNING.halfWidth * 2);
  });
});

describe('corpos sólidos', () => {
  const body: Box = { x0: 93, x1: 107, y0: -24, y1: 0 };
  const go = (p: Player, axis: number, seconds: number) => {
    for (let i = 0; i < seconds / DT; i++) {
      p.step(DT, { axis, jumpPressed: false }, 0, 390);
      p.collide(body);
    }
  };

  it('andar contra o inimigo não o atravessa, dos dois lados', () => {
    const left = new Player();
    left.x = 40;
    go(left, 1, 2);
    expect(left.x).toBe(body.x0 - TUNING.halfWidth);
    const right = new Player();
    right.x = 200;
    go(right, -1, 2);
    expect(right.x).toBe(body.x1 + TUNING.halfWidth);
  });

  it('cair em cima escorrega para o chão, ao lado', () => {
    for (const x of [94, 100, 106]) {
      const p = new Player();
      p.x = x;
      p.y = -70;
      p.grounded = false;
      go(p, 0, 2);
      expect(p.grounded).toBe(true);
      expect(p.x + TUNING.halfWidth <= body.x0 || p.x - TUNING.halfWidth >= body.x1).toBe(true);
    }
  });
});

describe('habilidades', () => {
  const duel = () => {
    const player = new Player();
    player.x = 60;
    const snowman = new Snowman();
    snowman.walks = snowman.pair = false;
    snowman.x = snowman.home = 300;
    return { player, snowman };
  };
  /** Segundos até o inimigo jogar a primeira bola. */
  const firstToss = (chill: number, pace = 1) => {
    const { player, snowman } = duel();
    snowman.chill = chill;
    for (let i = 1; i < 10 / DT; i++) if (snowman.step(DT * pace, player, 390).tossed) return i * DT;
    return Infinity;
  };

  it('Cronus deixa o inimigo na metade da velocidade e o congelamento tira 25%', () => {
    const normal = firstToss(0);
    expect(firstToss(0, CHRONOS.speed) / normal).toBeCloseTo(2, 1);
    expect(normal / firstToss(99)).toBeCloseTo(0.75, 2);
  });

  it('cada bola do aliado tira 1 de vida, empurra e congela de uma vez', () => {
    for (const x of [30, 150, 270, 360]) {
      const { snowman } = duel();
      const ally = new Ally(x);
      const start = snowman.x;
      let hits = 0;
      for (let i = 0; i < 20 / DT && hits < 2; i++) {
        for (const { ball: b } of ally.step(DT, [snowman], 390).hitEnemy) {
          snowman.freeze(Math.sign(b.vx));
          hits++;
        }
        // Só a física do inimigo: longe do pinguim, sem atacar o aliado.
        snowman.daze();
        snowman.step(DT, new Player(), 390);
      }
      expect(hits).toBe(2);
      expect(snowman.chill).toBeGreaterThan(CHILL.time - 0.1);
      expect(snowman.health.current).toBe(3);
      expect(Math.sign(snowman.x - start)).toBe(x < 300 ? 1 : -1);
    }
  });

  it('o inimigo ataca quem está mais perto', () => {
    for (const [allyX, hitsAlly] of [[150, true], [20, false]] as const) {
      const { player, snowman } = duel();
      const ally = new Ally(allyX);
      let hit = '';
      for (let i = 0; i < 5 / DT && !hit; i++) {
        const { hitPlayer, hitAlly } = snowman.step(DT, player, 390, ally);
        if (hitPlayer) hit = 'player';
        if (hitAlly) hit = 'ally';
      }
      expect(hit).toBe(hitsAlly ? 'ally' : 'player');
    }
  });

  it('congelado, as bolas dele voam 25% mais devagar e ainda chegam ao alvo; a devolvida, não', () => {
    const flight = (chill: number, reflect = false) => {
      const { player, snowman } = duel();
      let steps = 0;
      for (let i = 0; i < 8 / DT; i++) {
        const { tossed, hitPlayer, hitSelf } = snowman.step(DT, player, 390);
        if (tossed) {
          snowman.chill = chill;
          if (reflect) snowman.reflect(snowman.balls[0]!);
        }
        if (snowman.balls.length) steps++;
        if (hitPlayer || hitSelf) return steps;
      }
      return NaN;
    };
    expect(flight(0) / flight(99)).toBeCloseTo(0.75, 1);
    expect(flight(99, true)).toBe(flight(0, true));
  });

  it('o congelamento passa sozinho em 3 s; outra bola recomeça a contagem', () => {
    const { player, snowman } = duel();
    const wait = (seconds: number) => {
      for (let i = 0; i < Math.round(seconds / DT); i++) snowman.step(DT, player, 390);
    };
    snowman.freeze(1);
    wait(2);
    snowman.freeze(1);
    wait(2.9);
    expect(snowman.chill).toBeGreaterThan(0);
    wait(0.2);
    expect(snowman.chill).toBe(0);
  });

  it('o congelamento some quando o inimigo cai ou a luta recomeça', () => {
    const { snowman } = duel();
    snowman.freeze(1);
    expect([snowman.chill, snowman.health.current]).toEqual([CHILL.time, 4]);
    snowman.hit(1, 50, -20);
    snowman.hit(1, 50, -20);
    expect([snowman.alive, snowman.chill]).toEqual([false, 0]);
    snowman.reset();
    snowman.freeze(1);
    snowman.reset();
    expect(snowman.chill).toBe(0);
  });
});

describe('lealdade', () => {
  it('soma até 3, e só esses arremessos voltam sozinhos', () => {
    const a = arena();
    for (let i = 0; i < 5; i++) a.combat.gainLoyalty();
    expect(a.combat.loyalty).toBe(COMBAT.loyaltyMax);
    for (let left = 2; left >= 0; left--) {
      a.attack(0.6, { aimX: 1 });
      expect([a.combat.loyalty, a.combat.armed]).toEqual([left, false]);
      a.wait(2.5);
      expect(a.combat.armed).toBe(true);
    }
    a.attack(0.6, { aimX: 1 });
    a.wait(3);
    expect(a.combat.spear.state).toBe('grounded');
    expect(a.types().filter((t) => t === 'catch')).toHaveLength(3);
  });

  it('volta de qualquer direção e força, e depois de acertar, sem ferir de novo', () => {
    for (let i = 0; i < 16; i++) {
      for (const hold of [0.25, 1.1]) {
        const a = arena([{ x0: 180, x1: 194, y0: -24, y1: 0 }]);
        a.combat.gainLoyalty();
        a.attack(hold, { aimX: Math.cos((i * Math.PI) / 8), aimY: Math.sin((i * Math.PI) / 8) });
        a.wait(5);
        expect([i, hold, a.combat.armed]).toEqual([i, hold, true]);
        expect(a.types().filter((t) => t === 'hit').length).toBeLessThan(2);
      }
    }
  });

  it('só volta depois de parar no chão, inclusive quando acerta o inimigo', () => {
    for (const targets of [[], [{ x0: 180, x1: 194, y0: -24, y1: 0 }]]) {
      const a = arena(targets);
      a.combat.gainLoyalty();
      a.attack(1.1, { aimX: 1 });
      const states: string[] = [];
      for (let i = 0; i < 5 / DT; i++) {
        a.step();
        if (states.at(-1) !== a.combat.spear.state) states.push(a.combat.spear.state);
      }
      expect(states).toEqual(['flying', ...(targets.length ? ['falling'] : []), 'grounded', 'returning', 'held']);
    }
  });

  it('alcança o pinguim correndo e pulando', () => {
    const a = arena();
    a.combat.gainLoyalty();
    a.attack(1.1, { aimX: 1 });
    for (let i = 0; i < 3 / DT && !a.combat.armed; i++) {
      a.player.step(DT, { axis: -1, jumpPressed: i % 60 === 0 }, 0, 390);
      a.step();
    }
    expect(a.combat.armed).toBe(true);
  });

  it('espetar não gasta, e recomeçar a luta zera', () => {
    const a = arena();
    a.combat.gainLoyalty();
    a.attack(0.08);
    a.wait(0.6);
    expect(a.combat.loyalty).toBe(1);
    a.combat.reset();
    expect(a.combat.loyalty).toBe(0);
  });
});
