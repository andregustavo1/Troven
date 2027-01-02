import { describe, expect, it } from 'vitest';
import { Ink } from '../src/life/ink';
import { SPECIES } from '../src/life/species';
import { T } from '../src/terrain';
import { Nav } from '../src/nav';
import { ROOMS } from '../src/world/atlas';
import { exitsOf, leavesOf } from '../src/world/spots';
import { arena, floorOf, put, run, someone, still } from './arena';

// O protótipo do gigante que se curva: por enquanto, só o cavaleiro sem rosto.
const legs = SPECIES.semrosto.legs;
const travel = (a: any, x: number, y: number) => Object.assign(a.mind.intent, { act: 'travel', to: { x, y }, haste: 0.5, who: null });
/** Chão plano com um teto a tantos tijolos, no meio da sala. */
const under = (tiles: number) => arena({ cols: 120, rock: [[40, 2, 58, 20 - tiles]] });

describe('o gigante num lugar apertado', () => {
  it('curva-se antes do teto baixo, passa devagar sem entrar na pedra e se levanta depois', () => {
    const st = under(6);
    const a = put(st, someone('semrosto', { size: 1.1 }), 240) as any;
    still(a);
    const ink = new Ink();
    let [most, inside, slow, quick, tick] = [0, 0, 0, 0, 0];
    run(st, 30, undefined, {}, () => {
      travel(a, 640, floorOf(st));
      if (a.x < 265) quick = Math.max(quick, a.body.speed);
      if (a.x > 380 && a.x < 430) { most = Math.max(most, a.body.bow); slow = Math.max(slow, a.body.speed); expect(a.low).toBe(false); }
      if (++tick % 20 === 0 && a.x > 320 && a.x < 470) {
        ink.begin(a.x, a.y);
        a.rig.draw(ink, a.p);
        const b = ink.bounds;
        for (let y = b.y0; y < Math.min(b.y1, 20 * T); y++) for (let x = b.x0; x < b.x1; x++) if (ink.flesh(x, y) && st.land.solid(x + 0.5, y + 0.5) && y < 15 * T - 2) inside++;
      }
      return a.x > 600 ? 'chega' : null;
    });
    expect(a.x).toBeGreaterThan(600);
    expect(most).toBeGreaterThan(0.85);
    expect(slow).toBeLessThan(quick * 0.75);
    expect(inside).toBe(0);
    expect(a.body.bow).toBeLessThan(0.4);
  });
  it('tem um limite: mais baixo que isso, não entra', () => {
    const st = under(5);
    const a = put(st, someone('semrosto'), 240) as any;
    still(a);
    run(st, 14, undefined, {}, () => { travel(a, 640, floorOf(st)); });
    expect(a.x).toBeLessThan(40 * T);
  });
  it('curvado não investe nem bate no chão com força', () => {
    const st = under(6);
    const a = put(st, someone('semrosto'), 390) as any;
    const o = put(st, someone('lobo'), 420);
    still(a);
    still(o);
    const used = new Set<string>();
    run(st, 12, undefined, {}, () => { Object.assign(a.mind.intent, { act: 'fight', who: { life: o }, strike: true, to: null }); o.being.life = 99; if (a.swing && a.body.bow > 0.5) used.add(a.swing.attack.kind); });
    expect([...used]).toEqual(['swipe']);
  });
});

describe('o gigante e os lugares sem volta', () => {
  // Um fosso fundo no meio, de paredes retas: ele cabe lá dentro, mas não pula até a beira.
  const pit = () => {
    const st = arena({ cols: 120, rows: 44, rock: [[1, 28, 39, 40], [60, 28, 118, 40]] });
    st.nav.exits = [{ x: 6, y: 28 * T }, { x: 119 * T - 6, y: 28 * T }];
    return st;
  };
  it('não desce atrás de nada num buraco de que não sai, e quem não é gigante continua descendo', () => {
    const { nav } = pit();
    const goal = { x: 400, y: 41 * T };
    expect(nav.path({ x: 200, y: 28 * T }, goal, legs)!.whole).toBe(false);
    const end = nav.path({ x: 200, y: 28 * T }, goal, legs)!.legs.at(-1);
    expect(end?.y ?? 0).toBeLessThan(30 * T);
    expect(nav.path({ x: 200, y: 28 * T }, goal, { ...legs, stand: undefined })!.whole).toBe(true);
  });
  it('se já está lá dentro, junta forças e sai', () => {
    const st = pit();
    const a = put(st, someone('semrosto'), 400, 41 * T) as any;
    still(a);
    run(st, 25, undefined, {}, () => { travel(a, 200, 28 * T); return a.foot < 29 * T ? 'chega' : null; });
    expect(a.foot).toBeLessThan(29 * T);
  });
  it('`loop` só conta aonde ele vai e volta', () => {
    const nav: Nav = pit().nav;
    const [far, back] = [nav.reach({ x: 200, y: 28 * T }, legs), nav.loop({ x: 200, y: 28 * T }, legs)];
    const low = nav.tile(400, 41 * T);
    expect([far[low], back[low]]).toEqual([1, 0]);
  });
  it('longe do jogador, ninguém fica numa sala sem ter por onde sair', () => {
    for (const { id } of ROOMS) expect(leavesOf(legs, id).length, id).toBeGreaterThan(0);
    expect(leavesOf(SPECIES.lobo.legs, 'ru2')).toEqual(exitsOf(SPECIES.lobo.legs, 'ru2'));
  });
});
