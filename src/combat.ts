import { PACE } from './pace';
import { TUNING, touches, type Player, type Target } from './player';

/** Regras do combate, sem desenho. Mesmas unidades do jogador; ângulos em radianos, 0 = direita. */
export const COMBAT = {
  spearLength: 34,
  /** Espeto: tempo total, trecho em que machuca e quanto a lança avança. */
  stabTime: 0.2,
  stabHitFrom: 0.03,
  stabHitTo: 0.13,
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
  /** Janela do parry e, dentro dela, o começo que conta como perfeito: 0,2 e 0,1 s reais, em qualquer ritmo do jogo. */
  parryWindow: 0.2 * PACE,
  perfectWindow: 0.1 * PACE,
  /** Espera depois de um parry que errou, contada do fim da janela. Acertar zera. */
  parryCooldown: 0.5,
  pickupRange: 20,
  /** Lealdade: arremessos que voltam sozinhos, quantos se acumulam e a espera, contada de quando a lança bate no alvo ou no chão. */
  loyaltyMax: 3,
  recallDelay: 0.75,
  recallSpeed: 520,
  reflectSpeed: 420,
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

/** `stray`: aconteceu com a outra lança, a que não é a da vez. Num `pickup`, ela passou a ser. */
export type CombatEvent = { stray?: boolean } & (
  | { type: 'stab' | 'pickup' | 'parry' | 'stick' | 'drop' | 'full' | 'recall' | 'catch' }
  | { type: 'throw'; power: number }
  /** Teleportou até a lança; (x, y) é de onde saiu. */
  | { type: 'blink'; x: number; y: number }
  /** `target` é a posição na lista de alvos. */
  | { type: 'hit'; kind: 'stab' | 'throw'; target: number; power: number; x: number; y: number; angle: number; id?: number }
  /** A própria lança, devolvida por um parry perfeito, acertou quem a jogou. */
  | { type: 'backfire'; x: number; y: number; angle: number });

export type SpearState = 'held' | 'flying' | 'falling' | 'grounded' | 'returning';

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
  /** Vai voltar sozinha para a mão. */
  loyal?: boolean;
  /** Há quanto tempo a leal já bateu em algo. */
  rested?: number;
  /** Qual arremesso é este, desde o começo. */
  id?: number;
  /** Devolvida por um parry perfeito: agora ameaça quem a jogou. */
  reflected?: boolean;
}

export type Defense = 'perfect' | 'block' | null;

const HELD: Spear = { state: 'held', x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, age: 0, power: 0 };
const HALF = COMBAT.spearLength / 2;
const GROUND_REST = -2;
/** Quanto da ponta entra no chão. */
const BURIED = 3;

export class Combat {
  /** A lança da vez: a da mão ou, arremessada, a última que esteve nela. */
  spear: Spear = { ...HELD };
  /** A do outro cajado: nas costas enquanto `held`, ou também solta por aí. */
  other: Spear = { ...HELD };
  /** Qual das duas está no chão, ao alcance da mão. */
  reach: 'spear' | 'other' | null = null;
  /** Acúmulos de lealdade: quantos dos próximos arremessos voltam. */
  loyalty = 0;
  /** Pode se teleportar até a lança, uma vez. */
  blink = false;
  /** Passivas do cajado na mão, sem limite: o teleporte até a lança e o arremesso que volta. `otherBlink`: o teleporte é do outro. */
  gift = { blink: false, loyal: false, otherBlink: false };
  /** Quantos golpes de cada tipo já deu: identificam cada um. */
  stabs = 0;
  throws = 0;
  parries = 0;
  /** Direção da mira livre (arremesso). */
  aim = 0;
  stabAngle = 0;
  /** Segundos desde o início do espeto; fora dele, passa de stabTime. */
  stabAge = Infinity;
  parryAge = Infinity;
  /** De mão vazia, com uma lança ao alcance. */
  canPick = false;
  /** Último parry certeiro e há quantos segundos; dá a pose que vem depois dele. */
  defense: Defense = null;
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

