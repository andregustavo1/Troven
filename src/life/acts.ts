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
export type Mood = 'threat' | 'alarm' | 'call' | 'hurt' | 'happy' | 'ask' | 'fear' | 'die' | 'reply' | 'greet';

/** O passo miúdo também existe abaixo da caminhada. A mesma escolha vale nas duas escalas do mundo. */
export function strideSpeed(intent: Intent, walk: number, run: number): number {
  const { act, who, haste } = intent;
  if (act === 'inspect' && who) return walk * Math.min(1, 0.42 + who.gap / 210);
  if (act === 'bow') return walk * 0.56;
  if (act === 'back' && who && who.approach < 12) return walk * 0.78;
  if (act === 'stalk' && who) return walk * Math.min(1.15, 0.6 + who.gap / 240);
  if (act === 'follow' && who && who.like >= 0.3) {
    // Acompanha de perto e recupera a distância se ficar para trás.
    const other = Math.abs(who.life.vx);
    return Math.min(run, Math.max(walk * 0.6, other + Math.max(0, who.gap - 62) * 0.85));
  }
  return walk + (run - walk) * haste;
}
