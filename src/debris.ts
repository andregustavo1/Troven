import type { Plot } from './penguin';

/** Um pedaço solto: linhas de um desenho e as cores de cada letra. */
export interface Shape { rows: readonly string[]; colors: Record<string, string>; /** Em quantos lados ele pode parar deitado, numa volta. */ sides: 2 | 4 }
interface Piece { shape: Shape; x: number; y: number; vx: number; vy: number; angle: number; spin: number; still: boolean }

/** Pedaços que se soltam de um corpo, quicam e ficam no chão até o dono se refazer. */
export class Debris {
  private pieces: Piece[] = [];

  /** (x, y) é o meio do pedaço. */
  toss(shape: Shape, x: number, y: number, vx: number, vy: number, angle = 0) {
    this.pieces.push({ shape, x, y, vx, vy, angle, spin: vx / 12, still: false });
  }

  clear() {
    this.pieces = [];
  }

  update(dt: number, width: number) {
    for (const p of this.pieces) {
      if (p.still) continue;
      p.vy += 620 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      if (p.x < 3 || p.x > width - 3) {
        p.x = Math.max(3, Math.min(width - 3, p.x));
        p.vx *= -0.4;
      }
      const low = -this.half(p);
      if (p.y < low || p.vy < 0) continue;
      p.y = low;
      p.vx *= 0.55;
      p.spin *= 0.55;
      if (p.vy > 70) p.vy *= -0.38;
      else {
        // Para deitado num dos lados dele, rente ao chão.
        const turn = (Math.PI * 2) / p.shape.sides;
        p.angle = Math.round(p.angle / turn) * turn;
        p.y = -this.half(p);
        p.still = true;
      }
    }
  }

  /** Do meio do pedaço até o ponto mais baixo dele, girado como está. */
  private half({ shape, angle }: Piece) {
    const [w, h] = [shape.rows[0]!.length, shape.rows.length];
    return (Math.abs(Math.sin(angle)) * w + Math.abs(Math.cos(angle)) * h) / 2;
  }

  draw(plot: Plot, groundY: number) {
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
          if (color && cy + j < 0) plot(cx + i, groundY + cy + j, color);
        }
      }
    }
  }
}
