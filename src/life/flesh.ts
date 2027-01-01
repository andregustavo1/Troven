import { BROKEN } from '../living';
import { chance } from '../world/random';
import { GLOW, as, blend, pack, shaded, type Hide, type Ink, type Spot } from './ink';
import { GLOWS, type Glow, type Puppet, type Rig } from './puppet';
import { Chain, at, clamp, ease, lerp, wrap, type Zone } from './rig';
import type { Build } from './variety';

/** O que os bichos de forma inventada têm em comum: piscar, olhar, abrir a boca, tremer e guardar as feridas. */
export interface OddColor { hide: Hide; horn: Hide; eye: string }
export const NIGHT = pack('#07050c');
export const BLOOD = pack('#d84a5a');
export const BONE = pack('#fff4dc');
export const GUM = pack('#4a1024');

const { cos, max, round, sin } = Math;

export abstract class Flesh implements Rig {
  mouth: Spot = at(0, 0);
  eye: Spot = at(0, 0);
  hand: Spot | null = null;
  stepped = false;
  flapped = false;
  lights: Glow[] = [];
  /** De -1 a 1 enquanto vira. */
  protected turn = 1;
  /** Para onde olha, amaciado. */
  protected aim = 0;
  protected flap = 0;
  protected stride = 0;
  /** Boca, de 0 a 1. */
  protected gape = 0;
  /** Quanto se arrepia, de 0 a 1. */
  protected flare = 0;
  protected lean = 0;
  protected ready = false;
  private blink = 2;
  protected readonly far: Hide;
  protected readonly farHorn: Hide;

  private sight = 1;
  private thick = 1;
  /** As proporções do indivíduo: pescoço, braços e fios mais longos ou curtos, membros mais grossos, olho maior. */
  vary(b: Build) {
    this.sight = b.eye;
    this.thick = 0.4 + b.limb * 0.6;
    const long = (0.5 + b.tail * 0.5) * (0.5 + b.neck * 0.5);
    for (const v of Object.values(this)) for (const c of Array.isArray(v) ? v : [v]) if (c instanceof Chain) c.scale(long);
  }

  constructor(readonly color: OddColor) {
    this.far = shaded(color.hide);
    this.farHorn = shaded(color.horn);
  }

  abstract settle(p: Puppet): void;
  abstract update(dt: number, p: Puppet): void;
  abstract draw(ink: Ink, p: Puppet): void;
  abstract zones(p: Puppet): Zone[];

  /** Para que lado está virado, sem o meio-termo. */
  protected get f(): 1 | -1 {
    return this.turn >= 0 ? 1 : -1;
  }
  protected warn(p: Puppet) {
    return p.strike?.phase === 'warn' ? Math.min(1, p.strike.age / 0.1) : 0;
  }
  protected act(p: Puppet) {
    return p.strike?.phase === 'act' ? 1 : 0;
  }
  protected quake(p: Puppet) {
    return p.shake ? sin(p.time * 60) * 2.2 * p.size * p.shake : p.fear > 0.55 ? sin(p.time * 46) * 0.55 * p.size : p.scratch ? sin(p.time * 30) * 0.7 * p.size * p.scratch : 0;
  }

  protected tick(dt: number, p: Puppet, from: Spot, stride: number) {
    this.stepped = false;
    this.stride += (Math.hypot(p.vx, p.mode === 'ground' ? 0 : p.vy) / max(1, stride * p.size)) * dt * (p.dead ? 0 : 1);
    this.turn += (p.facing - this.turn) * ease(12, dt);
    const to = p.look && !p.dead ? at(p.look.x - from.x, p.look.y - from.y) : at(p.facing * 30, 3);
    const a = p.strike && p.strike.phase !== 'rest' ? p.strike.angle : Math.atan2(to.y, to.x);
    this.aim += wrap(a - this.aim) * ease(p.strike ? 22 : 9, dt);
    const { strike } = p;
    const bites = strike && !['tail', 'stomp', 'swipe', 'slam', 'charge', 'butt', 'spear'].includes(strike.kind);
    const jaw = p.dead ? 0.3 : bites ? (strike.phase === 'warn' ? this.warn(p) : strike.phase === 'act' && (strike.kind === 'spit' || strike.t < 0.45) ? 1 : 0.1) : max(p.open, p.raise > 0.55 ? 0.5 : 0);
    this.gape += (jaw - this.gape) * ease(24, dt);
    this.flare += (max(p.raise, this.warn(p) * 0.9, p.beat) - (p.fear > 0.4 ? 0.25 : 0) - this.flare) * ease(9, dt);
    const tilt = clamp(p.vx * 0.002, -0.3, 0.3) + (p.stun > 0 ? sin(p.time * 9) * 0.25 : 0);
    this.lean += (tilt - this.lean) * ease(9, dt);
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1 + chance(round(p.time * 10), 5, p.seed) * 3.6;
    this.lights.length = 0;
  }

