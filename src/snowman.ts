import { damageOf, weightOf, type Foe } from './damage';
import { Gaze, HUNTER, type Sight } from './gaze';
import { Health, STUN } from './health';
import { BROKEN, DIZZY, Dizziness, HURT, Limb, Pain, WHOLE, type Harm, type Menace } from './living';
import { warning } from './pace';
import type { Plot, Point } from './penguin';
import { TUNING, type Box, type Mass, type Player } from './player';
import { SnowmanLook } from './snowman-look';

/** O boneco de neve: anda até o pinguim e bate com o galho, o único ataque dele. */
export const SNOWMAN = {
  life: 20,
  speed: 34,
  /** Peso em pinguins, e quanto a neve o segura quando é empurrado. */
  mass: 2.2,
  friction: 7,
  /** Até onde o golpe chega, a partir do meio dele, com o galho inteiro, lascado e partido. */
  reach: [25, 22, 18],
  /** Até que altura ele bate; o pulo passa por cima. */
  high: 22,
  /** Quanto falta para o golpe chegar no meio do pinguim quando ele para de andar e se prepara. */
  range: 3,
  /** O golpe: quanto dura e o trecho em que acerta. O aviso antes dele é sorteado (`pace.ts`). */
  swing: 0.14,
  hitFrom: 0.06,
  /** Parado depois de bater: a hora de revidar. Com raiva, cada parte quebrada encurta isto. */
  recover: 0.7,
  anger: 0.85,
  /** Desmanchado, quanto espera para se montar de novo. */
  down: 3,
  /** Vida das partes; a cabeça também acumula tontura. */
  parts: { head: 9, arm: 5, guard: 5, leg: 8 },
  /** Base inteira, ferida (manca) e quebrada (se arrasta): segundos até se virar. */
  turn: [0, 0.22, 0.5],
  /** Sem a base, ele fica mais baixo; sem o chapéu, também. */
  drop: 4,
  hat: 4,
  /** O pinguim está sem a lança: ele perde o respeito e vem mais rápido. Protegendo o rosto, vem mais devagar. */
  bold: 1.3,
  wary: 0.6,
  /** Segundos vendo a lança apontada ou voando até erguer o galho na frente do rosto: mínimo e sorteio. */
  notice: [0.16, 0.14],
};

/** Um passo do andar: segundos, e quanto anda nele, em fração da velocidade. Mancando, um é bom e o outro, curto. */
const STRIDE = {
  whole: [{ time: 0.32, pace: 1 }, { time: 0.32, pace: 1 }],
  limp: [{ time: 0.3, pace: 0.95 }, { time: 0.44, pace: 0.3 }],
  crawl: [{ time: 0.8, pace: 0.36 }, { time: 0.8, pace: 0.36 }],
};
/** Arrastando-se, só anda neste começo do passo: um puxão e uma pausa. */
const HEAVE = 0.45;

export const HEIGHT = 24;
/** Alturas que separam as partes, com ele inteiro: a cabeça, ponto fraco, fica acima de uma, e a base, abaixo da outra. */
const HEAD_Y = -13;
const LEG_Y = -8;
/** De onde sai o galho que bate, e as poses dele: descanso, erguido para trás, fim da batida e caído. */
export const ARM = { x: 6, y: -12, rest: -0.35, raised: -1.8, low: 0.55, limp: 0.9, length: [9, 7, 4], extra: [8, 7, 6] };
/** Quanto dura desmanchar-se e montar-se. */
const MELT = 0.3;

type State = 'walk' | 'warn' | 'swing' | 'recover';
export type Part = 'head' | 'arm' | 'guard' | 'leg' | 'trunk';

/** O que um golpe fez nele. */
export interface Blow {
  weak: boolean;
  damage: number;
  destroyed: boolean;
  part: Part;
  /** Estado novo da parte, só quando mudou com este golpe. */
  harm: Harm | null;
  /** A tontura transbordou: ficou atordoado. */
  dazed: boolean;
}

export interface SnowmanStep {
  /** Acabou de erguer o galho, de bater ou de se montar de novo. */
  warned: boolean;
  swung: boolean;
  rebuilt: boolean;
  /** O golpe chegou no pinguim neste passo, uma vez por golpe. */
  hit: boolean;
  /** Pisou com a base ferida, ou se arrastou um pouco. */
  foot: 'limp' | 'drag' | null;
  /** Neve que se soltou de uma ferida. */
  shed: Point | null;
}

