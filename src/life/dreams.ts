import { chance } from '../world/random';
import { GLOW, as, pack, shade, shaded, type Hide, type Ink, type Spot } from './ink';
import { BONE_HIDE } from './odds';
import { Flesh, NIGHT, type OddColor } from './flesh';
import type { Puppet } from './puppet';
import { Chain, Foot, at, below, clamp, ease, ground, knee, lerp, mid, node, pull, span, turned, way, wrap, zone, type Node, type Zone } from './rig';

/**
 * Os que mandam nas regiões: figuras de sonho, cada uma de um feitio. Têm em comum um tronco, uma cabeça e duas mãos
 * que armam o golpe; o resto é de cada um.
 */
export type DreamKind = 'coral' | 'mato' | 'cebola' | 'fardo' | 'colosso' | 'caveira' | 'semrosto' | 'fenix' | 'espiral';
interface Frame { high: number; reach: number; head: number; shoulder: number; legs: number; hip: number; floats: boolean }
const FRAMES: Record<DreamKind, Frame> = {
  coral: { high: 44, reach: 27, head: 19, shoulder: 6, legs: 0, hip: 0, floats: true },
  mato: { high: 31, reach: 34, head: 0, shoulder: 13, legs: 3, hip: 9, floats: false },
  cebola: { high: 46, reach: 44, head: 20, shoulder: 11, legs: 2, hip: 6, floats: false },
  fardo: { high: 22, reach: 24, head: -4, shoulder: 9, legs: 6, hip: 10, floats: false },
  colosso: { high: 44, reach: 38, head: 19, shoulder: 21, legs: 2, hip: 9, floats: false },
  caveira: { high: 46, reach: 31, head: 20, shoulder: 8, legs: 2, hip: 5, floats: false },
  semrosto: { high: 42, reach: 26, head: 22, shoulder: 12, legs: 2, hip: 6, floats: false },
  fenix: { high: 0, reach: 30, head: 0, shoulder: 5, legs: 0, hip: 0, floats: true },
  espiral: { high: 40, reach: 40, head: 17, shoulder: 9, legs: 0, hip: 0, floats: true },
};

const { abs, cos, max, min, sin, PI, round, hypot } = Math;
const WHITE = as(pack('#ffffff'), GLOW);

export class Dream extends Flesh {
  private c = node();
  private h = node();
  private hands: [Node, Node] = [node(), node()];
  private feet: Foot[];
  private cloth: Chain[] = [];
  private spin = 0;
  private heat = 0;
  readonly frame: Frame;
  /** Para onde aponta a espada de quem tem uma. */
  blade = { x: 0, y: 0, a: 0 };
  /** O quanto está curvado e, com isso, o tronco tombado para a frente, em radianos. */
  private bow = 0;
  private get tilt() { return this.bow * 0.98 * this.turn; }
  /** Um ponto do tronco, que tomba com ele: `u` para os lados, `v` para baixo. */
  private torso(u: number, v: number, s: number): Spot { const q = turned(u * s, v * s, this.tilt); return at(this.c.x + q.x, this.c.y + q.y); }
  /** Os pedaços que giram em volta e que ele atira. */
  shards = 4;

