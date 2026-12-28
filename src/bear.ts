import { Health } from './health';
import type { Plot } from './penguin';
import { TUNING, type Box } from './player';
import { CHILL, frost } from './snowman';

export const BEAR = {
  health: 10,
  /** Com esta vida ou menos, chama um boneco de neve, ataca mais rápido e golpeia com as duas garras. */
  rageAt: 5,
  rageSpeed: 1.5,
  walk: 42,
  /** Garra: aviso, trecho em que machuca, intervalo até a segunda e descanso. */
  clawWindup: 0.5,
  clawHit: 0.12,
  clawAgain: 0.42,
  clawEnd: 0.45,
  /** Quanto a garra passa da frente do corpo. */
  clawReach: 24,
  /** Batida no chão: tempo erguido e descanso. */
  slamWindup: 0.65,
  slamEnd: 0.6,
  /** Descanso entre um ataque e outro. */
  rest: 0.8,
  /** Atordoado pelo próprio golpe, devolvido num parry perfeito. */
  stun: 0.2,
};

export const SPIKES = {
  /** Distância e tempo entre um espinho e o próximo. */
  gap: 11,
  every: 0.045,
  rise: 0.07,
  /** Tempo de pé, em que ainda machuca; afundando, não. */
  hold: 0.22,
  sink: 0.18,
  /** Altura do primeiro e do último. */
  low: 11,
  high: 24,
};

/** Metade do comprimento do corpo e altura, de quatro. */
const HALF = 26;
const HEIGHT = 32;
/** Quanto o corpo cresce quando ele se ergue. */
const RISE = 16;
const ENTER_SPEED = 95;
const ROAR = 0.8;

interface Spike { x: number; age: number; height: number }

/** Espinhos que sobem um a um até o alvo; devolvidos, vão até o urso. */
export interface Wave {
  x: number;
  to: number;
  side: 1 | -1;
  from: number;
  next: number;
  spikes: Spike[];
  reflected: boolean;
  /** Já acertou alguém ou foi aparada: o que resta é só gelo. */
  spent: boolean;
  /** Quem ela já atingiu, para não contar duas vezes. */
  struck: Set<unknown>;
}

export interface Prey { x: number; alive?: boolean; box: Box }

export interface BearHit<T> { kind: 'claw' | 'spike'; victim: T; from: 1 | -1; x: number; y: number; wave: Wave | null }
export type BearEvent = { type: 'step' | 'swipe' | 'slam' | 'roar' | 'summon' } | { type: 'spike' | 'returned'; x: number };

type State = 'enter' | 'roar' | 'walk' | 'claw' | 'slam' | 'stun' | 'dead';

/** Primeiro chefe: garras de perto e espinhos de gelo de longe. */
export class Bear {
  x = 0;
  health = new Health(BEAR.health);
  chill = 0;
  waves: Wave[] = [];
  /** Segunda fase. */
  raging = false;
  facing: 1 | -1 = -1;
  private state: State = 'enter';
  private time = 0;
  private wait = 0;
  private spot = 0;
  private vx = 0;
  private flash = 0;
  private stride = 0;
  /** 0 de quatro, 1 erguido. */
  private rear = 0;
  /** Golpes já dados neste ataque, e quem o golpe atual já pegou. */
  private swipes = 0;
  private swiped = new Set<unknown>();
  private slammed = false;

  get alive() {
    return this.state !== 'dead';
  }

  /** Com a garra a caminho. */
  get clawing() {
    return this.state === 'claw' && this.time > BEAR.clawWindup * 0.4;
  }

  /** Corpo sólido, sempre do mesmo tamanho. */
  get body(): Box {
    return { x0: this.x - HALF, x1: this.x + HALF, y0: -HEIGHT, y1: 0 };
  }

  /** Onde pode ser atingido. */
  get box(): Box {
    return { ...this.body, y0: -HEIGHT - RISE * this.rear };
  }

  /** Centro da cabeça. */
  private get head() {
    return { x: this.x + this.facing * (23 - this.rear * 5), y: -24 - this.rear * RISE };
  }

