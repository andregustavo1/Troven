import { warning } from './pace';
import { drawGlint } from './glint';
import { nearest, type Prey } from './bear';
import { ENTRY, between, drawDial, drawEyes } from './entrance';
import { Health, STUN } from './health';
import type { Plot } from './penguin';
import { touches, TUNING, type Box, type Target } from './player';
import { BOSS_LIFE, hasteAt, lifeAt } from './run';
import { SKRAEV_POSES as POSES, TENSE, drawSkraev, drawSpectre, prepareSpectre, skraevHead, SKRAEV_CLOCK, type SkraevPose, type Tense } from './skraev-art';
import { CHILL, drawStars, frost } from './snowman';
import { HIGH, SPECTRE, Trail, chaser, clawer, drawOne, drawTrail, faller, over, reach, stepSpectre, type Spectre } from './spectre';

export const SKRAEV = {
  health: BOSS_LIFE,
  walk: 46,
  /** Distância que ele procura manter entre um ataque e outro. */
  near: 62,
  rest: 0.6,
  stun: STUN,
  /** Golpe de garra, de perto. */
  clawHit: 0.12,
  clawEnd: 0.5,
  reach: 50,
  /** Asas abertas, com o espectro se soltando do corpo; na primeira vez dos dois juntos, mais demorado. */
  splitWindup: 1.4,
  callEnd: 0.2,
  /** Garras do futuro: quantas, de quanto em quanto tempo. */
  future: { every: 0.66, count: 4 },
  /** Passado atrás e futuro à frente: por quanto tempo o azul persegue e quando o dourado aparece. */
  both: { chase: 3.5, first: 0.8, every: 1, count: 3 },
  /** Com metade da vida, toda garra dele se repete no mesmo lugar, no passado. */
  echo: 0.5,
  /** Mergulho: agacha, some no alto, trava onde o alvo vai estar e cai ali. */
  crouch: 0.4,
  rise: 0.3,
  hover: 0.3,
  fall: 0.14,
  landEnd: 0.8,
  splash: 27,
  /** Três tempos: o quanto olha para trás, quanto depois dos espectros trava no presente e o espaço que cada um deixa a quem corria. */
  trio: { ago: 0.6, after: 0.5, gap: 52 },
  /** Com esta parte da vida ou menos, o tempo se parte e os dois espectros lutam juntos. */
  rageAt: 0.5,
};

const HALF = 20;
const HEIGHT = 58;
/** Do meio do rosto até a ponta do peitoral. */
const NECK = 21;
/** Com a tela deitada, a barra não cobre os espaços das lanças nem a pausa. */
const BAR = { left: 128, right: 98 };
/** Altura em que o corpo se junta, ao entrar. */
const HOVER = 4;
const ROAR = 1;
/** Um passo maior que isto é teletransporte, e não velocidade. */
const JUMP = 9;
/** Quanto o espectro se afasta do corpo ao se soltar. */
const PEEL = 34;

export interface SkraevHit<T> { kind: 'claw' | 'dive' | 'spectre'; victim: T; from: 1 | -1; x: number; y: number; spectre?: Spectre }
/** `split`: o tempo se partiu. Dos espectros: `call` se solta do corpo, `chase` sai atrás do rastro, `mark` avisa e `cut` corta. */
export type SkraevEvent =
  | { type: 'step' | 'roar' | 'claw' | 'crouch' | 'rise' | 'lock' | 'land' | 'split'; x: number; y: number }
  | { type: 'call' | 'chase' | 'mark' | 'cut'; x: number; y: number; tense: Tense };

type State = 'enter' | 'roar' | 'walk' | 'claw' | 'past' | 'future' | 'both' | 'dive' | 'stun' | 'dead';
type Attack = 'claw' | 'past' | 'future' | 'both' | 'dive';

