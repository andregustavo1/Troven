import { BROKEN, HURT } from '../living';
import { chance } from '../world/random';
import { GLOW, as, blend, dim, pack, type Ink, type Ramp, type Skin, type Spot } from './ink';
import { GLOWS, type Puppet, type Rig } from './puppet';
import { at, clamp, ease, lerp, mid, turned, way, wrap, zone, type Zone } from './rig';
import type { Coloring } from './coats';

/**
 * Os dois ápices compridos: o verme e o leviatã. A cabeça manda, e cada anel passa por onde o da frente passou, então o
 * corpo inteiro dobra as quinas, desce buracos e se enrola sozinho.
 */
export interface SerpentShape {
  kind: 'wyrm' | 'leviathan';
  long: number;
  thick: number;
  /** Onde o corpo é mais grosso, e quanto afina até a ponta. */
  wide: number;
  end: number;
  skull: readonly [long: number, tall: number];
  jaw: number;
  /** Quanto da frente se ergue. */
  rise: number;
}

const { abs, cos, sin, max, min, PI, round } = Math;

export class Serpent implements Rig {
  mouth: Spot = at(0, 0);
  eye: Spot = at(0, 0);
  hand: Spot | null = null;
  stepped = false;
  readonly nodes: Spot[] = [];
  /** Por onde a cabeça passou, do mais novo ao mais velho. */
  private trail: number[] = [];
  private head = at(0, 0);
  private aim = 0;
  private lift = 0;
  private reach = 0;
  private coil = 0;
  private phase = 0;
  private gape = 0;
  private ready = false;
  private blink = 2;
  private count: number;
  private gap: number;

  constructor(readonly shape: SerpentShape, readonly color: Coloring) {
    this.count = clamp(round(shape.long / max(3.4, shape.thick * 0.8)), 8, 34);
    this.gap = shape.long / this.count;
  }

  winds() { return true; }
  settle(p: Puppet) {
    this.trail = [];
    this.nodes.length = 0;
    const f = p.facing;
    const s = p.size;
    this.head = at(p.x, p.y - this.high(p));
    for (let d = 0; d < this.shape.long * s * 1.5 + 30; d += 2) {
      const x = p.x - f * d;
      const y = p.mode === 'ground' ? (p.land.floor(x, 0, p.y - 20, p.y + 30) ?? p.y) - this.high(p) : this.head.y;
      this.trail.push(x, y);
    }
    for (let i = 0; i <= this.count; i++) this.nodes.push(at(p.x - f * i * this.gap * s, p.y - this.high(p)));
    this.aim = f > 0 ? 0 : PI;
    this.ready = true;
  }

  private high(p: Puppet) {
    return p.mode === 'ground' ? this.shape.thick * 0.86 * p.size : 0;
  }

