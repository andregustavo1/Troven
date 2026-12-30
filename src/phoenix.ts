import { warning } from './pace';
import { drawGlint } from './glint';
import { nearest, type Prey } from './bear';
import { ENTRY, between } from './entrance';
import { hash, lerp } from './flame';
import { Health, STUN } from './health';
import type { Plot } from './penguin';
import { FIRE, ROYAL, PIVOT, drawEgg, drawPhoenix, drawPillar, phoenixCells, phoenixHead, type Form, type PhoenixPose } from './phoenix-art';
import { TUNING, type Box, type Target } from './player';
import { BOSS_LIFE, hasteAt, lifeAt } from './run';
import { CHILL, drawStars, frost } from './snowman';
import { mix } from './spear';

export const PHOENIX = {
  /** Cada uma das duas vidas. */
  health: BOSS_LIFE,
  /** Altura do peito no voo, e a velocidade com que plana de um lado ao outro. */
  hover: 66,
  glide: 100,
  /** Distância do alvo de onde ela gosta de investir. */
  aside: 74,
  rest: { royal: 0.95, fire: 0.6 },
  stun: STUN,
  /** Investida: ergue-se mirando, trava onde vai passar e desce. */
  aim: 0.36,
  again: 0.16,
  speed: 430,
  /** Rasante: até onde segue rente ao chão depois do ponto travado. */
  skim: 62,
  low: 15,
  /** Pousada, depois de bater no chão: a hora de acertar. */
  landed: 0.8,
  splash: 25,
  stand: 19,
  /** Bolas de fogo cuspidas no céu. */
  spitEvery: 0.13,
  spitEnd: 0.45,
  balls: 6,
  /** Chance de emendar outra investida depois de um rasante, em chamas. */
  chain: 0.6,
};

/** Bola de fogo: sobe, some no alto e cai onde a marca avisou. */
export const FIREBALL = { up: 430, away: 0.5, warn: 0.8, fall: 380, half: 13, height: 20, hit: 0.1, fade: 0.55 };

/** Instantes do renascimento, em segundos: cai, estilhaça, os cacos viram brasa, o ovo pulsa e estoura. */
export const REBIRTH = { crash: 0.5, shatter: 0.95, ember: 1.45, egg: 2.1, beats: [2.75, 3.15, 3.45, 3.65], burst: 3.85, cry: 4.55, end: 5.2 };

const HALF = 15;
const EGG = 44;
/** Muito acima da tela. */
const SKY = -330;

export interface Fireball {
  x: number; y: number; land: number; age: number;
  phase: 'up' | 'fall' | 'burst' | 'back';
  spent: boolean; struck: Set<unknown>;
}
export interface PhoenixHit<T> { kind: 'dive' | 'splash' | 'ball'; victim: T; from: 1 | -1; x: number; y: number; ball?: Fireball }
export type PhoenixEvent = { type: 'cry' | 'flap' | 'aim' | 'lock' | 'dive' | 'skim' | 'land' | 'charge' | 'spit' | 'mark' | 'burst' | 'returned' | 'crash' | 'shatter' | 'ember' | 'beat' | 'blaze' | 'reborn'; x: number; y: number; power?: number };

type State = 'enter' | 'fly' | 'aim' | 'dive' | 'sweep' | 'land' | 'spit' | 'stun' | 'rebirth' | 'dead';
type Attack = 'dive' | 'sweep' | 'spit';

const POSES = {
  aim: { tilt: -0.5, near: -0.35, far: 0.35, lag: 0 },
  dive: { tilt: -1.45, near: 1.7, far: 2.6, lag: 0 },
  skim: { tilt: -0.8, near: 0.55, far: -0.4, lag: 0.1 },
  landed: { tilt: 0.05, near: 1.05, far: -1, lag: -0.2 },
  charge: { tilt: 0.2, near: 0.9, far: -0.9, lag: -0.1 },
  spit: { tilt: 0.45, near: 0.1, far: -0.1, lag: 0.15 },
  open: { tilt: 0.3, near: 0, far: 0, lag: 0 },
  shut: { tilt: 0.5, near: 1.75, far: -1.9, lag: 0 },
  stun: { tilt: -0.45, near: 1.2, far: -1.3, lag: 0.4 },
} satisfies Record<string, PhoenixPose>;

/** Um caco do corpo em cinzas, no caminho até virar o ovo. */
interface Shard { u: number; v: number; color: string; rest: number; spin: number; late: number }

