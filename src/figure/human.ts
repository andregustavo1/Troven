import * as THREE from 'three';
import beltUrl from '../assets/veloren/belt.vox?url';
import chestUrl from '../assets/veloren/chest.vox?url';
import eyesUrl from '../assets/veloren/eyes.vox?url';
import footUrl from '../assets/veloren/foot.vox?url';
import hairUrl from '../assets/veloren/hair.vox?url';
import handUrl from '../assets/veloren/hand.vox?url';
import headUrl from '../assets/veloren/head.vox?url';
import pantsUrl from '../assets/veloren/pants.vox?url';
import swordUrl from '../assets/veloren/sword.vox?url';
import { toGeometry } from '../world/geometry';
import { meshVoxels } from '../world/mesher';
import type { BoneName } from './skeleton';
import { parseVox, toSegment, unite, type Color, type Materials, type Segment } from './vox';

/** Humano de pele clara, cabelo castanho e olhos azuis (paletas do Veloren). */
const HAIR: Color = [97, 46, 19];
const MATERIALS: Materials = {
  skin: [228, 173, 146],
  skinLight: [239, 182, 153],
  skinDark: [222, 166, 142],
  hair: HAIR,
  eyeLight: [89, 185, 226],
  eyeDark: [65, 154, 193],
  eyeWhite: [255, 255, 255],
};

export type FigureParts = Partial<Record<BoneName, THREE.BufferGeometry>>;

async function load(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Falha ao carregar modelo (${response.status})`);
  return parseVox(await response.arrayBuffer());
}

function build({ size, cells }: Segment, x: number, y: number, z: number) {
  const at = (i: number, j: number, k: number) =>
    i < 0 || j < 0 || k < 0 || i >= size[0] || j >= size[1] || k >= size[2]
      ? null
      : cells[i + size[0] * (j + size[1] * k)];
  const linear = new THREE.Color();
  const mesh = meshVoxels(
    size,
    (i, j, k) => at(i, j, k) !== null,
    (i, j, k, out) => {
      const [r, g, b] = at(i, j, k)!.color;
      linear.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
      out[0] = linear.r * 255;
      out[1] = linear.g * 255;
      out[2] = linear.b * 255;
      out[3] = 255;
    },
  );
  // O deslocamento é fracionário e negativo; os vértices em bytes não o guardam.
  const { positions } = mesh;
  const shifted = new Float32Array((positions.length / 4) * 3);
  for (let i = 0, o = 0; i < positions.length; i += 4) {
    shifted[o++] = positions[i] + x;
    shifted[o++] = positions[i + 1] + y;
    shifted[o++] = positions[i + 2] + z;
  }
  return toGeometry(mesh).setAttribute('position', new THREE.BufferAttribute(shifted, 3));
}

/** Monta as peças do personagem; os deslocamentos vêm dos manifestos do Veloren. */
export async function loadHuman(): Promise<FigureParts> {
  const [head, eyes, hair, chest, pants, belt, hand, foot, sword] = await Promise.all(
    [headUrl, eyesUrl, hairUrl, chestUrl, pantsUrl, beltUrl, handUrl, footUrl, swordUrl].map(load),
  );
  const body = { materials: MATERIALS };
  const face = unite([
    { segment: toSegment(head, body), at: [0, 2, 0] },
    { segment: toSegment(eyes, { ...body, tint: HAIR }), at: [3, 9, 2] },
    { segment: toSegment(hair, { tint: HAIR }), at: [0, -1, 0] },
  ]);
  return {
    head: build(face.segment, -7 + face.min[0], -2.5 + face.min[1], -2 + face.min[2]),
    chest: build(toSegment(chest, body), -7, -3.5, 2),
    belt: build(toSegment(belt, body), -5, -3.5, 2),
    shorts: build(toSegment(pants, body), -5, -3.5, 1),
    handL: build(toSegment(hand, { ...body, flipped: true }), -1.5, -1.5, -2.5),
    handR: build(toSegment(hand, body), -1.5, -1.5, -2.5),
    footL: build(toSegment(foot, { ...body, flipped: true }), -2.5, -3.5, -2),
    footR: build(toSegment(foot, body), -2.5, -3.5, -2),
    main: build(toSegment(sword), -2.5, -4, -4),
  };
}
