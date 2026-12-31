import type { Place } from '../world/build';
import type { Dice } from '../world/random';
import type { Painter } from './room';
import { GLOW, as, pack } from './surface';

/**
 * A sala da forja, do conceito aprovado (`plano/templo.py`): o sol de pedra com a boca do fogo, os dois pedestais, a
 * bigorna, o friso, a balança e a laje. Aqui só o que não muda; o fogo, as peças e os números são de `src/forge.ts`.
 */
export const FORGE = {
  /** Do canto da cena ao centro da forja e ao lugar de examinar; o chão fica 130 abaixo do alto dela. */
  center: 170, scale: 286, floor: 130,
  /** Distância do centro aos pedestais, e a altura do tampo deles. */
  stand: 38, top: 26,
};

const { cos, sin, PI, max } = Math;
const COLD = pack('#5d4248');
const FIGURE = ['...#....#', '..###...#', '..####..#', '..###...#', '.#####..#', '.#######.', '.####...#', '.####...#', '.####...#', '..###...#', '..#.#...#', '.##.##..#'];
const ANVIL = ['..####################', '#######################', '.######################', '....###############....', '.......#########.......', '.......#########.......', '.....#############.....', '....###############....'];
const MARK = {
  shaft: ['.....#', '....#.', '...#..', '..#...', '.#....', '#.....'],
  tip: ['..#...', '.###..', '.###..', '.###..', '..#...', '..#...'],
};

export function forge(p: Painter, m: Place, r: Dice) {
  // O canto da cena, em pixels da sala.
  const G = m.y;
  const [X, Y] = [Math.round(m.x) - FORGE.center, G - FORGE.floor];
  const CX = X + FORGE.center;
  const EX = X + FORGE.scale;
  const c = pack;
  const box = (x: number, y: number, w: number, h: number, color: string | number) => p.rect(X + x, Y + y, w, h, typeof color === 'string' ? c(color) : color);
  const at = (x: number, y: number, w: number, h: number, color: string) => p.rect(x, y, w, h, c(color));
  const W = 340;
  // O friso: uma procissão de pinguins levando lanças ao fogo.
  box(0, 50, W, 24, '#8a5248');
  box(0, 50, W, 1, '#603a3c');
  box(0, 73, W, 1, '#dcaa84');
  for (let i = 0; i < 9; i++) for (const side of [1, -1]) {
    const x = CX - side * (70 + i * 14) - 4;
    for (const [d, color] of [[1, '#6a3e3c'], [0, '#d8a47c']] as const) p.art(FIGURE, x + d, Y + 57 + (i % 2) + d, { '#': c(color) }, side < 0);
  }
  // Janelas altas, com a noite do lado de fora.
  for (const x of [24, 94, 248, 318]) {
    box(x - 8, 10, 16, 32, '#5d3639');
    p.oval(X + x, Y + 11, 8, 8, c('#5d3639'));
    box(x - 6, 12, 12, 29, '#38304f');
    p.oval(X + x, Y + 12, 6, 6, c('#38304f'));
    box(x, 6, 1, 35, '#5d3639');
    box(x - 6, 24, 12, 1, '#5d3639');
    box(x - 9, 42, 18, 2, '#d29c78');
    p.set(X + x - 3, Y + 15, as(c('#cdbfe8'), GLOW));
    p.set(X + x + 3, Y + (x % 4 ? 20 : 29), as(c('#8f82b8'), GLOW));
    p.lamps.push({ x: X + x, y: Y + 26, r: 60, power: 0.3, color: [0.86, 0.84, 1.1], kind: 'steady' }, { x: X + x + 14, y: Y + 95, r: 46, power: 0.22, color: [0.86, 0.84, 1.1], kind: 'steady' });
  }
  // O sol de pedra.
  const sy = Y + 72;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * PI;
    const long = i === 15 || i === 16 ? 52 : i % 2 ? 58 : 66;
    // O chão esconde os raios de baixo.
    const point = (turn: number, far: number) => ({ x: CX + cos(a + turn) * far, y: Math.min(G - 1, sy + sin(a + turn) * far) });
    p.poly([point(-0.07, 46), point(0, long), point(0.07, 46)], c(i % 2 ? '#d9a566' : '#b87a48'));
  }
  for (const [far, color] of [[51, '#5e3536'], [50, '#e2b173'], [47, '#b87a48'], [41, '#7a4638'], [39, '#40222b']] as const) p.oval(CX, sy, far, far, c(color));
  for (const pin of pins(CX, sy)) p.oval(pin.x, pin.y, 1.5, 1.5, COLD);
  // Colunas com fogareiros apagados: só um fogo restou.
  for (const x of [6, 114, 226, 334]) {
    box(x - 7, 14, 14, 116, '#a06650');
    box(x - 7, 14, 3, 116, '#d29c78');
    box(x + 3, 14, 4, 116, '#6f4240');
    box(x - 1, 18, 1, 106, '#7d4c44');
    box(x - 10, 8, 20, 7, '#b87c60');
    box(x - 10, 8, 20, 1, '#e6b88e');
    box(x - 10, 14, 20, 1, '#5a3437');
    box(x - 10, 124, 20, 6, '#b0745a');
    box(x - 10, 124, 20, 1, '#e6b88e');
    for (let k = 0; k < 6; k++) box(x - 5 + r() * 9, 24 + r() * 90, 1, 2 + r() * 5, '#7d4c44');
  }
  // Fogareiro pendurado, só com fumaça.
  p.line([[X + 59, max(0, Y - 40)], [X + 59, Y + 26]], c('#4d2f36'));
  p.line([[X + 52, Y + 34], [X + 59, Y + 26], [X + 66, Y + 34]], c('#4d2f36'));
  p.poly([{ x: X + 50, y: Y + 34 }, { x: X + 68, y: Y + 34 }, { x: X + 64, y: Y + 40 }, { x: X + 54, y: Y + 40 }], c('#5b3a3c'));
  box(50, 34, 19, 1, '#a87860');
  // Degraus e a bacia.
  for (const [w, y] of [[112, G - 4], [88, G - 8]] as const) {
    at(CX - w / 2, y, w, 4, '#8a5448');
    at(CX - w / 2, y, w, 1, '#f0c08c');
    at(CX - w / 2, y + 3, w, 1, '#4a2c36');
  }
  p.poly([{ x: CX - 24, y: G - 40 }, { x: CX + 24, y: G - 40 }, { x: CX + 16, y: G - 29 }, { x: CX - 16, y: G - 29 }], c('#6e3f34'));
  at(CX - 25, G - 41, 51, 3, '#c98a3c');
  at(CX - 25, G - 41, 51, 1, '#ffe08c');
  at(CX - 10, G - 34, 20, 1, '#c98a3c');
  at(CX - 7, G - 29, 14, 6, '#5a3230');
  // Bigorna, no pé do fogo.
  p.art(ANVIL, CX - 11, G - 16, { '#': c('#5c566e') });
  at(CX - 8, G - 8, 15, 1, '#9a7a78');
  at(CX + 3, G - 13, 4, 7, '#3a3444');
  at(CX - 9, G - 16, 20, 1, '#c8a878');
  at(CX - 9, G - 15, 20, 1, '#a0807a');
  at(CX - 4, G - 12, 1, 3, '#7a5a5c');
  for (const side of [-1, 1]) {
    pedestal(p, CX + side * FORGE.stand, G, side < 0 ? 'shaft' : 'tip');
    for (let i = 0; i < 19; i++) p.set(CX + side * (30 - i), G - 8, c('#5a3437'));
  }
  // A coluna da balança; os braços se mexem.
  const y = G - 46;
  at(EX - 1, y, 3, 46, '#c98a3c');
  at(EX - 1, y, 1, 46, '#ffe08c');
  at(EX - 8, G - 4, 17, 4, '#c98a3c');
  at(EX - 8, G - 4, 17, 1, '#ffe08c');
  // A laje onde os números se acendem.
  for (const x of [EX - 16, EX + 16]) {
    at(x, max(0, Y - 40), 1, Y + 31 - max(0, Y - 40), '#4d2f36');
    for (let v = max(0, Y - 40); v < Y + 31; v += 2) p.set(x - 1 + ((v % 4) >> 1) * 2, v, c('#7a5358'));
  }
  at(EX - 22, Y + 31, 45, 44, '#4a2c36');
  at(EX - 21, Y + 32, 43, 42, '#6b4142');
  at(EX - 21, Y + 32, 43, 1, '#e6b88e');
  at(EX - 21, Y + 32, 1, 42, '#c08a6c');
  for (let i = 0; i < 3; i++) {
    at(EX - 16, Y + 41 + i * 11, 3, 1, '#4a2c36');
    at(EX - 9, Y + 41 + i * 11, 20 - i * 3, 1, '#4a2c36');
  }
}

