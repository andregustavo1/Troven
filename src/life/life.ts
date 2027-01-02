import type { Edge } from '../relics';
import { hypot } from '../fast';
import type { Item } from '../items';
import type { Legs } from '../nav';
import type { Terrain } from '../terrain';
import type { Fruit } from '../world/fruits';
import type { Sky } from '../world/sky';
import type { Badge, Being } from './being';
import type { Genes } from './brood';
import type { Display } from './language';
import type { Mode, StrikeKind } from './puppet';
import type { Part, Zone } from './rig';
import type { Box } from './mold';
import type { Kind, ShotKind } from './species';

/** O que alguém diz com o corpo, de longe: chama, ameaça, pede paz ou aponta. Quem vê entende como sabe, e pode entender errado. */
export type Sign = 'call' | 'threat' | 'calm' | 'point';
/** Onde está o espeto de quem usa um: nas costas não ameaça; apontado, sim. */
export type Weapon = 'none' | 'back' | 'held' | 'aimed' | 'thrown';

/**
 * Alguém, do jeito que os outros o percebem: só a parte de fora. Bicho, pinguim da vila ou o do jogador, para quem olha é
 * tudo igual, e nada aqui diz qual deles é o do jogador. O que ele sente, quer ou tem por dentro (fome, vida, medo) não
 * está aqui de propósito: quem quiser saber tem de adivinhar pelos sinais, e pode errar (`senses.ts`).
 */
export interface Life {
  /** Quem é, para quem já o conhece: o indivíduo, a espécie e o bando. */
  readonly badge: Badge;
  /** A coroa que este indivíduo reconhece à vista. */
  rules?(kind: Kind): boolean;
  spare?(target: Life): boolean;
  landedShot?(target: Life): void;
  /** O meio do corpo. */
  readonly x: number;
  readonly y: number;
  readonly foot: number;
  readonly vx: number;
  readonly vy: number;
  readonly half: number;
  readonly tall: number;
  readonly facing: 1 | -1;
  readonly mode: Mode;
  readonly dead: boolean;
  /** Armando um bote: corpo encolhido, pronto para se lançar para onde aponta. */
  readonly poised?: boolean;
  readonly stunned: boolean;
  readonly weapon: Weapon;
  readonly restingWeapon?: boolean;
  readonly display?: Display | null;
  /** Para onde aponta a cabeça, a arma ou o golpe, em radianos; nulo se está largado. */
  readonly gaze: number | null;
  /** Quanto o corpo está armado para briga, de 0 a 1: boca aberta, corpo erguido, arma apontada. */
  readonly tense: number;
  readonly striking: 'warn' | 'act' | 'rest' | null;
  /** Quanto barulho faz, quanto está escondido e quanta luz leva, de 0 a 1. */
  readonly noise: number;
  readonly hidden: number;
  readonly glow: number;
  /** Abaixado, deitado ou de costas: não ameaça ninguém. */
  readonly low: boolean;
  /** Usa a coroa: de longe se vê que é o rei. */
  readonly crowned: boolean;
  /** O peso que aparenta: quem se ergue parece maior. */
  readonly bulk: number;
  /** Quanto o corpo mostra fraqueza, de 0 a 1: curvado, magro, mancando. Não diz por quê. */
  readonly stoop: number;
  /** O que se vê com clareza: cortes abertos, e um corpo fino demais. De 0 a 1. */
  readonly gore: number;
  readonly gaunt: number;
  /** Tem tamanho de filhote? */
  readonly young: boolean;
  /** Morto: quanto dele ainda há para comer, na medida do peso. */
  readonly remains: number;
  /** Dançando para outro da espécie? */
  readonly courting: boolean;
  readonly sign: Sign | null;
  /** O que estende para o outro pegar. */
  readonly offer: Item | null;
  /** O que mostra na mão. */
  readonly held: Item | null;
  /** Quem ele está segurando, vivo ou morto, e quem o segura. Os dois sentem, e quem olha vê. */
  readonly grip: Life | null;
  readonly captor: Life | null;
  /** Nas costas de quem ele vai, e quem vai nas dele. */
  readonly steed: Life | null;
  readonly rider: Life | null;
  /** Com `near`, os pontos em que o corpo aparece desenhado, se ele chega até ali; sem, só as partes, por alto. */
  zones(near?: Box): readonly Zone[];
  take(blow: Blow): Outcome;
}
/** O próprio corpo: só ele conhece o que tem por dentro. */
export interface Self extends Life { readonly being: Being }

export interface Blow {
  source?: object;
  edge?: Edge;
  from: Life | null;
  hurt: number;
  x: number;
  y: number;
  /** Para onde vai a pancada. */
  angle: number;
  push: number;
  how: 'spear' | 'throw' | 'body' | 'shot' | 'quake' | 'burn' | 'drown';
  part?: Part;
  kind?: StrikeKind;
  shot?: ShotKind;
}
export type Outcome = 'hit' | 'parry' | 'miss';