  update(dt: number, p: Puppet) {
    const s = p.size;
    if (!this.ready || Math.hypot(this.head.x - p.x, this.head.y - p.y) > 120 * s + 60) this.settle(p);
    const { shape, nodes, trail } = this;
    const speed = Math.hypot(p.vx, p.vy);
    const water = p.mode === 'swim';
    const ground = p.mode === 'ground';
    const wall = p.mode === 'cling';
    // Cabeça: segue a posição do corpo de verdade, com o embalo da onda.
    this.phase += (1.2 + speed * (water ? 0.055 : 0.11) / s) * dt * (p.dead ? 0 : 1);
    const course = speed > 6 ? Math.atan2(p.vy, p.vx) : ground || wall ? (p.facing > 0 ? 0 : PI) : this.aim;
    this.aim += wrap(course - this.aim) * ease(water ? 5 : 9, dt);
    const side = way(this.aim + PI / 2);
    const sway = water ? sin(this.phase * 2) * shape.thick * 0.35 * s * min(1, speed / 40 + 0.25) : 0;
    const out = wall ? shape.thick * 0.9 * s : this.high(p);
    const [hx, hy] = [p.x + (wall ? p.nx * out : 0) + side.x * sway, p.y + (wall ? p.ny * out : -out) + side.y * sway];
    const step = Math.hypot(hx - trail[0]!, hy - trail[1]!);
    if (step > 1.2) {
      trail.unshift(hx, hy);
      const most = round((shape.long * s * 1.6 + 40) / 1.2) * 2;
      if (trail.length > most) trail.length = most;
    }
    // Cada anel fica na sua distância ao longo do rastro.
    const base: Spot[] = [at(hx, hy)];
    let [px, py] = [hx, hy];
    let left = this.gap * s;
    for (let k = 0; k < trail.length && base.length <= this.count; k += 2) {
      let [x, y] = [trail[k]!, trail[k + 1]!];
      let d = Math.hypot(x - px, y - py);
      while (d >= left && base.length <= this.count) {
        const t = left / d;
        [px, py] = [px + (x - px) * t, py + (y - py) * t];
        base.push(at(px, py));
        d = Math.hypot(x - px, y - py);
        left = this.gap * s;
      }
      left -= d;
      [px, py] = [x, y];
    }
    while (base.length <= this.count) base.push(at(px, py));

    const { strike } = p;
    const rising = ground && !p.dead ? max(p.raise, strike ? (strike.phase === 'warn' ? 1 : strike.phase === 'act' ? 0.6 : 0.4) : 0, p.look && speed < 12 && p.lie < 0.5 ? 0.35 : 0) * (1 - p.lie) : 0;
    this.lift += (rising - this.lift) * ease(strike ? 16 : 7, dt);
    const lunge = strike ? (strike.phase === 'warn' ? -0.55 * min(1, strike.age / 0.1) : strike.phase === 'act' ? sin(min(1, strike.t * 1.5) * PI * 0.5) : 1 - strike.t) : 0;
    this.reach += (lunge - this.reach) * ease(strike?.phase === 'act' ? 45 : 18, dt);
    this.coil += ((p.lie > 0.5 ? 1 : 0) - this.coil) * ease(3, dt);
    this.gape += ((p.dead ? 0.3 : strike ? (strike.phase === 'warn' ? 1 : strike.phase === 'act' ? (strike.t < 0.45 ? 1 : 0) : 0.1) : p.open) - this.gape) * ease(24, dt);

    const up = way(-PI / 2);
    const f = p.facing;
    const n = this.count;
    const front = shape.rise * n;
    const angle = strike ? strike.angle : p.look ? clamp(Math.atan2(p.look.y - this.head.y, p.look.x - this.head.x), -PI, PI) : f > 0 ? 0 : PI;
    const quick = ease(p.dead ? 10 : strike?.phase === 'act' ? 60 : 30, dt);
    let floorY = Infinity;
    for (let i = 0; i <= n; i++) {
      const b = base[i]!;
      let [x, y] = [b.x, b.y];
      const t = i / n;
      if (ground && !p.dead) {
        // Ondas que correm para trás levantam um pouco cada anel.
        const wave = max(0, sin(this.phase * 2.4 - i * 0.75)) * min(1, speed / 30) * shape.thick * 0.55 * s;
        y -= wave;
        const k = this.lift * max(0, 1 - i / max(1, front));
        if (k > 0) {
          // A frente se ergue num S.
          const high = front * this.gap * s * 0.72;
          y -= k ** 0.8 * high * this.lift;
          x = lerp(x, base[Math.min(n, round(front))]!.x + f * sin((1 - i / front) * PI * 1.15) * high * 0.42, this.lift * (1 - i / front) ** 0.4);
        }
      } else if (water && !p.dead) {
        const amp = shape.thick * (0.3 + t * 1.5) * s * (0.4 + min(1.2, speed / 70));
        const q = i ? at(base[i - 1]!.x - b.x, base[i - 1]!.y - b.y) : way(this.aim);
        const l = Math.hypot(q.x, q.y) || 1;
        const w = sin(this.phase * 2 - i * (shape.kind === 'leviathan' ? 0.42 : 0.62)) * amp;
        x += (-q.y / l) * w;
        y += (q.x / l) * w;
      } else if (wall) {
        const q = i ? at(base[i - 1]!.x - b.x, base[i - 1]!.y - b.y) : way(this.aim);
        const l = Math.hypot(q.x, q.y) || 1;
        const w = sin(this.phase * 2.6 - i * 0.9) * 0.6 * s;
        x += (-q.y / l) * w;
        y += (q.x / l) * w;
      }
      if (this.reach && i < front + 3) {
        const k = max(0, 1 - i / (front + 3));
        const far = shape.jaw * s * 1.6 * this.reach;
        x += cos(angle) * far * k;
        y += sin(angle) * far * k;
      }
      if (this.coil > 0.02) {
        // Dormindo, enrolado.
        const a = i * 0.62;
        const r = (n - i * 0.7) * 0.36 * shape.thick * 0.62 * s;
        x = lerp(x, base[0]!.x + cos(a) * r, this.coil);
        y = lerp(y, base[0]!.y - max(0, sin(a)) * shape.thick * 1.4 * s * (1 - t * 0.4) + up.y, this.coil);
      }
      if (p.dead) {
        floorY = p.mode === 'swim' ? Infinity : p.land.floor(b.x, 0, b.y - 6, b.y + 90) ?? Infinity;
        if (floorY < Infinity) y = floorY - this.radius(t) * s * 0.9;
      }
      if (p.stun > 0 && i < front) x += sin(p.time * 9 + i * 0.3) * 1.6 * s;
      if (p.scratch) x += sin(p.time * 9 - i * 0.7) * 1.3 * s * p.scratch;
      if (p.shake) x += sin(p.time * 55 + i) * 1.4 * s * p.shake;
      const old = nodes[i] ?? (nodes[i] = at(x, y));
      // Quem está mais longe da cabeça chega um pouco depois.
      const k = p.mode === 'cling' ? 1 : quick;
      old.x += (x - old.x) * k;
      old.y += (y - old.y) * k;
      if (ground && !p.dead) old.y = min(old.y, (p.land.floor(old.x, 0, old.y - 10, old.y + 14) ?? old.y + 9) - this.radius(t) * s * 0.8);
    }
    this.head = nodes[0]!;
    this.blink -= dt;
    if (this.blink < -0.1) this.blink = 1.4 + chance(round(p.time * 10), 5, p.seed) * 5;
    const H = this.frame(p);
    this.eye = H(shape.skull[0] * 0.42, -shape.skull[1] * 0.4);
    this.mouth = H(shape.skull[0], 0);
  }

