import { collides, type SolidAt } from '../player/physics';
import type { Player } from '../player/player';
import { SEA } from '../world/blocks';
import { Goblin, STATS, type GoblinKind } from './goblin';
import { inReach } from './reach';

export const MAX_GOBLINS = 14;
/** Distâncias do jogador em que aparecem; perto demais, surgiriam na cara dele. */
const SPAWN_MIN = 45;
const SPAWN_MAX = 110;
/** Ao entrar no jogo ninguém vê o surgimento, então podem começar mais perto. */
const START_MIN = 24;
const DESPAWN = 140;
const SPAWN_INTERVAL = 1.5;
const PLAYER_REACH = 3;
/** Até onde o ataque se vira sozinho para o goblin mais próximo. */
const AIM_RANGE = 4.5;

export interface Ground {
  height(x: number, z: number): number;
  solid: SolidAt;
  /** Falso onde o terreno ainda não carregou. */
  ready(x: number, z: number): boolean;
}

export interface CombatEvents {
  hit?(goblin: Goblin, damage: number): void;
  playerHurt?(damage: number): void;
  swing?(goblin: Goblin): void;
}

/** Os goblins em volta do jogador e as trocas de golpes. */
export class Horde {
  readonly goblins: Goblin[] = [];
  private spawnTime = 0;

  constructor(
    private readonly ground: Ground,
    private readonly events: CombatEvents = {},
    private readonly random: () => number = Math.random,
  ) {}

  /** Espalha os primeiros goblins, inclusive mais perto do jogador. */
  populate(player: Player) {
    for (let i = 0; i < MAX_GOBLINS * 4 && this.goblins.length < MAX_GOBLINS; i++) {
      this.spawn(player, START_MIN);
    }
  }

  clear() {
    this.goblins.length = 0;
  }

  /** Goblin vivo mais próximo, para onde o ataque do jogador se vira. */
  target(player: Player): Goblin | undefined {
    let best: Goblin | undefined;
    let nearest = AIM_RANGE;
    for (const goblin of this.goblins) {
      const distance = Math.hypot(goblin.x - player.x, goblin.y - player.y, goblin.z - player.z);
      if (goblin.dead || distance >= nearest) continue;
      best = goblin;
      nearest = distance;
    }
    return best;
  }

  /** Chamar a cada passo de física, depois do jogador. `damage` é o da arma dele. */
  step(player: Player, damage: number, dt: number) {
    const { goblins, ground, events } = this;
    if (player.attack.landed) {
      for (const goblin of goblins) {
        if (goblin.dead || !inReach(player, goblin, PLAYER_REACH)) continue;
        goblin.hurt(damage, player);
        events.hit?.(goblin, damage);
      }
    }

    this.separate(dt);
    for (const goblin of goblins) {
      if (!ground.ready(goblin.x, goblin.z)) continue;
      goblin.step(player, ground.solid, dt);
      if (goblin.dead) continue;
      if (goblin.chasing) player.sinceCombat = 0;
      if (!goblin.attack.landed) continue;
      events.swing?.(goblin);
      if (player.dead || !inReach(goblin, player, goblin.stats.reach)) continue;
      player.hurt(goblin.stats.damage, goblin);
      events.playerHurt?.(goblin.stats.damage);
    }

    for (let i = goblins.length - 1; i >= 0; i--) {
      const goblin = goblins[i];
      const far = Math.hypot(goblin.x - player.x, goblin.z - player.z) > DESPAWN;
      if (goblin.gone || far) goblins.splice(i, 1);
    }

    this.spawnTime += dt;
    if (this.spawnTime < SPAWN_INTERVAL) return;
    this.spawnTime = 0;
    if (goblins.length < MAX_GOBLINS) this.spawn(player, SPAWN_MIN);
  }

  private spawn(player: Player, min: number) {
    const { ground, random } = this;
    const angle = random() * Math.PI * 2;
    const distance = min + random() * (SPAWN_MAX - min);
    const x = Math.floor(player.x + Math.sin(angle) * distance) + 0.5;
    const z = Math.floor(player.z + Math.cos(angle) * distance) + 0.5;
    if (!ground.ready(x, z)) return;
    const y = ground.height(Math.floor(x), Math.floor(z));
    if (y <= SEA || collides(ground.solid, x, y, z)) return;
    this.goblins.push(new Goblin(this.pickKind(), x, y, z, random));
  }

  private pickKind(): GoblinKind {
    const kinds = Object.keys(STATS) as GoblinKind[];
    let pick = this.random() * kinds.reduce((sum, kind) => sum + STATS[kind].weight, 0);
    return kinds.find((kind) => (pick -= STATS[kind].weight) < 0) ?? kinds[0];
  }

  /** Afasta os que estão amontoados. */
  private separate(dt: number) {
    const { goblins } = this;
    for (let i = 0; i < goblins.length; i++) {
      for (let j = i + 1; j < goblins.length; j++) {
        const a = goblins[i];
        const b = goblins[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const distance = Math.hypot(dx, dz);
        if (a.dead || b.dead || distance > 1.3 || Math.abs(a.y - b.y) > 2) continue;
        const push = ((1.3 - distance) * 40 * dt) / (distance || 1);
        a.vx -= dx * push;
        a.vz -= dz * push;
        b.vx += dx * push;
        b.vz += dz * push;
      }
    }
  }
}
