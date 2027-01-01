import { bondOf, type Being } from './life/being';
import { SOULS } from './souls';
import { isApex, KINDS, type Kind } from './life/species';
import { ROOMS, plan } from './world/atlas';

/**
 * A conta da vida de quem joga: o que ele viu, fez e sofreu. Fica guardada com o mundo e só aparece na pausa. Ninguém do
 * mundo lê isto: é um caderno, não um sentido.
 */
export type Count = Partial<Record<Kind, number>>;
export interface Stats {
  /** Quantos de cada espécie ele já viu de perto, e quais: cada um só conta uma vez. */
  seen: Count;
  met: Set<number>;
  /** Quantos ele matou, e quem o matou. */
  slain: Count;
  fell: Count;
  /** Mortes sem culpado: fome, frio, queda, afogado. */
  lost: number;
  /** Segundos jogados, os desta vida e os da mais longa. */
  time: number;
  life: number;
  best: number;
  /** Pixels andados. */
  walked: number;
  ridden: number;
  jumps: number;
  stabs: number;
  throws: number;
  hits: number;
  meals: number;
  gifts: number;
  voices: number;
  forged: number;
  /** As almas que já teve na mão. */
  souls: Kind[];
}
export const blank = (): Stats => ({ seen: {}, met: new Set(), slain: {}, fell: {}, lost: 0, time: 0, life: 0, best: 0, walked: 0, ridden: 0, jumps: 0, stabs: 0, throws: 0, hits: 0, meals: 0, gifts: 0, voices: 0, forged: 0, souls: [] });

const up = (c: Count, kind: Kind) => { c[kind] = (c[kind] ?? 0) + 1; };
export function meet(s: Stats, { id, kind }: Being) {
  if (s.met.has(id)) return;
  s.met.add(id);
  up(s.seen, kind);
}
/** Alguém morreu: foi ele, ou foi pelas mãos dele? */
export function buried(s: Stats, hero: number, who: Being, by: { id: number; kind: Kind } | null) {
  if (who.id === hero) {
    if (by) up(s.fell, by.kind); else s.lost++;
    s.life = 0;
  } else if (by?.id === hero) { up(s.slain, who.kind); meet(s, who); }
}
export function won(s: Stats, soul: Kind) { if (!s.souls.includes(soul)) s.souls.push(soul); }

const sum = (c: Count) => Object.values(c).reduce((n, v) => n + v, 0);
export const ORDER: readonly Kind[] = [...KINDS.filter((k) => !isApex(k)), ...KINDS.filter(isApex)];

/** O que se mostra além das criaturas. Cada linha é um desenho e um número; `of`, quando há um total. */
export type Line = { icon: string; value: number; of?: number; clock?: boolean };
export function lines(s: Stats, days: number, known: ReadonlySet<string>, friends: number): Line[] {
  const regions = new Set([...known].map((id) => plan(id).region));
  return [
    { icon: 'time', value: s.time, clock: true }, { icon: 'life', value: s.best, clock: true }, { icon: 'day', value: Math.floor(days) }, { icon: 'death', value: sum(s.fell) + s.lost },
    { icon: 'eye', value: Object.keys(s.seen).length, of: KINDS.length }, { icon: 'kill', value: sum(s.slain) }, { icon: 'soul', value: s.souls.length, of: Object.keys(SOULS).length }, { icon: 'heart', value: friends },
    { icon: 'room', value: known.size, of: ROOMS.length }, { icon: 'region', value: regions.size, of: new Set(ROOMS.map((r) => r.region)).size }, { icon: 'walk', value: Math.round(s.walked / 27) }, { icon: 'ride', value: s.ridden, clock: true },
    { icon: 'stab', value: s.stabs }, { icon: 'throw', value: s.throws }, { icon: 'hit', value: s.hits }, { icon: 'forge', value: s.forged },
    { icon: 'jump', value: s.jumps }, { icon: 'eat', value: s.meals }, { icon: 'gift', value: s.gifts }, { icon: 'voice', value: s.voices },
  ];
}
/** Quantos vivos gostam dele de verdade. */
export function friendsOf(hero: number, beings: Iterable<Being>): number {
  let n = 0;
  for (const b of beings) if (b.id !== hero && b.died === null && b.bonds.has(hero) && bondOf(b, hero).like > 0.45) n++;
  return n;
}

/** Como vai para o aparelho: dos já vistos, só os que ainda existem. */
export const packed = (s: Stats, beings: ReadonlyMap<number, unknown>) => ({ ...s, met: [...s.met].filter((id) => beings.has(id)) });
export type Packed = ReturnType<typeof packed>;
/** Um mundo de antes disto começa do zero; o que faltar também. */
export const unpacked = (p: Partial<Packed> | undefined): Stats => ({ ...blank(), ...p, met: new Set(p?.met ?? []) });
