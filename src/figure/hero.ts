import * as THREE from 'three';
import { toGeometry } from '../world/geometry';
import { meshVoxels } from '../world/mesher';
import type { BoneName } from './skeleton';

/** Lado de cada cubo do corpo, nas unidades do esqueleto. */
const CUBE = 2.75;
/** Um pouco menor, para o cabo não coincidir com as faces das mãos. */
const SWORD_CUBE = 2.2;
/** A animação encolhe a cabeça; isto deixa os cubos dela iguais aos do corpo. */
const HEAD_CUBE = CUBE / 0.9;

const COLORS: Record<string, number> = {
  H: 0x9a5a2c, // cabelo
  S: 0xf2b990, // pele
  E: 0x0c0c0c, // olhos
  T: 0x3d7cc9, // túnica
  B: 0x4a2a17, // cinto e botas
  G: 0xf2c14e, // fivela
  P: 0x565b6b, // calça
  M: 0xc9ced6, // lâmina
  D: 0x2e2e33, // cabo
};

/**
 * Peças desenhadas em camadas, de cima para baixo. Em cada camada, a primeira
 * linha é a frente e as letras vão da esquerda para a direita do personagem.
 */
type Layers = string[][];

const HEAD: Layers = [
  ['.HH..', '..HH.', '.....'],
  ['HHHHH', 'HHHHH', 'HHHHH'],
  ['SESES', 'HSSSH', 'HHHHH'],
  ['SSSSS', 'SSSSS', 'HHHHH'],
];
const CHEST: Layers = [
  ['TSST', 'TTTT'],
  ['TTTT', 'TTTT'],
];
const BELT: Layers = [['BGGB', 'BBBB']];
const ARM: Layers = [['T'], ['S']];
const LEG: Layers = [['P'], ['B']];
const SWORD: Layers = [
  ...Array.from({ length: 6 }, () => ['.', 'M', '.']),
  ['D', 'D', 'D'],
  ...Array.from({ length: 3 }, () => ['.', 'D', '.']),
];

/** Altura da lâmina no eixo da espada, para o rastro do golpe. */
export const BLADE = { base: 4.5, tip: 17.8 };

export type FigureParts = Partial<Record<BoneName, THREE.BufferGeometry>>;

/** Malha centrada em x/y, com a base em `bottom`. */
function build(layers: Layers, cube: number, bottom: number, y = 0) {
  const size = [layers[0][0].length, layers[0].length, layers.length] as const;
  const at = (i: number, j: number, k: number) =>
    layers[size[2] - 1 - k]?.[size[1] - 1 - j]?.[i] ?? '.';
  const color = new THREE.Color();
  const mesh = meshVoxels(
    size,
    (i, j, k) => at(i, j, k) !== '.',
    (i, j, k, out) => {
      const letter = at(i, j, k);
      color.setHex(COLORS[letter]);
      // Cada cubo tem um tom próprio; os olhos ficam pretos puros.
      const noise = (Math.imul(i * 73 + j * 151 + k * 283 + 7, 0x5bd1e995) >>> 24) / 255;
      const tint = letter === 'E' ? 1 : 0.66 + noise * 0.34;
      out[0] = color.r * 255 * tint;
      out[1] = color.g * 255 * tint;
      out[2] = color.b * 255 * tint;
      out[3] = 255;
    },
  );
  const { positions } = mesh;
  const scaled = new Float32Array((positions.length / 4) * 3);
  for (let i = 0, o = 0; i < positions.length; i += 4) {
    scaled[o++] = (positions[i] - size[0] / 2) * cube;
    scaled[o++] = (positions[i + 1] - size[1] / 2) * cube + y;
    scaled[o++] = positions[i + 2] * cube + bottom;
  }
  return toGeometry(mesh).setAttribute('position', new THREE.BufferAttribute(scaled, 3));
}

/** O herói: cada peça já posicionada em relação ao seu osso. */
export function createHero(): FigureParts {
  const arm = build(ARM, CUBE, -CUBE);
  const leg = build(LEG, CUBE, -2);
  return {
    head: build(HEAD, HEAD_CUBE, -4.2, 2),
    chest: build(CHEST, CUBE, 0.25),
    belt: build(BELT, CUBE, -0.5),
    handL: arm,
    handR: arm,
    footL: leg,
    footR: leg,
    main: build(SWORD, SWORD_CUBE, -4.2),
  };
}
