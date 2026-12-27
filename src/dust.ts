import type { Plot } from './penguin';

interface Puff { x: number; y: number; vx: number; vy: number; age: number; life: number }

/** Poeirinha de pulo, pouso e virada. */
export class Dust {
  private puffs: Puff[] = [];

  /** direction 0 espalha para os dois lados. */
  burst(x: number, count: number, speed: number, direction = 0) {
    for (let i = 0; i < count; i++) {
      const side = direction || (i % 2 ? 1 : -1);
      this.puffs.push({
        x: x + side * (2 + Math.random() * 5),
        y: -1,
        vx: side * speed * (0.4 + Math.random() * 0.6),
        vy: -8 - Math.random() * 22,
        age: 0,
        life: 0.22 + Math.random() * 0.25,
      });
    }
  }

  update(dt: number) {
    for (const p of this.puffs) {
      p.age += dt;
      p.vx *= Math.exp(-5 * dt);
      p.vy += 40 * dt;
      p.x += p.vx * dt;
      p.y = Math.min(-1, p.y + p.vy * dt);
    }
    this.puffs = this.puffs.filter((p) => p.age < p.life);
  }

  draw(plot: Plot, groundY: number) {
    for (const p of this.puffs) {
      const size = p.age < p.life * 0.55 ? 2 : 1;
      for (let i = 0; i < size * size; i++) {
        plot(Math.round(p.x) + (i % size), groundY + Math.round(p.y) - Math.floor(i / size), '#e4e6ec');
      }
    }
  }
}
