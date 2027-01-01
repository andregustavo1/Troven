import { chance } from '../world/random';
import { GLOW, as, hide as tanned, pack, shade, type Hide, type Ink, type Spot } from './ink';
import { BONE, Flesh, GUM, NIGHT, type OddColor } from './flesh';
import type { Puppet } from './puppet';
import { Chain, Foot, at, clamp, ease, ground, knee, lerp, mid, node, pull, span, turned, way, wrap, zone, type Zone } from './rig';

const { abs, cos, max, min, sin, PI, hypot } = Math;

/** Parentes de longe do Slugpenguin: corpo mole de lesma, rabo comprido e, cada um, o seu jeito de andar e de viver. */
export type KinKey = 'zagaia' | 'guelra' | 'saltim';
interface KinShape {
  /** Altura da barriga e da cabeça, de pé. */
  hip: number; head: number;
  belly: number; chest: number; skull: number;
  arm: number; leg: number;
  tail: readonly number[];
  /** Anda de pé sobre dois rabos, sem pernas. */
  twin?: boolean;
}
const KINS: Record<KinKey, KinShape> = {
  zagaia: { hip: 11, head: 24, belly: 4.2, chest: 4, skull: 5, arm: 8.5, leg: 6.6, tail: [5, 5, 5, 5, 5, 5, 5, 4] },
  guelra: { hip: 6.6, head: 13, belly: 6.2, chest: 5, skull: 5.8, arm: 4, leg: 3.4, tail: [4, 4, 4, 4, 3] },
  saltim: { hip: 17, head: 25, belly: 4.2, chest: 3.6, skull: 4.8, arm: 4.4, leg: 0, tail: [4.4, 4.4, 4.4, 4.2], twin: true },
};

