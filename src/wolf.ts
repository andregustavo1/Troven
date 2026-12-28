import type { Prey } from './bear';
import { Health } from './health';
import type { Plot } from './penguin';
import { TUNING, type Box } from './player';
import { hasteAt, lifeAt } from './run';
import { CHILL, drawStars, frost } from './snowman';
import { drawWolf } from './wolf-art';

export const WOLF = {
  health: 4,
  run: 130,
  trot: 62,
  /** Distância que mantém do alvo enquanto espera a hora. */
  near: 48,
  far: 66,
  /** Aviso, encolhido, antes do bote. */
  windup: 0.42,
  /** Bote curto, de boca aberta. */
  dash: 330,
  dashTime: 0.21,
  recover: 0.5,
  /** Descanso entre um ataque e outro. */
  rest: 1.1,
  /** Depois que um começa a atacar, o outro espera pelo menos isto. */
  turn: 0.4,
  stun: 0.2,
};

const HALF = 12;
const HEIGHT = 17;
/** Golpes na metade da frente e acima desta altura pegam na cabeça. */
const HEAD_Y = -13;
const FALL_TIME = 1.3;

export interface Bite<T> { victim: T; from: 1 | -1; x: number; y: number }
type State = 'enter' | 'prowl' | 'windup' | 'dash' | 'recover' | 'stun' | 'dead';

/** Lobo cinza: ronda o alvo e morde num bote. Vêm dois, um de cada lado. */
export class Wolf {
  x = 0;
  level = 0;
  health = new Health(WOLF.health);
  chill = 0;
  facing: 1 | -1 = 1;
  private state: State = 'dead';
  private time = FALL_TIME;
  private wait = 0;
  /** Segundos desde que começou o último ataque. */
  private since = Infinity;
  private range = WOLF.far;
  private vx = 0;
  private flash = 0;
  private stride = 0;
  private moving = false;
  private clock = 0;
  private bitten = false;
  private inside = false;

  constructor(readonly eye: string) {}

  get alive() {
    return this.state !== 'dead';
  }

  get box(): Box {
    return { x0: this.x - HALF, x1: this.x + HALF, y0: -HEIGHT, y1: 0 };
  }

  /** Com o bote a caminho. */
  get clawing() {
    return this.state === 'dash' || (this.state === 'windup' && this.time > WOLF.windup * 0.4);
  }

  /** Entra correndo pelo lado `side`; `wait` é quanto espera até o primeiro bote. */
  enter(side: 1 | -1, width: number, wait: number) {
    this.x = side < 0 ? -HALF - 10 : width + HALF + 10;
    this.facing = -side as 1 | -1;
    this.health = new Health(lifeAt(WOLF.health, this.level));
    this.chill = this.vx = this.flash = this.stride = 0;
    this.since = Infinity;
    this.wait = wait;
    this.inside = false;
    this.become('enter');
  }

  hide() {
    this.state = 'dead';
    this.time = FALL_TIME;
  }

  /** Tira 2 de vida na cabeça, que atordoa e corta o ataque, e 1 no corpo. */
  hit(direction: number, power: number, y: number, x = this.x): { critical: boolean; destroyed: boolean } {
    const critical = y < HEAD_Y && (x - this.x) * this.facing > 0;
    this.health.damage(critical ? 2 : 1);
    this.flash = 0.09;
    this.vx = direction * power * 0.9;
    const destroyed = this.health.current === 0;
    if (destroyed) {
      this.become('dead');
      this.chill = 0;
    } else if (critical) this.daze();
    return { critical, destroyed };
  }

  freeze(direction: number) {
    this.chill = CHILL.time;
    return this.hit(direction, 45, 0);
  }

  /** A mordida voltou contra ele: dano e atordoamento no mesmo instante. */
  punish(direction: number) {
    const result = this.hit(direction, 130, 0);
    if (this.alive) this.daze();
    return result;
  }

  private daze() {
    this.wait = WOLF.rest;
    this.become('stun');
  }

  private become(state: State) {
    this.state = state;
    this.time = 0;
    this.bitten = false;
  }

