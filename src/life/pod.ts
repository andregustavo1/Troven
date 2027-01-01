import { BROKEN } from '../living';
import { chance } from '../world/random';
import { GLOW, as, blend, pack, shade, shaded, type Hide, type Ink, type Spot } from './ink';
import { GLOWS, type Glow, type Puppet, type Rig } from './puppet';
import { Chain, Foot, at, below, clamp, ease, ground, knee, lerp, mid, node, pull, turned, way, wrap, zone, type Zone } from './rig';

/**
 * Os pequenos de corpo redondo: um saco vivo sobre patinhas, com alguma coisa no lugar da cabeça.
 * `lume` tem uma flor de luz; `bule`, um bico que esguicha; `corneta`, uma boca de som; `fole` é uma sanfona que infla;
 * `elo` é uma bola que morde a de trás; `cilio` é um olho que voa batendo os cílios.
 */
export interface PodShape {
  kind: 'lume' | 'bule' | 'corneta' | 'fole' | 'elo' | 'cilio';
  body: readonly [wide: number, tall: number];
  legs: number;
  foot: number;
  neck: number;
  head: number;
}
export interface PodColor { hide: Hide; horn: Hide; eye: string; outline?: string }

const { abs, cos, max, min, sin, PI, round } = Math;
const NIGHT = pack('#07050c');

export class Pod implements Rig {
  mouth: Spot = at(0, 0);
  eye: Spot = at(0, 0);
  hand: Spot | null = null;
  stepped = false;
  flapped = false;
  lights: Glow[] = [];
  private body = node();
  private squash = 0;
  private squashV = 0;
  private lean = 0;
  private feet = [new Foot(), new Foot()];
  private neck: Chain;
  private turn = 1;
  /** Pétalas, tampa, sanfona ou pálpebra: quanto está aberto. */
  private open = 0.5;
  private puff = 0;
  private flap = 0;
  private stride = 0;
  private blink = 2;
  private aim = 0;
  private ready = false;
  private readonly far: Hide;

  constructor(readonly shape: PodShape, readonly color: PodColor) {
    this.neck = new Chain(Array.from({ length: 5 }, () => max(0.1, shape.neck) / 5));
    this.far = shaded(color.hide);
  }

  settle(p: Puppet) {
    const c = this.center(p);
    Object.assign(this.body, { x: c.x, y: c.y, vx: 0, vy: 0 });
    this.feet.forEach((f, i) => f.set(p.x + (i ? -1 : 1) * this.shape.body[0] * 0.4 * p.size, p.y));
    this.neck.nodes.length = 0;
    this.turn = p.facing;
    this.ready = true;
  }

  private center(p: Puppet) {
    const { shape } = this;
    const s = p.size;
    const [, tall] = shape.body;
    const solid = p.mode === 'ground';
    const legs = solid ? shape.legs * s * (1 - p.crouch * 0.6) * (1 - p.lie) * (p.dead ? 0 : 1) : 0;
    const { strike } = p;
    const push = strike ? (strike.phase === 'warn' ? -min(1, strike.age / 0.1) * 2.4 : strike.phase === 'act' ? 4 : 1) * s : 0;
    const hop = solid && !p.dead ? abs(sin(this.stride)) * min(1, abs(p.vx) / 40) * (shape.kind === 'elo' ? 3.4 : 1.3) * s : 0;
    return at(p.x + p.facing * push, p.y - (solid ? legs + tall * s * (p.dead ? 0.7 : 0.92) : 0) - hop - (p.mode === 'fly' ? sin(p.time * 2.2 + p.seed) * 1.3 * s : 0));
  }