export class Kin extends Flesh {
  private hip = node();
  private top = node();
  private feet = [new Foot(), new Foot()];
  private tails: Chain[];
  private arms: [Spot, Spot] = [at(0, 0), at(0, 0)];
  /** A lança na mão: para onde aponta, e quanto o braço avança. */
  private point = -1.2;
  private reach = 0;
  constructor(readonly kind: KinKey, color: OddColor) {
    super(color);
    const { tail, twin } = KINS[kind];
    this.tails = Array.from({ length: twin ? 2 : 1 }, () => new Chain([...tail]));
  }
  settle(p: Puppet) {
    const k = KINS[this.kind];
    Object.assign(this.hip, node(p.x, p.y - k.hip * p.size));
    Object.assign(this.top, node(p.x + p.facing * 2, p.y - k.head * p.size));
    this.feet.forEach((f, i) => f.set(p.x + (i ? -3 : 3) * p.size, p.y));
    for (const t of this.tails) t.nodes.length = 0;
    this.arms = [at(p.x, p.y - 10), at(p.x, p.y - 10)];
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const k = KINS[this.kind];
    const s = p.size;
    if (!this.ready || abs(this.hip.x - p.x) > 90 || abs(this.hip.y - p.y) > 120) this.settle(p);
    this.tick(dt, p, this.top, this.kind === 'saltim' ? 13 : 8);
    const { strike } = p;
    const f = p.facing;
    const w = this.warn(p);
    const act = this.act(p);
    const go = clamp(abs(p.vx) / 110, 0, 1);
    const swim = p.mode === 'swim';
    const wall = p.mode === 'cling' && abs(p.nx) > 0.5;
    const roof = p.mode === 'cling' && p.ny > 0.5;
    const air = p.mode === 'air' || p.mode === 'fly';
    const hop = this.kind === 'saltim' && p.mode === 'ground' ? abs(sin(this.stride)) * min(1, abs(p.vx) / 30) * 5 : abs(sin(this.stride)) * go * 1.4;
    const low = p.dead ? 0.72 : p.crouch * 0.4 + p.lie * 0.52;
    const stab = strike && (strike.kind === 'spear' || strike.kind === 'swipe' || strike.kind === 'butt') ? 1 : 0;
    const lunge = (act * (stab ? 5 : 3) - w * 4) * s * cos(strike?.angle ?? 0);
    // De barriga para baixo na água; rente à parede; pendurado no teto; de pé no resto.
    const flat = swim ? 1 : clamp(go * (this.kind === 'zagaia' ? 0.62 : this.kind === 'guelra' ? 0.5 : 0.25) + (p.dead ? 1 : 0), 0, 1);
    const breath = sin(p.time * 2 + p.seed) * 0.4;
    const tall = (k.head - k.hip) * (1 - low * 0.55);
    let hip = at(p.x - f * flat * 3.4 * s + lunge * 0.3, p.y - (k.hip * (1 - low * 0.72) + hop) * s);
    let top = at(hip.x + f * (1.6 + flat * tall * 0.9) * s + lunge, hip.y - tall * (1 - flat * 0.72) * s - breath * s);
    if (swim) { hip = at(p.x - f * 5 * s, p.y - 6 * s); const a = Math.atan2(p.vy, abs(p.vx) + 20); top = at(hip.x + f * cos(a) * 11 * s, hip.y + sin(a) * 9 * s - sin(p.time * 3) * s); }
    if (wall) { hip = at(p.x - p.nx * 2 * s, p.y - 7 * s); top = at(p.x + p.nx * s, hip.y - tall * 0.9 * s * (p.vy > 20 ? -1 : 1)); }
    if (roof) { hip = at(p.x - f * 3 * s, p.y - 2 * s); top = at(p.x + f * 4 * s, p.y + 5 * s); }
    const q = this.quake(p);
    pull(this.hip, hip.x + q, hip.y, 24, dt);
    pull(this.top, top.x + q + this.lean * 10, top.y, act ? 30 : 19, dt, 0.68);

    const roots = this.feetAt(p, dt, k, air, wall, roof, go);
    this.hands(dt, p, k, w, act, wall, go);
    // O rabo: um só, comprido e vivo, ou os dois que fazem as vezes de pernas.
    const back = f > 0 ? PI : 0;
    this.tails.forEach((t, i) => {
      if (k.twin) {
        const foot = this.feet[i]!;
        const base = roots[i]!;
        const [dx, dy] = [foot.x - base.x, foot.y - base.y];
        const a = Math.atan2(dy, dx);
        const slack = clamp(1 - hypot(dx, dy) / (17.4 * s), 0, 1);
        t.update(dt, base, (j) => a + (1.3 * slack + 0.16) * (1.5 - j) * (i ? 1 : -1) * 0.8, 1400, 900, 0, 9, (x) => (p.mode === 'ground' ? ground(p.land, x, p.y, 26, 40) - 2 : Infinity));
        return;
      }
      const sting = strike?.kind === 'sting' ? 1 : 0;
      const monkey = this.kind === 'zagaia';
      t.update(dt, at(this.hip.x - f * 2 * s, this.hip.y + s), (j) => {
        if (sting && strike!.phase !== 'rest') return w ? back + f * (0.5 + j * 0.34) : strike!.angle;
        if (swim) return back + sin(p.time * 9 - j * 0.8) * (0.25 + go * 0.4);
        if (p.dead) return back + f * (j > 2 ? 0.05 : -0.1);
        if (monkey) return back + f * (0.35 - 0.1 * j + (0.5 - go * 0.3) * sin(j * 0.72 - 0.6 + p.time * 1.5) + this.flare * 0.5 + (p.lie ? -0.3 : 0.25));
        return back + f * ((p.lie ? 0 : 0.12) - j * 0.02 + sin(p.time * 2.2 - j * 0.7) * 0.16 + this.flare * 0.4);
      }, sting ? 1500 : monkey ? 420 : 320, sting ? 1300 : 170, monkey ? 40 : 90, 5, (x) => (p.mode === 'ground' ? ground(p.land, x, p.y, 26, 40) - 1 : Infinity));
    });

    this.eye = at(this.top.x + f * 2 * s, this.top.y - s);
    this.mouth = at(this.top.x + f * k.skull * s, this.top.y + 1.6 * s);
    // No golpe, quem fere é a ponta da lança; no resto, a mão é a mão.
    const a = this.arms[0];
    this.hand = this.kind === 'zagaia' && strike?.kind === 'spear' && act ? at(a.x + cos(this.point) * 19 * s, a.y + sin(this.point) * 19 * s) : a;
    if (this.kind === 'guelra' && !p.dead) this.lights.push({ x: this.top.x - f * 3 * s, y: this.top.y - 3 * s, r: (20 + this.flare * 16) * s, power: 0.28 + this.flare * 0.3, color: this.color.horn.glow });
  }
  private feetAt(p: Puppet, dt: number, k: KinShape, air: boolean, wall: boolean, roof: boolean, go: number): Spot[] {
    const s = p.size;
    const f = p.facing;
    return this.feet.map((foot, i) => {
      const m = i ? -1 : 1;
      const root = at(this.hip.x + m * 1.8 * s, this.hip.y + 2.4 * s);
      if (p.mode === 'ground' && !p.dead) {
        const x = this.hip.x + (m * (k.twin ? 4.4 : 2.8) + (k.twin ? 0 : f)) * s + clamp(p.vx * 0.1, -9 * s, 9 * s);
        foot.step(dt, at(x, ground(p.land, x, p.y) - (k.twin ? 0.6 : 0)), (2.8 + abs(p.vx) * 0.04) * s, this.feet[1 - i]!.swing >= 1, lerp(0.16, 0.08, go), (k.twin ? 6 : 3.4) * s);
        if (foot.stepped) this.stepped = true;
      } else {
        const long = k.twin ? 15 : k.leg * 1.7;
        const beat = sin(p.time * (p.mode === 'swim' ? 11 : 7) + i * PI);
        const to = p.dead ? at(root.x - f * (6 + i * 3) * s, root.y + 2 * s)
          : p.mode === 'swim' ? at(root.x - f * long * 0.8 * s, root.y + beat * 3 * s)
          : wall ? at(p.x - p.nx * 5 * s, root.y + (4 + beat * (abs(p.vy) > 8 ? 4 : 0.4)) * s)
          : roof ? at(root.x - m * s, root.y - 5 * s)
          : air ? at(root.x - f * (i ? 7 : -1) * s * clamp(0.4 + go, 0, 1), root.y + long * (p.vy < 0 ? 0.95 : 0.66) * s)
          : at(root.x + m * s, root.y + (long * 0.7 + beat * 2) * s);
        foot.hang(dt, to, 20);
      }
      return root;
    });
  }
  private hands(dt: number, p: Puppet, k: KinShape, w: number, act: number, wall: boolean, go: number) {
    const s = p.size;
    const f = p.facing;
    const { strike } = p;
    const c = mid(this.hip, this.top, 0.66);
    const thrust = strike && strike.phase !== 'rest' && strike.kind !== 'sting';
    const rest = f > 0 ? -1.28 + go * 1.05 : PI + 1.28 - go * 1.05;
    const ready = f > 0 ? -0.24 : PI + 0.24;
    this.point += wrap((thrust ? strike.angle : this.flare > 0.35 ? ready : rest) - this.point) * ease(thrust ? 28 : 10, dt);
    this.reach += ((w ? -0.5 : act ? 1 : 0) - this.reach) * ease(act ? 46 : 18, dt);
    const a = this.point;
    const swing = sin(this.stride) * go;
    for (const i of [0, 1] as const) {
      const m = i ? -1 : 1;
      let to = at(c.x + (f * (i ? 1.6 : 4.4) + swing * m * 5) * s, c.y + (k.arm * 0.78 - abs(swing) * 1.4) * s);
      if (this.kind === 'guelra' && p.mode === 'ground' && !p.raise) to.y = min(to.y, p.y - 1);
      if (this.kind === 'saltim') to = at(c.x + f * (4 + i * 1.6) * s, c.y + (2.6 + sin(p.time * 3 + i) * 0.6) * s);
      if (p.raise > 0.4 || p.beat > 0.3) to = at(c.x + f * (i ? -5 : 6) * s, c.y - (5 + sin(p.time * 9 + i * 2) * 2) * s);
      if (p.fear > 0.5) to = at(c.x + f * (4 + i) * s, c.y - 2 * s);
      if (p.mode === 'swim') to = at(c.x + f * (5 - abs(sin(p.time * 5)) * 8) * s, c.y + 4 * s);
      if (wall) to = at(p.x - p.nx * 5 * s, c.y - (i ? 1 : 6) * s + sin(p.time * 9 + i * PI) * min(4, abs(p.vy) * 0.1) * s);
      if (p.mode === 'climb') to = at(p.x, c.y - (i ? 2 : 7) * s + sin(p.time * 9 + i * PI) * min(4, abs(p.vy) * 0.1) * s);
      if (p.dead) to = at(c.x + f * (5 + i * 3) * s, c.y + 3 * s);
      if (this.kind === 'zagaia' && i === 0 && !p.dead && (thrust || this.flare > 0.35)) { const r = k.arm * (0.72 + this.reach * 0.62) * s; to = at(c.x + cos(a) * r + f * s, c.y + sin(a) * r - (w ? 5 : 0) * s); }
      else if (thrust) { const r = k.arm * (act ? 1.15 : 0.5) * s; to = at(c.x + cos(strike.angle) * r, c.y + sin(strike.angle) * r + i * 2 * s); }
      const h = this.arms[i];
      const r = ease(act ? 40 : 20, dt);
      h.x = lerp(h.x, to.x, r);
      h.y = lerp(h.y, to.y, r);
    }
  }
  zones(p: Puppet): Zone[] {
    const k = KINS[this.kind];
    const s = p.size;
    const list = [zone('head', this.top, k.skull * s), span('body', this.hip, mid(this.hip, this.top, 0.5), k.belly * 0.9 * s)];
    if (k.twin) for (const t of this.tails) list.push(span('leg', t.nodes[0] ?? this.hip, t.nodes[2] ?? this.hip, 1.6 * s));
    else {
      for (const q of this.feet) list.push(span('leg', at(q.x, this.hip.y + 3 * s), q, 1.4 * s));
      for (let i = 1; i < this.tails[0]!.nodes.length; i += 2) list.push(zone('tail', this.tails[0]!.nodes[i]!, 2.2 * s));
    }
    if (this.kind === 'zagaia') list.push(zone('arm', mid(this.top, this.arms[0], 0.62), 2.2 * s));
    return list;
  }

