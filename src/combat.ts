import { PACE } from './pace';
import { touches, type Box, type Player } from './player';

/** Regras do combate, sem desenho. Mesmas unidades do jogador; ângulos em radianos, 0 = direita. */
export const COMBAT = {
  spearLength: 34,
  /** Espeto: tempo total, quando a lança chega na linha do golpe (dali até o fim, onde ela encosta, machuca) e quanto avança. */
  stabTime: 0.2,
  stabHitFrom: 0.03,
  stabReach: 15,
  /** Intervalo mínimo entre o início de um espeto e o do próximo. */
  stabCooldown: 0.5,
  /** Segurar menos que `throwHold` é um toque; dali até `throwFull` a força sobe sem degraus. */
  throwHold: 0.15,
  throwFull: 0.5,
  throwMinSpeed: 170,
  throwMaxSpeed: 430,
  /** Acima de 1, a maior parte da velocidade só vem perto do fim da carga. */
  throwCurve: 1.5,
  /**
   * Janela do parry: a animação inteira, 0,42 s reais em qualquer ritmo do jogo. Enquanto a lança gira, defende, e todo
   * parry é perfeito. Nos primeiros `parrySpin` ela gira solta; no resto, freia, e já dá para atacar, o que fecha a janela.
   */
  parryWindow: 0.42 * PACE,
  parrySpin: 0.2 * PACE,
  /** Espera depois de um parry que errou, contada do fim da janela. Acertar zera. */
  parryCooldown: 0.5,
  pickupRange: 20,
};

export interface CombatControls {
  /** Direção do direcional; (0, 0) se está solto. */
  aimX: number;
  aimY: number;
  attackPressed: boolean;
  attackHeld: boolean;
  attackReleased: boolean;
  parryPressed: boolean;
}

export type CombatEvent =
  | { type: 'stab' | 'pickup' | 'parry' | 'stick' | 'drop' | 'full' }
  | { type: 'throw'; power: number }
  /** `target` é a posição na lista de alvos. */
  | { type: 'hit'; kind: 'stab' | 'throw'; target: number; power: number; x: number; y: number; angle: number;
    /** Velocidade da lança na direção do golpe, na hora do acerto. */
    speed: number };

export type SpearState = 'held' | 'flying' | 'falling' | 'grounded';

/** Lança fora da mão; (x, y) é o meio dela. */
export interface Spear {
  state: SpearState;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  age: number;
  /** Força do arremesso, de 0 a 1. */
  power: number;
  /** Já bateu num alvo ou na parede: dá para pegá-la no ar, enquanto cai. */
  struck?: boolean;
}

const HELD: Spear = { state: 'held', x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, age: 0, power: 0 };
const HALF = COMBAT.spearLength / 2;
const GROUND_REST = -2;
/** Quanto a mão fica atrás do meio da lança na hora de soltá-la. */
const GRIP = 6;
/** Quanto da ponta entra no chão. */
const BURIED = 3;

export class Combat {
  spear: Spear = { ...HELD };
  /** Direção da mira livre (arremesso). */
  aim = 0;
  stabAngle = 0;
  /** Segundos desde o início do espeto; fora dele, passa de stabTime. */
  stabAge = Infinity;
  parryAge = Infinity;
  /** De mão vazia, com a lança ao alcance. */
  canPick = false;
  /** Há quantos segundos foi o último parry certeiro; dá a pose que vem depois dele. */
  defenseAge = Infinity;
  /** Última direção apontada: vale para os golpes mesmo com o direcional solto. */
  private pointed = { aimX: 0, aimY: 0 };
  private hold = -1;
  private stabQueued = 0;
  private stabLanded = false;

  get armed() {
    return this.spear.state === 'held';
  }

  get stabbing() {
    return this.armed && this.stabAge < COMBAT.stabTime;
  }

  get stabReady() {
    return this.stabAge >= COMBAT.stabCooldown;
  }

  /** Segurou o bastante para não ser um toque: está mirando o arremesso. */
  get aiming() {
    return this.hold >= COMBAT.throwHold;
  }

