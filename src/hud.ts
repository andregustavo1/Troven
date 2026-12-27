import { JUMP_RADIUS, STICK_RADIUS, type Input } from './input';

/** `charge` (0 a 1) enche o botão de pulo. Controles de toque, desenhados na mesma grade de pixels do jogo. */
export function drawHud(ctx: CanvasRenderingContext2D, input: Input, charge: number) {
  if (!input.touch) return;
  const { stick } = input;
  const base = input.stickHome;
  ctx.globalAlpha = stick.active ? 0.75 : 0.4;
  disc(ctx, base.x, base.y, STICK_RADIUS, '#8d8aa3', 1);
  disc(
    ctx,
    base.x + (stick.active ? stick.knobX : 0),
    base.y + (stick.active ? stick.knobY : 0),
    8,
    '#f6f4ef',
  );

  const held = input.jumpTouches.size > 0;
  const { x, y } = input.jumpHome;
  ctx.globalAlpha = held ? 0.9 : 0.4;
  disc(ctx, x, y, JUMP_RADIUS, '#f6f4ef', 1);
  if (held) disc(ctx, x, y, Math.round(8 + (JUMP_RADIUS - 8) * charge), charge < 1 ? '#c9cddb' : '#f6f4ef');
  ctx.fillStyle = held ? '#1f1626' : '#f6f4ef';
  for (let i = 0; i < 6; i++) ctx.fillRect(Math.round(x) - i, Math.round(y) - 4 + i, i * 2 + 1, 1);
  ctx.globalAlpha = 1;
}

/** Círculo cheio ou, com `line`, só o contorno; por linhas, para não haver suavização. */
function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, line = 0) {
  const cx = Math.round(x);
  const cy = Math.round(y);
  ctx.fillStyle = color;
  const half = (radius: number, dy: number) => Math.floor(Math.sqrt(Math.max(0, (radius + 0.5) ** 2 - dy * dy)));
  for (let dy = -r; dy <= r; dy++) {
    const outer = half(r, dy);
    if (!line || Math.abs(dy) > r - line) {
      ctx.fillRect(cx - outer, cy + dy, outer * 2 + 1, 1);
      continue;
    }
    const inner = Math.min(outer - 1, half(r - line, dy));
    ctx.fillRect(cx - outer, cy + dy, outer - inner, 1);
    ctx.fillRect(cx + inner + 1, cy + dy, outer - inner, 1);
  }
}
