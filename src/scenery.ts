import { hash, noise } from './flame';
import { stands } from './hall';
import { ROLL, SLACK, Sheet, dither, hills, roll, wave } from './paint';
import { TENSE, type Tense } from './skraev-art';
import type { SkinName } from './skins';
import { drawSpear, mix } from './spear';

/** Um cenário por chefe, a sala de troféus, a arena do combate e o acampamento da tela de início. */
export type Place = 'home' | 'arena' | 'snowman' | 'wolf' | 'hunter' | 'spirit' | 'bear' | 'mammoth' | 'phoenix' | 'skraev' | 'hall';

/** Medidas da tela e o que muda a cada quadro. */
interface Air {
  width: number;
  /** Linha do chão. */
  ground: number;
  height: number;
  time: number;
  /** Quanto o vento já empurrou e quanto a neve já caiu. */
  blow: number;
  /** Força extra do vento, de 0 a 1. */
  gust: number;
  /** Tremor recente, de 0 a 1: assusta bichos e balança o que está pendurado. */
  startle: number;
  /** Quanto o lugar já pegou fogo, de 0 a 1. */
  heat: number;
  /** Quanto a lava já desceu do vulcão, de 0 a 1. */
  flow: number;
  /** O tempo que o Skraev chama, e quanto isso já girou o ponteiro comprido e o curto do relógio. */
  tide: Tense | 'both' | null;
  hands: [long: number, short: number];
}
type Brush = (x: number, y: number, color: string, w?: number, h?: number) => void;
/** Camada pintada uma vez ou viva. O cenário não acompanha o jogador: fica parado no lugar. */
interface Layer { still?: HTMLCanvasElement; hot?: HTMLCanvasElement; live?: (put: Brush, air: Air) => void; /** O que é vivo também passa da linha do chão. */ low?: boolean; roll?: { canvas: HTMLCanvasElement; y: number; speed: number; cold?: boolean }; isles?: Isle[] }
/** Pedra solta no ar. */
interface Isle { canvas: HTMLCanvasElement; x: number; y: number; half: number }
interface Scene {
  layers: Layer[];
  /** Na frente de todos: poucos pontos, para não esconder os golpes. */
  front?: (put: Brush, air: Air) => void;
  wind: number;
  /** Cor que cobre a tela na passagem e a do que cai quando o chão treme. */
  veil: string;
  /** Cor média atrás da luta, onde os rastros somem. */
  air: string;
  shed: readonly string[];
}

const mod = (a: number, b: number) => ((a % b) + b) % b;
/** Acaso fixo de 0 a 1 para o item `i`. */
const luck = (i: number, seed: number) => hash(i * 3 + 1, seed * 5 + 2);

/** `count` itens, cada um feito com o seu número e o total. */
const several = <T>(count: number, make: (i: number, count: number) => T): T[] => Array.from({ length: count }, (_, i) => make(i, count));

/** Chão: borda clara irregular, corpo que escurece até a cor dos botões. */
function floor(air: Air, seed: number, lip: readonly [string, string, string], soil: readonly string[], deep: string): Sheet {
  const s = new Sheet(air.width, air.height);
  const { ground: g, height } = air;
  s.across((x) => {
    const a = 2 + Math.round(wave(x / 9, seed) * 2);
    const b = a + 1 + Math.round(wave(x / 5, seed + 4) * 3);
    s.column(x, g, height, (y) => {
      const d = y - g;
      if (d < 1) return lip[0];
      if (d < a) return lip[1];
      if (d < b) return lip[2];
      const t = Math.min(soil.length, ((d - b) / 26) * soil.length + dither(x, y) - 0.5);
      return soil[Math.max(0, Math.floor(t))] ?? deep;
    });
  });
  // Pedras enterradas, quase da cor da terra.
  for (let i = 0; i < 26; i++) {
    const [x, y] = [luck(i, seed) * air.width, g + 14 + luck(i, seed + 1) * (height - g - 14)];
    const r = 1 + luck(i, seed + 2) * 2.6;
    const tone = mix(deep, soil[0]!, 0.35);
    s.disc(x, y, r, (dx, dy) => (dy < -r * 0.2 && dx < r * 0.5 ? tone : mix(deep, soil[0]!, 0.16)));
  }
  return s;
}

/** Serra com o lado esquerdo na luz e, se houver, o topo nevado. */
function range(s: Sheet, base: number, low: number, tall: number, size: number, seed: number, light: string, dark: string, snow: readonly [string, string] | null, fade?: string) {
  const top = (x: number) => {
    const n = hills(x / size, seed);
    const peak = 1 - Math.abs(((x / size) * 1.35 + wave(x / size, seed + 9) * 0.6) % 1 * 2 - 1);
    return base - low - tall * (n * 0.45 + peak * 0.55);
  };
  s.across((x) => {
    const y0 = top(x);
    const lit = top(x + 2) - top(x - 2) < 0.4;
    s.column(x, y0, base, (y) => {
      const d = y - y0;
      const facet = wave((x + d * (lit ? 0.7 : -0.7)) / 6, seed + 3) > 0.52 ? !lit : lit;
      if (snow && d < (base - y0 - low * 0.6) * 0.42 + wave(x / 3, seed + 5) * 7 - 3) return facet ? snow[0] : snow[1];
      const c = facet ? light : dark;
      return fade && (y - y0) / (base - y0) > dither(x, y) * 0.9 + 0.35 ? mix(c, fade, 0.5) : c;
    });
  });
}

/** Colinas macias. */
function mound(s: Sheet, base: number, low: number, tall: number, size: number, seed: number, colors: readonly [string, string, string]) {
  s.across((x) => {
    const y0 = base - low - hills(x / size, seed) * tall;
    const lean = hills((x + 3) / size, seed) - hills((x - 3) / size, seed);
    s.column(x, y0, base, (y) => (y - y0 < 1.5 ? colors[0] : lean * 9 + (y - y0) / 26 > dither(x, y) ? colors[2] : colors[1]));
  });
}

function pine(s: Sheet, x: number, base: number, tall: number, colors: readonly [string, string, string], snow: string | null) {
  s.column(x, base - 4, base, () => colors[0]);
  const tier = Math.max(4, Math.round(tall / 5));
  for (let k = 0; k < tall - 3; k++) {
    const y = base - tall + k;
    const half = (k / tall) * tall * 0.2 + ((k % tier) / tier) * tall * 0.15;
    for (let u = -Math.round(half); u <= Math.round(half); u++) {
      const edge = k % tier < 2 && k > 1;
      s.set(x + u, y, snow && (k < 3 || (edge && u < half * 0.3 && hash(u + k, tall) > 0.3)) ? snow : u < -half * 0.35 ? colors[2] : u > half * 0.3 ? colors[0] : colors[1]);
    }
  }
}

/** Árvore seca, galho a galho. Devolve as pontas mais grossas, onde dá para pousar. */
function deadTree(s: Sheet, x: number, base: number, tall: number, width: number, colors: readonly [string, string, string], seed: number): [number, number][] {
  const perches: [number, number][] = [];
  const grow = (x0: number, y0: number, a: number, long: number, w: number, depth: number, n: number) => {
    const bend = (hash(n, seed) - 0.5) * 0.5;
    const [mx, my] = [x0 + Math.cos(a) * long * 0.5, y0 + Math.sin(a) * long * 0.5];
    const [x1, y1] = [mx + Math.cos(a + bend) * long * 0.5, my + Math.sin(a + bend) * long * 0.5];
    s.limb(x0, y0, mx, my, w, w * 0.8, colors);
    s.limb(mx, my, x1, y1, w * 0.8, w * 0.55, colors);
    if (depth === 1) perches.push([x1, y1]);
    if (depth >= 4 || w < 0.7) return;
    const count = depth ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const spread = (i / (count - 1) - 0.5) * (1.5 + hash(n + i, seed + 3) * 0.7);
      grow(x1, y1, a + bend + spread, long * (0.5 + hash(n * 3 + i, seed + 1) * 0.28), w * 0.55, depth + 1, n * 3 + i + 1);
    }
  };
  // Raízes.
  for (const side of [-1, 1]) s.limb(x + side * width * 0.2, base - width, x + side * width * 1.1, base + 1, width * 0.5, 1, colors);
  grow(x, base, -Math.PI / 2 + (hash(3, seed) - 0.5) * 0.25, tall * 0.5, width, 0, 1);
  return perches;
}

/** Flocos ou ciscos em queda, cada um com a sua velocidade. */
function flakes(put: Brush, air: Air, count: number, speed: number, seed: number, colors: readonly string[], big = 0) {
  const { width, ground, time, blow } = air;
  for (let i = 0; i < count; i++) {
    const pace = 0.6 + luck(i, seed) * 0.8;
    const x = mod(luck(i, seed + 1) * (width + 20) + blow * pace + Math.sin(time * (0.7 + pace) + i) * 4, width + 20) - 10;
    const y = mod(luck(i, seed + 2) * ground + time * speed * pace, ground + 4) - 4;
    const size = i < big ? 2 : 1;
    put(Math.round(x), Math.round(y), colors[i % colors.length]!, size, size);
  }
}

function stars(put: Brush, air: Air, count: number, seed: number, colors: readonly string[], low = 0.62) {
  for (let i = 0; i < count; i++) {
    const x = Math.round(luck(i, seed) * air.width);
    const y = Math.round(luck(i, seed + 1) ** 1.3 * air.ground * low);
    const glow = Math.sin(air.time * (0.8 + luck(i, seed + 2) * 2) + i * 2.1);
    if (glow < -0.55) continue;
    put(x, y, colors[i % colors.length]!);
    if (i % 9 === 0 && glow > 0.6) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) put(x + a, y + b, colors[(i + 1) % colors.length]!);
  }
}

/** Dois pontos de luz que piscam, olham em volta e somem: algo espia. */
function peepers(put: Brush, air: Air, spots: readonly [number, number][], color: string, seed: number) {
  spots.forEach(([x, y], i) => {
    const beat = air.time * 0.23 + luck(i, seed);
    const t = mod(beat, 1);
    // Um susto fecha todos os olhos.
    if (t > 0.6 || air.startle > 0.25 || Math.abs(t - 0.3) < 0.012 || Math.abs(t - 0.36) < 0.012) return;
    const look = Math.floor(luck(Math.floor(beat * 4), seed + i) * 3) - 1;
    put(Math.round(x) + look, Math.round(y), color, 1, t < 0.03 || t > 0.57 ? 1 : 2);
    put(Math.round(x) + look + 4, Math.round(y), color, 1, t < 0.03 || t > 0.57 ? 1 : 2);
  });
}

/** Pássaros pousados que levantam voo quando o chão treme e voltam depois. */
function birds(put: Brush, air: Air, perches: readonly [number, number][], color: string, scared: { at: number }) {
  if (air.startle > 0.3) scared.at = air.time;
  const since = air.time - scared.at;
  perches.forEach(([x, y], i) => {
    const away = since < 5 ? Math.min(1, since / 1.6) : Math.max(0, 1 - (since - 5) / 2.4);
    const bx = Math.round(x + (i % 2 ? 1 : -1) * away * (70 + i * 23) + Math.sin(air.time * 2 + i) * away * 6);
    const by = Math.round(y - 3 - Math.sin(away * Math.PI * 0.5) * (60 + i * 11));
    if (away > 0) {
      const flap = Math.sin(air.time * 22 + i * 2) > 0 ? -1 : 1;
      put(bx, by, color, 2);
      put(bx - 2, by + flap, color, 2);
      put(bx + 2, by + flap, color, 2);
      return;
    }
    const peck = Math.sin(air.time * 1.3 + i * 4) > 0.86;
    put(bx - 1, by, color, 3, 2);
    put(bx - 3, by + 1, color, 2);
    put(bx + 1, by - (peck ? 0 : 1), color, 2);
    put(bx, by + 2, color);
  });
}

const layer = (sheet: Sheet): Layer => ({ still: sheet.canvas() });

/** Labaredas sobre um cesto ou uma fogueira, com faíscas que sobem. */
function blaze(put: Brush, a: Air, x: number, top: number, i: number) {
  for (let u = -9; u <= 9; u++) {
    const tall = (1 - (u / 7.5) ** 2) * (13 + Math.sin(a.time * 11 + i * 3) * 2) + noise(u / 2.2 + i * 9, a.time * 7) * 11 - 5;
    const lean = a.gust * 4 + Math.sin(a.time * 2.3 + i) * 1.5;
    for (let v = 0; v < tall; v++) {
      const heat = v / tall + Math.abs(u) / 9;
      put(Math.round(x + u + lean * (v / 14) ** 2), top - v, heat < 0.45 ? '#fff4c0' : heat < 0.8 ? '#ffc845' : heat < 1.15 ? '#ff8a2e' : '#d8432a');
    }
  }
  for (let k = 0; k < 7; k++) {
    const t = mod(a.time * (0.5 + luck(k, 43) * 0.4) + luck(k + i * 7, 44), 1);
    put(Math.round(x + Math.sin(t * 6 + k + i) * 5 + t * 5), Math.round(top - 10 - t * 30), t < 0.5 ? '#ffd25a' : '#e8643a');
  }
}

/** Cúpula de blocos de gelo; `hollow` é a boca escura do túnel. */
function igloo(s: Sheet, x: number, base: number, r: number, hollow: number) {
  for (let v = 0; v <= r; v++) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - (v * 1.08) ** 2)));
    const row = Math.floor(v / 4);
    for (let u = -half; u <= half; u++) {
      const rim = Math.abs(u) >= half || v * 1.08 > r - 1;
      // As emendas dos blocos se fecham para o alto.
      const joint = v % 4 === 3 || (half > 3 && mod(Math.round((u / half) * r) + row * 3, 7) === 0);
      const shade = u / r - v / r * 0.5 + 0.15;
      s.set(x + u, base - v, hollow && Math.hypot(u, v) < hollow ? '#4a2030' : rim ? (u < r * 0.3 ? '#ffffff' : '#7f93c6') : joint ? (shade > 0.35 ? '#6477b0' : '#a3b3dc') : shade > 0.6 ? '#8498cc' : shade > 0.25 ? '#b4c2e6' : '#e6ecfa');
    }
  }
  for (let u = -r - 3; u <= r + 3; u++) s.set(x + u, base + 1, Math.abs(u) > r ? '#e6ecfa' : '#93a5d6');
}