  /** Força acumulada do arremesso, de 0 a 1. */
  get power() {
    return clamp((this.hold - COMBAT.throwHold) / (COMBAT.throwFull - COMBAT.throwHold), 0, 1);
  }

  get parrying() {
    return this.parryAge < COMBAT.parryWindow;
  }

  /** Com a lança girando solta: no começo do parry e por um instante depois de acertar. */
  get guarding() {
    return this.parryAge < COMBAT.parrySpin || this.recovering;
  }

  /** Ainda no contragolpe do parry que acertou. */
  get recovering() {
    return this.defenseAge < 0.3;
  }

  get parryReady() {
    return this.parryAge >= COMBAT.parryWindow + COMBAT.parryCooldown;
  }

  /** Quanto a lança está à frente da mão durante o espeto. */
  get stabReach() {
    const t = this.stabAge / COMBAT.stabTime;
    if (t >= 1) return 0;
    return COMBAT.stabReach * (t < 0.3 ? t / 0.3 : 1 - ((t - 0.3) / 0.7) ** 2);
  }

  step(dt: number, input: CombatControls, player: Player, width: number, targets: Box[]): CombatEvent[] {
    const events: CombatEvent[] = [];
    this.parryAge += dt;
    this.stabAge += dt;
    this.stabQueued -= dt;
    this.defenseAge += dt;
    if (input.aimX || input.aimY) this.pointed = { aimX: input.aimX, aimY: input.aimY };
    const stunned = player.stun > 0 || player.dead;

    if (stunned) {
      this.hold = -1;
      this.stabQueued = 0;
    }
    if (input.parryPressed && this.armed && this.parryReady && !stunned) {
      this.parryAge = 0;
      this.defenseAge = Infinity;
      this.hold = -1;
      events.push({ type: 'parry' });
    }

    const { state, struck } = this.spear;
    this.canPick = (state === 'grounded' || (state === 'falling' && !!struck)) && distance(this.spear, player) < COMBAT.pickupRange;
    if (input.attackPressed && !stunned) {
      if (this.armed) this.hold = 0;
      else if (this.canPick) {
        this.spear = { ...HELD };
        this.canPick = false;
        events.push({ type: 'pickup' });
      }
    }

    if (this.hold >= 0) {
      const { aiming, power } = this;
      if (input.attackReleased) {
        this.hold = -1;
        if (aiming) this.throwSpear(player, power, events);
        else this.stabQueued = 0.15;
      } else if (input.attackHeld) {
        this.hold += dt;
        if (this.power === 1 && power < 1) events.push({ type: 'full' });
      } else {
        // Toque cancelado pelo sistema: desiste do arremesso.
        this.hold = -1;
      }
    }

    if (this.armed) {
      this.aim = aimAngle(this.pointed, player.facing);
      if (this.aiming && Math.abs(Math.cos(this.aim)) > 0.2) player.facing = Math.cos(this.aim) > 0 ? 1 : -1;
      // Atacar interrompe o giro, e a defesa acaba com ele.
      if (this.aiming) this.endParry();
      if (this.stabQueued > 0 && this.stabReady && this.parryAge >= COMBAT.parrySpin) {
        this.endParry();
        this.stabQueued = 0;
        this.stabAge = 0;
        this.stabLanded = false;
        this.stabAngle = stabDirection(this.pointed, player.facing, player.grounded);
        if (Math.abs(Math.cos(this.stabAngle)) > 0.2) player.facing = Math.cos(this.stabAngle) > 0 ? 1 : -1;
        events.push({ type: 'stab' });
      }
      this.checkStab(player, targets, events);
    } else {
      this.moveSpear(dt, width, targets, events);
    }
    return events;
  }

  private endParry() {
    if (this.parrying) this.parryAge = COMBAT.parryWindow;
  }

  /** Um ataque chegou agora, vindo do lado `from`: o parry pegou? Acertar libera outro parry na hora. */
  defend(facing: 1 | -1, from: 1 | -1): boolean {
    // De costas para o ataque, o parry não protege.
    if (!this.parrying || facing !== from) return false;
    this.parryAge = Infinity;
    this.defenseAge = 0;
    return true;
  }