/** Uma emissão. A situação acompanha a voz para quem a percebe. A resposta não pede outra resposta. */
export interface Call {
  from: Life;
  /** `here`: onde está você? É como o bando se acha. */
  kind: 'alarm' | 'hunt' | 'help' | 'greet' | 'mourn' | 'calm' | 'court' | 'here' | 'voice' | 'reply' | 'point' | 'warning';
  about: Life | null;
  x: number;
  y: number;
  far: number;
  /** Quando foi. */
  at: number;
}

/** Uma coisa solta no chão da sala. */
export interface Thing {
  item: Item;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  still: boolean;
  /** Cravada ou deitada onde está: não cai mais. */
  stuck?: boolean;
  /** Brotou aqui, de pé: na sala de verdade, o pé dela é o chão. */
  root?: boolean;
  /** Quem largou, e há quanto tempo está ali. */
  by: number;
  age: number;
  /** Caiu de quem morreu e vai voltar para buscar: ninguém mais leva. */
  kept: boolean;
  pin?: { id: number; dx: number; dy: number; until: number };
  /** Para onde vai pousando, se for uma alma. */
  goal?: { x: number; y: number };
}

/** Um ninho com ovos. */
export interface Clutch { id: number; kind: Kind; coat: number; x: number; y: number; laid: number; due: number; eggs: Genes[] }

/** Uma marca de dono, arranhada ou esfregada num canto: diz de quem é o lugar, e some com o tempo e a chuva. */
export interface Mark { x: number; y: number; clan: number; kind: Kind; coat: number; at: number }

/** Um lugar da sala que vale conhecer. */
export type HauntKind = 'floor' | 'high' | 'hollow' | 'door' | 'burrow' | 'water' | 'deep' | 'roof' | 'lamp' | 'edge';
export interface Haunt {
  x: number;
  y: number;
  kind: HauntKind;
  to?: string;
  wide: number;
  /** Tem teto em cima? Fica dentro d'água? */
  roofed: boolean;
  wet: boolean;
  /** Quanto pasto ainda há aqui, de 0 a 1: quem pasta gasta, e o tempo devolve. */
  lush: number;
  /** A terra ficou gorda de um corpo que se desfez aqui: o mato volta mais depressa. */
  rich?: number;
  /** Um fogo aceso: quem está com frio se chega. */
  hot?: boolean;
}

/** O que alguém pode saber do lugar em que está. */
export interface Scene {
  readonly lives: readonly Life[];
  readonly calls: readonly Call[];
  readonly things: readonly Thing[];
  readonly clutches: readonly Clutch[];
  readonly marks: readonly Mark[];
  /** As frutas no pé que um corpo destes alcança. */
  picks(legs: Legs): readonly Fruit[];
  /** O terreno; longe do jogador não há, só os lugares. */
  readonly land: Terrain | null;
  readonly sky: Sky;
  /** Segundos de jogo desde que o mundo começou. */
  readonly time: number;
  readonly haunts: readonly Haunt[];
  /** O bando que manda aqui; 0 é ninguém. */
  readonly owner: number;
  /** Quanta luz há neste ponto, de 0 a 1. */
  light(x: number, y: number): number;
  roofed(x: number, y: number): boolean;
  /** Quão quente está neste ponto, e quanto isso castiga quem está nele. */
  warmth(x: number, y: number): number;
  harsh(who: Life): number;
  /** A linha d'água, em pixels; negativa onde não há água parada. */
  readonly line: number;
  /** De quem ele parece estar atrás, olhando de fora: o mais perto da linha para onde aponta. Pode não ser. */
  toward(o: Life): Life | null;
  /** Dá para ver de um ponto ao outro? */
  clear(ax: number, ay: number, bx: number, by: number): boolean;
  call(call: Omit<Call, 'at'>): void;
  /** Deixa a sua marca onde está. */
  brand(by: Self): void;
  /** Um nome para um bando novo. */
  band(): number;
  /** Por qual sala vizinha se vai até lá, para quem conhece o caminho. */
  way(who: Being, to: string): string | null;
  /** De que sala o ar traz o cheiro de um par, se trouxer. */
  scent(who: Being): string | null;
  /** Quanto cheira a caçador dos outros nesta sala ou numa ao lado: quem passa deixa rastro. */
  musk(who: Being, room: string): number;
}

/** Distância entre os corpos, de beira a beira. */
export function gapOf(a: Life, b: Life): number {
  const dx = Math.max(0, Math.abs(a.x - b.x) - a.half - b.half);
  const dy = Math.max(0, Math.abs(a.y - b.y) - (a.tall + b.tall) / 2);
  return hypot(dx, dy);
}
