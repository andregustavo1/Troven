import type { Ink, Spot } from './ink';
import type { Glow, Puppet, Rig } from './puppet';
import { clamp, type Zone } from './rig';

const { PI, abs, cos, hypot, max, min, sin } = Math;

/**
 * Virar de lado é um giro, não um espelho. A cabeça manda na hora para que lado ele quer ir; o desenho leva o tempo que o
 * tamanho pede, passando de frente para quem olha. O quadro dele ganha volume e gira em torno do eixo, e as caixas em que se
 * acerta vão junto. Só muda o que se vê: golpes, avisos e passos seguem iguais.
 */
export class Spin {
  /** O lado que o desenho mostra, ou para o qual está girando. */
  private side: 1 | -1;
  /** De 0 a 1 no giro; parado, 1. */
  private t = 1;
  private long = 0.3;
  private held = 0;
  /** O quanto atrasam o que pende, em relação ao alto do corpo, e o rabo, em relação à cabeça. */
  private sag = 0.12;
  private trail = 0.2;
  private axis = 0;

  constructor(facing: 1 | -1) { this.side = facing; }

  get turning() { return this.t < 1; }
  get facing() { return this.side; }

  /** Diz o lado que a marionete deve mostrar agora. `want` é o do corpo. */
  step(dt: number, want: 1 | -1, p: Puppet, rig: Rig, reach: number): 1 | -1 {
    this.axis = p.x;
    const flat = !rig.winds?.(p) && p.mode !== 'climb' && p.mode !== 'burrow' && (p.mode !== 'cling' || abs(p.ny) > 0.8);
    if (!flat) { this.t = 1; this.held = 0; return (this.side = want); }
    const { strike } = p;
    const again = want !== this.side;
    if (this.t < 1) {
      // Quem vai atacar, ou já mudou de ideia, termina logo.
      this.t = min(1, this.t + (dt / this.long) * (strike ? 2.6 : again ? 1.8 : p.fear > 0.5 ? 1.4 : 1));
      return this.side;
    }
    if (!again) { this.held = 0; return this.side; }
    // Um tremor de um instante não vira o corpo inteiro.
    if ((this.held += dt) < 0.05 && !strike) return this.side;
    this.held = 0;
    this.long = spell(reach);
    const loose = p.mode !== 'ground' && p.mode !== 'cling';
    this.sag = loose ? 0.2 : 0.05;
    this.trail = loose ? 0.45 : 0.22;
    this.t = 0;
    mirror(rig, p.x);
    return (this.side = want);
  }

  /** O ângulo do giro num ponto do corpo: PI é ainda o lado antigo; 0, o novo. */
  private yaw(low: number, aft = 0.4) {
    const q = clamp(this.t * (1 + this.sag + this.trail) - low * this.sag - aft * this.trail, 0, 1);
    return PI * (1 - (q + q * q * (3 - 2 * q)) / 2);
  }

  /** Torce o quadro que o desenho acabou de pintar, já virado para o lado novo. */
  warp(ink: Ink) {
    if (this.t >= 1) return;
    ink.twist(this.axis, this.side, (low, aft) => this.yaw(low, aft));
  }

  /** Onde se vê um ponto do corpo no meio do giro. */
  spot<S extends Spot>(q: S): S {
    return this.t >= 1 ? q : { ...q, x: this.axis + (q.x - this.axis) * cos(this.yaw(0.3)) };
  }
  lights(list: readonly Glow[]): readonly Glow[] {
    return this.t >= 1 ? list : list.map((g) => this.spot(g));
  }
  zones(list: Zone[]): Zone[] {
    if (this.t >= 1) return list;
    const [c, s] = [cos(this.yaw(0.3)), sin(this.yaw(0.3))];
    return list.map((z) => {
      const half = (z.x1 - z.x0) / 2;
      const x = this.axis + ((z.x0 + z.x1) / 2 - this.axis) * c;
      const wide = hypot(half * c, min(half, (z.y1 - z.y0) / 2) * s);
      return { ...z, x0: x - wide, x1: x + wide };
    });
  }
}

/** Quanto demora a volta de um corpo deste comprimento: os pequenos viram num piscar, os enormes sem pressa. */
export const spell = (reach: number) => clamp(0.1 + reach * 0.0074, 0.18, 0.9);

/** Campos que são ângulos no mundo, e os que são inclinações ou direções. */
const ANGLES = new Set(['aim', 'dir', 'bow', 'a']);
const LEANS = new Set(['turn', 'lean', 'tilt', 'sway', 'swayV', 'nx', 'vx']);
/** O que não guarda lugar nenhum: a forma, as cores. */
const FIXED = new Set(['shape', 'color', 'far', 'farHorn', 'farHide', 'farGore', 'pose', 'picture', 'kind', 'look']);

/** Espelha o corpo inteiro em volta de `x`: pés, pescoço, rabo e fios, com o embalo que tinham. */
export function mirror(body: object, x: number) {
  const seen = new Set<object>();
  const walk = (o: Record<string, unknown>) => {
    if (seen.has(o) || ArrayBuffer.isView(o)) return;
    seen.add(o);
    if (Array.isArray(o)) { for (const v of o) if (v && typeof v === 'object') walk(v as Record<string, unknown>); return; }
    for (const key of Object.keys(o)) {
      const v = o[key];
      if (typeof v === 'number') {
        if (key === 'x' || key === 'fx') o[key] = 2 * x - v;
        else if (LEANS.has(key)) o[key] = -v;
        else if (ANGLES.has(key)) o[key] = PI - v;
      } else if (v && typeof v === 'object' && !FIXED.has(key)) {
        if (key === 'normals') for (const n of v as Spot[]) n.x = -n.x;
        else if (key === 'pts') { const pts = v as number[]; for (let i = 0; i < pts.length; i += 4) { pts[i] = 2 * x - pts[i]!; pts[i + 2] = -pts[i + 2]!; } }
        else walk(v as Record<string, unknown>);
      }
    }
  };
  walk(body as Record<string, unknown>);
}
/** Quanto as caixas ocupam de lado a lado. */
export const reachOf = (zones: readonly Zone[]) => zones.reduce((m, z) => [min(m[0]!, z.x0), max(m[1]!, z.x1)], [Infinity, -Infinity]).reduce((a, b) => b - a);