/** Fênix: sobrevoa e investe de cima para baixo; ao morrer, renasce em chamas, com outra forma. */
export class Phoenix {
  x = 0;
  /** Volta atual: mais vida e mais velocidade. */
  level = 0;
  health = new Health(PHOENIX.health);
  chill = 0;
  facing: 1 | -1 = -1;
  form: Form = 'royal';
  /** Altura do peito. */
  up = PHOENIX.hover;
  /** Onde a investida vai chegar, depois de travada. */
  spot: number | null = null;
  balls: Fireball[] = [];
  /** Até que altura a barra de vida pode subir sem entrar nos ícones do alto da tela. */
  room = 104;
  private state: State = 'enter';
  private time = 0;
  private wait = 0;
  private vx = 0;
  private flash = 0;
  private clock = 0;
  private beat = 0;
  private side: 1 | -1 = 1;
  private plan: Attack = 'dive';
  private before: Attack[] = [];
  private quick = false;
  private made = 0;
  private struck = new Set<unknown>();
  private pose: PhoenixPose = POSES.open;
  private shards: Shard[] = [];

  /** Quanto dura o aviso do ataque de agora. */
  private warn = 0.5;

  constructor(private random: () => number = Math.random) {}

  get alive() {
    return this.state !== 'dead';
  }

  /** Segundos desde que começou a entrar em cena, ou nulo se já luta. Renascendo, também ninguém a acerta. */
  get entry() {
    return this.state === 'enter' ? this.time : this.state === 'rebirth' ? ENTRY.phoenix.end + this.time : null;
  }

  /** Segundos desde que caiu pela primeira vez, ou nulo. */
  get rebirth() {
    return this.state === 'rebirth' ? this.time : null;
  }

  /** Só barra a passagem quando está no chão. */
  get solid() {
    return (this.state === 'land' || this.state === 'stun') && this.up < PHOENIX.stand + 4;
  }

  /** Um golpe do próprio corpo está a caminho. */
  get clawing() {
    return this.state === 'dive' || this.state === 'sweep' || (this.state === 'aim' && this.spot !== null);
  }

  get box(): Target {
    const [u, v] = phoenixHead(this.pose.tilt);
    const [x, y] = [this.x + this.facing * u, -this.up - v];
    const parts = [{ x0: x - 11, x1: x + 11, y0: y - 9, y1: y + 9 }];
    return { x0: this.x - HALF, x1: this.x + HALF, y0: -this.up - 14, y1: Math.min(0, -this.up + PHOENIX.stand), parts };
  }

  private get enraged() {
    return this.form === 'fire' && this.health.current <= this.health.max / 2;
  }

  hide() {
    this.state = 'dead';
    this.time = 99;
    this.form = 'royal';
    this.spot = null;
    this.balls = [];
    this.shards = [];
  }

  /** Cruza o céu ao longe e desce sobre o lado da tela mais longe do alvo. */
  enter(target: number, width: number) {
    this.facing = target < width / 2 ? -1 : 1;
    this.side = this.facing < 0 ? 1 : -1;
    this.x = this.facing < 0 ? width - margin(width) - 8 : margin(width) + 8;
    this.health = new Health(lifeAt(PHOENIX.health, this.level));
    this.form = 'royal';
    this.up = PHOENIX.hover;
    this.chill = this.vx = this.flash = 0;
    this.balls = [];
    this.shards = [];
    this.before = [];
    this.quick = false;
    this.pose = POSES.dive;
    this.wait = 0.7;
    this.become('enter');
  }

  /** Na cabeça tira 2 de vida; no resto, 1. Na primeira forma, sem vida ela renasce; em chamas, cai de vez. */
  hit(direction: number, power: number, y: number, x = this.x): { critical: boolean; destroyed: boolean } {
    const [u, v] = phoenixHead(this.pose.tilt);
    const critical = y < 0 && Math.abs(x - this.x - this.facing * u) < 12 && Math.abs(-y - this.up - v) < 10;
    this.health.damage(critical ? 2 : 1);
    this.flash = 0.09;
    this.vx = direction * power * 0.2;
    if (this.health.current > 0) return { critical, destroyed: false };
    this.chill = 0;
    this.balls = [];
    this.become(this.form === 'royal' ? 'rebirth' : 'dead');
    return { critical, destroyed: this.form === 'fire' };
  }

  freeze(direction: number) {
    const result = this.hit(direction, 45, 0);
    if (this.entry === null && this.alive) this.chill = CHILL.time;
    return result;
  }

  /** Presa no gelo, só a vida perdida continua a se mostrar. */
  hold(dt: number) {
    this.flash = 0;
    this.health.update(dt);
  }

  /** O próprio golpe voltou contra ela: não fere, mas atordoa, e o ataque se perde. */
  punish(direction: number) {
    if (!this.alive || this.entry !== null) return;
    this.vx = direction * 160 * 0.2;
    this.become('stun');
  }

  /** Parry perfeito numa bola de fogo: ela volta voando até a dona. */
  returnBall(ball: Fireball) {
    ball.phase = 'back';
    ball.age = 0;
    ball.spent = false;
  }

