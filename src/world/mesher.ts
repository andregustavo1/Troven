import { BLOCK_COLORS, Block, CHUNK, HEIGHT, PAD, blockIndex } from './blocks';

export interface MeshData {
  /** 4 componentes por vértice (o 4º é só alinhamento, exigido pela GPU). */
  positions: Uint8Array<ArrayBuffer>;
  normals: Int8Array<ArrayBuffer>;
  /** RGB linear; alfa 0 marca vegetação (ver `material.ts`). */
  colors: Uint8Array<ArrayBuffer>;
  indices: Uint32Array<ArrayBuffer>;
  /** Altura do bloco mais alto do chunk. */
  top: number;
}

/** Normal, canto e os dois eixos do plano; u × v = normal, logo a face é anti-horária. */
const FACES = [
  { n: [1, 0, 0], o: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { n: [-1, 0, 0], o: [0, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], o: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { n: [0, -1, 0], o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], o: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], o: [0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] },
];
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Brilho por nível de oclusão: 0 = canto fechado, 3 = aberto. */
const OCCLUSION = [0.5, 0.68, 0.84, 1];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LINEAR = BLOCK_COLORS.map((hex) =>
  [16, 8, 0].map((shift) => toLinear(((hex >> shift) & 255) / 255) * 255),
);

/** Cor linear (0–255) e alfa do voxel; `out` é reaproveitado entre chamadas. */
type Paint = (x: number, y: number, z: number, out: number[]) => void;

/** Gera só as faces expostas, com cor por voxel e oclusão ambiente nos vértices. */
export function meshVoxels(
  [sizeX, sizeY, sizeZ]: readonly [number, number, number],
  solid: (x: number, y: number, z: number) => boolean,
  paint: Paint,
): Omit<MeshData, 'top'> {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const solidity = (x: number, y: number, z: number) => (solid(x, y, z) ? 1 : 0);

  const ao = [0, 0, 0, 0];
  const color = [0, 0, 0, 0];
  for (let y = 0; y < sizeY; y++) {
    for (let z = 0; z < sizeZ; z++) {
      for (let x = 0; x < sizeX; x++) {
        if (!solid(x, y, z)) continue;
        paint(x, y, z, color);

        for (const { n, o, u, v } of FACES) {
          const nx = x + n[0];
          const ny = y + n[1];
          const nz = z + n[2];
          if (solid(nx, ny, nz)) continue;
          const base = positions.length / 4;
          for (let c = 0; c < 4; c++) {
            const [a, b] = CORNERS[c];
            const su = a * 2 - 1;
            const sv = b * 2 - 1;
            const s1 = solidity(nx + u[0] * su, ny + u[1] * su, nz + u[2] * su);
            const s2 = solidity(nx + v[0] * sv, ny + v[1] * sv, nz + v[2] * sv);
            const s3 = solidity(
              nx + u[0] * su + v[0] * sv,
              ny + u[1] * su + v[1] * sv,
              nz + u[2] * su + v[2] * sv,
            );
            ao[c] = s1 && s2 ? 0 : 3 - s1 - s2 - s3;
            const light = OCCLUSION[ao[c]];
            positions.push(
              x + o[0] + u[0] * a + v[0] * b,
              y + o[1] + u[1] * a + v[1] * b,
              z + o[2] + u[2] * a + v[2] * b,
              0,
            );
            normals.push(n[0] * 127, n[1] * 127, n[2] * 127, 0);
            colors.push(color[0] * light, color[1] * light, color[2] * light, color[3]);
          }
          // Escolhe a diagonal que evita o degradê torto da oclusão.
          if (ao[0] + ao[2] >= ao[1] + ao[3]) {
            indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
          } else {
            indices.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
          }
        }
      }
    }
  }

  return {
    positions: new Uint8Array(positions),
    normals: new Int8Array(normals),
    colors: new Uint8Array(colors),
    indices: new Uint32Array(indices),
  };
}

export function meshChunk(blocks: Uint8Array, cx: number, cz: number): MeshData {
  let top = 0;
  for (let i = blocks.length - 1; i >= 0; i--) {
    if (blocks[i]) {
      top = Math.floor(i / (PAD * PAD)) + 1;
      break;
    }
  }
  const mesh = meshVoxels(
    [CHUNK, top, CHUNK],
    (x, y, z) => y < 0 || (y < HEIGHT && blocks[blockIndex(x, y, z)] !== 0),
    (x, y, z, out) => {
      const block = blocks[blockIndex(x, y, z)];
      const wx = x + cx * CHUNK;
      const wz = z + cz * CHUNK;
      const noise = Math.imul(wx * 73856093 ^ y * 19349663 ^ wz * 83492791, 0x5bd1e995) >>> 24;
      const tint = 0.9 + (noise / 255) * 0.1;
      for (let i = 0; i < 3; i++) out[i] = LINEAR[block][i] * tint;
      out[3] = block >= Block.Wood ? 0 : 255;
    },
  );
  return { ...mesh, top };
}
