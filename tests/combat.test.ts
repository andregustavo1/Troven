import { describe, expect, it } from 'vitest';
import { COMBAT, Combat, stabDirection, type Box, type CombatControls, type CombatEvent } from '../src/combat';
import { stickAxis } from '../src/input';
import { Player } from '../src/player';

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
      expect(Math.abs(speeds[i]! - (min + (max - min) * power))).toBeLessThan(8);
    });
  });

  it('soltar o direcional logo antes do botão mantém a mira', () => {
    const up = { aimY: -1, attackHeld: true };
    const a = arena();
    a.step({ ...up, attackPressed: true });
    a.wait(0.4, up);
    a.wait(0.08, { attackHeld: true });
    a.step({ attackReleased: true });
    expect(a.combat.spear.vx).toBeCloseTo(0);
    expect(a.combat.spear.vy).toBeLessThan(0);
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

  it('o espeto encaixa em 8 direções; no chão, para baixo vira para a frente', () => {
    const deg = (x: number, y: number, grounded: boolean) =>
      Math.round((stabDirection({ ...none, aimX: x, aimY: y }, 1, grounded) * 180) / Math.PI);
    expect(deg(1, -0.8, true)).toBe(-45);
    expect(deg(0.1, -1, true)).toBe(-90);
    expect(deg(0.1, 1, false)).toBe(90);
    expect(deg(0.1, 1, true)).toBe(0);
    expect(deg(0, 0, true)).toBe(0);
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
    return a.combat.defend();
  };

  it('é perfeito até 0,1 s, normal até 0,2 s e depois não defende', () => {
    expect([0, 0.09, 0.11, 0.19, 0.21].map(after)).toEqual(['perfect', 'perfect', 'block', 'block', null]);
  });

  it('apertar sem parar não mantém a defesa ligada', () => {
    const a = arena();
    a.step({ parryPressed: true });
    a.wait(0.25);
    a.step({ parryPressed: true });
    expect(a.combat.defend()).toBe(null);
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
    expect(landed.combat.defend()).toBe('block');
    expect(landed.combat.parryReady).toBe(true);
  });

  it('só funciona com a lança na mão', () => {
    const a = arena();
    a.attack(0.3);
    a.step({ parryPressed: true });
    expect(a.combat.defend()).toBe(null);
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
