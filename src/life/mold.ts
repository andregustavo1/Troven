import type { Part, Zone } from './rig';
import type { Ink } from './ink';

/**
 * O molde do corpo: onde ele pode ser atingido é onde ele aparece desenhado, nem mais nem menos. O desenho diz quais pontos são corpo; as
 * caixas que cada bicho já tem só dizem que parte é qual. Vale sozinho para toda espécie, na pose em que ela estiver.
 */
export interface Box { x0: number; x1: number; y0: number; y1: number }

const { max } = Math;

export const meets = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** Um pontinho solto no ar, de véu, faísca ou pó, não é corpo. */
const alone = (ink: Ink, x: number, y: number) => {
  for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if ((u || v) && ink.flesh(x + u, y + v)) return false;
  return true;
};

/** Recorta o corpo que o pincel acabou de pintar em faixas de pontos, cada uma com a sua parte. O contorno, de um ponto, conta. */
export function carve(ink: Ink, plan: readonly Zone[]): Zone[] {
  const out: Zone[] = [];
  if (!plan.length) return out;
  // O ponto fraco vem antes: quando dois se sobrepõem, vale ele. Mas só vai até um pouco além da caixa dele: pescoço não é cabeça.
  const zones = [...plan.filter((z) => z.part === 'head'), ...plan.filter((z) => z.part !== 'head')];
  const far = zones.map((z) => (z.part === 'head' ? (0.6 * max(z.x1 - z.x0, z.y1 - z.y0)) ** 2 : Infinity));
  const rest = zones.every((z) => z.part === 'head') ? 'head' : (zones.find((z) => z.part === 'body') ?? zones.find((z) => z.part !== 'head'))!.part;
  const partAt = (x: number, y: number): Part => {
    let best: Part = rest;
    let near = Infinity;
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i]!;
      const dx = x < z.x0 ? z.x0 - x : x > z.x1 ? x - z.x1 : 0;
      const dy = y < z.y0 ? z.y0 - y : y > z.y1 ? y - z.y1 : 0;
      const d = dx * dx + dy * dy;
      if (d < near && d <= far[i]!) { near = d; best = z.part; if (!d) break; }
    }
    return best;
  };
  const { x0, y0, x1, y1 } = ink.bounds;
  // Faixas iguais, uma embaixo da outra, viram uma só.
  let open: Zone[] = [];
  for (let y = y0; y < y1; y++) {
    const now: Zone[] = [];
    let run: Zone | null = null;
    for (let x = x0; x < x1; x++) {
      if (!ink.flesh(x, y) || alone(ink, x, y)) { run = null; continue; }
      const part = partAt(x + 0.5, y + 0.5);
      if (run && run.part === part) { run.x1 = x + 2; continue; }
      run = { part, x0: x - 1, x1: x + 2, y0: y - 1, y1: y + 2 };
      now.push(run);
    }
    open = now.map((r) => {
      const over = open.find((o) => o.x0 === r.x0 && o.x1 === r.x1 && o.part === r.part);
      if (over) { over.y1 = r.y1; return over; }
      out.push(r);
      return r;
    });
  }
  return out;
}

/** De qual das faixas um ponto está mais perto. */
export function closest(list: readonly Zone[], x: number, y: number): Zone | null {
  let [best, near]: [Zone | null, number] = [null, Infinity];
  for (const z of list) {
    const d = max(z.x0 - x, 0, x - z.x1) ** 2 + max(z.y0 - y, 0, y - z.y1) ** 2;
    if (d < near) [best, near] = [z, d];
  }
  return best;
}
export const beside = (x: number, y: number, r: number): Box => ({ x0: x - r, x1: x + r, y0: y - r, y1: y + r });
