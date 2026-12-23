import type { Equipment } from './hero';
import { EYE, SKIN, Vox } from './vox';

/** Um personagem pronto: rosto com cabelo e os itens que ele usa. */
export interface Model {
  head: Vox;
  equipment: Equipment;
}

/** Rosto de 6 cubos de largura; olhos de 1 cubo, com 2 entre eles. */
const face = () => new Vox().box([0, 5], [0, 4], [0, 3], SKIN).box(1, 0, 2, EYE).box(4, 0, 2, EYE);

const limb = (upper: number | null, lower: number | null) => {
  const vox = new Vox();
  if (upper !== null) vox.box(0, 0, 1, upper);
  if (lower !== null) vox.box(0, 0, 0, lower);
  return vox;
};

export const sword = (blade: number, guard: number, grip: number, pommel: number, edge?: number) => {
  const vox = new Vox()
    .box(0, 1, 0, pommel)
    .box(0, 1, [1, 2], grip)
    .box(0, [0, 2], 3, guard)
    .box(0, 1, [4, 11], blade);
  return edge === undefined ? vox : vox.box(0, 0, [4, 9], edge).box(0, 2, [4, 10], edge);
};

/** Aventureiro: cabelo castanho curto, cachecol vermelho e túnica azul. */
function adventurer(): Model {
  const hair = 0x8a4f28;
  const tunic = 0x3f82d0;
  const scarf = 0xd8433b;
  const leather = 0x5a3620;
  const gold = 0xf4c247;
  return {
    head: face()
      .box([0, 5], [2, 4], [2, 3], hair)
      .box([0, 5], 4, 1, hair)
      .box([0, 5], 1, 3, hair)
      .box([0, 5], [-1, 4], 4, hair)
      .box([1, 2], -1, 3, hair)
      .box(5, -1, 3, hair)
      .box([1, 4], [0, 3], 5, hair)
      .box(3, 1, 6, hair),
    equipment: {
      armor: {
        chest: new Vox()
          .box([0, 3], [0, 2], [0, 2], tunic)
          .box([-1, 4], [0, 2], 2, scarf)
          .box([0, 3], [-1, 3], 2, scarf)
          .box(3, 3, [0, 1], scarf)
          .box(3, 4, [-1, 0], scarf)
          .box(0, 0, 1, leather)
          .box(1, 0, 0, leather),
        hips: new Vox()
          .box([0, 3], [0, 2], 0, leather)
          .box([1, 2], 0, 0, gold)
          .box(4, 1, 0, leather),
        arm: limb(tunic, null),
        leg: limb(0x55607a, null),
      },
      boots: { leg: limb(null, leather) },
      weapon: { weapon: sword(0xd3d9e2, gold, leather, gold) },
    },
  };
}

/** Viking: elmo de chifres, barba e trança ruivas, túnica verde. */
function viking(): Model {
  const hair = 0xf39a1f;
  const steel = 0xb9bcc2;
  const iron = 0x8a8e97;
  const horn = 0xf1ede2;
  const tunic = 0x2fa84a;
  const trim = 0x6fd46f;
  const leather = 0x7a4b28;
  const dark = 0x5a3620;
  return {
    head: face()
      .box([0, 5], [2, 4], [0, 3], hair)
      .box(0, [-1, 1], [0, 3], hair)
      .box(5, [-1, 1], [0, 3], hair)
      .box([0, 5], 0, 0, hair)
      .box([1, 4], -1, [-1, 0], hair)
      .box([2, 3], -1, -2, hair)
      .box(6, 2, [-1, 0], hair)
      .box(7, 2, -2, hair)
      .box([0, 5], [-1, 4], 4, hair)
      .box([1, 4], [0, 3], 5, hair),
    equipment: {
      helmet: {
        head: new Vox()
          .box([-1, 6], [-2, 5], 3, iron)
          .box([0, 5], [-1, 4], [4, 5], steel)
          .box([1, 4], [0, 3], 6, steel)
          .box([2, 3], -2, 4, iron)
          .box([-2, -1], 2, 4, horn)
          .box(-2, 2, [5, 6], horn)
          .box([6, 7], 2, 4, horn)
          .box(7, 2, [5, 6], horn),
      },
      armor: {
        chest: new Vox()
          .box([0, 3], [0, 2], [0, 2], tunic)
          .box([1, 2], 0, [0, 1], trim)
          .box([-1, 4], [0, 2], 2, horn),
        hips: new Vox()
          .box([-1, 4], [-1, 3], 0, tunic)
          .box(0, -1, 0, trim)
          .box(3, -1, 0, trim)
          .box(-1, 1, 0, trim)
          .box(4, 2, 0, trim)
          .box([0, 3], [0, 2], 1, leather),
        arm: limb(tunic, null),
        leg: limb(leather, null),
      },
      boots: { leg: limb(null, dark) },
      weapon: { weapon: sword(0xe3e6ea, leather, dark, iron, 0x9da3ad) },
    },
  };
}

/** Cavaleiro: cabelo loiro, tiara, armadura clara e capa vermelha. */
function knight(): Model {
  const hair = 0xf0c552;
  const plate = 0xc3cad6;
  const steel = 0x7f8898;
  const silver = 0xdfe5ee;
  const cloth = 0x33497f;
  const cape = 0xc9323a;
  const gold = 0xf4b93a;
  const gem = 0x3fb7e8;
  return {
    head: face()
      .box([0, 5], [1, 4], [0, 3], hair)
      .box([0, 5], [-1, 4], 4, hair)
      .box([1, 4], [0, 4], 5, hair)
      .box(0, [-1, 0], [1, 3], hair)
      .box(5, [-1, 0], [0, 3], hair)
      .box([3, 4], [-1, 0], 3, hair)
      .box(0, 1, 1, SKIN)
      .box(0, 1, 5, hair)
      .box(5, 2, 5, hair)
      .box([1, 4], 5, [0, 2], hair),
    equipment: {
      helmet: {
        head: new Vox()
          .box([0, 5], [-1, 4], 4, silver)
          .box([2, 3], -1, 4, gem)
          .box([2, 3], -1, 5, silver),
      },
      armor: {
        chest: new Vox()
          .box([-1, 4], [0, 2], 2, plate)
          .box([0, 3], [0, 2], [0, 1], plate)
          .box([1, 2], 0, [0, 1], cloth)
          .box([1, 2], 0, 2, gold)
          .box(-1, 1, 3, steel)
          .box(4, 1, 3, steel)
          .box([-1, 4], 3, [-1, 2], cape)
          .box([0, 3], 3, -2, cape)
          .box([-1, 4], 4, -2, cape),
        hips: new Vox()
          .box([0, 3], [0, 2], 0, cloth)
          .box([0, 3], 0, 0, steel)
          .box([1, 2], 0, 0, gold),
        arm: limb(plate, steel),
        leg: limb(cloth, null),
      },
      boots: { leg: limb(null, steel) },
      weapon: { weapon: sword(0xeaf0f8, gold, cloth, gem, 0xb4c3d8) },
    },
  };
}

export const MODELS = { adventurer: adventurer(), viking: viking(), knight: knight() };