  constructor(readonly kind: DreamKind, color: OddColor) {
    super(color);
    this.frame = FRAMES[kind];
    this.feet = Array.from({ length: this.frame.legs }, () => new Foot());
    const strips = kind === 'coral' ? 9 : kind === 'caveira' ? 8 : kind === 'semrosto' ? 7 : kind === 'fenix' ? 7 : 0;
    const long = kind === 'coral' ? 7.4 : kind === 'fenix' ? 8 : 6.4;
    for (let i = 0; i < strips; i++) this.cloth.push(new Chain(Array.from({ length: 6 }, () => long * (0.85 + chance(i, 1, 9) * 0.3))));
  }
  settle(p: Puppet) {
    const s = p.size;
    const y = p.y - this.frame.high * s;
    Object.assign(this.c, node(p.x, y));
    Object.assign(this.h, node(p.x, y - this.frame.head * s));
    this.hands.forEach((n, i) => Object.assign(n, node(p.x + (i ? -10 : 10) * s, y)));
    this.feet.forEach((f, i) => { const h = this.home(p, i); f.set(h.x, h.y); });
    for (const t of this.cloth) t.nodes.length = 0;
    this.turn = p.facing;
    this.ready = true;
  }
  private home(p: Puppet, i: number): Spot {
    const { legs, hip } = this.frame;
    const s = p.size;
    const u = legs > 1 ? (i / (legs - 1) - 0.5) * 2 : 0;
    // Curvado, os pés se abrem: um atrás, um à frente.
    const x = p.x - this.bow * this.turn * 5 * s + u * (1 + this.bow * 1.1) * hip * (legs > 3 ? 2.1 : 1.25) * s * (legs === 2 ? this.turn : 1) + clamp(p.vx * 0.2, -hip * 1.6 * s, hip * 1.6 * s);
    return at(x, ground(p.land, x, p.y, 24, 34));
  }
  update(dt: number, p: Puppet) {
    const { frame, kind } = this;
    const s = p.size;
    if (!this.ready || abs(this.c.x - p.x) > 160) this.settle(p);
    this.tick(dt, p, this.h, 26);
    const { strike } = p;
    const w = this.warn(p);
    const act = this.act(p);
    const f = p.facing;
    this.bow = p.dead ? this.bow * (1 - ease(8, dt)) : p.bow;
    const { bow } = this;
    const slam = strike && (strike.kind === 'slam' || strike.kind === 'stomp');
    this.heat += (max(this.flare, w, act * 1.2) - this.heat) * ease(7, dt);
    this.spin += (0.7 + this.heat * 3.4) * dt * (p.dead ? 0 : 1);
    const drop = p.dead ? frame.high * 0.86 : p.crouch * 7 + p.lie * frame.high * 0.5 + (slam && act ? 11 : 0) - (slam ? w * 6 : 0) - (kind === 'fenix' ? sin(p.time * 5) * 2.5 : frame.floats ? sin(p.time * 1.5 + p.seed) * 2.4 : 0) + bow * 21.5 * (1 - min(1, p.crouch) * 0.3);
    const push = (act * (slam ? 6 : 10) - w * 6) * s;
    // Curvado, cada passo custa: o corpo avança aos trancos e treme com o peso.
    const heave = bow > 0.3 ? sin(p.time * 34) * 0.35 * bow * min(1, abs(p.vx) / 12) : 0;
    pull(this.c, p.x + f * (push + bow * 3 * s) + this.quake(p) + heave, p.y - (frame.high - drop) * s + abs(sin(this.stride)) * (frame.legs ? 1.6 : 0) * s, kind === 'fenix' ? 16 : 8.5, dt, 0.8);
    const nod = p.look ? clamp(p.look.x - this.c.x, -8, 8) * 0.4 : 0;
    pull(this.h, this.c.x + (f * (2 + act * 7 - w * 4 + bow * 21) + nod * (1 - bow * 0.7)) * s, this.c.y - (frame.head - (p.dead ? 10 : 0)) * s * (1 - bow * 0.82) + sin(p.time * 1.3 + 1) * s, 11, dt, 0.65);
    this.feet.forEach((g, i) => {
      if (p.mode !== 'ground') { g.hang(dt, at(this.c.x + (i - (frame.legs - 1) / 2) * 5 * s, this.c.y + frame.high * 0.9 * s), 8); return; }
      g.step(dt, this.home(p, i), (7 + abs(p.vx) * 0.1) * s, this.feet[(i + 1) % this.feet.length]!.swing >= 1 && !p.dead, frame.legs > 3 ? 0.17 : 0.34, 7 * s);
      if (g.stepped) this.stepped = true;
    });
    // As mãos armam o golpe: para trás e para cima no aviso, para o alvo na hora.
    const angle = strike ? strike.angle : f > 0 ? 0.3 : PI - 0.3;
    this.hands.forEach((n, i) => {
      const near = i === 0;
      const side = near ? f : -f;
      const root = this.torso(side * frame.shoulder, -6, s);
      let a = side > 0 ? 0.95 + sin(p.time * 1.1 + i * 2) * 0.12 : PI - 0.95 - sin(p.time * 1.1 + i * 2) * 0.12;
      let l = frame.reach * 0.86;
      let rate = 9;
      if (p.raise > 0.4 && !strike) [a, l] = [side > 0 ? -0.7 : PI + 0.7, frame.reach];
      if (strike && strike.phase !== 'rest') {
        const both = slam || strike.kind === 'grab';
        if (w) { a = slam ? -PI / 2 + side * 0.35 : both || near ? angle + PI + side * 0.7 : a; l = frame.reach * (slam ? 1 : 0.8); rate = 12; }
        else if (both || near) { a = slam ? PI / 2 - side * 0.5 : strike.kind === 'swipe' ? angle + lerp(-1.1, 0.7, min(1, strike.t * 1.8)) * f : angle; l = frame.reach * (kind === 'colosso' ? 1.55 : 1.15); rate = 30; }
      }
      if (bow > 0.05 && !(strike && strike.phase !== 'rest') && !p.dead) {
        // Uma mão vai ao chão, à frente, e puxa o corpo; a outra arrasta a espada para trás.
        const plant = f > 0 ? 1.0 - sin(this.stride) * 0.22 : PI - 1.0 + sin(this.stride) * 0.22;
        const drag = f > 0 ? PI - 0.95 : 0.95;
        a = a + wrap((near ? drag : plant) - a) * bow;
        l = lerp(l, frame.reach * (near ? 0.5 : 1.02), bow);
      }
      if (p.dead) [a, l, rate] = [PI / 2 + side * 0.6, frame.reach * 0.7, 6];
      const to = at(root.x + cos(a) * l * s, root.y + sin(a) * l * s);
      const low = p.mode === 'ground' ? ground(p.land, to.x, p.y, 40, 30) - 2 * s : Infinity;
      pull(n, to.x, min(to.y, low), rate, dt, 0.72);
    });
    this.cloth.forEach((t, i) => {
      const n = this.cloth.length;
      const u = n > 1 ? (i / (n - 1) - 0.5) * 2 : 0;
      const root = kind === 'fenix' ? at(this.c.x - f * 4 * s, this.c.y + (6 + u * 3) * s) : this.torso(u * frame.shoulder * 0.95 - (kind === 'semrosto' ? f * 5 : 0), -(kind === 'coral' ? 2 : 6), s);
      t.update(dt, root, (k) => PI / 2 - u * (kind === 'coral' ? 0.34 : 0.14) * (1 + this.heat * 0.8) + sin(p.time * 1.6 - k * 0.6 + i * 1.3) * (0.12 + this.heat * 0.12) + clamp(p.vx * 0.012, -0.9, 0.9) + (kind === 'fenix' ? f * 0.7 : 0), 210, 80, 60, 4.2, (x, y) => below(p.land, x, y) - 1 - this.bow * 4 * s);
    });
    this.blade.x = this.hands[0].x;
    this.blade.y = this.hands[0].y;
    const point = strike && strike.phase !== 'rest' ? (w ? angle + PI - f * 0.9 : strike.kind === 'swipe' ? angle + lerp(-1.3, 0.9, min(1, strike.t * 1.8)) * f : angle) : f > 0 ? 0.9 : PI - 0.9;
    // Curvado, a espada vai deitada no chão, atrás: o ângulo é o que a ponta alcança sem entrar nele.
    const room = (ground(p.land, this.blade.x - f * 30 * s, p.y, 24, 20) - 1.5 - this.blade.y) / (47 * s);
    const lay = Math.asin(clamp(room, -0.5, 1));
    const rest = bow > 0.05 && !(strike && strike.phase !== 'rest') && !p.dead ? point + wrap((f > 0 ? PI - lay : lay) - point) * min(1, bow * 1.6) : point;
    this.blade.a += wrap(rest - this.blade.a) * ease(act ? 34 : 9, dt);
    this.eye = kind === 'mato' ? this.c : this.h;
    this.mouth = this.hands[0];
    this.hand = this.hands[0];
    if (p.dead) return;
    const lit = this.color.hide.glow;
    const beat = 0.5 + sin(p.time * 3) * 0.08 + this.heat * 0.25;
    if (kind === 'caveira') for (const n of this.hands) this.lights.push({ x: n.x, y: n.y - 4 * s, r: 50 * s, power: beat, color: lit });
    else if (kind === 'fenix') { this.lights.push({ x: this.c.x, y: this.c.y, r: 105 * s, power: 0.8, color: lit }); }
    else this.lights.push({ x: this.c.x, y: this.c.y, r: (kind === 'colosso' ? 60 : 46) * s, power: beat * 0.8, color: lit });
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    const { kind, frame } = this;
    const list: Zone[] = [];
    if (kind === 'mato') list.push(zone('head', this.c, 7 * s));
    else if (kind === 'colosso') list.push(zone('head', at(this.c.x, this.c.y - 2 * s), 5.5 * s));
    else if (kind === 'fardo') list.push(zone('head', this.c, 8 * s, 6 * s), zone('shell', at(this.c.x, this.c.y - 27 * s), 15 * s, 18 * s));
    else list.push(zone('head', this.h, 7.4 * s, 8 * s));
    if (kind !== 'fardo') list.push(zone('body', at(this.c.x, this.c.y + (kind === 'mato' ? 0 : 3) * s), (kind === 'cebola' || kind === 'colosso' || kind === 'mato' ? 15 : 8) * s, (kind === 'mato' ? 14 : 15) * s));
    for (const n of this.hands) list.push(zone('arm', n, (kind === 'colosso' ? 8 : 4) * s));
    if (frame.legs) for (const q of this.feet) list.push(span('leg', at(lerp(this.c.x, q.x, 0.6), lerp(this.c.y, q.y, 0.45)), q, 2 * s));
    if (kind === 'fenix') for (const side of [-1, 1]) list.push(zone('wing', at(this.c.x + side * 26 * s, this.c.y - 8 * s), 15 * s, 9 * s));
    return list;
  }

