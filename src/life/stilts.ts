import { chance } from '../world/random';
import { GLOW, as, pack, shade, type Ink, type Spot } from './ink';
import { Flesh, NIGHT, type OddColor } from './flesh';
import type { Puppet } from './puppet';
import { Chain, Foot, at, clamp, ease, ground, knee, lerp, mid, node, pull, span, turned, wrap, zone, type Zone } from './rig';

const { abs, cos, max, min, sin, PI, round } = Math;

/** Pés compridos: uma pisada de cada vez, sempre com as outras no chão. */
class Stride {
  readonly feet: Foot[];
  constructor(readonly count: number, readonly wide: number) {
    this.feet = Array.from({ length: count }, () => new Foot());
  }
  homes(p: Puppet, lead: number): Spot[] {
    return this.feet.map((_, i) => {
      const u = this.count === 1 ? 0 : (i / (this.count - 1) - 0.5) * 2;
      const x = p.x + u * this.wide * p.size + clamp(p.vx * lead, -this.wide * p.size * 0.8, this.wide * p.size * 0.8);
      return at(x, ground(p.land, x, p.y, 26, 40));
    });
  }
  set(p: Puppet) {
    this.homes(p, 0).forEach((h, i) => this.feet[i]!.set(h.x, h.y));
  }
  /** Quantos pisaram agora. */
  walk(dt: number, p: Puppet, lead: number, reach: number, time: number, lift: number) {
    let hits = 0;
    const most = this.count > 4 ? 3 : this.count > 3 ? 2 : 1;
    let up = this.feet.filter((f) => f.swing < 1).length;
    this.homes(p, lead).forEach((h, i) => {
      const f = this.feet[i]!;
      if (p.mode !== 'ground' && p.mode !== 'burrow') { f.hang(dt, at(h.x + sin(p.time * 5 + i) * 2, p.y + 6 * p.size), 10); return; }
      const next = this.feet[(i + 1) % this.count]!;
      const was = f.swing;
      f.step(dt, h, reach, !p.dead && up < most && next.swing >= 1, time, lift);
      if (was >= 1 && f.swing < 1) up++;
      if (f.stepped) hits++;
    });
    return hits;
  }
}

/** Estirão: pernas compridíssimas e um corpo pendurado entre elas, com um jardim em cima. */
export class Stilt extends Flesh {
  private stride2 = new Stride(4, 17);
  private body = node();
  private neck = new Chain([5, 5, 5, 5, 5, 4]);
  private ear = 0;

