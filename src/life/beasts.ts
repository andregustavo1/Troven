import { BROKEN } from '../living';
import { sized, uOf, vOf, type Cells, type Picture } from '../paint/cells';
import { SHOULDER, composeBear, type BearPose } from './bear-art';
import { pack, type Ink, type Spot } from './ink';
import type { Glow, Puppet, Rig } from './puppet';
import { clamp, ease, ground, type Part, type Zone } from './rig';
import { SKRAEV_POSES, composeSkraev, skraevHead, type SkraevPose, type Wing } from './skraev-art';
import { recolor, type Build } from './variety';
import { WOLF_DESIGNS, WOLF_POSES, composeWolf, wolfHead, type WolfDesign, type WolfKind, type WolfPose } from './wolf-art';

/**
 * O lobo, o urso polar e o Skraev: os desenhos aprovados do jogo de chefes, movidos pela marionete como qualquer bicho.
 * Cada um escolhe a pose do momento e o corpo vai até ela; o desenho é refeito no máximo trinta vezes por segundo.
 */
const { abs, atan2, cos, floor, hypot, max, min, round, sin, PI } = Math;
/** Leva uma pose até outra, número por número. */
function toward<V>(a: V, b: V, t: number): V {
  if (typeof b === 'number') return ((a as number) + (b - (a as number)) * t) as V;
  // Nada a andar: a maioria dos gestos está parada quase sempre.
  if (t === 0) return a;
  if (Array.isArray(b)) {
    const out: unknown[] = [];
    for (let i = 0; i < b.length; i++) out.push(toward((a as unknown[])[i], b[i], t));
    return out as V;
  }
  if (b && typeof b === 'object') {
    const out: Record<string, unknown> = {};
    for (const k in b) out[k] = toward((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], t);
    return out as V;
  }
  return b;
}
const colors = new Map<string, number>();
const tone = (c: string) => { let n = colors.get(c); if (n === undefined) colors.set(c, (n = pack(c))); return n; };

abstract class Beast<Pose> implements Rig {
  mouth: Spot = { x: 0, y: 0 };
  eye: Spot = { x: 0, y: 0 };
  hand: Spot | null = null;
  stepped = false;
  lights: Glow[] = [];
  protected stride = 0;
  protected moving = false;
  protected base = 0;
  protected turn: 1 | -1 = 1;
  private picture: Picture = { at: [], colors: [] };
  private drawn = -1;
  private was = '';
  private blink = 0;
  /** De quanto em quanto tempo o desenho é refeito. */
  protected readonly beat: number = 1 / 30;
  /** `scale` é o tamanho dele perto do desenho de antes; `pace`, quanto anda em meio passo. */
  constructor(protected pose: Pose, protected readonly scale: number, private readonly tall: number, private readonly pace: number) {}

  /** A pose do momento, e a pressa de chegar nela. */
  protected abstract aim(p: Puppet): [Pose, number];
  protected abstract compose(p: Puppet): Cells;
  /** Onde ficam boca e olho, no desenho. */
  protected abstract marks(): { mouth: readonly [number, number]; eye: readonly [number, number]; hand?: readonly [number, number] };
  abstract zones(p: Puppet): Zone[];

  protected k(p: Puppet) { return p.size * this.scale; }
  protected at(p: Puppet, [u, v]: readonly [number, number]): Spot { const k = this.k(p); return { x: p.x + this.turn * u * k, y: this.base - v * k }; }
  protected shut(p: Puppet) { return p.dead || p.lie > 0.85 || this.blink < 0.12; }

  settle(p: Puppet) {
    this.turn = p.facing;
    this.pose = this.aim(p)[0];
    this.drawn = -1;
    this.update(1 / 60, p);
  }

