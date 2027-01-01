import type { Legs } from '../nav';
import type { RegionKey } from '../world/atlas';
import { coloring, type Coat } from './coats';
import { Drake } from './drake';
import { DRAKES, type DrakeKey } from './drakes';
import { Dream, type DreamKind } from './dreams';
import { Flesh, type OddColor } from './flesh';
import { hide } from './ink';
import { Cairn, Coil, Hand, Knot, Maw, Peeper, Squatter } from './odds';
import { Pod } from './pod';
import { PODS, type OddCoat, type PodKey } from './pods';
import type { Mode, Rig, StrikeKind } from './puppet';
import { BearRig, SkraevRig, WolfRig } from './beasts';
import { Beads, Buoy, Cog, Islet, Shears, Shoal, Tome } from './seas';
import { Serpent } from './serpent';
import { SnowRig } from './snowrig';
import { SERPENTS } from './serpents';
import { drakeShape, eyeOf, plain, podShape, recolor, serpentShape, type Build } from './variety';
import { Cloak, Eclipse, Veil } from './skies';
import { Kin, Lanternist, Sailer } from './slugkin';
import { Parasol, Siphon, Stilt, Tower, Wheel } from './stilts';

/**
 * Todas as espécies: do que são feitas, o que caçam, com quem andam, o que sabem e onde vivem. Ninguém aqui é "inimigo":
 * o jeito de cada um tratar os outros sai do instinto, do medo, do temperamento e da memória (`mind.ts`).
 */
export type OddKey =
  | 'estirao' | 'sifao' | 'tripe' | 'guardachuva' | 'empilhado' | 'arco' | 'casario' | 'mao' | 'bocarra' | 'espia'
  | 'tesoura' | 'livro' | 'boia' | 'roda' | 'colar' | 'cardume' | 'ilhota' | 'veu' | 'capote'
  | 'guelra' | 'saltim' | 'candeeiro' | 'veleiro';
export type ApexKey = 'leviata' | 'verme' | 'torre' | 'eclipse' | 'nocego' | 'zagaia';
export type BodyKey = DrakeKey | PodKey | OddKey | DreamKind | ApexKey;
/** Os de desenho próprio, que já eram do jogo antes de ele ser assim. */
export type OldKey = 'penguin' | 'snowman' | 'lobo' | 'urso' | 'ursorei' | 'skraev';
export type Kind = BodyKey | OldKey;

/** O que alguém procura, e do que alguém é feito: é o que diz quem caça quem, quem pasta e quem é atraído pela luz. */
export type Food = 'meat' | 'fish' | 'bug' | 'plant' | 'ore' | 'light' | 'fruit';
export type ShotKind = 'ember' | 'bolt' | 'water' | 'stone' | 'spike' | 'gum' | 'ring' | 'frost' | 'flame' | 'moon' | 'dust' | 'seed';
/** O que uma espécie sabe fazer além de andar e morder. */
export type Gift =
  | 'blind' | 'camo' | 'still' | 'burrow' | 'blink' | 'dodge' | 'jet' | 'lamp' | 'thief' | 'spear' | 'caller' | 'calm' | 'garden' | 'lure'
  | 'link' | 'hang' | 'rooted' | 'gossip' | 'umbrella' | 'mount' | 'rider' | 'wind' | 'float' | 'gills' | 'quake' | 'cannibal';

/** Um golpe: até onde alcança, o que tira e com que parte do corpo. Um pinguim tem 4 de vida. */
export interface Attack {
  kind: StrikeKind;
  /** Distância, de corpo a corpo, em que serve. */
  near: number;
  far: number;
  hurt: number;
  act: number;
  rest: number;
  /** Velocidade do corpo no golpe, ou do que ele atira. */
  dash: number;
  by: 'mouth' | 'hand' | 'tail' | 'body' | 'ground' | 'shot';
  /** Raio da boca ou da mão, ou largura do tremor. */
  r: number;
  push: number;
  odds: number;
  shot?: ShotKind;
  /** Quantos atira de uma vez. */
  count?: number;
  in?: readonly Mode[];
}

/** Como uma espécie se multiplica. Os dias são do jogo. */
export interface Brood {
  /** Ovos num ninho, filhote já formado ou um pedaço que se solta de um só. */
  way: 'egg' | 'live' | 'bud';
  clutch: readonly [number, number];
  /** Até nascer, até virar adulto, e o menor descanso entre uma ninhada e outra, com a vida boa. */
  wait: number;
  grow: number;
  rest: number;
  /** Onde faz o ninho. */
  nest: readonly ('floor' | 'high' | 'hollow' | 'roof' | 'water' | 'deep')[];
}

export interface Temper { brave: number; fierce: number; curious: number; tolerant: number; loyal: number; greedy: number }

/** Do dia, da noite, do amanhecer e do entardecer, ou de qualquer hora. */
export type Hours = 'any' | 'day' | 'night' | 'dusk';

export interface Species {
  rig(coat: number, seed: number, build?: Build): Rig;
  coats: number;
  /** As duas cores de cada pelagem, a escura e a viva: servem para os ovos. */
  tone(coat: number, build?: Build): readonly [string, string];
  /** Menor e maior tamanho de adulto. */
  size: readonly [number, number];
  mass: number;
  life: number;
  walk: number;
  run: number;
  legs: Legs;
  /** Como fica quando está à toa. */
  rest: 'ground' | 'fly' | 'swim' | 'wall';
  diet: Partial<Record<Food, number>>;
  /** O metabolismo: quanto gasta para viver e se mexer. Quem só come carne come pouco, raro e muito, e poupa. */
  thrift: number;
  /** De cada golpe levado longe do jogador, quantos caem na casca. Perto, quem diz é o corpo. */
  shell: number;
  made: Food;
  group: readonly [number, number];
  /** A que horas vive; `any` é o híbrido, de dia e de noite (`clock.ts`). */
  hours: Hours;
  temper: Temper;
  /** Até onde enxerga e ouve, em pixels. */
  sight: number;
  ears: number;
  gifts: readonly Gift[];
  attacks: readonly Attack[];
  /** Simpatias e birras de nascença, de -1 a 1. */
  likes: Partial<Record<Kind, number>>;
  /** Quanto aceita confiar em outro que não é dos seus. */
  tame: number;
  /** Quantos grupos vivem em cada região no começo do mundo; o sorteio vai um pouco abaixo e um pouco acima disto. */
  homes: Partial<Record<RegionKey, number>>;
  brood: Brood | null;
  /** Tempo de que gosta e do qual se esconde. */
  rain: number;
  voice: { name: string; rate: number; loud: number } | null;
  /** Materiais que deixa: no ninho, no que troca de pele e na carcaça. */
  gives: readonly string[];
  /** Tamanho da colisão, no tamanho 1: meia largura e altura. */
  half: number;
  tall: number;
}

// ------------------------------------------------------------------ golpes

type Extra = Partial<Attack>;
const hit = (kind: StrikeKind, by: Attack['by'], base: Omit<Attack, 'kind' | 'by' | 'odds'> & { odds?: number }, more: Extra = {}): Attack => ({ kind, by, odds: 1, ...base, ...more });
const bite = (hurt: number, far = 9, more?: Extra) => hit('bite', 'mouth', { near: 0, far, hurt, act: 0.2, rest: 0.45, dash: 110, r: 4, push: 90 }, more);
const snap = (hurt: number, far = 12, more?: Extra) => hit('snap', 'mouth', { near: 0, far, hurt, act: 0.18, rest: 0.6, dash: 70, r: 6, push: 60 }, more);
const claw = (hurt: number, far = 12, more?: Extra) => hit('swipe', 'hand', { near: 0, far, hurt, act: 0.24, rest: 0.45, dash: 60, r: 6, push: 130 }, more);
const charge = (hurt: number, dash: number, far = 150, more?: Extra) => hit('charge', 'body', { near: 26, far, hurt, act: 0.75, rest: 0.8, dash, r: 2, push: 240 }, more);
const butt = (hurt: number, far = 12, more?: Extra) => hit('butt', 'body', { near: 0, far, hurt, act: 0.2, rest: 0.5, dash: 150, r: 2, push: 220 }, more);
const leap = (hurt: number, far = 100, more?: Extra) => hit('leap', 'mouth', { near: 22, far, hurt, act: 0.55, rest: 0.55, dash: 220, r: 5, push: 130 }, more);
const tail = (hurt: number, far = 24, more?: Extra) => hit('tail', 'tail', { near: 0, far, hurt, act: 0.26, rest: 0.5, dash: 0, r: 2, push: 190 }, more);
const sting = (hurt: number, far = 26, more?: Extra) => hit('sting', 'tail', { near: 4, far, hurt, act: 0.2, rest: 0.55, dash: 40, r: 3, push: 70 }, more);
const spear = (hurt: number, far = 24, more?: Extra) => hit('spear', 'hand', { near: 4, far, hurt, act: 0.2, rest: 0.5, dash: 60, r: 7, push: 90 }, more);
const dive = (hurt: number, dash = 270, far = 170, more?: Extra) => hit('dive', 'body', { near: 18, far, hurt, act: 0.6, rest: 0.7, dash, r: 2, push: 170, in: ['fly', 'air'] }, more);
const stomp = (hurt: number, far = 22, more?: Extra) => hit('stomp', 'ground', { near: 0, far, hurt, act: 0.3, rest: 0.9, dash: 0, r: 22, push: 150 }, more);
const slam = (hurt: number, far = 30, more?: Extra) => hit('slam', 'ground', { near: 0, far, hurt, act: 0.32, rest: 0.8, dash: 0, r: 34, push: 180 }, more);
const grab = (hurt: number, far = 22, more?: Extra) => hit('grab', 'hand', { near: 0, far, hurt, act: 0.3, rest: 0.6, dash: 50, r: 7, push: -120 }, more);
const spit = (shot: ShotKind, hurt: number, far = 170, more?: Extra) => hit('spit', 'shot', { near: 40, far, hurt, act: 0.2, rest: 0.75, dash: 200, r: 3, push: 90, shot, odds: 0.8 }, more);
const WET: readonly Mode[] = ['swim'];

// ------------------------------------------------------------------ corpos