  step<T extends Prey>(dt: number, prey: readonly T[], width: number): { hits: PhoenixHit<T>[]; events: PhoenixEvent[] } {
    const hits: PhoenixHit<T>[] = [];
    const events: PhoenixEvent[] = [];
    const say = (type: PhoenixEvent['type'], x = this.x, y = -this.up, power?: number) => events.push({ type, x, y, power });
    this.flash -= dt;
    this.health.update(dt);
    const own = dt * (this.chill > 0 ? 1 - CHILL.slow : 1) * hasteAt(this.level);
    this.chill = Math.max(0, this.chill - dt);
    const alive = prey.filter((p) => p.alive !== false);
    const target = nearest(alive, this.x);
    this.stepBalls(own, alive, target, width, hits, say);

    this.vx *= Math.exp(-6 * dt);
    const real = this.state === 'enter' || this.state === 'rebirth' || this.state === 'stun';
    const before = this.time;
    this.time += real ? dt : own;
    this.animate(real ? dt : own, say);
    if (!real) this.x = within(this.x + this.vx * dt, width);

    const { state, time } = this;
    if (state === 'enter') this.arrive(width, say);
    else if (state === 'rebirth') this.revive(dt, before, width, say);
    else if (state === 'stun') {
      // Derrubada do ar, cai ali mesmo.
      this.up = Math.max(PHOENIX.stand, this.up - 420 * dt);
      if (time >= PHOENIX.stun && this.up === PHOENIX.stand) this.finish(0.35);
    } else if (state === 'fly') this.fly(own, target, width, say);
    else if (state === 'aim') this.aim(own, target, width, say);
    else if (state === 'dive') this.dive(own, alive, width, hits, say);
    else if (state === 'sweep') this.sweep(own, alive, width, hits, say);
    else if (state === 'land') {
      if (time >= PHOENIX.landed) this.finish();
    } else if (state === 'spit') this.spit(own, target, say);
    return { hits, events };
  }

  private become(state: State) {
    this.state = state;
    this.time = 0;
    this.warn = warning(this.random);
    this.made = 0;
    this.struck.clear();
    if (state !== 'dive' && state !== 'sweep') this.spot = null;
  }

  private finish(wait: number = PHOENIX.rest[this.form]) {
    this.wait = wait;
    this.quick = false;
    this.become('fly');
  }

  private arrive(width: number, say: (type: PhoenixEvent['type']) => void) {
    const { pass, swoop, open, end } = ENTRY.phoenix;
    const home = this.facing < 0 ? width - margin(width) - 8 : margin(width) + 8;
    // Vem do alto, por trás, e freia de asas abertas.
    const t = between(this.time, pass, swoop);
    const ease = 1 - (1 - t) ** 2;
    this.x = home - this.facing * (1 - ease) * 70;
    this.up = PHOENIX.hover - 8 * Math.sin(between(this.time, swoop, open) * Math.PI) + (1 - ease) * 190;
    if (this.time < end) return;
    this.become('fly');
    say('cry');
  }

  /** Plana de um lado ao outro do alvo, na altura de voo, até escolher o ataque. */
  private fly(own: number, target: Prey | null, width: number, say: (type: PhoenixEvent['type']) => void) {
    const goal = PHOENIX.hover + Math.sin(this.clock * 2.1) * 4;
    this.up += (goal - this.up) * (1 - Math.exp(-4.5 * own));
    if (!target) return;
    this.wait -= own;
    const aside = Math.min(PHOENIX.aside, width * 0.36);
    // Sem espaço deste lado, cruza por cima para o outro.
    if (Math.abs(within(target.x + this.side * aside, width) - target.x) < aside * 0.6) this.side = this.side > 0 ? -1 : 1;
    this.drift(within(target.x + this.side * aside, width), own, width);
    this.look(target);
    if (this.wait > 0 || this.up < PHOENIX.hover - 14) return;
    this.plan = this.choose();
    this.before = [this.plan, ...this.before].slice(0, 2);
    this.become(this.plan === 'spit' ? 'spit' : 'aim');
    say(this.plan === 'spit' ? 'charge' : 'aim');
  }

  private drift(to: number, own: number, width: number) {
    const off = to - this.x;
    this.x = within(this.x + Math.sign(off) * Math.min(Math.abs(off), PHOENIX.glide * own * Math.min(1, 0.25 + Math.abs(off) / 30)), width);
  }

  private look(target: Prey) {
    if (Math.abs(target.x - this.x) > 6) this.facing = target.x > this.x ? 1 : -1;
  }

  private aim(own: number, target: Prey | null, width: number, say: (type: PhoenixEvent['type'], x?: number, y?: number) => void) {
    const { aim, again, hover } = PHOENIX;
    const windup = this.quick ? again : aim;
    this.up += (hover + 14 - this.up) * (1 - Math.exp(-9 * own));
    if (this.spot === null) {
      if (target) this.look(target);
      if (this.time < windup) return;
      this.spot = Math.max(TUNING.halfWidth, Math.min(width - TUNING.halfWidth, target ? target.x : this.x));
      if (Math.abs(this.spot - this.x) > 2) this.facing = this.spot > this.x ? 1 : -1;
      say('lock', this.spot, 0);
      return;
    }
    if (this.time < windup + this.warn) return;
    this.become(this.plan === 'sweep' ? 'sweep' : 'dive');
    say('dive');
  }

