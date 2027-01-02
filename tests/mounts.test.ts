import { describe, expect, it } from 'vitest';
import { bondOf, carries, feel } from '../src/life/being';
import { reserveOf } from '../src/life/hunger';
import { KINDS, SPECIES, has, isApex } from '../src/life/species';
import { World } from '../src/world/ecology';
import { arena, corners, floorOf, hero, put, run, someone } from './arena';

const calm = (kind: Parameters<typeof someone>[0]) => { const b = someone(kind); b.fuel = reserveOf(b) * 0.95; return b; };

describe('montar', () => {
  it('poucas espécies levam alguém, e nenhum apex', () => {
    const list = KINDS.filter((k) => has(k, 'mount'));
    expect(list.length).toBeLessThanOrEqual(4);
    expect(list.some(isApex)).toBe(false);
  });

  it('só quem confia de verdade deixa subir', () => {
    const st = arena({ cols: 160 });
    const h = hero(st, 300);
    const a = put(st, calm('chifre'), 300);
    expect(st.mount(h, a)).toBe(false);
    feel(a.being, h.being.id, { like: 1 });
    expect(carries(a.being, h.badge)).toBe(true);
    expect(st.mount(h, a)).toBe(true);
    expect(h.steed).toBe(a);
  });

  it('o botão monta, o direcional leva os dois, e pular desce', () => {
    const st = arena({ cols: 200 });
    const h = hero(st, 300);
    const a = put(st, calm('chifre'), 318);
    feel(a.being, h.being.id, { like: 1 });
    run(st, 0.3, h);
    run(st, 1 / 120, h, { attackPressed: true, attackHeld: true });
    expect(h.steed).toBe(a);
    run(st, 0.6, h);
    const x = a.x;
    run(st, 2, h, { axis: 1 });
    expect(a.x - x).toBeGreaterThan(120);
    expect(Math.abs(h.x - a.x)).toBeLessThan(a.half + 8);
    expect(h.foot).toBeLessThan(a.foot - 10);
    run(st, 1 / 120, h, { jumpPressed: true });
    expect(h.steed).toBe(null);
    run(st, 2, h);
    expect(Math.abs(h.foot - floorOf(st))).toBeLessThan(2);
  });

  it('quem apanha de quem leva deixa de confiar e o joga no chão', () => {
    const st = arena({ cols: 160 });
    const h = hero(st, 300);
    const a = put(st, calm('chifre'), 300);
    feel(a.being, h.being.id, { like: 0.75 });
    st.mount(h, a);
    for (let i = 0; i < 3; i++) a.take({ from: h, hurt: 2, x: a.x, y: a.y, angle: 0, push: 20, how: 'spear' });
    run(st, 0.2, h);
    expect(bondOf(a.being, h.being.id).like).toBeLessThan(0.6);
    expect(h.steed).toBe(null);
  });

  it('há bichos que montam sozinhos, e vão aonde o de cima quer', () => {
    let rode = 0, far = 0;
    for (let n = 0; n < 4; n++) {
      // Num lugar seco e quente: com frio ou chuva, os dois só pensariam em se abrigar.
      const st = arena({ cols: 200, rows: 34, room: 'du1' });
      st.time = 400;
      corners(st);
      const a = put(st, calm('estirao'), 700);
      const c = put(st, calm('capote'), 760);
      let x = 0;
      run(st, 70, undefined, {}, () => { if (c.steed === a) { if (!rode || !x) x = a.x; rode++; far = Math.max(far, Math.abs(a.x - x)); expect(Math.abs(c.x - a.x)).toBeLessThan(40); } });
    }
    expect(rode).toBeGreaterThan(120);
    expect(far).toBeGreaterThan(30);
  });

  it('longe do jogador também, e os dois trocam de sala e de corpo juntos', () => {
    const w = new World(5);
    const a = [...w.beings.values()].find((b) => b.kind === 'estirao' && b.grown > 0.8)!;
    const c = [...w.beings.values()].find((b) => b.kind === 'capote' && b.grown > 0.7)!;
    const f = w.field(a.room);
    const g = f.lives.find((l) => l.being === a)!;
    const from = w.field(c.room);
    const r = from.lives.find((l) => l.being === c)!;
    from.lives.splice(from.lives.indexOf(r), 1);
    c.room = a.room;
    const { Ghost } = { Ghost: r.constructor as new (...args: unknown[]) => typeof r };
    const rider = new Ghost(c, f, g.x, g.y, r.mind);
    f.enter(rider);
    expect(f.mount(rider, g)).toBe(true);
    const door = f.haunts.find((h) => h.to && h.kind === 'door')!;
    f.leave(g, door);
    expect(f.lives.some((l) => l === g || l === rider)).toBe(false);
    for (let i = 0; i < 8 && a.room !== door.to; i++) w.step(w.time + 0.5, 0);
    const there = w.field(door.to!);
    const now = there.lives.find((l) => l.being === c)!;
    expect(now.steed?.being).toBe(a);
  });
  it('quem leva aguenta o peso', () => { for (const k of KINDS.filter((q) => has(q, 'mount'))) expect(SPECIES[k].mass * 0.42).toBeGreaterThan(SPECIES.penguin.mass); });
});
