import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/life/actor';
import { reserveOf } from '../src/life/hunger';
import { SPECIES, type Kind } from '../src/life/species';
import { leftovers } from '../src/life/blows';
import { Folk, Wick, tend } from '../src/life/folk';
import { World } from '../src/world/ecology';
import { arena, floorOf, hero, put, run, someone, still } from './arena';

describe('para os bichos, o jogador é só mais um animal', () => {
  it('nenhuma cabeça tem como saber quem é o jogador', () => {
    for (const file of ['life/mind', 'life/senses', 'life/society', 'life/memory', 'life/acts', 'life/ground', 'life/hunger', 'world/field', 'world/settlers']) {
      const code = readFileSync(`src/${file}.ts`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      expect(code, file).not.toMatch(/\bhero\b|\bplayer\b|\bjogador\b/i);
    }
  });

  /** O mesmo pinguim parado, ora com o jogador dentro, ora com cabeça própria: o outro tem de fazer o mesmo. */
  const meet = (kind: Kind, asHero: boolean, hungry: boolean) => {
    const stage = arena({ cols: 80 });
    const own = someone('penguin', { id: 900, seed: 4242, role: 'hero' });
    if (asHero) hero(stage, 260).being.id = 900;
    else {
      const f = new Folk(own, stage, 260, floorOf(stage));
      stage.enter(f);
      still(f);
    }
    const it = someone(kind, { id: 901, seed: 777 });
    if (hungry) it.fuel = reserveOf(it) * 0.3;
    const other: Actor = put(stage, it, 400);
    const path: number[] = [];
    let t = 0;
    run(stage, 5, undefined, {}, () => { if (++t % 60 === 0) path.push(Math.round(other.x)); });
    return { path, fled: other.x > 400, near: Math.abs(other.x - 260) };
  };
  it.each(['chifre', 'mandibula', 'bule', 'penguin', 'empilhado'] as Kind[])('%s reage igual ao jogador e a outro pinguim', (kind) => {
    for (const hungry of [false, true]) {
      const [a, b] = [meet(kind, true, hungry), meet(kind, false, hungry)];
      const apart = Math.max(...a.path.map((x, i) => Math.abs(x - b.path[i]!)));
      expect(apart, `${a.path.join()} | ${b.path.join()}`).toBeLessThan(70);
    }
  });
});

describe('guardar o mundo', () => {
  it('volta igual: todo mundo, cada coisa no chão, a hora e o que cada um lembra', () => {
    const w = new World(11);
    w.skip(80);
    const text = w.save();
    const back = World.load(text)!;
    expect(back).toBeTruthy();
    expect(back.time).toBeCloseTo(w.time, 5);
    expect(back.beings.size).toBe(w.beings.size);
    for (const [id, b] of w.beings) {
      const same = back.beings.get(id)!;
      expect([same.kind, same.room, same.died === null]).toEqual([b.kind, b.room, b.died === null]);
      expect(Math.abs(same.life - b.life)).toBeLessThan(0.02);
      expect(Math.abs(same.fuel - b.fuel)).toBeLessThan(0.02);
    }
    const things = (x: World) => [...x.fields.values()].map((f) => f.things.map((t) => t.item.type).sort().join()).join('|');
    expect(things(back)).toBe(things(w));
    // E continua andando.
    back.skip(20);
    expect(back.time).toBeGreaterThan(w.time + 15);
  }, 30000);
  it('um texto estragado não derruba o jogo', () => {
    for (const bad of ['', '{}', 'nada', '{"v":1}']) expect(() => World.load(bad)).not.toThrow();
  });
});

describe('a morte do pinguim', () => {
  it('perde tudo o que levava, e tudo fica no lugar', () => {
    const stage = arena();
    const h = hero(stage, 300, undefined, true);
    stage.enter(h);
    h.being.bag[0] = { type: 'resin' };
    h.being.bag[3] = { type: 'raw', of: 'osso' };
    for (let i = 0; i < 4; i++) h.take({ from: null, hurt: 9, x: h.x, y: h.y, angle: 0, push: 40, how: 'body' });
    run(stage, 2, h);
    expect(h.dead).toBe(true);
    expect(stage.things.map((t) => t.item.type).sort()).toEqual(['raw', 'resin', 'spear']);
    for (const t of stage.things) expect(Math.abs(t.x - 300)).toBeLessThan(120);
    expect(h.being.bag.every((i) => !i) && !h.being.spear).toBe(true);
  });
  it('é um corpo do mundo como os outros: tem a mesma reserva e a mesma espécie', () => {
    const h = hero(arena(), 200);
    expect(reserveOf(h.being)).toBeCloseTo(reserveOf(someone('penguin')), 0);
    expect(SPECIES[h.being.kind]).toBe(SPECIES.penguin);
  });
});

describe('amigos', () => {
  const fond = (like: number) => ({ like, fear: 0, warned: 0, seen: 0, over: 0 });

  it('quem gosta de alguém o segue, e fruta ganha não o prende num canto', () => {
    const stage = arena({ cols: 120 });
    const h = hero(stage, 200);
    const it1 = put(stage, someone('salamandra', { id: 901, seed: 777 }), 330);
    it1.being.bonds.set(h.being.id, fond(0.9));
    it1.being.carry = { type: 'fruit', of: 'gota' };
    it1.mind.gained(stage.time);
    let guarded = 0;
    run(stage, 10, undefined, {}, () => { if (it1.mind.intent.act === 'guard') guarded++; });
    expect(guarded).toBe(0);
    expect(Math.abs(it1.x - h.x)).toBeLessThan(150);
  });

  it('pinguins leais e valentes entram na briga de um amigo atacado; sem ninguém atacado, não', () => {
    const fights = (foe: boolean) => {
      const stage = arena({ cols: 100 });
      const h = hero(stage, 300);
      const mates = [0, 1, 2, 3].map((i) => put(stage, someone('penguin', { id: 910 + i, seed: 50 + i, pack: 77, temper: { brave: 0.9, loyal: 0.95 } }), 340 + i * 24));
      for (const m of mates) { m.being.spear = { shaft: 'espeto', tip: 'espeto' }; m.being.bonds.set(h.being.id, fond(0.6)); }
      const beast = foe ? put(stage, someone('furia', { id: 930, seed: 777 }), 220) : null;
      if (beast) beast.being.fuel = reserveOf(beast.being) * 0.2;
      let n = 0;
      run(stage, 12, undefined, {}, () => { h.being.life = 4; for (const m of mates) if (!m.dead && m.mind.intent.act === 'fight') n++; });
      return n;
    };
    expect(fights(true)).toBeGreaterThan(60);
    expect(fights(false)).toBe(0);
  });
});

describe('lanternas', () => {
  it('a acesa se gasta, apaga, e enche junto do fogo', () => {
    const l = { type: 'lantern' as const, fuel: 0.01, color: 0xffffffff };
    for (let i = 0; i < 600; i++) tend(l, 0.1, 0, 0, []);
    expect(l.fuel).toBe(0);
    let full = 0;
    for (let i = 0; i < 60; i++) if (tend(l, 0.1, 0, 0, [{ x: 20, y: 0 }])) full++;
    expect([l.fuel, full]).toEqual([1, 1]);
  });
  it('há de todos os modelos, e as de um mundo antigo ganham o seu uma vez só', () => {
    const looks = (w: World) => [...[...w.fields.values()].flatMap((f) => f.things.map((t) => t.item)), ...[...w.beings.values()].flatMap((b) => [b.carry, b.belt, ...b.bag])].flatMap((i) => (i?.type === 'lantern' ? [i.look] : []));
    for (const seed of [11, 12, 13]) {
      const w = new World(seed);
      expect(new Set(looks(w)).size).toBe(6);
      const old = World.load(w.save().replace(/,"look":"\w+"/g, ''))!;
      expect(new Set(looks(old)).size).toBe(6);
      expect(looks(World.load(old.save())!)).toEqual(looks(old));
    }
  });
  it('existem no mundo, e um mundo guardado antes delas as ganha uma vez só', () => {
    const count = (w: World) => JSON.stringify([...w.beings.values()].map((b) => [b.bag, b.carry, b.belt])).split('"lantern"').length + [...w.fields.values()].flatMap((f) => f.things).filter((t) => t.item.type === 'lantern').length - 1;
    const w = new World(11);
    const n = count(w);
    expect(n).toBeGreaterThan(5);
    expect(count(World.load(w.save())!)).toBe(n);
    for (const b of w.beings.values()) b.belt = null;
    for (const f of w.fields.values()) f.things = f.things.filter((t) => t.item.type !== 'lantern');
    expect(count(World.load(w.save())!)).toBeGreaterThan(5);
  });
});

describe('a lanterna na coxa', () => {
  const lit = (fuel = 1) => ({ type: 'lantern' as const, fuel, color: 0xffffffff });
  it('acende sozinha no escuro, com a chama crescendo devagar, e apaga no claro', () => {
    const wick = new Wick();
    const l = lit();
    wick.step(0.1, l, 1);
    expect(wick.light(l)).toBeNull();
    const reach: number[] = [];
    for (let i = 0; i < 35; i++) { wick.step(0.1, l, 0.1); reach.push(wick.light(l)!.r); }
    expect(reach.every((r, i) => !i || r >= reach[i - 1]!)).toBe(true);
    expect(reach[0]!).toBeLessThan(reach[34]! * 0.25);
    expect(reach[9]!).toBeLessThan(reach[34]! * 0.7);
    // Na penumbra não fica piscando: continua como estava.
    for (let i = 0; i < 20; i++) wick.step(0.1, l, 0.55);
    expect(wick.level).toBe(1);
    for (let i = 0; i < 20; i++) wick.step(0.1, l, 1);
    expect(wick.light(l)).toBeNull();
    for (let i = 0; i < 20; i++) wick.step(0.1, l, 0.55);
    expect(wick.level).toBe(0);
  });
  it('não gasta apagada, não ocupa a bolsa nem a mão, e cai com quem morre', () => {
    const l = lit(0.5);
    tend(l, 10, 0, 0, [], false);
    expect(l.fuel).toBe(0.5);
    const stage = arena();
    const h = hero(stage, 200);
    run(stage, 0.3, h);
    expect(h.receive(l, h)).toBe(true);
    expect([h.being.belt, h.being.carry, h.being.bag.every((i) => i === null)]).toEqual([l, null, true]);
    h.unhook();
    expect([h.being.belt, h.being.carry]).toEqual([null, l]);
    h.unhook();
    expect([h.being.belt, h.being.carry]).toEqual([l, null]);
    expect(leftovers(h.being, Math.random)).toContain(l);
    expect(h.being.belt).toBeNull();
  });
});

describe('o mapa é uma coisa do mundo', () => {
  const tap = (stage: ReturnType<typeof arena>, h: ReturnType<typeof hero>) => {
    run(stage, 0.05, h, { attackPressed: true, attackHeld: true });
    run(stage, 0.05, h, { attackReleased: true });
  };
  it('só se abre na mão, pelo botão de ação, e fecha ao andar', () => {
    const stage = arena();
    const h = hero(stage, 200);
    run(stage, 0.3, h);
    h.being.bag[0] = { type: 'map' };
    tap(stage, h);
    expect(h.reading, 'na bolsa não serve').toBe(false);
    h.being.bag[0] = null;
    h.being.carry = { type: 'map' };
    run(stage, 0.1, h);
    expect(h.next.verb).toBe('map');
    tap(stage, h);
    expect(h.reading).toBe(true);
    run(stage, 0.05, h, { axis: 1 });
    expect(h.reading).toBe(false);
  });
  it('existe no mundo, e um mundo guardado antes dele o ganha uma vez só', () => {
    const count = (w: World) => w.save().split('"type":"map"').length - 1;
    const w = new World(3);
    const n = count(w);
    expect(n).toBeGreaterThan(1);
    expect(count(World.load(w.save())!)).toBe(n);
    for (const b of w.beings.values()) b.bag = b.bag.map((i) => (i?.type === 'map' ? null : i));
    for (const f of w.fields.values()) f.things = f.things.filter((t) => t.item.type !== 'map');
    expect(count(World.load(w.save())!)).toBeGreaterThan(1);
  });
});

describe('o cheiro de um par', () => {
  it('leva até a sala de quem é da mesma espécie e está pronto', () => {
    const w = new World(5);
    const own = [...w.beings.values()].filter((b) => b.kind === 'capote' && b.grown >= 1);
    for (const b of own) b.urge = 0;
    const me = own[0]!;
    expect(w.scent(me, me.room)).toBeNull();
    const other = own.find((b) => b.room !== me.room)!;
    other.urge = 1.1;
    expect(w.scent(me, me.room)).toBe(other.room);
  });
});

describe('quem está morrendo se vê pelo corpo', () => {
  const sick = (kind: Kind, share: number) => { const b = someone(kind); b.life *= share; return b; };

  it('quanto menos vida, mais curvado, e inteiro não mostra nada', () => {
    const stage = arena();
    const [whole, hurt, dying] = [1, 0.4, 0.12].map((share, i) => put(stage, sick('capote', share), 120 + i * 200));
    for (const a of [whole!, hurt!, dying!]) still(a);
    run(stage, 0.2);
    expect(whole!.stoop).toBe(0);
    expect(hurt!.stoop).toBeGreaterThan(0.2);
    expect(dying!.stoop).toBeGreaterThan(hurt!.stoop + 0.2);
  });

  it('os outros percebem a fraqueza só de olhar, seja de bicho ou de quem joga', () => {
    const seen = (who: 'bicho' | 'pinguim', share: number) => {
      const stage = arena();
      const eye = put(stage, someone('penguin'), 200);
      const target = who === 'bicho' ? put(stage, sick('capote', share), 270) : hero(stage, 270);
      if (who === 'pinguim') target.being.life *= share;
      else still(target);
      eye.body.facing = 1;
      let most = 0;
      run(stage, 3, undefined, {}, () => { most = Math.max(most, eye.mind.tracks.get(target.badge.id)?.frail ?? 0); });
      return most;
    };
    for (const who of ['bicho', 'pinguim'] as const) expect(seen(who, 0.12)).toBeGreaterThan(seen(who, 1) + 0.15);
  });

  it('ferido de morte, anda menos no mesmo tempo', () => {
    const far = (share: number) => {
      const stage = arena();
      const a = put(stage, sick('capote', share), 60);
      const m = still(a);
      m.intent.act = 'roam';
      m.intent.to = { x: 660, y: floorOf(stage) };
      m.intent.haste = 0.6;
      run(stage, 5);
      return a.x;
    };
    expect(far(0.12)).toBeLessThan(far(1) - 15);
  });
});

describe('o botão secundário', () => {
  const tap = (stage: ReturnType<typeof arena>, h: ReturnType<typeof hero>, held: number) => {
    run(stage, held, h, { parryPressed: true, parryHeld: true });
    run(stage, 0.1, h);
  };
  it('um toque guarda a lança e a traz de volta; segurar a larga no chão', () => {
    const stage = arena();
    const h = hero(stage, 300, floorOf(stage), true);
    tap(stage, h, 0.1);
    expect([h.combat.stowed, h.combat.parrying]).toEqual([true, false]);
    tap(stage, h, 0.1);
    expect(h.combat.armed).toBe(true);
    tap(stage, h, 0.6);
    expect([h.combat.owned, h.being.spear, stage.things.filter((t) => t.item.type === 'spear').length]).toEqual([false, null, 1]);
  });
  it('segurar com um item na mão larga só o item', () => {
    const stage = arena();
    const h = hero(stage, 300, floorOf(stage), true);
    h.being.carry = { type: 'map' };
    h.rearm();
    tap(stage, h, 0.6);
    expect([h.being.carry, h.being.spear !== null, stage.things.length]).toEqual([null, true, 1]);
  });
});

describe('a voz tem intervalo', () => {
  it('apertar sem parar não solta um "nutt" por toque', () => {
    const stage = arena();
    const h = hero(stage, 300);
    run(stage, 0.5, h);
    let heard = 0;
    const call = stage.call.bind(stage);
    stage.call = (c) => { if (c.from === h) heard++; call(c); };
    for (let i = 0; i < 20; i++) {
      run(stage, 0.05, h, { attackPressed: true, attackHeld: true });
      run(stage, 0.05, h, { attackReleased: true });
    }
    expect(heard).toBeGreaterThan(2);
    expect(heard).toBeLessThan(6);
  });
});
