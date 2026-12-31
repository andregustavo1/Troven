import { flat } from '../src/terrain';
import { describe, expect, it } from 'vitest';
import { Debris } from '../src/debris';
import { BROKEN, DIZZY, Dizziness, HURT, Limb, Pain } from '../src/living';
import { PIECES } from '../src/snowman-look';

describe('partes', () => {
  it('avisa só quando muda de estado: ferida na metade, quebrada no fim', () => {
    const limb = new Limb(6);
    expect([1, 1, 1, 1, 1, 1, 1].map((d) => limb.strike(d))).toEqual([null, null, HURT, null, null, BROKEN, null]);
    limb.heal();
    expect(limb.strike(6)).toBe(BROKEN);
  });
});

describe('tontura', () => {
  it('soma, passa sozinha e fica mais difícil a cada vez', () => {
    const d = new Dizziness();
    expect(d.strike(DIZZY.limit - 0.1)).toBe(false);
    d.update(DIZZY.wait + 0.01);
    for (let i = 0; i < 600; i++) d.update(1 / 100);
    expect(d.strike(DIZZY.limit - 0.1)).toBe(false);
    expect(d.strike(0.1)).toBe(true);
    expect(d.strike(DIZZY.limit)).toBe(false);
    expect(d.strike(DIZZY.limit * (DIZZY.harder - 1))).toBe(true);
    d.reset();
    expect(d.strike(DIZZY.limit)).toBe(true);
  });
});

describe('dor', () => {
  it('pancada fraca só aperta os olhos; a forte faz recuar, mas não duas vezes seguidas', () => {
    const p = new Pain();
    p.feel(0, true);
    expect([p.wince > 0, p.flinch]).toEqual([true, 0]);
    p.feel(0.8, false);
    expect(p.flinch).toBe(0);
    p.feel(0.8, true);
    expect(p.flinch).toBeGreaterThan(0.2);
    p.update(1);
    p.feel(0.8, true);
    expect(p.flinch).toBe(0);
    p.update(1);
    p.feel(0.8, true);
    expect(p.flinch).toBeGreaterThan(0);
  });
});

describe('pedaços soltos', () => {
  const land = flat(0, 200);
  it('caem, quicam e param deitados no chão, dentro da tela e na grade de pixels', () => {
    for (const shape of Object.values(PIECES)) {
      for (const [x, vx] of [[100, 60], [195, 90], [4, -80]] as const) {
        const debris = new Debris();
        debris.toss(shape, x, -20, vx, -150, 0.4);
        const cells = () => {
          const list: [number, number][] = [];
          debris.draw((px, py) => list.push([px, py + 100]));
          return list;
        };
        for (let i = 0; i < 400; i++) {
          debris.update(1 / 120, land);
          for (const [px, py] of cells()) if (!Number.isInteger(px) || !Number.isInteger(py) || py >= 100) throw new Error(`pixel em ${px}, ${py}`);
        }
        const rest = cells();
        const solid = shape.rows.join('').replaceAll('.', '').length;
        expect(rest.length).toBe(solid);
        expect(Math.max(...rest.map(([, py]) => py))).toBe(99);
        debris.update(1 / 120, land);
        expect(cells()).toEqual(rest);
        debris.clear();
        expect(cells()).toEqual([]);
      }
    }
  });
});