  /** Surge do lado da tela mais longe do alvo. */
  enter(target: number, width: number) {
    this.facing = target < width / 2 ? -1 : 1;
    this.x = this.facing < 0 ? width + HALF + 8 : -HALF - 8;
    this.spot = this.facing < 0 ? width - margin(width) - 6 : margin(width) + 6;
    this.health = new Health(BEAR.health);
    this.waves = [];
    this.chill = this.vx = this.rear = this.flash = this.stride = 0;
    this.raging = false;
    this.wait = 0.4;
    this.become('enter');
  }

  /** Tira 2 de vida na cabeça e 1 no corpo. Grande demais para um golpe interromper o ataque dele. */
  hit(direction: number, power: number, y: number, x = this.x): { critical: boolean; destroyed: boolean } {
    const { head } = this;
    const critical = Math.abs(x - head.x) < 11 && Math.abs(y - head.y) < 9;
    this.health.damage(critical ? 2 : 1);
    this.flash = 0.09;
    this.vx = direction * power * 0.2;
    const destroyed = this.health.current === 0;
    if (destroyed) {
      this.become('dead');
      this.chill = 0;
      this.waves = [];
    }
    return { critical, destroyed };
  }

  /** Bola do boneco aliado: tira 1 de vida e deixa mais lento. */
  freeze(direction: number) {
    this.chill = CHILL.time;
    return this.hit(direction, 45, 0);
  }

  /** O próprio golpe voltou contra ele: dano e atordoamento no mesmo instante. */
  punish(direction: number) {
    const result = this.hit(direction, 160, 0);
    if (this.alive) this.become('stun');
    return result;
  }

  /** Parry perfeito nos espinhos: eles refazem o caminho até o urso. */
  reflect(wave: Wave, x: number) {
    wave.spent = true;
    const side = this.x > x ? 1 : -1;
    this.waves.push(this.launch(x + side * 10, this.x, side, true));
  }

  step<T extends Prey>(dt: number, prey: readonly T[], width: number): { hits: BearHit<T>[]; events: BearEvent[] } {
    const hits: BearHit<T>[] = [];
    const events: BearEvent[] = [];
    this.flash -= dt;
    this.health.update(dt);
    // O congelamento atrasa tudo o que é dele, inclusive os espinhos.
    const own = dt * (this.chill > 0 ? 1 - CHILL.slow : 1);
    this.chill = Math.max(0, this.chill - dt);
    this.stepWaves(dt, own, prey, hits, events);

    this.vx *= Math.exp(-7 * dt);
    if (this.state !== 'enter') {
      const edge = margin(width);
      this.x = Math.max(edge, Math.min(width - edge, this.x + this.vx * dt));
    }
    // A segunda fase acelera os ataques, não os passos.
    const attack = own * (this.raging ? BEAR.rageSpeed : 1);
    this.time += this.state === 'claw' || this.state === 'slam' ? attack : own;
    const up = (this.state === 'slam' && !this.slammed) || (this.state === 'roar' && this.time < ROAR * 0.75);
    this.rear += ((up ? 1 : 0) - this.rear) * (1 - Math.exp(-(up ? 9 : 26) * own));

    const alive = prey.filter((p) => p.alive !== false);
    const target = alive.length ? alive.reduce((a, b) => (Math.abs(b.x - this.x) < Math.abs(a.x - this.x) ? b : a)) : null;

    if (this.state === 'enter') {
      const left = this.spot - this.x;
      this.move(Math.sign(left) * Math.min(Math.abs(left), ENTER_SPEED * own), events);
      if (Math.abs(left) < 0.5) this.become('roar', events);
    } else if (this.state === 'roar') {
      if (this.time >= ROAR) this.become('walk');
    } else if (this.state === 'stun') {
      if (this.time >= BEAR.stun) {
        this.wait = 0.3;
        this.become('walk');
      }
    } else if (this.state === 'claw') this.claw(alive, hits, events);
    else if (this.state === 'slam') this.slam(target, events);
    else if (this.state === 'walk') this.walk(own, attack, target, width, events);
    return { hits, events };
  }

  private become(state: State, events?: BearEvent[]) {
    this.state = state;
    this.time = 0;
    this.swipes = 0;
    this.swiped.clear();
    this.slammed = false;
    if (state === 'roar') events?.push({ type: 'roar' });
  }

