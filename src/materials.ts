/**
 * As lanças: 17 cabos e 17 pontas, que se misturam à vontade, e mais duas que não se fazem na forja: o espeto que todo
 * pinguim carrega e a do rei.
 * As pontas são formas, não grades de pixels, para os dois lados saírem iguais em qualquer direção: `a` conta do cabo à
 * ponta, de 0 a 34, `o` é a distância do eixo, `s` é o lado (negativo em cima, o da luz) e `t`, o tempo em segundos.
 */
type Line = readonly (readonly [number, number])[];
type Color = string | undefined;
export interface Sprite { at: number; rows: string[]; colors: Record<string, string> }
/** Ponto solto no ar: brasa, bolha, floco. Sai de um lugar da lança e anda na tela, em pixels. */
export interface Mote { a: number; s: number; x: number; y: number; color: string }
/** Enfeite pendurado: cai sempre para baixo, qualquer que seja a direção da lança. */
export interface Charm { at: number; rows: string[]; colors: Record<string, string> }
export interface Head {
  /** Onde o cabo some dentro da ponta. */
  from: number;
  shape: (a: number, o: number, s: number, t: number) => Color;
  /** Quanto as laterais são apertadas; o miolo, de 2 pixels, fica inteiro. */
  slim: number;
  sprite?: (t: number) => Sprite;
  charm?: Charm;
  air?: (t: number) => Mote[];
}
export interface Shaft { /** Sem o pedaço a mais atrás do punho. */ short?: boolean; colors: string; top: string; low: string; deco: readonly (readonly [row: number, col: number, text: string])[]; glow?: Record<string, string[]> }
export interface Material { key: string; name: string; density: number; story: string; shaft: Shaft; head: Head }

