import type { Terrain } from '../terrain';
import type { Ink, Spot } from './ink';

/** Peças comuns dos corpos: molas, correntes, pernas que pisam de verdade e as contas do meio. */

export interface Node extends Spot { vx: number; vy: number }
export const node = (x = 0, y = 0): Node => ({ x, y, vx: 0, vy: 0 });
export const at = (x: number, y: number): Spot => ({ x, y });
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
export const turned = (x: number, y: number, a: number): Spot => ({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) });
export const way = (a: number, long = 1): Spot => ({ x: Math.cos(a) * long, y: Math.sin(a) * long });
export const mid = (a: Spot, b: Spot, t = 0.5): Spot => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Mola: puxa `n` até o ponto, no mundo, e assenta. `rate` é a pressa. */
export function pull(n: Node, x: number, y: number, rate: number, dt: number, damp = 0.78) {
  n.vx += ((x - n.x) * rate * rate - n.vx * 2 * damp * rate) * dt;
  n.vy += ((y - n.y) * rate * rate - n.vy * 2 * damp * rate) * dt;
  n.x += n.vx * dt;
  n.y += n.vy * dt;
}

/** Um corpo que passa por perto e empurra o que pende dos outros. */
export interface Passer { x: number; y: number; half: number; tall: number; vx: number; vy: number }
/**
 * O lugar em volta de quem está se mexendo agora: paredes e tetos, o vento e quem encosta nele. Rabos, antenas, barbas e
 * tentáculos de todos os bichos respondem a isto, sem que cada um precise saber.
 */
export const around: { land: Terrain | null; wind: number; passers: Passer[] } = { land: null, wind: 0, passers: [] };

/** Corrente presa pela base: rabo, orelha caída, tentáculo, barba. */
export class Chain {
  readonly nodes: Node[] = [];
  constructor(readonly long: number[]) {}
  scale(by: number) { this.long.forEach((v, i) => { this.long[i] = v * by; }); }

  place(base: Spot, dx: number, dy: number) {
    this.nodes.length = 0;
    let p = base;
    for (const long of this.long) {
      p = at(p.x + dx * long, p.y + dy * long);
      this.nodes.push(node(p.x, p.y));
    }
  }

  /** `want(i)` é para onde o pedaço `i` aponta, em radianos; `stiff`, a firmeza, da base para a ponta. */
  update(dt: number, base: Spot, want: (i: number) => number, stiff: number, soft: number, gravity: number, drag: number, low?: (x: number, y: number) => number) {
    if (!this.nodes.length) this.place(base, -1, 0);
    let prev: Spot = base;
    const slow = Math.exp(-drag * dt);
    const count = this.nodes.length;
    const { land, wind, passers } = around;
    const walls = land !== null && !land.solid(base.x, base.y);
    this.nodes.forEach((n, i) => {
      const long = this.long[i]!;
      const a = want(i);
      const k = stiff + (soft - stiff) * (i / Math.max(1, count - 1));
      n.vx = (n.vx + (prev.x + Math.cos(a) * long - n.x) * k * dt) * slow;
      n.vy = (n.vy + ((prev.y + Math.sin(a) * long - n.y) * k + gravity) * dt) * slow;
      const loose = (i + 1) / count;
      if (wind) n.vx += wind * 46 * loose * (0.7 + 0.3 * Math.sin(n.y * 0.13 + n.x * 0.05)) * dt;
      for (const q of passers) if (Math.abs(n.x - q.x) < q.half + 2 && Math.abs(n.y - q.y) < q.tall / 2 + 2) {
        // Alguém encostou: a ponta é levada por quem passa, ou cede para fora de quem está parado.
        const away = n.x < q.x ? -1 : 1;
        n.vx += (q.vx * 5 + away * 130) * loose * dt;
        n.vy += q.vy * 4 * loose * dt;
      }
      const [ox, oy] = [n.x, n.y];
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      const [dx, dy] = [n.x - prev.x, n.y - prev.y];
      const d = Math.hypot(dx, dy) || 1;
      n.x = prev.x + (dx / d) * long;
      n.y = prev.y + (dy / d) * long;
      if (low) n.y = Math.min(n.y, low(n.x, prev.y));
      // Não entra na rocha: escorrega por ela, para o lado que estiver livre.
      if (walls && land.solid(n.x, n.y - 1)) {
        if (!land.solid(ox, n.y - 1)) n.x = ox;
        else if (!land.solid(n.x, oy - 1)) n.y = oy;
        else if (!land.solid(ox, oy - 1)) { n.x = ox; n.y = oy; }
      }
      n.vx = clamp((n.x - ox) / dt, -600, 600);
      n.vy = clamp((n.y - oy) / dt, -600, 600);
      prev = n;
    });
  }
}

/** Joelho entre o quadril `a` e o pé `b`: ossos de `l1` e `l2`, dobrando para o lado `bend`. */
export function knee(a: Spot, b: Spot, l1: number, l2: number, bend: number): Spot {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const d = clamp(Math.hypot(dx, dy), 0.5, l1 + l2 - 0.01);
  const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * bend;
  const [ex, ey] = [dx / (Math.hypot(dx, dy) || 1), dy / (Math.hypot(dx, dy) || 1)];
  return { x: a.x + ex * u + ey * h, y: a.y + ey * u - ex * h };
}

/** Um pé que fica onde pisou até o corpo passar dele. */
export class Foot implements Spot {
  x = 0;
  y = 0;
  private fx = 0;
  private fy = 0;
  /** De 0 a 1 enquanto passa para a frente; 1 é no chão. */
  swing = 1;
  stepped = false;

