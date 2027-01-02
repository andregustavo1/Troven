import { chance } from '../world/random';
import { GLOW, as, pack, shade, type Ink, type Spot } from './ink';
import { BONE_HIDE } from './odds';
import { Flesh, NIGHT } from './flesh';
import type { Puppet } from './puppet';
import { Chain, Foot, at, below, clamp, ease, ground, knee, lerp, mid, node, pull, turned, wrap, zone, type Zone } from './rig';

const { abs, cos, max, min, sin, PI, round, hypot } = Math;

/** Véu: uma cortina de fios de luz que atravessa a noite sem pressa. Perto dela, ninguém briga. */
export class Veil extends Flesh {
  private c = node();
  private lag: number[] = Array.from({ length: 15 }, () => 0);
  settle(p: Puppet) {
    Object.assign(this.c, node(p.x, p.y));
    this.lag.fill(p.y);
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.c.x - p.x) > 200) this.settle(p);
    this.tick(dt, p, this.c, 30);
    pull(this.c, p.x + this.quake(p), p.y + sin(p.time * 0.7) * 3 * s, 6, dt);
    this.lag.forEach((v, i) => { this.lag[i] = v + ((i ? this.lag[i - 1]! : this.c.y) - v) * ease(7, dt); });
    this.eye = at(this.c.x + this.f * 3 * s, this.c.y);
    this.mouth = this.eye;
    if (p.dead) return;
    for (let i = 0; i < 4; i++) { const q = this.ridge(p, 2 + i * 4); this.lights.push({ x: q.x, y: q.y + 26 * s, r: 58 * s, power: 0.42 + sin(p.time * 0.9 + i) * 0.08, color: i % 2 ? this.color.horn.glow : this.color.hide.glow }); }
  }
  /** O dorso: uma onda que atrasa da cabeça para trás. */
  private ridge(p: Puppet, i: number): Spot {
    const s = p.size;
    return at(this.c.x - this.f * i * 7 * s, this.lag[min(14, i)]! + sin(p.time * 0.9 - i * 0.45) * (1.5 + i * 0.45) * s);
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.c, 7 * s), ...[3, 7, 11].map((i) => zone('body', this.ridge(p, i), 12 * s, 5 * s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    // Fios e pano em pontilhado: dá para ver através.
    for (let i = 14; i >= 0; i--) {
      const [a, b] = [this.ridge(p, i), this.ridge(p, i + 1)];
      const long = (34 + 26 * sin((i / 14) * PI) + chance(i, 1, p.seed) * 14) * s;
      const n = 3;
      for (let j = 0; j < n; j++) {
        const q = mid(a, b, j / n);
        const use = (i * 3 + j) % 4 === 0 ? horn : hide;
        for (let k = 0; k < long; k++) {
          const t = k / long;
          const x = q.x + sin(p.time * 1.1 - t * 3.4 - i * 0.4) * (2 + t * 7) * s - p.vx * t * 0.18;
          const y = q.y + k;
          const dim = p.dead || sin(p.time * 1.6 - t * 5 - i * 0.3) < -0.2;
          if (t < 0.55 ? ((round(x) + round(y)) & 1) === 0 : ((round(y) + i) % 3) !== 0) ink.dot(x, y, dim ? shade(use, 1 - t * 0.6, 0.4) : as(shade(use, 1 - t * 0.35, 0.8), GLOW));
        }
        if (j === 0) { const e = at(q.x + sin(p.time * 1.1 - 3.4 - i * 0.4) * 9 * s - p.vx * 0.18, q.y + long); ink.drop(e, 1.6 * s, use, 1); ink.dot(e.x, e.y, use.glow); }
      }
      ink.flow(a, b, (4.4 - i * 0.22) * s, (4.2 - i * 0.22) * s, hide, 0.1 + i * 0.05, 0.15 + i * 0.05, 0.05, i * 7);
    }
    const c = this.c;
    const f = this.f;
    ink.flow(at(c.x - f * 3 * s, c.y), at(c.x + f * 5 * s, c.y + s), 6 * s, 4.4 * s, hide, 0.2, 0.7);
    for (let i = 0; i < 5; i++) { const a = -PI / 2 - f * (0.1 + i * 0.36); const l = (15 - abs(i - 2) * 2 + this.flare * 4) * s; this.tube(ink, at(c.x - f * i * s, c.y - 3 * s), at(c.x + cos(a) * l * 0.6, c.y + sin(a) * l * 0.8 - 3 * s), at(c.x + cos(a - f * 0.35) * l, c.y + sin(a - f * 0.35) * l), 1.4 * s, 0.8 * s, horn, 0.3, 1, 4); const e = at(c.x + cos(a - f * 0.35) * l, c.y + sin(a - f * 0.35) * l); ink.dot(e.x, e.y, horn.glow); }
    for (const v of [-1.6, 1.4]) this.peer(ink, p, at(c.x + f * 4 * s - 0.5, c.y + v * s), 1.4 * s);
    this.story(ink, p, (u, v) => { const q = this.ridge(p, round((u * 0.5 + 0.5) * 12)); return at(q.x, q.y + v * 3); });
  }
}

