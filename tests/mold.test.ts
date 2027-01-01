import { describe, expect, it } from 'vitest';
import { Ink } from '../src/life/ink';
import { KINDS, SPECIES, type Kind } from '../src/life/species';
import { Stage, MUTE } from '../src/life/stage';
import { ROCK, WATER } from '../src/terrain';
import { arena, floorOf, put, room, run, someone, still } from './arena';

const ALL = { x0: -1e9, x1: 1e9, y0: -1e9, y1: 1e9 };

describe('a área de acerto é o desenho', () => {
  it('em toda espécie, cada ponto desenhado pode ser acertado, e nenhum ponto vazio', () => {
    const ink = new Ink();
    const wrong: string[] = [];
    for (const kind of KINDS) {
      // Os pinguins têm a sua área, aprovada à parte (27 de altura).
      if (kind === 'penguin') continue;
      const only = SPECIES[kind].legs.swim === 'only';
      const st = arena({ water: only ? 14 : 0 });
      const a = put(st, someone(kind), 360, only ? st.land.height - 90 : undefined) as any;
      still(a);
      run(st, 0.6);
      st.ticks += 9;
      const list = a.zones(ALL);
      ink.begin(a.x, a.y);
      a.rig.draw(ink, a.p);
      a.spin.warp(ink);
      const b = ink.bounds;
      let [out, empty, parts] = [0, 0, new Set(list.map((z: any) => z.part)).size];
      const near = (x: number, y: number, self: boolean) => { for (let d = -1; d < 2; d++) for (let e = -1; e < 2; e++) if ((self || d || e) && ink.flesh(x + d, y + e)) return true; return false; };
      for (let y = b.y0 - 3; y < b.y1 + 3; y++) for (let x = b.x0 - 3; x < b.x1 + 3; x++) {
        const hit = list.some((z: any) => x + 0.5 > z.x0 && x + 0.5 < z.x1 && y + 0.5 > z.y0 && y + 0.5 < z.y1);
        // Um ponto solto, longe do corpo (uma faísca), não é corpo.
        if (ink.flesh(x, y) && near(x, y, false) && !hit) out++;
        if (hit && !near(x, y, true)) empty++;
      }
      if (out || empty || !parts) wrong.push(`${kind}: ${out} fora, ${empty} vazios, ${parts} partes`);
    }
    expect(wrong).toEqual([]);
  }, 30000);

  it('a pisada de um bicho alto acerta quem nada aos seus pés', () => {
    const [st, land] = (() => { const s = arena({ water: 4 }); return [s, s.land] as const; })();
    const a = put(st, someone('estirao'), 360) as any;
    const o = put(st, someone('mandibula'), 384, floorOf(st) - 8);
    still(o);
    const mind = still(a);
    const full = o.being.life;
    run(st, 14, undefined, {}, () => { Object.assign(mind.intent, { act: 'fight', who: { life: o }, strike: true }); return o.being.life < full ? 'chega' : null; });
    expect(land.flood.some((f) => f === WATER)).toBe(true);
    expect(o.being.life).toBeLessThan(full);
  });
});

describe('quem reina tem aura, e só quem reina', () => {
  it('apex e rei, vivos; nunca um caçador comum nem um morto', () => {
    const st = arena({ cols: 200, rows: 50 });
    const at = (kind: Kind, more = {}) => put(st, someone(kind, more), 600) as any;
    for (const kind of ['alfa', 'skraev', 'ursorei'] as const) expect([kind, !!at(kind).aura]).toEqual([kind, true]);
    expect(!!at('penguin', { rank: 'king', role: 'king' }).aura).toBe(true);
    for (const kind of ['urso', 'lobo', 'penguin', 'mandibula', 'estirao'] as const) expect([kind, !!at(kind).aura]).toEqual([kind, false]);
    const dead = at('ursorei');
    dead.die(null);
    expect(!!dead.aura).toBe(false);
  });
});

describe('ninguém fica preso na água', () => {
  /** Larga o bicho neste ponto da água e manda ir para longe. */
  const leave = (id: string, kind: Kind, from: [number, number], to: [number, number]) => {
    const st = new Stage(room(id), 200, 7, MUTE);
    st.lives.length = 0;
    const a = put(st, someone(kind), from[0], from[1]) as any;
    a.body.mode = 'swim';
    [a.body.x, a.body.y] = from;
    const mind = still(a);
    st.lives.length = 0;
    st.lives.push(a);
    let out = false;
    run(st, 25, undefined, {}, () => {
      Object.assign(mind.intent, { act: 'travel', to: { x: to[0], y: to[1] }, haste: 0.6, who: null });
      a.air = 1;
      out = Math.hypot(a.x - to[0], a.foot - to[1]) < 50;
      return out ? 'chega' : null;
    });
    return out;
  };
  it('quem boia e foi parar embaixo de uma pedra sabe sair', () => {
    expect(leave('ab7', 'ovo', [680, 261], [762, 312])).toBe(true);
    expect(leave('ab4', 'magma', [1441, 110], [1530, 128])).toBe(true);
    expect(leave('pa3', 'bocarra', [1049, 252], [1146, 320])).toBe(true);
  });
  it('o corpo de quem morre embaixo de uma pedra é levado até o céu, e só então sossega', () => {
    const st = arena({ water: 10, rock: [[30, 10, 45, 12]] });
    expect(st.land.at(32, 11)).toBe(ROCK);
    const a = put(st, someone('lobo'), 43 * 8, 15 * 8) as any;
    a.body.mode = 'swim';
    a.body.y = 15 * 8;
    a.die(null);
    run(st, 20);
    expect(a.x).toBeGreaterThan(46 * 8);
    const at = [a.x, a.y];
    run(st, 3);
    expect([a.x, a.y]).toEqual(at);
  });
  it('morrer na água não trava o jogo em nenhuma espécie de perna comprida', () => {
    const t = Date.now();
    for (const kind of ['tripe', 'estirao'] as const) {
      const st = arena({ rows: 60, water: 50 });
      const a = put(st, someone(kind), 360, 200) as any;
      a.die(null);
      run(st, 1);
      const ink = new Ink();
      ink.begin(a.x, a.y);
      a.rig.draw(ink, a.p);
    }
    expect(Date.now() - t).toBeLessThan(5000);
  });
});