const { abs, floor, hypot, sin, max, min, PI } = Math;
const height = (line: Line, a: number): number => {
  for (let i = 1; i < line.length; i++) {
    const [p, from] = line[i - 1]!;
    const [q, to] = line[i]!;
    if (a >= p && a <= q) return from + ((to - from) * (a - p)) / (q - p);
  }
  return -1;
};
const near = (line: Line, a: number, o: number): [number, number] => {
  let [best, at] = [Infinity, 0];
  const parts = line.length - 1;
  for (let i = 0; i < parts; i++) {
    const [ax, ay] = line[i]!;
    const [bx, by] = line[i + 1]!;
    const k = max(0, min(1, ((a - ax) * (bx - ax) + (o - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    const d = hypot(a - ax - k * (bx - ax), o - ay - k * (by - ay));
    if (d < best) [best, at] = [d, (i + k) / parts];
  }
  return [best, at];
};
const pastTip = (a: number, o: number) => a > 34.4 || (a > 33.6 && o > 0.6);
const mod = (n: number, m: number) => ((n % m) + m) % m;
/** Vai e volta, de 0 a 1. */
const pulse = (t: number, speed = 1, phase = 0) => 0.5 + 0.5 * sin((t * speed + phase) * PI * 2);
const pick = (ramp: readonly string[], k: number) => ramp[max(0, min(ramp.length - 1, floor(k * ramp.length)))]!;
const up = (s: number) => s < -1e-6;
/** Cristal: haste facetada que sai de `base` num ângulo; claro de um lado, escuro do outro. */
const crystal = (a: number, o: number, [ba, bo]: readonly [number, number], deg: number, long: number, half: number): [u: number, v: number] | null => {
  const r = (deg * PI) / 180;
  const u = (a - ba) * Math.cos(r) + (o - bo) * sin(r);
  const v = (o - bo) * Math.cos(r) - (a - ba) * sin(r);
  const w = u > long - half * 2.4 ? ((long - u) / (half * 2.4)) * half : half;
  return u >= 0 && u <= long && abs(v) <= max(w, u < long ? 0.45 : 0) ? [u / long, v / half] : null;
};
/** Partículas que nascem em sequência e somem: `make` recebe a idade, de 0 a 1, e o número. */
const motes = (t: number, count: number, life: number, make: (age: number, i: number) => Mote | null): Mote[] => {
  const out: Mote[] = [];
  for (let i = 0; i < count; i++) {
    const m = make(mod(t / life + i / count, 1), i);
    if (m) out.push(m);
  }
  return out;
};

// ---------------------------------------------------------------- pontas

/** Três canas endurecidas no fogo, amarradas com corda; ainda brota. */
const bamboo: Head = {
  from: 21,
  slim: 1.3,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    const [leaf, k] = near([[19.6, 2.2], [17.2, 3.4 + 0.35 * sin(t * PI * 2)], [14.4, 4.6 + 0.6 * sin(t * PI * 2)]], a, o);
    if (leaf < 1.25 * sin(PI * (0.18 + k * 0.8))) return leaf < 0.45 ? '#c6ec7a' : up(s) ? '#6fbf3e' : '#3f8f34';
    if (a > 18.6 && a < 23 && o < (a > 19.4 && a < 22.2 ? 2.9 : 2.2)) return mod(a - 18.6, 1.5) < 0.75 ? (up(s) ? '#f0d08a' : '#c9923e') : up(s) ? '#a87a3a' : '#6f4620';
    const mid = height([[22, 1.5], [30, 1.5], [34.4, 0.5]], a);
    if (o < mid) {
      if (a > 32) return '#2a1d18';
      if (a > 30.4) return up(s) ? '#7a4a24' : '#4f2f1c';
      if (a > 26 && a < 27) return '#4c6b2c';
      return a > 27 ? (up(s) ? '#eef2b4' : '#c9cf7e') : up(s) ? '#a9c766' : '#6f9440';
    }
    const [side, u] = near([[21.5, 1.6], [25, 3.6], [29.2, 4.9]], a, o);
    if (side < 1.12 - 0.45 * u) return u > 0.86 ? '#2a1d18' : u > 0.72 ? '#7a4a24' : u > 0.5 ? (up(s) ? '#dfe79a' : '#b3bd68') : up(s) ? '#8fb350' : '#55793a';
    return undefined;
  },
};

const PLUME: Line = [[14.4, 1.3], [16.6, 3.7], [20, 5.4], [24, 5.3], [29, 3.6], [34.4, 0.5]];
/** A pena aprovada da fênix, agora em brasa: as barbas ardem e o olho dela pisca de luz. */
const phoenix: Head = {
  from: 15,
  slim: 1.4,
  shape(a, o, _s, t) {
    if (pastTip(a, o)) return;
    const wide = height(PLUME, a) + 0.45 * sin(a * 1.7 - t * PI * 4);
    if (o < wide) {
      if (o < 1) return '#fff6c4';
      if (a < 30 && o > wide - 2 && mod(a - o * 0.9, 4.4) < 1) return;
      if (a > 30.5) return '#ffcf4a';
      const heat = pulse(t, 1, -a / 9);
      return wide - o < 1.2 ? '#b8281c' : wide - o < 2.4 ? pick(['#d8431a', '#ee5a1c', '#ff7a1c'], heat) : pick(['#ff8f24', '#ffa832', '#ffc04a'], heat);
    }
    const [down, k] = near([[15, 1.4], [12.8, 2.2], [11.6, 3.8]], a, o);
    return down < 0.95 - 0.35 * k ? (k > 0.6 ? '#b8281c' : '#ff9a2a') : undefined;
  },
  sprite: (t) => ({ at: 21.5, rows: ['.tt.', 'twtT', 'ttTT', '.TD.'], colors: { t: pulse(t) > 0.5 ? '#7ff5e4' : '#5ae0d0', w: '#ffffff', T: '#1f8fa0', D: '#0f5a70' } }),
  air: (t) => motes(t, 5, 2, (age, i) => ({ a: 18 + i * 3, s: i % 2 ? 4 : -4, x: sin(age * 5 + i) * 1.6, y: -age * 13, color: pick(['#ffe489', '#ff9a2a', '#d8431a', '#7a2a24'], age) })),
};

/** Espadarte: o crânio morde o cabo e o bico é a lâmina; a linha e o anzol de quem o perdeu continuam nele. */
const swordfish: Head = {
  from: 18,
  slim: 1.35,
  shape(a, o, s) {
    if (pastTip(a, o)) return;
    if (hypot(a - 21.6, (o - 2.2) * 1.05) < 1.15) return '#1c2233';
    const skull = height([[16.6, 1.3], [18, 3.2], [20.4, 4.3], [22.8, 3.9], [25, 2.3], [26.6, 1.7]], a);
    if (o < skull) {
      if (a < 19 && a > 18) return up(s) ? '#a79f98' : '#7f7a80';
      if (o < 0.9 && a < 24) return '#b9b3a6';
      return skull - o < 1.05 ? (up(s) ? '#ffffff' : '#b9b3a6') : up(s) ? '#f2ecdb' : '#d5cdb8';
    }
    const bill = height([[26.4, 1.7], [34.4, 0.6]], a);
    if (o < bill) return up(s) ? '#dce8ec' : '#8ba3b4';
    if (a > 26 && a < 32 && o < bill + 1 && mod(a, 2) < 1) return '#ffffff';
    const [fin, k] = near([[18.4, 2.8], [16, 4.4], [12.6, 5.4]], a, o);
    if (fin < 0.9 - 0.3 * k) return up(s) ? '#ece7d6' : '#b9b3a6';
    const [fin2, j] = near([[17.4, 2], [15, 2.9], [13, 3.1]], a, o);
    return fin2 < 0.6 ? (j > 0.5 ? '#b9b3a6' : '#ece7d6') : undefined;
  },
  charm: { at: 11, rows: ['r', 'r', 'r', 'g', 'g.g', 'ggg'], colors: { r: '#d8343c', g: '#5d6a80' } },
};

/** Um ramo de geada que congelou uma frutinha do inverno; o frio cai dela em flocos. */
const ice: Head = {
  from: 18,
  slim: 1.25,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    const core = height([[16.4, 1.2], [18, 2.7], [20.6, 2.8], [22.4, 1.4], [30.5, 1.5], [34.4, 0.5]], a);
    if (o < core) {
      if (mod(a - t * 17, 34) < 1.6 || a > 32) return '#ffffff';
      if (a < 22) return core - o < 1 ? (up(s) ? '#ffffff' : '#3f7fb8') : up(s) ? '#b5e6f7' : '#7cc0e4';
      return up(s) ? '#e9fbff' : '#6fb4de';
    }
    // Ramos de geada, bem abertos, cada um menor que o de trás.
    for (const [base, tipA, tipO] of [[21.6, 25, 6.2], [26.4, 28.8, 4.6]] as const) {
      const [d, k] = near([[base, 1], [tipA, tipO]], a, o);
      if (d < 0.8) return k > 0.85 ? '#ffffff' : up(s) ? '#a5def4' : '#4f93c8';
    }
    const [back, k] = near([[17.6, 2.2], [14.6, 4.6]], a, o);
    return back < 0.85 - 0.3 * k ? (k > 0.7 ? '#ffffff' : up(s) ? '#a5def4' : '#4f93c8') : undefined;
  },
  sprite: () => ({ at: 19.4, rows: ['rR', 'RD'], colors: { r: '#ff8a7a', R: '#e2323e', D: '#a01c34' } }),
  air: (t) => motes(t, 4, 2, (age, i) => age > 0.9 ? null : ({ a: 19 + i * 3.4, s: i % 2 ? 3 : -3, x: sin(age * 6 + i * 2) * 1.5, y: age * 12, color: age > 0.65 ? '#cfe3ee' : '#ffffff' })),
};

/** Mandíbula de um lobo velho: os dentes apontam para trás, e o que entra não sai. No tutano ainda há brasa. */
const bone: Head = {
  from: 17,
  slim: 1.35,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    if (a > 17 && a < 30 && o < 1) {
      // Três brasas, como as da lança do lobo vermelho, que acendem em sequência.
      for (const at of [19.4, 23, 26.6]) if (abs(a - at) < 1) return pick(['#7a2030', '#c02c3c', '#ff4a50', '#ffb08a'], pulse(t, 0.5, -at / 16) * 0.999);
      return '#2a1a22';
    }
    for (const [from, high] of [[16.6, 6.2], [21, 5.4], [25.4, 4.3]] as const) {
      if (a < from - (o - 1) * 0.3 || a >= from + 4.6) continue;
      const top = high - ((a - from) * (high - 1.9)) / 4.6;
      if (o < top) return top - o < 1.1 ? (up(s) ? '#fffdf2' : '#d3c09a') : o >= 1.9 ? (up(s) ? '#efe2c6' : '#b99f74') : up(s) ? '#c9b48c' : '#8f7a58';
    }
    const fang = height([[29.4, 2.1], [34.4, 0.5]], a);
    if (o < fang) return up(s) ? '#fffdf2' : '#d3c09a';
    // Pelo do lobo, preso na junta.
    for (const [ta, to] of [[11.8, 4.4], [12.6, 2.4]] as const) {
      const [d, k] = near([[16.6, 1.6], [ta + 2.4, to * 0.85], [ta, to]], a, o);
      if (d < 1.15 - 0.85 * k) return k > 0.7 ? '#8d86a6' : up(s) ? '#5d5673' : '#37324a';
    }
    return a > 15 && a < 17.2 && o < 2.3 ? (mod(a, 1.1) < 0.55 ? '#d8343c' : '#9c2036') : undefined;
  },
  charm: { at: 9.6, rows: ['k', 'R', 'k', 'w', 'w'], colors: { k: '#4a3222', R: '#d8343c', w: '#fffdf2' } },
};

/** Os chifres do velho líder da manada, com a crina, e as pontas de ouro que deram a ele. */
const horn: Head = {
  from: 18,
  slim: 1.35,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    const [d, k] = near([[18.4, 1.6], [18, 3.6], [19.4, 5.5], [22.6, 6.1], [25.6, 5.1], [28.4, 4.6], [30.6, 5.4]], a, o);
    if (d < 1.35 - 0.8 * k) {
      if (k > 0.86) return '#ffe07a';
      if (k > 0.8) return '#c98a24';
      const ring = mod(k * 15, 1) < 0.34;
      const inner = d > 0.2 && o < height([[18, 3.6], [19.4, 5.5], [22.6, 6.1], [25.6, 5.1], [30.6, 5.4]], a);
      return ring ? '#5e4029' : inner ? '#8f6840' : up(s) ? '#e8d2a2' : '#b98f58';
    }
    const spike = height([[19, 1.9], [26, 1.8], [34.4, 0.5]], a);
    if (o < spike) return mod(a + s * 0.9, 3) < 1 ? '#a8814e' : up(s) ? '#f6ead0' : '#d6bb86';
    // Crina.
    for (const [ra, ro, ta, to] of [[19, 1.4, 15.2, 4], [18, 1, 13.4, 2.6]] as const) {
      const [m, j] = near([[ra, ro], [ta, to + 0.4 * sin(t * PI * 2 + ra)]], a, o);
      if (m < 1.35 - 1 * j) return j > 0.6 ? '#c2562e' : up(s) ? '#93402c' : '#6b2c26';
    }
    return undefined;
  },
};

