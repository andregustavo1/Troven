import * as THREE from 'three';
import { Block, CHUNK, HEIGHT, blockIndex } from './blocks';
import type { ChunkRequest, ChunkResult } from './chunk.worker';
import { createWorldMaterial } from './material';

interface Chunk {
  cx: number;
  cz: number;
  blocks: Uint8Array;
  mesh: THREE.Mesh;
}

/** Envios de geometria para a GPU por quadro, para não travar ao andar. */
const UPLOADS_PER_FRAME = 2;
const JOBS_PER_WORKER = 2;

const key = (cx: number, cz: number) => `${cx},${cz}`;

/** Mantém carregados os chunks em volta do jogador. */
export class World {
  readonly group = new THREE.Group();
  private readonly chunks = new Map<string, Chunk>();
  private readonly pending = new Set<string>();
  private readonly ready: ChunkResult[] = [];
  private readonly workers: { worker: Worker; jobs: number }[] = [];
  private readonly look = createWorldMaterial();
  private readonly offsets: { dx: number; dz: number }[] = [];
  private centerX = 0;
  private centerZ = 0;

  constructor(private readonly seed: number, readonly radius: number) {
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dz * dz <= radius * radius) this.offsets.push({ dx, dz });
      }
    }
    this.offsets.sort((a, b) => a.dx ** 2 + a.dz ** 2 - (b.dx ** 2 + b.dz ** 2));

    const count = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
    for (let i = 0; i < count; i++) {
      const worker = new Worker(new URL('./chunk.worker.ts', import.meta.url), { type: 'module' });
      const slot = { worker, jobs: 0 };
      worker.onmessage = ({ data }: MessageEvent<ChunkResult>) => {
        slot.jobs--;
        this.ready.push(data);
      };
      this.workers.push(slot);
    }
  }

  get loaded() {
    return this.chunks.size;
  }

  /** Distância da câmera ao jogador; a vegetação no meio do caminho some. */
  set viewDistance(value: number) {
    this.look.viewDistance.value = value;
  }

  update(x: number, z: number) {
    this.centerX = Math.floor(x / CHUNK);
    this.centerZ = Math.floor(z / CHUNK);

    for (let n = 0; n < UPLOADS_PER_FRAME && this.ready.length; ) {
      const result = this.ready.shift()!;
      this.pending.delete(key(result.cx, result.cz));
      if (!this.inRange(result.cx, result.cz)) continue;
      this.add(result);
      n++;
    }
    for (const [k, chunk] of this.chunks) {
      if (this.inRange(chunk.cx, chunk.cz)) continue;
      this.group.remove(chunk.mesh);
      chunk.mesh.geometry.dispose();
      this.chunks.delete(k);
    }
    this.request();
  }

  /** Verdadeiro quando já dá para pisar em (x, z). */
  hasChunkAt(x: number, z: number) {
    return this.chunks.has(key(Math.floor(x / CHUNK), Math.floor(z / CHUNK)));
  }

  /** Fração carregada dos chunks num raio pequeno em volta do jogador. */
  progress(radius: number) {
    const near = this.offsets.filter(({ dx, dz }) => dx * dx + dz * dz <= radius * radius);
    const done = near.filter(({ dx, dz }) => this.chunks.has(key(this.centerX + dx, this.centerZ + dz)));
    return done.length / near.length;
  }

  /** Chunks ainda não carregados contam como parede. */
  isSolid = (x: number, y: number, z: number): boolean => this.blockAt(x, y, z) !== Block.Air;

  /** Só o terreno barra a câmera; ela atravessa árvores para não grudar no jogador. */
  blocksCamera = (x: number, y: number, z: number): boolean => {
    const block = this.blockAt(x, y, z);
    return block !== Block.Air && block < Block.Wood;
  };

  private blockAt(x: number, y: number, z: number): number {
    if (y < 0) return Block.Stone;
    if (y >= HEIGHT) return Block.Air;
    const cx = Math.floor(x / CHUNK);
    const cz = Math.floor(z / CHUNK);
    const chunk = this.chunks.get(key(cx, cz));
    return chunk ? chunk.blocks[blockIndex(x - cx * CHUNK, y, z - cz * CHUNK)] : Block.Stone;
  }

  /** Folga de 1 chunk para não recarregar quem anda em cima da fronteira. */
  private inRange(cx: number, cz: number) {
    return (cx - this.centerX) ** 2 + (cz - this.centerZ) ** 2 <= (this.radius + 1) ** 2;
  }

  private request() {
    for (const { dx, dz } of this.offsets) {
      const cx = this.centerX + dx;
      const cz = this.centerZ + dz;
      const k = key(cx, cz);
      if (this.chunks.has(k) || this.pending.has(k)) continue;
      const slot = this.workers.reduce((a, b) => (b.jobs < a.jobs ? b : a));
      if (slot.jobs >= JOBS_PER_WORKER) return;
      slot.jobs++;
      this.pending.add(k);
      slot.worker.postMessage({ seed: this.seed, cx, cz } satisfies ChunkRequest);
    }
  }

  private add({ cx, cz, blocks, mesh: data }: ChunkResult) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 4));
    geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals, 4, true));
    geometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 4, true));
    geometry.setIndex(new THREE.BufferAttribute(data.indices, 1));
    const half = CHUNK / 2;
    geometry.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(half, data.top / 2, half),
      Math.hypot(half, data.top / 2, half),
    );
    const mesh = new THREE.Mesh(geometry, this.look.material);
    mesh.position.set(cx * CHUNK, 0, cz * CHUNK);
    mesh.updateMatrixWorld();
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    this.chunks.set(key(cx, cz), { cx, cz, blocks, mesh });
  }
}