  update(dt: number, p: Puppet) {
    const { shape, body } = this;
    const s = p.size;
    if (!this.ready || Math.hypot(body.x - p.x, body.y - p.y) > 90 * s + 40) this.settle(p);
    const speed = Math.hypot(p.vx, p.vy);
    this.stride += (abs(p.vx) / ((shape.legs * 0.9 + 3) * s)) * dt;
    this.turn += (p.facing - this.turn) * ease(12, dt);
    const c = this.center(p);
    const quake = p.shake ? sin(p.time * 60) * 2.2 * s * p.shake : p.fear > 0.55 ? sin(p.time * 46) * 0.55 * s : 0;
    const vy = body.vy;
    pull(body, c.x + quake, c.y, 30 / Math.sqrt(max(0.7, s)), dt);
    // O corpo é um saco de água: achata, estica e volta tremendo.
    const kick = clamp((body.vy - vy) * 0.0016, -0.4, 0.4) + (p.wince > 0 ? 0.02 : 0);
    this.squashV += (-this.squash * 420 - this.squashV * 13) * dt + kick * 5;
    this.squash = clamp(this.squash + this.squashV * dt, -0.35, 0.35);
    const tilt = clamp(p.vx * 0.0022, -0.35, 0.35) + (p.stun > 0 ? sin(p.time * 9) * 0.3 : 0) + (p.dead ? p.facing * 1.2 : 0);
    this.lean += (tilt - this.lean) * ease(9, dt);

    const { strike } = p;
    const warn = strike?.phase === 'warn' ? min(1, strike.age / 0.1) : 0;
    const act = strike?.phase === 'act' ? 1 : 0;
    // Aberto é calma e curiosidade; o medo fecha; a raiva escancara.
    const want = p.dead ? 0.15 : warn ? 1.15 : act ? 1.3 : p.lie > 0.5 ? 0.02 : clamp(0.55 - p.fear * 0.55 + p.raise * 0.6 + p.open * 0.5 + p.beat * 0.4, 0, 1.2);
    this.open += (want - this.open) * ease(act || warn ? 22 : 7, dt);
    this.puff += ((p.mode === 'fly' ? 1 : p.raise * 0.7 + warn * 0.8) - this.puff) * ease(5, dt);
    const was = this.flap;
    this.flap += (p.mode === 'fly' ? (shape.kind === 'cilio' ? 17 : 4) + clamp(-p.vy / 14, 0, 9) : 1.5) * dt;
    this.flapped = p.mode === 'fly' && !p.dead && Math.floor((was - 1.5) / (2 * PI)) !== Math.floor((this.flap - 1.5) / (2 * PI));

    const to = p.look && !p.dead ? at(p.look.x - body.x, p.look.y - body.y) : at(p.facing * 30, 0);
    const a = strike && (act || warn) ? strike.angle : Math.atan2(to.y, to.x);
    this.aim += wrap(a - this.aim) * ease(10, dt);

    this.stepped = false;
    this.feet.forEach((foot, i) => {
      const side = (i ? -1 : 1) * shape.body[0] * 0.42 * s * this.turn;
      if (p.mode === 'ground' && !p.dead && shape.legs > 0) {
        const x = p.x + side + clamp(p.vx * 0.1, -shape.legs * 0.7 * s, shape.legs * 0.7 * s);
        foot.step(dt, at(x, ground(p.land, x, p.y)), max(2, shape.legs * 0.5 + speed * 0.03) * s, this.feet[1 - i]!.swing >= 1, lerp(0.15, 0.07, clamp(speed / 110, 0, 1)), (1.8 + shape.legs * 0.2) * s);
        if (foot.stepped) this.stepped = true;
        // A pata de perto sobe e coça o lado.
        if (p.scratch > 0.2 && i === 0) foot.hang(dt, at(body.x + this.turn * shape.body[0] * 0.95 * s, body.y + (0.1 + sin(p.time * 24) * 0.45) * shape.body[1] * s), 46);
      } else foot.hang(dt, at(body.x + side * 0.7 - p.vx * 0.02, body.y + (shape.body[1] + shape.legs * 0.75) * s * (p.dead ? 0.4 : 1) + sin(p.time * 5 + i * 2) * 0.8 * s), 14);
    });

    if (shape.kind === 'lume') {
      const f = this.turn;
      const root = this.point(p, 0.15, -0.72);
      const up = -PI / 2 + f * (0.25 + p.crouch * 0.8 + p.fear * 0.5) + this.lean;
      const toward = clamp(wrap(this.aim - (f > 0 ? 0 : PI)) * f, -1, 1);
      this.neck.update(dt, root, (i) => (p.dead ? PI / 2 : up + f * (i * (0.2 + p.fear * 0.16 + (p.lie > 0.5 ? 0.5 : 0)) + (i > 2 ? toward * 0.35 : 0)) + sin(p.time * 1.7 + i * 0.6 + p.seed) * 0.06), p.dead ? 40 : 640, p.dead ? 20 : 340, 60, 6.5, (x, y) => below(p.land, x, y) - 1.5 * s);
    }
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1 + chance(round(p.time * 10), 5, p.seed) * 3.6;
    const head = shape.kind === 'lume' ? this.neck.nodes[4]! : shape.kind === 'cilio' ? body : this.point(p, 0.5, -0.25);
    this.eye = at(head.x, head.y);
    this.mouth = shape.kind === 'bule' ? this.spout(p)[2]! : shape.kind === 'corneta' ? this.bell(p).rim : shape.kind === 'elo' ? this.point(p, 0.95, 0.1) : at(head.x, head.y);

    this.lights.length = 0;
    if (p.dead) return;
    const lit = p.trait ? as(pack(GLOWS[p.trait]), GLOW) : this.color.hide.glow;
    if (shape.kind === 'lume') this.lights.push({ x: head.x, y: head.y, r: (16 + this.open * 46) * s, power: clamp(0.12 + this.open * 0.72 + sin(p.time * 3 + p.seed) * 0.04, 0, 1), color: lit });
    if (shape.kind === 'cilio') this.lights.push({ x: body.x, y: body.y, r: 20 * s, power: 0.25 + p.beat * 0.3, color: as(pack(this.color.eye), GLOW) });
  }