/** A primeira, talhada à faca num galho: farpas cortadas na madeira, o fogo na ponta e um pedaço do cachecol. */
const wood: Head = {
  from: 20,
  slim: 1.35,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    if (a > 18 && a < 21.2 && o < 2.1) return a > 19.2 && a < 20 ? '#9c2036' : up(s) ? '#f0505a' : '#d8343c';
    // Duas farpas para trás de cada lado, cortadas à faca.
    const blade = height([[21, 1.5], [28, 1.6], [34.4, 0.5]], a);
    const barb = (tip: number, wide: number, end: number) => {
      const outer = height([[tip, wide], [end, 1.4]], a);
      return o < outer && a - tip > (wide - o) * 0.5;
    };
    if (o < blade || barb(20.8, 5.2, 27.6) || barb(25.8, 4.2, 31.6)) {
      if (a > 32.8) return '#2a1a14';
      if (a > 31) return up(s) ? '#8a5a34' : '#5a3826';
      const edge = o >= blade && !(barb(21.7, 4.5, 26.8) || barb(26.7, 3.5, 30.8));
      if (edge) return up(s) ? '#fff0c8' : '#a8744a';
      if (o < 1) return up(s) ? '#e2b983' : '#b98350';
      return up(s) ? '#f0d2a0' : '#cfa068';
    }
    // O galho ainda não sabe que virou lança.
    const [twig, k] = near([[17.4, 1], [15.8, 2.6]], a, o);
    if (twig < 0.55) return '#8a5a34';
    const [leaf, j] = near([[15.8, 2.8], [12.6, 4.4 + 0.5 * sin(t * PI * 2)]], a, o);
    return k > 0 && leaf < 1.15 * sin(PI * (0.15 + j * 0.8)) ? (up(s) ? '#8cc152' : '#4d8a3a') : undefined;
  },
  charm: { at: 18.8, rows: ['r.', 'rR', 'rR', '.R', '.R', '.D'], colors: { r: '#f0505a', R: '#d8343c', D: '#9c2036' } },
};

/** Geodo: a pedra feia se partiu e a cor estava dentro. Cada cristal acende na sua vez. */
const amethyst: Head = {
  from: 18,
  slim: 1.3,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    const tone = (v: number, u: number, turn: number): string => {
      const lit = pulse(t, 0.5, turn) > 0.9;
      if (u > 0.86) return '#f6e6ff';
      if (v < -0.25) return lit ? '#f6e6ff' : up(s) ? '#e3b8ff' : '#a566d8';
      if (v < 0.4) return lit ? '#d9a4ff' : up(s) ? '#a865e0' : '#7a3fb8';
      return up(s) ? '#7a3fb8' : '#4c2388';
    };
    const main = crystal(a, up(s) ? -o : o, [19, 0], 0, 15.4, 2.3);
    if (main) return tone(up(s) ? main[1] : main[1], main[0], 0);
    // A casca de pedra, aberta para a frente, com o anel de ágata por dentro.
    const rock = hypot(a - 19.6, o);
    if (rock < 4.7 && a < 20.4 + (mod(o, 2) < 1 ? 0.8 : 0)) return rock > 3.5 ? (up(s) ? '#85818a' : '#4e4b56') : rock > 2.5 ? '#e8dcf0' : '#5f3591';
    const mid = crystal(a, o, [19.6, 1.6], 24, 9.8, 1.5);
    if (mid) return tone(mid[1], mid[0], 0.33);
    const low = crystal(a, o, [19.4, 2.4], 54, 5.6, 1.2);
    return low ? tone(low[1], low[0], 0.66) : undefined;
  },
};

/** Um recife inteiro numa lança: coral em galhos e uma anêmona que ainda se mexe com a maré. */
const coral: Head = {
  from: 18,
  slim: 1.35,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    const sway = 0.7 * sin(t * PI * 2);
    for (const [ta, to] of [[13.6, 5.4], [12.4, 2.8]] as const) {
      const [d, k] = near([[16.6, 1.4], [ta + 1.8, to * 0.72], [ta, to + sway * (to / 5)]], a, o);
      if (d < 0.62) return k > 0.8 ? '#f7b8ff' : up(s) ? '#5fe0c8' : '#2aa39a';
    }
    const trunk = height([[16, 1.6], [17.4, 2.5], [19, 1.6], [30, 1.4], [34.4, 0.5]], a);
    if (o < trunk) return a > 32 ? '#fff0e2' : mod(a + (up(s) ? 0 : 1.6), 3.2) < 1 && a < 31 ? '#ffc4ac' : up(s) ? '#f5806c' : '#c9455a';
    // Galhos arredondados, com ar entre eles, e um pólipo claro em cada ponta.
    for (const [path, wide] of [[[[18, 1.6], [18.6, 4.4], [20.6, 5.9], [23, 6.1]], 0.95], [[[20.6, 5.6], [19, 7]], 0.6], [[[22.4, 1.4], [23.6, 3.4], [27.6, 4]], 0.85]] as [Line, number][]) {
      const [d, k] = near(path, a, o);
      const end = path[path.length - 1]!;
      if (hypot(a - end[0], o - end[1]) < 0.8) return '#fff0e2';
      if (d < wide - 0.15 * k) return k > 0.72 ? '#ffb49e' : up(s) ? '#f5806c' : '#a8324e';
    }
    return undefined;
  },
  air: (t) => motes(t, 3, 2, (age, i) => ({ a: 17 + i * 5, s: i % 2 ? 3 : -3, x: sin(age * 8 + i) * 1.2, y: -age * 14, color: age > 0.8 ? '#cfdde6' : '#eefcff' })),
};

