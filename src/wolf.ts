import type { Prey } from './bear';
import { Health } from './health';
import type { Plot } from './penguin';
import { TUNING, type Box } from './player';
import { hasteAt, lifeAt } from './run';
import { CHILL, drawStars, frost } from './snowman';
import { WOLF_DESIGNS, WOLF_POSES, drawWolf, wolfHead, type WolfKind, type WolfPose } from './wolf-art';

export const WOLF = {
  health: 8,
  run: 130,
  trot: 66,
  /** Distância que mantém do alvo enquanto espera a hora. */
  near: 66,
  far: 92,
  /** Bote: aviso, encolhido; voa de boca aberta, alto o bastante para quem desliza passar por baixo. */
  windup: 0.42,
  dash: 330,
  dashTime: 0.32,
  /** Teleporte: desfaz-se em aura, some, e a aura avisa onde ele vai surgir, já com as garras no alto. */
  vanish: 0.16,
  away: 0.12,
  arrive: 0.38,
  /** Chance de surgir atrás do alvo; senão, na frente. */
  behind: 0.7,
  /** Distância do alvo em que surge. */
  beside: 40,
  /** Garras: trecho em que machucam e alcance a partir do meio do corpo. */
  strike: 0.12,
  reach: 46,
  recover: 0.5,
  /** Descanso entre um ataque e outro. */
  rest: 0.9,
  stun: 0.2,
};

const HALF = 20;
const HEIGHT = 36;
const FALL_TIME = 1.7;
/** Quando o corpo caído começa a se desfazer, e quanto leva. */
export const WOLF_MELT = { from: 0.8, time: 0.9 };
/** Fora da tela: enquanto está sumido, nada o alcança. */
const NOWHERE: Box = { x0: -1e4, x1: -1e4 + 1, y0: 0, y1: 1 };

export interface Bite<T> { victim: T; from: 1 | -1; x: number; y: number }
export type WolfEvent = { type: 'step' | 'windup' | 'dash' | 'vanish' | 'appear' | 'swipe'; x: number };
type State = 'enter' | 'prowl' | 'windup' | 'dash' | 'vanish' | 'away' | 'arrive' | 'strike' | 'recover' | 'stun' | 'dead';

/** Lobo das sombras: ronda, dá o bote e se teletransporta, de preferência para as costas do alvo. */
export class Wolf {
  x = 0;
  level = 0;
  health = new Health(WOLF.health);
  chill = 0;
  facing: 1 | -1 = 1;
  private state: State = 'dead';
  private time = FALL_TIME;
  private wait = 0;
  private range = WOLF.far;
  private vx = 0;
  private flash = 0;
  private stride = 0;
  private pace = 0;
  private clock = 0;
  private struck = new Set<unknown>();
  private inside = false;
  private pose: WolfPose = WOLF_POSES.rest;

  constructor(readonly kind: WolfKind = 'shadow', private random: () => number = Math.random) {}

  get alive() {
    return this.state !== 'dead';
  }

  /** Sumido no meio de um teleporte. */
  get gone() {
    return this.state === 'away' || (this.state === 'arrive' && this.time < WOLF.arrive * 0.35);
  }

  /** No bote ele passa por cima dos outros; sumido, não há em que esbarrar. */
  get solid() {
    return this.alive && this.state !== 'dash' && !this.gone;
  }

  get box(): Box {
    if (this.gone) return NOWHERE;
    return { x0: this.x - HALF, x1: this.x + HALF, y0: -HEIGHT - this.up, y1: -this.up };
  }

  /** Altura do bote. */
  private get up() {
    return this.state === 'dash' ? Math.sin(Math.min(1, this.time / WOLF.dashTime) * Math.PI) * 8 : 0;
  }

  /** Com um golpe a caminho. */
  get clawing() {
    return this.state === 'dash' || this.state === 'strike' || (this.state === 'windup' && this.time > WOLF.windup * 0.4)
      || (this.state === 'arrive' && this.time > WOLF.arrive * 0.4);
  }