  draw(ink: Ink, p: Puppet) {
    const k = KINS[this.kind];
    const { hide, horn } = this.color;
    const s = p.size;
    const f = this.f;
    const { hip, top } = this;
    const neck = mid(hip, top, 0.66);
    const limb = (a: Spot, b: Spot, long: number, bend: number, use: Hide, ra: number, rb: number) => {
      const l = max(long * s, hypot(b.x - a.x, b.y - a.y) * 0.51);
      const j = knee(a, b, l, l, bend);
      ink.flow(a, j, ra * s, (ra + rb) * 0.5 * s, use, 0, 0.1);
      ink.flow(j, b, (ra + rb) * 0.5 * s, rb * s, use, 0.1, 0.5);
    };
    const arm = (i: 0 | 1, use: Hide, paw: Hide) => { limb(at(neck.x + (i ? -1 : 1) * f * s, neck.y), this.arms[i], k.arm * 0.56, -f, use, 1.7, 1.3); ink.drop(this.arms[i], 1.7 * s, paw, 0.85); };
    const leg = (i: number, use: Hide, paw: Hide) => { const q = this.feet[i]!; limb(at(hip.x + (i ? -1.6 : 1.6) * s, hip.y + 2 * s), at(q.x, q.y - 1.2 * s), k.leg * 0.62, -f, use, 2.3, 1.5); ink.flow(at(q.x - f * s, q.y - 1.1 * s), at(q.x + f * 2.6 * s, q.y - 1 * s), 1.3 * s, 1.1 * s, paw, 0.8, 1); };

    if (this.kind === 'zagaia') this.quiver(ink, p, neck);
    if (k.twin) this.stilt(ink, p, 1, this.far);
    arm(1, this.far, this.farHorn);
    if (!k.twin) { leg(1, this.far, this.farHorn); this.tail(ink, p); leg(0, hide, horn); }
    else this.stilt(ink, p, 0, hide);
    // Corpo de lesma: barriga e peito num só saco mole.
    const c = mid(hip, neck, 0.5);
    ink.flow(hip, c, k.belly * s * p.heft, (k.belly + k.chest) * 0.5 * s * p.heft, hide, 0, 0.05);
    ink.flow(c, neck, (k.belly + k.chest) * 0.5 * s * p.heft, k.chest * s, hide, 0.05, 0.08);
    ink.flow(neck, top, k.chest * 0.86 * s, k.skull * 0.82 * s, hide, 0.06, 0.04);
    this.face(ink, p, k);
    arm(0, hide, horn);
    if (this.kind === 'zagaia' && !p.dead && (p.harm.arm ?? 0) < 2) this.lance(ink, this.arms[0], this.point, s);
    this.story(ink, p, (u, v) => at(hip.x + u * k.belly * s, hip.y + v * k.belly * s));
  }
  /** Rabo que pisa: uma perna sem osso, com a ponta enrolada no chão. */
  private stilt(ink: Ink, p: Puppet, i: number, use: Hide) {
    const s = p.size;
    let prev = at(this.hip.x + (i ? -1.6 : 1.6) * s, this.hip.y + 2 * s);
    const { nodes } = this.tails[i]!;
    nodes.forEach((q, j) => { ink.flow(prev, q, (3 - j * 0.4) * s, (2.7 - j * 0.45) * s, use, j * 0.16, j * 0.16 + 0.16, 0, j * 4); prev = q; });
    const foot = this.feet[i]!;
    ink.flow(prev, at(foot.x, foot.y - 1.2 * s), 1.5 * s, 1.5 * s, use, 0.7, 0.9);
    ink.flow(at(foot.x - s, foot.y - 1.2 * s), at(foot.x + this.f * 3.4 * s, foot.y - 1.1 * s), 1.4 * s, 1 * s, use, 0.9, 1);
  }
  private tail(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { nodes } = this.tails[0]!;
    const n = nodes.length;
    const k = KINS[this.kind];
    let prev: Spot = at(this.hip.x, this.hip.y + s);
    const monkey = this.kind === 'zagaia';
    nodes.forEach((q, j) => {
      const t = j / n;
      const r = (v: number) => (monkey ? lerp(2.6, 1, v) : lerp(k.belly * 0.72, 0.9, v)) * s;
      if (!monkey && j > 0) {
        // Barbatana em cima e embaixo do rabo.
        const a = Math.atan2(q.y - prev.y, q.x - prev.x);
        for (const m of [-1, 1]) ink.blade(prev, at(q.x + cos(a + m * 1.3) * 4.6 * s, q.y + sin(a + m * 1.3) * 4.6 * s), 2.8 * s, horn, 0.2, 0.9);
      }
      ink.flow(prev, q, r(t), r(t + 1 / n), hide, t * 0.3, (t + 1 / n) * 0.34, 0, j * 5);
      if (monkey && j % 2 && j > 1) ink.drop(q, r(t) + 0.3, horn, 0.5);
      prev = q;
    });
    if (!monkey) return;
    // Na ponta, um ferrão de osso: a segunda arma dele.
    const [u, v] = [nodes[n - 2]!, nodes[n - 1]!];
    const a = Math.atan2(v.y - u.y, v.x - u.x);
    ink.blade(v, at(v.x + cos(a) * 9 * s, v.y + sin(a) * 9 * s), 4 * s, BLADE, 0.3, 1, 0.3);
  }
  private face(ink: Ink, p: Puppet, k: KinShape) {
    const { hide, horn } = this.color;
    const s = p.size;
    const f = this.f;
    const g = clamp(sin(this.aim) * 0.45, -0.45, 0.45) * f + this.lean + (p.dead ? f * 0.5 : 0);
    const T = (u: number, v: number) => { const q = turned(u * f * s, v * s, g); return at(this.top.x + q.x, this.top.y + q.y); };
    const perk = clamp(this.flare * 1.2 + (p.look ? 0.35 : 0) - p.fear * 0.9, -0.8, 1);
    const r = k.skull;
    if (this.kind === 'guelra') {
      // Guelras de pluma, três de cada lado, que respiram e se abrem quando ele quer parecer maior.
      for (const side of [0, 1]) for (let i = 0; i < 3; i++) {
        const a = -2.6 + i * 0.62 - side * 0.22 - perk * 0.18 * (i - 1) + sin(p.time * 2.4 + i * 0.8 + side) * 0.1;
        const l = (9 + perk * 2.4 - abs(i - 1) * 1.2);
        const from = T(-2.4 - side, -1 + i * 0.6);
        const e = T(-2.4 - side + cos(a) * l, -1 + sin(a) * l);
        const use = side ? this.farHorn : horn;
        ink.line(from, e, shade(use, 0.35, 0.6), 1);
        for (let v = 0.3; v <= 1; v += 0.18) { const m = mid(from, e, v); const d = way(g + (f > 0 ? a : PI - a) + PI / 2, 2.6 * s * (1.15 - v * 0.6)); ink.line(at(m.x - d.x, m.y - d.y), at(m.x + d.x, m.y + d.y), v > 0.75 ? use.glow : shade(use, v, 0.7)); }
      }
    } else if (this.kind === 'saltim') {
      // Orelhas enormes e dobradas, que giram atrás de cada barulho.
      for (const side of [1, 0]) {
        const a = -1.9 - side * 0.34 - perk * -0.28 + sin(p.time * 1.3 + side * 2) * 0.08 + (p.fear > 0.4 ? -0.7 : 0);
        const e = T(-1 + cos(a) * 15, -2 + sin(a) * 15);
        ink.blade(T(-1 + side, -2), e, 6.4 * s, side ? this.far : hide, 0.05, 0.9, 0.55);
        if (!side) ink.blade(T(-1, -4), mid(T(-1, -4), e, 0.82), 2.8 * s, horn, 0.5, 1, 0.5);
      }
    } else for (const side of [1, 0]) {
      // Orelhas redondas de macaco, e a crina curta que se arrepia.
      const q = T(-3 - side * 0.6, -3.4 - perk * 0.8);
      ink.drop(q, 2.9 * s, side ? this.far : hide, 0.1);
      if (!side) ink.drop(q, 1.5 * s, horn, 0.7);
    }
    ink.drop(this.top, r * s, hide, 0.04, 0.02);
    if (this.kind === 'zagaia') {
      for (let i = 0; i < 4; i++) { const a = -1.5 - i * 0.34; ink.blade(T(cos(a) * 4, sin(a) * 4.2), T(cos(a - 0.3) * (7.6 + perk * 2.6), sin(a - 0.3) * (7.8 + perk * 2.6)), 2 * s, horn, 0.5, 1, 0.3); }
      // A máscara de osso, com uma risca de tinta que ele mesmo pintou.
      ink.poly([T(0.2, -3.6), T(4, -3.5), T(5.6, -0.6), T(5.2, 2), T(2.6, 4.3), T(0.2, 2.4)], (_, y) => shade(BLADE, 0.7, 0.72 - (y - this.top.y) / (11 * s)));
      for (let v = -3; v < 4; v++) ink.mark(T(2.5, v).x, T(2.5, v).y, horn.tip);
      for (const u of [0.9, 3.5]) this.slit(ink, p, T(u, -1.1), 1.5 * s);
      if (this.gape > 0.25) for (let i = 0; i < 3; i++) { const q = T(1.8 + i, 2.5); ink.dot(q.x, q.y, i % 2 ? BONE : GUM); }
      return;
    }
    // Focinho curto e bochecha clara.
    ink.drop(T(r * 0.52, r * 0.28), r * 0.56 * s, hide, this.kind === 'guelra' ? 0.55 : 0.3, 0.05);
    const jaw = this.gape;
    if (jaw > 0.2) ink.drop(T(r * 0.86, r * 0.42), (0.7 + jaw * 1.3) * s, GUMS, 0.5);
    else ink.line(T(r * 0.7, r * 0.5), T(r * 1.02, r * 0.36), NIGHT);
    for (let i = 0; i < 3; i++) { const q = T(0.2 - i * 1.3, r * 0.34 + (i % 2)); ink.mark(q.x, q.y, horn.tip); }
    this.peer(ink, p, T(r * 0.2, -r * 0.34), 2 * s);
  }
  /** Olho em fenda: o que ele olha, ele já mediu. */
  private slit(ink: Ink, p: Puppet, q: Spot, r: number) {
    const [x, y] = [Math.floor(q.x), Math.floor(q.y)];
    const wide = max(2, Math.round(r));
    if (this.shut(p)) { for (let a = 0; a < wide; a++) ink.mark(x + a, y, NIGHT); return; }
    const lit = this.lit(p);
    for (let a = 0; a < wide; a++) { ink.dot(x + a, y, lit); if (p.fear < 0.3 && !p.strike) ink.dot(x + a, y + 1, NIGHT); else ink.dot(x + a, y + 1, lit); ink.mark(x + a, y - 1, NIGHT); }
  }
  /** As lanças que leva às costas, em leque. */
  private quiver(ink: Ink, p: Puppet, neck: Spot) {
    const s = p.size;
    const f = this.f;
    const back = at(neck.x - f * 3 * s, neck.y + 2 * s);
    const left = p.dead ? 1 : 3;
    for (let i = 0; i < left; i++) {
      const a = (f > 0 ? -PI / 2 - 0.34 : -PI / 2 + 0.34) - f * (i * 0.24 + this.lean * 0.4) + sin(this.stride + i) * 0.03;
      const d = way(a, 1);
      const long = (15 + chance(i, 3, p.seed) * 4) * s;
      ink.line(at(back.x - d.x * 9 * s, back.y - d.y * 9 * s), at(back.x + d.x * long, back.y + d.y * long), shade(WOODEN, 0.3 + i * 0.2, 0.4));
      const e = at(back.x + d.x * long, back.y + d.y * long);
      ink.blade(e, at(e.x + d.x * 6 * s, e.y + d.y * 6 * s), 3.2 * s, BLADE, 0.2, 0.9, 0.3);
    }
  }
  private lance(ink: Ink, h: Spot, a: number, s: number) {
    const d = way(a, 1);
    const q = (l: number) => at(h.x + d.x * l * s, h.y + d.y * l * s);
    ink.line(q(-13), q(13), shade(WOODEN, 0.7, 0.6), s > 1.6 ? 2 : 1);
    for (const l of [-3, 9, 11]) { const e = q(l); ink.dot(e.x, e.y, this.color.horn.tip); }
    ink.blade(q(12), q(20), 4.2 * s, BLADE, 0.35, 1, 0.3);
  }
}
const BLADE = tanned('#8a7c68', '#fff6e0');
const WOODEN = tanned('#2e1c1a', '#8a5a3c');
const GUMS = tanned('#3a0a1c', '#c04a68');

