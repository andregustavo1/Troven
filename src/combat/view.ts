import * as THREE from 'three';
import { GOBLINS } from '../figure/goblins';
import { assemble, type FigureParts } from '../figure/hero';
import { Character } from '../player/character';
import type { Goblin, GoblinKind } from './goblin';

/** Mais longe que isto, a névoa e o tamanho já escondem o goblin. */
const VISIBLE = 100;
const BAR_RANGE = 30;
/** Altura do topo da cabeça, em metros, na escala 1. */
const HEAD_HEIGHT = 2.7;

/** Desenha os goblins, suas barras de vida e os números de dano. */
export class HordeView {
  private readonly overlay = document.getElementById('combat')!;
  private readonly figures = new Map<Goblin, { character: Character; bar: HTMLElement }>();
  /** Malhas compartilhadas por todos os goblins do mesmo tipo. */
  private readonly parts = new Map<GoblinKind, FigureParts>();
  private readonly point = new THREE.Vector3();

  constructor(
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
  ) {}

  /** `t` é a fração entre o passo de física anterior e o atual. */
  update(goblins: readonly Goblin[], t: number, dt: number) {
    for (const [goblin, { character, bar }] of this.figures) {
      if (goblins.includes(goblin)) continue;
      character.dispose();
      bar.remove();
      this.figures.delete(goblin);
    }
    for (const goblin of goblins) this.draw(goblin, t, dt);
  }

  /** Número que sobe a partir do goblin atingido. */
  showDamage(goblin: Goblin, damage: number) {
    const place = this.project(goblin.x, goblin.y + HEAD_HEIGHT * goblin.stats.scale, goblin.z);
    if (!place) return;
    const label = document.createElement('span');
    label.className = 'damage-number';
    label.textContent = String(damage);
    label.style.left = `${place.x + (Math.random() - 0.5) * 24}px`;
    label.style.top = `${place.y}px`;
    label.addEventListener('animationend', () => label.remove());
    this.overlay.append(label);
  }

  private draw(goblin: Goblin, t: number, dt: number) {
    const { stats, previous } = goblin;
    const { character, bar } = this.figures.get(goblin) ?? this.create(goblin);
    const x = previous.x + (goblin.x - previous.x) * t;
    const y = previous.y + (goblin.y - previous.y) * t;
    const z = previous.z + (goblin.z - previous.z) * t;
    const distance = this.camera.position.distanceTo(this.point.set(x, y, z));

    character.root.visible = distance < VISIBLE;
    if (character.root.visible) {
      character.root.position.set(x, y, z);
      character.root.rotation.y = goblin.facing;
      character.collapse(goblin.deadTime);
      character.flash(1 - goblin.sinceHurt / 0.15);
      character.update(goblin, dt);
    }

    const hurt = !goblin.dead && goblin.hp < stats.hp && distance < BAR_RANGE;
    const place = hurt && this.project(x, y + (HEAD_HEIGHT + 0.35) * stats.scale, z);
    bar.hidden = !place;
    if (!place) return;
    bar.style.transform = `translate(${place.x}px, ${place.y}px) translate(-50%, -100%)`;
    (bar.firstChild as HTMLElement).style.transform = `scaleX(${goblin.hp / stats.hp})`;
  }

  private create(goblin: Goblin) {
    const { kind, stats } = goblin;
    if (!this.parts.has(kind)) this.parts.set(kind, assemble(GOBLINS[kind]));
    const character = new Character(this.parts.get(kind)!, this.scene);
    character.root.scale.setScalar(stats.scale);
    const bar = document.createElement('div');
    bar.className = 'enemy-health';
    bar.append(document.createElement('i'));
    this.overlay.append(bar);
    const figure = { character, bar };
    this.figures.set(goblin, figure);
    return figure;
  }

  /** Ponto do mundo em pixels da tela, ou null se estiver atrás da câmera. */
  private project(x: number, y: number, z: number) {
    const p = this.point.set(x, y, z).project(this.camera);
    if (p.z > 1) return null;
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (0.5 - p.y * 0.5) * innerHeight };
  }
}