  private walk(own: number, attack: number, target: Prey | null, width: number, events: BearEvent[]) {
    if (!this.raging && this.health.current <= BEAR.rageAt) {
      this.raging = true;
      this.become('roar', events);
      events.push({ type: 'summon' });
      return;
    }
    if (!target) return;
    this.wait -= attack;
    const dx = target.x - this.x;
    if (Math.abs(dx) > 6) this.facing = dx > 0 ? 1 : -1;
    const gap = Math.abs(dx) - HALF - TUNING.halfWidth;
    if (this.wait <= 0) {
      if (gap < BEAR.clawReach - 8) return this.become('claw');
      // Perto mas fora do alcance, prefere chegar; se demorar, bate no chão assim mesmo.
      if (gap > 45 || this.wait < -0.7) return this.become('slam');
    }
    if (gap < 8) return;
    const edge = margin(width);
    const next = Math.max(edge, Math.min(width - edge, this.x + this.facing * BEAR.walk * own));
    this.move(next - this.x, events);
  }

  private move(dx: number, events: BearEvent[]) {
    const before = Math.floor(this.stride / Math.PI);
    this.x += dx;
    this.stride += Math.abs(dx) / 7;
    if (Math.floor(this.stride / Math.PI) !== before) events.push({ type: 'step' });
  }

  /** Momento em que cada pata desce. */
  private swipeAt(n: number) {
    return BEAR.clawWindup + n * BEAR.clawAgain;
  }

  private claw<T extends Prey>(prey: T[], hits: BearHit<T>[], events: BearEvent[]) {
    const total = this.raging ? 2 : 1;
    if (this.swipes < total && this.time >= this.swipeAt(this.swipes)) {
      this.swipes++;
      this.swiped.clear();
      this.vx = this.facing * 55;
      events.push({ type: 'swipe' });
    }
    if (this.swipes && this.time < this.swipeAt(this.swipes - 1) + BEAR.clawHit) {
      const front = this.x + this.facing * (HALF - 6);
      const far = this.x + this.facing * (HALF + BEAR.clawReach);
      const reach = { x0: Math.min(front, far), x1: Math.max(front, far), y0: -30, y1: -3 };
      for (const victim of prey) {
        if (this.swiped.has(victim) || !overlap(reach, victim.box)) continue;
        this.swiped.add(victim);
        const { y0, y1 } = victim.box;
        hits.push({ kind: 'claw', victim, from: -this.facing as 1 | -1, x: victim.x - this.facing * 6, y: (y0 + y1) / 2, wave: null });
      }
    }
    if (this.time >= this.swipeAt(total - 1) + BEAR.clawEnd) this.finish();
  }

  private slam(target: Prey | null, events: BearEvent[]) {
    if (!this.slammed && this.time >= BEAR.slamWindup) {
      this.slammed = true;
      const start = this.x + this.facing * (HALF + 4);
      const aim = target?.x ?? start + this.facing * 80;
      this.waves.push(this.launch(start, (aim - start) * this.facing > 0 ? aim : start, this.facing, false));
      events.push({ type: 'slam' });
    }
    if (this.time >= BEAR.slamWindup + BEAR.slamEnd) this.finish();
  }

  private finish() {
    this.wait = BEAR.rest;
    this.become('walk');
  }

  private launch(x: number, to: number, side: 1 | -1, reflected: boolean): Wave {
    return { x, to, side, from: x, next: 0, spikes: [], reflected, spent: false, struck: new Set() };
  }