  /** Entra correndo pelo lado `side`; `wait` é quanto espera até o primeiro ataque. */
  enter(side: 1 | -1, width: number, wait: number) {
    this.x = side < 0 ? -HALF - 26 : width + HALF + 26;
    this.facing = -side as 1 | -1;
    this.health = new Health(lifeAt(WOLF.health, this.level));
    this.chill = this.vx = this.flash = this.stride = 0;
    this.pose = WOLF_POSES.rest;
    this.wait = wait;
    this.inside = false;
    this.become('enter');
  }

  hide() {
    this.state = 'dead';
    this.time = FALL_TIME;
  }

  /** Tira 2 de vida na cabeça e 1 no corpo. É chefe: nenhum golpe interrompe o ataque dele. */
  hit(direction: number, power: number, y: number, x = this.x): { critical: boolean; destroyed: boolean } {
    const [u, v] = wolfHead(this.pose);
    const critical = Math.abs(x - this.x - this.facing * u) < 14 && Math.abs(y + v + this.up) < 9;
    this.health.damage(critical ? 2 : 1);
    this.flash = 0.09;
    this.vx = direction * power * 0.35;
    const destroyed = this.health.current === 0;
    if (destroyed) {
      this.become('dead');
      this.chill = 0;
    }
    return { critical, destroyed };
  }

  freeze(direction: number) {
    this.chill = CHILL.time;
    return this.hit(direction, 45, 0);
  }

  /** O golpe voltou contra ele: dano e atordoamento no mesmo instante. */
  punish(direction: number) {
    const result = this.hit(direction, 260, 0);
    if (this.alive) {
      this.wait = WOLF.rest;
      this.become('stun');
    }
    return result;
  }

  private become(state: State) {
    this.state = state;
    this.time = 0;
    this.struck.clear();
  }

  step<T extends Prey & { looking?: 1 | -1 }>(dt: number, prey: readonly T[], width: number): { hits: Bite<T>[]; events: WolfEvent[] } {
    const hits: Bite<T>[] = [];
    const events: WolfEvent[] = [];
    const say = (type: WolfEvent['type']) => events.push({ type, x: this.x });
    this.flash -= dt;
    this.health.update(dt);
    const own = dt * (this.chill > 0 ? 1 - CHILL.slow : 1) * hasteAt(this.level);
    this.chill = Math.max(0, this.chill - dt);
    // O atordoamento dura o mesmo em qualquer volta.
    this.time += this.state === 'stun' || this.state === 'dead' ? dt : own;
    this.clock += own;
    this.pace -= dt;
    this.vx *= Math.exp(-7 * dt);
    this.animate(own);
    if (!this.alive) return { hits, events };

    const alive = prey.filter((p) => p.alive !== false);
    const target = alive.length ? alive.reduce((a, b) => (Math.abs(b.x - this.x) < Math.abs(a.x - this.x) ? b : a)) : null;
    const edge = margin(width);
    const { state } = this;
    if (state === 'enter') {
      this.walk(this.facing * WOLF.run * own, say);
      if (this.x > edge && this.x < width - edge) {
        this.inside = true;
        this.become('prowl');
      }
      return { hits, events };
    }
    this.x += this.vx * dt;
    if (state === 'prowl') this.prowl(own, target, say);
    else if (state === 'windup') {
      if (this.time >= WOLF.windup) {
        this.become('dash');
        say('dash');
      }
    } else if (state === 'dash') {
      this.x += this.facing * WOLF.dash * own;
      // De pé ou abaixado perto dele leva a mordida; bem rente ao chão, no meio do voo, passa por baixo.
      this.maul(alive, 34, -HEIGHT - this.up, -7 - this.up, hits);
      if (this.time >= WOLF.dashTime) this.become('recover');
    } else if (state === 'vanish') {
      if (this.time >= WOLF.vanish) this.become('away');
    } else if (state === 'away') {
      if (this.time >= WOLF.away) {
        if (target) this.land(target, width);
        this.become('arrive');
        say('appear');
      }
    } else if (state === 'arrive') {
      if (this.time >= WOLF.arrive) {
        this.become('strike');
        this.vx = this.facing * 60;
        say('swipe');
      }
    } else if (state === 'strike') {
      this.maul(alive, WOLF.reach, -34, -2, hits);
      if (this.time >= WOLF.strike) this.become('recover');
    } else if (this.time >= (state === 'stun' ? WOLF.stun : WOLF.recover)) this.become('prowl');
    // Atingido ainda na entrada, termina de entrar antes de respeitar as paredes.
    if (this.x > edge && this.x < width - edge) this.inside = true;
    if (this.inside) this.x = Math.max(edge, Math.min(width - edge, this.x));
    else this.x += Math.sign(width / 2 - this.x) * WOLF.run * own;
    return { hits, events };
  }