/**
 * Candeeiro: quatro pernas finas, uma gaiola de ferro velho e, dentro dela, uma chama viva. A chama é ele: encolhe de medo,
 * cresce de raiva e, quando ele morre, apaga.
 */
export class Lanternist extends Flesh {
  private c = node();
  private feet = Array.from({ length: 4 }, () => new Foot());
  private burn = 1;
  private sway = 0;
  private swayV = 0;
  settle(p: Puppet) {
    Object.assign(this.c, node(p.x, p.y - 19 * p.size));
    this.feet.forEach((f, i) => f.set(p.x + (i - 1.5) * 6 * p.size, p.y));
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.c.x - p.x) > 90) this.settle(p);
    this.tick(dt, p, this.c, 9);
    const w = this.warn(p);
    const act = this.act(p);
    const was = this.c.vx;
    pull(this.c, p.x + this.quake(p) + p.facing * (act * 6 - w * 5) * s, p.y - (p.dead ? 6 : 19 - p.crouch * 8 - p.lie * 11 + this.flare * 3) * s + sin(this.stride * 2) * min(1, abs(p.vx) / 40) * s, 17, dt, 0.7);
    this.swayV += (-this.sway * 70 - this.swayV * 3.4 - (this.c.vx - was) * 0.5 + p.wind * 3) * dt;
    this.sway = clamp(this.sway + this.swayV * dt, -0.6, 0.6);
    this.burn += ((p.dead ? 0 : clamp(0.35 + p.life * 0.5 + this.flare * 0.6 + w * 0.4 - p.fear * 0.45 - p.lie * 0.25 - (p.mode === 'swim' ? 0.4 : 0), 0.14, 1.6)) - this.burn) * ease(6, dt);
    this.feet.forEach((f, i) => {
      const u = i - 1.5;
      if (p.mode === 'ground' && !p.dead) {
        const x = p.x + u * 10 * s + clamp(p.vx * 0.12, -11 * s, 11 * s);
        f.step(dt, at(x, ground(p.land, x, p.y)), (4 + abs(p.vx) * 0.045) * s, this.feet[(i + 2) % 4]!.swing >= 1, 0.11, 6 * s);
        if (f.stepped) this.stepped = true;
      } else f.hang(dt, p.dead ? at(this.c.x + u * 9 * s, this.c.y + 4 * s) : at(this.c.x + u * 6 * s - p.vx * 0.03, this.c.y + (15 + sin(p.time * 7 + i) * 2) * s), 18);
    });
    this.eye = at(this.c.x + this.f * 1.4 * s, this.c.y);
    this.mouth = at(this.c.x + this.f * 6 * s, this.c.y + s);
    if (!p.dead) this.lights.push({ x: this.c.x, y: this.c.y, r: (24 + this.burn * 44 + sin(p.time * 11) * 2) * s, power: 0.3 + min(1, this.burn) * 0.42, color: this.color.hide.glow });
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', this.c, 4.4 * s, 5 * s), zone('shell', at(this.c.x, this.c.y - 7 * s), 6.4 * s, 3.4 * s), zone('shell', at(this.c.x, this.c.y + 6.6 * s), 6.4 * s, 2 * s), ...this.feet.map((q) => span('leg', at((this.c.x + q.x) / 2, this.c.y + 6 * s), q, s))];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const { c } = this;
    const g = this.sway + (p.dead ? 0.5 : 0);
    const T = (u: number, v: number) => { const q = turned(u * s, v * s, g); return at(c.x + q.x, c.y + q.y); };
    const leg = (i: number, use: Hide) => {
      const q = this.feet[i]!;
      const a = T((i - 1.5) * 2.6, 7);
      const l = max(9.4 * s, hypot(q.x - a.x, q.y - a.y) * 0.54);
      const j = knee(a, q, l, l, i < 2 ? -1 : 1);
      ink.flow(a, j, 1.5 * s, 1.1 * s, use, 0.1, 0.4);
      ink.flow(j, q, 1.1 * s, 0.8 * s, use, 0.4, 0.2);
      ink.drop(j, 1.7 * s, use, 0.7);
    };
    leg(1, this.farHorn); leg(2, this.farHorn);
    // A chama: línguas que lambem para cima e dois olhos escuros no meio.
    const b = this.burn;
    if (b > 0.05) {
      const h = (5 + b * 8) * s;
      for (let u = -4; u <= 4; u += 1 / max(1, s)) {
        const edge = 1 - (abs(u) / 4.7) ** 1.8;
        const lick = 0.62 + 0.38 * sin(p.time * 9 + u * 1.3 + p.seed) * sin(p.time * 5.3 - u);
        const tall = h * edge * lick;
        for (let v = 0; v < tall; v++) { const t = v / h + abs(u) * 0.09; const q = T(u + sin(p.time * 7 + v * 0.3) * (v / h) * 1.2, 5.4 - v / s); ink.dot(q.x, q.y, t < 0.3 ? WHITE : t < 0.6 ? hide.glow : as(hide.table[6 * 5 + 2]!, GLOW)); }
      }
      if (!p.dead) for (const u of [-1.4, 1.6]) { const q = T(u + cos(this.aim) * 1.1, 1.8 + sin(this.aim) * 0.9); for (let v = 0; v < (this.shut(p) ? 1 : 2) * s; v++) ink.dot(q.x, q.y + v, NIGHT); }
      if (this.gape > 0.3) { const q = T(0.2 + cos(this.aim), 4.2); ink.dot(q.x, q.y, NIGHT); ink.dot(q.x + 1, q.y, NIGHT); }
    }
    // A gaiola: base, barras, telhado de sino e a argola de onde um dia pendeu.
    ink.flow(T(-5.4, 6.8), T(5.4, 6.8), 1.7 * s, 1.7 * s, horn, 0.2, 0.3);
    for (const u of [-5.2, 0, 5.2]) { const [x, y] = [T(u, 6), T(u * 0.86, -6)]; if (u || !p.harm.shell) ink.line(x, y, shade(horn, u ? 0.55 : 0.8, u < 0 ? 0.3 : 0.7)); }
    ink.poly([T(-6.8, -5.4), T(-4.4, -8.4), T(-1.4, -10.4), T(1.4, -10.4), T(4.4, -8.4), T(6.8, -5.4)], (x, y) => shade(horn, 0.25 + chance(Math.floor(x / 2), Math.floor(y / 2), p.seed) * 0.35, 0.72 - (x - c.x) / (16 * s) * 0.5));
    for (const u of [-6.6, 6.6]) ink.drop(T(u, -5), 1.1 * s, horn, 0.9);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; const q = T(cos(a) * 2, -12 + sin(a) * 2); ink.dot(q.x, q.y, shade(horn, 0.8, 0.6)); }
    leg(0, horn); leg(3, horn);
    this.story(ink, p, (u, v) => T(u * 5, -7 + v * 2));
  }
}
const WHITE = as(pack('#fff8dc'), GLOW);

