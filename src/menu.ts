import { COMBAT } from './combat';
import { MODE_COLORS, drawEmblem } from './emblems';
import { disc, drawTally, icon, tallyWidth } from './hud';
import type { View } from './input';
import { drawFlame } from './flame';
import { MAX_STAFFS } from './run';
import { SKINS, SKIN_NAMES, STAFF_SKILL, type SkinName } from './skins';
import { AURA, drawSpear } from './spear';
import { OFFERED_SKILLS, SKILLS, type Skill, type SkillName } from './skills';

const LIGHT = '#f6f4ef';
const DARK = '#1f1626';
const GOLD = '#ffd25a';

/** Lado do espaço do cajado e do botão de pausa, em pixels do jogo. */
const SLOT = 23;
/** Distância entre um espaço e o próximo. */
const SLOT_STEP = SLOT + 7;
const CARD = { width: 68, narrow: 45, height: 82, gap: 5 };
/** Cartão da janela de lanças do combate, só com o desenho. */
const WEAPON_HEIGHT = 60;
/** Cartão de cajado: o desenho e, embaixo, a habilidade. */
const STAFF_CARD = { height: 92 };
/** Números dos cajados cuja passiva difere da habilidade do combate. */
const STAFF_STATS: Partial<Record<SkillName, Skill['stats']>> = {
  loyalty: [{ icon: 'back', value: '' }, { icon: 'clock', value: String(COMBAT.faithfulDelay) }],
  ninja: [{ icon: 'blink', value: '' }],
};
/** Botões da janela de opções, da esquerda para a direita. */
const OPTIONS = ['restart', 'resume', 'sound'] as const;
type Option = (typeof OPTIONS)[number];
const OPTION = { width: 45, height: 45, gap: 6 };
/** Modos de jogo, cada um com o seu desenho no cartão. */
const MODES = ['snowman', 'clone', 'practice'] as const;
export type Mode = (typeof MODES)[number];
const MODE_CARD = { width: 78, height: 88, gap: 8 };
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

const STORAGE = { skill: 'troven-skill', skin: 'troven-skin', staffs: 'troven-staffs', muted: 'troven-muted', deaths: 'troven-deaths', duels: 'troven-duels' };

