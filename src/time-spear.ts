/**
 * Lança do tempo, do Skraev: chifres brancos de ponta turquesa em volta do astro roxo e uma lâmina de prata em dois
 * andares. É uma forma, não uma grade de pixels, para o recorte da lâmina aparecer igual em qualquer direção.
 * `at` conta do cabo à ponta, de 0 a 34, e `off` é a distância do eixo: os dois lados são sempre iguais.
 */
type Line = readonly (readonly [at: number, off: number])[];

const HORN: Line = [[11.2, 2.2], [12, 4.2], [14.4, 5.1], [17, 4.6]];
/** A parte de baixo da lâmina, que afunila até o astro, e a de cima; entre as duas fica o recorte. */
const LOWER: Line = [[17, 1.2], [19.2, 3.1], [21, 2.8]];
const UPPER: Line = [[22.4, 3.45], [24.6, 2.65], [30, 2.1], [34.4, 0.5]];
const NECK = 1;

const WHITE = '#ffffff';
const PALE = '#eef4fa';
const SILVER = '#d3deea';
const STEEL = '#a3b4c8';
const ICE = { tip: '#e0fffb', light: '#8ff5ee', mid: '#45dfe0', dark: '#1fb5bd' };

/** O astro, sempre de frente; só ele é roxo. */
export const TIME_ORB = {
  at: 14.8,
  rows: ['.qq.', 'qpqP', 'qqPP', '.PQ.'],
  colors: { p: '#f0c8ff', q: '#c77bff', P: '#9a3df0', Q: '#5a1fa8' },
};

/** Altura da linha em `at`, ou -1 fora dela. */
function height(line: Line, at: number): number {
  for (let i = 1; i < line.length; i++) {
    const [a, from] = line[i - 1]!;
    const [b, to] = line[i]!;
    if (at >= a && at <= b) return from + ((to - from) * (at - a)) / (b - a);
  }
  return -1;
}

function horn(at: number, off: number): string | undefined {
  let [near, t] = [9, 0];
  const parts = HORN.length - 1;
  for (let i = 0; i < parts; i++) {
    const [ax, ay] = HORN[i]!;
    const [bx, by] = HORN[i + 1]!;
    const k = Math.max(0, Math.min(1, ((at - ax) * (bx - ax) + (off - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    const d = Math.hypot(at - ax - k * (bx - ax), off - ay - k * (by - ay));
    if (d < near) [near, t] = [d, (i + k) / parts];
  }
  if (near >= 0.95 - 0.3 * t) return undefined;
  const inner = off < height(HORN, at);
  if (t < 0.38) return inner ? STEEL : WHITE;
  if (t > 0.5) return inner ? ICE.dark : ICE.light;
  return inner ? ICE.mid : ICE.tip;
}

function blade(at: number, off: number): string | undefined {
  if (at > 34.4 || (at > 33.6 && off > 0.6)) return undefined;
  const root = UPPER[0]![0];
  const wide = height(UPPER, Math.max(at, root));
  if (at + off * 0.1 >= root && off < wide && (at >= root || off > NECK - 0.2)) {
    if (at > 32) return ICE.tip;
    if (wide - off < 1.1) return at < 25.5 ? ICE.mid : ICE.light;
    return off < 1 ? STEEL : off < 1.8 && at > 24 ? PALE : SILVER;
  }
  const low = height(LOWER, at);
  if (at < 21 && off < low) return low - off < 1.1 ? WHITE : off < 1 ? STEEL : SILVER;
  return at >= 17 && at < root + 1 && off < NECK ? STEEL : undefined;
}

/** Cor da lança em um ponto; `side` é negativo do lado de cima, o da luz. */
export function timeSpear(at: number, side: number): string | undefined {
  const off = Math.abs(side);
  if (at < 0 || off > 6.5) return undefined;
  const top = blade(at, off) ?? horn(at, off);
  if (top) return top;
  if (at > 10 && at < 12.6 && off < 1.2) return SILVER;
  if (at > 10.6 || off >= 1) return undefined;
  if (at < 2 || (at >= 3.6 && at < 4.7) || (at >= 7 && at < 8.1)) return ICE.mid;
  return side > 1e-6 ? '#2c2f5e' : '#40467f';
}
