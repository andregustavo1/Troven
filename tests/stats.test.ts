import { describe, expect, it } from 'vitest';
import { FACE, checkFaces, faceOf } from '../src/faces';
import { KINDS, isApex } from '../src/life/species';
import { blank, buried, lines, meet, ORDER, packed, unpacked, won } from '../src/stats';
import { World } from '../src/world/ecology';
import { someone } from './arena';

describe('ícones das criaturas', () => {
  it('todas têm o seu, inteiro, com todas as cores e dentro do quadro', () => {
    const all = checkFaces();
    expect(new Set(all.map((f) => f.kind))).toEqual(new Set(KINDS));
    for (const f of all) { expect(f.lost, f.kind).toEqual([]); expect(f.w, f.kind).toBeLessThanOrEqual(FACE.w); expect(f.h, f.kind).toBeLessThanOrEqual(FACE.h); expect(faceOf(f.kind).some((c) => c !== 0), f.kind).toBe(true); }
  });
  it('ninguém é igual a ninguém', () => expect(new Set(KINDS.map((k) => faceOf(k).join())).size).toBe(KINDS.length));
});

describe('a conta da vida de quem joga', () => {
  it('cada criatura só conta uma vez como vista, e as mortes ficam com quem as causou', () => {
    const s = blank();
    const [a, b] = [someone('lobo', { seed: 3 }), someone('lobo', { seed: 4 })];
    meet(s, a); meet(s, a); meet(s, b);
    expect(s.seen.lobo).toBe(2);
    buried(s, 99, a, { id: 99, kind: 'penguin' });
    buried(s, 99, b, { id: 5, kind: 'urso' });
    expect(s.slain.lobo).toBe(1);
    const me = { ...someone('penguin'), id: 99 };
    buried(s, 99, me, { id: 5, kind: 'urso' });
    buried(s, 99, me, null);
    expect(s).toMatchObject({ fell: { urso: 1 }, lost: 1 });
    won(s, 'skraev'); won(s, 'skraev');
    expect(s.souls).toEqual(['skraev']);
  });
  it('a ordem tem todas, com os apex no fim, e toda linha é desenho e número', () => {
    expect(ORDER).toHaveLength(KINDS.length);
    expect(ORDER.slice(ORDER.findIndex(isApex)).every(isApex)).toBe(true);
    for (const l of lines(blank(), 3, new Set(['vi1']), 2)) { expect(l.icon).toBeTruthy(); expect(Number.isFinite(l.value)).toBe(true); }
  });
  it('volta inteira do que foi guardado, e mundo antigo começa do zero', () => {
    const w = new World(11);
    const other = [...w.beings.values()].find((b) => b.kind === 'lobo')!;
    meet(w.stats, other); w.stats.jumps = 7; w.stats.slain.bule = 2;
    const back = World.load(w.save())!;
    expect(back.stats).toMatchObject({ jumps: 7, slain: { bule: 2 }, seen: { lobo: 1 } });
    expect(back.stats.met.has(other.id)).toBe(true);
    const old = JSON.parse(w.save()); delete old.stats;
    expect(World.load(JSON.stringify(old))!.stats).toEqual(blank());
    expect(unpacked(undefined)).toEqual(blank());
    expect(packed(blank(), w.beings)).toBeTruthy();
  });
  it('num mundo guardado antes deles, lobos, ursos, o rei e o Skraev chegam uma vez só', () => {
    const late = ['lobo', 'urso', 'ursorei', 'skraev'];
    const data = JSON.parse(new World(11).save());
    delete data.kinds;
    data.beings = data.beings.filter((b: { kind: string }) => !late.includes(b.kind));
    const count = (w: World) => late.map((k) => [...w.beings.values()].filter((b) => b.kind === k).length);
    const w = World.load(JSON.stringify(data))!;
    const first = count(w);
    for (const n of first) expect(n).toBeGreaterThan(0);
    expect(first.slice(2)).toEqual([1, 1]);
    const again = JSON.parse(w.save());
    again.beings = again.beings.filter((b: { kind: string }) => b.kind !== 'lobo');
    expect(count(World.load(JSON.stringify(again))!)).toEqual([0, ...first.slice(1)]);
  });
});
