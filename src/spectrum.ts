import { Combat, type CombatEvent, type Defense } from './combat';
import { Player, touches, type Box, type PlayerEvent, type Target } from './player';
import { SPECTRUM } from './skills';

/** Um instante do jogador, guardado para o Spectrum repetir. */
interface Frame {
  player: Player;
  combat: Combat;
  body: PlayerEvent[];
  hits: Extract<CombatEvent, { type: 'hit' }>[];
}

export interface EchoHit { target: number; kind: 'stab' | 'throw'; power: number; x: number; y: number; angle: number; id?: number }

/** Folga para o golpe repetido alcançar quem o primeiro acabou de empurrar. */
const REACH = 14;

/**
 * Espectro roxo do jogador: repete, com um pequeno atraso, tudo o que ele fez, inclusive golpes e parry.
 * Não atrai inimigos. O do cajado dura a luta toda, mas se quebra ao levar um golpe.
 */
export class Spectrum {
  left = 0;
  /** Segundos em cena. */
  age = 0;
  /** Sem prazo: fica até se quebrar. */
  endless = false;
  readonly shade = true;
  readonly player = new Player();
  readonly combat = new Combat();
  private frames: Frame[] = [];
  /** Últimos golpes que já acertaram e último parry já gasto: cada um vale uma vez. */
  private stab = 0;
  private tossed = new Set<number>();
  private guard = 0;
  private defense: { result: Defense; age: number } | null = null;

  get active() {
    return this.left > 0;
  }

  get alive() {
    return this.active;
  }

  get x() {
    return this.player.x;
  }

  get box(): Box {
    return this.player.hurtbox;
  }

  /** Começa, ou recomeça a contagem. */
  start(endless = false) {
    this.left = SPECTRUM.time;
    this.endless = endless;
    this.age = 0;
  }

  clear() {
    this.left = 0;
    this.frames = [];
    this.defense = null;
  }

  /** Guarda este passo do jogador, mesmo inativo, para já entrar repetindo o que veio antes. */
  record(player: Player, combat: Combat, body: PlayerEvent[], events: CombatEvent[], dt: number) {
    this.frames.push({
      player: Object.assign(Object.create(Player.prototype) as Player, player),
      combat: Object.assign(Object.create(Combat.prototype) as Combat, combat, { spear: { ...combat.spear } }),
      body,
      hits: events.filter((e) => e.type === 'hit'),
    });
    while (this.frames.length > Math.round(SPECTRUM.delay / dt) + 1) this.frames.shift();
  }

  /** Repete um passo contra estes alvos. Falso em `alive` quando ele acaba de sumir. */
  step(dt: number, targets: Target[]): { alive: boolean; body: PlayerEvent[]; hit: EchoHit | null } {
    this.age += dt;
    if (!this.endless) this.left -= dt;
    const frame = this.frames[0];
    if (!frame || this.left <= 0) {
      this.left = 0;
      return { alive: this.left > 0, body: [], hit: null };
    }
    Object.assign(this.player, frame.player);
    Object.assign(this.combat, frame.combat);
    if (this.combat.parries === this.guard) this.combat.parryAge = Infinity;
    if (this.defense) {
      this.defense.age += dt;
      Object.assign(this.combat, { defense: this.defense.result, defenseAge: this.defense.age });
      if (!this.combat.recovering) this.defense = null;
    }
    return { alive: true, body: frame.body, hit: this.strike(frame, targets) };
  }

  /** O parry dele também protege o jogador, com a janela atrasada. */
  defend(from: 1 | -1): Defense {
    if (!this.active) return null;
    const result = this.combat.defend(this.player.facing, from);
    if (result) {
      this.guard = this.combat.parries;
      this.defense = { result, age: 0 };
    }
    return result;
  }

  private strike({ hits }: Frame, targets: Target[]): EchoHit | null {
    const { combat, player } = this;
    let hit: EchoHit | null = combat.contact(player, targets);
    for (const { kind, power, x, y, angle, id } of hits) {
      const target = targets.findIndex((b) => touches(b, x, y, REACH));
      if (!hit && target >= 0) hit = { target, kind, power, x, y, angle, id };
    }
    if (!hit) return null;
    if (hit.kind === 'stab') {
      if (this.stab === combat.stabs) return null;
      this.stab = combat.stabs;
    } else {
      const id = hit.id ?? combat.throws;
      if (this.tossed.has(id)) return null;
      this.tossed.add(id);
    }
    return hit;
  }
}
