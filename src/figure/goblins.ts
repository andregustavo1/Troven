import type { Pieces } from './hero';
import { limb } from './models';
import { EYE, Vox } from './vox';

/** Mesmas proporções do rosto do herói. */
const face = (skin: number) =>
  new Vox().box([0, 4], [0, 4], [0, 3], skin).box(1, 0, 2, EYE).box(3, 0, 2, EYE);

/** Clássico: orelhas compridas, colete de couro e porrete. */
function classic(): Pieces {
  const skin = 0x78b843;
  const dark = 0x5c9433;
  const leather = 0x7a4b28;
  return {
    head: face(skin)
      .box([1, 3], [1, 3], 4, skin)
      .box(2, -1, 1, dark)
      .box(-1, 2, [1, 2], skin)
      .box(-2, 2, 2, skin)
      .box(-3, 2, [2, 3], dark)
      .box(5, 2, [1, 2], skin)
      .box(6, 2, 2, skin)
      .box(7, 2, [2, 3], dark),
    chest: new Vox()
      .box([0, 3], [0, 2], [0, 2], leather)
      .box([1, 2], [0, 1], [0, 2], skin),
    hips: new Vox().box([0, 3], [0, 2], 0, leather).box([1, 2], 0, 0, 0xf4c247),
    arm: limb(skin, skin),
    leg: limb(skin, dark),
    weapon: new Vox().box(0, 1, [0, 5], leather).box([-1, 1], [0, 2], [6, 9], 0x9a6a3c),
  };
}

/** Batedor: capuz vinho, lenço amarelo e adaga. */
function scout(): Pieces {
  const skin = 0xa3c94a;
  const dark = 0x7fa536;
  const hood = 0x7d3340;
  const leather = 0x4a3326;
  const scarf = 0xd9a441;
  return {
    head: face(skin)
      .box([0, 4], [1, 4], [0, 3], hood)
      .box([0, 4], [-1, 4], 4, hood)
      .box(0, [-1, 0], [1, 3], hood)
      .box(4, [-1, 0], [1, 3], hood)
      .box([1, 3], [1, 4], 5, hood)
      .box(2, 5, [4, 5], hood)
      .box(2, -1, 1, dark)
      .box([-2, -1], 2, 2, skin)
      .box(-3, 2, 3, dark)
      .box([5, 6], 2, 2, skin)
      .box(7, 2, 3, dark),
    chest: new Vox()
      .box([0, 3], [0, 2], [0, 1], leather)
      .box([-1, 4], [0, 2], 2, scarf)
      .box([0, 3], [-1, 3], 2, scarf)
      .box(1, -1, 1, scarf),
    hips: new Vox().box([0, 3], [0, 2], 0, hood).box([0, 3], 0, 0, leather),
    arm: limb(hood, skin),
    leg: limb(skin, leather),
    weapon: new Vox().box(0, 1, [0, 2], leather).box(0, [0, 2], 3, scarf).box(0, 1, [4, 7], 0xcdd3dc),
  };
}

/** Bruto: presas, barriga, ombreira de ferro e clava com pontas. */
function brute(): Pieces {
  const skin = 0x4f8a3c;
  const dark = 0x3c6c2e;
  const leather = 0x6b4326;
  const iron = 0x8a8e97;
  const bone = 0xf1ede2;
  const hair = 0x2a2320;
  return {
    head: face(skin)
      .box([0, 4], [-1, 0], 3, dark)
      .box([0, 4], -1, 0, skin)
      .box(1, -1, 0, bone)
      .box(3, -1, 0, bone)
      .box(2, [1, 4], 4, hair)
      .box(2, [2, 3], 5, hair)
      .box(-1, 2, [1, 2], skin)
      .box(-2, 2, 2, dark)
      .box(5, 2, [1, 2], skin)
      .box(6, 2, 2, dark),
    chest: new Vox()
      .box([0, 3], [0, 2], [0, 1], skin)
      .box([0, 3], -1, [0, 1], skin)
      .box([1, 2], -1, 0, dark)
      .box([-1, 4], [0, 2], 2, skin)
      .box([3, 4], [0, 2], 2, iron)
      .box(4, 1, 3, bone),
    hips: new Vox().box([0, 3], [-1, 2], 0, leather).box([1, 2], -1, 0, iron),
    arm: limb(skin, leather),
    leg: limb(skin, dark),
    weapon: new Vox()
      .box(0, 1, [0, 5], leather)
      .box([-1, 1], [0, 2], [6, 11], 0x7a5230)
      .box(0, -1, 8, bone)
      .box(0, 3, 10, bone)
      .box(-2, 1, 9, bone)
      .box(2, 1, 7, bone),
  };
}

export const GOBLINS = { classic: classic(), scout: scout(), brute: brute() };
