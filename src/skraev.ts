import { nearest, type Prey } from './bear';
import { ENTRY, between, drawDial, drawEyes } from './entrance';
import { Health } from './health';
import type { Plot } from './penguin';
import { TUNING, type Box, type Target } from './player';
import { BOSS_LIFE, hasteAt, lifeAt } from './run';
import { SKRAEV_POSES as POSES, TENSE, drawRend, drawSkraev, skraevHead, SKRAEV_CLOCK, type SkraevPose, type Tense } from './skraev-art';
import { CHILL, drawStars, frost } from './snowman';

export const SKRAEV = {
  health: BOSS_LIFE,
  walk: 46,
  /** Distância que ele procura manter entre um ataque e outro. */
  near: 62,
  rest: 0.6,
  stun: 0.2,
  /** Golpe de garra, de perto. */
  clawWindup: 0.44,
  clawHit: 0.12,
  clawEnd: 0.5,
  reach: 50,
  /** Asas abertas chamando o tempo, antes do primeiro rasgo e depois do último. */
  callWindup: 0.45,
  callEnd: 0.5,
  /** Mergulho: agacha, some no alto, trava onde o alvo vai estar e cai ali. */
  crouch: 0.4,
  rise: 0.3,
  hover: 0.3,
  locked: 0.42,
  fall: 0.14,
  landEnd: 0.8,
  splash: 27,
  /** Com esta parte da vida ou menos, chama os dois tempos de uma vez. */
  rageAt: 0.5,
};

/**
 * Rasgos no tempo. O do passado abre onde o alvo estava quando foi marcado; o do futuro, onde ele
 * estará se continuar como está. Entre a marca e o corte, só a silhueta dele avisa.
 */
export const REND = {
  past: { delay: 0.55, every: 0.22, count: 5 },
  future: { delay: 0.55, every: 0.4, count: 4 },
  both: { delay: 0.58, every: 0.27, count: 7 },
  hit: 0.1,
  fade: 0.26,
  half: 13,
  height: 30,
};

const HALF = 20;
const HEIGHT = 58;
/** Fora da tela, mesmo com ela em pé. */
const HIGH = 320;
/** Altura em que o corpo se junta, ao entrar. */
const HOVER = 12;
const ROAR = 1;
/** Um passo maior que isto é teletransporte, e não velocidade. */
const JUMP = 9;

export interface Rend { x: number; y: number; tense: Tense; delay: number; age: number; spent: boolean; struck: Set<unknown> }
export interface SkraevHit<T> { kind: 'claw' | 'dive' | 'rend'; victim: T; from: 1 | -1; x: number; y: number; rend?: Rend }
export type SkraevEvent =
  | { type: 'step' | 'roar' | 'claw' | 'crouch' | 'rise' | 'lock' | 'land'; x: number; y: number }
  | { type: 'call' | 'mark' | 'rend'; x: number; y: number; tense: Tense };

type State = 'enter' | 'roar' | 'walk' | 'claw' | 'past' | 'future' | 'both' | 'dive' | 'stun' | 'dead';
type Attack = 'claw' | 'past' | 'future' | 'both' | 'dive';

