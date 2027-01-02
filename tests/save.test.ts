import { describe, expect, it } from 'vitest';
import type { Bond } from '../src/life/being';
import type { Place } from '../src/life/memory';
import { SPECIES } from '../src/life/species';
import { ROOMS, plan } from '../src/world/atlas';
import { World } from '../src/world/ecology';
import { DAY } from '../src/world/sky';

const LATER = new Set(['salt', 'abyss', 'mine', 'fungi', 'hive', 'canopy', 'plains', 'ashwood', 'dunes']);
const alive = (w: World) => [...w.beings.values()].filter((b) => b.died === null);
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1.01);

describe('o mundo guardado', () => {
  const w = new World(3);
  w.skip(DAY * 0.3);
  const text = w.save();

  it('volta com os mesmos laços e as mesmas lembranças', () => {
    const back = World.load(text)!;
    let [bonds, places] = [0, 0];
    for (const b of w.beings.values()) {
      const c = back.beings.get(b.id)!;
      expect([...c.bonds.keys()]).toEqual([...b.bonds.keys()]);
      for (const [id, { like, fear, seen }] of b.bonds) { const o = c.bonds.get(id)!; expect(o.like).toBeCloseTo(like, 2); expect(o.fear).toBeCloseTo(fear, 2); near(o.seen, seen); bonds++; }
      expect(Object.keys(c.places)).toEqual(Object.keys(b.places));
      for (const [id, p] of Object.entries(b.places)) { const o = c.places[id]; expect(o.good).toBeCloseTo(p.good, 2); expect(o.food).toBeCloseTo(p.food, 2); near(o.seen, p.seen); places++; }
    }
    expect(bonds).toBeGreaterThan(500);
    expect(places).toBeGreaterThan(500);
  });
  it('cabe no aparelho com folga, e não perde nada ao guardar de novo', () => {
    // O iPhone aceita uns 2,6 milhões de letras, na conta mais apertada.
    expect(text.length).toBeLessThan(1_200_000);
    expect(JSON.parse(World.load(text)!.save()).beings).toHaveLength(JSON.parse(text).beings.length);
  });
  it('abre mundos de antes, que guardavam cada campo pelo nome', () => {
    const old = JSON.parse(text) as { beings: { id: number; bonds: unknown; places: unknown }[] };
    for (const b of old.beings) { const o = w.beings.get(b.id)!; [b.bonds, b.places] = [[...o.bonds] satisfies [number, Bond][], o.places satisfies Record<string, Place>]; }
    const back = World.load(JSON.stringify(old))!;
    const [b] = alive(w).filter((x) => x.bonds.size > 4);
    expect([...back.beings.get(b.id)!.bonds.keys()]).toEqual([...b.bonds.keys()]);
    expect(Object.keys(back.beings.get(b.id)!.places)).toEqual(Object.keys(b.places));
  });
});

describe('um mundo de antes do mapa crescer', () => {
  // O mesmo mundo, como era quando só havia as primeiras regiões.
  const w = new World(5);
  const old = JSON.parse(w.save()) as { beings: { id: number; kind: keyof typeof SPECIES; room: string; home: string; pack: number }[]; rooms: Record<string, unknown>; hero: number };
  for (const r of ROOMS) if (LATER.has(r.region)) delete old.rooms[r.id];
  const first = ROOMS.filter((r) => !LATER.has(r.region)).map((r) => r.id);
  for (const b of old.beings) if (LATER.has(plan(b.room).region)) b.room = b.home = first[b.pack % first.length];
  const back = World.load(JSON.stringify(old))!;

  it('ganha as terras novas sem perder ninguém, e parte dos bichos vai morar nelas', () => {
    expect(alive(back)).toHaveLength(old.beings.length);
    const moved = alive(back).filter((b) => LATER.has(plan(b.room).region));
    expect(moved.length).toBeGreaterThan(60);
    expect(new Set(moved.map((b) => plan(b.room).region)).size).toBe(LATER.size);
    for (const b of moved) expect(SPECIES[b.kind].homes[plan(b.room).region] || b.kind === 'penguin' || SPECIES[b.kind].brood === null, `${b.kind} em ${b.room}`).toBeTruthy();
  });
  it('não separa família, e não muda de novo na vez seguinte', () => {
    const rooms = new Map<number, Set<string>>();
    for (const b of alive(back)) if (b.pack && LATER.has(plan(b.room).region)) rooms.set(b.pack, (rooms.get(b.pack) ?? new Set()).add(plan(b.room).region));
    for (const [pack, set] of rooms) expect(set.size, `bando ${pack}`).toBe(1);
    const where = (x: World) => alive(x).map((b) => `${b.id}:${b.room}`).sort();
    expect(where(World.load(back.save())!)).toEqual(where(back));
  });
});

describe('um mundo de quando havia bicho demais', () => {
  const w = new World(5);
  const hero = alive(w).find((b) => b.kind === 'penguin' && b.role === 'villager')!;
  w.hero = hero.id;
  // Cada um vira três: o mundo de antes, cheio.
  for (const b of alive(w)) if (!SPECIES[b.kind].brood || b.kind === 'penguin') continue; else for (let i = 0; i < 2; i++) { const id = w.next(); w.beings.set(id, { ...structuredClone(b), id, pack: 0, rank: 'common' }); }
  const friend = alive(w).find((b) => b.kind === 'elo' && b.room !== hero.room)!;
  hero.bonds.set(friend.id, { like: 0.8, fear: 0, warned: 0, seen: 0, over: 0 });
  const old = JSON.parse(w.save());
  delete old.sparse;
  const back = World.load(JSON.stringify(old))!;
  const count = (x: World, k: string) => alive(x).filter((b) => b.kind === k).length;
  it('o excesso vai embora uma vez só, e nenhuma espécie se acaba por isso', () => {
    expect(alive(back).length).toBeLessThan(alive(w).length * 0.6);
    for (const k of new Set(alive(w).map((b) => b.kind))) expect(count(back, k), k).toBeGreaterThanOrEqual(Math.min(3, count(w, k)));
    expect(alive(World.load(back.save())!).length).toBe(alive(back).length);
  });
  it('apex, pinguins, amigos e quem está na sala do jogador ficam', () => {
    for (const b of alive(w)) if (b.kind === 'penguin' || !SPECIES[b.kind].brood || b.id === friend.id || b.room === hero.room) expect(back.beings.has(b.id), b.kind).toBe(true);
  });
});
