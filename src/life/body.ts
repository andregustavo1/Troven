import { strideSpeed, type Intent } from './acts';
import { KICK, LEAP_G, leapTime, type Leg, type Legs } from '../nav';
import { LAVA, LEDGE, ROCK, T, WATER, type Terrain, type Vine } from '../terrain';
import type { Mode } from './puppet';
import { clamp, ease, lerp, wrap } from './rig';

/**
 * O corpo que anda pelo mundo: chão, pulo, cipó, parede, teto, água, ar e por dentro da terra. Não decide nada: recebe
 * para onde ir e com que pressa, e segue o caminho que a sala lhe dá, do jeito que o corpo dele permite.
 */
export interface Ways {
  readonly land: Terrain;
  /** Um caminho, se houver tempo para procurar neste passo; `undefined` é para tentar no próximo. */
  path(from: { x: number; y: number }, to: { x: number; y: number }, legs: Legs, shun?: readonly Goal[]): { legs: Leg[]; whole: boolean } | null | undefined;
}
export interface Goal { x: number; y: number }

const { abs, cos, max, min, sin, hypot, sign, floor, PI } = Math;
const approach = (v: number, to: number, by: number) => (v < to ? min(to, v + by) : max(to, v - by));
/** Meia largura dos pés: menos que meio tijolo, para quem se põe no meio de um vão estreito cair por ele. */
const FOOT = 3;

export class Body {
  /** No chão, os pés; na parede, onde se segura; no resto, o meio do corpo. */
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  mode: Mode = 'ground';
  /** Para onde aponta a superfície em que se segura. */
  nx = 0;
  ny = -1;
  /** Agachando antes do pulo, de 0 a 1. */
  coil = 0;
  /** Velocidade do último pouso, só no passo em que acontece. */
  landed = 0;
  /** Bateu numa parede neste passo. */
  bumped = false;
  /** Entrou na água ou saiu dela neste passo. */
  splashed = 0;
  /** Entrou numa toca: qual. */
  hole = -1;
  /** O caminho acabou sem chegar: não há como. */
  lost = false;
  half: number;
  tall: number;
  walk = 30;
  run = 90;
  /** Quanto as feridas e o cansaço tiram da velocidade e do pulo. */
  limp = 1;
  /** Rapidez do pulo: fraco, chega ao mesmo lugar, mais devagar. */
  spry = 1;
  /** Quanto os pés seguram no chão: 1 é o normal; mais, fincado; menos, largado. */
  grit = 1;
  legs: Legs;
  /** Boia: sobe até a linha d'água. */
  private route: Leg[] = [];
  private step = 0;
  private goal: Goal | null = null;
  private wait = 0;
  private stuck = 0;
  private leap: { x0: number; y0: number; vx: number; vy: number; t: number; time: number; to: Leg; kick?: boolean; /** Quando os pés passam da beira. */ over?: number } | null = null;
  /** Quantos impulsos já tomou na parede. */
  kicks = 0;
  private windup = 0;
  private through = 0;
  /** O ponto livre que ele segue rente à parede. */
  private q = { x: 0, y: 0 };
  private vine: Vine | null = null;
  /** Segundos sem encostar em nada, passando de uma quina a outra. */
  private loose = 0;
  /** Nadando dentro da terra. */
  tunnel = false;
  private roam = Math.random() * 100;
  private soaked = false;
  private wetLegs: Legs | null = null;

  constructor(readonly ways: Ways, legs: Legs, half: number, tall: number) {
    this.legs = legs;
    this.half = half;
    this.tall = tall;
  }

  get land() {
    return this.ways.land;
  }
  /** O meio do corpo. */
  get cx() {
    return this.mode === 'cling' ? this.x + (this.nx * this.tall) / 2 : this.x;
  }
  get cy() {
    return this.mode === 'ground' || this.mode === 'climb' ? this.y - this.tall / 2 : this.mode === 'cling' ? this.y + (this.ny * this.tall) / 2 : this.y;
  }
  get foot() {
    return this.mode === 'ground' || this.mode === 'climb' ? this.y : this.mode === 'cling' ? this.y : this.y + this.tall / 2;
  }
  get speed() {
    return hypot(this.vx, this.vy);
  }
  /** O que esbarra na rocha é menor que o corpo: os grandes não ficam presos por uma quina. O caminho já os afasta das paredes. */
  private get slim() {
    return min(this.half, 3.9 + this.legs.wide * 3.5);
  }
  private get low() {
    // Quem anda em paredes se achata para passar rente à rocha.
    if (this.legs.walls && this.leg?.way === 'crawl') return min(this.tall * 0.8, 2 * T - 5);
    return min(this.tall * 0.8, this.legs.tall * T - 5);
  }
  get jumping() {
    return this.leap !== null;
  }
  get arrived() {
    return !this.goal;
  }

  /** Põe o corpo num lugar, na postura que couber ali. */
  place(x: number, y: number, mode: Mode = 'ground') {
    this.x = x;
    this.y = y;
    this.mode = mode;
    this.vx = this.vy = 0;
    this.nx = 0;
    this.ny = mode === 'cling' ? this.ny : -1;
    this.q = { x, y: y - 4 };
    this.halt();
    if (mode === 'ground') this.y = this.land.floor(x, FOOT, y - 12, y + 40) ?? y;
  }

  halt() {
    this.goal = null;
    this.route = [];
    this.step = 0;
    this.lost = false;
    this.windup = this.coil = 0;
  }

  /** Quer ir para lá. Chamar de novo com quase o mesmo lugar não recomeça o caminho. */
  go(x: number, y: number) {
    const { goal } = this;
    if (goal && hypot(goal.x - x, goal.y - y) < 14) return;
    if (!goal && hypot(this.cx - x, this.foot - y) < 6) return;
    this.goal = { x, y };
    // Já a caminho e o alvo andou pouco: refaz sem pressa.
    this.wait = min(this.wait, this.route.length && goal && hypot(goal.x - x, goal.y - y) < 60 ? 0.35 : 0);
    this.lost = false;
  }

