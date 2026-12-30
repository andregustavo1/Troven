import { warning } from './pace';
import { drawGlint } from './glint';
import { nearest, type Prey } from './bear';
import { ENTRY, between, drawEyes, drawShade, drawSmoke, veiled } from './entrance';
import { Health, STUN } from './health';
import type { Plot } from './penguin';
import { TUNING, touches, type Box, type Target } from './player';
import { BOSS_LIFE, hasteAt, lifeAt } from './run';
import { CHILL, drawStars, frost } from './snowman';
import { mix } from './spear';
import { WOLF_DESIGNS, WOLF_POSES, drawShard, drawWolf, wolfHead, wolfNeck, type WolfKind, type WolfPose, type WolfSprite } from './wolf-art';

export const WOLF = {
  health: BOSS_LIFE,
  run: 130,
  trot: 66,
  /** Distância que mantém do alvo enquanto espera a hora. */
  near: 66,
  far: 92,
  /** Bote: depois do aviso, encolhido, voa de boca aberta, alto o bastante para quem desliza passar por baixo. */
  dash: 330,
  dashTime: 0.32,
  /** O do lobo espírito atravessa mais. */
  longDash: 0.42,
  /** Teleporte: desfaz-se em aura, some, e a aura avisa onde ele vai surgir, já com as garras no alto. */
  vanish: 0.16,
  away: 0.12,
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
  stun: STUN,
};

/** Garras e presas que o lobo caçador arremessa: elas voltam em arco por cima, e só então ele ataca de novo. */
export const SHARDS = {
  /** Intervalo entre elas, quantas são e quantas a mais com metade da vida. */
  every: 0.22, count: 3, more: 1,
  speed: 250,
  /** Alturas: a de cima passa sobre quem se abaixa; a de baixo, sob quem pula. */
  high: -18, low: -6,
  /** Volta: tempo mínimo e velocidade, altura do arco e velocidade quando devolvida por um parry perfeito. */
  back: 0.45, backSpeed: 250, arc: 78, returned: 330,
  /** Descanso depois de recolher todas. */
  rest: 0.4,
};
/** Cópias do lobo espírito: cada uma repete o bote do ponto de partida, com este atraso. Com metade da vida são duas. */
export const ECHO = { delay: 0.5, again: 0.45, fade: 0.25 };

const HALF = 20;
const HEIGHT = 36;
const FALL_TIME = 1.7;
/** Quando o corpo caído começa a se desfazer, e quanto leva. */
export const WOLF_MELT = { from: 0.8, time: 0.9 };
/** Fora da tela: enquanto está sumido, nada o alcança. */
const NOWHERE: Box = { x0: -1e4, x1: -1e4 + 1, y0: 0, y1: 1 };

export interface Shard {
  x: number; y: number; vx: number; vy: number; fang: boolean;
  /** `returned`: devolvida, vai ferir o próprio lobo. */
  phase: 'out' | 'back' | 'returned' | 'done';
  /** Volta: de onde saiu, quanto leva e quanto já passou. */
  fromX: number; fromY: number; time: number; age: number;
  struck: Set<unknown>;
}
export interface Echo { x: number; facing: 1 | -1; delay: number; age: number; broken: boolean; struck: Set<unknown>; sprite: WolfSprite | null }
/** `shard` ou `echo` quando não foi o próprio lobo que acertou. */
export interface Bite<T> { victim: T; from: 1 | -1; x: number; y: number; shard?: Shard; echo?: Echo }
export interface WolfEvent { type: 'step' | 'windup' | 'dash' | 'vanish' | 'appear' | 'swipe' | 'hurl' | 'catch' | 'returned' | 'echo'; x: number; y: number }
type State = 'enter' | 'prowl' | 'raise' | 'load' | 'hurl' | 'windup' | 'dash' | 'vanish' | 'away' | 'arrive' | 'strike' | 'recover' | 'stun' | 'dead';

/**
 * Os três lobos rondam e dão o bote. O das sombras se teletransporta, de preferência para as costas do alvo;
 * o caçador arremessa garras e presas, que voltam; o espírito deixa uma cópia que repete cada bote.
 */
export class Wolf {
  x = 0;
  level = 0;
  health: Health;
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
  struck = new Set<unknown>();
  private inside = false;
  /** Largura da tela ao entrar e os vultos da entrada. */
  private room = 0;
  private ghosts: WolfSprite[] = [];
  private pose: WolfPose = WOLF_POSES.rest;
  private sprite: WolfSprite | null = null;
  shards: Shard[] = [];
  echoes: Echo[] = [];
  /** Quantas garras e presas ainda faltam arremessar. */
  private left = 0;

