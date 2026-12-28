/** Física do jogador. Unidades em pixels do jogo; y cresce para baixo, chão em y = 0. */

export const TUNING = {
  runSpeed: 112.5,
  /** No ar ele é ligeiramente mais rápido que no chão. */
  airSpeed: 130.5,
  /** Fração da velocidade enquanto carrega o arremesso. */
  aimSlow: 0.5,
  groundAccel: 850,
  groundBrake: 1100,
  airAccel: 560,
  airBrake: 220,
  gravity: 800,
  /** A queda é mais rápida que a subida, para o pulo não parecer flutuante. */
  fallGravity: 1.4,
  maxFall: 380,
  /** Altura do toque simples e do pulo carregado. */
  jumpHeight: 32,
  highJumpHeight: 56,
  /** Tempo segurando o botão, em segundos, para carregar o pulo alto. */
  chargeTime: 0.35,
  /** Um toque completo pouco antes de pousar vale como pulo simples. */
  buffer: 0.12,
  halfWidth: 8,
  height: 22,
};

/** Corpo sólido de um personagem. */
export interface Box { x0: number; x1: number; y0: number; y1: number }

export interface Controls {
  /** -1 esquerda, 0 parado, 1 direita. */
  axis: number;
  jumpHeld: boolean;
  /** Verdadeiro só no passo em que o botão foi solto; é o que dispara o pulo. */
  jumpReleased: boolean;
  /** No ar, mantém o embalo em vez de obedecer ao direcional. */
  coast?: boolean;
  /** Carregando o arremesso: anda mais devagar. */
  slow?: boolean;
}

export type PlayerEvent = 'jump' | 'highJump' | 'charged' | 'land' | 'turn';

export class Player {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  grounded = true;
  /** Velocidade de queda no último pouso. */
  impact = 0;
  /** Há quanto tempo ele está agachado, preparando o pulo; 0 se não está. */
  charge = 0;
  /** Tempo restante sem controle depois de levar um golpe. */
  stun = 0;
  /** Só tem 1 de vida: qualquer golpe não aparado derruba. */
  dead = false;
  private buffer = 0;

  get charged() {
    return this.charge >= TUNING.chargeTime;
  }

  /** Recomeça de pé em `x`. */
  revive(x: number) {
    Object.assign(this, { x, y: 0, vx: 0, vy: 0, facing: 1, grounded: true, stun: 0, dead: false, charge: 0 });
    this.buffer = 0;
  }

  /**
   * Não deixa atravessar um inimigo: pelos lados ele barra; por cima, o pinguim escorrega
   * para o lado mais próximo.
   */
  collide(body: Box): 'side' | 'top' | null {
    const half = TUNING.halfWidth;
    if (this.x + half <= body.x0 || this.x - half >= body.x1) return null;
    if (this.y <= body.y0 || this.y - TUNING.height >= body.y1) return null;
    const middle = (body.x0 + body.x1) / 2;
    const side = this.x === middle ? -this.facing : Math.sign(this.x - middle);
    if (this.vy > 0 && this.y - body.y0 < 8) {
      this.y = body.y0;
      this.vy = -120;
      this.vx = side * 95;
      return 'top';
    }
    this.x = side > 0 ? body.x1 + half : body.x0 - half;
    if (this.vx * side < 0) this.vx = 0;
    return 'side';
  }

  /** Levou um golpe: é jogado para trás e perde o controle por um instante. */
  knock(vx: number, vy: number, stun: number) {
    this.vx = vx;
    this.vy = vy;
    this.grounded = false;
    this.charge = this.buffer = 0;
    this.stun = stun;
  }

  /** Avança um passo fixo dentro de [minX, maxX] e devolve o que aconteceu. */
  step(dt: number, input: Controls, minX: number, maxX: number): PlayerEvent[] {
    const t = TUNING;
    const events: PlayerEvent[] = [];
    if (this.stun > 0 || this.dead) {
      this.stun -= dt;
      input = { axis: 0, jumpHeld: false, jumpReleased: false, coast: true };
    }

    const target = input.axis * (this.grounded ? t.runSpeed : t.airSpeed) * (input.slow ? t.aimSlow : 1);
    const speedingUp = target !== 0 && Math.sign(target) === Math.sign(this.vx || target)
      && Math.abs(target) > Math.abs(this.vx);
    const braking = this.grounded ? t.groundBrake : target === 0 ? t.airBrake : t.airAccel;
    const rate = speedingUp ? (this.grounded ? t.groundAccel : t.airAccel) : braking;
    // Mirar no ar não freia um pulo que já vinha embalado.
    const keep = input.slow && target !== 0 && !speedingUp && Math.sign(target) === Math.sign(this.vx);
    if (this.grounded || !(input.coast || keep)) this.vx = approach(this.vx, target, rate * dt);

    if (input.axis !== 0 && Math.sign(input.axis) !== this.facing) {
      this.facing = input.axis > 0 ? 1 : -1;
      if (this.grounded) events.push('turn');
    }

    this.buffer = input.jumpReleased ? t.buffer : this.buffer - dt;
    if (this.grounded && this.buffer > 0) {
      const high = this.charged;
      this.vy = -Math.sqrt(2 * t.gravity * (high ? t.highJumpHeight : t.jumpHeight));
      this.grounded = false;
      this.buffer = this.charge = 0;
      events.push(high ? 'highJump' : 'jump');
    } else if (this.grounded && input.jumpHeld) {
      const before = this.charged;
      this.charge += dt;
      if (this.charged && !before) events.push('charged');
    } else {
      // Perder o toque (uma ligação, por exemplo) desfaz a preparação sem pular.
      this.charge = 0;
    }

    if (!this.grounded) {
      const g = t.gravity * (this.vy >= 0 ? t.fallGravity : 1);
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

/** Duração de um pulo até voltar ao chão, em segundos. */
export function airTime(height: number): number {
  const { gravity, fallGravity } = TUNING;
  return Math.sqrt((2 * height) / gravity) + Math.sqrt((2 * height) / (gravity * fallGravity));
}

export function approach(value: number, target: number, delta: number): number {
  return value < target ? Math.min(value + delta, target) : Math.max(value - delta, target);
}