/** Último chefe: o espectro do passado ataca onde o jogador esteve, o do futuro, onde ele vai estar, e o corpo, o presente. */
export class Skraev {
  x = 0;
  /** Volta atual: mais vida e mais velocidade. */
  level = 0;
  health = new Health(SKRAEV.health);
  chill = 0;
  facing: 1 | -1 = -1;
  spectres: Spectre[] = [];
  /** Por onde o jogador passou: é o que o espectro azul refaz. */
  readonly trail = new Trail();
  /** O tempo já se partiu: daqui em diante os dois espectros lutam juntos. */
  split = false;
  /** Altura em que está, no mergulho. */
  up = 0;
  /** Onde o mergulho vai cair, depois de travado. */
  spot: number | null = null;
  private state: State = 'enter';
  private time = 0;
  private wait = 0;
  private vx = 0;
  private flash = 0;
  private stride = 0;
  private clock = 0;
  private done = false;
  private made = 0;
  private before: Attack | null = null;
  private struck = new Set<unknown>();
  private pose: SkraevPose = POSES.rest;
  /** Alvo no passo anterior e a velocidade dele, para prever onde estará. */
  private seen: { who: unknown; x: number } | null = null;
  private speed = 0;
  /** Quanto ele corre mais que o mundo, neste passo. */
  private rate = 1;
  /** Espera antes de chamar os espectros. */
  private windup = 0.5;
  /** Quanto dura o aviso do ataque de agora. */
  private warn = 0.5;
  /** Este mergulho é o dos três tempos. */
  private trio = false;

  constructor(private random: () => number = Math.random) {}

  get alive() {
    return this.state !== 'dead';
  }

  /** No alto ninguém o toca. */
  get gone() {
    return this.up > 26;
  }

  /** Segundos desde que começou a entrar em cena, ou nulo se já luta. Entrando, ninguém o acerta. */
  get entry() {
    return this.state === 'enter' ? this.time : null;
  }

  get solid() {
    return this.alive && this.state !== 'enter' && this.up < 4;
  }

  /** Um golpe do próprio corpo está a caminho. */
  get clawing() {
    return (this.state === 'claw' && this.time > this.warn * 0.4) || (this.state === 'dive' && this.spot !== null && this.up > 0);
  }

  /** Os chifres com o astro, em cima do rosto: o ponto fraco. */
  get crown() {
    const [u, v] = skraevHead(this.pose);
    const [x, y] = [this.x + this.facing * u, -v - this.up];
    return { x0: x - 18, x1: x + 18, y0: y - 36, y1: y - 11 };
  }

  get box(): Target {
    const [u, v] = skraevHead(this.pose);
    const [x, y] = [this.x + this.facing * u, -v - this.up];
    const parts = [{ x0: x - 13, x1: x + 13, y0: y - 11, y1: y + NECK }, this.crown];
    return { x0: this.x - HALF, x1: this.x + HALF, y0: -HEIGHT - this.up, y1: -this.up, parts };
  }

  private get enraged() {
    return this.health.current <= this.health.max * SKRAEV.rageAt;
  }

  /** O tempo que ele chama agora: o relógio do cenário corre junto. */
  get tide(): Tense | 'both' | null {
    const { state } = this;
    if (state === 'past' || state === 'future' || state === 'both') return state;
    return state === 'dive' ? (this.trio ? 'both' : 'future') : null;
  }

  hide() {
    this.state = 'dead';
    this.time = 99;
    this.up = 0;
    this.spot = null;
    this.spectres = [];
    this.split = false;
    this.trail.clear();
  }

  /** O tempo se abre do lado da tela mais longe do alvo, e ele sai de dentro. */
  enter(target: number, width: number) {
    this.facing = target < width / 2 ? -1 : 1;
    this.x = this.facing < 0 ? width - margin(width) - 6 : margin(width) + 6;
    this.up = HOVER;
    this.health = new Health(lifeAt(SKRAEV.health, this.level));
    this.spectres = [];
    this.split = false;
    this.trail.clear();
    this.chill = this.vx = this.flash = this.stride = this.speed = 0;
    this.spot = this.seen = this.before = null;
    this.pose = POSES.up;
    this.wait = 0.4;
    this.become('enter');
  }