  /** Trajetória de um arremesso solto agora: pontos a cada `every` pixels, a partir de `start`, até `length`. */
  preview(player: Player, start: number, every: number, length: number): { x: number; y: number; along: number }[] {
    const ghost = launch(player, this.aim, this.power);
    const dt = 1 / 240;
    const points = [];
    let next = start;
    for (let along = 0; along < length;) {
      fly(ghost, dt);
      along += Math.hypot(ghost.vx, ghost.vy) * dt;
      const tip = tipOf(ghost);
      if (tip.y > 0) break;
      if (along >= next) {
        points.push({ ...tip, along: next });
        next += every;
      }
    }
    return points;
  }

  /** Derrubado: a lança escapa da mão. */
  disarm(player: Player) {
    this.hold = -1;
    if (!this.armed) return;
    const hand = handOf(player);
    this.spear = {
      state: 'falling', x: hand.x, y: hand.y, vx: player.facing * 45, vy: -150, angle: -1, spin: 10 * player.facing, age: 0, power: 0,
    };
  }

  /** Volta ao começo da luta, com a lança na mão. */
  reset() {
    this.spear = { ...HELD };
    this.canPick = false;
    this.pointed = { aimX: 0, aimY: 0 };
    this.hold = -1;
    this.stabAge = this.parryAge = this.defenseAge = Infinity;
    this.stabQueued = 0;
  }

  /** Mantém a lança alcançável quando a tela muda de tamanho. */
  resize(ratio: number, width: number) {
    this.spear.x = clamp(this.spear.x * ratio, HALF, width - HALF);
  }

  private throwSpear(player: Player, power: number, events: CombatEvent[]) {
    this.spear = launch(player, this.aim, power);
    events.push({ type: 'throw', power });
  }

  private checkStab(player: Player, targets: Box[], events: CombatEvent[]) {
    if (this.stabLanded) return;
    const hit = this.stabContact(player, targets);
    if (!hit) return;
    this.stabLanded = true;
    events.push({ type: 'hit', ...hit });
  }

  /** O alcance é a própria lança: da mão à ponta, na grossura dela, enquanto o espeto está no ar, na ida e na volta. */
  private stabContact(player: Player, targets: Box[]) {
    if (this.stabAge < COMBAT.stabHitFrom || this.stabAge >= COMBAT.stabTime) return null;
    const hand = handOf(player);
    const reach = HALF + 4 + this.stabReach;
    const from = { x: hand.x + Math.cos(this.stabAngle) * 4, y: hand.y + Math.sin(this.stabAngle) * 4 };
    const hit = contact(from, this.stabAngle, reach - 4, targets);
    return hit && { kind: 'stab' as const, ...hit, power: 0, angle: this.stabAngle, speed: along(player, this.stabAngle) };
  }

  private moveSpear(dt: number, width: number, targets: Box[], events: CombatEvent[]) {
    const s = this.spear;
    if (s.state === 'flying') {
      fly(s, dt);
      const tip = tipOf(s);
      // Da ponta até onde a mão a segurava: de perto, ela não passa por dentro do alvo.
      const hit = contact(tip, s.angle, -HALF - GRIP, targets);
      if (hit) {
        events.push({ type: 'hit', kind: 'throw', ...hit, power: s.power, angle: s.angle, speed: Math.hypot(s.vx, s.vy) });
        drop(s);
      } else if (tip.x < 0 || tip.x > width) {
        drop(s);
      } else if (tip.y >= BURIED && s.vy > 0) {
        // Recua pela própria haste até só a ponta ficar enterrada.
        const back = (tip.y - BURIED) / Math.max(0.1, Math.sin(s.angle));
        s.x -= Math.cos(s.angle) * back;
        s.y -= Math.sin(s.angle) * back;
        s.state = 'grounded';
        events.push({ type: 'stick' });
      }
    } else if (s.state === 'falling') {
      s.vy += 700 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.spin * dt;
      if (s.y >= GROUND_REST && s.vy > 0) {
        s.y = GROUND_REST;
        if (s.vy > 90) {
          s.vy *= -0.35;
          s.vx *= 0.5;
          s.spin *= 0.6;
        } else {
          s.angle = Math.cos(s.angle) >= 0 ? 0 : Math.PI;
          s.state = 'grounded';
          events.push({ type: 'drop' });
        }
      }
    }
    if (s.state !== 'flying') s.x = clamp(s.x, HALF, width - HALF);
  }

}

