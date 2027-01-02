import { describe, expect, test } from 'vitest';
import { Forge } from '../src/forge';
import { coldForge, type Item } from '../src/items';
import { KINDS, SPECIES, isApex } from '../src/life/species';
import { MATERIALS } from '../src/materials';
import { SOULS } from '../src/souls';
import { ROOMS } from '../src/world/atlas';
import { World } from '../src/world/ecology';
import { RAWS } from '../src/paint/raw';
import { Combat } from '../src/combat';
import { mined, relic, relicRooms, RELICS_AT_FIRST } from '../src/world/lodes';
import { dice } from '../src/world/random';
import { arena, floorOf, hero } from './arena';

/** Um altar no meio de uma sala vazia, e quem vai usá-lo. */
function altar() {
  const stage = arena({ cols: 90, rows: 26 });
  const state = coldForge();
  const x = 300;
  const forge = new Forge(state, stage, { x, y: floorOf(stage) });
  const h = hero(stage, x);
  h.bench = forge;
  const give = (item: Item | null) => { h.being.carry = item; if (h.combat.owned) h.combat.stowed = true; };
  const go = (dx: number) => { h.player.x = x + dx; };
  const press = (times = 1) => { for (let i = 0; i < times; i++) { if (h.bench!.offers(h)) h.bench!.use(h); for (let k = 0; k < 60; k++) forge.step(1 / 120, h); } };
  return { state, h, give, go, press, forge };
}

describe('a forja', () => {
  test('o material da esquerda vira cabo, o da direita, ponta, e as batidas fazem a lança', () => {
    const { state, h, give, go, press, forge } = altar();
    expect(forge.offers(h)).toBe(false);
    give({ type: 'raw', of: 'bambu' }); go(-38); press();
    expect(state).toMatchObject({ shaft: 'bambu', tip: null });
    give({ type: 'raw', of: 'gelo' });
    expect(forge.offers(h), 'um material só em cada pedestal').toBe(false);
    go(38); press();
    expect(state).toMatchObject({ shaft: 'bambu', tip: 'gelo', done: false });
    expect(h.being.carry).toBeNull();
    go(0); press(2);
    expect(state.done).toBe(false);
    press();
    expect(state.done).toBe(true);
    press();
    expect(h.being.spear).toEqual({ shaft: 'bambu', tip: 'gelo' });
    expect(h.combat.armed).toBe(true);
    expect(state).toEqual(coldForge());
  });
  test('a peça volta para a mão enquanto a lança não está pronta', () => {
    const { state, h, give, go, press } = altar();
    give({ type: 'raw', of: 'ferro' }); go(-38); press(); press();
    expect(h.being.carry).toEqual({ type: 'raw', of: 'ferro' });
    expect(state.shaft).toBeNull();
  });
  test('a resina desfaz a lança e devolve as duas peças; não solta alma nenhuma', () => {
    const { state, h, give, press } = altar();
    h.being.spear = { shaft: 'ouro', tip: 'pedra' };
    h.rearm();
    h.combat.stowed = true;
    press();
    expect(state).toMatchObject({ shaft: 'ouro', tip: 'pedra', done: true });
    expect(h.being.spear).toBeNull();
    give({ type: 'soul', of: 'fenix' }); press();
    expect(state.soul).toBeNull();
    expect(h.being.carry).toEqual({ type: 'soul', of: 'fenix' });
    give({ type: 'amber' }); press();
    expect(state.done).toBe(true);
    expect(h.being.carry).toEqual({ type: 'amber' });
    give({ type: 'resin' }); press();
    expect(state).toMatchObject({ shaft: 'ouro', tip: 'pedra', done: false });
  });
  test('só as lendárias se juntam, inclusive de origens diferentes, e o âmbar devolve as duas', () => {
    const { state, h, give, go, press, forge } = altar();
    give({ type: 'raw', of: 'shaft:fenix' });
    go(38); expect(forge.offers(h)).toBe(false);
    go(-38); press();
    go(38);
    give({ type: 'raw', of: 'ferro' });
    expect(forge.offers(h)).toBe(false);
    give({ type: 'raw', of: 'tip:alfa' }); press();
    go(0); press(3);
    expect(state.done).toBe(true);
    give({ type: 'resin' }); press();
    expect(h.being.carry).toEqual({ type: 'resin' });
    give({ type: 'soul', of: 'coral' }); expect(forge.offers(h)).toBe(false);
    give({ type: 'amber' }); press();
    expect(state).toEqual({ shaft: 'shaft:fenix', tip: 'tip:alfa', soul: null, done: false, blows: 0 });
    expect(h.being.carry).toBeNull();
    go(38); press();
    expect(h.being.carry).toEqual({ type: 'raw', of: 'tip:alfa' });
    give(null); go(-38); press();
    expect(h.being.carry).toEqual({ type: 'raw', of: 'shaft:fenix' });
    expect(state).toEqual(coldForge());
  });
});

