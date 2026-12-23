import { Quaternion, Vector3 } from 'three';

export interface Bone {
  p: Vector3;
  q: Quaternion;
  s: Vector3;
}

/** Osso → pai. A ordem garante que o pai venha antes. */
export const BONE_PARENTS = {
  torso: null,
  chest: 'torso',
  footL: 'torso',
  footR: 'torso',
  head: 'chest',
  belt: 'chest',
  shorts: 'chest',
  control: 'chest',
  controlL: 'control',
  controlR: 'control',
  handL: 'controlL',
  main: 'controlL',
  handR: 'controlR',
} as const;

export type BoneName = keyof typeof BONE_PARENTS;
export const BONE_NAMES = Object.keys(BONE_PARENTS) as BoneName[];
/** Pose em unidades de voxel e nos eixos do Veloren: x direita, y frente, z cima. */
export type Skeleton = Record<BoneName, Bone>;

export function createSkeleton(): Skeleton {
  const bone = (): Bone => ({ p: new Vector3(), q: new Quaternion(), s: new Vector3(1, 1, 1) });
  return Object.fromEntries(BONE_NAMES.map((name) => [name, bone()])) as Skeleton;
}

export function resetSkeleton(skeleton: Skeleton) {
  for (const name of BONE_NAMES) {
    skeleton[name].p.set(0, 0, 0);
    skeleton[name].q.identity();
    skeleton[name].s.set(1, 1, 1);
  }
}

/** Aproxima `from` de `to`; é o que emenda uma animação na outra. */
export function blendSkeleton(from: Skeleton, to: Skeleton, t: number) {
  for (const name of BONE_NAMES) {
    from[name].p.lerp(to[name].p, t);
    from[name].q.slerp(to[name].q, t);
    from[name].s.lerp(to[name].s, t);
  }
}
