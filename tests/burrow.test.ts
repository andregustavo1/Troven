import { describe, expect, it } from 'vitest';
import type { Hero, Pad } from '../src/life/hero';
import type { Haunt } from '../src/life/life';
import { T } from '../src/terrain';
import { arena, floorOf, hero, run } from './arena';

/** Uma toca no pé de uma parede, do lado `side` da sala, e quem joga a `far` pixels dela. */
function mouth(side: 1 | -1, far: number): { h: Hero; go: (pad: Partial<Pad>, seconds?: number) => boolean } {
  const wall = side > 0 ? [50, 10, 60, 20] as const : [20, 10, 30, 20] as const;
  const stage = arena({ rock: [wall] });
  const c = side > 0 ? 49 : 31;
  const hole: Haunt = { kind: 'burrow', to: 'bo1', wide: 16, x: (c + 0.5) * T, y: floorOf(stage), lush: 0, roofed: false, wet: false };
  stage.haunts.push(hole);
  (stage.site.burrows as unknown[]).push({ key: 't0', to: 'bo1', x: hole.x, y: hole.y, side });
  const h = hero(stage, hole.x - side * far);
  return { h, go: (pad, seconds = 1.5) => { run(stage, seconds, h, pad, () => (h.absent ? 'chega' : 0)); return h.absent; } };
}

describe('entrar num túnel', () => {
  for (const side of [1, -1] as const) {
    it(`correndo contra a boca, sem soltar o direcional desde longe (${side})`, () => expect(mouth(side, 90).go({ axis: side, aimX: side })).toBe(true));
    it(`pulando contra ela (${side})`, () => expect(mouth(side, 40).go({ axis: side, aimX: side, jumpPressed: true, jumpHeld: false })).toBe(true));
    it(`parado bem na boca, segurando para cima; um toque, ou para baixo, não entra (${side})`, () => {
      const m = mouth(side, 0);
      m.go({}, 0.1);
      expect(m.go({ aimY: -1 }, 0.12)).toBe(false);
      expect(m.go({ aimY: 1 })).toBe(false);
      m.go({}, 0.1);
      expect(m.go({ aimY: -1 })).toBe(true);
    });
    it(`um pouco longe da boca, para cima, reto ou em diagonal, não entra (${side})`, () => {
      for (const far of [8, 12, 15, -8, -12]) { const m = mouth(side, far); m.go({}, 0.1); expect(m.go({ aimY: -1 }), `${far}`).toBe(false); }
      const m = mouth(side, 14);
      m.go({}, 0.1);
      expect(m.go({ axis: side * 0.45, aimX: side * 0.45, aimY: -0.9 })).toBe(false);
    });
    it(`ainda longe, apontar para ela não o puxa: entra só ao chegar (${side})`, () => {
      const m = mouth(side, 15);
      m.go({}, 0.1);
      expect(m.go({ axis: side, aimX: side })).toBe(true);
      expect(Math.abs(m.h.player.x - m.h.stage.haunts.at(-1)!.x)).toBeLessThan(9);
    });
  }
  it('agarrado num cipó ao lado da boca, apontando para ela; subir e descer não entra', () => {
    for (const side of [1, -1] as const) {
      const m = mouth(side, 12);
      const { land } = m.h.stage;
      const vine = { x: m.h.x, y0: m.h.y - 90, y1: m.h.y - 4 };
      land.vines.push(vine);
      (m.h.player as unknown as { vine: typeof vine }).vine = vine;
      expect(m.h.player.climbing).toBe(true);
      expect(m.go({ aimY: -1 }, 0.1)).toBe(false);
      expect(m.go({ axis: side, aimX: side }, 0.7)).toBe(true);
    }
  });
  it('encostar na boca de passagem não entra; insistir, ou bater, soltar e bater de novo, entra', () => {
    for (const side of [1, -1] as const) {
      const at = () => { const m = mouth(side, 3); m.go({}, 0.1); return m; };
      const on = { axis: side, aimX: side };
      const pass = at();
      expect(pass.go(on, 0.35)).toBe(false);
      expect(pass.go({}, 1.2)).toBe(false);
      expect(pass.go(on, 0.35), 'muito depois, é outra vez').toBe(false);
      const twice = at();
      twice.go(on, 0.15);
      twice.go({}, 0.15);
      expect(twice.go(on, 0.15), 'bateu de novo').toBe(true);
      expect(at().go(on, 0.7), 'insistiu').toBe(true);
    }
  });
  it('passar andando para o outro lado, ou ficar parado, não entra', () => {
    expect(mouth(1, 8).go({ axis: -1, aimX: -1 })).toBe(false);
    expect(mouth(1, 0).go({})).toBe(false);
  });
  it('quem acaba de sair com o direcional preso não volta na mesma hora; soltando, volta', () => {
    const m = mouth(1, 0);
    expect(m.go({ axis: 1, aimX: 1 })).toBe(false);
    m.go({}, 0.1);
    expect(m.go({ axis: 1, aimX: 1 })).toBe(true);
  });
});