  step<T extends Prey>(dt: number, prey: readonly T[], width: number, mate: Wolf): { hits: Bite<T>[]; events: ('step' | 'windup' | 'dash')[] } {
    const hits: Bite<T>[] = [];
    const events: ('step' | 'windup' | 'dash')[] = [];
    this.flash -= dt;
    this.health.update(dt);
    const own = dt * (this.chill > 0 ? 1 - CHILL.slow : 1) * hasteAt(this.level);
    this.chill = Math.max(0, this.chill - dt);
    // O atordoamento dura o mesmo em qualquer volta.
    this.time += this.state === 'stun' || this.state === 'dead' ? dt : own;
    this.clock += own;
    this.moving = false;
    this.vx *= Math.exp(-7 * dt);
    if (!this.alive) return { hits, events };
    this.since += own;

    const alive = prey.filter((p) => p.alive !== false);
    const target = alive.length ? alive.reduce((a, b) => (Math.abs(b.x - this.x) < Math.abs(a.x - this.x) ? b : a)) : null;
    const edge = HALF + TUNING.halfWidth * 2 + 2;
    if (this.state === 'enter') {
      this.walk(this.facing * WOLF.run * own, events);
      if (this.x > edge && this.x < width - edge) {
        this.inside = true;
        this.become('prowl');
      }
      return { hits, events };
    }
    this.x += this.vx * dt;
    if (this.state === 'prowl') this.prowl(own, target, mate, events);
    else if (this.state === 'windup') {
      if (this.time >= WOLF.windup) {
        this.become('dash');
        events.push('dash');
      }
    } else if (this.state === 'dash') {
      this.x += this.facing * WOLF.dash * own;
      this.bite(alive, hits);
      if (this.bitten) {
        this.vx = -this.facing * 90;
        this.become('recover');
      } else if (this.time >= WOLF.dashTime) this.become('recover');
    } else if (this.time >= (this.state === 'stun' ? WOLF.stun : WOLF.recover)) this.become('prowl');
    // Atingido ainda na entrada, termina de entrar antes de respeitar as paredes.
    if (this.x > edge && this.x < width - edge) this.inside = true;
    if (this.inside) this.x = Math.max(edge, Math.min(width - edge, this.x));
    else this.x += Math.sign(width / 2 - this.x) * WOLF.run * own;
    return { hits, events };
  }

  private prowl(own: number, target: Prey | null, mate: Wolf, events: ('step' | 'windup' | 'dash')[]) {
    if (!target) return;
    this.wait -= own;
    this.facing = target.x > this.x ? 1 : -1;
    const gap = Math.abs(target.x - this.x);
    if (this.wait <= 0 && gap < WOLF.far + 6 && !(mate.alive && mate.since < WOLF.turn)) {
      this.wait = WOLF.rest;
      this.since = 0;
      this.range = WOLF.near + Math.random() * (WOLF.far - WOLF.near);
      this.become('windup');
      events.push('windup');
      return;
    }
    // Do mesmo lado que o outro e mais longe, fica atrás dele.
    const behind = mate.alive && (mate.x - target.x) * (this.x - target.x) > 0 && Math.abs(mate.x - target.x) < gap;
    const range = behind ? Math.max(this.range, Math.abs(mate.x - target.x) + HALF * 2 + 4) : this.range;
    const off = gap - range;
    if (Math.abs(off) > 3) this.walk(this.facing * Math.sign(off) * WOLF.trot * own, events);
  }

  private walk(dx: number, events: ('step' | 'windup' | 'dash')[]) {
    const before = Math.floor(this.stride / Math.PI);
    this.x += dx;
    this.stride += (dx * this.facing) / 4.5;
    this.moving = true;
    if (Math.floor(this.stride / Math.PI) !== before) events.push('step');
  }

  private bite<T extends Prey>(prey: T[], hits: Bite<T>[]) {
    const front = this.x + this.facing * (HALF + 6);
    const reach = { x0: Math.min(this.x, front), x1: Math.max(this.x, front), y0: -15, y1: -2 };
    const victim = prey.find(({ box }) => reach.x0 < box.x1 && reach.x1 > box.x0 && reach.y0 < box.y1 && reach.y1 > box.y0);
    if (!victim) return;
    this.bitten = true;
    hits.push({ victim, from: -this.facing as 1 | -1, x: victim.x - this.facing * 6, y: (victim.box.y0 + victim.box.y1) / 2 });
  }

  draw(plot: Plot, groundY: number) {
    if (!this.alive && this.time >= FALL_TIME) return;
    const { state, time } = this;
    if (state === 'dash') {
      // O olho risca o ar.
      for (let i = 0; i < 22; i++) if (i < 12 || i % 2) plot(Math.round(this.x - this.facing * (i - 12)), groundY - 15, i < 14 ? this.eye : frost(this.eye, 0.4));
    }
    drawWolf(plot, this.x, groundY, this.facing, {
      eye: this.eye,
      stride: this.moving ? this.stride : null,
      crouch: state === 'windup' ? Math.min(1, time / 0.14) : state === 'recover' ? 0.4 : 0,
      leap: state === 'dash',
      dazed: state === 'stun',
      gone: this.alive ? null : Math.max(0, (time - 0.5) / (FALL_TIME - 0.5)),
      time: this.clock,
    }, this.flash > 0 ? () => '#e0525a' : this.chill > 0 ? (color) => frost(color, 0.45) : null);
    if (state === 'stun') drawStars(plot, Math.round(this.x) + this.facing * 10, groundY - 19, WOLF.stun - time);
    if (this.alive) this.health.draw(plot, this.x, groundY - HEIGHT - 14);
  }
}
