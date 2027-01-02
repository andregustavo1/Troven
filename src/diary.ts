import type { World } from './world/ecology';
import { DAY } from './world/sky';
import { importance, type Entry, type Leaf } from './world/chronicle';
import { plan, ROOMS } from './world/atlas';
import { KINDS, type Kind } from './life/species';
import { NAMES, PLACES } from './names';
import type { Hero } from './life/hero';
import type { Screen } from './screen';
import type { View } from './input';
import { bookArea, paintBook, drawSeal } from './folio';
import type { Contrast } from './contrast';

export interface Story {
  ink?: number;
  title: string;
  detail: string;
  faces: { kind: Kind; hidden: boolean }[];
  weather?: string;
  active?: boolean;
  fade?: boolean;
}
const NEWS: Record<string, string> = {
  storm: 'Thunder rolled',
  blizzard: 'Snow veiled the hills',
  flood: 'The waters rose',
  quake: 'The earth shook',
  eclipse: 'The sun went dark',
  drought: 'Rivers ran dry',
};

/** Só o que pode sair em tinta. Nunca repassar descrições, erros ou campos crus do registro. */
export function story(world: World, e: Entry): Story | null {
  if (!importance(e) || e[0] > world.time / DAY) return null;
  const [, what, a, b, c, d] = e;
  const faces: Story['faces'] = [];
  const name = (k: Kind, extinct = false) => {
    const hidden = k !== 'penguin' && !world.stats.seen[k];
    faces.push({ kind: k, hidden });
    return hidden && !extinct ? 'A shadow' : NAMES[k];
  };
  if (what === 'tempo') {
    const room = ROOMS.find((r) => r.region === a && world.known.has(r.id));
    const weather = String(b);
    return {
      title: NEWS[weather]!,
      detail: a === '*' ? 'Across the world' : room ? PLACES[room.region] : 'A distant land',
      faces,
      weather,
      active: Math.floor(e[0]) === world.log.today.day && world.log.happening(weather),
    };
  }
  if (!KINDS.includes(a as Kind)) return null;
  if (what === 'extinta' || what === 'voltou') {
    const fade = what === 'extinta';
    return { title: name(a as Kind, fade), detail: fade ? 'The last is gone' : 'Life returned', faces, fade };
  }
  const victim = name(a as Kind);
  const title = d === 'king' && !faces[0]!.hidden && a === 'penguin' ? 'The king fell' : victim + ' fell';
  const detail =
    c === 'eu'
      ? 'By your hand'
      : KINDS.includes(c as Kind)
        ? 'By ' + name(c as Kind).replace(/^A shadow$/, 'a shadow')
        : world.known.has(String(b))
          ? PLACES[plan(String(b)).region]
          : 'A distant land';
  return { title, detail, faces };
}

// O livro não entra na lista de coisas disputadas. É o mesmo exemplar em qualquer save da era.
const shelf = { room: 'ca1', x: 275, y: 448 };
const symbol = [
  '.dddddddd.',
  'dggggggggd',
  'dgpbbbbgpd',
  'dgbbgbbbpd',
  'dgbgygbbpd',
  'dgbbgbbbpd',
  'dgpbbbbgpd',
  'dggggggggd',
  'dwwwwwwwrd',
  '.ddddddddr',
];
const palette: Record<string, string> = { d: '#150e20', g: '#c79249', p: '#734345', b: '#35274a', y: '#fff1a6', w: '#efcf91', r: '#d84742' };

