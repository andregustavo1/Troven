import { describe, expect, it } from 'vitest';
import { CHUNK, HEIGHT, SEA, VOLUME, blockIndex } from '../src/world/blocks';
import { meshChunk } from '../src/world/mesher';
import { Terrain } from '../src/world/terrain';

describe('Terrain', () => {
  it('é determinístico por seed', () => {
    expect(new Terrain(7).generate(3, -2)).toEqual(new Terrain(7).generate(3, -2));
    expect(new Terrain(7).generate(3, -2)).not.toEqual(new Terrain(8).generate(3, -2));
  });

  it('gera bordas idênticas em chunks vizinhos, árvores inclusive', () => {
    const terrain = new Terrain(42);
    for (let c = -4; c < 4; c++) {
      const a = terrain.generate(c, c);
      const right = terrain.generate(c + 1, c);
      const front = terrain.generate(c, c + 1);
      let mismatches = 0;
      for (let y = 0; y < HEIGHT; y++) {
        for (let i = 0; i < CHUNK; i++) {
          if (a[blockIndex(CHUNK, y, i)] !== right[blockIndex(0, y, i)]) mismatches++;
          if (a[blockIndex(CHUNK - 1, y, i)] !== right[blockIndex(-1, y, i)]) mismatches++;
          if (a[blockIndex(i, y, CHUNK)] !== front[blockIndex(i, y, 0)]) mismatches++;
        }
      }
      expect(mismatches).toBe(0);
    }
  });

  it('nasce em terra firme', () => {
    for (let seed = 0; seed < 30; seed++) {
      const terrain = new Terrain(seed);
      const { x, z } = terrain.findSpawn();
      expect(terrain.height(x, z)).toBeGreaterThan(SEA);
    }
  });
});

describe('meshChunk', () => {
  const withBlocks = (...cells: [number, number, number][]) => {
    const blocks = new Uint8Array(VOLUME);
    for (const [x, y, z] of cells) blocks[blockIndex(x, y, z)] = 1;
    return meshChunk(blocks, 0, 0);
  };
  const faces = (mesh: { indices: Uint32Array }) => mesh.indices.length / 6;

  it('descarta as faces escondidas', () => {
    expect(faces(withBlocks([5, 5, 5]))).toBe(6);
    expect(faces(withBlocks([5, 5, 5], [6, 5, 5]))).toBe(10);
  });

  it('usa a borda só para esconder faces, sem desenhá-la', () => {
    expect(faces(withBlocks([-1, 5, 5]))).toBe(0);
    expect(faces(withBlocks([0, 5, 5], [-1, 5, 5]))).toBe(5);
  });

  it('orienta os triângulos para fora', () => {
    const { positions: p, normals: n, indices } = withBlocks([5, 5, 5]);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [indices[i] * 4, indices[i + 1] * 4, indices[i + 2] * 4];
      const u = [0, 1, 2].map((k) => p[b + k] - p[a + k]);
      const v = [0, 1, 2].map((k) => p[c + k] - p[a + k]);
      const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      expect(cross[0] * n[a] + cross[1] * n[a + 1] + cross[2] * n[a + 2]).toBeGreaterThan(0);
    }
  });
});
