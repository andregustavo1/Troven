import type { Input } from '../core/input';
import { SEA } from '../world/blocks';
import { collides, moveBody, type Body, type SolidAt } from './physics';

const RUN_SPEED = 9;
const SWIM_SPEED = 5;
const GRAVITY = 28;
/** Alcança cerca de 2,3 blocos de altura. */
const JUMP_SPEED = 11.4;
const TERMINAL_SPEED = 45;

export class Player implements Body {
  x = 0;
  y = 0;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  onGround = false;
  swimming = false;
  /** Direção para onde o personagem olha, em radianos (0 = +z). */
  facing = 0;

  /** `yaw` é o ângulo da câmera: "para frente" é para longe dela. */
  step(input: Input, yaw: number, solid: SolidAt, dt: number) {
    this.swimming = this.y + 0.9 < SEA;
    const speed = this.swimming ? SWIM_SPEED : RUN_SPEED;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const targetX = (input.moveX * cos - input.moveY * sin) * speed;
    const targetZ = (-input.moveX * sin - input.moveY * cos) * speed;
    const grip = 1 - Math.exp(-dt * (this.onGround ? 14 : 5));
    this.vx += (targetX - this.vx) * grip;
    this.vz += (targetZ - this.vz) * grip;

    if (this.swimming) {
      const depth = SEA - (this.y + 0.9);
      const target = input.jump ? 4.5 : Math.min(2.5, depth * 3);
      this.vy += (target - this.vy) * (1 - Math.exp(-dt * 6));
      // Na superfície, segurar pulo dá o impulso para sair da água.
      if (input.jump && depth < 0.3) this.vy = JUMP_SPEED * 0.8;
    } else {
      if (input.jump && this.onGround) this.vy = JUMP_SPEED;
      this.vy = Math.max(-TERMINAL_SPEED, this.vy - GRAVITY * dt);
    }

    if (input.moveX || input.moveY) {
      const turn = Math.atan2(targetX, targetZ) - this.facing;
      this.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 14));
    }
    moveBody(this, solid, dt);
  }

  /** Sobe até sair do terreno, caso tenha nascido dentro dele. */
  unstuck(solid: SolidAt) {
    while (collides(solid, this.x, this.y, this.z)) this.y = Math.floor(this.y) + 1;
  }
}