export class Snowman implements Mass, Foe {
  readonly mass = SNOWMAN.mass;
  x = 0;
  /** Onde se monta. */
  home = 0;
  facing: 1 | -1 = -1;
  health = new Health(SNOWMAN.life);
  readonly parts = {
    head: new Limb(SNOWMAN.parts.head), arm: new Limb(SNOWMAN.parts.arm),
    guard: new Limb(SNOWMAN.parts.guard), leg: new Limb(SNOWMAN.parts.leg),
  };
  readonly pain = new Pain();
  readonly gaze: Gaze;
  /** Quanto o galho de trás está na frente do rosto, de 0 a 1. */
  guard = 0;
  /** Segundos atordoado. */
  stun = 0;
  flash = 0;
  /** Onde doeu por último. */
  sore: Part = 'trunk';
  tilt = 0;
  /** Fase do andar, em pulinhos; zero parado. */
  stride = 0;
  state: State = 'walk';
  /** Segundos no estado atual. */
  age = 0;
  vx = 0;
  /** Os olhos estão arregalados: a lança vem ou pode vir. */
  alarmed = false;
  private dizzy = new Dizziness();
  private look = new SnowmanLook(this);
  /** Quanto dura o aviso deste golpe. */
  private warn = 0;
  private landed = false;
  /** Velocidade do próprio andar. */
  private gait = 0;
  /** Segundos desde que se desmanchou; negativo enquanto está de pé. */
  private down = -1;
  private tiltSpeed = 0;
  private turning = 0;
  /** Há quanto tempo vê a lança vindo, e quanto demora desta vez para reagir. */
  private aware = 0;
  private notice = 0;
  private clock = 0;
  /** Segundos desde que derrubou o pinguim. */
  private won = 0;

  constructor(private random: () => number = Math.random) {
    this.gaze = new Gaze(random, HUNTER);
    this.gaze.settle(this.facing);
  }

  /** O corpo, do tamanho do desenho: sem chapéu ou sem base, é mais baixo. */
  get box(): Box {
    return { x0: this.x - 7, x1: this.x + 7, y0: -HEIGHT + this.drop + (this.hatless ? SNOWMAN.hat : 0), y1: 0 };
  }

  get weakPoint(): Box {
    return { ...this.box, y1: HEAD_Y + this.drop };
  }

  /** Quanto a cabeça e os galhos desceram, com a base quebrada. */
  get drop() {
    return this.parts.leg.harm === BROKEN ? SNOWMAN.drop : 0;
  }

  /** A primeira ferida da cabeça derruba o chapéu. */
  get hatless() {
    return this.parts.head.harm !== WHOLE;
  }

  /** Quase no fim: curvado, soltando neve. */
  get tired() {
    return this.health.current < this.health.max * 0.3;
  }

  get broken() {
    return Object.values(this.parts).filter((p) => p.harm === BROKEN).length;
  }

  /** Onde ficam os olhos. */
  get head(): Point {
    return { x: this.x, y: -17 + this.drop };
  }

  /** Erguendo o galho ou batendo. */
  get attacking() {
    return this.alive && this.stun <= 0 && (this.state === 'warn' || this.state === 'swing');
  }

  get motion() {
    return this.vx + this.gait;
  }

  get alive() {
    return this.down < 0;
  }

  get reach() {
    return SNOWMAN.reach[this.parts.arm.harm]!;
  }

  /** Distância do pinguim em que ele para e prepara o golpe. */
  get range() {
    return this.reach + SNOWMAN.range;
  }

  /** O galho de trás está na frente do rosto. */
  get shielding() {
    return this.guard > 0.6;
  }

  /** Volta inteiro para o lugar de origem. */
  reset() {
    this.health.refill();
    for (const part of Object.values(this.parts)) part.heal();
    this.dizzy.reset();
    this.pain.reset();
    this.x = this.home;
    this.facing = -1;
    this.gaze.settle(-1);
    this.look.reset();
    this.down = -1;
    this.vx = this.tilt = this.tiltSpeed = this.stun = this.flash = this.stride = this.guard = this.aware = this.turning = this.won = 0;
    this.become('walk');
  }

