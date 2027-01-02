import type { RegionKey } from './atlas';
import { chance, noise, wave } from './random';

/**
 * O tempo do mundo: hora, estação, lua, o que cai do céu, a água que sobe e desce e os acontecimentos grandes. Nada disso
 * tem roteiro: são campos lentos de umidade, vento e pressão que atravessam o mapa, e o tempo de cada lugar sai do
 * encontro deles. Vale para todos, com ou sem o jogador por perto, e a mesma hora dá sempre o mesmo céu.
 */

/** Segundos de jogo num dia inteiro, e dias num ano. */
export const DAY = 780, YEAR = 12;

export type Weather = 'clear' | 'cloud' | 'rain' | 'storm' | 'snow' | 'blizzard' | 'ash' | 'sand' | 'fog';
export type Phase = 'dawn' | 'day' | 'dusk' | 'night';
export type Season = 'thaw' | 'warm' | 'fall' | 'deep';
export const SEASONS: readonly Season[] = ['thaw', 'warm', 'fall', 'deep'];
export type Rgb = readonly [number, number, number];
/** O que vem vindo, para quem sente a pressão, o chão ou o ar mudarem. */
export type Threatens = 'storm' | 'blizzard' | 'flood' | 'quake' | 'eclipse';
export interface Omen { kind: Threatens; near: number }

export interface Sky {
  /** Hora, de 0 a 24. */
  hour: number;
  phase: Phase;
  /** Quanto a luz do céu clareia, e de que cor. */
  day: number;
  light: Rgb;
  /** Como o céu pintado se tinge. */
  tint: Rgb;
  stars: number;
  weather: Weather;
  /** Força do que cai e do vento; o sinal do vento é o lado. */
  force: number;
  wind: number;
  /** Clarão de relâmpago, de 0 a 1. */
  flash: number;
  season: Season;
  /** −1 no meio do inverno, 1 no do verão. */
  summer: number;
  /** Quão quente está a céu aberto e debaixo da terra: −1 é gelo que mata, 1 é fornalha. */
  heat: number;
  earth: number;
  /** Umidade, de 0 a 1: é o que faz o mato voltar. */
  damp: number;
  /** Quanto a água subiu (positivo) ou baixou, em pixels. */
  rise: number;
  /** A lua: 0 é nova, 1 é cheia; `wax`, se está crescendo. */
  moon: number;
  wax: boolean;
  /** Quanto do sol a lua tapa. */
  eclipse: number;
  /** Força do tremor de terra. */
  tremor: number;
  aurora: number;
  /** Chuva de estrelas. */
  shower: number;
  omen: Omen | null;
}

const { abs, cos, exp, floor, max, min, sign, PI } = Math;
const clamp = (v: number, lo = 0, hi = 1) => max(lo, min(hi, v));
const ease = (t: number) => { const v = clamp(t); return v * v * (3 - 2 * v); };
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** O clima de cada região: onde fica no mundo, de leste a oeste, o calor médio, quanto ele muda no ano, a umidade e o que o vento levanta. */
interface Clime { at: number; heat: number; swing: number; damp: number; dust?: 'ash' | 'sand'; over?: RegionKey }
export const CLIMES: Readonly<Record<RegionKey, Clime>> = {
  coast: { at: 2, heat: -0.45, swing: 0.2, damp: 0.52 }, reef: { at: 2, heat: -0.28, swing: 0.08, damp: 0.7, over: 'coast' },
  village: { at: 7, heat: -0.5, swing: 0.2, damp: 0.42 }, valley: { at: 12, heat: -0.58, swing: 0.24, damp: 0.47 }, peaks: { at: 13, heat: -0.76, swing: 0.16, damp: 0.52 },
  forest: { at: 17, heat: 0.1, swing: 0.3, damp: 0.6 }, swamp: { at: 20, heat: 0.28, swing: 0.22, damp: 0.8 }, ruins: { at: 24, heat: 0.45, swing: 0.24, damp: 0.12, dust: 'sand' },
  bones: { at: 25, heat: 0.05, swing: 0.06, damp: 0.35, over: 'ruins' }, volcano: { at: 29, heat: 0.78, swing: 0.06, damp: 0.18, dust: 'ash' }, crater: { at: 33, heat: -0.05, swing: 0.2, damp: 0.1, dust: 'ash' },
  crystal: { at: 11, heat: -0.08, swing: 0.03, damp: 0.55, over: 'valley' }, temple: { at: 16, heat: 0.12, swing: 0.04, damp: 0.25, over: 'forest' },
  salt: { at: 3, heat: -0.15, swing: 0.2, damp: 0.14, dust: 'sand' }, abyss: { at: 3, heat: -0.2, swing: 0.03, damp: 0.7, over: 'coast' },
  mine: { at: 13, heat: 0, swing: 0.04, damp: 0.3, over: 'valley' }, fungi: { at: 20, heat: 0.15, swing: 0.05, damp: 0.85, over: 'swamp' }, hive: { at: 26, heat: 0.35, swing: 0.06, damp: 0.3, over: 'ruins' },
  canopy: { at: 20, heat: 0.12, swing: 0.3, damp: 0.52 }, plains: { at: 26, heat: 0.2, swing: 0.34, damp: 0.44 }, ashwood: { at: 32, heat: 0.25, swing: 0.25, damp: 0.22, dust: 'ash' },
  dunes: { at: 40, heat: 0.6, swing: 0.3, damp: 0.05, dust: 'sand' },
};

