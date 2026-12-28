import { describe, expect, it } from 'vitest';
import { COMBAT, Combat, handOf, type CombatControls, type CombatEvent } from '../src/combat';
import { Player, TUNING, type Box } from '../src/player';
import { SPECTRUM } from '../src/skills';
import { Spectrum } from '../src/spectrum';

const DT = 1 / 120;
const WIDTH = 363;
const idle: CombatControls = { aimX: 0, aimY: 0, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false };

function rig(targets: Box[] = []) {
  const player = new Player();
  player.x = 100;
  const combat = new Combat();
  const spectrum = new Spectrum();
  const mine: CombatEvent[] = [];
  const echo: { at: number; kind: string }[] = [];
  let n = 0;
  const step = (c: Partial<CombatControls> = {}, axis = 0) => {
    const body = player.step(DT, { axis, jumpPressed: false }, 0, WIDTH);
    const events = combat.step(DT, { ...idle, ...c }, player, WIDTH, targets);
    mine.push(...events);
    spectrum.record(player, combat, body, events, DT);
    if (spectrum.active) {
      const { hit } = spectrum.step(DT, targets);
      if (hit) echo.push({ at: n, kind: hit.kind });
    }
    n++;
    return events;
  };
  const wait = (seconds: number, c: Partial<CombatControls> = {}, axis = 0) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) step(c, axis);
  };
  const tap = () => {
    step({ attackPressed: true, attackHeld: true });
    step({ attackReleased: true });
  };
  const toss = (aimX: number, aimY: number) => {
    step({ attackPressed: true, attackHeld: true, aimX, aimY });
    wait(0.6, { attackHeld: true, aimX, aimY });
    step({ attackReleased: true, aimX, aimY });
  };
  return { player, combat, spectrum, mine, echo, step, wait, tap, toss, now: () => n };
}

describe('teleporte ninja', () => {
  it('leva até a lança no ar, já armado, uma vez só', () => {
    const g = rig();
    g.combat.blink = true;
    g.toss(1, -1);
    g.wait(0.15);
    const { x, y } = g.combat.spear;
    g.step({ attackPressed: true });
    expect(g.player.x).toBeCloseTo(x, 0);
    expect(handOf(g.player).y).toBeCloseTo(y, 0);
    expect([g.combat.armed, g.player.grounded, g.combat.blink]).toEqual([true, false, false]);
    g.wait(1);
    expect(g.player.grounded).toBe(true);
    g.toss(1, 0);
    const before = g.player.x;
    g.step({ attackPressed: true });
    expect(g.player.x).toBe(before);
    expect(g.combat.armed).toBe(false);
  });

  it('alcança a lança parada no chão e fica dentro da tela', () => {
    const g = rig();
    g.toss(1, 0);
    g.wait(2);
    g.combat.blink = true;
    g.step({ attackPressed: true });
    expect(g.combat.armed).toBe(true);
    expect(g.player.y).toBe(0);
    expect(g.player.x).toBeLessThanOrEqual(WIDTH - TUNING.halfWidth);
  });

  it('perto da lança, pega com a mão e guarda a carga', () => {
    const g = rig();
    g.combat.blink = true;
    g.combat.spear = { ...g.combat.spear, state: 'grounded', x: 105, y: -2 };
    g.step({ attackPressed: true });
    expect([g.combat.armed, g.combat.blink]).toEqual([true, true]);
  });
});

describe('spectrum', () => {
  it('repete a posição com 0,1 s de atraso e some depois de 5 s', () => {
    const g = rig();
    g.spectrum.start();
    const path: number[] = [];
    for (let i = 0; i < 60; i++) {
      g.step({}, 1);
      path.push(g.player.x);
    }
    expect(g.spectrum.player.x).toBe(path[path.length - 1 - Math.round(SPECTRUM.delay / DT)]);
    g.wait(SPECTRUM.time - 0.6);
    expect(g.spectrum.active).toBe(true);
    g.wait(0.2);
    expect(g.spectrum.active).toBe(false);
  });

  it('repete o espeto e o arremesso, cada um ferindo uma vez, mesmo com o alvo empurrado', () => {
    const target: Box = { x0: 118, x1: 132, y0: -24, y1: 0 };
    const g = rig([target]);
    g.spectrum.start();
    g.tap();
    while (!g.mine.some((e) => e.type === 'hit')) g.step();
    const first = g.now();
    target.x0 += 8;
    target.x1 += 8;
    g.wait(0.5);
    expect(g.echo).toHaveLength(1);
    expect((g.echo[0]!.at - first) * DT).toBeCloseTo(SPECTRUM.delay, 1);
    g.toss(1, 0);
    g.wait(1);
    expect(g.mine.filter((e) => e.type === 'hit')).toHaveLength(2);
    expect(g.echo.map((e) => e.kind)).toEqual(['stab', 'throw']);
  });

  it('o parry dele vale depois do meu: perfeito e bloqueio, uma vez cada', () => {
    const at = (seconds: number, again = false) => {
      const g = rig();
      g.spectrum.start();
      g.wait(0.2);
      g.step({ parryPressed: true });
      g.wait(seconds);
      const own = g.combat.defend(1, 1);
      const echo = g.spectrum.defend(1);
      if (again) {
        g.step();
        return [own, g.spectrum.defend(1)];
      }
      return [own, echo];
    };
    expect(at(0.05)).toEqual(['perfect', null]);
    expect(at(0.15)).toEqual(['block', 'perfect']);
    expect(at(0.25)).toEqual([null, 'block']);
    expect(at(0.35)).toEqual([null, null]);
    expect(at(0.15, true)[1]).toBe(null);
    expect(COMBAT.parryWindow).toBe(0.2);
  });
});

describe('golpe no espectro', () => {
  const struck = (after: number, guarded: boolean) => {
    const spectrum = new Spectrum();
    spectrum.start(true);
    spectrum.strain(1);
    const fates: string[] = [];
    for (let t = 0; t < 0.5; t += DT) fates.push(spectrum.settle(DT, guarded && t >= after && t < after + 0.3) ?? '');
    return fates.filter(Boolean);
  };

  it('quebra se ninguém aparar; o parry do jogador logo em seguida o salva, tarde demais não', () => {
    expect(struck(0, false)).toEqual(['broken']);
    expect(struck(0.05, true)).toEqual([]);
    expect(struck(0.2, true)).toEqual(['broken']);
  });

  it('o parry que o jogador já tinha começado chega ao espectro a tempo', () => {
    const g = rig();
    g.player.facing = 1;
    g.spectrum.start(true);
    g.wait(0.3);
    g.step({ parryPressed: true });
    g.spectrum.strain(1);
    const fates: string[] = [];
    for (let i = 0; i < 30; i++) {
      g.step();
      const fate = g.spectrum.settle(DT, false);
      if (fate) fates.push(fate);
    }
    expect(fates).toEqual(['echo']);
  });
});