  set(x: number, y: number) {
    [this.x, this.y, this.fx, this.fy, this.swing] = [x, y, x, y, 1];
  }

  /** `home` é onde ele quer pisar agora; `may` diz se pode sair do chão. */
  step(dt: number, home: Spot, reach: number, may: boolean, time: number, lift: number): void {
    this.stepped = false;
    const far = Math.hypot(home.x - this.x, home.y - this.y);
    if (this.swing >= 1) {
      if (far > reach * 2.6 + 14) this.set(home.x, home.y);
      else if (far > reach && (may || far > reach * 1.7)) {
        [this.fx, this.fy] = [this.x, this.y];
        this.swing = 0;
      }
    }
    if (this.swing < 1) {
      this.swing = Math.min(1, this.swing + dt / time);
      const k = this.swing * this.swing * (3 - 2 * this.swing);
      this.x = lerp(this.fx, home.x, k);
      this.y = lerp(this.fy, home.y, k) - Math.sin(this.swing * Math.PI) * lift;
      if (this.swing === 1) this.stepped = true;
    }
  }

  /** Solto no ar, vai para onde o corpo o leva. */
  hang(dt: number, to: Spot, rate = 22) {
    const k = ease(rate, dt);
    this.x = this.fx = lerp(this.x, to.x, k);
    this.y = this.fy = lerp(this.y, to.y, k);
    this.swing = 1;
  }
}

/** Onde o chão está em `x`, perto da altura `y`; longe de qualquer um, `y` mesmo. */
export function ground(land: Terrain, x: number, y: number, up = 14, down = 20): number {
  return land.floor(x, 0, y - up, y + down) ?? y;
}

/** O chão logo abaixo, para o que pende não atravessar; sem chão por perto, nada segura. */
export function below(land: Terrain, x: number, y: number, up = 20, down = 40): number {
  return land.floor(x, 0, y - up, y + down) ?? Infinity;
}

/** O ponto da parede mais perto numa direção, até `far`; nulo se não houver. */
export function cast(land: Terrain, from: Spot, a: number, far: number): Spot | null {
  const [dx, dy] = [Math.cos(a), Math.sin(a)];
  for (let d = 1; d <= far; d += 1.5) {
    const [x, y] = [from.x + dx * d, from.y + dy * d];
    if (land.solid(x, y) || (dy > 0.2 && land.at(Math.floor(x / 8), Math.floor(y / 8)) === 2 && y % 8 < 2)) return { x: x - dx, y: y - dy };
  }
  return null;
}

/** Por onde o corpo passou: os anéis de trás seguem o da frente, e dobram as quinas junto com ele. */
export class Trail {
  /** x, y e a superfície em que pisava, do mais novo ao mais velho. */
  private pts: number[] = [];

  reset(points: readonly { x: number; y: number; nx: number; ny: number }[]) {
    this.pts = points.flatMap((p) => [p.x, p.y, p.nx, p.ny]);
  }

  push(x: number, y: number, nx: number, ny: number, keep: number) {
    const { pts } = this;
    if (pts.length && Math.hypot(x - pts[0]!, y - pts[1]!) < 1.1) return;
    pts.unshift(x, y, nx, ny);
    const most = Math.ceil(keep / 1.1) * 4 + 8;
    if (pts.length > most) pts.length = most;
  }

  get empty() {
    return this.pts.length < 8;
  }

  /** Os pontos a cada distância pedida, em ordem crescente, começando de (x, y). */
  sample(x: number, y: number, nx: number, ny: number, far: readonly number[], out: { x: number; y: number; nx: number; ny: number }[]) {
    const { pts } = this;
    let [px, py, pnx, pny] = [x, y, nx, ny];
    let gone = 0;
    let k = 0;
    let [dx, dy] = [-1, 0];
    out.length = far.length;
    for (let i = 0; i < pts.length && k < far.length; i += 4) {
      const [qx, qy] = [pts[i]!, pts[i + 1]!];
      const d = Math.hypot(qx - px, qy - py);
      if (d > 1e-6) [dx, dy] = [(qx - px) / d, (qy - py) / d];
      while (k < far.length && far[k]! <= gone + d) {
        const t = d > 1e-6 ? (far[k]! - gone) / d : 0;
        out[k] = { x: px + (qx - px) * t, y: py + (qy - py) * t, nx: pnx + (pts[i + 2]! - pnx) * t, ny: pny + (pts[i + 3]! - pny) * t };
        k++;
      }
      gone += d;
      [px, py, pnx, pny] = [qx, qy, pts[i + 2]!, pts[i + 3]!];
    }
    for (; k < far.length; k++) out[k] = { x: px + dx * (far[k]! - gone), y: py + dy * (far[k]! - gone), nx: pnx, ny: pny };
    return out;
  }
}

/** O que um golpe pode atingir em cada bicho. */
export type Part = 'head' | 'body' | 'leg' | 'wing' | 'tail' | 'arm' | 'shell' | 'claw';
export interface Zone { part: Part; x0: number; x1: number; y0: number; y1: number }
export const zone = (part: Part, p: Spot, rx: number, ry = rx): Zone => ({ part, x0: p.x - rx, x1: p.x + rx, y0: p.y - ry, y1: p.y + ry });
export const span = (part: Part, a: Spot, b: Spot, r: number): Zone => ({ part, x0: Math.min(a.x, b.x) - r, x1: Math.max(a.x, b.x) + r, y0: Math.min(a.y, b.y) - r, y1: Math.max(a.y, b.y) + r });

export type Draw = (ink: Ink) => void;
