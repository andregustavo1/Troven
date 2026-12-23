import * as THREE from 'three';
import { CHUNK, SEA } from '../world/blocks';

const SKY = 0x8ecbf0;
const SHADOW_RANGE = 45;
const SHADOW_SIZE = 1024;
const SUN_DIRECTION = new THREE.Vector3(0.55, 1, 0.35).normalize();

/** Renderizador, luz, céu e água. */
export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(65, 1, 0.1, 600);
  readonly renderer: THREE.WebGLRenderer;
  private readonly sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
  private readonly water: THREE.Mesh;
  private pixelRatio = Math.min(2, window.devicePixelRatio);
  private slowTime = 0;

  constructor(canvas: HTMLCanvasElement, viewRadius: number) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;

    const far = viewRadius * CHUNK;
    this.scene.background = new THREE.Color(SKY);
    this.scene.fog = new THREE.Fog(SKY, far * 0.5, far * 0.95);
    this.scene.add(new THREE.HemisphereLight(0xcfe9ff, 0x9a8a6a, 1.7));

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
    this.sun.shadow.normalBias = 0.12;
    const shadow = this.sun.shadow.camera;
    shadow.left = shadow.bottom = -SHADOW_RANGE;
    shadow.right = shadow.top = SHADOW_RANGE;
    shadow.near = 1;
    shadow.far = 220;
    this.scene.add(this.sun, this.sun.target);

    this.water = new THREE.Mesh(
      new THREE.PlaneGeometry(far * 2.4, far * 2.4).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0x2f8fd0, transparent: true, opacity: 0.72 }),
    );
    this.water.position.y = SEA - 0.15;
    this.scene.add(this.water);

    window.addEventListener('resize', this.resize);
    this.resize();
  }

  /** Mantém sombra e água centradas no jogador. */
  follow(x: number, y: number, z: number) {
    this.water.position.x = x;
    this.water.position.z = z;
    // Mover a luz em passos inteiros reduz o tremido na borda das sombras.
    const target = this.sun.target.position.set(Math.round(x / 4) * 4, Math.round(y / 4) * 4, Math.round(z / 4) * 4);
    this.sun.position.copy(target).addScaledVector(SUN_DIRECTION, 110);
  }

  /** Baixa a resolução se o aparelho passar 2 s seguidos abaixo de ~45 fps. */
  adaptResolution(dt: number) {
    this.slowTime = dt > 1 / 45 ? this.slowTime + dt : 0;
    if (this.slowTime < 2 || this.pixelRatio <= 1) return;
    this.slowTime = 0;
    this.pixelRatio = Math.max(1, this.pixelRatio - 0.25);
    this.resize();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  private resize = () => {
    const { innerWidth: width, innerHeight: height } = window;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
  };
}
