import type { Item } from '../items';
import { BROKEN, HURT, WHOLE, type Harm } from '../living';
import { between, chance, dice, pick } from '../world/random';
import { reserveOf, strength } from './hunger';
import type { FruitKey } from '../world/fruits';
import { sizeAt, type Genes } from './brood';
import { buildOf, plain, type Build } from './variety';
import type { Place, Tactic } from './memory';
import type { Habit } from './leisure';
import type { Trait } from './puppet';
import type { Part } from './rig';
import { SPECIES, has, isApex, type Kind, type Temper } from './species';

/**
 * Um indivíduo. Não há dois iguais: tamanho, corpo, força, cor e temperamento são dele, e o que lhe acontece fica nele,
 * em cicatrizes, partes quebradas e no que ele lembra de cada um. O pinguim do jogador é um destes, sem nada a mais.
 */
export type Rank = 'common' | 'elder' | 'king' | 'apex';
/**
 * O que alguém guarda de outro: simpatia, medo, quantas vezes já o avisou para não chegar perto, e quem cedeu a quem nas
 * disputas (`over` acima de zero, o outro cedeu; abaixo, ele).
 */
export interface Bond { like: number; fear: number; warned: number; seen: number; over: number }

/** Uma lança que é de alguém: cabo, ponta e a alma que estiver presa nela. */
export interface Lance { shaft: string; tip: string; soul?: Kind }
export const lanceIn = ({ shaft, tip, soul }: Lance): Lance => (soul ? { shaft, tip, soul } : { shaft, tip });

export interface Being {
  id: number;
  kind: Kind;
  seed: number;
  coat: number;
  trait: Trait | null;
  /** De filhote (0) a adulto (1); `prime` é o tamanho que terá. */
  grown: number;
  prime: number;
  size: number;
  heft: number;
  /** As proporções, o tom e as marcas que são só dele. */
  build: Build;
  swift: number;
  force: number;
  tough: number;
  temper: Temper;
  life: number;
  /** Calorias que lhe restam (`hunger.ts`). */
  fuel: number;
  /** Morto: as que sobram no cadáver, e quantas ele tinha. */
  flesh: number;
  whole: number;
  /** Quanto cada parte já apanhou, em fração do que aguenta. */
  limbs: Partial<Record<Part, number>>;
  scars: number[];
  room: string;
  x: number;
  y: number;
  /** As últimas salas por onde andou: volta menos a elas quando procura coisa nova. */
  trail: string[];
  /** Onde mora: a sala e o lugar em que dorme. */
  home: string;
  den: { x: number; y: number } | null;
  pack: number;
  rank: Rank;
  /** De quem é filhote; adulto, de ninguém. */
  parent: number;
  /** Quando nasceu, e com quem formou par. */
  dawn: number;
  mate: number;
  /** Vontade de ter filhotes, que cresce com a vida boa, e a ninhada que já carrega. */
  urge: number;
  brood: { due: number; eggs: Genes[] } | null;
  /** O ninho dele: onde e até quando. */
  nest: { room: string; x: number; y: number; until: number } | null;
  /** Quanto tem encontrado outros da espécie, e quanto acha que há deles demais: só pelos encontros. */
  company: number;
  crowd: number;
  /** Os sustos dos últimos tempos. */
  dread: number;
  bonds: Map<number, Bond>;
  /** O que aprendeu (`memory.ts`): de uma espécie inteira, dos sinais dela, dos lugares, do que come e de como ataca. */
  views: Partial<Record<Kind, number>>;
  signs: Partial<Record<Kind, number>>;
  places: Record<string, Place>;
  tastes: Partial<Record<Kind | FruitKey, number>>;
  skills: Partial<Record<Tactic, number>>;
  /** As manias que foi pegando, de 0 a 1, e o canto de que gosta (`leisure.ts`). */
  habits: Partial<Record<Habit, number>>;
  nook: { room: string; x: number; y: number } | null;
  /** Vai para outra sala: qual, e a partir de quando. `aim` é o destino distante, a várias salas daqui; vazio, nenhum. */
  errand: { to: string; at: number } | null;
  aim: string;
  /** Os enormes comem até não poder mais e dormem por dias; é isto que diz em qual dos dois tempos ele está. */
  sated: boolean;
  /** Até quando anda solto um apex que uma catástrofe acordou. */
  out: number;
  /** Do que foi o último dano sem culpado, só para o diário. */
  ache?: string;
  carry: Item | null;
  /** A lança dele, na mão ou nas costas. */
  spear: Lance | null;
  /** Faz parte do indivíduo, não do que ele solta ao morrer. */
  souls?: Kind[];
  /** Ausente só nas partidas da 5.0. Uma lista vazia é uma escolha. */
  litSouls?: Kind[];
  ashes?: number;
  blazeUntil?: number;
  clashUntil?: number;
  weakness?: number;
  foe?: number;
  fightingUntil?: number;
  snaggedUntil?: number;
  /** O que vai preso na coxa de um pinguim, fora da bolsa: a lanterna. */
  belt: Item | null;
  /** Os sete espaços da bolsa de um pinguim. */
  bag: (Item | null)[];
  /** Vila, posto e ofício dos pinguins; quem não tem, vazio. */
  role: string;
  /** Aparência de um pinguim. */
  look: number;
  /** Dia em que morreu. */
  died: number | null;
}

