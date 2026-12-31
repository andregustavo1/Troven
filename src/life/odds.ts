import { chance } from '../world/random';
import { GLOW, as, blend, pack, shade, shaded, type Hide, type Ink, type Spot } from './ink';
import { BONE, Flesh, GUM, NIGHT } from './flesh';
import type { Puppet } from './puppet';
import { Chain, Foot, at, below, cast, clamp, ease, ground, knee, lerp, mid, node, pull, span, turned, way, wrap, zone, type Node, type Zone } from './rig';

const { abs, cos, max, min, sin, PI, round, hypot } = Math;

/** Empilhado: pedras soltas em volta de uma luz. Anda rolando as de baixo e dorme como um marco de pedra. */
export class Cairn extends Flesh {
  private stones: { q: Node; r: number; a: number; flat: number }[] = [];
  private core = node();
  private roll = 0;
  private wake = 1;
  settle(p: Puppet) {
    const s = p.size;
    Object.assign(this.core, node(p.x, p.y - 14 * s));
    this.stones = Array.from({ length: 7 }, (_, i) => ({ q: node(p.x + (i - 3) * 3, p.y - 6 * s), r: [6.4, 5.6, 5.8, 4.8, 4, 3.4, 2.6][i]!, a: chance(i, 1, p.seed) * 6, flat: 0.62 + chance(i, 2, p.seed) * 0.3 }));
    this.turn = p.facing;
    this.wake = 1 - p.lie;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.core.x - p.x) > 90) this.settle(p);
    this.tick(dt, p, this.core, 9);
    this.wake += ((p.dead ? 0 : 1 - p.lie) - this.wake) * ease(p.dead ? 9 : 3, dt);
    this.roll += (p.vx / (8 * s)) * dt;
    const w = this.warn(p);
    const act = this.act(p);
    const k = this.wake;
    pull(this.core, p.x + this.quake(p) + p.facing * (act * 5 - w * 4) * s, p.y - lerp(9, 19 + this.flare * 5 - p.crouch * 6, k) * s + sin(p.time * 1.8 + p.seed) * k * s, 13, dt);
    this.stepped = abs(p.vx) > 6 && Math.floor(this.roll / 1.05) !== Math.floor((this.roll - (p.vx / (8 * s)) * dt) / 1.05);
    this.stones.forEach((st, i) => {
      // Acordadas: três rodam embaixo como esteira, as outras orbitam a luz. Dormindo: empilhadas.
      let to: Spot;
      if (i < 3) {
        const a = this.roll + (i * 2 * PI) / 3;
        to = at(this.core.x + cos(a) * 9 * s - p.vx * 0.02, p.y - (5.5 + max(0, -sin(a)) * 9) * s);
        to.y = min(to.y, (p.mode === 'ground' ? ground(p.land, to.x, p.y, 16, 20) : p.y) - st.r * 0.8 * s);
      } else {
        const a = p.time * (0.9 + this.flare * 3) + (i * 2 * PI) / 4;
        const wide = (10 + this.flare * 7 + act * 6) * s;
        to = at(this.core.x + cos(a) * wide + (w ? -p.facing * w * 7 * s : act * p.facing * 12 * s), this.core.y - 3 * s + sin(a) * wide * 0.5);
      }
      const pile = at(p.x + (chance(i, 7, p.seed) - 0.5) * 3 * s, p.y - [5, 5.4, 11.5, 16.4, 20.4, 23.6, 26][i]! * s);
      if (i === 0) pile.x -= 5 * s;
      if (i === 1) pile.x += 5 * s;
      const at0 = p.dead ? at(p.x + (i - 3) * 6.4 * s, p.y - st.r * 0.6 * s) : at(lerp(pile.x, to.x, k), lerp(pile.y, to.y, k));
      pull(st.q, at0.x, at0.y, i < 3 ? 20 : 11, dt, 0.6);
      st.a += ((i < 3 ? p.vx / (8 * s) : 0.5 * (i % 2 ? 1 : -1)) * k) * dt;
    });
    const e = this.stones[3]?.q ?? this.core;
    this.eye = mid(this.core, e, 0.2);
    this.mouth = this.core;
    if (!p.dead) this.lights.push({ x: this.core.x, y: this.core.y, r: (18 + k * 24) * s, power: 0.12 + k * 0.5 + sin(p.time * 3) * 0.05, color: this.color.hide.glow });
  }
  /** Ferido, vai perdendo pedra, e a luz fica à mostra. */
  private left(p: Puppet) {
    return p.dead ? 7 : clamp(Math.ceil(3 + p.life * 4), 3, 7);
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    // Dormindo, a luz está fechada dentro da pilha.
    return [...(this.wake > 0.4 ? [zone('head', this.core, 4.6 * s)] : []), ...this.stones.slice(0, this.left(p)).map((st) => zone('shell', st.q, st.r * 0.9 * s, st.r * 0.8 * s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const stone = (i: number) => {
      const st = this.stones[i]!;
      const r = st.r * s * (i < 3 ? 1 : p.heft);
      const n = 7;
      const rim = Array.from({ length: n }, (_, k) => { const a = st.a + (k / n) * 2 * PI; const l = r * (0.82 + chance(k, i, p.seed) * 0.34); return at(st.q.x + cos(a) * l, st.q.y + sin(a) * l * st.flat); });
      const near = clamp(1.3 - hypot(st.q.x - this.core.x, st.q.y - this.core.y) / (15 * s), 0, 1) * this.wake;
      ink.poly(rim, (x, y) => {
        const v = (y - st.q.y) / r;
        const lit = (x - this.core.x) * (st.q.x - x) + (y - this.core.y) * (st.q.y - y) > 0;
        return shade(horn, near * (lit ? 0.7 : 0.25) + chance(Math.floor(x / 2), Math.floor(y / 2), p.seed) * 0.12, clamp(0.55 - v * 0.55, 0, 1));
      });
      for (let k = 0; k < 4; k++) ink.mark(st.q.x + (k - 2) * 1.2, st.q.y - r * 0.3 + sin(k * 2 + i) * 1.4, shade(horn, 0, 0));
      if (chance(i, 9, p.seed) > 0.5) for (let k = -2; k < 3; k++) ink.mark(st.q.x + k, st.q.y - r * st.flat * 0.8, shade(hide, 0.35, 0.6));
    };
    const left = this.left(p);
    const back = [3, 4, 5, 6].filter((i) => i < left && sin(p.time * (0.9 + this.flare * 3) + (i * 2 * PI) / 4) < 0 && this.wake > 0.5);
    for (const i of back) stone(i);
    if (this.wake > 0.1 && !p.dead) {
      const r = (2 + this.wake * 2.4 + this.flare * 1.2 + sin(p.time * 5) * 0.3) * s;
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = hypot(x, y); if (d <= r) ink.dot(this.core.x + x, this.core.y + y, d < r * 0.5 ? as(pack('#ffffff'), GLOW) : hide.glow); }
      // Fios de luz que seguram as pedras.
      for (const st of this.stones) { const t = (p.time * 1.7 + st.r) % 1; const q = mid(this.core, st.q, t); if (this.wake > 0.6) ink.dot(q.x, q.y, hide.glow); }
      this.peer(ink, p, at(this.core.x - s + cos(this.aim) * 1.6 * s, this.core.y - s + sin(this.aim) * 1.4 * s), 1.6 * s, false);
    }
    for (let i = 0; i < left; i++) if (!back.includes(i)) stone(i);
    this.story(ink, p, (u, v) => { const st = this.stones[Math.floor(abs(u) * 6.9)]!; return at(st.q.x + v * st.r * 0.5, st.q.y + u * st.r * 0.4); });
  }
}

/** Arco: uma mola com uma cabeça em cada ponta. Anda virando de ponta-cabeça, e as duas nem sempre concordam. */
export class Coil extends Flesh {
  private rings: Node[] = [];
  private flip = 0;
  /** A cabeça que manda agora: 0 ou 1. */
  private lead = 0;
  private bow2 = 0;
  settle(p: Puppet) {
    this.rings = Array.from({ length: 11 }, (_, i) => node(p.x + (i - 5) * 2, p.y - 12 * p.size));
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.rings[5]!.x - p.x) > 100) this.settle(p);
    this.tick(dt, p, this.eye, 14);
    const n = this.rings.length;
    const moving = abs(p.vx) > 5 && p.mode === 'ground' && !p.dead;
    if (moving) this.flip += (abs(p.vx) / (24 * s)) * dt;
    else this.flip += (round(this.flip) - this.flip) * ease(8, dt);
    this.stepped = false;
    if (this.flip >= 1) { this.flip -= 1; this.lead = 1 - this.lead; this.stepped = true; }
    if (this.flip < 0) this.flip = 0;
    const f = p.facing;
    const w = this.warn(p);
    const act = this.act(p);
    // O pé que fica e o que passa por cima.
    const back = p.x - f * 11 * s;
    const foot = at(back + (moving ? f * 11 * s : 0), 0);
    const over = moving ? -PI + this.flip * PI : 0;
    const tip = moving ? at(foot.x + f * cos(over) * 22 * s, sin(over) * 20 * s) : at(p.x + f * 11 * s, 0);
    const a = at(foot.x, ground(p.land, foot.x, p.y, 20, 26));
    const b = at(tip.x, moving ? p.y + tip.y : ground(p.land, tip.x, p.y, 20, 26));
    this.bow2 += (((this.flare > 0.35 || act || w ? 1 : 0)) - this.bow2) * ease(9, dt);
    const air = p.mode === 'air' || p.mode === 'fly';
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const u = this.lead ? 1 - t : t;
      const high = (moving ? 26 : 25 - p.crouch * 13 - p.lie * 15) * s;
      let to = at(lerp(a.x, b.x, u), lerp(a.y, b.y, u) - sin(u * PI) * high - 3 * s);
      if (this.bow2 > 0.05 && !moving) {
        // Em pé sobre uma ponta, a outra cabeça vira bote.
        const q = p.strike ? p.strike.angle : f > 0 ? -0.5 : PI + 0.5;
        const l = (30 + act * 14 - w * 12) * s;
        const up = at(p.x - f * 6 * s + lerp(sin(u * 2.4) * -5 * f * s, cos(q) * u * l, act ? 0.95 : u * 0.7), p.y - 3 * s - lerp(u * l, -sin(q) * u * l, act ? 0.9 : u * 0.35));
        to = at(lerp(to.x, up.x, this.bow2), lerp(to.y, up.y, this.bow2));
      }
      if (air) to = at(p.x + (u - 0.5) * 24 * s * f, p.y - 10 * s + sin(p.time * 12 + u * 7) * 4 * s);
      if (p.dead) to = at(p.x + (u - 0.5) * 34 * s, p.y - 3 * s - abs(sin(u * 9)) * 2 * s);
      pull(this.rings[i]!, to.x + this.quake(p) * (1 - u), to.y, moving ? 34 : act ? 40 : 19, dt, 0.42);
    }
    const [h] = this.heads();
    this.eye = h;
    this.mouth = h;
  }
  private heads(): [Spot, Spot] {
    const { rings } = this;
    const n = rings.length;
    return this.lead ? [rings[0]!, rings[n - 1]!] : [rings[n - 1]!, rings[0]!];
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    const [a, b] = this.heads();
    return [zone('head', a, 5 * s), zone('head', b, 5 * s), ...[2, 5, 8].map((i) => zone('body', this.rings[i]!, 4 * s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { rings } = this;
    const n = rings.length;
    const loop = (i: number, k: number) => {
      const [a, b] = [rings[max(0, i - 1)]!, rings[min(n - 1, i + 1)]!];
      const g = Math.atan2(b.y - a.y, b.x - a.x);
      const q = mid(rings[i]!, rings[min(n - 1, i + 1)]!, k);
      return { q, g };
    };
    // Anéis inteiros: a metade de trás escura, a da frente acesa.
    for (const front of [false, true]) for (let i = 0; i + 1 < n; i++) for (const k of [0, 0.5]) {
      const { q, g } = loop(i, k);
      const t = abs((i + k) / (n - 1) - 0.5) * 2;
      const r = (4.8 - t * 0.7) * s * p.heft;
      let prev: Spot | null = null;
      for (let j = 0; j <= 8; j++) {
        const a = (front ? 0 : PI) + (j / 8) * PI;
        const e = turned(cos(a) * 1.5 * s, sin(a + PI / 2) * r, g);
        const d = at(q.x + e.x + (front ? 0 : 1.2 * s * cos(g)), q.y + e.y);
        if (prev) ink.line(prev, d, shade(front ? hide : this.far, t, 0.35 + 0.4 * cos(a)), s > 1.5 ? 2 : 1);
        prev = d;
      }
    }
    const [a, b] = this.heads();
    for (const [h, lead] of [[b, false], [a, true]] as const) {
      const i = h === rings[0] ? 0 : n - 1;
      const o = rings[i === 0 ? 1 : n - 2]!;
      const g = Math.atan2(h.y - o.y, h.x - o.x);
      const f = cos(g) >= 0 ? 1 : -1;
      const use = lead ? horn : shaded(horn, 0.12);
      const c = at(h.x + cos(g) * 2 * s, h.y + sin(g) * 2 * s);
      ink.drop(c, 5 * s, use, lead ? 0.75 : 0.45);
      const gape = lead ? this.gape : this.gape * 0.4 + max(0, sin(p.time * 0.8 + 2)) * 0.2;
      const m = at(c.x + cos(g) * 3 * s, c.y + sin(g) * 3 * s);
      ink.drop(at(m.x, m.y + s), (1 + gape * 2.4) * s, use, 0, -0.4);
      if (gape > 0.3) this.teeth(ink, at(m.x - 2 * s, m.y - s), at(m.x + 2 * s, m.y - s), 3, 1.6 * s, 1);
      // Uma encara, a outra desvia.
      const aim = this.aim;
      if (!lead) this.aim = this.aim + 2.2 + sin(p.time * 0.6);
      this.peer(ink, p, at(c.x - 0.6 * s, c.y - 2.2 * s), 1.7 * s);
      this.aim = aim;
      for (const d of [-0.5, 0.5]) { const r = g - f * 1.7 + d * 0.8; ink.blade(c, at(c.x + cos(r) * (8 + this.flare * 3) * s, c.y + sin(r) * (8 + this.flare * 3) * s), 2 * s, use, 0.5, 1); }
    }
    this.story(ink, p, (u, v) => { const q = rings[round((u * 0.5 + 0.5) * (n - 1))] ?? rings[0]!; return at(q.x + v * 3 * s, q.y + v * 3 * s); });
  }
}

/** Casario: um corpo mole que veste o que achou. Assustado, fecha-se e vira um objeto qualquer. */
export class Squatter extends Flesh {
  private c = node();
  private in2 = 0;
  private arms = [new Chain([3, 3, 3, 3]), new Chain([3, 3, 3, 3])];
  settle(p: Puppet) {
    Object.assign(this.c, node(p.x, p.y - 10 * p.size));
    for (const a of this.arms) a.nodes.length = 0;
    this.turn = p.facing;
    this.ready = true;
  }
  /** O que ele veste: sai do sorteio com que nasceu. */
  static house(seed: number) {
    return (['skull', 'bell', 'jar', 'helm', 'log', 'crown'] as const)[Math.floor(chance(3, 8, seed) * 6)]!;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.c.x - p.x) > 80) this.settle(p);
    this.tick(dt, p, this.c, 7);
    this.in2 += (clamp(p.dead ? 0.75 : max(p.fear * 1.3, p.lie, p.crouch * 1.1), 0, 1) - this.in2) * ease(p.fear > 0.4 ? 22 : 5, dt);
    const o = 1 - this.in2;
    const rock = abs(p.vx) > 4 ? sin(this.stride * 2) * 0.12 : 0;
    this.lean += (rock + p.facing * (this.act(p) * 0.35 - this.warn(p) * 0.3) - this.lean) * ease(14, dt);
    pull(this.c, p.x + this.quake(p) + p.facing * this.act(p) * 5 * s, p.y - (6.6 + o * 5.4 + abs(sin(this.stride * 2)) * min(1, abs(p.vx) / 20) * 1.5) * s, 20, dt);
    this.stepped = abs(p.vx) > 5 && sin(this.stride * 2) * sin(this.stride * 2 - (abs(p.vx) / (3.5 * s)) * dt) < 0;
    const f = this.f;
    this.arms.forEach((c, i) => {
      const root = at(this.c.x + f * (5 - i * 3) * s, this.c.y + 4 * s);
      const w = this.warn(p);
      const a = this.act(p);
      const lift = w ? -1.7 : a ? -0.1 : -0.35 + sin(p.time * 2.3 + i * 1.4) * 0.35;
      c.update(dt, root, (k) => (f > 0 ? lift + k * (0.35 - w * 0.1) : PI - lift - k * (0.35 - w * 0.1)) + (this.in2 > 0.5 ? f * 1.4 : 0), a ? 1400 : 420, a ? 900 : 200, 50, 6, (x, y) => below(p.land, x, y) - s);
    });
    this.eye = at(this.c.x + f * 6 * s, this.c.y - 4 * s * o);
    this.mouth = at(this.c.x + f * 8 * s, this.c.y + 3 * s);
    this.hand = this.arms[0]!.nodes[3] ?? null;
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    const list: Zone[] = [zone('shell', at(this.c.x - this.f * 2 * s, this.c.y - 3 * s), 9.4 * s, 9 * s)];
    if (this.in2 < 0.5) list.unshift(zone('head', at(this.c.x + this.f * 6 * s, this.c.y + 2 * s), 4.4 * s, 4 * s));
    return list;
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const f = this.f;
    const o = 1 - this.in2;
    const c = this.c;
    // O pé mole que escorre por baixo.
    if (o > 0.15) {
      const n = 6;
      for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * 2; const x = c.x + u * 11 * s; const y = p.mode === 'ground' ? ground(p.land, x, p.y, 14, 18) : p.y; const r = (2.4 + (1 - u * u) * 2.2 + sin(this.stride * 4 - i) * 0.6) * s * o; ink.drop(at(x, y - r * 0.7), r, hide, 0.3 + abs(u) * 0.5); }
      this.tube(ink, at(c.x, c.y + 3 * s), at(c.x + f * 7 * s, c.y + 7 * s), at(c.x + f * 7 * s * o, c.y + (2 - 3 * o) * s), 4.4 * s, 3.4 * s, hide, 0.15, 0.6, 4);
      for (const u of [0, 3]) { const q = at(c.x + f * (5 + u) * s, c.y - (3 + o * 3) * s + sin(p.time * 2 + u) * 0.6); ink.flow(at(c.x + f * (5 + u * 0.7) * s, c.y + 1 * s), q, 1.2 * s, 1 * s, hide, 0.6, 1); ink.drop(q, 1.9 * s, hide, 1); this.peer(ink, p, at(q.x - 0.5, q.y - 0.5), 1.3 * s, false); }
      this.arms.forEach((a, i) => { let prev = at(c.x + f * (5 - i * 3) * s, c.y + 4 * s); a.nodes.forEach((q, k) => { ink.flow(prev, q, (1.9 - k * 0.2) * s, (1.7 - k * 0.2) * s, i ? this.far : hide, 0.4 + k * 0.15, 0.55 + k * 0.15); prev = q; }); if (a.nodes[3]) ink.drop(a.nodes[3], (1.6 + this.act(p) * 1.4) * s, i ? this.far : hide, 1); });
    }
    const T = (u: number, v: number) => { const q = turned(u * f * s, v * s, this.lean); return at(c.x - f * 2 * s + q.x, c.y - 2 * s + q.y); };
    const P = (list: readonly (readonly [number, number])[], use: Hide, t: number, light = 0.5) => ink.poly(list.map(([u, v]) => T(u, v)), (x, y) => shade(use, t + chance(Math.floor(x / 3), Math.floor(y / 2), p.seed) * 0.12, light + (c.y - 3 * s - y) / (22 * s) - (x - c.x) * f * 0.006));
    const bone = BONE_HIDE;
    const kind = Squatter.house(p.seed);
    if (kind === 'skull') {
      P([[-9, 6], [-10, -2], [-7, -9], [0, -11], [7, -9], [10, -3], [9, 3], [5, 4], [4, 7], [-4, 7]], bone, 0.7);
      for (const [u, v, r] of [[3.4, -2, 2.8], [-3, -2, 2.4]] as const) { const q = T(u, v); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) ink.mark(q.x + x * s, q.y + y * s, NIGHT); }
      for (let i = 0; i < 5; i++) ink.line(T(-4 + i * 2, 4.4), T(-4 + i * 2, 7), NIGHT);
      if (o < 0.4) { const q = T(3.4, -2); ink.dot(q.x, q.y, this.lit(p)); }
    } else if (kind === 'bell') {
      P([[-10, 7], [-8, 2], [-6.5, -6], [-3, -11], [3, -11], [6.5, -6], [8, 2], [10, 7]], BRASS, 0.55);
      ink.line(T(-9.4, 4.6), T(9.4, 4.6), shade(BRASS, 1, 0.9), 2);
      ink.line(T(-7, -3), T(7, -3), shade(BRASS, 0.2, 0.2));
      const q = T(0, -13); ink.drop(q, 2.4 * s, BRASS, 0.9); ink.dot(q.x, q.y, NIGHT);
      if (o < 0.4) for (const u of [-1, 2]) { const e = T(u, 6); ink.dot(e.x, e.y, this.lit(p)); }
    } else if (kind === 'jar') {
      P([[-5, 7], [-10, 1], [-10, -4], [-6, -9], [-6, -12], [6, -12], [6, -9], [10, -4], [10, 1], [5, 7]], CLAY, 0.55);
      for (let u = -9; u < 9; u += 1.5) { const q = T(u, -3 + (round(u / 1.5) % 2) * 2); ink.mark(q.x, q.y, shade(CLAY, 0, 0.1)); ink.mark(q.x, q.y + 1, shade(CLAY, 0, 0.1)); }
      ink.line(T(-6, -11.4), T(6, -11.4), shade(CLAY, 1, 0.9), 2);
      for (let k = 0; k < 6; k++) { const q = T(4 + sin(k * 2) * 1.2, -8 + k * 2); ink.mark(q.x, q.y, NIGHT); }
    } else if (kind === 'helm') {
      P([[-10, 6], [-10, -2], [-7, -9], [0, -12], [7, -9], [10, -2], [10, 6], [2, 7]], IRON, 0.5);
      P([[1, -4], [10, -4], [10, -0.6], [3, -0.6]], shaded(IRON, 0.8), 0, 0);
      for (let v = 1; v < 6; v += 2) ink.line(T(4, v), T(9, v), NIGHT);
      this.tube(ink, T(-1, -11), T(-6, -19), T(-13, -11 + sin(p.time * 2)), 2.4 * s, 1.2 * s, horn, 0.5, 1, 5);
      if (o < 0.4) { const q = T(6, -2.6); ink.dot(q.x, q.y, this.lit(p)); }
    } else if (kind === 'log') {
      P([[-12, 6], [-13, -5], [-11, -9], [9, -9], [12, -5], [12, 5], [9, 7]], WOOD, 0.5);
      for (let i = 0; i < 26; i++) { const q = T(-11 + chance(i, 1, p.seed) * 21, -8 + chance(i, 2, p.seed) * 14); for (let k = 0; k < 3; k++) ink.mark(q.x + k, q.y, shade(WOOD, 0.1, 0.15)); }
      const e = T(10.4, -1); for (const r of [5, 3.4, 1.8]) for (let k = 0; k < 20; k++) { const a = (k / 20) * 2 * PI; ink.mark(e.x + cos(a) * r * 0.5 * s, e.y + sin(a) * r * s, shade(WOOD, 1, r > 4 ? 0.2 : 0.8)); }
      for (let i = 0; i < 3; i++) { const q = T(-7 + i * 5, -9); ink.line(q, at(q.x, q.y - 3 * s), shade(hide, 0.6, 0.6)); ink.drop(at(q.x, q.y - 4 * s), 1.9 * s, hide, 1); }
    } else {
      // Uma coroa grande demais, cheia de pedras.
      P([[-9, 6], [-10, -10], [-6, -4], [-4, -12], [0, -5], [4, -12], [6, -4], [10, -10], [9, 6]], GOLD, 0.6);
      ink.line(T(-8.6, 3.6), T(8.6, 3.6), shade(GOLD, 0.1, 0.2), 2);
      for (const u of [-5, 0, 5]) { const q = T(u, 0.4); ink.drop(q, 1.7 * s, horn, 1, 0.2); ink.dot(q.x, q.y - 1, as(pack('#ffffff'), GLOW)); }
    }
    this.story(ink, p, (u, v) => T(u * 7, v * 6 - 2));
  }
}
const mk = (a: string, b: string): Hide => { const [d, t] = [pack(a), pack(b)]; const table = new Uint32Array(45); for (let i = 0; i < 9; i++) { const c = blend(d, t, i / 8); [blend(c, pack('#100818'), 0.5), blend(c, pack('#100818'), 0.24), c, blend(c, BONE, 0.14), blend(c, BONE, 0.34)].forEach((v, k) => { table[i * 5 + k] = v; }); } return { table, pattern: 'none', mark: t, seed: 1, glow: as(t, GLOW), tip: t, dark: d }; };
export const BONE_HIDE = mk('#8a7a70', '#f4ead0');
const BRASS = mk('#5a3a1a', '#d8a04a');
const CLAY = mk('#6a2e20', '#d07a4a');
const IRON = mk('#2a2e3a', '#8a94a8');
const WOOD = mk('#38241c', '#8a5e3c');
const GOLD = mk('#8a5a10', '#ffd84a');

