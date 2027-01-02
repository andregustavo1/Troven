import type { Phase, Sky } from '../world/sky';
import { chance } from '../world/random';
import type { Being } from './being';
import { SPECIES, type Hours, type Kind } from './species';

/**
 * O relógio de cada um. A maioria das espécies é híbrida: vive de dia e de noite, aos cochilos, e é cada indivíduo que pende para
 * um lado. Umas poucas têm hora certa: as do dia, as da noite e as do amanhecer e do entardecer. A hora pesa no sono, no passeio,
 * na caça e no quanto se enxerga no escuro; a fome e o susto passam por cima dela.
 */
const { max, min } = Math;

/** Quanto se mexe em cada parte do dia. */
const AWAKE: Record<Hours, Record<Phase, number>> = {
  any: { dawn: 1, day: 1, dusk: 1, night: 0.95 },
  day: { dawn: 0.7, day: 1, dusk: 0.6, night: 0.08 },
  night: { dawn: 0.45, day: 0.08, dusk: 0.8, night: 1 },
  dusk: { dawn: 1, day: 0.3, dusk: 1, night: 0.8 },
};
/** O quanto o dia, e não a noite, é desta hora: de -1 (noite) a 1 (dia). */
const SUN: Record<Phase, number> = { dawn: 0.1, day: 1, dusk: -0.1, night: -1 };
const hoursOf = (kind: Kind) => SPECIES[kind].hours;

/** Para que lado o híbrido pende, de -1 (noite) a 1 (dia). É de nascença, e vale a vida toda. */
export const leaning = (b: Being) => (hoursOf(b.kind) === 'any' ? chance(b.seed & 0xffff, 29, 5) * 2 - 1 : 0);
/** Quanto a hora o deixa desperto. `nap`, de 0 a 1, vai e vem devagar: é ele que dá os cochilos do híbrido, a qualquer hora. */
export function alert(b: Being, phase: Phase, nap: number): number {
  const base = AWAKE[hoursOf(b.kind)][phase];
  if (hoursOf(b.kind) !== 'any') return base * (0.75 + nap * 0.5);
  // O cochilo é um trecho curto em que quase apaga; fora da hora de que gosta, vem mais vezes.
  const own = leaning(b) * SUN[phase];
  const doze = max(0, min(1, (0.25 - own * 0.1 - nap) / 0.08));
  return (base + own * 0.2) * (0.6 + nap * 0.8) * (1 - doze * 0.85);
}
/** A vontade de caçar nesta hora: fora da sua, só com fome de verdade. */
export function prowl(b: Being, { phase }: Sky, drive: number): number {
  const will = hoursOf(b.kind) === 'any' ? 0.85 + leaning(b) * SUN[phase] * 0.3 : 0.4 + AWAKE[hoursOf(b.kind)][phase] * 0.7;
  return will + (1 - min(1, will)) * min(1, max(0, drive - 0.25) * 1.5);
}
/** Quem é da noite: prefere o escuro para dormir e passear, e a lua mexe com ele. */
export const nocturnal = (kind: Kind) => hoursOf(kind) === 'night' || hoursOf(kind) === 'dusk';
/** Quanto enxerga no escuro. */
export const owl = (kind: Kind) => ({ any: 0.45, day: 0.1, night: 1, dusk: 0.8 })[hoursOf(kind)];
