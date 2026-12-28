import { describe, expect, it } from 'vitest';
import { Bear } from '../src/bear';
import { Mammoth } from '../src/mammoth';
import { Phoenix } from '../src/phoenix';
import { Player } from '../src/player';
import { Skraev } from '../src/skraev';
import { Ally, Snowman } from '../src/snowman';
import { Wolf } from '../src/wolf';

const DT = 1 / 120;

/** Cada chefe entrando, com o jogador em `x`; `step` devolve quantos golpes saíram. */
function arrivals(width: number, x: number, level = 0) {
  const prey = { x, box: { x0: x - 6, x1: x + 6, y0: -20, y1: 0 } };
  const side = x > width / 2 ? -1 : 1;
  const player = new Player();
  player.x = x;
  const snowman = new Snowman();
  snowman.home = width * (side > 0 ? 0.78 : 0.22);
  const wolves = (['shadow', 'hunter', 'spirit'] as const).map((kind) => new Wolf(kind));
  const big = [new Bear(), new Mammoth(), new Skraev(), new Phoenix()];
  for (const foe of [snowman, ...wolves, ...big]) foe.level = level;
  snowman.arrive(side);
  for (const wolf of wolves) wolf.enter(side, width, 0.7);
  for (const foe of big) foe.enter(x, width);
  return [
    { foe: snowman, step: () => { const out = snowman.step(DT, player, width); return out.hitPlayer || out.tossed ? 1 : 0; } },
    ...[...wolves, ...big].map((foe) => ({ foe, step: () => (foe as Bear).step(DT, [prey], width).hits.length })),
  ];
}

describe('entrada dos chefes', () => {
  for (const [width, x] of [[363, 320], [363, 40], [167, 150]] as const) {
    it(`numa tela de ${width}, com o jogador em ${x}: entram do outro lado, sem ferir nem esbarrar`, () => {
      for (const { foe, step } of arrivals(width, x)) {
        let time = 0;
        while (foe.entry !== null) {
          expect(foe.solid).toBe(false);
          expect(step()).toBe(0);
          time += DT;
          expect(time).toBeLessThan(5);
        }
        expect(time).toBeGreaterThan(1.5);
        // A fênix fica no ar: não barra a passagem.
        expect(foe.solid).toBe(!(foe instanceof Phoenix));
        expect((foe.x - width / 2) * (x - width / 2)).toBeLessThanOrEqual(0);
        expect(foe.health.current).toBe(foe.health.max);
      }
    });
  }

  it('dura o mesmo em qualquer volta', () => {
    const times = (level: number) => arrivals(363, 320, level).map(({ foe, step }) => {
      let steps = 0;
      for (; foe.entry !== null; steps++) step();
      return steps;
    });
    expect(times(3)).toEqual(times(0));
  });

  it('o boneco aliado espera a entrada terminar para atirar', () => {
    const bear = new Bear();
    bear.enter(60, 363);
    const ally = new Ally(80);
    let tossed = 0;
    while (bear.entry !== null) {
      if (ally.step(DT, [bear], 363).tossed) tossed++;
      bear.step(DT, [], 363);
    }
    expect(tossed).toBe(0);
  });
});
