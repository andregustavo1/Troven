import { between, dice } from '../world/random';
import { DAY } from '../world/sky';
import { born, type Being } from './being';
import { fed, lack, reserveOf } from './hunger';
import type { Clutch } from './life';
import { SPECIES, type Kind, type Temper } from './species';
import { inherit, type Build } from './variety';

/**
 * Como os bichos se multiplicam. Nada aqui conta quantos existem nem tenta repor quem morreu: nasce alguém quando dois
 * bichos bem comidos, seguros e com abrigo se encontram, se aceitam e fazem um ninho. O filhote puxa aos pais.
 */

/** O que passa de pais para filhos. */
export interface Genes { kind: Kind; seed: number; coat: number; trait: Being['trait']; prime: number; heft: number; swift: number; force: number; tough: number; temper: Temper; parent: number; pack: number; build?: Build }

const { max, min } = Math;
const clamp = (v: number, lo: number, hi: number) => max(lo, min(hi, v));

export const adult = (b: Being) => b.grown >= 0.92;
/** Está pronto para ter filhotes? Só ele sabe; os outros veem a dança. */
export const ripe = (b: Being) => adult(b) && !b.brood && SPECIES[b.kind].brood !== null && b.urge >= (b.company < 0.25 ? 0.45 : 1);

/**
 * A vontade de ter filhotes cresce com a vida que ele leva: barriga cheia, dias sem susto, um canto abrigado e espaço.
 * `calm` e `sheltered` vão de 0 a 1; `season` é o que a época do ano ajuda ou atrapalha.
 */
export function ripen(b: Being, dt: number, calm: number, sheltered: number, season = 1) {
  const { brood } = SPECIES[b.kind];
  if (!brood || !adult(b) || b.brood) return;
  const share = fed(b);
  const rich = clamp((share - 0.28) / 0.36, 0, 1);
  // Onde vê poucos dos seus há comida e canto de sobra; onde vê muitos, falta.
  const room = clamp(2.4 - b.crowd * 2.6, 0, 2.4) * (1 + 2.2 * max(0, 1 - b.crowd / 0.18));
  b.urge = clamp(b.urge + (dt / (brood.rest * DAY)) * rich * calm * sheltered * room * season - (share < 0.2 ? dt / DAY : 0), 0, 1.1);
}

/** Crescer pede comida: com fome, o filhote para no tamanho em que está. */
export function grow(b: Being, dt: number) {
  if (b.grown >= 1) return;
  const { brood } = SPECIES[b.kind];
  const step = (dt / ((brood?.grow ?? 2) * DAY)) * (1 - lack(b));
  b.grown = min(1, b.grown + step);
  b.size = sizeAt(b.prime, b.grown);
  b.fuel = max(0, b.fuel - reserveOf(b) * 0.25 * step);
}
export const sizeAt = (prime: number, grown: number) => prime * (0.5 + 0.5 * grown);

/** Meio de um, meio do outro, e um pouco de acaso. */
export function conceive(a: Being, b: Being, seed: number): Genes {
  const random = dice(seed);
  const [lo, hi] = SPECIES[a.kind].size;
  const blend = (p: number, q: number, spread: number) => { const k = random(); return p * k + q * (1 - k) + (random() - 0.5) * spread; };
  const mood = (k: keyof Temper) => clamp(blend(a.temper[k], b.temper[k], 0.24), 0, 1);
  return {
    kind: a.kind, seed: Math.floor(random() * 2 ** 31), coat: random() < 0.94 ? (random() < 0.5 ? a : b).coat : Math.floor(random() * SPECIES[a.kind].coats),
    trait: random() < 0.5 ? (random() < 0.5 ? a : b).trait : null,
    prime: clamp(blend(a.prime, b.prime, 0.12), lo * 0.88, hi * 1.2), heft: clamp(blend(a.heft, b.heft, 0.1), 0.82, 1.2), swift: clamp(blend(a.swift, b.swift, 0.1), 0.76, 1.28),
    force: clamp(blend(a.force, b.force, 0.14), 0.66, 1.45), tough: clamp(blend(min(1.35, a.tough), min(1.35, b.tough), 0.14), 0.72, 1.35),
    temper: { brave: mood('brave'), fierce: mood('fierce'), curious: mood('curious'), tolerant: mood('tolerant'), loyal: mood('loyal'), greedy: mood('greedy') },
    parent: a.id, pack: a.pack, build: inherit(a.build, b.build, seed),
  };
}

/** Os dois se aceitaram. Quem está mais forte carrega os ovos ou os filhotes, e paga por eles. */
export function wed(a: Being, b: Being, now: number, random: () => number): Being {
  const [mother, father] = fed(a) >= fed(b) ? [a, b] : [b, a];
  const { brood } = SPECIES[a.kind];
  a.mate = b.id;
  b.mate = a.id;
  a.urge = b.urge = 0;
  if (!brood) return mother;
  const n = Math.round(between(random, brood.clutch[0], brood.clutch[1]));
  mother.brood = { due: now + brood.wait * DAY * (brood.way === 'egg' ? 0.25 : 1), eggs: Array.from({ length: n }, () => conceive(mother, father, Math.floor(random() * 2 ** 31))) };
  mother.fuel = max(0, mother.fuel - reserveOf(mother) * 0.06 * n);
  return mother;
}
/** Quem se multiplica sozinho: um pedaço se solta e cresce. */
export function bud(b: Being, now: number, random: () => number) {
  b.urge = 0;
  b.brood = { due: now + (SPECIES[b.kind].brood?.wait ?? 1) * DAY * 0.5, eggs: [conceive(b, b, Math.floor(random() * 2 ** 31))] };
  b.fuel = max(0, b.fuel - reserveOf(b) * 0.12);
}

/** Um filhote que acaba de nascer, com o que os pais lhe deixaram. */
export function hatch(g: Genes, id: number, room: string, now: number): Being {
  const b = born({ id, kind: g.kind, seed: g.seed, room, pack: g.pack, parent: g.parent, grown: 0 });
  Object.assign(b, { coat: g.coat, trait: g.trait ?? b.trait, prime: g.prime, heft: g.heft, swift: g.swift, force: g.force * 0.6, tough: g.tough, temper: { ...g.temper }, scars: [], dawn: now });
  if (g.build) b.build = g.build;
  b.size = sizeAt(b.prime, 0);
  b.life = SPECIES[b.kind].life * b.tough * b.size ** 1.4;
  b.fuel = reserveOf(b) * 0.8;
  b.bonds.set(g.parent, { like: 0.85, fear: 0, warned: 0, seen: now, over: -0.6 });
  return b;
}

/** Quanto falta para o ninho abrir, de 1 (acabou de pôr) a 0. */
export const waiting = (c: Clutch, now: number) => clamp((c.due - now) / max(1, c.due - c.laid), 0, 1);