  /** Anda em linha reta até (x, up); devolve quando chegou. */
  private rush(x: number, up: number, own: number): boolean {
    const [dx, dy] = [x - this.x, up - this.up];
    const far = Math.hypot(dx, dy);
    const go = PHOENIX.speed * own;
    if (far <= go) {
      this.x = x;
      this.up = up;
      return true;
    }
    this.x += (dx / far) * go;
    this.up += (dy / far) * go;
    return false;
  }

  private body(): Box {
    return { x0: this.x - HALF, x1: this.x + HALF, y0: -this.up - 12, y1: -this.up + 14 };
  }

  private dive<T extends Prey>(own: number, prey: T[], width: number, hits: PhoenixHit<T>[], say: (type: PhoenixEvent['type'], x?: number, y?: number) => void) {
    const { stand, splash } = PHOENIX;
    const there = this.rush(within(this.spot!, width), stand, own);
    this.maul('dive', this.body(), prey, hits);
    if (!there) return;
    this.maul('splash', { x0: this.x - splash, x1: this.x + splash, y0: -16, y1: 0 }, prey, hits);
    this.become('land');
    say('land', this.x, 0);
  }

  /** Rasante: desce até o ponto, segue rente ao chão e sobe do outro lado. */
  private sweep<T extends Prey>(own: number, prey: T[], width: number, hits: PhoenixHit<T>[], say: (type: PhoenixEvent['type'], x?: number, y?: number) => void) {
    const { low, skim, chain } = PHOENIX;
    if (this.made === 0) {
      if (this.rush(within(this.spot! - this.facing * 20, width), low, own)) {
        this.made = 1;
        say('skim', this.x, 0);
      }
    } else if (this.rush(within(this.spot! + this.facing * skim, width), low, own)) {
      this.side = this.facing;
      this.vx = this.facing * 60;
      const more = this.form === 'fire' && !this.quick && this.random() < chain;
      this.finish(more ? 0.05 : undefined);
      if (more) {
        // Emenda: sobe de novo e desce no próximo ponto.
        this.quick = true;
        this.plan = this.random() < 0.5 ? 'dive' : 'sweep';
        this.become('aim');
        say('aim');
      }
      return;
    }
    this.maul('dive', this.body(), prey, hits);
  }

  private spit(own: number, target: Prey | null, say: (type: PhoenixEvent['type'], x?: number, y?: number) => void) {
    const { hover, spitEvery, spitEnd, balls } = PHOENIX;
    this.up += (hover - 8 - this.up) * (1 - Math.exp(-6 * own));
    if (target && !this.made) this.look(target);
    const since = this.time - this.warn;
    const count = balls + (this.enraged ? 2 : 0);
    if (since >= this.made * spitEvery && this.made < count) {
      const [u, v] = phoenixHead(this.pose.tilt);
      const [x, y] = [this.x + this.facing * (u + 6), -this.up - v - 6];
      this.balls.push({ x, y, land: this.made, age: 0, phase: 'up', spent: false, struck: new Set() });
      this.made++;
      say('spit', x, y);
    }
    if (since >= count * spitEvery + spitEnd) this.finish(0.3);
  }

  /** Uma em cada três cai em cima do alvo; as outras fecham o resto do chão. */
  private place(index: number, target: Prey | null, width: number) {
    const edge = TUNING.halfWidth;
    if (target && index % 3 === 0) return Math.max(edge, Math.min(width - edge, target.x));
    const slots = PHOENIX.balls;
    return edge + ((index * 5 + 2) % slots + 0.2 + this.random() * 0.6) * ((width - edge * 2) / slots);
  }

  private stepBalls<T extends Prey>(own: number, prey: T[], target: T | null, width: number, hits: PhoenixHit<T>[], say: (type: PhoenixEvent['type'], x?: number, y?: number) => void) {
    const { up, away, warn, fall, half, height, hit, fade } = FIREBALL;
    for (const ball of this.balls) {
      ball.age += own;
      if (ball.phase === 'up') {
        ball.y = Math.max(SKY, ball.y - up * own);
        if (ball.age < away) continue;
        ball.x = ball.land = this.place(ball.land, target, width);
        ball.phase = 'fall';
        ball.age = 0;
        ball.y = -fall * warn;
        say('mark', ball.x, 0);
      } else if (ball.phase === 'fall') {
        ball.y = Math.min(0, -fall * (warn - ball.age));
        this.scorch(ball, { x0: ball.x - 5, x1: ball.x + 5, y0: ball.y - 8, y1: ball.y }, prey, hits);
        if (ball.spent || ball.age < warn) continue;
        ball.phase = 'burst';
        ball.age = 0;
        say('burst', ball.x, 0);
      } else if (ball.phase === 'burst') {
        if (ball.age < hit) this.scorch(ball, { x0: ball.x - half, x1: ball.x + half, y0: -height, y1: 0 }, prey, hits);
      } else {
        const [dx, dy] = [this.x - ball.x, -this.up - ball.y];
        const far = Math.hypot(dx, dy) || 1;
        const go = Math.min(far, 460 * own);
        ball.x += (dx / far) * go;
        ball.y += (dy / far) * go;
        if (far > 12) continue;
        ball.spent = true;
        say('returned', ball.x, ball.y);
      }
    }
    this.balls = this.balls.filter((b) => !b.spent && (b.phase !== 'burst' || b.age < fade));
  }

