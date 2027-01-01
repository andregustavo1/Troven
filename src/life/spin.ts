import type { Ink, Spot } from './ink';
import type { Glow, Puppet, Rig } from './puppet';
import { clamp, type Zone } from './rig';

const { PI, abs, max, min } = Math;

/**
 * Virar de lado é uma passagem, não um espelho. A cabeça manda na hora para que lado ele quer ir; o desenho leva o tempo que o
 * tamanho pede. Ele continua plano, como num desenho: encolhe-se para o meio, a cabeça antes do rabo, troca de lado e se estica
 * de novo. Corpo redondo ou alto quase não encolhe; só o comprido se junta mais. As caixas em que se acerta vão junto. Só muda o
 * que se vê: golpes, avisos e passos seguem iguais.
 */
export class Spin {
  /** O lado que o desenho mostra, ou para o qual está girando. */
  private side: 1 | -1;
  /** De 0 a 1 no giro; parado, 1. */
  private t = 1;
  private long = 0.3;
  private held = 0;
  /** Até onde ele se encolhe na hora de trocar de lado. */
  private least = 0.8;
  private axis = 0;

  constructor(facing: 1 | -1) { this.side = facing; }

  get turning() { return this.t < 1; }
  get facing() { return this.side; }

  /** Diz o lado que a marionete deve mostrar agora. `want` é o do corpo. */
  step(dt: number, want: 1 | -1, p: Puppet, rig: Rig, shape: readonly Zone[]): 1 | -1 {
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
    const { wide, tall, left, right } = sizeOf(shape);
    this.long = spell(wide);
    // Quem tem muito mais corpo de um lado do que do outro também se junta mais, para a ponta não saltar.
    const uneven = abs(p.x - left - (right - p.x)) / wide;
    this.least = min(clamp(1.06 - (wide / tall) * 0.26, 0.34, 0.84), max(0.34, 0.2 / max(0.01, uneven)));
    this.t = 0;
    mirror(rig, p.x);
    return (this.side = want);
  }

  /** O quanto cada lado do corpo está esticado: -1 é inteiro no lado antigo, 1 no novo. A cabeça se recolhe e se estica antes do rabo. */
  private width(front: boolean) {
    const { t, least } = this;
    const k = t < 0.5 ? clamp((0.5 - t) * 2 * (front ? 1.25 : 1) - (front ? 0.25 : 0), 0, 1) : clamp((t - 0.5) * 2 * (front ? 1.25 : 1), 0, 1);
    return (t < 0.5 ? -1 : 1) * (least + (1 - least) * k * k * (3 - 2 * k));
  }

  /** Encolhe o quadro que o desenho acabou de pintar, já virado para o lado novo. */
  warp(ink: Ink) {
    if (this.t < 1) ink.turn(this.axis, this.side, this.width(true), this.width(false));
  }

  private place(x: number) { return this.axis + (x - this.axis) * this.width((x - this.axis) * this.side > 0); }
  /** Onde se vê um ponto do corpo no meio do giro. */
  spot<S extends Spot>(q: S): S {
    return this.t >= 1 ? q : { ...q, x: this.place(q.x) };
  }
  lights(list: readonly Glow[]): readonly Glow[] {
    return this.t >= 1 ? list : list.map((g) => this.spot(g));
  }
  zones(list: Zone[]): Zone[] {
    if (this.t >= 1) return list;
    return list.map((z) => { const [a, b] = [this.place(z.x0), this.place(z.x1)]; return { ...z, x0: min(a, b), x1: max(a, b) }; });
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
/** Quanto as caixas ocupam de lado a lado e de alto a baixo. */
const sizeOf = (zones: readonly Zone[]) => {
  let [left, right, top, low] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const z of zones) { left = min(left, z.x0); right = max(right, z.x1); top = min(top, z.y0); low = max(low, z.y1); }
  return left < right ? { wide: max(1, right - left), tall: max(4, low - top), left, right } : { wide: 20, tall: 20, left: 0, right: 0 };
};
