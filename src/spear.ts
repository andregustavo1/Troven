import { COMBAT, handOf, type Combat } from './combat';
import type { Penguin, Plot } from './penguin';
import type { Player } from './player';

const SHAFT = '#15121d';
const GLOW = '#ffffff';
const HALF = COMBAT.spearLength / 2;

/** Desenha a lança na mão, no ar e no chão. */
export class SpearView {
  /** Inclinação de descanso, suavizada; o giro dos mortais é somado por cima. */
  private rest = -2;
  private time = 0;

  update(dt: number, player: Player, combat: Combat) {
    this.time += dt;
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
    drawSpear(above, spear.x, groundY + spear.y, spear.angle, combat.canPick);
  }

  private drawHeld(plot: Plot, groundY: number, player: Player, penguin: Penguin, combat: Combat) {
    const hand = handOf(player);
    if (combat.aiming) {
      const { aim, level } = combat;
      const shake = level === 3 && Math.sin(this.time * 70) > 0 ? 1 : 0;
      const back = 10 - level * 3;
      drawSpear(plot, hand.x + Math.cos(aim) * back, groundY + hand.y - 2 + shake + Math.sin(aim) * back, aim);
      const dots = combat.preview(player, 0.3, 8);
      for (const p of dots) plot(Math.round(p.x), groundY + Math.round(p.y), '#ffffff');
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

  private drawStreak(plot: Plot, groundY: number, combat: Combat) {
    const s = combat.spear;
    const length = 6 + s.level * 9;
    for (let i = 0; i < length; i++) {
      if (i > length / 2 && i % 2) continue;
      const d = HALF + 1 + i;
      const x = Math.round(s.x - Math.cos(s.angle) * d);
      const y = Math.round(groundY + s.y - Math.sin(s.angle) * d);
      if (y < groundY) plot(x, y, i < length / 2 ? '#dfe2ea' : '#c6cad3');
    }
  }
}

/** Haste fina com a ponta em losango; `glow` põe um contorno branco. */
export function drawSpear(plot: Plot, cx: number, cy: number, angle: number, glow = false) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const reach = HALF + 3;
  const edge: [number, number][] = [];
  for (let y = Math.floor(cy - reach); y <= cy + reach; y++) {
    for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
      const px = x + 0.5 - cx;
      const py = y + 0.5 - cy;
      const along = px * dx + py * dy;
      const across = Math.abs(px * dy - py * dx);
      const inside = Math.max(-HALF, Math.min(HALF, along));
      const fromTip = HALF - inside;
      const radius = fromTip < 7 ? 0.45 + Math.min(fromTip, 7 - fromTip) * 0.4 : 0.72;
      const beyond = Math.abs(along - inside);
      if (across <= radius && beyond < 0.5) plot(x, y, SHAFT);
      else if (glow && across <= radius + 1.05 && beyond < 1.4) edge.push([x, y]);
    }
  }
  for (const [x, y] of edge) plot(x, y, GLOW);
}
