import type { Plot } from './penguin';

interface Puff { x: number; y: number; vx: number; vy: number; age: number; life: number; gravity: number; color: string }

const DUST = '#e4e6ec';

/** Partículas: poeira do chão, neve e faíscas dos golpes. */
export class Dust {
  private puffs: Puff[] = [];
  private rings: { x: number; y: number; age: number }[] = [];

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
        gravity: 40,
        color: DUST,
      });
    }
  }

  /** Estouro no ar, em leque em torno de `angle`; `spread` = π cobre todos os lados. */
  spark(x: number, y: number, count: number, speed: number, angle = 0, spread = Math.PI, color = '#ffffff') {
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() * 2 - 1) * spread;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.puffs.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.18 + Math.random() * 0.25, gravity: 160, color,
      });
    }
  }

  ring(x: number, y: number) {
    this.rings.push({ x, y, age: 0 });
  }

  update(dt: number) {
    for (const p of this.puffs) {
      p.age += dt;
      p.vx *= Math.exp(-5 * dt);
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.min(-1, p.y + p.vy * dt);
    }
    this.puffs = this.puffs.filter((p) => p.age < p.life);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < 0.25);
  }

  draw(plot: Plot, groundY: number) {
    for (const p of this.puffs) {
      const size = p.age < p.life * 0.55 ? 2 : 1;
      for (let i = 0; i < size * size; i++) {
        plot(Math.round(p.x) + (i % size), groundY + Math.round(p.y) - Math.floor(i / size), p.color);
      }
    }
    for (const r of this.rings) {
      const radius = 5 + Math.sqrt(r.age / 0.25) * 21;
      const steps = Math.ceil(radius * 7);
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const y = Math.round(r.y + Math.sin(a) * radius);
        if (y < 0) plot(Math.round(r.x + Math.cos(a) * radius), groundY + y, '#ffffff');
      }
    }
  }
}
