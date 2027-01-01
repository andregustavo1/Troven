import { chance } from '../world/random';
import { GLOW, as, pack, shade, shaded, type Hide, type Ink, type Spot } from './ink';
import { BONE_HIDE } from './odds';
import { Flesh, NIGHT } from './flesh';
import type { Puppet } from './puppet';
import { Chain, Trail, at, below, clamp, ease, ground, lerp, mid, node, pull, span, turned, way, wrap, zone, type Zone } from './rig';

const { abs, cos, max, min, sin, PI, round, hypot } = Math;

/** Quem nada aponta para onde vai e se inclina devagar. */
abstract class Swimmer extends Flesh {
  protected c = node();
  protected dir = 0;
  settle(p: Puppet) {
    Object.assign(this.c, node(p.x, p.y));
    this.dir = p.facing > 0 ? 0 : PI;
    this.turn = p.facing;
    this.ready = true;
  }
  protected steer(dt: number, p: Puppet, rate = 6, hold = 0.35) {
    const s = p.size;
    if (!this.ready || hypot(this.c.x - p.x, this.c.y - p.y) > 90) this.settle(p);
    this.tick(dt, p, this.c, 12);
    const speed = hypot(p.vx, p.vy);
    let want = p.facing > 0 ? 0 : PI;
    if (p.dead) want = (p.facing > 0 ? 0 : PI) + PI * 0.9;
    else if (p.strike && p.strike.phase !== 'rest') want = p.strike.angle;
    else if (speed > 8) want = Math.atan2(p.vy * (1 - hold * 0.3), p.vx);
    this.dir += wrap(want - this.dir) * ease(p.strike ? rate * 3 : rate, dt);
    pull(this.c, p.x + this.quake(p), p.y + (p.mode === 'swim' ? sin(p.time * 1.5 + p.seed) * s : 0), 26, dt);
    this.flap += (2 + speed / 13 + p.fear * 6) * dt * (p.dead ? 0 : 1);
  }
  /** Do corpo para o mundo: `u` para a frente, `v` para a barriga. */
  protected H(p: Puppet, u: number, v: number): Spot {
    const s = p.size;
    const flip = cos(this.dir) < 0 ? -1 : 1;
    const q = turned(u * s, v * s * flip, this.dir);
    return at(this.c.x + q.x, this.c.y + q.y);
  }
}

/** Tesoura: duas lâminas presas por um olho. Nada fechando-se de uma vez. */
export class Shears extends Swimmer {
  private open = 0.4;
  update(dt: number, p: Puppet) {
    this.steer(dt, p, 8);
    const speed = hypot(p.vx, p.vy);
    // Abre devagar e fecha num estalo: é o que o empurra.
    const t = (this.flap / (2 * PI)) % 1;
    const swim = speed > 10 ? (t < 0.7 ? t / 0.7 : 1 - (t - 0.7) / 0.3) : 0.35 + sin(p.time * 1.4) * 0.12;
    const want = p.dead ? 0.9 : this.warn(p) ? 1.5 : this.act(p) ? (p.strike!.t < 0.35 ? 1.1 : 0) : swim * 0.75 + this.flare * 0.5;
    this.open += (want - this.open) * ease(this.act(p) ? 50 : 20, dt);
    this.eye = this.H(p, 0, 0);
    this.mouth = this.H(p, 12, 0);
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.c, 3.6 * s), span('claw', this.c, this.H(p, 15, 0), 2.6 * s), zone('tail', this.H(p, -8, 0), 4 * s)];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    for (const k of [1, -1]) {
      const use = k > 0 ? this.far : hide;
      const a = this.open * 0.5 * k;
      const tip = this.H(p, cos(a) * 17, sin(a) * 17);
      const bow = this.H(p, cos(a) * 9 - sin(a) * -1.4 * k, sin(a) * 9 + 1.6 * k);
      ink.blade(this.c, bow, 6 * s, use, 0, 0.5, 0.5);
      ink.blade(mid(this.c, bow, 0.6), tip, 5 * s, use, 0.45, 1, 0.3);
      ink.line(mid(this.c, tip, 0.3), tip, shade(k > 0 ? this.farHorn : horn, 1, 0.9));
      // Argolas do cabo, que são a cauda.
      const r = this.H(p, -cos(a * 0.8) * 8.4, -sin(a * 0.8) * 8.4 - k * 2.4);
      ink.flow(this.c, this.H(p, -4.5, -k * 1.2 - sin(a) * 4), 2.6 * s, 1.6 * s, use, 0, 0.3);
      for (let i = 0; i < 10; i++) { const g = (i / 10) * 2 * PI; ink.drop(at(r.x + cos(g) * 4 * s, r.y + sin(g) * 3 * s), 1.2 * s, use, 0.4 + 0.4 * sin(g), 0.05); }
    }
    ink.drop(this.c, 3.6 * s * p.heft, horn, 0.5);
    this.peer(ink, p, at(this.c.x - 1.3 * s, this.c.y - 1.3 * s), 2.4 * s);
    this.story(ink, p, (u, v) => this.H(p, u * 7, v * 2));
  }
}

