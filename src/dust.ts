import type { Plot } from './penguin';

interface Puff { x: number; y: number; vx: number; vy: number; age: number; life: number; gravity: number; color: string }

/** Poeira do chão e das paredes, em dois tons: é do cenário, então um chão de outra matéria troca estas cores. */
const GRIT = ['#857e90', '#655d72'];
export const grit = () => GRIT[Math.floor(Math.random() * GRIT.length)]!;
/** Só do que é feito de neve. */
export const SNOW = '#f6f4ef';
const STAR_LIFE = 0.13;

/** Partículas: poeira do cenário, neve do boneco e faíscas dos golpes. */
export class Dust {
  private puffs: Puff[] = [];
  private stars: { x: number; y: number; size: number; color: string; age: number }[] = [];
  private rings: { x: number; y: number; age: number; color: string }[] = [];

  /** direction 0 espalha para os dois lados. */
  burst(x: number, count: number, speed: number, direction = 0, color?: string) {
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
        color: color ?? grit(),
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

  ring(x: number, y: number, delay = 0, color = '#ffffff') {
    this.rings.push({ x, y, age: -delay, color });
  }

  /** Clarão em estrela no ponto do impacto. */
  star(x: number, y: number, size: number, color = '#ffffff') {
    this.stars.push({ x, y, size, color, age: 0 });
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
    for (const s of this.stars) s.age += dt;
    this.stars = this.stars.filter((s) => s.age < STAR_LIFE);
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
      if (r.age < 0) continue;
      const radius = 5 + Math.sqrt(r.age / 0.25) * 21;
      const steps = Math.ceil(radius * 7);
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const y = Math.round(r.y + Math.sin(a) * radius);
        if (y < 0) plot(Math.round(r.x + Math.cos(a) * radius), groundY + y, r.color);
      }
    }
    for (const s of this.stars) {
      const reach = Math.round(s.size * (1 - s.age / STAR_LIFE));
      const core = Math.round(reach * 0.4);
      for (let y = -reach; y <= reach; y++) {
        for (let x = -reach; x <= reach; x++) {
          const a = Math.abs(x);
          const b = Math.abs(y);
          // Quatro pontas longas, quatro curtas na diagonal e o miolo.
          const inside = Math.min(a, b) * 5 + Math.max(a, b) <= reach || (Math.abs(a - b) <= 0 && a <= core) || a + b <= core * 0.9;
          const py = Math.round(s.y) + y;
          if (inside && py < 0) plot(Math.round(s.x) + x, groundY + py, a + b <= core * 0.5 ? '#ffffff' : s.color);
        }
      }
    }
  }
}
