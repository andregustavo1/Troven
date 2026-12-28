import { disc, icon } from './hud';
import type { View } from './input';
import { DUEL_SKILLS, OFFERED_SKILLS, SKILLS, type SkillName } from './skills';

const LIGHT = '#f6f4ef';
const DARK = '#1f1626';
const GOLD = '#ffd25a';

/** Lado do espaço da habilidade e do botão de pausa, em pixels do jogo. */
const SLOT = 23;
const CARD = { width: 68, narrow: 54, height: 82, gap: 5 };
/** Botões da janela de opções, da esquerda para a direita. */
const OPTIONS = ['restart', 'resume', 'sound'] as const;
type Option = (typeof OPTIONS)[number];
const OPTION = { width: 45, height: 45, gap: 6 };
/** Modos de jogo, cada um com o adversário no cartão e a vida dele. */
const MODES = ['snowman', 'clone'] as const;
export type Mode = (typeof MODES)[number];
const LIVES: Record<Mode, number> = { snowman: 3, clone: 1 };
const MODE_CARD = { width: 78, height: 88, gap: 8 };
/** Onde o adversário pisa, dentro do cartão. */
const STAGE = 57;
const PAD = 6;
const HEADER = 17;
const STATUS_RADIUS = 6;

const SYMBOLS = {
  pause: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##'],
  play: ['##.....', '####...', '######.', '#######', '#######', '######.', '####...', '##.....'],
  restart: [
    '....#####....', '..###...##.#.', '.##......###.', '.#......####.', '##...........', '#............', '#...........#',
    '#...........#', '##.........##', '.#.........#.', '.##.......##.', '..###...###..', '....#####....',
  ],
  resume: [
    '##.......', '####.....', '#####....', '#######..', '########.', '#########', '########.', '#######..', '#####....', '####.....', '##.......',
  ],
  sound: [
    '.....#.....#..', '....##......#.', '...###..#...#.', '######...#...#', '######...#...#', '######...#...#',
    '######...#...#', '######...#...#', '...###..#...#.', '....##......#.', '.....#.....#..',
  ],
  muted: [
    '.....#........', '....##........', '...###........', '######.#.....#', '######..#...#.', '######...#.#..',
    '######....#...', '######...#.#..', '...###..#...#.', '....##.#.....#', '.....#........',
  ],
  home: [
    '.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########', '.#########.', '.###...###.',
    '.###...###.', '.###...###.',
  ],
  close: ['#.....#', '##...##', '.##.##.', '..###..', '.##.##.', '##...##', '#.....#'],
  plus: ['...#...', '...#...', '...#...', '#######', '...#...', '...#...', '...#...'],
  check: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'],
  clock: ['..###..', '.#.#.#.', '#..#..#', '#..##.#', '#.....#', '.#...#.', '..###..'],
  slow: ['#.....#', '##...##', '.##.##.', '#.###.#', '##.#.##', '.##.##.', '..###..', '...#...'],
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  back: ['..#....', '.##....', '######.', '.##...#', '..#...#', '......#', '..####.'],
  blink: ['....##.', '...##..', '..##...', '.#####.', '...##..', '..##...', '.##....'],
  hit: ['.....##', '....###', '#..###.', '#####..', '.###...', '####...', '#..#...'],
};

const SYMBOL_COLORS = { clock: GOLD, slow: '#a9b6d6', heart: '#e0525a', hit: '#f6f4ef', back: '#35d9c0', blink: '#ff5a6a' };

const GLYPHS: Record<string, string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '###', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '..#', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  '%': ['#.#', '..#', '.#.', '#..', '#.#'],
};

/** Uma habilidade ativa: `left` (1 a 0) para as de tempo, `stacks` para as de acúmulo. */
export interface Status { skill: SkillName; left?: number; stacks?: number; colors?: Record<string, string> }

const STORAGE = { skill: 'troven-skill', muted: 'troven-muted' };

function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch { /* Sem armazenamento, vale só até fechar o jogo. */ }
}

/** Status lado a lado, centrados acima de uma entidade; `y` é a base dos círculos. */
export function drawStatuses(ctx: CanvasRenderingContext2D, statuses: Status[], x: number, y: number) {
  const gap = STATUS_RADIUS * 2 + 3;
  statuses.forEach((s, i) => drawStatus(ctx, s, Math.round(x + (i - (statuses.length - 1) / 2) * gap), y - STATUS_RADIUS));
}

type Panel = 'skills' | 'options';

