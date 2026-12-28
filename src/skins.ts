import type { SkillName } from './skills';

export type SkinName = 'wood' | 'snow' | 'common' | 'rose';

/** Desenho de uma lança deitada, com a ponta para a direita, um caractere por pixel. */
export interface SkinArt {
  colors: Record<string, string>;
  rows: string[];
  /** Flor sempre de frente, por cima da haste, no ponto `at` a partir do cabo; de lado par, como a haste, para ficar no meio dela. */
  flower?: { at: number; rows: string[]; colors: Record<string, string> };
  /** Aura de fogo azul na lâmina, que cresce ao carregar e arremessar. */
  fire: boolean;
}

/** Cajados: todos com o mesmo comprimento e os mesmos golpes; o que muda é o desenho e a habilidade. */
export const SKINS: Record<SkinName, SkinArt | null> = {
  /** Espeto de madeira: o do começo. */
  wood: {
    colors: { h: '#a8744a', H: '#c9955f', d: '#6b4329', D: '#4a2c1e', c: '#f0d2a0', e: '#cfa068' },
    rows: [
      '.....h......................',
      'hhhhhhHhhhhhhhHhhhhhhhhccccc',
      'dddddddddDddddddddDddddeeee.',
      '............................',
    ],
    fire: false,
  },
  /** Cajado do boneco de neve: galho, cachecol e uma cenoura por lâmina. */
  snow: {
    colors: {
      h: '#a8744a', H: '#c9955f', d: '#6b4329', D: '#4a2c1e', o: '#ffb04a', O: '#f08a24', q: '#c25a14', W: '#ffffff', G: '#c9d6ea', R: '#e23c48', r: '#9c2036',
    },
    rows: [
      '..........RR....WW.oo.......',
      '.....h.....RRR.WWWWooooo....',
      'hhhhhhHhhhhhhRRWWWWoooooooo.',
      'dddddddddDddddrrGWWWOOOOOOOo',
      '...........rRr.GGWGOOOOO....',
      '..........rr....GG.qq.......',
    ],
    fire: false,
  },
  /** Lança do lobo, desenhada em `src/spear.ts`; é também a do clone. */
  common: null,
  /** Lança da rosa gélida: largada pelo urso polar. */
  rose: {
    colors: { w: '#ffffff', a: '#c9f0ff', b: '#7cccf4', c: '#3d8fd6', d: '#1b3a78', s: '#5a4f86', S: '#231c44', v: '#7cccf4', V: '#3d8fd6' },
    rows: [
      '........cb.......cc.........',
      '.........bac.....caacc......',
      'wassvvssssbasscssdawwwwwwacb',
      'bcSSSVVSSSScbSSSSdbbaaaaabbc',
      '.........bcd.....dbbcd......',
      '........dc.......dd.........',
    ],
    flower: {
      at: 14,
      rows: ['.00.', '0341', '1432', '.12.'],
      colors: { '0': '#ffffff', '1': '#bdeaff', '2': '#6fc0f2', '3': '#2447d8', '4': '#35c8ff' },
    },
    fire: true,
  },
};

export const SKIN_NAMES = Object.keys(SKINS) as SkinName[];

/** O que cada um faz com o botão de habilidade; nulo, ainda nada. */
export const STAFF_SKILL: Record<SkinName, SkillName | null> = { wood: null, snow: 'ally', common: 'ninja', rose: null };
/** Cor da luz de cada um ao ser largado por um chefe. */
export const STAFF_GLOW: Record<SkinName, string> = { wood: '#f0d2a0', snow: '#ffcf8a', common: '#ff8a8f', rose: '#a5e2ff' };
