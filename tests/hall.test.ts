import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Hall, stands } from '../src/hall';
import { SKIN_NAMES } from '../src/skins';
import { STAFF_BOSS } from '../src/trophies';

const DT = 1 / 120;
const lit = (width: number) => {
  const hall = new Hall();
  let count = 0;
  for (let t = 0; t < 4; t += DT) if (hall.step(DT, width)) count++;
  return { hall, count };
};

describe('sala de troféus', () => {
  it('tem todas as lanças, na ordem do inventário, dentro da tela e sem se encostar', () => {
    for (const width of [330, 363, 400]) {
      const all = stands(width);
      expect(all.map((s) => s.skin)).toEqual(SKIN_NAMES);
      expect(all[0]!.x).toBeGreaterThan(10);
      expect(all.at(-1)!.x).toBeLessThan(width - 24);
      all.slice(1).forEach((s, i) => expect(s.x - all[i]!.x).toBeGreaterThan(24));
    }
  });

  it('acende uma por uma e só então dá para pegar', () => {
    expect(new Hall().near(stands(363)[3]!.x, 363, [])).toBeNull();
    const { hall, count } = lit(363);
    expect(count).toBe(SKIN_NAMES.length);
    for (const { skin, x } of stands(363)) {
      expect(hall.near(x + 3, 363, ['wood'])?.skin).toBe(skin === 'wood' ? undefined : skin);
    }
  });

  it('as que ele carrega não estão no pedestal', () => {
    const { hall } = lit(330);
    const { x } = stands(330).find((s) => s.skin === 'common')!;
    expect(hall.near(x, 330, ['common', 'horn'])).toBeNull();
    expect(hall.near(x, 330, ['wood', 'horn'])?.skin).toBe('common');
  });
});

describe('sons próprios', () => {
  it('cada chefe tem as suas quatro vozes e cada cajado ganho, o seu som', () => {
    for (const beast of ['snowman', 'bear', 'mammoth', 'wolf', 'hunter', 'spirit', 'phoenix', 'skraev']) {
      for (const kind of ['cry', 'strike', 'wound', 'fall']) expect([beast, kind, existsSync(`src/sfx/${beast}-${kind}-1.wav`)]).toEqual([beast, kind, true]);
    }
    for (const skin of SKIN_NAMES) if (STAFF_BOSS[skin]) expect([skin, existsSync(`src/sfx/${skin}-prize-1.wav`)]).toEqual([skin, true]);
  });
});
