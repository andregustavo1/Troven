import * as THREE from 'three';
import { toGeometry } from '../world/geometry';
import { meshVoxels } from '../world/mesher';

export const EYE = 0x0b0b0b;
export const SKIN = 0xf3bd94;

/** Um índice ou um intervalo fechado de cubos. */
type Span = number | readonly [from: number, to: number];

const range = (s: Span) => (typeof s === 'number' ? ([s, s] as const) : s);

/** Quanto o tom de cada cubo varia, de 0 (liso) a 1. */
function variation(color: number) {
  if (color === EYE) return 0;
  return color === SKIN ? 0.08 : 0.26;
}

/**
 * Peça feita de caixas de cubos coloridos. x cresce para a direita do
 * personagem, y para trás (0 é a frente do corpo) e z para cima.
 */
export class Vox {
  private readonly cells = new Map<string, { at: [number, number, number]; color: number }>();

  /** Pinta uma caixa, por cima do que já estiver lá. */
  box(x: Span, y: Span, z: Span, color: number) {
    const [x0, x1] = range(x);
    const [y0, y1] = range(y);
    const [z0, z1] = range(z);
    for (let i = x0; i <= x1; i++) {
      for (let j = y0; j <= y1; j++) {
        for (let k = z0; k <= z1; k++) this.cells.set(`${i},${j},${k}`, { at: [i, j, k], color });
      }
    }
    return this;
  }

  /** Veste `other` por cima desta peça. */
  wear(other: Vox | undefined) {
    other?.cells.forEach((cell, key) => this.cells.set(key, cell));
    return this;
  }

  color(x: number, y: number, z: number) {
    return this.cells.get(`${x},${y},${z}`)?.color;
  }

  /**
   * Malha nos eixos do esqueleto (y para a frente). `center` é o ponto da grade
   * que fica no eixo do osso e `bottom` é a altura da base de z = 0.
   */
  geometry(cube: number, center: readonly [number, number], bottom: number, forward = 0) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const { at } of this.cells.values()) {
      at.forEach((v, axis) => {
        min[axis] = Math.min(min[axis], v);
        max[axis] = Math.max(max[axis], v);
      });
    }
    const cell = (i: number, j: number, k: number) => this.color(min[0] + i, max[1] - j, min[2] + k);
    const rgb = new THREE.Color();
    const mesh = meshVoxels(
      [max[0] - min[0] + 1, max[1] - min[1] + 1, max[2] - min[2] + 1],
      (i, j, k) => cell(i, j, k) !== undefined,
      (i, j, k, out) => {
        const color = cell(i, j, k)!;
        rgb.setHex(color);
        const seed = (min[0] + i) * 73 + (max[1] - j) * 151 + (min[2] + k) * 283 + 7;
        const noise = (Math.imul(Math.imul(seed, 0x5bd1e995) ^ 0x3f1, 0x1b873593) >>> 24) / 255;
        const tone = 255 * (1 - variation(color) * noise);
        out[0] = rgb.r * tone;
        out[1] = rgb.g * tone;
        out[2] = rgb.b * tone;
        out[3] = 255;
      },
    );
    const { positions } = mesh;
    const placed = new Float32Array((positions.length / 4) * 3);
    for (let i = 0, o = 0; i < positions.length; i += 4) {
      placed[o++] = (positions[i] + min[0] - center[0]) * cube;
      placed[o++] = (positions[i + 1] - max[1] - 1 + center[1]) * cube + forward;
      placed[o++] = (positions[i + 2] + min[2]) * cube + bottom;
    }
    return toGeometry(mesh).setAttribute('position', new THREE.BufferAttribute(placed, 3));
  }
}