/** Aldeia de iglus ao anoitecer: tochas acesas, fumaça e neve mansa. */
function village(air: Air): Scene {
  const { width: w, ground: g } = air;
  const sky = new Sheet(w, g);
  sky.gradient(0, g, ['#17204a', '#24336b', '#3d5190', '#6a7cb4', '#a297c0', '#e0ab9f'], 1.15);
  const far = new Sheet(w, g);
  range(far, g, 30, 46, 62, 11, '#7f8fc2', '#5a6aa3', ['#dfe3f4', '#a9b4dc'], '#8f9acb');
  const wood = new Sheet(w, g);
  mound(wood, g, 20, 14, 70, 5, ['#8fa3d2', '#6d83b8', '#5d72a8']);
  for (let x = -10, i = 0; x < w + 10; i++, x += 7 + luck(i, 21) * 9) pine(wood, x, g - 22 - hills(x / 70, 5) * 13, 17 + luck(i, 22) * 17, ['#22305c', '#2d3f70', '#3d5186'], '#a9b9e2');
  const town = new Sheet(w, g);
  mound(town, g, 9, 13, 52, 8, ['#c3cfec', '#8398cb', '#7389bf']);
  const smoke: [number, number][] = [];
  const doors: [number, number][] = [];
  const homes = Math.max(2, Math.round(w / 95));
  for (let i = 0; i < homes; i++) {
    const x = Math.round(((i + 0.5) / homes) * w + (luck(i, 31) - 0.5) * 22);
    const base = Math.round(g - 9 - hills(x / 52, 8) * 11);
    const side = luck(i, 34) < 0.5 ? -1 : 1;
    igloo(town, x, base, 17 + Math.round(luck(i, 32) * 5), 0);
    // O túnel da entrada, com o fogo lá dentro.
    const door = x + side * 9;
    igloo(town, door, base + 2, 8, 4);
    doors.push([door, base + 1]);
    smoke.push([x - side * 3, base - 17 - Math.round(luck(i, 32) * 4)]);
  }
  for (let i = 0; i < 5; i++) {
    const x = luck(i, 41) * w;
    if (doors.some(([d]) => Math.abs(d - x) < 30)) continue;
    pine(town, x, g - 8 - hills(x / 52, 8) * 11, 26 + luck(i, 42) * 12, ['#1b2850', '#263862', '#345080'], '#cdd8f2');
  }
  // Tochas antigas: poste de tronco com cesto de ferro.
  const torches = several(Math.max(2, Math.round(w / 100)), (i, all) => Math.round(((i + 0.5) / all) * w + (i % 2 ? 9 : -9)));
  const near = new Sheet(w, g);
  for (const x of torches) {
    near.limb(x, g, x, g - 34, 4, 3, ['#24182a', '#46303a', '#6f4d48']);
    // Escoras no pé, cordas e braçadeiras.
    for (const side of [-1, 1]) near.limb(x + side * 7, g, x, g - 10, 2, 2, ['#24182a', '#3a2732', '#5a3d40']);
    for (const v of [11, 12, 24, 25]) for (let u = -2; u <= 2; u++) near.set(x + u, g - v, v % 2 ? '#a58a72' : '#7c6458');
    for (let v = 0; v < 9; v++) {
      const half = 3 + Math.floor(v / 2);
      for (let u = -half; u <= half; u++) if (v === 0 || v === 4 || v === 8 || mod(u + half, 3) === 0 || Math.abs(u) === half) near.set(x + u, g - 35 - v, u < 0 ? '#4a4a66' : '#23233c');
    }
    for (const side of [-1, 1]) near.set(x + side * 7, g - 44, '#4a4a66');
    near.across((u) => near.column(u, g - 4 * (1 - ((u - x) / 10) ** 2), g, () => (u < x ? '#eef1fb' : '#b9c7ea')));
  }
  return {
    wind: 7, air: '#8fa0cc', veil: '#141a3c', shed: ['#f6f8ff', '#c9d5f2'],
    layers: [
      layer(sky),
      { live: (put, a) => stars(put, a, 46, 51, ['#dfe6ff', '#a9b8ee', '#ffffff'], 0.5) },
      { roll: { canvas: roll(26, ['#8c8fc0', '#b3a3c4', '#d9b5b8'], 7, 0.02, 3, true), y: g - 92, speed: 0.35 } },
      layer(far),
      layer(wood),
      { live: (put, a) => flakes(put, a, 46, 11, 61, ['#c9d5f2', '#a9b9e2']) },
      layer(town),
      {
        live: (put, a) => {
          doors.forEach(([x, y], i) => {
            const glow = Math.sin(a.time * 9 + i) + Math.sin(a.time * 5.3 + i * 2);
            put(x - 3, y - 4, '#8a3a24', 7, 5);
            put(x - 2, y - 5, '#8a3a24', 5);
            put(x - 2, y - 3, glow > 0.5 ? '#ff9a3c' : '#e8772e', 5, 4);
            put(x - 1, y - (glow > 0 ? 2 : 1), '#ffd87a', 3, glow > 0 ? 3 : 2);
            // A luz escapa pela neve.
            for (let u = -7; u <= 7; u++) for (let v = 1; v < 4; v++) if ((1 - Math.abs(u) / 8) * (0.75 + glow * 0.12) - v * 0.1 > dither(x + u, y + v)) put(x + u, y + v, '#f0b98a');
            // Alguém cruza a entrada de vez em quando.
            const walk = Math.floor(mod(a.time * 3 + i * 17, 50));
            if (walk < 5) put(x - 2 + walk, y - 3, '#3a1d28', 1, 4);
          });
          smoke.forEach(([x, y], i) => {
            for (let k = 0; k < 9; k++) {
              const t = mod(a.time * 0.16 + k / 9 + i * 0.3, 1);
              const size = 1 + Math.floor(t * 4);
              put(Math.round(x + t * (9 + a.gust * 20) + Math.sin(t * 7 + a.time + i) * 2.4), Math.round(y - t * 34), t < 0.3 ? '#c9c6de' : t < 0.65 ? '#a5a8d0' : '#8792c2', size, size);
            }
          });
          // Pinguinzinhos da aldeia passeando de iglu em iglu.
          for (let i = 0; i < 3; i++) {
            const span = w * 0.36;
            const t = mod(a.time * (4 + i) + i * 90, span * 2);
            const go = t < span ? 1 : -1;
            const x = Math.round(w * (0.08 + i * 0.27) + (go > 0 ? t : span * 2 - t));
            const y = Math.round(g - 10 - hills(x / 52, 8) * 13) - (Math.floor(a.time * 7 + i) % 2);
            put(x - 1, y - 5, '#1b1a2c', 3, 5);
            put(x + (go > 0 ? 0 : -1), y - 3, '#eef1fb', 2, 2);
            put(x + go * 2, y - 4, '#f39a2d');
            put(x - 1, y, '#f39a2d', 3);
          }
        },
      },
      {
        live: (put, a) => {
          torches.forEach((x, i) => {
            const top = g - 41;
            // Clarão que respira em volta do fogo.
            const beat = 0.5 + Math.sin(a.time * 8 + i * 2) * 0.06 + Math.sin(a.time * 13.7 + i) * 0.05;
            for (let u = -21; u <= 21; u++) for (let v = -21; v <= 21; v++) {
              const far = Math.hypot(u, v) / 21;
              if ((1 - far) * beat > dither(x + u, top - 6 + v)) put(x + u, top - 6 + v, far < 0.45 ? '#e8945a' : '#9c7a9a');
            }
          });
        },
      },
      layer(near),
      {
        live: (put, a) => {
          torches.forEach((x, i) => {
            blaze(put, a, x, g - 41, i);
          });
        },
      },
      { live: (put, a) => flakes(put, a, 34, 20, 81, ['#ffffff', '#dfe7fb'], 9) },
      layer(floor(air, 3, ['#ffffff', '#dfe6f8', '#a5b4dc'], ['#4d5a92', '#333c6e', '#232a52'], '#191d3c')),
    ],
    front: (put, a) => flakes(put, a, 9, 34, 91, ['#ffffff']),
  };
}

/** Mata morta sob a lua vermelha: brasas, corvos e olhos que espiam. */
function redwood(air: Air): Scene {
  const { width: w, ground: g } = air;
  const sky = new Sheet(w, g);
  sky.gradient(0, g, ['#1c0716', '#3b0d20', '#65182a', '#983133', '#c25540', '#dd8258'], 1.05);
  const [mx, my] = [Math.round(w * 0.6), Math.round(g > 160 ? g * 0.5 : 44)];
  sky.disc(mx, my, 40, (dx, dy, far) => (far > 0.72 && (1 - far) * 3.4 > dither(mx + dx, my + dy) ? '#c4503f' : null));
  sky.disc(mx, my, 28, (dx, dy, far) => {
    const spot = hash(Math.floor((dx + 40) / 5), Math.floor((dy + 40) / 4)) > 0.72 && far < 0.85;
    return far > 0.94 ? '#ffb98a' : spot ? '#e8734f' : dx + dy > 16 ? '#ee8259' : '#ff9d6b';
  });
  const back = new Sheet(w, g);
  mound(back, g, 14, 16, 44, 14, ['#a8463f', '#8f3539', '#7c2c35']);
  for (let x = -8, i = 0; x < w + 8; i++, x += 13 + luck(i, 5) * 15) if (Math.abs(x - mx) > 30) deadTree(back, x, g - 14, 40 + luck(i, 6) * 26, 4 + luck(i, 7) * 2, ['#712833', '#7c2e37', '#8d3a3d'], i + 40);
  const mid = new Sheet(w, g);
  mound(mid, g, 5, 9, 36, 24, ['#7a2c36', '#6a2430', '#581c2a']);
  const perches: [number, number][] = [];
  const holes: [number, number][] = [];
  const trunks = Math.max(3, Math.round(w / 62));
  for (let i = 0; i < trunks; i++) {
    const x = Math.round(((i + 0.3 + luck(i, 11) * 0.4) / trunks) * w);
    // A lua fica livre.
    if (Math.abs(x - mx) < 20) continue;
    perches.push(...deadTree(mid, x, g - 4, 70 + luck(i, 12) * 30, 7 + luck(i, 13) * 3, ['#3a101e', '#4a1826', '#702b34'], i + 70).filter(([, y]) => y > 16).slice(0, 1));
    holes.push([x + 16 + luck(i, 14) * 10, g - 24 - luck(i, 15) * 26]);
  }
  const near = new Sheet(w, g);
  // Só as beiradas ficam escuras: o meio é da luta.
  deadTree(near, -4, g + 2, 150, 15, ['#16060f', '#220a16', '#421623'], 91);
  deadTree(near, w + 5, g + 2, 142, 14, ['#16060f', '#220a16', '#421623'], 96);
  const scared = { at: -99 };
  return {
    wind: 5, air: '#a84a3f', veil: '#1c0716', shed: ['#4a1826', '#a8463f', '#7c2e37'],
    layers: [
      layer(sky),
      { roll: { canvas: roll(24, ['#7c2430', '#9c3436', '#b9493c'], 6, 0.1, 13, true), y: my - 6, speed: 0.9 } },
      { roll: { canvas: roll(18, ['#4c1424', '#64202c'], 5, 0.06, 17, true), y: my - 30, speed: 0.5 } },
      layer(back),
      { live: (put, a) => peepers(put, a, holes, '#ffd9a0', 21) },
      { roll: { canvas: roll(30, ['#a8463f', '#bf5a48', '#cf7150'], 8, 0.2, 23), y: g - 30, speed: 1.3 } },
      layer(mid),
      { live: (put, a) => birds(put, a, perches, '#1c0a14', scared) },
      { roll: { canvas: roll(17, ['#8f3539', '#a8463f'], 9, 0.1, 29), y: g - 17, speed: -2 } },
      layer(near),
      {
        live: (put, a) => {
          // Brasas que sobem e apagam.
          for (let i = 0; i < 34; i++) {
            const t = mod(a.time * (0.09 + luck(i, 33) * 0.1) + luck(i, 34), 1);
            const x = mod(luck(i, 35) * w + a.blow * 1.6 * luck(i, 36) + Math.sin(a.time * 1.4 + i) * 7, w);
            put(Math.round(x), Math.round(g - t * g * 0.95), t < 0.35 ? '#ffd58a' : t < 0.7 ? '#ff8a4a' : '#c0402f', 1, i % 6 ? 1 : 2);
          }
          // Capim ralo que se curva com o vento.
          for (let x = 2, i = 0; x < w; i++, x += 5 + luck(i, 37) * 12) {
            const tall = 3 + Math.floor(luck(i, 38) * 5);
            for (let k = 0; k < tall; k++) put(Math.round(x + (Math.sin(a.time * 1.6 + x * 0.05) * 1.3 + 0.8) * (k / tall) ** 2 * 2), g - 1 - k, k > tall - 2 ? '#8d3038' : '#451422');
          }
        },
      },
      layer(floor(air, 13, ['#8d3a3d', '#5b1c29', '#3a101e'], ['#2c0c19', '#220a16'], '#180711')),
    ],
    front: (put, a) => {
      for (let i = 0; i < 5; i++) {
        const t = mod(a.time * 0.17 + luck(i, 41), 1);
        put(Math.round(luck(i, 42) * w + Math.sin(a.time * 1.2 + i * 3) * 12), Math.round(g - t * g), '#ffb066');
      }
    },
  };
}