  update(dt: number, p: Puppet) {
    this.turn = p.facing;
    this.base = this.floor(p);
    const v = abs(p.vx);
    this.stepped = false;
    this.moving = v > 5 && !p.dead && p.mode !== 'fly' && p.mode !== 'air';
    if (this.moving) {
      const before = floor(this.stride / PI);
      this.stride += (min(v, 210) * dt * PI) / (this.pace * p.size) * (p.vx * p.facing < 0 ? -1 : 1);
      this.stepped = floor(this.stride / PI) !== before && p.mode === 'ground';
    }
    this.blink -= dt;
    if (this.blink < 0) this.blink = 1.5 + ((p.seed * 0.37 + p.time * 7.3) % 1) * 4;
    const [pose, rate] = this.aim(p);
    this.pose = toward(this.pose, pose, ease(rate, dt));
    const { mouth, eye, hand } = this.marks();
    this.mouth = this.at(p, mouth);
    this.eye = this.at(p, eye);
    if (hand) this.hand = this.at(p, hand);
  }
  /** Onde o desenho pisa: no ar e na água, a marionete diz o meio do corpo. */
  protected floor(p: Puppet) { return p.mode === 'ground' || p.mode === 'climb' ? p.y : p.y + (this.tall * p.size) / 2; }

  draw(ink: Ink, p: Puppet) {
    const now = `${p.strike?.phase ?? ''}${p.stun > 0}${p.dead}${this.shut(p)}`;
    // Dormindo ou morto, quase não se mexe.
    if (this.drawn < 0 || now !== this.was || p.time < this.drawn || p.time - this.drawn > (p.lie > 0.85 || p.dead ? 1 / 8 : this.beat)) {
      this.picture = sized(this.k(p), () => this.compose(p));
      [this.drawn, this.was] = [p.time, now];
    }
    const [ox, oy, f] = [round(p.x), round(this.base) - 1, this.turn];
    const { at, colors } = this.picture;
    for (let i = 0; i < at.length; i++) { const q = at[i]!, u = uOf(q); ink.dot(ox + (f > 0 ? u : -u - 1), oy - vOf(q), tone(colors[i]!)); }
  }

  protected box(p: Puppet, part: Part, [u, v]: readonly [number, number], ru: number, rv = ru): Zone {
    const [q, k] = [this.at(p, [u, v]), this.k(p)];
    return { part, x0: q.x - ru * k, x1: q.x + ru * k, y0: q.y - rv * k, y1: min(this.base, q.y + rv * k) };
  }
  /** O teto é mais baixo que ele. */
  protected cramped(p: Puppet) { return p.mode === 'ground' && p.roof < (this.tall * p.size) / 2 - 6; }
  /** Para onde olha, para cima ou para baixo, de -1 a 1. */
  protected nod(p: Puppet) {
    if (!p.look || p.lie > 0.7) return 0;
    return clamp(-atan2(p.look.y - this.eye.y, max(20, abs(p.look.x - this.eye.x))) / 0.9, -1, 1);
  }
}

// ------------------------------------------------------------------ lobo

/** Deitado, encolhido, com a cabeça nas patas. */
const CURLED: WolfPose = { ...WOLF_POSES.fallen, drop: 14, head: [-1, -12], open: 0, tail: -0.1, hindNear: [[-9, 7], [-17, 4], [-10, 2]], hindFar: [[-5, 7], [-12, 4], [-6, 2]], foreNear: [[13, 5], [19, 3], [26, 2]], foreFar: [[17, 6], [23, 4], [30, 2]] };
const COATS: readonly WolfKind[] = ['shadow', 'hunter', 'spirit'];

export class WolfRig extends Beast<WolfPose> {
  private readonly design: WolfDesign;
  private rise: [number, number] = [0, 0];
  constructor(coat: number, build?: Build) {
    super(WOLF_POSES.rest, 0.56, 21, 11);
    const d: WolfDesign = WOLF_DESIGNS[COATS[coat % COATS.length]!];
    const dye = (list: string[]) => (build ? list.map((c) => recolor(c, build)) : list);
    this.design = { ...d, fur: dye(d.fur), far: dye(d.far), mane: dye(d.mane), muzzle: dye(d.muzzle) };
  }