  /** Tranco de um golpe. Quem está pendurado ou pulando perde o lugar. */
  shove(vx: number, vy: number, drop: boolean) {
    if (this.mode === 'ground' || this.mode === 'cling' || this.mode === 'climb') {
      if (drop || vy < -60 || (this.mode !== 'ground' && hypot(vx, vy) > 90)) {
        this.fall();
        this.vy = vy;
      }
    } else this.vy += vy;
    this.vx += vx;
    if (drop) this.leap = null;
    this.route = [];
    this.wait = 0.2;
  }

  /** O quanto está curvado, de 0 a 1, e quanto ainda falta para caber no que vem à frente. */
  bow = 0;
  late = 0;
  /** Onde um gigante se entalou há pouco: o caminho seguinte passa longe dali. */
  private traps: { x: number; y: number; until: number }[] = [];
  private recoil: { way: number; left: number } | null = null;
  private clock = 0;
  private shun(): readonly Goal[] {
    return (this.traps = this.traps.filter((t) => t.until > this.clock && hypot(t.x - this.x, t.y - this.y) > 6));
  }
  /** Travou: guarda o lugar, recua uns passos e, da próxima vez, tenta por outro lado. */
  private retreat() {
    const { leg } = this;
    const way = leg ? sign(leg.x - this.x) || this.facing : this.facing;
    if (leg) this.traps.push({ x: this.x + way * 12, y: this.y, until: this.clock + 25 });
    if (this.traps.length > 4) this.traps.shift();
    this.recoil = { way: -way, left: 0.8 };
  }

  /** Solta-se do que estiver segurando. */
  fall() {
    if (this.mode === 'air') return;
    const [x, y] = [this.cx, this.cy];
    this.mode = 'air';
    this.vine = null;
    this.x = x;
    this.y = y;
    this.nx = 0;
    this.ny = -1;
    this.leap = null;
  }

  /** Desce pela plataforma fina em que pisa. */
  private sink() {
    this.through = 0.25;
    this.fall();
    this.y += 1;
    this.vy = 30;
  }

  /** Levado por um puxão: anda isto, até onde a rocha deixar, e ganha este embalo. */
  tug(dx: number, dy: number, dvx: number, dvy: number) {
    const { land } = this;
    if (hypot(dx, dy) > 1.5) this.leap = null;
    this.vx += dvx;
    if (this.mode === 'ground') {
      this.x = land.slide(this.x, this.x + dx, this.slim, this.y, this.low, 8);
      const y = land.floor(this.x, FOOT, this.y - 9, this.y + 9);
      if (y === null) this.fall(); else this.y = y;
      return;
    }
    this.vy += dvy;
    if (!land.solid(this.x + dx + sign(dx) * min(this.half, 5), this.y)) this.x += dx; else this.vx *= 0.5;
    const from = this.foot;
    if (dy > 0 && this.mode === 'air') {
      const y = land.floor(this.x, FOOT, from - 0.5, from + dy);
      if (y !== null) { this.leap = null; this.vy = max(0, this.vy); this.touch(y); return; }
    }
    if (!land.solid(this.x, this.y + dy + sign(dy) * min(this.tall / 2, 6))) this.y += dy; else this.vy *= 0.5;
  }

  /** Salto sem caminho: do golpe, da fuga ou de susto. */
  spring(vx: number, vy: number) {
    this.fall();
    this.leap = null;
    this.vx = vx;
    this.vy = vy;
    this.facing = vx < 0 ? -1 : vx > 0 ? 1 : this.facing;
  }

  /** `haste` vai de 0 (passeando) a 1 (correndo por tudo); `still` segura o corpo no lugar, no meio de um golpe. */
  update(dt: number, haste: number | Intent, still = false) {
    this.landed = this.splashed = 0;
    this.bumped = false;
    this.hole = -1;
    this.through = max(0, this.through - dt);
    this.wait -= dt;
    this.roam += dt;
    this.clock += dt;
    if (!still) this.plan();
    const speed = typeof haste === 'number' ? lerp(this.walk, this.run, haste) : strideSpeed(haste, this.walk, this.run);
    // Curvado, anda devagar; se ainda não acabou de se abaixar, espera o corpo caber.
    const pace = still ? 0 : speed * this.limp * (this.bow ? (1 - this.bow * 0.62) * clamp(1.25 - this.late * 3, 0, 1) : 1 - this.late * 0.9);
    if (this.tunnel) this.dig(dt, pace);
    else if (this.mode === 'ground') this.ground(dt, pace);
    else if (this.mode === 'air') this.air(dt);
    else if (this.mode === 'climb') this.climb(dt, pace);
    else if (this.mode === 'cling') this.crawl(dt, pace);
    else if (this.mode === 'swim') this.swim(dt, pace);
    else if (this.mode === 'fly') this.fly(dt, pace);
  }

