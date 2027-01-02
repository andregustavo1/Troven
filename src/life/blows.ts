import { keyOf, multiplier, type Edge } from '../relics';
import { BROKEN, HURT, type Harm } from '../living';
import { material, type Item } from '../items';
import { ebb, fullLife, harmOf, reigns, wound, type Being } from './being';
import { frailty, lack, strength } from './hunger';
import type { Blow } from './life';
import type { Part } from './rig';
import { SPECIES, has, type Attack } from './species';

/** As contas de um golpe entre bichos: as mesmas na sala do jogador e longe dele. */

/** Quanto do golpe de outro bicho passa pelo couro, e o que a casca inteira deixa passar. */
const HIDE = 0.4, SHELL = 0.35;
/** O raspão de quem escapou por pouco. */
const GRAZE = 0.22;

/** Com o que um pinguim bate: a lança dele, atirada ou não, ou o bico. */
export const SPEAR: Attack = { kind: 'spear', near: 0, far: 26, hurt: 1.7, act: 0.2, rest: 0.4, dash: 60, by: 'hand', r: 3, push: 80, odds: 1 };
export const HURL: Attack = { kind: 'spear', near: 52, far: 165, hurt: 2, act: 0.12, rest: 0.45, dash: 320, by: 'shot', r: 3, push: 95, odds: 0.5 };
/** O bote, de lança à frente: o mesmo de quem joga, com o corpo encolhido por aviso. */
export const POUNCE: Attack = { kind: 'leap', near: 46, far: 118, hurt: 1.9, act: 0.5, rest: 0.6, dash: 340, by: 'hand', r: 3, push: 110, odds: 0.5 };
export const BEAK: Attack = { kind: 'bite', near: 0, far: 8, hurt: 0.5, act: 0.15, rest: 0.4, dash: 40, by: 'mouth', r: 4, push: 30, odds: 1 };
/** Os golpes que alguém tem agora. */
export const blowsOf = (b: Being): readonly Attack[] => (b.kind === 'penguin' ? b.spear ? [SPEAR, POUNCE] : [BEAK] : SPECIES[b.kind].attacks);
/** O parry está fora do jogo por enquanto, para todos os pinguins. */
const PARRY: boolean = false;
/** Chance de um pinguim atento, de lança na mão, girá-la a tempo de aparar um golpe. */
export const parries = (b: Being) => (PARRY ? 0.24 + b.temper.brave * 0.16 : 0);

const JAWS: Partial<Record<Being['kind'], number>> = {};
/** Quanto ele segura bem quem agarrou: os dentes e as garras da espécie, se ainda estiverem inteiros. */
export function jawOf(b: Being): number {
  const best = (JAWS[b.kind] ??= 1 + Math.min(0.9, Math.max(0, ...SPECIES[b.kind].attacks.filter((a) => (a.by === 'mouth' || a.by === 'hand') && a.kind !== 'spear').map((a) => a.hurt)) / 8));
  return best * (harmOf(b, 'head') === BROKEN || harmOf(b, 'arm') === BROKEN ? 0.6 : 1);
}

/** O estado da parte com que este golpe é dado. */
export function lame(b: Being, a: Attack): Harm {
  if (a.by === 'tail') return harmOf(b, 'tail');
  if (a.by === 'hand') return Math.max(harmOf(b, 'arm'), harmOf(b, 'claw')) as Harm;
  if (a.kind === 'charge' || a.kind === 'leap' || a.by === 'ground') return harmOf(b, 'leg');
  if (a.kind === 'dive') return harmOf(b, 'wing');
  return 0;
}
/** O que um golpe dele tira: tamanho, força, a parte com que bate e a fome entram na conta. */
export function hurtOf(b: Being, a: Attack): number {
  const worn = a.by === 'shot' || a.by === 'ground' ? 0 : lame(b, a);
  // O cabo é o que pesa na lança.
  const shaft = (a.kind === 'spear' || a === POUNCE) && b.spear ? material(b.spear.shaft) : null;
  const heavy = shaft ? shaft.density * multiplier(shaft.key, shaft.density) : 1;
  return a.hurt * heavy * b.force * b.size * strength(b) * (worn === BROKEN ? 0.55 : worn === HURT ? 0.8 : 1);
}

