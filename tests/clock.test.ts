import { describe, expect, it } from 'vitest';
import { alert, leaning, prowl } from '../src/life/clock';
import { isApex, KINDS, SPECIES, type Hours } from '../src/life/species';
import { World } from '../src/world/ecology';
import { DAY } from '../src/world/sky';
import { someone } from './arena';

/** Um mundo novo que começa a esta hora. */
function at(hour: number) {
  const w = new World(3);
  const late = hour * DAY - w.time;
  w.time += late;
  for (const f of w.fields.values()) { f.time += late; f.last += late; f.next += late; }
  return w;
}
const of = (h: Hours) => KINDS.filter((k) => SPECIES[k].hours === h);

describe('a hora de cada um', () => {
  it('a maioria é híbrida, e há as do dia, as da noite e as do entardecer', () => {
    expect(of('any').length).toBeGreaterThan(KINDS.length * 0.6);
    for (const h of ['day', 'night', 'dusk'] as const) expect(of(h).filter((k) => !isApex(k)).length).toBeGreaterThanOrEqual(3);
  });

  it('entre os híbridos, cada indivíduo pende para um lado, sempre o mesmo', () => {
    const all = Array.from({ length: 40 }, (_, i) => someone('raio', { seed: 500 + i * 31 }));
    expect(all.some((b) => leaning(b) > 0.5)).toBe(true);
    expect(all.some((b) => leaning(b) < -0.5)).toBe(true);
    const [lark, bat] = [all.find((b) => leaning(b) > 0.5)!, all.find((b) => leaning(b) < -0.5)!];
    expect(alert(lark, 'day', 0.5)).toBeGreaterThan(alert(lark, 'night', 0.5));
    expect(alert(bat, 'night', 0.5)).toBeGreaterThan(alert(bat, 'day', 0.5));
  });

  it('fora da sua hora só caça quem está com fome de verdade', () => {
    const [day, night] = [someone('navalha'), someone('sombra')];
    const at = (phase: 'day' | 'night') => ({ phase }) as Parameters<typeof prowl>[1];
    expect(prowl(day, at('day'), 0.2)).toBeGreaterThan(prowl(day, at('night'), 0.2) * 1.8);
    expect(prowl(night, at('night'), 0.2)).toBeGreaterThan(prowl(night, at('day'), 0.2) * 1.8);
    expect(prowl(night, at('day'), 1)).toBeGreaterThan(0.95);
  });

  it('no mundo: os da noite dormem de dia, os do dia dormem de noite, e os híbridos cochilam nas duas', () => {
    const seen: Record<string, [number, number]> = {};
    // Um mundo no meio do dia e outro no meio da noite: as horas entre os dois não entram na conta.
    for (const hour of [0.4, 0.84]) for (let i = 0, w = at(hour); i < 15; i++) {
      w.skip(DAY / 130);
      // Um instante para cada um achar o que fazer.
      if (i > 1) for (const f of w.fields.values()) for (const l of f.lives) {
        if (l.dead || l.being.sated || (f.sky.phase !== 'day' && f.sky.phase !== 'night')) continue;
        const r = (seen[`${SPECIES[l.being.kind].hours} ${f.sky.phase}`] ??= [0, 0]);
        r[0]++;
        if (l.mind!.intent.act === 'sleep') r[1]++;
      }
    }
    const naps = (k: string) => seen[k]![1] / seen[k]![0];
    expect(naps('night day')).toBeGreaterThan(0.35);
    expect(naps('night night')).toBeLessThan(0.15);
    expect(naps('day night')).toBeGreaterThan(0.35);
    expect(naps('day day')).toBeLessThan(0.15);
    expect(Math.abs(naps('any day') - naps('any night'))).toBeLessThan(0.15);
  }, 90000);
});