  /** Nos chifres ou no astro tira 2 de vida, de qualquer lado; no resto, 1. Só o parry perfeito interrompe o que ele faz. */
  hit(direction: number, power: number, y: number, x = this.x): { critical: boolean; destroyed: boolean } {
    const critical = touches(this.crown, x, y);
    this.health.damage(critical ? 2 : 1);
    this.flash = 0.09;
    this.vx = direction * power * 0.18;
    const destroyed = this.health.current === 0;
    if (destroyed) {
      this.become('dead');
      this.chill = 0;
      this.spectres = [];
      this.spot = null;
    }
    return { critical, destroyed };
  }

  freeze(direction: number) {
    this.chill = CHILL.time;
    return this.hit(direction, 45, 0);
  }

  /** Preso no gelo, só a vida perdida continua a se mostrar. */
  hold(dt: number) {
    this.flash = 0;
    this.health.update(dt);
  }

  /** O próprio golpe voltou contra ele: não fere, mas atordoa, e o ataque se perde, com os espectros. */
  punish(direction: number) {
    if (!this.alive) return;
    this.vx = direction * 160 * 0.18;
    this.spectres = [];
    this.become('stun');
  }

  step<T extends Prey>(dt: number, prey: readonly T[], width: number): { hits: SkraevHit<T>[]; events: SkraevEvent[] } {
    const hits: SkraevHit<T>[] = [];
    const events: SkraevEvent[] = [];
    this.flash -= dt;
    this.health.update(dt);
    const own = dt * (this.chill > 0 ? 1 - CHILL.slow : 1) * hasteAt(this.level);
    this.chill = Math.max(0, this.chill - dt);
    const alive = prey.filter((p) => p.alive !== false);
    const target = nearest(alive, this.x);
    this.rate = own / dt;
    this.watch(target, dt);
    // O rastro é sempre o do jogador: um ajudante parado não deixa caminho.
    this.trail.record(alive.find((p) => !p.helper) ?? null, dt);
    this.stepSpectres(own, alive, hits, events);

    this.vx *= Math.exp(-7 * dt);
    if (this.state !== 'enter') this.x = within(this.x + this.vx * dt, width);
    this.time += this.state === 'stun' || this.state === 'enter' ? dt : own;
    this.animate(own);
    const say = (type: 'step' | 'roar' | 'claw' | 'crouch' | 'rise' | 'lock' | 'land', x = this.x) => events.push({ type, x, y: 0 });

    const { state } = this;
    if (state === 'enter') {
      const { formed, land } = ENTRY.skraev;
      this.up = HOVER * (1 - between(this.time, formed, land) ** 2);
      if (!this.up) {
        this.become('roar');
        say('land');
        say('roar');
      }
    } else if (state === 'roar') {
      if (this.time >= ROAR) this.become('walk');
    } else if (state === 'stun') {
      // Derrubado do ar, cai ali mesmo.
      this.up = Math.max(0, this.up - 420 * dt);
      if (this.time >= SKRAEV.stun && !this.up) {
        this.wait = 0.3;
        this.become('walk');
      }
    } else if (state === 'claw') {
      const since = this.time - this.warn;
      if (since >= 0 && !this.done) {
        this.done = true;
        this.vx = this.facing * 70;
        say('claw');
        // O passado repete a garra no mesmo lugar, em cima de quem veio revidar.
        if (this.split) this.spectres.push(clawer('past', this.x + this.facing * SPECTRE.claw.far, this.facing, SKRAEV.echo));
      }
      if (since >= 0 && since < SKRAEV.clawHit) {
        const [a, b] = [this.x + this.facing * 6, this.x + this.facing * SKRAEV.reach];
        this.maul('claw', { x0: Math.min(a, b), x1: Math.max(a, b), y0: -46, y1: -2 }, alive, hits);
      } else if (since >= SKRAEV.clawHit + SKRAEV.clawEnd) this.finish();
    } else if (state === 'past' || state === 'future' || state === 'both') this.call(state, target, width, events);
    else if (state === 'dive') this.dive(target, alive, width, hits, events, say);
    else if (state === 'walk') this.walk(own, target, width, say, events);
    return { hits, events };
  }