/** Mão: anda nos dedos, espia pela palma e carrega o que achar. */
export class Hand extends Flesh {
  private feet = Array.from({ length: 4 }, () => new Foot());
  private palm = node();
  private thumb = 0;
  private wrist = new Chain([4, 4, 4]);
  settle(p: Puppet) {
    Object.assign(this.palm, node(p.x, p.y - 12 * p.size));
    this.feet.forEach((f, i) => f.set(p.x + (i - 1.5) * 6 * p.size, p.y));
    this.wrist.nodes.length = 0;
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.palm.x - p.x) > 90) this.settle(p);
    this.tick(dt, p, this.palm, 6);
    const w = this.warn(p);
    const act = this.act(p);
    pull(this.palm, p.x + this.quake(p) + p.facing * (act * 8 - w * 5) * s, p.y - (p.dead ? 4 : 12 - p.crouch * 5 - p.lie * 7 + this.flare * 3 + w * 4) * s, 21, dt);
    this.feet.forEach((f, i) => {
      const u = i - 1.5;
      if (p.mode === 'ground' && !p.dead && !(w || act)) {
        const x = p.x + u * 5.4 * s + p.facing * 2 * s + clamp(p.vx * 0.09, -9 * s, 9 * s);
        // Tamborila quando está parado pensando.
        const tap = abs(p.vx) < 3 && sin(p.time * 0.7 + p.seed) > 0.55 ? max(0, sin(p.time * 13 - i * 1.1)) * 2.6 * s : 0;
        f.step(dt, at(x, ground(p.land, x, p.y)), (3.4 + abs(p.vx) * 0.035) * s, this.feet[(i + 2) % 4]!.swing >= 1, 0.085, 3.6 * s);
        if (f.swing >= 1) f.y = ground(p.land, f.x, p.y) - tap;
        if (f.stepped) this.stepped = true;
      } else {
        const a = p.strike ? p.strike.angle + (i - 1.5) * (act ? 0.12 : 0.55) - (w ? p.facing * 0.7 : 0) : p.dead ? -PI / 2 + u * 0.5 : PI / 2 + u * 0.35 + sin(p.time * 6 + i) * 0.2;
        const l = (act ? 16 : p.dead ? 6 : 12) * s;
        f.hang(dt, at(this.palm.x + cos(a) * l, this.palm.y + sin(a) * l), 26);
      }
    });
    this.thumb += ((this.gape > 0.3 || w ? 1 : 0.3 + sin(p.time * 1.4) * 0.12) - this.thumb) * ease(12, dt);
    const f = this.f;
    this.wrist.update(dt, at(this.palm.x - f * 5 * s, this.palm.y - 1 * s), (i) => (f > 0 ? PI : 0) + f * (0.5 - i * 0.3 + sin(p.time * 1.6 + i) * 0.2 + this.flare * 0.7), 300, 130, 20, 5);
    this.eye = this.palm;
    this.mouth = at(this.palm.x + f * 8 * s, this.palm.y + 2 * s);
    this.hand = at(this.palm.x - f * 1 * s, this.palm.y - 7 * s);
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.palm, 6 * s, 5 * s), ...this.feet.map((q) => span('leg', this.palm, q, s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const c = this.palm;
    const f = this.f;
    const finger = (i: number, use: Hide) => {
      const q = this.feet[i]!;
      const a = at(c.x + (i - 1.5) * 3 * s + f * s, c.y + 1 * s);
      const l = hypot(q.x - a.x, q.y - a.y);
      const j = p.strike?.phase === 'act' ? mid(a, q) : knee(a, q, max(8 * s, l * 0.55), max(8.6 * s, l * 0.55), (i - 1.5) * 1 > 0 ? 1 : -1);
      ink.flow(a, j, 2.3 * s, 2 * s, use, 0.05, 0.35);
      ink.drop(j, 2.3 * s, use, 0.4, 0.05);
      ink.flow(j, q, 1.9 * s, 1.1 * s, use, 0.35, 0.8);
      ink.blade(mid(j, q, 0.72), at(q.x + (q.x - j.x) * 0.12, q.y), 2.2 * s, horn, 0.5, 1, 0.3);
    };
    finger(1, this.far);
    finger(2, this.far);
    // Punho rasgado que vira rabo, com pulseiras do que já roubou.
    let prev = at(c.x - f * 4 * s, c.y - s);
    this.wrist.nodes.forEach((q, i) => { ink.flow(prev, q, (3.8 - i * 0.6) * s, (3.4 - i * 0.7) * s, hide, 0.1, 0.05); if (i < 2) ink.line(at(q.x, q.y - 3 * s), at(q.x, q.y + 3 * s), shade(i ? horn : GOLD, 1, 0.6)); prev = q; });
    ink.flow(at(c.x - f * 3 * s, c.y), at(c.x + f * 4 * s, c.y - 0.5 * s), 5 * s * p.heft, 5.4 * s * p.heft, hide, 0.05, 0.2);
    for (let i = 0; i < 4; i++) { const q = at(c.x + (i - 1) * 2.7 * s * f, c.y - 4.6 * s); ink.drop(q, 1.7 * s, hide, 0.35, 0.1); }
    finger(0, hide);
    finger(3, hide);
    // Polegar opositor: abre e fecha como boca.
    const t = way((f > 0 ? 0 : PI) - f * (0.2 + this.thumb * 0.9), 10 * s);
    const a = at(c.x + f * 4 * s, c.y);
    const j = at(a.x + t.x * 0.55, a.y + t.y * 0.55 - s);
    ink.flow(a, j, 2.6 * s, 2.2 * s, hide, 0.15, 0.45);
    ink.flow(j, at(a.x + t.x, a.y + t.y + 2 * s), 2.1 * s, 1.3 * s, hide, 0.45, 0.9);
    const lid = this.shut(p) ? 0 : 1;
    for (let y = -2.6; y <= 2.6; y += 0.7) for (let x = -3.6; x <= 3.6; x += 0.7) if ((x / 3.6) ** 2 + (y / 2.6) ** 2 <= 1) ink.mark(c.x + f * 0.5 * s + x * s, c.y + y * s * lid, lid ? pack('#f0e8f4') : NIGHT);
    if (lid) this.peer(ink, p, at(c.x - s + cos(this.aim) * 1.8 * s, c.y - s + sin(this.aim) * s), 2 * s, false);
    this.story(ink, p, (u, v) => at(c.x + u * 5 * s, c.y + v * 4 * s));
  }
}

