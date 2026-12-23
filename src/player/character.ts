import * as THREE from 'three';

const SKIN = 0xf0c08f;
const HAIR = 0x7b3f1d;
const TUNIC = 0x2f7fc4;
const TROUSERS = 0x5a4634;
const EYES = 0x26313d;

type Vec3 = [number, number, number];

/** Personagem provisório de caixas, com proporções "cabeçudas". Pés em y = 0. */
export class Character {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly legs: THREE.Group[] = [];
  private readonly arms: THREE.Group[] = [];
  private phase = 0;
  private swing = 0;

  constructor() {
    this.root.add(this.body);
    this.box(this.body, [0.62, 0.55, 0.4], [0, 0.72, 0], TUNIC);
    this.box(this.body, [0.64, 0.1, 0.42], [0, 0.5, 0], HAIR);
    this.box(this.body, [0.8, 0.7, 0.72], [0, 1.35, 0], SKIN);
    this.box(this.body, [0.88, 0.24, 0.8], [0, 1.68, 0], HAIR);
    this.box(this.body, [0.88, 0.6, 0.24], [0, 1.44, -0.3], HAIR);
    for (const side of [-1, 1]) {
      this.box(this.body, [0.1, 0.18, 0.04], [side * 0.18, 1.33, 0.37], EYES);
      this.legs.push(this.limb([side * 0.17, 0.45, 0], [0.24, 0.45, 0.28], TROUSERS));
      this.arms.push(this.limb([side * 0.42, 0.95, 0], [0.2, 0.5, 0.24], SKIN));
    }
  }

  animate(dt: number, speed: number, onGround: boolean, swimming: boolean) {
    this.phase += dt * (swimming ? 6 : 4 + speed * 1.1);
    const target = swimming ? 0.7 : onGround ? Math.min(1, speed / 7) : 0.35;
    this.swing += (target - this.swing) * (1 - Math.exp(-dt * 12));
    const angle = Math.sin(this.phase) * this.swing;
    [this.legs[0].rotation.x, this.legs[1].rotation.x] = [angle, -angle];
    [this.arms[0].rotation.x, this.arms[1].rotation.x] = [-angle, angle];
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.07 * this.swing;
  }

  /** Membro que gira em torno do ombro ou do quadril. */
  private limb(pivot: Vec3, size: Vec3, color: number) {
    const group = new THREE.Group();
    group.position.set(...pivot);
    this.box(group, size, [0, -size[1] / 2, 0], color);
    this.body.add(group);
    return group;
  }

  private box(parent: THREE.Object3D, size: Vec3, position: Vec3, color: number) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(...size),
      new THREE.MeshLambertMaterial({ color }),
    );
    mesh.position.set(...position);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  }
}