  protected shut(p: Puppet) {
    return p.dead || p.wince > 0 || this.blink < 0 || (p.lie > 0.7 && !p.look);
  }
  protected lit(p: Puppet) {
    return as(pack(p.trait ? GLOWS[p.trait] : this.color.eye), GLOW);
  }

  /** Olho aceso que segue o alvo, dentro da olheira escura; `r` é o tamanho dele. */
  protected peer(ink: Ink, p: Puppet, q: Spot, r: number, socket = true) {
    const [x, y] = [Math.floor(q.x), Math.floor(q.y)];
    const n = max(1, round(r * this.sight));
    if (this.shut(p)) {
      for (let a = 0; a <= n; a++) ink.mark(x + a, y + (n >> 1), NIGHT);
      return;
    }
    if (p.harm.head === BROKEN) { for (let a = 0; a <= n; a++) ink.mark(x + a, y + a, a & 1 ? BLOOD : NIGHT); return; }
    if (socket) for (let b = -1; b <= n; b++) for (let a = -1; a <= n; a++) if (!((a === -1 || a === n) && (b === -1 || b === n))) ink.mark(x + a, y + b, NIGHT);
    const lit = this.lit(p);
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) ink.dot(x + a, y + b, lit);
    if (n > 1) ink.dot(x + (cos(this.aim) > 0.15 ? n - 1 : cos(this.aim) < -0.15 ? 0 : n >> 1), y + (sin(this.aim) > 0.4 ? n - 1 : 0), NIGHT);
    if (p.raise > 0.3 || p.strike) ink.mark(x + (this.turn > 0 ? 0 : n - 1), y, NIGHT);
  }

  /** Cicatrizes, sangue e a marca rara, em pontos que o corpo empresta: `u` e `v` de -1 a 1. */
  protected story(ink: Ink, p: Puppet, spot: (u: number, v: number) => Spot) {
    const pale = blend(this.color.hide.dark, pack('#e08a90'), 0.62);
    for (const k of p.scars) for (let v = 0; v < 5 * p.size; v++) { const q = spot((k - 0.5) * 1.4 + v * 0.05, -0.5 + v * 0.13); ink.mark(q.x, q.y, pale); }
    if (p.harm.body) for (let i = 0; i < 4 + p.harm.body * 4; i++) { const q = spot(chance(i, 1, p.seed) * 1.6 - 0.8, chance(i, 2, p.seed) * 1.4 - 0.6); ink.mark(q.x, q.y, i % 3 ? BLOOD : pack('#8a2438')); }
    if (p.trait) for (let i = 0; i < 12; i++) { if (sin(p.time * 3 + i) < -0.3) continue; const q = spot(chance(i, 3, p.seed) * 1.7 - 0.85, chance(i, 4, p.seed) * 1.7 - 0.85); ink.mark(q.x, q.y, as(pack(GLOWS[p.trait]), GLOW)); }
  }

  /** Curva macia entre três pontos. */
  protected tube(ink: Ink, a: Spot, c: Spot, b: Spot, ra: number, rb: number, use: Hide, ta: number, tb: number, steps = 5, u0 = 0) {
    ra *= this.thick;
    rb *= this.thick;
    let prev = a;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const w = 1 - t;
      const q = at(w * w * a.x + 2 * w * t * c.x + t * t * b.x, w * w * a.y + 2 * w * t * c.y + t * t * b.y);
      ink.flow(prev, q, lerp(ra, rb, (k - 1) / steps), lerp(ra, rb, t), use, lerp(ta, tb, (k - 1) / steps), lerp(ta, tb, t), 0, u0 + k * 6);
      prev = q;
    }
  }
  /** Dentes em zigue-zague entre dois pontos. */
  protected teeth(ink: Ink, a: Spot, b: Spot, count: number, long: number, side: 1 | -1) {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const l = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const h = long * (i % 2 ? 0.6 : 1) * side;
      const q = at(a.x + dx * t, a.y + dy * t);
      ink.line(q, at(q.x - (dy / l) * h, q.y + (dx / l) * h), BONE);
    }
  }
}