const legs = (jump: number, leapFar: number, tall = 2, wide = 0, more: Partial<Legs> = {}): Legs => ({ jump, leap: leapFar, vines: false, walls: false, swim: 'float', fly: false, wide, tall, drop: 260, ...more });
const small = legs(34, 110, 2, 0);
const middle = legs(46, 130, 2, 1);
const large = legs(26, 90, 4, 1, { swim: 'dive', drop: 120 });
const giant = legs(12, 40, 9, 1, { swim: 'dive', drop: 60 });
const climber = legs(40, 120, 2, 0, { walls: true, swim: 'no', drop: 900 });
const wing = legs(20, 80, 2, 0, { fly: true, drop: 2000 });
const fin = legs(0, 0, 2, 0, { swim: 'only' });
const frog = legs(38, 120, 2, 0, { swim: 'dive' });

/** Bravura, ferocidade, curiosidade, tolerância, lealdade e ganância. */
const mood = (brave: number, fierce: number, curious: number, tolerant: number, loyal: number, greedy = 0.3): Temper => ({ brave, fierce, curious, tolerant, loyal, greedy });

interface Life extends Partial<Omit<Species, 'rig' | 'coats' | 'tone' | 'voice' | 'brood'>> { brood?: Partial<Brood> | null; mass: number; life: number; walk: number; run: number; legs: Legs; temper: Temper; voice?: readonly [string, number, number?] | null }
const DEFAULTS = { size: [0.86, 1.18], rest: 'ground', diet: { meat: 1 }, made: 'meat', group: [1, 1], hours: 'any', sight: 230, ears: 150, gifts: [], attacks: [], likes: {}, tame: 0.2, homes: {}, rain: 0, shell: 0, gives: [], half: 8, tall: 14 } as const;
/** O que é grande demora a nascer e a crescer, e tem um de cada vez; o miúdo tem muitos, e logo. */
const thrifty = (d: Species['diet']) => (Math.max(d.meat ?? 0, d.fish ?? 0) < 0.7 ? 1 : !d.fruit && !d.plant ? 0.4 : 0.75);
const breeds = ({ mass, legs: l, rest = 'ground', diet = {} }: Life): Brood => ({
  way: mass > 4.5 ? 'live' : 'egg', clutch: mass < 0.7 ? [2, 5] : mass < 1.3 ? [2, 3] : mass < 2 ? [1, 3] : mass < 4.5 ? [1, 2] : [1, 1],
  wait: 0.3 + 0.2 * Math.sqrt(mass), grow: 0.8 + 0.7 * Math.sqrt(mass), rest: (0.18 + 0.46 * mass ** 0.6) * (thrifty(diet) < 0.5 ? 1.7 : 1),
  nest: l.swim === 'only' ? ['deep', 'water'] : rest === 'fly' ? ['high', 'hollow'] : l.walls ? ['hollow', 'roof'] : ['hollow', 'floor'],
});
const being = (rig: Species['rig'], tones: readonly (readonly [string, string])[], { voice, brood, ...life }: Life): Species => ({
  ...DEFAULTS, thrift: thrifty(life.diet ?? DEFAULTS.diet), ...life, rig, coats: tones.length, tone: (n, b) => { const [dark, tip] = tones[n % tones.length]!; return b ? [recolor(dark, b), recolor(tip, b)] : [dark, tip]; }, voice: voice ? { name: voice[0], rate: voice[1], loud: voice[2] ?? 1 } : null, brood: brood === null ? null : { ...breeds({ ...life, voice }), ...brood },
});

/** As cores da espécie no tom do indivíduo, com a marca de nascença de quem a tem. */
function dyed<C extends { dark: string; tip: string; pattern?: OddCoat['pattern']; mark?: string; eye: string; horn?: readonly [string, string]; gore?: readonly [string, string]; sheen?: string }>(c: C, b: Build, kind: string): C {
  const to = (hex: string) => recolor(hex, b, kind);
  const both = (two?: readonly [string, string]) => two && ([to(two[0]), to(two[1])] as const);
  const own = b.mark !== 'none' && (!c.pattern || c.pattern === 'none');
  return { ...c, dark: to(c.dark), tip: to(c.tip), eye: eyeOf(c.eye, b), horn: both(c.horn), gore: both(c.gore), sheen: b.rare === 'shiny' ? '#fff6c0' : c.sheen && to(c.sheen), mark: c.mark ? to(c.mark) : undefined, pattern: own ? b.mark : c.pattern };
}

const drake = (key: DrakeKey, life: Life): Species => {
  const { shape, coats } = DRAKES[key];
  return being((n, seed, b = plain()) => {
    const own = coats[n % coats.length]! as { dark: string; tip: string; pattern?: OddCoat['pattern']; mark?: string; lit?: boolean; eye: string; horn?: readonly [string, string]; gore?: readonly [string, string]; sheen?: string };
    const c = dyed(own, b, key);
    const horn = c.horn ?? [c.dark, c.tip];
    return new Drake(drakeShape(shape, b, key), { hide: hide(c.dark, c.tip, seed, c.pattern, c.mark, c.lit, c.sheen), eye: c.eye, horn: hide(horn[0], horn[1], seed), gore: c.gore && hide(c.gore[0], c.gore[1], seed) });
  }, coats.map((c) => [c.dark, c.tip] as const), { ...life, likes: key === 'alfa' ? life.likes : { alfa: 0.35, ...life.likes } });
};
const tones = (coats: readonly OddCoat[]) => coats.map((c) => [c.dark, c.tip] as const);
const color = (own: OddCoat, seed: number, b: Build, kind: string, c = dyed(own, b, kind)): OddColor => ({ hide: hide(c.dark, c.tip, seed, c.pattern, c.mark, c.lit, b.rare === 'shiny' ? '#fff6c0' : undefined), eye: c.eye, horn: hide(c.horn[0], c.horn[1], seed) });
const pod = (key: PodKey, life: Life): Species => {
  const { shape, coats } = PODS[key];
  return being((n, seed, b = plain()) => new Pod(podShape(shape, b), color(coats[n % coats.length]! as OddCoat, seed, b, key)), tones(coats as readonly OddCoat[]), life);
};
const coat = (dark: string, tip: string, eye: string, a: string, b: string, pattern?: OddCoat['pattern'], mark?: string): OddCoat => ({ dark, tip, eye, horn: [a, b], pattern, mark });
/** Nos de forma inventada, o indivíduo aparece no que é comprido, na grossura dos membros e no olho. */
const shaped = (rig: Rig, b: Build): Rig => { if (rig instanceof Flesh) rig.vary(b); return rig; };
const odd = (make: (c: OddColor, seed: number) => Rig, coats: readonly OddCoat[], life: Life): Species => being((n, seed, b = plain()) => shaped(make(color(coats[n % coats.length]!, seed, b, coats[0]!.dark), seed), b), tones(coats), life);
const dream = (key: DreamKind, coats: readonly OddCoat[], life: Life) => odd((c) => new Dream(key, c), coats, { group: [1, 1], sight: 380, ears: 300, size: [1, 1.15], tame: 0.05, brood: null, ...life });
const serpent = (key: keyof typeof SERPENTS, life: Life): Species => {
  const { shape, coats } = SERPENTS[key];
  return being((n, seed, b = plain()) => {
    const c = { ...coats[n % coats.length]! } as Coat;
    for (const k of ['colors', 'second', 'pale', 'mane', 'horn', 'sock'] as const) if (c[k]) c[k] = recolor(c[k], b, key);
    return new Serpent(serpentShape(shape, b), coloring(c, seed));
  }, coats.map(() => ['#2a2430', '#b0a8b8'] as const), life);
};

// ------------------------------------------------------------------ as espécies