/** Um caracol do fundo aponta para a frente; o leque atrás dele guarda uma pérola. */
const shell: Head = {
  from: 17,
  slim: 1.28,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    // O caracol: voltas creme e uma linha escura entre elas, cada volta mais estreita.
    if (a > 22.4) {
      const turn = mod(a - 22.4 + s * 0.28, 3);
      const bulge = mod(a - 22.4, 3);
      const cone = 0.5 + (2.7 * (34.4 - a)) / 12 + (bulge > 0.7 && bulge < 2.5 ? 0.6 : -0.2);
      if (o < cone) {
        if (a > 32.6) return '#ffffff';
        if (turn < 0.95) return up(s) ? '#a8623e' : '#7a3f34';
        if (mod(a / 12 - t * 0.5, 1) < 0.12) return '#ffffff';
        return up(s) ? (cone - o < 1 ? '#fffaf0' : '#f6e2bf') : cone - o < 1 ? '#b98a68' : '#e0bd92';
      }
    }
    // O leque: gomos cor-de-rosa, com a borda clara e recortada.
    const [r, angle] = [hypot(a - 15.6, o), Math.atan2(o, a - 15.6)];
    const rib = mod(angle / 0.36, 1);
    const edge = 7.4 - 0.9 * abs(rib - 0.5) * 2;
    if (angle < 1.3 && r < edge) {
      if (edge - r < 1) return up(s) ? '#fff0ea' : '#f0bcc4';
      if (abs(rib - 0.5) > 0.3 && r > 2.4) return up(s) ? '#c4587e' : '#8f3a64';
      return up(s) ? '#f59ab0' : '#d06a8e';
    }
    return a > 13.6 && a < 16.6 && o < 2 ? (a > 14.6 && a < 15.6 ? '#5fd0c4' : up(s) ? '#ffe9b0' : '#c9964a') : undefined;
  },
  sprite: () => ({ at: 20, rows: ['.wp.', 'wwpP', 'ppPQ', '.PQ.'], colors: { w: '#ffffff', p: '#eef0ff', P: '#b9bfe6', Q: '#7f86bd' } }),
};

/** Lascada de uma pedra em pé, das antigas: o musgo veio junto, e a marca ainda acende. */
const stone: Head = {
  from: 18,
  slim: 1.4,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    // Tiras de couro cruzadas seguram a lasca pelos dois entalhes.
    if (a > 14.6 && a < 20.6 && o < 2) return mod(a - 14.6, 2) < 1 ? (up(s) ? '#d6a765' : '#a8743c') : up(s) ? '#8a5a34' : '#5a3826';
    const wide = height([[17.4, 3.6], [18.8, 4], [19.4, 2.4], [20.4, 2.4], [20.9, 5.4], [23, 5.8], [27.4, 4.2], [34.4, 0.5]], a);
    if (a < 17.4 || o >= wide) return;
    if (o > 1.8 && a < 24.4 - o * 0.5 && mod(a * 1.1 + o * 1.7, 3.6) < 2.3) return mod(a * 1.9 + o * 0.7, 3) < 1 ? (up(s) ? '#c4e07a' : '#7fae4c') : up(s) ? '#86b04c' : '#4c7a38';
    // Três marcas em ponta, que acendem uma depois da outra, na direção do golpe.
    for (const [i, tip] of [24.2, 27, 29.8].entries()) {
      if (o < 3.1 - i * 0.6 && abs(a - (tip - o * 0.75)) < 0.62) return pick(['#23616c', '#2f8f98', '#5fd6cf', '#d6fff8'], pulse(t, 1, -i * 0.22));
    }
    if (wide - o < 1) return up(s) ? '#eceae6' : '#4e4b54';
    const flake = mod(a * 0.7 - o * 1.2, 3.6) < 1.6;
    return up(s) ? (flake ? '#b7b3b6' : '#96929a') : flake ? '#7b7780' : '#66626c';
  },
};

/** Minério que nunca esfriou: a crosta racha, e o fogo corre por dentro. */
const pyro: Head = {
  from: 19,
  slim: 1.35,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    if (a > 15.8 && a < 19.6 && o < (a > 16.8 && a < 18.6 ? 2.3 : 1.7)) return a > 17.2 && a < 18.2 ? '#ffb02e' : up(s) ? '#7d7f90' : '#3f4152';
    const wide = height([[18.8, 1.8], [20, 4.4], [22, 5.6], [22.9, 5.4], [23.4, 3.9], [25.8, 4.3], [26.8, 4], [27.3, 2.7], [30, 2.3], [34.4, 0.5]], a);
    if (o >= wide) return;
    const heat = pulse(t, 1, -a / 13);
    const hot = pick(['#ff7a1c', '#ffa12a', '#ffd24a', '#fff3b0'], heat);
    if (a > 31.4) return a > 32.8 ? '#fff3b0' : '#ffb02e';
    if (o < 0.95) return hot;
    for (const crack of [[[20.6, 1], [22.6, 5.4]], [[24, 1], [26.4, 4.2]], [[27.8, 0.8], [29.6, 2.2]]] as Line[]) {
      const [d, k] = near(crack, a, o);
      if (d < 0.62) return k > 0.6 ? '#d43c14' : pick(['#d43c14', '#ff7a1c', '#ffb02e'], heat);
    }
    if (wide - o < 1.05) return up(s) ? '#8f5648' : '#2a1a20';
    return up(s) ? '#54333a' : '#38222b';
  },
  air: (t) => motes(t, 5, 1, (age, i) => ({ a: 21 + i * 2.6, s: i % 2 ? 3.5 : -3.5, x: sin(age * 4 + i * 2) * 1.8, y: -age * 10, color: pick(['#fff3b0', '#ffb02e', '#ff5a1c', '#7a2a24'], age) })),
};

/** Vidro de vulcão, lascado para um rei: farpas para trás, colar de ouro e jade, e um brilho que corre pelo fio. */
const obsidian: Head = {
  from: 19,
  slim: 1.35,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    if (a > 15 && a < 20.4 && o < (a > 16.2 && a < 19.2 ? 2.4 : 1.7)) return a > 17 && a < 18.4 ? (up(s) ? '#6ff0b8' : '#1f9f78') : up(s) ? '#ffdf7a' : '#b8781e';
    const outer = max(height([[18.4, 5.9], [22, 5], [24.4, 3.5]], a), height([[23, 4.6], [26, 3.7], [28, 2.5]], a), height([[20.4, 1.7], [22, 2.6], [28, 2.5], [34.4, 0.5]], a));
    const hole = a < 21.8 && o < 5.9 - (a - 18.4) * 0.05 && o > 1.7 && o < 5.6 - (a - 18.4) * 1.15 ;
    const hole2 = a >= 22.6 && a < 24.6 && o > 3.4 && a - 22.6 < (4.9 - o) * 0.9 && outer > 4;
    if (o >= outer || hole || hole2) return;
    const gleam = mod(a - o * 0.8 - t * 14 + 2, 28) < 1.7;
    if (gleam) return '#ffffff';
    if (outer - o < 1) return up(s) ? '#a08fd6' : '#4d3f78';
    if (o < 0.9) return up(s) ? '#5c4a94' : '#0f0c18';
    return up(s) ? '#2c2444' : '#17122a';
  },
  charm: { at: 14.4, rows: ['g', 'gG', 'gG', 'G', 'Gr', 'r'], colors: { g: '#4fd08a', G: '#1f8f68', r: '#d8343c' } },
};