  /**
   * Golpe em (x, y), com a velocidade do encontro. Tira do corpo todo e, na mesma medida, da parte em que pegou.
   * Só a tontura, de pancadas seguidas na cabeça, interrompe o ataque dele; a dor, não.
   */
  hit(x: number, y: number, closing: number, { angle = this.facing > 0 ? Math.PI : 0, thrown = false } = {}): Blow {
    const part = this.partAt(x, y, angle, thrown);
    const weak = part === 'head';
    const damage = damageOf(closing, weak);
    const weight = weightOf(damage);
    this.health.damage(damage);
    this.flash = 0.09;
    this.sore = part;
    const harm = part === 'trunk' ? null : this.parts[part].strike(damage);
    this.pain.feel(weight, this.state === 'walk' && this.stun <= 0);
    this.look.struck(y, Math.cos(angle) * this.facing < 0, part, weight);
    const destroyed = this.health.current === 0;
    const dazed = weak && this.dizzy.strike(damage) && !destroyed;
    if (dazed) this.daze(Math.cos(angle) >= 0 ? 1 : -1, DIZZY.stun);
    if (destroyed) this.down = this.stun = this.guard = 0;
    return { weak, damage, destroyed, part, harm, dazed };
  }

  /** Em que parte a lança pegou, pela altura; o galho esticado na frente dele leva o golpe no lugar do tronco. */
  private partAt(x: number, y: number, angle: number, thrown: boolean): Part {
    const front = Math.cos(angle) * this.facing < 0;
    if (y <= HEAD_Y + this.drop) return thrown && front && this.shielding ? 'guard' : 'head';
    if (y >= LEG_Y && this.parts.leg.harm !== BROKEN) return 'leg';
    return front && this.parts.arm.harm !== BROKEN && this.crossesArm(x, y, angle) ? 'arm' : 'trunk';
  }

