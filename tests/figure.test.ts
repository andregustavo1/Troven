import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import * as anim from '../src/figure/animations';
import { BONE_NAMES, createSkeleton, type Skeleton } from '../src/figure/skeleton';
import { parseVox, toSegment, unite, type Segment } from '../src/figure/vox';

const vox = (name: string) =>
  parseVox(new Uint8Array(readFileSync(`src/assets/veloren/${name}.vox`)).buffer);

describe('modelos .vox', () => {
  it('lê o tamanho e usa a cor do material nos índices reservados', () => {
    const skin = [1, 2, 3] as const;
    const materials = {
      skin, skinDark: skin, skinLight: skin, hair: skin, eyeDark: skin, eyeLight: skin, eyeWhite: skin,
    };
    const hand = toSegment(vox('hand'), { materials });
    expect(hand.size).toEqual([3, 3, 5]);
    expect(hand.cells.filter(Boolean).every((c) => c!.color === skin)).toBe(true);
    expect(vox('sword').size).toEqual([3, 8, 35]);
  });

  it('une peças pelo canto mínimo, com a última por cima', () => {
    const dot = (r: number): Segment => ({ size: [1, 1, 1], cells: [{ color: [r, 0, 0], kind: 'filled' }] });
    const { segment, min } = unite([
      { segment: dot(1), at: [0, 0, 0] },
      { segment: dot(2), at: [0, 0, 0] },
      { segment: dot(3), at: [-1, 0, 0] },
    ]);
    expect(min).toEqual([-1, 0, 0]);
    expect(segment.cells.map((c) => c?.color[0])).toEqual([3, 2]);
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