/** A pedra da coroa: quem a usava caiu, e as garras de prata nunca a soltaram. */
const diamond: Head = {
  from: 16,
  slim: 1.35,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    // A coroa: aro com rubis e as pontas viradas para a frente, segurando a pedra.
    if (a > 14 && a < 17 && o < 4) return a < 15 ? (up(s) ? '#fff0a8' : '#c98a24') : o > 1.4 && o < 2.8 ? '#e2323e' : up(s) ? '#f7cf4e' : '#b8781e';
    const spike = a >= 17 && a < 21.6 && abs(o - 3.6 - (a - 17) * 0.42) < 1.15 - (a - 17) * 0.17;
    if (spike) return up(s) ? '#ffe489' : '#c98a24';
    if (a >= 13 && a <= 14 && o < 1.4) return '#8f5f24';
    const wide = height([[17, 1.6], [23, 5], [24.2, 5], [34.4, 0.5]], a);
    if (o >= wide || a < 17) return;
    const sparkle = floor(mod(t * 4, 8));
    if (a < 23) return o < (a - 17) * 0.36 ? (up(s) ? '#c4ecf8' : '#8fcbe2') : up(s) ? '#8fcbe2' : '#4f93bd';
    if (wide - o < 1) return up(s) ? '#ffffff' : '#4f93bd';
    // Facetas: mesa no meio, planos claros e escuros em volta.
    if (a < 24.2) return '#ffffff';
    if (o < (31 - a) * 0.3) return sparkle === 1 && o < 1 && a < 26.4 ? '#ffc4ee' : sparkle === 5 && a > 26 && a < 28 ? '#fff2a8' : up(s) ? '#f2fdff' : '#b9e4f2';
    return up(s) ? '#b9e4f2' : '#76b6d6';
  },
  air: (t) => {
    const k = mod(t, 1);
    if (k > 0.4) return [];
    const big = k > 0.1 && k < 0.3;
    return (big ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]] : [[0, 0]]).map(([x, y]) => ({ a: 24, s: -3.6, x: x!, y: y!, color: '#ffffff' }));
  },
};

/** Lutou em todas as guerras: partiu-se uma vez, e a emenda é de ouro. O estandarte já não diz de quem era. */
const iron: Head = {
  from: 16,
  slim: 1.4,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    // As asas do encaixe, que seguravam a lança do outro.
    const [wing, k] = near([[17.4, 1.4], [16.8, 3.8], [18, 5.9], [19.6, 6.6]], a, o);
    if (wing < 1.05 - 0.45 * k) return up(s) ? (k > 0.72 ? '#ffffff' : '#b5bfc9') : '#4b5361';
    if (a > 14 && a < 20.8 && o < (a < 15 || a > 19.8 ? 2.2 : 1.7)) return a < 15 || a > 19.8 ? (up(s) ? '#d9e0e6' : '#5b6472') : a > 17 && a < 18 && o < 1 ? '#eef3f6' : up(s) ? '#8a94a3' : '#3f4653';
    const wide = height([[20.6, 1.8], [22.4, 4.6], [24.4, 4.7], [30, 3], [34.4, 0.5]], a);
    if (a < 20.6 || o >= wide) return;
    // Partiu-se bem aqui; quem a refez encheu a fenda de ouro.
    const crack = min(abs(a - 28.6 + o * 0.7), near([[26.9, 2.4], [24.6, 2.9], [23.4, 4.2]], a, o)[0]);
    if (crack < 0.6) return pulse(t, 0.5, -o / 8) > 0.7 ? '#fffbe0' : up(s) ? '#ffcf4a' : '#dc9a24';
    if (wide - o < 1.05) return up(s) ? '#ffffff' : '#5b6472';
    if (a < 25.6 && o < 1) return '#3f4653';
    return up(s) ? '#c9d2da' : '#8792a2';
  },
  charm: { at: 14.4, rows: ['rrR', 'rrR', 'rrR', 'rRR', 'rR.', 'r.R', '..R'], colors: { r: '#c8323c', R: '#7a1c30' } },
};

/** O sol do templo: raios em volta de um olho de rubi, que de vez em quando pisca. */
const gold: Head = {
  from: 16,
  slim: 1.3,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    const [r, angle] = [hypot(a - 19.6, o), Math.atan2(o, a - 19.6)];
    if (r < 3.9) return r > 2.8 ? (up(s) ? '#fff0a8' : '#c98a24') : '#7a3f12';
    const wave = height([[22.6, 3], [30.6, 2.1], [34.4, 0.6]], a) + (a < 31.8 ? 1.05 * sin((a - 23.2) * 1.5) : 0);
    if (a > 22 && o < wave) {
      if (o < 1 && a < 28.6) return up(s) ? '#a8701c' : '#7a3f12';
      if (mod(a - t * 12, 24) < 1.2) return '#ffffff';
      return wave - o < 0.95 ? (up(s) ? '#fff0a8' : '#c98a24') : up(s) ? '#f7cf4e' : '#dca32c';
    }
    // Raios: um comprido e um curto, girando a luz.
    const ray = mod(angle / (PI / 6) + 0.5, 2);
    const long = ray < 1 ? 6.7 : 5.5;
    const slim = abs(mod(ray, 1) - 0.5) * r * (PI / 6);
    if (angle > 0.6 && r < long && slim < 0.95 * (1 - (r - 3.9) / (long - 3.4)) + 0.25) return ray < 1 ? (up(s) ? '#ffdf7a' : '#dca32c') : '#c98a24';
    return undefined;
  },
  sprite: (t) => {
    const k = mod(t, 4);
    const shut = k > 3.5 && k < 3.7;
    const half = k > 3.4 && k < 3.8;
    return {
      at: 19.6, rows: shut ? ['....', 'GGGG', 'gggg', '....'] : half ? ['GGGG', 'wRKw', 'gggg', '....'] : ['.ww.', 'wRKw', 'wKRw', '.ww.'],
      colors: { w: '#fff6dc', R: '#ff5a5a', K: '#8f1226', G: '#ffdf7a', g: '#c98a24' },
    };
  },
};