/** Bosque de ossos: névoa verde, feixes de luz, correntes penduradas e vaga-lumes. */
function bonewood(air: Air): Scene {
  const { width: w, ground: g } = air;
  const sky = new Sheet(w, g);
  sky.gradient(0, g, ['#0d2422', '#163a33', '#275a4a', '#437f66', '#6fa585', '#a3cba0'], 0.95);
  const trunk = (s: Sheet, x: number, half: number, base: number, colors: readonly [string, string, string], seed: number) => {
    for (let y = 0; y < base; y++) {
      const flare = Math.max(0, 1 - (base - y) / 16) ** 2 * half * 1.1;
      const wob = Math.sin(y / 23 + seed) * 2;
      const r = half + flare;
      for (let u = -r; u <= r; u++) {
        const bark = wave((y + u * 3) / 7, seed) > 0.62;
        s.set(x + wob + u, y, u < -r * 0.55 ? colors[2] : u > r * 0.35 || bark ? colors[0] : colors[1]);
      }
    }
  };
  const back = new Sheet(w, g);
  for (let x = -6, i = 0; x < w + 8; i++, x += 17 + luck(i, 3) * 16) trunk(back, x, 3 + luck(i, 4) * 3, g, ['#3d7862', '#4a876c', '#5c997a'], i + 3);
  const mid = new Sheet(w, g);
  mound(mid, g, 7, 10, 40, 34, ['#5f9c6d', '#3f7a5c', '#316650']);
  for (let i = 0; i < Math.round(w / 88) + 1; i++) trunk(mid, Math.round((i + 0.15 + luck(i, 6) * 0.5) * 88), 6 + luck(i, 7) * 3, g - 5, ['#1f4c40', '#28594a', '#3f7a5c'], i + 23);
  // Caveira de uma fera antiga, meio engolida pelo musgo, e as costelas dela.
  const bone = ['#6f8f72', '#a5bd92', '#d3dfb8'] as const;
  const bx = Math.round(w * 0.42);
  const by = g - 15;
  for (let i = 0; i < 6; i++) {
    const [x, tall] = [bx + 34 + i * 12, 34 - Math.abs(i - 1.5) * 5];
    for (let a = 0; a < 1; a += 0.02) {
      const [px, py] = [x + Math.sin(a * 2.6) * 11, by + 10 - Math.sin(a * 1.5) * tall];
      mid.set(px, py, bone[2]);
      mid.set(px + 1, py, bone[1]);
      mid.set(px + 2, py, bone[0]);
    }
  }
  mid.limb(bx + 22, by - 14, bx + 106, by - 8, 3, 1, [bone[0], bone[1], bone[2]]);
  mid.disc(bx, by, 17, (dx, dy) => (dy > 8 ? null : (dx + 6) ** 2 / 20 + (dy + 1) ** 2 / 24 < 1 ? '#16382f' : dx + dy > 10 ? bone[0] : dx + dy > -8 ? bone[1] : bone[2]));
  for (let u = -34; u < -10; u++) {
    const top = by - 5 + Math.round((-10 - u) * 0.2);
    for (let y = top; y < by + 7; y++) mid.set(bx + u, y, y < top + 2 ? bone[2] : y > by + 4 ? bone[0] : bone[1]);
    if (mod(u, 5) < 3) for (let k = 0; k < 4; k++) mid.set(bx + u + (k > 2 ? 1 : 0), by + 7 + k, bone[2]);
  }
  for (const side of [0, 1]) for (let a = 0; a < 1; a += 0.02) for (let o = 0; o < 3 * (1 - a) + 1; o++) mid.set(bx + 4 + side * 9 + Math.sin(a * 2) * 22, by - 14 - a * 24 + o, o ? bone[1] : bone[2]);
  const near = new Sheet(w, g);
  trunk(near, -6, 15, g, ['#0b211d', '#113029', '#22503f'], 61);
  trunk(near, w + 6, 14, g, ['#0b211d', '#113029', '#22503f'], 64);
  // Copa que fecha o alto da tela.
  near.across((x) => near.column(x, 0, 5 + hills(x / 21, 66) * 13 + Math.abs(x / w - 0.5) * 16, (y) => (hash(x >> 1, y >> 1) > 0.82 ? '#22503f' : '#113029')));
  const caps = several(7, (i) => [Math.round(luck(i, 71) * w), 4 + Math.floor(luck(i, 72) * 5)] as const);
  const chains = several(Math.max(3, Math.round(w / 70)), (i, all) => [Math.round(((i + 0.3 + luck(i, 74) * 0.4) / all) * w), Math.round(20 + luck(i, 73) * 24 + Math.max(0, g - 130) * 0.5), i % 2] as const);
  return {
    wind: 4, air: '#6a9f80', veil: '#0b211d', shed: ['#5f9c6d', '#2f6b50', '#9fc07a'],
    layers: [
      layer(sky),
      layer(back),
      {
        live: (put, a) => {
          // Feixes de luz que respiram.
          for (let i = 0; i < 4; i++) {
            const x0 = Math.round(w * (0.12 + i * 0.25) + Math.sin(a.time * 0.2 + i * 2) * 8);
            const strong = 0.5 + Math.sin(a.time * 0.5 + i * 1.7) * 0.35;
            for (let y = 6; y < g - 8; y++) {
              const x = x0 - Math.floor(y * 0.45);
              const half = 7 + y * 0.05;
              for (let u = 0; u < half; u++) if (strong * (1 - y / g) * 0.75 > dither(x + u, y)) put(x + u, y, '#b5dba6');
            }
          }
        },
      },
      { roll: { canvas: roll(34, ['#6fa585', '#8fbd94', '#aed0a4'], 7, 0.16, 43), y: g - 34, speed: 1.1 } },
      layer(mid),
      { live: (put, a) => peepers(put, a, [[bx - 7, by - 2]], '#c8ff7a', 51) },
      {
        live: (put, a) => {
          // Correntes e cipós com ganchos, que balançam mais quando o chão treme.
          for (const [x, long, hook] of chains) {
            const swing = Math.sin(a.time * 1.2 + x) * (0.05 + a.startle * 0.25);
            for (let k = 0; k < long; k++) {
              const [px, py] = [Math.round(x + Math.sin(swing) * k + Math.sin(k / 9 + a.time) * 0.4), 9 + k];
              if (hook) put(px + (k % 4 < 2 ? 0 : 1), py, k % 4 < 2 ? '#8fa79a' : '#4d6b60');
              else {
                put(px, py, '#1d4a3a');
                if (k % 5 === 0) put(px + (k % 10 ? 1 : -2), py, '#4f9163', 2);
              }
            }
            const tip = Math.round(x + Math.sin(swing) * long);
            if (hook) for (const [u, v] of [[0, 0], [0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [4, 3], [4, 2]] as const) put(tip + u, 9 + long + v, '#c3d3c4');
          }
          for (const [x, tall] of caps) {
            const glow = 0.5 + Math.sin(a.time * 1.7 + x) * 0.5;
            put(x, g - tall, '#b9cfa8', 2, tall);
            put(x - 2, g - tall - 2, mix('#3fae7a', '#c9ff9a', glow), 6, 2);
            put(x - 1, g - tall - 3, mix('#58c98c', '#f0ffc4', glow), 4);
          }
        },
      },
      { roll: { canvas: roll(15, ['#5a9474', '#76aa85'], 9, 0.08, 47), y: g - 15, speed: -1.6 } },
      layer(near),
      {
        live: (put, a) => {
          for (let i = 0; i < 18; i++) {
            const [sx, sy] = [luck(i, 81), luck(i, 82)];
            const x = mod(sx * w + Math.sin(a.time * (0.4 + sy) + i) * 18, w);
            const y = g - 8 - sy * 72 + Math.sin(a.time * (0.9 + sx) + i * 2) * 7;
            const on = Math.sin(a.time * (1.6 + sx) + i * 1.9);
            if (on < -0.2) continue;
            put(Math.round(x), Math.round(y), on > 0.4 ? '#f4ffb0' : '#a8e070');
            if (on > 0.75) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) put(Math.round(x) + u, Math.round(y) + v, '#9ad468');
          }
          flakes(put, a, 9, 13, 83, ['#5f9c6d', '#8fb56a']);
        },
      },
      layer(floor(air, 23, ['#7fb56f', '#3f7a4f', '#28594a'], ['#1c4238', '#143129'], '#0c211d')),
    ],
  };
}

/** Santuário ao luar: portais, lanternas de fogo roxo, pétalas e luzes que sobem. */
function shrine(air: Air): Scene {
  const { width: w, ground: g } = air;
  const sky = new Sheet(w, g);
  sky.gradient(0, g, ['#130a30', '#25154f', '#432a7c', '#6b48a8', '#9a74c8', '#cda6de'], 1);
  const [mx, my, mr] = [Math.round(w * (g > 160 ? 0.46 : 0.69)), Math.round(g > 160 ? g * 0.5 : 48), 37];
  sky.disc(mx, my, mr + 15, (dx, dy, far) => (1 - far) * 2.6 > dither(mx + dx, my + dy) ? '#8a66c0' : null);
  sky.disc(mx, my, mr, (dx, dy, far) => {
    const spot = [[-12, -8, 8], [10, 4, 10], [-6, 15, 6], [16, -16, 5], [-20, 8, 4]].some(([a, b, r]) => Math.hypot(dx - a!, dy - b!) < r!);
    return far > 0.96 ? '#ffffff' : spot ? '#cfb9ec' : dx + dy > 22 ? '#dccbf4' : '#f3e9ff';
  });
  const back = new Sheet(w, g);
  range(back, g, 12, 34, 74, 44, '#6f4dab', '#5d3f98', null, '#8a63bd');
  // Pagode ao longe.
  const px = Math.round(w * (g > 160 ? 0.83 : 0.3));
  for (let f = 0; f < 4; f++) {
    const [y, half] = [g - 26 - f * 13, 15 - f * 3];
    for (let v = 0; v < 9; v++) for (let u = -half + 4; u <= half - 4; u++) back.set(px + u, y - v, mod(u, 4) === 0 ? '#38206a' : '#4a2d80');
    for (let v = 0; v < 4; v++) for (let u = -half - 3 + v * 2; u <= half + 3 - v * 2; u++) back.set(px + u, y - 9 - v, '#2f1a5c');
    for (const side of [-1, 1]) back.set(px + side * (half + 4), y - 10, '#2f1a5c');
  }
  for (let k = 0; k < 9; k++) back.set(px, g - 78 - k, '#2f1a5c');
  const mid = new Sheet(w, g);
  mound(mid, g, 7, 9, 48, 54, ['#b48ad4', '#7f5ab2', '#6c499f']);
  const gate = (s: Sheet, x: number, base: number, half: number, tall: number, thick: number, colors: readonly [string, string, string]) => {
    for (const side of [-1, 1]) s.limb(x + side * (half + 2), base, x + side * half, base - tall, thick, thick * 0.85, colors);
    for (let u = -half - 9; u <= half + 9; u++) {
      const lift = Math.round((Math.abs(u) / (half + 9)) ** 3 * 5);
      for (let v = 0; v < thick + 2; v++) s.set(x + u, base - tall - lift - v, v > thick ? '#2a1450' : v > thick - 2 ? colors[2] : colors[1]);
    }
    for (let u = -half - 3; u <= half + 3; u++) for (let v = 0; v < Math.max(2, thick - 1); v++) s.set(x + u, base - tall + 11 - v, v ? colors[1] : colors[0]);
    for (let v = 0; v < 8; v++) for (let u = -2; u <= 2; u++) s.set(x + u, base - tall + 8 - v, colors[0]);
  };
  // Portais em fila, cada vez mais longe, até a lua.
  gate(mid, mx, g - 17, 15, 34, 2, ['#5c2f74', '#7a3f86', '#9a58a0']);
  gate(mid, mx, g - 13, 25, 50, 3, ['#61265f', '#8b3570', '#b5517f']);
  gate(mid, mx, g - 8, 41, 72, 5, ['#631d4b', '#9b2f61', '#cf5078']);
  const lamps = several(Math.max(2, Math.round(w / 95)) * 2, (i, all) => Math.round(((i + 0.5) / all) * w));
  const near = new Sheet(w, g);
  for (const x of lamps) {
    for (let v = 0; v < 3; v++) for (let u = -6 + v; u <= 6 - v; u++) near.set(x + u, g - 1 - v, '#4a3275');
    near.limb(x, g - 3, x, g - 15, 5, 4, ['#3a2560', '#543b82', '#7a5cab']);
    for (let u = -5; u <= 5; u++) for (const v of [15, 16, 24]) near.set(x + u, g - v, '#543b82');
    for (let v = 17; v < 24; v++) for (const u of [-4, 4]) near.set(x + u, g - v, '#3a2560');
    for (let v = 0; v < 5; v++) for (let u = -8 + v * 2; u <= 8 - v * 2; u++) near.set(x + u, g - 25 - v, u < 0 ? '#7a5cab' : '#4a3275');
  }
  // Galho florido, que entra pelo alto.
  const tree = new Sheet(w, g);
  const twigs: [number, number][] = [];
  const twig = (x: number, y: number, a: number, long: number, thick: number, n: number) => {
    const [x1, y1] = [x + Math.cos(a) * long, y + Math.sin(a) * long];
    tree.limb(x, y, x1, y1, thick, thick * 0.6, ['#1d0f3c', '#2a1750', '#43286f']);
    twigs.push([x1, y1]);
    if (thick > 1) for (const s of [-1, 1]) twig(x1, y1, a + s * (0.3 + luck(n, 5) * 0.4), long * 0.7, thick * 0.6, n * 2 + (s > 0 ? 1 : 0));
  };
  twig(w + 14, Math.max(4, g - 116), 2.75, 34, 6, 1);
  twig(-14, Math.max(2, g - 124), 0.35, 26, 5, 3);
  for (const [x, y] of twigs) for (let i = 0; i < 26; i++) {
    const [a, r] = [luck(i, Math.round(x) & 63) * 7, luck(i, (Math.round(y) & 63) + 9) * 9];
    tree.set(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, ['#f0a8d8', '#d47ac0', '#ffd6ee', '#a557a8'][i % 4]!);
  }
  return {
    wind: 9, air: '#9474c4', veil: '#130a30', shed: ['#f0a8d8', '#ffd6ee', '#c06ab4'],
    layers: [
      layer(sky),
      { live: (put, a) => stars(put, a, 40, 91, ['#e6d6ff', '#b99aec'], 0.6) },
      { roll: { canvas: roll(20, ['#5a3a94', '#7a58b4', '#a583d0'], 6, 0.08, 53, true), y: my + 4, speed: 0.6 } },
      layer(back),
      {
        live: (put, a) => {
          // Lanternas de papel que sobem para a lua.
          for (let i = 0; i < 9; i++) {
            const t = mod(a.time * (0.018 + luck(i, 13) * 0.014) + luck(i, 14), 1);
            const x = Math.round(luck(i, 15) * w + Math.sin(a.time * 0.5 + i) * 6);
            const y = Math.round(g - 20 - t * (g - 10));
            const lit = Math.sin(a.time * 6 + i * 2) > -0.3;
            put(x - 1, y - 2, '#c86a8a', 4, 5);
            put(x, y - 1, lit ? '#ffe9b0' : '#ffc98a', 2, 3);
          }
        },
      },
      { roll: { canvas: roll(26, ['#8a63bd', '#a982d0', '#c5a2e0'], 7, 0.15, 57), y: g - 27, speed: 1 } },
      layer(mid),
      {
        live: (put, a) => {
          // Fitas de papel do portal grande, ao vento.
          for (let i = -2; i <= 2; i++) {
            if (!i) continue;
            for (let k = 0; k < 9; k++) put(mx + i * 14 + (k % 4 > 1 ? 1 : 0) + Math.round(Math.sin(a.time * 2.4 + i + k * 0.4) * (k / 9) * (1.4 + a.startle * 4)), g - 68 + k, '#f6efff', 2);
          }
        },
      },
      { roll: { canvas: roll(13, ['#7f5ab2', '#9a74c8'], 9, 0.08, 59), y: g - 13, speed: -1.8 } },
      layer(near),
      {
        live: (put, a) => {
          lamps.forEach((x, i) => {
            const lick = Math.sin(a.time * 13 + i * 3) + Math.sin(a.time * 7.7 + i);
            put(x - 2, g - 20, '#9a45f0', 5, 3);
            put(x - 1, g - 21 - (lick > 0 ? 1 : 0), '#d79bff', 3, 3);
            put(x + (lick > 0.6 ? 1 : 0), g - 22, '#ffffff', 1, 3);
            for (let k = 0; k < 14; k++) {
              const [u, v] = [Math.round(Math.cos(k * 1.7) * (8 + (k % 3) * 2)), Math.round(Math.sin(k * 1.7) * (7 + (k % 3)))];
              if (Math.sin(a.time * 3 + k + i) > 0) put(x + u, g - 21 + v, '#b685ea');
            }
          });
        },
      },
      layer(tree),
      {
        live: (put, a) => {
          for (let i = 0; i < 22; i++) {
            const pace = 0.6 + luck(i, 61) * 0.7;
            const x = mod(luck(i, 62) * w - a.blow * pace - Math.sin(a.time + i) * 9, w + 8) - 4;
            const y = mod(luck(i, 63) * g + a.time * 12 * pace, g);
            const turn = Math.floor(a.time * 5 * pace + i) % 3;
            put(Math.round(x), Math.round(y), i % 3 ? '#f0a8d8' : '#ffd6ee', turn === 1 ? 1 : 2, turn === 0 ? 1 : turn === 1 ? 2 : 1);
          }
        },
      },
      layer(floor(air, 33, ['#d9b4ea', '#8a63bd', '#5d3f98'], ['#3d2670', '#2b1954'], '#170d35')),
    ],
  };
}

