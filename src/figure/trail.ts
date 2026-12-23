import * as THREE from 'three';

const SEGMENTS = 24;
const LIFETIME = 0.14;

/** Rastro claro deixado pela lâmina durante o golpe. */
export class WeaponTrail {
  readonly mesh: THREE.Mesh;
  private readonly samples: { base: THREE.Vector3; tip: THREE.Vector3; age: number }[] = [];
  private readonly positions = new THREE.BufferAttribute(new Float32Array(SEGMENTS * 6), 3);
  private readonly colors = new THREE.BufferAttribute(new Float32Array(SEGMENTS * 8), 4);

  constructor() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', this.positions.setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color', this.colors.setUsage(THREE.DynamicDrawUsage));
    const index: number[] = [];
    for (let i = 0; i < SEGMENTS - 1; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    // Os vértices já estão no espaço do mundo.
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  update(dt: number, emitting: boolean, base: THREE.Vector3, tip: THREE.Vector3) {
    for (const sample of this.samples) sample.age += dt;
    while (this.samples.length && this.samples[this.samples.length - 1].age > LIFETIME) this.samples.pop();
    if (emitting) {
      this.samples.unshift({ base: base.clone(), tip: tip.clone(), age: 0 });
      this.samples.length = Math.min(this.samples.length, SEGMENTS);
    }
    this.mesh.visible = this.samples.length > 1;
    if (!this.mesh.visible) return;
    this.samples.forEach((s, i) => {
      this.positions.setXYZ(i * 2, s.base.x, s.base.y, s.base.z);
      this.positions.setXYZ(i * 2 + 1, s.tip.x, s.tip.y, s.tip.z);
      const alpha = 1 - s.age / LIFETIME;
      this.colors.setXYZW(i * 2, 1, 1, 1, 0);
      this.colors.setXYZW(i * 2 + 1, 1, 1, 1, alpha * 0.6);
    });
    this.positions.needsUpdate = this.colors.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, (this.samples.length - 1) * 6);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