  // ------------------------------------------------------------------ peças

  private arm(ink: Ink, p: Puppet, i: number, ra: number, rb: number, use: Hide, ta = 0.1, tb = 0.8, tubes = false) {
    const s = p.size;
    const { frame } = this;
    const n = this.hands[i]!;
    const side = (i === 0 ? 1 : -1) * this.f;
    const root = this.torso(side * frame.shoulder * 0.8, -7, s);
    const l = frame.reach * 0.62 * s;
    const j = knee(root, n, l, l, side);
    if (tubes) this.tube(ink, root, at(j.x * 1.5 - (root.x + n.x) * 0.25, j.y * 1.5 - (root.y + n.y) * 0.25), n, ra * s, rb * s, use, ta, tb, 9, i * 40);
    else { ink.flow(root, j, ra * s, lerp(ra, rb, 0.5) * s, use, ta, lerp(ta, tb, 0.5), 0, i * 30); ink.flow(j, n, lerp(ra, rb, 0.5) * s, rb * s, use, lerp(ta, tb, 0.5), tb, 0, i * 30 + 20); }
    return Math.atan2(n.y - j.y, n.x - j.x);
  }
  private fingers(ink: Ink, p: Puppet, i: number, a: number, long: number, use: Hide, count = 4, wide = 1.6) {
    const n = this.hands[i]!;
    const s = p.size;
    const open = p.strike && p.strike.phase === 'warn' ? 0.42 : 0.24 + sin(p.time * 1.7 + i) * 0.05;
    for (let k = 0; k < count; k++) { const g = a + (k - (count - 1) / 2) * open; ink.blade(n, at(n.x + cos(g) * long * s, n.y + sin(g) * long * s), wide * s, use, 0.7, 1, 0.3); }
  }
  private strips(ink: Ink, p: Puppet, wide: number, t0: number, t1: number) {
    const s = p.size;
    this.cloth.forEach((t, i) => {
      if (!t.nodes.length) return;
      const use = i % 2 ? this.far : this.color.hide;
      const u = this.cloth.length > 1 ? (i / (this.cloth.length - 1) - 0.5) * 2 : 0;
      let prev: Spot = this.torso(u * this.frame.shoulder * 0.95, -5, s);
      const n = t.nodes.length;
      t.nodes.forEach((q, k) => { const r = (v: number) => wide * (0.6 + 0.7 * sin(min(1, v * 1.15) * PI * 0.8)) * s; ink.flow(prev, q, r(k / n), k === n - 1 ? 0.6 : r((k + 1) / n), use, lerp(t0, t1, k / n), lerp(t0, t1, (k + 1) / n), 0, k * 7); prev = q; });
    });
  }

  draw(ink: Ink, p: Puppet) {
    this[this.kind](ink, p);
    this.story(ink, p, (u, v) => at(this.c.x + u * this.frame.shoulder * 0.9 * p.size, this.c.y + v * 11 * p.size));
  }