  protected override floor(p: Puppet) {
    const base = super.floor(p);
    if (p.mode !== 'ground') { this.rise = [0, 0]; return base; }
    // Na ladeira, as patas acham o chão: o desenho parte da mais baixa.
    const [a, b] = [-14, 15].map((u) => ground(p.land, p.x + p.facing * u * this.k(p), p.y, 9, 9));
    const low = max(a!, b!);
    this.rise = [(low - a!) / this.k(p), (low - b!) / this.k(p)];
    return low;
  }

  protected aim(p: Puppet): [WolfPose, number] {
    const P = WOLF_POSES;
    const { strike } = p;
    if (p.dead) return [P.fallen, 9];
    if (p.stun > 0) return [P.stun, 30];
    if (strike) {
      const warn = strike.phase === 'warn';
      if (strike.kind === 'swipe') return warn ? [P.rear, 26] : strike.phase === 'act' ? [P.swipe, 45] : [P.rest, 9];
      if (strike.kind === 'leap') return warn ? [P.low, 30] : strike.phase === 'act' ? [P.leap, 28] : [P.rest, 10];
      // Mordida: recua a cabeça com a boca escancarada e a joga para a frente.
      return warn ? [{ ...P.rest, pitch: 0.12, drop: 2, head: [-7, 3], open: 1, tail: 0.8 }, 28] : strike.phase === 'act' ? [{ ...P.low, head: [9, -5], open: strike.t < 0.45 ? 1 : 0 }, 48] : [P.rest, 10];
    }
    if (p.mode === 'air') return [{ ...P.leap, open: 0.1 }, 16];
    const look = this.nod(p);
    let pose: WolfPose = { ...P.rest, head: [look < 0 ? -look * 2 : 0, look * 6], tail: 0.15 + p.raise * 0.8 - p.fear * 1.1, open: p.open, drop: p.fear * 4 };
    if (p.mode === 'swim') pose = { ...pose, head: [3, 4], drop: 6 };
    pose = toward(pose, { ...P.low, open: max(p.open, p.raise * 0.4), head: [4, -7 + look * 4] }, max(p.crouch * 0.9, p.raise * 0.55));
    pose = toward(pose, P.rear, p.rear * 0.8);
    pose = toward(pose, { ...P.low, pitch: -0.3, head: [4, -2], open: 0.8 }, p.stretch);
    // Sentado, coça o pescoço com a pata de trás; ou se volta e lambe a da frente.
    if (p.scratch > 0.05) pose = toward(pose, { ...pose, pitch: 0.24, drop: 5, head: [-1, 1], hindNear: [[-8, 13], [0, 10], [9, 17 + sin(p.time * 24) * 4]] }, p.scratch);
    if (p.preen > 0.05) pose = toward(pose, { ...pose, head: [-2, -9 + sin(p.time * 5) * 2], foreNear: [[13, 15], [20, 14], [22, 19]] }, p.preen);
    // Sem uma pata, ele a leva erguida.
    if (p.harm.leg === BROKEN) pose = { ...pose, foreNear: [[13, 15], [17, 12], [14, 9]] };
    return [toward(pose, { ...CURLED, open: p.open }, p.lie), 14];
  }
  protected compose(p: Puppet) {
    const shake = p.shake ? sin(p.time * 46) * p.shake * 1.6 : 0;
    const pose = { ...this.pose, head: [this.pose.head[0] + shake - p.wince * 3, this.pose.head[1]] as const };
    return composeWolf(this.design, { ...pose, time: p.time, stride: this.moving && !p.strike ? this.stride : null, dazed: p.stun > 0 && !p.dead, shut: this.shut(p), rage: p.raise > 0.5 || p.strike !== null, rise: this.rise });
  }
  protected marks() {
    const [u, v] = wolfHead(this.pose);
    return { mouth: [u + 8, v - 4] as const, eye: [u, v + 2] as const };
  }
  zones(p: Puppet): Zone[] {
    const [u, v] = wolfHead(this.pose);
    const mid = 25 - this.pose.drop;
    return [
      this.box(p, 'head', [u + 1, v], 9, 8),
      this.box(p, 'body', [-2, mid], 21, 9),
      ...(p.lie > 0.6 || p.dead ? [] : [this.box(p, 'leg', [-14, 8], 6, 8), this.box(p, 'leg', [14, 8], 7, 8)]),
      this.box(p, 'tail', [-32, mid + this.pose.tail * 8], 9, 6),
    ];
  }
}