/** Chance de escapar de uma mordida por pouco, atento ao outro: os leves e inteiros escapam mais. */
export function slip(b: Being, mass: number, by: number, limp: number): number {
  return Math.max(0.15, Math.min(0.85, 0.5 + (b.swift - 1) * 1.2 + Math.min(0.25, (by / mass) * 0.02) - lack(b) * 0.4 - (limp < 0.9 ? 0.2 : 0)));
}
/** Quanto de um golpe chega ao corpo dele. `dodged`: levou só o raspão. */
export function felt(b: Being, hurt: number, how: Blow['how'], part: Part, dodged: boolean): number {
  let left = dodged ? hurt * GRAZE : hurt;
  // Couro, pena e escama seguram dentes e garras; ponta de lança, não.
  if (how !== 'spear' && how !== 'throw' && how !== 'burn' && how !== 'drown') left *= HIDE;
  // A casca segura quase tudo, até quebrar.
  if (part === 'shell' && harmOf(b, 'shell') < BROKEN) left *= SHELL;
  return left * frailty(b) * (1 + (b.weakness ?? 0));
}

/** O golpe no corpo: quanto tirou, com que peso, o que mudou na parte, e às vezes uma cicatriz. */
export function suffer(b: Being, hurt: number, part: Part, random: () => number, edge?: Edge): { share: number; weight: number; changed: Harm | null } {
  const full = fullLife(b);
  const weight = Math.max(0, Math.min(1, hurt / Math.max(3, full * 0.16)));
  const changed = wound(b, part, hurt, edge === 'cut' ? 1.7 : 1);
  // O que se quebra cicatriza, mas não volta a ser o que era.
  if (changed === BROKEN) {
    const { lost } = b.build;
    if (part === 'tail') lost.tail = Math.max(0.4, lost.tail * 0.68);
    if (part === 'head') lost.horn = Math.max(0.3, lost.horn * 0.6);
    if (b.scars.length < 7) b.scars.push(random());
  } else if (weight > 0.6 && b.scars.length < 7 && random() < 0.6) b.scars.push(random());
  return { share: hurt / full, weight, changed };
}

/** Quanto ainda anda com as pernas e as asas que tem: 1 é inteiro. */
export function gait(b: Being): number {
  const [leg, wing] = [harmOf(b, 'leg'), harmOf(b, 'wing')];
  return (leg === BROKEN ? 0.5 : leg === HURT ? 0.78 : 1) * (harmOf(b, 'shell') === BROKEN ? 1.35 : 1) * (SPECIES[b.kind].legs.fly && wing === HURT ? 0.8 : 1);
}
/** Quanto o corpo mostra fraqueza, de 0 a 1, venha ela de fome, de ferida ou de perna quebrada: de fora não dá para saber. */
export const stoopOf = (b: Being) => Math.max(0, Math.min(1, (b.weakness ?? 0) * 0.7 + lack(b) * 0.7 + (1 - Math.min(1, gait(b))) * 0.7 + ebb(b) * 0.78));

/** O que cai de quem morre: o que levava, a lança e o que o corpo dele tem de bom. */
export function leftovers(b: Being, random: () => number): Item[] {
  const { gives } = SPECIES[b.kind];
  const out: Item[] = [];
  if (b.carry) out.push(b.carry);
  b.carry = null;
  if (b.belt) out.push(b.belt);
  b.belt = null;
  if (b.spear && !(b.rank === 'king' && b.spear.shaft === 'rei')) out.push({ type: 'spear', ...b.spear });
  else if (has(b.kind, 'spear') && b.kind !== 'penguin' && (b.limbs.arm ?? 0) < 1) out.push({ type: 'spear', shaft: gives[0] ?? 'madeira', tip: gives[1] ?? 'madeira' });
  b.spear = null;
  for (const [i, item] of b.bag.entries()) if (item) { out.push(item); b.bag[i] = null; }
  // Um predador apex deixa a alma: só existe uma de cada.
  if (reigns(b)) out.push({ type: 'soul', of: b.kind },
    { type: 'raw', of: keyOf(b.kind, 'shaft') }, { type: 'raw', of: keyOf(b.kind, 'tip') });
  const n = reigns(b) ? 3 : b.rank === 'elder' ? 2 : b.grown > 0.6 && random() < 0.75 ? 1 : 0;
  for (let i = 0; i < n && gives.length; i++) out.push({ type: 'raw', of: gives[Math.floor(random() * gives.length)]! });
  return out;
}
