import { describe, expect, it } from 'vitest';
import { Bear } from '../src/bear';
import { COMBAT } from '../src/combat';
import { PACE, WARN } from '../src/pace';
import { Phoenix } from '../src/phoenix';
import { Player } from '../src/player';
import { Skraev } from '../src/skraev';
import { Snowman } from '../src/snowman';
import { Wolf } from '../src/wolf';

/** Um passo de tempo real, e quanto o jogo anda nele. */
const TICK = 1 / 120;
const DT = TICK * PACE;
const WIDTH = 363;
const near = (x: number) => ({ x, box: { x0: x - 6, x1: x + 6, y0: -20, y1: 0 } });

/** Mede, em segundos reais, quanto dura o estado `from` de cada ataque até o golpe sair. */
function warnings(foe: { step(dt: number, prey: ReturnType<typeof near>[], width: number): unknown }, from: string, out: (inner: Record<string, unknown>) => boolean) {
  const inner = foe as unknown as Record<string, unknown> & { become(state: string): void };
  return Array.from({ length: 60 }, () => {
    inner.become(from);
    let ticks = 0;
    while (!out(inner)) { foe.step(DT, [near(60)], WIDTH); ticks++; }
    return ticks * TICK;
  });
}

const check = (times: number[]) => {
  expect(Math.min(...times)).toBeGreaterThan(WARN.min - 0.001);
  expect(Math.max(...times)).toBeLessThan(WARN.max + 2 * TICK);
  // Varia de verdade.
  expect(Math.max(...times) - Math.min(...times)).toBeGreaterThan(0.12);
};

describe('ritmo', () => {
  it('o aviso de todo chefe varia de 0,45 a 0,7 s reais', () => {
    const ready = <T>(foe: T) => Object.assign(foe as object, { x: 200, inside: true }) as T;
    for (const raging of [false, true]) {
      const bear = Object.assign(ready(new Bear()), { raging });
      check(warnings(bear, 'claw', (b) => (b.swipes as number) > 0));
      check(warnings(bear, 'slam', (b) => b.slammed === true));
    }
    const wolf = ready(new Wolf('hunter'));
    for (const from of ['windup', 'load', 'raise', 'arrive']) check(warnings(wolf, from, (w) => w.state !== from));
    check(warnings(ready(new Skraev()), 'claw', (s) => s.done === true));
    check(warnings(ready(new Phoenix()), 'spit', (p) => (p.made as number) > 0));
  });

  it('o do boneco de neve também', () => {
    const snowman = new Snowman();
    const player = new Player();
    player.x = 60;
    snowman.reset();
    const inner = snowman as unknown as { wait: number; warn: number };
    const times: number[] = [];
    for (let i = 0; i < 40; i++) {
      let ticks = 0;
      for (let tossed = false; !tossed;) {
        const warned = inner.wait < inner.warn;
        const before = inner.wait;
        tossed = snowman.step(DT, player, WIDTH).tossed && inner.wait > before;
        if (warned) ticks++;
      }
      times.push(ticks * TICK);
    }
    check(times);
  });

  it('o jogo anda um pouco mais devagar, e a janela do parry não muda', () => {
    expect(PACE).toBeLessThan(1);
    expect(COMBAT.parryWindow / PACE).toBeCloseTo(0.2);
    expect(COMBAT.perfectWindow / PACE).toBeCloseTo(0.1);
  });
});
