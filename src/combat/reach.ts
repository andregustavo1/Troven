interface Point {
  x: number;
  y: number;
  z: number;
}

const HALF_ANGLE = Math.PI / 3;
/** Encostado no alvo, a direção do golpe não importa. */
const TOUCHING = 0.8;
const MAX_HEIGHT = 2;

/** Verdadeiro se um golpe dado para onde o atacante olha alcança o alvo. */
export function inReach(from: Point & { facing: number }, to: Point, reach: number) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);
  if (distance > reach || Math.abs(to.y - from.y) > MAX_HEIGHT) return false;
  if (distance < TOUCHING) return true;
  return Math.cos(Math.atan2(dx, dz) - from.facing) >= Math.cos(HALF_ANGLE);
}
