import type { GOBLINS } from '../figure/goblins';
import { Attack } from '../player/attack';
import { moveBody, type Body, type SolidAt } from '../player/physics';
import type { Player } from '../player/player';
import { SEA } from '../world/blocks';

export type GoblinKind = keyof typeof GOBLINS;

interface Stats {
  hp: number;
  damage: number;
  speed: number;
  reach: number;
  /** Velocidade do golpe; menor dá mais tempo para desviar. */
  tempo: number;
  scale: number;
  /** Chance relativa de aparecer. */
  weight: number;
}

export const STATS: Record<GoblinKind, Stats> = {
  classic: { hp: 20, damage: 5, speed: 5, reach: 2.4, tempo: 0.4, scale: 0.72, weight: 5 },
  scout: { hp: 15, damage: 4, speed: 6.5, reach: 2.2, tempo: 0.5, scale: 0.72, weight: 3 },
  brute: { hp: 30, damage: 8, speed: 4.2, reach: 2.9, tempo: 0.32, scale: 0.95, weight: 2 },
};

const SIGHT = 14;
const GIVE_UP = 26;
const WANDER_SPEED = 1.8;
const COOLDOWN = 0.9;
const GRAVITY = 28;
const JUMP_SPEED = 11.4;
const KNOCKBACK = 7;
const STAGGER = 0.25;
/** Segundos caído antes de sumir. */
const CORPSE_TIME = 1.4;

/** Um goblin: vaga à toa, persegue quem chega perto e ataca. */
export class Goblin implements Body {
  vx = 0;
  vy = 0;
  vz = 0;
  onGround = false;
  swimming = false;
  facing: number;
  hp: number;
  /** Tempo desde que morreu e desde o último golpe levado, em segundos. */
  deadTime = 0;
  sinceHurt = Infinity;
  chasing = false;
  /** Está sempre de arma na mão. */
  readonly ready = true;
  readonly stats: Stats;
  readonly attack: Attack;
  /** Posição no passo anterior, para interpolar o desenho. */
  readonly previous: { x: number; y: number; z: number };
  private cooldown = 0;
  private wanderTime = 0;
  private wandering = false;
  private heading: number;

  constructor(
    readonly kind: GoblinKind,
    public x: number,
    public y: number,
    public z: number,
    private readonly random: () => number = Math.random,
  ) {
    this.stats = STATS[kind];
    this.hp = this.stats.hp;
    this.attack = new Attack(this.stats.tempo, 0);
    this.previous = { x, y, z };
    this.facing = this.heading = random() * Math.PI * 2;
  }

  get dead() {
    return this.hp <= 0;
  }

  get gone() {
    return this.deadTime > CORPSE_TIME;
  }

  hurt(damage: number, from: { x: number; z: number }) {
    if (this.dead) return;
    this.hp = Math.max(0, this.hp - damage);
    this.sinceHurt = 0;
    this.chasing = true;
    const away = Math.atan2(this.x - from.x, this.z - from.z);
    this.vx = Math.sin(away) * KNOCKBACK;
    this.vz = Math.cos(away) * KNOCKBACK;
    if (this.dead) this.attack.cancel();
  }

  step(player: Player, solid: SolidAt, dt: number) {
    Object.assign(this.previous, { x: this.x, y: this.y, z: this.z });
    this.sinceHurt += dt;
    this.cooldown -= dt;
    if (this.dead) this.deadTime += dt;
    this.swimming = this.y + 0.9 < SEA;

    const speed = this.dead ? 0 : this.decide(player, dt);
    const staggered = this.dead || this.sinceHurt < STAGGER;
    const grip = 1 - Math.exp(-dt * (staggered ? 4 : 10));
    const targetX = staggered ? 0 : Math.sin(this.heading) * speed;
    const targetZ = staggered ? 0 : Math.cos(this.heading) * speed;
    this.vx += (targetX - this.vx) * grip;
    this.vz += (targetZ - this.vz) * grip;

    if (this.swimming) {
      const depth = SEA - (this.y + 0.9);
      this.vy += (Math.min(2.5, depth * 3) - this.vy) * (1 - Math.exp(-dt * 6));
    } else {
      this.vy -= GRAVITY * dt;
    }

    const { vx, vz, onGround } = this;
    moveBody(this, solid, dt);
    const blocked = (vx !== 0 && this.vx === 0) || (vz !== 0 && this.vz === 0);
    if (blocked && speed > 0) {
      // Pula obstáculos perseguindo ou saindo da água; passeando, muda de rumo.
      if (this.swimming || (onGround && this.chasing)) this.vy = JUMP_SPEED;
      else if (!this.chasing) this.wanderTime = 0;
    }
  }

  /** Escolhe rumo e ataque; devolve a velocidade desejada. */
  private decide(player: Player, dt: number) {
    const dx = player.x - this.x;
    const dz = player.z - this.z;
    const distance = Math.hypot(dx, dz);
    if (player.dead || distance > GIVE_UP) this.chasing = false;
    else if (distance < SIGHT) this.chasing = true;

    const { reach } = this.stats;
    if (this.swimming) {
      this.attack.cancel();
    } else {
      const { active } = this.attack;
      const close = distance < reach * 0.9 && Math.abs(player.y - this.y) < 2;
      this.attack.step(!active && this.chasing && close && this.cooldown <= 0, dt);
      if (active && !this.attack.active) this.cooldown = COOLDOWN;
    }

    if (this.chasing) {
      this.heading = Math.atan2(dx, dz);
      // Depois de armar o golpe não gira mais: dá para sair da frente.
      if (!this.attack.active || this.attack.stage === 'buildup') this.turn(10, dt);
      return this.attack.active || distance < reach * 0.7 ? 0 : this.stats.speed;
    }

    this.wanderTime -= dt;
    if (this.wanderTime <= 0) {
      this.wandering = !this.wandering;
      this.wanderTime = 1.5 + this.random() * 3;
      this.heading = this.random() * Math.PI * 2;
    }
    if (!this.wandering) return 0;
    this.turn(5, dt);
    return WANDER_SPEED;
  }

  private turn(speed: number, dt: number) {
    const turn = this.heading - this.facing;
    this.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * speed));
  }
}