/** Espaços da bolsa de um pinguim. */
export const BAG = 7;
const TRAITS: readonly Trait[] = ['frost', 'ember', 'moss', 'crystal', 'pale', 'shadow', 'gold', 'star'];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Sorteio que prefere o meio: a maioria é comum, e os extremos são raros. */
const bell = (random: () => number) => (random() + random() + random()) / 1.5 - 1;

/** O rei dos pinguins é um apex: aguenta e bate como um, no corpo de um pinguim grande. */
export const KING = { tough: 20, force: 2, before: { tough: 6, force: 1.5 } };

export interface Origin { id: number; kind: Kind; seed: number; room: string; pack?: number; grown?: number; rank?: Rank; parent?: number; role?: string; look?: number; temper?: Partial<Temper>; size?: number }

export function born({ id, kind, seed, room, pack = 0, grown = 1, rank, parent = 0, role = '', look = 0, temper = {}, size }: Origin): Being {
  const s = SPECIES[kind];
  const random = dice(seed);
  const own = rank ?? (isApex(kind) ? 'apex' : 'common');
  const [lo, hi] = s.size;
  // Os velhos e os que mandam passam do tamanho comum.
  const full = (size ?? (lo + hi) / 2 + (bell(random) * (hi - lo)) / 2) * (own === 'elder' ? 1.18 : own === 'king' ? 1.3 : 1);
  const heft = clamp(1 + bell(random) * 0.16, 0.84, 1.18);
  const own1 = (base: number, spread: number) => clamp(base + bell(random) * spread, 0, 1);
  const base = s.temper;
  const rare = own === 'apex' ? 0.6 : own === 'elder' ? 0.4 : 0.05;
  const trait = random() < rare ? pick(random, TRAITS) : null;
  const tough = clamp(1 + bell(random) * 0.2, 0.75, 1.3) * (own === 'elder' ? 1.35 : own === 'king' ? KING.tough : 1);
  const scars = own === 'elder' ? 2 + Math.floor(random() * 3) : own !== 'common' ? 1 + Math.floor(random() * 2) : random() < 0.22 ? 1 : 0;
  const being: Being = {
    id, kind, seed, coat: Math.floor(random() * s.coats), trait, grown,
    prime: full, size: sizeAt(full, grown), heft, build: plain(),
    // Os magros correm mais, os pesados batem mais.
    swift: clamp(1 + bell(random) * 0.12 - (heft - 1) * 0.4 + (1 - grown) * 0.05, 0.78, 1.25),
    force: clamp(1 + bell(random) * 0.18 + (heft - 1) * 0.5, 0.7, 1.4) * (0.4 + 0.6 * grown) * (own === 'king' ? KING.force : 1),
    tough, temper: {
      brave: temper.brave ?? own1(base.brave, 0.28), fierce: temper.fierce ?? own1(base.fierce, 0.28), curious: temper.curious ?? own1(base.curious + (1 - grown) * 0.25, 0.28),
      tolerant: temper.tolerant ?? own1(base.tolerant, 0.28), loyal: temper.loyal ?? own1(base.loyal, 0.2), greedy: temper.greedy ?? own1(base.greedy, 0.25),
    },
    life: 0, fuel: 0, flesh: 0, whole: 0, limbs: {}, scars: Array.from({ length: scars }, () => random()), room, x: NaN, y: NaN, trail: [], home: room, den: null,
    pack, rank: own, parent, dawn: 0, mate: 0, urge: grown < 1 ? 0 : random() * 0.8, brood: null, nest: null, company: 0.5, crowd: 0.3, dread: 0, bonds: new Map(), views: {}, signs: {}, places: {}, tastes: {}, skills: {}, habits: {}, nook: null, errand: null, aim: '', sated: false, out: 0, carry: null, spear: null, belt: null, bag: kind === 'penguin' ? Array<Item | null>(BAG).fill(null) : [], role, look, died: null,
  };
  being.build = shapeOf(being);
  being.life = fullLife(being);
  // Cada um chega com a fome que calhar.
  being.fuel = (0.5 + random() * 0.45) * reserveOf(being);
  return being;
}

