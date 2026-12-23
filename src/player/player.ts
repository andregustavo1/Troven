import { SEA } from '../world/blocks';
import { Attack } from './attack';
import { collides, moveBody, type Body, type SolidAt } from './physics';

const RUN_SPEED = 9;
const SWIM_SPEED = 5;
/** Atacar freia o passo, como no Veloren. */
const ATTACK_SPEED = 0.7;
const GRAVITY = 28;
/** Alcança cerca de 2,3 blocos de altura. */
const JUMP_SPEED = 11.4;
const TERMINAL_SPEED = 45;

const KNOCKBACK = 6;
/** Fora de combate por este tempo, guarda a arma. */
const READY_TIME = 2;
/** Sem levar golpes por este tempo, a vida volta aos poucos. */
const REGEN_DELAY = 6;
const REGEN_RATE = 4;

export interface Controls {
  moveX: number;
  moveY: number;
  jump: boolean;
  attack: boolean;
  attackQueued: boolean;
}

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
  readonly maxHp = 100;
  hp = this.maxHp;
  readonly attack = new Attack();
  /** Tempo desde que morreu e desde o último golpe levado, em segundos. */
  deadTime = 0;
  sinceHurt = Infinity;
  /** Tempo desde que atacou, apanhou ou foi perseguido. */
  sinceCombat = Infinity;

  get ready() {
    return this.sinceCombat < READY_TIME;
  }

  get dead() {
    return this.hp <= 0;
  }

  hurt(damage: number, from: { x: number; z: number }) {
    if (this.dead) return;
    this.hp = Math.max(0, this.hp - damage);
    this.sinceHurt = this.sinceCombat = 0;
    const away = Math.atan2(this.x - from.x, this.z - from.z);
    this.vx += Math.sin(away) * KNOCKBACK;
    this.vz += Math.cos(away) * KNOCKBACK;
  }

  revive() {
    this.hp = this.maxHp;
    this.deadTime = 0;
    this.sinceHurt = Infinity;
  }

  /**
   * `yaw` é o ângulo da câmera: "para frente" é para longe dela. Atacando, o
   * personagem se vira para `target`, se houver.
   */
  step(controls: Controls, yaw: number, solid: SolidAt, dt: number, target?: { x: number; z: number }) {
    const input = this.dead ? { moveX: 0, moveY: 0, jump: false, attack: false, attackQueued: false } : controls;
    this.sinceHurt += dt;
    this.sinceCombat = this.attack.active ? 0 : this.sinceCombat + dt;
    if (this.dead) {
      this.deadTime += dt;
      this.attack.cancel();
      controls.attackQueued = false;
    } else if (this.sinceHurt > REGEN_DELAY) {
      this.hp = Math.min(this.maxHp, this.hp + REGEN_RATE * dt);
    }
    this.swimming = this.y + 0.9 < SEA;
    if (this.swimming) {
      this.attack.cancel();
      input.attackQueued = false;
    } else if (this.attack.step(input.attack || input.attackQueued, dt)) {
      input.attackQueued = false;
    }
    const speed = this.swimming ? SWIM_SPEED : RUN_SPEED * (this.attack.active ? ATTACK_SPEED : 1);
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

    // Atacando, olha para o alvo ou para onde a câmera aponta; senão, para onde anda.
    const aim = target ? Math.atan2(target.x - this.x, target.z - this.z) : yaw + Math.PI;
    if (this.attack.active) this.turnTo(aim, 24, dt);
    else if (input.moveX || input.moveY) this.turnTo(Math.atan2(targetX, targetZ), 14, dt);
    moveBody(this, solid, dt);
  }

  private turnTo(angle: number, speed: number, dt: number) {
    const turn = angle - this.facing;
    this.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * speed));
  }

  /** Sobe até sair do terreno, caso tenha nascido dentro dele. */
  unstuck(solid: SolidAt) {
    while (collides(solid, this.x, this.y, this.z)) this.y = Math.floor(this.y) + 1;
  }
}
