import { PACE } from '../src/pace';
import { describe, expect, it } from 'vitest';
import { COMBAT, Combat, stabDirection, type CombatControls, type CombatEvent } from '../src/combat';
import { stickAxis } from '../src/input';
import { Player, type Box } from '../src/player';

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

  it('a velocidade do arremesso sobe sem degraus de 0,15 s a 0,5 s', () => {
    const speeds = [0.15, 0.2375, 0.325, 0.4125, 0.5, 1.5].map((hold) => {
      const a = arena();
      a.attack(hold);
      return Math.hypot(a.combat.spear.vx, a.combat.spear.vy);
    });
    const { throwMinSpeed: min, throwMaxSpeed: max } = COMBAT;
    [0, 0.25, 0.5, 0.75, 1, 1].forEach((power, i) => {
      expect(Math.abs(speeds[i]! - (min + (max - min) * power ** COMBAT.throwCurve))).toBeLessThan(13);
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

describe('o alcance é a lança desenhada', () => {
  /** Distância da mão em que a lança encosta num alvo que só aparece depois de `delay` segundos de golpe. */
  const reaches = (gap: number, delay = 0) => {
    const targets: Box[] = [];
    const a = arena(targets);
    a.attack(0.02);
    a.wait(delay);
    targets.push({ x0: 100 + gap, x1: 114 + gap, y0: -24, y1: 0 });
    a.wait(0.3);
    return a.types().includes('hit');
  };

  it('no espeto, vai até a ponta esticada, nem um pixel além', () => {
    const tip = COMBAT.spearLength / 2 + 4 + COMBAT.stabReach;
    expect([reaches(tip - 1), reaches(tip + 1)]).toEqual([true, false]);
  });

  it('machuca também na volta, enquanto a lança está esticada', () => {
    expect([reaches(22, 0.15), reaches(22, 0.22)]).toEqual([true, false]);
  });

  it('raspar com a grossura da haste conta', () => {
    const a = arena([{ x0: 115, x1: 130, y0: -40, y1: -11.8 }]);
    a.attack(0.02);
    a.wait(0.3);
    expect(a.types()).toContain('hit');
  });

  it('arremessada colada no alvo, não passa por dentro dele; quem está atrás não é atingido', () => {
    for (const [x0, hit] of [[104, true], [82, false]] as const) {
      const a = arena([{ x0, x1: x0 + 12, y0: -24, y1: 0 }]);
      a.attack(0.5);
      a.wait(0.2);
      expect(a.types().includes('hit')).toBe(hit);
    }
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
    expect(range(0.17, -1)).toBeGreaterThan(60);
    expect(range(0.19, -1)).toBeLessThan(95);
    expect(range(0.32, -1)).toBeLessThan(170);
    expect(range(0.52, -0.36)).toBeGreaterThan(260);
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

  it('defende na animação inteira, 0,42 s, e depois não', () => {
    expect([0, 0.1, 0.21, 0.4, 0.44].map((real) => after(real * PACE))).toEqual([true, true, true, true, false]);
  });

  it('com a lança já freando dá para atacar, e a defesa acaba aí', () => {
    const a = arena();
    a.step({ parryPressed: true });
    a.wait(0.12);
    a.attack(0.02);
    expect(a.types()).toEqual(['parry']);
    expect(a.combat.parrying).toBe(true);
    a.wait(0.08);
    expect(a.types()).toEqual(['parry', 'stab']);
    expect(a.combat.defend(1, 1)).toBe(false);
  });

  it('apertar sem parar não mantém a defesa ligada', () => {
    const a = arena();
    a.step({ parryPressed: true });
    a.wait(0.45);
    a.step({ parryPressed: true });
    expect(a.combat.defend(1, 1)).toBe(false);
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
    expect(landed.combat.defend(1, 1)).toBe(true);
    expect(landed.combat.parryReady).toBe(true);
  });

  it('só funciona com a lança na mão', () => {
    const a = arena();
    a.attack(0.3);
    a.step({ parryPressed: true });
    expect(a.combat.defend(1, 1)).toBe(false);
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
    expect(c.defend(1, -1)).toBe(false);
    expect(c.defend(-1, 1)).toBe(false);
    expect(c.parrying).toBe(true);
    expect(c.defend(-1, -1)).toBe(true);
  });
});

describe('pose depois do parry', () => {
  it('é sempre o contragolpe, cedo ou tarde na janela, e um novo parry a interrompe', () => {
    for (const delay of [0.04, 0.15, 0.35]) {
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
      expect(c.defend(1, 1)).toBe(true);
      go(0.2);
      expect(c.guarding).toBe(true);
      go(DT, true);
      expect(c.parrying).toBe(true);
      expect(c.recovering).toBe(false);
    }
  });
});

describe('pegar a lança no ar', () => {
  const none = { aimX: 0, aimY: 0, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false };
  /** Arremessa para a direita e segue a lança até ela parar; devolve os estados em que dava para pegar. */
  const follow = (targets: Box[], width: number, grab = false) => {
    const player = new Player();
    player.x = 100;
    const combat = new Combat();
    const seen = new Set<string>();
    for (let n = 0; n < 600; n++) {
      const thrown = n > 80;
      // Sempre junto da lança, para só o estado dela decidir.
      if (thrown) Object.assign(player, { x: combat.spear.x, y: Math.min(0, combat.spear.y + 6) });
      const near = combat.canPick;
      combat.step(1 / 120, { ...none, attackPressed: n === 0 || (grab && near), attackHeld: n < 80, attackReleased: n === 80 }, player, width, targets);
      if (combat.canPick) seen.add(combat.spear.state);
      if (thrown && combat.armed) return { seen, combat, n };
    }
    return { seen, combat, n: 600 };
  };
  const target = { x0: 160, x1: 174, y0: -24, y1: 0 };

  it('depois de acertar o alvo, enquanto cai; nunca voando', () => {
    expect([...follow([target], 400).seen]).toEqual(['falling', 'grounded']);
    const { combat, n } = follow([target], 400, true);
    expect(combat.armed).toBe(true);
    expect(n).toBeLessThan(140);
  });

  it('depois de bater na parede também; caindo direto no chão, só depois de fincar', () => {
    expect([...follow([], 180).seen]).toEqual(['falling', 'grounded']);
    expect([...follow([], 900).seen]).toEqual(['grounded']);
  });
});
