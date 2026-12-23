export type Color = readonly [number, number, number];
type Size = [number, number, number];

/** Voxels prontos para virar malha; cor sRGB ou `null` para vazio. */
export interface Segment {
  size: Size;
  cells: (Cell | null)[];
}
interface Cell {
  color: Color;
  /** `hollow` abre um buraco no que está embaixo; `keep` impede ser coberto. */
  kind: 'filled' | 'hollow' | 'keep';
}

/** Cores que os modelos deixam em aberto, indicadas pelos primeiros índices da paleta. */
export interface Materials {
  skin: Color;
  hair: Color;
  eyeDark: Color;
  eyeLight: Color;
  skinDark: Color;
  skinLight: Color;
  eyeWhite: Color;
}

interface VoxFile {
  size: Size;
  /** x, y, z e índice de cor (já em base zero), por voxel. */
  voxels: Uint8Array;
  palette: Uint8Array;
}

/** Lê o primeiro modelo de um arquivo do MagicaVoxel. */
export function parseVox(buffer: ArrayBuffer): VoxFile {
  const view = new DataView(buffer);
  const tag = (at: number) => String.fromCharCode(...new Uint8Array(buffer, at, 4));
  if (tag(0) !== 'VOX ') throw new Error('Arquivo .vox inválido');
  let size: Size | undefined;
  let voxels: Uint8Array | undefined;
  let palette: Uint8Array | undefined;
  // 8 bytes de cabeçalho + 12 do bloco MAIN, que contém os demais.
  for (let at = 20; at < buffer.byteLength; ) {
    const data = at + 12;
    switch (tag(at)) {
      case 'SIZE':
        size ??= [0, 4, 8].map((o) => view.getInt32(data + o, true)) as Size;
        break;
      case 'XYZI':
        voxels ??= new Uint8Array(buffer, data + 4, view.getInt32(data, true) * 4).map((v, i) =>
          i % 4 === 3 ? v - 1 : v,
        );
        break;
      case 'RGBA':
        palette = new Uint8Array(buffer, data, 1024);
        break;
    }
    at = data + view.getInt32(at + 4, true) + view.getInt32(at + 8, true);
  }
  if (!size || !voxels || !palette) throw new Error('Arquivo .vox incompleto');
  return { size, voxels, palette };
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** Tinge só os tons de cinza, que é como o Veloren marca as partes recoloríveis. */
function recolorGrey(rgb: Color, tint: Color): Color {
  if (rgb[0] !== rgb[1] || rgb[1] !== rgb[2]) return rgb;
  const mix = (i: number) =>
    Math.floor(Math.min(1, toSrgb(toLinear(rgb[i] / 178) * toLinear(tint[i] / 255))) * 255);
  return [mix(0), mix(1), mix(2)];
}

export function toSegment(
  { size, voxels, palette }: VoxFile,
  options: { materials?: Materials; tint?: Color; flipped?: boolean } = {},
): Segment {
  const { materials: m, tint, flipped } = options;
  const special: (Color | undefined)[] = m
    ? [m.skin, m.hair, m.eyeDark, m.eyeLight, m.skinDark, m.skinLight, undefined, m.eyeWhite]
    : [];
  const cells: (Cell | null)[] = new Array(size[0] * size[1] * size[2]).fill(null);
  for (let i = 0; i < voxels.length; i += 4) {
    const index = voxels[i + 3];
    const x = flipped ? size[0] - 1 - voxels[i] : voxels[i];
    let color = special[index];
    if (!color) {
      const own: Color = [palette[index * 4], palette[index * 4 + 1], palette[index * 4 + 2]];
      color = tint ? recolorGrey(own, tint) : own;
    }
    const kind = index === 16 ? 'hollow' : index >= 17 && index < 22 ? 'keep' : 'filled';
    cells[x + size[0] * (voxels[i + 1] + size[1] * voxels[i + 2])] = { color, kind };
  }
  return { size, cells };
}

/** Sobrepõe segmentos (os últimos por cima) e devolve também o canto mínimo. */
export function unite(parts: { segment: Segment; at: Size }[]): { segment: Segment; min: Size } {
  const axes = [0, 1, 2] as const;
  const min = axes.map((a) => Math.min(...parts.map((p) => p.at[a]))) as Size;
  const size = axes.map(
    (a) => Math.max(...parts.map((p) => p.at[a] + p.segment.size[a])) - min[a],
  ) as Size;
  const cells: (Cell | null)[] = new Array(size[0] * size[1] * size[2]).fill(null);
  for (const { segment, at } of parts) {
    const [sx, sy] = segment.size;
    segment.cells.forEach((cell, i) => {
      if (!cell) return;
      const x = (i % sx) + at[0] - min[0];
      const y = (Math.floor(i / sx) % sy) + at[1] - min[1];
      const z = Math.floor(i / (sx * sy)) + at[2] - min[2];
      const target = x + size[0] * (y + size[1] * z);
      if (cells[target]?.kind === 'keep') return;
      cells[target] = cell.kind === 'hollow' ? null : cell;
    });
  }
  return { segment: { size, cells }, min };
}
