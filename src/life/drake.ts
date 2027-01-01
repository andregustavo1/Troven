import { BROKEN, HURT } from '../living';
import { chance } from '../world/random';
import { GLOW, as, blend, pack, shade, shaded, type Hide, type Ink, type Spot } from './ink';
import { GLOWS, type Glow, type Puppet, type Rig } from './puppet';
import { Chain, Foot, Trail, at, cast, clamp, ease, ground, knee, lerp, mid, node, pull, span, turned, way, wrap, zone, type Node, type Zone } from './rig';

/**
 * Os dragões: corpo escuro que acende nas pontas. Os de terra andam no chão, nas paredes e nos tetos; os de ar têm asas;
 * os de água, barbatanas. É um corpo só, e cada raça escolhe a cabeça, os chifres, as costas, o rabo e as asas.
 * Medidas em pixels, no tamanho 1.
 */
export interface DrakeShape {
  long: number;
  /** Grossura do peito, da cintura e do quadril. */
  body: readonly [chest: number, waist: number, hip: number];
  neck: readonly [long: number, angle: number, root: number, end: number];
  /** Pescoço em S, como o de um cisne, com espinhos na nuca. */
  swan?: boolean;
  tail: readonly [long: number, root: number, end: number];
  /** Altura do corpo sobre as patas, e quantos pares elas são. Sem patas, ele rasteja ou nada. */
  legs: number;
  pairs: number;
  limb: readonly [top: number, wrist: number, hand: number];
  head: 'wedge' | 'gator' | 'beak' | 'mask' | 'shovel' | 'needle' | 'hammer' | 'bulb' | 'ribbon';
  skull: readonly [long: number, tall: number];
  horns?: 'back' | 'up' | 'curl' | 'crown' | 'antler' | 'single' | 'ears' | 'lure' | 'fork' | 'swept';
  horn?: number;
  frill?: 'gills' | 'whiskers' | 'mane' | 'collar' | 'leaf' | 'antenna';
  ruff?: number;
  back?: 'blades' | 'quills' | 'lumps' | 'vents' | 'sail' | 'reeds' | 'crystals' | 'leaves' | 'feathers' | 'ribs';
  ridge?: number;
  tip?: 'fan' | 'quills' | 'paddle' | 'club' | 'leaf' | 'branch' | 'flame' | 'fork' | 'lamp' | 'hook';
  flag?: number;
  wings?: 'skin' | 'torn' | 'lobes' | 'blades' | 'gossamer' | 'fins' | 'sails' | 'petals';
  span?: number;
  /** Quanto as asas ficam abertas com ele parado. */
  perch?: number;
  /** Garras em lança, em vez de mãos. */
  spear?: boolean;
  eye?: 'slit' | 'hollow' | 'big' | 'none' | 'many';
}

/** `gore` é a segunda cor viva, de quem a tem só no ventre, no pano das asas e na ponta do rabo. */
export interface DrakeColor { hide: Hide; eye: string; horn: Hide; gore?: Hide; outline?: string }

const { abs, cos, max, min, sin, PI, round } = Math;
const TOOTH = pack('#fff4dc');
const GUM = pack('#4a1024');
const THROAT = pack('#1c0610');
const HOLLOW = pack('#07050c');

export class Drake implements Rig {
  mouth: Spot = at(0, 0);
  eye: Spot = at(0, 0);
  hand: Spot | null = null;
  stepped = false;
  flapped = false;
  lights: Glow[] = [];
  /** Do peito ao quadril. */
  private spine: Node[] = [];
  private head = node();
  private bend = node();
  private feet: Foot[];
  private tail: Chain;
  private threads: Chain[] = [];
  private trail = new Trail();
  private normals: Spot[] = [];
  private turn = 1;
  private bow = 0;
  private stride = 0;
  private gallop = 0;
  private flap = 0;
  private spread = 0;
  private flare = 0;
  private gape = 0;
  private blink = 2;
  private ready = false;
  private mode: Puppet['mode'] = 'ground';
  private readonly farHide: Hide;
  private readonly farHorn: Hide;
  private readonly farGore: Hide;
  /** Farelos vermelhos que se soltam das asas rasgadas. */
  sheds: Spot[] = [];
  private readonly n: number;

  constructor(readonly shape: DrakeShape, readonly color: DrakeColor) {
    this.n = shape.long > 60 ? 9 : shape.long > 34 ? 6 : 4;
    this.feet = Array.from({ length: shape.pairs * 2 }, () => new Foot());
    const [long] = shape.tail;
    const n = long > 60 ? 12 : long > 30 ? 9 : long > 14 ? 6 : 4;
    this.tail = new Chain(Array.from({ length: n }, () => long / n));
    if (shape.frill === 'antenna' || shape.frill === 'whiskers') {
      const l = shape.ruff ?? 10;
      for (let i = 0; i < 2; i++) this.threads.push(new Chain(Array.from({ length: 6 }, () => l / 6)));
    }
    this.farHide = shaded(color.hide);
    this.farHorn = shaded(color.horn);
    this.farGore = shaded(color.gore ?? color.hide, 0.5);
  }

  /** Agarrado à rocha, os anéis seguem o rastro da cabeça; fora dela, o corpo precisa girar inteiro. */
  winds(p: Puppet) { return p.mode === 'cling'; }
  settle(p: Puppet) {
    this.turn = p.facing;
    this.mode = p.mode;
    this.reseat(p);
    const goal = this.pose(p);
    this.spine = goal.spine.map((q) => node(q.x, q.y));
    Object.assign(this.head, node(goal.head.x, goal.head.y));
    Object.assign(this.bend, node(goal.bend.x, goal.bend.y));
    this.feet.forEach((f, i) => { const h = this.home(p, i); f.set(h.x, h.y); });
    this.tail.nodes.length = 0;
    this.tail.place(this.spine[this.spine.length - 1]!, -p.facing, 0.1);
    for (const t of this.threads) t.nodes.length = 0;
    this.spread = p.mode === 'fly' ? 1 : 0;
    this.ready = true;
  }

  /** Refaz o rastro a partir de onde o corpo está. */
  private reseat(p: Puppet) {
    const { shape } = this;
    const s = p.size;
    const list: { x: number; y: number; nx: number; ny: number }[] = [];
    if (this.spine.length) for (const [i, q] of this.spine.entries()) { const m = this.normals[i] ?? at(0, -1); const h = this.height(p); list.push({ x: q.x - m.x * h, y: q.y - m.y * h, nx: m.x, ny: m.y }); }
    else for (let i = 0; i < 40; i++) list.push({ x: p.x - p.facing * i * shape.long * s * 0.04, y: p.y, nx: p.nx, ny: p.ny });
    this.trail.reset(list);
  }

  /** Só o ar e a água soltam o corpo de qualquer superfície. */
  private loose(p: Puppet) {
    return p.mode === 'air' || p.mode === 'swim' || p.mode === 'fly' || p.mode === 'climb';
  }

  private height(p: Puppet) {
    if (this.loose(p)) return 0;
    const { shape } = this;
    const low = shape.body[0] * 0.86;
    const stand = max(low, shape.legs) * (1 - p.crouch * 0.45) * (1 - p.lie);
    return (p.dead ? low * 0.8 : max(low * (p.lie > 0.5 ? 0.92 : 0.96), stand)) * p.size;
  }