  private prowl(own: number, target: (Prey & { looking?: 1 | -1 }) | null, say: (type: WolfEvent['type']) => void) {
    if (!target) return;
    this.wait -= own;
    this.facing = target.x > this.x ? 1 : -1;
    const gap = Math.abs(target.x - this.x);
    if (this.wait <= 0) {
      const leap = gap < WOLF.far + 14 && this.random() < 0.4;
      this.wait = WOLF.rest;
      this.range = WOLF.near + this.random() * (WOLF.far - WOLF.near);
      this.become(leap ? 'windup' : 'vanish');
      say(leap ? 'windup' : 'vanish');
      return;
    }
    const off = gap - this.range;
    if (Math.abs(off) > 3) this.walk(this.facing * Math.sign(off) * WOLF.trot * own, say);
  }

  /** Escolhe onde surgir: quase sempre nas costas do alvo. Sem espaço de um lado, vai para o outro. */
  private land(target: Prey & { looking?: 1 | -1 }, width: number) {
    const looking = target.looking ?? (this.x > target.x ? 1 : -1);
    const side = this.random() < WOLF.behind ? -looking : looking;
    const edge = margin(width);
    const fits = (s: number) => target.x + s * WOLF.beside > edge && target.x + s * WOLF.beside < width - edge;
    const at = fits(side) || !fits(-side) ? side : -side;
    this.x = target.x + at * WOLF.beside;
    this.facing = -at as 1 | -1;
    this.vx = 0;
    this.pose = WOLF_POSES.rear;
  }

  private walk(dx: number, say: (type: WolfEvent['type']) => void) {
    const before = Math.floor(this.stride / Math.PI);
    this.x += dx;
    this.stride += (dx * this.facing) / 6;
    this.pace = 0.08;
    if (Math.floor(this.stride / Math.PI) !== before) say('step');
  }

  /** Fere quem estiver entre o meio do corpo e `reach`, nestas alturas, uma vez por ataque. */
  private maul<T extends Prey>(prey: T[], reach: number, top: number, bottom: number, hits: Bite<T>[]) {
    const front = this.x + this.facing * reach;
    const [x0, x1] = [Math.min(this.x, front), Math.max(this.x, front)];
    for (const victim of prey) {
      const { box } = victim;
      if (this.struck.has(victim) || x0 >= box.x1 || x1 <= box.x0 || top >= box.y1 || bottom <= box.y0) continue;
      this.struck.add(victim);
      hits.push({ victim, from: -this.facing as 1 | -1, x: victim.x - this.facing * 6, y: (box.y0 + box.y1) / 2 });
    }
  }

  private animate(dt: number) {
    const [target, speed] = this.aim();
    const k = 1 - Math.exp(-speed * dt);
    const mix = (a: number, b: number) => a + (b - a) * k;
    const point = (a: readonly [number, number], b: readonly [number, number]) => [mix(a[0], b[0]), mix(a[1], b[1])] as const;
    const leg = (a: WolfPose['hindNear'], b: WolfPose['hindNear']) => [point(a[0], b[0]), point(a[1], b[1]), point(a[2], b[2])] as const;
    const p = this.pose;
    this.pose = {
      pitch: mix(p.pitch, target.pitch), drop: mix(p.drop, target.drop), open: mix(p.open, target.open), tail: mix(p.tail, target.tail), head: point(p.head, target.head),
      hindNear: leg(p.hindNear, target.hindNear), hindFar: leg(p.hindFar, target.hindFar), foreNear: leg(p.foreNear, target.foreNear), foreFar: leg(p.foreFar, target.foreFar),
    };
  }

