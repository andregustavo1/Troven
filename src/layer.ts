import type { Plot } from './penguin';

type Cell = string | undefined;

const SIZE = 64;
const ORIGIN_X = SIZE / 2;
const ORIGIN_Y = 46;

/** Folha onde o sprite é montado para depois girar sem perder a cara de pixel art. */
export class Layer {
  private cells: Cell[] = new Array(SIZE * SIZE);

  clear() {
    this.cells.fill(undefined);
  }

  set: Plot = (x, y, color) => {
    const cx = x + ORIGIN_X;
    const cy = y + ORIGIN_Y;
    if (cx >= 0 && cx < SIZE && cy >= 0 && cy < SIZE) this.cells[cy * SIZE + cx] = color;
  };

  /**
   * Gira no sentido horário em torno de (0, pivotY). Amplia 4x seguindo os contornos antes
   * de amostrar, o que evita os buracos e serrilhados de girar a grade original.
   */
  rotate(angle: number, pivotY: number, plot: Plot) {
    const big = scale2x(scale2x(this.cells, SIZE), SIZE * 2);
    const width = SIZE * 4;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const reach = 26;
    const centerY = Math.round(pivotY);
    for (let y = -reach; y < reach; y++) {
      for (let x = -reach; x < reach; x++) {
        const dx = x + 0.5;
        const dy = y + 0.5;
        const sx = Math.floor((dx * cos + dy * sin + ORIGIN_X) * 4);
        const sy = Math.floor((dy * cos - dx * sin + centerY + ORIGIN_Y) * 4);
        if (sx < 0 || sy < 0 || sx >= width || sy >= width) continue;
        const color = big[sy * width + sx];
        if (color) plot(x, y + centerY, color);
      }
    }
  }
}

/** Dobra a resolução arredondando as diagonais (algoritmo Scale2x). */
export function scale2x(src: Cell[], size: number): Cell[] {
  const out: Cell[] = new Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const p = src[i];
      const up = y > 0 ? src[i - size] : undefined;
      const down = y < size - 1 ? src[i + size] : undefined;
      const left = x > 0 ? src[i - 1] : undefined;
      const right = x < size - 1 ? src[i + 1] : undefined;
      const corner = up !== down && left !== right;
      const o = (y * size * 2 + x) * 2;
      out[o] = corner && left === up ? up : p;
      out[o + 1] = corner && up === right ? right : p;
      out[o + size * 2] = corner && left === down ? left : p;
      out[o + size * 2 + 1] = corner && down === right ? right : p;
    }
  }
  return out;
}
