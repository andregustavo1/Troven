import { HERO, type Look } from '../slug';
import { chance } from '../world/random';
import type { Being } from './being';

/** A cara de cada pinguim: a mesma mancha preta de sempre, e o cachecol, o que leva na cabeça e as marcas são só dele. */

const SCARVES = [['#3f8fd0', '#255a94'], ['#e0a030', '#a06a1c'], ['#4aa860', '#2a6e40'], ['#a05ac8', '#683690'], ['#e87aa0', '#a8486c'], ['#58b8b0', '#2f7a78'], ['#d8d0bc', '#948a78'], ['#d06a34', '#8e4020']] as const;
const ROYAL = ['#7a3ab8', '#4a2080'] as const;
const GUARD = ['#3a68b8', '#223f7a'] as const;
/** O pano gasto de quem vive nas ruínas. */
const EXILE = ['#5a5260', '#38323e'] as const;
const BODIES = ['#16151f', '#1b1826', '#141a26', '#1f1820'];
const ARMS = ['#3b3d5e', '#44406a', '#34466a', '#4a3c5a'];
const BEAKS = [['#f39a2d', '#c4661f'], ['#f0b03a', '#c07a22'], ['#ea7f35', '#b0501f']] as const;

export function lookOf(b: Being): Look {
  const roll = (what: number) => chance(b.seed & 0xffff, what, 61);
  const one = <T>(list: readonly T[], what: number) => list[Math.floor(roll(what) * list.length)]!;
  const [beak, beakLow] = one(BEAKS, 3);
  const [scarf, scarfLow] = b.role === 'king' ? ROYAL : b.role === 'guard' ? GUARD : b.role === 'exile' ? EXILE : one(SCARVES, 1);
  const i = Math.floor(roll(2) * BODIES.length);
  const look: Look = { ...HERO, body: BODIES[i]!, arm: ARMS[i]!, beak, beakLow, feet: beak, scarf, scarfLow, size: b.size, bag: b.role === 'explorer', scars: b.scars };
  if (b.role === 'king') return { ...look, crown: true, bag: false };
  if (b.grown < 0.8) return { ...look, bag: false };
  if (b.role === 'guard') return { ...look, extra: 'helm' };
  if (b.role === 'exile') return { ...look, extra: 'hood', tint: '#3e3844' };
  if (b.role === 'explorer') return { ...look, extra: one(['goggles', 'hood', 'feather', undefined] as const, 4), tint: one(['#6a4a2e', '#3a5a4a', '#4a4a78', '#8a3a3a'], 5) };
  return { ...look, extra: b.rank === 'elder' ? 'beard' : one(['cap', 'cap', 'feather', undefined, undefined] as const, 4), tint: scarfLow };
}