/** Gruta aberta para a aurora: paredes de gelo, estalactites que pingam e poeira de diamante. */
function glacier(air: Air): Scene {
  const { width: w, ground: g } = air;
  const sky = new Sheet(w, g);
  sky.gradient(0, g, ['#06142f', '#0b2950', '#154a7a', '#2a78a5', '#5aabc8', '#a6dce2'], 1.1);
  const back = new Sheet(w, g);
  range(back, g, 18, 38, 58, 61, '#68afca', '#4b97ba', ['#b4e0ea', '#8ccadb'], '#72b9d0');
  const crystal = (s: Sheet, x: number, base: number, tall: number, half: number, lean: number, colors: readonly [string, string, string, string]) => {
    for (let v = 0; v <= tall; v++) {
      const t = v / tall;
      const r = t > 0.78 ? half * (1 - (t - 0.78) / 0.22) : half * (0.82 + t * 0.23);
      const cx = x + lean * t * tall;
      for (let u = -r; u <= r; u++) {
        const c = u < -r * 0.5 ? colors[2] : u < r * 0.12 ? colors[1] : colors[0];
        s.set(cx + u, base - v, Math.abs(u - r * 0.12) < 0.5 || (t > 0.78 && u < r * 0.12) ? colors[3] : c);
      }
    }
  };
  const mid = new Sheet(w, g);
  mound(mid, g, 8, 11, 46, 64, ['#a6dce6', '#64abc6', '#549cba']);
  const glints: [number, number][] = [];
  const count = Math.round(w / 34);
  for (let i = 0; i < count; i++) {
    const x = ((i + luck(i, 64)) / count) * w;
    const edge = Math.abs(x / w - 0.5) * 2;
    const tall = 14 + luck(i, 65) * 14 + edge ** 2 * 52;
    const lean = (luck(i, 66) - 0.5) * 0.5;
    crystal(mid, x, g - 6, tall, 4 + luck(i, 67) * 4, lean, ['#3f8fb5', '#559fc0', '#74b9d2', '#93cfe0']);
    crystal(mid, x + 9, g - 5, tall * 0.55, 3.5, lean + 0.25, ['#3f8fb5', '#559fc0', '#74b9d2', '#93cfe0']);
    glints.push([x + lean * tall * 0.8, g - 6 - tall * 0.8], [x - 2 + lean * tall * 0.4, g - 6 - tall * 0.4]);
  }
  // Moldura da gruta: teto e paredes escuros.
  const near = new Sheet(w, g);
  const drops: [number, number][] = [];
  near.across((x) => {
    const side = Math.abs(x / w - 0.5) * 2;
    const roof = 5 + hills(x / 18, 71) * 11 + side ** 3 * 20;
    near.column(x, 0, roof, (y) => (hills((x + y * 2) / 9, 72) > 0.55 ? '#174a72' : '#0f3459'));
  });
  for (let i = 0; i < w / 13; i++) {
    const x = Math.round(luck(i, 73) * w);
    const long = 10 + luck(i, 74) * 19 + (Math.abs(x / w - 0.5) * 2) ** 2 * 18;
    for (let k = -8; k < long; k++) {
      const r = (1 - Math.max(0, k) / long) * (2 + luck(i, 75) * 2.4);
      for (let u = -r; u <= r; u++) near.set(x + u, 8 + k, u < -r * 0.3 ? '#a6e0ec' : u > r * 0.4 ? '#1f6690' : '#4b9cc0');
    }
    if (i % 3 === 0) drops.push([x, 8 + long]);
  }
  for (const side of [0, 1]) for (let y = 0; y < g; y++) {
    const thick = 4 + hills(y / 17, 77 + side) * 12 + Math.max(0, y - g + 26) * 0.4;
    for (let k = -SLACK; k < thick; k++) near.set(side ? w - 1 - k : k, y, k > thick - 2 ? '#8ad0e2' : hills((k + y * 1.4) / 8, 79) > 0.5 ? '#1c5a86' : '#123f69');
  }
  return {
    wind: 3, air: '#6cb2cc', veil: '#06142f', shed: ['#d6f6fa', '#8ad0e2', '#ffffff'],
    layers: [
      layer(sky),
      { live: (put, a) => stars(put, a, 44, 101, ['#dff6ff', '#9fd4f0'], 0.55) },
      {
        live: (put, a) => {
          // Aurora: cortinas que ondulam, verdes embaixo e rosadas no alto.
          for (let c = 0; c < (g > 160 ? 3 : 2); c++) for (let x = -2; x < w + 2; x += 2) {
            const fold = Math.sin(x * 0.021 + a.time * 0.28 + c * 2) * 11 + Math.sin(x * 0.05 - a.time * 0.4 + c) * 5;
            const foot = g - 66 - c * 17 - Math.max(0, g - 130) * 0.3 + fold;
            const ray = 0.45 + 0.55 * wave(x / 7 + a.time * (0.5 + c * 0.2), 111 + c);
            const tall = (20 + ray * 26) * (0.7 + 0.3 * Math.sin(a.time * 0.5 + c + x * 0.01));
            for (let k = 0; k < tall; k += 2) {
              const t = k / tall;
              if ((1 - t) * ray * 1.05 < dither(x >> 1, Math.round(foot - k) >> 1)) continue;
              put(x, Math.round(foot - k), t < 0.08 ? '#6fdcae' : t < 0.5 ? '#3fb596' : t < 0.78 ? '#2f8aa4' : '#5f5fb4', 2, 2);
            }
          }
        },
      },
      layer(back),
      { roll: { canvas: roll(24, ['#7cc0d6', '#a0d8e4', '#c4ecf0'], 7, 0.12, 63), y: g - 25, speed: 0.9 } },
      layer(mid),
      {
        live: (put, a) => glints.forEach(([x, y], i) => {
          const t = mod(a.time * 0.35 + luck(i, 121), 1) * 9;
          if (t > 1) return;
          const r = t < 0.3 || t > 0.7 ? 1 : 2;
          for (let k = -r; k <= r; k++) {
            put(Math.round(x) + k, Math.round(y), '#ffffff');
            put(Math.round(x), Math.round(y) + k, '#ffffff');
          }
        }),
      },
      layer(near),
      {
        live: (put, a) => {
          // Gotas que incham, caem e respingam no chão.
          drops.forEach(([x, y], i) => {
            const t = mod(a.time * (0.22 + luck(i, 123) * 0.16) + luck(i, 122), 1);
            if (t < 0.7) {
              if (t > 0.35) put(x, Math.round(y), '#dff8ff', 1, t > 0.55 ? 2 : 1);
              return;
            }
            const fall = Math.round(y + ((t - 0.7) / 0.2) ** 2 * (g - y));
            if (t < 0.9 && fall < g) put(x, fall, '#dff8ff', 1, 3);
            else if (t > 0.9) for (const s of [-1, 1]) put(x + Math.round(s * (t - 0.9) * 50), g - 1 - Math.round(Math.sin((t - 0.9) * 31) * 4), '#dff8ff');
          });
          for (let i = 0; i < 40; i++) {
            const pace = 0.4 + luck(i, 124);
            const x = mod(luck(i, 125) * w + a.blow * pace + Math.sin(a.time * 0.7 + i) * 6, w);
            const y = mod(luck(i, 126) * g + a.time * 6 * pace, g);
            if (Math.sin(a.time * 3.2 + i * 2.3) > 0.1) put(Math.round(x), Math.round(y), i % 4 ? '#c4f0f6' : '#ffffff');
          }
        },
      },
      layer(floor(air, 43, ['#f2feff', '#a6e0ec', '#5aabc8'], ['#2a78a5', '#185079', '#0f3459'], '#0a2142')),
    ],
  };
}

/** Cemitério de gigantes na nevasca: ossadas, estandartes ao vento e uma manada ao longe. */
function tundra(air: Air): Scene {
  const { width: w, ground: g } = air;
  const sky = new Sheet(w, g);
  sky.gradient(0, g, ['#3b2e4a', '#5b4460', '#86606c', '#b58374', '#d8ab86', '#eed3aa'], 0.95);
  const sx = Math.round(w * 0.3);
  const sy = Math.round(g > 160 ? g * 0.52 : 40);
  sky.disc(sx, sy, 24, (dx, dy, far) => (1 - far) * 2.2 > dither(sx + dx, sy + dy) ? '#eab98c' : null);
  sky.disc(sx, sy, 11, (_dx, _dy, far) => (far > 0.85 ? '#ffe3b4' : '#fff4d6'));
  const back = new Sheet(w, g);
  // Mesetas em degraus.
  back.across((x) => {
    const n = hills(x / 60, 82);
    const y0 = g - 24 - Math.round(n * 5) * 9 - hills(x / 7, 83) * 3;
    const lit = hills((x - 4) / 60, 82) < n;
    back.column(x, y0, g, (y) => (y - y0 < 2 ? '#f2dcc0' : mod(y + Math.round(wave(x / 9, 84) * 3), 9) < 2 ? '#a87870' : lit ? '#bb8a7c' : '#a37470'));
  });
  const herd = new Sheet(w, g);
  mound(herd, g, 17, 10, 80, 87, ['#e8cfb4', '#b48f88', '#a37f80']);
  const mid = new Sheet(w, g);
  mound(mid, g, 7, 9, 44, 89, ['#f0e0cc', '#a08088', '#8d6f7c']);
  const bone = ['#7a5f6c', '#cdb59c', '#f4e6cc'] as const;
  // Costelas de um gigante.
  const rx = Math.round(w * 0.66);
  for (let i = 0; i < 7; i++) {
    const tall = 56 - Math.abs(i - 2.6) * 7;
    const x = rx - 44 + i * 14;
    for (let a = 0; a < 1; a += 0.012) {
      const [px, py] = [x + Math.sin(a * 2.7) * 16 - 4, g - 4 - Math.sin(a * 1.55) * tall];
      const thick = 3 * (1 - a * 0.6);
      for (let o = 0; o < thick; o++) mid.set(px + o, py, o < thick * 0.35 ? bone[2] : o < thick * 0.75 ? bone[1] : bone[0]);
    }
  }
  // Duas presas cruzadas, fincadas como portal.
  const tx = Math.round(w * 0.2);
  for (const side of [-1, 1]) for (let a = 0; a < 1; a += 0.008) {
    const [px, py] = [tx + side * (24 - Math.sin(a * 2.3) * 4 - a * a * 32), g - 4 - a * 66];
    const thick = 6 * (1 - a * 0.8);
    for (let o = 0; o < thick; o++) mid.set(px + o - thick / 2, py, o < thick * 0.35 ? bone[2] : o < thick * 0.7 ? bone[1] : bone[0]);
  }
  const poles = several(Math.max(2, Math.round(w / 110)), (i, all) => Math.round(((i + 0.62) / all) * w));
  const near = new Sheet(w, g);
  for (const [i, x] of poles.entries()) {
    near.limb(x, g, x + 2, g - 58 - luck(i, 91) * 14, 2, 2, ['#2c1f30', '#46303f', '#6b4a52']);
    near.disc(x, g, 7, (dx, dy) => (dy > 0 ? null : dx < 0 ? '#cbb8b4' : '#8d7480'));
  }
  return {
    wind: 78, air: '#bd9284', veil: '#3b2e4a', shed: ['#f8ecd8', '#cbb8b4', '#a08088'],
    layers: [
      layer(sky),
      { roll: { canvas: roll(30, ['#8c6670', '#b08478', '#d3a88c'], 5, 0.14, 73, true), y: sy - 22, speed: 5 } },
      layer(back),
      { roll: { canvas: roll(30, ['#c39c8c', '#d9b89e', '#ecd2b0'], 6, 0.12, 77), y: g - 46, speed: 9 } },
      layer(herd),
      {
        live: (put, a) => {
          // Manada de mamutes atravessando o horizonte.
          const span = w + 160;
          for (let i = 0; i < 5; i++) {
            const small = i === 3;
            const x = Math.round(mod(a.time * 3.2 - i * 27, span) - 80);
            const y = Math.round(g - 19 - hills(x / 80, 87) * 9) - (Math.floor(a.time * 2.5 + i) % 2 ? 0 : 1);
            const [l, h] = small ? [8, 5] : [13, 9];
            const c = '#6b4f62';
            put(x, y - h, c, l, h - 2);
            put(x + 2, y - h - 2, c, l - 5, 2);
            put(x + l - 2, y - h - 1, c, small ? 4 : 5, small ? 4 : 6);
            const step = Math.floor(a.time * 2.5 + i) % 2;
            for (const [k, u] of [1, 4, l - 5, l - 2].entries()) put(x + u + ((k + step) % 2 ? 0 : 1), y - 2, c, 2, 3);
            put(x + l + (small ? 1 : 3), y - 4, c, 1, 4);
            put(x + l + 1, y - 3, '#f0e0cc', small ? 2 : 4);
          }
        },
      },
      { live: (put, a) => flakes(put, a, 46, 34, 131, ['#f0dcc4', '#e2c4ae']) },
      layer(mid),
      layer(near),
      {
        live: (put, a) => {
          // Estandartes rasgados.
          for (const [i, x] of poles.entries()) {
            const top = g - 57 - Math.round(luck(i, 91) * 14);
            const force = 1 + a.gust * 0.8;
            for (let u = 0; u < 30; u++) {
              const flow = Math.sin(u * 0.32 - a.time * 9 * force + i) * (u / 30) * 4.5 + u * 0.12;
              const long = 13 - Math.floor(u / 5) - Math.floor(hash(u >> 1, i + 5) * 5 * (u / 30));
              for (let v = 0; v < long; v++) {
                const fold = Math.cos(u * 0.32 - a.time * 9 * force + i);
                put(x + 3 + u, Math.round(top + v + flow), v > long - 3 && u % 4 === 0 ? '#5c2430' : (u - 11) ** 2 + (v - 5) ** 2 < 9 ? '#f0dcc4' : fold > 0.3 ? '#c4504c' : fold > -0.4 ? '#a23a44' : '#7c2c3c');
              }
            }
          }
        },
      },
      {
        live: (put, a) => {
          // Rajadas: riscos de neve e neve rasteira correndo pelo chão.
          const count = Math.round(16 + a.gust * 60);
          for (let i = 0; i < count; i++) {
            const pace = 2.2 + luck(i, 141) * 1.6;
            const x = mod(luck(i, 142) * (w + 40) + a.blow * pace, w + 40) - 20;
            const y = mod(luck(i, 143) * g + a.time * 30 * pace * 0.5, g);
            put(Math.round(x), Math.round(y), i % 3 ? '#f6e8d4' : '#ffffff', 3 + Math.floor(luck(i, 144) * 5 + a.gust * 5));
          }
          for (let i = 0; i < 26; i++) {
            const pace = 1.6 + luck(i, 145);
            const x = mod(luck(i, 146) * (w + 40) + a.blow * pace, w + 40) - 20;
            put(Math.round(x), g - 1 - Math.round(luck(i, 147) * 5 + Math.sin(x / 13) * 1.4), i % 2 ? '#fff4e2' : '#dcc4b8', 4 + (i % 5));
          }
        },
      },
      layer(floor(air, 53, ['#fff8ea', '#dcc8bc', '#a08088'], ['#5e4658', '#453244', '#332536'], '#251a2a')),
    ],
    front: (put, a) => {
      for (let i = 0; i < 7; i++) {
        const x = mod(luck(i, 151) * (w + 40) + a.blow * (3.4 + luck(i, 152)), w + 40) - 20;
        put(Math.round(x), Math.round(mod(luck(i, 153) * g + a.time * 60, g)), '#ffffff', 5);
      }
    },
  };
}