  private become(state: State) {
    this.state = state;
    this.time = 0;
    this.warn = warning(this.random);
    this.done = false;
    this.made = 0;
    this.struck.clear();
    if (state !== 'dive') this.spot = null;
  }

  private finish() {
    this.wait = SKRAEV.rest;
    this.become('walk');
  }

  /** Acompanha a velocidade do alvo; um teletransporte não conta. */
  private watch(target: Prey | null, dt: number) {
    if (target && this.seen?.who === target) {
      const dx = target.x - this.seen.x;
      const v = Math.abs(dx) > JUMP ? 0 : dx / dt;
      this.speed += (v - this.speed) * (Math.abs(dx) > JUMP ? 1 : 1 - Math.exp(-22 * dt));
    } else this.speed = 0;
    this.seen = target && { who: target, x: target.x };
  }

  /** Onde o alvo estará daqui a `after` segundos, no ritmo dele. */
  private foresee(target: Prey, after: number, width: number) {
    return Math.max(TUNING.halfWidth, Math.min(width - TUNING.halfWidth, target.x + this.speed * after));
  }

  /** O dourado espera no ponto em que o alvo vai estar, de frente para ele. */
  private ambush(target: Prey, width: number, events: SkraevEvent[]) {
    const { delay, far } = SPECTRE.claw;
    const x = this.foresee(target, delay / this.rate, width);
    const ahead = Math.abs(this.speed) > 12 ? Math.sign(this.speed) : x < this.x ? -1 : 1;
    // Sem lugar além do ponto, ele espera do outro lado.
    const beyond = x + ahead * far;
    const facing = (beyond > 12 && beyond < width - 12 ? -ahead : ahead) as 1 | -1;
    this.spectres.push(clawer('future', x, facing, delay));
    events.push({ type: 'mark', x, y: 0, tense: 'future' });
  }

  private call(state: 'past' | 'future' | 'both', target: Prey | null, width: number, events: SkraevEvent[]) {
    const { future, both, callEnd } = SKRAEV;
    const since = this.time - this.windup;
    if (since < 0) return;
    if (state !== 'future' && !this.done) {
      this.done = true;
      this.spectres.push(chaser(this.x - PEEL, this.up, this.facing, state === 'both' ? both.chase : SPECTRE.chase.time));
      events.push({ type: 'chase', x: this.x - PEEL, y: -30, tense: 'past' });
    }
    const { first, every, count } = state === 'both' ? both : { first: 0, ...future };
    if (state !== 'past' && target && this.made < count && since >= first + this.made * every) {
      this.made++;
      this.ambush(target, width, events);
    }
    const last = state === 'future' ? (count - 1) * every + SPECTRE.claw.delay : SPECTRE.chase.fly + (state === 'both' ? both.chase : SPECTRE.chase.time);
    if (since >= last + callEnd) this.finish();
  }

