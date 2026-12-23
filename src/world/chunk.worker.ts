import { meshChunk, type MeshData } from './mesher';
import { Terrain } from './terrain';

export interface ChunkRequest {
  seed: number;
  cx: number;
  cz: number;
}
export interface ChunkResult {
  cx: number;
  cz: number;
  blocks: Uint8Array<ArrayBuffer>;
  mesh: MeshData;
}

let terrain: Terrain | undefined;

self.onmessage = ({ data }: MessageEvent<ChunkRequest>) => {
  const { seed, cx, cz } = data;
  if (terrain?.seed !== seed) terrain = new Terrain(seed);
  const blocks = terrain.generate(cx, cz);
  const mesh = meshChunk(blocks, cx, cz);
  const result: ChunkResult = { cx, cz, blocks, mesh };
  self.postMessage(result, {
    transfer: [blocks, mesh.positions, mesh.normals, mesh.colors, mesh.indices].map((a) => a.buffer),
  });
};