/** Vulcão adormecido, de pedra e neve, que acorda quando a fênix renasce: a lava transborda da cratera e escorre. */
function caldera(air: Air): Scene {
  const { width: w, ground: g } = air;
  const cx = Math.round(w * 0.5);
  const tall = Math.min(92, Math.round(g * 0.66));
  const top = g - tall;
  const slope = (y: number) => 13 + ((y - top) / tall) ** 1.5 * Math.min(w * 0.5, 120) + wave(y / 5, 201) * 4;
  /** Rios de lava: lado da encosta, quanto cada um demora a transbordar (parte da descida) e a grossura. */
  const rivers = [[-0.1, 0, 3], [0.55, 0.18, 2], [-0.62, 0.32, 2]] as const;
  /** Onde corre cada um, na altura `y`. */
  const river = (i: number, y: number) => cx + rivers[i]![0] * slope(y) * (0.35 + 0.65 * ((y - top) / tall)) + Math.sin(y * 0.16 + i * 2) * 3;
  const crack = (s: Sheet, colors: readonly [string, string]) => {
    for (let i = 0; i < Math.round(w / 26); i++) {
      let [x, y] = [luck(i, 211) * w, g + 3];
      for (let k = 0; k < 16 + luck(i, 212) * 16; k++) {
        s.set(x, y, colors[0]);
        s.set(x + 1, y, colors[1]);
        x += (hash(k, i + 40) - 0.5) * 3.2;
        y += 0.9;
      }
    }
  };
  const paint = (hot: boolean) => {
    const sky = new Sheet(w, g);
    sky.gradient(0, g, hot ? ['#1a0a1c', '#34122a', '#5a1d32', '#863038', '#b24a3c'] : ['#0a1430', '#142450', '#24406e', '#3c6288', '#6a90a8'], 1.05);
    // Clarão em volta da cratera.
    sky.disc(cx, top, 54, (dx, dy, far) => ((1 - far) * (hot ? 1.5 : 0.9) > dither(cx + dx, top + dy) ? (hot ? '#c9502e' : '#3f7ab0') : null));
    const back = new Sheet(w, g);
    range(back, g, 14, 30, 44, 203, hot ? '#6a2a38' : '#3f6488', hot ? '#4c1c30' : '#2e4c72', hot ? null : ['#9cc4d8', '#6f9cba']);
    const cone = new Sheet(w, g);
    for (let y = top; y < g; y++) {
      const half = slope(y);
      for (let x = Math.round(cx - half); x <= cx + half; x++) {
        const u = (x - cx) / half;
        const rib = wave(u * 7 + wave(y / 11, 205) * 1.4, 206);
        const lit = u < -0.05 + (rib - 0.5) * 0.9;
        const snow = !hot && y - top < 20 + rib * 22;
        const tone = snow ? (lit ? '#d0ecf8' : '#8ab4d0') : hot ? (lit ? '#5c2632' : '#3c1828') : lit ? '#44607e' : '#2f4664';
        cone.set(x, y, (y - top) / tall > dither(x, y) * 0.8 + 0.6 ? mix(tone, hot ? '#8a3438' : '#5f86a0', 0.35) : tone);
      }
    }
    // Boca da cratera.
    for (let u = -13; u <= 13; u++) for (let v = 0; v < 4 - Math.abs(u) / 5; v++) cone.set(cx + u, top + v, hot ? (v ? '#ffc53a' : '#fff3b0') : v ? '#1c2c46' : '#4c6c8a');
    // Colunas de basalto, mais altas nas beiras.
    const mid = new Sheet(w, g);
    const stone = hot ? ['#24101e', '#3a1a28', '#5c2a32', '#a8482c'] as const : ['#22344e', '#334c6a', '#4c6c8a', '#c8ecfa'] as const;
    for (let x = -SLACK; x < w + SLACK; x += 6) {
      const edge = Math.abs(x - cx) / (w / 2);
      const h = 6 + Math.max(0, edge - 0.42) * 62 + hash(x, 207) * 13;
      for (let u = 0; u < 6; u++) for (let v = 0; v < h; v++) {
        mid.set(x + u, g - 1 - v, v > h - 2 ? stone[3] : u === 5 || (v + (x % 4) * 5) % 13 === 0 ? stone[0] : u < 2 ? stone[2] : stone[1]);
      }
    }
    const ground = hot
      ? floor(air, 71, ['#e8864a', '#8a3a34', '#5c2430'], ['#3a1626', '#2a1020', '#1e0c1a'], '#160914')
      : floor(air, 71, ['#e4f6ff', '#94bcd4', '#5a80a0'], ['#2c4460', '#20344e', '#17273e'], '#0f1b30');
    crack(ground, hot ? ['#ff7a1c', '#c9381c'] : ['#3c5876', '#2c4460']);
    return [sky, back, cone, mid, ground].map((s) => s.canvas());
  };
  const [cold, hot] = [paint(false), paint(true)];
  const both = (i: number): Layer => ({ still: cold[i]!, hot: hot[i]! });
  return {
    wind: 7, air: '#4f7290', veil: '#0a1430', shed: ['#d0ecf8', '#8ab4d0', '#ffb060'],
    layers: [
      both(0),
      { live: (put, a) => stars(put, a, 60, 213, ['#ffffff', '#a0e4ff'], 0.55) },
      both(1),
      {
        live: (put, a) => {
          // Fumaça da cratera: vapor frio, depois rolos escuros com a barriga em brasa.
          for (let i = 0; i < 26; i++) {
            const t = mod(a.time * (0.09 + a.heat * 0.08) + i / 26, 1);
            const r = Math.round(2 + t * 8);
            const x = Math.round(cx + Math.sin(i * 2.3 + a.time * 0.4) * (3 + t * 12) + t * 26);
            const y = Math.round(top - 2 - t * (top + 10));
            const tone = a.heat > 0.5 ? (t < 0.12 ? '#c9502e' : t < 0.3 ? '#7a2c34' : i % 2 ? '#4a1c30' : '#3a1428') : i % 3 ? '#3a5e86' : '#4c769c';
            for (let v = -r; v <= r; v++) {
              const half = Math.round(Math.sqrt(r * r - v * v));
              if (hash(i, v + 9) > t * 0.9) put(x - half, y + v, tone, half * 2 + 1);
            }
          }
        },
      },
      both(2),
      {
        live: (put, a) => {
          // A lava transborda da cratera e desce devagar, com a ponta grossa e acesa na frente.
          rivers.forEach(([, late, thick], i) => {
            const run = Math.min(1, Math.max(0, (a.flow - late) / (1 - late)));
            const tip = Math.round(top + tall * run);
            for (let y = top + 2; y < tip; y++) {
              const x = Math.round(river(i, y));
              const front = run < 1 && tip - y < 6;
              const wide = Math.round(thick * (0.7 + ((y - top) / tall) * 1.1) + (front && tip - y > 1 ? 1 : 0));
              put(x - wide, y, '#b02a1c', wide * 2 + 1);
              // Ondas de brilho e crostas escuras descem com ela.
              const band = wave((y - a.time * 24) / 6 + i * 9, 208);
              put(x - wide + 1, y, front || band > 0.62 ? '#ffc53a' : band < 0.24 ? '#d8481c' : '#ff7a1c', wide * 2 - 1);
              if (front || band > 0.5) put(x - (wide >> 1), y, front || band > 0.74 ? '#fff3b0' : '#ffc53a', Math.max(1, wide));
            }
          });
          if (a.heat < 0.4) return;
          // Erupção: jatos que sobem da boca e caem em arco.
          for (let i = 0; i < 64; i++) {
            const t = mod(a.time * (0.55 + luck(i, 215) * 0.4) + luck(i, 216), 1);
            const push = 0.5 + 0.5 * Math.abs(Math.sin(a.time * 1.3)) + a.startle * 0.5;
            const x = cx + (luck(i, 217) - 0.5) * 74 * t;
            const y = top - Math.sin(t * Math.PI * 0.8) * (18 + luck(i, 218) * 34) * push * a.heat + t * t * 20;
            put(Math.round(x), Math.round(y), t < 0.25 ? '#fff3b0' : t < 0.55 ? '#ffc53a' : t < 0.8 ? '#ff7a1c' : '#b02a1c', i % 3 ? 1 : 2, i % 3 ? 1 : 2);
          }
        },
      },
      { roll: { canvas: roll(24, ['#4f7696', '#7ba4bc', '#a8cede'], 6, 0.02, 217), y: g - 25, speed: 1.6, cold: true } },
      both(3),
      {
        live: (put, a) => {
          // Neve fina que vira brasa subindo.
          flakes(put, a, Math.round(34 * (1 - a.heat)), 16, 219, ['#ffffff', '#bfe4f4']);
          for (let i = 0; i < 52 * a.heat; i++) {
            const t = mod(a.time * (0.12 + luck(i, 221) * 0.16) + luck(i, 222), 1);
            const x = mod(luck(i, 223) * w + Math.sin(a.time * 1.4 + i) * 8 + a.blow * 0.6, w);
            put(Math.round(x), Math.round(g - 1 - t * g * 0.95), t < 0.4 ? '#ffc53a' : t < 0.75 ? '#ff7a1c' : '#b02a1c', i % 6 ? 1 : 2);
          }
          // Labaredas baixas nas frestas do chão.
          for (let i = 0; i < Math.round(w / 26) && a.heat > 0.6; i++) {
            const x = Math.round(luck(i, 211) * w);
            const h = 2 + Math.round(Math.abs(Math.sin(a.time * 7 + i * 2)) * 4 * a.heat);
            for (let v = 0; v < h; v++) put(x - (v < h / 2 ? 1 : 0), g - 1 - v, v < h * 0.4 ? '#ffc53a' : '#ff7a1c', v < h / 2 ? 3 : 1);
          }
        },
      },
      both(4),
    ],
  };
}

/** Ruínas do tempo: o grande relógio enterrado, pedras suspensas, um pêndulo e areia que sobe. */
function clockwork(air: Air): Scene {
  const { width: w, ground: g } = air;
  const sky = new Sheet(w, g);
  sky.gradient(0, g, ['#080824', '#101241', '#202468', '#3d3e92', '#6a62b4', '#a696d2'], 1.1);
  // Faixa de estrelas atravessando o céu.
  sky.across((x) => sky.column(x, 0, g * 0.8, (y) => {
    const band = 1 - Math.abs(y - (g * 0.5 - (x - w / 2) * 0.2)) / 26;
    const cloud = band + hills(x / 15 + y / 21, 101) * 1.1 - 1.15;
    return cloud > dither(x, y) ? (cloud > 0.45 + dither(x + 2, y) * 0.4 ? '#7a5cc0' : '#463a96') : null;
  }));
  const back = new Sheet(w, g);
  const [cx, cy, cr] = [Math.round(w * 0.5), g - 42, Math.min(56, Math.round(w * 0.36))];
  // O mostrador fica atrás das colinas; os ponteiros são vivos.
  back.disc(cx, cy, cr, (dx, dy, far) => {
    if (far > 0.94) return dx + dy < 0 ? '#ffd98a' : '#b07c3a';
    if (far > 0.88) return '#6d4a34';
    if (far > 0.84) return dx + dy > 0 ? '#e8b75a' : '#94682f';
    const a = mod(Math.atan2(dy, dx) / (Math.PI / 6) + 0.5, 1) - 0.5;
    if (far > 0.66 && far < 0.79 && Math.abs(a) < 0.13) return '#f0c56a';
    if (far > 0.55 && far < 0.57) return '#7d6ac0';
    return hash(dx >> 2, dy >> 2) > 0.8 ? '#514aa2' : '#4a4398';
  });
  // Rachaduras.
  for (const [a, seed] of [[0.4, 1], [2.3, 2], [-1.9, 3]] as const) {
    let [x, y, d] = [cx + Math.cos(a) * cr, cy + Math.sin(a) * cr, a + Math.PI];
    for (let i = 0; i < 34; i++) {
      back.set(x, y, '#221d58');
      d += (hash(i, seed + 80) - 0.5) * 1.1;
      x += Math.cos(d);
      y += Math.sin(d);
    }
  }
  const mid = new Sheet(w, g);
  mound(mid, g, 9, 13, 50, 104, ['#b9a8e4', '#6f64b8', '#5c52a6']);
  const stone = ['#4b4590', '#8078c4', '#c3baf0'] as const;
  const column = (s: Sheet, x: number, base: number, tall: number, half: number, seed: number) => {
    for (let v = 0; v < tall; v++) for (let u = -half; u <= half; u++) {
      if (v > tall - 5 - hash(u >> 1, seed) * 6) continue;
      s.set(x + u, base - v, v < 3 ? stone[1] : mod(u + half, 4) === 3 ? stone[0] : u < -half * 0.3 ? stone[2] : u > half * 0.4 ? stone[0] : stone[1]);
    }
    for (let u = -half - 2; u <= half + 2; u++) for (let v = 0; v < 3; v++) s.set(x + u, base - v, v === 2 ? stone[2] : stone[0]);
  };
  for (const [i, at] of [0.07, 0.2, 0.8, 0.93].entries()) column(mid, w * at, g - 8, 34 + ((i * 37) % 41), i % 3 ? 5 : 7, i + 3);
  const isles = several(Math.max(3, Math.round(w / 80)), (i, all) => {
    const half = 9 + Math.round(luck(i, 161) * 8);
    const s = new Sheet(half * 2 + 4, half * 2 + 14);
    for (let u = -half; u <= half; u++) {
      const deep = (1 - (Math.abs(u) / half) ** 1.6) * half * (0.8 + hash(u >> 1, i) * 0.5);
      for (let v = 0; v <= deep; v++) s.set(half + 2 + u, 10 + v, v < 1 ? '#d9d0fa' : v < 3 ? '#8078c4' : u + v * 0.4 > half * 0.2 ? '#3a3580' : '#5c52a6');
    }
    if (i % 2) column(s, half + 2, 10, 12, 2, i);
    return { canvas: s.canvas(), x: Math.round(((i + 0.5) / all) * w + (luck(i, 162) - 0.5) * 24), y: Math.round(g * (0.16 + luck(i, 163) * 0.3)), half };
  });
  const near = new Sheet(w, g);
  column(near, 4, g + 1, 84, 9, 41);
  column(near, w - 5, g + 1, 62, 8, 47);
  const hand = (put: Brush, a: number, long: number, thick: number, color: string) => {
    for (let k = -6; k < long; k += 0.6) for (let o = -thick; o <= thick; o++) {
      const y = Math.round(cy + Math.sin(a) * k + Math.cos(a) * o);
      if (y < g) put(Math.round(cx + Math.cos(a) * k - Math.sin(a) * o), y, o === thick ? '#8a5a2c' : color);
    }
  };
  return {
    wind: 2, air: '#6f66b8', veil: '#080824', shed: ['#c3baf0', '#8078c4', '#ffd98a'],
    layers: [
      layer(sky),
      { live: (put, a) => stars(put, a, 96, 171, ['#ffffff', '#b9c0ff', '#ffe9b0'], 0.85) },
      {
        live: (put, a) => {
          // De vez em quando, uma estrela cadente que volta por onde veio.
          const turn = Math.floor(a.time / 7);
          const t = mod(a.time, 7);
          if (t > 1.5) return;
          const k = t < 0.75 ? t / 0.75 : 2 - t / 0.75;
          const [x, y] = [luck(turn, 173) * w * 0.7 + k * 60, 8 + luck(turn, 174) * g * 0.25 + k * 24];
          for (let i = 0; i < 14; i++) put(Math.round(x - i * 1.6), Math.round(y - i * 0.65), i < 3 ? '#ffffff' : i < 8 ? '#b9c0ff' : '#6a62b4');
        },
      },
      layer(back),
      {
        live: (put, a) => {
          // Anda aos trancos, como um relógio cansado; o tremor o faz disparar.
          const tick = Math.floor(a.time) + Math.min(1, mod(a.time, 1) * 7) ** 2;
          // Chamado o passado, os ponteiros correm para trás, azuis; o futuro, para a frente, dourados.
          const { tide, hands: [long, short] } = a;
          hand(put, tick * (Math.PI / 30) * 2 - 1.2 + long, cr * 0.74, 1, tide ? TENSE[tide === 'past' ? 'past' : 'future'].color : '#ffe9b0');
          hand(put, -tick * (Math.PI / 30) * 0.4 - 2.4 + short, cr * 0.46, 1, tide ? TENSE[tide === 'future' ? 'future' : 'past'].color : '#ffd98a');
          for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) if (u * u + v * v < 11) put(cx + u, cy + v, u + v < 0 ? '#fff4d0' : '#e8b75a');
        },
      },
      { roll: { canvas: roll(28, ['#6a62b4', '#887cc8', '#a99ada'], 7, 0.13, 83), y: g - 29, speed: 0.9 } },
      { isles },
      layer(mid),
      {
        live: (put, a) => {
          // Pêndulo comprido, preso acima da tela.
          const swing = Math.sin(a.time * 1.5) * 0.36;
          const [px, long] = [Math.round(w * 0.76), g - 34];
          for (let k = 0; k < long; k += 2) put(Math.round(px + Math.sin(swing) * k), Math.round(Math.cos(swing) * k), '#94682f', 1, 2);
          const [bx, by] = [Math.round(px + Math.sin(swing) * long), Math.round(Math.cos(swing) * long)];
          for (let u = -6; u <= 6; u++) for (let v = -6; v <= 6; v++) {
            const r = Math.hypot(u, v);
            if (r < 6.4) put(bx + u, by + v, r > 5 ? '#8a5a2c' : r > 3.6 ? '#ffd98a' : u + v < 0 ? '#fff4d0' : '#e8b75a');
          }
        },
      },
      layer(near),
      {
        live: (put, a) => {
          // Areia dourada subindo, de volta à ampulheta.
          for (let i = 0; i < 44; i++) {
            const t = mod(a.time * (0.05 + luck(i, 181) * 0.07) + luck(i, 182), 1);
            const x = luck(i, 183) * w + Math.sin(a.time * 0.8 + i) * 5;
            if (Math.sin(a.time * 4 + i) > -0.6) put(Math.round(x), Math.round(g - t * g * 0.9), i % 3 ? '#ffd98a' : '#fff4d0', 1, i % 7 ? 1 : 2);
          }
        },
      },
      layer(floor(air, 63, ['#e6defc', '#9a8ed4', '#5c52a6'], ['#37327c', '#25215c', '#191744'], '#0f0e30')),
    ],
  };
}

