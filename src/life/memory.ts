import type { Legs } from '../nav';
import { DAY } from '../world/sky';
import { chance } from '../world/random';
import { exitsOf } from '../world/spots';
import type { FruitKey } from '../world/fruits';
import type { Badge, Being } from './being';
import { SPECIES, has, type Kind } from './species';

/**
 * A memória de cada um: os lugares por onde passou, o que aprendeu das outras espécies e dos sinais delas, do que gosta e
 * que jeito de agir lhe tem dado certo. Tudo vem do que ele mesmo viveu, desbota com o tempo e pode estar velho ou errado.
 */

/** O que guarda de uma sala: sossego, sustos, comida, de quem parecia ser e quando esteve lá. */
export interface Place { good: number; bad: number; food: number; owner: number; seen: number }
/** Os jeitos de ir para cima de alguém. */
export type Tactic = 'close' | 'back' | 'flank' | 'wait' | 'high' | 'block';

/** Quantas salas cabem na cabeça: a mais esquecida dá lugar à nova. A de casa nunca some. */
const ROOMS = 18;
const { exp, max, min } = Math;
const clamp = (v: number, lo: number, hi: number) => max(lo, min(hi, v));

// ------------------------------------------------------------------ lugares

export const recall = (b: Being, id: string): Readonly<Place> | null => b.places[id] ?? null;
function placeOf(b: Being, id: string, now: number): Place {
  const known = b.places[id];
  if (known) return known;
  const keys = Object.keys(b.places);
  if (keys.length >= ROOMS) {
    let [old, top] = ['', Infinity];
    for (const k of keys) if (k !== b.home && b.places[k]!.seen < top) [old, top] = [k, b.places[k]!.seen];
    delete b.places[old];
  }
  return (b.places[id] = { good: 0, bad: 0, food: 0, owner: 0, seen: now });
}
/** Esteve lá: o que sentiu fica anotado. */
export function note(b: Being, id: string, now: number, { good = 0, bad = 0, food = 0 }: { good?: number; bad?: number; food?: number }, owner?: number) {
  const p = placeOf(b, id, now);
  p.good = clamp(p.good + good, 0, 1);
  p.bad = clamp(p.bad + bad, 0, 1);
  p.food = clamp(p.food + food, 0, 1);
  p.seen = now;
  if (owner !== undefined) p.owner = owner;
}
/** Quanto uma sala lhe parece valer, pelo que lembra: `hunger` de 0 a 1 puxa para onde comeu. */
export function worthOf(b: Being, id: string, hunger: number): number {
  const p = b.places[id];
  if (!p) return 0;
  return p.good * 0.5 + p.food * (0.3 + hunger) - p.bad * (1.6 - b.temper.brave);
}

/** O próximo passo para uma sala, só por salas que ele conhece, dando a volta nas que lhe deram medo. Nulo: não sabe ir. */
export function route(b: Being, legs: Legs, from: string, to: string): string | null {
  if (from === to) return null;
  if (exitsOf(legs, from).includes(to)) return to;
  const cost = new Map([[from, 0]]);
  const first = new Map<string, string>();
  const open = [from];
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (cost.get(open[i]!)! < cost.get(open[k]!)!) k = i;
    const at = open.splice(k, 1)[0]!;
    if (at === to) return first.get(at) ?? null;
    for (const next of exitsOf(legs, at)) {
      const p = b.places[next];
      if (!p && next !== to) continue;
      const c = cost.get(at)! + 1 + (p?.bad ?? 0) * 5 * (1.3 - b.temper.brave);
      if (c >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, c);
      first.set(next, at === from ? next : first.get(at)!);
      if (!open.includes(next)) open.push(next);
    }
  }
  return null;
}

// ------------------------------------------------------------------ o que aprende dos outros

