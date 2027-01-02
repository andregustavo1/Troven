import { BUTTON_RADIUS, STICK_RADIUS, type ButtonName, type Input } from './input';
import type { Verb } from './life/hero';
import type { JumpKind } from './player';
import { DEEP, PALE, type Contrast } from './contrast';

/** O botão de pulo mostra o pulo que sairia com o direcional na posição atual. */
const JUMP_ICONS: Record<JumpKind, string[]> = {
  jump: ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########'],
  duck: ['.#########.', '..#######..', '...#####...', '....###....', '.....#.....', '...........', '.#########.'],
  slide: [
    '##.........', '###......#.', '.###....##.', '..###..###.', '...###.###.', '....######.', '.....#####.', '....######.', '...........', '###########',
  ],
  // Os dois saltos longos: um arco para a frente; o do deslize sai de uma linha rasteira.
  pounce: [
    '...####....', '.##....##..', '#........#.', '#......#.##', '........###', '.......####',
  ],
  slideJump: [
    '...####....', '.##....##..', '#........#.', '#......#.##', '........###', '.......####', '...........', '######.....',
  ],
};

/** O botão de ação mostra o que faria agora. */
const VERBS: Record<Verb, string[]> = {
  stab: [
    '.......####', '........###', '.......####', '......##.##', '.....##...#', '....##.....', '...##......', '..##.......',
    '.##........', '##.........',
  ],
  // Uma mão aberta, de cima para baixo.
  take: ['...#.#.....', '.#.#.#.#...', '.#.#.#.#...', '.#.#.#.#...', '.#######.#.', '.########.#', '.#########.', '..#######..', '...#####...', '...#####...'],
  // Uma fruta mordida.
  absorb: ['.....#.....','....##.....','...###..#..','..####.##..','..#######..','..##...##..','..##.#.##..','...#####...','....###....'],
  eat: ['......##...', '.....#.....', '..###.##...', '.######..#.', '######.....', '######.....', '#######..#.', '#########..', '.#######...', '..##.##....'],
  // Uma coisa passando de uma mão para outra.
  give: ['....###....', '...#####...', '...#####...', '....###....', '...........', '#.........#', '##..###..##', '.#########.', '..#######..', '....###....'],
  // A mão fechada em volta de alguma coisa.
  hold: ['...........', '...#.#.#...', '..#######..', '.#########.', '.###.#.####', '.#########.', '..#######..', '..#######..', '...#####...', '...#####...'],
  forge: ['.....#.....', '....##.....', '....###....', '..#.####...', '..######.#.', '.#######.#.', '.##.######.', '.##..##.##.', '..##....##.', '...######..'],
  // Um pano dobrado em três, com um caminho.
  map: ['.##.....##.', '#..##.##..#', '#....#....#', '#.#..#..#.#', '#..#.#.#..#', '#...#.#...#', '#....#....#', '#..#.#....#', '#.##.##...#', '##.....####'],
  // Um bicho de costas largas, com alguém em cima.
  ride: ['....##.....', '....##.....', '...####....', '....##..##.', '........###', '.#########.', '##########.', '#.#######..', '..#.#..#.#.', '..#.#..#.#.'],
  // A voz: um bico e as ondas.
  voice: ['.........#.', '......#...#', '##.....#..#', '#####..#..#', '#######.#.#', '#####..#..#', '##.....#..#', '......#...#', '.........#.'],
};

const ICONS: Record<'away' | 'stow', string[]> = {
  // Trazer a lança das costas: ela em pé e uma seta para a frente.
  stow: ['.#.........', '###........', '###........', '.#.....#...', '.#.....##..', '.#..######.', '.#.....##..', '.#.....#...', '.#.........', '.#.........', '.#.........'],
  // Guardar ou largar o que está na mão: a lança em pé e uma seta para trás.
  away: ['.........#.', '........###', '........###', '...#.....#.', '..##.....#.', '.######..#.', '..##.....#.', '...#.....#.', '.........#.', '.........#.', '.........#.'],
};

export interface HudState {
  jump: JumpKind;
  /** Lado para onde ele sai. */
  jumpSide: 1 | -1;
  /** Quanto cada botão está carregado, de 0 a 1. */
  fill: Record<ButtonName, number>;
  /** Botões que agora não fariam nada ficam apagados. */
  ready: Record<ButtonName, boolean>;
  /** O que o botão de ação faria. */
  verb: Verb;
  /** Há alguma coisa ao alcance: o botão de ação chama a atenção. */
  pickup: boolean;
  /** Sem lança na mão: o botão secundário a traz das costas. */
  stowed: boolean;
  /** Há alguém para agarrar, ou já agarrado: o botão secundário mostra a mão. */
  grasp: boolean;
  /** Com o mapa aberto, só o botão de ação aparece, por cima dele. */
  lone: boolean;
}

/** Força de tudo o que está apagado enquanto o jogador está caído. */
const OFF = 0.12;

/** Controles de toque, desenhados na mesma grade de pixels do jogo. */
export function drawHud(ctx: CanvasRenderingContext2D, input: Input, state: HudState, contrast: Contrast) {
  if (!input.touch) return;
  const { off } = input;
  const stick = off ? { active: false, knobX: 0, knobY: 0 } : input.stick;
  const base = input.stickHome;
  if (!state.lone) {
    const dark = contrast.dark('stick', base.x, base.y, STICK_RADIUS);
    ctx.globalAlpha = off ? OFF : (stick.active ? 0.75 : 0.4) + (dark ? 0.1 : 0);
    disc(ctx, base.x, base.y, STICK_RADIUS, dark ? '#55505f' : '#8d8aa3', 1);
    disc(ctx, base.x + stick.knobX, base.y + stick.knobY, 8, dark ? DEEP : PALE);
  }

  for (const name of ['jump', 'attack', 'parry'] as const) {
    if (state.lone && name !== 'attack') continue;
    const { x, y } = input.buttonHome(name);
    const dark = contrast.dark(name, x, y, BUTTON_RADIUS);
    const [ink, under] = dark ? [DEEP, PALE] : [PALE, '#1f1626'];
    const held = input.held(name);
    const fill = state.fill[name];
    const bright = name === 'attack' && state.pickup;
    // Por cima do mapa, um fundo de pano: o que houver desenhado ali não atrapalha.
    if (state.lone) { ctx.globalAlpha = 0.85; disc(ctx, x, y, BUTTON_RADIUS, '#f2e2bb'); }
    ctx.globalAlpha = off ? OFF : held || bright ? 0.9 : (state.ready[name] ? 0.45 : 0.18) + (dark ? 0.12 : 0);
    disc(ctx, x, y, BUTTON_RADIUS, ink, 1);
    if (held) disc(ctx, x, y, Math.round(9 + (BUTTON_RADIUS - 9) * fill), fill < 1 ? (dark ? '#5d586a' : '#c9cddb') : ink);
    icon(ctx, name === 'jump' ? JUMP_ICONS[state.jump] : name === 'attack' ? VERBS[state.verb] : state.grasp ? VERBS.hold : ICONS[state.stowed ? 'stow' : 'away'], x, y, held ? under : ink, name === 'jump' && state.jumpSide < 0);
  }
  ctx.globalAlpha = 1;
}

export function icon(ctx: CanvasRenderingContext2D, rows: string[], x: number, y: number, color: string, flip = false) {
  ctx.fillStyle = color;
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
