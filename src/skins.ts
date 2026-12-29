import type { SkillName } from './skills';
import { PLUME_GEM, jawSpear, mammothSpear, plumeSpear, roseSpear, snowSpear } from './spear-shapes';
import { TIME_ORB, timeSpear } from './time-spear';

export type SkinName = 'wood' | 'snow' | 'common' | 'jaw' | 'moon' | 'rose' | 'mammoth' | 'plume' | 'horn' | DuelSkin;
/** As do combate contra o clone, e só dele: cada pinguim leva as duas. */
export type DuelSkin = 'scarlet' | 'azure';

/** Desenho de uma lança deitada, com a ponta para a direita, um caractere por pixel. */
export interface SkinArt {
  colors: Record<string, string>;
  rows: string[];
  /** Quase deitada ou quase em pé, inclina-se em degraus inteiros, para os dois lados da lâmina ficarem iguais. */
  even?: boolean;
  /** Letras da amarração, a clara e a escura: levam a cor de quem segura a lança. */
  tie?: string;
  /** A lâmina desenhada à parte a 45 graus, com a ponta no canto de cima à direita: vale nas diagonais. */
  tilt?: string[];
  /** Lâmina de dois gumes iguais: meia largura a cada pixel, a partir do ponto `from`. */
  blade?: { from: number; half: number[]; edge: string; face: string; ridge: string };
  /** Desenho por forma, no lugar de `rows`: a cor a `at` pixels do cabo e `side` do eixo. */
  shape?: (at: number, side: number) => string | undefined;
  /** Flor sempre de frente, por cima da haste, no ponto `at` a partir do cabo; de lado par, como a haste, para ficar no meio dela. */
  flower?: { at: number; rows: string[]; colors: Record<string, string> };
}

/** Lança de guerra do combate: lâmina larga de aço, colar e anéis de ouro, cabo de couro escuro, de 2 pixels, com ponteira de aço e um estandarte rasgado, da cor dela. */
const DUEL_ROWS = [
  '..................................',
  '..................................',
  '..................................',
  '..................................',
  '..................................',
  '..................................',
  '..................................',
  '..................................',
  'ggggYHmmmHmmYHmPPyYY..............',
  'GGGGydhdddhdydhppoyy..............',
  '...............PP.................',
  '.......PPP....PQQ.................',
  '.....PPppPPPPPpQQ.................',
  '......pppPpQpPpQ..................',
  '.........PpQpPQ...................',
  '........pPpQpPQ...................',
  '.......QQQQQQQ....................',
  '......QQQ.........................',
];
const DUEL_BLADE = { from: 20, half: [2, 3, 4, 3.8, 3.5, 3.2, 2.9, 2.6, 2.4, 2.1, 1.8, 1.45, 1.1, 0.7], edge: '#8f97b2', face: '#c3c9da', ridge: '#ffffff' };
const DUEL_METAL = {
  m: '#5a3a36', H: '#7d5446', h: '#46292c', d: '#38212a', g: '#d3d8e6', G: '#747a96',
  Y: '#ffdf7e', y: '#e0a53a', o: '#8f5f24',
};
/** Os detalhes da azul são de prata. */
const DUEL_SILVER = { Y: '#f0f4ff', y: '#aab4cc', o: '#667090' };

