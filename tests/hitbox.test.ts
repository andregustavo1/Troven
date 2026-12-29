import { describe, expect, it } from 'vitest';
import { Bear } from '../src/bear';
import { COMBAT, Combat, handOf, type CombatEvent } from '../src/combat';
import { Player, TUNING, touches, type Target } from '../src/player';
import { Skraev } from '../src/skraev';
import { Mammoth } from '../src/mammoth';
import { Phoenix } from '../src/phoenix';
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
      const head = kind === 'skraev' ? (foe as Skraev).crown : foe.box.parts![0]!;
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

  it('Skraev: num pulo alto a lança chega aos chifres e ao astro, o ponto fraco, dos dois lados', () => {
    for (const side of [1, -1] as const) {
      const foe = boss('skraev') as Skraev;
      const from = (foe.facing * side) as 1 | -1;
      const away = -from as 1 | -1;
      const hits = stab(foe.box, foe.x + from * 38, away, -TUNING.highJumpHeight, [away, -1]);
      expect(hits).toHaveLength(1);
      expect(foe.hit(1, 0, hits[0]!.y, hits[0]!.x).critical).toBe(true);
    }
  });

  it('Skraev: rosto, peitoral e corpo levam golpe comum', () => {
    const foe = boss('skraev') as Skraev;
    const { x0, x1, y0, y1 } = foe.crown;
    const middle = (x0 + x1) / 2;
    for (const y of [y1 + 2, y1 + 12, y1 + 30, -4]) {
      expect(touches(foe.box, middle, y)).toBe(true);
      expect(foe.hit(1, 0, y, middle).critical).toBe(false);
    }
    foe.health.current = 7;
    for (const [x, y] of [[x0 + 1, y0 + 1], [x1 - 1, y0 + 8], [middle, y1 - 9]] as const) {
      expect(touches(foe.box, x, y)).toBe(true);
      expect(foe.hit(1, 0, y, x).critical).toBe(true);
    }
  });
});

it('todo chefe atordoado tem as três estrelas em volta da cabeça, em pixels inteiros', () => {
  const wolves = (['shadow', 'hunter', 'spirit'] as const).map((kind) => new Wolf(kind));
  for (const any of [new Bear(), new Mammoth(), ...wolves, new Phoenix(), new Skraev()]) {
    if (any instanceof Wolf) any.enter(1, WIDTH, 99);
    else any.enter(60, WIDTH);
    // Todos se usam do mesmo jeito daqui em diante.
    const foe = any as Bear;
    const target = { x: 60, box: { x0: 59, x1: 61, y0: 90, y1: 91 } };
    do foe.step(DT, [target], WIDTH); while (foe.entry !== null);
    foe.punish(1);
    for (let i = 0; i < 12; i++) foe.step(DT, [target], WIDTH);
    const cells = new Map<string, string>();
    foe.draw((x, y, color) => cells.set(`${x},${y}`, color), 200);
    const star = ([key, color]: [string, string]) => {
      const [x, y] = key.split(',').map(Number) as [number, number];
      return color === '#ffffff' && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => cells.get(`${x + dx!},${y + dy!}`) === '#ffd25a');
    };
    const stars = [...cells].filter(star);
    expect(stars.length).toBe(3);
    expect(stars.every(([key]) => key.split(',').every((n) => Number.isInteger(+n)))).toBe(true);
  }
});