describe('os materiais', () => {
  const forged = MATERIALS.filter((m) => m.key !== 'espeto' && m.key !== 'rei');
  test('os 17 existem no mundo ou no corpo de alguém, e a resina também', () => {
    expect(forged).toHaveLength(17);
    const all = new Set([...mined(), ...KINDS.flatMap((k) => [...SPECIES[k].gives])]);
    for (const m of forged) expect(all, m.key).toContain(m.key);
    for (const r of ['resin', 'amber']) expect(all).toContain(r);
  });
  test('cada um tem o seu desenho, com todas as cores', () => {
    for (const { key } of MATERIALS) {
      const { rows, colors } = RAWS[key]!;
      for (const row of rows) { expect(row, key).toHaveLength(rows[0]!.length); for (const c of row) if (c !== '.') expect(colors[c], `${key} ${c}`).toBeDefined(); }
    }
  });
  test('perto de onde o jogador nasce dá para juntar os dois de uma lança, e cada um só nasce no lugar dele', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const w = new World(seed);
      const pieces = (rooms: string[]) => rooms.flatMap((id) => w.field(id).things.filter((t) => t.item.type === 'raw'));
      expect(pieces(ROOMS.filter((r) => r.region === 'coast' || r.region === 'village').map((r) => r.id)).length, `semente ${seed}`).toBeGreaterThan(3);
      expect(pieces(ROOMS.map((r) => r.id)).length).toBeGreaterThan(75);
      const where = (of: string) => new Set(ROOMS.filter((r) => w.field(r.id).things.some((t) => t.item.type === 'raw' && t.item.of === of)).map((r) => r.region));
      const lives = (of: string, regions: string[]) => { const found = [...where(of)]; expect(found, of).toContain(regions[0]); for (const r of found) expect(regions, `${of} em ${r}`).toContain(r); };
      lives('coral', ['reef', 'abyss']);
      lives('obsidiana', ['volcano', 'abyss', 'ashwood']);
      for (const of of ['chifre', 'espinha']) expect(where(of).size, of).toBe(0);
    }
  });
  test('lanças esquecidas são poucas e só estão nos lugares delas', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const w = new World(seed);
      const found = ROOMS.filter((r) => w.field(r.id).things.some((t) => t.item.type === 'spear')).map((r) => r.id);
      expect(found).toHaveLength(RELICS_AT_FIRST);
      for (const id of found) expect(relicRooms()).toContain(id);
    }
    // Todos os lugares aceitam a sua, e quase nunca ela aparece sozinha.
    const random = dice(4);
    for (const id of relicRooms()) expect(relic(id, [], random, 1)?.item.type, id).toBe('spear');
    let n = 0;
    for (let i = 0; i < 2000; i++) if (relic('ru3', [], random)) n++;
    expect(n).toBeLessThan(40);
  });
  test('um mundo guardado com cabos e pontas vira material, e ganha as lanças esquecidas uma vez só', () => {
    const w = new World(3);
    const spears = (q: World) => ROOMS.reduce((s, r) => s + q.field(r.id).things.filter((t) => t.item.type === 'spear').length, 0);
    const old = JSON.parse(w.save());
    delete old.relics;
    for (const r of Object.values(old.rooms) as { things: { item: { type: string } }[] }[]) r.things = r.things.filter((t) => t.item.type !== 'spear');
    let k = 0;
    for (const r of Object.values(old.rooms) as { things: { item: { type: string } }[] }[]) for (const t of r.things) if (t.item.type === 'raw') t.item.type = k++ % 2 ? 'shaft' : 'tip';
    old.beings[0].bag[0] = { type: 'tip', of: 'osso' };
    const back = World.load(JSON.stringify(old))!;
    expect(back.save()).not.toMatch(/"type":"(shaft|tip)"/);
    expect(back.beings.get(old.beings[0].id)!.bag[0]).toEqual({ type: 'raw', of: 'osso' });
    expect(spears(back)).toBe(RELICS_AT_FIRST);
    expect(spears(World.load(back.save())!)).toBe(RELICS_AT_FIRST);
  });
  test('a espera entre espetos é 0,7 s na densidade 1 e acompanha o peso', () => {
    for (const m of MATERIALS) {
      const c = new Combat();
      c.arm(m.density);
      (c as unknown as { stabAge: number }).stabAge = 0.7 * m.density - 0.01;
      expect(c.stabReady, m.key).toBe(false);
      (c as unknown as { stabAge: number }).stabAge = 0.7 * m.density + 0.01;
      expect(c.stabReady, m.key).toBe(true);
    }
  });
  test('todo predador apex tem o rosto da sua alma', () => {
    for (const k of KINDS) if (isApex(k)) { expect(SOULS[k], k).toBeDefined(); for (const row of SOULS[k]!.face) expect(row).toHaveLength(9); }
  });
});