  /** Um ponto do corpo, de -1 a 1 em cada eixo, já com a inclinação e o aperto. */
  private point(p: Puppet, u: number, v: number): Spot {
    const [w, h] = this.shape.body;
    const s = p.size;
    const q = turned(u * w * s * p.heft * (1 + this.squash) * this.turn, v * h * s * (1 - this.squash), this.lean);
    return at(this.body.x + q.x, this.body.y + q.y);
  }

  private spout(p: Puppet): Spot[] {
    const { shape } = this;
    const s = p.size;
    const a = this.point(p, 0.7, 0.15);
    const f = this.turn > 0 ? 1 : -1;
    const lift = clamp(wrap(this.aim - (f > 0 ? 0 : PI)) * f, -1.2, 0.9) - 0.35;
    const b = at(a.x + f * shape.head * 0.5 * s, a.y + shape.head * 0.1 * s);
    return [a, b, at(b.x + f * cos(lift) * shape.head * 0.8 * s, b.y + sin(lift) * shape.head * 0.8 * s)];
  }

  private bell(p: Puppet) {
    const { shape } = this;
    const s = p.size;
    const f = this.turn > 0 ? 1 : -1;
    const root = this.point(p, -0.55, -0.55);
    const call = p.strike?.phase === 'act' || p.beat > 0.3 ? sin(p.time * 34) * 0.07 : 0;
    const top = at(root.x - f * 2.5 * s, root.y - shape.neck * s * (1 - p.lie * 0.6 - p.fear * 0.35));
    const a = clamp(wrap(this.aim - (f > 0 ? 0 : PI)) * f, -0.7, 0.6) - 0.12;
    const rim = at(top.x + f * cos(a) * shape.head * 1.15 * s, top.y + sin(a) * shape.head * 1.15 * s);
    return { root, top, rim, a: f > 0 ? a : PI - a, wide: shape.head * (0.62 + this.open * 0.42 + call) * s };
  }

  zones(p: Puppet): Zone[] {
    const s = p.size;
    const { shape, body } = this;
    const list: Zone[] = [];
    if (shape.kind === 'lume') list.push(zone('head', this.neck.nodes[4] ?? body, shape.head * 1.15 * s));
    else if (shape.kind === 'corneta') { const b = this.bell(p); list.push(zone('head', mid(b.top, b.rim), shape.head * 0.8 * s)); }
    else if (shape.kind === 'bule') { const q = this.spout(p); list.push(zone('head', q[1]!, 3.4 * s)); }
    else if (shape.kind === 'cilio') list.push(zone('head', body, shape.body[0] * 0.75 * s));
    else list.push(zone('head', this.point(p, 0.62, 0), shape.body[0] * 0.5 * s));
    list.push(zone('body', body, shape.body[0] * 0.95 * s * p.heft, shape.body[1] * 0.95 * s));
    return list;
  }