  /** No meio de um golpe, o corpo vai com ele: `vx` e `vy` mandam, e só a rocha o segura. */
  rush(dt: number, vx: number, vy: number) {
    this.landed = this.splashed = 0;
    this.bumped = false;
    this.hole = -1;
    this.route = [];
    this.goal = null;
    if (this.tunnel) { this.vx = vx; this.vy = vy; this.x += vx * dt; this.y += vy * dt; return; }
    if (this.mode === 'cling' || this.mode === 'climb') this.fall();
    if (this.mode === 'ground') {
      this.vx = vx;
      if (abs(vx) > 5) this.facing = vx < 0 ? -1 : 1;
      const to = this.x + vx * dt;
      const x = this.land.slide(this.x, to, this.slim, this.y, this.low, 8);
      this.bumped = abs(x - to) > 0.01;
      if (this.bumped) this.vx = 0;
      this.x = x;
      const y = this.land.floor(x, FOOT, this.y - 9, this.y + 9);
      if (y === null) this.fall();
      else { this.y = y; this.wade(); }
      if ((this.mode as Mode) === 'air') this.vx = vx;
      return;
    }
    if (this.mode === 'air' && !this.legs.fly) { this.air(dt); return; }
    this.vx = vx;
    this.vy = vy;
    if (abs(vx) > 5) this.facing = vx < 0 ? -1 : 1;
    this.drift(dt, this.legs.swim === 'only');
    if (this.mode === 'swim' && this.land.water(this.x, this.y) === null) this.leaveWater();
  }

  // ------------------------------------------------------------------ caminho

  private plan() {
    const { goal } = this;
    if (!goal || this.leap || this.wait > 0 || this.tunnel) return;
    if (this.mode === 'air' && !this.legs.fly) return;
    // Espremido entre a rocha e uma plataforma fina: escorrega para baixo.
    if (this.mode === 'ground' && this.land.solid(this.x, this.y - 6) && this.land.thin(this.x, FOOT, this.y)) { this.sink(); return; }
    // Quem não sabe nadar, caindo na água, se debate até a margem.
    const legs = this.mode === 'swim' && this.legs.swim === 'no' ? (this.wetLegs ??= { ...this.legs, swim: 'float' }) : this.legs;
    const found = this.ways.path(this.mode === 'cling' ? this.q : { x: this.cx, y: this.mode === 'ground' || this.mode === 'climb' ? this.y : this.cy }, goal, legs, legs.stand ? this.shun() : undefined);
    if (found === undefined) return;
    this.wait = 0.7 + Math.random() * 0.5;
    this.route = found?.legs ?? [];
    // Meio pé para fora da beira, e o destino logo embaixo: o último passo é cair.
    if (this.mode === 'ground' && found?.whole && !this.route.length && goal.y > this.y + 12) this.route = [{ way: 'drop', x: (floor(this.x / T) + 0.5) * T, y: goal.y, h: 0, tile: 0 }];
    this.lost = !found || (!found.whole && this.route.length < 2);
    this.step = 0;
    if (!this.route.length) this.goal = null;
    // A primeira parada às vezes já ficou para trás.
    while (this.step + 1 < this.route.length && this.route[this.step]!.way === this.route[this.step + 1]!.way && this.route[this.step]!.way !== 'jump' && this.route[this.step]!.way !== 'drop' && hypot(this.route[this.step]!.x - this.cx, this.route[this.step]!.y - this.foot) < 7) this.step++;
  }
  private get leg(): Leg | null {
    return this.route[this.step] ?? null;
  }
  private next() {
    this.step++;
    this.stuck = 0;
    if (this.step < this.route.length) return;
    this.route = [];
    if (this.goal && hypot(this.goal.x - this.cx, this.goal.y - this.foot) < 26) this.goal = null;
  }
  private jammed(dt: number, moving: boolean) {
    this.stuck = moving ? max(0, this.stuck - dt * 2) : this.stuck + dt;
    if (this.stuck < 0.9) return;
    this.stuck = 0;
    if (this.legs.stand && this.mode === 'ground') this.retreat();
    this.route = [];
    this.wait = this.recoil ? 0.9 : 0.3 + Math.random() * 0.4;
  }

  // ------------------------------------------------------------------ jeitos de andar