const BODIES: Record<BodyKey, Species> = {
  // Dragões de terra.
  magma: drake('magma', {
    mass: 2.6, life: 22, walk: 34, run: 122, legs: { ...climber, tall: 2, lava: true }, temper: mood(0.7, 0.62, 0.35, 0.35, 0.4, 0.5), diet: { meat: 1, ore: 0.3 }, rain: -0.8,
    attacks: [bite(5), spit('ember', 3), tail(3)], homes: { volcano: 2, ashwood: 1 }, likes: { gelo: -0.6, bule: -0.4 }, voice: ['growl', 0.9], gives: ['obsidiana', 'pyro'], half: 11, tall: 17 }),
  raio: drake('raio', {
    mass: 1.4, life: 13, walk: 50, run: 205, legs: { ...middle, jump: 60, leap: 220, wide: 0 }, temper: mood(0.55, 0.6, 0.6, 0.3, 0.3), gifts: ['dodge'], rain: 0.6,
    attacks: [charge(4, 330, 170, { act: 0.42 }), bite(3.4)], homes: { crater: 1, peaks: 1, plains: 1 }, voice: ['zap', 1], gives: ['ametista'], half: 9, tall: 17 }),
  geodo: drake('geodo', {
    shell: 0.6, mass: 4.6, life: 34, walk: 22, run: 100, legs: { ...large, tall: 3 }, temper: mood(0.6, 0.3, 0.25, 0.55, 0.5), diet: { ore: 1, plant: 0.3, fruit: 0.3 }, gifts: ['still'], group: [1, 2], tame: 0.5,
    attacks: [charge(6, 210), tail(4), butt(4)], homes: { crystal: 2, mine: 1 }, voice: ['growl', 0.7], gives: ['ametista', 'pedra'], half: 13, tall: 20 }),
  folha: drake('folha', {
    mass: 1.3, life: 12, walk: 42, run: 136, legs: climber, temper: mood(0.4, 0.55, 0.45, 0.4, 0.35), diet: { meat: 1, bug: 0.8, fish: 0.4 }, gifts: ['camo', 'dodge'],
    attacks: [leap(4), bite(3.5)], homes: { forest: 1, canopy: 2 }, rain: 0.3, voice: ['chirp', 0.8], gives: ['bambu', 'madeira'], half: 9, tall: 15 }),
  brejo: drake('brejo', {
    mass: 3, life: 24, walk: 26, run: 104, legs: { ...frog, jump: 22, leap: 90 }, temper: mood(0.6, 0.6, 0.2, 0.3, 0.3, 0.6), diet: { meat: 1, fish: 0.9 }, gifts: ['camo', 'gills'], rain: 0.8,
    attacks: [leap(5, 80), bite(5.5), tail(3)], homes: { swamp: 2, fungi: 1 }, voice: ['growl', 0.8], gives: ['osso', 'chifre'], half: 12, tall: 15 }),
  cego: drake('cego', {
    hours: 'night', mass: 2, life: 18, walk: 32, run: 128, legs: climber, temper: mood(0.65, 0.7, 0.3, 0.3, 0.3), gifts: ['blind'], sight: 26, ears: 330,
    attacks: [bite(4.6), leap(4.2)], homes: { crystal: 1, mine: 1 }, voice: ['click', 0.8], gives: ['osso'], half: 11, tall: 16 }),
  radio: drake('radio', {
    mass: 1.7, life: 15, walk: 44, run: 146, legs: middle, temper: mood(0.55, 0.65, 0.45, 0.35, 0.9), group: [3, 4], gifts: ['caller'], likes: { furia: -0.8 },
    attacks: [bite(4), leap(3.8)], homes: { ruins: 1, plains: 1 }, voice: ['click', 1.2], gives: ['ferro'], half: 10, tall: 17 }),
  furia: drake('furia', {
    hours: 'day', gifts: ['cannibal'], mass: 3.4, life: 40, walk: 48, run: 188, legs: { ...middle, jump: 56, leap: 190, tall: 3 }, temper: mood(0.95, 0.95, 0.4, 0.08, 0.2, 0.7), size: [1, 1.25], sight: 320,
    attacks: [bite(7), leap(6, 130), tail(4)], homes: { valley: 1, ashwood: 1 }, tame: 0.05, voice: ['roar', 1], gives: ['chifre', 'pyro'], half: 13, tall: 22 }),
  pulso: drake('pulso', {
    mass: 2.2, life: 18, walk: 34, run: 118, legs: { ...middle, jump: 70, leap: 230 }, temper: mood(0.6, 0.55, 0.65, 0.4, 0.4), gifts: ['jet'], tame: 0.4,
    attacks: [leap(4.6, 150, { dash: 280 }), bite(4)], homes: { volcano: 1, ashwood: 1 }, voice: ['puff', 1], gives: ['pyro'], half: 11, tall: 17 }),
  camaleao: drake('camaleao', {
    brood: { rest: 0.45, clutch: [2, 3] }, hours: 'day', mass: 1.8, life: 14, walk: 24, run: 92, legs: climber, temper: mood(0.35, 0.5, 0.4, 0.45, 0.2), diet: { meat: 0.8, bug: 1, fruit: 0.8 }, gifts: ['camo'],
    attacks: [spit('gum', 1.6, 130, { near: 20, push: -230 }), bite(4)], homes: { swamp: 1, canopy: 1, hive: 1 }, voice: ['chirp', 0.6], gives: ['bambu'], half: 10, tall: 16 }),
  sombra: drake('sombra', {
    mass: 1.6, life: 15, walk: 40, run: 150, legs: climber, temper: mood(0.5, 0.75, 0.5, 0.2, 0.2), hours: 'night', gifts: ['blink', 'camo'], sight: 280,
    attacks: [bite(5), claw(3.6)], homes: { ruins: 1, bones: 1, ashwood: 1 }, tame: 0.1, voice: ['hiss', 0.9], gives: ['obsidiana'], half: 10, tall: 16 }),
  areia: drake('areia', {
    shell: 0.6, hours: 'night', mass: 2.2, life: 18, walk: 30, run: 126, legs: middle, temper: mood(0.55, 0.65, 0.3, 0.3, 0.3), gifts: ['burrow'], ears: 260,
    attacks: [leap(5, 70), bite(4.6)], homes: { crater: 1, dunes: 2 }, voice: ['hiss', 0.8], gives: ['pedra'], half: 11, tall: 15 }),
  mandibula: drake('mandibula', {
    gifts: ['cannibal'], mass: 4, life: 32, walk: 26, run: 90, legs: { ...large, tall: 3 }, temper: mood(0.75, 0.6, 0.15, 0.3, 0.2, 0.9), diet: { meat: 1, ore: 0.1 }, size: [0.95, 1.25],
    attacks: [bite(8, 14, { r: 7, rest: 0.8 }), butt(4)], homes: { bones: 1, salt: 1 }, voice: ['roar', 0.8], gives: ['osso'], half: 13, tall: 18 }),
  costela: drake('costela', {
    mass: 2.4, life: 20, walk: 30, run: 112, legs: climber, temper: mood(0.6, 0.7, 0.3, 0.25, 0.3),
    attacks: [spear(5), claw(4)], homes: { peaks: 1, bones: 1 }, voice: ['click', 0.7], gives: ['osso'], half: 11, tall: 20 }),
  chifre: drake('chifre', {
    mass: 6, life: 44, walk: 30, run: 132, legs: { ...large, jump: 34 }, temper: mood(0.8, 0.4, 0.2, 0.45, 0.6), diet: { plant: 1, fruit: 0.9 }, size: [1, 1.25], tame: 0.55, group: [1, 2], gifts: ['mount'],
    attacks: [charge(8, 250), butt(5)], homes: { valley: 1, plains: 1 }, voice: ['roar', 0.7], gives: ['chifre'], half: 15, tall: 25 }),
  ovo: drake('ovo', {
    brood: { rest: 0.36, clutch: [3, 5], grow: 0.7 }, mass: 0.5, life: 5, walk: 44, run: 142, legs: small, temper: mood(0.35, 0.55, 0.8, 0.4, 0.85, 0.8), diet: { meat: 0.8, bug: 0.8, plant: 0.4, fish: 0.6, fruit: 0.7 }, gifts: ['dodge'], group: [4, 6], size: [0.8, 1.1], tame: 0.6,
    attacks: [bite(1.5), leap(1.8, 60)], homes: { volcano: 1, bones: 1, dunes: 1 }, voice: ['chirp', 1.3], gives: ['osso'], half: 6, tall: 11 }),
  jardim: drake('jardim', {
    hours: 'day', mass: 9, life: 64, walk: 16, run: 56, legs: { ...giant, tall: 5 }, temper: mood(0.7, 0.12, 0.2, 0.9, 0.7), diet: { plant: 1, fruit: 0.8 }, gifts: ['garden'], size: [1.1, 1.4], tame: 0.75,
    attacks: [stomp(6), tail(5)], homes: { forest: 1, swamp: 1 }, likes: { libelula: 0.7 }, voice: ['low', 1], gives: ['madeira'], half: 20, tall: 30 }),
  // Dragões de ar.
  gelo: drake('gelo', {
    mass: 1.5, life: 13, walk: 36, run: 150, legs: { ...wing, vines: false }, rest: 'ground', temper: mood(0.5, 0.55, 0.45, 0.35, 0.4), diet: { meat: 1, fish: 0.7 }, gifts: ['camo'],
    attacks: [dive(4), bite(3.6), spit('frost', 1.6)], homes: { valley: 1, peaks: 1, salt: 1 }, likes: { magma: -0.6 }, voice: ['hiss', 1.1], gives: ['gelo'], half: 9, tall: 15 }),
  varal: drake('varal', {
    mass: 1.2, life: 10, walk: 26, run: 172, legs: wing, rest: 'fly', temper: mood(0.4, 0.45, 0.6, 0.45, 0.8), diet: { fish: 1, meat: 0.6, bug: 0.7 }, group: [1, 2], hours: 'day', sight: 340, tame: 0.45,
    attacks: [dive(3.6), bite(2.6)], homes: { coast: 1, plains: 1, dunes: 1 }, voice: ['shriek', 1], gives: ['madeira', 'espinha'], half: 8, tall: 14 }),
  libelula: drake('libelula', {
    brood: { rest: 1.5, clutch: [1, 3] }, mass: 0.35, life: 3, walk: 30, run: 190, legs: wing, rest: 'fly', temper: mood(0.35, 0.25, 0.75, 0.7, 0.8), diet: { bug: 1, plant: 0.5, fruit: 0.8 }, made: 'bug', group: [4, 6], hours: 'day', size: [0.75, 1.05], tame: 0.6,
    attacks: [bite(1)], homes: { forest: 1, canopy: 1, hive: 1 }, likes: { jardim: 0.8, estirao: 0.8 }, voice: ['buzz', 1], half: 6, tall: 8 }),
  navalha: drake('navalha', {
    hours: 'day', mass: 1.6, life: 14, walk: 30, run: 200, legs: wing, rest: 'fly', temper: mood(0.8, 0.88, 0.35, 0.12, 0.3), sight: 340, tame: 0.05,
    attacks: [dive(5, 320, 200), claw(3.6)], homes: { peaks: 1, volcano: 1 }, voice: ['shriek', 0.8], gives: ['ferro'], half: 9, tall: 14 }),
  pipa: drake('pipa', {
    mass: 0.9, life: 8, walk: 24, run: 140, legs: wing, rest: 'fly', temper: mood(0.4, 0.45, 0.7, 0.45, 0.4), gifts: ['wind'], diet: { meat: 0.8, bug: 0.8 },
    attacks: [sting(3), dive(2.6)], homes: { peaks: 1, coast: 1, plains: 1 }, tame: 0.4, voice: ['shriek', 1.3], gives: ['bambu'], half: 9, tall: 10 }),
  tempestade: drake('tempestade', {
    mass: 3.8, life: 36, walk: 26, run: 178, legs: { ...wing, tall: 3, wide: 1 }, rest: 'fly', temper: mood(0.85, 0.7, 0.3, 0.3, 0.3), size: [1, 1.25], rain: 1, sight: 380, gifts: ['mount'],
    attacks: [dive(6.5), spit('bolt', 4, 220, { dash: 380 }), bite(5)], homes: { peaks: 1, plains: 1 }, voice: ['roar', 1.1], gives: ['meteorito'], half: 13, tall: 20 }),
  mariposa: drake('mariposa', {
    brood: { rest: 1.6, clutch: [1, 2] }, mass: 1, life: 9, walk: 22, run: 118, legs: wing, rest: 'fly', temper: mood(0.25, 0.1, 0.8, 0.8, 0.7), diet: { light: 1, plant: 0.6, fruit: 1 }, made: 'bug', hours: 'night', tame: 0.85,
    attacks: [spit('dust', 0.8, 60, { near: 0, dash: 90 })], homes: { fungi: 1, canopy: 1, crystal: 1 }, likes: { lume: 0.7 }, voice: ['purr', 1.2], half: 9, tall: 14 }),
  // Dragões de água.
  salamandra: drake('salamandra', {
    mass: 1.6, life: 14, walk: 34, run: 126, legs: frog, temper: mood(0.4, 0.3, 0.9, 0.7, 0.8), diet: { fish: 1, bug: 0.8, plant: 0.3, fruit: 0.7 }, gifts: ['gills'], rain: 1, group: [1, 2], tame: 0.9,
    attacks: [bite(3), tail(2)], homes: { swamp: 1, crystal: 1, fungi: 1 }, voice: ['chirp', 0.9], half: 10, tall: 13 }),
  fita: drake('fita', {
    mass: 1.4, life: 11, walk: 34, run: 162, legs: fin, rest: 'swim', temper: mood(0.2, 0.1, 0.5, 0.6, 0.85), diet: { plant: 1, bug: 0.4, fruit: 0.9 }, made: 'fish', group: [2, 3], tame: 0.6,
    attacks: [tail(1.6, 24, { in: WET })], homes: { reef: 1, abyss: 1 }, voice: null, gives: ['espinha'], half: 9, tall: 10 }),
  abissal: drake('abissal', {
    mass: 2.6, life: 22, walk: 18, run: 124, legs: fin, rest: 'swim', temper: mood(0.65, 0.7, 0.15, 0.2, 0.1, 0.7), diet: { fish: 1, meat: 1 }, gifts: ['cannibal', 'lure'], hours: 'night',
    attacks: [bite(6, 12, { in: WET, dash: 190, r: 6 })], homes: { abyss: 2, crystal: 1 }, tame: 0.05, voice: null, gives: ['espinha'], half: 11, tall: 14 }),
  coralino: drake('coralino', {
    hours: 'day', mass: 5, life: 42, walk: 14, run: 74, legs: { ...fin, tall: 3 }, rest: 'swim', temper: mood(0.65, 0.25, 0.15, 0.6, 0.4), diet: { plant: 1, ore: 0.4, fruit: 0.5 }, gifts: ['still'], size: [1, 1.3], tame: 0.4,
    attacks: [bite(5, 12, { in: WET }), butt(4, 14, { in: WET })], homes: { reef: 2 }, voice: null, gives: ['coral'], half: 14, tall: 18 }),
  martelo: drake('martelo', {
    brood: { rest: 0.5, clutch: [1, 3] }, mass: 3, life: 27, walk: 34, run: 168, legs: { ...fin, tall: 3 }, rest: 'swim', temper: mood(0.8, 0.8, 0.3, 0.12, 0.3), diet: { fish: 1, meat: 1 }, tame: 0.08,
    attacks: [charge(6, 290, 160, { in: WET }), bite(4.6, 10, { in: WET })], homes: { reef: 1, abyss: 1 }, voice: null, gives: ['espinha', 'osso'], half: 13, tall: 14 }),
  agulha: drake('agulha', {
    brood: { rest: 0.36, clutch: [3, 5], grow: 0.7 }, mass: 0.5, life: 4, walk: 46, run: 214, legs: fin, rest: 'swim', temper: mood(0.3, 0.45, 0.4, 0.4, 0.9), diet: { fish: 1, bug: 0.6, plant: 0.55 }, made: 'fish', group: [3, 5], size: [0.75, 1.1],
    attacks: [charge(2, 330, 120, { in: WET, act: 0.4 })], homes: { reef: 1, coast: 1, crystal: 1, abyss: 1 }, voice: null, gives: ['espinha'], half: 7, tall: 8 }),

  // Os de corpo redondo.
  lume: pod('lume', {
    brood: { rest: 1.7, clutch: [2, 3] }, mass: 0.4, life: 3, walk: 26, run: 104, legs: small, temper: mood(0.1, 0.05, 0.6, 0.8, 0.9), diet: { plant: 1, fruit: 0.9 }, made: 'bug', group: [3, 5], gifts: ['lamp'], hours: 'dusk', size: [0.8, 1.15], tame: 0.95,
    homes: { village: 1, forest: 1, crystal: 1, temple: 1, fungi: 1, mine: 1 }, voice: ['bell', 1.2], half: 5, tall: 15 }),
  bule: pod('bule', {
    brood: { rest: 0.5, clutch: [2, 4] }, mass: 0.8, life: 6, walk: 24, run: 88, legs: { ...small, swim: 'dive' }, temper: mood(0.4, 0.2, 0.85, 0.7, 0.7), diet: { plant: 1, bug: 0.5, fruit: 0.9 }, group: [2, 3], gifts: ['gills'], rain: 1, tame: 0.8,
    attacks: [spit('water', 0.6, 120, { near: 0, push: 230 })], homes: { coast: 1, swamp: 1, salt: 1, dunes: 1 }, likes: { magma: -0.5 }, voice: ['puff', 1.4], gives: ['concha'], half: 9, tall: 16 }),
  corneta: pod('corneta', {
    hours: 'day', mass: 0.6, life: 5, walk: 28, run: 112, legs: small, temper: mood(0.2, 0.15, 0.6, 0.6, 0.9), diet: { plant: 1, bug: 0.4, fruit: 1 }, group: [2, 4], gifts: ['caller', 'gossip'], tame: 0.7,
    attacks: [spit('ring', 0.5, 90, { near: 0, push: 280, dash: 150 })], homes: { valley: 1, forest: 1, plains: 1, ashwood: 1 }, voice: ['horn', 1], half: 6, tall: 17 }),
  fole: pod('fole', {
    brood: { rest: 0.55, clutch: [2, 4] }, mass: 0.9, life: 7, walk: 20, run: 76, legs: small, temper: mood(0.3, 0.15, 0.6, 0.75, 0.6), diet: { plant: 1, bug: 0.6, fruit: 0.9 }, group: [2, 3], gifts: ['float'], tame: 0.7,
    attacks: [butt(1.2, 10, { push: 260 })], homes: { swamp: 1, valley: 1, fungi: 1 }, voice: ['wheeze', 1], half: 8, tall: 14 }),
  elo: pod('elo', {
    brood: { rest: 0.45, clutch: [3, 5] }, mass: 0.45, life: 4, walk: 30, run: 116, legs: small, temper: mood(0.3, 0.4, 0.7, 0.5, 1), diet: { bug: 1, plant: 0.6, meat: 0.3, fruit: 0.7 }, group: [4, 6], gifts: ['link'], tame: 0.6,
    attacks: [bite(1.2), leap(1.6, 60)], homes: { fungi: 1, mine: 1, village: 1, ashwood: 1 }, voice: ['chirp', 1.5], half: 6, tall: 10 }),
  cilio: pod('cilio', {
    brood: { rest: 1.8, clutch: [1, 2] }, mass: 0.35, life: 3, walk: 24, run: 128, legs: wing, rest: 'fly', temper: mood(0.25, 0.15, 1, 0.6, 0.4), diet: { light: 1, bug: 0.6, fruit: 0.5 }, made: 'bug', group: [1, 2], hours: 'night', gifts: ['gossip'], sight: 360, tame: 0.6,
    attacks: [butt(0.8)], homes: { canopy: 1, hive: 1, ruins: 1 }, voice: ['bell', 0.8], half: 6, tall: 12 }),

  // Pernas compridas.
  estirao: odd((c) => new Stilt(c), [coat('#2a2a4a', '#8a9ae0', '#fff0c0', '#1a4a3a', '#8af0a0', 'dots', '#4a4a7a'), coat('#3a2430', '#d08a7a', '#e0ffe0', '#3a4a1a', '#d8f06a', 'dots', '#6a3a4a'), coat('#1e3a3a', '#7ad0c0', '#fff6d0', '#4a2a5a', '#e8a0ff', 'dots', '#2e5a5a')], {
    mass: 8, life: 56, walk: 24, run: 74, legs: giant, temper: mood(0.55, 0.08, 0.35, 0.95, 0.7), diet: { plant: 1, fruit: 0.9 }, group: [1, 2], gifts: ['garden', 'mount'], tame: 0.8, size: [0.9, 1.15], likes: { libelula: 0.8, capote: 0.75 },
    attacks: [stomp(6)], homes: { swamp: 1, dunes: 1 }, voice: ['low', 1.2], gives: ['madeira'], half: 10, tall: 78 }),
  sifao: odd((c) => new Siphon(c), [coat('#14182a', '#2ab8ff', '#fff06a', '#3a2a5a', '#ff7ac0'), coat('#2a1a10', '#ffa03a', '#a0ffe0', '#5a1a3a', '#ff8a8a'), coat('#10241a', '#5ae07a', '#ffe0ff', '#2a3a6a', '#8ab0ff')], {
    mass: 2, life: 16, walk: 28, run: 96, legs: { ...middle, tall: 4 }, temper: mood(0.45, 0.35, 0.55, 0.55, 0.6), diet: { plant: 1, meat: 0.35, fruit: 0.7 }, group: [1, 2], tame: 0.5,
    attacks: [spit('water', 1.4, 130, { push: 200 }), stomp(2.6, 14, { r: 14 })], homes: { swamp: 1, forest: 1, hive: 1 }, voice: ['bubble', 0.8], half: 9, tall: 34 }),
  tripe: odd((c) => new Wheel(c), [coat('#2a1420', '#ff7a4a', '#a0fff0', '#5a2a6a', '#ffd06a'), coat('#14202e', '#6ac8ff', '#ffe08a', '#6a2a2a', '#ff9a7a'), coat('#241e10', '#e0c84a', '#ffb0ff', '#2a4a3a', '#8affb0')], {
    hours: 'night', mass: 1.8, life: 14, walk: 40, run: 160, legs: middle, temper: mood(0.65, 0.6, 0.55, 0.35, 0.7), group: [1, 2], tame: 0.35,
    attacks: [charge(4, 260), claw(3)], homes: { crater: 1, dunes: 1 }, voice: ['click', 1], gives: ['meteorito'], half: 12, tall: 26 }),
  guardachuva: odd((c) => new Parasol(c), [coat('#3a0e2a', '#ff4a7a', '#fff0a0', '#3a3a5a', '#d0d8ff'), coat('#0e2a3a', '#4ad8ff', '#fff0f0', '#4a3a2a', '#e8d0a0'), coat('#2a2a0e', '#f0d84a', '#c0f0ff', '#3a2a4a', '#d0a0ff')], {
    mass: 0.6, life: 5, walk: 26, run: 98, legs: { ...wing }, rest: 'wall', temper: mood(0.25, 0.15, 0.5, 0.75, 0.5), diet: { bug: 1, plant: 0.6, fruit: 0.9 }, group: [1, 3], gifts: ['hang', 'umbrella'], rain: 0.5, tame: 0.6,
    attacks: [butt(1.2)], homes: { coast: 1, peaks: 1, canopy: 1 }, voice: ['flap', 1.2], gives: ['madeira'], half: 7, tall: 22 }),

  // Formas que não existem.
  empilhado: odd((c) => new Cairn(c), [coat('#2a4a6a', '#7affe0', '#0a2030', '#4a4a5a', '#b8c8d0'), coat('#6a2a1a', '#ffb06a', '#301008', '#4a3a38', '#c8a898'), coat('#3a2a6a', '#c89aff', '#180a30', '#3a3a4a', '#a0a0c0')], {
    brood: { way: 'bud', clutch: [1, 1], rest: 5 }, shell: 0.7, mass: 3.6, life: 26, walk: 20, run: 72, legs: { ...middle, jump: 24, tall: 3 }, temper: mood(0.7, 0.3, 0.2, 0.6, 0.5), diet: { ore: 1 }, made: 'ore', gifts: ['still'], tame: 0.45, hours: 'dusk',
    attacks: [spit('stone', 3.4, 190, { dash: 230 }), slam(4.6)], homes: { bones: 1, ruins: 1, mine: 1, dunes: 1 }, voice: ['stone', 0.9], gives: ['pedra'], half: 10, tall: 26 }),
  arco: odd((c) => new Coil(c), [coat('#1e1440', '#5ac8ff', '#ffee6a', '#7a1e5a', '#ff8ad0'), coat('#0e2a1e', '#6aff9a', '#ffd0ff', '#5a3a0e', '#ffc85a'), coat('#3a1420', '#ff7a6a', '#a0ffff', '#2a2a6a', '#8aa0ff')], {
    brood: { rest: 0.6 }, mass: 1.2, life: 10, walk: 34, run: 120, legs: { ...middle, jump: 60, leap: 160 }, temper: mood(0.45, 0.25, 0.95, 0.65, 0.6), diet: { plant: 0.8, bug: 0.8, light: 0.4, fruit: 1 }, tame: 0.75,
    attacks: [bite(2), leap(2.2, 80)], homes: { crystal: 1, crater: 1, hive: 1 }, voice: ['bell', 0.7], half: 11, tall: 20 }),
  casario: odd((c) => new Squatter(c), [coat('#3a1a4a', '#ff8ab0', '#fff06a', '#8a1a2a', '#ff5a4a'), coat('#1a2a4a', '#8ad8ff', '#ffb06a', '#1a5a4a', '#6affc0'), coat('#3a2a14', '#ffd08a', '#8affff', '#5a1a5a', '#ff8aff')], {
    shell: 0.65, mass: 0.9, life: 9, walk: 22, run: 92, legs: small, temper: mood(0.25, 0.3, 0.5, 0.5, 0.3, 0.95), diet: { meat: 0.8, plant: 0.6, fish: 0.6, bug: 0.6, fruit: 0.7 }, gifts: ['still'], group: [1, 2], tame: 0.45,
    attacks: [snap(2.5)], homes: { coast: 1, ruins: 1, salt: 1, mine: 1 }, voice: ['click', 1.4], gives: ['concha', 'ferro'], half: 9, tall: 16 }),
  mao: odd((c) => new Hand(c), [coat('#1a2a3a', '#6ac0d8', '#ff6a3a', '#4a3a5a', '#f0d0ff'), coat('#3a1a24', '#f08aa0', '#6affb0', '#4a4a2a', '#fff0a0'), coat('#242014', '#c8b06a', '#ff5a8a', '#2a3a4a', '#a0e0ff')], {
    brood: { rest: 0.45, clutch: [2, 4] }, hours: 'night', mass: 0.7, life: 6, walk: 40, run: 158, legs: climber, temper: mood(0.3, 0.2, 0.85, 0.5, 0.2, 1), diet: { meat: 0.5, plant: 0.6, bug: 0.8, fruit: 1 }, gifts: ['thief', 'dodge'], tame: 0.4,
    attacks: [grab(1)], homes: { village: 1, ruins: 1, crystal: 1, mine: 1 }, likes: { capote: -0.3 }, voice: ['click', 1.6], gives: ['ouro', 'ferro'], half: 8, tall: 14 }),
  bocarra: odd((c) => new Maw(c), [coat('#3a1a14', '#e0603a', '#d8ff6a', '#8a2a7a', '#ffb0f0'), coat('#142a24', '#3ac0a0', '#ffe06a', '#8a4a1a', '#ffd090'), coat('#2a1a3a', '#a05ae0', '#a0ffd0', '#8a1a3a', '#ff9ab0')], {
    brood: { way: 'bud', clutch: [1, 1], rest: 4 }, mass: 6, life: 30, walk: 6, run: 14, legs: legs(0, 0, 2, 1), temper: mood(0.9, 0.6, 0.05, 0.2, 0.1, 0.9), diet: { meat: 1, bug: 0.6, fish: 0.6 }, gifts: ['cannibal', 'rooted', 'lure', 'camo'], tame: 0.02, sight: 60, ears: 90,
    attacks: [snap(8, 6, { act: 0.24, rest: 1.4, r: 14, push: 30, dash: 0 })], homes: { swamp: 1, fungi: 1, crater: 1 }, voice: ['low', 0.8], gives: ['osso'], half: 14, tall: 9 }),
  espia: odd((c) => new Peeper(c), [coat('#14302a', '#5ae0a0', '#ff8a2a', '#4a2a5a', '#d08aff'), coat('#301420', '#ff6a8a', '#4affd0', '#2a3a5a', '#8ac0ff'), coat('#1a1a34', '#8a8aff', '#ffd84a', '#5a2a1a', '#ff9a6a')], {
    brood: { way: 'bud', clutch: [1, 2], rest: 0.34 }, mass: 0.5, life: 5, walk: 4, run: 10, legs: { ...climber }, rest: 'wall', temper: mood(0.15, 0.1, 1, 0.8, 0.4), diet: { bug: 0.8, light: 1 }, gifts: ['gossip', 'caller', 'rooted'], sight: 420, tame: 0.5,
    homes: { ruins: 1, crystal: 1, valley: 1, fungi: 1 }, voice: ['bell', 0.6], half: 5, tall: 16 }),

  // Da água.
  tesoura: odd((c) => new Shears(c), [coat('#2a3a5a', '#b8e0f0', '#ff8a4a', '#c84a3a', '#ffe0c0'), coat('#3a2a2a', '#f0c8a0', '#6ae0ff', '#2a5a5a', '#a0fff0'), coat('#1a2a2a', '#8af0c0', '#ff6ab0', '#5a2a5a', '#ffb0ff')], {
    brood: { rest: 0.55, clutch: [1, 3] }, mass: 2.2, life: 20, walk: 28, run: 148, legs: fin, rest: 'swim', temper: mood(0.65, 0.6, 0.35, 0.25, 0.3), diet: { fish: 1, meat: 0.7 }, tame: 0.12,
    attacks: [snap(5, 14, { in: WET, dash: 150 })], homes: { coast: 1, reef: 1, abyss: 1 }, voice: null, gives: ['ferro', 'concha'], half: 12, tall: 12 }),
  livro: odd((c) => new Tome(c), [coat('#1a2a5a', '#6a9aff', '#ffe08a', '#a87a2a', '#ffe88a'), coat('#4a1a3a', '#ff8ac0', '#d0ffff', '#8a8a9a', '#ffffff'), coat('#1a3a2a', '#6ae0a0', '#fff0c0', '#8a5a2a', '#ffc88a')], {
    mass: 6, life: 42, walk: 20, run: 94, legs: { ...fin, tall: 3, wide: 1 }, rest: 'swim', temper: mood(0.4, 0.05, 0.45, 0.95, 0.7), diet: { plant: 1, bug: 0.8, fruit: 0.6 }, made: 'fish', tame: 0.85, size: [1, 1.3],
    homes: { reef: 1, abyss: 1 }, voice: ['low', 1.5], half: 20, tall: 12 }),
  boia: odd((c) => new Buoy(c), [coat('#3a2a1a', '#ffc85a', '#2a1a3a', '#2a4a5a', '#8ad8d0'), coat('#1a2a3a', '#8ae0ff', '#3a1a2a', '#5a2a5a', '#f0a0ff'), coat('#3a1a2a', '#ff8ab0', '#1a2a2a', '#3a4a1a', '#c8f07a')], {
    brood: { way: 'bud', clutch: [1, 1], rest: 1 }, mass: 1, life: 8, walk: 8, run: 26, legs: fin, rest: 'swim', temper: mood(0.5, 0.05, 0.1, 0.9, 0.2), diet: { bug: 0.8, light: 0.6, plant: 0.7 }, made: 'bug', group: [1, 3], gifts: ['lamp'], tame: 0.2,
    attacks: [sting(1.8, 12, { in: WET, r: 8 })], homes: { reef: 2, abyss: 1 }, voice: null, gives: ['concha'], half: 9, tall: 22 }),
  roda: odd((c) => new Cog(c), [coat('#1a3a3a', '#5ae8b0', '#ffe05a', '#7a2a5a', '#ffa0c8'), coat('#3a1a1a', '#ff8a5a', '#a0f0ff', '#2a3a7a', '#a0b8ff'), coat('#2a1a4a', '#b08aff', '#ffff8a', '#1a6a5a', '#8affe0')], {
    shell: 0.6, mass: 1.4, life: 12, walk: 26, run: 132, legs: fin, rest: 'swim', temper: mood(0.5, 0.45, 0.6, 0.4, 0.5), diet: { fish: 0.8, ore: 0.4, plant: 0.4, fruit: 0.5 }, group: [1, 2], tame: 0.3,
    attacks: [charge(3, 240, 110, { in: WET })], homes: { reef: 1, abyss: 1 }, voice: null, gives: ['coral'], half: 11, tall: 22 }),
  colar: odd((c) => new Beads(c), [coat('#2a1a5a', '#8a7aff', '#ffffff', '#8a2a5a', '#ff9ac0'), coat('#0e3a3a', '#5af0e0', '#fff0ff', '#6a4a1a', '#ffd88a'), coat('#3a1a3a', '#f08aff', '#f0fff0', '#1a4a6a', '#8ad8ff')], {
    mass: 1.6, life: 14, walk: 22, run: 108, legs: fin, rest: 'swim', temper: mood(0.25, 0.05, 0.7, 0.85, 0.6), diet: { plant: 1, bug: 0.8, light: 0.5, fruit: 0.8 }, made: 'fish', gifts: ['lamp'], hours: 'dusk', tame: 0.6,
    attacks: [tail(1.4, 20, { in: WET })], homes: { abyss: 1, crystal: 1 }, voice: null, gives: ['concha'], half: 9, tall: 9 }),
  cardume: odd((c) => new Shoal(c), [coat('#1a4a3a', '#a8e84a', '#ffffff', '#6a3a1a', '#ffb04a'), coat('#1a2a5a', '#6ac8ff', '#ffffff', '#5a1a4a', '#ff8ad0'), coat('#5a1a1a', '#ffb06a', '#ffffff', '#2a2a5a', '#a0a0ff')], {
    brood: { way: 'bud', clutch: [1, 1], rest: 2 }, mass: 0.8, life: 14, walk: 34, run: 176, legs: fin, rest: 'swim', temper: mood(0.1, 0.02, 0.4, 0.8, 1), diet: { plant: 1, bug: 1, fruit: 0.6 }, made: 'fish', tame: 0.4,
    homes: { reef: 2, coast: 1, crystal: 1, abyss: 1 }, voice: null, gives: ['espinha'], half: 14, tall: 14 }),
  ilhota: odd((c) => new Islet(c), [coat('#2a4a4a', '#8ad0b8', '#fff0c0', '#2a5a2a', '#ffd06a', 'patches', '#3a6a5a'), coat('#4a3a2a', '#d8b88a', '#d0ffff', '#3a5a1a', '#e8f07a', 'patches', '#6a5a3a')], {
    shell: 0.55, mass: 12, life: 84, walk: 14, run: 58, legs: { ...fin, tall: 3, wide: 2 }, rest: 'swim', temper: mood(0.6, 0.05, 0.2, 0.98, 0.6), diet: { plant: 1, fruit: 0.5 }, gifts: ['garden', 'still'], tame: 0.7, size: [1, 1.2],
    attacks: [butt(5, 14, { in: WET })], homes: { reef: 2 }, voice: ['low', 0.8], half: 30, tall: 20 }),

  // Do céu e das trilhas.
  veu: odd((c) => new Veil(c), [coat('#1a2a6a', '#8af0ff', '#ffffff', '#6a2a8a', '#ffb0f0'), coat('#2a1a5a', '#c8a0ff', '#ffffff', '#1a5a6a', '#a0ffe8')], {
    brood: { rest: 4, clutch: [1, 1] }, mass: 1.5, life: 22, walk: 14, run: 40, legs: { ...wing, tall: 6, wide: 1 }, rest: 'fly', temper: mood(0.8, 0, 0.5, 1, 0.5), diet: { light: 1 }, made: 'light', gifts: ['calm', 'lamp'], hours: 'night', tame: 0.7,
    homes: { swamp: 1, salt: 1 }, voice: ['bell', 0.5], half: 14, tall: 60 }),
  capote: odd((c) => new Cloak(c), [coat('#1a1a24', '#8a7a6a', '#ffd84a', '#6a4a1e', '#e8c86a'), coat('#241a2a', '#a08ac0', '#6affd0', '#3a4a2a', '#b8d07a'), coat('#2a1a14', '#c08a6a', '#ff7a5a', '#5a2a2a', '#e08a5a')], {
    brood: { rest: 1, clutch: [2, 3] }, mass: 0.8, life: 7, walk: 34, run: 118, legs: { ...small, jump: 44, leap: 120, vines: true, tall: 3 }, temper: mood(0.55, 0.45, 0.7, 0.5, 0.95, 0.7), diet: { meat: 0.8, fish: 0.8, plant: 0.7, bug: 0.4, fruit: 0.8 }, group: [4, 6], gifts: ['spear', 'lamp', 'rider'], tame: 0.5,
    attacks: [spear(3.6), spit('spike', 3, 150, { odds: 0.35 })], homes: { canopy: 1, forest: 1 }, likes: { mao: -0.6, mariposa: 0.4, estirao: 0.5 }, voice: ['click', 1.1], gives: ['madeira', 'bambu'], half: 7, tall: 22 }),

  // Parentes de longe do Slugpenguin, e dois que ninguém sabe de quem são.
  guelra: odd((c) => new Kin('guelra', c), [coat('#c87a9a', '#ffd8e0', '#2affe0', '#a01a5a', '#ff6ab0'), coat('#3a6a7a', '#b8ece0', '#ffc04a', '#1a4a8a', '#5ac0ff'), coat('#8a8a5a', '#f4f0c0', '#ff6a8a', '#a8481a', '#ffb04a')], {
    mass: 0.9, life: 7, walk: 26, run: 96, legs: { ...frog, tall: 2 }, temper: mood(0.35, 0.15, 0.8, 0.8, 0.95, 0.4), diet: { fish: 1, bug: 1, plant: 0.6, fruit: 0.8 }, group: [3, 5], gifts: ['gills', 'calm'], size: [0.85, 1.15], rain: 1, tame: 0.65, likes: { capote: -0.3 },
    attacks: [bite(1.4, 8), butt(1)], homes: { salt: 1, swamp: 1, coast: 1 }, voice: ['bubble', 1.3], gives: ['concha'], half: 9, tall: 19 }),
  saltim: odd((c) => new Kin('saltim', c), [coat('#5a3a1a', '#f0b85a', '#b0ff6a', '#c8501a', '#ffe0a0'), coat('#24385a', '#8ab8f0', '#ffe06a', '#7a2a6a', '#ffc0f0'), coat('#1e4a34', '#a0e07a', '#ff8a5a', '#8a6a1a', '#fff0a0')], {
    hours: 'dusk', mass: 0.7, life: 5, walk: 36, run: 150, legs: { ...small, jump: 72, leap: 190, vines: true, tall: 4 }, temper: mood(0.3, 0.2, 0.95, 0.65, 0.7, 0.75), diet: { fruit: 1, bug: 1, plant: 0.4 }, group: [2, 4], gifts: ['dodge', 'caller'], ears: 360, tame: 0.45, likes: { mao: -0.4 },
    attacks: [butt(1.6, 20, { dash: 210, push: 280 })], homes: { canopy: 1, plains: 1 }, voice: ['chirp', 1.3], gives: ['bambu'], half: 7, tall: 29 }),
  candeeiro: odd((c) => new Lanternist(c), [coat('#ff7a1a', '#ffc84a', '#ffffff', '#1e1a22', '#6a6070'), coat('#2a8aff', '#8af0ff', '#ffffff', '#2a1a14', '#8a6a4a'), coat('#3ac83a', '#d0ff7a', '#ffffff', '#1a2420', '#5a7a70')], {
    hours: 'night', mass: 1.6, life: 11, walk: 22, run: 84, legs: { ...climber, tall: 3, wide: 1 }, temper: mood(0.45, 0.3, 0.7, 0.6, 0.35), diet: { ore: 1, bug: 0.8, light: 0.6 }, made: 'ore', shell: 0.5, group: [1, 2], gifts: ['lamp'], rain: -0.6, tame: 0.4, likes: { mariposa: 0.5 },
    attacks: [spit('ember', 2, 120, { count: 2 }), stomp(2, 12, { r: 12 })], homes: { mine: 1, ruins: 1 }, voice: ['click', 0.8], gives: ['ferro', 'pyro'], half: 9, tall: 31 }),
  veleiro: odd((c) => new Sailer(c), [coat('#2a4a58', '#a0d8d0', '#ffe06a', '#a83a2a', '#ffc070'), coat('#5a3a2a', '#f0cc9a', '#6ae0ff', '#2a5a7a', '#a0f0e0'), coat('#3a2a5a', '#c8a8f0', '#b0ff8a', '#8a6a1a', '#fff09a')], {
    hours: 'day', mass: 1.9, life: 13, walk: 46, run: 196, legs: { ...middle, jump: 52, leap: 200, tall: 5 }, temper: mood(0.4, 0.3, 0.5, 0.6, 0.8), diet: { plant: 0.9, bug: 1, fruit: 0.8 }, group: [2, 4], gifts: [], tame: 0.4, sight: 380,
    attacks: [hit('bite', 'mouth', { near: 0, far: 14, hurt: 2.6, act: 0.16, rest: 0.4, dash: 60, r: 3, push: 90 }), stomp(3, 14, { r: 12 })], homes: { dunes: 1, plains: 1, salt: 1 }, voice: ['horn', 1.7, 0.6], gives: ['osso', 'espinha'], half: 10, tall: 36 }),

  // Os que mandam nas regiões.
  zagaia: odd((c) => new Kin('zagaia', c), [coat('#2a1c38', '#8a5ab8', '#ffb02a', '#7a1a2a', '#ff5a3a'), coat('#16302c', '#5ab090', '#ff5a7a', '#6a4a10', '#ffd04a')], {
    brood: null, size: [1.15, 1.25], mass: 1.9, life: 112, walk: 46, run: 186, legs: { ...climber, jump: 64, leap: 200, vines: true, swim: 'dive', tall: 4 }, temper: mood(0.98, 0.7, 0.75, 0.35, 0.3, 0.6), diet: { meat: 1, fish: 0.8, fruit: 0.5 }, group: [1, 1], gifts: ['spear', 'dodge'], sight: 380, ears: 320, tame: 0.02, likes: { capote: 0.3 },
    attacks: [spear(3.4, 30, { act: 0.16, rest: 0.26, dash: 130, r: 4 }), spit('spike', 3, 260, { near: 60, dash: 340, act: 0.14, rest: 0.3, count: 1 }), leap(4, 150, { dash: 300, rest: 0.4 }), sting(3, 26, { rest: 0.4, push: 150 })], homes: { canopy: 1 }, voice: ['shriek', 0.8, 0.8], gives: ['bambu', 'espinha'], half: 8, tall: 30 }),
  coral: dream('coral', [coat('#e8d8d4', '#ff6a7a', '#ff3a5a', '#c83a5a', '#ffb0a0'), coat('#d8e4e8', '#6ac8ff', '#3a8aff', '#3a5ac8', '#a0f0ff')], {
    mass: 5, life: 124, walk: 30, run: 104, legs: { ...wing, tall: 5, wide: 1 }, rest: 'fly', temper: mood(0.95, 0.5, 0.4, 0.5, 0.5, 0.6), diet: { fish: 1, light: 0.5 }, gifts: ['gills', 'lamp'],
    attacks: [claw(5, 16), spit('moon', 4, 220, { count: 2 }), slam(5)], homes: { reef: 1 }, voice: ['wail', 1], gives: ['coral', 'concha'], half: 10, tall: 62 }),
  mato: dream('mato', [coat('#1e3a24', '#5a9a3a', '#ffb02a', '#2a7a2a', '#e8ff5a', 'patches', '#2e5a30'), coat('#3a2a1e', '#b07a3a', '#6ae0ff', '#8a3a1a', '#ffc85a', 'patches', '#5a3a2a')], {
    mass: 9, life: 140, walk: 26, run: 92, legs: { ...climber, tall: 5, swim: 'dive' }, temper: mood(0.95, 0.55, 0.3, 0.5, 0.6), diet: { plant: 0.6, meat: 0.8 }, gifts: ['still', 'garden'],
    attacks: [claw(6, 26), slam(6), spit('seed', 3, 190, { count: 3 })], homes: { forest: 1 }, voice: ['roar', 0.6], gives: ['bambu', 'madeira'], half: 14, tall: 48 }),
  cebola: dream('cebola', [coat('#6a2a4a', '#d8a0c0', '#ffe06a', '#2a2a3a', '#7ad0a0'), coat('#2a4a6a', '#a0d0e8', '#ffa06a', '#3a2a2a', '#e0b07a')], {
    mass: 5, life: 120, walk: 30, run: 110, legs: { ...large, tall: 6, jump: 40, leap: 130 }, temper: mood(0.9, 0.6, 0.6, 0.4, 0.3, 0.8), diet: { meat: 1, plant: 0.6 },
    attacks: [grab(5, 34), claw(5, 30), spit('dust', 2, 80, { near: 0, count: 5, dash: 110 })], homes: { swamp: 1 }, voice: ['wail', 0.7], gives: ['espinha', 'concha'], half: 11, tall: 64 }),
  fardo: dream('fardo', [coat('#2a1450', '#a05aff', '#ffef7a', '#1a4a5a', '#6af0e0'), coat('#401420', '#ff5a6a', '#a0ffef', '#4a3a6a', '#d0b0ff')], {
    shell: 0.6, mass: 8, life: 132, walk: 34, run: 120, legs: { ...climber, tall: 6, wide: 1 }, temper: mood(0.95, 0.6, 0.3, 0.4, 0.3), diet: { ore: 1, meat: 0.6 }, gifts: ['quake'],
    attacks: [slam(7, 40, { r: 60 }), claw(4.6, 18), spit('spike', 3.6, 200, { count: 3 })], homes: { crystal: 1 }, voice: ['stone', 0.6], gives: ['diamante', 'ametista'], half: 14, tall: 50 }),
  colosso: dream('colosso', [coat('#1a1c28', '#3af0f0', '#8affff', '#2a3040', '#8a9ab0'), coat('#281a1a', '#ffa03a', '#ffe08a', '#40302a', '#b09a8a')], {
    mass: 12, life: 160, walk: 20, run: 70, legs: { ...climber, tall: 6, wide: 1 }, temper: mood(1, 0.5, 0.15, 0.55, 0.4), diet: { ore: 1 }, made: 'ore', gifts: ['quake'],
    attacks: [claw(7, 44, { r: 10 }), slam(7, 44, { r: 70 }), spit('bolt', 4, 240, { dash: 330 })], homes: { crater: 1 }, voice: ['stone', 0.45], gives: ['meteorito', 'ferro'], half: 16, tall: 66 }),
  caveira: dream('caveira', [coat('#1a2a2a', '#4affb0', '#4affb0', '#4a3a30', '#a89078'), coat('#2a1a2a', '#c86aff', '#d88aff', '#3a3a30', '#a0a078')], {
    mass: 4, life: 118, walk: 32, run: 116, legs: { ...large, tall: 6, jump: 44, leap: 140 }, temper: mood(0.95, 0.65, 0.5, 0.35, 0.3), diet: { meat: 1 }, hours: 'night', gifts: ['lamp'],
    attacks: [claw(5, 20), spit('flame', 3.6, 210, { count: 2 }), slam(5)], homes: { bones: 1 }, voice: ['wail', 0.55], gives: ['osso', 'chifre'], half: 10, tall: 68 }),
  semrosto: dream('semrosto', [coat('#5a1424', '#ffc84a', '#ff5a4a', '#22242e', '#7a8296'), coat('#14245a', '#e0e8ff', '#5aa0ff', '#2e2a22', '#968a7a')], {
    mass: 6, life: 136, walk: 34, run: 124, legs: { ...large, tall: 6, stand: 10, jump: 42, leap: 130 }, temper: mood(1, 0.6, 0.3, 0.45, 0.5), diet: { meat: 0.6, ore: 0.8 },
    attacks: [claw(6.5, 40, { by: 'hand', r: 9 }), charge(6, 260, 170), slam(6)], homes: { ruins: 1 }, voice: ['stone', 0.7], gives: ['ouro', 'ferro'], half: 11, tall: 64 }),
  fenix: dream('fenix', [coat('#8a1a14', '#ff9a2a', '#ff4a1a', '#c83a1a', '#fff08a'), coat('#142a8a', '#4ad0ff', '#6affff', '#3a1ac8', '#c0f0ff')], {
    mass: 3, life: 112, walk: 40, run: 190, legs: { ...wing, tall: 4, wide: 2, lava: true }, rest: 'fly', temper: mood(1, 0.55, 0.4, 0.4, 0.4), diet: { meat: 0.6, ore: 0.5 }, gifts: ['lamp'], rain: -0.8,
    attacks: [dive(6, 330, 230), spit('flame', 3.4, 230, { count: 3 }), claw(4)], homes: { volcano: 1 }, voice: ['shriek', 0.6], gives: ['fenix'], half: 14, tall: 28 }),
  espiral: dream('espiral', [coat('#1e2a5a', '#7ab8ff', '#ffe86a', '#5a1e6a', '#f0b0ff'), coat('#1e4a3a', '#7affc0', '#ffb0e0', '#6a4a1e', '#ffe0a0')], {
    mass: 4, life: 118, walk: 34, run: 122, legs: { ...wing, tall: 6, wide: 1 }, rest: 'fly', temper: mood(0.95, 0.5, 0.7, 0.45, 0.4), diet: { light: 1, meat: 0.4 }, gifts: ['blink'],
    attacks: [grab(5, 30, { by: 'hand' }), claw(5, 28), spit('ring', 2.6, 210, { count: 3, push: 260 })], homes: { peaks: 1 }, voice: ['wail', 0.8], gives: ['gelo', 'diamante'], half: 10, tall: 62 }),

  // Os que passam de tempos em tempos, e fazem todos se esconderem.
  alfa: drake('alfa', {
    brood: null, shell: 0.7, mass: 14, life: 190, walk: 46, run: 184, legs: { ...wing, tall: 5, wide: 2, jump: 60, leap: 200 }, temper: mood(1, 0.8, 0.5, 0.2, 0.2, 0.8), diet: { meat: 1, fish: 0.7 }, size: [1.1, 1.25], sight: 440, ears: 360, rain: 0.6,
    likes: Object.fromEntries(Object.keys(DRAKES).map((k) => [k, 0.3])), gifts: ['lamp'], tame: 0,
    attacks: [bite(11, 46, { r: 11, push: 50 }), leap(11, 150, { r: 12 }), tail(8), spit('flame', 4, 250, { count: 3 })], homes: { valley: 1, peaks: 1, forest: 1, swamp: 1, ruins: 1, bones: 1, crystal: 1, volcano: 1, crater: 1 }, voice: ['roar', 0.55], gives: ['chifre', 'pyro'], half: 17, tall: 34 }),
  leviata: serpent('leviathan', {
    brood: null, mass: 60, life: 260, walk: 40, run: 176, legs: { ...fin, tall: 3, wide: 1 }, rest: 'swim', temper: mood(1, 0.9, 0.3, 0.02, 0, 0.9), diet: { fish: 1, meat: 1 }, size: [1, 1.2], sight: 460, ears: 460, tame: 0,
    attacks: [bite(14, 26, { in: WET, act: 0.42, rest: 1.5, dash: 260, r: 13, push: 40 })], voice: ['deep', 0.5], gives: ['espinha', 'osso'], half: 14, tall: 22 }),
  verme: serpent('wyrm', {
    brood: null, shell: 0.8, mass: 40, life: 210, walk: 44, run: 150, legs: { ...climber, tall: 2, jump: 60, leap: 160, swim: 'dive' }, temper: mood(1, 0.9, 0.2, 0.02, 0, 0.9), diet: { meat: 1, ore: 0.5 }, size: [1, 1.3], sight: 24, ears: 420, gifts: ['blind', 'burrow', 'quake'], tame: 0,
    attacks: [bite(12, 24, { act: 0.4, rest: 1.2, dash: 260, r: 11, push: 60 }), leap(12, 90, { r: 11, dash: 260 })], voice: ['deep', 0.7], gives: ['pedra', 'diamante'], half: 12, tall: 18 }),
  torre: odd((c) => new Tower(c), [coat('#16141e', '#ffd86a', '#fff0b0', '#2a2430', '#b0a08a'), coat('#1e1414', '#ff6a5a', '#ffc0b0', '#30242a', '#b08a8a')], {
    brood: null, mass: 50, life: 240, walk: 26, run: 58, legs: { ...climber, tall: 6, wide: 1, jump: 70, leap: 150, drop: 400 }, temper: mood(1, 0.8, 0.5, 0.05, 0), diet: { meat: 1, light: 0.5 }, sight: 520, ears: 60, gifts: ['lamp', 'quake'], tame: 0,
    attacks: [stomp(12, 40, { act: 0.45, rest: 1.1, r: 34 })], voice: ['deep', 0.4], gives: ['ferro', 'ouro'], half: 18, tall: 130 }),
  eclipse: odd((c) => new Eclipse(c), [coat('#4a1420', '#ff9a4a', '#ff3a2a', '#120a1a', '#4a2a5a'), coat('#141a4a', '#6ac0ff', '#8a5aff', '#0a0e1a', '#2a4a5a')], {
    brood: null, shell: 0.85, mass: 30, life: 200, walk: 26, run: 118, legs: { ...wing, tall: 4, wide: 2 }, rest: 'fly', temper: mood(1, 0.85, 0.3, 0.05, 0), diet: { meat: 1, light: 1 }, sight: 460, tame: 0,
    attacks: [grab(12, 40, { act: 0.5, rest: 1.2, r: 14, dash: 160 })], voice: ['deep', 0.6], gives: ['obsidiana', 'meteorito'], half: 22, tall: 46 }),
  nocego: odd((c) => new Knot(c), [coat('#160a1e', '#b03a6a', '#ffffff', '#4a1a5a', '#ff7ae0'), coat('#0a1a1e', '#3ab0a0', '#ffffff', '#1a4a5a', '#7affe0')], {
    brood: null, mass: 36, life: 220, walk: 36, run: 146, legs: { ...climber, vines: true, tall: 3, wide: 0, jump: 56, leap: 150 }, temper: mood(1, 0.95, 0.4, 0, 0), diet: { meat: 1 }, sight: 20, ears: 480, gifts: ['blind'], tame: 0,
    attacks: [grab(12, 40, { act: 0.4, rest: 1, r: 12, dash: 120 })], voice: ['deep', 0.8], gives: ['osso', 'diamante'], half: 20, tall: 34 }),
};