/** Quanto do dia cada tempo tira. */
const VEIL: Record<Weather, number> = { clear: 0, cloud: 0.12, rain: 0.26, storm: 0.44, snow: 0.1, blizzard: 0.3, ash: 0.24, sand: 0.22, fog: 0.14 };
const GREY: Record<Weather, Rgb> = {
  clear: [1, 1, 1], cloud: [0.92, 0.93, 0.96], rain: [0.68, 0.76, 0.84], storm: [0.46, 0.52, 0.64], snow: [0.94, 0.97, 1.02], blizzard: [0.84, 0.9, 1], ash: [0.8, 0.72, 0.72], sand: [1.08, 0.9, 0.7], fog: [0.94, 0.98, 0.97],
};
/** Quanto cada tempo esfria ou esquenta. */
const COOLS: Record<Weather, number> = { clear: 0, cloud: -0.02, rain: -0.1, storm: -0.15, snow: -0.08, blizzard: -0.32, ash: 0.05, sand: 0.1, fog: -0.05 };

// ------------------------------------------------------------------ o ano e o céu

export const seasonAt = (time: number): Season => SEASONS[floor(((time / YEAR) % 1) * 4)]!;
/** O meio do verão é o meio de `warm`; o do inverno, o de `deep`. */
export const summerAt = (time: number) => cos(2 * PI * (time / YEAR - 0.375));
/** Horas em que o sol nasce e se põe: no inverno os dias são curtos. */
const rises = (summer: number) => 6.2 - 1.3 * summer, sets = (summer: number) => 18.6 + 1.3 * summer;
/** Mesmo amanhecer local do céu. Eclipses não iniciam outro dia. */
export function dawnDay(seconds: number) {
  const t = seconds / DAY;
  return floor(t) - ((t % 1) * 24 < rises(summerAt(t)) - 1.2 ? 1 : 0);
}
const sunAt = (hour: number, summer: number) => ease((hour - rises(summer) + 1.2) / 2.4) * (1 - ease((hour - sets(summer) + 1) / 2.6));

/** Dias de uma lua à outra. */
const MOON = 3.9;
const moonAge = (time: number, seed: number) => (((time / MOON + chance(1, 50, seed) * 0.5 + 0.1) % 1) + 1) % 1;
/** Numa lua nova, de vez em quando, ela passa na frente do sol, perto do meio-dia. */
export function eclipseAt(time: number, seed: number): number {
  const shift = chance(1, 50, seed) * 0.5 + 0.1;
  const near = Math.round(time / MOON + shift);
  for (let k = near - 1; k <= near + 1; k++) {
    if (k < 1 || chance(k, 51, seed) > 0.56) continue;
    const t = floor((k - shift) * MOON) + 0.44 + chance(k, 52, seed) * 0.13;
    if (t > 1.5 && abs(time - t) < 0.13) return ease((0.13 - abs(time - t)) / 0.07);
  }
  return 0;
}

// ------------------------------------------------------------------ a terra que treme