/** Eclipse: um disco negro com uma coroa que gira. Onde ele passa, o dia acaba. */
export class Eclipse extends Flesh {
  private c = node();
  private a = 0;
  private lid = 0;
  private threads = Array.from({ length: 7 }, (_, i) => new Chain(Array.from({ length: 8 }, () => 7 + (i % 3) * 1.6)));
  settle(p: Puppet) {
    Object.assign(this.c, node(p.x, p.y));
    for (const t of this.threads) t.nodes.length = 0;
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.c.x - p.x) > 200) this.settle(p);
    this.tick(dt, p, this.c, 40);
    const w = this.warn(p);
    const act = this.act(p);
    this.a += (0.18 + this.flare * 1.4 + w * 2.6) * dt * (p.dead ? 0 : 1);
    this.lid += ((p.dead ? 0.1 : p.lie > 0.5 ? 0 : max(0.25, w, act * 1.2, p.look ? 0.7 : 0)) - this.lid) * ease(w || act ? 16 : 3, dt);
    pull(this.c, p.x + this.quake(p) + cos(this.aim) * (act * 26 - w * 10) * s, p.y + sin(p.time * 0.6 + p.seed) * 4 * s + sin(this.aim) * (act * 26 - w * 10) * s, act ? 12 : 5, dt, 0.8);
    this.threads.forEach((t, i) => {
      const u = (i - 3) / 3;
      const grab = p.strike?.kind === 'grab' && act ? 1 : 0;
      t.update(dt, at(this.c.x + u * 19 * s, this.c.y + (24 - abs(u) * 9) * s), (k) => PI / 2 + u * -0.18 + sin(p.time * 0.9 - k * 0.5 + i * 1.7) * 0.3 + grab * wrap((p.strike?.angle ?? 0) - PI / 2) * 0.9 - clamp(p.vx * -0.006, -0.6, 0.6), 90 + grab * 1200, 40 + grab * 800, 30, 3.2, (x, y) => below(p.land, x, y) - 1);
    });
    this.eye = at(this.c.x + cos(this.aim) * 9 * s, this.c.y + sin(this.aim) * 7 * s);
    this.mouth = this.c;
    if (!p.dead) for (let i = 0; i < 6; i++) { const g = this.a + (i / 6) * 2 * PI; this.lights.push({ x: this.c.x + cos(g) * 36 * s, y: this.c.y + sin(g) * 36 * s, r: 30 * s, power: 0.26 + this.flare * 0.2, color: this.color.hide.glow }); }
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [...(this.lid > 0.3 ? [zone('head', this.eye, 9 * s)] : []), zone('shell', this.c, 25 * s), ...this.threads.map((t) => zone('arm', t.nodes[6] ?? this.c, 4 * s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const c = this.c;
    this.threads.forEach((t, i) => {
      const u = (i - 3) / 3;
      let prev = at(c.x + u * 19 * s, c.y + (20 - abs(u) * 9) * s);
      t.nodes.forEach((q, k) => { ink.flow(prev, q, (2.8 - k * 0.24) * s, (2.6 - k * 0.24) * s, i % 2 ? this.far : horn, k * 0.1, 0.1 + k * 0.1); prev = q; });
      for (const d of [-0.6, 0, 0.6]) ink.blade(prev, at(prev.x + sin(d) * 6 * s, prev.y + cos(d) * 6 * s), 1.6 * s, hide, 0.7, 1);
    });
    // Coroa: lâminas de luz de tamanhos diferentes, girando.
    const n = 22;
    for (let i = 0; i < n; i++) { const a = this.a + (i / n) * 2 * PI; const l = (31 + chance(i, 1, p.seed) * 13 + this.flare * 9 + sin(p.time * 2 + i * 1.9) * 2) * s; const b = at(c.x + cos(a) * 23 * s, c.y + sin(a) * 23 * s); ink.blade(b, at(c.x + cos(a) * l, c.y + sin(a) * l), 6 * s, hide, i % 2 ? 0.75 : 1, 0.35, 0.2); if (!p.dead) ink.line(b, at(c.x + cos(a) * l * 0.86, c.y + sin(a) * l * 0.86), as(shade(hide, 1, 0.9), GLOW)); }
    const r = 25 * s * p.heft;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = hypot(x, y);
      if (d > r) continue;
      const g = Math.atan2(y, x) - this.a * 0.4;
      const ring = abs(d / r - 0.72) < 0.03 && sin(g * 9) > -0.3;
      ink.dot(c.x + x, c.y + y, d > r - 1.6 * s ? (p.dead ? shade(hide, 0.4, 0.4) : hide.glow) : ring ? shade(horn, 0.35, 0.3) : chance(Math.floor((c.x + x) / 2), Math.floor((c.y + y) / 2), 5) > 0.985 && !p.dead ? as(pack('#d8d0ff'), GLOW) : NIGHT);
    }
    // A fenda se abre num olho só.
    const e = this.eye;
    const [ew, eh] = [15 * s, 9 * s * this.lid];
    for (let y = -eh; y <= eh; y++) for (let x = -ew; x <= ew; x++) {
      if ((x / ew) ** 2 + (y / max(0.6, eh)) ** 2 > 1) continue;
      const d = hypot(x - cos(this.aim) * 3 * s, (y - sin(this.aim) * 2 * s) * 1.1);
      ink.dot(e.x + x, e.y + y, d < 2.6 * s ? NIGHT : d < 6 * s ? this.lit(p) : d < 7.4 * s ? as(pack('#ffffff'), GLOW) : hide.glow);
    }
    this.story(ink, p, (u, v) => at(c.x + u * 17 * s, c.y + v * 17 * s));
  }
}

