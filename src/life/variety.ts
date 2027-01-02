import { dice } from '../world/random';
import type { DrakeShape } from './drake';
import type { Pattern } from './ink';
import type { PodShape } from './pod';
import type { SerpentShape } from './serpent';

/**
 * O que faz de cada bicho um só: o tom da cor, as proporções, o sexo, as marcas de nascença e, raramente, uma cor que quase
 * ninguém tem. Nasce com ele e passa em parte aos filhos. O que a vida tira ou põe (`lost`, `fat`) fica só nele.
 */
export interface Build {
  /** 1 é o comum da espécie: comprimento do rabo, das pernas e do pescoço, grossura dos membros, cabeça, enfeites, olho e asas. */
  tail: number; legs: number; neck: number; limb: number; head: number; horn: number; eye: number; wing: number;
  /** O tom: quanto a cor gira, em graus, e quanto ela é viva e clara. */
  hue: number; vivid: number; light: number;
  /** Quem não tem desenho na pele pode nascer com um. */
  mark: Pattern;
  rare: 'none' | 'shiny' | 'pale' | 'dark';
  /** Em quem nasce de um pedaço do outro não há sexo. */
  sex: 'none' | 'male' | 'female';
  /** De magro (-1) a gordo (1): muda com a vida que leva. */
  fat: number;
  /** O que sobrou do rabo e dos chifres de quem já os perdeu, de 0 a 1. */
  lost: { tail: number; horn: number };
}

const { max, min, round } = Math;
const clamp = (v: number, lo: number, hi: number) => max(lo, min(hi, v));
const SPANS = { tail: [0.62, 1.45], legs: [0.84, 1.18], neck: [0.78, 1.28], limb: [0.76, 1.32], head: [0.86, 1.16], horn: [0.5, 1.6], eye: [0.75, 1.35], wing: [0.84, 1.2] } as const;
const PARTS = Object.keys(SPANS) as (keyof typeof SPANS)[];
const MARKS: readonly Pattern[] = ['dots', 'bands', 'patches', 'lines', 'rings', 'net', 'scales'];
/** Chance de cada raridade num nascimento comum; filho de um raro puxa a ele bem mais. */
const ODDS = { shiny: 0.004, pale: 0.006, dark: 0.008 } as const;
const KIN = 0.14;

export const plain = (): Build => ({ tail: 1, legs: 1, neck: 1, limb: 1, head: 1, horn: 1, eye: 1, wing: 1, hue: 0, vivid: 1, light: 1, mark: 'none', rare: 'none', sex: 'none', fat: 0, lost: { tail: 1, horn: 1 } });

/** `swift` e `force` aparecem no corpo: pernas longas em quem corre, membros grossos em quem bate forte. */
export function buildOf(seed: number, sexed: boolean, swift = 1, force = 1): Build {
  const random = dice((seed ^ 0x2b1d5eed) >>> 0);
  const bell = () => (random() + random() + random()) / 1.5 - 1;
  const b = plain();
  for (const k of PARTS) { const [lo, hi] = SPANS[k]; const v = bell(); b[k] = 1 + v * (v < 0 ? 1 - lo : hi - 1); }
  b.legs = clamp(b.legs + (swift - 1) * 0.4, ...SPANS.legs);
  b.limb = clamp(b.limb + (force - 1) * 0.5, ...SPANS.limb);
  // De vez em quando uma parte foge de tudo o que é comum.
  if (random() < 0.03) { const k = PARTS[Math.floor(random() * PARTS.length)]!; b[k] = SPANS[k][random() < 0.5 ? 0 : 1] * (b[k] < 1 ? 0.94 : 1.06); }
  [b.hue, b.vivid, b.light] = [bell() * 20, 1 + bell() * 0.34, 1 + bell() * 0.2];
  if (random() < 0.2) b.mark = MARKS[Math.floor(random() * MARKS.length)]!;
  const luck = random();
  b.rare = luck < ODDS.shiny ? 'shiny' : luck < ODDS.shiny + ODDS.pale ? 'pale' : luck < ODDS.shiny + ODDS.pale + ODDS.dark ? 'dark' : 'none';
  if (sexed) b.sex = random() < 0.5 ? 'male' : 'female';
  b.fat = bell() * 0.5;
  return b;
}

/** O filho: cada traço puxa a um dos pais ou fica no meio, com um pouco de acaso. O que eles perderam na vida não passa. */
export function inherit(a: Build, b: Build, seed: number): Build {
  const random = dice((seed ^ 0x6e7a11) >>> 0);
  const own = buildOf(seed, a.sex !== 'none');
  const blend = (p: number, q: number, spread: number) => { const k = random(); return p * k + q * (1 - k) + (random() - 0.5) * spread; };
  for (const k of PARTS) own[k] = clamp(blend(a[k], b[k], (SPANS[k][1] - SPANS[k][0]) * 0.22), SPANS[k][0] * 0.94, SPANS[k][1] * 1.06);
  [own.hue, own.vivid, own.light] = [clamp(blend(a.hue, b.hue, 9), -26, 26), clamp(blend(a.vivid, b.vivid, 0.14), 0.6, 1.4), clamp(blend(a.light, b.light, 0.08), 0.78, 1.22)];
  if (random() < 0.85) own.mark = (random() < 0.5 ? a : b).mark;
  for (const p of [a, b]) if (p.rare !== 'none' && own.rare === 'none' && random() < KIN) own.rare = p.rare;
  return own;
}