/** O corpo de quem nasce sem pais. Os apex são únicos e o desenho deles é um só; o do pinguim do jogador também. */
export const shapeOf = (b: Being): Build => (b.rank === 'apex' || b.role === 'hero' ? plain() : buildOf(b.seed, SPECIES[b.kind].brood?.way !== 'bud', b.swift, b.force / (0.4 + 0.6 * b.grown)));

export const fullLife = (b: Being) => (b.kind === 'penguin' && b.rank !== 'king' ? SPECIES.penguin.life : SPECIES[b.kind].life * b.tough * b.size ** 1.4);
/** Os que mandam no mundo: um só de cada, não recuam por estarem feridos e deixam a alma. O rei dos pinguins é um deles. */
export const reigns = (b: Being) => b.rank === 'apex' || b.rank === 'king';
export const massOf = (b: Being) => SPECIES[b.kind].mass * b.size ** 2 * b.heft;

/** Quanto cada parte aguenta, em fração da vida dele. Nenhum golpe sozinho quebra uma. */
const HOLDS: Record<Part, number> = { head: 0.5, body: 9, leg: 0.32, wing: 0.24, tail: 0.24, arm: 0.28, shell: 0.4, claw: 0.28 };
export function harmOf(b: Being, part: Part): Harm {
  const worn = b.limbs[part] ?? 0;
  return worn >= 1 - 1e-6 ? BROKEN : worn >= 0.5 - 1e-6 ? HURT : WHOLE;
}
/** O corpo e, na mesma medida, a parte em que pegou. Devolve o estado novo da parte, só quando ele muda. */
/** Quanto a vida já se esvai, de 0 a 1: nada até perder mais de um terço, tudo à beira da morte. */
export const ebb = (b: Being): number => Math.max(0, Math.min(1, (0.64 - b.life / fullLife(b)) / 0.52));
export function wound(b: Being, part: Part, damage: number, cut = 1): Harm | null {
  b.life = Math.max(0, b.life - damage);
  if (part === 'body') return null;
  const before = harmOf(b, part);
  // De uma vez, no máximo passa ao estado seguinte.
  const worn = Math.min((b.limbs[part] ?? 0) + damage * cut / (HOLDS[part] * fullLife(b)), before === WHOLE ? 0.99 : 1);
  b.limbs[part] = worn;
  const after = harmOf(b, part);
  return after === before ? null : after;
}

const STRANGER: Readonly<Bond> = { like: 0, fear: 0, warned: 0, seen: 0, over: 0 };
/** A ausência da seleção identifica o save anterior à 5.1. */
export function lit(b: Being): readonly Kind[] {
  return b.litSouls ?? (b.souls && b.souls.length > 3 ? b.souls.slice(-3) : b.souls) ?? [];
}
export const bondOf = (b: Being, id: number): Readonly<Bond> => b.bonds.get(id) ?? STRANGER;
/** Muda o que ele sente por alguém. Quem é tolerante esquece mais; o rancoroso guarda. */
export function feel(b: Being, id: number, { like = 0, fear = 0, warned = 0, over = 0 }: Partial<Bond>, now = 0): Bond {
  let bond = b.bonds.get(id);
  if (!bond) b.bonds.set(id, (bond = { ...STRANGER }));
  bond.like = clamp(bond.like + (like < 0 ? like * (1.3 - b.temper.tolerant * 0.7) : like), -1, 1);
  bond.fear = clamp(bond.fear + fear, 0, 1);
  bond.warned += warned;
  bond.over = clamp(bond.over + over, -1, 1);
  bond.seen = Math.max(bond.seen, now);
  return bond;
}

/** Isto vai preso na coxa dele, sem ocupar a mão nem a bolsa? */
export const girds = (b: Being, item: Item | null) => item?.type === 'lantern' && b.kind === 'penguin' && !b.belt;
/** Prende na coxa a lanterna que estava na mão ou na bolsa. */
export function gird(b: Being) {
  if (b.kind !== 'penguin' || b.belt) return;
  if (girds(b, b.carry)) { b.belt = b.carry; b.carry = null; return; }
  const at = b.bag.findIndex((i) => i?.type === 'lantern');
  if (at >= 0) { b.belt = b.bag[at]!; b.bag[at] = null; }
}

/** Fica com uma coisa: quem está sem lança empunha a que achou, e o resto vai para a mão ou para a bolsa. Devolve o que não coube. */
export function pocket(b: Being, item: Item): Item | null {
  if (item.type === 'spear' && b.kind === 'penguin' && !b.spear) { b.spear = lanceIn(item); return null; }
  if (girds(b, item)) { b.belt = item; return null; }
  if (!b.carry) { b.carry = item; return null; }
  const free = b.bag.indexOf(null);
  if (free < 0) return item;
  b.bag[free] = item;
  return null;
}