  private crossesArm(x: number, y: number, angle: number) {
    const { angle: a, length } = this.arm;
    for (let i = 3; i <= length; i++) {
      const dx = this.x + this.facing * (ARM.x + Math.cos(a) * i) - x;
      const dy = ARM.y + this.drop + Math.sin(a) * i - y;
      if (Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle)) < 1.8) return true;
    }
    return false;
  }

  /** Empurrão de um golpe. */
  knock(speed: number) {
    this.tiltSpeed += speed;
    this.vx = speed * 0.9;
  }

  /** Trombada do pinguim: sai do lugar e balança, sem interromper o ataque. */
  push(dv: number) {
    this.vx += dv;
    this.tiltSpeed += dv * 0.8;
  }

  /** Atordoa e desfaz o ataque, sem tirar vida: é o que o parry faz, e a tontura, por mais tempo. */
  daze(direction: number, seconds = STUN) {
    this.stun = Math.max(this.stun, seconds);
    this.tiltSpeed += direction * 60;
    this.vx = direction * 60;
    this.guard = this.aware = this.pain.flinch = 0;
    this.become('walk');
  }

  step(dt: number, player: Player, width: number, menace?: Menace): SnowmanStep {
    this.gait = 0;
    this.clock += dt;
    const events: SnowmanStep = { warned: false, swung: false, rebuilt: false, hit: false, foot: null, shed: null };
    this.flash -= dt;
    this.health.update(dt);
    this.pain.update(dt);
    this.dizzy.update(dt);
    this.tiltSpeed += (-this.tilt * 260 - this.tiltSpeed * 9) * dt;
    this.tilt = Math.max(-7, Math.min(7, this.tilt + this.tiltSpeed * dt));
    // Sempre sobra espaço para o pinguim entre ele e a parede.
    const margin = 7 + TUNING.halfWidth * 2 + 2;
    this.vx *= Math.exp(-SNOWMAN.friction * dt);
    const to = this.x + this.vx * dt;
    this.x = clamp(to, margin, width - margin);
    if (this.x !== to) this.vx = 0;

    if (!this.alive) this.rebuild(dt, player, events);
    else if (this.stun > 0) this.stun -= dt;
    else {
      this.age += dt;
      this.act(dt, player, menace, events);
      this.x = clamp(this.x + this.gait * dt, margin, width - margin);
      this.shedSnow(dt, events);
    }
    this.protect(dt, menace);
    this.watch(dt, player, menace);
    this.look.update(dt);
    return events;
  }

  private act(dt: number, player: Player, menace: Menace | undefined, events: SnowmanStep) {
    let walking = false;
    if (this.state === 'walk') {
      if (player.dead) this.gloat(dt);
      else if (this.pain.flinch > 0) this.gait = -this.facing * SNOWMAN.speed * 0.8;
      else if (this.turnTo(player.x > this.x ? 1 : -1, dt)) {
        walking = Math.abs(player.x - this.x) > this.range;
        if (walking) this.walk(dt, menace, events);
        else {
          this.warn = warning(this.random);
          this.become('warn');
          events.warned = true;
        }
      }
    } else if (this.state === 'warn' && this.age >= this.warn) {
      this.landed = false;
      this.become('swing');
      events.swung = true;
    } else if (this.state === 'swing') {
      if (!this.landed && this.age >= SNOWMAN.hitFrom && this.touches(player)) events.hit = this.landed = true;
      if (this.age >= SNOWMAN.swing) this.become('recover');
    } else if (this.state === 'recover' && this.age >= SNOWMAN.recover * SNOWMAN.anger ** this.broken) this.become('walk');
    // Parado, termina o pulinho que começou.
    if (!walking && this.stride % 1 && !player.dead) {
      const next = (this.stride % 1) + dt / 0.32;
      this.stride = next >= 1 ? 0 : next;
    }
  }

  /** Vira o corpo; com a base ferida, isso leva um tempo, e só a cabeça acompanha na hora. */
  private turnTo(side: 1 | -1, dt: number) {
    if (side === this.facing) {
      this.turning = 0;
      return true;
    }
    this.turning += dt;
    if (this.turning < SNOWMAN.turn[this.parts.leg.harm]!) return false;
    this.facing = side;
    this.turning = 0;
    return true;
  }

  private walk(dt: number, menace: Menace | undefined, events: SnowmanStep) {
    const { harm } = this.parts.leg;
    const steps = harm === WHOLE ? STRIDE.whole : harm === HURT ? STRIDE.limp : STRIDE.crawl;
    const side = Math.floor(this.stride) % 2;
    const { time, pace } = steps[side]!;
    const phase = this.stride % 1;
    // Aos puxões: anda tudo no começo do passo e descansa no resto.
    const now = harm === BROKEN ? (phase < HEAVE ? pace / HEAVE : 0) : pace;
    const mood = this.guard > 0 ? SNOWMAN.wary : menace?.state === 'away' ? SNOWMAN.bold : 1;
    this.gait = this.facing * SNOWMAN.speed * now * mood;
    if (harm === BROKEN && phase === 0) events.foot = 'drag';
    this.stride += dt / time;
    if (Math.floor(this.stride) % 2 === side) return;
    if (harm === HURT && side === 1) events.foot = 'limp';
    if (harm === BROKEN) events.foot = 'drag';
  }

  /** Derrubou o pinguim: espera um instante, olha para ele caído e dá dois pulinhos. */
  private gloat(dt: number) {
    if (!this.won) this.stride = 0;
    this.won += dt;
    if (this.won < 0.45 || this.parts.leg.harm === BROKEN) return;
    this.stride = Math.min(2, (this.won - 0.45) / 0.24);
    if (this.stride === 2) this.stride = 0;
    if (this.won > 0.93) this.stride = 0;
  }

  /** De frente para a lança apontada ou voando nele, ergue o galho de trás na frente do rosto. */
  private protect(dt: number, menace?: Menace) {
    const seen = !!menace && this.sees(menace);
    if (seen && !this.aware) this.notice = SNOWMAN.notice[0]! + this.random() * SNOWMAN.notice[1]!;
    // Fica esperto ainda um instante depois que ela some.
    this.aware = clamp(this.aware + (seen ? dt : -dt), 0, this.notice + 0.2);
    this.alarmed = seen || (menace?.state === 'flying' && this.alive);
    const up = this.aware >= this.notice && this.aware > 0 && this.alive && this.state === 'walk' && this.stun <= 0
      && this.pain.flinch <= 0 && this.parts.guard.harm !== BROKEN;
    this.guard = clamp(this.guard + (up ? dt / 0.09 : -dt / 0.14), 0, 1);
  }

  /** Só percebe a lança que vem pela frente e quase direto nele: por trás ou em arco, não. Com um olho só, nem essa. */
  private sees({ state, x, y, angle }: Menace) {
    if (!this.alive || this.stun > 0 || this.parts.head.harm === BROKEN) return false;
    if (state !== 'aiming' && state !== 'flying') return false;
    if ((x - this.x) * this.facing <= 0) return false;
    const off = Math.atan2(this.head.y - y, this.x - x) - angle;
    return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.42;
  }

  /** Olhos e cabeça: seguem o pinguim, a lança e, depois de um golpe, a própria ferida. */
  private watch(dt: number, player: Player, menace?: Menace) {
    const { head, facing } = this;
    const sights: Sight[] = [{ what: 'penguin', x: player.x, y: player.y - (player.dead ? 5 : player.height * 0.7), pull: 3 }];
    if (menace && menace.state !== 'held') {
      const { state, x, y } = menace;
      // Longe da mão do pinguim, ela ainda merece uma espiada de vez em quando.
      const pull = state === 'flying' ? 9 : state === 'aiming' ? 6 : state === 'stabbing' ? 5 : this.clock % 2.6 < 0.5 ? 5 : 1.2;
      sights.push({ what: 'spear', x, y, pull });
    }
    if (this.pain.tend > 0 && this.pain.wince <= 0 && this.sore !== 'head' && this.sore !== 'guard') {
      const [out, y] = this.sore === 'leg' ? [11, -1] : this.sore === 'arm' ? [15, -9] : [9, -7];
      sights.push({ what: 'wound', x: this.x + facing * out, y, pull: 8 });
    }
    this.gaze.update(dt, {
      head, facing, calm: Math.abs(player.x - this.x) > 130, busy: false, aim: null, blind: this.stun > 0 || !this.alive,
    }, sights);
  }

  /** Ferido, vai deixando neve pelo caminho. */
  private shedSnow(dt: number, events: SnowmanStep) {
    const { leg, arm, head } = this.parts;
    const wounds = [leg.harm && { x: 6, y: -3 }, arm.harm === BROKEN && { x: 7, y: -11 }, head.harm === BROKEN && { x: 3, y: -18 }, this.tired && { x: -5, y: -9 }].filter((w) => !!w);
    if (!wounds.length || Math.random() > dt * 1.1 * wounds.length) return;
    const { x, y } = wounds[Math.floor(Math.random() * wounds.length)]!;
    events.shed = { x: this.x + this.facing * x, y: Math.min(-1, y + this.drop) };
  }

  /** O golpe varre a frente dele, do chão até `high`; quem está atrás ou acima escapa. */
  private touches(player: Player): boolean {
    if (player.dead) return false;
    const { x0, x1, y1 } = player.hurtbox;
    const end = this.x + this.facing * this.reach;
    return x1 > Math.min(this.x, end) && x0 < Math.max(this.x, end) && y1 > -SNOWMAN.high + this.drop;
  }

  private rebuild(dt: number, player: Player, events: SnowmanStep) {
    const before = this.down;
    this.down += dt;
    if (this.down < SNOWMAN.down) return;
    if (before < SNOWMAN.down) {
      // Não se monta em cima do pinguim.
      if (Math.abs(player.x - this.home) < 24) {
        this.down = before;
        return;
      }
      this.x = this.home;
      this.vx = 0;
      // A neve nova já sobe sem as feridas.
      for (const part of Object.values(this.parts)) part.heal();
      this.look.reset();
      events.rebuilt = true;
    }
    if (this.down >= SNOWMAN.down + MELT) this.reset();
  }

  private become(state: State) {
    this.state = state;
    this.age = 0;
  }

  /** Quanto está desmanchado: 0 inteiro, 1 num montinho com o chapéu por cima. */
  get melt() {
    if (this.alive) return 0;
    return this.down < SNOWMAN.down ? Math.min(1, this.down / MELT) : Math.max(0, 1 - (this.down - SNOWMAN.down) / MELT);
  }

  /** Pose do galho do golpe: direção, comprimento, e quanto o corpo se inclina com ele. Partido, ele compensa com o corpo. */
  get arm() {
    const { harm } = this.parts.arm;
    const [short, extra, far] = [ARM.length[harm]!, ARM.extra[harm]!, 6 + harm * 1.5];
    const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);
    if (this.stun > 0) return { angle: ARM.limp, length: short, lean: 0 };
    // Ergue o galho logo no começo do aviso, com a pose inteira.
    if (this.state === 'warn') return { angle: mix(ARM.rest, ARM.raised, this.age / 0.1), length: mix(short, short + extra, this.age / 0.1), lean: mix(0, -3, this.age / 0.1) };
    if (this.state === 'swing') return { angle: mix(ARM.raised, ARM.low, this.age / 0.07), length: short + extra, lean: mix(-3, far, this.age / 0.07) };
    if (this.state === 'recover') {
      // Fica um instante caído para a frente e se endireita.
      const t = (this.age - 0.3) / 0.25;
      return { angle: mix(ARM.low, ARM.rest, t), length: mix(short + extra, short, t), lean: mix(far, 0, t) };
    }
    return { angle: ARM.rest, length: short, lean: 0 };
  }

  draw(plot: Plot, groundY: number) {
    this.look.draw(plot, groundY);
  }

  drawBar(plot: Plot, groundY: number, width: number) {
    if (this.alive) this.health.draw(plot, this.health.barX(this.x, width), groundY + this.box.y0 - 8);
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