/** Livro: duas páginas largas presas numa lombada; abre e fecha para nadar, com uma escrita que acende. */
export class Tome extends Swimmer {
  private open = 1;
  update(dt: number, p: Puppet) {
    this.steer(dt, p, 3.2, 0.8);
    const want = p.dead ? 0.7 : p.fear > 0.6 || this.warn(p) ? 0.05 : this.act(p) ? 1 : 0.62 + sin(this.flap * 0.7) * 0.34;
    this.open += (want - this.open) * ease(p.fear > 0.6 || this.act(p) ? 20 : 7, dt);
    this.eye = this.H(p, 11, 0);
    this.mouth = this.H(p, 14, 1);
    if (!p.dead) this.lights.push({ x: this.c.x, y: this.c.y, r: 38 * p.size, power: 0.2 + this.open * 0.16 + p.beat * 0.4, color: this.color.horn.glow });
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.H(p, 11, 0), 4 * s), zone('body', this.c, 13 * s, 5 * s), zone('wing', this.H(p, -1, -9 * this.open), 10 * s, 6 * s)];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const o = this.open;
    const page = (side: 1 | -1, layer: number) => {
      const use = side > 0 ? this.far : hide;
      const a = (0.12 + o * 1.15) * (1 - layer * 0.12);
      const wide = 21 * p.heft;
      const wave = (u: number) => sin(this.flap * 0.7 - u * 0.16 + layer) * 2.2 * o;
      const row = (u: number, d: number) => this.H(p, u - d * 5 + layer * 1.2, side * (sin(a) * wide * d * -1) * (1 - 0.1 * abs(u) / 12) + wave(u) * d);
      const rim = [row(12, 0), row(11, 0.55), row(7, 1), row(-4, 1.06), row(-13, 0.9), row(-14, 0)];
      const root = this.H(p, 0, 0);
      ink.poly(rim, (x, y) => shade(layer ? BONE_HIDE : use, layer ? 0.4 + side * 0.15 : clamp(hypot(x - root.x, y - root.y) / (24 * s), 0, 1), side > 0 ? 0.35 : 0.6));
      if (layer === 0) return;
      // Linhas de escrita que acendem uma de cada vez.
      for (let k = 0; k < 5; k++) for (let j = 0; j < 9; j++) { if (chance(j, k + (side + 1) * 9, p.seed) < 0.24) continue; const q = row(8 - k * 4.4, 0.2 + j * 0.075); const lit = sin(p.time * 1.6 - k * 0.9 - j * 0.12 + side) > 0.35 && !p.dead; ink.mark(q.x, q.y, lit ? horn.glow : shade(horn, 0.2, 0.3)); }
    };
    page(1, 0);
    page(1, 1);
    page(-1, 0);
    page(-1, 1);
    ink.flow(this.H(p, -14, 0), this.H(p, 12, 0), 2.4 * s, 3.4 * s, hide, 0.2, 0);
    // Fita marcadora no lugar do rabo.
    let prev = this.H(p, -14, 0);
    for (let i = 1; i < 9; i++) { const q = this.H(p, -14 - i * 3, sin(this.flap - i * 0.7) * (1 + i * 0.5)); ink.flow(prev, q, 1.5 * s, (i === 8 ? 2.4 : 1.4) * s, horn, i / 9, (i + 1) / 9); prev = q; }
    ink.flow(this.H(p, 10, 0), this.H(p, 14, 0), 4 * s, 3 * s, hide, 0.5, 1);
    for (const d of [-1, 1]) ink.blade(this.H(p, 13, d), this.H(p, 20, d * (2.4 + this.flare * 3)), 1.8 * s, horn, 0.4, 1);
    this.peer(ink, p, this.H(p, 11, -2.4), 1.9 * s);
    this.story(ink, p, (u, v) => this.H(p, u * 11, v * 12 * o));
  }
}