/** Espaço da habilidade, que abre a janela de habilidades, e botão de pausa, que abre a de opções. */
export class Menu {
  /** Janela aberta; com qualquer uma, o jogo para. */
  private panel: Panel | null = null;
  /** Na tela inicial, escolhendo o adversário. */
  home = true;
  skill: SkillName | null = OFFERED_SKILLS.find((name) => name === load(STORAGE.skill)) ?? null;
  /** Na luta contra o clone, onde só valem as habilidades de `DUEL_SKILLS`. */
  private duel = false;
  muted = load(STORAGE.muted) === '1';
  /** Fundo desfocado da janela; com o jogo parado, basta calcular uma vez. */
  private glass: { canvas: HTMLCanvasElement; key: string } | null = null;

  constructor(private view: View) {}

  get open() {
    return this.home || this.panel !== null;
  }

  private get offered() {
    return this.duel ? DUEL_SKILLS : OFFERED_SKILLS;
  }

  /** A escolhida, se valer no modo atual. */
  get active(): SkillName | null {
    return this.skill && this.offered.includes(this.skill) ? this.skill : null;
  }

  private show(panel: Panel | null) {
    this.panel = panel;
    this.glass = null;
  }

  /** Botão de pausa: abre as opções ou, com qualquer janela aberta, volta ao jogo. */
  togglePause() {
    this.show(this.panel || this.home ? null : 'options');
  }

  /** Trata um toque; devolve o que aconteceu, ou nulo se ele é do jogo. */
  tap(x: number, y: number): 'toggle' | 'skill' | 'mute' | 'restart' | 'home' | Mode | 'none' | null {
    const near = (box: { x: number; y: number }) => Math.abs(x - box.x - SLOT / 2) < 19 && Math.abs(y - box.y - SLOT / 2) < 19;
    if (near(this.slotHome)) {
      this.show(this.panel === 'skills' ? null : 'skills');
      return 'toggle';
    }
    if (this.home && near(this.pauseHome)) return this.toggleSound();
    if (this.panel === 'options' && near(this.exitHome)) {
      this.show(null);
      this.home = true;
      this.duel = false;
      return 'home';
    }
    if (near(this.pauseHome)) {
      this.togglePause();
      return 'toggle';
    }
    if (!this.open) return null;
    if (!this.panel) {
      const mode = MODES.find((_, i) => {
        const card = this.modeHome(i);
        return x >= card.x && x < card.x + MODE_CARD.width && y >= card.y && y < card.y + MODE_CARD.height;
      });
      if (!mode) return 'none';
      this.home = false;
      this.duel = mode === 'clone';
      return mode;
    }
    const { left, top, width, height } = this.windowHome;
    const outside = x < left || y < top || x >= left + width || y >= top + height;
    if (outside || (this.panel === 'skills' && x > left + width - 26 && y < top + HEADER)) {
      this.show(null);
      return 'toggle';
    }
    if (this.panel === 'options') {
      const option = OPTIONS.find((_, i) => {
        const home = this.optionHome(i);
        return x >= home.x && x < home.x + OPTION.width && y >= home.y && y < home.y + OPTION.height;
      });
      if (!option) return 'none';
      if (option !== 'sound') {
        this.show(null);
        return option === 'resume' ? 'toggle' : 'restart';
      }
      return this.toggleSound();
    }
    const hit = this.offered.find((_, i) => {
      const card = this.cardHome(i);
      return x >= card.x && x < card.x + this.cardWidth && y >= card.y && y < card.y + CARD.height;
    });
    if (!hit) return 'none';
    // Só cabe uma: escolher outra troca, tocar na escolhida esvazia o espaço.
    this.skill = this.active === hit ? null : hit;
    save(STORAGE.skill, this.skill ?? '');
    return 'skill';
  }

  private toggleSound(): 'mute' {
    this.muted = !this.muted;
    save(STORAGE.muted, this.muted ? '1' : '');
    return 'mute';
  }

  /** Volta à tela inicial; só aparece com as opções abertas, ao lado da pausa. */
  private get exitHome() {
    return { x: this.pauseHome.x - SLOT - 9, y: this.pauseHome.y };
  }

  private modeHome(i: number) {
    const { width, height, gap } = MODE_CARD;
    const left = Math.round((this.view.width - width * MODES.length - gap * (MODES.length - 1)) / 2);
    return { x: left + i * (width + gap), y: Math.round((this.view.height - height) / 2) };
  }

  private get slotHome() {
    return { x: Math.round(this.view.safe.left) + 12, y: Math.round(this.view.safe.top) + 9 };
  }

  private get pauseHome() {
    return { x: this.view.width - Math.round(this.view.safe.right) - 12 - SLOT, y: this.slotHome.y };
  }

