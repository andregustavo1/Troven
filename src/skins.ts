import type { SkillName } from './skills';

export type SkinName = 'wood' | 'snow' | 'common' | 'jaw' | 'moon' | 'rose' | 'plume' | 'horn';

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
  /** Mandíbula do lobo verde, presa a um cabo de ferro com um resto de corrente. */
  jaw: {
    colors: {
      b: '#fffaf0', B: '#dccdb0', n: '#8d7a68', g: '#2fd6a0', e: '#0e8a72', i: '#c9cddb', I: '#747a96', t: '#9c6650', T: '#4a3038',
    },
    rows: [
      '..............bb............',
      '.............bbb............',
      '............bbB..b..b..b....',
      '............bbbbbbbbbbbbbb..',
      'iIiiiiIiiiitbBbbgbbgbbgbbbbb',
      'IIIIIIIIIIIITBBBeBBeBBeBBBB.',
      '............nnnnnnnnnnnB....',
      '.............ii.............',
      '..............I.............',
      '.............i..............',
    ],
    fire: false,
  },
  /** Lua do lobo roxo, com a lâmina atravessada. */
  moon: {
    colors: { w: '#ffffff', s: '#c3cae4', S: '#98a0c4', k: '#5a5f8a', p: '#b45cff', P: '#7a2fe0', V: '#3a1688', L: '#e2b4ff' },
    rows: [
      '...............wwwwww.......',
      '.............wwwsSS.www.....',
      '............wwsS......ww....',
      '...........wwsS..p.....w....',
      'VpVVVpVVVVVwwsSPpLppppppppp.',
      'VPVVVPVVVVVsssSPPLPPPPPPPPPP',
      '...........ssSk..P.....S....',
      '............ssSk......SS....',
      '.............sSSkkk.SSS.....',
      '...............SSSSSS.......',
    ],
    fire: false,
  },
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
  /** Pena da cauda da fênix, com a pedra dela no meio. */
  plume: {
    colors: { r: '#8a1a2a', R: '#c0301f', o: '#ee5a1c', O: '#ff8f24', y: '#ffcf4a', w: '#fff6c4', g: '#ffe08a', G: '#f2ae2e', h: '#c9781e', H: '#8a4a16', t: '#5ae0d0', T: '#1f8fa0' },
    rows: [
      '............................',
      '................yyyyy.......',
      '.............yyyOOOOOyy.....',
      '...........yyOORooOOOOOyy...',
      '.........oOOORooRgggOOoOOyy.',
      'tgggGgggggwwwwwwgTtgwwwwwwwy',
      'ThhhHhhhhhyyyyyygtTgyyyyyyO.',
      '.......rroooRooRogggooRooo..',
      '........rrrooRooooRoooRrr...',
      '..........rr.rroRroorrr.....',
      '..............rr.rrr........',
      '............................',
    ],
    fire: false,
  },
  /** Chifres do Skraev em volta de um ponteiro de relógio, com um mostrador dourado na base. */
  horn: {
    colors: {
      w: '#e0fffb', c: '#8ff5ee', C: '#45dfe0', d: '#1fb5bd', D: '#0f7f8c', b: '#8d747c', B: '#46363f',
      g: '#ffd25a', G: '#c98a2e', s: '#3a70cf', S: '#15317f', f: '#dbe8fe',
    },
    rows: [
      '................dCCccw......',
      '..............bdCC..........',
      '.............bbd............',
      '...........fbbggg...........',
      'sSssssSssssfbgwGgcCcccccccw.',
      'SSSSSSSSSSSfBgGGGdCCCCCCCccw',
      '...........fBBGGG...........',
      '.............BBD............',
      '..............BDdd..........',
      '................DddCCc......',
    ],
    fire: false,
  },
};

export const SKIN_NAMES = Object.keys(SKINS) as SkinName[];

/** A habilidade passiva de cada um. */
export const STAFF_SKILL: Record<SkinName, SkillName | null> = { wood: null, snow: 'ally', common: 'ninja', jaw: 'loyalty', moon: 'spectrum', rose: 'frost', plume: 'rebirth', horn: 'chronos' };
/** Cor da luz de cada um ao ser largado por um chefe. */
export const STAFF_GLOW: Record<SkinName, string> = { wood: '#f0d2a0', snow: '#ffcf8a', common: '#ff8a8f', jaw: '#a8ffd8', moon: '#e2b4ff', rose: '#a5e2ff', plume: '#ffb03a', horn: '#8ff5ee' };