  private dive<T extends Prey>(target: T | null, prey: T[], width: number, hits: SkraevHit<T>[], events: SkraevEvent[], say: (type: 'rise' | 'lock' | 'land', x?: number) => void) {
    const { crouch, rise, hover, fall, landEnd, splash, trio } = SKRAEV;
    const locked = this.warn;
    const t = this.time - crouch;
    if (t < 0) return;
    if (this.made === 0) {
      this.made = 1;
      say('rise');
    }
    // Primeiro o passado e o futuro, dos dois lados de quem corre; depois ele, no presente.
    if (this.trio && this.made === 1 && t >= rise + hover) {
      this.made = 2;
      const { delay, drop } = SPECTRE.fall;
      if (target) {
        const way = Math.abs(this.speed) > 12 ? Math.sign(this.speed) : 0;
        const [past, future] = [this.trail.at(trio.ago)?.x ?? target.x, this.foresee(target, (delay + drop) / this.rate, width)];
        // Correndo, o presente é o vão entre os dois; parado, os três são o mesmo lugar.
        const apart = (x: number, side: number) => (way ? Math.max(8, Math.min(width - 8, target.x + side * Math.max(trio.gap, (x - target.x) * side))) : x);
        this.plunge('past', apart(past, -way), target, events);
        this.plunge('future', apart(future, way), target, events);
      }
    }
    const lock = rise + hover + (this.trio ? trio.after : 0);
    if (t < rise) this.up = HIGH * (t / rise) ** 2;
    else if (t < lock) this.up = HIGH;
    else if (t < lock + locked + fall) {
      if (this.spot === null) {
        const x = !target ? this.x : this.trio ? target.x : this.foresee(target, (locked + fall) / this.rate, width);
        this.spot = within(x, width);
        this.facing = target && target.x < this.spot ? -1 : target ? 1 : this.facing;
        this.x = this.spot;
        say('lock', this.spot);
      }
      this.up = HIGH * (1 - Math.max(0, (t - lock - locked) / fall));
      if (this.up < 70) this.maul('dive', { x0: this.x - HALF, x1: this.x + HALF, y0: -this.up - 34, y1: -this.up }, prey, hits);
    } else {
      this.up = 0;
      if (!this.done) {
        this.done = true;
        say('land');
        this.maul('dive', { x0: this.x - splash, x1: this.x + splash, y0: -26, y1: 0 }, prey, hits);
      }
      if (t > lock + locked + fall + 0.1) this.spot = null;
      if (t >= lock + locked + fall + landEnd) this.finish();
    }
  }

  private plunge(tense: Tense, x: number, target: Prey | null, events: SkraevEvent[]) {
    this.spectres.push(faller(tense, x, target && target.x < x ? -1 : 1));
    events.push({ type: 'mark', x, y: 0, tense });
  }

  private walk(own: number, target: Prey | null, width: number, say: (type: 'step' | 'crouch') => void, events: SkraevEvent[]) {
    if (!target) return;
    this.wait -= own;
    const dx = target.x - this.x;
    if (Math.abs(dx) > 6) this.facing = dx > 0 ? 1 : -1;
    const gap = Math.abs(dx);
    if (this.wait <= 0) {
      const attack = this.choose(gap);
      this.before = attack;
      this.become(attack);
      this.trio = attack === 'dive' && this.split;
      if (attack === 'dive') say('crouch');
      if (attack === 'dive' || attack === 'claw') return;
      this.windup = this.warn;
      if (attack === 'both' && !this.split) {
        this.split = true;
        this.windup = SKRAEV.splitWindup;
        events.push({ type: 'split', x: this.x, y: -60 });
      }
      for (const tense of ['past', 'future'] as const) if (attack === tense || attack === 'both') events.push({ type: 'call', x: this.x, y: -60, tense });
      return;
    }
    const off = gap - SKRAEV.near;
    if (Math.abs(off) < 6) return;
    const from = Math.floor(this.stride / Math.PI);
    const to = within(this.x + this.facing * Math.sign(off) * SKRAEV.walk * own, width);
    const moved = to - this.x;
    this.x = to;
    if (!moved) return;
    this.stride += (moved * this.facing) / 6;
    if (Math.floor(this.stride / Math.PI) !== from) say('step');
  }

