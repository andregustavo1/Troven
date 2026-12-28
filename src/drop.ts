import { drawFlame } from './flame';
import type { Plot } from './penguin';
import { SKINS, STAFF_GLOW, type SkinName } from './skins';
import { AURA, drawSpear, mix } from './spear';

/** O corpo do urso se desfaz entre estes instantes depois da queda (ver `Bear.draw`). */
const MELT = { from: 1.6, time: 0.9 };
/** Altura do meio da lança, flutuando em pé. */
const FLOAT = -22;
const REACH = 20;

export interface Ash { x: number; y: number; color: string }
interface Mote { from: Ash; to: Ash; at: number; time: number; bend: number }

/** O que um chefe derrotado larga: as partículas dele se juntam e formam uma arma, que espera ser pega. */
export class Drop {
  time = 0;
  private motes: Mote[] | null = null;
  private done = Infinity;

  /** `ashes` dá os pontos do corpo caído, na hora em que ele começa a se desfazer, conforme `melt`. */
  constructor(public x: number, readonly skin: SkinName, private ashes: () => Ash[], private melt = MELT) {}

  get glow() {
    return STAFF_GLOW[this.skin];
  }

  get ready() {
    return this.time >= this.done;
  }

  /** Ao alcance de quem está em (x, y). */
  near(x: number, y: number) {
    return this.ready && Math.abs(x - this.x) < REACH && y > FLOAT * 2;
  }

  step(dt: number): 'gather' | 'ready' | null {
    const before = this.ready;
    this.time += dt;
    if (!this.motes && this.time >= this.melt.from) {
      this.gather();
      return 'gather';
    }
    return this.ready && !before ? 'ready' : null;
  }

  /** Cada ponto da lança é feito de dois pontos do corpo. */
  private gather() {
    const shape: Ash[] = [];
    drawSpear((x, y, color) => shape.push({ x, y: y + FLOAT, color }), 0, 0, -Math.PI / 2, undefined, undefined, this.skin);
    const body = this.ashes().map((a) => ({ ...a, x: a.x - this.x }));
    this.motes = [...shape, ...shape].map((to) => {
      const from = body[Math.floor(Math.random() * body.length)] ?? { x: 0, y: -10, color: this.glow };
      // De cima para baixo, como o corpo some.
      const at = this.melt.from + (this.melt.time * (Math.random() * 0.6 + (1 + from.y / 70) * 0.4)) / 1.1;
      return { from, to, at, time: 0.75 + Math.random() * 0.4, bend: (Math.random() * 2 - 1) * 26 };
    });
    this.done = Math.max(...this.motes.map((m) => m.at + m.time));
  }

  /** `near` mostra que já dá para pegar. */
  draw(plot: Plot, groundY: number, near: boolean) {
    const { glow } = this;
    const ox = Math.round(this.x);
    if (!this.ready) {
      for (const { from, to, at, time, bend } of this.motes ?? []) {
        const t = (this.time - at) / time;
        if (t < 0) continue;
        if (t >= 1) {
          plot(ox + to.x, groundY + to.y, this.time - at - time < 0.08 ? '#ffffff' : to.color);
          continue;
        }
        // Sobe devagar, faz a curva e acelera até o lugar dela.
        const k = t * t * (3 - 2 * t) * t;
        const arc = Math.sin(t * Math.PI);
        const x = ox + Math.round(from.x + (to.x - from.x) * k + arc * bend);
        const y = groundY + Math.min(-1, Math.round(from.y + (to.y - from.y) * k - arc * 14));
        const color = t < 0.25 ? from.color : t < 0.7 ? glow : mix(glow, to.color, (t - 0.7) / 0.3);
        plot(x, y, color);
        if (t < 0.45) plot(x + 1, y, color);
      }
      return;
    }
    const age = this.time - this.done;
    const y = groundY + FLOAT + Math.round(Math.sin(age * 2.6) * 1.5);
    if (SKINS[this.skin]?.fire) drawFlame(plot, ox, y, -Math.PI / 2, age, AURA);
    drawSpear(plot, ox, y, -Math.PI / 2, near ? mix(glow, '#ffffff', 0.5 + Math.sin(age * 9) * 0.5) : undefined, undefined, this.skin);
    // Brilhos em cruz, um de cada vez.
    const turn = Math.floor(age / 0.45);
    const phase = (age / 0.45) % 1;
    const gx = ox + ((turn * 7) % 19) - 9;
    const gy = y - 12 + ((turn * 11) % 25);
    plot(gx, gy, '#ffffff');
    if (phase > 0.25 && phase < 0.75) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) plot(gx + dx, gy + dy, mix(glow, '#ffffff', 0.6));
  }
}
