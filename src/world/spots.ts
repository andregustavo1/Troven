import type { Legs } from '../nav';
import type { Haunt, HauntKind } from '../life/life';
import { plan, SCREEN } from './atlas';
import { FRUIT_KEYS, type Fruit, type Stem } from './fruits';
import { BODIES, PLACES } from './places';
import { chance } from './random';

/**
 * Os lugares de todas as salas, lidos do levantamento (`places.ts`): onde ficar, por onde sair, onde dão frutas, e quais
 * deles cada jeito de corpo alcança. É só com isto que o mundo distante se move.
 */
export const LETTERS: Readonly<Record<HauntKind, string>> = { floor: 'f', high: 'h', hollow: 'o', door: 'd', burrow: 'b', water: 'w', deep: 'p', roof: 'r', lamp: 'l', edge: 'e' };
const KIND = Object.fromEntries(Object.entries(LETTERS).map(([k, v]) => [v, k])) as Readonly<Record<string, HauntKind>>;
/** A fruta e de onde ela sai, uma letra para cada. */
export const FRUITY = 'abcdefghi', STEMS: readonly Stem[] = ['floor', 'roof', 'branch', 'vine', 'deep'];

/** O que distingue um jeito de corpo de outro. */
const KEYS = new Map<Legs, string>();
/** As pernas de cada espécie são sempre o mesmo objeto: o texto se monta uma vez só. */
export function legsKey(l: Legs): string {
  let k = KEYS.get(l);
  if (k === undefined) KEYS.set(l, (k = spell(l)));
  return k;
}
const spell = (l: Legs) => `${l.jump}/${l.leap}/${+l.vines}${+l.walls}${+l.fly}${l.swim[0]}${l.wide}${l.tall}/${l.drop}${l.lava ? 'l' : ''}${l.stand ? `s${l.stand}` : ''}`;
const ROW = new Map(BODIES.map((k, i) => [k, i]));
const rows = new WeakMap<Legs, number>();
const rowOf = (l: Legs) => {
  let r = rows.get(l);
  if (r === undefined) rows.set(l, (r = ROW.get(legsKey(l)) ?? -1));
  return r;
};

/** Os lugares de uma sala, e quais deles cada corpo alcança. */
export interface Places {
  haunts: readonly Haunt[];
  reach(legs: Legs): readonly boolean[];
  /** Qual é o lugar mais próximo de um ponto. */
  at(x: number, y: number): number;
  fruits: readonly Fruit[];
  /** A fruta número `i` está ao alcance deste corpo? */
  picks(legs: Legs, i: number): boolean;
}
const KNOWN = new Map<string, Places>();
export function placesOf(id: string): Places {
  let p = KNOWN.get(id);
  if (!p) KNOWN.set(id, (p = read(id)));
  return p;
}
const { abs, max, min } = Math;
const NONE: readonly boolean[] = [];
const parse = (v: string) => parseInt(v, 36);

function read(id: string): Places {
  const [list = '', sets = '', ways = '', trees = ''] = PLACES[id]!.split('|');
  const haunts = list.split(' ').map((w): Haunt => {
    const [at, to] = w.split('>') as [string, string?];
    const [x, y, wide] = at.slice(2).split('.').map(parse) as [number, number, number];
    const flag = +at[1]!;
    const kind = KIND[at[0]!]!;
    return { kind, x, y, wide, to, roofed: flag >= 2, wet: flag % 2 === 1, lush: to ? 0 : 0.45 + chance(Math.floor(x), Math.floor(y), 21) * 0.55, hot: kind === 'lamp' };
  });
  const bits = sets.split(' ').map((hex) => haunts.map((_, i) => ((parseInt(hex[i >> 2] ?? '0', 16) >> (i & 3)) & 1) === 1));
  // O lugar mais próximo de cada quadradinho da sala, calculado na primeira vez que alguém pergunta.
  const { w, h } = plan(id);
  const [cols, lines] = [w * SCREEN.cols, h * SCREEN.rows];
  const cells = new Uint8Array(cols * lines);
  const at = (x: number, y: number) => {
    const [c, r] = [max(0, min(cols - 1, (x / 8) | 0)), max(0, min(lines - 1, (y / 8) | 0))];
    let k = cells[r * cols + c]!;
    if (!k) {
      let top = Infinity;
      for (const [i, q] of haunts.entries()) {
        const d = abs(q.x - c * 8 - 4) + abs(q.y - r * 8 - 4) * 1.6;
        if (d < top) [k, top] = [i + 1, d];
      }
      cells[r * cols + c] = k;
    }
    return k - 1;
  };
  const who: string[] = [];
  const fruits = trees ? trees.split(' ').map((w): Fruit => {
    const [x, y, stem, low, mask] = w.slice(2).split('.') as [string, string, string, string, string];
    who.push(mask);
    const letter = w[0]!.toLowerCase();
    return { kind: FRUIT_KEYS[FRUITY.indexOf(letter)]!, from: STEMS[+w[1]!]!, x: parse(x), y: parse(y), stem: parse(stem), low: parse(low), lead: letter !== w[0], ripe: 0 };
  }) : [];
  return {
    haunts, at, fruits,
    reach: (legs) => (rowOf(legs) < 0 ? NONE : bits[parse(ways[rowOf(legs)]!)]!),
    picks: (legs, i) => { const r = rowOf(legs); return r >= 0 && ((parseInt(who[i]![r >> 2] ?? '0', 16) >> (r & 3)) & 1) === 1; },
  };
}

