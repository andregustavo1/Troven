import type { View } from './input';

const TINT = '#8c96dc';
const EDGE = '#ffd25a';
const MOTE = '#e6e9ff';
/** Segundos para a bolha cobrir a tela e para se recolher. */
const OPEN_TIME = 0.4;
const CLOSE_TIME = 0.45;
const MOTES = 30;

/**
 * Ambiente do tempo lento: uma bolha que se abre a partir do pinguim, escurece o mundo para o
 * azul-violeta e deixa ciscos de luz quase parados no ar. No fim, ela se recolhe nele.
 */
export class TimeBubble {
  /** 0 fechada, 1 cobrindo a tela. */
  private open = 0;
  private time = 0;
  private x = 0;
  private y = 0;

  update(dt: number, active: boolean, x: number, y: number) {
    this.open = Math.max(0, Math.min(1, this.open + (active ? dt / OPEN_TIME : -dt / CLOSE_TIME)));
    this.time += dt;
    this.x = x;
    this.y = y;
  }

  /** Some de uma vez, ao recomeçar a luta. */
  reset() {
    this.open = 0;
  }

  /** Tinge o que já foi desenhado; quem vier depois fica com a cor normal. */
  draw(ctx: CanvasRenderingContext2D, view: View, groundY: number) {
    if (this.open <= 0) return;
    const cx = Math.round(this.x);
    const cy = Math.round(groundY + this.y);
    const far = Math.hypot(Math.max(cx, view.width - cx), Math.max(cy, view.height - cy)) + 3;
    const radius = far * (1 - (1 - this.open) ** 2);

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = TINT;
    // Linha por linha, para a borda ficar em degraus de pixel.
    for (let y = 0; y < view.height; y++) {
      const half = Math.floor(Math.sqrt(Math.max(0, radius * radius - (y - cy) ** 2)));
      if (half > 0) ctx.fillRect(cx - half, y, half * 2 + 1, 1);
    }
    ctx.restore();

    ctx.save();
    for (let i = 0; i < MOTES; i++) {
      const x = Math.round((i * 97.3 + Math.sin(this.time * 0.6 + i) * 5) % view.width);
      const y = Math.round(groundY - 3 - ((i * 53.7 + this.time * (2 + (i % 4))) % (groundY - 4)));
      if (Math.hypot(x - cx, y - cy) > radius) continue;
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(this.time * 1.5 + i * 2);
      ctx.fillStyle = i % 4 ? MOTE : EDGE;
      const size = i % 5 ? 1 : 2;
      ctx.fillRect(x, y, size, size);
    }
    ctx.restore();

    if (this.open >= 1) return;
    ctx.fillStyle = EDGE;
    const steps = Math.ceil(radius * 7);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const y = Math.round(cy + Math.sin(a) * radius);
      if (y < groundY) ctx.fillRect(Math.round(cx + Math.cos(a) * radius), y, 1, 1);
    }
  }
}
