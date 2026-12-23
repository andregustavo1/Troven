export type SolidAt = (x: number, y: number, z: number) => boolean;

export interface Body {
  /** Centro dos pés. */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  onGround: boolean;
}

export const HALF_WIDTH = 0.4;
export const BODY_HEIGHT = 1.8;
const EPS = 1e-4;
/** Menor que um bloco, para nunca atravessar uma parede num passo só. */
const MAX_STEP = 0.5;

export function collides(solid: SolidAt, x: number, y: number, z: number): boolean {
  const x1 = Math.floor(x + HALF_WIDTH - EPS);
  const y1 = Math.floor(y + BODY_HEIGHT - EPS);
  const z1 = Math.floor(z + HALF_WIDTH - EPS);
  for (let by = Math.floor(y + EPS); by <= y1; by++) {
    for (let bz = Math.floor(z - HALF_WIDTH + EPS); bz <= z1; bz++) {
      for (let bx = Math.floor(x - HALF_WIDTH + EPS); bx <= x1; bx++) {
        if (solid(bx, by, bz)) return true;
      }
    }
  }
  return false;
}

/** Move o corpo por `dt`, deslizando nas paredes e subindo degraus de 1 bloco. */
export function moveBody(body: Body, solid: SolidAt, dt: number) {
  const canStep = body.onGround;
  const distance = Math.max(Math.abs(body.vx), Math.abs(body.vy), Math.abs(body.vz)) * dt;
  const steps = Math.max(1, Math.ceil(distance / MAX_STEP));
  const h = dt / steps;
  body.onGround = false;
  for (let i = 0; i < steps; i++) {
    moveHorizontal(body, solid, 'x', body.vx * h, canStep);
    moveHorizontal(body, solid, 'z', body.vz * h, canStep);
    moveVertical(body, solid, body.vy * h);
  }
}

function moveHorizontal(body: Body, solid: SolidAt, axis: 'x' | 'z', delta: number, canStep: boolean) {
  if (!delta) return;
  const before = body[axis];
  body[axis] += delta;
  if (!collides(solid, body.x, body.y, body.z)) return;

  if (canStep) {
    const stepY = Math.floor(body.y + EPS) + 1;
    if (!collides(solid, body.x, stepY, body.z)) {
      body.y = stepY;
      return;
    }
  }
  // Encosta na face do bloco que barrou o movimento.
  body[axis] = delta > 0
    ? Math.floor(body[axis] + HALF_WIDTH) - HALF_WIDTH
    : Math.floor(body[axis] - HALF_WIDTH) + 1 + HALF_WIDTH;
  if (collides(solid, body.x, body.y, body.z)) body[axis] = before;
  if (axis === 'x') body.vx = 0;
  else body.vz = 0;
}

function moveVertical(body: Body, solid: SolidAt, delta: number) {
  if (!delta) return;
  const before = body.y;
  body.y += delta;
  if (!collides(solid, body.x, body.y, body.z)) return;
  if (delta < 0) {
    body.y = Math.floor(body.y + EPS) + 1;
    body.onGround = true;
  } else {
    body.y = Math.floor(body.y + BODY_HEIGHT) - BODY_HEIGHT;
  }
  if (collides(solid, body.x, body.y, body.z)) body.y = before;
  body.vy = 0;
}