export class Diary {
  opened = false;
  private day: number | null = null;
  private unveiled = -Infinity;
  private turned = -Infinity;
  private direction = 1;
  private writing = new Map<Entry, number>();
  private readingDay = -1;
  private pointer?: { x: number; y: number; id: number };
  constructor(
    private world: World,
    private hero: Hero,
    private play: (pitch: number) => void
  ) {}
  private get now() {
    return this.world.time;
  }
  private get log() {
    return this.world.log;
  }
  private get here() {
    return this.hero.stage.id === shelf.room && !this.log.found;
  }
  discover() {
    const h = this.hero;
    if (!this.here || h.dead || h.absent || Math.abs(h.x - shelf.x) > 12 || Math.abs(h.foot - shelf.y) > 9) return false;
    this.log.found = true;
    h.stage.dust.star(shelf.x, shelf.y - 6, 14, '#ffe09b');
    this.open(true);
    return true;
  }
  drawItem(s: Screen) {
    if (!this.here) return;
    const { x, y } = shelf;
    for (const [j, row] of symbol.entries()) for (const [i, c] of [...row].entries()) if (c !== '.') s.plot(x + i - 5, y - 10 + j, palette[c]!);
    const f = (this.now * 0.65) % 1;
    s.plot(x - 2, y - 10 - Math.floor(f * 6), '#ffe9ab', Math.sin(f * Math.PI));
  }
  private open(first = false) {
    this.opened = true;
    this.hero.album = this.hero.bagged = this.hero.reading = false;
    this.day = null;
    this.writing.clear();
    this.readingDay = -1;
    this.log.unread = false;
    this.log.census(this.world.beings.values());
    this.unveiled = first ? this.now : -Infinity;
    this.turned = this.now;
    this.direction = 1;
    this.play(first ? 0.85 : 1.16);
  }
  close() {
    this.opened = false;
    this.pointer = undefined;
  }
  toggle() {
    if (!this.log.found || this.hero.dead) return;
    if (this.opened) this.close();
    else this.open();
  }
  private selected(pages: Leaf[]) {
    const p = pages.findIndex((l) => l.day === this.day);
    return p < 0 ? pages.length - 1 : p;
  }
  turn(direction: number, gold = false) {
    if (!this.opened) return;
    const pages = this.log.pages();
    const current = this.selected(pages);
    let next = current + direction;
    if (gold) {
      for (let i = 1; i <= pages.length; i++) {
        next = (current + direction * i + pages.length) % pages.length;
        if (pages[next]!.gold) break;
      }
    }
    if (!pages[next] || next === current) return;
    this.day = next === pages.length - 1 ? null : pages[next]!.day;
    this.writing.clear();
    this.readingDay = -1;
    this.direction = direction;
    this.unveiled = -Infinity;
    this.turned = this.now;
    this.play(direction > 0 ? 1.32 : 1.08);
  }
  private spot(view: View) {
    return { x: Math.round(view.width - view.safe.right) - 20 - (this.hero.being.souls?.length ? 58 : 29), y: Math.round(view.safe.top) + 15 };
  }
  down(view: View, x: number, y: number, id: number) {
    if (!this.log.found) return false;
    const q = this.spot(view);
    if (Math.abs(x - q.x) < 14.5 && Math.abs(y - q.y) < 14) {
      this.toggle();
      return true;
    }
    if (!this.opened) return false;
    this.pointer = { x, y, id };
    return true;
  }
  up(view: View, x: number, y: number, id: number, cancel = false) {
    const p = this.pointer;
    if (!p || id !== p.id) return;
    this.pointer = undefined;
    if (!this.opened || cancel) return;
    const q = bookArea(view);
    if (Math.abs(x - p.x) > 23 && Math.abs(x - p.x) > Math.abs(y - p.y)) this.turn(x < p.x ? 1 : -1);
    else if (Math.abs(x - q.ribbon) < 14 && y < q.top + 31 && this.log.pages().some((l) => l.gold)) this.turn(-1, true);
    else if (y > q.top + q.height - 32 && x < q.left + 43) this.turn(-1);
    else if (y > q.top + q.height - 32 && x > q.left + q.width - 43) this.turn(1);
    else this.close();
  }
  draw(ctx: CanvasRenderingContext2D, view: View, contrast: Contrast) {
    if (!this.log.found) return;
    const { x, y } = this.spot(view);
    if (this.opened) {
      const pages = this.log.pages(),
        i = this.selected(pages),
        page = pages[i]!;
      const lines: Story[] = [];
      const starts = new Map<Entry, number>();
      for (const e of page.lines) {
        const line = story(this.world, e);
        if (!line) continue;
        const start = this.writing.get(e) ?? (this.readingDay === page.day && i === pages.length - 1 ? this.now : -Infinity);
        starts.set(e, start);
        lines.push({ ...line, ink: Math.min(1, (this.now - start) / 1.1) });
      }
      this.writing = starts;
      this.readingDay = page.day;
      const age = this.now - this.unveiled;
      if (i === pages.length - 1) this.log.unread = false;
      paintBook(
        ctx,
        view,
        page,
        lines,
        this.now,
        i,
        pages.length,
        pages.some((l) => l.gold),
        age,
        this.direction * (age < 0.92 ? (age % 0.31) / 0.31 : Math.min(1, (this.now - this.turned) / 0.32))
      );
    }
    drawSeal(ctx, x, y, contrast.dark('codex', x, y, 8), this.log.unread, this.now, this.opened);
  }
}