/** Último chefe: ataca onde o jogador esteve e onde ele vai estar. */
export class Skraev {
  x = 0;
  /** Volta atual: mais vida e mais velocidade. */
  level = 0;
  health = new Health(SKRAEV.health);
  chill = 0;
  facing: 1 | -1 = -1;
  rends: Rend[] = [];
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
    return (this.state === 'claw' && this.time > SKRAEV.clawWindup * 0.4) || (this.state === 'dive' && this.spot !== null && this.up > 0);
  }

  get box(): Target {
    const [u, v] = skraevHead(this.pose);
    const [x, y] = [this.x + this.facing * u, -v - this.up];
    // O rosto e, em cima dele, os chifres com o astro.
    const parts = [{ x0: x - 13, x1: x + 13, y0: y - 11, y1: y + 11 }, { x0: x - 23, x1: x + 23, y0: y - 44, y1: y - 11 }];
    return { x0: this.x - HALF, x1: this.x + HALF, y0: -HEIGHT - this.up, y1: -this.up, parts };
  }

  private get enraged() {
    return this.health.current <= this.health.max * SKRAEV.rageAt;
  }

  hide() {
    this.state = 'dead';
    this.time = 99;
    this.up = 0;
    this.spot = null;
    this.rends = [];
  }

  /** O tempo se abre do lado da tela mais longe do alvo, e ele sai de dentro. */
  enter(target: number, width: number) {
    this.facing = target < width / 2 ? -1 : 1;
    this.x = this.facing < 0 ? width - margin(width) - 6 : margin(width) + 6;
    this.up = HOVER;
    this.health = new Health(lifeAt(SKRAEV.health, this.level));
    this.rends = [];
    this.chill = this.vx = this.flash = this.stride = this.speed = 0;
    this.spot = this.seen = this.before = null;
    this.pose = POSES.up;
    this.wait = 0.4;
    this.become('enter');
  }

  /** Na cabeça tira 2 de vida; no resto, 1. Só o parry perfeito interrompe o que ele faz. */
  hit(direction: number, power: number, y: number, x = this.x): { critical: boolean; destroyed: boolean } {
    const [u, v] = skraevHead(this.pose);
    const critical = y < 0 && Math.abs(x - this.x - this.facing * u) < 14 && Math.abs(-y - this.up - v) < 12;
    this.health.damage(critical ? 2 : 1);
    this.flash = 0.09;
    this.vx = direction * power * 0.18;
    const destroyed = this.health.current === 0;
    if (destroyed) {
      this.become('dead');
      this.chill = 0;
      this.rends = [];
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

  /** O próprio golpe voltou contra ele: dano e atordoamento no mesmo instante. */
  punish(direction: number) {
    const result = this.hit(direction, 160, 0);
    if (this.alive) this.become('stun');
    return result;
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
    this.watch(target, dt);
    this.stepRends(own, alive, hits, events);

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
      const since = this.time - SKRAEV.clawWindup;
      if (since >= 0 && !this.done) {
        this.done = true;
        this.vx = this.facing * 70;
        say('claw');
        // Enfurecido, a garra corta de novo no futuro de quem recuou.
        if (this.enraged && target) this.mark('future', target, REND.future.delay, width, events);
      }
      if (since >= 0 && since < SKRAEV.clawHit) {
        const [a, b] = [this.x + this.facing * 6, this.x + this.facing * SKRAEV.reach];
        this.maul('claw', { x0: Math.min(a, b), x1: Math.max(a, b), y0: -46, y1: -2 }, alive, hits);
      } else if (since >= SKRAEV.clawHit + SKRAEV.clawEnd) this.finish();
    } else if (state === 'past' || state === 'future' || state === 'both') this.call(state, target, width, events);
    else if (state === 'dive') this.dive(target, alive, width, hits, say);
    else if (state === 'walk') this.walk(own, target, width, say, events);
    return { hits, events };
  }

  private become(state: State) {
    this.state = state;
    this.time = 0;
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

  private mark(tense: Tense, target: Prey, delay: number, width: number, events: SkraevEvent[]) {
    const x = tense === 'past' ? target.x : this.foresee(target, delay, width);
    // O passado guarda também a altura; o futuro espera por ele no chão.
    const y = tense === 'past' ? target.box.y1 : 0;
    this.rends.push({ x, y, tense, delay, age: 0, spent: false, struck: new Set() });
    events.push({ type: 'mark', x, y, tense });
  }

  private call(state: 'past' | 'future' | 'both', target: Prey | null, width: number, events: SkraevEvent[]) {
    const { delay, every, count } = REND[state];
    const since = this.time - SKRAEV.callWindup;
    if (target && since >= this.made * every && this.made < count) {
      const tense = state === 'both' ? (this.made % 2 ? 'past' : 'future') : state;
      this.made++;
      this.mark(tense, target, delay, width, events);
    }
    if (since >= (count - 1) * every + SKRAEV.callEnd) this.finish();
  }

  private dive<T extends Prey>(target: T | null, prey: T[], width: number, hits: SkraevHit<T>[], say: (type: 'rise' | 'lock' | 'land', x?: number) => void) {
    const { crouch, rise, hover, locked, fall, landEnd, splash } = SKRAEV;
    const t = this.time - crouch;
    if (t < 0) return;
    if (this.made === 0) {
      this.made = 1;
      say('rise');
    }
    if (t < rise) this.up = HIGH * (t / rise) ** 2;
    else if (t < rise + hover) this.up = HIGH;
    else if (t < rise + hover + locked + fall) {
      if (this.spot === null) {
        const x = target ? this.foresee(target, locked + fall, width) : this.x;
        this.spot = within(x, width);
        this.facing = target && target.x < this.spot ? -1 : target ? 1 : this.facing;
        this.x = this.spot;
        say('lock', this.spot);
      }
      this.up = HIGH * (1 - Math.max(0, (t - rise - hover - locked) / fall));
      if (this.up < 70) this.maul('dive', { x0: this.x - HALF, x1: this.x + HALF, y0: -this.up - 34, y1: -this.up }, prey, hits);
    } else {
      this.up = 0;
      if (!this.done) {
        this.done = true;
        say('land');
        this.maul('dive', { x0: this.x - splash, x1: this.x + splash, y0: -26, y1: 0 }, prey, hits);
      }
      if (t > rise + hover + locked + fall + 0.1) this.spot = null;
      if (t >= rise + hover + locked + fall + landEnd) this.finish();
    }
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
      if (attack === 'dive') say('crouch');
      else if (attack !== 'claw') events.push({ type: 'call', x: this.x, y: -60, tense: attack === 'past' ? 'past' : 'future' });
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

  /** Nunca o mesmo ataque duas vezes seguidas. */
  private choose(gap: number): Attack {
    const odds: [Attack, number][] = [
      ['claw', gap < SKRAEV.near + 7 ? 5 : 0],
      ['past', this.enraged ? 1.5 : 3],
      ['future', this.enraged ? 1.5 : 3],
      ['dive', 3],
      ['both', this.enraged ? 4 : 0],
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

  private stepRends<T extends Prey>(own: number, prey: T[], hits: SkraevHit<T>[], events: SkraevEvent[]) {
    for (const r of this.rends) {
      const before = r.age;
      r.age += own;
      if (before < r.delay && r.age >= r.delay) events.push({ type: 'rend', x: r.x, y: r.y, tense: r.tense });
      if (r.spent || r.age < r.delay || r.age > r.delay + REND.hit) continue;
      const area = { x0: r.x - REND.half, x1: r.x + REND.half, y0: r.y - REND.height, y1: r.y };
      for (const victim of prey) {
        if (r.struck.has(victim) || !overlap(area, victim.box)) continue;
        r.struck.add(victim);
        const { y0, y1 } = victim.box;
        hits.push({ kind: 'rend', victim, from: r.x > victim.x ? 1 : -1, x: victim.x, y: (y0 + y1) / 2, rend: r });
      }
    }
    this.rends = this.rends.filter((r) => r.age < r.delay + REND.fade);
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
      const since = time - SKRAEV.clawWindup;
      return since < 0 ? [POSES.raise, 14] : since < 0.34 ? [POSES.swipe, 40] : [POSES.rest, 8];
    }
    if (state === 'past' || state === 'future' || state === 'both') {
      const { every, count } = REND[state];
      return time - SKRAEV.callWindup < (count - 1) * every + 0.1 ? [{ ...POSES.call, nod: POSES.call.nod + Math.sin(time * 26) * 0.8 }, 10] : [POSES.rest, 8];
    }
    if (state === 'dive') {
      const t = time - SKRAEV.crouch;
      if (t < 0) return [POSES.crouch, 14];
      if (t < SKRAEV.rise + SKRAEV.hover) return [POSES.up, 30];
      if (this.up > 0) return [POSES.dive, 40];
      return this.time < SKRAEV.crouch + SKRAEV.rise + SKRAEV.hover + SKRAEV.locked + SKRAEV.fall + SKRAEV.landEnd * 0.7 ? [POSES.landed, 40] : [POSES.rest, 8];
    }
    return [POSES.rest, 9];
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
    const since = state === 'claw' ? this.time - SKRAEV.clawWindup : -1;
    const tint = this.flash > 0 ? () => '#e0525a' : this.chill > 0 ? (color: string) => frost(color, 0.45) : null;
    const dazed = dead || state === 'stun';
    drawSkraev(plot, this.x, groundY, this.facing, {
      ...this.pose,
      time: this.clock,
      glow: state === 'both' || state === 'future' || state === 'past' ? state : state === 'dive' ? 'future' : null,
      dazed,
      sweep: since >= 0 && since < 0.24 ? since / 0.24 : null,
    }, tint, this.up, Math.max(0, gone));
    if (state === 'stun') {
      const [u, v] = skraevHead(this.pose);
      drawStars(plot, this.x + this.facing * u, groundY - this.up - v - 18, SKRAEV.stun - this.time);
    }
  }

  private drawEntry(plot: Plot, groundY: number) {
    const { time, clock } = this;
    const { dial, eyes, eyes2, form, formed } = ENTRY.skraev;
    const [u, v] = skraevHead(this.pose);
    const [x, y] = [this.x + this.facing * u, groundY - this.up - v];
    const [a, b] = [TENSE.future, TENSE.past].map(({ dark, color, light }) => [dark, color, light] as const) as [readonly [string, string, string], readonly [string, string, string]];
    if (time < formed) drawDial(plot, x, y - SKRAEV_CLOCK, between(time, 0, dial), time, a, b);
    if (time >= form) drawSkraev(plot, this.x, groundY, this.facing, { ...this.pose, time: clock, glow: null, dazed: false, sweep: null }, null, this.up, 1 - between(time, form, formed));
    // Os olhos chegam antes do corpo: primeiro os grandes, depois os pequenos.
    if (time >= formed) return;
    drawEyes(plot, x, y - 1, between(time, eyes, eyes + 0.2), 5, 4, TENSE.past.light, TENSE.past.dark);
    drawEyes(plot, x, y - 7, between(time, eyes2, eyes2 + 0.2), 9, 3, TENSE.past.light, TENSE.past.dark);
  }

  /**
   * As marcas e os rasgos. `ghost` desenha a silhueta do alvo ali, na cor do tempo; quanto maior `near`,
   * de 0 a 1, mais perto do corte.
   */
  drawThreats(plot: Plot, groundY: number, ghost: (x: number, y: number, tense: Tense, near: number) => void) {
    if (this.spot !== null) {
      const { crouch, rise, hover, locked, fall, splash } = SKRAEV;
      const near = Math.max(0, Math.min(1, (this.time - crouch - rise - hover) / (locked + fall)));
      if (this.up > 0) {
        ghost(this.spot, 0, 'future', near);
        // As beiradas da queda se fecham até onde ele cai.
        const half = Math.round(splash + (1 - near) * 22);
        for (const side of [1, -1]) for (let i = 0; i < 5; i++) for (let k = 0; k < 5 - i; k++) plot(Math.round(this.spot) + side * (half - i), groundY - 1 - k, k === 4 - i ? TENSE.future.light : TENSE.future.color);
      }
    }
    for (const r of this.rends) {
      if (r.age < r.delay) ghost(r.x, r.y, r.tense, r.age / r.delay);
      else drawRend(plot, r.x, groundY + r.y, r.tense, (r.age - r.delay) / REND.fade);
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
    return this.health.barX(this.x, width);
  }

  get barTop() {
    return -76;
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
