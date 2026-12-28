export type SkinName = 'common' | 'rose';

/** Desenho de uma lança deitada, com a ponta para a direita, um caractere por pixel. */
export interface SkinArt {
  colors: Record<string, string>;
  rows: string[];
  /** Flor sempre de frente, por cima da haste, no ponto `at` a partir do cabo; de lado par, como a haste, para ficar no meio dela. */
  flower: { at: number; rows: string[]; colors: Record<string, string> };
  /** Aura de fogo azul na lâmina, que cresce ao carregar e arremessar. */
  fire: boolean;
}

/** Aparências da lança: mudam só o visual, com o mesmo comprimento e os mesmos golpes. */
export const SKINS: Record<SkinName, SkinArt | null> = {
  /** A do começo, desenhada em `src/spear.ts`. */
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