/** Bocarra: enterrada até os dentes, com uma isca bonita na ponta de um fio. */
export class Maw extends Flesh {
  private up = 0;
  private lure = new Chain([5, 5, 4, 4, 3]);
  settle(p: Puppet) {
    this.up = 0;
    this.lure.nodes.length = 0;
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    if (!this.ready) this.settle(p);
    const s = p.size;
    this.tick(dt, p, at(p.x, p.y - 8), 10);
    const hid = p.mode === 'burrow' ? 0 : 1;
    const want = p.dead ? 0.6 : this.act(p) ? 1.35 : this.warn(p) ? 0.35 + this.warn(p) * 0.2 : hid * (0.45 + this.flare * 0.5 - p.fear * 0.5 - p.lie * 0.3);
    this.up += (want - this.up) * ease(this.act(p) ? 30 : 6, dt);
    const root = at(p.x - p.facing * 3 * s, p.y - this.up * 6 * s);
    this.lure.update(dt, root, (i) => (p.dead ? 0.3 : -PI / 2 + this.f * (i * 0.42 - 0.35) + sin(p.time * 1.6 - i * 0.5 + p.seed) * 0.16), 200, 90, 10, 4);
    const e = this.lure.nodes[4]!;
    this.eye = at(p.x, p.y - this.up * 9 * s);
    this.mouth = at(p.x, p.y - this.up * 12 * s);
    if (!p.dead) this.lights.push({ x: e.x, y: e.y, r: 26 * s, power: 0.55 + sin(p.time * 2.6) * 0.12, color: this.color.horn.glow });
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    const list = [zone('claw', this.lure.nodes[4] ?? at(p.x, p.y), 3 * s)];
    if (this.up > 0.2) list.unshift(zone('head', at(p.x, p.y - this.up * 8 * s), 9 * s, this.up * 8 * s));
    return list;
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const u = this.up;
    const f = this.f;
    const wide = (9 + min(1, u) * 3) * s * p.heft;
    const open = clamp(this.gape + this.act(p) * 0.4, 0, 1.3);
    let prev: Spot = at(p.x - f * 3 * s, p.y - u * 6 * s);
    this.lure.nodes.forEach((q, i) => { ink.flow(prev, q, (1.7 - i * 0.2) * s, (1.5 - i * 0.2) * s, hide, 0.2 + i * 0.12, 0.3 + i * 0.14); prev = q; });
    // A isca parece uma flor, uma fruta ou uma luzinha.
    const e = this.lure.nodes[4] ?? prev;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + p.time * 0.4; ink.blade(e, at(e.x + cos(a) * 4.4 * s, e.y + sin(a) * 4.4 * s), 2.2 * s, horn, 0.4, 1); }
    ink.drop(e, 1.8 * s, horn, 1, 0.3);
    ink.dot(e.x, e.y, as(pack('#ffffff'), GLOW));
    if (u < 0.06) return;
    // Duas metades que fecham como armadilha.
    const base = p.y + 3 * s;
    const top = p.y - u * 13 * s;
    for (const side of [-1, 1]) {
      const lip = at(p.x + side * wide * (0.35 + open * 0.75), top - (1 - open) * 2 * s);
      const root = at(p.x + side * wide * 0.8, base);
      const bow = at(p.x + side * wide * (1.15 + open * 0.3), lerp(base, top, 0.5));
      ink.poly([at(p.x, base), root, bow, lip, at(p.x + side * wide * 0.12 * open, lerp(top, base, 0.45 + open * 0.2))], (x, y) => { const d = abs(x - p.x) / wide; return y < lerp(top, base, 0.5) && d < 0.3 + open * 0.5 && side * (x - p.x) < side * (bow.x - p.x) * 0.72 ? (((x + y) & 3) ? GUM : NIGHT) : shade(hide, clamp((base - y) / (base - top), 0, 1) * 0.9, 0.7 - d * 0.4); });
      for (let i = 0; i < 5; i++) { const q = mid(lip, bow, i / 4.4); ink.blade(q, at(q.x - side * (3 + (i % 2) * 2) * s, q.y - (3.4 - i * 0.4) * s), 1.9 * s, BONE_HIDE, 0.6, 1, 0.2); }
      for (let i = 0; i < 3; i++) this.peer(ink, p, at(p.x + side * wide * (0.62 + i * 0.12), lerp(top, base, 0.42 + i * 0.16)), i ? 1 : 1.5 * s);
    }
    this.story(ink, p, (a, v) => at(p.x + a * wide, p.y - u * 6 * s + v * 5 * s));
  }
}