  private aim(): [pose: WolfPose, speed: number] {
    const { state, time } = this;
    if (state === 'dead') return time < 0.2 ? [WOLF_POSES.stun, 18] : [WOLF_POSES.fallen, 9];
    if (state === 'stun') return [WOLF_POSES.stun, 30];
    if (state === 'windup') return [WOLF_POSES.low, 14];
    if (state === 'dash') return [WOLF_POSES.leap, 26];
    if (state === 'vanish') return [WOLF_POSES.low, 12];
    if (state === 'arrive') return [WOLF_POSES.rear, 20];
    if (state === 'strike' || (state === 'recover' && time < 0.16)) return [WOLF_POSES.swipe, 45];
    return [WOLF_POSES.rest, 10];
  }

  /** Quanto dele é só aura agora. */
  private get fade() {
    const { state, time } = this;
    if (state === 'vanish') return (time / WOLF.vanish) * 2;
    if (state === 'away') return 2;
    return state === 'arrive' ? Math.max(0, 2 - (time / WOLF.arrive) * 2.3) : 0;
  }

  draw(plot: Plot, groundY: number) {
    const gone = this.alive ? 0 : (this.time - WOLF_MELT.from) / WOLF_MELT.time;
    if (gone >= 1) return;
    const { state, time } = this;
    drawWolf(plot, this.x, groundY, this.facing, this.kind, {
      ...this.pose,
      time: this.clock + (this.alive ? 0 : time),
      stride: this.pace > 0 ? this.stride : null,
      dazed: state === 'stun' || state === 'dead',
      fade: this.fade,
    }, this.flash > 0 ? () => '#e0525a' : this.chill > 0 ? (color) => frost(color, 0.45) : null, this.up, Math.max(0, gone));
    if (state === 'arrive') this.drawRift(plot, groundY);
    if (state === 'strike' || (state === 'recover' && time < 0.1)) this.drawClaws(plot, groundY, state === 'strike' ? time / 0.22 : (WOLF.strike + time) / 0.22);
    if (state === 'stun') drawStars(plot, Math.round(this.x) + this.facing * 24, groundY - 50, WOLF.stun - time);
  }

  /** Aura que se junta no lugar em que ele surge. */
  private drawRift(plot: Plot, groundY: number) {
    const { aura } = WOLF_DESIGNS[this.kind];
    const t = Math.min(1, this.time / WOLF.arrive);
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4;
      const far = (1 - t) * (12 + ((i * 7) % 26));
      if (far < 2) continue;
      plot(Math.round(this.x + Math.cos(a + t * 3) * far), groundY - 3 - Math.max(0, Math.round(20 + Math.sin(a + t * 3) * far)), aura[1 + (i % 3)]!);
    }
  }

  /** Três riscos que descem com as garras. */
  private drawClaws(plot: Plot, groundY: number, t: number) {
    const { aura } = WOLF_DESIGNS[this.kind];
    const end = 1 - Math.min(1, t * 2.2) * 2.1;
    const start = 1 - Math.max(0, t * 1.6 - 0.5) * 2.1;
    for (let n = 0; n < 3; n++) {
      for (let a = end; a < start; a += 0.03) {
        const r = 46 - n * 6;
        const y = Math.round(18 + Math.sin(a) * r * 0.75);
        if (y > 0) plot(Math.round(this.x + this.facing * (4 + Math.cos(a) * r)), groundY - y, a - end < 0.5 ? '#ffffff' : aura[n === 1 ? 3 : 2]!);
      }
    }
  }

  /** Os pontos do corpo agora, com o chão em y = 0. */
  ashes(): { x: number; y: number; color: string }[] {
    const points: { x: number; y: number; color: string }[] = [];
    this.draw((x, y, color) => points.push({ x, y, color }), 0);
    return points;
  }

  /** Em cima da barra de vida ficam os status. */
  get barTop() {
    return -72;
  }

  barX(width: number) {
    return this.health.barX(this.x, width);
  }

  drawBar(plot: Plot, groundY: number, width: number) {
    // Sumido, a barra some com ele: ela entregaria onde ele vai surgir.
    if (this.alive ? !this.gone : this.time < 0.6) this.health.draw(plot, this.barX(width), groundY + this.barTop, 'boss');
  }
}

/** Sempre sobra espaço para o pinguim entre ele e a parede. */
const margin = (width: number) => Math.min(width / 2, HALF + TUNING.halfWidth * 2 + 2);