  /** Nunca o mesmo ataque duas vezes seguidas. Assim que perde metade da vida, o tempo se parte. */
  private choose(gap: number): Attack {
    if (this.enraged && !this.split) return 'both';
    const odds: [Attack, number][] = [
      ['claw', gap < SKRAEV.near + 7 ? 5 : 0],
      ['past', this.split ? 1 : 3],
      ['future', this.split ? 1.5 : 3],
      ['dive', this.split ? 3.5 : 3],
      ['both', this.split ? 4 : 0],
    ];
    const open = odds.filter(([name, odd]) => odd > 0 && name !== this.before);
    let roll = this.random() * open.reduce((sum, [, odd]) => sum + odd, 0);
    for (const [name, odd] of open) if ((roll -= odd) < 0) return name;
    return open[0]![0];
  }

  private maul<T extends Prey>(kind: 'claw' | 'dive', area: Box, prey: T[], hits: SkraevHit<T>[]) {
    for (const victim of prey) {
      if (this.struck.has(victim) || !overlap(area, victim.box)) continue;
      this.struck.add(victim);
      const { y0, y1 } = victim.box;
      hits.push({ kind, victim, from: this.x > victim.x ? 1 : -1, x: victim.x, y: (y0 + y1) / 2 });
    }
  }

  private stepSpectres<T extends Prey>(own: number, prey: T[], hits: SkraevHit<T>[], events: SkraevEvent[]) {
    for (const s of this.spectres) {
      if (stepSpectre(s, own, this.trail, this.rate)) events.push({ type: 'cut', x: s.x, y: -s.up, tense: s.tense });
      const area = reach(s);
      if (!area) continue;
      for (const victim of prey) {
        const last = s.struck.get(victim);
        // Quem aparou a perseguição tem um instante para sair da frente dela.
        if (last !== undefined && (s.act !== 'chase' || s.age - last < SPECTRE.chase.again)) continue;
        if (!overlap(area, victim.box)) continue;
        s.struck.set(victim, s.age);
        const { y0, y1 } = victim.box;
        hits.push({ kind: 'spectre', victim, from: s.x > victim.x ? 1 : -1, x: victim.x, y: (y0 + y1) / 2, spectre: s });
      }
    }
    this.spectres = this.spectres.filter((s) => !over(s));
  }

  private animate(dt: number) {
    this.clock += dt;
    const [target, speed] = this.aim();
    const k = 1 - Math.exp(-speed * dt);
    const mix = (a: number, b: number) => a + (b - a) * k;
    const arm = (a: SkraevPose['near'], b: SkraevPose['near']) => a.map((n, i) => mix(n, b[i]!)) as unknown as SkraevPose['near'];
    const p = this.pose;
    this.pose = {
      near: arm(p.near, target.near), far: arm(p.far, target.far),
      dip: mix(p.dip, target.dip), lean: mix(p.lean, target.lean), nod: mix(p.nod, target.nod), tuck: mix(p.tuck, target.tuck),
    };
  }

  /** Pose do momento e a rapidez com que o corpo chega nela. */
  private aim(): [pose: SkraevPose, speed: number] {
    const { state, time } = this;
    if (state === 'dead') return time < 0.35 ? [POSES.stun, 14] : [POSES.fallen, 8];
    if (state === 'stun') return [POSES.stun, 30];
    if (state === 'enter') return [POSES.up, 12];
    if (state === 'roar') return [{ ...POSES.call, nod: POSES.call.nod + Math.sin(time * 50) }, 10];
    if (state === 'claw') {
      const since = time - this.warn;
      return since < 0 ? [POSES.raise, 32] : since < 0.34 ? [POSES.swipe, 40] : [POSES.rest, 8];
    }
    if (state === 'past' || state === 'future' || state === 'both') {
      return [{ ...POSES.call, nod: POSES.call.nod + Math.sin(time * 26) * 0.8 }, 26];
    }
    if (state === 'dive') {
      const t = time - SKRAEV.crouch;
      if (t < 0) return [POSES.crouch, 32];
      const lock = SKRAEV.rise + SKRAEV.hover + (this.trio ? SKRAEV.trio.after : 0);
      if (t < lock) return [POSES.up, 30];
      if (this.up > 0) return [POSES.dive, 40];
      return t < lock + this.warn + SKRAEV.fall + SKRAEV.landEnd * 0.7 ? [POSES.landed, 40] : [POSES.rest, 8];
    }
    // Andando, o corpo desliza e o manto balança.
    return [{ ...POSES.rest, lean: Math.sin(this.stride) * 1.6 }, 9];
  }