  private ground(dt: number, pace: number) {
    const { land } = this;
    let want = 0;
    let { leg } = this;
    if (leg?.way === 'crawl' && !this.flatLeg(leg)) {
      this.latch();
      return;
    }
    if (leg?.way === 'fly') {
      const far = this.route[this.route.length - 1]!;
      // Perto e no mesmo chão, vai a pé.
      if (abs(far.y - this.y) > 18 || abs(far.x - this.x) > 90 || this.limp > 1.2) {
        this.takeoff();
        return;
      }
      leg = far;
      if (abs(far.x - this.x) < 5) { this.route = []; this.goal = null; }
    }
    if (leg) {
      const dx = leg.x - this.x;
      const { way } = leg;
      if (way === 'jump') {
        this.windup += dt;
        this.coil = min(1, this.windup / 0.13);
        this.facing = dx < 0 ? -1 : 1;
        if (this.windup >= 0.14 && pace > 0) this.launch(leg);
      } else if (way === 'walk' || way === 'crawl' || way === 'fly') {
        // Olha além da próxima parada: no chão contínuo, anda direto.
        let k = this.step;
        while (k + 1 < this.route.length && this.route[k + 1]!.way === way && k - this.step < 5) k++;
        const aim = this.route[k] ?? leg;
        const last = k + 1 >= this.route.length;
        const ax = last && this.goal && abs(this.goal.x - aim.x) < T && way === 'walk' ? this.goal.x : aim.x;
        const d = ax - this.x;
        const slow = last || this.route[k + 1]!.way === 'jump' || this.route[k + 1]!.way === 'climb' ? clamp(abs(d) / 10, 0.25, 1) : 1;
        want = sign(d) * pace * slow;
        if (abs(d) < (last ? 2 : 4) || (this.step < k && (leg.x - this.x) * sign(want || 1) < 2)) { if (abs(d) < 2 && last) want = 0; this.next(); }
      } else if (way === 'drop') {
        // Vãos de um tijolo só: põe-se bem no meio, e o chão some.
        if (abs(dx) < 2.5) { this.x = leg.x; this.vx = 0; }
        else want = sign(dx) * max(24, min(pace, 60));
      } else if (way === 'sink') {
        // Meio pé na rocha ao lado não deixa descer: antes, ajeita-se.
        if (abs(dx) > 1 && land.floor(this.x, FOOT, this.y - 1, this.y + 9, true) !== null) want = sign(dx) * 24;
        else this.sink();
      } else if (way === 'climb') {
        if (abs(dx) < 4 && leg.vine) { this.grab(leg.vine); return; }
        want = sign(dx) * min(pace, 60);
        if (!leg.vine && abs(dx) < 4) this.next();
      } else if (way === 'swim') {
        // Já com água para isso: larga o fundo.
        if (this.depth(this.x, this.y) > min(10, this.tall * 0.4)) { this.dip(); return; }
        // A água está por baixo da plataforma fina em que ele pisa: desce por ela.
        if (abs(dx) < 4) {
          if (leg.y <= this.y + 2) this.next();
          else if (land.floor(this.x, FOOT, this.y - 1, this.y + 9, true) === null) { this.sink(); return; }
        }
        want = sign(dx || this.facing) * pace;
      } else if (way === 'hole') {
        this.hole = leg.h;
        this.next();
      }
    } else {
      this.coil = max(0, this.coil - dt * 6);
      // Parado com metade do corpo dentro da parede: afasta-se dela, se do outro lado houver lugar.
      const side = (s: number) => land.solid(this.x + s * this.half * 0.85, this.y - max(12, this.tall * 0.45));
      const [left, right] = [side(-1), side(1)];
      if (this.half > 6 && left !== right) {
        const x = land.slide(this.x, this.x + (left ? 16 : -16) * dt, this.slim, this.y, this.low, 8);
        if (land.floor(x, 0, this.y - 9, this.y + 9) !== null) this.x = x;
      }
    }
    if (this.recoil) {
      want = pace ? this.recoil.way * max(pace, 20) : 0;
      if ((this.recoil.left -= dt) <= 0) this.recoil = null;
    }
    if (leg?.way !== 'jump') this.windup = 0;
    if (this.mode !== 'ground') return;
    const grip = (want ? 520 : 640) * this.grit * clamp(1.3 - this.tall / 90, 0.5, 1.2);
    this.vx = approach(this.vx, want, grip * dt);
    if (abs(want) > 6) this.facing = want < 0 ? -1 : 1;
    const to = this.x + this.vx * dt;
    const x = land.slide(this.x, to, this.slim, this.y, this.low, 8);
    if (abs(x - to) > 0.01) {
      this.bumped = abs(this.vx) > 60;
      this.vx = 0;
    }
    this.jammed(dt, !want || abs(x - this.x) > abs(this.vx * dt) * 0.2);
    this.x = x;
    const y = land.floor(this.x, FOOT, this.y - 9, this.y + 9);
    if (y === null) {
      const { vx } = this;
      this.fall();
      this.vx = vx;
      return;
    }
    this.y = y;
    this.q = { x: this.x, y: this.y - 4 };
    this.wade();
  }
  /** Quanta água há acima deste ponto. */
  private depth(x: number, y: number) {
    const line = this.land.water(x, y - 1);
    return line === null ? 0 : y - line;
  }
  /** Até esta fundura ele atravessa a pé. */
  private get ford() {
    return this.legs.tall * T;
  }
  /** Fundo demais para andar: nada, se souber. */
  private wade() {
    const deep = this.depth(this.x, this.y);
    if (deep > this.ford && (this.legs.swim !== 'no' || deep > this.tall + 6)) this.dip();
  }
  private dip() {
    const y = this.cy;
    this.mode = 'swim';
    this.y = max(y, (this.land.water(this.x, this.y - 1) ?? y) + 3);
    this.splashed = max(this.splashed, abs(this.vy) + 20);
  }

  /** O impulso na parede: o primeiro pulo sobe rente a ela; o segundo, já do alto dele, chega em cima. */
  private hop(leg: Leg, kick: boolean) {
    const [x0, y0] = [this.x, kick ? this.foot : this.y];
    const h = kick ? y0 - leg.y + 9 : (y0 - leg.y) * KICK;
    const time = kick ? leapTime(h, leg.y - y0) : Math.sqrt((2 * h) / LEAP_G);
    const near = leg.x - leg.wall! * (T / 2 + min(this.half, 6));
    if (!kick) this.fall();
    this.leap = { x0, y0, vx: kick ? 0 : (near - x0) / time, vy: -Math.sqrt(2 * LEAP_G * h), t: 0, time, to: leg, kick, over: Math.sqrt((2 * h) / LEAP_G) - Math.sqrt(16 / LEAP_G) };
    this.windup = this.coil = 0;
    this.facing = leg.wall!;
    if (kick) this.kicks++;
  }

  private launch(leg: Leg) {
    if (leg.wall && leg.y < this.y - 12) { this.hop(leg, false); return; }
    const [x0, y0] = [this.x, this.y];
    const h = max(leg.h, 2);
    const time = leapTime(h, leg.y - y0);
    this.fall();
    this.leap = { x0, y0, vx: (leg.x - x0) / time, vy: -Math.sqrt(2 * LEAP_G * h), t: 0, time, to: leg };
    this.windup = this.coil = 0;
    this.facing = leg.x < x0 ? -1 : 1;
  }