/** Boia: uma lanterna viva que pende da superfície, com correntes que queimam. */
export class Buoy extends Flesh {
  private c = node();
  private threads = Array.from({ length: 5 }, (_, i) => new Chain(Array.from({ length: 7 }, () => 4 + (i % 2) * 1.2)));
  private pump = 0;
  settle(p: Puppet) {
    Object.assign(this.c, node(p.x, p.y));
    for (const t of this.threads) t.nodes.length = 0;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.c.x - p.x) > 90) this.settle(p);
    this.tick(dt, p, this.c, 12);
    this.pump += (1.6 + p.fear * 5 + hypot(p.vx, p.vy) * 0.05) * dt * (p.dead ? 0 : 1);
    pull(this.c, p.x + this.quake(p), p.y + sin(this.pump) * 1.4 * s, 14, dt);
    this.threads.forEach((t, i) => {
      const u = (i - 2) / 2;
      const act = this.act(p) * (1 - abs(u) * 0.3);
      t.update(dt, at(this.c.x + u * 6 * s, this.c.y + 4 * s), (k) => PI / 2 - u * (0.12 + this.flare * 0.5) + sin(p.time * 1.3 - k * 0.55 + i) * 0.22 - clamp(p.vx * 0.01, -0.7, 0.7) * -1 + act * wrap((p.strike?.angle ?? PI / 2) - PI / 2) * 0.8, 120 + act * 700, 50 + act * 500, p.mode === 'swim' ? 4 : 120, 4, (x, y) => below(p.land, x, y) - 1);
    });
    this.eye = this.c;
    this.mouth = at(this.c.x, this.c.y + 6 * s);
    if (!p.dead) this.lights.push({ x: this.c.x, y: this.c.y, r: (40 + sin(this.pump) * 5) * s, power: 0.55 + p.beat * 0.3, color: this.color.hide.glow });
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.c, 7 * s), ...this.threads.map((t) => zone('claw', t.nodes[5] ?? this.c, 2.6 * s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const c = this.c;
    const k = 1 + sin(this.pump) * 0.12;
    this.threads.forEach((t, i) => {
      let prev = at(c.x + ((i - 2) / 2) * 6 * s, c.y + 4 * s);
      t.nodes.forEach((q, j) => {
        // Elos de corrente, um deitado e um em pé.
        const m = mid(prev, q);
        if (j % 2) ink.drop(m, 1.5 * s, i % 2 ? this.far : hide, 0.3 + j * 0.1); else ink.line(prev, q, shade(i % 2 ? this.far : hide, 0.4 + j * 0.08, 0.6));
        if (j === 6) { ink.blade(q, at(q.x - 3 * s, q.y - 2.4 * s), 1.6 * s, horn, 0.6, 1); ink.blade(q, at(q.x + 3 * s, q.y - 2.4 * s), 1.6 * s, horn, 0.6, 1); ink.dot(q.x, q.y, horn.glow); }
        prev = q;
      });
    });
    // Redoma de vidro com o miolo aceso dentro.
    const [w, h] = [8.4 * s * k * p.heft, 8 * s / k];
    for (let y = -h; y <= h * 0.55; y++) for (let x = -w; x <= w; x++) {
      const d = (x / w) ** 2 + (y / h) ** 2;
      if (d > 1) continue;
      const rib = abs(sin((x / w) * 5.2)) < 0.22;
      ink.dot(c.x + x, c.y + y, d > 0.74 || rib ? shade(hide, 0.35 + d * 0.5, y < -h * 0.3 ? 0.9 : 0.5) : ((round(c.x + x) + round(c.y + y)) & 1) ? shade(hide, 0.75, 0.9) : hide.glow);
    }
    const glow = as(pack('#fffbe8'), GLOW);
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (abs(x) + abs(y) < 3) ink.dot(c.x + x * s, c.y - s + y * s, p.dead ? NIGHT : glow);
    ink.flow(at(c.x - w, c.y + h * 0.55), at(c.x + w, c.y + h * 0.55), 1.4 * s, 1.4 * s, horn, 0.6, 0.6);
    ink.flow(at(c.x, c.y - h), at(c.x, c.y - h - 3 * s), 2.4 * s, 1.4 * s, horn, 0.4, 1);
    for (let i = 0; i < 6; i++) { const a = PI + (i / 5) * PI; ink.drop(at(c.x + cos(a) * 2.4 * s, c.y - h - 4.4 * s + sin(a) * 2.4 * s), 0.9 * s, horn, 0.8); }
    this.peer(ink, p, at(c.x - s + cos(this.aim) * 2.4 * s, c.y - s + sin(this.aim) * 2 * s), 1.6 * s, false);
    this.story(ink, p, (u, v) => at(c.x + u * w * 0.8, c.y + v * h * 0.7));
  }
}