  private scorch<T extends Prey>(ball: Fireball, area: Box, prey: T[], hits: PhoenixHit<T>[]) {
    for (const victim of prey) {
      if (ball.spent || ball.struck.has(victim) || !overlap(area, victim.box)) continue;
      ball.struck.add(victim);
      const { y0, y1 } = victim.box;
      hits.push({ kind: 'ball', victim, from: ball.x > victim.x ? 1 : -1, x: victim.x, y: (y0 + y1) / 2, ball });
    }
  }

  private maul<T extends Prey>(kind: 'dive' | 'splash', area: Box, prey: T[], hits: PhoenixHit<T>[]) {
    for (const victim of prey) {
      if (this.struck.has(victim) || !overlap(area, victim.box)) continue;
      this.struck.add(victim);
      const { y0, y1 } = victim.box;
      hits.push({ kind, victim, from: this.x > victim.x ? 1 : -1, x: victim.x, y: (y0 + y1) / 2 });
    }
  }

  /** Nunca o mesmo ataque três vezes seguidas, nem duas chuvas de fogo. Renascida, ela já começa pela chuva. */
  private choose(): Attack {
    if (this.form === 'fire' && !this.before.length) return 'spit';
    const [a, b] = this.before;
    const odds: [Attack, number][] = [['dive', 3], ['sweep', 3], ['spit', this.form === 'fire' ? 3.5 : 0]];
    const open = odds.filter(([name, odd]) => odd > 0 && !(name === a && (name === b || name === 'spit')));
    let roll = this.random() * open.reduce((sum, [, odd]) => sum + odd, 0);
    for (const [name, odd] of open) if ((roll -= odd) < 0) return name;
    return open[0]![0];
  }

  private revive(dt: number, before: number, width: number, say: (type: PhoenixEvent['type'], x?: number, y?: number, power?: number) => void) {
    const { crash, shatter, ember, beats, burst, cry, end } = REBIRTH;
    const { time } = this;
    const passed = (at: number) => before < at && time >= at;
    if (time < shatter) this.x = within(this.x + this.vx * dt, width);
    if (time < crash) this.up += (PHOENIX.stand - 4 - this.up) * Math.min(1, dt / Math.max(dt, crash - time)) * 1.6;
    if (passed(crash)) {
      this.up = PHOENIX.stand - 4;
      say('crash', this.x, 0);
    }
    if (passed(shatter)) {
      this.break();
      say('shatter');
    }
    if (passed(ember)) say('ember', this.x, 0);
    beats.forEach((at, i) => passed(at) && say('beat', this.x, -EGG, i));
    if (passed(burst)) {
      this.form = 'fire';
      this.up = EGG;
      this.pose = POSES.shut;
      this.health = new Health(lifeAt(PHOENIX.health, this.level));
      say('blaze', this.x, -EGG);
    }
    if (time > burst) this.up = lerp(EGG, PHOENIX.hover, between(time, burst, cry) ** 0.6);
    if (passed(cry)) say('cry');
    if (time < end) return;
    this.shards = [];
    this.before = [];
    this.finish(0.25);
    say('reborn');
  }

  /** O corpo carbonizado vira cacos, cada um com o lugar onde cai. */
  private break() {
    this.shards = [];
    for (const [k, color] of phoenixCells({ ...this.pose, form: 'royal', time: this.clock, up: this.up })) {
      const [u, v] = [Math.floor(k / 1024) - 512, (k % 1024) - PIVOT + this.up];
      if (v < 0 || (u & 1) || (Math.round(v) & 1) || hash(u, v) < 0.45) continue;
      this.shards.push({ u: u * this.facing, v, color: hash(u + 5, v) < 0.2 ? FIRE[3] : mix(color, '#24121e', 0.6), rest: (hash(v, u) - 0.5) * 84, spin: 4 + hash(u + 3, v) * 4, late: hash(u, v + 7) });
    }
  }

  private animate(dt: number, say: (type: PhoenixEvent['type']) => void) {
    this.clock += dt;
    this.beat += dt * (this.state === 'aim' ? 4 : this.state === 'fly' && this.up < PHOENIX.hover - 6 ? 12 : 7.5);
    const [target, speed] = this.stance();
    const k = 1 - Math.exp(-speed * dt);
    const p = this.pose;
    const near = lerp(p.near, target.near, k);
    if (p.near < 0.5 && near >= 0.5 && (this.state === 'fly' || this.state === 'enter')) say('flap');
    this.pose = { tilt: lerp(p.tilt, target.tilt, k), near, far: lerp(p.far, target.far, k), lag: lerp(p.lag, target.lag, k) };
  }

