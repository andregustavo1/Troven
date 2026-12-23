import { createNoise2D, type NoiseFunction2D } from 'simplex-noise';
import { Block, CHUNK, HEIGHT, SEA, VOLUME, blockIndex } from './blocks';

export type Biome = 'planície' | 'floresta' | 'outono' | 'deserto' | 'neve';

/** Um candidato a árvore por célula deste tamanho. */
const TREE_CELL = 6;
/** Maior distância horizontal entre o tronco e uma folha. */
const TREE_REACH = 3;

const TREE_CHANCE: Record<Biome, number> = {
  planície: 0.1,
  floresta: 0.75,
  outono: 0.6,
  deserto: 0.12,
  neve: 0.35,
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Geração determinística: tudo é função de (seed, coordenada), então cada chunk
 * é gerado sozinho, em qualquer ordem, e as bordas sempre combinam.
 */
export class Terrain {
  private readonly shape: NoiseFunction2D;
  private readonly detail: NoiseFunction2D;
  private readonly climate: NoiseFunction2D;

  constructor(readonly seed: number) {
    const random = mulberry32(seed);
    this.shape = createNoise2D(random);
    this.detail = createNoise2D(random);
    this.climate = createNoise2D(random);
  }

  /** Valor pseudoaleatório em [0, 1) para uma coordenada. */
  private hash(x: number, z: number, salt: number): number {
    let h = this.seed ^ Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(salt, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    h = Math.imul(h ^ (h >>> 16), 2246822519);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }

  /** Quantidade de blocos sólidos na coluna; o topo do chão fica em y = altura. */
  height(x: number, z: number): number {
    const continent = this.shape(x / 620, z / 620) * 0.75 + this.shape(x / 230 + 91, z / 230) * 0.25;
    const land = smooth(-0.55, 0.25, continent);
    const hills = this.detail(x / 95, z / 95) * 0.7 + this.detail(x / 38, z / 38 + 57) * 0.3;
    const ridge = 1 - Math.abs(this.shape(x / 190, z / 190 + 313));
    const mountains = smooth(0.15, 0.7, this.shape(x / 480 - 77, z / 480)) * land;
    const h = 11 + land * 17 + hills * (2 + land * 4) + ridge * ridge * mountains * 36;
    return Math.max(2, Math.min(HEIGHT - 16, Math.floor(h)));
  }

  biome(x: number, z: number): Biome {
    // O ruído fino desfaz a linha reta na fronteira entre biomas.
    const jitter = this.detail(x / 14, z / 14) * 0.03;
    const temperature = this.climate(x / 760, z / 760) + jitter;
    const moisture = this.climate(x / 520 + 400, z / 520 - 400) + jitter;
    if (temperature > 0.42) return 'deserto';
    if (temperature < -0.45) return 'neve';
    if (moisture > 0.4) return 'outono';
    return moisture > -0.1 ? 'floresta' : 'planície';
  }

  /** Procura, em espiral a partir da origem, um ponto em terra firme. */
  findSpawn(): { x: number; z: number } {
    for (let radius = 0; radius < 4000; radius += 16) {
      const steps = Math.max(1, Math.floor(radius / 8));
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const x = Math.round(Math.cos(angle) * radius);
        const z = Math.round(Math.sin(angle) * radius);
        const h = this.height(x, z);
        if (h > SEA + 2 && h < SEA + 14) return { x, z };
      }
    }
    return { x: 0, z: 0 };
  }

  /** Volume do chunk (cx, cz), incluindo 1 bloco de borda dos vizinhos. */
  generate(cx: number, cz: number): Uint8Array<ArrayBuffer> {
    const blocks = new Uint8Array(VOLUME);
    const ox = cx * CHUNK;
    const oz = cz * CHUNK;
    for (let z = -1; z <= CHUNK; z++) {
      for (let x = -1; x <= CHUNK; x++) this.fillColumn(blocks, x, z, ox + x, oz + z);
    }
    const from = (o: number) => Math.floor((o - 1 - TREE_REACH) / TREE_CELL);
    const to = (o: number) => Math.floor((o + CHUNK + TREE_REACH) / TREE_CELL);
    for (let tz = from(oz); tz <= to(oz); tz++) {
      for (let tx = from(ox); tx <= to(ox); tx++) this.plantTree(blocks, tx, tz, ox, oz);
    }
    return blocks;
  }

  private fillColumn(blocks: Uint8Array, x: number, z: number, wx: number, wz: number) {
    const h = this.height(wx, wz);
    const biome = this.biome(wx, wz);
    const edge = this.detail(wx / 20, wz / 20) * 4;
    let top: number = Block.Grass;
    let under: number = Block.Dirt;
    if (biome === 'deserto') [top, under] = [Block.Sand, Block.Sandstone];
    else if (biome === 'neve' || h > 62 + edge) top = Block.Snow;
    else if (h > 50 + edge) top = under = Block.Stone;
    else if (biome === 'outono') top = Block.DryGrass;
    if (h <= SEA + 1) top = under = Block.Sand;
    for (let y = 0; y < h; y++) {
      const depth = h - 1 - y;
      blocks[blockIndex(x, y, z)] = depth === 0 ? top : depth < 4 ? under : Block.Stone;
    }
  }

  private plantTree(blocks: Uint8Array, cellX: number, cellZ: number, ox: number, oz: number) {
    const wx = cellX * TREE_CELL + Math.floor(this.hash(cellX, cellZ, 1) * TREE_CELL);
    const wz = cellZ * TREE_CELL + Math.floor(this.hash(cellX, cellZ, 2) * TREE_CELL);
    const biome = this.biome(wx, wz);
    if (this.hash(cellX, cellZ, 3) > TREE_CHANCE[biome]) return;
    const ground = this.height(wx, wz);
    if (ground <= SEA + 1 || ground > 50) return;

    const size = this.hash(cellX, cellZ, 4);
    const put = (dx: number, y: number, dz: number, block: number) => {
      const x = wx + dx - ox;
      const z = wz + dz - oz;
      if (x < -1 || x > CHUNK || z < -1 || z > CHUNK || y >= HEIGHT) return;
      const i = blockIndex(x, y, z);
      if (blocks[i] === Block.Air) blocks[i] = block;
    };
    const disc = (y: number, radius: number, block: number) => {
      const r = Math.min(TREE_REACH, Math.ceil(radius));
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dz * dz <= radius * radius) put(dx, y, dz, block);
        }
      }
    };

    if (biome === 'deserto') {
      const tall = 3 + Math.floor(size * 3);
      for (let y = 0; y < tall; y++) put(0, ground + y, 0, Block.Cactus);
      put(1, ground + 2, 0, Block.Cactus);
      put(2, ground + 2, 0, Block.Cactus);
      put(2, ground + 3, 0, Block.Cactus);
      return;
    }

    if (biome === 'neve') {
      const tall = 8 + Math.floor(size * 4);
      for (let y = 0; y < tall - 1; y++) put(0, ground + y, 0, Block.Wood);
      for (let y = 3; y <= tall; y++) {
        const taper = (tall - y) / (tall - 3);
        disc(ground + y, taper * 2.4 + (y % 2) * 0.8, Block.PineLeaves);
      }
      return;
    }

    const trunk = 5 + Math.floor(size * 3);
    const radius = 2.4 + size * 0.7;
    const leaves = biome === 'outono' ? Block.AutumnLeaves : Block.Leaves;
    for (let y = 0; y < trunk; y++) put(0, ground + y, 0, Block.Wood);
    for (let dy = -2; dy <= 3; dy++) {
      const slice = radius * radius - dy * dy;
      if (slice > 0) disc(ground + trunk + dy, Math.sqrt(slice), leaves);
    }
  }
}