  /** Quanto dura o aviso do ataque de agora. */
  private warn = 0.5;

  constructor(readonly kind: WolfKind = 'shadow', private random: () => number = Math.random) {
    this.health = new Health(WOLF.health);
  }

  /** Com metade da vida ou menos, o caçador e o espírito fazem mais. */
  private get enraged() {
    return this.health.current * 2 <= this.health.max;
  }

  private get dashTime() {
    return this.kind === 'spirit' ? WOLF.longDash : WOLF.dashTime;
  }

  get alive() {
    return this.state !== 'dead';
  }

  /** Segundos desde que começou a entrar em cena, ou nulo se já luta. Entrando, ninguém o acerta. */
  get entry() {
    return this.state === 'enter' ? this.time : null;
  }

  /** Sumido no meio de um teleporte, ou ainda chegando. */
  get gone() {
    return this.state === 'enter' || this.state === 'away' || (this.state === 'arrive' && this.time < this.warn * 0.35);
  }

  /** No bote ele passa por cima dos outros; sumido, não há em que esbarrar. */
  get solid() {
    return this.alive && this.state !== 'dash' && !this.gone;
  }

  get box(): Target {
    if (this.gone) return NOWHERE;
    return { x0: this.x - HALF, x1: this.x + HALF, y0: -HEIGHT - this.up, y1: -this.up, parts: [this.head, this.neck] };
  }

  /** Do focinho à nuca e do queixo às orelhas: fica toda à frente do corpo sólido. */
  private get head(): Box {
    const [u, v] = wolfHead(this.pose);
    const [x, y] = [this.x + this.facing * u, -v - this.up];
    const [left, right] = this.facing > 0 ? [10, 13] : [13, 10];
    return { x0: x - left, x1: x + right, y0: y - 15, y1: y + 9 };
  }

  /** Peito e pescoço, entre o corpo e a cabeça. */
  private get neck(): Box {
    const [u, v] = wolfNeck(this.pose);
    const [x, y] = [this.x + this.facing * u, -v - this.up];
    return { x0: x - 12, x1: x + 12, y0: y - 10, y1: y + 10 };
  }

  /** Altura do bote. */
  private get up() {
    if (this.state === 'enter' && this.kind === 'hunter') return HIGH * (1 - between(this.time, ENTRY.hunter.fall, ENTRY.hunter.land) ** 2);
    return this.state === 'dash' ? Math.sin(Math.min(1, this.time / this.dashTime) * Math.PI) * 8 : 0;
  }

  /** Com um golpe a caminho. */
  get clawing() {
    return this.state === 'dash' || this.state === 'strike' || (this.state === 'windup' && this.time > this.warn * 0.4)
      || ((this.state === 'arrive' || this.state === 'raise') && this.time > this.warn * 0.4);
  }

  /** Surge do lado `side`, cada um à sua maneira; `wait` é quanto espera até o primeiro ataque. */
  enter(side: 1 | -1, width: number, wait: number) {
    this.x = side < 0 ? margin(width) + 10 : width - margin(width) - 10;
    this.room = width;
    this.ghosts = [];
    this.facing = -side as 1 | -1;
    this.health = new Health(lifeAt(WOLF.health, this.level));
    this.chill = this.vx = this.flash = this.stride = 0;
    this.pose = WOLF_POSES.rest;
    this.wait = wait;
    this.shards = [];
    this.echoes = [];
    this.inside = false;
    this.become('enter');
  }

  hide() {
    this.shards = [];
    this.echoes = [];
    this.state = 'dead';
    this.time = FALL_TIME;
  }