// ------------------------------------------------------------------ cor

/** O enfeite do sexo: numa espécie o macho é o vistoso, noutra a fêmea; numas muito, noutras quase nada. */
const showy = (b: Build, kind: string) => { if (!kind) return 0; const k = (kind.charCodeAt(0) * 7 + kind.length * 13 + kind.charCodeAt(kind.length - 1)) % 10; return b.sex === 'none' ? 0 : ((b.sex === 'male') === k < 7 ? 1 : -1) * (0.25 + (k % 4) * 0.25); };

/** A cor de sempre da espécie, no tom deste indivíduo. Aceita um texto com várias cores. */
export function recolor(text: string, b: Build, kind = ''): string {
  return text.replace(/#[0-9a-f]{6}/gi, (hex) => {
    const [r, g, u] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
    const [hi, lo] = [max(r, g, u), min(r, g, u)];
    const d = hi - lo;
    let h = d === 0 ? 0 : hi === r ? ((g - u) / d + 6) % 6 : hi === g ? (u - r) / d + 2 : (r - g) / d + 4;
    let l = (hi + lo) / 2;
    let s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    const show = showy(b, kind);
    h = h * 60 + b.hue;
    s *= b.vivid * (1 + show * 0.16);
    l *= b.light * (1 + show * 0.05);
    if (b.rare === 'shiny') { h += 150 + b.hue * 3; s = s * 1.25 + 0.12; l = l * 1.08 + 0.02; }
    if (b.rare === 'pale') { s *= 0.22; l = 0.5 + l * 0.48; }
    if (b.rare === 'dark') { s *= 0.6; l *= 0.42; }
    [h, s, l] = [((h % 360) + 360) % 360, clamp(s, 0, 1), clamp(l, 0, 0.97)];
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const at = (n: number) => { const k = (n + h / 60) % 6; return round(clamp(l - c / 2 + c * clamp(Math.abs(k - 3) - 1, 0, 1), 0, 1) * 255).toString(16).padStart(2, '0'); };
    return `#${at(0)}${at(4)}${at(2)}`;
  });
}
/** O olho guarda a cor da espécie, menos nos raros. */
export const eyeOf = (eye: string, b: Build) => (b.rare === 'pale' ? '#ff5a6a' : b.rare === 'shiny' ? recolor(eye, { ...b, light: 1 }) : eye);

// ------------------------------------------------------------------ formas

const ornament = (b: Build, kind: string) => b.horn * b.lost.horn * (1 + showy(b, kind) * 0.35);

export function drakeShape(s: DrakeShape, b: Build, kind: string): DrakeShape {
  const show = ornament(b, kind);
  const lift = s.legs * b.legs;
  return {
    ...s,
    neck: [s.neck[0] * b.neck, s.neck[1], s.neck[2], s.neck[3]],
    tail: [s.tail[0] * b.tail * b.lost.tail, s.tail[1], s.tail[2]],
    legs: lift,
    limb: [s.limb[0] * b.limb, s.limb[1] * b.limb, s.limb[2] * (0.5 + b.limb * 0.5)],
    skull: [s.skull[0] * b.head * (0.5 + b.neck * 0.5), s.skull[1] * b.head],
    horn: s.horn && s.horn * show, ruff: s.ruff && s.ruff * show, ridge: s.ridge && s.ridge * (0.4 + show * 0.6), flag: s.flag && s.flag * (0.3 + b.tail * 0.7) * b.lost.tail,
    span: s.span && s.span * b.wing,
  };
}
export const podShape = (s: PodShape, b: Build): PodShape => ({ ...s, legs: s.legs * b.legs, foot: s.foot * b.limb, neck: s.neck * b.neck, head: s.head * b.head });
export const serpentShape = (s: SerpentShape, b: Build): SerpentShape => ({ ...s, long: s.long * (0.7 + b.tail * 0.3) * (0.8 + b.lost.tail * 0.2), skull: [s.skull[0] * b.head, s.skull[1] * b.head] });

/** A vida boa engorda devagar, e a fome emagrece. `share` é o quanto há de reserva. */
export const fatten = (b: Build, share: number, dt: number) => { b.fat = clamp(b.fat + (clamp((share - 0.5) * 2.2, -1, 1) - b.fat) * min(1, dt / 1500), -1, 1); };