/** Espia: um olho num talo que sai das frestas, olha tudo e conta para os outros. */
export class Peeper extends Flesh {
  private stalk = new Chain([5, 5, 5, 5, 5, 5]);
  private out = 0;
  settle(p: Puppet) {
    this.out = 0;
    this.stalk.nodes.length = 0;
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    if (!this.ready) this.settle(p);
    const s = p.size;
    this.tick(dt, p, this.eye, 10);
    const want = p.dead ? 0.5 : p.mode === 'burrow' ? 0 : clamp(1 - p.fear * 1.4 - p.lie * 0.8 + this.flare * 0.2, 0, 1.2);
    this.out += (want - this.out) * ease(p.fear > 0.3 ? 26 : 3, dt);
    const n = Math.atan2(p.ny, p.nx);
    const k = max(0.02, this.out);
    this.stalk.long.forEach((_, i) => { (this.stalk.long as number[])[i] = 5 * s * k; });
    const toward = p.look ? clamp(wrap(this.aim - n), -1.2, 1.2) : sin(p.time * 0.6 + p.seed) * 0.8;
    this.stalk.update(dt, at(p.x, p.y), (i) => (p.dead ? PI / 2 : n + sin(p.time * 1.3 + i * 0.7 + p.seed) * 0.22 + toward * (i / 6) * 0.9), 360, 170, p.dead ? 160 : 14, 5);
    this.eye = this.stalk.nodes[5]!;
    this.mouth = this.eye;
    if (this.out > 0.3 && !p.dead) this.lights.push({ x: this.eye.x, y: this.eye.y, r: 14 * s, power: 0.2 + p.beat * 0.6, color: as(pack(this.color.eye), GLOW) });
  }
  zones(p: Puppet): Zone[] {
    return this.out < 0.15 ? [] : [zone('head', this.eye, 4.6 * p.size)];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    // A fresta de onde ele sai.
    for (let i = 0; i < 6; i++) { const a = Math.atan2(p.ny, p.nx) + (i - 2.5) * 0.5; ink.blade(at(p.x, p.y), at(p.x + cos(a) * 5 * s, p.y + sin(a) * 5 * s), 2.4 * s, horn, 0.1, 0.5); }
    if (this.out < 0.08) return;
    let prev = at(p.x, p.y);
    this.stalk.nodes.forEach((q, i) => { ink.flow(prev, q, (2.4 - i * 0.18) * s, (2.2 - i * 0.18) * s, hide, i * 0.1, 0.1 + i * 0.12, 0, i * 5); if (i === 2 || i === 3) { const g = Math.atan2(q.y - prev.y, q.x - prev.x); for (const d of [-1.2, 1.2]) ink.blade(q, at(q.x + cos(g + d) * 5 * s, q.y + sin(g + d) * 5 * s), 2.4 * s, horn, 0.3, 0.9); } prev = q; });
    const e = this.eye;
    const r = 4.2 * s;
    ink.drop(e, r + 0.6, hide, 0.7);
    if (this.shut(p)) { ink.line(at(e.x - r * 0.8, e.y), at(e.x + r * 0.8, e.y), NIGHT); return; }
    const g = this.aim;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r * 0.8) continue;
      const d = hypot(x - cos(g) * 1.5 * s, y - sin(g) * 1.5 * s);
      ink.dot(e.x + x, e.y + y, d < 1.1 * s ? NIGHT : d < 2.3 * s ? this.lit(p) : pack('#f2ecf6'));
    }
    const lash = Math.atan2(-1, 0);
    for (let i = -2; i <= 2; i++) ink.blade(at(e.x + sin(i * 0.5) * r * 0.8, e.y - cos(i * 0.5) * r * 0.8), at(e.x + cos(lash + i * 0.5) * (r + (2.6 + this.flare * 2) * s), e.y + sin(lash + i * 0.5) * (r + (2.6 + this.flare * 2) * s)), 1.4 * s, horn, 0.5, 1);
  }
}

