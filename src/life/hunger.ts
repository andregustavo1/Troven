import { isFood, staleness, type Food, type Item } from '../items';
import { FRUITS } from '../world/fruits';
import { fullLife, massOf, type Being } from './being';
import { SPECIES, has, type Kind } from './species';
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
  step: 0.2, weak: 0.38, frail: 0.7,
  /** Com menos que isto na barriga, ou de vida, o corpo já perde agilidade; e o quanto se perde no fim de cada uma. */
  keen: 0.5, whole: 0.88, slow: 0.38, hurt: 0.38,
  /** Calorias da carcaça de um corpo de massa 1, e em quantos segundos ela se desfaz sozinha. */
  flesh: 170, fleshGrows: 1.15, rot: 1100, rotGrows: 0.22,
  /** Quanto entra por segundo comendo, em fração da reserva de quem come. */
  bite: 0.085, graze: 0.016,
  /** Quanto da reserva custa sarar um corpo inteiro. */
  heal: 0.1,
  /** Calorias de um pedaço cortado por um corpo pequeno, e quanto de um corpo inteiro se refaz com uma barriga cheia. */
  cut: 55, nurse: 0.3,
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
  spoil(b, dt);
}

/** Quanto a fome já pesa, de 0 a 1: nada com mais de 20%, e daí para baixo cada vez mais. */
export function lack(b: Being): number {
  const share = fed(b);
  return share > HUNGER.low ? 0 : HUNGER.step + (1 - HUNGER.step) * (1 - share / HUNGER.low);
}
/**
 * Quanto resta da agilidade, com a fome e com as feridas, aos poucos e para todos igual: correr, pular, nadar, voar,
 * deslizar e atacar de novo. O corpo inteiro e alimentado é 1. O que é quebrado pesa à parte (`gait`).
 */
export const pace = (b: Being) => (1 - HUNGER.slow * max(0, 1 - fed(b) / HUNGER.keen)) * (1 - HUNGER.hurt * max(0, 1 - b.life / fullLife(b) / HUNGER.whole));
/** O pulo perde a rapidez, não a altura: ninguém fica preso num lugar por estar fraco. */
export const springOf = (b: Being) => 0.45 + 0.55 * pace(b);
/** Quanto do que come o corpo usa para sarar: de barriga vazia, nada. */
export const mends = (b: Being) => max(0, min(1, (fed(b) - HUNGER.low) / 0.25));
/** O que a fome tira: força e resistência. */
export const strength = (b: Being) => 1 - HUNGER.weak * lack(b);
export const frailty = (b: Being) => 1 + HUNGER.frail * lack(b);

/** Sarar também gasta, e de barriga vazia não se sara. `slow` são os segundos de um corpo inteiro. */
export function mend(b: Being, full: number, dt: number, slow: number) {
  dt *= mends(b);
  if (!dt) return;
  // Uma parte ferida volta com o tempo; quebrada, só a dos pinguins, que se cuidam.
  for (const part of Object.keys(b.limbs) as (keyof Being['limbs'])[]) {
    const worn = b.limbs[part]!;
    if (worn > 0 && (worn < 1 || b.kind === 'penguin')) b.limbs[part] = max(0, worn - (dt / slow) * (worn < 1 ? 0.8 : 0.4));
  }
  if (b.life >= full) return;
  const k = dt / slow;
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

/** Ninguém come carne dos seus, nem morrendo de fome; só os poucos canibais. Vale também para quem joga. */
export const palatable = (eater: Kind, meat: Kind) => eater !== meat || has(eater, 'cannibal');

/** Come do cadáver por `dt` segundos; devolve quanto tirou dele. Vários podem comer do mesmo, e quem quiser larga pela metade. */
export function eat(b: Being, from: Being, dt: number): number {
  const whole = reserveOf(b);
  // De barriga cheia, para: o resto fica para os outros.
  const got = full(b) || !palatable(b.kind, from.kind) ? 0 : min(from.flesh, whole * HUNGER.bite * dt, whole - b.fuel);
  if (got <= 0) return 0;
  from.flesh -= got;
  b.fuel += got;
  nurse(b, got);
  return got;
}
/** Pasta por `dt` segundos num lugar que ainda tem o que comer. */
export function graze(b: Being, dt: number, plenty = 1) {
  if (full(b)) return;
  const whole = reserveOf(b);
  b.fuel = min(whole, b.fuel + whole * HUNGER.graze * plenty * dt);
}
/** Quanto o corpo desta espécie aproveita isto, de 0 a 1. */
export function eats(kind: Kind, item: Item): number {
  const { diet } = SPECIES[kind];
  if (item.type === 'meat' && !palatable(kind, item.from)) return 0;
  return item.type === 'fruit' ? diet.fruit ?? 0 : item.type === 'meat' ? diet[SPECIES[item.from].made] ?? 0 : 0;
}
/** Quanto lhe apetece. */
export const craves = eats;
export const caloriesOf = (item: Food) => (item.type === 'fruit' ? FRUITS[item.of].food * (item.left ?? 1) : item.food);
/** Come o que tem na mão ou na boca, até encher; verdadeiro se acabou com ele. O que não coube continua lá. */
export function savor(b: Being, item: Food): boolean {
  if (!eats(b.kind, item)) return false;
  const all = caloriesOf(item);
  const got = min(all, reserveOf(b) - b.fuel);
  b.fuel += got;
  nurse(b, got);
  if (all - got < max(3, all * 0.12)) return true;
  if (item.type === 'fruit') item.left = (item.left ?? 1) * (1 - got / all); else item.food = all - got;
  return false;
}
/** Comer ajuda quem está ferido a se refazer. */
function nurse(b: Being, got: number) {
  const full = fullLife(b);
  if (b.life > 0 && b.life < full) b.life = min(full, b.life + full * HUNGER.nurse * (got / reserveOf(b)));
}
/** Não cabe mais nada? */
export const full = (b: Being) => fed(b) > 0.985;
/** Arranca um pedaço do cadáver: o tamanho é o da mordida de quem tira, e os corpos grandes dão muitos. */
export function tear(b: Being, from: Being): Food | null {
  if (!edible(from) || from.flesh <= 0 || !palatable(b.kind, from.kind)) return null;
  let food = min(from.flesh, max(HUNGER.cut, reserveOf(b) * 0.25));
  // Uma lasca que sobraria vai junto.
  if (from.flesh - food < food * 0.3) food = from.flesh;
  from.flesh -= food;
  return { type: 'meat', from: from.kind, food };
}
/** A comida que leva também envelhece; passada, desfaz-se. */
export function spoil(b: Being, dt: number) {
  if (isFood(b.carry) && ages(b.carry, dt)) b.carry = null;
  for (const [i, item] of b.bag.entries()) if (isFood(item) && ages(item, dt)) b.bag[i] = null;
}
/** Verdadeiro quando apodreceu de vez. */
export function ages(item: Food, dt: number): boolean {
  item.age = (item.age ?? 0) + dt;
  return staleness(item) >= 1;
}
/** O cadáver perde o valor com o tempo; verdadeiro quando não sobra nada. */
export function rot(b: Being, dt: number): boolean {
  b.flesh -= (b.whole / (HUNGER.rot * max(0.3, massOf(b)) ** HUNGER.rotGrows)) * dt;
  if (b.flesh > 0) return false;
  b.flesh = 0;
  return true;
}