  constructor(color: OddColor, readonly legs = 56) {
    super(color);
  }
  settle(p: Puppet) {
    this.turn = p.facing;
    this.stride2.set(p);
    const c = this.center(p);
    Object.assign(this.body, node(c.x, c.y));
    this.neck.nodes.length = 0;
    this.ready = true;
  }
  private center(p: Puppet) {
    const s = p.size;
    const legs = this.legs * s * (1 - p.crouch * 0.3) * (1 - p.lie * 0.62) * (p.dead ? 0.16 : 1);
    const rear = this.warn(p) * -9 * s + this.act(p) * 3 * s;
    return at(p.x + sin(this.stride * 2) * 1.6 * s, p.y - legs + sin(p.time * 1.1 + p.seed) * 1.2 * s + rear + abs(sin(this.stride * 2)) * 2 * s);
  }
  update(dt: number, p: Puppet) {
    if (!this.ready || abs(this.body.x - p.x) > 160) this.settle(p);
    const s = p.size;
    this.tick(dt, p, this.eye, 26);
    const c = this.center(p);
    pull(this.body, c.x + this.quake(p), c.y, 9, dt);
    this.stepped = this.stride2.walk(dt, p, 0.3, (13 + abs(p.vx) * 0.12) * s, 0.42, 11 * s) > 0;
    const { strike } = p;
    if (strike && (strike.kind === 'stomp' || strike.kind === 'slam')) {
      // Ergue uma perna inteira e desce com o peso todo.
      const f = this.stride2.feet[this.f > 0 ? 3 : 0]!;
      const x = p.x + p.facing * 26 * s;
      const low = ground(p.land, x, p.y, 26, 40);
      const up = strike.phase === 'warn' ? min(1, strike.age / 0.18) : strike.phase === 'act' ? max(0, 1 - strike.t * 3) : 0;
      f.set(lerp(f.x, x, ease(14, dt)), low - up * 34 * s);
    }
    const f = this.f;
    const root = at(this.body.x + f * 15 * s, this.body.y - 1 * s);
    // O pescoço pende como uma tromba e desce até o que ele come.
    const reach = p.open > 0.4 || p.lie > 0.5 ? 1.35 : 0.55;
    this.neck.update(dt, root, (i) => (p.dead ? PI / 2 : (f > 0 ? 0 : PI) + f * (-0.5 + i * (0.42 + p.fear * 0.2) * reach + sin(p.time * 0.9 + i * 0.5) * 0.08 - this.flare * 0.5)), 90, 60, 60, 4.5, (x) => ground(p.land, x, p.y, 40, 60) - 2 * s);
    this.ear += (clamp(0.45 + this.flare * 0.8 - p.fear * 0.5 - p.lie * 0.5 + sin(p.time * 0.8 + p.seed) * 0.14, 0, 1.1) - this.ear) * ease(5, dt);
    const h = this.neck.nodes[5]!;
    this.eye = this.neck.nodes[4]!;
    this.mouth = h;
    if (!p.dead) this.lights.push({ x: this.body.x, y: this.body.y + 6 * s, r: 34 * s, power: 0.14 + p.beat * 0.3, color: this.color.horn.glow });
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    const { feet } = this.stride2;
    return [zone('head', this.neck.nodes[4] ?? this.body, 6 * s), zone('body', this.body, 20 * s, 9 * s), ...feet.map((q) => span('leg', at(lerp(q.x, this.body.x, 0.35), lerp(q.y, this.body.y, 0.45)), q, 1.6 * s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { x, y } = this.body;
    const f = this.f;
    const hip = (i: number) => at(x + (i - 1.5) * 8.5 * s, y - (i === 0 || i === 3 ? 3 : 0) * s);
    const leg = (i: number, use = hide) => {
      const [a, b] = [hip(i), this.stride2.feet[i]!];
      const l = this.legs * s * 0.6;
      const j = knee(a, b, l, l, i < 2 ? -1 : 1);
      ink.flow(a, j, 2.4 * s, 1.8 * s, use, 0.1, 0.35, 0, i * 20);
      ink.drop(j, 2.5 * s, use, 0.5, 0.05);
      ink.flow(j, b, 1.7 * s, 1.2 * s, use, 0.35, 0.95, 0, i * 20 + 40);
      for (const d of [-1, 0, 1]) ink.line(at(b.x, b.y - 1), at(b.x + d * 3.4 * s, b.y - 0.3), shade(use, 1, 0.6));
    };
    leg(1, this.far);
    leg(2, this.far);
    // Corpo em rede, com o musgo que pinga e o jardim.
    const sag = (u: number) => at(x + u * 17 * s, y + (1 - u * u) * 6.5 * s - 3 * s);
    for (let i = 0; i < 12; i++) { const u = (i / 11 - 0.5) * 1.8; const q = sag(u); const l = (5 + chance(i, 1, p.seed) * 11) * s; ink.blade(at(q.x, q.y + 3 * s), at(q.x + sin(p.time * 1.1 + i * 0.7) * 1.4 - p.vx * 0.05, q.y + 3 * s + l), 2.6 * s, horn, 0.1, 0.75, 0.3); }
    const n = 7;
    for (let i = 0; i < n; i++) { const [a, b] = [sag(-1 + (i / n) * 2), sag(-1 + ((i + 1) / n) * 2)]; const r = (k: number) => (5.2 + 2.6 * (1 - (k * 2 - 1) ** 2)) * s * p.heft; ink.flow(a, b, r(i / n), r((i + 1) / n), hide, 0.05, 0.05, 0, i * 6); }
    for (let i = 0; i < 9; i++) { const u = (i / 8 - 0.5) * 1.7; const q = sag(u); const l = (3 + chance(i, 5, p.seed) * 6) * s; const e = at(q.x + (chance(i, 6, p.seed) - 0.5) * 5 + sin(p.time * 0.9 + i) * 0.6 * (1 + p.wind), q.y - 6 * s - l); ink.line(at(q.x, q.y - 5 * s), e, shade(horn, 0.35, 0.4)); if (i % 2) { ink.drop(e, 1.5 * s, horn, 1, 0.1); ink.dot(e.x, e.y, horn.glow); } else ink.blade(at(q.x, q.y - 5 * s), at(q.x + 3 * s * (i % 4 ? 1 : -1), q.y - 7 * s - l * 0.5), 2 * s, horn, 0.3, 0.8); }
    leg(0);
    leg(3);
    let prev: Spot = at(x + f * 14 * s, y - 1 * s);
    this.neck.nodes.forEach((q, i) => { ink.flow(prev, q, (4 - i * 0.35) * s, (3.7 - i * 0.35) * s, hide, i * 0.12, 0.12 + i * 0.12, 0.02, i * 5); prev = q; });
    const h = this.neck.nodes[4]!;
    const e = this.neck.nodes[5]!;
    const a = Math.atan2(e.y - h.y, e.x - h.x);
    // Orelhas em leque.
    for (const side of [1, 0]) {
      const use = side ? this.farHorn : horn;
      const base = a + PI - f * (0.85 - side * 0.3);
      const open = this.ear * 1.1 + 0.18;
      const rim = Array.from({ length: 5 }, (_, i) => { const g = base + (i / 4 - 0.5) * open * 1.5; return at(h.x + cos(g) * 13 * s, h.y + sin(g) * 13 * s); });
      for (let i = 0; i < 4; i++) ink.poly([h, rim[i]!, mid(mid(rim[i]!, rim[i + 1]!), h, 0.12), rim[i + 1]!], (px, py) => shade(use, clamp(Math.hypot(px - h.x, py - h.y) / (13 * s), 0.1, 1), i % 2 ? 0.4 : 0.6));
    }
    ink.flow(h, e, 4 * s, 3 * s, hide, 0.6, 1);
    ink.flow(e, at(e.x + cos(a + f * 0.5) * 5 * s, e.y + sin(a + f * 0.5) * 5 * s), 2 * s, 1.3 * s, hide, 0.9, 1);
    this.peer(ink, p, at(h.x + cos(a) * 1.5 * s, h.y + sin(a) * 1.5 * s - 1.5 * s), 1.6 * s);
    this.story(ink, p, (u, v) => { const q = sag(u * 0.9); return at(q.x, q.y + v * 6 * s); });
  }
}

/** Sifão: um saco pendurado baixo entre seis tubos altos de ponta azul; respira e bebe por eles. */
export class Siphon extends Flesh {
  private legs = new Stride(6, 17);
  private body = node();
  settle(p: Puppet) {
    this.turn = p.facing;
    this.legs.set(p);
    Object.assign(this.body, node(p.x, p.y - 12 * p.size));
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    if (!this.ready || abs(this.body.x - p.x) > 110) this.settle(p);
    const s = p.size;
    this.tick(dt, p, this.body, 9);
    const w = this.warn(p);
    const h = (12 - p.crouch * 5 + this.flare * 4) * (1 - p.lie * 0.6) + w * 7 - this.act(p) * 5;
    pull(this.body, p.x + this.quake(p) + p.facing * (this.act(p) * 7 - w * 4) * s, p.y - (p.dead ? 5 : h) * s + sin(p.time * 2.2 + p.seed) * s, 15, dt, 0.6);
    this.stepped = this.legs.walk(dt, p, 0.14, (6 + abs(p.vx) * 0.05) * s, 0.15, 4.5 * s) > 0;
    this.eye = at(this.body.x + this.f * 3 * s, this.body.y);
    this.mouth = at(this.body.x + this.f * 5 * s, this.body.y + 5 * s);
    if (!p.dead) this.lights.push({ x: this.body.x, y: this.body.y, r: 30 * s, power: 0.32 + sin(p.time * 2) * 0.06, color: this.color.hide.glow });
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', at(this.body.x + this.f * 2 * s, this.body.y), 5.5 * s), zone('body', this.body, 7 * s, 6 * s), ...this.legs.feet.map((q) => span('leg', at(lerp(q.x, this.body.x, 0.3), this.body.y - 6 * s), q, s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const b = this.body;
    const tube = (i: number, use = hide) => {
      const q = this.legs.feet[i]!;
      const side = i < 3 ? -1 : 1;
      const k = at(lerp(b.x, q.x, 0.62) + side * 2.5 * s, min(b.y, q.y) - (13 + (i % 3) * 3.4) * s * (1 - p.lie * 0.45) * (p.dead ? 0.3 : 1));
      this.tube(ink, at(b.x + (i - 2.5) * 1.7 * s, b.y - 3 * s), at(lerp(b.x, k.x, 0.55), k.y - 5 * s), k, 1.5 * s, 1.4 * s, use, 0, 0.3, 4, i * 9);
      this.tube(ink, k, at(k.x + side * 4.5 * s, lerp(k.y, q.y, 0.35)), q, 1.4 * s, 1.5 * s, use, 0.3, 1, 5, i * 9 + 30);
      ink.dot(q.x, q.y - 1, hide.glow);
      // Um gole sobe por dentro do tubo.
      if (p.open > 0.3) { const t = 1 - ((p.time * 1.3 + i * 0.2) % 1); const g = mid(k, q, t); ink.drop(g, 2 * s, use, 1, 0.2); }
    };
    for (const i of [1, 4, 2, 3]) tube(i, this.far);
    ink.drop(at(b.x, b.y + 1 * s), 6.8 * s * p.heft, hide, 0.05);
    ink.drop(at(b.x + this.f * 1.5 * s, b.y + 3 * s), 4.4 * s * p.heft, hide, 0.25);
    // Chaminés que assobiam.
    for (const d of [-1, 0, 1]) { const q = at(b.x + d * 2.6 * s, b.y - 5 * s); const e = at(q.x + d * 1.4 * s, q.y - (4 + (d ? 0 : 2.5) + this.flare * 2) * s); ink.flow(q, e, 1.4 * s, 1.6 * s, horn, 0.2, 0.9); ink.dot(e.x, e.y - s, NIGHT); }
    tube(0);
    tube(5);
    for (const [u, v, r] of [[3.6, -1, 1.8], [0.4, -1.6, 1.3], [5.2, 1.4, 1]] as const) this.peer(ink, p, at(b.x + this.f * u * s - 0.5, b.y + v * s), r * s);
    const lip = at(b.x + this.f * 4 * s, b.y + 4.5 * s);
    ink.flow(lip, at(lip.x + this.f * (2 + this.gape * 6) * s, lip.y + (3 + this.gape * 3) * s), 1.4 * s, 1 * s, horn, 0.4, 1);
    this.story(ink, p, (u, v) => at(b.x + u * 6 * s, b.y + v * 6 * s));
  }
}

/** Tripé: três pernas em roda em volta de um olho; corre rolando de mão em mão. */
export class Wheel extends Flesh {
  private a = 0;
  private hub = node();
  private spin = 0;
  settle(p: Puppet) {
    Object.assign(this.hub, node(p.x, p.y - 12 * p.size));
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.hub.x - p.x) > 90) this.settle(p);
    this.tick(dt, p, this.hub, 12);
    const round3 = (2 * PI) / 3;
    const roll = p.mode === 'ground' && abs(p.vx) > 6;
    this.spin += ((roll || p.mode === 'air' ? p.vx / (11 * s) : 0) - this.spin) * ease(14, dt);
    this.a += this.spin * dt;
    // Parado, assenta em duas pernas e deixa a terceira para acenar.
    if (!roll && p.mode === 'ground') { const rest = -PI / 2; const near = rest + round((this.a - rest) / round3) * round3; this.a += (near - this.a) * ease(9, dt); }
    const low = p.dead ? 4 : (7 - p.crouch * 2 - p.lie * 3.5) + 6 * abs(cos((this.a + PI / 2) * 1.5)) * (roll ? 1 : 0) + this.flare * 2.5 - this.warn(p) * 3;
    pull(this.hub, p.x + this.quake(p) + p.facing * this.act(p) * 6 * s, p.y - low * s - 3 * s, 26, dt);
    this.stepped = roll && Math.floor((this.a - this.spin * dt) / round3) !== Math.floor(this.a / round3);
    this.eye = this.hub;
    this.mouth = at(this.hub.x + cos(this.aim) * 4 * s, this.hub.y + sin(this.aim) * 4 * s);
  }
  private limb(p: Puppet, i: number): Spot {
    const s = p.size;
    const a = this.a + (i * 2 * PI) / 3;
    const l = 14 * s;
    const wave = abs(wrap(a + PI / 2)) < 0.3 && abs(this.spin) < 1 ? sin(p.time * 5 + p.seed) * 0.22 : 0;
    const act = p.strike && abs(wrap(a - p.strike.angle)) < 1.1 ? (p.strike.phase === 'act' ? 1.35 : 0.75) : 1;
    const q = at(this.hub.x + cos(a + wave) * l * act, this.hub.y + sin(a + wave) * l * act);
    const g = p.mode === 'ground' ? ground(p.land, q.x, p.y, 20, 24) : Infinity;
    // Sem chão por perto, como na água, a perna fica solta.
    return g < Infinity && (q.y > g - 2 || p.dead) ? at(q.x, p.dead ? g : min(g, q.y)) : q;
  }
  zones(p: Puppet): Zone[] {
    return [zone('head', this.hub, 5 * p.size), ...[0, 1, 2].map((i) => span('leg', this.hub, this.limb(p, i), 1.4 * p.size))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const c = this.hub;
    for (const i of [2, 1, 0]) {
      const e = this.limb(p, i);
      const use = i === 1 ? this.far : hide;
      const l = Math.hypot(e.x - c.x, e.y - c.y);
      const a = Math.atan2(e.y - c.y, e.x - c.x);
      const j = knee(c, e, max(l * 0.52, 8 * s), max(l * 0.52, 8.6 * s), this.spin >= 0 ? 1 : -1);
      ink.flow(c, j, 2.6 * s, 2.2 * s, use, 0.05, 0.4, 0, i * 12);
      ink.flow(j, e, 2.2 * s, 1.8 * s, use, 0.4, 0.95, 0, i * 12 + 8);
      for (const d of [-0.9, 0, 0.9]) ink.line(e, at(e.x + cos(a + d) * 4 * s, e.y + sin(a + d) * 4 * s), shade(use, 1, 0.7), s > 1.6 ? 2 : 1);
    }
    ink.drop(c, 5.4 * s * p.heft, hide, 0.1);
    for (let i = 0; i < 6; i++) { const a = -this.a * 0.4 + (i * PI) / 3; ink.blade(at(c.x + cos(a) * 4.4 * s, c.y + sin(a) * 4.4 * s), at(c.x + cos(a) * (6.6 + this.flare * 3) * s, c.y + sin(a) * (6.6 + this.flare * 3) * s), 1.8 * s, horn, 0.4, 1); }
    if (this.gape > 0.2) for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; ink.dot(c.x + cos(a) * 3.7 * s, c.y + sin(a) * 3.7 * s, pack('#fff4dc')); }
    this.peer(ink, p, at(c.x - 1.5 * s + cos(this.aim) * 1.2, c.y - 1.5 * s + sin(this.aim) * 1.2), 3 * s);
    this.story(ink, p, (u, v) => at(c.x + u * 4.6 * s, c.y + v * 4.6 * s));
  }
}

/** Guarda-chuva: pende fechado do teto, plana aberto e pula na bengala. */
export class Parasol extends Flesh {
  private open = 0;
  private tilt = 0;
  private c = node();
  settle(p: Puppet) {
    Object.assign(this.c, node(p.x, p.y - 20 * p.size));
    this.turn = p.facing;
    this.ready = true;
  }
  private hung(p: Puppet) {
    return p.mode === 'cling' && p.ny > 0.5;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.c.x - p.x) > 90) this.settle(p);
    this.tick(dt, p, this.c, 12);
    const hung = this.hung(p);
    const hop = p.mode === 'ground' && !p.dead ? abs(sin(this.stride)) * min(1, abs(p.vx) / 26) * 7 : 0;
    this.stepped = p.mode === 'ground' && abs(p.vx) > 8 && sin(this.stride) * sin(this.stride - abs(p.vx) * dt / (12 * s)) < 0;
    // Aberto para planar, para assustar e para a chuva.
    const want = p.dead ? 0.35 : p.mode === 'fly' || p.mode === 'air' ? (p.vy < -40 ? 0.35 : 1) : max(this.flare, this.warn(p) * 0.15, p.wet > 0.4 ? 1 : 0, hung ? 0.02 : 0.22 - p.fear * 0.2);
    this.open += ((this.act(p) ? 1 : want) - this.open) * ease(this.act(p) ? 30 : 8, dt);
    const lean = p.dead ? 1.4 * p.facing : p.mode === 'fly' ? clamp(p.vx * 0.006, -0.5, 0.5) + sin(p.time * 1.6 + p.seed) * 0.08 : hung ? sin(p.time * 1.2 + p.seed) * 0.05 : clamp(p.vx * 0.004, -0.3, 0.3) + (p.strike && p.strike.phase !== 'rest' ? wrap(p.strike.angle + PI / 2) * (this.act(p) ? 0.95 : -0.25) : 0);
    this.tilt += (lean - this.tilt) * ease(this.act(p) ? 26 : 9, dt);
    const cane = 20 * s * (1 - p.lie * 0.7);
    const root = hung ? at(p.x, p.y + 1) : at(p.x, p.y - hop * s);
    const c = hung ? at(root.x + sin(this.tilt) * cane, root.y + cos(this.tilt) * cane * 0.6) : p.dead ? at(p.x + p.facing * 9 * s, p.y - 5 * s) : at(root.x + sin(this.tilt) * cane, root.y - cos(this.tilt) * cane);
    pull(this.c, c.x + this.quake(p), c.y, 28, dt);
    const d = hung ? 1 : -1;
    this.eye = at(this.c.x + this.f * 2 * s, this.c.y - d * -4 * s);
    this.mouth = at(this.c.x, this.c.y + 5 * s);
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    const wide = lerp(4, 17, this.open) * s;
    return [zone('head', at(this.c.x, this.c.y + (this.hung(p) ? 6 : 2) * s), 4 * s), { part: 'wing', x0: this.c.x - wide, x1: this.c.x + wide, y0: this.c.y - 8 * s, y1: this.c.y + 4 * s }];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const hung = this.hung(p);
    const c = this.c;
    const T = (u: number, v: number) => { const q = turned(u * s, v * s, hung ? -this.tilt : this.tilt); return at(c.x + q.x, c.y + q.y); };
    // A bengala, com o gancho que também é pé.
    const cane = hung ? [T(0, 6), at(p.x, p.y)] as const : [T(0, 2), T(0, 20 * (1 - p.lie * 0.7))] as const;
    ink.flow(cane[0], cane[1], 1.5 * s, 1.1 * s, horn, 0.1, 0.8);
    const e = cane[1];
    for (let i = 0; i < 6; i++) { const a = PI + i * -0.55; ink.dot(e.x + this.f * (2.4 + cos(a) * 2.4) * s, e.y - 1 - sin(a) * (hung ? -2.2 : 2.2) * s * 0.4, shade(horn, 1, 0.6)); }
    const o = this.open;
    const n = 7;
    const [wide, deep] = [lerp(3.4, 18, o), lerp(17, 7, o)];
    const top = T(0, hung ? 10 + deep * 0.2 : -9);
    const sway = (i: number) => sin(p.time * 3 + i) * 0.5 * o;
    const rim = Array.from({ length: n }, (_, i) => { const u = (i / (n - 1) - 0.5) * 2; return T(u * wide * p.heft, (hung ? 10 + deep * 0.2 - deep * (1 - abs(u) * 0.12) : -9 + deep * (1 - (1 - o * 0.35) * abs(u) * 0.12) + o * abs(u) * 3) + sway(i)); });
    // Cara escondida embaixo do pano.
    ink.drop(T(0, hung ? 5 : 0), 3.8 * s, hide, 0.55);
    for (let i = 0; i + 1 < n; i++) {
      const [a, b] = [rim[i]!, rim[i + 1]!];
      const dip = mid(mid(a, b), top, 0.2 * o + 0.06);
      const bow = (q: Spot) => { const m = mid(top, q, 0.55); return at(m.x + (q.x - top.x) * 0.16 * o, m.y - (hung ? -1 : 1) * 2.6 * s * o); };
      ink.poly([top, bow(a), a, dip, b, bow(b)], (x, y) => shade(hide, clamp(Math.hypot(x - top.x, y - top.y) / (17 * s), 0, 1), i % 2 ? 0.35 : 0.62));
    }
    for (const q of rim) { ink.line(mid(top, q, 0.4), q, shade(hide, 0.9, 0.9)); ink.dot(q.x, q.y, shade(horn, 1, 0.8)); }
    ink.flow(top, T(0, hung ? 15 : -14), 1.3 * s, 0.7 * s, horn, 0.4, 1);
    for (const u of [-2.4, 1]) this.peer(ink, p, T(u + this.f * 0.8, hung ? 3.5 : 0.4), 1.5 * s);
    if (this.gape > 0.25) { const m = T(0, hung ? 7 : 4); ink.line(at(m.x - 2 * s, m.y), at(m.x + 2 * s, m.y), pack('#fff4dc')); }
    this.story(ink, p, (u, v) => mid(top, T(u * wide * 0.7, -4 + v * 4), 0.7));
  }
}