/** Cajados: todos com o mesmo comprimento e os mesmos golpes; o que muda é o desenho e a habilidade. */
export const SKINS: Record<SkinName, SkinArt> = {
  /** Espeto de madeira: o do começo. */
  wood: {
    colors: { h: '#a8744a', H: '#c9955f', d: '#6b4329', D: '#4a2c1e', c: '#f0d2a0', e: '#cfa068' },
    rows: [
      '......h...........................',
      'hhhhhhhHhhhhhhhhhHhhhhhhhhhcccccc.',
      'dddddddddddDddddddddDdddddddeeeeee',
      '..................................',
    ],
  },
  /** Cajado do boneco de neve: galho, cachecol e uma cenoura por lâmina. */
  snow: { colors: {}, rows: [], shape: snowSpear },
  /** Lança do lobo das sombras: lâmina larga com farpas para trás, das cores do pelo dele, e três brasas na canaleta. */
  common: {
    colors: {
      s: '#453f58', S: '#15121d', b: '#d8343c', B: '#9c2036', W: '#7a648c', L: '#54425f', M: '#372c45', D: '#17131f', X: '#241d30', x: '#17131f',
      r: '#ff4a50', p: '#ffb08a', R: '#b01c34',
    },
    even: true,
    tie: 'bB',
    rows: [
      '.........................WW.......',
      '.........................LLWWW....',
      '......................LLMLLLLLWW..',
      'sssssssssssssssssssbbMMRDpDrDDDDWW',
      'SSSSSSSSSSSSSSSSSSSBBXXRDpDrDDDDML',
      '......................XXXMMMMMLL..',
      '.........................MMLLL....',
      '.........................LL.......',
    ],
    tilt: [
      '.......WWM',
      '.....WWLML',
      '...WWLLDML',
      '.WWLLLDML.',
      '..LLMDMML.',
      '..LMrDML..',
      '.LMpDMML..',
      'LMRDXXL...',
      '.xXx..L...',
      '..x.......',
    ],
  },
  /** Mandíbula do lobo verde, de dentes virados para trás, num cabo de ferro. */
  jaw: { colors: {}, rows: [], shape: jawSpear },
  /** Lua do lobo roxo, com a lâmina atravessada. */
  moon: {
    colors: { w: '#ffffff', s: '#c3cae4', S: '#98a0c4', k: '#5a5f8a', p: '#b45cff', P: '#7a2fe0', V: '#3a1688', L: '#e2b4ff' },
    rows: [
      '..................wwwwwww.........',
      '...............wwwwsSSS.www.......',
      '..............wwwsS.......ww......',
      '.............wwsS..........w......',
      '.............wwsS..p.......w......',
      'VpVVVVpVVVVVVwwsSPPpLpppppppppppp.',
      'VPVVVVPVVVVVVsssSPPPLPPPPPPPPPPPPP',
      '.............sssk..P.......S......',
      '.............ssSk..........S......',
      '..............ssSkk.......SS......',
      '...............sSSSkkk..SSS.......',
      '..................SSSSSSS.........',
    ],
  },
  /** Lança da rosa gélida: largada pelo urso polar. */
  rose: {
    colors: {},
    rows: [],
    shape: roseSpear,
    flower: {
      at: 16,
      rows: ['..00..', '.0341.', '034412', '143342', '.1432.', '..12..'],
      colors: { '0': '#ffffff', '1': '#bdeaff', '2': '#6fc0f2', '3': '#2447d8', '4': '#35c8ff' },
    },
  },
  /** Máscara do mamute, com uma lâmina de marfim. */
  mammoth: { colors: {}, rows: [], shape: mammothSpear },
  /** Pena da cauda da fênix, com a pedra dela no meio. */
  plume: { colors: {}, rows: [], shape: plumeSpear, flower: PLUME_GEM },
  /** Lança do tempo: os chifres e o astro do Skraev, com uma lâmina de prata em dois andares. */
  horn: { colors: {}, rows: [], shape: timeSpear, flower: TIME_ORB },
  scarlet: { colors: { ...DUEL_METAL, P: '#ff6b62', p: '#d8343c', Q: '#8f1d33' }, even: true, blade: DUEL_BLADE, rows: DUEL_ROWS },
  azure: { colors: { ...DUEL_METAL, ...DUEL_SILVER, P: '#7fb2ff', p: '#3f74dc', Q: '#1d3f94' }, even: true, blade: DUEL_BLADE, rows: DUEL_ROWS },
};

export const DUEL_SKINS: readonly DuelSkin[] = ['scarlet', 'azure'];
/** Na ordem dos chefes que as largam: é a do inventário. */
export const SKIN_NAMES: readonly SkinName[] = ['wood', 'snow', 'rose', 'common', 'jaw', 'moon', 'mammoth', 'plume', 'horn'];

/** A habilidade passiva de cada um. Por enquanto nenhum tem: os cajados mudam só o visual. */
export const STAFF_SKILL: Record<SkinName, SkillName | null> = { wood: null, snow: null, rose: null, common: null, jaw: null, moon: null, mammoth: null, plume: null, horn: null, scarlet: null, azure: null };
/** Cor da luz de cada um ao ser largado por um chefe. */
export const STAFF_GLOW: Record<SkinName, string> = { wood: '#f0d2a0', snow: '#ffcf8a', common: '#ff8a8f', jaw: '#a8ffd8', moon: '#e2b4ff', rose: '#a5e2ff', mammoth: '#ffd98a', plume: '#ffb03a', horn: '#8ff5ee', scarlet: '#ff8a8f', azure: '#8fbcff' };