/** Caiu do céu em pedaços, e os pedaços ainda querem se juntar: flutuam em volta do que veio dentro. */
const meteor: Head = {
  from: 17,
  slim: 1.35,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    const beat = pulse(t, 1);
    const rock = (rim: boolean, x: number, y: number) => rim ? (up(s) ? '#a79cc4' : '#3c3650') : mod(x * 1.7 + y * 2.3, 4.2) < 1 ? '#1c1828' : up(s) ? '#5a5270' : '#322c44';
    // Garras de ferro celeste.
    const [claw, k] = near([[16.4, 1.2], [16.8, 3.6], [19, 5.4], [22, 5.5], [24.4, 4.2]], a, o);
    const thick = 1.55 - 1 * k;
    if (claw < thick) return rock(claw > thick - 0.7 && o > height([[16.4, 2], [16.8, 3.6], [19, 5.4], [22, 5.5], [24.4, 4.2]], a), a, o);
    if (a > 14.6 && a < 17.2 && o < 2.1) return rock(o > 1.2, a, o);
    const core = hypot(a - 20.4, o);
    if (core < 2.5 + beat * 0.5) return core < 1.2 ? '#ffffff' : core < 2 ? '#b8ffe2' : pick(['#1f9f78', '#3fe0a4', '#7ff5c8'], beat);
    // A lâmina, solta em dois pedaços.
    const drift = 0.35 * sin(t * PI * 2);
    const b1 = height([[24.6, 0.9], [26, 3.3], [28.6, 2.7], [29.2, 2]], a - drift);
    if (o < b1) return o < 0.9 && a < 28 ? pick(['#1f9f78', '#3fe0a4', '#b8ffe2'], beat) : rock(b1 - o < 1, a, o);
    const b2 = height([[30.2, 1.9], [34.4, 0.5]], a);
    if (o < b2) return rock(b2 - o < 1 && a < 33, a, o);
    if (a > 29 && a < 30.4 && o < 0.8) return '#3fe0a4';
    if (hypot(a - 27.6 + drift * 2, o - 5.4) < 0.85 || hypot(a - 14.4 - drift * 2, o - 4.2) < 0.95) return up(s) ? '#8d84aa' : '#3c3650';
    return undefined;
  },
  air: (t) => motes(t, 4, 2, (age, i) => ({ a: 14 + i * 5, s: (i % 2 ? 6 : -6) * (1 - age), x: 0, y: 0, color: pick(['#7ff5c8', '#b8ffe2', '#ffffff'], age) })),
};

/** O espeto simples, igual ao do protótipo: um galho apontado à faca. */
const stick: Head = {
  from: 27,
  slim: 1,
  shape(a, o, s) {
    if (o > 1 || a < 27 || a >= 34) return;
    return up(s) ? (a < 33 ? '#f0d2a0' : undefined) : a < 28 ? '#6b4329' : '#cfa068';
  },
};

/** A lança do rei dos pinguins: uma coroa aberta em volta de um rubi, com uma lâmina só no meio. */
const royal: Head = {
  from: 15,
  slim: 1.25,
  shape(a, o, s, t) {
    if (pastTip(a, o)) return;
    const lit = up(s);
    // O aro, com rubis miúdos.
    if (a > 13.6 && a < 16.2 && o < 3) return o > 2 ? (lit ? '#fff0b0' : '#8a4a18') : a > 14.4 && a < 15.4 && o < 1.4 ? '#d8344a' : lit ? '#f0be48' : '#a8621c';
    // Dois bicos da coroa, compridos, virados para a frente.
    const [horn, k] = near([[16.6, 2.4], [18.8, 5.3], [22.4, 6.1], [27.6, 5]], a, o);
    const thick = 2.1 - 1.45 * k;
    if (horn < thick) return horn > thick - 0.75 ? (lit ? '#fff0b0' : '#6e3212') : lit ? '#f0be48' : '#c8862a';
    // Dois curtos, para trás: a mão de um rei não escorrega.
    const [spur, j] = near([[17.4, 4.6], [14.6, 6.6], [12.8, 7]], a, o);
    if (spur < 1.25 - 0.85 * j) return lit ? '#f0be48' : '#8a4a18';
    // O engaste do rubi.
    const seat = height([[16.2, 2.6], [19.6, 4.6], [23, 2.2]], a);
    if (o < seat) return seat - o < 0.95 ? (lit ? '#fff0b0' : '#8a4a18') : '#5a1420';
    // A lâmina, larga e clara, com um brilho que sobe devagar.
    const blade = height([[22.8, 1.7], [25.4, 3.5], [30.4, 2.5], [34.4, 0.55]], a);
    if (o < blade) {
      if (mod(a - t * 9, 27) < 1.1) return '#ffffff';
      if (o < 0.9 && a < 30) return lit ? '#c8862a' : '#8a4a18';
      return blade - o < 0.95 ? (lit ? '#ffffff' : '#c8862a') : lit ? '#ffe9a0' : '#f0be48';
    }
    return undefined;
  },
  sprite: (t) => ({
    at: 19.6, rows: ['.RR.', 'RwRr', 'RRrr', '.rr.'],
    colors: { R: pick(['#d8344a', '#ff5a5a', '#d8344a'], pulse(t, 0.35)), r: '#8f1226', w: '#ffd0d0' },
  }),
};

// ---------------------------------------------------------------- cabos
/**
 * Cabo deitado: a linha de cima, a de baixo e os enfeites, em seis linhas com o eixo entre a 2 e a 3.
 * Cores: escuro, sombra, meio, claro, brilho e dois detalhes (`oabcwxy`); depois, as extras de cada um (`ABCDE`).
 */
const LETTERS = 'oabcwxyABCDE';
/** Quanto o cabo passa para trás do começo da lança de hoje: ela cresce só do lado do punho, e o alcance não muda. */
export const TAIL = 7;
const shaft = (colors: string, top: string, low: string, deco: Shaft['deco'], glow?: Shaft['glow']): Shaft => ({ colors, top, low, deco, glow });

const HOT = ['#d43c14', '#ff7a1c', '#ffb02e', '#ffe27a'];
const STAR = ['#1f7f68', '#3fd6a0', '#8ff5cc'];

