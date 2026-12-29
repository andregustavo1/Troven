import type { Prey } from './bear';
import type { Plot } from './penguin';
import type { Box } from './player';
import { TENSE, drawSpectre, type Tense } from './skraev-art';

/**
 * Espectros do Skraev: ele mesmo, em outro tempo. O do passado, azul, corre pelo rastro do jogador; o do futuro,
 * dourado, chega antes e espera de garra erguida. Nenhuma lança os alcança: só o parry perfeito os quebra.
 */
export const SPECTRE = {
  /** Perseguição: refaz tudo o que o jogador fez, com este atraso, que encolhe a cada volta até o mínimo. */
  chase: { lag: 0.75, least: 0.42, fly: 0.5, time: 2.8, half: 11, height: 28, again: 0.45 },
  /** Garra: do sinal ao corte, quanto ela dura, e a área, a mesma da garra dele: meio dela até o corpo e metade da largura. */
  claw: { delay: 0.6, hit: 0.12, far: 28, half: 22, height: 46 },
  /** Queda: do sinal até despencar, e a queda. */
  fall: { delay: 0.5, drop: 0.14, half: 20, splash: 27, hit: 0.05 },
  fade: 0.3,
};

/** Fora da tela, mesmo com ela em pé. */
export const HIGH = 320;

export interface Spectre {
  act: 'chase' | 'claw' | 'fall';
  tense: Tense;
  /** O ponto que ele ataca: no rastro, a ponta das garras; na garra e na queda, o meio do golpe. */
  x: number;
  up: number;
  facing: 1 | -1;
  age: number;
  /** Quando começa e quando acaba de ferir. */
  from: number;
  to: number;
  /** De onde se desprendeu, na perseguição, e o atraso em que está. */
  origin: { x: number; up: number };
  lag: number;
  /** Quem já acertou, e quando. */
  struck: Map<unknown, number>;
}

const make = (act: Spectre['act'], tense: Tense, x: number, facing: 1 | -1, from: number, to: number): Spectre =>
  ({ act, tense, x, up: 0, facing, age: 0, from, to, origin: { x, up: 0 }, lag: SPECTRE.chase.lag, struck: new Map() });

/** Sai do corpo dele e vai atrás do rastro. */
export function chaser(x: number, up: number, facing: 1 | -1, time: number): Spectre {
  const { fly } = SPECTRE.chase;
  return { ...make('chase', 'past', x, facing, fly, fly + time), up, origin: { x, up } };
}

export const clawer = (tense: Tense, spot: number, facing: 1 | -1, delay: number) => make('claw', tense, spot, facing, delay, delay + SPECTRE.claw.hit);

export function faller(tense: Tense, spot: number, facing: 1 | -1): Spectre {
  const { delay, drop, hit } = SPECTRE.fall;
  return { ...make('fall', tense, spot, facing, delay, delay + drop + hit), up: HIGH };
}

/** Por onde o jogador passou nos últimos segundos. */
export class Trail {
  private spots: { x: number; y: number; at: number }[] = [];
  private who: unknown = null;
  private now = 0;

  clear() {
    this.spots = [];
    this.who = null;
  }

  record(who: Prey | null, dt: number) {
    if (!who || who !== this.who) this.clear();
    this.who = who;
    if (!who) return;
    this.now += dt;
    this.spots.push({ x: who.x, y: who.box.y1, at: this.now });
    while (this.spots[0]!.at < this.now - 2.5) this.spots.shift();
  }

  /** Onde ele estava `ago` segundos atrás; antes de tudo, onde o rastro começa. */
  at(ago: number): { x: number; y: number } | null {
    const { spots, now } = this;
    for (let i = spots.length - 1; i > 0; i--) if (spots[i]!.at <= now - ago) return spots[i]!;
    return spots[0] ?? null;
  }

  /** O caminho entre `ago` segundos atrás e agora, do mais velho ao mais novo. */
  since(ago: number) {
    return this.spots.filter((s) => s.at > this.now - ago);
  }
}

