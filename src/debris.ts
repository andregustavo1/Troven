import type { Plot } from './penguin';
import type { Land } from './terrain';

/** Um pedaço solto: linhas de um desenho e as cores de cada letra. */
export interface Shape { rows: readonly string[]; colors: Record<string, string>; /** Em quantos lados ele pode parar deitado, numa volta. */ sides: 2 | 4 }
interface Piece { shape: Shape; x: number; y: number; vx: number; vy: number; angle: number; spin: number; still: boolean }

/** Pedaços que se soltam de um corpo, quicam e ficam no chão até o dono se refazer. */
export class Debris {
  private pieces: Piece[] = [];
  /** De quem é cada pedaço, para sumirem juntos quando ele se refaz. */
  private owner = new Map<Piece, number>();

  /** (x, y) é o meio do pedaço. */
  toss(shape: Shape, x: number, y: number, vx: number, vy: number, angle = 0, owner = 0) {
    const piece = { shape, x, y, vx, vy, angle, spin: vx / 12, still: false };
    this.pieces.push(piece);
    this.owner.set(piece, owner);
    if (this.pieces.length > 40) this.owner.delete(this.pieces.shift()!);
  }

  clear(owner?: number) {
    this.pieces = this.pieces.filter((p) => owner !== undefined && this.owner.get(p) !== owner);
    for (const p of [...this.owner.keys()]) if (!this.pieces.includes(p)) this.owner.delete(p);
  }

  update(dt: number, land: Land) {
    for (const p of this.pieces) {
      if (p.still) continue;
      p.vy += 620 * dt;
      const before = p.y;
      const to = p.x + p.vx * dt;
      p.x = land.slide(p.x, to, 2, p.y, 4, 3);
      if (p.x !== to) p.vx *= -0.4;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      if (p.vy < 0) continue;
      const half = this.half(p);
      const floor = land.floor(p.x, 1, before + half - 3, p.y + half);
      if (floor === null) continue;
      p.y = floor - half;
      p.vx *= 0.55;
      p.spin *= 0.55;
      if (p.vy > 70) p.vy *= -0.38;
      else {
        // Para deitado num dos lados dele, rente ao chão.
        const turn = (Math.PI * 2) / p.shape.sides;
        p.angle = Math.round(p.angle / turn) * turn;
        p.y = floor - this.half(p);
        p.still = true;
      }
    }
  }

  /** Do meio do pedaço até o ponto mais baixo dele, girado como está. */
  private half({ shape, angle }: Piece) {
    const [w, h] = [shape.rows[0]!.length, shape.rows.length];
    return (Math.abs(Math.sin(angle)) * w + Math.abs(Math.cos(angle)) * h) / 2;
  }

  draw(plot: Plot) {
    for (const { shape, x, y, angle } of this.pieces) {
      const { rows, colors } = shape;
      const [w, h] = [rows[0]!.length, rows.length];
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const [cx, cy] = [Math.round(x), Math.round(y)];
      const r = Math.ceil(Math.hypot(w, h) / 2) + 1;
      for (let j = -r; j < r; j++) {
        for (let i = -r; i < r; i++) {
          const [px, py] = [cx + i + 0.5 - x, cy + j + 0.5 - y];
          const color = colors[rows[Math.floor(py * c - px * s + h / 2 + 1e-6)]?.[Math.floor(px * c + py * s + w / 2 + 1e-6)] ?? '.'];
          if (color) plot(cx + i, cy + j, color);
        }
      }
    }
  }
}
