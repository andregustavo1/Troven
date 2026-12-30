export type SkillName = 'chronos' | 'ally' | 'loyalty' | 'twin' | 'ninja' | 'spectrum' | 'frost' | 'rebirth';

/** O som `slowmo` (tools/sfx.py) tem a mesma duração. */
export const CHRONOS = { time: 5, speed: 0.5 };

/** Segundos que o irmão gêmeo fica na luta. */
export const TWIN_TIME = 3;

/** Espectro: duração, quando não é o do cajado, e atraso com que repete o jogador. */
export const SPECTRUM = { time: 5, delay: 0.1 };

/** Cor das faíscas e dos anéis de cada habilidade. */
export const SKILL_COLORS = {
  loyalty: '#35d9c0',
  twin: '#5fb0f0',
  ninja: '#ff5a6a',
  spectrum: '#b45cff',
} as const;