/** Área que fere agora, ou nula. */
export function reach(s: Spectre): Box | null {
  if (s.age < s.from || s.age >= s.to) return null;
  const { chase, claw, fall } = SPECTRE;
  if (s.act === 'chase') return { x0: s.x - chase.half, x1: s.x + chase.half, y0: -s.up - chase.height, y1: -s.up };
  if (s.act === 'claw') return { x0: s.x - claw.half, x1: s.x + claw.half, y0: -claw.height, y1: -2 };
  if (s.up > 0) return s.up < 70 ? { x0: s.x - fall.half, x1: s.x + fall.half, y0: -s.up - 34, y1: -s.up } : null;
  return { x0: s.x - fall.splash, x1: s.x + fall.splash, y0: -26, y1: 0 };
}

/** Avança um passo. `rate` é o quanto ele corre mais que o jogador. Verdadeiro no instante em que o golpe sai. */
export function stepSpectre(s: Spectre, dt: number, trail: Trail, rate: number): boolean {
  const before = s.age;
  s.age += dt;
  if (s.act === 'chase') {
    const { lag, least, fly } = SPECTRE.chase;
    s.lag += (Math.max(least, lag / rate) - s.lag) * (1 - Math.exp(-6 * dt));
    const spot = trail.at(s.lag);
    // Sem ninguém para seguir, ele se desfaz.
    if (!spot) s.to = Math.min(s.to, s.age);
    else if (s.age < s.to) {
      const k = Math.min(1, s.age / fly);
      const ease = k * k * (3 - 2 * k);
      const x = s.origin.x + (spot.x - s.origin.x) * ease;
      if (Math.abs(x - s.x) > 0.05) s.facing = x > s.x ? 1 : -1;
      s.x = x;
      s.up = s.origin.up + (-spot.y - s.origin.up) * ease;
    }
  }
  if (s.act === 'fall') s.up = HIGH * (1 - Math.min(1, Math.max(0, (s.age - s.from) / SPECTRE.fall.drop)));
  const strikes = s.act === 'fall' ? s.from + SPECTRE.fall.drop : s.from;
  return before < strikes && s.age >= strikes;
}

export const over = (s: Spectre) => s.age >= s.to + SPECTRE.fade;

/** Meio do corpo desenhado: o ponto que ele ataca fica nas garras. */
const bodyX = (s: Spectre) => (s.act === 'chase' ? s.x - s.facing * 46 : s.act === 'claw' ? s.x - s.facing * SPECTRE.claw.far : s.x);

export function drawOne(plot: Plot, s: Spectre, groundY: number, time: number) {
  const gone = Math.max(0, (s.age - s.to) / SPECTRE.fade);
  const near = Math.min(1, s.age / s.from);
  if (s.act === 'fall') {
    if (s.age < s.from) return;
    drawSpectre(plot, bodyX(s), groundY, s.facing, s.tense, { pose: s.up > 0 ? 'dive' : 'landed', time, near: 1, gone }, s.up);
  } else if (s.act === 'claw') {
    const since = s.age - s.from;
    // Junta-se no começo; no corte, o risco das garras.
    const form = Math.max(gone, 1 - Math.min(1, s.age / 0.16));
    drawSpectre(plot, bodyX(s), groundY, s.facing, s.tense, { pose: since >= 0 ? 'swipe' : s.tense === 'future' ? 'loom' : 'raise', time, near: since < 0 ? near * 0.8 : 1, gone: form, sweep: since >= 0 && since < 0.24 ? since / 0.24 : null });
  } else drawSpectre(plot, bodyX(s), groundY, s.facing, s.tense, { pose: 'glide', time, near: near < 1 ? near * 0.3 : 0.6, gone }, s.up);
}

/** O caminho de luz que o espectro azul ainda vai refazer, dele até o jogador. */
export function drawTrail(plot: Plot, trail: Trail, s: Spectre, groundY: number) {
  if (s.age >= s.to) return;
  const { color, light } = TENSE.past;
  let last: { x: number; y: number } | null = null;
  let i = 0;
  for (const spot of trail.since(s.lag)) {
    if (last && Math.hypot(spot.x - last.x, spot.y - last.y) < 6) continue;
    last = spot;
    const [x, y] = [Math.round(spot.x), Math.round(groundY + spot.y - 9)];
    const lit = (i++ + Math.floor(s.age * 14)) % 4 === 0;
    for (const [u, v] of [[0, 0], [1, 0], [0, -1], [1, -1]] as const) plot(x + u, y + v, lit ? light : color);
  }
}
