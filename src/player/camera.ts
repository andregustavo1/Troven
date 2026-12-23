import * as THREE from 'three';
import type { SolidAt } from './physics';

const DISTANCE = 9;
const MIN_DISTANCE = 1.5;
const MARGIN = 0.35;

/** Câmera em terceira pessoa que se aproxima quando algo tampa a visão. */
export class FollowCamera {
  yaw = 0;
  pitch = 0.35;
  distance = DISTANCE;

  constructor(readonly camera: THREE.PerspectiveCamera) {}

  rotate(dx: number, dy: number) {
    this.yaw -= dx;
    this.pitch = Math.min(1.45, Math.max(-0.6, this.pitch + dy));
  }

  update(target: THREE.Vector3, solid: SolidAt, dt: number) {
    const flat = Math.cos(this.pitch);
    const dirX = Math.sin(this.yaw) * flat;
    const dirY = Math.sin(this.pitch);
    const dirZ = Math.cos(this.yaw) * flat;

    let free = DISTANCE;
    for (let d = 0.5; d <= DISTANCE + MARGIN; d += 0.2) {
      const blocked = solid(
        Math.floor(target.x + dirX * d),
        Math.floor(target.y + dirY * d),
        Math.floor(target.z + dirZ * d),
      );
      if (blocked) {
        free = Math.max(MIN_DISTANCE, d - MARGIN);
        break;
      }
    }
    // Aproxima na hora, para não atravessar a parede; afasta com suavidade.
    this.distance = free < this.distance
      ? free
      : this.distance + (free - this.distance) * (1 - Math.exp(-dt * 5));

    this.camera.position.set(
      target.x + dirX * this.distance,
      target.y + dirY * this.distance,
      target.z + dirZ * this.distance,
    );
    this.camera.lookAt(target);
  }
}