  draw(plot: Plot, groundY: number) {
    const dead = !this.alive;
    const gone = dead ? (this.time - 1.6) / 0.9 : 0;
    if (gone >= 1) return;
    const { state } = this;
    if (state === 'enter') {
      this.drawEntry(plot, groundY);
      return;
    }
    const since = state === 'claw' ? this.time - this.warn : -1;
    const tint = this.flash > 0 ? () => '#e0525a' : this.chill > 0 ? (color: string) => frost(color, 0.45) : null;
    const dazed = dead || state === 'stun';
    drawSkraev(plot, this.x, groundY, this.facing, {
      ...this.pose,
      time: this.clock,
      // Partido o tempo, ele nunca mais apaga as duas cores.
      glow: this.tide ?? (this.split ? 'both' : null),
      dazed,
      sweep: since >= 0 && since < 0.24 ? since / 0.24 : null,
    }, tint, this.up, Math.max(0, gone));
    this.drawPeel(plot, groundY);
    // Na ponta da asa que vai descer.
    if (state === 'claw') drawGlint(plot, this.x + this.facing * this.pose.near[2], groundY - this.up - this.pose.near[3], -since);
    if (state === 'stun') {
      const [u, v] = skraevHead(this.pose);
      drawStars(plot, this.x + this.facing * u, groundY - this.up - v - 36, SKRAEV.stun - this.time);
    }
  }

  private drawEntry(plot: Plot, groundY: number) {
    const { time, clock } = this;
    const { dial, eyes, eyes2, form, formed } = ENTRY.skraev;
    const [u, v] = skraevHead(this.pose);
    const [x, y] = [this.x + this.facing * u, groundY - this.up - v];
    const [a, b] = [TENSE.future, TENSE.past].map(({ dark, color, light }) => [dark, color, light] as const) as [readonly [string, string, string], readonly [string, string, string]];
    // Uma pose por vez, enquanto só há o relógio na tela.
    prepareSpectre(Math.floor(time / 0.3));
    if (time < formed) drawDial(plot, x, y - SKRAEV_CLOCK, between(time, 0, dial), time, a, b);
    if (time >= form) drawSkraev(plot, this.x, groundY, this.facing, { ...this.pose, time: clock, glow: null, dazed: false, sweep: null }, null, this.up, 1 - between(time, form, formed));
    // Os olhos chegam antes do corpo: primeiro os grandes, depois os pequenos.
    if (time >= formed) return;
    drawEyes(plot, x, y - 1, between(time, eyes, eyes + 0.2), 8, 3, TENSE.past.light, TENSE.past.dark);
    drawEyes(plot, x, y - 4, between(time, eyes2, eyes2 + 0.2), 6, 2, TENSE.past.light, TENSE.past.dark);
  }

  /** Chamando, cada espectro se solta para o seu lado: o passado para trás, o futuro para a frente. */
  private drawPeel(plot: Plot, groundY: number) {
    const { state, time, windup } = this;
    if ((state !== 'past' && state !== 'future' && state !== 'both') || time >= windup + 0.25) return;
    const k = Math.min(1, time / windup);
    const off = PEEL * k * k * (3 - 2 * k);
    for (const tense of ['past', 'future'] as const) {
      if (state !== 'both' && state !== tense) continue;
      // O azul sai dali para perseguir; o dourado se desfaz para reaparecer adiante.
      if (tense === 'past' && time >= windup) continue;
      drawSpectre(plot, this.x + (tense === 'past' ? -off : off), groundY, this.facing, tense, { pose: 'call', time: this.clock, near: 0.2 + k * 0.4, gone: Math.max(0, (time - windup) / 0.25) }, this.up);
    }
  }

