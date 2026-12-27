/** Física do jogador. Unidades em pixels do jogo; y cresce para baixo, chão em y = 0. */

export const TUNING = {
  runSpeed: 125,
  groundAccel: 850,
  groundBrake: 1100,
  airAccel: 560,
  airBrake: 220,
  jumpHeight: 46,
  timeToApex: 0.34,
  /** A queda é mais rápida que a subida, para o pulo não parecer flutuante. */
  fallGravity: 1.4,
  /** Soltar o botão cedo corta a subida: toque curto, pulo baixo. */
  cutGravity: 2.6,
  maxFall: 380,
  /** Ainda pula logo depois de sair do chão. */
  coyote: 0.08,
  /** Um toque pouco antes de pousar vale como pulo. */
  buffer: 0.12,
  halfWidth: 8,
};

const GRAVITY = (2 * TUNING.jumpHeight) / TUNING.timeToApex ** 2;
const JUMP_SPEED = (2 * TUNING.jumpHeight) / TUNING.timeToApex;

export interface Controls {
  /** -1 (esquerda) a 1 (direita), analógico. */
  axis: number;
  jumpHeld: boolean;
  /** Verdadeiro só no passo em que o pulo foi apertado. */
  jumpPressed: boolean;
}

export type PlayerEvent = 'jump' | 'land' | 'turn';

export class Player {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  grounded = true;
  /** Velocidade de queda no último pouso. */
  impact = 0;
  private coyote = 0;
  private buffer = 0;

  /** Avança um passo fixo dentro de [minX, maxX] e devolve o que aconteceu. */
  step(dt: number, input: Controls, minX: number, maxX: number): PlayerEvent[] {
    const t = TUNING;
    const events: PlayerEvent[] = [];

    const target = input.axis * t.runSpeed;
    const speedingUp = target !== 0 && Math.sign(target) === Math.sign(this.vx || target)
      && Math.abs(target) > Math.abs(this.vx);
    const braking = this.grounded ? t.groundBrake : target === 0 ? t.airBrake : t.airAccel;
    const rate = speedingUp ? (this.grounded ? t.groundAccel : t.airAccel) : braking;
    this.vx = approach(this.vx, target, rate * dt);

    if (input.axis !== 0 && Math.sign(input.axis) !== this.facing) {
      this.facing = input.axis > 0 ? 1 : -1;
      if (this.grounded) events.push('turn');
    }

    this.coyote = this.grounded ? t.coyote : this.coyote - dt;
    this.buffer = input.jumpPressed ? t.buffer : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) {
      this.vy = -JUMP_SPEED;
      this.grounded = false;
      this.buffer = this.coyote = 0;
      events.push('jump');
    }

    if (!this.grounded) {
      const g = GRAVITY * (this.vy >= 0 ? t.fallGravity : input.jumpHeld ? 1 : t.cutGravity);
      const before = this.vy;
      this.vy = Math.min(this.vy + g * dt, t.maxFall);
      this.y += ((before + this.vy) / 2) * dt;
      if (this.y >= 0 && this.vy > 0) {
        this.impact = this.vy;
        this.y = this.vy = 0;
        this.grounded = true;
        events.push('land');
      }
    }

    this.x += this.vx * dt;
    const lo = minX + t.halfWidth;
    const hi = Math.max(lo, maxX - t.halfWidth);
    if (this.x < lo || this.x > hi) {
      this.x = Math.min(hi, Math.max(lo, this.x));
      this.vx = 0;
    }
    return events;
  }
}

export function approach(value: number, target: number, delta: number): number {
  return value < target ? Math.min(value + delta, target) : Math.max(value - delta, target);
}