  /** Com a tela em pé só cabem duas cartas lado a lado. */
  private get columns() {
    return Math.max(1, Math.min(this.offered.length, Math.floor(this.room / (CARD.narrow + CARD.gap))));
  }

  private get room() {
    const { width, safe } = this.view;
    return width - safe.left - safe.right - PAD * 2 + CARD.gap;
  }

  /** As cartas estreitam para caberem todas numa linha com a tela deitada. */
  private get cardWidth() {
    return Math.min(CARD.width, Math.floor(this.room / this.columns) - CARD.gap);
  }

  private get windowHome() {
    const { view, columns } = this;
    const rows = Math.ceil(this.offered.length / columns);
    const options = this.panel === 'options';
    const width = PAD * 2 + (options ? OPTIONS.length * (OPTION.width + OPTION.gap) - OPTION.gap : columns * (this.cardWidth + CARD.gap) - CARD.gap);
    const height = options ? OPTION.height + PAD * 2 : HEADER + PAD + rows * (CARD.height + CARD.gap) - CARD.gap;
    // No meio, mas sem cobrir os botões de cima quando houver espaço embaixo.
    const middle = Math.round((view.height - height) / 2);
    const top = Math.max(middle, Math.min(this.slotHome.y + SLOT + 4, view.height - height - 4));
    return { left: Math.round((view.width - width) / 2), top, width, height };
  }

  private optionHome(i: number) {
    const { left, top } = this.windowHome;
    return { x: left + PAD + i * (OPTION.width + OPTION.gap), y: top + PAD };
  }

  private cardHome(i: number) {
    const { columns } = this;
    const { left, top, width } = this.windowHome;
    const row = Math.floor(i / columns);
    // Uma linha incompleta fica no centro.
    const inRow = Math.min(columns, this.offered.length - row * columns);
    const start = Math.round((width - inRow * (this.cardWidth + CARD.gap) + CARD.gap) / 2);
    return { x: left + start + (i % columns) * (this.cardWidth + CARD.gap), y: top + HEADER + row * (CARD.height + CARD.gap) };
  }

  /** `foe` desenha o adversário de um modo com os pés em (x, y). */
  draw(ctx: CanvasRenderingContext2D, foe: (mode: Mode, x: number, y: number) => void) {
    if (this.home) MODES.forEach((mode, i) => this.drawMode(ctx, mode, this.modeHome(i), foe));
    if (this.panel) this.drawWindow(ctx);
    this.drawCorners(ctx);
  }

  private drawCorners(ctx: CanvasRenderingContext2D) {
    const slot = this.slotHome;
    const middle = (SLOT - 1) / 2;
    ctx.globalAlpha = 0.45;
    panel(ctx, slot.x, slot.y, SLOT, SLOT, DARK);
    ctx.globalAlpha = this.active ? 0.95 : 0.55;
    frame(ctx, slot.x, slot.y, SLOT, SLOT, this.active ? GOLD : LIGHT);
    if (this.active) {
      ctx.globalAlpha = 1;
      drawSkill(ctx, this.active, slot.x + middle, slot.y + middle);
    } else icon(ctx, SYMBOLS.plus, slot.x + middle, slot.y + middle, LIGHT);

    const round = (at: { x: number; y: number }, symbol: string[], color = LIGHT, nudge = 0) => {
      ctx.globalAlpha = 0.45;
      disc(ctx, at.x + middle, at.y + middle, middle, DARK);
      ctx.globalAlpha = color === LIGHT ? 0.6 : 0.9;
      disc(ctx, at.x + middle, at.y + middle, middle, color, 1);
      icon(ctx, symbol, at.x + middle + nudge, at.y + middle, color);
      ctx.globalAlpha = 1;
    };
    if (this.home) round(this.pauseHome, this.muted ? SYMBOLS.muted : SYMBOLS.sound, this.muted ? SYMBOL_COLORS.heart : LIGHT);
    else round(this.pauseHome, this.panel ? SYMBOLS.play : SYMBOLS.pause, LIGHT, 1);
    if (this.panel === 'options') round(this.exitHome, SYMBOLS.home);
  }

  private drawMode(ctx: CanvasRenderingContext2D, mode: Mode, { x, y }: { x: number; y: number }, foe: (mode: Mode, x: number, y: number) => void) {
    const { width, height } = MODE_CARD;
    ctx.globalAlpha = 0.72;
    panel(ctx, x, y, width, height, DARK);
    ctx.globalAlpha = 0.6;
    // Fundo claro atrás do adversário, com o chão da luta.
    panel(ctx, x + 4, y + 4, width - 8, STAGE - 4, '#adb1bc');
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#3a3044';
    ctx.fillRect(x + 4, y + STAGE, width - 8, 5);
    ctx.globalAlpha = 0.55;
    frame(ctx, x, y, width, height, LIGHT);
    ctx.globalAlpha = 1;
    const middle = Math.round(x + width / 2);
    foe(mode, middle, y + STAGE);
    const lives = LIVES[mode];
    for (let i = 0; i < lives; i++) icon(ctx, SYMBOLS.heart, middle + Math.round((i - (lives - 1) / 2) * 11), y + 75, SYMBOL_COLORS.heart);
  }

