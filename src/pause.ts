import { FACE, faceOf } from './faces';
import type { State } from './cloud';
import { disc, icon } from './hud';
import { DEEP, type Contrast } from './contrast';
import type { View } from './input';
import { isApex, type Kind } from './life/species';
import { ORDER, friendsOf, lines, type Line } from './stats';
import type { World } from './world/ecology';
import { RELEASE } from './version';
import { DAY } from './world/sky';

/**
 * A pausa: um botão pequeno no canto e, com o jogo parado, seis botões grandes (voltar, som, estatísticas, diário, nuvem e recomeçar o mundo). As
 * estatísticas são o único lugar do jogo, fora do templo, em que há números: o usuário os pediu aqui.
 */
type Page = 'off' | 'menu' | 'anew' | number;

const ICONS = {
  pause: ['##.##', '##.##', '##.##', '##.##', '##.##', '##.##', '##.##'],
  play: ['##.......', '####.....', '######...', '########.', '#########', '########.', '######...', '####.....', '##.......'],
  sound: ['....#......', '...##...#..', '.####.#..#.', '#####..#.#.', '#####..#.#.', '#####..#.#.', '.####.#..#.', '...##...#..', '....#......'],
  mute: ['....#......', '...##......', '.####.#...#', '#####..#.#.', '#####...#..', '#####..#.#.', '.####.#...#', '...##......', '....#......'],
  stats: ['........##.', '........##.', '....##..##.', '....##..##.', '....##..##.', '.##.##..##.', '.##.##..##.', '.##.##..##.', '...........', '###########'],
  back: ['...#....', '..##....', '.#######', '########', '.#######', '..##....', '...#....'],
  anew: ['....####...', '..###..##..', '.##.....##.', '##....#####', '#......###.', '#.......#..', '#..........', '##.......##', '.##.....##.', '..##...##..', '...#####...'],
  yes: ['.........#', '........##', '.......##.', '......##..', '##...##...', '.##.##....', '..###.....', '...#......'],
  world: ['...#####...', '.###.#####.', '.#...####.#', '##...#####.', '#.....###..', '##.#...#...', '####.......', '.###....##.', '.##.....#..', '...#####...'],
  cloud: ['....###....', '...#...##..', '.##......#.', '#.........#', '#.........#', '.#########.'],
  diary: ['.########.', '##......#.', '##.####.#.', '##......#.', '##.####.#.', '##......#.', '##.###..#.', '##......#.', '.########.', '.#......#.', '.########.'],
  prev: ['...##', '..##.', '.##..', '##...', '.##..', '..##.', '...##'],
  next: ['##...', '.##..', '..##.', '...##', '..##.', '.##..', '##...'],
  skull: ['.###.', '#.#.#', '#####', '.###.', '.#.#.'],
  eye: ['.....', '.###.', '#.#.#', '.###.', '.....'],
} satisfies Record<string, string[]>;