  radius(t: number) {
    const { thick, wide, end } = this.shape;
    const body = t < wide ? lerp(0.72, 1, sin((t / wide) * PI * 0.5)) : lerp(1, end, ((t - wide) / (1 - wide)) ** 1.15);
    return thick * body;
  }

  private headAngle(p: Puppet) {
    const a = this.nodes[0]!;
    const b = this.nodes[2] ?? a;
    let angle = Math.atan2(a.y - b.y, a.x - b.x);
    if (p.strike) angle += wrap(p.strike.angle - angle) * 0.85;
    else if (this.lift > 0.15 || (p.look && Math.hypot(p.vx, p.vy) < 14)) {
      const to = p.look ? Math.atan2(p.look.y - a.y, p.look.x - a.x) : p.facing > 0 ? 0 : PI;
      angle += wrap(clamp(wrap(to - (p.facing > 0 ? 0 : PI)), -0.7, 0.7) + (p.facing > 0 ? 0 : PI) - angle) * 0.8;
    }
    return angle;
  }

  private frame(p: Puppet) {
    const a = this.headAngle(p);
    const s = p.size;
    // De cabeça para cima, qualquer que seja o lado.
    const flip = cos(a) < 0 ? -1 : 1;
    const h = this.nodes[0]!;
    return (u: number, v: number): Spot => {
      const q = turned(u * s, v * s * flip, a);
      return at(h.x + q.x, h.y + q.y);
    };
  }

  zones(p: Puppet): Zone[] {
    const s = p.size;
    const { shape, nodes } = this;
    const list = [zone('head', this.frame(p)(shape.skull[0] * 0.4, 0), shape.skull[0] * 0.55 * s, shape.skull[1] * 0.95 * s)];
    const jump = shape.long > 90 ? 2 : 1;
    for (let i = 2; i < nodes.length; i += jump) {
      const t = i / this.count;
      if (this.radius(t) * s < 0.9) continue;
      list.push(zone(shape.kind === 'wyrm' ? 'shell' : t > 0.72 ? 'tail' : 'body', nodes[i]!, max(1.5, this.radius(t) * s * 0.85)));
    }
    return list;
  }