  /** Batida de asas: o braço desce depressa e as penas vêm atrás. */
  private flap(): PhoenixPose {
    const s = Math.sin(this.beat);
    return { tilt: s * 0.05, near: 0.5 + s * 0.62, far: -0.5 - s * 0.62, lag: -Math.cos(this.beat) * 0.32 };
  }

  /** Pose do momento e a rapidez com que o corpo chega nela. */
  private stance(): [pose: PhoenixPose, speed: number] {
    const { state, time } = this;
    if (state === 'dead' || state === 'stun') return [POSES.stun, 16];
    if (state === 'enter') {
      const { swoop, open, end } = ENTRY.phoenix;
      return time < swoop - 0.25 ? [POSES.dive, 20] : time < open ? [this.flap(), 16] : time < end - 0.2 ? [POSES.open, 14] : [this.flap(), 12];
    }
    if (state === 'rebirth') {
      if (time < REBIRTH.burst) return [POSES.stun, 9];
      return time < REBIRTH.burst + 0.16 ? [POSES.shut, 40] : time < REBIRTH.end - 0.25 ? [{ ...POSES.open, tilt: 0.35 + Math.sin(time * 48) * 0.02 }, 9] : [this.flap(), 9];
    }
    if (state === 'aim') return [this.spot === null ? POSES.aim : { ...POSES.aim, tilt: -0.75, near: -0.45 + Math.sin(this.clock * 60) * 0.04 }, 30];
    if (state === 'dive') return [POSES.dive, 30];
    if (state === 'sweep') return this.made ? [POSES.skim, 26] : [POSES.dive, 30];
    if (state === 'land') return time < PHOENIX.landed - 0.15 ? [POSES.landed, 26] : [{ ...POSES.landed, near: -0.3, far: 0.3 }, 14];
    if (state === 'spit') return time < this.warn * 0.8 ? [POSES.charge, 28] : [{ ...POSES.spit, tilt: 0.45 + Math.sin(this.clock * 40) * 0.05 }, 18];
    return [this.flap(), 20];
  }

  draw(plot: Plot, groundY: number) {
    const gone = this.alive ? 0 : (this.time - 1.6) / 0.9;
    if (gone >= 1) return;
    if (this.state === 'enter' && this.time < ENTRY.phoenix.pass) return;
    if (this.state === 'rebirth') {
      this.drawRebirth(plot, groundY);
      return;
    }
    const tint = this.flash > 0 ? () => '#ffffff' : this.chill > 0 ? (color: string) => frost(color, 0.45) : gone > 0 ? burn(gone) : null;
    this.show(plot, groundY, this.form, tint);
    const { aim, again } = PHOENIX;
    const left = this.state === 'aim' && this.spot !== null ? (this.quick ? again : aim) + this.warn - this.time : this.state === 'spit' && !this.made ? this.warn - this.time : 0;
    if (left > 0) {
      const [u, v] = phoenixHead(this.pose.tilt);
      drawGlint(plot, this.x + this.facing * (u + 3), groundY - this.up - v, left);
    }
    if (this.state === 'stun') {
      const [u, v] = phoenixHead(this.pose.tilt);
      drawStars(plot, this.x + this.facing * u, groundY - this.up - v - 14, PHOENIX.stun - this.time);
    }
  }

  private show(plot: Plot, groundY: number, form: Form, tint: Parameters<typeof drawPhoenix>[5]) {
    drawPhoenix(plot, this.x, groundY, this.facing, { ...this.pose, form, time: this.clock, up: this.up }, tint);
  }

