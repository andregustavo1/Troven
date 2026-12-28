export type SkillName = 'chronos' | 'ally';

export interface Skill {
  /** Qual defesa ativa a habilidade. */
  trigger: 'parry' | 'perfect';
  colors: Record<string, string>;
  icon: string[];
  /** Números mostrados na janela, cada um com o seu símbolo. */
  stats: { icon: 'clock' | 'slow' | 'heart' | 'flake'; value: string }[];
}

export const SKILLS: Record<SkillName, Skill> = {
  /** Tudo que não é o pinguim fica duas vezes mais lento por 3 s. */
  chronos: {
    trigger: 'parry',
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
    stats: [{ icon: 'clock', value: '3' }, { icon: 'slow', value: '50%' }],
  },
  /** Um boneco de neve aliado, cujas bolas empurram e deixam o inimigo mais lento. */
  ally: {
    trigger: 'perfect',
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
    stats: [{ icon: 'heart', value: '1' }, { icon: 'flake', value: '5' }, { icon: 'slow', value: '25%' }],
  },
};

export const SKILL_NAMES = Object.keys(SKILLS) as SkillName[];
