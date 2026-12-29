import { describe, expect, it } from 'vitest';
import { Brain } from '../src/brain';
import { COMBAT } from '../src/combat';
import { stepDuel, type Buttons, type DuelEvent } from '../src/duel';
import { Fighter } from '../src/fighter';
import { Health, STUN } from '../src/health';
import { CHRONOS, TWIN_TIME } from '../src/skills';

const DT = 1 / 120;
const WIDTH = 363;
const idle: Buttons = {
  axis: 0, aimX: 0, aimY: 0, jumpPressed: false, jumpHeld: false,
  attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false,
};

function arena(gap: number) {
  const a = new Fighter();
  const b = new Fighter();
  a.reset(100, 1);
  b.reset(100 + gap, -1);
  const events: DuelEvent[] = [];
  const step = (ca: Partial<Buttons> = {}, cb: Partial<Buttons> = {}) =>
    events.push(...stepDuel(DT, [a, b], [{ ...idle, ...ca }, { ...idle, ...cb }], WIDTH));
  const wait = (seconds: number, ca: Partial<Buttons> = {}, cb: Partial<Buttons> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) step(ca, cb);
  };
  const stab = () => {
    step({ attackPressed: true, attackHeld: true });
    step({ attackReleased: true });
  };
  return { a, b, events, step, wait, stab };
}