  /** Tira 2 de vida na cabeça e 1 no corpo. É chefe: nenhum golpe interrompe o ataque dele. */
  hit(direction: number, power: number, y: number, x = this.x): { critical: boolean; destroyed: boolean } {
    const critical = touches(this.head, x, y);
    this.health.damage(critical ? 2 : 1);
    this.flash = 0.09;
    this.vx = direction * power * 0.35;
    const destroyed = this.health.current === 0;
    if (destroyed) {
      this.become('dead');
      this.chill = 0;
      this.shards = [];
      this.echoes = [];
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

  /** O próprio golpe voltou contra ele: não fere, mas atordoa, e o ataque se perde. */
  punish(direction: number) {
    if (!this.alive) return;
    this.vx = direction * 260 * 0.35;
    this.wait = WOLF.rest;
    this.become('stun');
  }

  /** Parry perfeito numa garra ou presa: ela volta reta e fere o próprio lobo. */
  returnShard(shard: Shard) {
    shard.phase = 'returned';
  }

  private become(state: State) {
    this.state = state;
    this.time = 0;
    this.warn = warning(this.random);
    this.struck.clear();
  }

  step<T extends Prey & { looking?: 1 | -1 }>(dt: number, prey: readonly T[], width: number): { hits: Bite<T>[]; events: WolfEvent[] } {
    const hits: Bite<T>[] = [];
    const events: WolfEvent[] = [];
    const say = (type: WolfEvent['type'], x = this.x, y = -20) => events.push({ type, x, y });
    this.flash -= dt;
    this.health.update(dt);
    const own = dt * (this.chill > 0 ? 1 - CHILL.slow : 1) * hasteAt(this.level);
    this.chill = Math.max(0, this.chill - dt);
    // O atordoamento dura o mesmo em qualquer volta.
    this.time += this.state === 'stun' || this.state === 'dead' || this.state === 'enter' ? dt : own;
    this.clock += own;
    this.pace -= dt;
    this.vx *= Math.exp(-7 * dt);
    this.animate(own);
    if (!this.alive) return { hits, events };

    const alive = prey.filter((p) => p.alive !== false);
    const target = nearest(alive, this.x);
    const edge = margin(width);
    const { state } = this;
    this.stepShards(own, alive, width, hits, say);
    this.stepEchoes(own, alive, width, hits, say);
    if (state === 'enter') {
      if (this.time >= ENTRY[this.kind].end) {
        this.inside = true;
        this.become('prowl');
      }
      return { hits, events };
    }
    this.x += this.vx * dt;
    if (state === 'prowl') this.prowl(own, target, say);
    else if (state === 'windup') {
      if (this.time >= this.warn) {
        this.become('dash');
        say('dash');
        if (this.kind === 'spirit') this.split();
      }
    } else if (state === 'dash') {
      this.x += this.facing * WOLF.dash * own;
      // De pé ou abaixado perto dele leva a mordida; bem rente ao chão, no meio do voo, passa por baixo.
      this.maul(alive, 34, -HEIGHT - this.up, -7 - this.up, hits);
      if (this.time >= this.dashTime) this.become('recover');
    } else if (state === 'vanish') {
      if (this.time >= WOLF.vanish) this.become('away');
    } else if (state === 'away') {
      if (this.time >= WOLF.away) {
        if (target) this.land(target, width);
        this.become('arrive');
        say('appear');
      }
    } else if (state === 'load') {
      if (this.time >= this.warn) {
        this.left = SHARDS.count + (this.enraged ? SHARDS.more : 0);
        this.become('hurl');
        this.hurl(say);
      }
    } else if (state === 'hurl') {
      if (this.time >= SHARDS.every) {
        this.time = 0;
        if (this.left) this.hurl(say);
        else this.become('recover');
      }
    } else if (state === 'arrive' || state === 'raise') {
      if (this.time >= this.warn) {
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
    // Sem as garras e as presas, ele só se afasta: é a hora de atacá-lo.
    const bare = this.shards.length > 0;
    if (bare) this.wait = SHARDS.rest;
    this.wait -= own;
    this.facing = target.x > this.x ? 1 : -1;
    const gap = Math.abs(target.x - this.x);
    if (this.wait <= 0) {
      const move = this.choose(gap);
      this.wait = WOLF.rest;
      this.range = WOLF.near + this.random() * (WOLF.far - WOLF.near);
      this.become(move);
      say(move === 'vanish' ? 'vanish' : 'windup');
      return;
    }
    const off = gap - (bare ? WOLF.far + 30 : this.range);
    if (Math.abs(off) > 3) this.walk(this.facing * Math.sign(off) * WOLF.trot * own, say);
  }

  private choose(gap: number): 'windup' | 'vanish' | 'raise' | 'load' {
    const roll = this.random();
    const reach = gap < WOLF.far + 14;
    if (this.kind === 'shadow') return reach && roll < 0.4 ? 'windup' : 'vanish';
    if (gap < WOLF.reach + 8 && roll < 0.5) return 'raise';
    if (this.kind === 'spirit') return 'windup';
    return reach && roll > 0.7 ? 'windup' : 'load';
  }

  /** Arremessa a próxima garra ou presa, numa das duas alturas. */
  private hurl(say: (type: WolfEvent['type'], x?: number, y?: number) => void) {
    this.left--;
    const [x, y] = [this.x + this.facing * 30, this.random() < 0.5 ? SHARDS.high : SHARDS.low];
    this.shards.push({ x, y, vx: this.facing * SHARDS.speed, vy: 0, fang: y === SHARDS.high, phase: 'out', fromX: x, fromY: y, time: 0, age: 0, struck: new Set() });
    say('hurl', x, y);
  }

  private stepShards<T extends Prey>(own: number, prey: T[], width: number, hits: Bite<T>[], say: (type: WolfEvent['type'], x?: number, y?: number) => void) {
    const [u, v] = wolfHead(this.pose);
    const mouth = { x: this.x + this.facing * u, y: -v + 4 };
    const turn = (s: Shard) => {
      const time = Math.max(SHARDS.back, Math.abs(s.x - mouth.x) / SHARDS.backSpeed);
      Object.assign(s, { phase: 'back', fromX: s.x, fromY: s.y, time, age: 0 });
    };
    for (const s of this.shards) {
      const before = { x: s.x, y: s.y };
      if (s.phase === 'out') {
        s.x += s.vx * own;
        if (s.x < 5 || s.x > width - 5) turn(s);
      } else if (s.phase === 'back') {
        s.age += own;
        const t = Math.min(1, s.age / s.time);
        // Curva que passa por cima e desce até a boca, onde quer que ele esteja agora.
        const top = Math.min(s.fromY, mouth.y) - SHARDS.arc;
        const at = (a: number, c: number, b: number) => a * (1 - t) ** 2 + 2 * c * t * (1 - t) + b * t * t;
        s.x = at(s.fromX, (s.fromX + mouth.x) / 2, mouth.x);
        s.y = at(s.fromY, top, mouth.y);
        if (t >= 1) {
          s.phase = 'done';
          say('catch', s.x, s.y);
        }
      } else if (s.phase === 'returned') {
        const [dx, dy] = [this.x - s.x, -20 - s.y];
        const far = Math.hypot(dx, dy);
        const go = Math.min(far, SHARDS.returned * own);
        s.x += (dx / (far || 1)) * go;
        s.y += (dy / (far || 1)) * go;
        if (far < 16) {
          s.phase = 'done';
          say('returned', s.x, s.y);
        }
      }
      [s.vx, s.vy] = [(s.x - before.x) / (own || 1), (s.y - before.y) / (own || 1)];
      if (s.phase !== 'out' && s.phase !== 'back') continue;
      for (const victim of prey) {
        const { box } = victim;
        if (s.struck.has(victim) || s.x + 5 < box.x0 || s.x - 5 > box.x1 || s.y + 3 < box.y0 || s.y - 3 > box.y1) continue;
        s.struck.add(victim);
        hits.push({ victim, from: s.vx > 0 ? -1 : 1, x: s.x, y: s.y, shard: s });
        // Acertou: já começa a voltar. O parry perfeito muda isso logo em seguida.
        if (s.phase === 'out') turn(s);
        break;
      }
    }
    this.shards = this.shards.filter((s) => s.phase !== 'done');
  }

  /** O bote do espírito deixa cópias no ponto de partida. */
  private split() {
    for (let i = 0; i < (this.enraged ? 2 : 1); i++) {
      this.echoes.push({ x: this.x, facing: this.facing, delay: ECHO.delay + i * ECHO.again, age: 0, broken: false, struck: new Set(), sprite: null });
    }
  }

  /** Cada cópia espera encolhida, repete o bote e se desfaz. */
  private stepEchoes<T extends Prey>(own: number, prey: T[], width: number, hits: Bite<T>[], say: (type: WolfEvent['type'], x?: number, y?: number) => void) {
    const edge = margin(width);
    for (const e of this.echoes) {
      const before = e.age - e.delay;
      e.age += own;
      const now = e.age - e.delay;
      if (before < 0 && now >= 0) say('echo', e.x);
      if (now < 0 || now > this.dashTime || e.broken) continue;
      e.x = Math.max(edge, Math.min(width - edge, e.x + e.facing * WOLF.dash * own));
      const up = this.echoUp(e);
      this.maul(prey, 34, -HEIGHT - up, -7 - up, hits, e);
    }
    this.echoes = this.echoes.filter((e) => !e.broken && e.age < e.delay + this.dashTime + ECHO.fade);
  }

  private echoUp({ age, delay }: Echo) {
    return Math.sin(Math.max(0, Math.min(1, (age - delay) / this.dashTime)) * Math.PI) * 8;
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
  private maul<T extends Prey>(prey: T[], reach: number, top: number, bottom: number, hits: Bite<T>[], echo?: Echo) {
    const { x, facing } = echo ?? this;
    const { struck } = echo ?? this;
    const front = x + facing * reach;
    const [x0, x1] = [Math.min(x, front), Math.max(x, front)];
    for (const victim of prey) {
      const { box } = victim;
      if (struck.has(victim) || x0 >= box.x1 || x1 <= box.x0 || top >= box.y1 || bottom <= box.y0) continue;
      struck.add(victim);
      hits.push({ victim, from: -facing as 1 | -1, x: victim.x - facing * 6, y: (box.y0 + box.y1) / 2, echo });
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
    if (state === 'enter') {
      // Na última parte, todos se erguem e uivam para o céu.
      if (time >= ENTRY[this.kind].howl) return [HOWL, 9];
      if (this.kind !== 'hunter') return [WOLF_POSES.low, 12];
      return time < ENTRY.hunter.land ? [WOLF_POSES.leap, 20] : [WOLF_POSES.low, 45];
    }
    // O aviso aparece inteiro logo no começo, para sobrar tempo de reagir.
    if (state === 'windup') return [WOLF_POSES.low, 32];
    if (state === 'dash') return [WOLF_POSES.leap, 26];
    if (state === 'vanish') return [WOLF_POSES.low, 12];
    if (state === 'arrive' || state === 'raise' || state === 'load') return [WOLF_POSES.rear, 34];
    // Cada arremesso é uma patada.
    if (state === 'hurl') return [time < SHARDS.every * 0.55 ? WOLF_POSES.swipe : WOLF_POSES.rear, 40];
    if (state === 'strike' || (state === 'recover' && time < 0.16)) return [WOLF_POSES.swipe, 45];
    return [WOLF_POSES.rest, 10];
  }

  /** Quanto dele é só aura agora. */
  private get fade() {
    const { state, time } = this;
    if (state === 'vanish') return (time / WOLF.vanish) * 2;
    if (state === 'away') return 2;
    if (state === 'enter' && this.kind !== 'hunter') return 2 - between(time, ENTRY[this.kind].form, ENTRY[this.kind].howl) * 2;
    return state === 'arrive' ? Math.max(0, 2 - (time / this.warn) * 5) : 0;
  }

  draw(plot: Plot, groundY: number) {
    const gone = this.alive ? 0 : (this.time - WOLF_MELT.from) / WOLF_MELT.time;
    if (gone >= 1) return;
    const { state, time } = this;
    for (const e of this.echoes) this.drawEcho(plot, groundY, e);
    if (state === 'enter') {
      this.drawEntry(plot, groundY);
      if (time < (this.kind === 'hunter' ? ENTRY.hunter.fall : ENTRY[this.kind].form)) return;
    }
    this.sprite = drawWolf(plot, this.x, groundY, this.facing, this.kind, {
      ...this.pose,
      time: this.clock + (this.alive ? 0 : time),
      stride: this.pace > 0 ? this.stride : null,
      dazed: state === 'stun' || state === 'dead',
      fade: this.fade,
    }, this.flash > 0 ? () => '#e0525a' : this.chill > 0 ? (color) => frost(color, 0.45) : null, this.sprite, this.up, Math.max(0, gone));
    if (state === 'arrive') this.drawRift(plot, groundY);
    const left = state === 'windup' || state === 'load' || state === 'arrive' || state === 'raise' ? this.warn - time : 0;
    const [u, v] = wolfHead(this.pose);
    drawGlint(plot, this.x + this.facing * (u + 2), groundY - v - this.up - 2, left);
    if (state === 'strike' || (state === 'recover' && time < 0.1)) this.drawClaws(plot, groundY, state === 'strike' ? time / 0.22 : (WOLF.strike + time) / 0.22);
    if (state === 'stun') drawStars(plot, Math.round(this.x) + this.facing * 24, groundY - 50, WOLF.stun - time);
  }

  /** O que se vê antes do corpo: fumaça e olhos, o vulto nos troncos ou os ecos correndo. */
  private drawEntry(plot: Plot, groundY: number) {
    const { time, kind, facing, room } = this;
    if (kind === 'shadow') {
      const { form, howl } = ENTRY.shadow;
      drawSmoke(plot, this.x, groundY, time, between(time, 0, 0.5) * (1 - between(time, howl, howl + 0.5)), SMOKE);
      const [u, v] = wolfHead(this.pose);
      // Piscam uma vez antes de o corpo aparecer.
      const open = between(time, 0.3, 0.5) * (Math.abs(time - 0.72) < 0.05 ? 0 : 1);
      if (time < form + 0.5) drawEyes(plot, this.x + facing * (u - 1), groundY - v - 2, open, 5, 4, '#ff5a3c', '#8a1420');
    } else if (kind === 'hunter') {
      const { hops, fall, land } = ENTRY.hunter;
      if (time < hops) {
        // Vem do lado de quem o espera, pulando entre os troncos do fundo.
        const k = time / hops;
        const [from, to] = facing < 0 ? [-40, room + 44] : [room + 40, -44];
        const hop = (k * 3) % 1;
        this.ghosts[0] = drawWolf(plot, from + (to - from) * k, groundY, -facing as 1 | -1, kind, { ...(hop < 0.72 ? WOLF_POSES.leap : WOLF_POSES.low), time: this.clock, stride: null, dazed: false, fade: 0 }, distant, null, 34 + Math.sin(hop * Math.PI) * 26);
      } else if (time < land) drawShade(plot, this.x, groundY, 26 * between(time, hops, fall + 0.1), '#143129');
    } else {
      const { gap, run } = ENTRY.spirit;
      for (let i = 0; i < 3; i++) {
        const k = between(time, i * gap, i * gap + run);
        if (k <= 0 || k >= 1) continue;
        const side = i % 2 ? 1 : -1;
        const x = this.x + side * (room * 0.7 + 30) * (1 - k ** 1.5);
        this.ghosts[i] = drawWolf(plot, x, groundY, -side as 1 | -1, kind, { ...WOLF_POSES.leap, time: this.clock, stride: null, dazed: false, fade: 0.35 + k * 0.5 }, violet, this.ghosts[i] ?? null, Math.sin(k * Math.PI) * (12 + i * 12));
      }
    }
  }

  /** A cópia, toda em tons de roxo: junta-se da aura, repete o bote e volta a ser aura. */
  private drawEcho(plot: Plot, groundY: number, e: Echo) {
    const now = e.age - e.delay;
    const out = now - this.dashTime;
    const leaping = now >= 0;
    e.sprite = drawWolf(plot, e.x, groundY, e.facing, this.kind, {
      ...(leaping ? WOLF_POSES.leap : WOLF_POSES.low),
      time: this.clock, stride: null, dazed: false,
      fade: out > 0 ? (out / ECHO.fade) * 2 : Math.max(0, 1.7 - (e.age / ECHO.delay) * 2.2),
    }, violet, e.sprite, this.echoUp(e));
  }

  /** Garras e presas no ar, na frente de todos. */
  drawShards(plot: Plot, groundY: number) {
    for (const s of this.shards) drawShard(plot, s.x, groundY + s.y, Math.atan2(s.vy, s.vx), s.fang, this.clock, WOLF_DESIGNS[this.kind].aura);
  }

  /** Aura que se junta no lugar em que ele surge. */
  private drawRift(plot: Plot, groundY: number) {
    const { aura } = WOLF_DESIGNS[this.kind];
    const t = Math.min(1, this.time / this.warn);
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

  /** Altura da barra de vida. */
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

/** De onde o caçador despenca: bem acima da tela. */
const HIGH = 300;
const HOWL: WolfPose = { ...WOLF_POSES.rear, pitch: 0.2, drop: 0, head: [-5, 7], open: 1, foreNear: WOLF_POSES.rest.foreNear, foreFar: WOLF_POSES.rest.foreFar, hindNear: WOLF_POSES.rest.hindNear, hindFar: WOLF_POSES.rest.hindFar };
const SMOKE = ['#120610', '#220a16', '#3a101e', '#64202c'];
/** Longe, no meio da névoa. */
const distant = veiled('#1f4c40', 0.72);

const VIOLET = new Map<string, string>();
/** Uma cor do lobo na cópia dele. */
function violet(color: string): string {
  let tone = VIOLET.get(color);
  if (!tone) {
    const light = parseInt(color.slice(3, 5), 16) / 255;
    tone = mix(mix('#3a1688', '#e2b4ff', light), '#b45cff', 0.25);
    VIOLET.set(color, tone);
  }
  return tone;
}

/** Sempre sobra espaço para o pinguim entre ele e a parede. */
const margin = (width: number) => Math.min(width / 2, HALF + TUNING.halfWidth * 2 + 2);