  private stepWaves<T extends Prey>(dt: number, own: number, prey: readonly T[], hits: BearHit<T>[], events: BearEvent[]) {
    for (const wave of this.waves) {
      const time = wave.reflected ? dt : own;
      for (const s of wave.spikes) s.age += time;
      wave.next -= time;
      const left = (wave.to - wave.x) * wave.side;
      if (wave.next <= 0 && !wave.spent && left > -SPIKES.gap) {
        // O último sai exatamente no alvo, e é o maior.
        const last = left <= SPIKES.gap / 2;
        const x = last ? wave.to : wave.x;
        const part = last ? 1 : (x - wave.from) / (wave.to - wave.from || 1);
        wave.spikes.push({ x, age: 0, height: SPIKES.low + (SPIKES.high - SPIKES.low) * (last ? 1 : part * 0.6) });
        wave.x = last ? wave.to + wave.side * SPIKES.gap * 2 : x + wave.side * SPIKES.gap;
        wave.next = SPIKES.every;
        events.push({ type: 'spike', x });
        const { x0, x1 } = this.body;
        if (wave.reflected && this.alive && x > x0 && x < x1) {
          wave.spent = true;
          events.push({ type: 'returned', x });
        }
      }
      if (wave.reflected || wave.spent) continue;
      for (const s of wave.spikes) {
        if (s.age > SPIKES.rise + SPIKES.hold) continue;
        const box = { x0: s.x - 3, x1: s.x + 3, y0: -s.height * grown(s), y1: 0 };
        for (const victim of prey) {
          if (victim.alive === false || wave.struck.has(victim) || !overlap(box, victim.box)) continue;
          wave.struck.add(victim);
          hits.push({ kind: 'spike', victim, from: -wave.side as 1 | -1, x: s.x, y: Math.max(box.y0, -14), wave });
        }
      }
    }
    this.waves = this.waves.filter((w) => {
      w.spikes = w.spikes.filter((s) => s.age < SPIKES.rise + SPIKES.hold + SPIKES.sink);
      return w.spikes.length > 0 || (!w.spent && (w.to - w.x) * w.side > -SPIKES.gap);
    });
  }

  draw(plot: Plot, groundY: number) {
    if (this.state === 'dead' && this.time > 2.4) return;
    this.drawBody(plot, groundY);
  }

  /** Conta o tempo caído, para ele sumir. */
  rot(dt: number) {
    if (!this.alive) this.time += dt;
    this.flash -= this.alive ? 0 : dt;
    this.rear *= this.alive ? 1 : Math.exp(-14 * dt);
    this.health.update(this.alive ? 0 : dt);
  }

  drawBar(plot: Plot, groundY: number, width: number) {
    if (!this.alive && this.time > 0.6) return;
    const half = (BEAR.health * 10 + 5) / 2 + 2;
    const cx = Math.max(half, Math.min(width - half, this.x));
    this.health.draw(plot, cx, groundY + this.barTop, 'boss');
  }

  get barTop() {
    return -HEIGHT - RISE - 21;
  }

  drawSpikes(plot: Plot, groundY: number) {
    for (const wave of this.waves) {
      for (const s of wave.spikes) {
        const tall = Math.round(s.height * grown(s));
        const base = s.height >= 20 ? 5 : 4;
        const ox = Math.round(s.x);
        for (let up = 0; up < tall; up++) {
          // Afina para cima, inclinado no sentido em que a fila anda.
          const half = Math.max(0.5, base * (1 - (up + s.height - tall) / s.height));
          const tilt = Math.round(((up + s.height - tall) / s.height) * 3 * wave.side);
          for (let x = -Math.floor(half); x <= Math.floor(half); x++) {
            const light = x * wave.side < -half * 0.2;
            const tip = up > tall - 4;
            plot(ox + x + tilt, groundY - 1 - up, tip ? '#ffffff' : light ? '#d8f0ff' : x === 0 ? '#9fd4f5' : wave.reflected ? '#e6b84a' : '#5f9fd6');
          }
        }
      }
    }
  }