function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Cajados já ganhos. Quem jogava antes de cada chefe ter o seu mantém a lança da rosa gélida, a única que era preciso ganhar. */
function earned(): SkinName[] {
  const names = (load(STORAGE.staffs) ?? (load('troven-skins')?.includes('rose') ? 'rose' : '')).split(',');
  return SKIN_NAMES.filter((name) => name === 'wood' || names.includes(name));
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

type Panel = 'staffs' | 'skills' | 'weapons' | 'options';

/** Espaços dos cajados, que abrem a janela de escolha, e botão de pausa, que abre a de opções. */
export class Menu {
  /** Janela aberta; com qualquer uma, o jogo para. */
  private panel: Panel | null = null;
  /** Na tela inicial, escolhendo o adversário. */
  home = true;
  /** Habilidade para o combate contra o clone. */
  skill: SkillName | null = OFFERED_SKILLS.find((name) => name === load(STORAGE.skill)?.split(',')[0]) ?? null;
  /** Espaços de cajado liberados. */
  private slots = 1;
  /** O espaço que a janela de cajados está preenchendo. */
  private target = 0;
  /** Até quando o espaço novo pisca. */
  private fresh = 0;
  private owned = new Set<SkinName>(earned());
  /** O cajado de cada espaço, inclusive do que ainda não foi liberado nesta partida; o primeiro nunca fica vazio. */
  private staffs: (SkinName | null)[] = Array.from({ length: MAX_STAFFS }, (_, i) => [...this.owned].find((name) => name === load(STORAGE.skin)?.split(',')[i]) ?? (i ? null : 'wood'));
  /** Qual dos espaços está na mão. */
  private hand = 0;
  /** O modo da luta atual; na tela inicial, a aventura. */
  private mode: Mode = 'snowman';
  muted = load(STORAGE.muted) === '1';
  /** Quantas vezes o jogador já caiu na aventura, somando todas as partidas. */
  deaths = Number(load(STORAGE.deaths)) || 0;
  /** Combates vencidos e perdidos contra o clone, também somando tudo. */
  duels = [0, 1].map((i) => Number(load(STORAGE.duels)?.split(',')[i]) || 0) as [number, number];
  /** Fundo desfocado da janela; com o jogo parado, basta calcular uma vez. */
  private glass: { canvas: HTMLCanvasElement; key: string } | null = null;

  constructor(private view: View) {}

  get open() {
    return this.home || this.panel !== null;
  }

  /** No combate, como sempre: um espaço de habilidade e um de lança. Nos outros modos, só cajados. */
  private get duel() {
    return this.mode === 'clone';
  }

  /** O cajado na mão; no combate, é só a aparência da lança. */
  get skin(): SkinName {
    return (this.duel ? null : this.staffs[this.hand]) ?? this.staffs[0]!;
  }

  /** O cajado guardado nas costas. */
  get stowed(): SkinName | null {
    return this.duel || this.slots < 2 ? null : this.staffs[1 - this.hand]!;
  }

  /** Os cajados levados agora. */
  get carried(): SkinName[] {
    return this.staffs.slice(0, this.slots).filter((name) => name !== null);
  }

  /** Troca o da mão pelo das costas; falso se não há outro. */
  swap(): boolean {
    if (!this.stowed) return false;
    this.hand = 1 - this.hand;
    return true;
  }

  /** Muda quantos espaços há e volta ao primeiro cajado; o espaço que foi `won` pisca por um instante. */
  setSlots(count: number, won = false) {
    if (won && count > this.slots) this.fresh = performance.now() + 3000;
    this.slots = count;
    this.target = Math.min(this.target, count - 1);
    this.hand = 0;
  }

  owns(skin: SkinName) {
    return this.owned.has(skin);
  }

  /** Ganha um cajado, já na mão: num espaço vazio, se houver, ou no lugar do atual. */
  unlock(skin: SkinName) {
    this.owned.add(skin);
    save(STORAGE.staffs, [...this.owned].join());
    if (this.slots > 1 && !this.staffs[1]) this.hand = 1;
    this.staffs[this.hand] = skin;
    this.keep();
  }

  private keep() {
    save(STORAGE.skin, this.staffs.map((name) => name ?? '').join());
  }

  /** Põe um cajado no espaço escolhido, ou o tira, se já estava lá; falso se nada muda. */
  private equip(skin: SkinName): boolean {
    const { staffs } = this;
    // No combate a escolha é do primeiro espaço, que é o que aparece.
    const target = this.duel ? 0 : this.target;
    const other = staffs.indexOf(skin);
    if (other === target) {
      if (!target) return false;
      staffs[target] = null;
      this.hand = 0;
    } else {
      // Um que está em outro espaço troca de lugar, mas o primeiro não pode ficar vazio.
      if (other === 0 && !staffs[target]) return false;
      if (other >= 0) staffs[other] = staffs[target]!;
      staffs[target] = skin;
    }
    this.keep();
    return true;
  }

  /** Quantas cartas a janela aberta tem. */
  private get count() {
    return this.panel === 'skills' ? OFFERED_SKILLS.length : SKIN_NAMES.length;
  }

  /** Quantos espaços há no canto. */
  private get corners() {
    return this.duel ? 2 : this.slots;
  }

  private get cardHeight() {
    return this.panel === 'weapons' ? WEAPON_HEIGHT : this.panel === 'staffs' ? STAFF_CARD.height : CARD.height;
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
  tap(x: number, y: number): 'toggle' | 'skill' | 'staff' | 'mute' | 'restart' | 'home' | Mode | 'none' | null {
    const near = (box: { x: number; y: number }, side = 19) => Math.abs(x - box.x - SLOT / 2) < side && Math.abs(y - box.y - SLOT / 2) < side;
    for (let i = 0; i < this.corners; i++) {
      // Lado a lado, um não invade o toque do outro.
      if (!near(this.cornerHome(i), 15)) continue;
      const panel = !this.duel ? 'staffs' : i ? 'weapons' : 'skills';
      const same = this.panel === panel && (this.duel || this.target === i);
      if (!this.duel) this.target = i;
      this.show(same ? null : panel);
      return 'toggle';
    }
    if (this.home && near(this.pauseHome)) return this.toggleSound();
    if (this.panel === 'options' && near(this.exitHome)) {
      this.show(null);
      this.home = true;
      this.mode = 'snowman';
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
        return x >= card.x && x < card.x + this.modeWidth && y >= card.y && y < card.y + MODE_CARD.height;
      });
      if (!mode) return 'none';
      this.home = false;
      this.mode = mode;
      return mode;
    }
    const { left, top, width, height } = this.windowHome;
    const outside = x < left || y < top || x >= left + width || y >= top + height;
    if (outside || (this.panel !== 'options' && x > left + width - 26 && y < top + HEADER)) {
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
    const inCard = (_: string, i: number) => {
      const card = this.cardHome(i);
      return x >= card.x && x < card.x + this.cardWidth && y >= card.y && y < card.y + this.cardHeight;
    };
    if (this.panel !== 'skills') {
      const skin = SKIN_NAMES.find(inCard);
      return skin && this.owns(skin) && this.equip(skin) ? 'staff' : 'none';
    }
    const hit = OFFERED_SKILLS.find(inCard);
    if (!hit) return 'none';
    // Tocar na escolhida esvazia o espaço.
    this.skill = this.skill === hit ? null : hit;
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

  /** Os cartões ficam lado a lado; com a tela em pé, estreitam para caber. */
  private get modeWidth() {
    return Math.min(MODE_CARD.width, Math.floor((this.view.width - 8 - MODE_CARD.gap * (MODES.length - 1)) / MODES.length));
  }

  private modeHome(i: number) {
    const { height, gap } = MODE_CARD;
    const width = this.modeWidth;
    const left = Math.round((this.view.width - width * MODES.length - gap * (MODES.length - 1)) / 2);
    return { x: left + i * (width + gap), y: Math.round((this.view.height - height) / 2) };
  }

  private get slotHome() {
    return { x: Math.round(this.view.safe.left) + 12, y: Math.round(this.view.safe.top) + 9 };
  }

  /** Os espaços ficam em fila. */
  private cornerHome(i: number) {
    const { x, y } = this.slotHome;
    return { x: x + i * SLOT_STEP, y };
  }

  private get pauseHome() {
    return { x: this.view.width - Math.round(this.view.safe.right) - 12 - SLOT, y: this.slotHome.y };
  }

  /** Com a tela em pé só cabem duas cartas lado a lado. */
  private get columns() {
    return Math.max(1, Math.min(this.count, Math.floor(this.room / (CARD.narrow + CARD.gap))));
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
    const rows = Math.ceil(this.count / columns);
    const options = this.panel === 'options';
    const width = PAD * 2 + (options ? OPTIONS.length * (OPTION.width + OPTION.gap) - OPTION.gap : columns * (this.cardWidth + CARD.gap) - CARD.gap);
    const height = options ? OPTION.height + PAD * 2 : HEADER + PAD + rows * (this.cardHeight + CARD.gap) - CARD.gap;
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
    const inRow = Math.min(columns, this.count - row * columns);
    const start = Math.round((width - inRow * (this.cardWidth + CARD.gap) + CARD.gap) / 2);
    return { x: left + start + (i % columns) * (this.cardWidth + CARD.gap), y: top + HEADER + row * (this.cardHeight + CARD.gap) };
  }

  countDeath() {
    this.deaths++;
    save(STORAGE.deaths, String(this.deaths));
  }

  countDuel(won: boolean) {
    this.duels[won ? 0 : 1]++;
    save(STORAGE.duels, this.duels.join());
  }

  /** O que se conta neste modo: mortes na aventura, vitórias e derrotas no combate. */
  private get tally() {
    return this.mode === 'snowman' ? (['skull', this.deaths] as const) : this.mode === 'clone' ? ([this.duels[0], 'dash', this.duels[1]] as const) : null;
  }

  /** A contagem fica no centro, em cima; sem lugar entre os espaços e a pausa, vai para baixo dela. */
  private tallyHome(width: number) {
    const y = this.slotHome.y + (SLOT - 1) / 2;
    const edge = this.cornerHome(this.corners - 1).x + SLOT + 5;
    const x = Math.max(edge, Math.round((this.view.width - width) / 2));
    if (x + width <= this.pauseHome.x - 4) return { x, y };
    return { x: this.pauseHome.x + SLOT - width, y: y + SLOT };
  }

  draw(ctx: CanvasRenderingContext2D) {
    // Com uma janela aberta, os cartões sairiam por trás dela.
    if (this.home && !this.panel) MODES.forEach((mode, i) => this.drawMode(ctx, mode, this.modeHome(i)));
    if (this.panel) this.drawWindow(ctx);
    this.drawCorners(ctx);
    const { tally } = this;
    if (this.home || this.panel || !tally) return;
    const { x, y } = this.tallyHome(tallyWidth([...tally]));
    drawTally(ctx, [...tally], x, y);
  }

  private drawCorners(ctx: CanvasRenderingContext2D) {
    const middle = (SLOT - 1) / 2;
    for (let i = 0; i < this.corners; i++) {
      const slot = this.cornerHome(i);
      const skill = this.duel && !i;
      const staff = this.duel ? this.skin : this.staffs[i]!;
      const full = skill ? this.skill : staff;
      const left = this.fresh - performance.now();
      const blink = !this.duel && i === this.slots - 1 && left > 0 && Math.floor(left / 180) % 2 === 0;
      // Dos dois cajados, o dourado é o que está na mão.
      const color = full && (this.duel || i === this.hand) ? GOLD : LIGHT;
      ctx.globalAlpha = blink ? 0.8 : 0.45;
      panel(ctx, slot.x, slot.y, SLOT, SLOT, blink ? GOLD : DARK);
      ctx.globalAlpha = color === GOLD ? 0.95 : 0.55;
      frame(ctx, slot.x, slot.y, SLOT, SLOT, color);
      ctx.globalAlpha = 1;
      if (!full) icon(ctx, SYMBOLS.plus, slot.x + middle, slot.y + middle, LIGHT);
      else if (skill) drawSkill(ctx, this.skill!, slot.x + middle, slot.y + middle);
      else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(slot.x + 1, slot.y + 1, SLOT - 2, SLOT - 2);
        ctx.clip();
        drawWeapon(ctx, staff!, slot.x + middle, slot.y + middle);
        ctx.restore();
      }
      // Com mais de um, marca qual deles a janela preenche.
      if (this.panel === 'staffs' && this.slots > 1 && i === this.target) frame(ctx, slot.x - 2, slot.y - 2, SLOT + 4, SLOT + 4, LIGHT);
    }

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

  private drawMode(ctx: CanvasRenderingContext2D, mode: Mode, { x, y }: { x: number; y: number }) {
    const { height } = MODE_CARD;
    const width = this.modeWidth;
    const color = MODE_COLORS[mode];
    const [cx, cy] = [Math.round(x + width / 2), y + height / 2];
    ctx.globalAlpha = 0.88;
    panel(ctx, x, y, width, height, DARK);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, y + 2, width - 4, height - 4);
    ctx.clip();
    // Luz da cor do modo, em degraus, pulsando devagar.
    const glow = Math.round(Math.sin(performance.now() / 700) * 1.5);
    for (const [r, alpha] of [[40, 0.07], [31, 0.09], [22, 0.12]] as const) {
      ctx.globalAlpha = alpha;
      disc(ctx, cx, cy, r + glow, color);
    }
    ctx.globalAlpha = 1;
    drawEmblem((px, py, tone) => {
      ctx.fillStyle = tone;
      ctx.fillRect(px, py, 1, 1);
    }, mode, cx, cy, width, height, performance.now() / 1000, this.skin);
    ctx.restore();
    ctx.globalAlpha = 0.8;
    frame(ctx, x, y, width, height, color);
    ctx.globalAlpha = 1;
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
    if (this.panel !== 'skills') SKIN_NAMES.forEach((name, i) => this.drawStaff(ctx, name, this.cardHome(i)));
    else OFFERED_SKILLS.forEach((name, i) => this.drawCard(ctx, name, this.cardHome(i)));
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

  /** Cajado que o jogador pode equipar, com a habilidade embaixo; o que falta ganhar é só uma silhueta. */
  private drawStaff(ctx: CanvasRenderingContext2D, name: SkinName, { x, y }: { x: number; y: number }) {
    const { cardWidth: width, cardHeight: height } = this;
    const owned = this.owns(name);
    const place = this.duel ? -1 : this.staffs.slice(0, this.slots).indexOf(name);
    const chosen = this.duel ? this.skin === name : place === this.target;
    ctx.globalAlpha = chosen ? 0.2 : 0.09;
    panel(ctx, x, y, width, height, LIGHT);
    ctx.globalAlpha = chosen ? 1 : 0.3;
    frame(ctx, x, y, width, height, chosen ? GOLD : LIGHT);
    ctx.globalAlpha = 1;
    const cx = x + (width - 1) / 2;
    const cy = this.duel ? y + (height - 1) / 2 : y + 25;
    const r = Math.min(21, Math.floor(width / 2) - 4);
    disc(ctx, cx, cy, r, owned ? '#5f5a69' : DARK);
    disc(ctx, cx, cy, r, chosen ? GOLD : '#8d8aa3', 1);
    drawWeapon(ctx, name, cx, cy, owned ? undefined : '#5b566e');
    if (place >= 0 && this.slots > 1) number(ctx, String(place + 1), x + width - 7, y + 5, chosen ? GOLD : LIGHT);
    else if (chosen) icon(ctx, SYMBOLS.check, x + width - 9, y + 8, GOLD);
    if (this.duel) return;
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = LIGHT;
    ctx.fillRect(x + 8, y + 50, width - 16, 1);
    const skill = owned && STAFF_SKILL[name];
    // Sem habilidade, ou ainda por ganhar: só um traço.
    if (!skill) ctx.fillRect(Math.round(cx) - 3, y + 70, 7, 1);
    ctx.globalAlpha = 1;
    if (!skill) return;
    const stats = STAFF_STATS[skill] ?? SKILLS[skill].stats;
    const longest = Math.max(...stats.map((stat) => stat.value.length));
    const left = Math.round(cx - (13 + 3 + 11 + longest * 4 - 1) / 2);
    drawSkill(ctx, skill, left + 6, y + 70);
    stats.forEach((stat, i) => {
      const line = y + 70 + Math.round((i - (stats.length - 1) / 2) * 9);
      icon(ctx, SYMBOLS[stat.icon], left + 19, line, SYMBOL_COLORS[stat.icon]);
      number(ctx, stat.value, left + 27, line - 2, LIGHT);
    });
  }

  private drawCard(ctx: CanvasRenderingContext2D, name: SkillName, { x, y }: { x: number; y: number }) {
    const { height } = CARD;
    const width = this.cardWidth;
    const skill = SKILLS[name];
    const chosen = this.skill === name;
    ctx.globalAlpha = chosen ? 0.2 : 0.09;
    panel(ctx, x, y, width, height, LIGHT);
    ctx.globalAlpha = chosen ? 1 : 0.3;
    frame(ctx, x, y, width, height, chosen ? GOLD : LIGHT);
    ctx.globalAlpha = 1;

    const middle = x + (width - 1) / 2;
    disc(ctx, middle, y + 20, 14, DARK);
    disc(ctx, middle, y + 20, 14, chosen ? GOLD : '#8d8aa3', 1);
    drawSkill(ctx, name, middle, y + 20);
    if (chosen) icon(ctx, SYMBOLS.check, x + width - 7, y + 7, GOLD);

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

/** A lança na diagonal; `flat` pinta tudo de uma cor só. */
function drawWeapon(ctx: CanvasRenderingContext2D, skin: SkinName, x: number, y: number, flat?: string) {
  const plot = (px: number, py: number, color: string) => {
    ctx.fillStyle = flat ?? color;
    ctx.fillRect(px, py, 1, 1);
  };
  if (!flat && SKINS[skin]?.fire) drawFlame(plot, x, y, -Math.PI / 4, performance.now() / 1000, AURA);
  drawSpear(plot, x, y, -Math.PI / 4, undefined, undefined, skin);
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