  private drawWindow(ctx: CanvasRenderingContext2D) {
    const { left, top, width, height } = this.windowHome;
    const key = [left, top, width].join();
    if (this.glass?.key !== key) this.glass = { canvas: blurred(ctx, left, top, width, height), key };

    ctx.globalAlpha = 0.28;
    ctx.fillStyle = DARK;
    ctx.fillRect(0, 0, this.view.width, this.view.height);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.beginPath();
    // Cantos recortados em degraus inteiros, sem suavização.
    for (const [inset, rows] of [[2, 0], [1, 1], [0, 2]] as const) ctx.rect(left + inset, top + rows, width - inset * 2, height - rows * 2);
    ctx.clip();
    ctx.drawImage(this.glass.canvas, left, top);
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = DARK;
    ctx.fillRect(left, top, width, height);
    ctx.restore();
    ctx.globalAlpha = 0.5;
    frame(ctx, left, top, width, height, LIGHT);
    if (this.panel === 'options') {
      OPTIONS.forEach((option, i) => this.drawOption(ctx, option, this.optionHome(i)));
      return;
    }
    ctx.globalAlpha = 0.85;
    icon(ctx, SYMBOLS.close, left + width - PAD - 4, top + 8, LIGHT);
    ctx.globalAlpha = 1;
    this.offered.forEach((name, i) => this.drawCard(ctx, name, this.cardHome(i)));
  }

  private drawOption(ctx: CanvasRenderingContext2D, option: Option, { x, y }: { x: number; y: number }) {
    const { width, height } = OPTION;
    const muted = option === 'sound' && this.muted;
    // Voltar ao jogo é o principal; o som fica vermelho e riscado quando desligado.
    const color = option === 'resume' ? GOLD : muted ? SYMBOL_COLORS.heart : LIGHT;
    const main = option === 'resume';
    ctx.globalAlpha = main ? 0.2 : 0.09;
    panel(ctx, x, y, width, height, LIGHT);
    ctx.globalAlpha = main || muted ? 1 : 0.3;
    frame(ctx, x, y, width, height, color);
    ctx.globalAlpha = 1;
    const cx = x + (width - 1) / 2;
    const cy = y + (height - 1) / 2;
    disc(ctx, cx, cy, 15, DARK);
    disc(ctx, cx, cy, 15, main || muted ? color : '#8d8aa3', 1);
    icon(ctx, muted ? SYMBOLS.muted : SYMBOLS[option], cx + (main ? 1 : 0), cy, color);
  }

  private drawCard(ctx: CanvasRenderingContext2D, name: SkillName, { x, y }: { x: number; y: number }) {
    const { height } = CARD;
    const width = this.cardWidth;
    const skill = SKILLS[name];
    const chosen = this.active === name;
    ctx.globalAlpha = chosen ? 0.2 : 0.09;
    panel(ctx, x, y, width, height, LIGHT);
    ctx.globalAlpha = chosen ? 1 : 0.3;
    frame(ctx, x, y, width, height, chosen ? GOLD : LIGHT);
    ctx.globalAlpha = 1;

    const middle = x + (width - 1) / 2;
    disc(ctx, middle, y + 20, 14, DARK);
    disc(ctx, middle, y + 20, 14, chosen ? GOLD : '#8d8aa3', 1);
    drawSkill(ctx, name, middle, y + 20);
    if (chosen) icon(ctx, SYMBOLS.check, x + width - 9, y + 8, GOLD);

    ctx.globalAlpha = 0.25;
    ctx.fillStyle = LIGHT;
    ctx.fillRect(x + 8, y + 40, width - 16, 1);
    ctx.globalAlpha = 1;

    const rows = skill.stats.length;
    // Símbolo e número centrados na carta, alinhados entre si.
    const longest = Math.max(...skill.stats.map((stat) => stat.value.length));
    const left = Math.round(middle - (11 + longest * 4 - 1) / 2);
    skill.stats.forEach((stat, i) => {
      const line = y + (rows > 3 ? 60 : 61) + Math.round((i - (rows - 1) / 2) * (rows > 3 ? 10 : 12));
      icon(ctx, SYMBOLS[stat.icon], left + 3, line, SYMBOL_COLORS[stat.icon]);
      number(ctx, stat.value, left + 11, line - 2, LIGHT);
    });
  }
}