  private drawBody(plot: Plot, groundY: number) {
    const f = this.facing;
    const dead = !this.alive;
    const fall = dead ? Math.min(1, this.time / 0.3) : 0;
    const melt = dead ? Math.max(0, (this.time - 1.7) / 0.7) : 0;
    const flash = this.flash > 0;
    const ox = Math.round(this.x);
    const moving = this.state === 'walk' || this.state === 'enter';
    const rear = this.rear;
    const crouch = this.state === 'slam' && this.slammed ? Math.max(0, 1 - (this.time - BEAR.slamWindup) / 0.3) * 3 : 0;
    const breath = Math.sin(performance.now() / 420) > 0.4 && !moving && !dead ? 1 : 0;

    const cells = new Map<number, string>();
    // Erguido, a frente sobe apoiada nas patas de trás; caído, o corpo achata.
    const lift = (u: number) => rear * Math.max(0, u + 18) * 0.62 - crouch * Math.max(0, (u + 10) / 30);
    const put = (u: number, v: number, color: string, bend = true) => {
      const h = Math.round((v + (bend ? lift(u) : 0)) * (1 - fall * 0.42));
      if (h < 0 || Math.random() < melt) return;
      cells.set((Math.round(u - rear * Math.max(0, u + 6) * 0.22) + 100) * 1000 + h, color);
    };
    /** Bola achatada, com luz por cima e sombra embaixo. `anchor` faz a peça inteira subir junta. */
    const blob = (u: number, v: number, ru: number, rv: number, tones: readonly string[], anchor?: number) => {
      const up = anchor === undefined ? 0 : lift(anchor);
      for (let y = Math.ceil(-rv); y <= rv; y++) {
        for (let x = Math.ceil(-ru); x <= ru; x++) {
          if ((x / ru) ** 2 + (y / rv) ** 2 > 0.98) continue;
          const shade = y / rv - (x / ru) * 0.15;
          const tone = shade < -0.55 ? tones[2]! : shade < -0.1 ? tones[1]! : tones[0]!;
          put(u + x, v + y + up, tone, anchor === undefined);
        }
      }
    };
    const FUR = ['#f6f3ea', '#dfe2ee', '#b9bed4'];
    const FAR = ['#b9bed4', '#a3a9c4', '#8d93b0'];
    const DARK = '#1b1a2c';

    /** Perna do quadril (hu, hv) ao pé (pu, pv), com garras. */
    const leg = (hu: number, hv: number, pu: number, pv: number, tones: readonly string[], raised: number) => {
      const steps = 9;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const r = 5.4 - t * 1.4;
        const v = hv + (pv + 3 - hv) * t;
        const u = hu + (pu - hu) * t;
        blob(u, v + raised * (1 - t), r, r, tones, -999);
      }
      blob(pu + 1.5, pv + 2.6, 5.2, 2.8, tones, -999);
      for (let i = 0; i < 3; i++) put(pu + 4 + i * 1.6 - (i ? 0 : 1), pv + (i === 2 ? 1 : 0), DARK, false);
    };
    const step = (phase: number) => {
      const p = this.stride + phase;
      return moving ? { du: Math.cos(p) * 4, dv: Math.max(0, Math.sin(p)) * 3 } : { du: 0, dv: 0 };
    };

    // Patas da frente: no golpe, uma sobe e desce em arco; erguido, as duas pendem no alto.
    const paw = (near: boolean) => {
      const home = near ? 14 : 19;
      const hang = rear * 22;
      const walk = step(near ? Math.PI : 0);
      const rest = { u: home + walk.du + rear * 4, v: walk.dv + hang };
      if (this.state !== 'claw') return rest;
      const n = near ? 0 : 1;
      if (n === 1 && !this.raging) return rest;
      const at = this.swipeAt(n);
      const lead = n ? BEAR.clawAgain * 0.8 : BEAR.clawWindup * 0.75;
      const t = this.time - at;
      if (t < -lead) return rest;
      if (t < 0) {
        const k = 1 - (1 - Math.min(1, (t + lead) / (lead * 0.6))) ** 2;
        return { u: home + (31 - home) * k, v: 33 * k };
      }
      if (t < 0.12) {
        const a = 0.95 - (t / 0.12) * 1.45;
        return { u: 16 + Math.cos(a) * 27, v: 14 + Math.sin(a) * 18 };
      }
      const k = Math.max(0, 1 - (t - 0.12) / 0.2);
      return { u: home + (39 - home) * k, v: 5 * k };
    };
    const nearPaw = paw(true);
    const farPaw = paw(false);
    const back = step(0);
    const backFar = step(Math.PI);

