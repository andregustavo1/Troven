import * as THREE from 'three';
import type { MeshData } from './mesher';

export function toGeometry(data: Omit<MeshData, 'top'>) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 4));
  geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals, 4, true));
  geometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 4, true));
  geometry.setIndex(new THREE.BufferAttribute(data.indices, 1));
  return geometry;
}