/** Habilidade do clone, mostrada em tamanho grande no começo da luta; `y` é a base. */
export function drawBadge(ctx: CanvasRenderingContext2D, skill: SkillName, x: number, y: number) {
  const cx = Math.round(x);
  const cy = Math.round(y) - 12;
  ctx.globalAlpha = 0.6;
  disc(ctx, cx, cy, 12, DARK);
  ctx.globalAlpha = 1;
  disc(ctx, cx, cy, 12, SKILLS[skill].color, 1);
  drawSkill(ctx, skill, cx, cy);
}

/** Círculo da habilidade ativa: a borda se esvazia com o tempo, ou o acúmulo aparece embaixo à esquerda. */
function drawStatus(ctx: CanvasRenderingContext2D, status: Status, x: number, y: number) {
  const { color } = SKILLS[status.skill];
  ctx.globalAlpha = 0.6;
  disc(ctx, x, y, STATUS_RADIUS, DARK);
  ctx.globalAlpha = 1;
  ring(ctx, x, y, '#5b566e', 1);
  ring(ctx, x, y, color, status.left ?? 1);
  drawSkill(ctx, status.skill, x, y, true, status.colors);
  if (status.stacks === undefined) return;
  const text = String(status.stacks);
  const left = x - STATUS_RADIUS - 2;
  ctx.fillStyle = DARK;
  ctx.fillRect(left, y + 1, text.length * 4 + 1, 7);
  number(ctx, text, left + 1, y + 2, LIGHT);
}

/** Borda de 1 pixel preenchida até `amount`, começando do alto; ao diminuir, some no sentido horário. */
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, amount: number) {
  ctx.fillStyle = color;
  const r = STATUS_RADIUS;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > r + 0.5 || d <= r - 0.5) continue;
      const turn = (Math.atan2(dx, -dy) / (Math.PI * 2) + 1) % 1;
      if (amount >= 1 || turn >= 1 - amount) ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  }
}

function drawSkill(ctx: CanvasRenderingContext2D, name: SkillName, x: number, y: number, tiny = false, colors = SKILLS[name].colors) {
  const { icon, small } = SKILLS[name];
  const rows = tiny ? small : icon;
  const left = Math.round(x) - Math.floor(rows[0]!.length / 2);
  const top = Math.round(y) - Math.floor(rows.length / 2);
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] === '.') continue;
      ctx.fillStyle = colors[row[dx]!]!;
      ctx.fillRect(left + dx, top + dy, 1, 1);
    }
  });
}

function number(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  [...text].forEach((char, i) => {
    GLYPHS[char]!.forEach((row, dy) => {
      for (let dx = 0; dx < 3; dx++) if (row[dx] === '#') ctx.fillRect(x + i * 4 + dx, y + dy, 1, 1);
    });
  });
}

/** Retângulo de cantos cortados. */
function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y, w - 2, 1);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillRect(x + 1, y + h - 1, w - 2, 1);
}

function frame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y, w - 4, 1);
  ctx.fillRect(x + 2, y + h - 1, w - 4, 1);
  ctx.fillRect(x, y + 2, 1, h - 4);
  ctx.fillRect(x + w - 1, y + 2, 1, h - 4);
  for (const cx of [x + 1, x + w - 2]) for (const cy of [y + 1, y + h - 2]) ctx.fillRect(cx, cy, 1, 1);
}

/** Cópia desfocada de um pedaço da tela. Feita à mão porque o Safari não tem `ctx.filter`. */
function blurred(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const image = ctx.getImageData(x, y, w, h);
  let from = image.data;
  const radius = 3;
  // Três médias seguidas em cada eixo se aproximam de um desfoque gaussiano.
  for (let pass = 0; pass < 6; pass++) {
    const to = new Uint8ClampedArray(from.length);
    const horizontal = pass % 2 === 0;
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        for (let c = 0; c < 4; c++) {
          let sum = 0;
          for (let k = -radius; k <= radius; k++) {
            const sx = horizontal ? Math.max(0, Math.min(w - 1, px + k)) : px;
            const sy = horizontal ? py : Math.max(0, Math.min(h - 1, py + k));
            sum += from[(sy * w + sx) * 4 + c]!;
          }
          to[(py * w + px) * 4 + c] = sum / (radius * 2 + 1);
        }
      }
    }
    from = to;
  }
  image.data.set(from);
  canvas.getContext('2d')!.putImageData(image, 0, 0);
  return canvas;
}