/** Roda: uma engrenagem de barbatanas com o olho no eixo. Rola no fundo, na parede e onde mais houver o que morder. */
export class Cog extends Flesh {
  private c = node();
  private a = 0;
  private spin = 0;
  settle(p: Puppet) {
    Object.assign(this.c, node(p.x, p.y));
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || hypot(this.c.x - p.x, this.c.y - p.y) > 90) this.settle(p);
    this.tick(dt, p, this.c, 12);
    const roll = p.mode === 'cling' ? (p.vx * -p.ny + p.vy * p.nx) / (9 * s) : (p.vx / (9 * s)) * (p.mode === 'swim' ? 1.8 : 1) + p.facing * (this.warn(p) * 22 + this.act(p) * 14 + p.fear * 6);
    this.spin += ((p.dead ? 0 : roll) - this.spin) * ease(7, dt);
    this.a += this.spin * dt;
    const lift = p.mode === 'swim' || p.mode === 'air' ? 0 : p.dead ? 3 : 9.4;
    pull(this.c, p.x + p.nx * lift * s + this.quake(p), p.y + p.ny * lift * s, 30, dt);
    this.stepped = p.mode !== 'swim' && Math.floor(this.a * 1.6) !== Math.floor((this.a - this.spin * dt) * 1.6);
    this.eye = this.c;
    this.mouth = this.c;
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.c, 3.4 * s), zone('shell', this.c, 9 * s)];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const c = this.c;
    const n = 9;
    const flat = p.dead ? 0.35 : 1;
    for (let i = 0; i < n; i++) {
      const a = this.a + (i / n) * 2 * PI;
      const lag = -clamp(this.spin * 0.05, -0.7, 0.7);
      const root = at(c.x + cos(a) * 6 * s, c.y + sin(a) * 6 * s * flat);
      const l = (11.4 + this.flare * 3) * s;
      ink.blade(root, at(c.x + cos(a + lag) * l, c.y + sin(a + lag) * l * flat), 4.6 * s, i % 2 ? hide : this.far, 0.35, 1, 0.6);
    }
    for (let i = 0; i < 20; i++) { const a = this.a + (i / 20) * 2 * PI; ink.drop(at(c.x + cos(a) * 6 * s, c.y + sin(a) * 6 * s * flat), 1.8 * s * p.heft, hide, 0.1 + (i % 2) * 0.15); }
    for (let i = 0; i < 4; i++) { const a = -this.a * 0.6 + (i / 4) * 2 * PI; ink.line(c, at(c.x + cos(a) * 5 * s, c.y + sin(a) * 5 * s * flat), shade(horn, 0.6, 0.5), s > 1.4 ? 2 : 1); }
    ink.drop(c, 3.6 * s, horn, 0.7);
    this.peer(ink, p, at(c.x - 1.3 * s + cos(this.aim) * s, c.y - 1.3 * s + sin(this.aim) * s), 2.4 * s);
    this.story(ink, p, (u, v) => way2(c, this.a + u * 3, (5.5 + v) * s));
  }
}
const way2 = (c: Spot, a: number, l: number) => { const q = way(a, l); return at(c.x + q.x, c.y + q.y); };

