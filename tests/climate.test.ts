import { describe, expect, test } from 'vitest';
import { comfort, growth, spring, strain } from '../src/life/climate';
import { burn } from '../src/life/hunger';
import { KINDS, SPECIES } from '../src/life/species';
import { Nav } from '../src/nav';
import { ROOMS } from '../src/world/atlas';
import { build } from '../src/world/build';
import { CLIMES, YEAR, eclipseAt, levelAt, quakeNear, seasonAt, skyAt, tremorAt, type Season, type Weather } from '../src/world/sky';
import { arena, hero, put, someone } from './arena';

const SEEDS = [3, 11, 29];
const regions = Object.keys(CLIMES) as (keyof typeof CLIMES)[];

describe('o tempo', () => {
  test('é sempre o mesmo para o mesmo mundo e o mesmo instante', () => {
    for (const r of regions) expect(skyAt(r, 5.37, 9)).toEqual(skyAt(r, 5.37, 9));
  });
  test('o dia de verão é mais longo que o de inverno, e as quatro estações passam', () => {
    const long = (from: number) => { let n = 0; for (let i = 0; i < 96; i++) if (skyAt('forest', from + i / 96, 1).phase === 'day') n++; return n; };
    const seen = new Set<Season>();
    let [best, worst, hot, cold] = [0, 0, -9, 9];
    for (let d = 0; d < YEAR; d++) { seen.add(seasonAt(d + 0.5)); const { summer } = skyAt('forest', d + 0.5, 1); if (summer > hot) [hot, best] = [summer, d]; if (summer < cold) [cold, worst] = [summer, d]; }
    expect(seen.size).toBe(4);
    expect(long(best)).toBeGreaterThan(long(worst));
  });
  test('todo acontecimento natural pode vir: chuva, tempestade, nevasca, neblina, cheia, seca, tremor e eclipse', () => {
    const seen = new Set<Weather>();
    let [flood, drought, quake, eclipse] = [0, 0, 0, 0];
    for (const seed of SEEDS) for (let t = 0; t < YEAR * 2; t += 0.04) {
      for (const r of regions) { seen.add(skyAt(r, t, seed).weather); const l = levelAt(r, t, seed); if (l > 1.5) flood++; if (l < -1) drought++; }
      const q = quakeNear(t, seed, 0.02);
      if (q && q.t > 0) { quake++; expect(tremorAt(q.at, q.t + 4 / 780, seed)).toBeGreaterThan(0.1); }
      if (eclipseAt(t, seed) > 0.8) eclipse++;
    }
    for (const w of ['clear', 'cloud', 'rain', 'storm', 'snow', 'blizzard', 'fog', 'ash', 'sand'] as Weather[]) expect(seen, w).toContain(w);
    for (const n of [flood, drought, quake, eclipse]) expect(n).toBeGreaterThan(0);
  });
  test('o mato volta mais depressa na chuva e no verão, e os filhotes nascem mais no degelo do que no inverno', () => {
    const base = skyAt('forest', 3.5, 1);
    expect(growth({ ...base, damp: 0.9, summer: 1 })).toBeGreaterThan(growth({ ...base, damp: 0.1, summer: -1 }) * 1.8);
    expect(spring({ ...base, season: 'thaw' })).toBeGreaterThan(spring({ ...base, season: 'deep', summer: -1 }) * 1.8);
  });
});

describe('o corpo e o calor', () => {
  test('cada espécie vive bem no lugar de onde é, e sofre no oposto', () => {
    for (const kind of KINDS) for (const r of Object.keys(SPECIES[kind].homes) as (keyof typeof CLIMES)[]) expect(strain(CLIMES[r].heat, kind), `${kind} em ${r}`).toBe(0);
    expect(strain(CLIMES.volcano.heat, 'penguin')).toBeGreaterThan(0);
    expect(strain(comfort('penguin')[0] - 0.3, 'penguin')).toBeCloseTo(-0.3);
  });
  test('o frio e o calor gastam calorias de qualquer um, do jogador também, pela mesma conta', () => {
    const [a, b] = [someone('penguin'), someone('penguin')];
    [a.fuel, b.fuel] = [50, 50];
    burn(a, 10); burn(b, 10, false, -0.5);
    expect(50 - b.fuel).toBeGreaterThan((50 - a.fuel) * 1.3);
    const stage = arena({ cols: 60, rows: 20 });
    const h = hero(stage, 100);
    const n = put(stage, someone('penguin'), 300);
    stage.sky = { ...stage.sky, heat: 0.9, earth: 0.9 };
    expect(stage.harsh(h)).toBeGreaterThan(0.3);
    expect(stage.harsh(h)).toBeCloseTo(stage.harsh(n), 5);
  });
});

describe('a água que sobe e baixa', () => {
  test('o terreno, os caminhos e os lugares acompanham, e voltam ao que eram', () => {
    for (const { id } of ROOMS.filter((r) => r.water !== undefined)) {
      const { land } = build(id);
      const nav = new Nav(land);
      const before = land.flood.slice();
      const base = land.line;
      for (const rise of [21, -17, 40, 0]) {
        if (land.tide(rise)) nav.soak();
        const x = [...Array(land.cols).keys()].map((c) => c * 8 + 4).find((q) => !land.solid(q, land.line + 6) && land.water(q, land.line + 6) !== null);
        // Debaixo de um teto de rocha não há superfície: a água vai até ele.
        if (x !== undefined) { const deep = land.water(x, land.line + 6)! - land.line; expect(deep).toBeGreaterThanOrEqual(0); expect(deep).toBeLessThan(8); }
      }
      expect(land.line, id).toBe(base);
      expect([...land.flood], id).toEqual([...before]);
    }
  });
});