  private pose(p: Puppet) {
    const { shape, n } = this;
    const s = p.size;
    const f = p.facing;
    const long = shape.long * s;
    const speed = Math.hypot(p.vx, p.vy);
    const grounded = p.mode === 'ground';
    const h = this.height(p);
    const breath = sin(p.time * (1.8 + p.fear * 4) + p.seed) * 0.5 * s;
    const spine: Spot[] = [];
    this.normals.length = n;
    const { strike } = p;
    const beat = sin(this.stride);
    const run = clamp((speed / s - 80) / 90, 0, 1);
    if (grounded) {
      const push = strike ? (strike.phase === 'warn' ? -min(1, strike.age / 0.1) * (strike.kind === 'charge' ? 1 : 3.5) : strike.phase === 'act' ? (strike.kind === 'bite' ? 6 : 3) : 1.5) * s * f : 0;
      const dip = strike?.phase === 'warn' ? (strike.kind === 'leap' ? 0.42 : strike.kind === 'charge' ? 0.3 : strike.kind === 'tail' ? 0.25 : 0.12) * min(1, strike.age / 0.1) : 0;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const x = p.x + this.turn * long * (0.5 - t) + push * (1 - t * 0.6);
        const g = ground(p.land, x, p.y, 16, 22);
        const wave = beat * (t < 0.5 ? 1 : -1) * (0.5 + run * 2.2) * s * min(1, speed / 30);
        // O lombo arqueia no galope e baixa quando ele se prepara.
        const arch = sin(t * PI) * ((shape.back === 'ribs' ? 1.5 : 0.6) + run * (0.5 - beat) * 1.6 - p.stretch * 3 + p.raise * 1.4) * s;
        let y = g - h * (1 - dip * (1 - t * 0.7)) - arch - max(0, wave) + breath * (1 - t);
        if (p.rear) y -= p.rear * (0.62 - t) * long * 1.05 * (t < 0.62 ? 1 : 0);
        if (p.stretch) y += (1 - t) * sin(p.stretch * PI) * h * 0.5;
        spine.push(at(x + (p.rear ? this.turn * p.rear * -(1 - t) * long * 0.3 : 0), y));
        this.normals[i] = at(0, -1);
      }
    } else {
      const far = Array.from({ length: n }, (_, i) => (i / (n - 1)) * long);
      const out: { x: number; y: number; nx: number; ny: number }[] = [];
      this.trail.sample(p.x, p.y, p.nx, p.ny, far, out);
      const water = p.mode === 'swim';
      out.forEach((q, i) => {
        const l = Math.hypot(q.nx, q.ny) || 1;
        const m = this.loose(p) ? at(0, -1) : at(q.nx / l, q.ny / l);
        this.normals[i] = m;
        const e = out[max(0, i - 1)]!;
        const g = i ? at(e.x - q.x, e.y - q.y) : at(p.vx, p.vy);
        const gl = Math.hypot(g.x, g.y) || 1;
        // Onda que corre da cabeça para o rabo: nadando, voando ou escalando.
        const amp = (water ? 1.5 : p.mode === 'fly' ? 0.9 : 0.35) * s * (0.3 + i / n) * min(1.3, speed / 50 + 0.35) * (long > 50 * s ? 1.8 : 1);
        const w = sin(this.stride * (water ? 1 : 0.8) - i * 0.85) * amp;
        spine.push(at(q.x + m.x * h - (g.y / gl) * w, q.y + m.y * h + (g.x / gl) * w));
      });
    }
    const chest = spine[0]!;
    // Pescoço: levanta para ver, estica para morder, recolhe para avisar.
    const along = this.course(p);
    const [nl, na] = [shape.neck[0] * s, shape.neck[1]];
    let up = na;
    let k = 1;
    if (!grounded && p.mode !== 'cling') up = na * (p.mode === 'swim' ? 0.15 : 0.35);
    up = lerp(up, 0.05, max(p.crouch * 0.7, p.fear * 0.3));
    up += p.raise * 0.35;
    if (p.lie > 0.5) up = p.fear < 0.2 ? -0.5 : 0.1;
    let dir = up;
    if (strike) {
      const to = -wrap(f > 0 ? strike.angle : PI - strike.angle);
      if (strike.phase === 'warn') {
        const q = min(1, strike.age / 0.1);
        if (strike.kind === 'charge' || strike.kind === 'butt') [dir, k] = [lerp(up, -0.35, q), 0.9];
        else if (strike.kind === 'leap') [dir, k] = [lerp(up, 0.05, q), 0.75];
        else if (strike.kind === 'tail') [dir, k] = [lerp(up, up - 0.3, q), 0.85];
        else [dir, k] = [lerp(up, up + 0.85, q), lerp(1, 0.8, q)];
      } else if (strike.phase === 'act') [dir, k] = strike.kind === 'charge' || strike.kind === 'butt' ? [-0.12, 1.05] : strike.kind === 'tail' ? [up, 0.9] : [to, 1.25];
    }
    // O pescoço em S guarda comprimento para o bote.
    if (shape.swan && strike?.phase !== 'act') k *= 0.8;
    const [bx, by] = [cos(dir), sin(dir)];
    // Para a frente e para cima, no referencial da superfície em que está.
    const fwd = at(along.x, along.y);
    const top = this.topOf(p, fwd);
    const place = (u: number, v: number) => at(chest.x + fwd.x * u + top.x * v, chest.y + fwd.y * u + top.y * v);
    let head = place(bx * nl * k, by * nl * k);
    let bend = place(bx * nl * k * 0.5 - by * nl * 0.12, by * nl * k * 0.42 + nl * 0.06);
    // Vira o pescoço para trás e alisa o próprio lado.
    if (p.preen > 0.05 && !strike) {
      const q = place(-nl * 0.45, nl * 0.34 + sin(p.time * 5) * 1.6 * s);
      const r = place(nl * 0.34, nl * 0.5);
      head = at(lerp(head.x, q.x, p.preen), lerp(head.y, q.y, p.preen));
      bend = at(lerp(bend.x, r.x, p.preen), lerp(bend.y, r.y, p.preen));
    }
    if (p.stun > 0) head = at(head.x + sin(p.time * 9) * 2.6 * s, head.y + 2 * s);
    if (p.dead) {
      const x = chest.x + f * nl * 0.9;
      head = at(x, grounded ? ground(p.land, x, p.y) - shape.skull[1] * 0.55 * s : chest.y + nl * 0.5);
      bend = mid(chest, head);
    }
    if (grounded) {
      head.y = min(head.y, ground(p.land, head.x, p.y, 20, 26) - shape.skull[1] * 0.75 * s);
      if (p.roof < 70) head.y = max(head.y, p.y - p.roof + shape.skull[1] * s);
    }
    return { spine, head, bend };
  }

  /** Para onde o peito aponta. */
  private course(p: Puppet): Spot {
    if (p.mode === 'ground') return at(p.facing, 0);
    const speed = Math.hypot(p.vx, p.vy);
    if (p.mode === 'cling') {
      const t = at(-p.ny * p.facing, p.nx * p.facing);
      return t;
    }
    if (speed > 12) return at(p.vx / speed, p.vy / speed);
    return at(p.facing, 0);
  }

  /** O lado de cima do corpo: contra a superfície ou, solto, para o céu. */
  private topOf(p: Puppet, fwd: Spot): Spot {
    if (p.mode === 'cling') return at(p.nx, p.ny);
    const t = at(fwd.y, -fwd.x);
    return t.y > 0.05 || (abs(t.y) <= 0.05 && t.x * p.facing > 0) ? at(-t.x, -t.y) : t;
  }

  private home(p: Puppet, i: number): Spot {
    const { shape, n } = this;
    const s = p.size;
    const pair = Math.floor(i / 2);
    const near = i % 2 === 0;
    const k = shape.pairs === 1 ? n - 1 : round((pair / (shape.pairs - 1)) * (n - 1));
    const root = this.spine[k] ?? at(p.x, p.y);
    const m = this.normals[k] ?? at(0, -1);
    const reach = max(4, shape.legs) * s;
    const fore = pair === 0 && shape.pairs > 1;
    if (p.mode === 'ground') {
      const x = root.x + this.turn * ((near ? 1 : -1) * reach * 0.16 + (fore ? 0.12 : -0.05) * reach) + clamp(p.vx * 0.11, -reach * 0.5, reach * 0.5);
      return at(x, ground(p.land, x, p.y, 16, 22));
    }
    const fwd = this.course(p);
    if (p.mode === 'cling') {
      const o = (near ? 0.35 : -0.35) * reach;
      const from = at(root.x + m.x * 2, root.y + m.y * 2);
      const a = Math.atan2(-m.y * reach + fwd.y * o, -m.x * reach + fwd.x * o);
      return cast(p.land, from, a, reach * 2 + 8) ?? at(root.x - m.x * reach + fwd.x * o, root.y - m.y * reach + fwd.y * o);
    }
    // Solto: remando na água, recolhido no ar.
    const top = this.topOf(p, fwd);
    const swing = p.mode === 'swim' || p.mode === 'climb' ? sin(this.stride * 1.3 + i * 1.7) * 0.55 : p.vy < 0 ? -0.5 : 0.25;
    const back = p.mode === 'fly' ? -0.8 : p.mode === 'air' ? (fore ? 0.6 : -0.7) : -0.25;
    const grab = p.strike && p.strike.phase !== 'rest' && (p.strike.kind === 'dive' || p.strike.kind === 'grab' || p.strike.kind === 'leap') ? 0.9 : 0;
    const u = (back + swing * 0.6) * (1 - grab) + grab;
    return at(root.x + fwd.x * u * reach - top.x * reach * 0.72, root.y + fwd.y * u * reach - top.y * reach * 0.72);
  }

  update(dt: number, p: Puppet) {
    const { shape, spine } = this;
    const s = p.size;
    if (!this.ready || Math.hypot(spine[0]!.x - p.x, spine[0]!.y - p.y) > (shape.long + 80) * s + 60) this.settle(p);
    if (p.mode !== this.mode) {
      this.mode = p.mode;
      if (p.mode !== 'ground') this.reseat(p);
    }
    if (p.mode !== 'ground') this.trail.push(p.x, p.y, p.nx, p.ny, shape.long * s * 1.4 + 20);
    const speed = Math.hypot(p.vx, p.vy);
    const fly = p.mode === 'fly';
    const water = p.mode === 'swim';
    this.stride += (p.mode === 'ground' ? speed / (lerp(5.6, 9.5, clamp(speed / 160, 0, 1)) * s) : water ? 2.4 + speed / 16 : fly ? 1.6 + speed / 50 : speed / (6 * s)) * dt * (p.dead ? 0 : 1);
    this.turn += (p.facing - this.turn) * ease(13, dt);

    const goal = this.pose(p);
    const soft = p.dead ? 9 : p.stun > 0 ? 13 : 30 / Math.sqrt(max(0.7, s));
    const quake = p.shake ? sin(p.time * 60) * 2.6 * s * p.shake : p.fear > 0.6 ? sin(p.time * 47) * 0.5 * s : 0;
    goal.spine.forEach((q, i) => {
      const m = spine[i]!;
      pull(m, q.x + quake * (1 - i / 3), q.y, soft * (p.mode === 'ground' ? 1 - i * 0.03 : 1.35), dt);
    });
    const quick = p.strike?.phase === 'act' ? 58 : soft * 0.9;
    pull(this.bend, goal.bend.x + quake, goal.bend.y, quick, dt);
    pull(this.head, goal.head.x - quake, goal.head.y, quick, dt);

    // A cabeça aponta para o que ele vê; brava, a crista abre.
    const fwd = this.course(p);
    const level = Math.atan2(fwd.y, fwd.x);
    let want = level;
    if (p.dead) want = p.facing > 0 ? 0.25 : PI - 0.25;
    else if (p.strike && p.strike.kind !== 'tail') want = p.strike.phase === 'warn' ? level - (p.strike.kind === 'charge' || p.strike.kind === 'butt' ? -0.6 : 0.45) * (cos(level) < 0 ? -1 : 1) : p.strike.angle;
    else if (p.look && p.stun <= 0) {
      const to = Math.atan2(p.look.y - this.head.y, p.look.x - this.head.x);
      want = level + clamp(wrap(to - level), p.preen > 0.35 ? -2.7 : -0.95, p.preen > 0.35 ? 2.7 : 0.95);
    } else if (p.lie > 0.6) want = level + 0.3 * (cos(level) < 0 ? -1 : 1);
    this.bow += wrap(want - this.bow) * ease(p.strike?.phase === 'act' ? 40 : 12, dt);
    this.flare += (max(p.raise, p.strike?.phase === 'warn' ? 0.9 : 0, p.beat) - (p.fear > 0.4 ? 0.3 : 0) - this.flare) * ease(10, dt);
    const { strike } = p;
    const bites = strike && ['bite', 'snap', 'spit', 'grab', 'leap', 'dive'].includes(strike.kind);
    const jaw = p.dead ? 0.35 : bites ? (strike.phase === 'warn' ? min(1, strike.age / 0.08) : strike.phase === 'act' ? (strike.kind === 'spit' || strike.t < 0.4 ? 1 : 0) : 0.15) : max(p.open, p.raise > 0.55 ? 0.55 : 0);
    this.gape += (jaw - this.gape) * ease(26, dt);

    this.walk(dt, p, speed);
    this.wag(dt, p, speed);

    const effort = fly ? clamp(0.4 - p.vy / 130 + (1 - min(1, speed / 80)) * 0.6 + (p.fear > 0.5 ? 0.3 : 0), 0, 1.5) : 0;
    const was = this.flap;
    if (fly && !p.dead) this.flap += ((shape.wings === 'gossamer' ? 34 : 13) / s ** 0.6) * (effort > 0.12 ? 0.55 + effort * 0.6 : 0.14) * dt;
    else if (water) this.flap += (2.4 + speed / 22) * dt;
    this.flapped = fly && !p.dead && effort > 0.12 && Math.floor((was - 1.5) / (2 * PI)) !== Math.floor((this.flap - 1.5) / (2 * PI));
    const open = p.dead ? 0.2 : fly || (p.mode === 'air' && shape.wings) ? 1 : water && shape.wings === 'fins' ? 1 : max((shape.perch ?? 0) * (1 - p.lie) * clamp((p.roof - 50) / 60, 0, 1) * (1 - min(0.5, speed / s / 300)) + sin(p.time * 0.9 + p.seed) * 0.03, p.raise * 0.9, strike?.phase === 'warn' ? 0.7 : 0, p.stretch ? sin(p.stretch * PI) : 0);
    this.spread += (open - this.spread) * ease(10, dt);

    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 1.2 + chance(round(p.time * 10), 5, p.seed) * 4;
    const H = this.frame(p);
    const [sl, st] = shape.skull;
    this.eye = H(sl * 0.3, -st * 0.3);
    this.mouth = H(sl * 0.95, st * 0.1);
    this.threads.forEach((c, i) => {
      const root = shape.frill === 'antenna' ? H(sl * 0.05, -st * 0.75) : H(sl * 0.85, st * 0.2);
      const f = cos(this.bow) < 0 ? -1 : 1;
      // Antenas procuram, bigodes tateiam.
      const lift = shape.frill === 'antenna' ? -PI / 2 - f * (0.9 - this.flare * 1.1 + i * 0.25) : this.bow + f * (0.35 + i * 0.5);
      if (!c.nodes.length) c.place(root, cos(lift), sin(lift));
      c.update(dt, root, (k) => lift + sin(p.time * (3 + this.flare * 9) + i * 2 + k * 0.5) * 0.16 - f * k * (shape.frill === 'antenna' ? 0.16 : -0.08), 420, 160, 40, 7);
    });
    this.sheds.length = 0;
    if (shape.wings === 'torn' && !p.dead && this.spread > 0.2 && chance(round(p.time * 120), 7, p.seed) < dt * (5 + this.spread * 9)) { const w = this.wing(p, false); const u = chance(round(p.time * 120), 8, p.seed); this.sheds.push(mid(mid(w.wrist, w.tip, u), this.spine[1]!, 0.35)); }
    this.lights.length = 0;
    if (!p.dead) {
      const { nodes } = this.tail;
      const e = nodes[nodes.length - 1];
      const lit = this.color.hide.glow;
      if (e && (shape.tip === 'flame' || shape.tip === 'lamp')) this.lights.push({ x: e.x, y: e.y - 2, r: (shape.tip === 'flame' ? 44 : 34) * s, power: 0.55 + sin(p.time * 7) * 0.05 + p.beat * 0.3, color: lit });
      if (shape.horns === 'lure') { const q = H(sl * 1.05, -st * 0.4 - (shape.horn ?? 7) * 0.62); this.lights.push({ x: q.x, y: q.y, r: 40 * s, power: 0.7 + sin(p.time * 1.9) * 0.12, color: lit }); }
      if (shape.back === 'vents') this.lights.push({ x: spine[1]!.x, y: spine[1]!.y - 8 * s, r: 46 * s, power: 0.42 + this.flare * 0.3, color: lit });
      if (this.color.hide.mark >>> 24 === 254 || p.trait) this.lights.push({ x: spine[1]!.x, y: spine[1]!.y, r: 24 * s, power: 0.24 + p.beat * 0.4, color: this.color.hide.mark });
    }
    if (shape.tip === 'hook' || shape.wings) this.hand = this.feet.length ? this.feet[this.feet.length - 2]! : null;
  }

  private walk(dt: number, p: Puppet, speed: number) {
    const { shape } = this;
    const s = p.size;
    this.stepped = false;
    if (!this.feet.length) return;
    const reach = max(4, shape.legs) * s;
    const held = (p.mode === 'ground' || p.mode === 'cling') && !p.dead;
    const quick = held && speed > (shape.legs * 7 + 26) * s;
    this.gallop += (speed / (shape.legs * 2.1 + 14) / s ** 0.6) * dt * 3.1;
    const rush = clamp(speed / 170, 0, 1);
    const fwd = this.course(p);
    this.feet.forEach((foot, i) => {
      const pair = Math.floor(i / 2);
      const home = this.home(p, i);
      const lame = p.harm.leg && i === 0;
      if (held && p.rear > 0.4 && pair === 0 && shape.pairs > 1) {
        const root = this.spine[0]!;
        const sl = p.strike;
        const a = sl && (sl.kind === 'swipe' || sl.kind === 'slam') && i === 0 ? (sl.phase === 'warn' ? -1.7 : sl.phase === 'act' ? lerp(-1.1, 0.8, min(1, sl.t * 1.6)) : 0.6) : 0.35 + sin(p.time * 3 + i) * 0.1;
        foot.hang(dt, at(root.x + p.facing * cos(a) * reach * 0.95, root.y + sin(a) * reach * 0.95), 40);
      } else if (held && p.scratch > 0.2 && speed < 8 && i === this.feet.length - 2) {
        // A pata de trás sobe até o pescoço, ou até onde alcança, e coça.
        const hip = this.spine[shape.pairs === 1 ? this.n - 1 : round((pair / (shape.pairs - 1)) * (this.n - 1))]!;
        const a = 0.25 + sin(p.time * 26) * 0.3;
        foot.hang(dt, at(hip.x + p.facing * cos(a) * reach * 0.95, hip.y + sin(a) * reach * 0.7), 46);
      } else if (quick) {
        const k = shape.pairs === 1 ? this.n - 1 : round((pair / (shape.pairs - 1)) * (this.n - 1));
        const root = this.spine[k]!;
        const m = this.normals[k]!;
        const turn = this.gallop + pair * 2.4 + (i % 2) * (shape.pairs === 1 ? PI : 0.6);
        const o = cos(turn) * reach * 0.82 + (pair ? -0.05 : 0.18) * reach;
        const low = p.mode === 'ground' ? at(root.x + p.facing * o, ground(p.land, root.x + p.facing * o, p.y, 16, 22))
          : cast(p.land, at(root.x + m.x * 2, root.y + m.y * 2), Math.atan2(-m.y * reach + fwd.y * o, -m.x * reach + fwd.x * o), reach * 2 + 8) ?? home;
        const high = max(0, -sin(turn)) * reach * 0.46;
        const was = foot.swing;
        foot.x = low.x + m.x * high;
        foot.y = low.y + m.y * high;
        foot.swing = sin(turn) > 0 ? 1 : 0.5;
        if (was < 1 && foot.swing === 1) this.stepped = true;
        if (lame) { foot.x += m.x * reach * 0.3; foot.y += m.y * reach * 0.3; }
      } else if (held) {
        const other = this.feet[i ^ 1]!;
        const cross = this.feet[(i + 2) % this.feet.length]!;
        foot.step(dt, home, max(2.6, reach * 0.34 + speed * 0.03), other.swing >= 1 && (cross === foot || cross.swing >= 1 || cross.swing < 0.5), lerp(0.19, 0.09, rush) * s ** 0.4, (2.2 + rush * 4) * s);
        if (foot.stepped && speed > 10) this.stepped = true;
        if (lame && foot.swing < 1) foot.y = max(foot.y, home.y - 0.8);
      } else if (p.dead) foot.hang(dt, at(home.x + (i % 2 ? 3 : -2) * s, p.mode === 'ground' ? ground(p.land, home.x, p.y) - (i % 2) * s : home.y), 8);
      else foot.hang(dt, home, 22);
    });
  }

  private wag(dt: number, p: Puppet, speed: number) {
    const { shape, spine } = this;
    const s = p.size;
    const hip = spine[spine.length - 1]!;
    const front = spine[spine.length - 2]!;
    const back = Math.atan2(hip.y - front.y, hip.x - front.x);
    const f = p.facing;
    const { strike } = p;
    const water = p.mode === 'swim' || p.mode === 'fly';
    const whip = strike?.kind === 'tail' || strike?.kind === 'sting' ? strike : null;
    // Brava, a ponta chicoteia; com medo, o rabo cola no corpo.
    const wave = (i: number) => water ? sin(this.stride - 3 - i * 0.62) * 0.42 : sin(p.time * (p.raise > 0.3 ? 8 : 1.7) - i * 0.55 + p.seed) * (0.05 + i * 0.022) * (p.dead ? 0 : 1) * (1 + p.raise * 1.6) + sin(this.stride - i * 0.5) * 0.08 * min(1, speed / 40);
    const n = this.tail.nodes.length || this.tail.long.length;
    this.tail.update(dt, hip, (i) => {
      const t = i / n;
      if (whip) {
        // Enrola por cima das costas e estala para a frente.
        const over = whip.phase === 'warn' ? 2.3 * min(1, whip.age / 0.12) : whip.phase === 'act' ? 3.05 : 1.2;
        return back + f * over * (0.35 + t * 0.65);
      }
      const droop = p.dead ? 0.3 : p.mode === 'ground' ? (p.raise * -0.9 + p.fear * 0.55 + (p.lie > 0.5 ? 0.12 : 0)) * t - (shape.legs > 9 ? 0.5 - t * 1.15 : 0) : 0;
      const curl = p.lie > 0.5 ? t * 1.6 : 0;
      return back - f * (droop * -1) * 1 + wave(i) + f * curl * -0.6;
    }, whip?.phase === 'act' ? 1500 : p.dead ? 90 : 430, whip?.phase === 'act' ? 900 : p.dead ? 30 : 130, water ? 0 : 110, water ? 4.5 : 5.5, (x, y) => (p.mode === 'ground' ? ground(p.land, x, max(y, p.y - 6), 22, 30) - 0.8 * s : Infinity));
  }

  /** A cabeça: `u` para a frente, `v` para o lado de baixo. */
  private frame(p: Puppet) {
    const s = p.size;
    const a = this.bow;
    const flip = p.mode === 'cling' ? (p.nx * -sin(a) + p.ny * cos(a) < 0 ? 1 : -1) : cos(a) < 0 ? -1 : 1;
    return (u: number, v: number): Spot => {
      const q = turned(u * s, v * s * flip, a);
      return at(this.head.x + q.x, this.head.y + q.y);
    };
  }

  zones(p: Puppet): Zone[] {
    const { shape, spine } = this;
    const s = p.size;
    const [sl, st] = shape.skull;
    const list = [zone('head', this.frame(p)(sl * 0.4, 0), sl * 0.6 * s, st * 0.85 * s)];
    const r = shape.body[0] * 0.9 * s * p.heft;
    for (let i = 0; i + 1 < spine.length; i += 1) list.push(span(shape.back === 'crystals' || shape.head === 'shovel' ? 'shell' : 'body', spine[i]!, spine[i + 1]!, r));
    if (shape.legs > 5 && this.feet.length) { const [a, b] = [spine[0]!, spine[spine.length - 1]!]; list.push({ part: 'leg', x0: min(a.x, b.x) - 3 * s, x1: max(a.x, b.x) + 3 * s, y0: max(a.y, b.y), y1: max(...this.feet.map((q) => q.y)) }); }
    const { nodes } = this.tail;
    for (let i = 1; i < nodes.length; i += 2) list.push(zone('tail', nodes[i]!, max(1.6, lerp(shape.tail[1], shape.tail[2], i / nodes.length) * s)));
    if (this.spread > (shape.perch ? 0.86 : 0.4) && shape.wings) { const w = this.wing(p, false); list.push(span('wing', w.wrist, w.tip, 2 * s)); }
    return list;
  }

  // ------------------------------------------------------------------ desenho

  draw(ink: Ink, p: Puppet) {
    const { shape, color, spine } = this;
    const s = p.size;
    const { hide } = color;
    const [rc, rw, rh] = shape.body;
    const fat = p.heft * (1 + sin(p.time * 1.8 + p.seed) * 0.02);
    const radius = (t: number) => (t < 0.5 ? lerp(rc, rw, t * 2) : lerp(rw, rh, t * 2 - 1)) * s * fat;
    if (shape.wings && shape.wings !== 'fins') this.drawWing(ink, p, true);
    else if (shape.wings) this.drawFin(ink, p, true);
    for (let i = 1; i < this.feet.length; i += 2) this.leg(ink, p, i, this.farHide);
    if (shape.back) this.ridge(ink, p, true);
    // Rabo, da ponta para a base.
    const { nodes } = this.tail;
    const hip = spine[spine.length - 1]!;
    const m = nodes.length;
    const thick = (t: number) => lerp(shape.tail[1], shape.tail[2], t ** 0.85) * s * (0.6 + fat * 0.4);
    const warm = (t: number) => clamp((t - 0.42) / 0.55, 0, 1);
    this.drawTip(ink, p, true);
    for (let i = m - 1; i >= 0; i--) {
      const [a, b] = [i ? nodes[i - 1]! : hip, nodes[i]!];
      // Quem tem a cor viva à parte só a mostra bem na ponta.
      const end = color.gore && i >= m - 2 ? color.gore : hide;
      ink.flow(a, b, thick(i / m), thick((i + 1) / m), end, end === hide ? warm(i / m) : (i - m + 2) * 0.45, end === hide ? warm((i + 1) / m) : (i - m + 3) * 0.45, 0, i * this.tail.long[0]! * s + 60);
    }
    this.drawTip(ink, p, false);
    for (let i = spine.length - 2; i >= 0; i--) {
      const [a, b] = [spine[i]!, spine[i + 1]!];
      const n = spine.length - 1;
      ink.flow(a, b, radius(i / n), radius((i + 1) / n), hide, 0, 0, 0, (i / n) * shape.long * s);
    }
    // O pescoço dele passa na frente da asa: o aviso do bote fica sempre à vista.
    if (shape.wings === 'torn') this.drawWing(ink, p, false);
    this.neck(ink, p, fat);
    if (color.gore) this.plates(ink, p, color.gore, fat, radius);
    if (shape.back) this.ridge(ink, p, false);
    this.wounds(ink, p, radius);
    if (p.trait) this.marks(ink, p, radius);
    for (let i = 0; i < this.feet.length; i += 2) this.leg(ink, p, i, hide);
    if (shape.frill && shape.frill !== 'antenna') this.ruff(ink, p, true);
    this.skull(ink, p);
    if (shape.frill) this.ruff(ink, p, false);
    if (shape.wings === 'torn') return;
    if (shape.wings && shape.wings !== 'fins') this.drawWing(ink, p, false);
    else if (shape.wings) this.drawFin(ink, p, false);
  }

  private neck(ink: Ink, p: Puppet, fat: number) {
    const { shape, color, spine, bend, head } = this;
    const s = p.size;
    const [, , r0, r1] = shape.neck;
    const chest = spine[0]!;
    if (shape.swan) {
      const line = this.throat(p);
      const n = line.length - 1;
      const top = this.napeOf(p);
      for (let k = 1; k <= n; k++) {
        const [a, b] = [line[k - 1]!, line[k]!];
        // Espinhos da nuca, deitados para trás.
        const out = top(a, b);
        const r = lerp(r0, r1, k / n) * s * fat;
        const l = (4.5 + chance(k, 3, p.seed) * 4) * s * (0.85 + this.flare * 0.45);
        const back = at((a.x - b.x) / (Math.hypot(a.x - b.x, a.y - b.y) || 1), (a.y - b.y) / (Math.hypot(a.x - b.x, a.y - b.y) || 1));
        ink.blade(at(b.x + out.x * r * 0.5, b.y + out.y * r * 0.5), at(b.x + out.x * (r + l) + back.x * l * (0.7 - this.flare * 0.4), b.y + out.y * (r + l) + back.y * l * (0.7 - this.flare * 0.4)), 3.2 * s, color.hide, 0, 0.5, 0.2);
        ink.flow(a, b, lerp(r0, r1, (k - 1) / n) * s * fat, r, color.hide, 0, 0, 0.02, 200 + k * 7);
      }
      return;
    }
    // Curva macia do peito à nuca.
    const steps = shape.neck[0] > 14 ? 5 : 3;
    let prev: Spot = chest;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const w = 1 - t;
      const q = at(w * w * chest.x + 2 * w * t * (bend.x * 2 - (chest.x + head.x) / 2) + t * t * head.x, w * w * chest.y + 2 * w * t * (bend.y * 2 - (chest.y + head.y) / 2) + t * t * head.y);
      ink.flow(prev, q, lerp(r0, r1, (k - 1) / steps) * s * fat, lerp(r0, r1, t) * s * fat, color.hide, ((k - 1) / steps) ** 1.4 * 0.85, t ** 1.4 * 0.85, 0.02, 200 + k * 7);
      prev = q;
    }
  }

  /** Do peito à nuca, em S: a base avança, a nuca recua e a cabeça volta para a frente. No bote, estica. */
  private throat(p: Puppet): Spot[] {
    const { shape, spine, head } = this;
    const chest = spine[0]!;
    const nl = shape.neck[0] * p.size;
    const fwd = this.course(p);
    const top = this.topOf(p, fwd);
    const curl = clamp((1.14 - Math.hypot(head.x - chest.x, head.y - chest.y) / nl) / 0.34, 0, 1) * (p.dead ? 0.15 : 1) * (1 - p.lie * 0.6);
    const put = (o: Spot, u: number, v: number) => at(o.x + (fwd.x * u + top.x * v) * nl, o.y + (fwd.y * u + top.y * v) * nl);
    const a = mid(mid(chest, head, 1 / 3), put(chest, 0.5, 0.2), curl);
    const b = mid(mid(chest, head, 2 / 3), put(head, -0.5, 0.08), curl);
    return Array.from({ length: 13 }, (_, k) => {
      const t = k / 12;
      const w = 1 - t;
      const [c0, c1, c2, c3] = [w * w * w, 3 * w * w * t, 3 * w * t * t, t * t * t];
      return at(c0 * chest.x + c1 * a.x + c2 * b.x + c3 * head.x, c0 * chest.y + c1 * a.y + c2 * b.y + c3 * head.y);
    });
  }
  /** O lado das costas de um trecho que vai do corpo para a cabeça. */
  private napeOf(p: Puppet) {
    const fwd = this.course(p);
    const top = this.topOf(p, fwd);
    const f = fwd.y * top.x - fwd.x * top.y >= 0 ? 1 : -1;
    return (a: Spot, b: Spot) => { const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return at((f * (b.y - a.y)) / l, (-f * (b.x - a.x)) / l); };
  }
  /** O ventre em placas: pela frente do pescoço e por baixo do corpo. */
  private plates(ink: Ink, p: Puppet, gore: Hide, fat: number, radius: (t: number) => number) {
    const { shape, spine } = this;
    const s = p.size;
    const [, , r0, r1] = shape.neck;
    const top = this.napeOf(p);
    const plate = (a: Spot, b: Spot, ra: number, rb: number, from: number, t: number, light: number) => {
      const u = top(a, b);
      const edge = (o: Spot, r: number) => at(o.x - u.x * r, o.y - u.y * r);
      ink.poly([edge(a, ra * from), edge(a, ra * 0.97), edge(b, rb * 0.97), edge(b, rb * from)], (x, y) => shade(gore, t, light + ((x + y) & 1) * 0.08));
      // O vinco entre uma placa e a outra.
      ink.line(edge(a, ra * (from + 0.08)), edge(a, ra * 0.94), shade(gore, t * 0.42, 0.25));
    };
    const n = spine.length - 1;
    for (let i = n; i > 0; i--) for (const half of [1, 0]) {
      const [a, b] = [mid(spine[i]!, spine[i - 1]!, half * 0.5), mid(spine[i]!, spine[i - 1]!, half * 0.5 + 0.5)];
      const u = (i - half * 0.5) / n;
      plate(a, b, radius(u), radius(max(0, u - 0.5 / n)), 0.5, 0.42 + (1 - u) * 0.3, 0.3);
    }
    const line = shape.swan ? this.throat(p) : [spine[0]!, this.bend, this.head];
    const m = line.length - 1;
    for (let k = 1; k <= m; k++) plate(line[k - 1]!, line[k]!, lerp(r0, r1, (k - 1) / m) * s * fat, lerp(r0, r1, k / m) * s * fat, 0.06, 1 - (k / m) * 0.25, 0.5 + sin((k / m) * PI) * 0.22);
  }

  private leg(ink: Ink, p: Puppet, i: number, use: Hide) {
    const { shape, spine, n } = this;
    const s = p.size;
    const pair = Math.floor(i / 2);
    const fore = pair === 0 && shape.pairs > 1;
    const k = shape.pairs === 1 ? n - 1 : round((pair / (shape.pairs - 1)) * (n - 1));
    const c = spine[k]!;
    const m = this.normals[k] ?? at(0, -1);
    const r = (fore ? shape.body[0] : shape.body[2]) * s;
    const root = at(c.x - m.x * r * 0.35, c.y - m.y * r * 0.35);
    const foot = this.feet[i]!;
    const long = max(4, shape.legs) * s * 1.12;
    const [top, wrist, hand] = shape.limb;
    const fwd = this.course(p);
    const bendSide = (fwd.x * m.y - fwd.y * m.x) * (fore ? -1 : 1);
    const low = shape.legs < shape.body[0] + 3;
    // Os baixos dobram o cotovelo para cima, como quem rasteja.
    const joint = low ? at(lerp(root.x, foot.x, 0.55) + m.x * long * 0.42 + fwd.x * (fore ? 1 : -1) * 2 * s, lerp(root.y, foot.y, 0.55) + m.y * long * 0.42 + fwd.y * (fore ? 1 : -1) * 2 * s)
      : knee(root, foot, long * 0.56, long * 0.6, bendSide > 0 ? 1 : -1);
    const lift = i % 2 ? -0.06 : 0.04;
    ink.flow(root, joint, top * s, wrist * 1.25 * s, use, 0, 0.35, lift);
    if (shape.spear) {
      ink.flow(joint, foot, wrist * 1.7 * s, 0.5 * s, use, 0.55, 1, lift);
      return;
    }
    ink.flow(joint, foot, wrist * 1.2 * s, wrist * s, use, 0.4, 0.95, lift);
    // Mão aberta, de dedos coloridos.
    const flat = Math.atan2(fwd.y, fwd.x);
    const swing = foot.swing < 1 || this.loose(p) ? 0.55 : 0;
    const turnDown = cos(flat) * -m.y + sin(flat) * m.x > 0 ? 1 : -1;
    for (let d = 0; d < 3; d++) {
      const a = flat + turnDown * (swing + (d - 1) * 0.34) + (swing ? 0 : turnDown * 0.05);
      ink.line(foot, at(foot.x + cos(a) * hand * s * (d === 1 ? 1.1 : 0.9), foot.y - 0.4 + sin(a) * hand * s), shade(use, 1, d === 0 ? 0.8 : 0.5), s > 1.7 ? 2 : 1);
    }
    if (p.harm.leg === BROKEN && i === 0) for (let v = 0; v < 5; v++) ink.mark(lerp(joint.x, foot.x, v / 7), lerp(joint.y, foot.y, v / 7), pack('#d84a5a'));
  }

  // ---------------------------------------------------------------- enfeites

  /** Um ponto do lombo e a direção para fora dele: `t` de 0, na nuca, a 1, no quadril; depois disso, no rabo. */
  private crest(p: Puppet, t: number): { q: Spot; out: Spot; r: number; back: Spot } {
    const { shape, spine } = this;
    const s = p.size;
    const { nodes } = this.tail;
    const line: Spot[] = t <= 1 ? spine : [spine[spine.length - 1]!, ...nodes];
    const k = clamp((t <= 1 ? t : t - 1) * (line.length - 1), 0, line.length - 1.001);
    const i = Math.floor(k);
    const [a, b] = [line[i]!, line[i + 1]!];
    const q = mid(a, b, k - i);
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const back = at((b.x - a.x) / l, (b.y - a.y) / l);
    const m = p.mode === 'cling' ? at(p.nx, p.ny) : at(0, -1);
    let out = at(back.y, -back.x);
    if (out.x * m.x + out.y * m.y < 0 || (abs(out.y) < 0.1 && p.mode !== 'cling' && out.x * p.facing > 0)) out = at(-out.x, -out.y);
    const [rc, rw, rh] = shape.body;
    const r = t <= 1 ? (t < 0.5 ? lerp(rc, rw, t * 2) : lerp(rw, rh, t * 2 - 1)) * p.heft : lerp(shape.tail[1], shape.tail[2], (t - 1) ** 0.85);
    return { q, out, r: r * s, back };
  }

  private ridge(ink: Ink, p: Puppet, far: boolean) {
    const { shape, color } = this;
    const s = p.size;
    const size = (shape.ridge ?? 5) * s;
    const use = far ? this.farHide : color.hide;
    const kind = shape.back!;
    const up = this.flare;
    const each = (count: number, from: number, to: number, fn: (c: ReturnType<Drake['crest']>, i: number, t: number, k: number) => void) => {
      for (let i = count - 1; i >= 0; i--) {
        const t = i / max(1, count - 1);
        fn(this.crest(p, lerp(from, to, t)), i, t, chance(i, 6, p.seed));
      }
    };
    const stem = (c: ReturnType<Drake['crest']>, l: number, lean: number) => at(c.q.x + (c.out.x * (1 - lean) + c.back.x * lean) * (c.r + l), c.q.y + (c.out.y * (1 - lean) + c.back.y * lean) * (c.r + l));
    const root = (c: ReturnType<Drake['crest']>, k = 0.7) => at(c.q.x + c.out.x * c.r * k, c.q.y + c.out.y * c.r * k);
    if (kind === 'blades') { if (!far) each(round(5 + shape.long / 6), 0, 1.75, (c, _i, t, k) => { const l = size * (0.55 + 0.6 * sin(min(1, t * 1.15 + 0.18) * PI)) * (0.85 + k * 0.3); ink.blade(root(c), stem(c, l, 0.52 - up * 0.3), max(1.6, l * 0.3), use, 0.25, 1, 0.3); }); }
    else if (kind === 'quills') { each(round(6 + shape.long / 5), 0, 1.7, (c, i, t, k) => { if ((i % 2 === 0) !== far) return; const l = size * (0.7 + 0.5 * sin(t * PI)) * (0.8 + k * 0.4); const e = stem(c, l, 0.4 - up * 0.35 + sin(p.time * 2 + i) * 0.04); ink.line(root(c), e, shade(use, 0.35, 0.5)); ink.drop(e, max(0.9, 0.85 * s), use, 1, 0.1); }); }
    else if (kind === 'lumps') { if (!far) for (const row of [0.95, 0.35]) each(round(7 + shape.long / 5), 0.02, 1.7, (c, i, t) => ink.drop(at(c.q.x + c.out.x * c.r * row, c.q.y + c.out.y * c.r * row), (row > 0.5 ? 1 : 0.62) * size * 0.3 * (0.7 + 0.5 * sin(t * PI)) + (i % 2) * 0.3, use, 1, 0.08)); }
    else if (kind === 'vents') { if (!far) each(4, 0.1, 0.95, (c, i, _t, k) => { const e = stem(c, size * (0.42 + k * 0.2), 0.12); ink.flow(root(c, 0.5), e, size * 0.34, size * 0.24, use, 0, 0.3); const hot = sin(p.time * 2.6 + i * 1.7) * 0.5 + 0.5; ink.drop(e, max(1, size * 0.17), use, 0.6 + hot * 0.4 * (0.6 + up * 0.4), 0.3); ink.dot(e.x, e.y, color.hide.glow); }); }
    else if (kind === 'sail') {
      if (far) return;
      const n = 7;
      const tips = Array.from({ length: n }, (_, i) => { const t = i / (n - 1); const c = this.crest(p, lerp(0.02, 1.25, t)); return { b: root(c, 0.6), e: stem(c, size * sin((0.12 + t * 0.8) * PI) * (0.5 + up * 0.5 + 0.12 * sin(p.time * 1.6 + i)), 0.24) }; });
      for (let i = 0; i + 1 < n; i++) { const [a, b] = [tips[i]!, tips[i + 1]!]; const dip = mid(mid(a.e, b.e), mid(a.b, b.b), 0.24); ink.poly([a.b, a.e, dip, b.e, b.b], (x, y) => shade(use, clamp(0.35 + Math.hypot(x - a.b.x, y - a.b.y) / (size * 1.5), 0, 0.9), 0.4 + ((x + y) & 1) * 0.12)); }
      for (const q of tips) ink.line(q.b, q.e, shade(use, 1, 0.75));
    } else if (kind === 'reeds') each(round(9 + shape.long / 4), 0.02, 1.3, (c, i, _t, k) => { if ((i % 3 === 0) !== far) return; const l = size * (0.6 + k * 0.75); const e = at(c.q.x + sin(p.time * 0.9 + i) * (1 + p.wind) * s + (k - 0.5) * 5 * s, c.q.y - c.r - l); ink.line(root(c, 0.4), e, shade(use, 0.12, 0.35 + k * 0.4), k > 0.5 ? 2 : 1); if (k > 0.62) ink.line(at(e.x, e.y), at(e.x, e.y + l * 0.28), shade(color.horn, 0.6, 0.5), 2); });
    else if (kind === 'crystals') each(round(4 + shape.long / 7), 0, 1.15, (c, i, t, k) => { if ((i % 2 === 1) !== far) return; const l = size * (0.55 + k * 0.7) * (0.6 + 0.6 * sin((t * 0.8 + 0.15) * PI)); const a = Math.atan2(c.out.y, c.out.x) + (k - 0.5) * 0.9; const b = root(c, 0.5); const w = l * 0.24 + 0.8; const side = way(a + PI / 2, w); const e = at(b.x + cos(a) * l, b.y + sin(a) * l); const sh = mid(b, e, 0.68); ink.poly([at(b.x + side.x, b.y + side.y), at(sh.x + side.x * 1.1, sh.y + side.y * 1.1), e, at(sh.x - side.x * 1.1, sh.y - side.y * 1.1), at(b.x - side.x, b.y - side.y)], (x, y) => { const v = (x - b.x) * -sin(a) + (y - b.y) * cos(a); return shade(use, 0.75 + 0.25 * k, v < -w * 0.1 ? 0.95 : v < w * 0.45 ? 0.5 : 0.15); }); });
    else if (kind === 'leaves') each(round(7 + shape.long / 5), 0, 1.6, (c, i, t, k) => { if ((i % 2 === 1) !== far) return; const l = size * (0.7 + 0.6 * sin((t * 0.85 + 0.1) * PI)) * (0.85 + k * 0.3); const e = stem(c, l, 0.45 - up * 0.3 + sin(p.time * 1.4 + i * 0.8) * 0.05); const b = root(c, 0.6); ink.blade(b, e, max(2, l * 0.5), use, 0.45, 1, 0.45); ink.line(b, e, shade(use, 0.35, 0.3)); });
    else if (kind === 'feathers') { if (!far) for (const row of [0, 1, 2]) each(round(6 + shape.long / 5), 0, 1.3 - row * 0.15, (c, _i, t, k) => { const b = at(c.q.x + c.out.x * c.r * (0.9 - row * 0.5) + c.back.x * row * 2 * s, c.q.y + c.out.y * c.r * (0.9 - row * 0.5) + c.back.y * row * 2 * s); const l = size * (0.7 + k * 0.4) * (1 - row * 0.12); const lean = 0.72 - up * 0.42; ink.blade(b, at(b.x + (c.out.x * (1 - lean) + c.back.x * lean) * l, b.y + (c.out.y * (1 - lean) + c.back.y * lean) * l), max(2, l * 0.42), use, row === 0 ? 0.12 : 0, 0.3 + t * 0.35, 0.3); }); }
    else if (kind === 'ribs') { if (!far) each(round(4 + shape.long / 6), 0.05, 0.95, (c, _i, t) => { const l = size * (0.8 + 0.4 * sin(t * PI)); ink.blade(root(c, 0.3), stem(c, l * 0.8, 0.3 - up * 0.2), max(1.6, l * 0.22), color.horn, 0.2, 1, 0.3); const b = at(c.q.x - c.out.x * c.r * 0.2, c.q.y - c.out.y * c.r * 0.2); ink.blade(b, at(b.x - c.out.x * c.r * 1.25 + c.back.x * 2.5 * s, b.y - c.out.y * c.r * 1.25 + c.back.y * 2.5 * s), 1.8 * s, color.horn, 0.7, 0.1, 0.3); }); }
  }

  private drawTip(ink: Ink, p: Puppet, under: boolean) {
    const { shape, color } = this;
    const { nodes } = this.tail;
    if (!shape.tip || nodes.length < 2) return;
    const s = p.size;
    const size = (shape.flag ?? 7) * s;
    const hide = color.gore ?? color.hide;
    const e = nodes[nodes.length - 1]!;
    const b = nodes[nodes.length - 2]!;
    const a = Math.atan2(e.y - b.y, e.x - b.x);
    const up = this.flare;
    if (shape.tip === 'fan') { if (under) for (let i = 0; i < 6; i++) { const d = (i - 2.5) * (0.24 + up * 0.14); ink.blade(b, at(e.x + cos(a + d) * size, e.y + sin(a + d) * size), max(1.6, size * 0.17), hide, 0.6, 1, 0.6); } }
    else if (shape.tip === 'quills') { for (let i = 0; i < 8; i++) { if ((i % 2 === 0) !== under) continue; const q = nodes[max(0, nodes.length - 1 - Math.floor(i / 2))]!; const d = (i % 2 ? 1 : -1) * (0.7 - up * 0.2) + (i > 5 ? 0 : 0.05 * i); ink.blade(q, at(q.x + cos(a + d) * size * (1 - i * 0.07), q.y + sin(a + d) * size * (1 - i * 0.07)), max(1.2, size * 0.13), color.horn, 0.5, 1, 0.3); } }
    else if (shape.tip === 'paddle') { if (under) for (let i = 2; i < nodes.length; i++) { const [q, r] = [nodes[i]!, nodes[i - 1]!]; const g = Math.atan2(q.y - r.y, q.x - r.x) + PI / 2; const l = size * sin((i / nodes.length) * PI * 0.92) * 0.75; for (const d of [1, -1]) ink.poly([r, at(r.x + cos(g) * l * d * 0.9, r.y + sin(g) * l * d * 0.9), at(q.x + cos(g) * l * d + cos(a) * 2 * s, q.y + sin(g) * l * d + sin(a) * 2 * s), q], shade(hide, 0.55 + 0.45 * (i / nodes.length), d > 0 ? 0.35 : 0.65)); } }
    else if (shape.tip === 'club') { if (!under) { ink.drop(e, size * 0.42, color.horn, 0.6); for (let i = 0; i < 5; i++) { const d = a + (i - 2) * 0.72; ink.blade(e, at(e.x + cos(d) * size * 0.78, e.y + sin(d) * size * 0.78), max(1.6, size * 0.2), color.horn, 0.5, 1, 0.2); } } }
    else if (shape.tip === 'leaf') { if (under) for (const d of [-0.5, 0, 0.5]) { const q = at(e.x + cos(a + d) * size, e.y + sin(a + d) * size); ink.blade(b, q, size * 0.42, hide, 0.6, 1, 0.5); ink.line(b, mid(b, q, 0.85), shade(hide, 0.5, 0.3)); } }
    else if (shape.tip === 'branch') { if (!under) { const twig = (o: Spot, g: number, l: number, deep: number) => { const q = at(o.x + cos(g) * l, o.y + sin(g) * l); ink.line(o, q, shade(color.horn, deep ? 0.9 : 0.4, 0.5), deep || s < 1 ? 1 : 2); if (deep < 2) { twig(q, g - 0.5, l * 0.6, deep + 1); twig(q, g + 0.42, l * 0.52, deep + 1); } }; twig(e, a - 0.15 * p.facing, size * 0.7, 0); } }
    else if (shape.tip === 'flame') { if (!under) for (let i = 0; i < 6; i++) { const t = (p.time * 2.4 + i / 6) % 1; const q = at(e.x + cos(a) * t * size * 0.4 + sin(p.time * 9 + i * 2) * 1.4 * s * t, e.y - t * size); ink.drop(q, max(0.6, (1 - t) * size * 0.26), hide, 1, 0.35 - t * 0.3); if (t < 0.4) ink.dot(q.x, q.y, hide.glow); } }
    else if (shape.tip === 'fork') { if (under) for (const d of [-0.55, 0.55]) ink.blade(b, at(e.x + cos(a + d * (1 + up * 0.5)) * size, e.y + sin(a + d * (1 + up * 0.5)) * size), size * 0.3, hide, 0.6, 1, 0.35); }
    else if (shape.tip === 'lamp') { if (!under) { const beat = 0.6 + 0.4 * sin(p.time * 2 + p.seed); ink.drop(e, size * 0.36, hide, 1, 0.2); ink.dot(e.x, e.y, hide.glow); if (beat > 0.6 || p.beat > 0.4) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) ink.dot(e.x + x, e.y + y, hide.glow); } }
    else if (!under) { const q = at(e.x + cos(a) * size * 0.6, e.y + sin(a) * size * 0.6); ink.blade(e, q, 2.2 * s, color.horn, 0.5, 0.9, 0.2); ink.blade(q, at(q.x + cos(a - 1.9 * p.facing) * size * 0.6, q.y + sin(a - 1.9 * p.facing) * size * 0.6), 1.8 * s, color.horn, 0.9, 1, 0.1); }
  }

  private ruff(ink: Ink, p: Puppet, far: boolean) {
    const { shape, color } = this;
    const s = p.size;
    const [, st] = shape.skull;
    const size = shape.ruff ?? 7;
    const use = far ? this.farHide : color.hide;
    const H = this.frame(p);
    const up = this.flare;
    const droop = p.fear > 0.4 ? 0.35 : 0;
    const spray = (count: number, wide: number, fn: (b: Spot, e: Spot, i: number) => void) => {
      for (let i = 0; i < count; i++) {
        const k = count > 1 ? i / (count - 1) - 0.5 : 0;
        const a = PI + k * wide * (0.65 + up * 0.75) + (far ? 0.18 : 0) + sin(p.time * 2.2 + i * 1.3) * 0.05 - droop * 0.3;
        const l = size * (1 - abs(k) * 0.35) * (0.8 + up * 0.35 - droop * 0.4);
        const b = H(-st * 0.35 + (far ? 1 : 0), k * st * 1.1);
        fn(b, H(-st * 0.35 + cos(a) * l + (far ? 1 : 0), k * st * 1.1 + sin(a) * l), i);
      }
    };
    if (shape.frill === 'gills') spray(far ? 2 : 3, 1.9, (b, e) => { ink.line(b, e, shade(use, 1, far ? 0.4 : 0.6), s > 1.3 ? 2 : 1); const n = 4; for (let k = 1; k <= n; k++) for (const d of [-1, 1]) { const q = mid(b, e, 0.25 + (k / n) * 0.75); const g = Math.atan2(e.y - b.y, e.x - b.x) + d * 0.9; ink.line(q, at(q.x + cos(g) * 1.9 * s, q.y + sin(g) * 1.9 * s), shade(use, 1, d > 0 ? 0.35 : 0.8)); } });
    else if (shape.frill === 'mane') spray(far ? 4 : 6, 2.3, (b, e, i) => ink.blade(b, e, 2.6 * s, use, 0.9 - (i % 2) * 0.3, 0.55, 0.3));
    else if (shape.frill === 'leaf') spray(far ? 2 : 4, 2, (b, e) => { ink.blade(b, e, size * 0.42 * s, use, 0.95, 0.7, 0.5); ink.line(b, mid(b, e, 0.8), shade(use, 0.55, 0.3)); });
    else if (shape.frill === 'collar') {
      // Leque que só abre quando ele quer assustar.
      const open = 0.28 + up * 0.95;
      const n = 7;
      const rim = Array.from({ length: n }, (_, i) => { const a = PI + (i / (n - 1) - 0.5) * 2.7 * open; return H(cos(a) * size * (0.75 + open * 0.4), sin(a) * size * (0.75 + open * 0.5)); });
      const hub = H(-st * 0.2, 0);
      for (let i = 0; i + 1 < n; i++) ink.poly([hub, rim[i]!, mid(mid(rim[i]!, rim[i + 1]!), hub, 0.14), rim[i + 1]!], (x, y) => shade(use, clamp(Math.hypot(x - hub.x, y - hub.y) / (size * s), 0.25, 1), i % 2 ? 0.35 : 0.6));
      for (const q of rim) ink.line(hub, q, shade(use, 0.6, 0.2));
    } else if (!far && (shape.frill === 'whiskers' || shape.frill === 'antenna')) this.threads.forEach((c, i) => {
      let prev: Spot = shape.frill === 'antenna' ? H(shape.skull[0] * 0.05, -st * 0.75) : H(shape.skull[0] * 0.85, st * 0.2);
      c.nodes.forEach((q, k) => {
        const end = k === c.nodes.length - 1;
        if (shape.frill === 'antenna') ink.flow(prev, q, (1.5 - k * 0.14) * s, (1.4 - k * 0.14) * s, i ? this.farHide : color.hide, k % 2 ? 0.75 : 1, k % 2 ? 1 : 0.75);
        else ink.line(prev, q, shade(i ? this.farHide : color.hide, 1, 0.7));
        if (end && (shape.frill === 'antenna' || p.beat > 0.3)) ink.dot(q.x, q.y, color.hide.glow);
        prev = q;
      });
    });
  }

  private horns(ink: Ink, p: Puppet, far: boolean) {
    const { shape, color } = this;
    const { horns } = shape;
    if (!horns) return;
    const s = p.size;
    const [sl, st] = shape.skull;
    const size = shape.horn ?? 7;
    const use = far ? this.farHorn : color.horn;
    const H0 = this.frame(p);
    const H = far ? (u: number, v: number) => H0(u + 1.3, v - 0.4) : H0;
    const broken = !far && p.harm.head ? (p.harm.head === BROKEN ? 0.35 : 0.65) : 1;
    const base = H(-st * 0.15, -st * 0.62);
    const spike = (a: number, l: number, w: number, from = base) => { const q = turned(l * broken, 0, a); const o = H(0, 0); const e = H(q.x, q.y); ink.blade(from, at(from.x + e.x - o.x, from.y + e.y - o.y), w * s, use, 0.55, 1, 0.12); };
    if (horns === 'swept') {
      // Vários, claros, todos para trás: dois compridos na testa e os menores descendo pela nuca.
      spike(-2.62 - (far ? 0.16 : 0), size, 2.7);
      spike(-2.95 - (far ? 0.12 : 0), size * 0.78, 2.5, H(-st * 0.4, -st * 0.42));
      spike(-3.2, size * 0.56, 2.2, H(-st * 0.5, -st * 0.02));
      if (!far) { spike(-3.5, size * 0.42, 1.9, H(-st * 0.35, st * 0.45)); spike(-2.3, size * 0.4, 1.7, H(sl * 0.16, -st * 0.72)); }
    } else if (horns === 'back') spike(-2.75 - (far ? 0.1 : 0), size, 2.6);
    else if (horns === 'up') spike(-1.85 - (far ? 0.22 : 0), size, 2.4);
    else if (horns === 'fork') { spike(-2.2, size, 2.4); spike(-2.95, size * 0.72, 2); }
    else if (horns === 'single') { if (!far) spike(-0.75, size, 2.6, H(sl * 0.42, -st * 0.55)); }
    else if (horns === 'crown') for (let i = 0; i < 3; i++) spike(-1.5 - i * 0.5 - (far ? 0.25 : 0), size * (1 - abs(i - 1) * 0.24), 2);
    else if (horns === 'curl') { for (let i = 0; i < round(11 * broken); i++) { const a = -2 - i * 0.4; const k = size * 0.56 * (1 - i * 0.035); ink.drop(H(-st * 0.5 + cos(a) * k * 0.95, -st * 0.05 + sin(a) * k), max(0.7, (1.9 - i * 0.12) * s), use, 0.4 + i * 0.05, i % 3 ? 0.06 : -0.15); } }
    else if (horns === 'antler') { const twig = (o: Spot, a: number, l: number, deep: number) => { const q = turned(l, 0, a); const [z, e] = [H0(0, 0), H0(q.x, q.y)]; const t = at(o.x + e.x - z.x, o.y + e.y - z.y); ink.line(o, t, shade(use, 0.6 + deep * 0.2, 0.6), deep || s < 1 ? 1 : 2); if (deep < 2 && broken > 0.5) { twig(t, a + 0.55, l * 0.6, deep + 1); twig(t, a - 0.35, l * 0.7, deep + 1); } }; twig(base, -2.1 - (far ? 0.25 : 0), size * 0.55, 0); }
    else if (horns === 'ears') {
      // Orelhas moles: em pé atentas, deitadas de medo.
      const lay = p.fear > 0.35 ? 1.1 : p.raise > 0.3 ? 0.55 : 0.1 + (sin(p.time * 0.7 + p.seed + (far ? 1 : 0)) > 0.93 ? 0.3 : 0);
      spike(-1.72 - lay - (far ? 0.14 : 0), size, 3);
    } else if (horns === 'lure' && !far) {
      const a = H(sl * 0.2, -st * 0.7);
      const b = H(sl * 0.55, -st * 0.7 - size);
      const c = H(sl * 1.05 + sin(p.time * 1.7) * 1.2, -st * 0.4 - size * 0.62 + sin(p.time * 2.3) * 1.2);
      ink.line(a, b, shade(use, 0.4, 0.5));
      ink.line(b, c, shade(use, 0.6, 0.5));
      ink.drop(c, 1.7 * s, color.hide, 1, 0.3);
      ink.dot(c.x, c.y, color.hide.glow);
      ink.dot(c.x + 1, c.y, color.hide.glow);
    }
  }

  private skull(ink: Ink, p: Puppet) {
    const { shape, color } = this;
    const s = p.size;
    const [sl, st] = shape.skull;
    const { hide } = color;
    const H = this.frame(p);
    const g = this.gape;
    this.horns(ink, p, true);
    const drop = g * (shape.head === 'gator' ? 0.72 : 0.6);
    const rise = -g * (shape.head === 'gator' ? 0.32 : 0.22);
    const hinge = [sl * 0.06, st * 0.32] as const;
    const L = (u: number, v: number) => { const q = turned(u - hinge[0], v - hinge[1], drop); return H(q.x + hinge[0], q.y + hinge[1]); };
    const U = (u: number, v: number) => { const q = turned(u - hinge[0], v - hinge[1], rise); return H(q.x + hinge[0], q.y + hinge[1]); };
    const paint = (points: readonly Spot[], t: number, light = 0.5) => {
      let [top, low] = [Infinity, -Infinity];
      for (const q of points) [top, low] = [min(top, q.y), max(low, q.y)];
      ink.poly(points, (x, y) => shade(hide, t - ((x * 7 + y * 3) % 5 === 0 ? 0.06 : 0), light + 0.42 - ((y - top) / max(1, low - top)) * 0.7));
    };
    // Perfil de cada cabeça: a de cima e a mandíbula, em proporção do crânio.
    const P = PROFILE[shape.head];
    if (g > 0.1) {
      ink.poly([U(hinge[0], hinge[1]), U(sl * P.end, st * 0.2), L(sl * P.end * 0.92, st * 0.42), L(hinge[0], hinge[1])], (x, y) => ((x + y) % 4 ? GUM : THROAT));
      if (p.trait === 'ember' || shape.back === 'vents') { const q = mid(U(sl * 0.35, st * 0.3), L(sl * 0.35, st * 0.4)); ink.drop(q, st * 0.3 * s, hide, 1, 0.4); }
    }
    paint(P.jaw.map(([u, v]) => L(u * sl, v * st)), 0.86, 0.34);
    paint(P.top.map(([u, v]) => U(u * sl, v * st)), 1, 0.5);
    // Dentes em zigue-zague.
    if (P.teeth) {
      const n = round(P.teeth * (sl / 9));
      for (let i = 0; i < n; i++) {
        const u = lerp(0.3, P.end - 0.04, (i + 0.5) / n) * sl;
        const big = shape.head === 'gator' ? 1.9 : 1.15;
        const long = (i % 2 ? 0.8 : 1.5) * big * (0.5 + g * 0.6);
        const [a, b] = [U(u, st * 0.26), U(u - 0.3, st * 0.26 + long)];
        ink.line(a, b, TOOTH);
        if (g > 0.2) ink.line(L(u * 0.94, st * 0.34), L(u * 0.94 - 0.3, st * 0.34 - long * 0.85), TOOTH);
      }
    }
    if (g < 0.12) for (let u = 0.12; u < P.end; u += 0.5 / sl) { const q = U(u * sl, st * 0.27 + (P.teeth ? (Math.floor(u * sl) % 2) * 0.5 : 0)); if ((Math.floor(u * sl * 2) & 1) || !P.teeth) ink.mark(q.x, q.y, shade(hide, 0.1, 0.2)); }
    this.horns(ink, p, false);
    this.look(ink, p, U, P);
  }

  private look(ink: Ink, p: Puppet, H: (u: number, v: number) => Spot, P: Profile) {
    const { shape, color } = this;
    const s = p.size;
    const [sl, st] = shape.skull;
    const lit = as(pack(p.trait ? GLOWS[p.trait] : color.eye), GLOW);
    const q = H(P.eye[0] * sl, P.eye[1] * st);
    const [x, y] = [Math.floor(q.x), Math.floor(q.y)];
    if (shape.eye === 'none') {
      // Cego: só a testa lisa, e um risco onde seria o olho.
      ink.mark(x, y, shade(color.hide, 0.2, 0.2));
      return;
    }
    if (p.harm.head === BROKEN) {
      for (const [a, b] of [[0, 0], [1, 1], [-1, -1], [1, -1]] as const) ink.mark(x + a, y + b, a === b ? pack('#d84a5a') : shade(color.hide, 0.3, 0.1));
      return;
    }
    if (p.dead || p.wince > 0 || this.blink < 0 || (p.lie > 0.75 && !p.look)) {
      for (const a of [0, 1]) ink.mark(x + a, y, shade(color.hide, 0.15, 0.1));
      return;
    }
    if (shape.eye === 'many') {
      for (const [u, v] of [[0, 0], [0.18, 0.14], [-0.16, 0.12], [0.05, -0.2], [0.34, 0.2]] as const) { const e = H((P.eye[0] + u) * sl, (P.eye[1] + v) * st); ink.dot(e.x, e.y, lit); }
      return;
    }
    const big = shape.eye === 'big' ? 2 : 1;
    const wide = max(1, round((st * 0.3 + big * 0.6) * s));
    const tall = max(1, round((big === 2 ? st * 0.34 : st * 0.2) * s));
    // Olheira escura, e dentro dela o olho aceso que segue o alvo.
    for (let b = -1; b <= tall; b++) for (let a = -1; a <= wide; a++) if (!((a === -1 || a === wide) && (b === -1 || b === tall))) ink.mark(x + a, y + b, HOLLOW);
    const f = cos(this.bow) < 0 ? -1 : 1;
    const dy = p.look ? clamp(round((p.look.y - q.y) / 30), 0, max(0, tall - 1)) : 0;
    if (shape.eye === 'hollow') { ink.dot(x + (f > 0 ? wide - 1 : 0), y + dy, lit); return; }
    for (let b = 0; b < tall; b++) for (let a = 0; a < wide; a++) ink.dot(x + a, y + b, lit);
    if (wide > 1) ink.dot(x + (p.look ? (p.look.x > q.x ? wide - 1 : 0) : f > 0 ? wide - 1 : 0), y + min(tall - 1, dy), HOLLOW);
    // Brava, a pálpebra corta o olho em diagonal.
    if ((p.raise > 0.25 || p.strike) && tall > 1) ink.mark(x + (f > 0 ? wide - 1 : 0), y, HOLLOW);
  }

  // ------------------------------------------------------------------- asas

  private wing(p: Puppet, far: boolean) {
    const { shape, spine } = this;
    const s = p.size;
    const f = this.turn >= 0 ? 1 : -1;
    const span0 = (shape.span ?? 24) * s;
    const [arm, hand] = [span0 * 0.42, span0 * 0.58];
    const hurt = p.harm.wing && !far ? (p.harm.wing === BROKEN ? 0.3 : 0.7) : 1;
    const k = this.spread;
    const wave = sin(this.flap - (far ? 0.2 : 0)) * hurt;
    const lag = sin(this.flap - 0.9) * hurt;
    const chest = spine[0]!;
    const shoulder = at(lerp(chest.x, spine[1]!.x, 0.4) + (far ? f * 1.5 * s : 0), lerp(chest.y, spine[1]!.y, 0.4) - shape.body[0] * 0.5 * s);
    const fold = [PI - 0.85, PI + 0.38] as const;
    const open = [PI / 2 + 0.3 + wave * 0.9 - (far ? 0.4 : 0), PI / 2 + 0.72 + lag * 1.1 - (far ? 0.48 : 0)] as const;
    const a1 = lerp(fold[0], open[0], k) + (p.dead ? 0.9 : 0);
    const a2 = lerp(fold[1], open[1], k) + (p.harm.wing === BROKEN && !far ? 0.8 : 0) + (p.dead ? 0.5 : 0);
    const reach = lerp(0.72, 1, k);
    const wrist = at(shoulder.x + f * cos(a1) * arm * reach, shoulder.y - sin(a1) * arm * reach);
    const tip = at(wrist.x + f * cos(a2) * hand * reach, wrist.y - sin(a2) * hand * reach);
    const trail = shape.wings === 'torn' ? lerp(PI + 0.3, PI + 1.12 + lag * 0.4, k) : lerp(PI + 0.25, PI + 0.4 + lag * 0.28, k);
    return { shoulder, wrist, tip, a1, a2, trail, f, span: span0 };
  }

  private drawWing(ink: Ink, p: Puppet, far: boolean) {
    const { shape, color, spine } = this;
    const s = p.size;
    const use = far ? this.farHide : color.hide;
    const w = this.wing(p, far);
    const { shoulder, wrist, tip, a2, trail, f } = w;
    const torn = p.harm.wing && !far;
    const A = (o: Spot, a: number, l: number) => at(o.x + f * cos(a) * l, o.y - sin(a) * l);
    if (shape.wings === 'torn') {
      // Dedos pretos, compridos e em gancho, e entre eles um pano vermelho rasgado.
      const gore = far ? this.farGore : color.gore ?? use;
      const hip = spine[spine.length - 1]!;
      const n = 5;
      const wide = lerp(0.55, 1, this.spread);
      const ends = Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return i === n - 1 ? tip : A(wrist, lerp(trail, a2, t ** 0.9), w.span * lerp(0.46, 0.62, t) * wide); });
      /** Cada dedo abaúla para fora e volta na ponta. */
      const along = (i: number, t: number) => {
        const e = ends[i]!;
        const [dx, dy] = [e.x - wrist.x, e.y - wrist.y];
        const bow = (0.13 + i * 0.015) * f;
        const u = 1 - t;
        const c = at(wrist.x + dx * 0.55 + dy * bow, wrist.y + dy * 0.55 - dx * bow);
        return at(u * u * wrist.x + 2 * u * t * c.x + t * t * e.x, u * u * wrist.y + 2 * u * t * c.y + t * t * e.y);
      };
      const cloth = (a: (t: number) => Spot, b: (t: number) => Spot, o: Spot, i: number) => {
        const [ea, eb] = [a(0.9), b(0.86)];
        const edge: Spot[] = [];
        // A barra: comida por mordidas de fundura desigual, com fiapos no meio.
        for (let k = 1; k < 7; k++) {
          const t = k / 7;
          const bite = (k % 2 ? 0.2 : 0.06) + chance(i, k, p.seed) * 0.15 + sin(t * PI) * 0.09 + sin(this.flap - k * 0.4 + p.time * 1.3) * 0.02;
          edge.push(mid(mid(ea, eb, t), o, bite));
        }
        const rim = (g: (t: number) => Spot) => [0.25, 0.5, 0.75].map(g);
        const la = Math.hypot(ea.x - o.x, ea.y - o.y) || 1, lb = Math.hypot(eb.x - o.x, eb.y - o.y) || 1;
        ink.poly([o, ...rim(a), ea, ...edge, eb, ...rim(b).reverse()], (x, y) => {
          const da = abs((x - o.x) * (ea.y - o.y) - (y - o.y) * (ea.x - o.x)) / la;
          const db = abs((x - o.x) * (eb.y - o.y) - (y - o.y) * (eb.x - o.x)) / lb;
          const out = Math.hypot(x - o.x, y - o.y) / max(la, lb);
          // Escuro junto dos dedos, vivo no meio, com veios que correm para a barra.
          const vein = chance(Math.floor((Math.atan2(y - o.y, x - o.x) + 7) * 11), Math.floor(out * 5), p.seed + i) > 0.7 ? 0.3 : 0;
          const edge = (min(da, db) / (da + db || 1)) * 2;
          const t = clamp(edge * 2.1 - 0.12, 0, 1) - vein * (0.35 + out * 0.8) - out * 0.12 + ((x ^ y) & 1) * 0.06;
          return shade(gore, clamp(t + 0.04, 0, 1), 0.4 + (1 - out) * 0.2);
        });
      };
      if (!torn) cloth((t) => along(0, t), (t) => mid(wrist, at(hip.x, hip.y - shape.body[2] * 0.4 * s), t), wrist, 9);
      ink.poly([shoulder, wrist, mid(wrist, at(hip.x, hip.y - 2 * s), 0.62), at(hip.x, hip.y - 2 * s)], (x, y) => {
        const fold = Math.floor((Math.atan2(y - wrist.y, x - wrist.x) + 7) * 9);
        return shade(gore, clamp(0.2 + chance(fold, 3, p.seed) * 0.34 + ((x ^ y) & 1) * 0.07 + Math.hypot(x - shoulder.x, y - shoulder.y) / (w.span * 1.5), 0, 0.78), 0.3 + chance(fold, 4, p.seed) * 0.2);
      });
      for (let i = 0; i + 1 < n; i++) if (!torn || i % 2) cloth((t) => along(i, t), (t) => along(i + 1, t), wrist, i);
      for (let i = 0; i < n; i++) {
        let prev: Spot = wrist;
        for (let k = 1; k <= 6; k++) { const q = along(i, k / 6); ink.flow(prev, q, lerp(1.55, 0.5, (k - 1) / 6) * s, lerp(1.55, 0.5, k / 6) * s, use, 0, 0.15); prev = q; }
        // Farpas na borda da frente.
        if (i === n - 1) for (const t of [0.3, 0.52, 0.72]) { const q = along(i, t); ink.blade(q, A(q, a2 - 0.75, 4.6 * s), 1.9 * s, use, 0, 0.4, 0.2); }
      }
      ink.flow(shoulder, wrist, 3.1 * s, 2.2 * s, use, 0, 0.1);
      // O gancho do punho, curvado para a frente.
      const claw = A(wrist, w.a1 - 0.35, 6.5 * s);
      ink.blade(wrist, claw, 3 * s, use, 0, 0.5, 0.2);
      ink.blade(claw, A(claw, w.a1 - 1.7, 3.6 * s), 1.8 * s, use, 0.4, 0.8, 0.2);
    } else if (shape.wings === 'skin') {
      const hip = spine[spine.length - 1]!;
      const fingers = [0.18, 0.52, 0.8, 1].map((t, i) => A(wrist, lerp(trail, a2, t), w.span * [0.4, 0.55, 0.6, 0.6][i]! * lerp(0.5, 1, this.spread)));
      fingers[3] = tip;
      const cell = (a: Spot, b: Spot, c: Spot, deep: number, i: number) => { if (torn && i === 1) return; ink.poly([a, b, mid(mid(b, c), a, deep), c], (x, y) => shade(use, clamp(Math.hypot(x - a.x, y - a.y) / (w.span * 0.62), 0, 1), i % 2 ? 0.42 : 0.55)); };
      cell(shoulder, wrist, fingers[0]!, 0, 0);
      cell(shoulder, fingers[0]!, at(hip.x, hip.y - 1), 0.3, 2);
      for (let i = 0; i + 1 < 4; i++) cell(wrist, fingers[i]!, fingers[i + 1]!, 0.26, i + 1);
      for (const q of fingers) ink.line(wrist, q, shade(use, 0.8, 0.8), s > 1.6 ? 2 : 1);
      ink.flow(shoulder, wrist, 1.9 * s, 1.4 * s, use, 0.1, 0.6);
      ink.blade(wrist, A(wrist, w.a1 - 0.5, 3.4 * s), 1.6 * s, color.horn, 0.8, 1, 0.1);
    } else if (shape.wings === 'lobes') {
      // Uma corda com panos pendurados: cada um balança no seu tempo.
      const line = (t: number) => { const u = 1 - t; const c = at(wrist.x * 1.5 - (shoulder.x + tip.x) * 0.25, wrist.y * 1.5 - (shoulder.y + tip.y) * 0.25); return at(u * u * shoulder.x + 2 * u * t * c.x + t * t * tip.x, u * u * shoulder.y + 2 * u * t * c.y + t * t * tip.y); };
      const n = round(4 + (shape.span ?? 24) / 9);
      const night = shaded(use, 0.55);
      for (let i = n; i >= 1; i--) {
        const t = i / n;
        if (torn && i % 3 === 1) continue;
        const q = line(t);
        const l = w.span * 0.3 * sin((0.18 + t * 0.72) * PI) * lerp(0.75, 1, this.spread);
        const a = PI / 2 + clamp(p.vx * -0.006, -0.9, 0.9) + sin(this.flap - i * 0.5) * 0.35 * this.spread + sin(p.time * 1.5 + i) * 0.07;
        const e = at(q.x + cos(a) * l, q.y + sin(a) * l);
        const wide = max(2.6, l * 0.42);
        ink.blade(q, at(q.x + cos(a) * (l + 1.2), q.y + sin(a) * (l + 1.2)), wide + 2, night, 0.4, 0.6, 0.6);
        ink.blade(q, e, wide, use, 0.3 + t * 0.35, 0.8 + t * 0.2, 0.6);
      }
      let prev = shoulder;
      for (let k = 1; k <= 8; k++) { const q = line(k / 8); ink.flow(prev, q, lerp(1.7, 0.7, (k - 1) / 8) * s, lerp(1.7, 0.7, k / 8) * s, use, k / 8 * 0.5, k / 8 * 0.6); prev = q; }
    } else if (shape.wings === 'blades') {
      const n = 7;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        if (torn && i % 2) continue;
        const base = t < 0.4 ? mid(shoulder, wrist, t / 0.4) : mid(wrist, tip, (t - 0.4) / 0.9);
        const a = lerp(trail, a2 - 0.05, t ** 1.2);
        const l = w.span * (0.34 + 0.34 * sin(min(1, t * 1.1) * PI * 0.6)) * lerp(0.8, 1, this.spread);
        ink.blade(base, A(base, a, l), max(2, l * 0.17), use, 0.25, 1, 0.55);
      }
      ink.flow(shoulder, wrist, 2 * s, 1.5 * s, use, 0, 0.45);
      ink.flow(wrist, mid(wrist, tip, 0.6), 1.5 * s, 0.7 * s, use, 0.45, 0.8);
    } else if (shape.wings === 'gossamer') {
      // Quatro pás transparentes que quase não se veem batendo.
      for (const [o, k] of [[-0.28, 1], [0.32, 0.8]] as const) {
        const buzz = this.spread > 0.5 ? sin(this.flap + o * 4) * 0.8 : -0.5;
        const a = PI / 2 + 0.35 + o + buzz * 0.8 + (this.spread < 0.5 ? 0.9 : 0) - (far ? 0.25 : 0);
        ink.blade(shoulder, A(shoulder, a, w.span * k), max(2.6, w.span * 0.2), use, 0.5, 1, 0.68);
        ink.line(shoulder, A(shoulder, a, w.span * k * 0.85), shade(use, 1, 0.95));
      }
    } else if (shape.wings === 'petals') {
      // Quatro pétalas largas, com olhos falsos que assustam quando se abrem.
      for (const [o, k, eye] of [[0.42, 0.72, false], [-0.12, 1, true]] as const) {
        const a = lerp(PI + 0.2 + o * 0.3, PI / 2 + 0.55 + o + sin(this.flap - o) * 0.75 - (far ? 0.25 : 0), this.spread);
        const l = w.span * k * lerp(0.62, 1, this.spread);
        const e = A(shoulder, a, l);
        ink.blade(shoulder, A(shoulder, a, l + 1), l * 0.74 + 2, shaded(use, 0.5), 0.5, 0.6, 0.66);
        ink.blade(shoulder, e, l * 0.74, use, 0.05, 1, 0.66);
        if (eye) { const q = mid(shoulder, e, 0.64); ink.drop(q, l * 0.17, use, 1, -0.3); ink.drop(q, l * 0.1, color.horn, 1, 0.3); ink.dot(q.x, q.y, HOLLOW); }
      }
    } else if (shape.wings === 'sails') {
      const hip = spine[spine.length - 1]!;
      ink.poly([shoulder, wrist, tip, mid(tip, hip, 0.55), hip], (x, y) => shade(use, clamp(0.25 + Math.hypot(x - shoulder.x, y - shoulder.y) / (w.span * 1.1), 0, 1), ((Math.floor(x / 3) + Math.floor(y / 3)) & 1 ? 0.42 : 0.58)));
      ink.line(shoulder, tip, shade(use, 0.8, 0.9), 2);
      ink.line(hip, mid(wrist, tip, 0.5), shade(use, 0.6, 0.3));
    }
  }

  private drawFin(ink: Ink, p: Puppet, far: boolean) {
    const { shape, color, spine } = this;
    const s = p.size;
    const use = far ? this.farHide : color.hide;
    const fwd = this.course(p);
    const top = this.topOf(p, fwd);
    const size = (shape.span ?? 16) * s * (p.harm.wing && !far ? 0.6 : 1);
    for (const [k, scale] of [[0, 1], [spine.length - 1, 0.66]] as const) {
      const c = spine[k]!;
      const root = at(c.x - top.x * shape.body[0] * 0.4 * s, c.y - top.y * shape.body[0] * 0.4 * s);
      const beat = sin(this.flap * 1.4 + k + (far ? 0.8 : 0)) * 0.5;
      const a = Math.atan2(-top.y, -top.x) + wrap(Math.atan2(-fwd.y, -fwd.x) - Math.atan2(-top.y, -top.x)) * (0.5 + beat * 0.45);
      const n = 5;
      const rim = Array.from({ length: n }, (_, i) => way(a + (i / (n - 1) - 0.5) * 0.95, size * scale * (1 - abs(i - 1.4) * 0.12)));
      for (let i = 0; i + 1 < n; i++) { const [u, v] = [rim[i]!, rim[i + 1]!]; ink.poly([root, at(root.x + u.x, root.y + u.y), at(root.x + (u.x + v.x) * 0.45, root.y + (u.y + v.y) * 0.45), at(root.x + v.x, root.y + v.y)], (x, y) => shade(use, clamp(Math.hypot(x - root.x, y - root.y) / (size * scale), 0.15, 1), i % 2 ? 0.4 : 0.58)); }
      for (const u of rim) ink.line(root, at(root.x + u.x, root.y + u.y), shade(use, 0.85, 0.8));
    }
  }

  // ------------------------------------------------------------ marcas de vida

  private wounds(ink: Ink, p: Puppet, radius: (t: number) => number) {
    const pale = blend(this.color.hide.dark, pack('#e08a90'), 0.62);
    for (const k of p.scars) {
      const c = this.crest(p, k);
      const r = radius(k);
      const lean = ((k * 53) % 1) - 0.5;
      for (let v = -0.75; v < 0.65; v += 0.5 / max(1, r)) ink.mark(c.q.x + c.out.x * r * v + c.back.x * (v * 3 * lean + 1.5), c.q.y + c.out.y * r * v + c.back.y * (v * 3 * lean + 1.5), pale);
    }
    const hurt = p.harm.body;
    if (hurt) for (let i = 0; i < (hurt === BROKEN ? 11 : 5); i++) { const c = this.crest(p, chance(i, 1, p.seed)); const v = chance(i, 2, p.seed) * 1.3 - 0.6; ink.mark(c.q.x + c.out.x * c.r * v, c.q.y + c.out.y * c.r * v, pack(i % 3 ? '#d84a5a' : '#8a2438')); }
    if (p.harm.tail === HURT) { const c = this.crest(p, 1.4); ink.mark(c.q.x, c.q.y, pack('#d84a5a')); }
  }

  /** O que uma marca rara acende na pele. */
  private marks(ink: Ink, p: Puppet, radius: (t: number) => number) {
    const lit = as(pack(GLOWS[p.trait!]), GLOW);
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      if (sin(p.time * 2.6 - i * 0.6) < -0.35) continue;
      const c = this.crest(p, t * 1.6);
      const v = (chance(i, 9, p.seed) - 0.4) * 1.2;
      const r = t * 1.6 <= 1 ? radius(t * 1.6) : c.r;
      ink.mark(c.q.x + c.out.x * r * v, c.q.y + c.out.y * r * v, lit);
    }
  }
}