interface Quake { t: number; at: number; power: number }
/** Um dia tem ou não o seu tremor. O primeiro do mundo não vem logo. */
function quakeOf(day: number, seed: number): Quake | null {
  if (day < 1 || chance(day, 41, seed) > 0.36) return null;
  return { t: day + (day < 2 ? 0.6 : 0) + chance(day, 42, seed) * (day < 2 ? 0.4 : 1), at: 5 + chance(day, 43, seed) * 36, power: 0.4 + chance(day, 44, seed) * 0.6 };
}
/** Quanto treme num lugar: o abalo, e depois dele uns menores. */
export function tremorAt(at: number, time: number, seed: number): number {
  let sum = 0;
  for (const day of [floor(time) - 1, floor(time)]) {
    const q = quakeOf(day, seed);
    if (!q) continue;
    const reach = q.power * clamp(1.25 - abs(at - q.at) / 17);
    for (const [late, k, long] of [[0, 1, 11], [38, 0.5, 5], [95, 0.34, 4]] as const) {
      const s = (time - q.t) * DAY - late;
      if (s > 0 && s < long) sum = max(sum, reach * k * ease(s / 1.2) * ease((long - s) / 3));
    }
  }
  return sum;
}
/** O próximo abalo, ou o que ainda ecoa, a menos de `within` dias: de onde vem e com que força. */
export function quakeNear(time: number, seed: number, within = 0.25): Quake | null {
  for (let day = floor(time - within); day <= floor(time + within); day++) { const q = quakeOf(day, seed); if (q && abs(q.t - time) < within) return q; }
  return null;
}

// ------------------------------------------------------------------ o que vem pelo ar

/** Uma frente de ar úmido que atravessa o mundo: chega primeiro a um lado e só depois ao outro. */
const front = (at: number, time: number, seed: number) => noise(at / 9 - time * 0.95 + 400, time * 0.24 + 40, seed + 11) * 0.72 + noise(at / 4 - time * 2.1 + 400, time * 0.6, seed + 12) * 0.28;
const gale = (at: number, time: number, seed: number) => noise(at / 7 - time * 1.6 + 700, time * 0.7 + 9, seed + 13);

interface Air { weather: Weather; force: number; wind: number; damp: number; heat: number }
/** O tempo a céu aberto numa região. */
export function airAt(region: RegionKey, time: number, seed: number): Air {
  const { at, heat: usual, swing, damp: moist, dust } = CLIMES[region];
  const summer = summerAt(time);
  const hour = (time % 1) * 24;
  const sun = sunAt(hour, summer);
  const [f, g] = [front(at, time, seed), gale(at, time, seed)];
  // Uma onda de calor ou de frio, que dura dias.
  const spell = (wave(time * 0.7 + 300, seed + 14) - 0.5) * 0.24;
  let heat = usual + swing * summer + spell + (sun - 0.5) * 0.18;
  // No degelo e na queda chove mais; no verão, menos, mas com mais força.
  const wetter = summer * -0.05 + 0.03;
  const wet = f * 0.92 + moist * 0.4 + wetter;
  const fall = ease((wet - 0.735) / 0.16);
  const gust = ease((g - 0.52) / 0.22);
  const side = wave(time * 2.3 + at, seed + 15) * 2 - 1;
  const damp = clamp(moist * 0.55 + f * 0.6 - 0.12 + fall * 0.25);
  let weather: Weather = 'clear';
  let force = 0;
  if (fall > 0.08) {
    const cold = heat < -0.3;
    weather = gust * fall > 0.45 ? (cold ? 'blizzard' : 'storm') : cold ? 'snow' : 'rain';
    force = clamp(fall * (0.6 + gust * 0.5));
  } else if (dust && g > (dust === 'sand' ? 0.56 : 0.5)) [weather, force] = [dust, ease((g - (dust === 'sand' ? 0.56 : 0.5)) / 0.14)];
  else if (moist > 0.4 && g < 0.46 && wet > 0.56 && sun < 0.75) [weather, force] = ['fog', ease((wet - 0.56) / 0.1) * ease((0.46 - g) / 0.1) * ease((0.75 - sun) / 0.4)];
  else if (wet > 0.6) [weather, force] = ['cloud', ease((wet - 0.6) / 0.1)];
  heat += COOLS[weather] * force;
  return { weather, force, wind: clamp(side * (0.16 + 0.5 * g) + (gust > 0.2 ? sign(side || 1) * gust * 0.45 : 0), -1, 1), damp, heat };
}