export const MATERIALS: Material[] = [
  { key: 'bambu', name: 'Bamboo', density: 0.7, story: 'Cut green, hardened in fire. Still sprouting.', head: bamboo,
    shaft: shaft('#33502b #55793a #7fa34a #a9c766 #dceba0 #4d8a3a #8cc152 #d9b46a #a87a3a', 'bccccwo', 'abbbbco', [[1, 7, 'x'], [0, 8, 'yx'], [2, 2, 'ABAB'], [3, 2, 'BABA'], [1, 3, 'A'], [4, 4, 'B'], [3, 15, 'o.o.o']]) },
  { key: 'fenix', name: 'Phoenix feather', density: 0.75, story: 'It fell burning and never went out.', head: phoenix,
    shaft: shaft('#7a1f1c #b8321f #ea6a22 #f8a72c #ffe489 #f04a26 #ffcf4a #5ae0d0 #1f8fa0', 'cccw', 'bbbc', [[1, 1, 'a.b.a.b'], [0, 0, 'a.a.a'], [4, 0, 'aabab.a'], [5, 0, 'a.a'], [2, 9, 'A'], [3, 9, 'B'], [2, 11, 'A'], [3, 11, 'B']]) },
  { key: 'espinha', name: 'Fishbone', density: 0.8, story: 'A swordfish. The hook of whoever lost it is still there.', head: swordfish,
    shaft: shaft('#6d6a78 #9b97a0 #cfcabb #ece7d6 #ffffff #b9b3a6 #8b8791 #d8343c #9c2036', 'cwcb', 'babo', [[1, 1, 'c..c...c'], [0, 0, 'x..x...x'], [4, 1, 'x..x...x'], [5, 0, 'y..y...y'], [2, 11, 'A.A.A'], [3, 11, '.B.B.'], [1, 17, 'c'], [0, 16, 'x'], [4, 17, 'x'], [5, 16, 'y']]) },
  { key: 'gelo', name: 'Ice crystal', density: 0.85, story: 'Froze in a single winter, with a small berry inside.', head: ice,
    shaft: shaft('#3f74a6 #5fa0cc #93cfe8 #c6eef8 #ffffff #4b8abb #e4fbff', 'ccwcccbw', 'abbbaabb', [[1, 5, 'c'], [0, 4, 'w'], [1, 13, 'cw'], [4, 9, 'a'], [5, 8, 'b'], [1, 0, 'w'], [4, 0, 'b'], [4, 17, 'a'], [5, 16, 'b'], [1, 19, 'c']]) },
  { key: 'osso', name: 'Bone', density: 0.9, story: 'The jaw of an old wolf. What it bites, it keeps.', head: bone,
    shaft: shaft('#75654f #a8957a #d8c9a8 #f0e6cc #fffdf2 #8d7b62 #c1b08e #b8303a #4a3222 #7a5236', 'cccccccwcccc', 'abbbbbbbbbba', [[1, 0, 'cc'], [4, 0, 'aa'], [2, 4, 'A.A.A'], [3, 5, 'A.A'], [2, 9, 'CBCB'], [3, 9, 'BCBC'], [1, 18, 'cc'], [4, 18, 'aa'], [2, 15, 'x'], [3, 16, 'x']]) },
  { key: 'chifre', name: 'Horn', density: 0.95, story: 'From the leader of the herd. The gold was a gift, the mane is its own.', head: horn,
    shaft: shaft('#38261c #5e4029 #8f6840 #c09a66 #e8d2a2 #4a3222 #f6ead0 #ffe07a #c98a24', 'bcbbo', 'aabao', [[1, 2, 'b....b....b'], [2, 0, 'A'], [3, 0, 'B'], [2, 13, 'A'], [3, 13, 'B'], [2, 5, 'y'], [3, 6, 'w']]) },
  { key: 'madeira', name: 'Wood', density: 1, story: 'The first one. Carved by knife, with a strip of the scarf.', head: wood,
    shaft: shaft('#4a2c1e #6b4329 #a8744a #c9955f #f0d2a0 #cfa068 #f0d2a0 #8cc152', 'bbbbbbbcbbbbbbbbbcbb', 'aaaaaaaaaaoaaaaaaaaa', [[1, 6, 'b'], [0, 5, 'A'], [2, 11, 'w.w.w'], [3, 12, 'o.o'], [2, 0, 'c'], [2, 18, 'a'], [3, 17, 'oo'], [4, 18, 'a']]) },
  { key: 'ametista', name: 'Amethyst', density: 1.05, story: 'An ugly stone outside. It split, and the color was within.', head: amethyst,
    shaft: shaft('#3a1f5c #5f3591 #8d57c4 #bd8de6 #f0d8ff #4c2876 #d9b3f5 #dfe4f0 #8087a6', 'bbcwbb', 'aabbao', [[1, 3, 'c'], [0, 2, 'w'], [4, 9, 'a'], [5, 10, 'b'], [2, 6, 'A'], [3, 6, 'B'], [2, 13, 'A'], [3, 13, 'B'], [2, 0, 'A'], [3, 0, 'B']]) },
  { key: 'coral', name: 'Coral', density: 1.1, story: 'A whole reef. The anemone still feels the tide.', head: coral,
    shaft: shaft('#7c2338 #b03a48 #e2605a #f5907c #ffd0bc #94293e #ffb49e #5fe0c8 #ffcf4a', 'bcbbcb', 'abaaba', [[1, 2, 'b'], [0, 1, 'y'], [1, 8, 'b'], [0, 9, 'y'], [4, 5, 'a'], [5, 4, 'y'], [4, 12, 'a'], [5, 13, 'y'], [1, 5, 'B'], [2, 4, 'BBB'], [3, 4, 'B.B']]) },
  { key: 'concha', name: 'Shell', density: 1.15, story: 'The snail points. The fan keeps a pearl.', head: shell,
    shaft: shaft('#7a5a72 #a87f97 #dcb0ba #f3d6d2 #ffffff #8a6a9a #a8d8d0 #f3ecff #c9c4e8', 'cccwc', 'bbbab', [[1, 4, 'A..A..A'], [4, 4, 'B..B..B'], [2, 0, 'A'], [3, 0, 'B'], [2, 2, 'y'], [3, 2, 'y'], [2, 12, 'y'], [3, 12, 'y'], [1, 16, 'A'], [4, 16, 'B'], [2, 19, 'y'], [3, 19, 'y']]) },
  { key: 'pedra', name: 'Stone', density: 1.2, story: 'A shard of an ancient stone. The mark still glows.', head: stone,
    shaft: shaft('#3e3c44 #5e5b63 #85818a #aaa6ab #d2cfcf #8a5a34 #d6a765 #9cc25a #5b8a3e', 'cbbcbbbcb', 'abaabaoab', [[2, 8, 'xyxyx'], [3, 8, 'yxyxy'], [1, 1, 'AA'], [2, 0, 'BAB'], [4, 5, 'B'], [3, 4, 'BA'], [5, 5, 'B'], [2, 16, 'A'], [1, 17, 'A'], [3, 18, 'B'], [4, 19, 'B']]) },
  { key: 'pyro', name: 'Pyro ore', density: 1.25, story: 'It never cooled. Fire runs beneath the crust.', head: pyro,
    shaft: shaft('#241a1c #43292a #6b3a30 #ff7a1c #ffe27a #d43c14 #ffb02e #7d7f90 #3f4152', 'bbcwcbbx', 'aaaxaoac', [[1, 3, 'b'], [4, 11, 'a'], [2, 0, 'A'], [3, 0, 'B'], [2, 7, 'A'], [3, 7, 'B'], [1, 7, 'A'], [4, 7, 'B']], { c: HOT, w: HOT, x: HOT }) },
  { key: 'obsidiana', name: 'Obsidian', density: 1.3, story: 'Volcano glass, chipped for a king no one remembers.', head: obsidian,
    shaft: shaft('#0f0c18 #1f1a2e #37304e #6a5f8c #d5ccf2 #2a2340 #9a8cc4 #ffdf7a #b8781e #4fd0a0', 'bbbcwbbb', 'aoaaaaoa', [[2, 0, 'A'], [3, 0, 'B'], [2, 3, 'ACA'], [3, 3, 'BCB'], [2, 12, 'A'], [3, 12, 'B'], [4, 8, 'o']]) },
  { key: 'diamante', name: 'Diamond', density: 1.35, story: 'The stone of a crown. Its wearer fell; it did not.', head: diamond,
    shaft: shaft('#4e7f9c #86b8cc #bfe6ee #e6fbff #ffffff #6a9db8 #ffd9f0 #dfe4f0 #8087a6', 'cwccwb', 'abbabx', [[2, 0, 'AA'], [3, 0, 'BB'], [1, 6, 'cwc'], [4, 6, 'aba'], [2, 11, 'A'], [3, 11, 'B'], [2, 3, 'y'], [2, 17, 'A'], [3, 17, 'B'], [2, 15, 'y']]) },
  { key: 'ferro', name: 'Iron', density: 1.4, story: 'Every war. It broke once, and the mend is gold.', head: iron,
    shaft: shaft('#2c313c #4b5361 #747e8d #a3adb9 #e8eef2 #3a404d #c9d2da #7a4a34 #4a2c28 #b5633a', 'cccccccwcccc', 'aaaaaaaaaaaa', [[1, 0, 'bb'], [4, 0, 'oo'], [2, 6, 'ABABAB'], [3, 6, 'BABABA'], [2, 3, 'C'], [3, 13, 'C'], [2, 14, 'C'], [1, 17, 'b'], [2, 17, 'y'], [3, 17, 'b'], [4, 17, 'o']]) },
  { key: 'ouro', name: 'Gold', density: 1.45, story: 'The sun of the temple. Now and then, the eye blinks.', head: gold,
    shaft: shaft('#6e4312 #a8701c #dca32c #f7cf4e #fff3b0 #b22c3a #ffdf7a #2f5fc4 #1d3a86', 'ccwccccb', 'abbbbaab', [[1, 0, 'cc'], [4, 0, 'aa'], [2, 4, 'A'], [3, 4, 'B'], [2, 6, 'x'], [3, 6, 'x'], [2, 8, 'A'], [3, 8, 'B'], [1, 6, 'c'], [4, 6, 'a'], [3, 11, 'o.o'], [2, 16, 'A'], [3, 16, 'B'], [2, 18, 'x'], [3, 18, 'x']]) },
  { key: 'meteorito', name: 'Meteorite', density: 1.5, story: 'It fell in pieces. They still want to join.', head: meteor,
    shaft: shaft('#17151f #2f2b3a #4e485c #7d768c #c8ffe4 #3fd6a0 #8ff5cc', 'bcbbxbbb', 'aoaaxaoa', [[1, 1, 'bb'], [4, 6, 'aa'], [1, 10, 'b'], [3, 9, 'x'], [2, 13, 'x']], { x: STAR }) },
  // Todo pinguim faz o seu.
  { key: 'espeto', name: 'Stick', density: 1, story: 'A branch and a knife. Every penguin makes one.', head: stick,
    shaft: { ...shaft('#4a2c1e #6b4329 #a8744a #c9955f #f0d2a0 #cfa068', 'bbbbbbbbbbbbbbcbbbbbbbbbcbbbbbbbbb', 'aaaaaaaaaaaaaaaaaaoaaaaaaaaoaaaaaa', [[1, 13, 'b']]), short: true } },
  // Só existe uma, e tem dono.
  { key: 'rei', name: 'King', density: 1.55, story: 'It belonged to every king. It changes hands only one way.', head: royal,
    shaft: shaft('#4a1a1a #8a4a18 #c8862a #f0be48 #fff0b0 #8f1d2c #d8344a #ffdf7a #a8621c', 'cwyxccyx', 'yxbbyxba', [[1, 0, 'cc'], [4, 0, 'aa'], [2, 0, 'A'], [3, 0, 'B'], [1, 7, 'c'], [4, 7, 'a'], [2, 7, 'A'], [3, 7, 'B'], [1, 15, 'c'], [4, 15, 'a'], [2, 15, 'A'], [3, 15, 'B']]) },
];

