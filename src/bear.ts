import { warning } from './pace';
import { drawGlint } from './glint';
import { ENTRY, between, drawCracks, drawIce, veiled } from './entrance';
import { HEAD, REST, SHOULDER, drawBear, type BearPose } from './bear-art';
import { Health, STUN } from './health';
import type { Plot } from './penguin';
import { TUNING, type Box, type Target } from './player';
import { BOSS_LIFE, hasteAt, lifeAt } from './run';
import { CHILL, drawStars, frost } from './snowman';

export const BEAR = {
  health: BOSS_LIFE,
  /** Com esta parte da vida ou menos, ataca mais rápido e golpeia com as duas garras. */
  rageAt: 0.5,
  rageSpeed: 1.5,
  walk: 42,
  /** Garra: trecho em que machuca, intervalo até a segunda e descanso. */
  clawHit: 0.12,
  clawAgain: 0.42,
  clawEnd: 0.45,
  /** Quanto a garra passa da frente do corpo. */
  clawReach: 24,
  /** Batida no chão: descanso. */
  slamEnd: 0.6,
  /** Descanso entre um ataque e outro. */
  rest: 0.8,
  /** Atordoado pelo próprio golpe, devolvido num parry perfeito. */
  stun: STUN,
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

/** Metade da largura do corpo e altura, em pé. As garras e os espinhos das costas passam disso. */
const HALF = 15;
const HEIGHT = 62;
const ROAR = 0.8;

/** Visto através do gelo. */
const frozen = veiled('#3f8fb8', 0.62);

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

/** Quem pode ser atingido. `shade` é atingível, mas ninguém mira nele; `helper` luta ao lado do jogador. */
export interface Prey { x: number; alive?: boolean; helper?: boolean; box: Box }

/** Quem o chefe em `x` ataca: o mais perto. Entre o jogador e um ajudante, sempre o jogador, para não ficar girando entre os dois. */
export function nearest<T extends Prey>(prey: readonly T[], x: number): T | null {
  const closest = (list: readonly T[]) => list.reduce<T | null>((a, b) => (a && Math.abs(a.x - x) <= Math.abs(b.x - x) ? a : b), null);
  const target = closest(prey);
  if (!target?.helper) return target;
  const lead = closest(prey.filter((p) => !p.helper));
  return lead && (lead.x > x) !== (target.x > x) ? lead : target;
}

export interface BearHit<T> { kind: 'claw' | 'spike'; victim: T; from: 1 | -1; x: number; y: number; wave: Wave | null }
export type BearEvent = { type: 'step' | 'swipe' | 'slam' | 'roar' } | { type: 'spike' | 'returned'; x: number };

type State = 'enter' | 'roar' | 'walk' | 'claw' | 'slam' | 'stun' | 'dead';

/** Primeiro chefe: garras de perto e espinhos de gelo de longe. */
export class Bear {
  x = 0;
  /** Volta atual: mais vida e mais velocidade. */
  level = 0;
  health = new Health(BEAR.health);
  chill = 0;
  waves: Wave[] = [];
  /** Segunda fase. */
  raging = false;
  facing: 1 | -1 = -1;
  private state: State = 'enter';
  private time = 0;
  private wait = 0;
  /** Quanto dura o aviso do ataque de agora. */
  private warn = 0.5;
  private vx = 0;
  private flash = 0;
  private stride = 0;
  /** Há pouco deu um passo: maior que zero enquanto anda. */
  private pace = 0;
  /** Pose atual, que persegue a pose de cada momento. */
  private pose: BearPose = REST;
  /** Relógio da respiração e das labaredas. */
  private clock = 0;
  /** Golpes já dados neste ataque, e quem o golpe atual já pegou. */
  private swipes = 0;
  private swiped = new Set<unknown>();
  private slammed = false;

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

  /** Com a garra a caminho. */
  get clawing() {
    return this.state === 'claw' && this.time > this.warn * 0.4;
  }

  /** Corpo sólido, que também é onde pode ser atingido, com a cabeça, que passa dele. */
  get box(): Target {
    const { x, y } = this.head;
    return { x0: this.x - HALF, x1: this.x + HALF, y0: -HEIGHT, y1: 0, parts: [{ x0: x - 11, x1: x + 11, y0: y - 10, y1: y + 10 }] };
  }

  /** Centro da cabeça, contando o focinho. */
  private get head() {
    return { x: this.x + this.facing * (HEAD[0] + 3 + this.pose.lean), y: this.pose.drop - HEAD[1] };
  }

  hide() {
    this.state = 'dead';
    this.time = 99;
    this.waves = [];
  }

  /** Surge preso no gelo, do lado da tela mais longe do alvo. */
  enter(target: number, width: number) {
    this.facing = target < width / 2 ? -1 : 1;
    this.x = this.facing < 0 ? width - margin(width) - 6 : margin(width) + 6;
    this.health = new Health(lifeAt(BEAR.health, this.level));
    this.waves = [];
    this.chill = this.vx = this.flash = this.stride = 0;
    this.pose = REST;
    this.raging = false;
    this.wait = 0.4;
    this.become('enter');
  }

  /** Tira 2 de vida na cabeça e 1 no corpo. Grande demais para um golpe interromper o ataque dele. */
  hit(direction: number, power: number, y: number, x = this.x): { critical: boolean; destroyed: boolean } {
    const { head } = this;
    const critical = Math.abs(x - head.x) <= 11 && Math.abs(y - head.y) <= 10;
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

  /** O jogador se teletransportou para `x`: se ainda se erguia para bater no chão, vira para ele e se ergue de novo. */
  lose(x: number) {
    if (this.state !== 'slam' || this.slammed) return;
    this.facing = x > this.x ? 1 : -1;
    this.become('slam');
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
    this.vx = direction * 160 * 0.2;
    this.become('stun');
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
    const own = dt * (this.chill > 0 ? 1 - CHILL.slow : 1) * hasteAt(this.level);
    this.chill = Math.max(0, this.chill - dt);
    this.stepWaves(dt, own, prey, hits, events);

    this.pace -= dt;
    if (this.state !== 'walk') this.pace = 0;
    this.vx *= Math.exp(-7 * dt);
    if (this.state !== 'enter') {
      const edge = margin(width);
      this.x = Math.max(edge, Math.min(width - edge, this.x + this.vx * dt));
    }
    // A segunda fase acelera os ataques, não os passos.
    const attack = own * (this.raging ? BEAR.rageSpeed : 1);
    this.time += this.state === 'claw' || this.state === 'slam' ? attack : this.state === 'stun' || this.state === 'enter' ? dt : own;
    this.animate(own);

    const alive = prey.filter((p) => p.alive !== false);
    const target = nearest(alive, this.x);

    if (this.state === 'enter') {
      if (this.time >= ENTRY.bear.burst) this.become('roar', events);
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
    // A fúria apressa o ataque, não o aviso.
    this.warn = warning(this.random) * (this.raging ? BEAR.rageSpeed : 1);
    this.swipes = 0;
    this.swiped.clear();
    this.slammed = false;
    if (state === 'roar') events?.push({ type: 'roar' });
  }

  private walk(own: number, attack: number, target: Prey | null, width: number, events: BearEvent[]) {
    if (!this.raging && this.health.current <= this.health.max * BEAR.rageAt) {
      this.raging = true;
      this.become('roar', events);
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
    if (gap < 11) return;
    const edge = margin(width);
    const next = Math.max(edge, Math.min(width - edge, this.x + this.facing * BEAR.walk * own));
    this.move(next - this.x, events);
  }

  private move(dx: number, events: BearEvent[]) {
    const before = Math.floor(this.stride / Math.PI);
    this.x += dx;
    if (dx) this.pace = 0.08;
    this.stride += Math.abs(dx) / 6;
    if (Math.floor(this.stride / Math.PI) !== before) events.push({ type: 'step' });
  }

  /** Momento em que cada pata desce. */
  private swipeAt(n: number) {
    return this.warn + n * BEAR.clawAgain;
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
      const reach = { x0: Math.min(front, far), x1: Math.max(front, far), y0: -34, y1: -3 };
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
    if (!this.slammed && this.time >= this.warn) {
      this.slammed = true;
      const start = this.x + this.facing * (HALF + 12);
      const aim = target?.x ?? start + this.facing * 80;
      this.waves.push(this.launch(start, (aim - start) * this.facing > 0 ? aim : start, this.facing, false));
      events.push({ type: 'slam' });
    }
    if (this.time >= this.warn + BEAR.slamEnd) this.finish();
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
        const { x0, x1 } = this.box;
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

  /** Leva a pose atual até a do momento; os golpes são secos, o resto é suave. */
  private animate(dt: number) {
    this.clock += dt;
    const [target, speed] = this.aim();
    const k = 1 - Math.exp(-speed * dt);
    const mix = (a: number, b: number) => a + (b - a) * k;
    const paw = (a: BearPose['near'], b: BearPose['near']) => [mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2])] as const;
    const { near, far, lean, drop, nod } = this.pose;
    this.pose = {
      near: paw(near, target.near), far: paw(far, target.far),
      lean: mix(lean, target.lean), drop: mix(drop, target.drop), nod: mix(nod, target.nod),
    };
  }

  /** Pose do momento e a rapidez com que o corpo chega nela. */
  private aim(): [pose: BearPose, speed: number] {
    const { state, time } = this;
    if (state === 'dead') {
      // Cambaleia para trás e desaba para a frente, apoiado nas patas.
      if (time < 0.28) return [{ near: [-4, 26, -1.9], far: [14, 34, 0.4], lean: -7, drop: 1, nod: 3 }, 16];
      return [{ near: [23, 5, -0.15], far: [32, 5, -0.1], lean: 26, drop: 24, nod: -13 }, 9];
    }
    if (state === 'stun') return [{ near: [-2, 24, -1.8], far: [17, 31, 0.3], lean: -7, drop: 2, nod: 2 }, 30];
    if (state === 'roar') {
      const shiver = Math.sin(time * 60) * 0.8;
      return [{ near: [13, 27 + shiver, 0.1], far: [31, 36 + shiver, 0.5], lean: -4, drop: 0, nod: 3 }, 12];
    }
    if (state === 'slam') {
      if (!this.slammed) return [{ near: [8, 61, 1.3], far: [22, 62, 1.15], lean: -6, drop: 0, nod: 1 }, 26];
      if (time < this.warn + 0.35) return [{ near: [19, 6, -1.0], far: [28, 6, -0.8], lean: 11, drop: 9, nod: -5 }, 38];
      return [REST, 9];
    }
    if (state === 'claw') return this.aimClaw();
    // Andando, os braços balançam contra as pernas.
    if (state === 'walk') {
      const swing = this.moving ? Math.cos(this.stride) * 3 : 0;
      const { near, far } = REST;
      return [{ ...REST, lean: this.moving ? 2 : 0, near: [near[0] - swing, near[1], near[2]], far: [far[0] + swing, far[1], far[2]] }, 12];
    }
    return [REST, 12];
  }

  private aimClaw(): [pose: BearPose, speed: number] {
    /** Golpe que está valendo, ou o próximo a sair. */
    const last = this.swipes - 1;
    const since = last >= 0 ? this.time - this.swipeAt(last) : Infinity;
    const down = (far: boolean, t: number): readonly [number, number, number] => {
      const a = 1.1 - Math.min(1, t / BEAR.clawHit) * 1.9;
      const [u, v] = far ? SHOULDER.far : SHOULDER.near;
      const long = far ? 15 : 23;
      return [u + Math.cos(a) * long, v + Math.sin(a) * long - 4, a + 0.2];
    };
    if (since < 0.2) {
      const far = last === 1;
      const paw = down(far, since);
      return [{ ...REST, near: far ? REST.near : paw, far: far ? paw : REST.far, lean: 7, drop: 4, nod: -2 }, 60];
    }
    const next = this.swipes;
    if (next < (this.raging ? 2 : 1)) {
      const raised = next === 1 ? { far: [21, 60, 1.3] as const } : { near: [7, 59, 1.35] as const };
      return [{ ...REST, lean: -3, ...raised }, 28];
    }
    return [REST, 9];
  }

  private get moving() {
    return this.pace > 0;
  }

  draw(plot: Plot, groundY: number) {
    const dead = !this.alive;
    const gone = dead ? (this.time - 1.6) / 0.9 : 0;
    if (gone >= 1) return;
    const { state, time } = this;
    const since = this.swipes ? (time - this.swipeAt(this.swipes - 1)) / 0.22 : Infinity;
    const tint = this.flash > 0 ? () => '#e0525a' : this.chill > 0 ? (color: string) => frost(color, 0.45) : null;
    const { bear } = ENTRY;
    const inside = state === 'enter';
    if (inside) {
      drawIce(plot, this.x, groundY, between(time, 0, bear.grown), false);
      if (time < bear.grown) return;
    }
    drawBear(plot, this.x, groundY, this.facing, {
      ...this.pose,
      time: this.clock,
      stride: this.moving ? this.stride : null,
      open: this.raging || state === 'roar' || state === 'claw' || state === 'slam' || state === 'stun',
      rage: this.raging && !dead,
      dazed: dead || state === 'stun',
      swipe: state === 'claw' && since < 1 ? { at: since, far: this.swipes === 2 } : null,
    }, inside ? frozen : tint, Math.max(0, gone));
    // Na pata que vai descer.
    const { near, far, lean } = this.pose;
    const second = this.swipes === 1;
    const [u, v, turn] = second ? far : near;
    const left = state === 'slam' ? (this.slammed ? 0 : this.warn - time) : state === 'claw' && this.swipes < (this.raging ? 2 : 1) ? this.swipeAt(this.swipes) - time : 0;
    drawGlint(plot, this.x + this.facing * (u + lean + Math.cos(turn) * 9), groundY - v - Math.sin(turn) * 9, left / (this.raging ? BEAR.rageSpeed : 1));
    if (state === 'stun') drawStars(plot, this.head.x, groundY + this.head.y - 13, BEAR.stun - time);
    if (!inside) return;
    drawIce(plot, this.x, groundY, 1, true);
    drawCracks(plot, this.x, groundY, bear.cracks.filter((at) => time >= at).length);
  }

  /** Os pontos do corpo agora, com o chão em y = 0. */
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
    this.pace = 0;
    this.animate(dt);
    this.health.update(dt);
  }

  /** Meio da barra de vida, sempre inteira na tela. */
  barX(width: number) {
    return this.health.barX(this.x, width);
  }

  drawBar(plot: Plot, groundY: number, width: number) {
    if (this.entry !== null) return;
    if (!this.alive && this.time > 0.6) return;
    this.health.draw(plot, this.barX(width), groundY + this.barTop, 'boss');
  }

  get barTop() {
    return -HEIGHT - 14;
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
}

/** Quanto do espinho está para fora, de 0 a 1. */
function grown({ age }: Spike): number {
  if (age < SPIKES.rise) return age / SPIKES.rise;
  return Math.max(0, Math.min(1, 1 - (age - SPIKES.rise - SPIKES.hold) / SPIKES.sink));
}

/** Sempre sobra espaço para o pinguim entre ele e a parede. */
const margin = (width: number) => Math.min(width / 2, HALF + TUNING.halfWidth * 2 + 2);
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