/** Uma lança velha de cenário, apagada para não se confundir com as da luta; `part` escolhe que pedaço dela sobrou. */
function relic(s: Sheet, skin: SkinName, x: number, y: number, angle: number, dust: string, part?: (along: number, side: number) => boolean) {
  const [c, d] = [Math.cos(angle), Math.sin(angle)];
  drawSpear((px, py, color) => {
    const [u, v] = [px - x, py - y];
    if (!part || part(u * c + v * d, v * c - u * d)) s.set(px, py, mix(color, dust, 0.38));
  }, x, y, angle, undefined, undefined, skin);
}

const PARTHENON = ['#8f98b8', '#c6cddf', '#f8f9fd'] as const;

/** Arena de um coliseu grego de mármore claro, como um templo: arquibancada cheia, colunata em ruínas e restos de outros combates no piso. */
function arena(air: Air): Scene {
  const { width: w, ground: g, height } = air;
  const mid = w / 2;
  const up = Math.min(1.5, Math.max(1, g / 125));
  const bend = (x: number) => ((x - mid) / mid) ** 2;
  /** Alto da arquibancada e do muro da arena: o fundo do anel fica mais longe, e ele sobe para as pontas da tela. */
  const rim = (x: number) => Math.round(g - 58 * up - 9 * bend(x));
  const foot = (x: number) => Math.round(g - 25 - 4 * bend(x));

  const sky = new Sheet(w, g);
  sky.gradient(0, g, ['#3c68ac', '#5585c0', '#7ba5d2', '#a5c4e0', '#cfdde8'], 0.85);
  const [sunX, sunY] = [Math.round(w * 0.24), Math.round(rim(w * 0.24) - 17 * up)];
  sky.disc(sunX, sunY, 24, (dx, dy, far) => (far < 0.42 ? '#fffbe8' : far < 0.5 ? '#ffefc0' : (1 - far) * 1.3 > dither(dx, dy) ? '#cfe0ec' : null));

  // Um templo no morro, visto pelo vão da colunata.
  const back = new Sheet(w, g);
  const temple = Math.round(w * 0.71);
  const crest = (x: number) => rim(temple) - 7 - 13 * Math.exp(-(((x - temple) / 34) ** 2)) + wave(x / 7, 205) * 3;
  back.across((x) => back.column(x, crest(x), g, (y) => (y - crest(x) < 1.5 ? '#a7b4c8' : wave((x + y) / 5, 206) > 0.55 ? '#7488ac' : '#8196b8')));
  const base = Math.round(crest(temple)) + 1;
  for (let u = -15; u <= 15; u++) {
    for (const v of [0, 1]) back.set(temple + u, base - v, PARTHENON[v ? 2 : 0]);
    if (Math.abs(u) < 13) for (let v = 2; v < 10; v++) back.set(temple + u, base - v, '#75708f');
    if (Math.abs(u) < 14 && mod(u + 14, 4) < 2) for (let v = 2; v < 10; v++) back.set(temple + u, base - v, PARTHENON[mod(u + 14, 4) ? 1 : 2]);
    for (const v of [10, 11]) back.set(temple + u, base - v, PARTHENON[v === 10 ? 0 : 2]);
    for (let v = 12; v < 12 + (15 - Math.abs(u)) / 3; v++) back.set(temple + u, base - v, PARTHENON[1]);
  }

  // Colunata no alto, quebrada na direita.
  const bowl = new Sheet(w, g);
  const tall = Math.round(19 * up);
  const count = Math.max(8, Math.round(w / 19));
  const columns = several(count, (i, all) => {
    const x = Math.round(((i + 0.5) / all) * w);
    const lost = x > w * 0.58 && x < w * 0.84;
    return { x, lost, high: lost ? Math.round(tall * (0.3 + luck(i, 211) * 0.4)) : tall };
  });
  columns.forEach(({ x, lost, high }, i) => {
    const y = rim(x);
    for (let v = 0; v < high; v++) for (let u = -2; u <= 2; u++) {
      if (lost && v > high - 3 - hash(u, i + 9) * 3) continue;
      bowl.set(x + u, y - v, v < 2 ? '#b9bfd0' : u < -1 ? '#ffffff' : u === 0 ? '#b9bfd0' : u > 1 ? '#858ca6' : '#e4e7f0');
    }
    if (!lost) for (let u = -4; u <= 4; u++) for (const v of [0, 1]) bowl.set(x + u, y - high + v, v ? '#9299b0' : '#ffffff');
    const next = columns[i + 1];
    if (lost || next?.lost || !next) return;
    // Trave de uma coluna à outra, com frisos.
    for (let k = x - 4; k <= next.x + 4; k++) {
      const top = rim(k) - tall;
      for (let v = 1; v < 7; v++) bowl.set(k, top - v, v === 6 ? '#ffffff' : v === 5 ? '#e4e7f0' : v === 1 ? '#858ca6' : mod(k, 5) < 2 ? '#a3aabf' : '#d3d8e4');
    }
  });
  // Degraus, com as escadas que descem para a arena.
  const TIERS = Math.round(5 * up);
  const aisle = (x: number, t: number) => {
    const k = (x - mid) / (62 * (0.86 + t * 0.14));
    return Math.abs(k - Math.round(k - 0.5) - 0.5) * 62;
  };
  bowl.across((x) => {
    const [y0, y1] = [rim(x), foot(x)];
    bowl.column(x, y0, y1, (y) => {
      const t = (y - y0) / (y1 - y0);
      const step = mod(t * TIERS, 1) * ((y1 - y0) / TIERS);
      const shade = t * 0.75 + (x / w) * 0.25;
      if (aisle(x, t) < 3) return mod(y, 2) ? '#c4c9d8' : '#8b92aa';
      return step < 1 ? (shade > 0.62 ? '#c2c8d7' : '#e6e9f2') : shade > dither(x, y) * 0.5 + 0.35 ? '#8189a2' : '#9aa1b7';
    });
    // Muro da arena, de blocos.
    bowl.column(x, y1, g, (y) => {
      const v = y - y1;
      if (v < 1) return '#ffffff';
      if (v < 3) return '#c9cedb';
      if (v === 3) return '#6f7691';
      const row = Math.floor((v - 4) / 6);
      if (mod(v - 4, 6) === 5 || mod(Math.round(x) + row * 7, 15) === 0) return '#8990a8';
      return hash(Math.floor((x + row * 7) / 15), row + 220) > 0.7 ? '#a2a9bd' : '#aeb4c6';
    });
  });
  // O portão por onde se entra.
  const gate = Math.round(mid);
  for (let u = -15; u <= 15; u++) for (let v = 0; v < 22; v++) {
    const arch = Math.hypot(u, Math.max(0, v - 8));
    if (arch > 14.5) continue;
    bowl.set(gate + u, g - 1 - v, arch > 11.5 ? (mod(Math.floor(Math.atan2(v - 8, u) * 5), 2) || v < 8 && mod(v, 4) < 1 ? '#9aa1b7' : '#d3d8e4') : mod(u, 4) === 0 || mod(v, 6) === 5 ? (u < 0 ? '#6a7190' : '#4c5272') : '#20243c');
  }

  // Plateia: cada um no seu lugar, com um cachecol da cor da torcida.
  const crowd: { x: number; y: number; i: number; tie: string; flag: boolean }[] = [];
  for (let r = 0; r < TIERS; r++) for (let x = 3 + (r % 2) * 3, i = r * 90; x < w; x += 6, i++) {
    const t = (r + 0.1) / TIERS;
    if (luck(i, 231) < 0.24 || aisle(x, t) < 6) continue;
    crowd.push({ x, y: Math.round(rim(x) + (foot(x) - rim(x)) * ((r + 1) / TIERS)), i, tie: luck(i, 232) < 0.5 ? '#b04a52' : '#4a6aa8', flag: luck(i, 233) > 0.93 });
  }

  const perches = columns.filter((c) => c.lost).map(({ x, high }): [number, number] => [x, rim(x) - high + 3]);
  const scared = { at: -99 };
  const fires = [0.2, 0.8];
  const banners = [0.1, 0.32, 0.68, 0.9].map((at, i) => ({ x: Math.round(w * at), blue: i % 2 === 1 }));

  // Encostado no muro e fincado no piso: o que sobrou de outros combates.
  const near = new Sheet(w, g);
  const DUST = '#a3a9bc';
  const aspis = (s: Sheet, x: number, y: number, r: number, color: string, flat = 1) => {
    for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
      const d = Math.hypot(u, v) / r;
      if (d > 1.04) continue;
      const star = Math.abs(u) + Math.abs(v) < r * 0.5;
      s.set(x + u, y + v * flat, d > 0.8 ? (u + v < 0 ? '#e0b670' : '#8a6238') : star ? '#e2c08a' : u + v < -r * 0.3 ? mix(color, '#ffffff', 0.18) : color);
    }
  };
  const drum = (x: number, high: number, seed: number) => {
    for (let v = 0; v < high; v++) for (let u = -6; u <= 6; u++) {
      if (v > high - 2 - hash(u >> 1, seed) * 6) continue;
      near.set(x + u, g - 1 - v, v < 2 ? '#b9bfd0' : u < -4 ? '#ffffff' : mod(u + 6, 3) === 2 ? '#858ca6' : u > 3 ? '#9ba2b8' : '#d3d8e4');
    }
    for (let u = -8; u <= 8; u++) near.set(x + u, g - 1, u < 0 ? '#e6e9f2' : '#858ca6');
  };
  const amphora = (x: number) => ['..###..', '...#...', '.#.#.#.', '#.###.#', '.#####.', '.#####.', '..###..', '..###..', '...#...', '..###..'].forEach((row, v) => [...row].forEach((c, u) => c === '#' && near.set(x + u - 3, g - 10 + v, v === 4 ? '#3d2a30' : u < 3 ? '#c98058' : '#9a5842')));
  // Quase de pé, com a ponta cravada na pedra.
  relic(near, 'jaw', w * 0.255, g - 9, 1.32, DUST);
  relic(near, 'mammoth', w * 0.87, g - 10, 1.78, DUST);
  // Quebrada: ficou só o cabo, com a ponta lascada para cima.
  relic(near, 'common', w * 0.395, g - 1, 1.25, DUST, (along, side) => along < 0 && along > -14 - side * 1.5);
  // E a ponta dela, caída logo ao lado.
  relic(near, 'common', w * 0.395 + 6, g - 4, 0.12, DUST, (along, side) => along > 4 - mod(side, 2) * 2);
  drum(Math.round(w * 0.045), 17, 241);
  aspis(near, Math.round(w * 0.59), g - 7, 7, '#8f3a42');
  relic(near, 'moon', w * 0.45 - 38, g - 8, 1.95, DUST);
  relic(near, 'wood', w * 0.745, g - 1, 1.95, DUST, (along, side) => along < 0 && along > -13 + side * 1.5);
  relic(near, 'wood', w * 0.69, g - 2, 0.1, DUST, (along, side) => along > 1 + mod(side, 2));
  relic(near, 'rose', w * 0.63, g - 9, 1.45, DUST);
  amphora(Math.round(w * 0.955));
  amphora(Math.round(w * 0.985));
  aspis(near, Math.round(w * 0.155), g - 6, 6, '#3d5a94');

  // Piso de placas de mármore, visto um pouco de cima, e os degraus que descem na frente, cada vez mais escuros.
  const slab = new Sheet(w, height);
  const flat = Math.min(17, Math.round((height - g) * 0.22));
  const riser = 9;
  const steps = [['#e6e9f2', '#565d7b', '#4c5270', '#3a405c'], ['#7d84a2', '#464c69', '#3b415d', '#30354f'], ['#4f5675', '#323752', '#2b3049', '#24283f']] as const;
  slab.across((x) => slab.column(x, g, height, (y) => {
    const v = y - g;
    if (v < 1) return '#ffffff';
    if (v < flat) {
      // As emendas se abrem para quem olha.
      const far = v / flat;
      const row = far < 0.38 ? 0 : 1;
      const across = (x - mid) / (0.8 + far * 0.3) + row * 13 + 400;
      if (v === Math.round(flat * 0.38) || mod(across, 26) < 1) return '#9299b0';
      const vein = Math.abs(wave(x / 13 + v * 0.35, 271) - 0.5) < 0.025;
      const tile = hash(Math.floor(across / 26), row + 272);
      return vein ? '#b1b7c8' : tile > 0.66 ? '#cfd4e0' : tile > 0.3 ? '#dde1ea' : '#c4cad8';
    }
    const n = Math.floor((v - flat) / riser);
    const d = mod(v - flat, riser);
    const tones = steps[n];
    if (!tones) return mix('#23273e', '#181b2e', Math.min(1, (v - flat - riser * 3) / 30 + dither(x, y) * 0.2));
    if (d === 0) return tones[0];
    if (d === riser - 1) return tones[3];
    // Uma grega no primeiro degrau; nos outros, só os blocos.
    if (!n) {
      const key_ = ['#######.', '#.....#.', '#.###.#.', '#.#...#.', '#.#####.', '#.......'][d - 2]?.[mod(x, 8)];
      return key_ === '#' ? '#343a55' : d === 1 ? tones[1] : '#5d6482';
    }
    return mod(x + n * 15, 30) === 0 ? tones[3] : d < 3 ? tones[1] : tones[2];
  }));
  // Rachaduras onde as lanças entraram.
  for (const at of [0.255, 0.395, 0.45 - 38 / w, 0.63, 0.745, 0.87]) for (const side of [-1, 1]) {
    let [x, y] = [Math.round(w * at) + side, g];
    for (let i = 0; i < 6 + luck(Math.round(x), 273) * 5; i++) {
      slab.set(x, y, '#6f7691');
      if (hash(i, x) > 0.45) y++;
      x += side;
    }
    near.set(w * at + side * 4, g - 1, '#e4e7f0');
    near.set(w * at + side * 5, g - 1, '#8990a8');
  }
  const deep = Math.round(flat * 0.6);
  const lying = (skin: SkinName, x: number, y: number, angle: number, gap: number) => {
    // Partida ao meio: cada pedaço para um lado.
    relic(slab, skin, x, g + y, angle, '#a3a9bc', gap ? (along, side) => along < -2 + mod(side, 2) : undefined);
    if (gap) relic(slab, skin, x + gap, g + y + 1, angle + 0.24, '#a3a9bc', (along, side) => along > 1 - mod(side, 2));
  };
  lying('horn', w * 0.4, deep, 0.08, 7);
  lying('plume', w * 0.8, deep + 2, -0.16, 0);
  lying('jaw', w * 0.6, deep, 3.02, -8);
  aspis(slab, Math.round(w * 0.3), g + deep + 1, 7, '#7d343c', 0.5);
  aspis(slab, Math.round(w * 0.955), g + deep, 6, '#365081', 0.5);

  return {
    wind: 6, air: '#a9b1c6', veil: '#1c2036', shed: ['#e8707a', '#ffffff', '#ffd25a', '#8fb0e8'],
    layers: [
      layer(sky),
      { roll: { canvas: roll(24, ['#6a98cb', '#82abd6', '#a0c2e2'], 6, 0.04, 201, true), y: Math.max(4, sunY - 26), speed: 0.5 } },
      layer(back),
      layer(bowl),
      {
        live: (put, a) => {
          // A torcida se levanta em onda de tempos em tempos e pula quando um golpe treme o chão.
          const ola = mod(a.time, 11) / 3;
          for (const { x, y, i, tie, flag } of crowd) {
            const rise = Math.max(0, 1 - Math.abs(ola - x / w - 0.1) * 9);
            const wild = a.startle > 0.12 ? Math.abs(Math.sin(a.time * (8 + luck(i, 234) * 4) + i)) * Math.min(1, a.startle * 2) : 0;
            const own = Math.sin(a.time * (1 + luck(i, 235)) + i * 1.7) > 0.93 ? 0.4 : 0;
            const hop = Math.round(Math.max(rise, wild, own) * 3);
            const top = y - 5 - hop;
            put(x - 1, top, '#4b4056', 3, 5);
            put(x, top + 3, '#e6e8ee', 1, 2);
            put(x - 1, top + 2, tie, 3);
            put(x + (x < mid ? 2 : -2), top + 1, '#d08c46');
            if (hop > 1) {
              put(x - 2, top + 1, '#4b4056', 1, 2);
              put(x + 2, top + 1, '#4b4056', 1, 2);
            }
            if (!flag) continue;
            const sway = Math.sin(a.time * (hop ? 9 : 2.4) + i) > 0 ? 1 : 0;
            put(x + 2, top - 5, '#6d5248', 1, 7);
            put(x + 3, top - 5, tie, 4, 2);
            put(x + 3, top - 3 + sway, tie, 3);
          }
        },
      },
      {
        live: (put, a) => {
          for (const [i, { x, blue }] of banners.entries()) {
            const top = foot(x) + 2;
            const [light, tone, dark, mark] = blue ? ['#6f90cc', '#46649f', '#2f4575', '#d3dbea'] : ['#d0656a', '#a63f49', '#742a38', '#f0cd84'];
            put(x - 7, top - 1, '#5a4038', 15);
            for (let u = -5; u <= 5; u++) {
              const fold = Math.sin(a.time * 1.9 + u * 0.55 + i * 2);
              const long = 15 - Math.abs(u) * 0.6 + Math.round(fold * (0.8 + a.startle));
              put(x + u, top, fold > 0.45 ? light : fold < -0.5 ? dark : tone, 1, Math.round(long));
              put(x + u, top + 1, mark);
            }
            // Coroa de louros.
            for (const [u, v] of [[-2, 0], [-3, 1], [-3, 2], [-2, 3], [-1, 4], [1, 4], [2, 3], [3, 2], [3, 1], [2, 0]] as const) put(x + u, top + 5 + v, mark);
          }
        },
      },
      {
        live: (put, a) => {
          fires.forEach((at, i) => {
            const x = Math.round(w * at);
            const y = foot(x);
            for (let v = 0; v < 6; v++) put(x - 7 + v, y - 6 + v, v ? '#4a4f68' : '#d9a860', 15 - v * 2);
            put(x - 2, y - 1, '#2c3048', 5, 2);
            blaze(put, a, x, y - 7, i + 2);
          });
          birds(put, a, perches, '#4b4a68', scared);
        },
      },
      layer(near),
      {
        live: (put, a) => {
          // Folhas de louro que o vento leva rente ao piso.
          for (let i = 0; i < 12; i++) {
            const pace = 0.7 + luck(i, 251);
            const x = mod(luck(i, 252) * (w + 40) + a.blow * 2.6 * pace, w + 40) - 20;
            const y = g - 2 - luck(i, 253) ** 2 * 22 - Math.abs(Math.sin(a.time * pace * 1.6 + i)) * 5;
            const turn = Math.sin(a.time * 5 * pace + i) > 0;
            put(Math.round(x), Math.round(y), i % 3 ? '#5f8a5c' : '#9a9a4e', turn ? 3 : 2, turn ? 1 : 2);
          }
        },
      },
      layer(slab),
    ],
    front: (put, a) => flakes(put, a, 5, 9, 261, ['#ffe9bd']),
  };
}