  private air(dt: number) {
    const { land, leap } = this;
    const from = this.foot;
    let feet: number;
    if (leap) {
      leap.t += dt * this.spry;
      this.vx = leap.vx * this.spry;
      this.vy = (leap.vy + LEAP_G * leap.t) * this.spry;
      feet = leap.y0 + leap.vy * leap.t + (LEAP_G * leap.t * leap.t) / 2;
      // Depois do impulso, só vai para o lado quando os pés passam da beira.
      const x = leap.x0 + (leap.kick ? clamp((leap.t - leap.over!) / (leap.time - leap.over!), 0, 1) * (leap.to.x - leap.x0) : leap.vx * leap.t);
      if (leap.to.wall && !leap.kick && leap.t >= leap.time) {
        this.y = feet - this.tall / 2;
        this.x = x;
        this.hop(leap.to, true);
        return;
      }
      if (!leap.to.wall && land.solid(x + sign(leap.vx) * 3, feet - 6) && leap.t < leap.time * 0.9) {
        this.leap = null;
        this.vx *= -0.15;
        feet = from;
      } else this.x = x;
      if (this.leap && leap.to.vine && leap.t >= leap.time * 0.96) {
        this.leap = null;
        this.y = feet - this.tall / 2;
        this.grab(leap.to.vine);
        this.y = leap.to.y;
        this.next();
        return;
      }
      if (this.leap && leap.t >= leap.time) {
        // Chegou exatamente onde a conta dizia.
        this.leap = null;
        this.x = leap.to.x;
        this.touch(leap.to.y);
        this.next();
        return;
      }
    } else {
      this.vy = min(this.vy + LEAP_G * dt, 420);
      this.vx *= Math.exp(-0.5 * dt);
      const to = this.x + this.vx * dt;
      this.x = land.slide(this.x, to, this.slim, this.y + this.low / 2, this.low, 2);
      if (abs(this.x - to) > 0.01) { this.bumped = abs(this.vx) > 80; this.vx *= -0.2; }
      feet = from + this.vy * dt;
      const roof = this.vy < 0 ? land.ceiling(this.x, 3, from - this.tall, feet - this.tall) : null;
      if (roof !== null) { feet = roof + this.tall; this.vy = 0; }
    }
    this.y = feet - this.tall / 2;
    if (this.wet()) return;
    const hit = this.vy > 0 && (!leap || leap.t > leap.time * 0.55) ? land.floor(this.x, FOOT, from - 0.5, feet, this.through > 0) : null;
    if (hit !== null) {
      this.leap = null;
      this.touch(hit);
      this.route = [];
      this.wait = min(this.wait, 0.1);
      return;
    }
    // Quem tem asa volta a voar assim que se ajeita.
    if (this.legs.fly && !this.leap && this.vy > 90 && this.limp > 0.3) this.takeoff();
  }
  private touch(y: number) {
    this.landed = this.vy;
    this.mode = 'ground';
    this.y = y;
    this.vy = 0;
    this.nx = 0;
    this.ny = -1;
    this.q = { x: this.x, y: y - 4 };
    if (this.legs.swim === 'only') this.vx *= 0.3;
  }
  /** Caiu na água? */
  private wet(): boolean {
    const line = this.land.water(this.x, this.y);
    if (line === null || this.land.fluid(this.x, this.y) === LAVA) { this.soaked = false; return false; }
    if (!this.soaked) this.splashed = max(20, abs(this.vy));
    this.soaked = true;
    // Raso: cai de pé no fundo.
    if (this.land.floor(this.x, FOOT, this.foot - 4, line + this.ford, this.through > 0) !== null) { this.vy = min(this.vy, 160); return false; }
    this.mode = 'swim';
    this.leap = null;
    this.vy *= 0.4;
    if (this.through > 0) this.through = 0.5;
    this.route = [];
    this.wait = 0.1;
    return true;
  }

  private grab(vine: Vine) {
    this.mode = 'climb';
    this.vine = vine;
    this.x = vine.x;
    this.vx = this.vy = 0;
    this.leap = null;
    this.windup = this.coil = 0;
  }
  private climb(dt: number, pace: number) {
    const { leg, vine } = this;
    if (!vine) { this.fall(); return; }
    this.vy = 0;
    if (!leg) { if (!this.goal) return; this.jammed(dt, false); return; }
    if (leg.way === 'climb' && leg.vine === vine) {
      const d = leg.y - this.y;
      this.vy = sign(d) * min(max(26, pace * 0.7), 90);
      this.y += clamp(this.vy * dt, -abs(d), abs(d));
      if (abs(leg.y - this.y) < 1.5) this.next();
    } else if (leg.way === 'swim') { this.through = 0.25; this.fall(); }
    else if (leg.way === 'jump') {
      this.windup += dt;
      this.coil = min(1, this.windup / 0.13);
      if (this.windup >= 0.16 && pace > 0) this.launch(leg);
    } else {
      // Desce num chão ao lado.
      const y = this.land.floor(leg.x, 2, leg.y - 10, leg.y + 10);
      this.vine = null;
      this.mode = 'ground';
      this.x = lerp(this.x, leg.x, 0.6);
      this.y = y ?? leg.y;
      this.next();
    }
  }