  /** O saco do corpo: elipse mole, escura em cima e viva embaixo, ou o contrário. */
  private sack(ink: Ink, p: Puppet, top: number, low: number, use = this.color.hide) {
    const s = p.size;
    const breath = 1 + sin(p.time * 2 + p.seed) * 0.03;
    const [w, h] = [this.shape.body[0] * s * p.heft * (1 + this.squash), this.shape.body[1] * s * (1 - this.squash) * breath];
    const n = 5;
    const up = turned(0, -1, this.lean);
    for (let i = 0; i < n; i++) {
      const v = (i / (n - 1) - 0.5) * 2;
      const r = Math.sqrt(max(0.05, 1 - (v * 0.72) ** 2));
      const c = at(this.body.x - up.x * v * h * 0.42, this.body.y - up.y * v * h * 0.42);
      const side = turned(w * 0.42 * r, 0, this.lean);
      ink.flow(at(c.x - side.x, c.y - side.y), at(c.x + side.x, c.y + side.y), h * 0.6 * r, h * 0.6 * r, use, lerp(top, low, i / (n - 1)), lerp(top, low, i / (n - 1)), 0, 9 * i);
    }
  }

  private legs(ink: Ink, p: Puppet, i: number) {
    const { shape, color } = this;
    if (!shape.legs) return;
    const s = p.size;
    const use = i ? this.far : color.hide;
    const foot = this.feet[i]!;
    const root = this.point(p, i ? -0.35 : 0.35, 0.72);
    const f = this.turn > 0 ? 1 : -1;
    const l = (shape.legs + shape.body[1] * 0.3) * s;
    const j = knee(root, foot, l * 0.6, l * 0.62, -f);
    ink.flow(root, j, max(0.8, shape.foot * 0.42) * s, max(0.7, shape.foot * 0.32) * s, use, 0.2, 0.7);
    ink.flow(j, foot, max(0.7, shape.foot * 0.32) * s, max(0.6, shape.foot * 0.3) * s, use, 0.7, 1);
    for (const d of [-0.6, 0.5, 1.25]) ink.line(at(foot.x, foot.y - 0.6), at(foot.x + f * d * shape.foot * s, foot.y - 0.5), shade(use, 1, 0.6));
  }