/** Colar: contas vivas num fio só. Cada uma tem o seu olho, e quem apanha solta uma. */
export class Beads extends Flesh {
  private trail = new Trail();
  private beads: { x: number; y: number }[] = [];
  private out: { x: number; y: number; nx: number; ny: number }[] = [];
  winds() { return true; }
  settle(p: Puppet) {
    this.trail.reset(Array.from({ length: 12 }, (_, i) => ({ x: p.x - p.facing * i * 6 * p.size, y: p.y, nx: 0, ny: -1 })));
    this.ready = true;
    this.beads = [];
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || (this.beads[0] && hypot(this.beads[0].x - p.x, this.beads[0].y - p.y) > 90)) this.settle(p);
    this.tick(dt, p, at(p.x, p.y), 12);
    this.trail.push(p.x, p.y, 0, -1, 80 * s);
    const n = max(3, round(4 + p.life * 6));
    // Junta-se numa roda para se proteger.
    const ring = clamp(max(p.fear > 0.5 ? 1 : 0, p.lie, this.flare * 0.8), 0, 1);
    this.trail.sample(p.x, p.y, 0, -1, Array.from({ length: n }, (_, i) => i * 6.4 * s), this.out);
    this.beads.length = min(this.beads.length, n);
    this.out.forEach((q, i) => {
      const w = sin(this.stride * 2.4 + p.time * 2 - i * 0.8) * 2.4 * s * (p.dead ? 0 : 1);
      const a = p.time * 1.2 + (i / n) * 2 * PI;
      const r = (n * 6.4 * s) / (2 * PI);
      const to = at(lerp(q.x, p.x + cos(a) * r, ring) + this.quake(p), lerp(q.y + w, p.y + sin(a) * r, ring));
      const b = this.beads[i];
      if (!b) this.beads[i] = to; else { const k = ease(i ? 14 : 40, dt); b.x += (to.x - b.x) * k; b.y += (to.y - b.y) * k; }
    });
    this.eye = this.beads[0]!;
    this.mouth = this.beads[0]!;
    if (!p.dead) this.beads.forEach((b, i) => { if (i % 3 === 0) this.lights.push({ x: b.x, y: b.y, r: 15 * s, power: 0.18 + 0.12 * sin(p.time * 3 - i) + p.beat * 0.4, color: this.color.hide.glow }); });
  }
  zones(p: Puppet): Zone[] {
    return this.beads.map((b, i) => zone(i ? 'body' : 'head', b, 3.4 * p.size));
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    for (let i = this.beads.length - 1; i > 0; i--) ink.line(this.beads[i]!, this.beads[i - 1]!, shade(horn, 0.5, 0.6));
    for (let i = this.beads.length - 1; i >= 0; i--) {
      const b = this.beads[i]!;
      const r = (i ? 3.1 - i * 0.08 : 4.2) * s * p.heft;
      const t = i ? 0.35 + 0.35 * sin(p.time * 3 - i * 0.9) : 0.85;
      ink.drop(b, r, i % 2 ? horn : hide, p.dead ? 0.1 : t);
      ink.dot(b.x - r * 0.4, b.y - r * 0.5, pack('#ffffff'));
      this.peer(ink, p, at(b.x - 0.5, b.y - 0.4), i ? 1 : 2 * s, i === 0);
    }
    const h = this.beads[0]!;
    for (const d of [-0.6, 0.6]) { const a = this.aim + d; ink.blade(at(h.x + cos(a) * 3 * s, h.y + sin(a) * 3 * s), at(h.x + cos(a) * (6.6 + this.gape * 3) * s, h.y + sin(a) * (6.6 + this.gape * 3) * s), 1.8 * s, horn, 0.6, 1); }
    this.story(ink, p, (u, v) => { const b = this.beads[round(abs(u) * (this.beads.length - 1))]!; return at(b.x + v * 2, b.y + u * 2); });
  }
}