interface Profile { top: readonly (readonly [number, number])[]; jaw: readonly (readonly [number, number])[]; end: number; teeth: number; eye: readonly [number, number] }
/** Contornos em proporção do crânio: 1 é o comprimento para a frente e a meia altura para cima e para baixo. */
const PROFILE: Record<DrakeShape['head'], Profile> = {
  wedge: { top: [[-0.32, 0.3], [-0.3, -0.45], [0, -0.95], [0.32, -0.85], [0.62, -0.42], [0.92, -0.38], [1.04, -0.05], [1, 0.3], [0.5, 0.34], [0.1, 0.42]], jaw: [[-0.2, 0.2], [0.94, 0.32], [0.9, 0.62], [0.45, 0.92], [0, 0.9]], end: 1, teeth: 5, eye: [0.3, -0.42] },
  gator: { top: [[-0.24, 0.3], [-0.26, -0.5], [0, -1], [0.2, -0.86], [0.34, -0.42], [0.9, -0.3], [1.02, -0.5], [1.1, -0.12], [1.06, 0.28], [0.1, 0.4]], jaw: [[-0.2, 0.2], [1.02, 0.32], [1.04, 0.6], [0.5, 0.78], [0, 0.92]], end: 1.04, teeth: 5, eye: [0.13, -0.6] },
  beak: { top: [[-0.35, 0.35], [-0.42, -0.3], [-0.12, -0.92], [0.28, -0.8], [0.7, -0.42], [1, 0.1], [1.04, 0.72], [0.82, 0.32], [0.3, 0.34]], jaw: [[-0.2, 0.25], [0.78, 0.36], [0.62, 0.62], [0.1, 0.8]], end: 0.86, teeth: 0, eye: [0.22, -0.32] },
  mask: { top: [[-0.4, 0.3], [-0.48, -0.35], [-0.2, -0.95], [0.25, -1.05], [0.68, -0.72], [0.9, -0.1], [0.82, 0.34], [0.3, 0.42]], jaw: [[-0.3, 0.2], [0.8, 0.34], [0.62, 0.8], [0.1, 0.98], [-0.25, 0.7]], end: 0.8, teeth: 4, eye: [0.42, -0.28] },
  shovel: { top: [[-0.35, 0.3], [-0.38, -0.55], [0, -0.95], [0.4, -0.62], [0.95, -0.12], [1.22, 0.18], [1.1, 0.34], [0.2, 0.4]], jaw: [[-0.2, 0.2], [0.9, 0.36], [0.7, 0.66], [0, 0.88]], end: 0.95, teeth: 3, eye: [0.2, -0.5] },
  needle: { top: [[-0.28, 0.3], [-0.3, -0.5], [-0.02, -0.98], [0.22, -0.7], [0.4, -0.22], [1.1, -0.08], [1.12, 0.22], [0.2, 0.36]], jaw: [[-0.18, 0.2], [1.06, 0.26], [1.02, 0.42], [0.35, 0.62], [0, 0.84]], end: 1.06, teeth: 6, eye: [0.1, -0.44] },
  hammer: { top: [[-0.35, 0.35], [-0.3, -0.6], [0.02, -1.5], [0.3, -1.62], [0.42, -0.9], [0.78, -0.45], [0.98, 0], [0.9, 0.34], [0.1, 0.42]], jaw: [[-0.2, 0.2], [0.86, 0.34], [0.78, 0.68], [0.05, 0.92]], end: 0.92, teeth: 4, eye: [0.2, -1.16] },
  bulb: { top: [[-0.45, 0.35], [-0.55, -0.4], [-0.2, -1.05], [0.3, -1], [0.72, -0.55], [0.94, 0.05], [0.88, 0.34], [0.1, 0.4]], jaw: [[-0.4, 0.1], [0.98, 0.34], [1.06, 0.7], [0.6, 1.15], [0, 1.15], [-0.4, 0.8]], end: 0.96, teeth: 6, eye: [0.36, -0.5] },
  ribbon: { top: [[-0.4, 0.3], [-0.3, -0.5], [0.1, -0.8], [0.55, -0.5], [0.9, -0.2], [1.05, 0.12], [0.95, 0.32], [0.2, 0.36]], jaw: [[-0.2, 0.2], [0.9, 0.34], [0.72, 0.56], [0.1, 0.78]], end: 0.95, teeth: 3, eye: [0.36, -0.28] },
};