  private coral(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c, h } = this;
    // Meias-luas de coral em volta, umas na frente e outras atrás.
    const moons = (front: boolean) => {
      for (let i = 0; i < this.shards; i++) {
        const a = this.spin * 0.8 + (i / 4) * 2 * PI;
        if (sin(a) > 0 !== front) continue;
        const r = (25 + this.heat * 8) * s;
        const q = at(c.x + cos(a) * r, c.y - 6 * s + sin(a) * r * 0.42);
        const g = this.spin * 1.7 + i;
        for (let k = 0; k <= 9; k++) { const e = g + (k / 9 - 0.5) * 3; ink.drop(at(q.x + cos(e) * 7 * s, q.y + sin(e) * 7 * s), (0.6 + 1.7 * sin((k / 9) * PI)) * s, horn, front ? 0.9 - (k % 3) * 0.1 : 0.5); }
        for (const k of [2, 5, 7]) { const e = g + (k / 9 - 0.5) * 3; ink.blade(at(q.x + cos(e) * 8 * s, q.y + sin(e) * 8 * s), at(q.x + cos(e) * 11.5 * s, q.y + sin(e) * 11.5 * s), 1.6 * s, horn, 0.8, 1); }
      }
    };
    moons(false);
    this.strips(ink, p, 3.6, 0.15, 1);
    this.arm(ink, p, 1, 1.6, 1.2, this.far);
    ink.flow(at(c.x, c.y - 7 * s), at(c.x, c.y + 8 * s), 4.6 * s * p.heft, 2.6 * s, hide, 0, 0.2);
    ink.flow(at(c.x, c.y + 8 * s), at(c.x - p.vx * 0.05, c.y + 25 * s), 4.8 * s, 1 * s, hide, 0.2, 0.9);
    for (const d of [-1, 1]) for (let k = 0; k < 3; k++) ink.blade(at(c.x + d * 4 * s, c.y - 7 * s), at(c.x + d * (11 + k * 3 + this.heat * 3) * s, c.y - (13 - k * 5) * s), 2.6 * s, horn, 0.4, 1);
    this.tube(ink, at(c.x, c.y - 7 * s), at(c.x + this.f * -2 * s, c.y - 12 * s), at(h.x, h.y + 4 * s), 2.2 * s, 1.7 * s, hide, 0, 0, 4);
    for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.36; const l = (13 + (3 - abs(i - 3)) * 3 + this.heat * 3) * s; ink.blade(at(h.x + cos(a) * 3 * s, h.y - 2 * s + sin(a) * 3 * s), at(h.x + cos(a) * l, h.y + sin(a) * l), 2.4 * s, horn, 0.4, 1, 0.2); if (i % 2) ink.blade(at(h.x + cos(a) * l * 0.6, h.y + sin(a) * l * 0.6), at(h.x + cos(a + 0.4) * l * 0.95, h.y + sin(a + 0.4) * l * 0.95), 1.5 * s, horn, 0.7, 1); }
    ink.flow(at(h.x, h.y - 2 * s), at(h.x + this.f * s, h.y + 4 * s), 4.6 * s, 2.6 * s, hide, 0, 0);
    for (const d of [-1, 1]) this.peer(ink, p, at(h.x + this.f * 1.2 * s + d * 1.9 * s - 0.5, h.y), 1.4 * s);
    if (this.gape > 0.2) ink.drop(at(h.x + this.f * 1.4 * s, h.y + 4.4 * s), 1.3 * s, this.farHorn, 0);
    const a = this.arm(ink, p, 0, 1.7, 1.2, hide, 0, 0.7);
    this.fingers(ink, p, 0, a, 8, horn, 4, 1.4);
    this.fingers(ink, p, 1, PI / 2, 7, this.farHorn, 4, 1.4);
    moons(true);
  }

  private mato(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c } = this;
    for (const [i, use] of [[1, this.far], [0, hide], [2, hide]] as const) { const q = this.feet[i]!; const r = at(c.x + (i - 1) * 6 * s, c.y + 9 * s); this.tube(ink, r, at(lerp(r.x, q.x, 0.4) + (i - 1) * 9 * s, lerp(r.y, q.y, 0.4)), q, 5 * s, 2 * s, use, 0, 0.2, 5, i * 20); for (const d of [-7, -2, 4, 8]) ink.blade(at(q.x, q.y - 2 * s), at(q.x + d * s, q.y + s * 0.5), 2 * s, use, 0.2, 0.4); }
    this.arm(ink, p, 1, 3, 1.6, this.far, 0, 0.6, true);
    this.fingers(ink, p, 1, PI / 2, 12, this.farHorn, 3, 5);
    // Cabelo de capim em chama.
    for (let i = 0; i < 17; i++) { const u = (i / 16 - 0.5) * 2; const a = -PI / 2 + u * 1.15; const l = (24 + (1 - abs(u)) * 17 + sin(p.time * (3 + this.heat * 4) + i * 1.9) * 3 + this.heat * 8) * s; const r = at(c.x + cos(a) * 11 * s, c.y + sin(a) * 11 * s); const e = at(c.x + cos(a) * l + sin(p.time * 2.2 + i * 0.6) * 3 * s - p.vx * 0.1, c.y + sin(a) * l); ink.blade(r, e, 5 * s, horn, 0.2, 1, 0.25); if (i % 2) ink.line(mid(r, e, 0.35), mid(r, e, 0.8), horn.glow); }
    ink.flow(at(c.x, c.y - 3 * s), at(c.x, c.y + 7 * s), 13 * s * p.heft, 11 * s * p.heft, hide, 0.05, 0);
    for (let i = 0; i < 9; i++) { const a = i * 0.7; const q = at(c.x + cos(a) * 11.4 * s, c.y + 1 * s + sin(a) * 10 * s); ink.blade(q, at(q.x + cos(a) * 6 * s, q.y + sin(a) * 4 * s + 3 * s), 4 * s, hide, 0.3, 0.8, 0.5); }
    const [ew, eh] = [8.4 * s, (this.shut(p) ? 0.5 : 6.6 - (p.raise > 0.4 ? 2 : 0)) * s];
    for (let y = -eh; y <= eh; y++) for (let x = -ew; x <= ew; x++) if ((x / ew) ** 2 + (y / eh) ** 2 <= 1) { const d = hypot(x - cos(this.aim) * 3.6 * s, y - sin(this.aim) * 2.4 * s); ink.dot(c.x + x, c.y - s + y, d < 1.8 * s ? NIGHT : d < 4 * s ? this.lit(p) : pack('#f6f0dc')); }
    this.arm(ink, p, 0, 3.2, 1.7, hide, 0, 0.6, true);
    this.fingers(ink, p, 0, Math.atan2(this.hands[0].y - c.y, this.hands[0].x - c.x), 14, horn, 3, 6);
  }

  private cebola(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c, h } = this;
    const f = this.f;
    this.arm(ink, p, 1, 1.8, 1.3, this.farHorn, 0, 0.4);
    this.fingers(ink, p, 1, PI / 2, 11, this.farHorn, 4, 1.8);
    this.feet.forEach((q, i) => { const r = at(c.x + (i ? -4 : 4) * f * s, c.y + 16 * s); const l = 17 * s; const j = knee(r, q, l, l, -f); ink.flow(r, j, 2 * s, 1.7 * s, i ? this.farHorn : horn, 0, 0.1); ink.flow(j, q, 1.7 * s, 1.4 * s, i ? this.farHorn : horn, 0.1, 0.2); ink.blade(at(q.x - f * 2 * s, q.y - s), at(q.x + f * 8 * s, q.y - 0.5), 3 * s, i ? this.farHorn : horn, 0.2, 0.5); });
    // Poncho em faixas, com franja que balança.
    const n = 13;
    const hem = Array.from({ length: n }, (_, i) => { const u = (i / (n - 1) - 0.5) * 2; return at(c.x + u * (17 + this.heat * 3) * s * p.heft - p.vx * 0.06, c.y + (19 - abs(u) * 5 + sin(p.time * 1.4 + i * 0.8) * 1.2) * s); });
    hem.forEach((q, i) => ink.blade(q, at(q.x + sin(p.time * 1.9 + i) * 2 * s, q.y + 7 * s), 2 * s, horn, 0.5, 1));
    ink.poly([at(c.x - 4 * s, c.y - 13 * s), ...hem, at(c.x + 4 * s, c.y - 13 * s)], (x, y) => { const v = (y - c.y + 13 * s) / (32 * s); const band = Math.floor(v * 9 + abs(x - c.x) / (30 * s)); return band % 3 === 1 ? shade(horn, 0.75 + 0.25 * sin(x * 1.1), 0.6 - v * 0.2) : shade(hide, 0.25 + v * 0.5, 0.7 - v * 0.5 - (x - c.x) * f * 0.006); });
    // Cabeça de cebola: camadas e um broto comprido.
    const o = 1 + this.gape * 0.14;
    for (let i = 0; i < 4; i++) { const a = -PI / 2 + (i - 1.5) * 0.3 + sin(p.time * 1.2 + i) * 0.1; this.tube(ink, at(h.x, h.y - 9 * s), at(h.x + cos(a) * 8 * s, h.y - 19 * s), at(h.x + cos(a) * 19 * s - p.vx * 0.05, h.y - (24 - abs(i - 1.5) * 4) * s), 1.8 * s, 0.7 * s, horn, 0.4, 1, 5); }
    ink.flow(at(h.x, h.y - 5 * s), at(h.x, h.y + 3 * s), 6 * s, 10.5 * s * o, BONE_HIDE, 0.7, 0.85);
    ink.flow(at(h.x, h.y - 10 * s), at(h.x, h.y - 5 * s), 1.6 * s, 6 * s, BONE_HIDE, 0.5, 0.7);
    for (const u of [-0.72, -0.4, 0.4, 0.72]) for (let k = -8; k < 12; k++) { const v = k / 12; const w = sin((v + 0.72) * 1.7) * 10 * s * u; ink.mark(h.x + w, h.y + k * s, shade(hide, 0.6, 0.35)); }
    const m = at(h.x + f * 3 * s, h.y + 3 * s);
    const r = (2.6 + this.gape * 4.4) * s;
    ink.drop(m, r + s, hide, 0.9);
    ink.drop(m, r, this.far, 0, -0.5);
    for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * PI + p.time * this.heat; ink.line(at(m.x + cos(a) * r, m.y + sin(a) * r), at(m.x + cos(a) * r * 0.45, m.y + sin(a) * r * 0.45), pack('#fff4dc')); }
    for (const d of [-3, 5.4]) { const q = at(h.x + f * d * s, h.y - 3.4 * s); this.peer(ink, p, q, 1.6 * s); if (p.raise > 0.3 || p.life < 0.5) { const t = (p.time * 0.9 + d) % 1; ink.drop(at(q.x, q.y + 3 * s + t * 12 * s), 1.3 * s, hide, 1, 0.4); } }
    this.arm(ink, p, 0, 1.9, 1.4, horn, 0, 0.5);
    this.fingers(ink, p, 0, Math.atan2(this.hands[0].y - c.y, this.hands[0].x - c.x), 12, horn, 4, 1.9);
  }

  private fardo(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c } = this;
    const leg = (i: number, use: Hide) => { const q = this.feet[i]!; const r = at(c.x + (i - 2.5) * 3 * s, c.y + 2 * s); const l = 18 * s; const j = knee(r, q, l, l * 1.05, i < 3 ? -1 : 1); ink.flow(r, j, 2.4 * s, 1.8 * s, use, 0.1, 0.4, 0, i * 9); ink.flow(j, q, 1.8 * s, 0.7 * s, use, 0.4, 0.95, 0, i * 9 + 20); };
    for (const i of [1, 4]) leg(i, this.far);
    // O octaedro: oito faces que mudam de luz enquanto gira.
    const drop = p.strike?.kind === 'slam' ? (p.strike.phase === 'act' ? min(1, p.strike.t * 3) * 14 : -this.warn(p) * 12) : 0;
    const o = at(c.x + sin(p.time * 0.8) * s, c.y - (27 - drop) * s + sin(p.time * 1.4) * 1.4 * s);
    const [w, hgt] = [16 * s * p.heft, 21 * s];
    const top = at(o.x, o.y - hgt);
    const low = at(o.x, o.y + hgt);
    const ring = Array.from({ length: 4 }, (_, i) => { const a = this.spin * 0.7 + (i * PI) / 2; return { q: at(o.x + cos(a) * w, o.y + sin(a) * w * 0.3), z: sin(a) }; });
    for (let i = 0; i < 4; i++) {
      const [a, b] = [ring[i]!, ring[(i + 1) % 4]!];
      if (a.z + b.z < -0.05) continue;
      const g = this.spin * 0.7 + (i * PI) / 2 + PI / 4;
      const face = 0.5 + cos(g) * 0.4;
      const crack = (x: number, y: number) => abs(((x * 0.7 + y * 0.9 + sin(y * 0.3) * 3 + 400) % 13) - 6) < 0.5 + this.heat * 0.5;
      ink.poly([top, a.q, b.q], (x, y) => (crack(x, y) ? hide.glow : shade(horn, 0.45 + face * 0.45, 0.35 + face * 0.6)));
      ink.poly([low, a.q, b.q], (x, y) => (crack(x, y) ? hide.glow : shade(horn, 0.1 + face * 0.4, face * 0.6)));
      ink.line(a.q, b.q, shade(horn, 1, 0.9));
      ink.line(top, a.q, shade(horn, 1, 0.9));
    }
    ink.flow(at(c.x - 6 * s, c.y), at(c.x + 6 * s, c.y), 6 * s * p.heft, 6 * s * p.heft, hide, 0, 0.1);
    for (const i of [0, 2, 3, 5]) leg(i, hide);
    this.arm(ink, p, 1, 1.8, 1.4, this.far, 0.1, 0.9);
    this.arm(ink, p, 0, 1.9, 1.5, hide, 0.1, 0.9);
    // Mãos que seguram o peso por baixo quando não estão batendo.
    this.fingers(ink, p, 0, Math.atan2(this.hands[0].y - c.y, this.hands[0].x - c.x), 7, hide, 3, 2);
    this.fingers(ink, p, 1, Math.atan2(this.hands[1].y - c.y, this.hands[1].x - c.x), 7, this.far, 3, 2);
    for (const [u, v, r] of [[-7, -1, 1.4], [-3.6, 1.6, 1.8], [0, -1.6, 2.6], [4, 1.4, 1.8], [7.4, -1, 1.4], [2, 3.4, 1]] as const) this.peer(ink, p, at(c.x + u * s - 1, c.y + v * s - 1), r * s);
  }

  private colosso(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c, h } = this;
    const f = this.f;
    this.feet.forEach((q, i) => { if (i === 0) return; this.block(ink, at(lerp(c.x, q.x, 0.5) - f * 5 * s, c.y + 21 * s), at(q.x, q.y - 5 * s), 6.4 * s, this.far); });
    const fist = (i: number, use: Hide) => {
      const n = this.hands[i]!;
      const a = Math.atan2(n.y - c.y, n.x - c.x);
      const q = way(a, 11 * s);
      this.block(ink, at(n.x - q.x, n.y - q.y), n, 6.6 * s, use);
      ink.drop(at(n.x + cos(a) * 3 * s, n.y + sin(a) * 3 * s), 8 * s, use, 0.12);
      for (let k = 0; k < 4; k++) { const g = a + (k - 1.5) * (p.strike?.phase === 'warn' ? 0.5 : 0.36); const e = at(n.x + cos(g) * 13 * s, n.y + sin(g) * 13 * s); ink.flow(at(n.x + cos(g) * 7 * s, n.y + sin(g) * 7 * s), e, 2.7 * s, 2.2 * s, use, 0.2, 0.5); }
      for (let k = 0; k < 8; k++) { const t = ((p.time * 0.8 + k / 8) % 1); const e = at(lerp(c.x + (i ? -1 : 1) * f * 15 * s, n.x - q.x, t), lerp(c.y - 8 * s, n.y - q.y, t) + sin(t * 9 + k) * 2); if (!p.dead) ink.dot(e.x, e.y, hide.glow); }
      ink.mark(n.x, n.y, hide.glow);
      for (let k = -3; k <= 3; k++) ink.mark(n.x - q.x * 0.5 - sin(a) * k * s, n.y - q.y * 0.5 + cos(a) * k * s, hide.glow);
    };
    fist(1, this.far);
    // Tronco em cunha, com o núcleo aberto no peito.
    ink.poly([at(c.x - 19 * s, c.y - 16 * s), at(c.x - 11 * s, c.y - 20 * s), at(c.x + 11 * s, c.y - 20 * s), at(c.x + 19 * s, c.y - 16 * s), at(c.x + 15 * s, c.y + 2 * s), at(c.x + 9 * s, c.y + 20 * s), at(c.x - 9 * s, c.y + 20 * s), at(c.x - 15 * s, c.y + 2 * s)], (x, y) => { const v = (y - c.y) / (20 * s); const seam = abs(((x - c.x) * 0.5 + (y - c.y) * 0.35 + 60) % 11 - 5) < 0.6; return seam ? shade(hide, 0, 0) : shade(hide, 0.08 + chance(Math.floor(x / 4), Math.floor(y / 5), p.seed) * 0.14, clamp(0.6 - v * 0.4 - ((x - c.x) * f) / (60 * s), 0, 1)); });
    this.block(ink, at(this.feet[0]!.x * 0.5 + c.x * 0.5 + f * 3 * s, c.y + 21 * s), at(this.feet[0]!.x, this.feet[0]!.y - 5 * s), 7 * s, hide);
    const r = (6 + this.heat * 1.6 + sin(p.time * 3) * 0.5) * s;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = hypot(x, y); if (d <= r) ink.dot(c.x + x, c.y - 2 * s + y, d > r - 1.3 * s ? NIGHT : p.dead ? shade(hide, 0.3, 0.2) : d < r * 0.4 ? WHITE : hide.glow); }
    for (const [a, l] of [[0.5, 13], [2.6, 14], [-0.7, 15], [-2.4, 12]] as const) for (let k = r; k < l * s; k++) ink.mark(c.x + cos(a + sin(k * 0.4) * 0.12) * k, c.y - 2 * s + sin(a) * k, p.dead ? NIGHT : hide.glow);
    this.block(ink, at(h.x, h.y + 4 * s), at(h.x, h.y - 3 * s), 6 * s, hide);
    for (const d of [-1, 1]) ink.blade(at(h.x + d * 5 * s, h.y - 4 * s), at(h.x + d * 11 * s, h.y - (13 + this.heat * 3) * s), 4 * s, horn, 0.3, 0.9, 0.2);
    this.peer(ink, p, at(h.x - s + f * 1.4 * s, h.y - s), 2.6 * s);
    fist(0, hide);
  }
  /** Bloco de pedra viva entre dois pontos. */
  private block(ink: Ink, a: Spot, b: Spot, r: number, use: Hide) {
    const g = Math.atan2(b.y - a.y, b.x - a.x);
    const [n, d] = [way(g + PI / 2, r), way(g, r * 0.5)];
    ink.poly([at(a.x + n.x * 0.8 - d.x, a.y + n.y * 0.8 - d.y), at(a.x - n.x * 0.8 - d.x, a.y - n.y * 0.8 - d.y), at(b.x - n.x, b.y - n.y), at(b.x - n.x * 0.7 + d.x, b.y - n.y * 0.7 + d.y), at(b.x + n.x * 0.7 + d.x, b.y + n.y * 0.7 + d.y), at(b.x + n.x, b.y + n.y)], (x, y) => { const v = ((x - a.x) * n.x + (y - a.y) * n.y) / (r * r); return shade(use, 0.1 + chance(Math.floor(x / 3), Math.floor(y / 4), 7) * 0.12, clamp(0.5 - v * 0.4 * Math.sign(n.y || 1), 0, 1)); });
  }

  private caveira(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c, h } = this;
    const f = this.f;
    const bone = BONE_HIDE;
    this.feet.forEach((q, i) => { const r = at(c.x + (i ? -3 : 3) * s, c.y + 14 * s); const l = 18 * s; const j = knee(r, q, l, l, f); const use = i ? shaded(bone) : bone; ink.flow(r, j, 1.7 * s, 1.2 * s, use, 0.4, 0.6); ink.flow(j, q, 1.3 * s, 1.5 * s, use, 0.6, 0.8); for (const d of [-2, 2, 6]) ink.blade(at(q.x, q.y - s), at(q.x + f * d * s, q.y), 1.8 * s, use, 0.7, 1); });
    this.strips(ink, p, 3, 0, 0.3);
    this.arm(ink, p, 1, 1.5, 1.1, shaded(bone), 0.4, 0.8);
    ink.flow(at(c.x, c.y - 9 * s), at(c.x - f * s, c.y + 14 * s), 2 * s, 2 * s, bone, 0.3, 0.3);
    for (let i = 0; i < 5; i++) for (const d of [-1, 1]) { const y = c.y - (8 - i * 4) * s; for (let k = 0; k < 8; k++) { const t = k / 7; ink.dot(c.x + d * sin(t * PI * 0.8) * (8.4 - i * 0.7) * s * p.heft, y + t * 4 * s, shade(bone, 0.9 - t * 0.4, 0.6)); } }
    // Galhada enorme.
    const twig = (o: Spot, a: number, l: number, deep: number, use: Hide) => { const q = at(o.x + cos(a) * l, o.y + sin(a) * l); ink.flow(o, q, (2 - deep * 0.55) * s, (1.6 - deep * 0.5) * s, use, 0.3 + deep * 0.2, 0.5 + deep * 0.2); if (deep < 2) for (const d of [-0.6, 0.45]) twig(q, a + d * (cos(a) < 0 ? -1 : 1), l * 0.62, deep + 1, use); else if (this.heat > 0.3) ink.dot(q.x, q.y, hide.glow); };
    for (const d of [-1, 1]) twig(at(h.x + d * 3 * s, h.y - 5 * s), -PI / 2 + d * 0.75, 14 * s, 0, d === f ? horn : this.farHorn);
    const g = this.gape;
    ink.poly([at(h.x - f * 6 * s, h.y - 2 * s), at(h.x - f * 4 * s, h.y - 7 * s), at(h.x + f * 2 * s, h.y - 7 * s), at(h.x + f * 7 * s, h.y - 1 * s), at(h.x + f * 13 * s, h.y + 2 * s), at(h.x + f * 12.6 * s, h.y + 5 * s), at(h.x + f * 3 * s, h.y + 5 * s), at(h.x - f * 3 * s, h.y + 4 * s)], (_, y) => shade(bone, 0.75, 0.75 - (y - h.y) / (16 * s)));
    ink.poly([at(h.x - f * 2 * s, h.y + 5 * s), at(h.x + f * 11 * s, h.y + (6 + g * 7) * s), at(h.x + f * 9 * s, h.y + (8.4 + g * 7) * s), at(h.x - f * 2 * s, h.y + (8 + g * 2) * s)], (_, y) => shade(bone, 0.6, 0.5 - (y - h.y) / (40 * s)));
    this.teeth(ink, at(h.x + f * 3 * s, h.y + 5 * s), at(h.x + f * 12 * s, h.y + 5 * s), 5, 2 * s, 1);
    this.peer(ink, p, at(h.x + f * 1.4 * s - s, h.y - 2.4 * s), 2.2 * s);
    const a = this.arm(ink, p, 0, 1.6, 1.2, bone, 0.4, 0.8);
    this.fingers(ink, p, 0, a, 7, bone, 4, 1.3);
    this.fingers(ink, p, 1, PI / 2, 6, shaded(bone), 4, 1.3);
    if (!p.dead) this.hands.forEach((n, i) => this.fire(ink, p, n, (9 + this.heat * 6) * s, i));
  }
  /** Chama que lambe para cima: miolo claro, borda da cor do dono. */
  private fire(ink: Ink, p: Puppet, q: Spot, high: number, k: number) {
    const { hide } = this.color;
    for (let i = 0; i < 9; i++) { const t = (p.time * (1.6 + (i % 3) * 0.4) + i / 9 + k * 0.3) % 1; const r = (1 - t) * high * 0.34; const x = q.x + sin(p.time * 7 + i * 2.1 + t * 5) * high * 0.16 * (0.4 + t); const y = q.y - t * high * 1.5; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r) ink.dot(x + u, y + v, t < 0.45 && u * u + v * v < r * r * 0.22 ? WHITE : t < 0.6 ? hide.glow : shade(hide, 0.85, 0.5)); }
  }

  private semrosto(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c, h } = this;
    const f = this.f;
    const R = (u: number, v: number) => this.torso(u, v, s);
    this.strips(ink, p, 4.4, 0.35, 1);
    const plate = (a: Spot, b: Spot, ra: number, rb: number, use: Hide) => { ink.flow(a, b, ra * s, rb * s, use, 0.15, 0.3); ink.line(mid(a, b, 0.86), mid(a, b, 0.98), shade(use, 0, 0), 2); };
    const legs = (i: number) => { const q = this.feet[i]!; const r = R((i ? -4 : 4) * f, 14); const l = 15.4 * s; const j = knee(r, q, l, l, -f); const use = i ? this.farHorn : horn; plate(r, j, 4 * s ** 0, 3.4, use); plate(j, at(q.x, q.y - 2 * s), 3.4, 2.8, use); ink.blade(at(q.x - f * 3 * s, q.y - 2 * s), at(q.x + f * 7 * s, q.y - 0.5), 4 * s, use, 0.3, 0.6, 0.4); };
    legs(1);
    this.arm(ink, p, 1, 3.2, 2.4, this.farHorn, 0.1, 0.4);
    // Couraça vazia: pelo pescoço só se vê o escuro.
    ink.poly([R(-12, -13), R(-5, -16), R(5, -16), R(12, -13), R(10, 3), R(8, 16), R(-8, 16), R(-10, 3)], (ax, ay) => { const q = turned(ax - c.x, ay - c.y, -this.tilt); const [x, y] = [c.x + q.x, c.y + q.y]; const v = (y - c.y) / (16 * s); return abs(v - 0.3) < 0.05 ? shade(horn, 0, 0) : shade(horn, 0.2 + chance(Math.floor(x / 3), Math.floor(y / 3), p.seed) * 0.1, clamp(0.62 - v * 0.4 - ((x - c.x) * f) / (40 * s), 0, 1)); });
    ink.flow(R(-4, -15), R(4, -15), 2.6 * s, 2.6 * s, shaded(horn, 0.9), 0, 0);
    for (let i = 0; i < 6; i++) { const t = (p.time * 0.7 + i / 6) % 1; ink.drop(R(sin(p.time * 2 + i * 2) * 4, -(15 + t * 12 * (1 - this.bow * 0.5))), (1 - t) * 3.4 * s, shaded(hide, 0.7), 0.1); }
    for (const d of [-1, 1]) { ink.drop(R(d * 12, -11), 5.4 * s, d === f ? horn : this.farHorn, 0.35); for (let k = 0; k < 3; k++) ink.blade(R(d * (11 + k * 2), -14), R(d * (13 + k * 4 * (1 - this.bow * 0.7)), -(21 - k * 3) + this.bow * (5 - k * 2)), 2 * s, horn, 0.4, 1); }
    legs(0);
    // A coroa flutua onde estaria a cabeça, e olha.
    const g = sin(p.time * 0.9) * 0.08 + this.lean + this.tilt * 0.35;
    const T = (u: number, v: number) => { const q = turned(u * s, v * s, g); return at(h.x + q.x, h.y + q.y); };
    const gold = hide;
    ink.poly([T(-8, 4), T(-10, -6), T(-5, -1), T(-3.4, -9), T(0, -2), T(3.4, -9), T(5, -1), T(10, -6), T(8, 4)], (x, y) => shade(gold, 0.75 + (((x + y) % 5) === 0 ? 0.25 : 0), 0.8 - (y - h.y + 6 * s) / (18 * s)));
    ink.line(T(-7.6, 2), T(7.6, 2), shade(gold, 0.3, 0.2), 2);
    for (const u of [-4, 4]) this.peer(ink, p, T(u - 1, 6.6), 2 * s, false);
    // Espada maior que ele.
    const b = this.blade;
    const e = way(b.a, 1);
    const L = (u: number, v: number) => at(b.x + (e.x * u - e.y * v) * s, b.y + (e.y * u + e.x * v) * s);
    ink.poly([L(4, -3), L(40, -2.4), L(47, 0), L(40, 2.4), L(4, 3)], (x, y) => ((x - b.x) * -e.y + (y - b.y) * e.x < 0 ? shade(BONE_HIDE, 0.6, 0.9) : shade(horn, 0.7, 0.5)));
    ink.line(L(6, 0), L(38, 0), this.heat > 0.3 ? hide.glow : shade(horn, 0.2, 0.3));
    ink.line(L(3, -7), L(3, 7), shade(gold, 0.8, 0.6), 3);
    ink.line(L(-7, 0), L(3, 0), shade(horn, 0, 0.2), 2);
    ink.drop(L(-8, 0), 2 * s, gold, 1);
    this.arm(ink, p, 0, 3.4, 2.6, horn, 0.1, 0.45);
    ink.drop(this.hands[0], 3.2 * s, horn, 0.5);
  }

  private fenix(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c } = this;
    const f = this.f;
    const beat = sin(p.time * (5 + this.heat * 2));
    const dead = p.dead;
    // Cauda de fitas de fogo.
    this.cloth.forEach((t, i) => { let prev: Spot = at(c.x - f * 3 * s, c.y + 6 * s); t.nodes.forEach((q, k) => { ink.flow(prev, q, (3.4 - k * 0.45) * s, (3 - k * 0.45) * s, i % 2 ? horn : hide, 0.5 + k * 0.08, 0.6 + k * 0.08); if ((k + round(p.time * 9)) % 3 === 0 && !dead) ink.dot(q.x, q.y, i % 2 ? horn.glow : hide.glow); prev = q; }); });
    // Asas: três fileiras de labaredas, cada pena com o seu tremor.
    for (const side of [-f, f]) {
      const use = side === f ? hide : this.far;
      const lift = dead ? 1.1 : -0.55 - beat * 0.62 * (1 - this.warn(p)) - this.warn(p) * 0.6 + this.act(p) * 0.7;
      const elbow = at(c.x + side * cos(lift) * 19 * s, c.y - 4 * s + sin(lift) * 19 * s);
      const tip = at(elbow.x + side * cos(lift * 0.5 - 0.1) * 19 * s, elbow.y + sin(lift * 0.5 - 0.1) * 19 * s);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const q = t < 0.5 ? mid(at(c.x, c.y - 4 * s), elbow, t * 2) : mid(elbow, tip, t * 2 - 1);
        const a = PI / 2 - side * (0.15 + t * 1.05) + beat * 0.2 * side + sin(p.time * 8 + i * 1.7 + row) * 0.08;
        const l = (24 - row * 7) * s * (0.62 + 0.5 * sin((t * 0.8 + 0.2) * PI)) * (0.92 + 0.12 * sin(p.time * 11 + i * 2.3));
        ink.blade(q, at(q.x + cos(a) * l, q.y + sin(a) * l), (5.4 - row) * s, row === 2 ? horn : use, 0.75 - row * 0.25, row === 2 ? 1 : 0.95, 0.35);
        if (!dead && row === 1) ink.line(mid(q, at(q.x + cos(a) * l, q.y + sin(a) * l), 0.2), mid(q, at(q.x + cos(a) * l, q.y + sin(a) * l), 0.7), hide.glow);
      }
      ink.flow(at(c.x, c.y - 4 * s), elbow, 3 * s, 2.4 * s, use, 0.2, 0.6);
      ink.flow(elbow, tip, 2.4 * s, 1.2 * s, use, 0.6, 1);
    }
    ink.flow(at(c.x, c.y - 5 * s), at(c.x - f * 2 * s, c.y + 7 * s), 7 * s * p.heft, 4.4 * s, hide, 0.3, 0.6);
    // A máscara, que é o rosto e o ovo.
    const g = clamp(sin(this.aim), -0.6, 0.6) * f;
    const m = at(c.x + f * 6 * s, c.y - 10 * s);
    const T = (u: number, v: number) => { const q = turned(u * s, v * s, g); return at(m.x + q.x * f, m.y + q.y); };
    for (let i = 0; i < 5; i++) { const a = -PI / 2 - 0.2 - i * 0.36; const l = (15 + this.heat * 5 - abs(i - 1.5) * 2 + sin(p.time * 6 + i) * 1.4) * s; ink.blade(T(-2, -4), T(cos(a) * l / s, sin(a) * l / s), 3 * s, horn, 0.6, 1, 0.3); }
    ink.poly([T(-6, -4), T(-3, -8), T(3, -8), T(7, -3), T(14, 3 + this.gape * 2), T(7, 4), T(1, 7), T(-5, 4)], (_, y) => shade(BONE_HIDE, 0.95, 0.95 - (y - m.y + 8 * s) / (24 * s)));
    ink.line(T(1, -8), T(4, -3), shade(horn, 0.6, 0.6));
    ink.line(T(-4, 2), T(3, 3), shade(horn, 0.6, 0.6));
    if (this.gape > 0.15) ink.poly([T(4, 4), T(12, 5 + this.gape * 4), T(3, 7)], shade(hide, 0, 0));
    this.peer(ink, p, T(1.4, -3.4), 2.6 * s);
  }

  private espiral(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c, h } = this;
    const f = this.f;
    this.arm(ink, p, 1, 2.6, 2, this.far, 0.1, 0.8, true);
    this.serpent(ink, p, 1, this.far);
    // Da cintura para baixo é um redemoinho.
    for (let i = 13; i >= 0; i--) { const t = i / 13; const y = c.y + (9 + t * 29) * s; const r = lerp(9, 2.4, t) * s * (1 + 0.15 * sin(p.time * 5 - i)); const x = c.x + sin(p.time * 3 - t * 4) * t * 5 * s - p.vx * t * 0.1; const a = p.time * 9 - i * 0.9; ink.flow(at(x - r, y), at(x + r, y), 1.5 * s, 1.5 * s, i % 2 ? this.far : hide, 0.3 + t * 0.6, 0.6 + t * 0.4); ink.dot(x + cos(a) * r, y - 0.5, hide.glow); }
    ink.flow(at(c.x, c.y - 9 * s), at(c.x, c.y + 8 * s), 9.4 * s * p.heft, 8 * s * p.heft, hide, 0, 0.15);
    // A espiral do peito gira mais depressa quando ele se zanga.
    for (let k = 0; k < 90; k++) { const t = k / 90; const a = t * 5.2 * PI + this.spin * 1.6; const r = t * 8 * s; ink.mark(c.x + cos(a) * r, c.y - 1 * s + sin(a) * r, p.dead ? shade(horn, 0.5, 0.5) : horn.glow); ink.mark(c.x + cos(a) * r + 0.6, c.y - 1 * s + sin(a) * r, shade(horn, 1, 0.8)); }
    ink.flow(at(c.x, c.y - 10 * s), at(h.x, h.y + 4 * s), 3 * s, 2.6 * s, hide, 0.1, 0.2);
    // Cabelo em torre, que se dobra na ponta como onda.
    let prev = at(h.x - f * s, h.y - 4 * s);
    for (let i = 0; i < 9; i++) { const t = i / 8; const q = at(h.x - f * (1 + t * t * 13 - sin(t * 3) * 3) * s + sin(p.time * 1.6 - t * 2) * t * 3 * s, h.y - (6 + sin(t * PI * 0.62) * 27) * s); ink.flow(prev, q, (7.4 - t * 3.6) * s, (7 - t * 3.8) * s, horn, 0.15 + t * 0.5, 0.2 + t * 0.6, 0, i * 6); if (i % 2 === 0) ink.line(at(q.x - 5 * (1 - t) * s, q.y), at(q.x + 5 * (1 - t) * s, q.y - 2 * s), shade(horn, 1, 0.9)); prev = q; }
    ink.drop(prev, 3.4 * s, horn, 1);
    ink.flow(at(h.x, h.y - 2 * s), at(h.x + f * s, h.y + 3 * s), 5.6 * s, 4.4 * s, BONE_HIDE, 0.85, 0.7);
    for (const d of [-1.8, 2.4]) this.peer(ink, p, at(h.x + f * d * s - 0.8, h.y - s), 1.7 * s);
    ink.line(at(h.x, h.y + 4 * s), at(h.x + f * 3 * s, h.y + (4 + this.gape * 2) * s), NIGHT, this.gape > 0.4 ? 2 : 1);
    this.arm(ink, p, 0, 2.8, 2.1, hide, 0.1, 0.8, true);
    this.serpent(ink, p, 0, hide);
  }
  /** A mão é uma cabeça: abre a boca na hora do bote. */
  private serpent(ink: Ink, p: Puppet, i: number, use: Hide) {
    const s = p.size;
    const n = this.hands[i]!;
    const a = p.strike && p.strike.phase !== 'rest' ? p.strike.angle : Math.atan2(n.y - this.c.y, n.x - this.c.x);
    const g = 0.15 + (i === 0 ? this.gape : this.gape * 0.5) * 0.6 + this.heat * 0.2;
    for (const d of [-1, 1]) ink.blade(n, at(n.x + cos(a + d * g) * 10 * s, n.y + sin(a + d * g) * 10 * s), 4.4 * s, use, 0.8, 1, 0.3);
    const q = at(n.x + cos(a - PI / 2) * 2 * s, n.y + sin(a - PI / 2) * 2 * s);
    ink.dot(q.x, q.y, this.lit(p));
  }
}