  // Paredes e tetos.
  private flatLeg(leg: Leg) {
    const { cols, rows } = this.land;
    const [c, r] = [leg.tile % cols, floor(leg.tile / cols)];
    const below = r + 1 < rows ? this.land.at(c, r + 1) : 0;
    return (below === ROCK || below === LEDGE || this.land.at(c, r) > LEDGE) && abs((r + 1) * T - this.y) <= 9;
  }
  private latch() {
    this.q = { x: this.x, y: this.y - 4 };
    this.mode = 'cling';
    this.nx = 0;
    this.ny = -1;
    this.vy = 0;
  }
  private crawl(dt: number, pace: number) {
    const { q, leg } = this;
    if (leg) {
      const [dx, dy] = [leg.x - q.x, leg.y - q.y];
      const d = hypot(dx, dy);
      const step = min(d, pace * 0.85 * dt);
      if (d > 0.01) { q.x += (dx / d) * step; q.y += (dy / d) * step; }
      const v = step / dt / (d || 1);
      this.vx = dx * v;
      this.vy = dy * v;
      if (abs(this.vx) > 8) this.facing = this.vx < 0 ? -1 : 1;
      if (d < 1.6) this.next();
      if (leg.way !== 'crawl') { this.fall(); return; }
      this.jammed(dt, step > 0.01 || pace === 0);
    } else this.vx = this.vy = 0;
    const hold = this.contact(q.x, q.y);
    // Entre duas quinas ele passa um instante sem apoio: só cai se não achar a outra.
    if (!hold) { if (!leg || (this.loose += dt) > 0.25) this.fall(); return; }
    this.loose = 0;
    const k = ease(16, dt);
    const [ox, oy] = [this.x, this.y];
    const turn = wrap(Math.atan2(hold.ny, hold.nx) - Math.atan2(this.ny, this.nx));
    const a = Math.atan2(this.ny, this.nx) + turn * k;
    this.nx = cos(a);
    this.ny = sin(a);
    this.x += (hold.x - ox) * ease(26, dt);
    this.y += (hold.y - oy) * ease(26, dt);
    // Chegou a um chão: volta a andar normalmente.
    if (hold.ny < -0.9 && this.ny < -0.92 && (!this.leg || this.leg.way !== 'crawl' || this.flatLeg(this.leg))) {
      const y = this.land.floor(this.x, 3, this.y - 8, this.y + 8);
      if (y !== null) { this.mode = 'ground'; this.y = y; this.nx = 0; this.ny = -1; }
    }
  }
  /** A superfície mais perto de um ponto livre; a em que ele já está tem preferência. */
  contact(x: number, y: number): { x: number; y: number; nx: number; ny: number } | null {
    const { land } = this;
    const [c, r] = [floor(x / T), floor(y / T)];
    let best: { x: number; y: number; nx: number; ny: number } | null = null;
    let near = 14;
    const rock = (i: number, j: number) => { const tile = land.at(i, j); return tile === ROCK || tile > LEDGE; };
    const add = (px: number, py: number, nx: number, ny: number) => {
      const d = hypot(px - x, py - y) - (nx * this.nx + ny * this.ny > 0.7 ? 2.5 : 0);
      if (d < near) [best, near] = [{ x: px, y: py, nx, ny }, d];
    };
    if (rock(c - 1, r)) add(c * T, y, 1, 0);
    if (rock(c + 1, r)) add((c + 1) * T, y, -1, 0);
    if (rock(c, r + 1) || land.at(c, r + 1) === LEDGE) add(x, (r + 1) * T, 0, -1);
    if (rock(c, r - 1)) add(x, r * T, 0, 1);
    // Plataforma fina: por cima, por baixo e pela ponta dela.
    if (land.at(c, r) === LEDGE) add(x, r * T, 0, -1);
    if (land.at(c, r - 1) === LEDGE) add(x, r * T - 4, 0, 1);
    if (land.at(c - 1, r) === LEDGE) add(c * T, r * T + 2, 1, 0);
    if (land.at(c + 1, r) === LEDGE) add((c + 1) * T, r * T + 2, -1, 0);
    if (land.at(c, r) > LEDGE) add(x, land.floor(x, 0, r * T - 1, (r + 1) * T + 1) ?? (r + 1) * T, 0, -1);
    if (!best) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) if (rock(c + i, r + j) || land.at(c + i, r + j) === LEDGE) add(i < 0 ? c * T : (c + 1) * T, j < 0 ? r * T : (r + 1) * T, -i * Math.SQRT1_2, -j * Math.SQRT1_2);
    return best;
  }

  // Água e ar: o corpo faz curvas, com embalo.
  private steer(dt: number, pace: number, turn: number, hover: number) {
    let [wx, wy] = [0, 0];
    const { route } = this;
    if (this.slip && !route.length) {
      // Desentalando: uns instantes para trás.
      wx = this.slip.x * max(pace, 30);
      wy = this.slip.y * max(pace, 30);
      if ((this.slip.left -= dt) <= 0) this.slip = null;
    } else if (route.length) {
      // Mira a parada mais longe que enxerga em linha reta.
      let k = this.step;
      while (k + 1 < route.length && k - this.step < 7 && route[k + 1]!.way === route[k]!.way && this.clear(route[k + 1]!.x, route[k + 1]!.y)) k++;
      const aim = route[k]!;
      const last = k + 1 >= route.length;
      const lift = aim.way === 'swim' || aim.way === 'fly' ? 0 : this.tall / 2;
      const [gx, gy] = last && this.goal && hypot(this.goal.x - aim.x, this.goal.y - aim.y) < T * 1.5 ? [this.goal.x, this.goal.y - lift] : [aim.x, aim.y - lift];
      const [dx, dy] = [gx - this.x, gy - this.y];
      const d = hypot(dx, dy);
      const near = last ? clamp(d / 24, 0.12, 1) : 1;
      wx = (dx / (d || 1)) * pace * near;
      wy = (dy / (d || 1)) * pace * near;
      this.step = k;
      // Uma quina de rocha no caminho: contorna por cima ou por baixo, em vez de empurrá-la.
      const side = sign(dx) * (min(this.half, 6) + 2);
      if (abs(dx) > 3 && pace && this.land.solid(this.x + side, this.y)) {
        const way = abs(dy) > 2 ? sign(dy) : this.land.solid(this.x + side, this.y + T) ? -1 : 1;
        wy = way * max(abs(wy), pace * 0.6);
      }
      if (d < (last ? 4 : 9)) this.next();
      this.budge(dt, pace);
    } else {
      wx = sin(this.roam * 0.7) * hover;
      wy = sin(this.roam * 1.9 + 1) * hover;
    }
    this.vx += (wx - this.vx) * ease(turn, dt);
    this.vy += (wy - this.vy) * ease(turn, dt);
    if (abs(this.vx) > 5) this.facing = this.vx < 0 ? -1 : 1;
  }
  /** De tempos em tempos confere se saiu do lugar. Entalado, recua para onde houver mais espaço e procura outro caminho. */
  private budge(dt: number, pace: number) {
    if (!pace) { this.held.t = 0; return; }
    if ((this.held.t += dt) < 0.8) return;
    const stuck = hypot(this.x - this.held.x, this.y - this.held.y) < 3;
    this.held = { x: this.x, y: this.y, t: 0 };
    if (!stuck || this.slip) return;
    let far = 0;
    const from = Math.random() * 2 * PI;
    for (let i = 0; i < 8; i++) {
      const a = from + (i * PI) / 4;
      let d = 6;
      while (d < 40 && !this.land.solid(this.x + cos(a) * d, this.y + sin(a) * d) && (this.mode !== 'swim' || this.land.fluid(this.x + cos(a) * d, this.y + sin(a) * d) === WATER)) d += 4;
      if (d > far) { far = d; this.slip = { x: cos(a), y: sin(a), left: 0.45 }; }
    }
    this.route = [];
    this.step = 0;
    this.wait = 0.5;
  }
  private held = { x: 0, y: 0, t: 0 };
  private slip: { x: number; y: number; left: number } | null = null;

  private clear(x: number, y: number) {
    const [dx, dy] = [x - this.x, y - this.y];
    const n = Math.ceil(hypot(dx, dy) / 6);
    const r = min(this.half, 6);
    for (let i = 1; i <= n; i++) {
      const [px, py] = [this.x + (dx * i) / n, this.y + (dy * i) / n];
      if (this.land.solid(px - r, py) || this.land.solid(px + r, py) || this.land.solid(px, py - r) || this.land.solid(px, py + r)) return false;
      if (this.mode === 'swim' && this.land.fluid(px, py) !== WATER) return false;
    }
    return true;
  }
  /** Está com o meio do corpo dentro da água? Magma não conta. */
  get awash() { return this.land.fluid(this.cx, this.cy) === WATER && this.land.water(this.cx, this.cy) !== null; }
  /** Um corpo morto na água: perde o embalo, sobe até a superfície e ali fica. Diz se já parou. */
  float(dt: number): boolean {
    if (this.mode !== 'swim') { [this.x, this.y] = [this.cx, this.cy]; this.mode = 'swim'; this.nx = 0; this.ny = -1; this.route = []; this.leap = null; }
    const line = this.land.water(this.x, this.y);
    // Embaixo de um teto de rocha, para encostado nele.
    const roof = this.land.solid(this.x, this.y - min(this.tall / 2, 6) - 1.5);
    const up = line === null ? 0 : roof ? max(0, line + 2 - this.y) : line + 2 - this.y;
    if (roof) this.vy = max(0, this.vy);
    // Preso embaixo da pedra, a água o leva de lado até onde houver céu; se não houver, fica ali.
    const way = roof ? this.sky() : 0;
    this.vx += (way * 16 - this.vx) * ease(3, dt);
    this.vy += (clamp(up * 2, -30, 30) - this.vy) * ease(4, dt);
    const was = this.y;
    this.drift(dt, true);
    return !way && abs(this.vx) < 2 && (abs(up) < 1 || abs(this.y - was) < 0.5 * dt);
  }

  /** Para que lado fica a superfície mais próxima, de quem boia embaixo de uma pedra. */
  private sky(): -1 | 0 | 1 {
    const { land, x, y } = this;
    const top = y - min(this.tall / 2, 6) - 1.5;
    const shut = { [-1]: false, 1: false } as Record<number, boolean>;
    for (let d = 6; d <= 140; d += 6) for (const s of [-1, 1] as const) {
      if (shut[s]) continue;
      if (land.solid(x + s * d, y) || land.water(x + s * d, y) === null) shut[s] = true;
      else if (!land.solid(x + s * d, top)) return s;
    }
    return 0;
  }

  /** Anda sem entrar na rocha: o meio não passa, e os lados o afastam dela. */
  private drift(dt: number, wet: boolean) {
    const { land } = this;
    const shut = (x: number, y: number) => land.solid(x, y) || (wet && land.fluid(x, y) === 0);
    let [x, y] = [this.x + this.vx * dt, this.y + this.vy * dt];
    // Quem já está preso sai de qualquer jeito.
    if (!shut(this.x, this.y)) {
      if (shut(x, this.y)) {
        x = this.x;
        this.bumped = abs(this.vx) > 120;
        this.vx *= -0.2;
      }
      if (shut(x, y)) {
        y = this.y;
        this.bumped ||= abs(this.vy) > 120;
        this.vy *= -0.2;
      }
    }
    const [rx, ry, away] = [min(this.half, 6), min(this.tall / 2, 6), 80 * dt];
    if (land.solid(x - rx, y)) { if (!land.solid(x + rx, y)) x += away; this.vx = max(this.vx, this.vx * 0.7); }
    if (land.solid(x + rx, y)) { if (!land.solid(x - rx, y)) x -= away; this.vx = min(this.vx, this.vx * 0.7); }
    if (land.solid(x, y - ry)) { if (!land.solid(x, y + ry)) y += away; this.vy = max(this.vy, this.vy * 0.7); }
    if (land.solid(x, y + ry)) { if (!land.solid(x, y - ry)) y -= away; this.vy = min(this.vy, this.vy * 0.7); }
    this.x = x;
    this.y = y;
  }

  private swim(dt: number, pace: number) {
    const { land, legs } = this;
    const { leg } = this;
    // Chegou à parede em que vai subir.
    if (leg?.way === 'crawl' && legs.walls && hypot(leg.x - this.x, leg.y - this.y) < 13) {
      const hold = this.contact(leg.x, leg.y);
      if (hold) { this.q = { x: leg.x, y: leg.y }; this.mode = 'cling'; this.vx = this.vy = 0; [this.nx, this.ny] = [hold.nx, hold.ny]; this.splashed = 30; return; }
    }
    // Vai sair da água por uma margem.
    if (leg && leg.way !== 'crawl' && leg.way !== 'swim' && leg.way !== 'hole' && legs.swim !== 'only' && this.depth(leg.x, leg.y) <= this.ford) {
      const line = land.water(this.x, this.y);
      const up = line === null ? 0 : this.y - line;
      const dx = leg.x - this.x;
      if (leg.way === 'climb' && leg.vine && abs(dx) < 6) { this.grab(leg.vine); return; }
      this.vx += (sign(dx) * max(40, min(pace, 90)) - this.vx) * ease(5, dt);
      this.vy += ((up > 3 ? -70 : -10) - this.vy) * ease(5, dt);
      if (up < 8 && abs(dx) < 22) {
        const y = land.floor(leg.x, 2, leg.y - 6, leg.y + 6);
        if (y !== null) {
          // Um pulinho para fora.
          const h = max(6, this.y + this.tall / 2 - y + 6);
          const [x0, y0] = [this.x, this.y + this.tall / 2];
          const time = leapTime(h, y - y0);
          this.splashed = 60;
          this.mode = 'air';
          this.leap = { x0, y0, vx: (leg.x - x0) / time, vy: -Math.sqrt(2 * LEAP_G * h), t: 0, time, to: { ...leg, y, vine: undefined, wall: undefined } };
          return;
        }
      }
      this.drift(dt, false);
      this.jammed(dt, this.speed > 6);
      if (land.water(this.x, this.y) === null) this.leaveWater();
      return;
    }
    if (leg?.way === 'hole') { this.hole = leg.h; this.next(); }
    const only = legs.swim === 'only';
    this.steer(dt, pace * (only || legs.swim === 'dive' ? 1 : 0.6), only ? 4 : 3, only ? 5 : 2);
    const line = land.water(this.x, this.y);
    if (line !== null) {
      const under = this.y - line;
      const keep = only ? min(this.tall * 0.5, 9) : 0;
      if (only && under < keep) this.vy += (keep - under) * 60 * dt;
      // Quem não mergulha boia, com a cabeça de fora.
      const beneath = legs.swim !== 'dive' && leg?.way === 'swim' && leg.y > this.y - 4 && (leg.y > this.y + 6 || under > max(12, this.tall * 0.7) || land.solid(this.x, this.y - this.tall / 2 - 4) || land.solid(this.x + sign(leg.x - this.x) * 9, this.y));
      if (!only && !beneath && (legs.swim !== 'dive' || !this.route.length)) this.vy += ((this.tall * 0.12 - under) * 9 - this.vy * 1.4) * 4 * dt * (this.route.length ? 0.5 : 1);
    }
    this.drift(dt, only);
    if (land.water(this.x, this.y) === null) this.leaveWater();
    else if (!only && this.route.length === 0 && this.through <= 0) {
      const y = land.floor(this.x, 3, this.y, this.y + this.tall);
      if (y !== null && y - (line ?? y) < this.low * 0.7) { this.mode = 'ground'; this.y = y; }
    }
  }
  private leaveWater() {
    if (this.land.solid(this.x, this.y + 2)) return;
    // A água é tão rasa que ele já raspa no fundo: fica de pé.
    const bed = this.land.floor(this.x, FOOT, this.y, this.foot);
    if (bed !== null) { this.touch(bed); return; }
    this.mode = 'air';
    this.leap = null;
  }

  takeoff() {
    if (this.mode === 'fly') return;
    const [x, y] = [this.cx, this.cy - 2];
    this.mode = 'fly';
    this.x = x;
    this.y = y;
    this.vy = -50;
    this.leap = null;
    this.windup = this.coil = 0;
  }
  private fly(dt: number, pace: number) {
    if (!this.legs.fly) { this.fall(); return; }
    this.steer(dt, pace, 3.4, 6);
    this.drift(dt, false);
    const line = this.land.water(this.x, this.y + this.tall / 2 + 4);
    if (line !== null) this.vy -= 260 * dt;
  }
  /** Pousa, se houver chão logo abaixo. */
  settle(dt: number): boolean {
    if (this.mode !== 'fly') return this.mode === 'ground';
    const y = this.land.floor(this.x, 3, this.y, this.y + this.tall / 2 + 26);
    if (y === null) return false;
    this.vy += (46 - this.vy) * ease(6, dt);
    if (this.y + this.tall / 2 + 2 < y) return false;
    this.touch(y);
    this.landed = 30;
    return true;
  }

  /** Nada por dentro da terra: acelera nela e, no ar, só cai. */
  private dig(dt: number, pace: number) {
    const inside = this.land.solid(this.x, this.y) || this.y > this.land.height - 4;
    this.mode = inside ? 'burrow' : 'air';
    if (inside) {
      const { goal } = this;
      const a = goal ? Math.atan2(goal.y - this.y, goal.x - this.x) : sin(this.roam * 0.4) * 0.5 + (this.facing > 0 ? 0 : PI);
      this.vx += (cos(a) * pace - this.vx) * ease(2.6, dt);
      this.vy += (sin(a) * pace - this.vy) * ease(2.6, dt);
      if (goal && hypot(goal.x - this.x, goal.y - this.y) < 16) this.goal = null;
    } else this.vy += 520 * dt;
    if (abs(this.vx) > 5) this.facing = this.vx < 0 ? -1 : 1;
    this.x = clamp(this.x + this.vx * dt, 8, this.land.width - 8);
    this.y = clamp(this.y + this.vy * dt, 4, this.land.height + 40);
  }
}