  draw(ink: Ink, p: Puppet) {
    const { shape, color, nodes } = this;
    const s = p.size;
    const { skin } = color;
    const n = this.count;
    const big = shape.kind === 'leviathan';
    const normal = (i: number) => {
      const [a, b] = [nodes[max(0, i - 1)]!, nodes[min(n, i + 1)]!];
      const l = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      // Para o lado das costas: para cima quando anda deitado.
      const [nx, ny] = [-(a.y - b.y) / l, (a.x - b.x) / l];
      return (abs(ny) > 0.15 ? ny > 0 : nx * p.facing > 0) ? at(-nx, -ny) : at(nx, ny);
    };
    if (big) this.fins(ink, p, normal, true);
    for (let i = n - 1; i >= 0; i--) {
      const [a, b] = [nodes[i]!, nodes[i + 1]!];
      const t = i / n;
      const [ra, rb] = [this.radius(t) * s * p.heft, this.radius((i + 1) / n) * s * p.heft];
      ink.limb(a, b, ra, rb, skin, 0, i * this.gap * s);
      if (shape.kind === 'wyrm') {
        const up = normal(i);
        for (let v = -1; v <= 1; v += 0.2) ink.mark(a.x + up.x * ra * v, a.y + up.y * ra * v, skin.ramp[v > 0.3 ? 2 : 0]!);
        if (i % 2 === 0 && color.horn && ra > 2) { const e = at(a.x + up.x * (ra + 3 * s) + (b.x - a.x) * 0.6, a.y + up.y * (ra + 3 * s) + (b.y - a.y) * 0.6); ink.poly([at(a.x + up.x * ra * 0.7 + (b.x - a.x) * 0.4, a.y + up.y * ra * 0.7 + (b.y - a.y) * 0.4), e, at(a.x + up.x * ra * 0.7 - (b.x - a.x) * 0.3, a.y + up.y * ra * 0.7 - (b.y - a.y) * 0.3)], color.horn[2]!); }
      } else if (color.pale) {
        // Ventre claro.
        const up = normal(i);
        const steps = max(2, Math.ceil(Math.hypot(a.x - b.x, a.y - b.y)));
        for (let k = 0; k < steps; k++) {
          const q = mid(a, b, k / steps);
          for (let v = 0.45; v < 0.95; v += 0.5 / max(1, ra)) ink.mark(q.x - up.x * ra * v, q.y - up.y * ra * v, color.pale[v > 0.75 ? 0 : 1]!);
        }
      }
    }
    if (big) this.fins(ink, p, normal, false);
    if (p.trait || big) this.shine(ink, p, normal);
    const cut = blend(skin.ramp[0]!, pack('#c86a72'), 0.6);
    for (const k of p.scars) {
      const i = clamp(round(k * n * 0.7) + 1, 1, n);
      const [q, up] = [nodes[i]!, normal(i)];
      for (let v = -0.8; v < 0.8; v += 0.25) ink.mark(q.x + up.x * this.radius(i / n) * s * v + v, q.y + up.y * this.radius(i / n) * s * v, cut);
    }
    if (p.harm.body) for (let i = 0; i < (p.harm.body === BROKEN ? 10 : 5); i++) { const q = nodes[2 + (i * 3) % (n - 2)]!; ink.mark(q.x + (chance(i, 1, p.seed) - 0.5) * 3 * s, q.y + (chance(i, 2, p.seed) - 0.5) * 3 * s, pack('#b8405a')); }
    this.drawHead(ink, p);
  }

