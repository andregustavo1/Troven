import { CLIMES, type Sky } from '../world/sky';
import type { RegionKey } from '../world/atlas';
import type { Being } from './being';
import { nocturnal } from './clock';
import { SPECIES, has, type Kind } from './species';

/**
 * O que o tempo faz com os vivos: o calor que cada corpo aguenta, e o que a estação, a chuva e a lua mudam no mato, na
 * vista e na vontade de cada um. Vale para todos do mesmo jeito.
 */
const { abs, max, min } = Math;
const clamp = (v: number, lo = 0, hi = 1) => max(lo, min(hi, v));

/** Entre que calores uma espécie vive bem: os do lugar de onde ela é, com alguma folga. */
const SPANS = new Map<Kind, readonly [number, number]>();
export function comfort(kind: Kind): readonly [number, number] {
  let span = SPANS.get(kind);
  if (!span) {
    let [lo, hi] = [9, -9];
    const { homes } = SPECIES[kind];
    for (const region of Object.keys(homes) as RegionKey[]) {
      const { heat, swing } = CLIMES[region];
      [lo, hi] = [min(lo, heat - swing * 0.6 - 0.2), max(hi, heat + swing * 0.6 + 0.2)];
    }
    if (lo > hi) [lo, hi] = [-0.4, 0.4];
    SPANS.set(kind, (span = [lo, hi]));
  }
  return span;
}
/** Quão longe do que o corpo dele aguenta está este calor: 0 é bem; negativo, frio demais; positivo, quente demais. */
export function strain(heat: number, kind: Kind): number {
  const [lo, hi] = comfort(kind);
  return heat < lo ? heat - lo : heat > hi ? heat - hi : 0;
}

/** O que cai do céu e molha ou machuca, de 0 a 1. */
export const pelting = ({ weather, force }: Sky) => (weather === 'clear' || weather === 'cloud' || weather === 'fog' ? 0 : force);

/** Quanto o tempo anima ou desanima alguém, somado à hora do dia: uns saem com a chuva, a neblina ou a lua cheia; os de corpo frio quase não se mexem no inverno. */
export function stirs({ kind }: Being, sky: Sky): number {
  const s = SPECIES[kind];
  const wet = sky.weather === 'rain' || sky.weather === 'storm' ? sky.force : 0;
  let k = wet * (s.rain - 0.4) * 0.5;
  if (sky.weather === 'fog' && (has(kind, 'still') || has(kind, 'camo') || has(kind, 'lure'))) k += sky.force * 0.25;
  if (nocturnal(kind) && sky.phase === 'night') k += (sky.moon - 0.4) * 0.2;
  if (has(kind, 'wind') && abs(sky.wind) > 0.4) k += 0.15;
  if (sky.summer < -0.5 && (s.made === 'bug' || s.made === 'plant')) k += (sky.summer + 0.5) * 0.7;
  return k;
}
/** Época de filhotes: quase todos nascem no degelo e no verão, para ter o que comer; no inverno, quase nenhum. */
export const spring = (sky: Sky) => clamp(0.82 + 0.4 * (sky.season === 'thaw' ? 0.7 : sky.summer), 0.35, 1.25);
/** Quanto o mato cresce agora: luz, chuva e calor; na seca e no inverno, quase para. */
export const growth = (sky: Sky) => (0.35 + sky.day * 0.75) * clamp(0.35 + sky.damp * 1.1, 0.35, 1.3) * clamp(0.75 + sky.summer * 0.35, 0.4, 1.1) * (sky.rise < -9 ? 0.55 : 1);
/** Quanto da vista o ar turvo tira. */
export const murk = ({ weather, force }: Sky) => (weather === 'fog' ? 0.5 : weather === 'blizzard' ? 0.45 : weather === 'sand' || weather === 'ash' ? 0.3 : weather === 'storm' ? 0.25 : weather === 'rain' || weather === 'snow' ? 0.1 : 0) * force;
/**
 * O que acorda os apex que dormem à espera de uma catástrofe: por quantos dias ainda ficam soltos depois disto; zero é
 * nada. Cada um só sente a do lugar em que está.
 */
export function omen(kind: Kind, sky: Sky): number {
  const { weather, force } = sky;
  const late = sky.phase === 'night';
  switch (kind) {
    case 'leviata': return sky.rise > 11 ? 0.12 : 0;
    case 'verme': return sky.tremor > 0.35 ? 0.55 : weather === 'sand' && force > 0.9 && late ? 0.1 : 0;
    case 'torre': return (weather === 'fog' && force > 0.55) || (weather === 'storm' && force > 0.6) ? 0.15 : 0;
    case 'eclipse': return sky.eclipse > 0.35 ? 0.2 : 0;
    case 'nocego': return late && (sky.moon < 0.15 || (weather !== 'clear' && force > 0.7)) ? 0.06 : 0;
    default: return 0;
  }
}