// ------------------------------------------------------------------ urso

const BEAR = {
  rest: { near: [8, 21, -0.9], far: [25, 25, -0.5], lean: 0, drop: 0, nod: 0 },
  roar: { near: [13, 27, 0.1], far: [31, 36, 0.5], lean: -4, drop: 0, nod: 3 },
  stun: { near: [-2, 24, -1.8], far: [17, 31, 0.3], lean: -7, drop: 2, nod: 2 },
  raised: { near: [7, 59, 1.35], far: [25, 25, -0.5], lean: -3, drop: 0, nod: 0 },
  both: { near: [8, 61, 1.3], far: [22, 62, 1.15], lean: -6, drop: 0, nod: 1 },
  slam: { near: [19, 6, -1], far: [28, 6, -0.8], lean: 11, drop: 9, nod: -5 },
  /** De quatro: é como ele corre e fareja. */
  four: { near: [17, 7, -0.8], far: [29, 7, -0.7], lean: 27, drop: 9, nod: -9 },
  sit: { near: [12, 9, -0.9], far: [24, 9, -0.7], lean: 5, drop: 15, nod: -1 },
  fallen: { near: [23, 5, -0.15], far: [32, 5, -0.1], lean: 26, drop: 24, nod: -13 },
} as const satisfies Record<string, BearPose>;

export class BearRig extends Beast<BearPose> {
  constructor(private readonly king: boolean) { super(BEAR.rest, king ? 1 : 0.62, king ? 62 : 38, king ? 17 : 11); }

