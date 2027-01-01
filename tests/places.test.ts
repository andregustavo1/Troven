import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOMS } from '../src/world/atlas';
import * as saved from '../src/world/places';
import { LEGS, mini, survey, write, writeMinis } from '../src/world/survey';
import { MINIS } from '../src/world/minis';

/** Longe do jogador os bichos andam pelos lugares deste arquivo: ele precisa dizer o mesmo que o terreno de verdade. */
describe('lugares de cada sala', () => {
  const rows = new Map<string, string>();
  const small = new Map<string, string>();
  it.each(ROOMS.map((r) => r.id))('%s confere com o terreno', (id) => {
    rows.set(id, survey(id));
    small.set(id, mini(id));
    if (process.env.LUGARES) return;
    expect(saved.PLACES[id]).toBe(rows.get(id));
    expect(MINIS[id], 'a miniatura do mapa').toBe(small.get(id));
  }, 20_000);
  it('conhece todos os jeitos de corpo', () => {
    if (process.env.LUGARES) { writeFileSync('src/world/places.ts', write(rows)); writeFileSync('src/world/minis.ts', writeMinis(small)); }
    else expect(saved.BODIES).toEqual(LEGS.map(([k]) => k));
  });
});
