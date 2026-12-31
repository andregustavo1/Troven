import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOMS } from '../src/world/atlas';
import * as saved from '../src/world/places';
import { LEGS, survey, write } from '../src/world/survey';

/** Longe do jogador os bichos andam pelos lugares deste arquivo: ele precisa dizer o mesmo que o terreno de verdade. */
describe('lugares de cada sala', () => {
  const rows = new Map<string, string>();
  it.each(ROOMS.map((r) => r.id))('%s confere com o terreno', (id) => {
    rows.set(id, survey(id));
    if (!process.env.LUGARES) expect(saved.PLACES[id]).toBe(rows.get(id));
  }, 20_000);
  it('conhece todos os jeitos de corpo', () => {
    if (process.env.LUGARES) writeFileSync(new URL('../src/world/places.ts', import.meta.url), write(rows));
    else expect(saved.BODIES).toEqual(LEGS.map(([k]) => k));
  });
});
