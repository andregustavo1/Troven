import type { Box } from './player';

/**
 * Dano da lança: `base` vezes a velocidade do encontro, vezes o ponto fraco. A cada `per` pixels por segundo com que a
 * ponta e o alvo se aproximam, na direção do golpe, soma-se mais uma vez a base.
 */
export const DAMAGE = { base: 1, per: 225, weak: 1.5 };
/** Dano a partir do qual a pancada tem o peso máximo na tela e no som. */
const HEAVIEST = 5;

/** `closing` é a velocidade do encontro; afastando-se, vale só a base. */
export function damageOf(closing: number, weak: boolean): number {
  return DAMAGE.base * (1 + Math.max(0, closing) / DAMAGE.per) * (weak ? DAMAGE.weak : 1);
}

/** Peso da pancada, de 0 (golpe parado) a 1: é como o dano aparece, sem números. */
export const weightOf = (damage: number) => Math.max(0, Math.min(1, (damage - DAMAGE.base) / (HEAVIEST - DAMAGE.base)));

/** Quem leva golpes de lança. Cada inimigo diz onde é o seu ponto fraco: em muitos é a cabeça, mas não em todos. */
export interface Foe {
  box: Box;
  weakPoint: Box;
  /** Velocidade dele agora, andando ou empurrado: vindo de encontro, o golpe dói mais. */
  motion: number;
}
