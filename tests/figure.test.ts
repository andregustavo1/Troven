import { type Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import * as anim from '../src/figure/animations';
import { createHero, type FigureParts } from '../src/figure/hero';
import { MODELS } from '../src/figure/models';
import { EYE } from '../src/figure/vox';
import { type BoneName, BONE_NAMES, createSkeleton, type Skeleton } from '../src/figure/skeleton';

const motion = (over: Partial<anim.Motion> = {}): anim.Motion => ({
  velocity: new Vector3(),
  averageVelocity: new Vector3(),
  orientation: new Vector3(0, 1, 0),
  lastOrientation: new Vector3(0, 1, 0),
  stride: 3, time: 12, stateTime: 1.3, jumpSide: 1, ...over,
});

describe('herói', () => {
  const { adventurer, viking } = MODELS;

  it('tem 5 cubos de rosto, com 1 cubo entre os olhos', () => {
    const row = Array.from({ length: 5 }, (_, x) => adventurer.head.color(x, 0, 2) === EYE);
    expect(row).toEqual([false, true, false, true, false]);
  });

  it('sem equipamento, tem o corpo inteiro e nenhuma arma', () => {
    const bare = createHero(adventurer.head);
    for (const name of ['head', 'chest', 'belt', 'handL', 'handR', 'footL', 'footR'] as const) {
      expect(bare[name]!.index!.count).toBeGreaterThan(0);
    }
    expect(bare.main).toBeUndefined();
  });

  it('tem a cabeça centrada no tronco', () => {
    const { head, chest } = createHero(adventurer.head);
    const pose = createSkeleton();
    anim.stand(pose, motion());
    head!.computeBoundingBox();
    chest!.computeBoundingBox();
    const middle = (box: Box3) => (box.min.y + box.max.y) / 2;
    const headY = middle(head!.boundingBox!) * pose.head.s.y + pose.head.p.y;
    expect(headY).toBeCloseTo(middle(chest!.boundingBox!));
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
});

describe('animações', () => {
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
          for (const progress of [0, 0.3, 0.6, 0.9, 1]) anim.putAway(s, progress, -4);
          for (const strike of [0, 1]) anim.doubleSlash(s, strike, 'action', 0.5);
          expect(values(s).every(Number.isFinite)).toBe(true);
        }
      }
    }
  });

  it('guardar a espada termina nela guardada e com a mão de volta', () => {
    const [done, stowed] = [createSkeleton(), createSkeleton()];
    for (const s of [done, stowed]) anim.stand(s, motion());
    anim.putAway(done, 1, -4);
    anim.sheathe(stowed, -4);
    for (const name of ['main', 'handL', 'handR'] as const) {
      expect(done[name].p.distanceTo(stowed[name].p)).toBeCloseTo(0);
      expect(done[name].q.angleTo(stowed[name].q)).toBeCloseTo(0);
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