    if (!dead) {
      leg(-11, 13, -10 + backFar.du, backFar.dv, FAR, 0);
      leg(17, 16 + lift(14), farPaw.u, farPaw.v, FAR, 0);
    }
    blob(-26, 20, 3, 3, FUR);
    blob(-13, 18 + breath * 0.5, 13, 12, FUR);
    blob(0, 19 + breath, 20, 11, FUR);
    blob(11, 21 + breath, 13, 11, FUR);
    if (!dead) {
      leg(-17, 13, -17 + back.du, back.dv, FUR, 0);
      leg(12, 17 + lift(12), nearPaw.u, nearPaw.v, FUR, 0);
    }
    // A cabeça sobe inteira, para o rosto não se partir.
    const nod = this.state === 'stun' ? -5 + Math.sin(this.time * 14) : moving ? Math.round(Math.sin(this.stride) * 0.8) : 0;
    const hv = 24 + nod - (dead ? 6 : 0);
    const neck = 20;
    const face = (u: number, v: number, color: string) => put(u, v + lift(neck), color, false);
    blob(19, 23 + nod / 2, 8, 8, FUR, neck);
    blob(18, hv + 7, 2.6, 2.6, FAR, neck);
    blob(24, hv, 8, 7, FUR, neck);
    blob(21, hv + 7.5, 2.8, 2.8, FUR, neck);
    face(21, hv + 7, '#a3a9c4');
    blob(31, hv - 2.5, 5, 3.6, FUR, neck);
    for (const [u, v] of [[34, 0], [35, 0], [34, -1], [35, -1], [36, -1]] as const) face(u, hv + v, DARK);
    const open = this.state === 'roar' || this.state === 'slam' ? 1 : 0;
    for (let u = 29; u < 35; u++) {
      face(u, hv - 4, DARK);
      if (open) face(u, hv - 5, '#9c2036');
    }
    if (this.state === 'stun' || dead) for (const [u, v] of [[25, 1], [26, 2], [27, 1], [26, 1]] as const) face(u, hv + v, DARK);
    else {
      const eye = this.raging ? '#d8343c' : DARK;
      face(26, hv + 2, eye);
      face(26, hv + 1, eye);
      // Sobrancelha brava.
      face(25, hv + 4, '#a3a9c4');
      face(26, hv + 3, '#a3a9c4');
      face(27, hv + 3, '#a3a9c4');
    }

    for (const [key, color] of cells) {
      const u = Math.floor(key / 1000) - 100;
      plot(ox + (f > 0 ? u : -u - 1), groundY - 1 - (key % 1000), flash ? '#e0525a' : this.chill > 0 ? frost(color, 0.45) : color);
    }
    if (this.state === 'claw') this.drawSwipe(plot, groundY);
  }

  /** Três riscos em arco na frente da pata. */
  private drawSwipe(plot: Plot, groundY: number) {
    if (!this.swipes) return;
    const t = (this.time - this.swipeAt(this.swipes - 1)) / 0.2;
    if (t < 0 || t > 1) return;
    const end = 1.2 - Math.min(1, t / 0.6) * 1.9;
    const start = 1.2 - Math.max(0, (t - 0.35) / 0.65) * 1.9;
    for (let k = 0; k < 3; k++) {
      const r = 25 + k * 5;
      for (let a = end; a < start; a += 0.02) {
        const u = Math.round(16 + Math.cos(a) * r);
        const v = Math.round(14 + Math.sin(a) * r * 0.66);
        if (v < 0) continue;
        const thick = a - end < 0.5 ? 2 : 1;
        for (let i = 0; i < thick; i++) plot(Math.round(this.x) + (this.facing > 0 ? u : -u - 1), groundY - 1 - v - i, a - end < 0.7 ? '#ffffff' : '#dfe6f2');
      }
    }
  }
}

/** Quanto do espinho está para fora, de 0 a 1. */
function grown({ age }: Spike): number {
  if (age < SPIKES.rise) return age / SPIKES.rise;
  return Math.max(0, Math.min(1, 1 - (age - SPIKES.rise - SPIKES.hold) / SPIKES.sink));
}

/** Sempre sobra espaço para o pinguim entre ele e a parede. */
const margin = (width: number) => Math.min(width / 2, HALF + TUNING.halfWidth * 2 + 2);
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