/** Cardume: folhas que nadam juntas e viram uma forma só quando alguém chega perto. */
export class Shoal extends Flesh {
  private fish: { x: number; y: number; vx: number; vy: number; k: number }[] = [];
  winds() { return true; }
  settle(p: Puppet) {
    this.fish = Array.from({ length: 14 }, (_, i) => ({ x: p.x + (chance(i, 1, p.seed) - 0.5) * 26, y: p.y + (chance(i, 2, p.seed) - 0.5) * 18, vx: p.facing * 10, vy: 0, k: chance(i, 3, p.seed) }));
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || hypot(this.fish[0]!.x - p.x, this.fish[0]!.y - p.y) > 140) this.settle(p);
    this.tick(dt, p, at(p.x, p.y), 12);
    const n = max(1, Math.ceil(p.life * 14));
    if (this.fish.length > n) this.fish.length = n;
    // Assustadas, formam um bicho só, grande e de olho enorme.
    const one = this.flare > 0.35 || p.fear > 0.6;
    this.fish.forEach((f, i) => {
      const t = i / 14;
      let to: Spot;
      if (one) { const a = t * 2 * PI; to = at(p.x + cos(a) * 15 * s - (cos(a) < -0.6 ? p.facing * 6 * s : 0), p.y + sin(a) * 9 * s); if (i === 0) to = at(p.x + p.facing * 6 * s, p.y - 3 * s); }
      else { const a = p.time * (0.8 + f.k * 0.6) + i * 2.4; to = at(p.x + cos(a) * (9 + f.k * 17) * s, p.y + sin(a * 1.3) * (4 + f.k * 13) * s); }
      const gain = one ? 90 : 26;
      f.vx += ((to.x - f.x) * gain - f.vx * 6 + p.vx * 6) * dt;
      f.vy += ((to.y - f.y) * gain - f.vy * 6 + p.vy * 6 + (p.mode === 'swim' ? 0 : 500)) * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (p.mode !== 'swim') f.y = min(f.y, ground(p.land, f.x, f.y, 10, 30) - 1);
    });
    this.eye = this.fish[0]!;
    this.mouth = this.fish[0]!;
  }
  zones(p: Puppet): Zone[] {
    return this.fish.map((f, i) => zone(i ? 'body' : 'head', f, 3 * p.size, 2 * p.size));
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    this.fish.forEach((f, i) => {
      const a = hypot(f.vx, f.vy) > 6 ? Math.atan2(f.vy, f.vx) : p.facing > 0 ? 0 : PI;
      const l = (4.4 + f.k * 2.6) * s;
      const use: Hide = i % 3 === 1 ? horn : i % 3 === 2 ? this.far : hide;
      const [h, t] = [at(f.x + cos(a) * l * 0.6, f.y + sin(a) * l * 0.6), at(f.x - cos(a) * l * 0.7, f.y - sin(a) * l * 0.7)];
      const w = sin(p.time * 9 + i * 1.7) * 1.4 * s;
      ink.blade(h, t, 3.6 * s, use, 0.3, 0.9, 0.45);
      ink.line(h, t, shade(use, 0.2, 0.3));
      for (const d of [-0.7, 0.7]) ink.line(t, at(t.x - cos(a + d) * 2.6 * s - sin(a) * w * 0.4, t.y - sin(a + d) * 2.6 * s + cos(a) * w * 0.4), shade(use, 1, 0.7));
      ink.dot(h.x - cos(a) * 1.6, h.y - sin(a) * 1.6 - 0.5, this.lit(p));
    });
  }
}