/** Vela: um corredor magro de pernas de junco, com uma vela de pele nas costas. Ela enche no vento e na corrida, e se abre toda para assustar. */
export class Sailer extends Flesh {
  private c = node();
  private h = node();
  private feet = Array.from({ length: 2 }, () => new Foot());
  private neck = [node(), node()];
  private full = 0.5;
  private tail = new Chain([4, 4, 4, 4]);
  settle(p: Puppet) {
    const s = p.size;
    Object.assign(this.c, node(p.x, p.y - 19 * s));
    Object.assign(this.h, node(p.x + p.facing * 9 * s, p.y - 31 * s));
    this.feet.forEach((f, i) => f.set(p.x + (i ? -4 : 4) * s, p.y));
    this.tail.nodes.length = 0;
    this.turn = p.facing;
    this.ready = true;
  }
  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || abs(this.c.x - p.x) > 90) this.settle(p);
    this.tick(dt, p, this.h, 13);
    const f = p.facing;
    const w = this.warn(p);
    const act = this.act(p);
    const go = clamp(abs(p.vx) / 130, 0, 1);
    pull(this.c, p.x + this.quake(p) + f * (act * 5 - w * 4) * s, p.y - (p.dead ? 4 : 19 - p.crouch * 7 - p.lie * 13) * s - abs(sin(this.stride)) * go * 2.4 * s, 20, dt);
    const peck = p.open > 0.4 && p.mode === 'ground' ? 1 : 0;
    const to = p.dead ? at(p.x + f * 17 * s, p.y - 3 * s) : at(this.c.x + f * (9 + go * 5 + act * 6 + w * 2) * s, this.c.y + (peck ? 9 : -13 + go * 5 + p.lie * 9 + p.fear * 4 + w * 8 - this.flare * 2) * s + sin(this.stride * 2) * go * 1.6 * s);
    pull(this.h, to.x, to.y, 13, dt, 0.7);
    this.neck.forEach((n, i) => { const q = mid(at(this.c.x + f * 5 * s, this.c.y - s), this.h, (i + 1) / 3); pull(n, q.x - f * sin(((i + 1) / 3) * PI) * 2.4 * s, q.y + sin(((i + 1) / 3) * PI) * 3 * s, 24, dt); });
    this.full += ((p.dead ? 0 : clamp(0.25 + this.flare * 0.8 + go * 0.55 + abs(p.wind) * 0.4 - p.lie * 0.3 - p.fear * (go < 0.2 ? 0.3 : 0), 0.06, 1.1)) - this.full) * ease(5, dt);
    this.feet.forEach((q, i) => {
      if (p.mode === 'ground' && !p.dead) {
        const x = p.x + (i ? -2.4 : 2.4) * s + clamp(p.vx * 0.13, -15 * s, 15 * s);
        q.step(dt, at(x, ground(p.land, x, p.y)), (4 + abs(p.vx) * 0.06) * s, this.feet[1 - i]!.swing >= 1, lerp(0.2, 0.1, go), 6 * s);
        if (q.stepped) this.stepped = true;
      } else q.hang(dt, at(this.c.x - f * (p.dead ? 9 + i * 4 : i ? 8 : -3) * s, this.c.y + (p.dead ? 3 : 14 + sin(p.time * 8 + i * PI) * 3) * s), 18);
    });
    this.tail.update(dt, at(this.c.x - f * 6 * s, this.c.y), (i) => (f > 0 ? PI : 0) + f * (0.5 - i * 0.16 + sin(p.time * 2 - i) * 0.15), 300, 120, 20, 5);
    this.eye = this.h;
    this.mouth = at(this.h.x + f * 7 * s, this.h.y + 1.4 * s);
  }
  zones(p: Puppet): Zone[] {
    const s = p.size;
    return [zone('head', at(this.h.x + this.f * 2 * s, this.h.y), 5 * s, 3.4 * s), zone('body', this.c, 7 * s, 4.6 * s), ...this.feet.map((q) => span('leg', at(this.c.x, this.c.y + 5 * s), q, s)), zone('wing', at(this.c.x - this.f * 3 * s, this.c.y - 12 * s), 7 * s, 7 * s)];
  }
  draw(ink: Ink, p: Puppet) {
    const { hide, horn } = this.color;
    const s = p.size;
    const f = this.f;
    const { c, h } = this;
    const leg = (i: number, use: Hide, toe: Hide) => {
      const q = this.feet[i]!;
      const a = at(c.x + (i ? -1.4 : 1) * f * s, c.y + 3 * s);
      const l = max(10.4 * s, hypot(q.x - a.x, q.y - a.y) * 0.53);
      const j = knee(a, q, l, l, f);
      ink.flow(a, j, 2.5 * s, 1.1 * s, use, 0, 0.2);
      ink.flow(j, q, 1.1 * s, 0.8 * s, use, 0.2, 0.7);
      for (const d of [-2, 2, 4.4]) ink.line(q, at(q.x + f * d * s, q.y), shade(toe, 0.8, 0.6));
    };
    leg(1, this.far, this.farHorn);
    let prev: Spot = at(c.x - f * 5 * s, c.y);
    this.tail.nodes.forEach((q, i) => { ink.flow(prev, q, (2.4 - i * 0.5) * s, (2 - i * 0.5) * s, hide, i * 0.2, i * 0.2 + 0.2); prev = q; });
    ink.blade(prev, at(prev.x - f * 6 * s, prev.y - 2 * s), 3.4 * s, horn, 0.4, 1);
    // A vela: cinco varetas que saem do lombo e a pele esticada entre elas.
    const gust = sin(p.time * 6) * (0.3 + abs(p.wind)) * 1.2;
    const rods = Array.from({ length: 5 }, (_, i) => {
      const u = i / 4;
      const a = -PI / 2 - f * (lerp(-0.5, 1.15, u) * (0.3 + this.full * 0.7) + 0.16) + (1 - this.full) * -f * 0.85;
      const l = (9 + sin(u * PI * 0.8 + 0.5) * 13 * (0.55 + this.full * 0.5)) * s;
      const from = at(c.x + f * (4 - u * 9) * s, c.y - 3.4 * s);
      return { from, to: at(from.x + cos(a) * l + gust * u, from.y + sin(a) * l) };
    });
    const torn = (p.harm.wing ?? 0) > 0;
    for (let i = 0; i < 4; i++) {
      const [a, b] = [rods[i]!, rods[i + 1]!];
      if (torn && i === 2) continue;
      const sag = mid(a.to, b.to);
      ink.poly([a.from, a.to, at(lerp(sag.x, c.x, 0.1), lerp(sag.y, c.y, 0.1)), b.to, b.from], (_, y) => shade(horn, clamp((c.y - y) / (24 * s), 0, 1), 0.34 + ((i + Math.floor((c.y - y) / (4 * s))) % 2) * 0.24));
    }
    for (const r of rods) { ink.line(r.from, r.to, shade(hide, 0.5, 0.35)); ink.dot(r.to.x, r.to.y, horn.glow); }
    ink.flow(at(c.x - f * 4 * s, c.y - 0.5 * s), at(c.x + f * 4 * s, c.y), 4 * s * p.heft, 3.6 * s * p.heft, hide, 0.04, 0.1);
    leg(0, hide, horn);
    prev = at(c.x + f * 5 * s, c.y - s);
    for (const [i, n] of [...this.neck, h].entries()) { ink.flow(prev, n, (2.6 - i * 0.3) * s, (2.3 - i * 0.3) * s, hide, 0.1, 0.18, 0, i * 6); prev = n; }
    const g = clamp(sin(this.aim) * 0.5, -0.5, 0.5) * f + this.lean + (this.act(p) ? f * 0.5 : 0);
    const T = (u: number, v: number) => { const q = turned(u * f * s, v * s, g); return at(h.x + q.x, h.y + q.y); };
    for (const k of [0, 1]) ink.blade(T(-2, -2), T(-9 - k * 2 - this.flare * 2, -5 - k * 3.4 - this.flare * 3), 2.2 * s, horn, 0.4, 1);
    ink.flow(T(-0.6, -0.4), T(3, 0.4), 3.2 * s, 2.2 * s, hide, 0.1, 0.3);
    const jaw = this.gape * 2.6;
    ink.blade(T(3, 0), T(9.4, 0.8 - jaw * 0.4), 2.8 * s, horn, 0.3, 0.9, 0.2);
    ink.blade(T(2.6, 1.6), T(7.6, 2 + jaw), 1.9 * s, this.farHorn, 0.3, 0.8, 0.2);
    this.peer(ink, p, T(0.4, -1.4), 1.7 * s);
    this.story(ink, p, (u, v) => at(c.x + u * 6 * s, c.y + v * 3.4 * s));
  }
}
