import type { SkillName } from './skills';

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
  snow: {
    colors: {
      h: '#a8744a', H: '#c9955f', d: '#6b4329', D: '#4a2c1e', o: '#ffb04a', O: '#f08a24', q: '#c25a14', W: '#ffffff', G: '#c9d6ea', R: '#e23c48', r: '#9c2036',
    },
    rows: [
      '............RR.....WWW............',
      '......h......RRR..WWWWW.oo........',
      '.....h........RRRWWWWWWooooo......',
      'hhhhhhhHhhhhhhhhRRWWWWWoooooooooo.',
      'dddddddddddDdddddrGWWWWOOOOOOOOOOo',
      '.............rrrrGGWWWWOOOOOO.....',
      '............rrr..GGGGG.qqq........',
      '............r.....GGG.............',
    ],
  },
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
  /** Mandíbula do lobo verde, presa a um cabo de ferro com um resto de corrente. */
  jaw: {
    colors: {
      b: '#fffaf0', B: '#dccdb0', n: '#8d7a68', g: '#2fd6a0', e: '#0e8a72', i: '#c9cddb', I: '#747a96', t: '#9c6650', T: '#4a3038',
    },
    rows: [
      '................bbb...............',
      '...............bbbb...............',
      '..............bbbB...b...b...b....',
      '..............bbbbbbbbbbbbbbbbbb..',
      'iIiiiiIiiiiiIitbBbbgbbbgbbbgbbbbbb',
      'IIIIIIIIIIIIIITBBBBeBBBeBBBeBBBBB.',
      '..............nnnnnnnnnnnnnnnB....',
      '...............ii.................',
      '................I.................',
      '...............i..................',
    ],
  },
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
    colors: { w: '#ffffff', a: '#c9f0ff', b: '#7cccf4', c: '#3d8fd6', d: '#1b3a78', s: '#5a4f86', S: '#231c44', v: '#7cccf4', V: '#3d8fd6' },
    rows: [
      '..........cb.........cc...........',
      '..........bac.......caac..........',
      '...........ba......caaaacc........',
      'wasssvvsssssbasssscsdaaawwwwwwwacb',
      'bcSSSSVVSSSSScbSSSSSdbbaaaaaaabbcc',
      '...........bcd......dbbbcd........',
      '..........bcd........dbd..........',
      '..........dc.........dd...........',
    ],
    flower: {
      at: 16,
      rows: ['..00..', '.0341.', '034412', '143342', '.1432.', '..12..'],
      colors: { '0': '#ffffff', '1': '#bdeaff', '2': '#6fc0f2', '3': '#2447d8', '4': '#35c8ff' },
    },
  },
  /** Máscara do mamute entre as duas presas, com pontas de pedra; os dois lados são iguais, e o de baixo fica na sombra. */
  mammoth: {
    colors: {
      H: '#6b98ba', h: '#3f658f', M: '#3f658f', m: '#2b4468', D: '#1c2b47', d: '#10192c', y: '#f2bd42', Y: '#c98a2e', e: '#1a0d14',
      L: '#c3bccb', l: '#8f8799', S: '#8f8799', i: '#675f75', t: '#ffffff', g: '#fff6e2', T: '#fff6e2', q: '#e8dcc0', u: '#c7b697',
      U: '#8d7a68', f: '#cf7347', x: '#83322c', F: '#ab4d36', X: '#5a1f24', w: '#7a5a48', v: '#4a3038',
    },
    rows: [
      '..............uTTTTTTTT...........',
      '............uTTuuuuuTTTTT.........',
      '...........uTu..DHHH..uTTTt.......',
      '..........uTu..DMMMeMH..uTTtt.....',
      '..........uT..DyMMeeMH.L..uTtt....',
      '...........TuDyMMeeMMMHLSL..utt...',
      '.LL.........DyMMMMMMMMHLSSSSL.....',
      'LSSwwFwwFfwwDMMMMyyyyyyLSSSSSSSLLL',
      'liivvXvvXxvvdmmmmYYYYYYliiiiiiilll',
      '.ll.........dYmmmmmmmmhliiiil.....',
      '...........qUdYmmeemmmhlil..Ugg...',
      '..........Uq..dYmmeemh.l..Uqgg....',
      '..........UqU..dmmmemh..Uqqgg.....',
      '...........UqU..dhhh..Uqqqg.......',
      '............UqqUUUUUqqqqq.........',
      '..............Uqqqqqqqq...........',
    ],
  },
  /** Pena da cauda da fênix, com a pedra dela no meio. */
  plume: {
    colors: { r: '#8a1a2a', R: '#c0301f', o: '#ee5a1c', O: '#ff8f24', y: '#ffcf4a', w: '#fff6c4', g: '#ffe08a', G: '#f2ae2e', h: '#c9781e', H: '#8a4a16', t: '#5ae0d0', T: '#1f8fa0' },
    rows: [
      '....................yyyyy.........',
      '.................yyyOOOOOyy.......',
      '..............yyyOOOORoOOOOyy.....',
      '............yyOOORoooRoOOOOOOyy...',
      '..........oOOOORooooRgggOOoOOOOyy.',
      'tggggGggggggwwwwwwwwgTtgwwwwwwwwwy',
      'ThhhhHhhhhhhyyyyyyyygtTgyyyyyyyyO.',
      '........rrroooRoooRooggooooRooooo.',
      '.........rrrrooRooooRoooooRooorr..',
      '...........rrrooRRooooRoooorrr....',
      '.............rr.rrrooRrorrrr......',
      '................rrr.rrrr..........',
    ],
  },
  /** Chifres do Skraev em volta de um ponteiro de relógio, com um mostrador dourado na base. */
  horn: {
    colors: {
      w: '#e0fffb', c: '#8ff5ee', C: '#45dfe0', d: '#1fb5bd', D: '#0f7f8c', b: '#8d747c', B: '#46363f',
      g: '#ffd25a', G: '#c98a2e', s: '#3a70cf', S: '#15317f', f: '#dbe8fe',
    },
    rows: [
      '....................dCCCccw.......',
      '..................bdCCC...........',
      '.................bdC..............',
      '...............bbBd...............',
      '..............fbbggg..............',
      'sSsssssSssssssfbgwwGgcCccccccccw..',
      'SSSSSSSSSSSSSSfBgGGGGdCCCCCCCCcccw',
      '..............fBBGGG..............',
      '...............BBBD...............',
      '.................BDd..............',
      '..................DDddd...........',
      '....................DddCCcc.......',
    ],
  },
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