/** O que sente por uma espécie inteira, tirado do que cada indivíduo dela lhe fez. */
export function judge(b: Being, kind: Kind, by: number) {
  b.views[kind] = clamp((b.views[kind] ?? 0) + by * (by < 0 ? 1.25 - b.temper.tolerant * 0.6 : 1), -0.6, 0.6);
}
/** Quanto acredita no sinal de alguém, de -1 a 1: entre iguais todos se entendem; dos outros, aprende pelo que vem depois. */
export function credence(b: Being, who: Badge): number {
  const learned = b.signs[who.kind] ?? 0;
  const base = who.kind === b.kind ? 0.7 : has(b.kind, 'gossip') ? 0.35 : 0.08 + b.temper.curious * 0.22;
  return clamp(base + learned + (b.bonds.get(who.id)?.like ?? 0) * 0.3, -1, 1);
}
export function heed(b: Being, kind: Kind, by: number) {
  b.signs[kind] = clamp((b.signs[kind] ?? 0) + by, -1, 0.9);
}
const CODES = new Map<string, number>();
const codeOf = (what: string) => {
  let c = CODES.get(what);
  if (c === undefined) { c = 7; for (let i = 0; i < what.length; i++) c = (c * 31 + what.charCodeAt(i)) & 0xffff; CODES.set(what, c); }
  return c;
};
/** Gosto por uma caça ou uma fruta: um pouco nasce com ele, o resto vem do que comeu e do que lhe custou. */
export const taste = (b: Being, what: Kind | FruitKey) => (b.tastes[what] ?? 0) + (chance(b.seed & 0xffff, codeOf(what), 51) - 0.5) * 0.36;
export function relish(b: Being, what: Kind | FruitKey, by: number) {
  b.tastes[what] = clamp((b.tastes[what] ?? 0) + by, -0.6, 0.6);
}
/** Quanto um jeito de atacar lhe tem servido, de -0.7 a 0.7. */
export const skill = (b: Being, how: Tactic) => b.skills[how] ?? 0;
export function learn(b: Being, how: Tactic, by: number) {
  b.skills[how] = clamp(skill(b, how) + by, -0.7, 0.7);
}

/** O tempo passa: o medo dos lugares e das espécies desbota, e quem não se vê há muito tempo vai sendo esquecido. */
export function fade(b: Being, dt: number, now: number) {
  const days = dt / DAY;
  for (const p of Object.values(b.places)) {
    p.bad *= exp(-days / 2.5);
    p.good *= exp(-days / 9);
    p.food *= exp(-days / 5);
  }
  for (const map of [b.views, b.signs, b.tastes, b.skills] as Partial<Record<string, number>>[]) for (const k of Object.keys(map)) {
    map[k] = map[k]! * exp(-days / 14);
    if (Math.abs(map[k]!) < 0.01) delete map[k];
  }
  // Mania que não se repete também passa, mas custa.
  for (const k of Object.keys(b.habits) as (keyof Being['habits'])[]) if ((b.habits[k]! *= exp(-days / 20)) < 0.02) delete b.habits[k];
  // O tolerante esquece a briga em dias; o rancoroso, em semanas. De quem gosta, custa mais a esquecer.
  for (const [id, bond] of b.bonds) {
    const away = now - bond.seen;
    if (away < DAY * 0.5 || id === b.parent || id === b.mate) continue;
    bond.like *= exp(-days / (bond.like < 0 ? 3 + 14 * (1 - b.temper.tolerant) : 12 + 14 * b.temper.loyal));
    bond.fear *= exp(-days / 6);
    bond.over *= exp(-days / 10);
    if (Math.abs(bond.like) < 0.03 && bond.fear < 0.03 && Math.abs(bond.over) < 0.03) b.bonds.delete(id);
  }
}

// ------------------------------------------------------------------ quem disputa com quem

const RIVALS: Partial<Record<Kind, Partial<Record<Kind, boolean>>>> = {};
/** Duas espécies que vivem da mesma coisa brigam por ela. */
export function rivals(a: Kind, b: Kind): boolean {
  if (a === b) return true;
  const row = (RIVALS[a] ??= {});
  let v = row[b];
  if (v === undefined) {
    const [p, q] = [SPECIES[a].diet, SPECIES[b].diet];
    let shared = 0;
    for (const k of Object.keys(p) as (keyof typeof p)[]) if (k !== 'light') shared = max(shared, min(p[k] ?? 0, q[k] ?? 0));
    row[b] = v = shared >= 0.6 && (SPECIES[a].legs.swim === 'only') === (SPECIES[b].legs.swim === 'only');
  }
  return v;
}
/** Quanto faz questão de ter um canto só seu. */
export const turfOf = (b: Being) => (b.grown < 0.92 ? 0 : clamp(b.temper.fierce * 0.5 + (1 - b.temper.tolerant) * 0.55 + (b.rank === 'common' ? 0 : 0.25) - 0.12, 0, 1));
