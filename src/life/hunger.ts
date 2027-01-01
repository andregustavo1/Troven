import { FRUITS, type FruitKey } from '../world/fruits';
import { massOf, type Being } from './being';
import { SPECIES } from './species';
import { fatten } from './variety';

/**
 * A fome, igual para todos: o pinguim do jogador e qualquer criatura passam pelas mesmas contas. Não há fôlego de correr
 * nem cansaço à parte: viver e fazer força gasta calorias, comer um animal morto as devolve (e uma fruta, menos, a quem
 * come fruta), e quem fica sem elas enfraquece, mas não morre disso.
 */
export const HUNGER = {
  /** Reserva de um corpo de massa 1 e o quanto ela cresce com o peso. */
  reserve: 100, reserveGrows: 0.82,
  /** Gasto de só estar vivo, por segundo; dormindo, menos. */
  idle: 0.014, idleGrows: 0.72, asleep: 0.36,
  /** O máximo que o frio ou o calor somam a esse gasto. */
  harsh: 0.9,
  /** O esforço cresce mais depressa que a reserva: ser grande custa caro. */
  workGrows: 0.9,
  /** A partir daqui, para baixo, começam as penalidades. */
  low: 0.2,
  /** Tamanho do primeiro degrau, e quanto se perde com a reserva no fim. */
  step: 0.2, slow: 0.36, weak: 0.38, frail: 0.7,
  /** Calorias da carcaça de um corpo de massa 1, e em quantos segundos ela se desfaz sozinha. */
  flesh: 170, fleshGrows: 1.15, rot: 1100, rotGrows: 0.22,
  /** Quanto entra por segundo comendo, em fração da reserva de quem come. */
  bite: 0.085, graze: 0.016,
  /** Quanto da reserva custa sarar um corpo inteiro. */
  heal: 0.1,
} as const;

/** O que cada esforço custa a um corpo de massa 1: os de cima por segundo, na velocidade máxima; os outros, a cada vez. */
const COST = {
  run: 0.04, climb: 0.068, crawl: 0.05, swim: 0.05, fly: 0.05, dig: 0.08, push: 0.045,
  jump: 0.16, dash: 0.3, strike: 0.3, throw: 0.34, parry: 0.14, stroke: 0.24, trick: 0.7,
};
export type Effort = keyof typeof COST;

const { abs, max, min } = Math;

/** A reserva cheia deste corpo. */
export const reserveOf = (b: Being) => HUNGER.reserve * massOf(b) ** HUNGER.reserveGrows;
/** Quanto resta, de 0 a 1. Só o próprio corpo sabe. */
export const fed = (b: Being) => b.fuel / reserveOf(b);

/** Gasta com um esforço; `amount` são segundos vezes intensidade, ou quantas vezes. */
export function spend(b: Being, effort: Effort, amount = 1) {
  b.fuel = max(0, b.fuel - COST[effort] * amount * SPECIES[b.kind].thrift * massOf(b) ** HUNGER.workGrows);
}
/** O tempo passando. No frio ou no calor que o corpo dele não aguenta (`harsh`), viver custa mais. */
export function burn(b: Being, dt: number, asleep = false, harsh = 0) {
  b.fuel = max(0, b.fuel - HUNGER.idle * (asleep ? HUNGER.asleep : 1) * (1 + min(HUNGER.harsh, abs(harsh) * 1.1)) * SPECIES[b.kind].thrift * massOf(b) ** HUNGER.idleGrows * dt);
  fatten(b.build, fed(b), dt);
}

/** Quanto a fome já pesa, de 0 a 1: nada com mais de 20%, e daí para baixo cada vez mais. */
export function lack(b: Being): number {
  const share = fed(b);
  return share > HUNGER.low ? 0 : HUNGER.step + (1 - HUNGER.step) * (1 - share / HUNGER.low);
}
/** O que ela tira: velocidade, força e resistência. */
export const pace = (b: Being) => 1 - HUNGER.slow * lack(b);
export const strength = (b: Being) => 1 - HUNGER.weak * lack(b);
export const frailty = (b: Being) => 1 + HUNGER.frail * lack(b);

/** Sarar também gasta; definhando, quase não se sara. `slow` são os segundos de um corpo inteiro. */
export function mend(b: Being, full: number, dt: number, slow: number) {
  // Uma parte ferida volta com o tempo; quebrada, só a dos pinguins, que se cuidam.
  for (const part of Object.keys(b.limbs) as (keyof Being['limbs'])[]) {
    const worn = b.limbs[part]!;
    if (worn > 0 && (worn < 1 || b.kind === 'penguin')) b.limbs[part] = max(0, worn - (dt / slow) * (worn < 1 ? 0.8 : 0.4));
  }
  if (b.life >= full) return;
  const k = (dt / slow) * (1 - 0.85 * lack(b));
  b.life = min(full, b.life + full * k);
  b.fuel = max(0, b.fuel - reserveOf(b) * HUNGER.heal * k);
}

/** Calorias que o corpo dele vira ao morrer. */
export const fleshOf = (b: Being) => HUNGER.flesh * massOf(b) ** HUNGER.fleshGrows;
/** Morreu: o corpo passa a ser comida para quem quiser. Pedra, neve e luz não alimentam ninguém. */
export function carcass(b: Being) {
  b.flesh = b.whole = fleshOf(b) * (edible(b) ? 1 : 0.02);
}
export const edible = (b: Being) => { const { made } = SPECIES[b.kind]; return made === 'meat' || made === 'fish' || made === 'bug'; };
/** Come animais? */
export const hunts = (b: Being) => { const { diet } = SPECIES[b.kind]; return max(diet.meat ?? 0, diet.fish ?? 0, diet.bug ?? 0); };
/** Pasta planta, pedra ou luz? */
export const grazes = (b: Being) => { const { diet } = SPECIES[b.kind]; return max(diet.plant ?? 0, diet.ore ?? 0, diet.light ?? 0); };

/** Come do cadáver por `dt` segundos; devolve quanto tirou dele. Vários podem comer do mesmo, e quem quiser larga pela metade. */
export function eat(b: Being, from: Being, dt: number): number {
  const full = reserveOf(b);
  const got = min(from.flesh, full * HUNGER.bite * dt, full - b.fuel);
  if (got <= 0) return 0;
  from.flesh -= got;
  b.fuel += got;
  return got;
}
/** Pasta por `dt` segundos num lugar que ainda tem o que comer. */
export function graze(b: Being, dt: number, plenty = 1) {
  const full = reserveOf(b);
  b.fuel = min(full, b.fuel + full * HUNGER.graze * plenty * dt);
}
/** Uma fruta, de uma vez só. Devolve quanto entrou; quem é só carnívoro não ganha nada. */
export function savor(b: Being, of: FruitKey): number {
  if (!SPECIES[b.kind].diet.fruit) return 0;
  const got = min(FRUITS[of].food, reserveOf(b) - b.fuel);
  b.fuel += got;
  return got;
}
/** O cadáver perde o valor com o tempo; verdadeiro quando não sobra nada. */
export function rot(b: Being, dt: number): boolean {
  b.flesh -= (b.whole / (HUNGER.rot * max(0.3, massOf(b)) ** HUNGER.rotGrows)) * dt;
  if (b.flesh > 0) return false;
  b.flesh = 0;
  return true;
}
