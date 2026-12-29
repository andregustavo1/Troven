import { nearest, type Prey } from './bear';
import { ENTRY, between, veiled } from './entrance';
import { Health, STUN } from './health';
import { POSES, drawMammoth, drawMask, maskOf, throatOf, tuskOf, type MammothPose } from './mammoth-art';
import type { Plot } from './penguin';
import { TUNING, type Box } from './player';
import { BOSS_LIFE, hasteAt, lifeAt } from './run';
import { CHILL, drawStars, frost } from './snowman';

export const MAMMOTH = {
  health: BOSS_LIFE,
  /** Com esta parte da vida ou menos, a máscara cai e as presas crescem. */
  shedAt: 0.5,
  tusks: 1.35,
  shedTime: 1.2,
  /** Pesado: anda devagar e demora a se virar. */
  walk: 27,
  turn: 0.28,
  /** Descanso entre um ataque e outro. */
  rest: 0.85,
  stun: STUN,
  /** Golpe de presas, de baixo para cima: aviso, trecho em que machuca e descanso. */
  slashWindup: 0.58,
  slashHit: 0.13,
  slashEnd: 0.6,
  /** Alcance das presas a partir do meio do corpo, na primeira fase. */
  reach: 60,
  /** Pisada: tempo erguido, com a garganta exposta, e descanso. */
  stompWindup: 0.85,
  stompEnd: 0.65,
  /** Investida curta. */
  chargeWindup: 0.55,
  chargeSpeed: 190,
  chargeTime: 0.4,
  chargeEnd: 0.55,
  /** Pedra, só sem a máscara: presas cravadas no chão, e descanso depois de lançar. */
  digWindup: 0.75,
  digEnd: 0.6,
};

/** O tremor da pisada corre pelo chão para os dois lados; dá para pular. */
export const QUAKE = { speed: 210, range: 92, height: 9, width: 10, back: 330 };
export const ROCK = { radius: 7, gravity: 620, slowest: 0.62, perPixel: 0.0022, back: 330 };

const HALF = 28;
/** Quanto a frente do corpo recua quando ele se ergue. */
const LIFT = 14;
const HEIGHT = 64;
/** Golpes à frente disto e acima desta altura batem na cabeça e nas presas. */
const GUARD = { u: 4, v: 29 };
const ENTER_SPEED = 78;
const ROAR = 0.9;

/** Vulto que ganha cor ao sair da nevasca. */
const storm = [0.8, 0.66, 0.5, 0.34, 0.18, 0].map((amount) => veiled('#c39c8c', amount));

export interface Quake { x: number; side: 1 | -1; ran: number; reflected: boolean; spent: boolean; struck: Set<unknown> }
export interface Rock { x: number; y: number; vx: number; vy: number; spin: number; reflected: boolean; dead: boolean }
export interface MammothHit<T> { kind: 'tusk' | 'quake' | 'rock'; victim: T; from: 1 | -1; x: number; y: number; quake?: Quake; rock?: Rock }
export type MammothEvent =
  | { type: 'arrive'; x: number }
  | { type: 'step' | 'slash' | 'charge' | 'dig' | 'roar' | 'shed' }
  | { type: 'stomp' | 'heave' | 'quake' | 'returned' | 'shatter' | 'maskland'; x: number; y: number };

type State = 'enter' | 'roar' | 'walk' | 'slash' | 'stomp' | 'charge' | 'dig' | 'shed' | 'stun' | 'dead';

/** Segundo chefe: lento, protegido na frente pela cabeça e pelas presas, com o ponto fraco na garganta. */
export class Mammoth {
  x = 0;
  /** Volta atual: mais vida e mais velocidade. */
  level = 0;
  health = new Health(MAMMOTH.health);
  chill = 0;
  facing: 1 | -1 = -1;
  quakes: Quake[] = [];
  rocks: Rock[] = [];
  /** Segunda fase: sem máscara e com as presas maiores. */
  bare = false;
  /** Tamanho atual das presas. */
  tusks = 1;
  private state: State = 'enter';
  private time = 0;
  private wait = 0;
  private spot = 0;
  private vx = 0;
  private flash = 0;
  private stride = 0;
  private pace = 0;
  private turning = 0;
  private clock = 0;
  /** O ataque atual já saiu; quem ele já pegou. */
  private done = false;
  private struck = new Set<unknown>();
  private pose: MammothPose = POSES.rest;
  private mask: { x: number; y: number; vx: number; vy: number; angle: number; spin: number; age: number; down: boolean; facing: 1 | -1 } | null = null;