/** O pinguim, visto pelos outros: um bicho pequeno, rápido e que às vezes tem um espeto. O corpo dele é o `Player`. */
const FOLK: Record<OldKey, Species> = {
  penguin: being(() => { throw new Error('O corpo do pinguim é o Player.'); }, [['#c8c2d8', '#f4f0ff']], {
    mass: 1, life: 4, walk: 70, run: 112, legs: { jump: 43, leap: 104, vines: true, walls: false, swim: 'dive', fly: false, wide: 0, tall: 3, drop: 700 }, size: [0.9, 1.1],
    temper: mood(0.5, 0.35, 0.7, 0.6, 0.75, 0.45), diet: { fish: 1, meat: 0.8, bug: 0.6, fruit: 0.85 }, gifts: ['spear', 'gossip', 'rider'], hours: 'day', sight: 300, tame: 0.7, group: [3, 9], half: 8, tall: 27, gives: [], voice: ['nutt', 1, 1.78], brood: { clutch: [2, 3], wait: 0.5, grow: 1.8, rest: 0.9 } }),
  snowman: being(() => new SnowRig(), [['#8a9ab8', '#f4f8ff']], {
    brood: { way: 'bud', clutch: [1, 1], rest: 2.4 }, mass: 2.2, life: 20, walk: 34, run: 40, legs: legs(0, 0, 3, 0, { swim: 'no', drop: 60 }), size: [0.9, 1.15], temper: mood(1, 0.8, 0.2, 0.25, 0.4), diet: { plant: 0.6 }, made: 'ore', homes: { valley: 3 }, tame: 0.1, half: 7, tall: 24,
    attacks: [claw(4, 14)], voice: null, gives: ['madeira', 'gelo'] }),
  // A alcateia do vale: cerca, cansa e só então morde. Três pelagens, as dos lobos do jogo de antes.
  lobo: being((c, _, b) => new WolfRig(c, b), [['#17131f', '#ff4a50'], ['#363d49', '#2fd6a0'], ['#98a0c4', '#b45cff']], {
    mass: 1.6, life: 10, walk: 38, run: 158, legs: middle, size: [0.9, 1.12], temper: mood(0.55, 0.55, 0.55, 0.45, 0.9, 0.5), diet: { meat: 1 }, hours: 'dusk', group: [3, 5], sight: 290, ears: 260, gifts: ['caller'],
    attacks: [bite(1.5, 12), leap(1.9, 96), claw(1.2, 14)], likes: { urso: -0.35, ursorei: -0.3, snowman: -0.1 }, tame: 0.3, homes: { valley: 1, peaks: 1 }, voice: ['wail', 1.3, 0.7], gives: ['osso'], half: 10, tall: 21 }),
  // Pesca na costa e nas águas do gelo, sozinho; em pé, mede mais do que parece.
  urso: being(() => new BearRig(false), [['#7f88ad', '#f3f4f8']], {
    mass: 5.5, life: 34, walk: 26, run: 116, legs: { ...large, tall: 3 }, size: [0.9, 1.15], temper: mood(0.75, 0.45, 0.45, 0.45, 0.6, 0.6), diet: { fish: 1, meat: 0.85, fruit: 0.35 }, thrift: 0.55, sight: 230, ears: 190, gifts: ['calm'],
    attacks: [claw(2.6, 18), charge(2.4, 190, 130), slam(2.6, 24, { r: 26 }), bite(2.2, 12)], likes: { lobo: -0.3, ursorei: 0.5 }, tame: 0.2, homes: { coast: 1, peaks: 1 }, voice: ['growl', 0.75, 0.8], gives: ['osso'], half: 12, tall: 38 }),
  // O rei dos ursos: dorme à beira do lago do vale e sai para caçar.
  ursorei: being(() => new BearRig(true), [['#7f88ad', '#58b8ff']], {
    brood: null, shell: 0.4, mass: 11, life: 150, walk: 28, run: 128, legs: { ...middle, tall: 4 }, size: [1, 1], temper: mood(1, 0.65, 0.3, 0.4, 0.6, 0.6), diet: { meat: 1, fish: 0.8 }, sight: 300, ears: 240, rain: 0.4,
    attacks: [claw(6, 30, { r: 11 }), slam(6.5, 42, { r: 62 }), charge(6, 240, 180), bite(5, 20, { r: 8 })], likes: { urso: 0.5 }, tame: 0, homes: { valley: 1 }, voice: ['growl', 0.55, 1.1], gives: ['gelo', 'chifre'], half: 15, tall: 62 }),
  // A coruja anciã: dorme de dia no santuário dos picos e, de noite, desce sem ruído onde menos se espera.
  skraev: being(() => new SkraevRig(), [['#a9a8d6', '#45dfe0']], {
    brood: null, mass: 4.5, life: 126, walk: 30, run: 168, legs: { ...wing, tall: 5, wide: 1 }, size: [1, 1], temper: mood(0.95, 0.55, 0.75, 0.35, 0.3, 0.4), diet: { meat: 1, light: 0.4 }, hours: 'night', sight: 440, ears: 380, gifts: ['blink', 'lamp', 'still'], rain: -0.3,
    attacks: [dive(6, 320, 230), claw(5.5, 30, { r: 11 }), spit('moon', 3.6, 230, { count: 2 })], tame: 0, homes: { peaks: 1 }, voice: ['shriek', 0.55, 0.8], gives: ['gelo', 'ametista'], half: 12, tall: 64 }),
};

