/** Dimensões de um chunk, em blocos. */
export const CHUNK = 32;
export const HEIGHT = 96;
/** Blocos com y < SEA e sem terreno ficam debaixo d'água. */
export const SEA = 22;

/** O volume tem 1 bloco de borda em x/z para o mesher enxergar os vizinhos. */
export const PAD = CHUNK + 2;
export const VOLUME = PAD * PAD * HEIGHT;

/** Índice no volume; x e z vão de -1 a CHUNK (inclusive). */
export const blockIndex = (x: number, y: number, z: number) =>
  x + 1 + (z + 1) * PAD + y * PAD * PAD;

/** De `Wood` em diante é vegetação; ids de terreno vêm antes. */
export const Block = {
  Air: 0,
  Grass: 1,
  DryGrass: 2,
  Dirt: 3,
  Stone: 4,
  Sand: 5,
  Sandstone: 6,
  Snow: 7,
  Wood: 8,
  Leaves: 9,
  AutumnLeaves: 10,
  PineLeaves: 11,
  Cactus: 12,
} as const;

/** Cor sRGB de cada bloco, na ordem dos ids de `Block`. */
export const BLOCK_COLORS: readonly number[] = [
  0x000000, 0x6fc04a, 0xb5bf4f, 0x8f6440, 0x8c929b, 0xeed79a, 0xd0a468, 0xf3f8ff,
  0x7a5233, 0x4da33f, 0xe08a35, 0x2f7d55, 0x4f9a4a,
];