  private drawRebirth(plot: Plot, groundY: number) {
    const { crash, shatter, ember, egg, beats, burst, cry } = REBIRTH;
    const { time, clock } = this;
    if (time < shatter) {
      // As cores se apagam em carvão e as rachaduras se abrem em brasa.
      const t = between(time, crash * 0.6, shatter);
      this.show(plot, groundY, 'royal', (color, u, v) => {
        const crack = Math.abs(hash(Math.floor((u + v * 0.6) / 9), Math.floor((v - u * 0.4) / 8)) - 0.5) < 0.5 && (Math.round(u + v * 0.6 + hash(0, v) * 2) % 9 === 0 || Math.round(v - u * 0.4 + hash(u, 0) * 2) % 8 === 0);
        if (crack && hash(u >> 2, v >> 2) < t) return t > 0.75 ? FIRE[4] : FIRE[3];
        return hash(u >> 1, v >> 1) < t * 1.1 ? mix(color, '#24121e', 0.72) : color;
      });
      return;
    }
    if (time < burst) {
      const size = between(time, egg, beats[0]!);
      const pulse = Math.max(0, ...beats.map((at) => (time < at ? 0 : 1 - (time - at) / 0.22)));
      for (const s of this.shards) this.drawShard(plot, groundY, s);
      if (size > 0) {
        // A luz do ovo no chão.
        const half = Math.round((16 + pulse * 14) * size);
        for (let u = -half; u <= half; u++) if ((u + Math.floor(clock * 20)) % 2) plot(Math.round(this.x) + u, groundY, Math.abs(u) < half * 0.5 ? FIRE[3] : FIRE[2]);
        drawEgg(plot, this.x, groundY - EGG + Math.sin(clock * 5), 0.25 + size * 0.75, pulse, between(time, beats[0]!, burst), clock);
      } else if (time > ember) {
        for (let u = -3; u <= 3; u++) for (let v = 0; v < 4 - Math.abs(u) / 2; v++) plot(Math.round(this.x) + u, groundY - 1 - v, FIRE[2 + ((u + v + Math.floor(clock * 12)) & 1)]!);
      }
      return;
    }
    const since = time - burst;
    if (since < 0.75) drawPillar(plot, this.x, groundY, since / 0.75, clock);
    // Surge de dentro da coluna, branca de quente, do peito para as pontas.
    const reach = between(time, burst, burst + 0.45) * 95;
    const cool = between(time, burst + 0.25, cry);
    this.show(plot, groundY, 'fire', (color, u, v) => {
      const far = Math.hypot(u, v) + hash(u, v) * 10;
      if (far > reach) return null;
      return far > cool * 105 ? (far > reach - 9 ? FIRE[3] : hash(u, v) > 0.5 ? '#ffffff' : '#fff3b0') : color;
    });
  }