export const SPECIES: Readonly<Record<Kind, Species>> = { ...BODIES, ...FOLK };
/**
 * Os predadores apex: um só de cada no mundo inteiro, e nenhum nasce de novo. Uns não saem da região deles; outros saem
 * para caçar e voltam para dormir; um ronda o mapa todo; e há os que só uma catástrofe acorda.
 */
export type Range = 'lair' | 'hunter' | 'roamer' | 'omen';
export const APEXES = {
  coral: 'lair', cebola: 'lair', semrosto: 'lair', espiral: 'lair', caveira: 'lair',
  mato: 'hunter', fardo: 'hunter', colosso: 'hunter', fenix: 'hunter', ursorei: 'hunter', skraev: 'hunter', zagaia: 'hunter',
  alfa: 'roamer',
  leviata: 'omen', verme: 'omen', torre: 'omen', eclipse: 'omen', nocego: 'omen',
} as const satisfies Partial<Record<Kind, Range>>;
export type ApexKind = keyof typeof APEXES;
export const KINDS = Object.keys(SPECIES) as Kind[];
export const isApex = (kind: Kind): kind is ApexKind => kind in APEXES;
export const rangeOf = (kind: Kind): Range | null => (isApex(kind) ? APEXES[kind] : null);
/**
 * O que uma luz forte chegando perto faz com uns poucos, quase todos de lugar escuro: `shy` se afasta do clarão e, se ele
 * insiste, procura o escuro; `still` se encolhe e espera passar; `drawn` vem olhar. Vale para qualquer um que leve a luz.
 */