  /** Em pose de defesa: durante a janela e por um instante depois de acertar. */
  get guarding() {
    return this.parrying || this.recovering;
  }

  /** Ainda na pose do parry que acertou: o contragolpe do perfeito dura mais. */
  get recovering() {
    return this.defenseAge < (this.defense === 'perfect' ? 0.3 : 0.16);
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

  step(dt: number, input: CombatControls, player: Player, width: number, targets: Target[]): CombatEvent[] {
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
      this.parries++;
      this.defenseAge = Infinity;
      this.hold = -1;
      events.push({ type: 'parry' });
    }

    const near = (s: Spear) => s.state === 'grounded' && distance(s, player) < COMBAT.pickupRange;
    this.reach = near(this.spear) ? 'spear' : near(this.other) ? 'other' : null;
    this.canPick = !this.armed && this.reach !== null;
    if (input.attackPressed && !stunned) {
      if (this.armed) this.hold = 0;
      else if (this.canPick) {
        const stray = this.reach === 'other';
        if (stray) this.swap();
        this.spear.state = 'held';
        this.canPick = false;
        this.reach = null;
        events.push(stray ? { type: 'pickup', stray } : { type: 'pickup' });
      } else if (this.canLeap) {
        events.push(this.leap(player, width));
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
      if (this.stabQueued > 0 && this.stabReady && !this.parrying) {
        this.stabQueued = 0;
        this.stabAge = 0;
        this.stabs++;
        this.stabLanded = false;
        this.stabAngle = stabDirection(this.pointed, player.facing, player.grounded);
        if (Math.abs(Math.cos(this.stabAngle)) > 0.2) player.facing = Math.cos(this.stabAngle) > 0 ? 1 : -1;
        events.push({ type: 'stab' });
      }
      this.checkStab(player, targets, events);
    } else {
      this.moveSpear(this.spear, dt, width, targets, events, player);
    }
    if (this.other.state !== 'held') {
      const strays: CombatEvent[] = [];
      this.moveSpear(this.other, dt, width, targets, strays, player);
      for (const event of strays) events.push({ ...event, stray: true });
    }
    return events;
  }

  /** Dá para passar ao outro cajado: das costas, do chão ao alcance ou, no do teleporte, de onde estiver. */
  get canReachOther() {
    return this.other.state === 'held' || this.reach === 'other' || this.gift.otherBlink;
  }

  /** O outro cajado passa a ser o da vez. Este vai para as costas ou, se foi arremessado, segue o caminho dele. */
  swap() {
    [this.spear, this.other] = [this.other, this.spear];
    if (this.reach === 'other') this.spear.state = 'held';
    this.reach = null;
    this.canPick = false;
    this.hold = -1;
    this.stabQueued = 0;
  }

  /** A outra lança vista como a da vez, para desenhá-la do mesmo jeito. */
  get stray(): Combat {
    const view = this.view ??= new Combat();
    view.spear = this.other;
    view.reach = this.reach === 'other' ? 'spear' : null;
    return view;
  }
  private view: Combat | null = null;

  /** Dá para se teletransportar até a lança agora? */
  get canLeap() {
    return (this.blink || this.gift.blink) && !this.armed && !this.spear.reflected;
  }

  /** Leva o jogador até a lança, no ar ou no chão, já armado. */
  leap(player: Player, width: number): CombatEvent {
    const { x, y, vx } = this.spear;
    const event: CombatEvent = { type: 'blink', x: player.x, y: player.y };
    const half = TUNING.halfWidth;
    player.blink(clamp(x, half, width - half), Math.min(0, y + 11), Math.abs(vx) > 20 ? (vx > 0 ? 1 : -1) : player.facing);
    this.blink = false;
    this.canPick = false;
    this.spear.state = 'held';
    return event;
  }

  /** Fica com as duas lanças, onde quer que elas estivessem. */
  equip() {
    this.spear.state = this.other.state = 'held';
    this.reach = null;
    this.canPick = false;
  }

  /** Parry perfeito com a lealdade equipada: mais um arremesso que volta. */
  gainLoyalty() {
    this.loyalty = Math.min(COMBAT.loyaltyMax, this.loyalty + 1);
  }

  /** Um ataque chegou agora, vindo do lado `from`: o parry pegou? Acertar libera outro parry na hora. */
  defend(facing: 1 | -1, from: 1 | -1): Defense {
    // De costas para o ataque, o parry não protege.
    if (!this.parrying || facing !== from) return null;
    const result = this.parryAge < COMBAT.perfectWindow ? 'perfect' : 'block';
    this.parryAge = Infinity;
    this.defense = result;
    this.defenseAge = 0;
    return result;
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

  /** O arremesso foi aparado com perfeição em (x, y): volta em linha reta para a mão de quem o fez. `stray`: era a outra lança. */
  reflect(player: Player, x: number, y: number, stray = false) {
    const hand = handOf(player);
    const angle = Math.atan2(hand.y - y, hand.x - x);
    const speed = COMBAT.reflectSpeed;
    Object.assign(stray ? this.other : this.spear, {
      state: 'flying', reflected: true, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, angle, spin: 0, age: 0, power: 1,
    });
  }

  /** Desfaz o golpe, a mira e o parry em andamento; as esperas de cada um continuam contando. */
  interrupt() {
    this.hold = -1;
    this.stabQueued = 0;
    this.stabAge = Math.max(this.stabAge, COMBAT.stabTime);
    this.parryAge = Math.max(this.parryAge, COMBAT.parryWindow);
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
    this.equip();
    this.settle();
  }

  /** De pé de novo no meio da luta, com a lança da vez na mão; a outra continua onde estava, também no chão. */
  rearm() {
    const { state } = this.other;
    this.reset();
    this.other.state = state;
  }

  /**
   * A lança da vez se quebrou. Com a outra nas costas, a mão e as costas se enchem de novo. Com ela longe, ela fica
   * onde está: `fresh` diz se há uma nova para a mão; sem nenhuma, a da vez passa a ser a que está longe.
   */
  replace(fresh: boolean) {
    if (this.other.state !== 'held' && !fresh) {
      [this.spear, this.other] = [this.other, this.spear];
      this.other.state = 'held';
      this.reach = null;
      this.canPick = false;
      this.settle();
    } else this.rearm();
  }

  /** Nada no meio: nem golpe, nem mira, nem parry. */
  private settle() {
    this.loyalty = 0;
    this.blink = false;
    this.pointed = { aimX: 0, aimY: 0 };
    this.hold = -1;
    this.stabAge = this.parryAge = this.defenseAge = Infinity;
    this.stabQueued = 0;
  }

  /** Mantém as lanças alcançáveis quando a tela muda de tamanho. */
  resize(ratio: number, width: number) {
    for (const s of [this.spear, this.other]) s.x = clamp(s.x * ratio, HALF, width - HALF);
  }

  private throwSpear(player: Player, power: number, events: CombatEvent[]) {
    this.spear = launch(player, this.aim, power);
    this.spear.id = ++this.throws;
    if (this.gift.loyal) this.spear.loyal = true;
    else if (this.loyalty > 0) {
      this.loyalty--;
      this.spear.loyal = true;
    }
    events.push({ type: 'throw', power });
  }

  private checkStab(player: Player, targets: Target[], events: CombatEvent[]) {
    if (this.stabLanded) return;
    const hit = this.stabContact(player, targets);
    if (!hit) return;
    this.stabLanded = true;
    events.push({ type: 'hit', ...hit });
  }

  /** O que a lança toca agora, na mão ou no ar, sem mudar nada. */
  contact(player: Player, targets: Target[]) {
    if (this.armed) return this.stabContact(player, targets);
    const s = this.spear;
    if (s.state !== 'flying' || s.reflected) return null;
    const tip = tipOf(s);
    const target = targets.findIndex((b) => touches(b, tip.x, tip.y));
    return target < 0 ? null : { kind: 'throw' as const, target, power: s.power, x: tip.x, y: tip.y, angle: s.angle, id: s.id };
  }

  private stabContact(player: Player, targets: Target[]) {
    if (this.stabAge < COMBAT.stabHitFrom || this.stabAge > COMBAT.stabHitTo) return null;
    const hand = handOf(player);
    const reach = HALF + 4 + this.stabReach;
    for (let d = 4; d <= reach; d += 2) {
      const x = hand.x + Math.cos(this.stabAngle) * d;
      const y = hand.y + Math.sin(this.stabAngle) * d;
      const target = targets.findIndex((b) => touches(b, x, y));
      if (target >= 0) return { kind: 'stab' as const, target, power: 0, x, y, angle: this.stabAngle };
    }
    return null;
  }

  private moveSpear(s: Spear, dt: number, width: number, targets: Target[], events: CombatEvent[], player: Player) {
    if (s.state === 'returning') {
      this.fetch(s, dt, player, events);
      return;
    }
    if (s.state === 'flying') {
      fly(s, dt);
      const tip = tipOf(s);
      const target = s.reflected ? -1 : targets.findIndex((b) => touches(b, tip.x, tip.y));
      if (s.reflected && !player.dead && touches(player.hurtbox, tip.x, tip.y)) {
        events.push({ type: 'backfire', x: tip.x, y: tip.y, angle: s.angle });
        drop(s);
      } else if (target >= 0) {
        events.push({ type: 'hit', kind: 'throw', target, power: s.power, x: tip.x, y: tip.y, angle: s.angle, id: s.id });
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
    if (s.state === 'flying') return;
    s.x = clamp(s.x, HALF, width - HALF);
    // A leal volta um instante depois de bater em algo, mesmo que ainda esteja caindo.
    if (!s.loyal || player.dead) return;
    s.rested = (s.rested ?? 0) + dt;
    if (s.rested < COMBAT.recallDelay) return;
    s.state = 'returning';
    s.age = 0;
    this.canPick = false;
    this.reach = null;
    events.push({ type: 'recall' });
  }

  /** Volta girando para a mão, saindo em curva por cima e acelerando. */
  private fetch(s: Spear, dt: number, player: Player, events: CombatEvent[]) {
    if (player.dead) {
      Object.assign(s, { state: 'falling', loyal: false, spin: 8, vx: s.vx * 0.2, vy: -60 });
      return;
    }
    s.age += dt;
    const hand = handOf(player);
    const dx = hand.x - s.x;
    const dy = hand.y - s.y;
    const side = dx < 0 ? 1 : -1;
    const angle = Math.atan2(dy, dx) + side * 0.8 * Math.max(0, 1 - s.age / 0.35);
    const speed = COMBAT.recallSpeed * Math.min(1, 0.3 + s.age * 2);
    if (Math.hypot(dx, dy) < Math.max(8, speed * dt)) {
      s.state = 'held';
      events.push({ type: 'catch' });
      return;
    }
    s.vx = Math.cos(angle) * speed;
    s.vy = Math.sin(angle) * speed;
    s.x += s.vx * dt;
    s.y = Math.min(GROUND_REST, s.y + s.vy * dt);
    s.angle -= side * 20 * dt;
  }
}

/** Bateu em algo: quica para trás e cai rodando. */
function drop(s: Spear) {
  s.state = 'falling';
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

export function launch(player: Player, angle: number, power: number): Spear {
  const hand = handOf(player);
  const speed = COMBAT.throwMinSpeed + (COMBAT.throwMaxSpeed - COMBAT.throwMinSpeed) * power ** COMBAT.throwCurve;
  return {
    state: 'flying',
    x: hand.x + Math.cos(angle) * 6,
    y: hand.y + Math.sin(angle) * 6,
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
  s.vy += (s.reflected ? (s.age < 0.8 ? 0 : 700) : s.age < 0.12 * s.power ? 0 : s.age < 0.35 ? 380 : 900) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.angle = Math.atan2(s.vy, s.vx);
}

export function tipOf(s: Spear) {
  return { x: s.x + Math.cos(s.angle) * HALF, y: s.y + Math.sin(s.angle) * HALF };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
