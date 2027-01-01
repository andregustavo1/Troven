import { describe, expect, it } from 'vitest';
import { Actor } from '../src/life/actor';
import { feel } from '../src/life/being';
import { Folk } from '../src/life/folk';
import { SPECIES, type Kind } from '../src/life/species';
import { reserveOf } from '../src/life/hunger';
import { MUTE, Stage } from '../src/life/stage';
import { LEDGE, ROCK } from '../src/terrain';
import { ROOMS } from '../src/world/atlas';
import { build } from '../src/world/build';
import { dice } from '../src/world/random';
import { exitsOf } from '../src/world/spots';
import { arena, corners, hero, put, run, someone, still } from './arena';

describe('o mundo tem fim', () => {
  it('no lado sem passagem há um paredão inteiro, sem vão', () => {
    const open: string[] = [];
    for (const { id } of ROOMS) {
      const { land, doors } = build(id);
      for (const side of ['left', 'right'] as const) {
        if (doors.some((d) => d.side === side)) continue;
        const c = side === 'left' ? 0 : land.cols - 1;
        for (let r = 0; r < land.rows; r++) if (land.at(c, r) !== ROCK) { open.push(`${id} ${side} ${r}`); break; }
      }
      for (let c = 0; c < land.cols; c++) for (let r = 1; r < land.rows; r++) if (land.at(c, r) === LEDGE && land.at(c, r - 1) === LEDGE) open.push(`${id} plataformas coladas em ${c},${r}`);
    }
    expect(open).toEqual([]);
  }, 60000);
});

describe('ninguém fica preso a caminho da saída', () => {
  /** De cada entrada a cada saída que o mundo diz que serve para este corpo: quem não chegou. */
  const stuck = (kind: Kind, room: string) => {
    const st = new Stage(build(room), 200, 7, MUTE);
    st.random = dice(5);
    st.fruits = [];
    const exits = st.haunts.filter((h) => h.to && exitsOf(SPECIES[kind].legs, room).includes(h.to));
    const lost: string[] = [];
    let tried = 0;
    for (const a of exits) for (const b of exits) {
      if (a === b) continue;
      tried++;
      st.lives.length = 0;
      const x = a.x + (a.x < 20 ? 12 : a.x > st.land.width - 20 ? -12 : 0);
      const y = a.y > st.land.height - 20 ? a.y - 10 : a.y;
      // Há quedas sem volta: dali, esta saída não serve, e ele escolhe outra.
      if (!st.nav.path({ x, y }, b, SPECIES[kind].legs, 20000)?.whole) continue;
      const who = someone(kind, { room });
      const g = kind === 'penguin' ? new Folk(who, st, x, y) : new Actor(who, st, x, y);
      st.enter(g);
      still(g);
      let out = false;
      st.leave = () => { out = true; };
      Object.assign(g.mind.intent, { act: 'travel', to: { x: b.x, y: b.y }, exit: b, haste: 0.5 });
      for (let i = 0; i < 60 * 120 && !out && g.y < st.land.height; i++) { (st as unknown as { searches: number }).searches = 3; g.step(1 / 120); st.ticks++; st.time += 1 / 120; }
      if (!out && g.y < st.land.height) lost.push(`${kind} ${room}: ${a.to} → ${b.to}`);
    }
    expect(tried).toBeGreaterThan(1);
    return lost;
  };
  for (const room of ['ab5', 're4', 'ct3', 'pa4']) it(`pinguim, debaixo d'água: ${room}`, () => expect(stuck('penguin', room)).toEqual([]), 60000);
  it('pinguim em vãos estreitos e tetos baixos', () => expect([...stuck('penguin', 'vi1'), ...stuck('penguin', 'pa3'), ...stuck('penguin', 'cr3')]).toEqual([]), 60000);
  it('lobo e urso', () => expect([...stuck('lobo', 'pl3'), ...stuck('urso', 'va2')]).toEqual([]), 60000);
  it('quem não acha a saída desiste dela por um bom tempo', () => {
    const st = arena({ cols: 120 });
    corners(st);
    const a = put(st, someone('lobo'), 400);
    a.being.errand = { to: 'longe', at: 0 };
    const mind = a.mind as unknown as { trudge(dt: number, far: number, now: number): void; shunned(to: string, now: number): boolean };
    for (let i = 0; i < 200; i++) mind.trudge(1, 300, st.time);
    expect(a.being.errand).toBeNull();
    expect(mind.shunned('longe', st.time + 100)).toBe(true);
  });
});