/** Primeiro ponto da lança que encosta num alvo, andando `length` pixels a partir de `from` (negativo, para trás). */
function contact(from: { x: number; y: number }, angle: number, length: number, targets: Box[]) {
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const steps = Math.ceil(Math.abs(length));
  for (let i = 0; i <= steps; i++) {
    const d = (length * i) / steps;
    // O meio da haste e os dois lados dela.
    for (const side of [0, -1, 1]) {
      const x = from.x + dx * d - dy * side;
      const y = from.y + dy * d + dx * side;
      const target = targets.findIndex((b) => touches(b, x, y));
      if (target >= 0) return { target, x, y };
    }
  }
  return null;
}

/** Bateu em algo: quica para trás e cai rodando. */
function drop(s: Spear) {
  s.state = 'falling';
  s.struck = true;
  s.spin = s.vx > 0 ? -11 : 11;
  s.vx *= -0.16;
  s.vy = -110;
}

/** Do pinguim ao ponto mais próximo da lança. */
function distance(s: Spear, player: Player) {
  const dx = Math.cos(s.angle);
  const dy = Math.sin(s.angle);
  const px = player.x - s.x;
  const py = player.y - 6 - s.y;
  const along = clamp(px * dx + py * dy, -HALF, HALF);
  return Math.hypot(px - dx * along, py - dy * along);
}

/** Altura da mão, de onde saem os golpes. */
export function handOf(player: Player) {
  return { x: player.x, y: player.y - (player.ducking ? 7 : 11) };
}

type Aim = Pick<CombatControls, 'aimX' | 'aimY'>;

/** Mira livre, em 360 graus; sem direção nenhuma, para onde ele olha. */
export function aimAngle(input: Aim, facing: number): number {
  if (!input.aimX && !input.aimY) return facing > 0 ? 0 : Math.PI;
  return Math.atan2(input.aimY, input.aimX);
}

/** Direção do espeto, em 16 direções. No chão não há por que espetar para baixo: vai para a frente. */
export function stabDirection(input: Aim, facing: number, grounded: boolean): number {
  const slice = Math.PI / 8;
  const snapped = Math.round(aimAngle(input, facing) / slice) * slice;
  if (!grounded || Math.sin(snapped) < 0.1) return snapped;
  const x = Math.cos(snapped);
  return (Math.abs(x) > 0.1 ? x : facing) > 0 ? 0 : Math.PI;
}

/** Embalo do corpo na direção `angle`; para trás não conta. */
const along = (player: Player, angle: number) => Math.max(0, player.vx * Math.cos(angle) + player.vy * Math.sin(angle));

/** A lança sai com a força da carga mais o embalo de quem arremessa. */
export function launch(player: Player, angle: number, power: number): Spear {
  const hand = handOf(player);
  const speed = COMBAT.throwMinSpeed + (COMBAT.throwMaxSpeed - COMBAT.throwMinSpeed) * power ** COMBAT.throwCurve + along(player, angle);
  return {
    state: 'flying',
    x: hand.x + Math.cos(angle) * GRIP,
    y: hand.y + Math.sin(angle) * GRIP,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    angle,
    spin: 0,
    age: 0,
    power,
  };
}

/** Quanto mais força, mais tempo voa reto antes de cair; o peso extra no fim limita o alcance. */
export function fly(s: Spear, dt: number) {
  s.age += dt;
  s.vy += (s.age < 0.12 * s.power ? 0 : s.age < 0.35 ? 380 : 900) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.angle = Math.atan2(s.vy, s.vx);
}

export function tipOf(s: Spear) {
  return { x: s.x + Math.cos(s.angle) * HALF, y: s.y + Math.sin(s.angle) * HALF };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
