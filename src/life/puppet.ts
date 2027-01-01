import type { Shape } from '../debris';
import type { Harm } from '../living';
import type { Terrain } from '../terrain';
import type { Spot } from './ink';
import type { Part, Zone } from './rig';
import type { Ink } from './ink';

/** Como o corpo se segura agora. */
export type Mode = 'ground' | 'air' | 'climb' | 'cling' | 'swim' | 'fly' | 'burrow';
export type StrikeKind = 'bite' | 'swipe' | 'charge' | 'leap' | 'dive' | 'spit' | 'stomp' | 'tail' | 'slam' | 'spear' | 'butt' | 'grab' | 'sting' | 'snap';
export interface Strike {
  kind: StrikeKind;
  phase: 'warn' | 'act' | 'rest';
  /** De 0 a 1 dentro da fase. */
  t: number;
  /** Para onde vai, em radianos. */
  angle: number;
  /** Segundos desde o começo da fase. */
  age: number;
}

/** Tudo o que o desenho precisa saber de um bicho. Quem manda são o corpo e a cabeça dele; a marionete só mostra. */
export interface Puppet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  mode: Mode;
  land: Terrain;
  size: number;
  /** Mais largo ou mais magro, sem mudar a altura. */
  heft: number;
  time: number;
  seed: number;
  /** Para onde aponta a superfície em que se segura. */
  nx: number;
  ny: number;
  /** Posturas, de 0 a 1, já amaciadas. */
  crouch: number;
  /** Curvado para passar num teto baixo, de 0 a 1: só os gigantes que sabem fazer isso. */
  bow: number;
  raise: number;
  fear: number;
  open: number;
  lie: number;
  rear: number;
  stretch: number;
  shake: number;
  /** Coça-se com a pata, e se volta para alisar o próprio lado. */
  scratch: number;
  preen: number;
  /** Encostado: parede de um lado, e quanto espaço há em cima da cabeça. */
  wall: -1 | 0 | 1;
  roof: number;
  look: Spot | null;
  strike: Strike | null;
  stun: number;
  dead: boolean;
  wince: number;
  harm: Partial<Record<Part, Harm>>;
  scars: readonly number[];
  wet: number;
  wind: number;
  /** Chifres, coroa de gelo, brasa, musgo: o que os maiores e os marcados têm a mais. */
  trait: Trait | null;
  /** Sinal de luz para os outros: de 0 a 1. */
  beat: number;
  /** O que resta de vida, de 0 a 1. */
  life: number;
}
export type Trait = 'frost' | 'ember' | 'moss' | 'crystal' | 'pale' | 'shadow' | 'gold' | 'star';

/** Luz que um bicho leva no corpo. */
export interface Glow extends Spot { r: number; power: number; color: number }

export interface Rig {
  /** As luzes que ele carrega agora. */
  readonly lights?: readonly Glow[];
  /** Bateu a asa neste passo? */
  readonly flapped?: boolean;
  /** Farelos coloridos que se soltam dele neste passo. */
  readonly sheds?: readonly Spot[];
  /** Boca ou bico, olho e, se tiver, a mão que segura coisas. */
  readonly mouth: Spot;
  readonly eye: Spot;
  readonly hand: Spot | null;
  update(dt: number, p: Puppet): void;
  /** Pisou neste passo? */
  readonly stepped: boolean;
  draw(ink: Ink, p: Puppet): void;
  zones(p: Puppet): Zone[];
  /** Este corpo já dá a volta sozinho, seguindo o próprio rastro? */
  winds?(p: Puppet): boolean;
  /** Tudo parado no lugar, sem embalo. */
  settle(p: Puppet): void;
  /** Levou um golpe ali: o corpo lasca. */
  struck?(x: number, y: number, part: Part, weight: number): void;
  /** O que se solta dele quando uma parte se fere ou se quebra. */
  shed?(part: Part, harm: Harm): readonly Shape[];
}

/** Cor do brilho de cada marca rara. */
export const GLOWS: Record<Trait, string> = { frost: '#a8ecff', ember: '#ff8a30', moss: '#a8e060', crystal: '#d890ff', pale: '#ffffff', shadow: '#b060ff', gold: '#ffd75a', star: '#6ff0c0' };