// ------------------------------------------------------------------ a água

/** Chuva caída nos últimos dias, neve derretendo e o que o calor secou. */
const wells = new Map<string, number>();
function well(region: RegionKey, step: number, seed: number): number {
  const key = `${region}${step}:${seed}`;
  const known = wells.get(key);
  if (known !== undefined) return known;
  let [sum, all] = [0, 0];
  for (let k = 0; k < 26; k++) {
    const t = step / 8 - k / 8;
    const w = exp(-k / 9);
    const { weather, force, heat } = airAt(region, t, seed);
    const pour = weather === 'storm' ? 1.35 : weather === 'rain' ? 0.85 : weather === 'snow' || weather === 'blizzard' ? 0.25 : 0;
    // A neve do inverno desce derretida no degelo.
    const melt = CLIMES[region].heat < 0.2 && seasonAt(max(0, t)) === 'thaw' ? 0.16 : 0;
    sum += w * (force * pour + melt - max(0, heat) * 0.1);
    all += w;
  }
  if (wells.size > 4000) wells.clear();
  const v = sum / all;
  wells.set(key, v);
  return v;
}
/** O costume de cada região, para saber o que nela é cheia e o que é seca: o nível de sempre, o dos dias mais secos e o dos mais molhados. */
const usuals = new Map<string, readonly [number, number, number]>();
function usual(region: RegionKey, seed: number) {
  const key = `${region}:${seed}`;
  let u = usuals.get(key);
  if (!u) {
    const list = Array.from({ length: 112 }, (_, i) => well(region, i * 3 + 8, seed)).sort((a, b) => a - b);
    usuals.set(key, (u = [list[56]!, max(0.01, list[56]! - list[11]!), max(0.01, list[100]! - list[56]!)]));
  }
  return u;
}
/** O nível da água: acima de `FLOOD` é cheia; abaixo de `DROUGHT`, seca. No começo do mundo, o de sempre. */
export function levelAt(region: RegionKey, time: number, seed: number): number {
  const at = CLIMES[region].over ?? region;
  const step = floor(time * 8);
  const k = time * 8 - step;
  const [middle, dry, wet] = usual(at, seed);
  const v = well(at, step, seed) * (1 - k) + well(at, step + 1, seed) * k - middle;
  return clamp((v > 0 ? (v / wet) * FLOOD : (v / dry) * -DROUGHT) * ease((time - 0.5) / 1.5), -2, 3);
}
export const FLOOD = 1.5, DROUGHT = -1;
/** Em pixels, com a maré da lua no mar. */
function riseAt(region: RegionKey, time: number, seed: number): number {
  const level = levelAt(region, time, seed);
  const sea = region === 'coast' || region === 'reef' || region === 'abyss' ? cos(time * 4 * PI) * (2 + 3 * abs(cos(moonAge(time, seed) * 2 * PI))) : 0;
  return level * 10 + sea;
}

// ------------------------------------------------------------------ o céu inteiro

