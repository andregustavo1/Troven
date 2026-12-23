import * as THREE from 'three';
import * as anim from '../figure/animations';
import { BLADE_BASE, type FigureParts } from '../figure/hero';
import {
  BONE_NAMES,
  BONE_PARENTS,
  blendSkeleton,
  createSkeleton,
  resetSkeleton,
  type BoneName,
} from '../figure/skeleton';
import { WeaponTrail } from '../figure/trail';
import type { Attack } from './attack';
import type { Body } from './physics';

/** Metros por unidade do esqueleto (humano masculino do Veloren). */
const UNIT = ((20 / 9) * 1.05) / 25;
/** Quedas mais curtas que isto (descer degraus) mantêm a animação de corrida. */
const AIR_DELAY = 0.3;

/** Quem pode ser animado: o jogador e os inimigos. */
export interface Actor extends Body {
  swimming: boolean;
  facing: number;
  attack: Attack;
}

type State = 'wield' | 'attack' | 'swim';

/** Um personagem: malhas presas a ossos, animadas por código. */
export class Character {
  readonly root = new THREE.Group();
  private readonly trail = new WeaponTrail();
  private readonly bones: Record<BoneName, THREE.Group>;
  private readonly pose = createSkeleton();
  private readonly target = createSkeleton();
  private readonly motion: anim.Motion = {
    velocity: new THREE.Vector3(),
    averageVelocity: new THREE.Vector3(),
    orientation: new THREE.Vector3(),
    lastOrientation: new THREE.Vector3(),
    stride: 0,
    time: 0,
    stateTime: 0,
    jumpSide: 1,
  };
  private state: State = 'wield';
  private airTime = 0;
  private airborne = false;
  private readonly bladeBase = new THREE.Vector3();
  private readonly bladeTip = new THREE.Vector3();

  private readonly material = new THREE.MeshLambertMaterial({ vertexColors: true });
  private readonly meshes: THREE.Mesh[] = [];
  private armed = false;
  private bladeEnd = 0;

  constructor(parts: FigureParts, scene: THREE.Scene) {
    this.bones = Object.fromEntries(BONE_NAMES.map((n) => [n, new THREE.Group()])) as typeof this.bones;

    // Eixos do Veloren (x direita, y frente, z cima) → os do jogo (z frente, y cima).
    const axes = new THREE.Group();
    axes.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 1, 0),
      ),
    );
    axes.scale.setScalar(UNIT);
    this.root.rotation.order = 'YXZ'; // tomba para trás seja qual for a direção
    this.root.add(axes);

    for (const name of BONE_NAMES) {
      const parent = BONE_PARENTS[name];
      (parent ? this.bones[parent] : axes).add(this.bones[name]);
    }
    this.setParts(parts);
    scene.add(this.root, this.trail.mesh);
  }

  /** Troca as malhas do personagem, mantendo a pose. */
  setParts(parts: FigureParts) {
    for (const mesh of this.meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    this.meshes.length = 0;
    for (const name of BONE_NAMES) {
      const geometry = parts[name];
      if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.castShadow = mesh.receiveShadow = true;
      this.bones[name].add(mesh);
      this.meshes.push(mesh);
    }
    this.armed = parts.main !== undefined;
    parts.main?.computeBoundingBox();
    this.bladeEnd = parts.main?.boundingBox?.max.z ?? 0;
  }

  /** Clarão de quem levou um golpe, de 0 a 1. */
  flash(amount: number) {
    this.material.emissive.setScalar(Math.max(0, amount) * 0.35);
  }

  /** Cai de costas ao morrer; 0 = em pé. Chamar depois de posicionar `root`. */
  collapse(deadTime: number) {
    const fall = Math.min(1, deadTime / 0.35) ** 2;
    this.root.rotation.x = (-Math.PI / 2) * fall;
    // Deitado, o eixo do corpo fica acima do chão.
    this.root.position.y += fall * 0.5 * this.root.scale.y;
  }

  /** Tira da cena. As malhas podem ser de vários personagens e ficam. */
  dispose() {
    this.root.removeFromParent();
    this.material.dispose();
    this.trail.dispose();
  }

  /** Chamar depois de posicionar `root`. */
  update(actor: Actor, dt: number) {
    this.track(actor, dt);
    const { motion: m, target, pose } = this;
    const { attack } = actor;

    resetSkeleton(target);
    if (this.state === 'swim') {
      anim.swim(target, m);
      anim.sheathe(target);
    } else {
      if (this.airborne) anim.jump(target, m);
      else if (Math.hypot(m.velocity.x, m.velocity.y) > 0.32) anim.run(target, m);
      else anim.stand(target, m);
      if (attack.active) anim.doubleSlash(target, attack.strike, attack.stage, attack.progress);
      else anim.wield(target, m);
    }
    blendSkeleton(pose, target, 1 - Math.exp(-15 * dt));
    for (const name of BONE_NAMES) {
      this.bones[name].position.copy(pose[name].p);
      this.bones[name].quaternion.copy(pose[name].q);
      this.bones[name].scale.copy(pose[name].s);
    }

    this.root.updateMatrixWorld(true);
    const blade = this.bones.main.matrixWorld;
    this.bladeBase.set(0, 0, BLADE_BASE).applyMatrix4(blade);
    this.bladeTip.set(0, 0, this.bladeEnd).applyMatrix4(blade);
    // A pose segue o golpe com atraso, então o rastro avança um pouco na recuperação.
    const cutting =
      this.armed &&
      attack.active &&
      (attack.stage === 'action' || (attack.stage === 'recover' && attack.progress < 0.5));
    this.trail.update(dt, cutting, this.bladeBase, this.bladeTip);
  }

  /** Converte o movimento do jogador para as grandezas que as animações usam. */
  private track(actor: Actor, dt: number) {
    const { motion: m } = this;
    m.time += dt;
    m.stateTime += dt;

    const state: State = actor.swimming ? 'swim' : actor.attack.active ? 'attack' : 'wield';
    if (state !== this.state) {
      this.state = state;
      m.stateTime = 0;
    }
    this.airTime = actor.onGround ? 0 : this.airTime + dt;
    const airborne = !actor.onGround && (actor.vy > 1 || this.airTime > AIR_DELAY || this.airborne);
    if (airborne && !this.airborne) m.jumpSide = m.jumpSide === 1 ? -1 : 1;
    this.airborne = airborne;

    m.velocity.set(-actor.vx, actor.vz, airborne || actor.swimming ? actor.vy : 0);
    m.averageVelocity.lerp(m.velocity, 1 - 0.1 ** dt);
    m.orientation.set(-Math.sin(actor.facing), Math.cos(actor.facing), 0);
    m.lastOrientation.lerp(m.orientation, 1 - Math.exp(-15 * dt));
    m.stride += m.averageVelocity.length() ** 0.65 * 2.95 * dt;
  }
}
