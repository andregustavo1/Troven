import type { Fruit } from '../world/fruits';
import type { Haunt, Sign, Thing } from './life';
import type { Track } from './senses';

/** O que alguém pode decidir fazer. */
export type Act =
  | 'idle' | 'sleep' | 'roam' | 'watch' | 'inspect' | 'stalk' | 'hunt' | 'ambush' | 'fight' | 'warn' | 'back' | 'flee' | 'hide' | 'freeze'
  | 'follow' | 'play' | 'groom' | 'guard' | 'travel' | 'shelter' | 'fetch' | 'greet' | 'eat' | 'tear' | 'graze' | 'pick' | 'mourn' | 'court' | 'nest' | 'brood'
  | 'contest' | 'bow' | 'mark' | 'give' | 'toy' | 'warm' | 'haul' | 'struggle' | 'mount' | 'carry'
  | 'wash' | 'preen' | 'behold' | 'comfort' | 'nestle' | 'trail' | 'frolic' | 'habit';

/** O que dá para fazer sem descer das costas de outro; para o resto, é preciso pôr os pés no chão. */
const ASTRIDE: ReadonlySet<Act> = new Set<Act>(['idle', 'roam', 'travel', 'watch', 'hunt', 'fight', 'stalk', 'flee', 'hide', 'warn', 'back', 'follow', 'guard', 'shelter', 'freeze', 'mount']);
export const rides = (act: Act) => ASTRIDE.has(act);

/** O que cada decisão mostra a quem está de fora. */
export const signOf = (act: Act): Sign | null => (act === 'warn' || act === 'contest' ? 'threat' : act === 'greet' || act === 'court' || act === 'give' || act === 'play' ? 'call' : act === 'back' || act === 'bow' ? 'calm' : null);
/** De arma na mão e corpo armado. */
export const bristles = (act: Act) => act === 'hunt' || act === 'fight' || act === 'warn' || act === 'contest';
/** Coisa urgente: longe do jogador, a sala dá passos mais curtos. */
export const pressing = (act: Act) => bristles(act) || act === 'flee' || act === 'court' || act === 'stalk' || act === 'bow' || act === 'struggle' || act === 'haul';

export interface Pose { crouch: number; raise: number; fear: number; open: number; lie: number; rear: number; stretch: number; shake: number; scratch: number; preen: number; beat: number }
export const STILL: Readonly<Pose> = { crouch: 0, raise: 0, fear: 0, open: 0, lie: 0, rear: 0, stretch: 0, shake: 0, scratch: 0, preen: 0, beat: 0 };

/** A decisão do momento: o que quer, com quem, para onde e com que pressa. Quem a cumpre é o corpo. */
export interface Intent {
  act: Act;
  who: Track | null;
  thing: Thing | null;
  /** A fruta que quer, ainda no pé. */
  fruit: Fruit | null;
  /** Aonde ir; nulo é ficar. */
  to: { x: number; y: number } | null;
  haste: number;
  /** Pode golpear assim que der. */
  strike: boolean;
  /** Quer `who` na boca ou na mão: o corpo agarra quando alcança, e larga quando ele muda de ideia. */
  hold: boolean;
  face: { x: number; y: number } | null;
  pose: Pose;
  /** Chegando lá, sai da sala por ali. */
  exit: Haunt | null;
  /** Onde pasta. */
  field: Haunt | null;
  since: number;
}
/** O que a boca dele diz ao mudar de ideia. */
export type Mood = 'threat' | 'alarm' | 'call' | 'hurt' | 'happy' | 'ask' | 'fear' | 'die';