export function skyAt(region: RegionKey, time: number, seed: number): Sky {
  const clime = CLIMES[region];
  const hour = (time % 1) * 24;
  const summer = summerAt(time);
  const { weather, force, wind, damp, heat } = clime.over ? { ...airAt(clime.over, time, seed), weather: 'clear' as const, force: 0, heat: clime.heat + clime.swing * summer } : airAt(region, time, seed);
  const sun = sunAt(hour, summer);
  const eclipse = eclipseAt(time, seed);
  const age = moonAge(time, seed);
  const moon = 0.5 - 0.5 * cos(age * 2 * PI);
  const [up, down] = [rises(summer), sets(summer)];
  // Dourado de manhã e no fim da tarde.
  const gold = max(ease(1 - abs(hour - up - 0.4) / 1.7), ease(1 - abs(hour - down - 0.1) / 1.9));
  const veil = VEIL[weather] * force;
  const noon = sun * (1 - eclipse * 0.86);
  let tint = mix([0.13 + moon * 0.05, 0.16 + moon * 0.06, 0.35 + moon * 0.09], [1, 1, 1], noon);
  tint = mix(tint, [1.04, 0.74, 0.66], gold * 0.62 * (1 - eclipse));
  if (eclipse) tint = mix(tint, [0.5, 0.2, 0.26], eclipse * sun * 0.55);
  const grey = mix([1, 1, 1], GREY[weather], force);
  tint = [tint[0] * grey[0], tint[1] * grey[1], tint[2] * grey[2]];
  let light = mix([0.62, 0.76, 1.16], [1, 1, 1], sun);
  light = mix(light, [1.1, 0.88, 0.74], gold * 0.6);
  if (eclipse) light = mix(light, [1.2, 0.62, 0.6], eclipse * 0.7);
  let flash = 0;
  if (weather === 'storm' && force > 0.4) {
    // Relâmpagos em pares, de vez em quando.
    const beat = (time * DAY) / 7;
    const b = floor(beat);
    if (chance(b, 9, seed) < 0.55) {
      const t = (beat - b) * 7 - chance(b, 10, seed) * 5;
      flash = t > 0 && t < 0.1 ? 1 : t > 0.16 && t < 0.34 ? 1 - (t - 0.16) / 0.18 : 0;
    }
  }
  const night = floor(time - 0.5);
  const dark = 1 - sun;
  const open = 1 - min(1, force * (weather === 'clear' ? 0 : 2));
  const cold = clime.heat < -0.4 && !clime.over;
  return {
    hour, phase: eclipse > 0.55 || hour < up - 1.2 || hour >= down + 1.5 ? 'night' : hour < up + 1.8 ? 'dawn' : hour < down - 1.2 ? 'day' : 'dusk',
    day: max(0.12 + moon * 0.12, 0.2 + noon * 0.8) * (1 - veil), light: [light[0] * grey[0], light[1] * grey[1], light[2] * grey[2]], tint, stars: max(dark, eclipse) * (1 - min(1, veil * 3)), weather, force, wind, flash,
    season: seasonAt(time), summer, heat: heat - eclipse * 0.12, earth: clime.heat * 0.7 + 0.04 + clime.swing * summer * 0.3, damp, rise: riseAt(region, time, seed), moon, wax: age < 0.5, eclipse, tremor: tremorAt(clime.at, time, seed),
    aurora: cold && dark > 0.8 && chance(night, 61, seed) < 0.34 - summer * 0.3 ? ease((dark - 0.8) * 5) * open : 0,
    shower: dark > 0.7 && night > 0 && chance(night, 62, seed) < 0.15 ? ease((dark - 0.7) * 4) * open : 0,
    omen: omenAt(region, time, seed, weather),
  };
}

/** Quanto antes, em dias, cada coisa se faz sentir. */
const AHEAD: Record<Threatens, number> = { quake: 0.05, eclipse: 0.09, storm: 0.07, blizzard: 0.08, flood: 0.3 };
/** O que está para acontecer: os bichos sentem antes, e quem repara neles fica sabendo. */
function omenAt(region: RegionKey, time: number, seed: number, now: Weather): Omen | null {
  const clime = CLIMES[region];
  const q = quakeNear(time, seed, AHEAD.quake);
  if (q && q.t > time && q.power * clamp(1.25 - abs(clime.at - q.at) / 17) > 0.15) return { kind: 'quake', near: 1 - (q.t - time) / AHEAD.quake };
  if (eclipseAt(time + AHEAD.eclipse, seed) > 0.3 && eclipseAt(time, seed) < 0.5) return { kind: 'eclipse', near: clamp(eclipseAt(time + AHEAD.eclipse / 2, seed) + 0.3) };
  if (!clime.over && now !== 'storm' && now !== 'blizzard') {
    const soon = airAt(region, time + AHEAD.storm, seed);
    if ((soon.weather === 'storm' || soon.weather === 'blizzard') && soon.force > 0.45) return { kind: soon.weather, near: airAt(region, time + AHEAD.storm / 2, seed).weather === soon.weather ? 0.9 : 0.5 };
  }
  const [level, next] = [levelAt(region, time, seed), levelAt(region, time + AHEAD.flood, seed)];
  return next > FLOOD && level < next ? { kind: 'flood', near: clamp(1 - (FLOOD - level) / 1.5) } : null;
}