  constructor(private random: () => number = Math.random) {}

  /** Segundos desde que começou a entrar em cena, ou nulo se já luta. Entrando, ninguém o acerta. */
  get entry() {
    return this.state === 'enter' ? this.time : null;
  }

  get solid() {
    return this.alive && this.state !== 'enter';
  }

  get alive() {
    return this.state !== 'dead';
  }

  /** Com as presas a caminho de alguém. */
  get clawing() {
    return (this.state === 'slash' && this.time > MAMMOTH.slashWindup * 0.4) || (this.state === 'charge' && this.time > MAMMOTH.chargeWindup * 0.4);
  }

  /** Corpo sólido, que também é onde pode ser atingido. Erguido, a frente recua e a garganta fica ao alcance. */
  get box(): Box {
    const front = HALF - LIFT * Math.max(0, Math.min(1, this.pose.rear / POSES.stomp.rear));
    const [a, b] = this.facing > 0 ? [HALF, front] : [front, HALF];
    return { x0: this.x - a, x1: this.x + b, y0: -HEIGHT, y1: 0 };
  }

  /** As presas cobrem a garganta; ela só abre quando ele se ergue para pisar. */
  get exposed() {
    return this.state === 'stomp' && this.pose.rear + this.pose.tilt > 0.35;
  }

  get throat() {
    const [u, v] = throatOf(this.pose);
    return { x: this.x + this.facing * u, y: -v };
  }

  private get reach() {
    return HALF + (MAMMOTH.reach - HALF) * this.tusks;
  }

  hide() {
    this.state = 'dead';
    this.time = 99;
    this.quakes = [];
    this.rocks = [];
    this.mask = null;
  }

  /** Sai da nevasca do lado da tela mais longe do alvo. */
  enter(target: number, width: number) {
    this.facing = target < width / 2 ? -1 : 1;
    this.x = this.facing < 0 ? width + 66 : -66;
    this.spot = this.facing < 0 ? width - margin(width) - 6 : margin(width) + 6;
    this.health = new Health(lifeAt(MAMMOTH.health, this.level));
    this.quakes = [];
    this.rocks = [];
    this.mask = null;
    this.chill = this.vx = this.flash = this.stride = this.turning = 0;
    this.pose = POSES.rest;
    this.bare = false;
    this.tusks = 1;
    this.wait = 0.5;
    this.become('enter');
  }

  /**
   * Na garganta exposta tira 2 de vida; no corpo e nas pernas, 1. Na cabeça e nas presas não tira
   * nada. Nenhum golpe interrompe o ataque dele.
   */
  hit(direction: number, power: number, y: number, x = this.x): { critical: boolean; destroyed: boolean; blocked: boolean } {
    const { throat } = this;
    const critical = this.exposed && Math.abs(x - throat.x) < 12 && Math.abs(y - throat.y) < 11;
    const blocked = !critical && y < -GUARD.v && (x - this.x) * this.facing > GUARD.u;
    if (!blocked) {
      this.health.damage(critical ? 2 : 1);
      this.flash = 0.09;
      this.vx = direction * power * 0.12;
    }
    const destroyed = this.health.current === 0;
    if (destroyed) {
      this.become('dead');
      this.chill = 0;
      this.quakes = [];
      this.rocks = [];
    }
    return { critical, destroyed, blocked };
  }

  /** O alvo se teletransportou para `x`: a investida e a pedra que ele preparava recomeçam. */
  lose(x: number) {
    if ((this.state !== 'charge' && this.state !== 'dig') || this.done) return;
    this.facing = x > this.x ? 1 : -1;
    this.become(this.state);
  }