/** Um desenho para cada conta. */
const SIGNS: Record<string, string[]> = {
  time: ['#########', '.#.....#.', '..#####..', '...###...', '....#....', '...#.#...', '..#.#.#..', '.#.###.#.', '#########'],
  life: ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'],
  day: ['....#....', '.#.....#.', '...###...', '..#####..', '#.#####.#', '..#####..', '...###...', '.#.....#.', '....#....'],
  death: ['..#####..', '.#######.', '##.###.##', '#..###..#', '####.####', '.#######.', '..#.#.#..', '..#.#.#..', '.........'],
  eye: ['.........', '..#####..', '.#..#..#.', '#..###..#', '#..###..#', '.#..#..#.', '..#####..', '.........', '.........'],
  kill: ['.......##', '......###', '.....###.', '#...###..', '##.###...', '.####....', '..##.....', '.#.##....', '#...##...'],
  soul: ['....#....', '....##...', '.#.###...', '.######..', '.#######.', '##.###.##', '##.###.##', '.#######.', '..#####..'],
  heart: ['.........', '.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  room: ['..#####..', '.#.....#.', '#.......#', '#.......#', '#.......#', '#....#..#', '#.......#', '#.......#', '#########'],
  region: ['....#....', '...###...', '...#.#...', '..#...#..', '..#..##..', '.#..#..#.', '.#.....##', '#.......#', '#########'],
  walk: ['.##......', '####.....', '####.....', '.##......', '......##.', '.##..####', '.##..####', '......##.', '......##.'],
  ride: ['...##....', '...##....', '..####...', '.......##', '.########', '########.', '.######..', '.#....#..', '.#....#..'],
  stab: ['......###', '.......##', '......#.#', '.....#...', '....#....', '...#.....', '..#......', '.#.......', '#........'],
  throw: ['......##.', '#.......#', '.......##', '##.....##', '......##.', '#....##..', '...###...', '.##......', '.........'],
  hit: ['#...#...#', '.#..#..#.', '..#.#.#..', '.........', '###...###', '.........', '..#.#.#..', '.#..#..#.', '#...#...#'],
  forge: ['.........', '..#######', '#########', '.#######.', '...####..', '...###...', '..#####..', '.#######.', '.........'],
  jump: ['....#....', '...###...', '..#####..', '....#....', '....#....', '....#....', '.........', '.#######.', '.........'],
  eat: ['.....#...', '....#....', '..##.#...', '.####..#.', '####.....', '#####..#.', '########.', '.######..', '..##.#...'],
  gift: ['..##.##..', '..#.#.#..', '#########', '#...#...#', '#########', '#...#...#', '#...#...#', '#...#...#', '#########'],
  voice: ['.......#.', '.....#..#', '##....#.#', '####..#.#', '######..#', '####..#.#', '##....#.#', '.....#..#', '.......#.'],
};
/** Algarismos miúdos, de três por cinco. */
const TINY: Record<string, string> = {
  0: '####.##.##.####', 1: '.#.##..#..#.###', 2: '###..#####..###', 3: '###..####..####', 4: '#.##.####..#..#', 5: '####..###..####', 6: '####..####.####', 7: '###..#..#.#..#.', 8: '####.#####.####', 9: '####.####..####',
  ':': '....#.....#....', '/': '..#..#.#.#..#..', k: '#..#.###.#.##.#', h: '#..#..####.##.#', '.': '.............#.',
};

const COLS = 7, ROWS = 3, CELL = { w: 46, h: 47 };
const PER = COLS * ROWS;
/** Uma página atrás da outra; os apex ficam na deles. */
const PAGES: Kind[][] = [ORDER.filter((k) => !isApex(k)), ORDER.filter(isApex)].flatMap((all) => Array.from({ length: Math.ceil(all.length / PER) }, (_, i) => all.slice(i * PER, (i + 1) * PER)));
const LAST = PAGES.length;
const PALE = '#f6f4ef', GRAY = '#8d8aa3', GOLD = '#f0c24a';
const QUIET = 'troven.mudo';
const { ceil, floor, hypot, min, round } = Math;

/** Um número curto: dos milhares em diante, só o começo. */
export const short = (n: number) => (n < 10000 ? `${floor(n)}` : n < 1e7 ? `${floor(n / 1000)}k` : '9999k');
/** Horas e minutos. */
export const clock = (s: number) => { const m = floor(s / 60); return `${floor(m / 60)}:${`${m % 60}`.padStart(2, '0')}`; };
const text = (l: Line) => (l.clock ? clock(l.value) : short(l.value)) + (l.of ? `/${l.of}` : '');

export class Pause {
  page: Page = 'off';
  muted = false;
  /** Os rostos já desenhados, acesos e apagados. */
  private faces = new Map<Kind, { lit: HTMLCanvasElement; dark: HTMLCanvasElement }>();
  private friends = -1;

  /** `changed` avisa quando o jogo parou, voltou ou mudou de som. */
  constructor(private view: View, private world: World, private changed: (pause: Pause) => void, private anew: () => void = () => {}, private cloud: { readonly state: State; open(): void } = { state: 'out', open() {} }, private diary: () => void = () => {}) {
    try { this.muted = localStorage.getItem(QUIET) === '1'; } catch { /* sem guardar, começa com som */ }
  }
  get on() { return this.page !== 'off'; }

  private spots() {
    const { width, height, safe } = this.view;
    const mid = round((safe.left + width - safe.right) / 2);
    return {
      button: { x: round(safe.left) + 20, y: round(safe.top) + 15 },
      menu: (['play', 'sound', 'stats', 'diary', 'cloud', 'anew'] as const).map((what, i) => ({ what, x: mid + round((i - 2.5) * 54), y: round(height / 2) })),
      // Recomeçar o mundo não tem volta: pergunta de novo, com o sim longe de onde o dedo estava.
      ask: (['yes', 'back'] as const).map((what, i) => ({ what, x: mid + (i ? 34 : -34), y: round(height / 2) + 30 })), globe: { x: mid, y: round(height / 2) - 26 },
      prev: { x: round(safe.left) + 18, y: round(height / 2) }, next: { x: round(width - safe.right) - 18, y: round(height / 2) },
    };
  }
  private go(page: Page) {
    const was = this.on;
    this.page = page;
    if (this.on && !was) this.friends = -1;
    if (was !== this.on) this.changed(this);
  }
  private mute() {
    this.muted = !this.muted;
    try { localStorage.setItem(QUIET, this.muted ? '1' : '0'); } catch { /* vale só por agora */ }
    this.changed(this);
  }
  private turn(by: number) { if (typeof this.page === 'number') this.page = (this.page + by + LAST + 1) % (LAST + 1); }

  /** Verdadeiro se o toque era da pausa. Parado, todos são. */
  tap(x: number, y: number): boolean {
    const s = this.spots();
    const on = (p: { x: number; y: number }, r: number) => hypot(x - p.x, y - p.y) < r;
    if (on(s.button, 18)) { this.go(this.page === 'off' ? 'menu' : this.page === 'menu' ? 'off' : 'menu'); return true; }
    if (!this.on) return false;
    if (this.page === 'menu') {
      const hit = s.menu.find((m) => on(m, 27));
      if (hit?.what === 'play') this.go('off');
      else if (hit?.what === 'sound') this.mute();
      else if (hit?.what === 'cloud') this.cloud.open();
      else if (hit?.what === 'diary') this.diary();
      else if (hit?.what === 'anew') this.go('anew');
      else if (hit) this.go(0);
    } else if (this.page === 'anew') {
      const hit = s.ask.find((m) => on(m, 27));
      if (hit?.what === 'yes') this.anew();
      else if (hit) this.go('menu');
    } else if (x < s.prev.x + 22) this.turn(-1);
    else if (x > s.next.x - 22) this.turn(1);
    return true;
  }
  key(code: string): boolean {
    if (code === 'Escape' || code === 'KeyP') { this.go(typeof this.page === 'number' || this.page === 'anew' ? 'menu' : this.on ? 'off' : 'menu'); return true; }
    if (code === 'KeyM') { this.mute(); return true; }
    if (!this.on) return false;
    if (this.page === 'menu') { if (code === 'Enter' || code === 'Space') this.go('off'); else if (code === 'Tab') this.go(0); }
    else if (code === 'ArrowRight' || code === 'KeyD') this.turn(1);
    else if (code === 'ArrowLeft' || code === 'KeyA') this.turn(-1);
    return true;
  }

  // ------------------------------------------------------------------ o desenho

  draw(ctx: CanvasRenderingContext2D, contrast?: Contrast) {
    const { view, page } = this;
    const { button, menu, ask, globe, prev, next } = this.spots();
    if (page === 'off') {
      const dark = contrast?.dark('pause', button.x, button.y, 5);
      ctx.globalAlpha = dark ? 0.62 : 0.5;
      icon(ctx, ICONS.pause, button.x, button.y, dark ? DEEP : PALE);
      ctx.globalAlpha = 1;
      return;
    }
    ctx.globalAlpha = page === 'menu' ? 0.62 : 0.9;
    ctx.fillStyle = '#120c18';
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.globalAlpha = 1;
    if (page === 'menu') {
      for (const { what, x, y } of menu) {
        disc(ctx, x, y, 21, '#2b2233');
        disc(ctx, x, y, 21, what === 'play' ? GOLD : GRAY, 1);
        icon(ctx, ICONS[what === 'sound' && this.muted ? 'mute' : what], x, y, (what === 'sound' && this.muted) || (what === 'cloud' && this.cloud.state === 'out') ? GRAY : PALE);
        if (what === 'cloud') this.news(ctx, x, y + 11);
      }
      // A versão, apagada, no canto de baixo.
      this.write(ctx, RELEASE, round(view.width - view.safe.right) - RELEASE.length * 4 - 6, round(view.height - view.safe.bottom) - 11, '#6f6a86');
      return;
    }
    icon(ctx, ICONS.back, button.x, button.y, PALE);
    if (page === 'anew') {
      icon(ctx, ICONS.world, globe.x, globe.y, PALE);
      icon(ctx, ICONS.anew, globe.x, globe.y + 22, GOLD);
      for (const { what, x, y } of ask) {
        disc(ctx, x, y, 21, '#2b2233');
        disc(ctx, x, y, 21, what === 'yes' ? '#e0485a' : GRAY, 1);
        icon(ctx, ICONS[what], x, y, PALE);
      }
      return;
    }
    icon(ctx, ICONS.prev, prev.x, prev.y, PALE);
    icon(ctx, ICONS.next, next.x, next.y, PALE);
    const mid = round((prev.x + next.x) / 2);
    for (let i = 0; i <= LAST; i++) { ctx.fillStyle = i === page ? GOLD : '#4a4256'; ctx.fillRect(mid - LAST * 4 + i * 8 - 1, round(view.height - view.safe.bottom) - 7, 3, 3); }
    if (page === 0) this.ledger(ctx, mid); else this.album(ctx, mid, page - 1);
  }

  /** Embaixo da nuvem: fora da conta, nada; mandando, pontos que andam; guardado, um sinal de certo; sem conseguir, um xis. */
  private news(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const { state } = this.cloud;
    if (state === 'busy') for (let i = 0; i < 3; i++) { ctx.fillStyle = i === floor(performance.now() / 220) % 3 ? GOLD : '#5c5468'; ctx.fillRect(x - 5 + i * 4, y, 2, 2); }
    else if (state === 'idle') icon(ctx, ['....#', '...#.', '#.#..', '.#...'], x, y, '#8fd06a');
    else if (state === 'fail') icon(ctx, ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], x, y, '#e0485a');
  }

  /** As contas dele, e a fila de quem já o matou. */
  private ledger(ctx: CanvasRenderingContext2D, mid: number) {
    const { world, view } = this;
    const { stats } = world;
    if (this.friends < 0) this.friends = friendsOf(world.hero, world.beings.values());
    const list = lines(stats, world.time / DAY, world.known, this.friends);
    const [cols, w, h] = [4, 78, 22];
    const killers = ORDER.filter((k) => stats.fell[k]).sort((a, b) => stats.fell[b]! - stats.fell[a]!).slice(0, 9);
    const rows = ceil(list.length / cols);
    const top = round((view.height - rows * h - (killers.length ? 34 : 0)) / 2) + 2;
    for (const [i, l] of list.entries()) {
      const [x, y] = [mid - (cols * w) / 2 + (i % cols) * w + 8, top + floor(i / cols) * h];
      icon(ctx, SIGNS[l.icon]!, x + 4, y + 5, l.value ? GOLD : '#5c5468');
      this.write(ctx, text(l), x + 15, y, l.value ? PALE : '#5c5468', 2);
    }
    if (!killers.length) return;
    const y = top + rows * h + 2;
    const left = mid - round(((killers.length + 0.6) * 32) / 2);
    icon(ctx, SIGNS.death!, left + 4, y + 11, '#e0485a');
    for (const [i, k] of killers.entries()) {
      const x = left + 20 + i * 32;
      this.face(ctx, k, x, y, true);
      const n = short(stats.fell[k]!);
      this.write(ctx, n, x + 13 - n.length * 2, y + FACE.h + 2, PALE);
    }
  }

  /** As criaturas: as que ele ainda não viu ficam apagadas. Embaixo, quantas matou e quantas viu. */
  private album(ctx: CanvasRenderingContext2D, mid: number, page: number) {
    const { view, world: { stats } } = this;
    const [x0, y0] = [mid - round((COLS * CELL.w) / 2), round((view.height - 8 - ROWS * CELL.h) / 2)];
    for (const [i, kind] of PAGES[page]!.entries()) {
      const [x, y] = [x0 + (i % COLS) * CELL.w, y0 + floor(i / COLS) * CELL.h];
      const [seen, slain] = [stats.seen[kind] ?? 0, stats.slain[kind] ?? 0];
      const left = x + ((CELL.w - FACE.w) >> 1);
      ctx.fillStyle = isApex(kind) ? (seen ? GOLD : '#5a4a2a') : seen ? '#5c5468' : '#2f2838';
      ctx.fillRect(left - 2, y + 1, FACE.w + 4, FACE.h + 4);
      ctx.fillStyle = seen ? '#2b2233' : '#1a141f';
      ctx.fillRect(left - 1, y + 2, FACE.w + 2, FACE.h + 2);
      this.face(ctx, kind, left, y + 3, seen > 0);
      const [a, b] = [short(slain), short(seen)];
      const wide = 7 + a.length * 4 + 5 + 7 + b.length * 4;
      let at = x + round((CELL.w - wide) / 2);
      for (const [sign, n, text] of [[ICONS.skull, slain, a], [ICONS.eye, seen, b]] as const) {
        icon(ctx, sign, at + 2, y + 32, n ? (sign === ICONS.skull ? '#e0485a' : GOLD) : '#4a4256');
        this.write(ctx, text, at + 7, y + 30, n ? PALE : '#4a4256');
        at += 7 + text.length * 4 + 5;
      }
    }
  }

  /** Desenhar um rosto custa um pouco: só alguns por quadro, e os outros aparecem nos seguintes. */
  private face(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, lit: boolean) {
    let f = this.faces.get(kind);
    if (!f) {
      if (performance.now() - this.began > 9) return;
      const px = faceOf(kind);
      this.faces.set(kind, (f = { lit: paint(px), dark: paint(px.map(dimmed)) }));
    }
    ctx.drawImage(lit ? f.lit : f.dark, x, y);
  }
  /** Quando o quadro começou a ser desenhado. */
  began = 0;

  private write(ctx: CanvasRenderingContext2D, what: string, x: number, y: number, color: string, big = 1) {
    ctx.fillStyle = color;
    for (const ch of what) {
      const g = TINY[ch];
      if (g) for (let i = 0; i < 15; i++) if (g[i] === '#') ctx.fillRect(x + (i % 3) * big, y + floor(i / 3) * big, big, big);
      x += 4 * big;
    }
  }
}

/** Só o vulto: o contorno some e sobra uma sombra do que ele é. */
export function dimmed(c: number): number {
  if (!c) return 0;
  const l = ((c & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + ((c >> 16) & 255) * 0.11) / 255;
  const v = min(1, 0.55 + l * 0.5);
  return (0xff000000 | (round(72 * v) << 16) | (round(54 * v) << 8) | round(60 * v)) >>> 0;
}
function paint(px: Uint32Array): HTMLCanvasElement {
  const c = document.createElement('canvas');
  [c.width, c.height] = [FACE.w, FACE.h];
  const bytes = new Uint8ClampedArray(px.length * 4);
  new Uint32Array(bytes.buffer).set(px);
  c.getContext('2d')!.putImageData(new ImageData(bytes, FACE.w, FACE.h), 0, 0);
  return c;
}
