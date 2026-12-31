import { describe, expect, test } from 'vitest';
import { Forge } from '../src/forge';
import { coldForge, type Item } from '../src/items';
import { KINDS, SPECIES, isApex } from '../src/life/species';
import { MATERIALS } from '../src/materials';
import { SOULS } from '../src/souls';
import { ROOMS } from '../src/world/atlas';
import { World } from '../src/world/ecology';
import { isPiece, mined } from '../src/world/lodes';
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
  test('cabo num pedestal, ponta no outro, e as batidas fazem a lança', () => {
    const { state, h, give, go, press, forge } = altar();
    expect(forge.offers(h)).toBe(false);
    give({ type: 'shaft', of: 'bambu' }); go(-38); press();
    expect(state.shaft).toBe('bambu');
    give({ type: 'shaft', of: 'osso' }); go(38);
    expect(forge.offers(h)).toBe(false);
    give({ type: 'tip', of: 'gelo' }); press();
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
    give({ type: 'shaft', of: 'ferro' }); go(-38); press(); press();
    expect(h.being.carry).toEqual({ type: 'shaft', of: 'ferro' });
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
    expect(state.soul).toBe('fenix');
    give({ type: 'resin' }); press();
    expect(state).toMatchObject({ soul: 'fenix', done: true });
    expect(h.being.carry).toEqual({ type: 'resin' });
    give({ type: 'amber' }); press();
    expect(h.being.carry).toEqual({ type: 'soul', of: 'fenix' });
    expect(state).toMatchObject({ shaft: 'ouro', tip: 'pedra', soul: null, done: true });
    give({ type: 'resin' }); press();
    expect(state).toMatchObject({ shaft: 'ouro', tip: 'pedra', done: false });
  });
  test('a alma só entra numa lança pronta, e fica com ela', () => {
    const { state, h, give, go, press, forge } = altar();
    give({ type: 'soul', of: 'coral' });
    expect(forge.offers(h)).toBe(false);
    Object.assign(state, { shaft: 'madeira', tip: 'madeira', done: true });
    go(0); press();
    expect(state.soul).toBe('coral');
    press();
    expect(h.being.spear).toEqual({ shaft: 'madeira', tip: 'madeira', soul: 'coral' });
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
  test('perto de onde o jogador nasce há cabo e ponta, e o mundo inteiro tem peças espalhadas', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const w = new World(seed);
      const pieces = (rooms: string[]) => rooms.flatMap((id) => w.field(id).things.filter(isPiece));
      const near = pieces(ROOMS.filter((r) => r.region === 'coast' || r.region === 'village').map((r) => r.id));
      expect(near.filter((t) => t.item.type === 'shaft').length, `semente ${seed}`).toBeGreaterThan(0);
      expect(near.filter((t) => t.item.type === 'tip').length, `semente ${seed}`).toBeGreaterThan(0);
      expect(pieces(ROOMS.map((r) => r.id)).length).toBeGreaterThan(80);
    }
  });
  test('todo predador apex tem o rosto da sua alma', () => {
    for (const k of KINDS) if (isApex(k)) { expect(SOULS[k], k).toBeDefined(); for (const row of SOULS[k]!.face) expect(row).toHaveLength(9); }
  });
});