const LIGHTS = [['#1d3f68', '#25607a', '#2f9088', '#57d3a0', '#c8ffe0'], ['#1f2f62', '#38407f', '#5a57a4', '#5aa8b0', '#a8f0d0']] as const;

/** Aurora num céu que vai até `low`: duas cortinas de raios que ondulam, cada coluna com a sua altura. */
function aurora(w: number, low: number) {
  const edge = (x: number, k: number, time: number) => low * (k ? 0.36 : 0.56) + Math.sin(x / 47 + time * 0.16 + k * 2.4) * low * 0.1 + Math.sin(x / 19 - time * 0.23 + k) * low * 0.045;
  return (put: Brush, a: Air) => {
    for (const k of [1, 0] as const) for (let x = 0; x < w; x++) {
      const ray = noise(x / 5 + k * 40, a.time * 0.7) * 0.6 + wave(x / 23 + a.time * 0.12, 341 + k) * 0.7;
      const gap = wave(x / 61 - a.time * 0.05, 343 + k);
      const tall = Math.round((ray * 0.9 + 0.1) * low * 0.42 * Math.min(1, Math.max(0, gap * 2.6 - 0.45)));
      if (tall < 4) continue;
      const y = Math.round(edge(x, k, a.time));
      let from = y - tall;
      // De cima para baixo a luz cresce; as raias desencontradas fazem o esfumado.
      for (const [i, share] of [0.3, 0.27, 0.23, 0.15, 0.05].entries()) {
        const part = Math.max(1, Math.round(tall * share + ((x * 7 + i * 3) % 4) - 1.5));
        if (i || x % 2) put(x, from, LIGHTS[k][i]!, 1, part);
        from += part;
      }
    }
  };
}

/** Sala de troféus: um salão de pedra sem teto, sob a aurora, com um pedestal para cada lança. */
function trophyHall(air: Air): Scene {
  const { width: w, ground: g } = air;
  const top = g - 62;
  const sky = new Sheet(w, g);
  sky.gradient(0, g, ['#070a24', '#0c1438', '#13224e', '#1c3664', '#2a5078'], 1.1);
  const far = new Sheet(w, g);
  range(far, top + 8, 4, 18, 52, 401, '#46709a', '#274a74', ['#b7d3e6', '#6d95b8'], '#2f5a80');

  const all = stands(w);
  const fires = [0.075, 0.5, 0.925].map((at) => Math.round(w * at));
  const wall = new Sheet(w, g);
  wall.across((x) => wall.column(x, top, g, (y) => {
    const v = y - top;
    if (v < 2) return v ? '#c3d2ee' : '#f1f6ff';
    if (v < 6) return v === 5 ? '#2c3560' : '#6f7eae';
    const row = Math.floor((v - 6) / 8);
    const across = Math.round(x) + row * 9;
    // As tochas aquecem a pedra em volta.
    const warm = Math.max(...fires.map((f) => 1 - Math.hypot((x - f) / 30, (y - top) / 24)));
    const cold = mod(v - 6, 8) === 7 || mod(across, 18) === 0 ? '#36406c' : hash(Math.floor(across / 18), row + 410) > 0.66 ? '#4d5988' : '#455080';
    return warm > dither(x, y) * 1.1 ? mix(cold, '#c98058', 0.4) : cold;
  }));
  // Neve que sobra na borda do muro.
  for (let i = 0; i < w / 14; i++) for (let u = -5; u <= 5; u++) for (let v = 0; v < 2.4 - Math.abs(u) / 3; v++) wall.set(luck(i, 411) * w + u, top - 1 - v, '#f1f6ff');
  // Um nicho claro atrás de cada lança, para ela se destacar.
  for (const { x, high } of all) {
    const half = 11;
    const crest = g - high - 34;
    for (let u = -half - 2; u <= half + 1; u++) for (let y = crest - half - 2; y < g; y++) {
      const out = Math.hypot(u + 0.5, Math.min(0, y - crest - 3));
      if (out > half + 1.6) continue;
      const rim = out > half - 0.4;
      wall.set(x + u, y, rim ? (u < 0 ? '#a9b9dd' : '#7383b2') : (y - crest) / (g - crest) + 0.1 > dither(x + u, y) ? '#7d8cb8' : '#6675a4');
    }
    // Pedestal de mármore.
    const [cap, body] = [8, 6];
    for (let v = 0; v < high; v++) for (let u = -cap; u < cap; u++) {
      const slab = v > high - 3 || v < 2;
      if (!slab && (u < -body || u >= body)) continue;
      wall.set(x + u, g - 1 - v, v === high - 1 ? '#ffffff' : slab ? (u < 0 ? '#d3dcf0' : '#a3afd0') : u < -body + 2 ? '#c6d0ea' : u > body - 3 ? '#7886b0' : '#a7b3d4');
    }
  }
  // Cestos de ferro das tochas.
  for (const x of fires) for (let v = 0; v < 5; v++) for (let u = -5 + (v >> 1); u <= 5 - (v >> 1); u++) wall.set(x + u, top - 5 + v, v === 0 ? '#6d6480' : mod(u, 3) ? '#2a2438' : '#4a4260');
  // Estandartes vermelhos, da cor do cachecol, onde sobra parede.
  for (const x of [Math.round(w * 0.045), Math.round(w * 0.955)]) for (let v = 0; v < 38; v++) for (let u = -7; u <= 7; u++) {
    if (v > 37 - Math.abs(Math.abs(u) - 3.5) * 1.6) continue;
    wall.set(x + u, top + 9 + v, Math.abs(u) === 7 || v < 2 ? '#e8b84a' : u < -3 ? '#d23c46' : u > 3 ? '#8f2434' : '#b52f3d');
  }

  const base = floor(air, 71, ['#e8b84a', '#c9404a', '#a52c3a'], ['#4a5584', '#39426c', '#2a3156'], '#171b36');
  return {
    wind: 3, air: '#5f6d9c', veil: '#0b1130', shed: ['#ffffff', '#c9dcf2'],
    layers: [
      layer(sky),
      { live: (put, a) => stars(put, a, 70, 421, ['#ffffff', '#b9d4ff', '#ffe9c4'], 0.6) },
      { live: aurora(w, top * 1.25) },
      layer(far),
      layer(wall),
      { live: (put, a) => fires.forEach((x, i) => blaze(put, a, x, top - 6, i)) },
      layer(base),
      { live: (put, a) => flakes(put, a, 18, 8, 431, ['#ffffff', '#b9cfe8']) },
    ],
  };
}

/** Onde fica o acampamento da tela de início: a neve em que se pisa, o pinguim e a fogueira. */
export function campHome(width: number, ground: number, height: number) {
  return { y: Math.round(ground + (height - ground) * 0.44), x: Math.round(width * 0.066), fire: Math.round(width * 0.066) + 22 };
}