  protected aim(p: Puppet): [BearPose, number] {
    const { strike } = p;
    if (p.dead) return [BEAR.fallen, 9];
    if (p.stun > 0) return [BEAR.stun, 30];
    if (strike) {
      const act = strike.phase === 'act';
      if (strike.phase === 'rest') return [strike.kind === 'slam' && strike.t < 0.4 ? BEAR.slam : BEAR.rest, 9];
      if (strike.kind === 'slam') return act ? [BEAR.slam, 38] : [BEAR.both, 26];
      if (strike.kind === 'charge') return act ? [this.gallop(), 24] : [{ ...BEAR.four, lean: 20, drop: 15, nod: -14 }, 24];
      if (strike.kind === 'bite') return act ? [{ ...BEAR.four, lean: 35, nod: -12 }, 40] : [{ ...BEAR.roar, lean: -8 }, 26];
      if (!act) return [BEAR.raised, 28];
      const a = 1.1 - min(1, strike.t / 0.55) * 1.9;
      const [u, v] = SHOULDER.near;
      return [{ ...BEAR.rest, near: [u + cos(a) * 23, v + sin(a) * 23 - 4, a + 0.2], lean: 7, drop: 4, nod: -2 }, 60];
    }
    const look = this.nod(p) * 4;
    if (p.lie > 0.5) return [BEAR.fallen, 5];
    if (p.mode === 'swim') return [{ ...BEAR.four, near: [26 + cos(p.time * 5) * 6, 18, 0], far: [32 - cos(p.time * 5) * 6, 18, 0], nod: 4 }, 12];
    if (this.cramped(p)) { const go = this.moving ? this.gallop() : BEAR.four; return [{ ...go, lean: 31, drop: go.drop + 11, nod: -13 }, 12]; }
    if (p.raise > 0.4 || p.rear > 0.4) return [{ ...BEAR.roar, nod: 3 + sin(p.time * 60) * 0.5 }, 12];
    // Devagar, de pé; com pressa, de quatro.
    if (this.moving && abs(p.vx) > 46 * p.size) return [this.gallop(), 14];
    const swing = this.moving ? cos(this.stride) * 3 : 0;
    const lame = p.harm.arm === BROKEN || p.harm.claw === BROKEN;
    // Coça o peito, ou leva a pata à boca.
    if (p.scratch > 0.2) return [{ ...BEAR.sit, near: [15, 25 + sin(p.time * 22) * 4, 0.5], nod: 1 }, 24];
    if (p.preen > 0.2) return [{ ...BEAR.sit, near: [20, 27 + sin(p.time * 5) * 2, 0.5], nod: -7 }, 10];
    const walk: BearPose = { ...BEAR.rest, lean: (this.moving ? 2 : 0) + p.fear * -4, near: lame ? [-1, 18, -1.6] : [8 - swing, 21, -0.9], far: [25 + swing, 25, -0.5], nod: look + p.stretch * 4 };
    return [toward(walk, p.crouch > 0.5 || p.open > 0.3 ? BEAR.four : BEAR.sit, max(p.crouch, p.open * 0.9, p.fear * 0.3)), 12];
  }
  private gallop(): BearPose {
    const [a, b] = [this.stride, this.stride + 1.1];
    return { ...BEAR.four, near: [17 - cos(a) * 9, 7 + max(0, sin(a)) * 6, -0.8], far: [29 - cos(b) * 9, 7 + max(0, sin(b)) * 6, -0.7], drop: 9 + sin(a) * 1.5 };
  }
  protected compose(p: Puppet) {
    const { strike } = p;
    return composeBear({
      ...this.pose, lean: this.pose.lean - p.wince * 4 + (p.shake ? sin(p.time * 46) * p.shake * 2 : 0), time: p.time, stride: this.moving && !strike ? this.stride : strike?.kind === 'charge' && strike.phase === 'act' ? this.stride : null,
      open: p.open > 0.35 || p.raise > 0.4 || (strike !== null && strike.phase !== 'rest'), rage: this.king && p.life < 0.5 && !p.dead, dazed: p.stun > 0 && !p.dead, shut: this.shut(p), king: this.king,
      swipe: strike?.kind === 'swipe' && strike.phase === 'act' ? { at: strike.t, far: false } : null,
    });
  }
  private head(): readonly [number, number] { const { lean, drop, nod } = this.pose; return [9 + (lean * 54) / 40, 54 - drop + nod]; }
  protected marks() {
    const [u, v] = this.head();
    return { mouth: [u + 11, v - 5] as const, eye: [u + 5, v + 1] as const, hand: [this.pose.near[0] + this.pose.lean * 0.5 + 6, this.pose.near[1]] as const };
  }
  zones(p: Puppet): Zone[] {
    const [u, v] = this.head();
    const { lean, drop, near } = this.pose;
    const list = [this.box(p, 'head', [u + 2, v], 11, 10), this.box(p, 'body', [1 + lean * 0.7, max(12, 31 - drop)], 14, 17)];
    if (!p.dead && p.lie < 0.6) list.push(this.box(p, 'leg', [0, 7], 13, 7), this.box(p, 'arm', [near[0] + lean * 0.5, near[1]], 6));
    return list;
  }
}

// ------------------------------------------------------------------ Skraev

export class SkraevRig extends Beast<SkraevPose> {
  flapped = false;
  protected override readonly beat = 1 / 22;
  private flap = 0;
  constructor() { super(SKRAEV_POSES.rest, 1, 64, 20); }