/** Sorteio com semente, para o resultado não mudar de uma vez para outra. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

describe('duelo', () => {
  it('um espeto derruba; de longe não alcança', () => {
    for (const [gap, alive] of [[35, false], [60, true]] as const) {
      const d = arena(gap);
      d.stab();
      d.wait(0.3);
      expect(d.b.alive).toBe(alive);
      expect(d.a.alive).toBe(true);
    }
  });

  it('abaixado, o espeto passa por cima', () => {
    const d = arena(35);
    d.step({}, { aimY: 1, jumpPressed: true, jumpHeld: true });
    d.stab();
    d.wait(0.3, {}, { jumpHeld: true });
    expect(d.b.alive).toBe(true);
  });

  it('parry normal bloqueia o espeto; o perfeito não fere quem atacou, e ativa a habilidade', () => {
    for (const [early, perfect] of [[0.12, false], [0.02, true]] as const) {
      const d = arena(35);
      d.b.skill = 'chronos';
      d.step({}, { parryPressed: true });
      d.wait(early);
      d.stab();
      d.wait(0.1);
      expect([d.a.alive, d.b.alive]).toEqual([true, true]);
      expect(d.b.chronos > 0).toBe(perfect);
      expect(d.a.player.stun > 0).toBe(perfect);
    }
  });

  it('com 3 de vida, só o terceiro golpe derruba', () => {
    const d = arena(35);
    d.b.health = new Health(3);
    for (const left of [2, 1, 0]) {
      d.b.player.x = d.a.x + 35;
      d.stab();
      d.wait(0.6);
      expect(d.b.health.current).toBe(left);
      expect(d.b.alive).toBe(left > 0);
    }
  });

  it('o parry perfeito atordoa quem atacou por 0,5 s e desfaz o golpe, sem tirar vida', () => {
    const d = arena(35);
    d.a.health = new Health(3);
    d.step({}, { parryPressed: true });
    d.stab();
    d.wait(0.1);
    expect([d.a.health.current, d.a.alive, d.b.alive]).toEqual([3, true, true]);
    expect(d.a.combat.stabbing).toBe(false);
    expect([d.a.stunned, d.b.stunned]).toEqual([true, false]);
    expect(d.a.player.stun).toBeGreaterThan(STUN - 0.12);
    // Atordoado, nada do que ele aperta sai.
    d.wait(0.3, { parryPressed: true, attackHeld: true });
    expect(d.a.combat.parrying).toBe(false);
    d.wait(0.2);
    expect(d.a.player.stun).toBeLessThanOrEqual(0);
    expect(d.a.stunned).toBe(false);
  });

  it('o espectro fere de novo, e o parry dele protege sem ativar a habilidade', () => {
    const d = arena(35);
    d.a.skill = 'spectrum';
    d.b.health = new Health(3);
    d.a.useSkill(d.b.x, WIDTH);
    d.wait(0.2);
    d.stab();
    d.wait(0.4);
    expect(d.b.health.current).toBe(1);

    const g = arena(35);
    g.b.skill = 'spectrum';
    g.b.useSkill(g.a.x, WIDTH);
    g.wait(0.2);
    g.step({}, { parryPressed: true });
    // Fora da janela perfeita dele, dentro da do espectro.
    g.wait(0.1);
    const left = g.b.spectrum.left;
    g.stab();
    g.wait(0.1);
    expect([g.a.alive, g.a.player.stun > 0, g.b.alive]).toEqual([true, true, true]);
    expect(g.b.spectrum.left).toBeLessThan(left);
  });

  it('parry perfeito no arremesso devolve a lança; abaixar desvia', () => {
    for (const dodge of [false, true]) {
      const d = arena(110);
      const aim = { aimX: 1, aimY: 0 };
      d.step({ ...aim, attackPressed: true, attackHeld: true });
      d.wait(1.1, { ...aim, attackHeld: true });
      d.step({ ...aim, attackReleased: true });
      let done = false;
      for (let i = 0; i < 240; i++) {
        const near = d.b.x - d.a.combat.spear.x < 45 && !done;
        if (near) done = true;
        d.step(dodge && d.a.combat.spear.reflected ? { aimY: 1, jumpPressed: !d.a.player.ducking, jumpHeld: true } : {}, near ? { parryPressed: true } : {});
      }
      expect(d.b.alive).toBe(true);
      expect(d.a.alive).toBe(true);
      expect(d.events.some((e) => e.type === 'daze')).toBe(!dodge);
    }
  });

  it('as duas lanças ferem, e o parry perfeito devolve a certa', () => {
    const d = arena(110);
    const aim = { aimX: 1, aimY: 0 };
    d.b.health = new Health(3);
    d.a.health = new Health(3);
    d.step({ ...aim, attackPressed: true, attackHeld: true });
    d.wait(0.6, { ...aim, attackHeld: true });
    d.step({ ...aim, attackReleased: true });
    // Com a primeira ainda no ar, a segunda já está na mão.
    const first = d.a.combat.spear;
    d.step({ swapPressed: true });
    expect([d.a.combat.armed, d.a.combat.other === first, first.state]).toEqual([true, true, 'flying']);
    for (let i = 0, done = false; i < 240 && !first.reflected; i++) {
      const near = d.b.x - first.x < 45 && !done;
      if (near) done = true;
      d.step({}, near ? { parryPressed: true } : {});
    }
    expect([first.reflected, d.a.combat.armed, d.b.health.current]).toEqual([true, true, 3]);
    d.wait(0.5);
    expect([d.a.health.current, d.events.some((e) => e.type === 'daze')]).toEqual([3, true]);
    expect(d.events.filter((e) => e.type === 'swap')).toHaveLength(1);
  });

  it('a bola do boneco aliado derruba quem não apara', () => {
    const d = arena(120);
    d.a.skill = 'ally';
    d.a.useSkill(d.b.x, WIDTH);
    d.wait(3);
    expect(d.b.alive).toBe(false);
  });

  it('a bola já jogada chega ao alvo mesmo que o aliado seja trocado ou destruído', () => {
    for (const how of ['trocado', 'destruído']) {
      const d = arena(150);
      d.a.skill = 'ally';
      d.a.useSkill(d.b.x, WIDTH);
      while (!d.a.ally!.balls.length) d.step();
      d.wait(0.1);
      if (how === 'trocado') d.a.useSkill(d.b.x, WIDTH);
      else d.a.breakAlly();
      expect(d.a.ally?.balls ?? []).toHaveLength(0);
      // Antes de o novo ter tempo de jogar a sua.
      d.wait(0.9);
      expect(d.b.alive).toBe(false);
      expect(d.a.throwers).toHaveLength(how === 'trocado' ? 1 : 0);
    }
  });

  it('o irmão entra no parry perfeito, luta sozinho e vai embora em 5 s', () => {
    const d = arena(35);
    d.b.skill = 'twin';
    d.step({}, { parryPressed: true });
    d.stab();
    d.wait(0.1);
    expect(d.b.twin?.fighter.alive).toBe(true);
    d.wait(TWIN_TIME - 0.3);
    expect(d.b.twin).not.toBeNull();
    d.wait(0.3);
    expect(d.b.twin).toBeNull();
    expect(d.events.filter((e) => e.type === 'leave')).toHaveLength(1);
  });

  it('o irmão derruba o adversário, e pode ser derrubado sem encerrar a luta do dono', () => {
    let wins = 0;
    for (let n = 0; n < 20; n++) {
      const d = arena(120);
      d.a.skill = 'twin';
      d.a.useSkill(d.b.x, WIDTH);
      d.wait(TWIN_TIME);
      if (!d.b.alive) wins++;
      expect(d.a.alive).toBe(true);
    }
    // Em 3 s, nem sempre dá tempo; mas vence a maioria.
    expect(wins).toBeGreaterThan(10);

    const d = arena(120);
    d.a.skill = 'twin';
    d.a.useSkill(d.b.x, WIDTH);
    const twin = d.a.twin!.fighter;
    twin.player.x = d.b.x - 30;
    twin.player.stun = 1;
    d.step({}, { attackPressed: true, attackHeld: true });
    d.step({}, { attackReleased: true });
    d.wait(0.2);
    expect([twin.alive, d.a.alive]).toEqual([false, true]);
    d.wait(0.7);
    expect(d.a.twin).toBeNull();
  });

  it('o tempo lento de um atrasa o outro', () => {
    const d = arena(200);
    d.a.chronos = CHRONOS.time;
    d.wait(0.5, { axis: -1 }, { axis: 1 });
    expect(d.a.paceAgainst(d.b)).toBe(1);
    expect(300 - d.b.x).toBeLessThan(0);
    expect((d.b.x - 300) / (100 - d.a.x)).toBeLessThan(0.55);
  });
});

describe('clone', () => {
  /** Vai para cima e espeta ao chegar, com o atraso de reação de uma pessoa. */
  const fights = (count: number, life = 1) => {
    const brain = new Brain(seeded(7));
    let won = 0;
    for (let n = 0; n < count; n++) {
      const [a, b] = [new Fighter(), new Fighter()];
      a.reset(WIDTH * 0.3, 1);
      b.reset(WIDTH * 0.78, -1);
      a.health = new Health(life);
      b.health = new Health(life);
      brain.reset();
      const seen: number[] = [];
      let hold = 0;
      let lastStab = Infinity;
      for (let i = 0; i < 40 / DT && a.alive && b.alive; i++) {
        seen.push(b.x);
        const at = seen.length > 24 ? seen.shift()! : seen[0]!;
        const side = Math.sign(at - a.x);
        const own: Buttons = { ...idle, axis: side, aimX: side };
        if (!a.combat.armed) own.attackPressed = a.combat.canPick;
        else if (hold > 0) {
          own.attackHeld = --hold > 0;
          own.attackReleased = hold === 0;
        } else if (Math.abs(at - a.x) < 46 && a.combat.stabReady) {
          own.attackPressed = own.attackHeld = true;
          hold = 6;
        }
        stepDuel(DT, [a, b], [own, brain.think(DT, b, [a], WIDTH)], WIDTH);
        // Mesmas esperas do jogador, por mais que o cérebro aperte.
        if (b.combat.stabAge < DT / 2 && lastStab < COMBAT.stabCooldown - 0.001) throw new Error('espetou antes da hora');
        lastStab = b.combat.stabAge;
      }
      if (b.alive && !a.alive) won++;
    }
    return won / count;
  };

  it('vence quase sempre quem só vai para cima, mas não é invencível', () => {
    const rate = fights(200);
    expect(rate).toBeGreaterThan(0.8);
    expect(rate).toBeLessThan(1);
    // Com 3 de vida, a sorte pesa menos.
    expect(fights(60, 3)).toBeGreaterThan(0.85);
  });

  it('de mão vazia, puxa a outra lança; passando pela do chão, fica com as duas', () => {
    for (let n = 0; n < 12; n++) {
      const [a, b] = [new Fighter(), new Fighter()];
      a.reset(60, 1);
      b.reset(280, -1);
      Object.assign(b.combat.spear, { state: 'grounded', x: 320, y: -2 });
      const brain = new Brain(seeded(n + 1));
      brain.reset(0);
      const run = (time: number) => {
        for (let i = 0; i < time / DT; i++) stepDuel(DT, [a, b], [idle, brain.think(DT, b, [a], WIDTH)], WIDTH);
      };
      run(0.2);
      expect([b.combat.armed, b.combat.other.state]).toEqual([true, 'grounded']);
      let both = false;
      for (let i = 0; i < 100 && !both; i++) {
        run(0.05);
        both = b.combat.armed && b.combat.other.state === 'held';
      }
      expect(both).toBe(true);
    }
  });

  it('usa as duas lanças: arremessa uma e continua com a outra', () => {
    const brain = new Brain(seeded(3));
    let [throws, swaps] = [0, 0];
    for (let n = 0; n < 20; n++) {
      const [a, b] = [new Fighter(), new Fighter()];
      a.reset(60, 1);
      b.reset(300, -1);
      a.health = new Health(3);
      brain.reset(0);
      for (let i = 0; i < 8 / DT && a.alive; i++) {
        for (const e of stepDuel(DT, [a, b], [idle, brain.think(DT, b, [a], WIDTH)], WIDTH)) {
          if (e.type === 'swap') swaps++;
          if (e.type === 'combat' && e.event.type === 'throw') throws++;
        }
      }
      expect(a.alive).toBe(false);
    }
    expect(throws).toBeGreaterThan(8);
    expect(swaps).toBeGreaterThan(throws * 0.5);
  });
});