  private fins(ink: Ink, p: Puppet, normal: (i: number) => Spot, far: boolean) {
    const { shape, color, nodes } = this;
    const s = p.size;
    const n = this.count;
    const tones: Ramp = color.mane ?? color.skin.ramp;
    // Leviatã: nadadeiras grandes na frente e franjas pelos lados.
    const at0 = round(n * 0.2);
    const q = nodes[at0]!;
    const up = normal(at0);
    const b = nodes[at0 + 2]!;
    const back = Math.atan2(b.y - q.y, b.x - q.x);
    const beat = sin(this.phase * 1.5 + (far ? 0.7 : 0));
    const out = Math.atan2(-up.y, -up.x);
    const torn = !far && p.harm.wing ? (p.harm.wing === BROKEN ? 0.45 : 0.75) : 1;
    const a = out + wrap(back - out) * (0.45 + beat * 0.22) + (far ? 0.25 : 0);
    const long = shape.thick * 3.6 * s * torn;
    const root = at(q.x - up.x * shape.thick * 0.4 * s, q.y - up.y * shape.thick * 0.4 * s);
    const tip = at(root.x + cos(a) * long, root.y + sin(a) * long);
    const rear = way(back, shape.thick * 1.5 * s);
    const use = far ? dim({ ...color.skin, ramp: tones }, 0.4).ramp : tones;
    ink.poly([at(root.x - rear.x * 0.5, root.y - rear.y * 0.5), tip, mid(tip, at(root.x + rear.x * 1.5, root.y + rear.y * 1.5), 0.45), at(root.x + rear.x, root.y + rear.y)], (x, y) => use[(x + y) % 5 === 0 ? 1 : 2]!);
    ink.limb(at(root.x - rear.x * 0.3, root.y - rear.y * 0.3), tip, 2.2 * s, 0.8 * s, { ...color.skin, ramp: use, coat: 'smooth', mark: 'none' }, 0.12);
    for (let i = far ? 4 : 5; i < n - 1; i += 2) {
      const c = nodes[i]!;
      const u = normal(i);
      const r = this.radius(i / n) * s;
      const flow = sin(this.phase * 2 - i * 0.7) * 0.5;
      const e = nodes[min(n, i + 2)]!;
      const dir = at(-u.x + (e.x - c.x) / max(1, Math.hypot(e.x - c.x, e.y - c.y)) * (0.9 + flow), -u.y + (e.y - c.y) / max(1, Math.hypot(e.x - c.x, e.y - c.y)) * (0.9 + flow));
      const l = r * (far ? 0.9 : 1.15) + 1.5 * s;
      ink.line(at(c.x - u.x * r * 0.7, c.y - u.y * r * 0.7), at(c.x - u.x * r * 0.7 + dir.x * l, c.y - u.y * r * 0.7 + dir.y * l), use[far ? 0 : 2]!, s > 0.9 ? 2 : 1);
      if (!far) ink.line(at(c.x + u.x * r * 0.75, c.y + u.y * r * 0.75), at(c.x + u.x * (r + 3 * s) + (e.x - c.x) * 0.5, c.y + u.y * (r + 3 * s) + (e.y - c.y) * 0.5), use[1]!, 2);
    }
  }

  private shine(ink: Ink, p: Puppet, normal: (i: number) => Spot) {
    const glow = as(pack(p.trait ? GLOWS[p.trait] : this.color.eye), GLOW);
    for (let i = 3; i < this.count - 1; i += 2) {
      const beat = sin(p.time * 2.2 - i * 0.55);
      if (beat < -0.1) continue;
      const [q, up] = [this.nodes[i]!, normal(i)];
      const r = this.radius(i / this.count) * p.size;
      ink.mark(q.x + up.x * r * 0.1, q.y + up.y * r * 0.1, glow);
      if (beat > 0.6 && r > 3) ink.mark(q.x + up.x * r * 0.1 + 1, q.y + up.y * r * 0.1, glow);
    }
  }

