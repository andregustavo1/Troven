import { COMBAT, handOf, type Combat } from './combat';
import type { Penguin, Plot } from './penguin';
import type { Player } from './player';

const DARK = '#15121d';
const COLORS = {
  /** Lado iluminado e lado na sombra de cada parte. */
  shaft: ['#453f58', DARK],
  binding: ['#d8343c', '#9c2036'],
  steel: ['#747a96', '#3b3d58'],
} as const;
const SKY = '#adb1bc';
const WHITE = '#ffffff';
/** Pontos da mira: distância entre eles e velocidade com que correm pela trajetória. */
const DOT_GAP = 9;
const HALF = COMBAT.spearLength / 2;

/** Desenha a lança na mão, no ar e no chão. */
export class SpearView {
  /** Inclinação de descanso, suavizada; o giro dos mortais é somado por cima. */
  private rest = -2;
  private time = 0;
  private flow = 0;

  update(dt: number, player: Player, combat: Combat) {
    this.time += dt;
    this.flow = combat.aiming ? this.flow + (14 + combat.power * 40) * dt : 0;
    const f = player.facing;
    let target = -Math.PI / 2 - 0.42 * f;
    if (!player.grounded) target = -Math.PI / 2 + 0.9 * f;
    else if (Math.abs(player.vx) > 20) target = -Math.PI / 2 + 1.35 * f;
    if (combat.guarding) target = -Math.PI / 2 + 0.12 * f;
    const delta = Math.atan2(Math.sin(target - this.rest), Math.cos(target - this.rest));
    this.rest += delta * (1 - Math.exp(-(combat.guarding ? 60 : 18) * dt));
  }

  draw(plot: Plot, groundY: number, player: Player, penguin: Penguin, combat: Combat) {
    const { spear } = combat;
    // O que passa do chão some dentro dele: cabo na mão ou ponta enterrada.
    const above: Plot = (x, y, color) => {
      if (y < groundY) plot(x, y, color);
    };
    if (combat.armed) {
      this.drawHeld(above, groundY, player, penguin, combat);
      return;
    }
    if (spear.state === 'flying') this.drawStreak(plot, groundY, combat);
    drawSpear(above, spear.x, groundY + spear.y, spear.angle, combat.canPick ? mix(SKY, WHITE, 0.6 + Math.sin(this.time * 4) * 0.2) : undefined);
  }

  private drawHeld(plot: Plot, groundY: number, player: Player, penguin: Penguin, combat: Combat) {
    const hand = handOf(player);
    if (combat.aiming) {
      const { aim, power } = combat;
      const shake = power === 1 && Math.sin(this.time * 70) > 0 ? 1 : 0;
      const back = 7 - power * 6;
      this.drawDots(plot, groundY, player, combat);
      drawSpear(plot, hand.x + Math.cos(aim) * back, groundY + hand.y - 2 + shake + Math.sin(aim) * back, aim);
    } else if (combat.stabbing) {
      const a = combat.stabAngle;
      const d = 4 + combat.stabReach;
      if (combat.stabAge < COMBAT.stabHitTo) {
        // Risco do golpe, ao longo da haste.
        for (let i = 8; i < HALF + d + 5; i++) {
          for (const side of [-2, 2]) {
            if ((i + side) % 3 === 0) continue;
            const x = hand.x + Math.cos(a) * i - Math.sin(a) * side;
            const y = hand.y + Math.sin(a) * i + Math.cos(a) * side;
            plot(Math.round(x), groundY + Math.round(y), '#dfe2ea');
          }
        }
      }
      drawSpear(plot, hand.x + Math.cos(a) * d, groundY + hand.y + Math.sin(a) * d, a);
    } else {
      const { x, y, angle } = penguin.grip(player, combat.guarding ? 9 : -2);
      drawSpear(plot, x, groundY + y, this.rest + angle);
    }
  }

  /** Os pontos correm para a frente e a linha cresce com a força; as pontas somem aos poucos. */
  private drawDots(plot: Plot, groundY: number, player: Player, combat: Combat) {
    const length = 36 + combat.power * 130;
    for (const p of combat.preview(player, this.flow % DOT_GAP, DOT_GAP, length)) {
      const fade = Math.min(1, p.along / 14, (length - p.along) / 30);
      if (fade > 0.05) plot(Math.round(p.x), groundY + Math.round(p.y), mix(SKY, WHITE, fade));
    }
  }

  private drawStreak(plot: Plot, groundY: number, combat: Combat) {
    const s = combat.spear;
    const length = 15 + s.power * 20;
    for (let i = 0; i < length; i++) {
      if (i > length / 2 && i % 2) continue;
      const d = HALF + 1 + i;
      const x = Math.round(s.x - Math.cos(s.angle) * d);
      const y = Math.round(groundY + s.y - Math.sin(s.angle) * d);
      if (y < groundY) plot(x, y, i < length / 2 ? '#dfe2ea' : '#c6cad3');
    }
  }
}

/** Meia largura da lança a `t` pixels da ponta: lâmina em folha, amarração e haste. */
function profile(t: number): number {
  if (t < 0 || t > COMBAT.spearLength) return 0;
  if (t < 3) return 1;
  if (t < 7) return 2;
  if (t < 10) return 1;
  return 1;
}

/** `outline` é a cor de um contorno de um pixel; sem ela, não há contorno. */
export function drawSpear(plot: Plot, cx: number, cy: number, angle: number, outline?: string) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  // O eixo passa sempre entre dois pixels: reta, a lança mantém os dois lados e a lâmina.
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const reach = HALF + 3;
  const filled = new Set<number>();
  const key = (x: number, y: number) => (y + 64) * 128 + x + 64;
  for (let y = -reach; y <= reach; y++) {
    for (let x = -reach; x <= reach; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const t = HALF - (px * dx + py * dy);
      const side = py * dx - px * dy;
      const across = Math.abs(side);
      if (across >= profile(t)) continue;
      filled.add(key(x, y));
      // A luz vem de cima.
      const shade = (dx >= 0 ? side : -side) < 0 ? 0 : 1;
      const part = t < 8 ? COLORS.steel : t < 10 ? COLORS.binding : COLORS.shaft;
      plot(ox + x, oy + y, part[shade]);
    }
  }
  if (!outline) return;
  for (let y = -reach - 1; y <= reach + 1; y++) {
    for (let x = -reach - 1; x <= reach + 1; x++) {
      if (filled.has(key(x, y))) continue;
      const touches = filled.has(key(x + 1, y)) || filled.has(key(x - 1, y))
        || filled.has(key(x, y + 1)) || filled.has(key(x, y - 1));
      if (touches) plot(ox + x, oy + y, outline);
    }
  }
}

/** Mistura duas cores #rrggbb. */
function mix(a: string, b: string, amount: number): string {
  const channel = (at: number) => {
    const from = parseInt(a.slice(at, at + 2), 16);
    const to = parseInt(b.slice(at, at + 2), 16);
    return Math.round(from + (to - from) * amount).toString(16).padStart(2, '0');
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}