  /** Despenca, quica no chão, acende e sobe em espiral até o ovo. */
  private drawShard(plot: Plot, groundY: number, { u, v, color, rest, spin, late }: Shard) {
    const { shatter, ember, egg, beats } = REBIRTH;
    const { time } = this;
    const from = between(time, shatter, shatter + 0.4 + late * 0.12);
    const land = u + rest;
    let [x, y] = [lerp(u, land, from), Math.max(late * 3, v + Math.sin(from * Math.PI) * 12 * late - v * from * from)];
    const rise = between(time, ember + late * 0.55, Math.min(beats[0]!, egg + 0.15 + late * 0.45));
    if (rise >= 1) return;
    if (rise > 0) {
      const k = rise * rise;
      const a = k * spin;
      const far = land * (1 - k);
      [x, y] = [Math.cos(a) * far, lerp(y, EGG, k) + Math.sin(a) * far * 0.35];
    }
    const heat = between(time, shatter + 0.35 + late * 0.3, ember + 0.35 + late * 0.4);
    const tone = heat <= 0 ? color : heat < 0.35 ? mix(color, '#24121e', heat * 2) : FIRE[Math.min(4, 1 + Math.floor((heat - 0.35) * 4 + (Math.sin(time * 22 + late * 20) > 0.4 ? 1 : 0)))]!;
    const [px, py] = [Math.round(this.x + x), groundY - 1 - Math.round(y)];
    const size = rise > 0.6 ? 1 : 2;
    for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) plot(px + i, py - j, tone);
  }

  /** O vulto que cruza o céu, a marca da investida e as bolas de fogo. */
  drawThreats(plot: Plot, groundY: number, width: number) {
    const tones = this.form === 'royal' ? ROYAL : FIRE;
    if (this.state === 'enter' && this.time < ENTRY.phoenix.pass) this.drawOmen(plot, groundY, width);
    if (this.spot !== null && (this.state === 'aim' || this.state === 'dive' || this.state === 'sweep')) {
      const windup = this.quick ? PHOENIX.again : PHOENIX.aim;
      const near = this.state === 'aim' ? between(this.time, windup, windup + this.warn) : 1;
      this.drawMark(plot, this.spot, groundY, 14 + (1 - near) * 18, near, tones);
    }
    for (const ball of this.balls) this.drawBall(plot, ball, groundY);
  }

  /** Duas pontas que se fecham no chão até a hora do golpe. */
  private drawMark(plot: Plot, x: number, groundY: number, half: number, near: number, tones: readonly string[]) {
    for (const side of [1, -1]) for (let i = 0; i < 5; i++) for (let k = 0; k < 5 - i; k++) plot(Math.round(x + side * (half - i)), groundY - 1 - k, k === 4 - i || near > 0.8 ? tones[4]! : tones[2]!);
    for (let u = -half; u <= half; u += 3) plot(Math.round(x + u), groundY, tones[2]!);
  }

  private drawOmen(plot: Plot, groundY: number, width: number) {
    const t = between(this.time, 0.1, ENTRY.phoenix.pass);
    if (t <= 0 || t >= 1) return;
    const x = this.facing < 0 ? lerp(-20, width + 20, t) : lerp(width + 20, -20, t);
    const y = groundY - 66 - Math.sin(t * Math.PI) * 12;
    const wing = Math.sin(this.time * 9);
    for (let i = -17; i <= 17; i++) {
      const lift = Math.round(Math.abs(i) * 0.8 * wing - (Math.abs(i) > 9 ? (Math.abs(i) - 9) * 1.2 * wing : 0) + Math.min(9, Math.abs(i)) * 0.3);
      for (let k = 0; k < (Math.abs(i) < 5 ? 5 : Math.abs(i) < 12 ? 3 : 2); k++) plot(Math.round(x) + i, Math.round(y) - lift + k, k ? '#d8382e' : '#ffd35a');
    }
    const back = this.facing < 0 ? -1 : 1;
    for (let i = 0; i < 16; i++) plot(Math.round(x + back * i), Math.round(y + 3 + Math.sin(i * 0.5 + this.time * 8) * 1.4 + i * 0.25), i < 8 ? '#ffd35a' : '#f4633a');
    for (let i = 0; i < 12; i++) {
      const fall = (this.time * 0.9 + i / 12) % 1;
      plot(Math.round(x + back * (10 + fall * 34) + hash(i, 4) * 10), Math.round(y + 4 + fall * 40), i % 2 ? '#fff2ae' : '#ff9c5a');
    }
  }

  private drawBall(plot: Plot, ball: Fireball, groundY: number) {
    const { x, y, phase, age } = ball;
    if (phase === 'burst') {
      const t = age / FIREBALL.fade;
      for (let u = -FIREBALL.half - 1; u <= FIREBALL.half + 1; u++) {
        const tall = (1 - Math.abs(u) / (FIREBALL.half + 2)) * 24 * (1 - t) * (0.6 + hash(u, Math.floor(this.clock * 18)) * 0.7);
        for (let v = 0; v < tall; v++) plot(Math.round(x) + u, groundY - 1 - v, FIRE[v < tall * 0.3 ? 4 : v < tall * 0.55 ? 3 : v < tall * 0.8 ? 2 : 1]);
      }
      return;
    }
    if (phase === 'fall') this.drawMark(plot, x, groundY, FIREBALL.half + (1 - age / FIREBALL.warn) * 12, age / FIREBALL.warn, FIRE);
    // Bola redonda, com a cauda de chamas do lado oposto ao que ela vai.
    const way = phase === 'up' ? 1 : -1;
    for (let i = 14; i >= -4; i--) {
      const r = i < 2 ? Math.sqrt(Math.max(0, 25 - i * i)) - 0.4 : 4.4 * (1 - (i - 2) / 13);
      const wob = i > 2 ? Math.sin(this.clock * 30 + i) * (i / 9) : 0;
      for (let u = -Math.ceil(r); u <= r; u++) {
        const d = i < 2 ? Math.hypot(u, i) / 5 : Math.abs(u) / (r + 0.3);
        if (d > 1) continue;
        const heat = i < 2 ? 1.15 - d * 0.75 : 0.95 - i / 15 - d * 0.45;
        const py = Math.round(groundY + y - 5 + way * i);
        if (py < groundY) plot(Math.round(x + u + wob), py, FIRE[heat > 0.75 ? 4 : heat > 0.5 ? 3 : heat > 0.2 ? 2 : 1]);
      }
    }
  }

  /** Os pontos do corpo caído, para virarem a arma dela. */
  ashes(): { x: number; y: number; color: string }[] {
    const points: { x: number; y: number; color: string }[] = [];
    this.draw((x, y, color) => points.push({ x, y, color }), 0);
    return points;
  }

  /** Conta o tempo caída, para ela desabar e virar cinza. */
  rot(dt: number) {
    if (this.alive) return;
    this.time += dt;
    this.flash -= dt;
    this.up = Math.max(PHOENIX.stand - 4, this.up - 300 * dt);
    this.animate(dt, () => {});
    this.health.update(dt);
  }

  /** Meio da barra de vida, sempre inteira na tela. */
  barX(width: number) {
    return this.health.barX(this.x, width);
  }

  get barTop() {
    return -Math.max(58, Math.min(this.room, this.up + 40));
  }

  drawBar(plot: Plot, groundY: number, width: number) {
    if (this.entry !== null) return;
    if (!this.alive && this.time > 0.6) return;
    this.health.draw(plot, this.barX(width), groundY + this.barTop, 'boss');
  }
}

/** Apaga-se das pontas para o peito, com a beirada em brasa. */
const burn = (gone: number) => (color: string, u: number, v: number): string | null => {
  const left = hash(u, v) * 0.5 + (1 - Math.hypot(u, v) / 60) * 0.6 - gone * 1.15;
  return left < 0 ? null : left < 0.1 ? FIRE[4] : left < 0.25 ? '#8a1a1e' : mix(color, '#3a1420', Math.min(0.6, gone));
};

/** Sempre sobra espaço para o pinguim entre ela e a parede. */
const margin = (width: number) => Math.min(width / 2, HALF + TUNING.halfWidth * 2 + 2);
const within = (x: number, width: number) => Math.max(margin(width), Math.min(width - margin(width), x));
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