  /** Bola do boneco aliado: tira 1 de vida e deixa mais lento. */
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
    this.vx = direction * 160 * 0.12;
    this.become('stun');
  }

  /** Parry perfeito no tremor: ele volta pelo chão. */
  returnQuake(quake: Quake, x: number) {
    quake.spent = true;
    const side = this.x > x ? 1 : -1;
    this.quakes.push({ x: x + side * 8, side, ran: 0, reflected: true, spent: false, struck: new Set() });
  }

  /** Parry perfeito na pedra: ela volta reta até ele. */
  returnRock(rock: Rock) {
    const dx = this.x - rock.x;
    const dy = -30 - rock.y;
    const long = Math.hypot(dx, dy) || 1;
    Object.assign(rock, { reflected: true, vx: (dx / long) * ROCK.back, vy: (dy / long) * ROCK.back });
  }

  step<T extends Prey>(dt: number, prey: readonly T[], width: number): { hits: MammothHit<T>[]; events: MammothEvent[] } {
    const hits: MammothHit<T>[] = [];
    const events: MammothEvent[] = [];
    this.flash -= dt;
    this.health.update(dt);
    // O congelamento atrasa tudo o que é dele, inclusive o tremor e as pedras.
    const own = dt * (this.chill > 0 ? 1 - CHILL.slow : 1) * hasteAt(this.level);
    this.chill = Math.max(0, this.chill - dt);
    const alive = prey.filter((p) => p.alive !== false);
    this.stepQuakes(dt, own, alive, hits, events);
    this.stepRocks(dt, own, alive, hits, events);
    this.stepMask(dt, events);

    this.pace -= dt;
    if (this.state !== 'walk' && this.state !== 'enter') this.pace = 0;
    this.vx *= Math.exp(-7 * dt);
    if (this.state !== 'enter') this.x = this.within(this.x + this.vx * dt, width);
    this.time += this.state === 'stun' || this.state === 'enter' ? dt : own;
    this.animate(own);

    const target = nearest(alive, this.x);
    if (this.state === 'enter') {
      const left = this.spot - this.x;
      const { walk, stomp, end } = ENTRY.mammoth;
      if (this.time >= walk && left) this.move(Math.sign(left) * Math.min(Math.abs(left), ENTER_SPEED * dt), events);
      if (this.time >= stomp && !this.done) {
        this.done = true;
        events.push({ type: 'arrive', x: this.x + this.facing * 16 });
      }
      if (this.time >= end) {
        this.become('roar');
        events.push({ type: 'roar' });
      }
    } else if (this.state === 'roar') {
      if (this.time >= ROAR) this.become('walk');
    } else if (this.state === 'shed') this.shed(events);
    else if (this.state === 'stun') {
      if (this.time >= MAMMOTH.stun) {
        this.wait = 0.3;
        this.become('walk');
      }
    } else if (this.state === 'slash') this.slash(alive, hits, events);
    else if (this.state === 'stomp') this.stomp(events);
    else if (this.state === 'charge') this.charge(own, alive, width, hits, events);
    else if (this.state === 'dig') this.dig(target, events);
    else if (this.state === 'walk') this.walk(own, target, width, events);
    return { hits, events };
  }

  private become(state: State) {
    this.state = state;
    this.time = 0;
    this.done = false;
    this.struck.clear();
  }

  private finish() {
    this.wait = MAMMOTH.rest;
    this.become('walk');
  }

  private within(x: number, width: number) {
    const edge = margin(width);
    return Math.max(edge, Math.min(width - edge, x));
  }

  private walk(own: number, target: Prey | null, width: number, events: MammothEvent[]) {
    if (!this.bare && this.health.current <= this.health.max * MAMMOTH.shedAt) {
      this.become('shed');
      events.push({ type: 'roar' });
      return;
    }
    if (!target) return;
    this.wait -= own;
    const dx = target.x - this.x;
    // O corpo pesado leva um tempo para se virar.
    if (Math.abs(dx) > 8 && dx * this.facing < 0) {
      this.turning += own;
      if (this.turning < MAMMOTH.turn) return;
      this.facing = dx > 0 ? 1 : -1;
    }
    this.turning = 0;
    const gap = Math.abs(dx) - HALF - TUNING.halfWidth;
    if (this.wait <= 0) {
      const attack = this.choose(gap);
      if (attack) {
        this.become(attack);
        if (attack === 'dig') events.push({ type: 'dig' });
        return;
      }
    }
    if (gap < 12) return;
    this.move(this.within(this.x + this.facing * MAMMOTH.walk * own, width) - this.x, events);
  }

  /** Cada distância tem os seus ataques; nenhum é certo, para não dar para decorar. */
  private choose(gap: number): 'slash' | 'stomp' | 'charge' | 'dig' | null {
    const luck = this.random();
    if (gap < this.reach - HALF - 10) return luck < 0.6 ? 'slash' : 'stomp';
    if (this.bare && gap > 70) return luck < 0.7 ? 'dig' : 'charge';
    if (gap < 62) return luck < 0.45 ? 'stomp' : 'charge';
    // Longe demais para a investida alcançar, chega mais perto antes.
    return gap < 105 || this.wait < -0.9 ? 'charge' : null;
  }

  private move(dx: number, events: MammothEvent[]) {
    const before = Math.floor(this.stride / Math.PI);
    this.x += dx;
    if (dx) this.pace = 0.08;
    this.stride += Math.abs(dx) / 7;
    if (Math.floor(this.stride / Math.PI) !== before) events.push({ type: 'step' });
  }

  /** As presas pegam quem estiver na frente, entre estas alturas. */
  private gore<T extends Prey>(prey: T[], top: number, hits: MammothHit<T>[]) {
    const [near, far] = [this.x + this.facing * 16, this.x + this.facing * this.reach];
    const area = { x0: Math.min(near, far), x1: Math.max(near, far), y0: top, y1: -2 };
    for (const victim of prey) {
      if (this.struck.has(victim) || !overlap(area, victim.box)) continue;
      this.struck.add(victim);
      const { y0, y1 } = victim.box;
      hits.push({ kind: 'tusk', victim, from: -this.facing as 1 | -1, x: victim.x - this.facing * 6, y: (y0 + y1) / 2 });
    }
  }

  private slash<T extends Prey>(prey: T[], hits: MammothHit<T>[], events: MammothEvent[]) {
    const since = this.time - MAMMOTH.slashWindup;
    if (since < 0) return;
    if (!this.done) {
      this.done = true;
      this.vx = this.facing * 40;
      events.push({ type: 'slash' });
    }
    if (since < MAMMOTH.slashHit) this.gore(prey, -56, hits);
    else if (since >= MAMMOTH.slashHit + MAMMOTH.slashEnd) this.finish();
  }

  private stomp(events: MammothEvent[]) {
    if (!this.done && this.time >= MAMMOTH.stompWindup) {
      this.done = true;
      const x = this.x + this.facing * 12;
      for (const side of [1, -1] as const) this.quakes.push({ x, side, ran: 0, reflected: false, spent: false, struck: new Set() });
      events.push({ type: 'stomp', x, y: 0 });
    }
    if (this.time >= MAMMOTH.stompWindup + MAMMOTH.stompEnd) this.finish();
  }

  private charge<T extends Prey>(own: number, prey: T[], width: number, hits: MammothHit<T>[], events: MammothEvent[]) {
    const since = this.time - MAMMOTH.chargeWindup;
    if (since < 0) return;
    if (!this.done) {
      this.done = true;
      events.push({ type: 'charge' });
    }
    if (since < MAMMOTH.chargeTime) {
      this.x = this.within(this.x + this.facing * MAMMOTH.chargeSpeed * own, width);
      this.stride += own * 22;
      this.gore(prey, -36, hits);
    } else if (since >= MAMMOTH.chargeTime + MAMMOTH.chargeEnd) this.finish();
  }

  private dig(target: Prey | null, events: MammothEvent[]) {
    if (!this.done && this.time >= MAMMOTH.digWindup) {
      this.done = true;
      const [u] = tuskOf(POSES.dig, this.tusks);
      const x = this.x + this.facing * u;
      const y = -18;
      const to = target ?? { x: x + this.facing * 100, box: null };
      const time = ROCK.slowest + Math.abs(to.x - x) * ROCK.perPixel;
      // Cai no meio do corpo de quem estava lá na hora do lançamento.
      this.rocks.push({ x, y, vx: (to.x - x) / time, vy: (-10 - y) / time - (ROCK.gravity * time) / 2, spin: 0, reflected: false, dead: false });
      events.push({ type: 'heave', x, y });
    }
    if (this.time >= MAMMOTH.digWindup + MAMMOTH.digEnd) this.finish();
  }

  /** A máscara cai e as presas crescem. */
  private shed(events: MammothEvent[]) {
    if (!this.done && this.time >= 0.35) {
      this.done = true;
      this.bare = true;
      const [u, v] = maskOf(this.pose);
      this.mask = { x: this.x + this.facing * u, y: -v, vx: this.facing * 34, vy: -120, angle: this.pose.tilt, spin: -5, age: 0, down: false, facing: this.facing };
      events.push({ type: 'shed' });
    }
    if (this.done) {
      const t = Math.min(1, (this.time - 0.35) / 0.55);
      // Passa um pouco do tamanho e volta.
      this.tusks = 1 + (MAMMOTH.tusks - 1) * (t + Math.sin(t * Math.PI) * 0.35);
    }
    if (this.time >= MAMMOTH.shedTime) {
      this.tusks = MAMMOTH.tusks;
      this.wait = 0.2;
      this.become('walk');
    }
  }

  private stepMask(dt: number, events: MammothEvent[]) {
    const m = this.mask;
    if (!m) return;
    m.age += dt;
    if (m.down) {
      if (m.age > 2.6) this.mask = null;
      return;
    }
    m.vy += 520 * dt;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.angle += m.spin * dt;
    if (m.y < -8) return;
    m.y = -8;
    m.angle = -Math.PI / 2 - 0.15;
    m.down = true;
    m.age = 0;
    events.push({ type: 'maskland', x: m.x, y: 0 });
  }

  private stepQuakes<T extends Prey>(dt: number, own: number, prey: T[], hits: MammothHit<T>[], events: MammothEvent[]) {
    for (const q of this.quakes) {
      const before = Math.floor(q.ran / 9);
      const far = q.reflected ? QUAKE.back * dt : QUAKE.speed * own;
      q.ran += far;
      q.x += q.side * far;
      if (Math.floor(q.ran / 9) !== before) events.push({ type: 'quake', x: q.x, y: 0 });
      if (q.reflected) {
        const { x0, x1 } = this.box;
        if (this.alive && !q.spent && q.x > x0 && q.x < x1) {
          q.spent = true;
          events.push({ type: 'returned', x: q.x, y: -10 });
        }
        continue;
      }
      const box = { x0: q.x - QUAKE.width / 2, x1: q.x + QUAKE.width / 2, y0: -QUAKE.height, y1: 0 };
      for (const victim of prey) {
        if (q.spent || q.struck.has(victim) || !overlap(box, victim.box)) continue;
        q.struck.add(victim);
        hits.push({ kind: 'quake', victim, from: -q.side as 1 | -1, x: q.x, y: -6, quake: q });
      }
    }
    const range = QUAKE.range * (this.bare ? 1.25 : 1);
    this.quakes = this.quakes.filter((q) => !q.spent && q.ran < (q.reflected ? 500 : range));
  }

  private stepRocks<T extends Prey>(dt: number, own: number, prey: T[], hits: MammothHit<T>[], events: MammothEvent[]) {
    for (const r of this.rocks) {
      const time = r.reflected ? dt : own;
      if (!r.reflected) r.vy += ROCK.gravity * time;
      r.x += r.vx * time;
      r.y += r.vy * time;
      r.spin += time * 9 * Math.sign(r.vx);
      const box = { x0: r.x - ROCK.radius + 1, x1: r.x + ROCK.radius - 1, y0: r.y - ROCK.radius + 1, y1: r.y + ROCK.radius - 1 };
      if (r.reflected) {
        if (this.alive && overlap(box, this.box)) {
          r.dead = true;
          events.push({ type: 'returned', x: r.x, y: r.y });
        }
      } else {
        for (const victim of prey) {
          if (r.dead || r.reflected || !overlap(box, victim.box)) continue;
          // Aparada com perfeição, `returnRock` a traz de volta.
          r.dead = true;
          hits.push({ kind: 'rock', victim, from: r.vx > 0 ? -1 : 1, x: r.x, y: r.y, rock: r });
        }
      }
      if (!r.dead && r.y > -ROCK.radius + 2) {
        r.dead = true;
        events.push({ type: 'shatter', x: r.x, y: -2 });
      }
    }
    // Uma pedra que acabou de pegar alguém ainda pode ser devolvida neste passo.
    this.rocks = this.rocks.filter((r) => !r.dead || hits.some((h) => h.rock === r));
  }

  /** Leva a pose atual até a do momento; os golpes são secos, o resto é pesado. */
  private animate(dt: number) {
    this.clock += dt;
    const [target, speed] = this.aim();
    const k = 1 - Math.exp(-speed * dt);
    const mix = (a: number, b: number) => a + (b - a) * k;
    const limb = (a: MammothPose['near'], b: MammothPose['near']) =>
      [[mix(a[0][0], b[0][0]), mix(a[0][1], b[0][1])], [mix(a[1][0], b[1][0]), mix(a[1][1], b[1][1])]] as const;
    const p = this.pose;
    this.pose = {
      rear: mix(p.rear, target.rear), tilt: mix(p.tilt, target.tilt), dip: mix(p.dip, target.dip), hind: mix(p.hind, target.hind),
      near: limb(p.near, target.near), far: limb(p.far, target.far),
      trunk: p.trunk.map((c, i) => { const to = target.trunk[i]!; return [mix(c[0], to[0]), mix(c[1], to[1]), mix(c[2], to[2])] as const; }),
    };
  }

  /** Pose do momento e a rapidez com que o corpo chega nela. */
  private aim(): [pose: MammothPose, speed: number] {
    const { state, time, done } = this;
    if (state === 'dead') return time < 0.35 ? [POSES.stun, 14] : [POSES.fallen, 7];
    if (state === 'stun') return [POSES.stun, 30];
    if (state === 'enter' && time >= ENTRY.mammoth.rear) return time < ENTRY.mammoth.stomp ? [POSES.stomp, 7] : [POSES.landed, 40];
    if (state === 'roar' || state === 'shed') {
      const shiver = Math.sin(time * 55) * 0.03;
      return [{ ...POSES.roar, tilt: POSES.roar.tilt + shiver }, 10];
    }
    if (state === 'slash') {
      const since = time - MAMMOTH.slashWindup;
      if (!done) return [POSES.low, 8];
      return since < 0.36 ? [POSES.slash, 34] : [POSES.rest, 7];
    }
    if (state === 'stomp') {
      const since = time - MAMMOTH.stompWindup;
      if (!done) return [POSES.stomp, since > -0.07 ? 4 : 7];
      return since < 0.34 ? [POSES.landed, 40] : [POSES.rest, 7];
    }
    if (state === 'charge') {
      const since = time - MAMMOTH.chargeWindup;
      // Raspa a pata no chão antes de sair.
      if (!done) return [{ ...POSES.low, near: [[4 + Math.sin(time * 22) * 3, -12], [2 + Math.sin(time * 22) * 6, -23]], hind: -4 }, 11];
      if (since >= MAMMOTH.chargeTime) return [POSES.rest, 6];
      const swing = Math.sin(this.stride);
      return [{ ...POSES.charge, near: [[2 + swing * 7, -12], [2 + swing * 15, -25 + Math.max(0, swing) * 4]], far: [[2 - swing * 7, -12], [2 - swing * 15, -25 + Math.max(0, -swing) * 4]] }, 30];
    }
    if (state === 'dig') {
      const since = time - MAMMOTH.digWindup;
      if (!done) return [{ ...POSES.dig, tilt: POSES.dig.tilt + (time > 0.35 ? Math.sin(time * 48) * 0.025 : 0) }, 9];
      return since < 0.3 ? [POSES.slash, 32] : [POSES.rest, 7];
    }
    return [POSES.rest, 9];
  }

  draw(plot: Plot, groundY: number) {
    this.drawBody(plot, groundY);
    const m = this.mask;
    if (m) drawMask(plot, m.x, groundY + m.y, m.angle, m.facing, m.down ? Math.max(0, (m.age - 1.7) / 0.9) : 0);
  }

  /** Os pontos do corpo agora, com o chão em y = 0. */
  ashes(): { x: number; y: number; color: string }[] {
    const points: { x: number; y: number; color: string }[] = [];
    this.draw((x, y, color) => points.push({ x, y, color }), 0);
    return points;
  }

  private drawBody(plot: Plot, groundY: number) {
    const dead = !this.alive;
    const gone = dead ? (this.time - 1.7) / 0.9 : 0;
    if (gone >= 1) return;
    const since = this.state === 'slash' || this.state === 'dig' ? this.time - (this.state === 'slash' ? MAMMOTH.slashWindup : MAMMOTH.digWindup) : -1;
    const tint = this.flash > 0 ? () => '#e0525a' : this.chill > 0 ? (color: string) => frost(color, 0.45) : null;
    drawMammoth(plot, this.x, groundY, this.facing, {
      ...this.pose,
      time: this.clock,
      stride: this.pace > 0 ? this.stride : null,
      mask: !this.bare,
      tusks: this.tusks,
      dazed: dead || this.state === 'stun',
      sweep: since >= 0 && since < 0.24 ? since / 0.24 : null,
    }, this.entry !== null && this.entry < ENTRY.mammoth.rear ? storm[Math.floor(between(this.entry, ENTRY.mammoth.walk, ENTRY.mammoth.rear) * 5.99)]! : tint, Math.max(0, gone));
    if (this.state === 'stun') drawStars(plot, this.throat.x - this.facing * 2, groundY + this.throat.y - 28, MAMMOTH.stun - this.time);
  }

  /** O tremor e as pedras, na frente de todos. */
  drawThreats(plot: Plot, groundY: number) {
    for (const q of this.quakes) {
      // Lascas de chão que saltam e caem na passagem.
      for (let i = 0; i < 4; i++) {
        const back = i * 4;
        if (back > q.ran + 2) break;
        const tall = Math.round((QUAKE.height + 2) * (1 - i * 0.24) * (0.8 + 0.2 * Math.sin(q.ran + i * 2)));
        const x = Math.round(q.x - q.side * back);
        for (let up = 0; up < tall; up++) {
          const half = Math.round(2 * (1 - up / tall));
          for (let a = -half; a <= half; a++) {
            const lean = Math.round((up / tall) * 2) * q.side;
            plot(x + a + lean, groundY - 1 - up, up > tall - 3 ? '#e8dcc0' : a * q.side > 0 ? '#5b4660' : q.reflected ? '#e6b84a' : '#8a7288');
          }
        }
      }
    }
    for (const r of this.rocks) drawRock(plot, Math.round(r.x), groundY + Math.round(r.y), r.spin, r.reflected);
    // A pedra desponta enquanto as presas a arrancam do chão.
    if (this.state === 'dig' && !this.done && this.time > 0.3) {
      const [u] = tuskOf(POSES.dig, this.tusks);
      const up = Math.round(((this.time - 0.3) / (MAMMOTH.digWindup - 0.3)) * 7);
      const clip: Plot = (x, y, color) => y < groundY && plot(x, y, color);
      drawRock(clip, Math.round(this.x + this.facing * u + Math.sin(this.time * 60) * 0.7), groundY + 6 - up, 0, false);
    }
  }

  /** Conta o tempo caído, para ele desabar e sumir. */
  rot(dt: number) {
    if (this.alive) return;
    this.time += dt;
    this.flash -= dt;
    this.pace = 0;
    this.animate(dt);
    this.stepMask(dt, []);
    this.health.update(dt);
  }

  /** Meio da barra de vida, sempre inteira na tela. */
  barX(width: number) {
    return this.health.barX(this.x, width);
  }

  get barTop() {
    return -HEIGHT - 14;
  }

  drawBar(plot: Plot, groundY: number, width: number) {
    if (this.entry !== null) return;
    if (!this.alive && this.time > 0.6) return;
    this.health.draw(plot, this.barX(width), groundY + this.barTop, 'boss');
  }
}