/** Torre: o maior de todos os que andam. Três pernas, um corpo de pedra viva e um farol que procura. */
export class Tower extends Flesh {
  private legs = new Stride(3, 30);
  private body = node();
  /** Direção do facho, que varre devagar. */
  sweep = 0;
  private iris = 1;
  settle(p: Puppet) {
    this.turn = p.facing;
    this.legs.set(p);
    Object.assign(this.body, node(p.x, p.y - 88 * p.size));
    this.sweep = p.facing > 0 ? 0.7 : PI - 0.7;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.body.x - p.x) > 240) this.settle(p);
    this.tick(dt, p, this.body, 40);
    const w = this.warn(p);
    pull(this.body, p.x + sin(this.stride) * 4 * s + this.quake(p), p.y - (p.dead ? 16 : 88 - p.crouch * 26 - p.lie * 58 + w * 8) * s, 6, dt, 0.8);
    this.stepped = this.legs.walk(dt, p, 0.5, (24 + abs(p.vx) * 0.16) * s, 0.62, 20 * s) > 0;
    const { strike } = p;
    if (strike && strike.phase !== 'rest' && (strike.kind === 'stomp' || strike.kind === 'slam')) {
      const foot = this.legs.feet[p.facing > 0 ? 2 : 0]!;
      const x = p.x + cos(strike.angle) * 46 * s;
      const low = ground(p.land, x, p.y, 40, 60);
      const up = strike.phase === 'warn' ? min(1, strike.age / 0.2) : max(0, 1 - strike.t * 4);
      foot.set(lerp(foot.x, x, ease(12, dt)), low - up * 60 * s);
      if (strike.phase === 'act' && strike.t > 0.24 && strike.t - dt * 4 <= 0.24) this.stepped = true;
    }
    const at0 = p.look || strike ? this.aim : (p.facing > 0 ? 0 : PI) + p.facing * (0.75 + sin(p.time * 0.55 + p.seed) * 0.75);
    this.sweep += wrap(at0 - this.sweep) * ease(p.look ? 3.2 : 1.6, dt);
    this.iris += ((p.lie > 0.5 || p.dead ? 0 : p.look ? 0.55 : 1) - this.iris) * ease(3, dt);
    const e = this.lamp(p);
    this.eye = e;
    this.mouth = e;
    if (this.iris > 0.05) {
      // O facho: bolas de luz cada vez maiores na direção em que ele olha.
      for (let i = 0; i < 7; i++) { const d = (8 + i * 26) * s; this.lights.push({ x: e.x + cos(this.sweep) * d, y: e.y + sin(this.sweep) * d, r: (13 + i * 7) * s, power: 0.62 * this.iris * (1 - i * 0.075), color: this.color.hide.glow }); }
    }
  }
  private lamp(p: Puppet) {
    return at(this.body.x + cos(this.sweep) * 5 * p.size, this.body.y - 4 * p.size + sin(this.sweep) * 3 * p.size);
  }
  /** O facho ilumina este ponto? */
  sees(x: number, y: number, wide = 0.3) {
    const e = this.eye;
    return this.iris > 0.3 && abs(wrap(Math.atan2(y - e.y, x - e.x) - this.sweep)) < wide;
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.lamp(p), 9 * s), zone('body', this.body, 14 * s, 24 * s), ...this.legs.feet.map((q, i) => span('leg', at(this.body.x + (i - 1) * 9 * s, lerp(this.body.y, q.y, 0.45)), q, 2.6 * s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const b = this.body;
    const leg = (i: number, use = hide) => {
      const q = this.legs.feet[i]!;
      const a = at(b.x + (i - 1) * 9 * s, b.y + 14 * s);
      const l = 58 * s;
      const j = knee(a, q, l * 0.95, l, i === 0 ? -1 : i === 2 ? 1 : this.f);
      ink.flow(a, j, 5.4 * s, 3.4 * s, use, 0, 0.2, 0, i * 40);
      ink.drop(j, 5 * s, use, 0.25, 0.05);
      for (const d of [-0.5, 0.5]) ink.blade(j, at(j.x + (i - 1 || this.f) * 9 * s, j.y - 7 * s + d * 8 * s), 3 * s, horn, 0.3, 0.9);
      ink.flow(j, at(q.x, q.y - 3 * s), 3.4 * s, 2.6 * s, use, 0.2, 0.55, 0, i * 40 + 50);
      for (const d of [-7, -3, 3, 7]) ink.blade(at(q.x, q.y - 5 * s), at(q.x + d * s, q.y), 3 * s, use, 0.6, 1, 0.3);
    };
    leg(1, this.far);
    // Corpo: um bloco comprido, rachado, com placas penduradas.
    for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; const q = at(b.x + u * 24 * s, b.y + 12 * s); ink.blade(q, at(q.x + sin(p.time * 1.2 + i) * 1.4 - p.vx * 0.06, q.y + (12 + chance(i, 3, p.seed) * 16) * s), 4 * s, this.far, 0.1, 0.5, 0.3); }
    ink.flow(at(b.x, b.y - 20 * s), at(b.x, b.y - 4 * s), 9 * s * p.heft, 13 * s * p.heft, hide, 0.05, 0);
    ink.flow(at(b.x, b.y - 4 * s), at(b.x, b.y + 14 * s), 13 * s * p.heft, 11 * s * p.heft, hide, 0, 0.08, 0, 30);
    for (let i = 0; i < 5; i++) { const u = (i - 2) * 0.42; const l = (15 + (2 - abs(i - 2)) * 8 + this.flare * 6) * s; const r = at(b.x + sin(u) * 8 * s, b.y - 24 * s); ink.blade(r, at(r.x + sin(u) * l, r.y - cos(u) * l), 5 * s, horn, 0.1, 1, 0.25); }
    for (const [x, y, l] of [[-7, 3, 12], [6, -12, 9], [3, 10, 8]] as const) for (let k = 0; k < l * s; k++) ink.mark(b.x + x * s + sin(k * 0.8) * 1.5, b.y + y * s + k, hide.glow);
    // O farol: um olho só, com pálpebras de pedra.
    const e = this.lamp(p);
    const r = 8 * s;
    const lit = this.lit(p);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d > r) continue;
      const shut = abs(y) > r * this.iris * 0.92;
      const near = Math.hypot(x - cos(this.sweep) * 3 * s, y - sin(this.sweep) * 3 * s);
      ink.dot(e.x + x, e.y + y, d > r - 1.4 * s ? NIGHT : shut ? shade(hide, 0.3, 0.4) : near < 2.2 * s ? NIGHT : near < 4.4 * s ? as(pack('#ffffff'), GLOW) : lit);
    }
    leg(0);
    leg(2);
    this.story(ink, p, (u, v) => at(b.x + u * 11 * s, b.y + v * 18 * s));
  }
}
