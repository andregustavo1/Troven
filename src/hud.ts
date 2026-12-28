import { BUTTON_RADIUS, STICK_RADIUS, SWAP_RADIUS, type Input } from './input';
import type { JumpKind } from './player';
import { SKILLS, SKILL_COOLDOWN, type SkillName } from './skills';

/** O botão de pulo mostra o pulo que sairia com o direcional na posição atual. */
const JUMP_ICONS: Record<JumpKind, string[]> = {
  jump: ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########'],
  highJump: [
    '.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '...........',
    '.....#.....', '....###....', '...#####...', '..#######..', '.#########.',
  ],
  duck: ['.#########.', '..#######..', '...#####...', '....###....', '.....#.....', '...........', '.#########.'],
  slide: [
    '##.........', '###......#.', '.###....##.', '..###..###.', '...###.###.', '....######.', '.....#####.', '....######.', '...........', '###########',
  ],
  dashJump: [
    '.....#.....', '.....##....', '##.#.###...', '.....####..', '###.######.', '.....####..', '##.#.###...', '.....##....', '.....#.....',
  ],
};

type MainButton = 'jump' | 'attack' | 'parry';
/** Duas setas em sentidos opostos. */
const SWAP_ICON = ['.......#..', '.......##.', '##########', '.......##.', '..#....#..', '.##.......', '##########', '.##.......', '..#.......'];

const ICONS: Record<Exclude<MainButton, 'jump'>, string[]> = {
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

type Mark = 'skull' | 'dash';
const DASH = ['####', '####'];
const markRows = (part: Mark | number) => (part === 'skull' ? [SKULL] : part === 'dash' ? [DASH] : digits(part));

/** Largura de uma contagem: partes separadas por 4 pixels. */
export const tallyWidth = (parts: (Mark | number)[]) =>
  parts.reduce<number>((sum, part) => sum + 3 + markRows(part).reduce((w, rows) => w + rows[0]!.length + 1, 0), -4);

/** Caveira, traço e números em fila, a partir de `x`, com o meio em `y`. */
export function drawTally(ctx: CanvasRenderingContext2D, parts: (Mark | number)[], x: number, y: number) {
  for (const part of parts) {
    for (const rows of markRows(part)) {
      const top = y - Math.floor(rows.length / 2);
      rows.forEach((row, dy) => [...row].forEach((c, dx) => {
        if (c === '.') return;
        ctx.fillStyle = c === 'G' ? '#c9cddb' : '#f6f4ef';
        ctx.fillRect(x + dx, top + dy, 1, 1);
      }));
      x += rows[0]!.length + 1;
    }
    x += 3;
  }
}

export interface HudState {
  jump: JumpKind;
  /** Quartos de volta do ícone do parry, que gira junto com a lança. */
  parryTurn: number;
  /** Lado do pulo com impulso. */
  jumpSide: 1 | -1;
  /** Quanto cada botão está carregado, de 0 a 1. */
  fill: Record<MainButton, number>;
  /** Botões que agora não fariam nada ficam apagados. */
  ready: Record<MainButton, boolean>;
  /** Habilidade do cajado na mão, os segundos que faltam e se o botão faria algo agora. */
  skill: { name: SkillName | null; wait: number; ready: boolean };
  /** Dá para trocar de cajado agora. */
  swap: boolean;
  /** A lança está ao alcance: o botão de ataque chama a atenção. */
  pickup: boolean;
}

/** Força de tudo o que está apagado enquanto o jogador está caído. */
const OFF = 0.12;

/** Controles de toque, desenhados na mesma grade de pixels do jogo. */
export function drawHud(ctx: CanvasRenderingContext2D, input: Input, state: HudState) {
  if (!input.touch) return;
  const { off } = input;
  const stick = off ? { active: false, knobX: 0, knobY: 0 } : input.stick;
  const base = input.stickHome;
  ctx.globalAlpha = off ? OFF : stick.active ? 0.75 : 0.4;
  disc(ctx, base.x, base.y, STICK_RADIUS, '#8d8aa3', 1);
  disc(ctx, base.x + stick.knobX, base.y + stick.knobY, 8, '#f6f4ef');

  for (const name of ['jump', 'attack', 'parry'] as const) {
    const { x, y } = input.buttonHome(name);
    const held = input.held(name);
    const fill = state.fill[name];
    const bright = name === 'attack' && state.pickup;
    ctx.globalAlpha = off ? OFF : held || bright ? 0.9 : state.ready[name] ? 0.45 : 0.18;
    disc(ctx, x, y, BUTTON_RADIUS, '#f6f4ef', 1);
    if (held) disc(ctx, x, y, Math.round(9 + (BUTTON_RADIUS - 9) * fill), fill < 1 ? '#c9cddb' : '#f6f4ef');
    icon(ctx, name === 'jump' ? JUMP_ICONS[state.jump] : ICONS[name], x, y, held ? '#1f1626' : '#f6f4ef', name === 'jump' && state.jumpSide < 0, name === 'parry' ? state.parryTurn : 0);
  }
  if (input.casts) drawSkillButton(ctx, input, state.skill);
  if (input.swaps) {
    const { x, y } = input.buttonHome('swap');
    const held = input.held('swap');
    ctx.globalAlpha = off ? OFF : held ? 0.9 : state.swap ? 0.5 : 0.18;
    disc(ctx, x, y, SWAP_RADIUS, '#f6f4ef', held ? 0 : 1);
    icon(ctx, SWAP_ICON, x, y, held ? '#1f1626' : '#f6f4ef');
  }
  ctx.globalAlpha = 1;
}

/** O botão da habilidade: colorido quando pronta; esperando, a borda se completa em volta dos segundos que faltam. */
function drawSkillButton(ctx: CanvasRenderingContext2D, input: Input, { name, wait, ready }: HudState['skill']) {
  const { x, y } = input.buttonHome('skill');
  if (!name || input.off) {
    ctx.globalAlpha = input.off ? OFF : 0.18;
    disc(ctx, x, y, BUTTON_RADIUS, '#f6f4ef', 1);
    return;
  }
  const { icon: rows, colors, color } = SKILLS[name];
  ctx.globalAlpha = 0.25;
  disc(ctx, x, y, BUTTON_RADIUS, '#f6f4ef', 1);
  if (input.held('skill')) disc(ctx, x, y, BUTTON_RADIUS - 2, color);
  ctx.globalAlpha = wait > 0 ? 0.9 : ready ? 1 : 0.4;
  arc(ctx, x, y, BUTTON_RADIUS, color, 1 - wait / SKILL_COOLDOWN);
  if (wait > 0) {
    const [digit] = digits(Math.ceil(wait));
    icon(ctx, digit!, x, y, '#f6f4ef');
    return;
  }
  const left = Math.round(x) - Math.floor(rows[0]!.length / 2);
  const top = Math.round(y) - Math.floor(rows.length / 2);
  rows.forEach((row, dy) => [...row].forEach((c, dx) => {
    if (c === '.') return;
    ctx.fillStyle = colors[c]!;
    ctx.fillRect(left + dx, top + dy, 1, 1);
  }));
}

/** Borda de 1 pixel preenchida até `amount`, do alto, no sentido horário. */
function arc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, amount: number) {
  const [cx, cy] = [Math.round(x), Math.round(y)];
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > r + 0.5 || d <= r - 0.5) continue;
      if ((Math.atan2(dx, -dy) / (Math.PI * 2) + 1) % 1 < amount) ctx.fillRect(cx + dx, cy + dy, 1, 1);
    }
  }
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