  /** As marcas e os espectros. `ghost` desenha a silhueta do alvo ali, na cor do tempo; quanto maior `near`, de 0 a 1, mais perto do corte. */
  drawThreats(plot: Plot, groundY: number, ghost: (x: number, y: number, tense: Tense, near: number) => void) {
    /** As beiradas do golpe no chão, que se fecham até a hora do corte. */
    const brackets = (x: number, near: number, color: string, light: string, reach = SKRAEV.splash) => {
      const half = Math.round(reach + (1 - near) * 22);
      for (const side of [1, -1]) for (let i = 0; i < 5; i++) for (let k = 0; k < 5 - i; k++) plot(Math.round(x) + side * (half - i), groundY - 1 - k, k === 4 - i ? light : color);
    };
    if (this.spot !== null && this.up > 0) {
      const { crouch, rise, hover, fall, trio } = SKRAEV;
      const locked = this.warn;
      const near = Math.max(0, Math.min(1, (this.time - crouch - rise - hover - (this.trio ? trio.after : 0)) / (locked + fall)));
      if (this.trio) brackets(this.spot, near, '#d0d0ee', '#ffffff');
      else {
        // O futuro já o mostra caído ali.
        drawSpectre(plot, this.spot, groundY, this.facing, 'future', { pose: 'landed', time: this.clock, near: near * 0.7, gone: 1 - Math.min(1, near * 3) });
        brackets(this.spot, near, TENSE.future.color, TENSE.future.light);
      }
    }
    for (const s of this.spectres) {
      const near = s.age / s.from;
      if (s.act === 'chase') drawTrail(plot, this.trail, s, groundY);
      if (s.act === 'fall' && s.up > 0) {
        ghost(s.x, 0, s.tense, Math.min(1, near));
        brackets(s.x, Math.min(1, near), TENSE[s.tense].color, TENSE[s.tense].light);
      }
      drawOne(plot, s, groundY, this.clock);
      if (s.act !== 'claw' || near >= 1) continue;
      if (s.tense === 'future') ghost(s.x, 0, 'future', near);
      brackets(s.x, near, TENSE[s.tense].color, TENSE[s.tense].light, SPECTRE.claw.half);
    }
  }

  /** Os pontos do corpo caído, para virarem a arma dele. */
  ashes(): { x: number; y: number; color: string }[] {
    const points: { x: number; y: number; color: string }[] = [];
    this.draw((x, y, color) => points.push({ x, y, color }), 0);
    return points;
  }

  /** Conta o tempo caído, para ele desabar e sumir. */
  rot(dt: number) {
    if (this.alive) return;
    this.time += dt;
    this.flash -= dt;
    this.up = Math.max(0, this.up - 420 * dt);
    this.animate(dt);
    this.health.update(dt);
  }

  /** Meio da barra de vida, sempre inteira na tela. */
  barX(width: number) {
    const x = this.health.barX(this.x, width);
    return Math.max(BAR.left, Math.min(width - BAR.right, x));
  }

  get barTop() {
    return -102;
  }

  drawBar(plot: Plot, groundY: number, width: number) {
    if (this.entry !== null) return;
    if (!this.alive && this.time > 0.6) return;
    this.health.draw(plot, this.barX(width), groundY + this.barTop, 'boss');
  }
}

/** Sempre sobra espaço para o pinguim entre ele e a parede. */
const margin = (width: number) => Math.min(width / 2, HALF + TUNING.halfWidth * 2 + 2);
const within = (x: number, width: number) => Math.max(margin(width), Math.min(width - margin(width), x));
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