  private drawHead(ink: Ink, p: Puppet) {
    const { shape, color } = this;
    const s = p.size;
    const { skin } = color;
    const [long, tall] = shape.skull;
    const H = this.frame(p);
    const g = this.gape;
    const glow = as(pack(p.trait ? GLOWS[p.trait] : color.eye), GLOW);
    const pale: Skin = { ...skin, ramp: color.pale ?? skin.ramp, mark: 'none' };
    const plain: Skin = { ...skin, mark: 'none' };
    const horn = color.horn!;
    const open = g * 0.62;
    if (shape.kind === 'wyrm') {
      // Boca redonda, em gomos, com dentes para dentro.
      const r = tall * (1 + g * 0.5);
      ink.limb(H(-1, 0), H(long * 0.5, 0), tall * s, r * s, plain, 0.05);
      for (let k = -2; k <= 2; k++) {
        const a = k * (0.3 + g * 0.34);
        const e = turned(long * 0.75, 0, a);
        ink.limb(H(long * 0.3, k * r * 0.36), H(long * 0.3 + e.x, k * r * 0.36 + e.y), r * 0.34 * s, r * 0.16 * s, { ...plain, ramp: horn, coat: 'smooth' }, k % 2 ? 0 : 0.12);
      }
      if (g > 0.25) { ink.ball(H(long * 0.55, 0), r * 0.62 * s, { ...plain, ramp: MAW, coat: 'smooth' }); for (let k = 0; k < 6; k++) { const q = H(long * 0.55 + cos(k) * r * 0.45, sin(k) * r * 0.45); ink.dot(q.x, q.y, pack('#fff6e2')); } }
      if (!p.dead) for (const d of [-0.62, -0.3]) { const e = H(long * 0.12, tall * d); ink.dot(e.x, e.y, glow); }
      return;
    }
    // Queixo e céu da boca; o leviatã ainda estica as duas mandíbulas para a frente.
    const push = shape.kind === 'leviathan' ? g * long * 0.35 + max(0, this.reach) * long * 0.4 : 0;
    const L = (u: number, v: number) => { const q = turned(u, v, open * 0.9); return H(q.x + push * 0.6, q.y + tall * 0.35); };
    const U = (u: number, v: number) => { const q = turned(u, v, -open * 0.55); return H(q.x + push * 0.6, q.y - tall * 0.1); };
    if (g > 0.12) {
      ink.poly([U(0, 0), U(long * 0.9, 0), L(long * 0.85, 0), L(0, 0)], pack('#5a1426'));
      if (shape.kind === 'leviathan') ink.limb(H(0, 0), H(long * 0.6 + push * 0.4, tall * 0.1), tall * 0.4 * s, tall * 0.22 * s, { ...plain, ramp: MAW, coat: 'smooth' });
    }
    ink.limb(H(-long * 0.2, tall * 0.25), L(long * 0.2, 0), tall * 0.75 * s, tall * 0.55 * s, pale, 0);
    ink.limb(L(long * 0.1, 0), L(long * 0.86, 0), tall * 0.52 * s, tall * 0.2 * s, pale, -0.02);
    ink.limb(H(-long * 0.3, 0), U(long * 0.3, 0), max(tall, shape.thick * 0.8) * s, tall * 0.95 * s, plain, 0.04);
    ink.limb(U(long * 0.25, -tall * 0.05), U(long * 0.95, tall * 0.12), tall * 0.82 * s, tall * 0.34 * s, plain, 0.08);
    const tooth = pack('#fff6e2');
    if (shape.kind === 'leviathan') {
      for (let k = 0; k < 8; k++) {
        const u = long * (0.95 - k * 0.1);
        const l = (k % 2 ? 1.6 : 3) * s * (0.5 + g * 0.7);
        const [a, b] = [U(u, tall * 0.4), U(u - 0.8, tall * 0.4 + l)];
        ink.line(a, b, tooth);
        const [c, d] = [L(u * 0.92, -tall * 0.25), L(u * 0.92 - 0.8, -tall * 0.25 - l)];
        ink.line(c, d, tooth);
      }
      // Franjas atrás da cabeça.
      const tones = color.mane ?? skin.ramp;
      for (let k = 0; k < 4; k++) { const a = PI - 0.5 - k * 0.32 + sin(p.time * 2 + k) * 0.12; const e = H(-long * 0.15 + cos(a) * long * 0.95, -tall * 0.5 - sin(a) * long * 0.62); ink.line(H(-long * 0.12, -tall * 0.6), e, tones[1 + (k % 2)]!, 2); }
    }
    // Olhos.
    const spots = [[0.34, -0.42], [0.16, -0.62], [0.5, -0.24]] as const;
    if (p.harm.head === BROKEN) { const q = H(long * 0.4, -tall * 0.38); ink.mark(q.x, q.y, pack('#b8405a')); ink.mark(q.x + 1, q.y + 1, skin.ramp[0]!); return; }
    if (p.dead || p.wince > 0 || this.blink < 0) { const q = H(long * 0.4, -tall * 0.38); ink.mark(q.x, q.y, skin.ramp[0]!); return; }
    for (const [u, v] of spots) {
      const q = H(long * u, tall * v);
      ink.dot(q.x, q.y, glow);
      if (tall * s > 3) { ink.dot(q.x + 1, q.y, glow); ink.dot(q.x, q.y + 1, glow); ink.dot(q.x + 1, q.y + 1, u === spots[0][0] ? pack('#0a0810') : glow); }
    }
    if (p.harm.head === HURT) { const q = H(long * 0.55, -tall * 0.5); ink.mark(q.x, q.y, pack('#b8405a')); }
  }
}
const MAW: Ramp = ['#2a0814', '#5a1426', '#9a2c3e', '#cc5a5e'].map(pack);