/** Ilhota: uma ilha que respira. Boia com um pedaço de terra nas costas e as pás de fora. */
export class Islet extends Swimmer {
  update(dt: number, p: Puppet) {
    this.steer(dt, p, 1.6, 1);
    // Fica sempre de pé.
    this.dir = p.dead ? 0.35 : clamp(p.vy * 0.004, -0.15, 0.15) * (p.facing > 0 ? 1 : -1) + (p.facing > 0 ? 0 : PI);
    this.eye = this.H(p, 34, 6);
    this.mouth = this.H(p, 40, 10);
    if (!p.dead) this.lights.push({ x: this.c.x, y: this.c.y - 20 * p.size, r: 42 * p.size, power: 0.16 + p.beat * 0.3, color: this.color.horn.glow });
  }
  /** Onde alguém pode se sentar. */
  seat(p: Puppet) {
    return this.H(p, 2, -13);
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.H(p, 34, 7), 8 * s, 7 * s), zone('shell', this.H(p, 0, -3), 27 * s, 10 * s), zone('body', this.H(p, 0, 9), 20 * s, 6 * s)];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const f = this.f;
    const paddle = (u: number, k: number, use: Hide) => { const a = sin(this.flap * 0.7 + k) * 0.6; const r = this.H(p, u, 8); const e = this.H(p, u - 9 + sin(a) * 9, 20 + cos(a) * 5); ink.blade(r, e, 10 * s, use, 0.2, 0.9, 0.6); };
    paddle(18, 0.6, this.far);
    paddle(-14, 2, this.far);
    const tail = this.H(p, -30, 8);
    ink.blade(this.H(p, -22, 5), at(tail.x - f * 8 * s, tail.y + sin(this.flap * 0.5) * 4 * s), 8 * s, hide, 0.2, 0.9, 0.5);
    // Barriga mole embaixo, terra em cima.
    ink.flow(this.H(p, -18, 7), this.H(p, 18, 7), 8 * s, 9 * s, hide, 0.05, 0.1);
    const n = 17;
    const top = Array.from({ length: n }, (_, i) => { const u = (i / (n - 1) - 0.5) * 2; return this.H(p, u * 28, 4 - Math.sqrt(1 - u * u * 0.98) * (15 + chance(i, 4, p.seed) * 4) * p.heft); });
    ink.poly([...top, this.H(p, 27, 8), this.H(p, -27, 8)], (x, y) => { const d = y - (this.c.y - 11 * s); return d < 3 * s ? shade(horn, 0.35 + chance(Math.floor(x / 2), 1, p.seed) * 0.3, 0.7) : shade(ROCK, chance(Math.floor(x / 4), Math.floor(y / 3), p.seed), 0.6 - d / (40 * s)); });
    for (let i = 0; i < 13; i++) { const q = top[2 + i]!; const l = (3 + chance(i, 8, p.seed) * 5) * s; ink.blade(q, at(q.x + sin(p.time * 1.3 + i) * 1.5 * (1 + p.wind), q.y - l), 1.8 * s, horn, 0.3, 0.8); }
    // Uma árvore torta com frutas de luz.
    const root = top[6]!;
    const crown = at(root.x - f * 5 * s + sin(p.time * 0.8) * (1 + p.wind), root.y - 17 * s);
    this.tube(ink, root, at(root.x + f * 4 * s, root.y - 9 * s), crown, 2.2 * s, 1.1 * s, ROCK, 0.5, 0.2, 5);
    for (let i = 0; i < 7; i++) { const a = -PI + (i / 6) * PI; const e = at(crown.x + cos(a) * 12 * s, crown.y + sin(a) * 5 * s + 3 * s + sin(p.time * 1.4 + i) * s); ink.blade(crown, e, 4 * s, horn, 0.3, 0.95); if (i % 2) { const b = at(e.x, e.y + 2 * s); ink.drop(b, 1.3 * s, horn, 1); ink.dot(b.x, b.y, horn.glow); } }
    // Cabeça velha e mansa na frente.
    this.tube(ink, this.H(p, 20, 7), this.H(p, 27, 11), this.H(p, 33, 7), 6 * s, 5.4 * s, hide, 0.1, 0.45, 5);
    ink.flow(this.H(p, 32, 7), this.H(p, 38, 9), 6 * s, 4.6 * s, hide, 0.45, 0.8);
    const lip = this.H(p, 41, 10 + this.gape * 4);
    ink.line(this.H(p, 34, 11), lip, NIGHT);
    for (const d of [0, 3, 6]) { const q = this.H(p, 37 - d, 12); ink.blade(q, at(q.x + sin(p.time * 1.2 + d) * 2, q.y + 7 * s), 1.6 * s, horn, 0.3, 0.8); }
    this.peer(ink, p, this.H(p, 34, 3.4), 2 * s);
    paddle(20, 0, hide);
    paddle(-12, 1.4, hide);
    this.story(ink, p, (u, v) => this.H(p, u * 22, v * 8 + 4));
  }
}
const ROCK = shaded(BONE_HIDE, 0.55);
