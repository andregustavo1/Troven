import { PACE } from './pace';
import { touches, type Box } from './player';
import type { Land } from './terrain';

/** Regras do combate, sem desenho. Mesmas unidades do jogador; ângulos em radianos, 0 = direita. */
export const COMBAT = {
  spearLength: 34,
  /** Espeto: tempo total, trecho em que machuca e quanto a lança avança. */
  stabTime: 0.2,
  stabHitFrom: 0.03,
  stabHitTo: 0.13,
  stabReach: 15,
  /** Quanto a ponta entra no chão num espeto para baixo. */
  stabSink: 8,
  /** Intervalo mínimo entre o início de um espeto e o do próximo. */
  stabCooldown: 0.7,
  /** Segurar menos que `throwHold` é um toque; dali até `throwFull` a força sobe sem degraus. */
  throwHold: 0.15,
  throwFull: 0.5,
  throwMinSpeed: 170,
  throwMaxSpeed: 430,
  /** Acima de 1, a maior parte da velocidade só vem perto do fim da carga. */
  throwCurve: 1.5,
  /**
   * Janela do parry: a animação inteira, 0,35 s reais em qualquer ritmo do jogo. Enquanto a lança gira, defende, e todo
   * parry é perfeito. Nos primeiros `parrySpin` ela gira solta; no resto, freia, e já dá para atacar, o que fecha a janela.
   */
  parryWindow: 0.35 * PACE,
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

/** Quem empunha a lança: o jogador ou qualquer outro que saiba usá-la do mesmo jeito. */
export interface Fighter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  ducking: boolean;
  stun: number;
  dead: boolean;
}

/** `none`: ele não tem lança nenhuma. */
export type SpearState = 'none' | 'held' | 'flying' | 'falling' | 'grounded';

/** Lança fora da mão; (x, y) é o meio dela. */
export interface Spear {
  extra?: number;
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
  /** Linha do chão que a ponta acabou de atravessar: ela entra só um pouco nele. */
  into?: number;
}

const HELD: Spear = { state: 'held', x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, age: 0, power: 0 };
const HALF = COMBAT.spearLength / 2;
const GROUND_REST = -2;
/** Quanto da ponta entra no chão. */
const BURIED = 3;

export class Combat {
  spear: Spear = { ...HELD };
  /** Densidade da lança: quanto mais densa, mais ela demora entre os golpes e para carregar. */
  density = 1;
  extra = 0;
  /** Presa nas costas, porque a mão está ocupada com outra coisa. */
  stowed = false;
  /** Direção da mira livre (arremesso). */
  aim = 0;
  stabAngle = 0;
  /** Segundos desde o início do espeto; fora dele, passa de stabTime. */
  stabAge = Infinity;
  /** Fome e ferida alongam a espera entre um golpe e outro. */
  vigor = 1;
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
  /** Até onde este espeto avança antes de o chão o parar. */
  private stabRoom = Infinity;

  /** Está com ele, na mão ou nas costas. */
  get owned() {
    return this.spear.state === 'held';
  }

  /** Na mão, pronta para usar. */
  get armed() {
    return this.owned && !this.stowed;
  }

  get stabbing() {
    return this.armed && this.stabAge < COMBAT.stabTime;
  }

  get stabReady() {
    return this.stabAge >= (COMBAT.stabCooldown * this.density) / this.vigor;
  }

  /** Segurou o bastante para não ser um toque: está mirando o arremesso. */
  get aiming() {
    return this.hold >= COMBAT.throwHold;
  }

  /** Força acumulada do arremesso, de 0 a 1. */
  get power() {
    return clamp((this.hold - COMBAT.throwHold) / (COMBAT.throwFull * this.density - COMBAT.throwHold), 0, 1);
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
    return Math.min(this.stabRoom, COMBAT.stabReach * (t < 0.3 ? t / 0.3 : 1 - ((t - 0.3) / 0.7) ** 2));
  }

