export type SkillName = 'chronos' | 'ally' | 'loyalty' | 'twin';

export interface Skill {
  /** Borda do status. */
  color: string;
  colors: Record<string, string>;
  icon: string[];
  /** Versão de 7 pixels, para o status em cima das entidades. */
  small: string[];
  /** Números mostrados na janela, cada um com o seu símbolo. */
  stats: { icon: 'clock' | 'slow' | 'heart' | 'hit' | 'back'; value: string }[];
}

/** O som `slowmo` (tools/sfx.py) tem a mesma duração. */
export const CHRONOS = { time: 4, speed: 0.5 };

/** Segundos que o irmão gêmeo fica na luta. */
export const TWIN_TIME = 3;

/** Todas se ativam só com o parry perfeito. */
export const SKILLS: Record<SkillName, Skill> = {
  /** Tudo que não é o pinguim fica duas vezes mais lento por `CHRONOS.time` segundos. */
  chronos: {
    color: '#ffd25a',
    colors: { G: '#e0a83a', Y: '#ffd98a', W: '#f6f4ef', B: '#7fb4e6' },
    icon: [
      '.GGGGGGGGGGG.',
      '.YYYYYYYYYYY.',
      '..W.......W..',
      '..W.......W..',
      '..WBBBBBBBW..',
      '...WBBBBBW...',
      '....WBBBW....',
      '.....WBW.....',
      '....W.B.W....',
      '...W..B..W...',
      '..W..BBB..W..',
      '..W.BBBBB.W..',
      '..WBBBBBBBW..',
      '.YYYYYYYYYYY.',
      '.GGGGGGGGGGG.',
    ],
    small: ['.YYYYY.', '.WBBBW.', '..WBW..', '...W...', '..WBW..', '.WBBBW.', '.YYYYY.'],
    stats: [{ icon: 'clock', value: String(CHRONOS.time) }, { icon: 'slow', value: '50%' }],
  },
  /** Um boneco de neve aliado, cujas bolas ferem e deixam o inimigo mais lento. */
  ally: {
    color: '#8fd0f5',
    colors: { K: '#2a2338', R: '#d8434e', W: '#f6f4ef', S: '#b9c6e0', E: '#1b1a2c', O: '#f39a2d' },
    icon: [
      '....KKKKK....',
      '....KKKKK....',
      '....RRRRR....',
      '..KKKKKKKKK..',
      '...WWWWWWW...',
      '..WWWEWWEWW..',
      '..WWWWWWOOOO.',
      '..SWWWWWWWW..',
      '...RRRRRRR...',
      '..SWWWWRRWW..',
      '.SWWWWWWRWWW.',
      '.SWWWWWWWWWW.',
      '.SSWWWWWWWWW.',
      '.SSSWWWWWWWW.',
      '..SSSSSSSSS..',
    ],
    small: ['..WWW..', '.WEWEW.', '.WWOWW.', '.RRRRR.', 'WWWEWWW', 'SWWWWWW', '.SSSSS.'],
    stats: [{ icon: 'heart', value: '1' }, { icon: 'hit', value: '1' }, { icon: 'slow', value: '25%' }, { icon: 'clock', value: '3' }],
  },
  /** Cada acúmulo faz um arremesso voltar sozinho para a mão. */
  loyalty: {
    color: '#35d9c0',
    colors: { S: '#c9cddb', D: '#747a96', R: '#d8434e', H: '#9a93b5', T: '#35d9c0', L: '#a6fff0' },
    icon: [
      '..........SS.',
      '........SSSS.',
      '.......SSSSD.',
      '.......SSSD..',
      '......RSDD...',
      '..L..HRR.....',
      '.LT.HH....T..',
      'LTTTTTT...TT.',
      '.LTHH..T...T.',
      '..LH...T...T.',
      '.HH.......TT.',
      'HH.......TT..',
      'H..TTTTTTT...',
      '....TTTTT....',
    ],
    small: ['....SSS', '....SSS', '.T.RSS.', 'TTT..T.', '.T...T.', '.T..T..', '..TT...'],
    stats: [{ icon: 'back', value: '3' }],
  },
  /** O irmão, de cachecol azul, entra na luta com a própria lança. */
  twin: {
    color: '#5fb0f0',
    colors: { K: '#5a5678', D: '#34324a', N: '#8a86a8', W: '#f6f4ef', E: '#1b1a2c', O: '#f39a2d', R: '#d8343c', B: '#3f9be8', S: '#2361a8' },
    icon: [
      '...KKKK......',
      '..KKKKKK.....',
      '..KKKKDDDDD..',
      '..KWWDNNDDDD.',
      '..KWEDNDWWWD.',
      '.OOWWDDWWEWW.',
      '..KWWDDWWEWOO',
      '..RRRDDWWWWO.',
      '..KWWBBBBBBB.',
      '.KKWWSBBBBBS.',
      '.KKWDDDWWWWD.',
      '.KKWDDWWWWWD.',
      '..KKDDWWWWWD.',
      '...KDDDWWWD..',
      '...OOOO.OOO..',
    ],
    small: ['..DDD..', '.DNDDD.', '.DDWEW.', '.DDWWOO', '.BBBBB.', '.DWWWD.', '..O.O..'],
    stats: [{ icon: 'clock', value: String(TWIN_TIME) }, { icon: 'heart', value: '1' }],
  },
};

/** Cores do status do irmão do clone, todo azul e de capa dourada. */
export const BLUE_TWIN = { ...SKILLS.twin.colors, D: '#2f7fc4', N: '#7cc4f4', B: '#f2bd42' };

export const SKILL_NAMES = Object.keys(SKILLS) as SkillName[];

/** As que o jogador pode escolher; o irmão gêmeo é forte demais e ficou só com o clone. */
export const OFFERED_SKILLS = SKILL_NAMES.filter((name) => name !== 'twin');
