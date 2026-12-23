import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import * as anim from '../src/figure/animations';
import { BLADE, createHero, type FigureParts } from '../src/figure/hero';
import { MODELS } from '../src/figure/models';
import { EYE } from '../src/figure/vox';
import { type BoneName, BONE_NAMES, createSkeleton, type Skeleton } from '../src/figure/skeleton';

describe('herói', () => {
  const { adventurer, viking } = MODELS;

  it('tem 6 cubos de rosto, com 2 cubos entre os olhos', () => {
    const row = Array.from({ length: 6 }, (_, x) => adventurer.head.color(x, 0, 2) === EYE);
    expect(row).toEqual([false, true, false, false, true, false]);
  });

  it('sem equipamento, tem o corpo inteiro e nenhuma arma', () => {
    const bare = createHero(adventurer.head);
    for (const name of ['head', 'chest', 'belt', 'handL', 'handR', 'footL', 'footR'] as const) {
      expect(bare[name]!.index!.count).toBeGreaterThan(0);
    }
    expect(bare.main).toBeUndefined();
  });

  it('cada espaço muda só a sua parte', () => {
    const colors = (parts: FigureParts, name: BoneName) => [...parts[name]!.getAttribute('color').array];
    const bare = createHero(adventurer.head);
    const helmet = createHero(adventurer.head, { helmet: viking.equipment.helmet });
    expect(colors(helmet, 'head')).not.toEqual(colors(bare, 'head'));
    expect(colors(helmet, 'chest')).toEqual(colors(bare, 'chest'));
    const boots = createHero(adventurer.head, { boots: viking.equipment.boots });
    expect(colors(boots, 'footL')).not.toEqual(colors(bare, 'footL'));
    expect(colors(boots, 'belt')).toEqual(colors(bare, 'belt'));
  });

  it('tem a ponta de toda lâmina onde o rastro termina', () => {
    for (const { head, equipment } of Object.values(MODELS)) {
      const { main } = createHero(head, equipment);
      main!.computeBoundingBox();
      expect(main!.boundingBox!.max.z).toBeCloseTo(BLADE.tip);
    }
  });
});

describe('animações', () => {
  const motion = (over: Partial<anim.Motion> = {}): anim.Motion => ({
    velocity: new Vector3(),
    averageVelocity: new Vector3(),
    orientation: new Vector3(0, 1, 0),
    lastOrientation: new Vector3(0, 1, 0),
    stride: 3, time: 12, stateTime: 1.3, jumpSide: 1, ...over,
  });
  const values = (s: Skeleton) =>
    BONE_NAMES.flatMap((n) => [...s[n].p.toArray(), ...s[n].q.toArray(), ...s[n].s.toArray()]);

  it('nunca geram valores inválidos, nem parado ou virando de costas', () => {
    const velocities = [[0, 0, 0], [0, 9, 0], [9, 0, 0], [0, -9, 0], [3, 3, 11], [0, 0, -45]];
    for (const [x, y, z] of velocities) {
      for (const lastOrientation of [new Vector3(), new Vector3(0, -1, 0), new Vector3(0, 1, 0)]) {
        const m = motion({ velocity: new Vector3(x, y, z), averageVelocity: new Vector3(x, y, z), lastOrientation });
        for (const base of [anim.stand, anim.run, anim.jump, anim.swim]) {
          const s = createSkeleton();
          base(s, m);
          anim.wield(s, m);
          for (const strike of [0, 1]) anim.doubleSlash(s, strike, 'action', 0.5);
          expect(values(s).every(Number.isFinite)).toBe(true);
        }
      }
    }
  });

  it('o segundo golpe começa exatamente onde o primeiro termina', () => {
    const [end, start] = [createSkeleton(), createSkeleton()];
    for (const s of [end, start]) anim.stand(s, motion());
    anim.doubleSlash(end, 0, 'action', 1);
    anim.doubleSlash(start, 1, 'buildup', 0);
    // Quadril e cinto mudam de fórmula no segundo golpe (no original também).
    for (const name of ['control', 'chest', 'head', 'handR'] as const) {
      expect(start[name].p.distanceTo(end[name].p)).toBeCloseTo(0);
      expect(start[name].q.angleTo(end[name].q)).toBeCloseTo(0);
    }
  });
});
