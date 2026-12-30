import type { Plot } from './penguin';

/** Quanto antes do golpe o brilho aparece, no relógio do ataque. */
export const GLINT = 0.15;

/**
 * O brilho que avisa que o golpe vai sair agora, o mesmo em todos os chefes: uma estrela de quatro pontas
 * que abre depressa e se fecha até o golpe. `left` é o tempo que falta.
 */
export function drawGlint(plot: Plot, cx: number, cy: number, left: number) {
  if (left <= 0 || left > GLINT) return;
  const t = 1 - left / GLINT;
  const arm = Math.round(7 * (t < 0.3 ? 0.5 + t / 0.6 : 1 - (t - 0.3) * 0.9));
  const [x, y] = [Math.round(cx), Math.round(cy)];
  const dots: [number, number][] = [[0, 0]];
  for (let i = 1; i <= arm; i++) dots.push([i, 0], [-i, 0], [0, i], [0, -i]);
  for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) dots.push([dx, dy]);
  // O contorno escuro o destaca também sobre o que é branco.
  for (const [dx, dy] of dots) for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) plot(x + dx + ex, y + dy + ey, '#2a2140');
  for (const [dx, dy] of dots) plot(x + dx, y + dy, Math.abs(dx) + Math.abs(dy) > arm * 0.6 ? '#ffe9a8' : '#ffffff');
}
