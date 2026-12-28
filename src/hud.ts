import { BUTTON_RADIUS, STICK_RADIUS, type ButtonName, type Input } from './input';
import type { JumpKind } from './player';

/** O botão de pulo mostra o pulo que sairia com o direcional na posição atual. */
const JUMP_ICONS: Record<JumpKind, string[]> = {
  jump: ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########'],
  highJump: [
    '.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '...........',
    '.....#.....', '....###....', '...#####...', '..#######..', '.#########.',
  ],
  duck: ['.#########.', '..#######..', '...#####...', '....###....', '.....#.....', '...........', '.#########.'],
  dashJump: [
    '.....#.....', '.....##....', '##.#.###...', '.....####..', '###.######.', '.....####..', '##.#.###...', '.....##....', '.....#.....',
  ],
};

const ICONS: Record<Exclude<ButtonName, 'jump'>, string[]> = {
  attack: [
    '.......####', '........###', '.......####', '......##.##', '.....##...#', '....##.....', '...##......', '..##.......',
    '.##........', '##.........',
  ],
  // A lança girando entre duas setas, como no parry.
  parry: [
    '......#..........',
    '......##.........',
    '...######........',
    '..##..##...###...',
    '.##...#...####...',
    '.#........###....',
    '.#.......###.....',
    '.#......##.....#.',
    '.#.....##......#.',
    '.#....##.......#.',
    '.....##........#.',
    '....##.........#.',
    '...##.....#...##.',
    '...#.....##..##..',
    '........######...',
    '.........##......',
    '..........#......',
  ],
};

const SKULL = [
  '..WWWWWWW..', '.WWWWWWWWW.', '.WWWWWWWWG.', '.W..WWW..G.', '.W..WWW..G.', '.WWWW.WWWG.', '..GWWWWWG..', '...W.W.W...', '...G.G.G...',
].map((row) => row.slice(1, -1));
/** Algarismos gordinhos, com traço de dois pontos. */
const DIGITS = [
  ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  ['.##.', '###.', '.##.', '.##.', '.##.', '.##.', '####'],
  ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '######'],
  ['.####.', '##..##', '....##', '..###.', '....##', '##..##', '.####.'],
  ['...##.', '..###.', '.####.', '##.##.', '######', '...##.', '...##.'],
  ['######', '##....', '#####.', '....##', '....##', '##..##', '.####.'],
  ['.####.', '##....', '#####.', '##..##', '##..##', '##..##', '.####.'],
  ['######', '....##', '...##.', '...##.', '..##..', '..##..', '..##..'],
  ['.####.', '##..##', '##..##', '.####.', '##..##', '##..##', '.####.'],
  ['.####.', '##..##', '##..##', '.#####', '....##', '....##', '.####.'],
];

const digits = (count: number) => [...String(count)].map((d) => DIGITS[Number(d)]!);

/** Largura da contagem de mortes. */
export const deathsWidth = (count: number) => SKULL[0]!.length + 4 + digits(count).reduce((sum, d) => sum + d[0]!.length + 1, -1);

/** Caveira e número de mortes, a partir de `x`, com o meio em `y`. */
export function drawDeaths(ctx: CanvasRenderingContext2D, count: number, x: number, y: number) {
  const stamp = (rows: string[], left: number, top: number) => rows.forEach((row, dy) => [...row].forEach((c, dx) => {
    if (c === '.') return;
    ctx.fillStyle = c === 'G' ? '#c9cddb' : '#f6f4ef';
    ctx.fillRect(left + dx, top + dy, 1, 1);
  }));
  stamp(SKULL, x, y - 4);
  let left = x + SKULL[0]!.length + 4;
  for (const digit of digits(count)) {
    stamp(digit, left, y - 3);
    left += digit[0]!.length + 1;
  }
}

export interface HudState {
  jump: JumpKind;
  /** Quartos de volta do ícone do parry, que gira junto com a lança. */
  parryTurn: number;
  /** Lado do pulo com impulso. */
  jumpSide: 1 | -1;
  /** Quanto cada botão está carregado, de 0 a 1. */
  fill: Record<ButtonName, number>;
  /** Botões que agora não fariam nada ficam apagados. */
  ready: Record<ButtonName, boolean>;
  /** A lança está ao alcance: o botão de ataque chama a atenção. */
  pickup: boolean;
}

/** Controles de toque, desenhados na mesma grade de pixels do jogo. */
export function drawHud(ctx: CanvasRenderingContext2D, input: Input, state: HudState) {
  if (!input.touch) return;
  const { stick } = input;
  const base = input.stickHome;
  ctx.globalAlpha = stick.active ? 0.75 : 0.4;
  disc(ctx, base.x, base.y, STICK_RADIUS, '#8d8aa3', 1);
  disc(ctx, base.x + stick.knobX, base.y + stick.knobY, 8, '#f6f4ef');

  for (const name of ['jump', 'attack', 'parry'] as const) {
    const { x, y } = input.buttonHome(name);
    const held = input.held(name);
    const fill = state.fill[name];
    const bright = name === 'attack' && state.pickup;
    ctx.globalAlpha = held || bright ? 0.9 : state.ready[name] ? 0.45 : 0.18;
    disc(ctx, x, y, BUTTON_RADIUS, '#f6f4ef', 1);
    if (held) disc(ctx, x, y, Math.round(9 + (BUTTON_RADIUS - 9) * fill), fill < 1 ? '#c9cddb' : '#f6f4ef');
    icon(ctx, name === 'jump' ? JUMP_ICONS[state.jump] : ICONS[name], x, y, held ? '#1f1626' : '#f6f4ef', name === 'jump' && state.jumpSide < 0, name === 'parry' ? state.parryTurn : 0);
  }
  ctx.globalAlpha = 1;
}

/** Gira um ícone quadrado 90 graus no sentido horário, sem deformar os pixels. */
function quarterTurn(rows: string[]): string[] {
  return rows.map((_, y) => rows.map((_, x) => rows[rows.length - 1 - x]![y]).join(''));
}

export function icon(ctx: CanvasRenderingContext2D, rows: string[], x: number, y: number, color: string, flip = false, turns = 0) {
  ctx.fillStyle = color;
  for (let i = 0; i < turns; i++) rows = quarterTurn(rows);
  const left = Math.round(x) - Math.floor(rows[0]!.length / 2);
  const top = Math.round(y) - Math.floor(rows.length / 2);
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) if (row[flip ? row.length - 1 - dx : dx] === '#') ctx.fillRect(left + dx, top + dy, 1, 1);
  });
}

/** Círculo cheio ou, com `line`, só o contorno; por linhas, para não haver suavização. */
export function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, line = 0) {
  const cx = Math.round(x);
  const cy = Math.round(y);
  ctx.fillStyle = color;
  const half = (radius: number, dy: number) => Math.floor(Math.sqrt(Math.max(0, (radius + 0.5) ** 2 - dy * dy)));
  for (let dy = -r; dy <= r; dy++) {
    const outer = half(r, dy);
    if (!line || Math.abs(dy) > r - line) {
      ctx.fillRect(cx - outer, cy + dy, outer * 2 + 1, 1);
      continue;
    }
    const inner = Math.min(outer - 1, half(r - line, dy));
    ctx.fillRect(cx - outer, cy + dy, outer - inner, 1);
    ctx.fillRect(cx + inner + 1, cy + dy, outer - inner, 1);
  }
}