/** Capote: gente miúda de capa de palha e braços finos. Faz lança, acende lanterna, troca e se vinga em bando. */
export class Cloak extends Flesh {
  private c = node();
  private feet = [new Foot(), new Foot()];
  private straw: number[] = Array.from({ length: 12 }, () => 0);
  private strawV: number[] = Array.from({ length: 12 }, () => 0);
  /** Para onde aponta o que ele tem na mão. */
  grip = { x: 0, y: 0, a: 0 };
  private other: Spot = at(0, 0);
  private back = 0;
  settle(p: Puppet) {
    Object.assign(this.c, node(p.x, p.y - 15 * p.size));
    this.feet.forEach((f, i) => f.set(p.x + (i ? -3 : 3), p.y));
    this.turn = p.facing;
    this.grip = { x: p.x, y: p.y - 12, a: 0 };
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.c.x - p.x) > 90) this.settle(p);
    this.tick(dt, p, this.c, 7);
    const w = this.warn(p);
    const act = this.act(p);
    const was = this.c.vx;
    pull(this.c, p.x + this.quake(p) + p.facing * (act * 4 - w * 3) * s, p.y - (p.dead ? 5 : 15 - p.crouch * 5 - p.lie * 6 + this.flare * 1.5) * s - abs(sin(this.stride)) * min(1, abs(p.vx) / 40) * 1.4 * s, 20, dt);
    // Cada tira de palha balança no seu tempo.
    this.straw.forEach((v, i) => { this.strawV[i] = this.strawV[i]! + ((-v * 90 - this.strawV[i]! * 5) - (this.c.vx - was) * 0.9 - p.vx * 0.32 + sin(p.time * 2 + i) * (2 + p.wind * 6)) * dt; this.straw[i] = clamp(v + this.strawV[i]! * dt, -1.1, 1.1); });
    this.feet.forEach((f, i) => {
      if (p.mode !== 'ground' || p.dead) { f.hang(dt, at(this.c.x + (i ? -2.4 : 2.4) * s + (p.mode === 'climb' ? 0 : -p.vx * 0.02), this.c.y + (p.dead ? 4 : 13) * s + sin(p.time * 7 + i * PI) * (p.mode === 'climb' ? 3 : 1) * s), 18); return; }
      const x = p.x + (i ? -2.6 : 2.6) * s * this.turn + clamp(p.vx * 0.1, -7 * s, 7 * s);
      f.step(dt, at(x, ground(p.land, x, p.y)), (2.6 + abs(p.vx) * 0.035) * s, this.feet[1 - i]!.swing >= 1, lerp(0.16, 0.085, clamp(abs(p.vx) / 110, 0, 1)), 3 * s);
      if (f.stepped) this.stepped = true;
    });
    const f = p.facing;
    const { strike } = p;
    this.back += ((w ? 1 : act ? -1 : 0) - this.back) * ease(act ? 40 : 18, dt);
    const rest = f > 0 ? -1.15 : PI + 1.15;
    const a = strike && strike.phase !== 'rest' ? strike.angle : p.raise > 0.4 ? (f > 0 ? -0.35 : PI + 0.35) : rest;
    this.grip.a += wrap(a - this.grip.a) * ease(strike ? 26 : 10, dt);
    const reach = (strike ? 6 - this.back * 7 : 6) * s;
    const hand = at(this.c.x + f * 3 * s + cos(strike ? this.grip.a : f > 0 ? 0.3 : PI - 0.3) * reach, this.c.y + 1 * s + sin(strike ? this.grip.a : 0.3) * reach - (w ? 4 : 0) * s);
    this.grip.x += (hand.x - this.grip.x) * ease(32, dt);
    this.grip.y += (hand.y - this.grip.y) * ease(32, dt);
    const ask = p.beat > 0.3 || p.open > 0.4;
    const o = ask ? at(this.c.x + f * 10 * s, this.c.y - 4 * s + sin(p.time * 6) * 2 * s) : p.fear > 0.5 ? at(this.c.x + f * 4 * s, this.c.y - 6 * s) : at(this.c.x - f * 6 * s, this.c.y + 5 * s + sin(this.stride) * 1.5 * s);
    const k = ease(16, dt);
    this.other = at(lerp(this.other.x || o.x, o.x, k), lerp(this.other.y || o.y, o.y, k));
    this.hand = this.grip;
    this.eye = at(this.c.x + f * 2 * s, this.c.y - 6 * s);
    this.mouth = at(this.c.x + f * 3 * s, this.c.y - 3 * s);
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', at(this.c.x + this.f * s, this.c.y - 6 * s), 4.6 * s, 4.4 * s), zone('body', at(this.c.x, this.c.y + 4 * s), 5.6 * s, 6.4 * s)];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const f = this.f;
    const c = this.c;
    const limb = (a: Spot, b: Spot, bend: number, use = hide) => { const l = 7.6 * s; const j = knee(a, b, l, l, bend); ink.line(a, j, shade(use, 0.1, 0.5), s > 1.4 ? 2 : 1); ink.line(j, b, shade(use, 0.4, 0.6), s > 1.4 ? 2 : 1); for (const d of [-1, 0, 1]) ink.dot(b.x + d, b.y - (d ? 0 : 1), shade(use, 1, 0.7)); };
    limb(at(c.x - f * 3 * s, c.y - 1 * s), this.other, f, this.far);
    for (const i of [1, 0]) limb(at(c.x + (i ? -1.6 : 1.6) * s * f, c.y + 7 * s), this.feet[i]!, -f, i ? this.far : hide);
    // Capa: três camadas de palha, da barra para o ombro.
    for (let row = 0; row < 3; row++) for (let i = 0; i < 12; i++) {
      const u = (i / 11 - 0.5) * 2;
      const top = at(c.x + u * (2.4 + row * 0.5) * s, c.y - (3 - (2 - row) * -2.2 + 1) * s + (2 - row) * 3.6 * s);
      const l = (row === 0 ? 8.4 : 8) * s * (0.85 + chance(i, row, p.seed) * 0.3);
      const a = PI / 2 - u * (0.42 + this.flare * 0.35) - this.straw[i]! * 0.4 - u * 0.15;
      ink.blade(top, at(top.x + cos(a) * l + u * 1.8 * s * p.heft, top.y + sin(a) * l), 2.4 * s, horn, 0.15 + row * 0.15, 0.5 + chance(i, row + 5, p.seed) * 0.5, 0.5);
    }
    // Capuz em ponta e a máscara de casca, com dois olhos acesos.
    const h = at(c.x + f * 1.2 * s + this.lean * 3, c.y - 6.4 * s);
    const g = clamp(sin(this.aim) * 0.3, -0.3, 0.3) * f + this.lean;
    const T = (u: number, v: number) => { const q = turned(u * f * s, v * s, g); return at(h.x + q.x, h.y + q.y); };
    ink.poly([T(-5, 4), T(-5.4, -1), T(-3.4, -5.5), T(-6.5 - this.flare * 2, -10.5), T(1, -6.4), T(5, -2.4), T(5.4, 2), T(3, 5)], (x, y) => shade(horn, 0.2 + chance(Math.floor(x / 2), Math.floor(y), p.seed) * 0.3, 0.75 - (y - h.y) / (14 * s)));
    ink.poly([T(-1.4, -3.4), T(4.4, -3), T(4.8, 1), T(2.4, 4.4), T(-0.8, 3)], (_, y) => shade(BONE_HIDE, 0.55, 0.7 - (y - h.y) / (10 * s)));
    for (const u of [0.4, 3.2]) this.peer(ink, p, T(u, -1.4), 1.2 * s, false);
    if (this.gape > 0.2) ink.line(T(1, 2.4), T(3, 2.4), NIGHT);
    for (let i = 0; i < 3; i++) { const q = T(-1 + i * 1.6, -3.4); ink.mark(q.x, q.y, hide.tip); }
    limb(at(c.x + f * 2.6 * s, c.y - 1.4 * s), this.grip, -f);
    this.story(ink, p, (u, v) => at(c.x + u * 5 * s, c.y + 3 * s + v * 5 * s));
  }
}