/** Pedra irregular, que gira em quartos de volta. */
function drawRock(plot: Plot, x: number, y: number, spin: number, reflected: boolean) {
  const quarter = ((Math.round(spin / (Math.PI / 2)) % 4) + 4) % 4;
  const rows = ['....###....', '..#######..', '.########..', '.#########.', '###########', '###########', '.##########', '.#########.', '..########.', '...#####...'];
  const solid = (a: number, b: number) => rows[b]?.[a] === '#';
  const at = (a: number, b: number): [number, number] => (quarter === 0 ? [a, b] : quarter === 1 ? [b, 10 - a] : quarter === 2 ? [10 - a, 9 - b] : [10 - b, a]);
  for (let b = -1; b <= 11; b++) {
    for (let a = -1; a <= 11; a++) {
      const inside = solid(...at(a, b));
      if (!inside && !([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([p, q]) => solid(...at(a + p, b + q)))) continue;
      const light = a + b;
      const color = !inside ? '#221a2c' : light < 6 ? '#c3bccb' : light < 10 ? '#8f8799' : light < 14 ? '#675f75' : '#453d54';
      plot(x + a - 5, y + b - 5, inside && reflected && light < 10 ? '#ffd25a' : color);
    }
  }
}

/** Sempre sobra espaço para o pinguim entre ele e a parede. */
const margin = (width: number) => Math.min(width / 2, HALF + TUNING.halfWidth * 2 + 2);
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