  step(dt: number, input: CombatControls, player: Fighter, land: Land, targets: Box[]): CombatEvent[] {
    const events: CombatEvent[] = [];
    this.parryAge += dt;
    this.stabAge += dt;
    this.stabQueued -= dt;
    this.defenseAge += dt;
    if (input.aimX || input.aimY) this.pointed = { aimX: input.aimX, aimY: input.aimY };
    const stunned = player.stun > 0 || player.dead;

    // Sem ela na mão, não sobra golpe armado: das costas não se arremessa.
    if (stunned || !this.armed) {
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
        this.stabRoom = player.grounded ? roomFor(player, this.stabAngle, land, this.extra) : Infinity;
        if (Math.abs(Math.cos(this.stabAngle)) > 0.2) player.facing = Math.cos(this.stabAngle) > 0 ? 1 : -1;
        events.push({ type: 'stab' });
      }
      this.checkStab(player, targets, events);
    } else if (!this.owned && this.spear.state !== 'none') {
      this.moveSpear(dt, land, targets, events);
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
  preview(player: Fighter, start: number, every: number, length: number, land?: Land): { x: number; y: number; along: number }[] {
    const ghost = launch(player, this.aim, this.power);
    ghost.extra = this.extra;
    const dt = 1 / 240;
    const points = [];
    let next = start;
    for (let along = 0; along < length;) {
      fly(ghost, dt);
      along += Math.hypot(ghost.vx, ghost.vy) * dt;
      const tip = tipOf(ghost);
      if (land ? land.solid(tip.x, tip.y) : tip.y > 0) break;
      if (along >= next) {
        points.push({ ...tip, along: next });
        next += every;
      }
    }
    return points;
  }

  /** Derrubado: a lança escapa da mão. */
  disarm(player: Fighter) {
    this.hold = -1;
    if (!this.owned) return;
    this.stowed = false;
    const hand = handOf(player);
    this.spear = {
      state: 'falling', x: hand.x, y: hand.y, vx: player.facing * 45, vy: -150, angle: -1, spin: 10 * player.facing, age: 0, power: 0,
    };
  }

  /** Uma lança nova na mão, de densidade `density`; sem ela, fica de mãos vazias. */
  arm(density: number | null, extra = 0) {
    this.extra = extra;
    this.density = density ?? 1;
    this.spear = { ...HELD, state: density === null ? 'none' : 'held' };
    this.canPick = this.stowed = false;
    this.hold = -1;
  }

  /** Volta ao começo da luta, com a lança na mão, se tiver uma. */
  reset() {
    this.spear = { ...HELD, state: this.spear.state === 'none' ? 'none' : 'held' };
    this.canPick = false;
    this.pointed = { aimX: 0, aimY: 0 };
    this.hold = -1;
    this.stabAge = this.parryAge = this.defenseAge = Infinity;
    this.stabQueued = 0;
  }

  /** Quem não é guiado pelos botões diz direto o que faz: mira com esta força, ou só deixa o tempo passar. */
  mimic(dt: number, aim: { angle: number; power: number } | null) {
    this.parryAge += dt;
    this.stabAge += dt;
    this.defenseAge += dt;
    this.hold = aim ? COMBAT.throwHold + clamp(aim.power, 0, 1) * (COMBAT.throwFull * this.density - COMBAT.throwHold) : -1;
    if (aim) this.aim = aim.angle;
  }
  /** Espeta nesta direção. */
  thrust(angle: number) {
    this.hold = -1;
    this.stabAngle = angle;
    this.stabAge = 0;
    this.stabRoom = Infinity;
    this.stabLanded = true;
  }
  /** Gira a lança para aparar; `hit` é já ter aparado. */
  guard(hit: boolean) {
    this.hold = -1;
    this.parryAge = hit ? Infinity : 0;
    this.defenseAge = hit ? 0 : Infinity;
  }

  /** Fora da mão e ainda em movimento. */
  get loose() {
    return this.spear.state === 'flying' || this.spear.state === 'falling';
  }
  /** Atira nesta direção, com força de 0 a 1. */
  hurl(player: Fighter, angle: number, power: number) {
    this.hold = -1;
    this.spear = launch(player, angle, power);
    this.spear.extra = this.extra;
  }
  /** Onde a lança pode acertar alguém agora; nada, se ela não ameaça ninguém. */
  reaching(player: Fighter): { x0: number; x1: number; y0: number; y1: number } | null {
    const at = this.spear.state === 'flying' ? tipOf(this.spear) : this.stabbing || this.stabQueued > 0 || this.hold >= 0 ? handOf(player) : null;
    if (!at) return null;
    const r = this.spear.state === 'flying' ? 24 : HALF + 30;
    return { x0: at.x - r, x1: at.x + r, y0: at.y - r, y1: at.y + r };
  }

  /** A lança solta segue sozinha. */
  travel(dt: number, land: Land, targets: Box[]): CombatEvent[] {
    const events: CombatEvent[] = [];
    if (this.loose) this.moveSpear(dt, land, targets, events);
    return events;
  }

  private throwSpear(player: Fighter, power: number, events: CombatEvent[]) {
    this.spear = launch(player, this.aim, power);
    this.spear.extra = this.extra;
    events.push({ type: 'throw', power });
  }

  private checkStab(player: Fighter, targets: Box[], events: CombatEvent[]) {
    if (this.stabLanded) return;
    const hit = this.stabContact(player, targets);
    if (!hit) return;
    this.stabLanded = true;
    events.push({ type: 'hit', ...hit });
  }

  private stabContact(player: Fighter, targets: Box[]) {
    if (this.stabAge < COMBAT.stabHitFrom || this.stabAge > COMBAT.stabHitTo) return null;
    const hand = handOf(player);
    const reach = HALF + this.extra + 4 + this.stabReach;
    for (let next = 4; next < reach + 2; next += 2) {
      // O último ponto é a própria ponta: o golpe acerta até o pixel em que ela aparece.
      const d = Math.min(next, reach);
      const x = hand.x + Math.cos(this.stabAngle) * d;
      const y = hand.y + Math.sin(this.stabAngle) * d;
      const target = targets.findIndex((b) => touches(b, x, y));
      if (target >= 0) return { kind: 'stab' as const, target, power: 0, x, y, angle: this.stabAngle, speed: along(player, this.stabAngle) };
    }
    return null;
  }

  private moveSpear(dt: number, land: Land, targets: Box[], events: CombatEvent[]) {
    const s = this.spear;
    // A água segura qualquer lança.
    if (land.water(s.x, s.y) !== null) {
      const slow = Math.exp(-(s.state === 'flying' ? 2.4 : 5) * dt);
      s.vx *= slow;
      s.vy *= slow;
    }
    if (s.state === 'flying') {
      const before = tipOf(s);
      fly(s, dt);
      const tip = tipOf(s);
      const target = targets.findIndex((b) => touches(b, tip.x, tip.y));
      if (s.into === undefined && s.vy > 0) s.into = land.floor(tip.x, 0, before.y, tip.y) ?? undefined;
      if (target >= 0) {
        events.push({ type: 'hit', kind: 'throw', target, power: s.power, x: tip.x, y: tip.y, angle: s.angle, speed: Math.hypot(s.vx, s.vy) });
        drop(s);
      } else if (s.into !== undefined) {
        if (tip.y < s.into + BURIED) return;
        // Recua pela própria haste até só a ponta ficar enterrada.
        const back = (tip.y - s.into - BURIED) / Math.max(0.1, Math.sin(s.angle));
        s.x -= Math.cos(s.angle) * back;
        s.y -= Math.sin(s.angle) * back;
        s.state = 'grounded';
        s.into = undefined;
        events.push({ type: 'stick' });
      } else if (land.solid(tip.x, tip.y)) {
        // Parede ou teto.
        s.x -= s.vx * dt;
        s.y -= s.vy * dt;
        drop(s);
      }
    } else if (s.state === 'falling') {
      const from = s.y - GROUND_REST;
      s.vy += 700 * dt;
      const to = s.x + s.vx * dt;
      s.x = land.slide(s.x, to, 4, s.y, 6, 4);
      if (s.x !== to) s.vx *= -0.3;
      s.y += s.vy * dt;
      s.angle += s.spin * dt;
      const floor = s.vy > 0 ? land.floor(s.x, 0, from, s.y - GROUND_REST) : null;
      if (floor !== null) {
        s.y = floor + GROUND_REST;
        if (s.vy > 90) {
          s.vy *= -0.35;
          s.vx *= 0.5;
          s.spin *= 0.6;
        } else {
          s.angle = Math.cos(s.angle) >= 0 ? 0 : Math.PI;
          s.state = 'grounded';
          clear(s, land);
          events.push({ type: 'drop' });
        }
      }
    }
  }

}

/** Deitada no chão, não entra na parede: chega para o lado que tem espaço. */
function clear(s: Spear, land: Land) {
  const gap = (side: 1 | -1) => {
    for (let d = 0; d <= HALF; d += 2) if (land.solid(s.x + side * d, s.y - 2)) return d;
    return HALF;
  };
  const [left, right] = [gap(-1), gap(1)];
  if (left < HALF && right >= HALF) s.x += HALF - left;
  else if (right < HALF && left >= HALF) s.x -= HALF - right;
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
function distance(s: Spear, player: Fighter) {
  const dx = Math.cos(s.angle);
  const dy = Math.sin(s.angle);
  const px = player.x - s.x;
  const py = player.y - 6 - s.y;
  const along = clamp(px * dx + py * dy, -HALF, HALF);
  return Math.hypot(px - dx * along, py - dy * along);
}

/** Altura da mão, de onde saem os golpes. */
export function handOf(player: Fighter) {
  return { x: player.x, y: player.y - (player.ducking ? 7 : 11) };
}

type Aim = Pick<CombatControls, 'aimX' | 'aimY'>;

/** Mira livre, em 360 graus; sem direção nenhuma, para onde ele olha. */
export function aimAngle(input: Aim, facing: number): number {
  if (!input.aimX && !input.aimY) return facing > 0 ? 0 : Math.PI;
  return Math.atan2(input.aimY, input.aimX);
}

/** Direção do espeto, em 16 direções. De pé no chão, todo o lado de baixo vale, mas o mais íngreme é em diagonal: reto, só acertaria os próprios pés. */
export function stabDirection(input: Aim, facing: number, grounded: boolean): number {
  const slice = Math.PI / 8;
  const snapped = Math.round(aimAngle(input, facing) / slice) * slice;
  if (!grounded || Math.sin(snapped) < 0.1) return snapped;
  const x = Math.cos(snapped);
  const down = Math.min(Math.asin(Math.min(1, Math.sin(snapped))), Math.PI / 5);
  return (Math.abs(x) > 0.1 ? x : facing) > 0 ? down : Math.PI - down;
}

/** Quanto a lança avança nesta direção até fincar no chão. */
function roomFor(player: Fighter, angle: number, land: Land, extra: number): number {
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  if (dy < 0.1) return Infinity;
  const hand = handOf(player);
  for (let d = 4; d < HALF + extra + 4 + COMBAT.stabReach; d++) {
    if (land.solid(hand.x + dx * d, hand.y + dy * d)) return Math.max(0, d + COMBAT.stabSink / dy - HALF - extra - 4);
  }
  return Infinity;
}

/** Embalo do corpo na direção `angle`; para trás não conta. */
const along = (player: Fighter, angle: number) => Math.max(0, player.vx * Math.cos(angle) + player.vy * Math.sin(angle));

/** A lança sai com a força da carga mais o embalo de quem arremessa. */
export function launch(player: Fighter, angle: number, power: number): Spear {
  const hand = handOf(player);
  const speed = COMBAT.throwMinSpeed + (COMBAT.throwMaxSpeed - COMBAT.throwMinSpeed) * power ** COMBAT.throwCurve + along(player, angle);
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
  s.vy += (s.age < 0.12 * s.power ? 0 : s.age < 0.35 ? 380 : 900) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.angle = Math.atan2(s.vy, s.vx);
}

export function tipOf(s: Spear) {
  return { x: s.x + Math.cos(s.angle) * (HALF + (s.extra ?? 0)), y: s.y + Math.sin(s.angle) * (HALF + (s.extra ?? 0)) };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
