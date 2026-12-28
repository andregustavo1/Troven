import { OFFERED_SKILLS } from './skills';

/** Cada vez que o jogador vence todas as fases sem cair, os inimigos voltam mais fortes e ele ganha mais um espaço. */
export const RUN = {
  /** Vida a mais por volta. */
  life: 1,
  /** Quanto a velocidade de ataque e de movimento se multiplica por volta. */
  haste: 1.1,
};

export const lifeAt = (base: number, level: number) => base + RUN.life * level;
export const hasteAt = (level: number) => RUN.haste ** level;
/** Espaços de habilidade na volta `level`, que começa em 0. */
export const slotsAt = (level: number) => Math.min(OFFERED_SKILLS.length, level + 1);