  override update(dt: number, p: Puppet) {
    // Bate asa devagar, e mais depressa quando sobe.
    const before = floor(this.flap);
    if (p.mode === 'fly' || p.mode === 'air') this.flap += dt * (p.vy < -20 ? 2.3 : hypot(p.vx, p.vy) > 90 ? 1.1 : 1.6);
    this.flapped = floor(this.flap) !== before;
    super.update(dt, p);
    const [u, v] = skraevHead(this.pose);
    this.lights = p.dead || p.stun > 0 ? [] : [{ ...this.at(p, [u, v + 20]), r: 46, power: 0.55, color: tone('#a94bff') }];
  }
  protected aim(p: Puppet): [SkraevPose, number] {
    const P = SKRAEV_POSES;
    const { strike } = p;
    if (p.dead) return [P.fallen, 8];
    if (p.stun > 0) return [P.stun, 30];
    if (strike) {
      const act = strike.phase === 'act';
      if (strike.kind === 'dive') return strike.phase === 'warn' ? [P.crouch, 26] : act ? [P.dive, 30] : [P.landed, 12];
      if (strike.kind === 'swipe') return strike.phase === 'warn' ? [P.raise, 26] : act ? [P.swipe, 46] : [P.rest, 9];
      return strike.phase === 'rest' ? [P.rest, 9] : [P.call, 26];
    }
    if (p.mode === 'fly' || p.mode === 'air') {
      const t = 0.5 - 0.5 * cos(this.flap * 2 * PI);
      const fast = clamp(abs(p.vx) / 120, 0, 1);
      return [this.crippled(p, { ...toward(P.up as SkraevPose, { ...P.call, tuck: 1 }, t), lean: fast * 9 * (p.vx * p.facing < 0 ? -1 : 1), dip: 4 * t, nod: this.nod(p) * 3 - fast * 3 }), 20];
    }
    let pose: SkraevPose = { ...P.rest, nod: this.nod(p) * 3 + p.stretch * 3, lean: this.moving ? 4 + sin(this.stride * 2) * 1.5 : 0, dip: this.moving ? abs(sin(this.stride)) * 2 : 0 };
    pose = toward(pose, P.call, max(p.raise, p.rear));
    pose = toward(pose, { ...P.crouch, near: P.rest.near, far: P.rest.far, lean: 9, nod: -8 }, max(p.crouch * 0.7, p.open * 0.7, p.fear * 0.5));
    pose = toward(pose, { ...pose, lean: -3, nod: -9 + sin(p.time * 5) * 2 }, max(p.preen, p.scratch * 0.6));
    pose = toward(pose, { ...P.rest, dip: this.cramped(p) ? 27 : 13, nod: this.cramped(p) ? -12 : -5 }, this.cramped(p) ? 1 : p.lie);
    return [this.crippled(p, pose), 11];
  }
  /** Com a asa quebrada, ela pende. */
  private crippled(p: Puppet, pose: SkraevPose): SkraevPose {
    return p.harm.wing === BROKEN ? { ...pose, near: toward<Wing>(pose.near, SKRAEV_POSES.stun.near, 0.75) } : pose;
  }
  protected compose(p: Puppet) {
    const { strike } = p;
    const on = strike !== null && strike.phase !== 'rest';
    return composeSkraev({
      ...this.pose, lean: this.pose.lean - p.wince * 4, time: p.time, dazed: p.stun > 0 || p.dead, shut: p.lie > 0.7,
      // A cor do tempo que ele chama, sem dizer a hora do golpe: acende desde o começo do aviso.
      glow: strike?.kind === 'spit' && on ? 'both' : p.raise > 0.5 ? 'past' : null,
      sweep: strike?.kind === 'swipe' && strike.phase === 'act' ? strike.t : null, bare: p.lie > 0.7 || this.cramped(p),
    });
  }
  protected marks() {
    const [u, v] = skraevHead(this.pose);
    return { mouth: [u + 3, v - 4] as const, eye: [u + 3, v + 3] as const, hand: [this.pose.near[0], this.pose.near[1]] as const };
  }
  zones(p: Puppet): Zone[] {
    const [u, v] = skraevHead(this.pose);
    const { near, far, dip } = this.pose;
    const list = [this.box(p, 'head', [u, v + 2], 11, 12), this.box(p, 'body', [2, max(12, 28 - dip * 0.5)], 14, max(12, 22 - dip * 0.4))];
    for (const w of [near, far]) if (abs(w[2]) > 24 || w[3] > 50) list.push(this.box(p, 'wing', [(w[0] + w[2]) / 2, (w[1] + w[3]) / 2], 12, 12));
    return list;
  }
}