/** Tela de início: um acampamento na praia gelada, de noite, com a aurora no céu e no mar. */
function camp(air: Air): Scene {
  const { width: w, ground: g, height } = air;
  const { y: shore, fire } = campHome(w, g, height);
  const sea = Math.round(g * 0.86);
  const sky = new Sheet(w, height);
  sky.gradient(0, sea, ['#070a24', '#0c1438', '#13224e', '#1c3664', '#2a5078'], 1.1);
  // O mar, escuro perto da praia.
  sky.across((x) => sky.column(x, sea, height, (y) => {
    const t = (y - sea) / (shore - sea);
    return y === sea ? '#4f86a0' : ['#24506f', '#1b3f62', '#143153', '#102746'][Math.min(3, Math.floor(t * 3.4 + dither(x, y)))]!;
  }));
  const [moonX, moonY] = [Math.round(w * 0.5), Math.round(sea * 0.2)];
  const moon = new Sheet(w, height);
  moon.disc(moonX, moonY, 11, (dx, dy, far) => (Math.hypot(dx + 3, dy + 1) < 2.2 || Math.hypot(dx - 4, dy - 4) < 1.8 || Math.hypot(dx - 2, dy + 5) < 1.5 ? '#c3cfe6' : far > 0.9 && dx + dy > 0 ? '#b0bfdd' : '#f4f6ff'));

  const hills_ = new Sheet(w, height);
  range(hills_, sea, 2, 26, 58, 301, '#46709a', '#274a74', ['#b7d3e6', '#6d95b8'], '#2f5a80');
  const beach = new Sheet(w, height);
  const lip = (x: number) => shore + Math.round(wave(x / 23, 311) * 3 - 1.5);
  beach.across((x) => beach.column(x, lip(x) - 1, height, (y) => {
    const d = y - lip(x);
    // A neve pega o calor da fogueira de um lado e o frio da noite no resto.
    const warm = 1 - Math.hypot((x - fire) / 46, (y - shore) / 15);
    if (d < 0) return '#7fb4c8';
    if (warm > dither(x, y) * 0.9) return warm > 0.62 + dither(x + 1, y) * 0.3 ? '#ffdca8' : '#d9a898';
    const t = d / Math.max(12, height - shore);
    return d < 2 ? '#dbe8f6' : ['#a9bfe0', '#7f97c4', '#5a6fa2', '#3f5082'][Math.min(3, Math.floor(t * 3.6 + dither(x, y) * 0.9 + wave(x / 9, 312) * 0.5))]!;
  }));

  const near = new Sheet(w, height);
  // Lenha em cruz e pedras em volta.
  for (const side of [-1, 1]) near.limb(fire - side * 9, shore + 2, fire + side * 6, shore - 4, 3, 2.4, ['#2a1a20', '#5b3a34', '#8a5a42']);
  for (const u of [-11, -7, 7, 11]) near.disc(fire + u, shore + 2, 2.4, (dx, dy) => (dy < -0.5 ? '#c99a86' : dx < 0 ? '#7d6f86' : '#544c6a'));
  // Barraca de pele, com a boca virada para o fogo.
  const tent = Math.round(w * 0.925);
  const high = 31;
  for (let v = 0; v <= high; v++) {
    const half = (1 - v / high) * 21 + 1;
    for (let u = -Math.round(half); u <= half; u++) {
      const open = u < -half * 0.15 && u > -half * 0.15 - (1 - v / (high * 0.72)) * 10;
      const seam = mod(Math.round((u / half) * 10), 5) === 0;
      near.set(tent + u, shore + 1 - v, open ? (v < 7 ? '#e08a4a' : '#8a4538') : u < -half + 1.5 ? '#f0d3b4' : seam ? '#6d5468' : u > half * 0.35 ? '#7d6880' : v < 4 || hash(u >> 2, v >> 2) > 0.85 ? '#a08a9a' : '#b9a0a2');
    }
  }
  for (const side of [-1, 1]) near.limb(tent + side * 2, shore + 2 - high, tent - side * 4, shore - 5 - high, 1.6, 1, ['#2a1a20', '#5b3a34', '#8a5a42']);
  for (let u = -26; u <= 26; u++) for (let v = 0; v < 3 - Math.abs(u) / 11; v++) near.set(tent + u, shore + 1 - v, v > 1 ? '#eef4fc' : '#a9bfe0');

  const floes = several(5, (i) => ({ at: luck(i, 321), size: 5 + luck(i, 322) * 9, y: sea + 5 + (i / 5) * (shore - sea - 12), pace: 1.1 + i * 0.5 }));

  return {
    wind: 5, air: '#4f6f98', veil: '#0b1130', shed: ['#ffffff', '#c9dcf2'],
    layers: [
      layer(sky),
      { live: (put, a) => stars(put, a, 90, 331, ['#ffffff', '#b9d4ff', '#ffe9c4'], 0.7) },
      { live: aurora(w, sea) },
      {
        live: (put, a) => {
          const turn = Math.floor(a.time / 9);
          const t = mod(a.time, 9);
          if (t > 0.8) return;
          const [x, y] = [luck(turn, 351) * w * 0.8 + t * 90, 6 + luck(turn, 352) * sea * 0.3 + t * 34];
          for (let i = 0; i < 16; i++) put(Math.round(x - i * 1.6), Math.round(y - i * 0.6), i < 3 ? '#ffffff' : i < 8 ? '#b9d4ff' : '#4f6fa0');
        },
      },
      layer(moon),
      layer(hills_),
      {
        low: true,
        live: (put, a) => {
          // A aurora e a lua no espelho do mar.
          for (let i = 0; i < 150; i++) {
            const near_ = luck(i, 361);
            const y = Math.round(sea + 1 + near_ ** 1.3 * (shore - sea - 3));
            const x = luck(i, 362) * w + Math.sin(a.time * 0.7 + i) * 2;
            const shine = Math.sin(a.time * (1 + luck(i, 363) * 1.6) + i * 2.3);
            if (shine < -0.1) continue;
            const lit = wave(x / 61 - a.time * 0.05, 343) > 0.4;
            put(Math.round(x), y, lit ? (shine > 0.75 ? '#57d3a0' : '#2f8a8c') : shine > 0.7 ? '#4d7fa6' : '#2c5a80', 2 + Math.round(near_ * 6));
          }
          for (let y = sea + 1; y < shore - 2; y += 2) {
            const half = 2 + (y - sea) * 0.14 + Math.sin(a.time * 2.2 + y * 1.3) * 2;
            if (half > 0.5) put(Math.round(moonX - half + Math.sin(a.time * 1.4 + y) * 1.5), y, '#dfe9ff', Math.round(half * 2));
          }
          // Uma baleia respira ao longe de vez em quando.
          const t = mod(a.time + 6, 17);
          const wx = Math.round(w * 0.075 + luck(Math.floor((a.time + 6) / 17), 371) * 14);
          const wy = Math.round(sea + (shore - sea) * 0.3);
          if (t < 4.5) {
            const rise = Math.sin((t / 4.5) * Math.PI);
            for (let u = -11; u <= 11; u++) {
              const back = Math.round((1 - (u / 11) ** 2) * 5 * rise);
              if (back > 0) put(wx + u, wy - back, '#0d1c38', 1, back);
              if (back > 0) put(wx + u, wy - back, '#3f6a8c');
            }
            put(wx - 13, wy, '#8fc4d8', 27);
            if (t > 1 && t < 3) for (let k = 0; k < 16; k++) {
              const f = mod((t - 1) * 1.3 + k / 16, 1);
              put(Math.round(wx - 5 + (luck(k, 372) - 0.5) * 12 * f), Math.round(wy - 5 - Math.sin(Math.min(1, f * 1.3) * Math.PI * 0.6) * 15), f < 0.5 ? '#e6f6ff' : '#8fc4d8');
            }
          }
          for (const [i, { at, size, y, pace }] of floes.entries()) {
            const x = Math.round(mod(at * (w + 50) + a.time * pace, w + 50) - 25);
            const by = Math.round(y + Math.sin(a.time * 0.9 + i * 2) * 0.8);
            const half = Math.round(size);
            put(x - half, by, '#e6f2fb', half * 2);
            put(x - half + 2, by - 1, '#ffffff', half * 2 - 5);
            put(x - half + 1, by + 1, '#6fa3c4', half * 2 - 2);
            put(x - half + 3, by + 2, '#33648a', half * 2 - 6);
            if (i % 2) continue;
            // Carona de um pinguinzinho.
            put(x - 1, by - 6, '#0d1026', 3, 5);
            put(x, by - 4, '#eef1fb', 2, 3);
            put(x + 2, by - 5, '#f39a2d');
          }
        },
      },
      layer(beach),
      layer(near),
      {
        low: true,
        live: (put, a) => {
          // Clarão da fogueira na neve e no ar.
          const beat = 0.42 + Math.sin(a.time * 8) * 0.05 + Math.sin(a.time * 13.7) * 0.04;
          for (let u = -20; u <= 20; u++) for (let v = -20; v <= 12; v++) {
            const far = Math.hypot(u, v) / 20;
            if ((1 - far) * beat > dither(fire + u, shore - 9 + v)) put(fire + u, shore - 9 + v, far < 0.4 ? '#e88a4a' : '#8a5a6e');
          }
          blaze(put, a, fire, shore - 3, 1);
          // Bandeirola no mastro da barraca.
          for (let u = 0; u < 9; u++) {
            const v = Math.round(Math.sin(a.time * 5 - u * 0.7) * u * 0.18);
            put(tent + 4 + u, shore - 5 - high + v, u % 5 ? '#d8343c' : '#a82438', 1, Math.max(1, 5 - (u >> 1)));
          }
        },
      },
      { low: true, live: (put, a) => flakes(put, { ...a, ground: height }, 30, 9, 381, ['#ffffff', '#b9cfe8'], 5) },
    ],
  };
}

const SCENES: Record<Place, (air: Air) => Scene> = { home: camp, arena, snowman: village, wolf: redwood, hunter: bonewood, spirit: shrine, bear: glacier, mammoth: tundra, phoenix: caldera, skraev: clockwork, hall: trophyHall };

interface Clump { x: number; y: number; vy: number; color: string; size: number; wait: number }

/** O lugar da luta: camadas paradas e tudo o que se mexe nelas. */
export class Scenery {
  private place: Place | null = null;
  private scene: Scene | null = null;
  private air: Air = { width: 0, ground: 0, height: 0, time: 0, blow: 0, gust: 0, startle: 0, heat: 0, flow: 0, tide: null, hands: [0, 0] };
  private clumps: Clump[] = [];
  /** Quanto o vento aperta e quanto o cenário escurece, de 0 a 1; mudam aos poucos. */
  gust = 0;
  gloom = 0;
  /** A fênix renasceu: o lugar gelado acorda em lava. */
  heat = 0;
  /** O tempo que o Skraev chama: o relógio do fundo corre junto. */
  tide: Tense | 'both' | null = null;
  private spin = [0, 0];
  private dark = 0;

  /** Troca de lugar ou de tamanho; só repinta quando algo mudou. */
  set(place: Place, width: number, ground: number, height: number) {
    const { air } = this;
    if (place === this.place && air.width === width && air.ground === ground && air.height === height) return;
    if (place !== this.place) {
      this.clumps = [];
      this.gust = this.gloom = this.heat = this.dark = air.gust = air.startle = air.heat = air.flow = 0;
      this.tide = null;
    }
    this.place = place;
    Object.assign(air, { width, ground, height });
    this.scene = SCENES[place](air);
  }

  get time() {
    return this.air.time;
  }

  get veil() {
    return this.scene?.veil ?? '#1f1626';
  }

  get haze() {
    return this.scene?.air ?? '#adb1bc';
  }

  update(dt: number) {
    const { air } = this;
    air.time += dt;
    const ease = 1 - Math.exp(-2.5 * dt);
    air.gust += (this.gust - air.gust) * ease;
    this.dark += (this.gloom - this.dark) * ease;
    air.heat += Math.sign(this.heat - air.heat) * Math.min(Math.abs(this.heat - air.heat), dt * 0.8);
    // Só escorre com o vulcão aceso; leva uns 7 segundos até o pé.
    air.flow = air.heat > 0.5 ? Math.min(1, air.flow + dt / 7) : Math.min(air.flow, air.heat);
    air.startle = Math.max(0, air.startle - dt * 0.55);
    air.tide = this.tide;
    for (const i of [0, 1] as const) {
      const pull = !this.tide ? 0 : this.tide === 'past' || (this.tide === 'both' && i) ? -7 : 7;
      this.spin[i]! += (pull * (i ? 0.6 : 1) - this.spin[i]!) * ease;
      air.hands[i] += this.spin[i]! * dt;
    }
    air.blow += dt * (this.scene?.wind ?? 0) * (1 + Math.sin(air.time * 0.37) * 0.35 + air.gust * 2.4);
    for (const c of this.clumps) {
      c.wait -= dt;
      if (c.wait > 0) continue;
      c.vy = Math.min(190, c.vy + 260 * dt);
      c.y += c.vy * dt;
    }
    this.clumps = this.clumps.filter((c) => c.y < air.ground);
  }

  /** O chão tremeu: cai neve, folha ou pedrinha do alto, e os bichos se assustam. */
  jolt(power: number) {
    const { air, scene } = this;
    if (!scene) return;
    air.startle = Math.min(1, Math.max(air.startle, power * 2.6));
    const count = Math.min(60 - this.clumps.length, Math.round(power * 70));
    for (let i = 0; i < count; i++) {
      this.clumps.push({ x: Math.random() * air.width, y: -4, vy: 20 + Math.random() * 60, color: scene.shed[i % scene.shed.length]!, size: Math.random() < 0.3 ? 2 : 1, wait: Math.random() * 0.5 });
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const { scene, air } = this;
    if (!scene) return;
    for (const { still, hot, live, low, roll: fog, isles } of scene.layers) {
      if (still) ctx.drawImage(still, -SLACK, 0);
      if (hot && air.heat > 0) {
        ctx.globalAlpha = air.heat;
        ctx.drawImage(hot, -SLACK, 0);
        ctx.globalAlpha = 1;
      }
      // Vapor frio some com o calor.
      if (fog?.cold) ctx.globalAlpha = 1 - air.heat;
      if (fog) for (let x = Math.floor(mod(air.blow * 0.12 * fog.speed + air.time * fog.speed * 2, ROLL)) - ROLL; x < air.width; x += ROLL) ctx.drawImage(fog.canvas, x, Math.round(fog.y));
      ctx.globalAlpha = 1;
      isles?.forEach((o, i) => ctx.drawImage(o.canvas, o.x - o.half - 2 - SLACK, Math.round(o.y + Math.sin(air.time * 0.7 + i * 2) * 3 + air.startle * Math.sin(air.time * 30 + i) * 2)));
      live?.((x, y, color, w = 1, h = 1) => {
        const end = low ? air.height : air.ground;
        if (y >= end) return;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, Math.min(h, end - y));
      }, air);
    }
    for (const { x, y, color, size, wait } of this.clumps) {
      if (wait > 0) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), size, size);
    }
    if (this.dark < 0.01) return;
    ctx.globalAlpha = this.dark * 0.62;
    ctx.fillStyle = scene.veil;
    ctx.fillRect(0, 0, air.width, air.ground);
    ctx.globalAlpha = 1;
  }

  drawFront(ctx: CanvasRenderingContext2D) {
    const { scene, air } = this;
    scene?.front?.((x, y, color, w = 1, h = 1) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }, air);
  }
}

/** Cortina de quadradinhos que cresce da direita, por onde ele saiu, e depois se abre: `t` de 0 a 1 cobre, de 1 a 2 descobre. */
export function drawVeil(ctx: CanvasRenderingContext2D, width: number, height: number, t: number, color: string) {
  const cell = 12;
  ctx.fillStyle = color;
  for (let y = 0; y < height; y += cell) for (let x = 0; x < width; x += cell) {
    const at = (1 - x / width) * 0.55 + luck(x / cell + (y / cell) * 7, 3) * 0.12;
    const grown = t <= 1 ? (t - at) / 0.33 : 1 - (t - 1 - at) / 0.33;
    const size = Math.round(Math.max(0, Math.min(1, grown)) * cell);
    if (size > 0) ctx.fillRect(x + ((cell - size) >> 1), y + ((cell - size) >> 1), size, size);
  }
}
