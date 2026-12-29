import { describe, expect, it } from 'vitest';
import { Bear } from '../src/bear';
import { COMBAT, Combat, handOf, type CombatEvent } from '../src/combat';
import { Player, TUNING, touches, type Target } from '../src/player';
import { Skraev } from '../src/skraev';
import { Wolf } from '../src/wolf';

const DT = 1 / 120;
const WIDTH = 363;
const idle = { aimX: 0, aimY: 0, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false };

/** Um chefe já em cena, virado para o alvo. */
function boss(kind: 'wolf' | 'bear' | 'skraev') {
  const far = { x: 60, box: { x0: 59, x1: 61, y0: 90, y1: 91 } };
  if (kind === 'wolf') {
    const wolf = new Wolf('shadow', () => 0.5);
    wolf.enter(1, WIDTH, 99);
    do wolf.step(DT, [far], WIDTH); while (wolf.entry !== null);
    for (let i = 0; i < 60; i++) wolf.step(DT, [far], WIDTH);
    return wolf;
  }
  const foe = kind === 'bear' ? new Bear() : new Skraev(() => 0.5);
  foe.enter(60, WIDTH);
  do foe.step(DT, [far], WIDTH); while (foe.entry !== null);
  for (let i = 0; i < 90; i++) foe.step(DT, [far], WIDTH);
  return foe;
}

/** Um espeto de verdade, da altura `y` e a `gap` do chefe; devolve o acerto. */
function stab(box: Target, x: number, facing: 1 | -1, y: number, aim: [number, number]) {
  const player = new Player();
  Object.assign(player, { x, y, facing, grounded: y === 0 });
  const combat = new Combat();
  const hits: Extract<CombatEvent, { type: 'hit' }>[] = [];
  const [aimX, aimY] = aim;
  for (let i = 0; i < COMBAT.stabTime / DT + 4; i++) {
    const input = { ...idle, aimX, aimY, attackPressed: i === 0, attackHeld: i === 0, attackReleased: i === 1 };
    for (const e of combat.step(DT, input, player, WIDTH, [box])) if (e.type === 'hit') hits.push(e);
  }
  return hits;
}

describe('cabeça dos chefes', () => {
  // Pela frente, no pulo, à altura da cabeça e sem chegar no corpo.
  for (const kind of ['wolf', 'bear', 'skraev'] as const) {
    it(`${kind}: o espeto na cabeça conta e é crítico`, () => {
      const foe = boss(kind);
      const head = foe.box.parts![0]!;
      const away = -foe.facing as 1 | -1;
      // A mão fica um pouco acima dos pés.
      const y = (head.y0 + head.y1) / 2 - handOf(Object.assign(new Player(), { x: 0, y: 0 })).y;
      const hits = stab(foe.box, (foe.facing > 0 ? head.x1 : head.x0) + foe.facing * 24, away, y, [away, 0]);
      expect(hits).toHaveLength(1);
      expect(Math.abs(hits[0]!.x - foe.x)).toBeGreaterThan(15);
      expect(foe.hit(1, 0, hits[0]!.y, hits[0]!.x).critical).toBe(true);
    });
  }

  it('do chão, o espeto na diagonal alcança a cabeça do lobo', () => {
    const wolf = boss('wolf');
    const hits = stab(wolf.box, wolf.x + wolf.facing * 48, -wolf.facing as 1 | -1, 0, [-wolf.facing, -1]);
    expect(hits).toHaveLength(1);
    expect(wolf.hit(1, 0, hits[0]!.y, hits[0]!.x).critical).toBe(true);
  });

  it('na cabeça não se esbarra: o corpo sólido é o mesmo', () => {
    const { x0, x1 } = boss('wolf').box;
    expect(x1 - x0).toBe(40);
  });

  it('Skraev: de pé, ainda se acerta a cabeça no alto de um pulo comum', () => {
    const foe = boss('skraev');
    const away = -foe.facing as 1 | -1;
    const hits = stab(foe.box, foe.x + foe.facing * 45, away, -TUNING.jumpHeight, [away, 0]);
    expect(hits).toHaveLength(1);
    expect(foe.hit(1, 0, hits[0]!.y, hits[0]!.x).critical).toBe(true);
  });

  it('chifres do Skraev contam, como golpe comum', () => {
    const foe = boss('skraev') as Skraev;
    const horn = [foe.x + foe.facing * 3 + 15, -80] as const;
    expect(touches(foe.box, ...horn)).toBe(true);
    expect(foe.hit(1, 0, horn[1], horn[0]).critical).toBe(false);
  });
});