/** Nó-cego: um nó de tentáculos sem olho nenhum, que anda por qualquer superfície e só ouve. */
export class Knot extends Flesh {
  private c = node();
  private arms: { chain: Chain; tip: Foot; a: number }[] = [];
  private pulse = 0;
  constructor(color: ConstructorParameters<typeof Flesh>[0], readonly count = 11) {
    super(color);
  }
  settle(p: Puppet) {
    const s = p.size;
    Object.assign(this.c, node(p.x, p.y - 24 * s));
    this.arms = Array.from({ length: this.count }, (_, i) => { const tip = new Foot(); const a = (i / this.count) * 2 * PI; tip.set(p.x + cos(a) * 30 * s, p.y - 24 * s + sin(a) * 30 * s); return { chain: new Chain([]), tip, a }; });
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || hypot(this.c.x - p.x, this.c.y - p.y + 24 * s) > 200) this.settle(p);
    this.tick(dt, p, this.c, 20);
    this.pulse = max(this.pulse - dt * 1.2, p.beat, this.flare * 0.6);
    const w = this.warn(p);
    const act = this.act(p);
    const push = act ? 20 : -w * 9;
    const cx = p.x + this.quake(p) + cos(this.aim) * push * s;
    const cy = p.y - (p.dead ? 9 : 24 - p.crouch * 8 - p.lie * 12) * s + sin(this.aim) * push * s;
    pull(this.c, cx, cy, act ? 22 : 9, dt, 0.7);
    const speed = hypot(p.vx, p.vy);
    // Cada braço procura onde se agarrar: chão, parede ou teto.
    this.arms.forEach((arm, i) => {
      const lead = speed > 6 ? Math.atan2(p.vy, p.vx) : arm.a;
      const a = arm.a + wrap(lead - arm.a) * 0.28 + sin(p.time * 0.7 + i * 2) * 0.12;
      const far = (36 + chance(i, 1, p.seed) * 22) * s;
      const front = p.strike && p.strike.phase !== 'rest' && abs(wrap(arm.a - p.strike.angle)) < 1;
      if (p.dead) { arm.tip.hang(dt, at(this.c.x + cos(arm.a) * 30 * s, p.y - 1), 5); return; }
      if (front) { const l = (act ? 62 : 30) * s; const g = p.strike!.angle + wrap(arm.a - p.strike!.angle) * (act ? 0.25 : 1.3); arm.tip.hang(dt, at(this.c.x + cos(g) * l, this.c.y + sin(g) * l), act ? 34 : 12); return; }
      const hit = cast(p.land, this.c, a, far);
      const home = hit ?? at(this.c.x + cos(a) * far * 0.62, this.c.y + sin(a) * far * 0.62 + sin(p.time * 2 + i) * 4 * s);
      const was = arm.tip.swing;
      arm.tip.step(dt, home, (hit ? 13 : 5) * s + speed * 0.06, this.arms[(i + 1) % this.count]!.tip.swing >= 1, 0.22, 0);
      if (hit && was < 1 && arm.tip.stepped) this.stepped = true;
    });
    this.eye = this.c;
    this.mouth = at(this.c.x + cos(this.aim) * 9 * s, this.c.y + sin(this.aim) * 9 * s);
    if (!p.dead) this.lights.push({ x: this.c.x, y: this.c.y, r: 40 * s, power: 0.1 + this.pulse * 0.4, color: this.color.horn.glow });
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.mouth, 6 * s), zone('body', this.c, 15 * s, 13 * s), ...this.arms.filter((_, i) => i % 2 === 0).map((a) => zone('arm', mid(this.c, a.tip, 0.6), 4 * s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const c = this.c;
    const arm = (i: number, use: Hide) => {
      const { tip, a } = this.arms[i]!;
      const d = hypot(tip.x - c.x, tip.y - c.y);
      const side = (i % 2 ? 1 : -1) * (0.34 + sin(p.time * 1.4 + i) * 0.1);
      const bow = at(lerp(c.x, tip.x, 0.5) - (tip.y - c.y) * side, lerp(c.y, tip.y, 0.5) + (tip.x - c.x) * side);
      this.tube(ink, at(c.x + cos(a) * 7 * s, c.y + sin(a) * 7 * s), bow, tip, 4.2 * s, 1.1 * s, use, 0, 0.85, d > 40 ? 9 : 6, i * 17);
      // Ventosas acesas que correm até a ponta quando ouve algo.
      if (use === hide) for (let k = 1; k < 7; k++) { const t = k / 7; const w = 1 - t; const q = at(w * w * c.x + 2 * w * t * bow.x + t * t * tip.x, w * w * c.y + 2 * w * t * bow.y + t * t * tip.y); if (this.pulse > 0.15 && sin(p.time * 9 - k * 1.1) > 0.2) ink.mark(q.x, q.y + 1, horn.glow); else ink.mark(q.x, q.y + 1, shade(horn, 0.3, 0.4)); }
    };
    for (let i = 1; i < this.count; i += 2) arm(i, this.far);
    // O nó: laços de carne que se apertam e soltam.
    for (let i = 0; i < 7; i++) { const a = i * 2.39 + p.time * 0.25; const r = (6 + sin(p.time * 1.7 + i) * 1.4) * s; const q = at(c.x + cos(a) * r * 1.15, c.y + sin(a) * r * 0.9); const e = at(q.x + cos(a + 1.9) * 9 * s, q.y + sin(a + 1.9) * 8 * s); this.tube(ink, q, at(c.x + cos(a + 0.9) * 13 * s, c.y + sin(a + 0.9) * 12 * s), e, 5 * s * p.heft, 4.4 * s * p.heft, i % 2 ? this.far : hide, 0.05, 0.12, 5, i * 11); }
    for (let i = 0; i < this.count; i += 2) arm(i, hide);
    // Boca redonda, sem olho nenhum em volta.
    const m = this.mouth;
    const r = (3.4 + this.gape * 5) * s;
    ink.drop(m, r + 1.6 * s, hide, 0.6);
    ink.drop(m, r, shaded(hide, 0.9), 0);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI + p.time * 0.5; ink.blade(at(m.x + cos(a) * r, m.y + sin(a) * r), at(m.x + cos(a) * r * 0.35, m.y + sin(a) * r * 0.35), 1.8 * s, BONE_HIDE, 0.6, 1, 0.2); }
    this.story(ink, p, (u, v) => at(c.x + u * 13 * s, c.y + v * 11 * s));
  }
}
