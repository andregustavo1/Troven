/**
 * Ritmo do jogo inteiro: 1 seria o original. Tudo anda nesta fração do tempo real, menos o que é
 * medido pela reação de quem joga, a janela do parry e o aviso dos chefes, que a compensa.
 */
export const PACE = 0.92;

/** Aviso dos golpes de chefe, em segundos reais na primeira volta: sorteado a cada golpe, para não dar para decorar o ritmo. */
export const WARN = { min: 0.45, max: 0.7 };

/** Sorteia um aviso, já no relógio do jogo. */
export const warning = (random: () => number) => (WARN.min + random() * (WARN.max - WARN.min)) * PACE;
