import type { Plot } from './penguin';
import type { Land } from './terrain';

type Drift = 'fall' | 'bubble' | 'feather' | 'drop' | 'ember' | 'smoke';
interface Puff { x: number; y: number; vx: number; vy: number; age: number; life: number; gravity: number; color: string; low: number; drift: Drift; seed: number }

/** Poeira do chão e das paredes, em dois tons: é do cenário, então cada lugar troca estas cores. */
let GRIT: readonly string[] = ['#857e90', '#655d72'];
export const grit = () => GRIT[Math.floor(Math.random() * GRIT.length)]!;
export const setGrit = (colors: readonly string[]) => { GRIT = colors; };
/** Só do que é feito de neve. */
export const SNOW = '#f6f4ef';
const STAR_LIFE = 0.13;
const FULL = 620;

/** Partículas: poeira do cenário, neve, bolhas, penas, respingos e faíscas dos golpes. */
export class Dust {
  land: Land | null = null;
  private puffs: Puff[] = [];
  private stars: { x: number; y: number; size: number; color: string; age: number }[] = [];
  private rings: { x: number; y: number; age: number; color: string; size: number; life: number }[] = [];

  clear() {
    this.puffs = [];
    this.stars = [];
    this.rings = [];
  }

  private low(x: number, y: number) {
    return this.land ? this.land.floor(x, 0, y - 3, y + 160) ?? y + 160 : 0;
  }

  private add(p: Omit<Puff, 'age' | 'seed'>) {
    if (this.puffs.length < FULL) this.puffs.push({ ...p, age: 0, seed: Math.random() * 7 });
  }

  /** Rente ao chão; `direction` 0 espalha para os dois lados. */
  burst(x: number, y: number, count: number, speed: number, direction = 0, color?: string) {
    const low = this.low(x, y);
    for (let i = 0; i < count; i++) {
      const side = direction || (i % 2 ? 1 : -1);
      this.add({
        x: x + side * (2 + Math.random() * 5), y: y - 1, vx: side * speed * (0.4 + Math.random() * 0.6), vy: -8 - Math.random() * 22,
        life: 0.22 + Math.random() * 0.25, gravity: 40, color: color ?? grit(), low, drift: 'fall',
      });
    }
  }

  /** Estouro no ar, em leque em torno de `angle`; `spread` = π cobre todos os lados. */
  spark(x: number, y: number, count: number, speed: number, angle = 0, spread = Math.PI, color = '#ffffff') {
    const low = this.low(x, y);
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() * 2 - 1) * spread;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.18 + Math.random() * 0.25, gravity: 160, color, low, drift: 'fall' });
    }
  }

  bubble(x: number, y: number, count = 1) {
    for (let i = 0; i < count; i++) this.add({ x: x + Math.random() * 5 - 2.5, y: y + Math.random() * 4 - 2, vx: Math.random() * 16 - 8, vy: -20 - Math.random() * 16, life: 1.6 + Math.random() * 1.4, gravity: 0, color: '#dff8ff', low: Infinity, drift: 'bubble' });
  }

  /** Água jogada para cima. */
  splash(x: number, y: number, count: number, speed: number, color = '#d8f2ff') {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() * 2 - 1) * 0.95;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.add({ x: x + Math.random() * 10 - 5, y: y - 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.4, gravity: 420, color, low: y + 1, drift: 'drop' });
    }
  }

  /** Penas, folhas e pelos: caem devagar, de um lado para o outro. */
  feather(x: number, y: number, count: number, color: string, speed = 60) {
    const low = this.low(x, y);
    for (let i = 0; i < count; i++) this.add({ x, y, vx: (Math.random() * 2 - 1) * speed, vy: -Math.random() * speed, life: 1.2 + Math.random() * 1.4, gravity: 34, color, low, drift: 'feather' });
  }

  ember(x: number, y: number, color: string, rise = 30) {
    this.add({ x, y, vx: Math.random() * 14 - 7, vy: -rise * (0.6 + Math.random() * 0.6), life: 0.5 + Math.random() * 0.7, gravity: -8, color, low: Infinity, drift: 'ember' });
  }

  smoke(x: number, y: number, color: string) {
    this.add({ x, y, vx: Math.random() * 8 - 4, vy: -12 - Math.random() * 8, life: 0.8 + Math.random() * 0.7, gravity: -4, color, low: Infinity, drift: 'smoke' });
  }

  ring(x: number, y: number, delay = 0, color = '#ffffff', size = 21, life = 0.25) {
    this.rings.push({ x, y, age: -delay, color, size, life });
  }

  /** Clarão em estrela no ponto do impacto. */
  star(x: number, y: number, size: number, color = '#ffffff') {
    this.stars.push({ x, y, size, color, age: 0 });
  }

  update(dt: number) {
    const slow = Math.exp(-5 * dt);
    const soft = Math.exp(-2.4 * dt);
    let kept = 0;
    for (const p of this.puffs) {
      p.age += dt;
      if (p.age >= p.life) continue;
      p.vx *= p.drift === 'drop' ? 1 : p.drift === 'feather' ? soft : slow;
      if (p.drift === 'feather') p.vy = Math.min(p.vy, 16);
      p.vy += p.gravity * dt;
      p.x += (p.vx + (p.drift === 'feather' ? Math.sin(p.age * 4 + p.seed) * 20 : p.drift === 'bubble' ? Math.sin(p.age * 6 + p.seed) * 9 : 0)) * dt;
      p.y = Math.min(p.low - 1, p.y + p.vy * dt);
      if (p.drift === 'bubble' && this.land && this.land.water(p.x, p.y) === null) continue;
      this.puffs[kept++] = p;
    }
    this.puffs.length = kept;
    for (const s of this.stars) s.age += dt;
    this.stars = this.stars.filter((s) => s.age < STAR_LIFE);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
  }

  draw(plot: Plot) {
    const { land } = this;
    for (const p of this.puffs) {
      const [x, y] = [Math.round(p.x), Math.round(p.y)];
      if (p.drift === 'bubble') {
        plot(x, y, p.color, 0.9);
        if (p.seed > 4) { plot(x + 1, y, p.color, 0.5); plot(x, y + 1, p.color, 0.5); }
        continue;
      }
      const size = p.age < p.life * 0.55 && p.drift !== 'drop' && p.drift !== 'ember' ? 2 : 1;
      const alpha = p.drift === 'smoke' ? 0.35 : undefined;
      for (let i = 0; i < size * size; i++) plot(x + (i % size), y - Math.floor(i / size), p.color, alpha);
    }
    for (const r of this.rings) {
      if (r.age < 0) continue;
      const radius = 5 + Math.sqrt(r.age / r.life) * r.size;
      const steps = Math.ceil(radius * 7);
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const [x, y] = [Math.round(r.x + Math.cos(a) * radius), Math.round(r.y + Math.sin(a) * radius)];
        if (!land?.solid(x, y)) plot(x, y, r.color);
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
          if (inside) plot(Math.round(s.x) + x, Math.round(s.y) + y, a + b <= core * 0.5 ? '#ffffff' : s.color);
        }
      }
    }
  }
}