// ---------------------------------------------------------------- desenho

const shaftColor = (m: Shaft, a: number, s: number, t: number): Color => {
  const row = floor(s + 3);
  const col = floor(a + TAIL);
  if (row < 0 || row > 5 || col < 0 || (m.short && a < 0)) return;
  let c = row === 2 ? m.top[col % m.top.length] : row === 3 ? m.low[col % m.low.length] : undefined;
  for (const [r, from, text] of m.deco) {
    const d = r === row ? text[col - from] : undefined;
    if (d && d !== '.') c = d;
  }
  if (!c) return;
  const hot = m.glow?.[c];
  return hot ? pick(hot, pulse(t, 1, -a / 11)) : m.colors.split(' ')[LETTERS.indexOf(c)];
};

/** Cor da ponta num lugar da lança, já com as laterais apertadas. */
export const headColor = (head: Head, a: number, s: number, t: number): Color => {
  const o = abs(s);
  const wide = o < 1 ? o : 1 + (o - 1) * head.slim;
  return wide < 7.6 ? head.shape(a, wide, Math.sign(s) * wide, t) : undefined;
};

/** A lança com o cabo de um material e a ponta de outro: pixels em volta do meio dela. */
export function spearPixels(handle: Material, tip: Material, angle: number, t: number, extras = true): [number, number, string][] {
  const HALF = 17;
  const [dx, dy] = [Math.cos(angle), sin(angle)];
  const upright = dx > -1e-6 ? 1 : -1;
  const out = new Map<string, [number, number, string]>();
  const put = (x: number, y: number, c: string) => out.set(`${x},${y}`, [x, y, c]);
  const { head } = tip;
  const place = (a: number, s: number): [number, number] => [dx * (a - HALF) - dy * s * upright, dy * (a - HALF) + dx * s * upright];
  if (extras && head.charm) {
    const { at, rows, colors } = head.charm;
    // Em pé, o enfeite cai ao lado do cabo, e não atrás dele.
    const [cx, cy] = place(at, abs(dx) < 0.5 ? 1.8 : 0);
    rows.forEach((row, y) => {
      const sway = Math.round(sin(t * PI * 2 - y * 0.5) * (y / rows.length) * 1.2);
      [...row].forEach((c, x) => colors[c] && put(Math.round(cx - 0.5) + x + sway, Math.round(cy) + 1 + y, colors[c]!));
    });
  }
  const reach = HALF + TAIL + 3;
  for (let y = -reach; y <= reach; y++) {
    for (let x = -reach; x <= reach; x++) {
      const a = (x + 0.5) * dx + (y + 0.5) * dy + HALF;
      const s = Math.round(((y + 0.5) * dx - (x + 0.5) * dy) * upright * 1e6) / 1e6;
      const c = (a > 9 ? headColor(head, a, s, t) : undefined) ?? (a < head.from ? shaftColor(handle.shaft, a, s, t) : undefined);
      if (c) put(x, y, c);
    }
  }
  const sprite = head.sprite?.(t);
  if (sprite) {
    const n = sprite.rows.length;
    const [fx, fy] = [Math.round(dx * (sprite.at - HALF) - n / 2), Math.round(dy * (sprite.at - HALF) - n / 2)];
    sprite.rows.forEach((row, y) => [...row].forEach((c, x) => sprite.colors[c] && put(fx + x, fy + y, sprite.colors[c]!)));
  }
  if (extras) for (const m of head.air?.(t) ?? []) {
    const [mx, my] = place(m.a, m.s);
    const [x, y] = [floor(mx + m.x), floor(my + m.y)];
    if (!out.has(`${x},${y}`) || head === diamond) put(x, y, m.color);
  }
  return [...out.values()];
}
