/**
 * Lanças desenhadas por forma, não por grade de pixels: os dois lados são iguais em qualquer direção.
 * `at` conta do cabo à ponta, de 0 a 34, e `off` é a distância do eixo; `side` é negativo do lado de cima.
 */
export type Line = readonly (readonly [at: number, off: number])[];

/** Altura da linha em `at`, ou -1 fora dela. */
export function height(line: Line, at: number): number {
  for (let i = 1; i < line.length; i++) {
    const [a, from] = line[i - 1]!;
    const [b, to] = line[i]!;
    if (at >= a && at <= b) return from + ((to - from) * (at - a)) / (b - a);
  }
  return -1;
}

/** Distância de um ponto à linha e, de 0 a 1, em que parte dela ele está. */
export function nearest(line: Line, at: number, off: number): [near: number, t: number] {
  let [near, t] = [Infinity, 0];
  const parts = line.length - 1;
  for (let i = 0; i < parts; i++) {
    const [ax, ay] = line[i]!;
    const [bx, by] = line[i + 1]!;
    const k = Math.max(0, Math.min(1, ((at - ax) * (bx - ax) + (off - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    const d = Math.hypot(at - ax - k * (bx - ax), off - ay - k * (by - ay));
    if (d < near) [near, t] = [d, (i + k) / parts];
  }
  return [near, t];
}

/** O último pixel da ponta é um só: sem isso, na diagonal ela terminaria torta. */
export const pastTip = (at: number, off: number) => at < 0 || at > 34.4 || (at > 33.6 && off > 0.6);

const CARROT: Line = [[22, 3.3], [24.4, 3.2], [27, 2.4], [30.4, 1.6], [34.4, 0.5]];
const SCARF: Line = [[17.2, 1.4], [14.6, 2.6], [12, 4.2]];
const TWIG: Line = [[7.4, 1], [6.2, 2.2]];

/** Lança do boneco de neve: galho, cachecol e uma cenoura por lâmina, saindo da bola de neve. */
export function snowSpear(at: number, side: number): string | undefined {
  const off = Math.abs(side);
  if (off > 6 || pastTip(at, off)) return undefined;
  const ball = Math.hypot(at - 20, off);
  if (ball < 3.95) return ball > 2.7 && at < 19.4 ? '#c9d6ea' : '#ffffff';
  const carrot = height(CARROT, at);
  if (off < carrot) {
    const edge = carrot - off < 1.1 && off >= 1;
    // Dois riscos nas bordas, como na casca.
    if (edge) return at < 25.4 || (at > 27.4 && at < 28.6) ? '#c25a14' : '#f08a24';
    return off < 1.2 || at > 30 ? '#ffb04a' : '#f59a34';
  }
  const [near, t] = nearest(SCARF, at, off);
  if (near < 1.05 - t * 0.2) return t > 0.62 ? '#9c2036' : '#e23c48';
  if (at > 15.4 && at < 18 && off < 1.6) return '#e23c48';
  if (at < 17 && off < 1) return side > 1e-6 ? '#6b4329' : at > 11 && at < 12 ? '#c9955f' : '#a8744a';
  return nearest(TWIG, at, off)[0] < 0.45 ? '#a8744a' : undefined;
}

const CRYSTAL: Line = [[20, 1], [21.4, 3.6], [22.8, 4.3], [24.6, 3], [26.2, 1.8], [28, 1.45], [34.4, 1.2]];
const LEAF: Line = [[13.8, 1.2], [12, 2.4], [10.2, 4.2]];

/** Lança da rosa gélida, do urso: folhas e cristal de gelo; a rosa vai por cima, sempre de frente. */
export function roseSpear(at: number, side: number): string | undefined {
  const off = Math.abs(side);
  if (off > 6 || pastTip(at, off)) return undefined;
  const wide = height(CRYSTAL, at);
  if (off < wide) {
    if (at > 32.4) return off < 0.6 ? '#c9f0ff' : '#7cccf4';
    if (at > 26.2) return off < 0.6 ? '#ffffff' : '#c9f0ff';
    if (wide - off < 1.1) return at < 22 ? '#1b3a78' : '#3d8fd6';
    return off < 1 ? '#ffffff' : off < 2 ? '#c9f0ff' : '#7cccf4';
  }
  const [near, t] = nearest(LEAF, at, off);
  if (near < 0.95 - t * 0.2) return t > 0.7 ? '#3d8fd6' : t > 0.3 ? '#7cccf4' : '#c9f0ff';
  if (at > 20.4 || off >= 1) return undefined;
  if (at < 2) return at < 1 ? '#ffffff' : '#7cccf4';
  if (at >= 5 && at < 7) return '#7cccf4';
  return side > 1e-6 ? '#231c44' : '#5a4f86';
}

/** Cabo de 2 pixels, claro em cima e escuro embaixo, com ponteira e anéis. */
function shaft(at: number, side: number, end: number, [top, low, cap, ring]: readonly [string, string, string, string], rings: readonly number[]): string | undefined {
  if (at > end || Math.abs(side) >= 1) return undefined;
  if (at < 2) return cap;
  if (rings.some((from) => at >= from && at < from + 1.1)) return ring;
  return side > 1e-6 ? low : top;
}

const BONE = ['#fffaf0', '#efe2c6', '#c9b48c'] as const;
const GUM = ['#a8ffd8', '#2fd6a0', '#17a67c'] as const;
/** Onde começa cada dente e a altura dele. */
const TEETH: Line = [[17.6, 5], [22, 4.3], [26.4, 3.4]];
const JAW_TIP: Line = [[30.8, 1.9], [34.4, 0.5]];
const JAW_FUR: Line = [[17.6, 2], [15.4, 3.6], [12.8, 4.4]];

/** Mandíbula do lobo verde: osso com dentes virados para trás dos dois lados e a gengiva acesa no meio. */
export function jawSpear(at: number, side: number): string | undefined {
  const off = Math.abs(side);
  if (off > 6 || pastTip(at, off)) return undefined;
  if (at > 16.8 && off < 1) return at > 31 ? BONE[0] : GUM[1];
  for (const [from, high] of TEETH) {
    if (at < from - (off - 1) * 0.25 || at >= from + 4.4) continue;
    const top = high - ((at - from) * (high - 1.7)) / 4.4;
    if (off < top) return top - off < 1.05 ? BONE[0] : off >= 1.8 ? BONE[1] : BONE[2];
  }
  if (off < height(JAW_TIP, at)) return BONE[0];
  const [near, t] = nearest(JAW_FUR, at, off);
  if (near < 1.3 - 0.8 * t) return t > 0.75 ? GUM[0] : off < height(JAW_FUR, at) ? GUM[2] : GUM[1];
  if (at > 14.4 && at <= 17.2 && off < 2.2) return BONE[2];
  return shaft(at, side, 15, ['#747a96', '#4b4f6b', '#c9cddb', GUM[1]], [5, 8.6]);
}

const MASK: Line = [[13.4, 2.6], [15.4, 4.7], [19, 4.5], [21, 3.4], [22.6, 2]];
const IVORY: Line = [[20.6, 2], [23.4, 3.3], [26.6, 2.9], [34.4, 0.5]];
const FUR: Line = [[15, 4.4], [13, 5.6], [10.6, 5.2]];

/** Máscara azul do mamute, com a faixa amarela e os olhos, pelo nas pontas e lâmina de marfim. */
export function mammothSpear(at: number, side: number): string | undefined {
  const off = Math.abs(side);
  if (off > 7 || pastTip(at, off)) return undefined;
  const mask = height(MASK, at);
  if (off < mask) {
    if (at > 18.2 && at < 20.1 && off > 1.4 && off < 3) return '#120c18';
    return off < 1 ? '#f2bd42' : mask - off < 1.05 ? '#6b98ba' : '#3f658f';
  }
  const ivory = height(IVORY, at);
  if (off < ivory) return ivory - off < 1.05 ? '#fff6e2' : off < 1 ? '#b9a684' : '#e8dcc0';
  const [near, t] = nearest(FUR, at, off);
  if (near < 1.2 - 0.7 * t) return off < height(FUR, at) ? '#93402c' : '#cf7347';
  return shaft(at, side, 13.4, ['#7a5a48', '#4a3038', '#c3bccb', '#cf7347'], [4.4, 6.6, 8.8]);
}

const PLUME: Line = [[13, 1.4], [16, 3.6], [20, 5.3], [24, 5.2], [29, 3.6], [34.4, 0.5]];
/** A pedra da fênix, sempre de frente. */
export const PLUME_GEM = {
  at: 21,
  rows: ['.tt.', 'twtT', 'ttTT', '.TD.'],
  colors: { t: '#5ae0d0', w: '#e0fffb', T: '#1f8fa0', D: '#0f5a70' },
};

/** Pena da cauda da fênix: nervura clara e barbas em brasa, recortadas na borda. */
export function plumeSpear(at: number, side: number): string | undefined {
  const off = Math.abs(side);
  if (off > 6 || pastTip(at, off)) return undefined;
  const wide = height(PLUME, at);
  if (off < wide) {
    if (off < 1) return at > 14 ? '#fff6c4' : '#ffcf4a';
    if (at < 30 && off > wide - 1.9 && (at - off * 0.9) % 4.4 < 1) return undefined;
    if (at > 30.5) return '#ffcf4a';
    return wide - off < 1.2 ? '#c0301f' : wide - off < 2.4 ? '#ee5a1c' : '#ff8f24';
  }
  return shaft(at, side, 14, ['#ffcf4a', '#c9781e', '#5ae0d0', '#c0301f'], [4.6, 8.2]);
}

const MOON = { at: 19.6, radius: 6.1 };
const MOON_BLADE: Line = [[21, 1], [24, 1.75], [28, 1.6], [34.4, 0.5]];

/** Lua do lobo roxo: círculo de prata aberto na frente, mais grosso do lado do cabo, com a lâmina fina saindo pela abertura. */
export function moonSpear(at: number, side: number): string | undefined {
  const off = Math.abs(side);
  if (off > 7 || pastTip(at, off)) return undefined;
  if (off < 1 && at > 17.2 && at <= 22) return at < 20 ? '#b45cff' : '#e2b4ff';
  const [ahead, far] = [at - MOON.at, Math.hypot(at - MOON.at, off)];
  if (Math.atan2(off, ahead) > (33 * Math.PI) / 180) {
    const thick = 0.4 + 3.8 * Math.max(0, Math.min(1, 0.5 - (ahead / MOON.radius) * 0.5));
    if (far < MOON.radius && far >= MOON.radius - thick) {
      return far > MOON.radius - 1.05 ? '#ffffff' : far < MOON.radius - thick + 0.9 ? '#8d96bd' : '#c3cae4';
    }
  }
  if (off < 1 && at > 15 && at <= 22) return at < 20 ? '#b45cff' : '#e2b4ff';
  if (at > 21 && off < height(MOON_BLADE, at)) return at > 32.6 ? '#ffffff' : off >= 1 ? '#e2b4ff' : '#7a2fe0';
  return shaft(at, side, 15, ['#7a2fe0', '#3a1688', '#c3cae4', '#c3cae4'], [4.6, 8.4]);
}
