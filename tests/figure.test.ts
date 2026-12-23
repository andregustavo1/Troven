import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import * as anim from '../src/figure/animations';
import { BLADE, createHero } from '../src/figure/hero';
import { BONE_NAMES, createSkeleton, type Skeleton } from '../src/figure/skeleton';

describe('herói', () => {
  const parts = createHero();

  it('tem geometria em todas as peças visíveis', () => {
    for (const name of ['head', 'chest', 'belt', 'handL', 'handR', 'footL', 'footR', 'main'] as const) {
      expect(parts[name]!.index!.count).toBeGreaterThan(0);
    }
  });

  it('tem a ponta da lâmina onde o rastro começa', () => {
    parts.main!.computeBoundingBox();
    expect(parts.main!.boundingBox!.max.z).toBeCloseTo(BLADE.tip);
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