  /** Olho aceso que segue o alvo; `r` é o tamanho dele. */
  private peer(ink: Ink, p: Puppet, q: Spot, r: number) {
    const lit = as(pack(p.trait ? GLOWS[p.trait] : this.color.eye), GLOW);
    const [x, y] = [Math.floor(q.x), Math.floor(q.y)];
    if (p.dead || p.wince > 0 || this.blink < 0 || (p.lie > 0.7 && !p.look)) {
      ink.mark(x, y, NIGHT);
      if (r > 1.2) ink.mark(x + 1, y, NIGHT);
      return;
    }
    if (p.harm.head === BROKEN) { ink.mark(x, y, pack('#d84a5a')); ink.mark(x + 1, y + 1, NIGHT); return; }
    const n = max(1, round(r));
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) ink.dot(x + a, y + b, lit);
    if (n > 1) ink.dot(x + (cos(this.aim) > 0 ? n - 1 : 0), y + (sin(this.aim) > 0.4 ? n - 1 : 0), NIGHT);
    if (p.raise > 0.3 || p.strike) ink.mark(x + (this.turn > 0 ? 0 : n - 1), y, NIGHT);
  }

  draw(ink: Ink, p: Puppet) {
    this.legs(ink, p, 1);
    this[this.shape.kind](ink, p);
    const { hide } = this.color;
    const pale = blend(hide.dark, pack('#e08a90'), 0.62);
    for (const k of p.scars) for (let v = 0; v < 5 * p.size; v++) { const q = this.point(p, (k - 0.5) * 1.3 + v * 0.05, -0.5 + v * 0.13); ink.mark(q.x, q.y, pale); }
    if (p.harm.body) for (let i = 0; i < 6; i++) { const q = this.point(p, chance(i, 1, p.seed) * 1.4 - 0.7, chance(i, 2, p.seed) * 1.2 - 0.4); ink.mark(q.x, q.y, pack(i % 2 ? '#d84a5a' : '#8a2438')); }
    if (p.trait) for (let i = 0; i < 7; i++) { if (sin(p.time * 3 + i) < -0.3) continue; const q = this.point(p, chance(i, 3, p.seed) * 1.5 - 0.75, chance(i, 4, p.seed) * 1.5 - 0.75); ink.mark(q.x, q.y, as(pack(GLOWS[p.trait]), GLOW)); }
  }

  private lume(ink: Ink, p: Puppet) {
    const { shape, color } = this;
    const { hide, horn } = color;
    const s = p.size;
    this.sack(ink, p, 0, 0.42);
    this.legs(ink, p, 0);
    this.peer(ink, p, this.point(p, 0.42, -0.2), 1);
    let prev = this.point(p, 0.15, -0.6);
    this.neck.nodes.forEach((q, i) => { ink.flow(prev, q, (1.9 - i * 0.22) * s, (1.7 - i * 0.22) * s, hide, i * 0.12, 0.12 + i * 0.12); prev = q; });
    const c = this.neck.nodes[4] ?? this.body;
    const a = this.neck.nodes.length > 3 ? Math.atan2(c.y - this.neck.nodes[3]!.y, c.x - this.neck.nodes[3]!.x) : -PI / 2;
    const r = shape.head * s;
    const hub = at(c.x + cos(a) * r * 0.5, c.y + sin(a) * r * 0.5);
    const o = this.open;
    const beat = 0.8 + 0.2 * sin(p.time * 4 + p.seed);
    // Pétalas de trás, a chama e as pétalas da frente, que fecham em volta dela.
    const petal = (k: number, back: boolean) => {
      const d = k * (0.35 + o * 0.95);
      const tip = way(a + d * (1 - 0.35 * (1 - o)), r * (1.95 - abs(k) * 0.2));
      const bow = way(a + d * 1.35, r * 1.15);
      ink.poly([c, at(c.x + bow.x, c.y + bow.y), at(c.x + tip.x, c.y + tip.y), at(c.x + bow.x * 0.7 + cos(a) * r * 0.5, c.y + bow.y * 0.7 + sin(a) * r * 0.5)], (x, y) => shade(back ? shaded(horn, 0.25) : horn, clamp(Math.hypot(x - c.x, y - c.y) / (r * 1.8), 0, 1), back ? 0.25 : 0.55));
    };
    if (o > 0.12) for (const k of [-0.7, 0.7]) petal(k, true);
    if (!p.dead) {
      const core = r * (0.35 + o * 0.42) * beat;
      ink.drop(hub, core + 1, hide, 1, 0.1);
      for (let y = -core; y <= core; y++) for (let x = -core; x <= core; x++) if (x * x + y * y <= core * core) ink.dot(hub.x + x, hub.y + y, x * x + y * y < core * core * 0.35 ? as(pack('#fffbe6'), GLOW) : p.trait ? as(pack(GLOWS[p.trait]), GLOW) : hide.glow);
    }
    for (const k of o > 0.85 ? [-1.15, 1.15] : [-1.05, 0, 1.05]) petal(k, false);
  }

  private bule(ink: Ink, p: Puppet) {
    const { shape, color } = this;
    const { hide, horn } = color;
    const s = p.size;
    const f = this.turn > 0 ? 1 : -1;
    // Alça: um rabo enrolado em argola.
    for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.42 + sin(p.time * 2) * 0.05; const q = this.point(p, -0.95, -0.1); const r = shape.head * 0.42 * s; ink.drop(at(q.x - f * (cos(a) * r * 0.9 + r * 0.35), q.y + sin(a) * r), (1.7 - i * 0.08) * s, hide, 0.4 + i * 0.07, 0.05); }
    this.sack(ink, p, 0.1, 0.55);
    const [a, b, c] = this.spout(p) as [Spot, Spot, Spot];
    ink.flow(a, b, 2.9 * s, 2.2 * s, hide, 0.4, 0.7, 0.04);
    ink.flow(b, c, 2.2 * s, 1.4 * s, hide, 0.7, 1, 0.08);
    ink.drop(c, 1.9 * s, horn, 0.7);
    ink.dot(c.x, c.y, NIGHT);
    // Tampa que chacoalha quando ele ferve.
    const boil = max(this.open - 0.6, 0);
    const lift = boil * 5 + (boil > 0.1 ? abs(sin(p.time * 30)) * 1.6 : 0);
    const top = this.point(p, 0, -0.98);
    const wide = shape.body[0] * 0.62 * s;
    if (lift > 1) ink.line(at(top.x - wide * 0.7, top.y + 0.5), at(top.x + wide * 0.7, top.y + 0.5), NIGHT);
    ink.flow(at(top.x - wide * 0.6, top.y - lift * s), at(top.x + wide * 0.6, top.y - lift * s), 1.5 * s, 1.5 * s, horn, 0.4, 0.7);
    ink.drop(at(top.x, top.y - (lift + 1.8) * s), 1.5 * s, horn, 1, 0.1);
    this.legs(ink, p, 0);
    for (const u of [0.18, 0.6]) this.peer(ink, p, this.point(p, u, -0.32), 1.6 * s);
  }

  private corneta(ink: Ink, p: Puppet) {
    const { color } = this;
    const { hide, horn } = color;
    const s = p.size;
    const b = this.bell(p);
    this.sack(ink, p, 0.05, 0.35);
    this.legs(ink, p, 0);
    const f = this.turn > 0 ? 1 : -1;
    const m = at(b.top.x - f * 1.4 * s, lerp(b.root.y, b.top.y, 0.55));
    ink.flow(b.root, m, 2.4 * s, 2 * s, hide, 0.1, 0.3);
    ink.flow(m, b.top, 2 * s, 2.3 * s, hide, 0.3, 0.55);
    // A boca da corneta abre em gomos, como uma flor.
    const n = way(b.a + PI / 2, b.wide);
    const edge = [-1, -0.5, 0, 0.5, 1].map((k) => at(b.rim.x + n.x * k + cos(b.a) * (1 - k * k) * 2 * s, b.rim.y + n.y * k + sin(b.a) * (1 - k * k) * 2 * s));
    const [u, v] = [way(b.a + PI / 2, 2 * s), way(b.a - PI / 2, 2 * s)];
    ink.poly([at(b.top.x + u.x, b.top.y + u.y), at(lerp(b.top.x, b.rim.x, 0.6) + n.x * 0.42, lerp(b.top.y, b.rim.y, 0.6) + n.y * 0.42), ...edge.slice().reverse(), at(lerp(b.top.x, b.rim.x, 0.6) - n.x * 0.42, lerp(b.top.y, b.rim.y, 0.6) - n.y * 0.42), at(b.top.x + v.x, b.top.y + v.y)], (x, y) => shade(horn, clamp(Math.hypot(x - b.top.x, y - b.top.y) / (this.shape.head * 1.2 * s), 0.1, 1), y < b.rim.y ? 0.7 : 0.35));
    for (let i = 0; i + 1 < edge.length; i++) ink.line(edge[i]!, edge[i + 1]!, shade(horn, 1, 0.95), s > 1.2 ? 2 : 1);
    ink.drop(at(b.rim.x - cos(b.a) * 1.5 * s, b.rim.y - sin(b.a) * 1.5 * s), b.wide * 0.34, shaded(hide, 0.4), 0.6);
    for (const u2 of [0.3, 0.68]) this.peer(ink, p, this.point(p, u2, -0.3), 1.3 * s);
    if (p.beat > 0.3 || p.strike?.phase === 'act') for (let i = 0; i < 3; i++) { const d = ((p.time * 3 + i / 3) % 1) * 16 * s; for (let k = -4; k <= 4; k++) { const g = b.a + k * 0.13; if ((k + i) & 1) ink.dot(b.rim.x + cos(g) * (5 * s + d), b.rim.y + sin(g) * (5 * s + d), horn.glow); } }
  }

  private fole(ink: Ink, p: Puppet) {
    const { shape, color } = this;
    const { hide, horn } = color;
    const s = p.size;
    const f = this.turn > 0 ? 1 : -1;
    // Sanfona: gomos que abrem quando ele enche o peito.
    const breath = sin(p.time * (2.4 + p.fear * 7) + p.seed) * 0.12;
    const full = clamp(0.35 + this.puff * 0.75 + breath, 0.12, 1.25);
    const [w, h] = [shape.body[0] * s * (0.7 + full * 0.75), shape.body[1] * s * (0.82 + full * 0.42) * p.heft];
    const n = 6;
    const wave = (i: number) => sin(p.time * 2 + i * 0.5) * 0.5 * s;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1) - 0.5) * 2;
      const r = h * Math.sqrt(max(0.12, 1 - (u * 0.8) ** 2));
      const x = this.body.x - f * u * w * 0.82;
      const y = this.body.y + wave(i) + this.lean * u * 5;
      ink.flow(at(x, y - r * 0.55), at(x, y + r * 0.55), max(1.6, (w / n) * 1.25), max(1.6, (w / n) * 1.25), i % 2 ? this.far : hide, 0.15 + (i % 2) * 0.1, i % 2 ? 0.5 : 0.95);
      if (i % 2) ink.line(at(x, y - r * 0.8), at(x, y + r * 0.8), shade(hide, 0.1, 0.1));
    }
    // Cara: uma placa com boca de apito.
    const c = at(this.body.x + f * w * 0.82, this.body.y + this.lean * -4);
    ink.flow(at(c.x, c.y - h * 0.42), at(c.x, c.y + h * 0.42), 2.6 * s, 2.6 * s, horn, 0.8, 0.45);
    const o = max(1, (0.8 + this.open * 1.7) * s);
    ink.drop(at(c.x + f * 1.4 * s, c.y + h * 0.28), o, horn, 1);
    ink.drop(at(c.x + f * 1.4 * s, c.y + h * 0.28), o * 0.55, shaded(hide, 0.6), 0);
    this.peer(ink, p, at(c.x - 0.5 + f * 0.8 * s, c.y - h * 0.34), 1.7 * s);
    // Duas barbatanas que remam no ar.
    for (const d of [0.25, -0.35]) { const q = at(this.body.x - f * d * w, this.body.y + h * 0.15); const a = (f > 0 ? PI : 0) + f * (-0.5 + sin(this.flap * 1.6 + d * 4) * 0.65); ink.blade(q, at(q.x + cos(a) * shape.head * s, q.y + sin(a) * shape.head * s), shape.head * 0.5 * s, hide, 0.5, 1, 0.5); }
    this.legs(ink, p, 0);
    const e = at(this.body.x - f * w, this.body.y);
    ink.blade(e, at(e.x - f * 4 * s, e.y - 2 * s + sin(p.time * 5) * s), 2.4 * s, horn, 0.5, 1);
  }

  private elo(ink: Ink, p: Puppet) {
    const { color } = this;
    const { hide, horn } = color;
    const s = p.size;
    const f = this.turn > 0 ? 1 : -1;
    // Argola atrás, onde o próximo morde.
    const back = this.point(p, -0.9, -0.05);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; ink.drop(at(back.x - f * 2 * s + cos(a) * 2.3 * s, back.y + sin(a) * 2.3 * s), 0.95 * s, horn, 0.7, 0.05); }
    this.sack(ink, p, 0.1, 0.4);
    // Boca enorme, com o queixo para fora.
    const g = clamp(this.open - 0.35, 0, 1);
    const hinge = this.point(p, 0.05, 0.12);
    const front = this.point(p, 1.12, 0.05);
    const chin = at(front.x, front.y + (1.5 + g * 7) * s);
    if (g > 0.05) ink.poly([hinge, front, chin], (x, y) => ((x + y) & 1 ? pack('#5a1426') : pack('#2a0814')));
    ink.flow(hinge, chin, 2.4 * s, 1.9 * s, hide, 0.5, 1);
    ink.flow(hinge, front, 1.6 * s, 1.3 * s, hide, 0.6, 1, 0.06);
    for (let i = 0; i < 4; i++) { const t = 0.4 + i * 0.2; const a = mid(hinge, front, t); const b = mid(hinge, chin, t); ink.line(at(a.x, a.y + s), at(a.x, a.y + (i % 2 ? 1.6 : 2.6) * s), pack('#fff4dc')); ink.line(at(b.x, b.y - s), at(b.x, b.y - (i % 2 ? 2.6 : 1.7) * s), pack('#fff4dc')); }
    this.legs(ink, p, 0);
    for (const u of [0.15, 0.55]) this.peer(ink, p, this.point(p, u, -0.55), 1.8 * s);
    const tuft = this.point(p, -0.1, -0.95);
    for (const d of [-0.5, 0, 0.5]) ink.blade(tuft, at(tuft.x + sin(d - f * 0.35 - this.lean) * 5 * s, tuft.y - cos(d) * (4 + p.raise * 3) * s), 1.7 * s, horn, 0.5, 1);
  }

  private cilio(ink: Ink, p: Puppet) {
    const { shape, color, body } = this;
    const { hide, horn } = color;
    const s = p.size;
    const r = shape.body[0] * s;
    const f = this.turn > 0 ? 1 : -1;
    const beat = sin(this.flap);
    // Cílios de cima e de baixo batem como asas.
    const lashes = (far: boolean) => {
      for (const up of [-1, 1]) for (let i = 0; i < 5; i++) {
        const u = (i - 2) / 2;
        const swing = up < 0 ? beat * 0.6 : -beat * 0.35;
        const a = (up * PI) / 2 + u * (0.55 + abs(swing) * 0.3) + (far ? 0.12 : 0);
        const root = at(body.x + cos(a) * r * 0.8, body.y + sin(a) * r * 0.8 + swing);
        const l = shape.head * (up < 0 ? 1 : 0.62) * s * (1 - abs(u) * 0.22);
        const b = a + swing * 0.7 * (u || 0.2) - f * 0.3;
        ink.blade(root, at(root.x + cos(b) * l - p.vx * 0.03, root.y + sin(b) * l * (0.72 + swing * 0.5 * -up)), 2.1 * s, far ? this.far : hide, 0.2, 1, 0.3);
      }
    };
    lashes(true);
    ink.drop(body, r, hide, 0.15);
    // O globo e a íris, que olha para o alvo; a pálpebra é da cor do corpo.
    const shut = p.dead || p.lie > 0.6 || this.blink < 0 || p.wince > 0 ? 1 : clamp(p.fear * 0.5 + (p.raise > 0.3 ? 0.35 : 0) - (p.strike ? 0.3 : 0), 0, 0.75);
    const [ex, ey] = [body.x + cos(this.aim) * r * 0.18, body.y + sin(this.aim) * r * 0.18];
    const white = r * 0.76;
    const iris = as(pack(p.trait ? GLOWS[p.trait] : color.eye), GLOW);
    const [ix, iy] = [ex + cos(this.aim) * r * 0.3, ey + sin(this.aim) * r * 0.3];
    for (let y = -white; y <= white; y++) for (let x = -white; x <= white; x++) {
      if (x * x + y * y > white * white || (y < 0 ? -y : y) > white * (1 - shut)) continue;
      const [wx, wy] = [ex + x, ey + y];
      const d = Math.hypot(wx - ix, wy - iy);
      ink.dot(wx, wy, d < r * 0.17 ? NIGHT : d < r * 0.4 ? iris : y < -white * 0.45 ? pack('#b8b0c8') : pack('#f4f0f8'));
    }
    if (shut === 1) ink.line(at(body.x - white, body.y), at(body.x + white, body.y), shade(hide, 0.9, 0.9));
    const nerve = at(body.x - f * r * 0.9, body.y + r * 0.2);
    let prev: Spot = nerve;
    for (let i = 1; i < 6; i++) { const q = at(nerve.x - f * i * 2.2 * s - p.vx * 0.012 * i, nerve.y + i * 0.9 * s + sin(p.time * 5 - i * 0.8) * i * 0.4 * s); ink.flow(prev, q, (1.7 - i * 0.2) * s, (1.5 - i * 0.2) * s, horn, i * 0.18, i * 0.2); prev = q; }
    lashes(false);
  }
}
