import type { Plot } from './penguin';
import { SKIN_NAMES, STAFF_GLOW, type SkinName } from './skins';
import { HALF, drawSpear, mix } from './spear';

/** Pedestal de uma lança: onde fica e quanto o tampo sobe do chão. */
export interface Stand { skin: SkinName; x: number; high: number }

/** Altura dos pedestais. */
const HIGH = 8;
export const stands = (width: number): Stand[] => SKIN_NAMES.map((skin, i) => ({ skin, x: Math.round(width * (0.13 + (0.665 * i) / (SKIN_NAMES.length - 1))), high: HIGH }));

/** Espera até a primeira se acender e entre uma e outra. */
const LIGHT = { wait: 0.7, gap: 0.16 };
const REACH = 16;

/** Sala de troféus, depois do último chefe: todas as lanças em pé, e dá para trocar a da mão por qualquer uma. */
export class Hall {
  time = 0;

  /** Quantas já se acenderam. */
  private get lit() {
    return Math.max(0, Math.min(SKIN_NAMES.length, Math.floor((this.time - LIGHT.wait) / LIGHT.gap) + 1));
  }

  /** Devolve a lança que acabou de se acender, se alguma. */
  step(dt: number, width: number): Stand | null {
    const before = this.lit;
    this.time += dt;
    return this.lit > before ? stands(width)[before]! : null;
  }

  /** A lança ao alcance de quem está em `x`; as de `missing`, com ele ou quebradas, não estão no pedestal. */
  near(x: number, width: number, missing: readonly SkinName[]): Stand | null {
    const all = stands(width);
    const [first] = [...all].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    if (!first || Math.abs(first.x - x) > REACH || all.indexOf(first) >= this.lit || missing.includes(first.skin)) return null;
    return first;
  }

  draw(plot: Plot, groundY: number, width: number, missing: readonly SkinName[], near: Stand | null) {
    stands(width).forEach(({ skin, x, high }, i) => {
      const glow = STAFF_GLOW[skin];
      const top = groundY - high;
      const lit = i < this.lit;
      // A pedra do pedestal se acende na cor da lança.
      for (const [u, v] of [[-1, 0], [0, 0], [-1, 1], [0, 1]] as const) plot(x + u, top + 3 + v, lit ? (u + v < 0 ? '#ffffff' : glow) : '#2a3054');
      const away = missing.includes(skin);
      const mine = near?.skin === skin;
      const lift = mine ? 3 + Math.round(Math.sin(this.time * 4)) : 0;
      const paint: Plot = away
        // A que está com ele ou se quebrou deixa só a sombra no lugar.
        ? (px, py) => (px + py) % 2 === 0 && plot(px, py, '#48547f')
        : lit ? plot : (px, py, color) => plot(px, py, mix(color, '#39446e', 0.8));
      drawSpear(paint, x, top - HALF - lift, -Math.PI / 2, mine ? mix(glow, '#ffffff', 0.5 + Math.sin(this.time * 9) * 0.5) : undefined, undefined, skin);
      if (!lit || away) return;
      // Um brilho de cada vez, sem pressa.
      const turn = Math.floor(this.time / 0.6 + i * 0.37);
      const phase = (this.time / 0.6 + i * 0.37) % 1;
      if (turn % 4 !== i % 4 || phase > 0.7) return;
      plot(x + ((turn * 7) % 11) - 5, top - 6 - ((turn * 11) % 27), '#ffffff');
    });
  }
}
