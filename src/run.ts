/** Vida de todos os chefes na primeira volta. */
export const BOSS_LIFE = 5;

/** Cada vez que o jogador vence todas as fases sem cair, os inimigos voltam mais fortes e ele ganha mais um espaço. */
export const RUN = {
  /** Vida a mais por volta. */
  life: 1,
  /** Quanto a velocidade de ataque e de movimento se multiplica por volta. */
  haste: 1.1,
};

export const lifeAt = (base: number, level: number) => base + RUN.life * level;
export const hasteAt = (level: number) => RUN.haste ** level;
/** Quantos cajados o jogador leva, no máximo. */
export const MAX_STAFFS = 2;
/** Espaços de cajado na volta `level`, que começa em 0. */
export const slotsAt = (level: number) => Math.min(MAX_STAFFS, level + 1);