describe('em combate', () => {
  it('depois de acertar, não dá as costas a quem continua ali', () => {
    let [calm, all] = [0, 0];
    for (let k = 0; k < 12; k++) {
      const st = arena({ cols: 110 });
      st.time = 400 + k * 3;
      corners(st);
      const h = hero(st, 300, undefined, true);
      h.being.life = 1e6;
      const a = put(st, someone('furia', { seed: 90 + k * 7, plain: false }), 420);
      a.being.fuel = reserveOf(a.being) * (k % 3 ? 0.75 : 0.35);
      let at = -1;
      const old = a.mind.struckOut.bind(a.mind);
      a.mind.struckOut = (landed, now) => { old(landed, now); if (landed && at < 0) at = now; };
      run(st, 30, h, {}, () => {
        h.being.life = 1e6;
        if (at < 0 || st.time - at > 5) return;
        all++;
        if (['roam', 'idle', 'habit', 'preen', 'play', 'wash', 'sleep'].includes(a.mind.intent.act)) calm++;
      });
    }
    expect(all).toBeGreaterThan(600);
    expect(calm / all).toBeLessThan(0.12);
  }, 60000);
  it('não atira nem investe com um dos seus na frente, mas ataca se o caminho está livre', () => {
    const shoots = (between: boolean) => {
      const st = arena({ cols: 110 });
      const [a, b] = [put(st, someone('penguin', { pack: 7 }), 300), put(st, someone('penguin', { pack: 7 }), between ? 350 : 200)];
      const foe = put(st, someone('lobo'), 420);
      for (const q of [a, b, foe]) still(q);
      const inner = a as unknown as { crowds(x: unknown, o: unknown): boolean };
      a.mind.struck(foe, 0.2, st.time);
      Object.assign(a.mind.intent, { act: 'fight', who: a.mind.tracks.get(foe.being.id) });
      return inner.crowds({ by: 'shot', kind: 'spit', r: 3 }, foe);
    };
    expect(shoots(true)).toBe(true);
    expect(shoots(false)).toBe(false);
  });
  it('dois pinguins de bandos diferentes, contra o mesmo inimigo, se poupam', () => {
    const st = arena({ cols: 110 });
    const [a, b, foe] = [put(st, someone('penguin', { pack: 7 }), 300), put(st, someone('penguin', { pack: 9 }), 340), put(st, someone('lobo'), 420)];
    feel(a.being, b.being.id, { like: 0 });
    still(b);
    still(foe);
    run(st, 1.5);
    a.mind.struck(foe, 0.3, st.time);
    run(st, 0.4);
    expect(a.mind.spares(b)).toBe(true);
    expect(a.mind.spares(foe)).toBe(false);
  });
});

describe('a lança vai para as costas e fica', () => {
  it('o que se pega na mão vai para a bolsa, e a lança não volta sozinha', () => {
    const st = arena();
    const h = hero(st, 300, undefined, true);
    const tap = () => { run(st, 0.1, h, { parryPressed: true, parryHeld: true }); run(st, 0.1, h); };
    h.being.carry = { type: 'raw', of: 'madeira' };
    h.rearm();
    expect(h.combat.stowed).toBe(true);
    h.being.slung = true;
    tap();
    expect([h.being.carry, h.combat.stowed]).toEqual([null, true]);
    run(st, 2, h);
    h.rearm();
    expect(h.combat.stowed).toBe(true);
    tap();
    expect(h.combat.stowed).toBe(false);
  });
});