/** As frutas de uma sala, como estavam quando o mundo começou. */
export const orchardOf = (id: string): Fruit[] => placesOf(id).fruits.map((f) => ({ ...f, ripe: 0.05 + chance(f.x, f.y, 33) * 1.5 }));

/** As salas vizinhas a que este corpo consegue ir a partir daqui: a passagem precisa servir dos dois lados. */
const EXITS = new Map<string, readonly string[]>();
export function exitsOf(legs: Legs, id: string): readonly string[] {
  const key = `${legsKey(legs)} ${id}`;
  let out = EXITS.get(key);
  if (!out) {
    const doors = (room: string) => { const p = placesOf(room); const ok = p.reach(legs); return p.haunts.filter((h, i) => h.to && ok[i]).map((h) => h.to!); };
    EXITS.set(key, (out = [...new Set(doors(id))].filter((to) => doors(to).includes(id))));
  }
  return out;
}
/** O mesmo, com uma saída só de ida para o gigante que está numa sala de onde, pelas regras, não sairia: ele força a passagem. */
export function leavesOf(legs: Legs, id: string): readonly string[] {
  const out = exitsOf(legs, id);
  if (out.length || !legs.stand) return out;
  const all = [...new Set(placesOf(id).haunts.filter((h) => h.to && h.kind === 'door').map((h) => h.to!))];
  const good = all.filter((to) => exitsOf(legs, to).length);
  return good.length ? good : all;
}
/** Quanto deste corpo cabe na sala: os lugares, fora as saídas, a que ele chega. */
export function roomFor(legs: Legs, id: string): readonly Haunt[] {
  const p = placesOf(id);
  const ok = p.reach(legs);
  return p.haunts.filter((h, i) => ok[i] && !h.to);
}
const STEPS = new Map<string, ReadonlyMap<string, string>>();
/** A sala vizinha por onde se vai de uma a outra, pelo caminho com menos salas; nulo se este corpo não chega lá. */
export function hop(legs: Legs, from: string, to: string): string | null {
  if (from === to) return null;
  const key = `${legsKey(legs)} ${to}`;
  let steps = STEPS.get(key);
  if (!steps) {
    const next = new Map<string, string>();
    const line = [to];
    for (const at of line) for (const near of exitsOf(legs, at)) if (near !== to && !next.has(near)) { next.set(near, at); line.push(near); }
    STEPS.set(key, (steps = next));
  }
  return steps.get(from) ?? null;
}

/** Até onde um corpo destes alcança com a boca, pulando do chão. */
const lift = (l: Legs) => l.tall * 8 + l.jump * 0.85;
/** Onde o corpo se põe para pegar a fruta: junto dela, para quem voa, nada ou anda no teto; embaixo, para quem pula. */
export function stand(f: { x: number; y: number; low: number; from?: Stem }, legs: Legs): { x: number; y: number; jumps: boolean } {
  if (legs.fly || legs.swim === 'only' || (f.from === 'deep' && legs.swim !== 'no')) return { x: f.x, y: f.y, jumps: false };
  const up = f.low - f.y;
  if (legs.walls && up > lift(legs)) return { x: f.x, y: f.y, jumps: false };
  return { x: f.x, y: f.low, jumps: up > legs.tall * 8 - 4 };
}
export const tooHigh = (f: Fruit, legs: Legs) => stand(f, legs).y === f.low && f.low - f.y > lift(legs);
