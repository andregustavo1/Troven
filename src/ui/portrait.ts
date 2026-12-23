import * as THREE from 'three';
import { assemble, type FigureParts } from '../figure/hero';
import { Character } from '../player/character';
import type { Item } from '../player/items';
import { Player } from '../player/player';

const ICON_SIZE = 128;

function createScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe6f3ff, 0xa8a094, 2.2));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.position.set(1.5, 3, 4);
  scene.add(sun);
  return scene;
}

/** Desenha o personagem e os ícones dos itens na tela de inventário. */
export class Portrait {
  /** Giro do personagem, em radianos. */
  turn = 0.35;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = createScene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  private readonly character: Character;
  private readonly player = new Player();
  private readonly icons = new Map<Item, string>();
  private readonly material = new THREE.MeshLambertMaterial({ vertexColors: true });

  constructor(private readonly canvas: HTMLCanvasElement, parts: FigureParts) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.player.onGround = true;
    this.player.sinceCombat = 0; // arma na mão, para aparecer no retrato
    this.character = new Character(parts, this.scene);
    this.camera.position.set(0, 1.9, 8.8);
    this.camera.lookAt(0, 1.4, 0);
  }

  wear(parts: FigureParts) {
    this.character.setParts(parts);
  }

  render(dt: number) {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    this.resize(width, height, Math.min(devicePixelRatio, 2));
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.character.root.rotation.y = this.turn;
    this.character.update(this.player, dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Imagem do item, desenhada uma vez e guardada. */
  icon(item: Item) {
    let url = this.icons.get(item);
    if (!url) this.icons.set(item, (url = this.drawIcon(item)));
    return url;
  }

  private drawIcon({ pieces, slot }: Item) {
    const parts = assemble(pieces);
    const model = new THREE.Group();
    const add = (geometry: THREE.BufferGeometry | undefined, x = 0, z = 0) => {
      if (!geometry) return;
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.position.set(x, 0, z);
      model.add(mesh);
    };
    // Mangas e calça ficam de fora do ícone: soltas, só atrapalham a leitura.
    if (slot === 'weapon') add(parts.main);
    if (slot === 'helmet') add(parts.head);
    if (slot === 'armor') {
      add(parts.chest, 0, 2);
      add(parts.belt);
    }
    if (slot === 'boots') {
      add(parts.footL, -2);
      add(parts.footR, 2);
    }

    // Eixos do esqueleto (z cima, y frente) para os da cena (y cima, z frente).
    model.rotation.set(-Math.PI / 2, 0, Math.PI);
    const tilt = new THREE.Group().add(model);
    if (slot === 'weapon') tilt.rotation.set(0, Math.PI / 2, 0);
    else tilt.rotation.set(0.35, 0.5, 0);
    const holder = new THREE.Group().add(tilt);
    if (slot === 'weapon') holder.rotation.z = -Math.PI / 4;

    const scene = createScene();
    scene.add(holder);
    const box = new THREE.Box3().setFromObject(holder, true);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const half = Math.max(size.x, size.y) * 0.56;
    const camera = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 200);
    camera.position.set(center.x, center.y, center.z + 100);

    this.resize(ICON_SIZE, ICON_SIZE, 1);
    this.renderer.render(scene, camera);
    const url = this.canvas.toDataURL();
    for (const geometry of Object.values(parts)) geometry?.dispose();
    return url;
  }

  private resize(width: number, height: number, ratio: number) {
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
  }
}