/** O que se reconhece de alguém só de olhar: qual indivíduo, de que espécie e de que bando. */
export interface Badge { readonly id: number; readonly kind: Kind; readonly clan: number }
export const badgeOf = (b: Being): Badge => ({ id: b.id, kind: b.kind, clan: b.pack });
/** Quem manda num lugar: um bando, ou um solitário por conta própria (negativo). */
export const claimOf = (b: { id: number; pack: number }) => b.pack || -b.id;
/** A tabela de nascença, o que ele aprendeu da espécie e o que sente por aquele indivíduo. Dos seus, gosta. */
export function regard(b: Being, other: Badge): number {
  const s = SPECIES[b.kind];
  const own = b.pack && b.pack === other.clan ? 0.55 + b.temper.loyal * 0.4 : 0;
  const kin = b.parent === other.id ? 0.4 : 0;
  return clamp((s.likes[other.kind] ?? 0) + (b.views[other.kind] ?? 0) + bondOf(b, other.id).like + own + kin, -1, 1);
}

/** Deixa este subir nas suas costas? Só de algumas espécies, já crescido, com forças, e de quem confia de verdade. */
export const carries = (b: Being, other: Badge) => has(b.kind, 'mount') && b.died === null && b.grown > 0.8 && b.life > fullLife(b) * 0.3 && regard(b, other) > 0.6;

/** O que ele sabe da própria força: corpo, armas, feridas e fome. Dos outros, só dá para saber o que se vê (`looks`). */
export function might(b: Being, armed = 0): number {
  const whole = 1 - ((b.limbs.leg ?? 0) + (b.limbs.head ?? 0) + (b.limbs.wing ?? 0)) * 0.12;
  return Math.sqrt(fullLife(b) * (0.3 + 0.7 * (b.life / fullLife(b))) * (worst(b.kind) * b.force * b.size + armed * 3)) * whole * strength(b);
}
/** O pior golpe de uma espécie: todo mundo sabe do que um dragão é capaz. */
const WORST: Partial<Record<Kind, number>> = {};
const worst = (kind: Kind) => (WORST[kind] ??= Math.max(0.5, ...SPECIES[kind].attacks.map((a) => a.hurt)));
/** A força de alguém pelo que se vê: a espécie, o tamanho aparente, a arma e o quanto parece fraco. */
export function looks(kind: Kind, bulk: number, armed: number, frail: number): number {
  const s = SPECIES[kind];
  const k = bulk / s.mass;
  return Math.sqrt(s.life * k ** 0.7 * (worst(kind) * k ** 0.5 + armed * 3)) * (1 - frail * 0.55);
}

/** Quanto uma espécie, com este tamanho aparente, interessa como caça a outra; em bando (`band` acima de 1), dá para sonhar mais alto. */
export function preyFor(hunter: Kind, weight: number, prey: Kind, bulk: number, band = 1): number {
  const want = SPECIES[hunter].diet[SPECIES[prey].made] ?? 0;
  // Quem é canibal só se atreve com um igual bem menor.
  if (!want || (hunter === prey && (!has(hunter, 'cannibal') || bulk > weight * band * 0.8))) return 0;
  const ratio = bulk / (weight * band);
  // Pequeno demais não vale a corrida; grande demais, a briga.
  const fit = ratio < 0.08 ? ratio / 0.08 : ratio < 1.1 ? 1 : Math.max(0, 1 - (ratio - 1.1) / 1.6);
  return want * fit;
}

/** Uma onda lenta só dele: o humor do dia, que ninguém consegue decorar. */
export function whim(b: Being, what: number, time: number, speed = 0.05): number {
  const t = time * speed + chance(b.seed & 0xffff, what, 3) * 50;
  const i = Math.floor(t);
  const k = (t - i) ** 2 * (3 - 2 * (t - i));
  const at = (n: number) => chance(n, what, b.seed);
  return at(i) * (1 - k) + at(i + 1) * k;
}
export const mixTemper = (random: () => number, base: Temper, spread: number): Temper => ({
  brave: clamp(base.brave + between(random, -spread, spread), 0, 1), fierce: clamp(base.fierce + between(random, -spread, spread), 0, 1), curious: clamp(base.curious + between(random, -spread, spread), 0, 1),
  tolerant: clamp(base.tolerant + between(random, -spread, spread), 0, 1), loyal: clamp(base.loyal + between(random, -spread, spread), 0, 1), greedy: clamp(base.greedy + between(random, -spread, spread), 0, 1),
});