/** Os cravos da borda do sol, que se acendem com cada peça: à esquerda o cabo, à direita a ponta. */
export function pins(x: number, y: number) {
  return Array.from({ length: 16 }, (_, i) => {
    const a = ((i + 0.5) / 16) * 2 * PI;
    return { x: x + cos(a) * 44, y: y + sin(a) * 44, left: cos(a) < 0 };
  });
}

/** Coluna baixa, com o sinal da peça que vai nela. */
function pedestal(p: Painter, x: number, G: number, mark: keyof typeof MARK) {
  const [hi, md, lo, dk] = ['#f0c08c', '#a86e56', '#6f4240', '#4a2c36'].map(pack) as [number, number, number, number];
  const [w, y] = [16, G - FORGE.top];
  p.rect(x - w / 2, y, w, 3, md);
  p.rect(x - w / 2, y, w, 1, hi);
  p.rect(x + w / 2 - 2, y + 1, 2, 2, lo);
  p.rect(x - w / 2 + 2, y + 3, w - 4, G - y - 6, md);
  p.rect(x - w / 2 + 2, y + 3, 2, G - y - 6, hi);
  p.rect(x + w / 2 - 5, y + 3, 3, G - y - 6, lo);
  p.rect(x - w / 2 + 2, y + 3, w - 4, 1, dk);
  p.rect(x - w / 2, G - 3, w, 3, md);
  p.rect(x - w / 2, G - 3, w, 1, hi);
  p.rect(x + w / 2 - 3, G - 2, 3, 2, lo);
  p.art(MARK[mark], x - 3, y + 6, { '#': pack('#7a5358') });
}
export const MARKS = MARK;