export const DAZZLE: Readonly<Partial<Record<Kind, 'shy' | 'still' | 'drawn'>>> = {
  mao: 'shy', cilio: 'shy', sombra: 'shy', colar: 'shy', elo: 'shy', salamandra: 'shy', guelra: 'drawn',
  geodo: 'still', empilhado: 'still', espia: 'still',
  mariposa: 'drawn', lume: 'drawn', candeeiro: 'drawn', libelula: 'drawn',
};
/** Dragão se curva ao Alfa, e urso ao seu rei. */
export const vassal = (kind: Kind, to: Kind) => (to === 'ursorei' && kind === 'urso') || (to === 'alfa' && kind !== 'alfa' && kind in DRAKES);
// Perguntado milhares de vezes por segundo: um objeto simples responde bem mais depressa que um Set.
const GIFTED = Object.fromEntries(KINDS.map((k) => [k, Object.fromEntries(SPECIES[k].gifts.map((g) => [g, true]))])) as unknown as Readonly<Record<Kind, Partial<Record<Gift, true>>>>;
/** Vive de caçar bicho, e tem tamanho para ser perigo: são estes os que um lugar só aguenta em pouca conta. */
export const hunts = (kind: Kind) => (SPECIES[kind].diet.meat ?? 0) >= 0.7 && SPECIES[kind].mass >= 1;
export const has = (kind: Kind, gift: Gift) => GIFTED[kind][gift] === true;

/** Não cabe num buraco dos pequenos. */
export const snug = (kind: Kind) => { const { tall, wide } = SPECIES[kind].legs; return tall > 4 || wide > 0; };
