import { relics } from '../relics';
import type { Mood } from './acts';
import { hypot } from '../fast';
import { isFood, type Item } from '../items';
import type { Legs } from '../nav';
import type { Terrain } from '../terrain';
import { FALLEN, FRUITS, OVER, type Fruit } from '../world/fruits';
import { DAY, type Sky } from '../world/sky';
import { legsKey, placesOf } from '../world/spots';
import { badgeOf, lit, carries, claimOf, massOf, might, type Being } from './being';
import type { Genes } from './brood';
import { growth, strain } from './climate';
import { GRIP, HOLDING, loosen, type Tie } from './grip';
import { ages, spend } from './hunger';
import type { Call, Clutch, Haunt, Life, Mark, Scene, Self, Thing } from './life';
import type { Mind } from './mind';
import { toward } from './senses';
import { SPECIES, has, type Kind } from './species';

/** Dias que uma marca dura, e quantas cabem numa sala. */
export const MARKED = 1.4;
const MARKS = 14;
const { min } = Math;

/** O resto do mundo, do lado de fora de um lugar. */
export interface Realm {
  /** Alguém saiu por ali; `tie`, se foi junto de outro, quem segura quem. */
  left(who: Self, by: Haunt, from: Ground, tie?: Tow): void;
  died(who: Self, by: Life | null, from: Ground): void;
  /** Um acertou o outro: só o diário quer saber. */
  fought(by: Kind, who: Kind): void;
  /** Não sobrou nada do cadáver. */
  gone(who: Self): void;
  /** Nasceu alguém: o mundo lhe dá um nome e um corpo, e o põe no lugar. */
  hatched(genes: Genes, x: number, y: number, from: Ground): void;
  /** O número do próximo ninho, bando ou bicho. */
  next(): number;
  /** Ainda cabe mais gente desta espécie na região? É o limite da terra, que ninguém conhece. */
  fits(kind: Kind, from: Ground): boolean;
  /** Para que lado fica uma sala, a partir daqui, para quem anda deste jeito. */
  way(who: Being, from: string, to: string): string | null;
  /** O cheiro de um par, trazido de longe pelo ar: em que sala está quem o solta. */
  scent(who: Being, from: string): string | null;
  /** O cheiro que os caçadores de fora do bando deixam numa sala. */
  musk(who: Being, room: string): number;
  /** Um chamado forte, que passa das paredes. */
  echo(call: Call, from: Ground): void;
}

/** Dois que atravessam uma passagem presos um ao outro; com `ride`, `by` vai nas costas de `who`. */
export interface Tow { by: number; who: number; firm: number; ride?: boolean }
/** O que quem vai montado pede ao outro: para os lados, para cima ou para baixo, de -1 a 1. */
export interface Reins { x: number; y: number }

/** O que os outros podem fazer com alguém, seja o corpo de perto ou o simples, de longe. */
export interface Peer extends Self {
  /** Quem ele tem na boca ou na mão, e quem o tem: o lugar os liga e desliga. */
  grip: Peer | null;
  captor: Peer | null;
  steed: Peer | null;
  rider: Peer | null;
  /** Onde se senta nas costas dele. */
  readonly seat: { x: number; y: number };
  /** Para onde manda, quem é guiado por mãos de fora; os outros mandam com a cabeça. */
  readonly reins: Reins | null;
  /** Posto nas costas do outro, neste ponto. */
  sit(x: number, foot: number, steed: Peer): void;
  /** Desceu; `thrown`, se foi jogado. */
  alight(steed: Life, thrown: boolean): void;
  /** Quanto se debate para se soltar: 0 é deixar-se levar, 1 é com vontade. */
  readonly wriggle: number;
  /** Quanto segura bem: dentes grandes seguram mais que uma nadadeira. */
  readonly jaw: number;
  /** Largaram-no, ou, com `fought`, ele se soltou à força. */
  freed(by: Life, fought: boolean): void;
  /** Quem ele segurava escapou. */
  slipped(who: Life): void;
  /** A cabeça que manda nele; nulo para quem é guiado por mãos de fora. */
  readonly mind: Mind | null;
  /** Alguém que ele acompanhava saiu por esta passagem. */
  lost(who: Life, by: Haunt): void;
  /** Dois outros se bateram: `by` acertou `who`. */
  saw(by: Life, who: Life): void;
  /** Alguém lhe tira o que tem na mão. */
  snatch(by: Life): Item | null;
  /** Alguém lhe estende uma coisa: aceita? */
  receive(item: Item, by: Life): boolean;
  /** Anota no indivíduo onde ele está. */
  mark(): void;
  /** Posto de lado: o mesmo, e o que ainda voava dele fica por ali. */
  close(): void;
  /** O que saiu da mão dele e ainda não parou. */
  readonly astray: { item: Item; x: number; y: number } | null;
}

/**
 * Um lugar com gente dentro. É a base da sala em que o jogador está (`Stage`) e das outras, mais simples (`Field`): quem
 * mora nelas vive pelas mesmas regras.
 */
export abstract class Ground<P extends Peer = Peer> implements Scene {
  lives: P[] = [];
  calls: Call[] = [];
  things: Thing[] = [];
  clutches: Clutch[] = [];
  marks: Mark[] = [];
  haunts: Haunt[] = [];
  fruits: Fruit[] = [];
  private orchards = new Map<string, readonly Fruit[]>();
  abstract readonly id: string;
  abstract readonly land: Terrain | null;
  abstract sky: Sky;
  /** Quem manda aqui, com que folga, e quem disputa. Zero é ninguém. */
  owner = 0;
  rival = 0;
  /** Quanto se brigou aqui nos últimos tempos. */
  strife = 0;
  random: () => number = Math.random;
  /** Quem está segurando quem. */
  readonly ties: Tie<P>[] = [];
  /** A linha d'água de agora, em pixels; negativa onde não há água parada. */
  line = -1;
  private wells: { y: number; wet: boolean }[] | null = null;
  private aims = new Map<Life, { at: number; who: Life | null }>();
  private readonly views = new Map<Legs, Haunt[]>();
  private whole: Haunt[] | null = null;

  constructor(public time: number, readonly realm: Realm | null) {}

  abstract light(x: number, y: number): number;
  abstract roofed(x: number, y: number): boolean;
  /** O mesmo alcance ao longe e na sala. A ira precisa de um alvo. */
  protected wither(dt: number) {
    if (!this.lives.some(l => l.being.weakness || l.being.kind === 'caveira' || l.being.souls && lit(l.being).includes('caveira'))) return;
    const sources = this.lives.filter(l => !l.dead && (l.being.kind === 'caveira' || l.being.souls && lit(l.being).includes('caveira')));
    for (const l of this.lives) {
      const b = l.being;
      if (!sources.length && !b.weakness) continue;
      const i = l.mind?.intent;
      const exposed = !l.dead && sources.some(o => {
        if (o === l || hypot(o.x-l.x,o.y-l.y) > 112 + o.half + l.half || o.spare?.(l)) return false;
        const aggressive = i ? i.who?.life === o && (i.act === 'hunt' || i.act === 'fight' || i.strike)
          : (l.striking || l.tense >= 1) && (o.x-l.x)*l.facing >= -o.half;
        return (aggressive || (b.fightingUntil ?? 0) > this.time && b.foe === o.being.id)
          && this.clear(o.x,o.y,l.x,l.y);
      });
      b.weakness = Math.max(0, Math.min(1, (b.weakness ?? 0) + dt * (exposed ? 0.75 : -1.6)));
    }
  }
  abstract clear(ax: number, ay: number, bx: number, by: number): boolean;

  /** Quão quente está aqui: a céu aberto manda o tempo; debaixo da terra é sempre parecido; a água esfria, e um fogo aquece quem chega perto. */
  warmth(x: number, y: number): number {
    const { sky } = this;
    let heat = this.roofed(x, y) ? sky.earth * 0.7 + sky.heat * 0.3 : sky.heat;
    if (this.line >= 0 && y > this.line) heat -= 0.12;
    for (const h of this.haunts) if (h.hot) heat = Math.max(heat, heat + (0.35 - heat) * Math.max(0, 1 - hypot(h.x - x, h.y - y) / 120));
    return heat;
  }
  /** Quanto o calor ou o frio daqui castiga alguém. */
  harsh(who: Life) {
    return strain(this.warmth(who.x, who.y), who.badge.kind);
  }

  private uneasy = { quake: false, dark: false };
  /** A terra começou a tremer, ou o sol a sumir: todo mundo aqui se assusta, cada um na medida da sua coragem. */
  protected frights(): number {
    const { sky, uneasy, time } = this;
    const [quake, dark] = [sky.tremor > 0.08, sky.eclipse > 0.45 && sky.phase === 'day'];
    const shock = quake && !uneasy.quake ? sky.tremor : 0;
    if (shock || (dark && !uneasy.dark)) for (const l of [...this.lives]) if (!l.dead) l.mind?.shaken(shock ? 0.35 + shock * 0.65 : 0.3, time);
    this.uneasy = { quake, dark };
    return shock;
  }

  /** A água mudou de altura: o que era seco molha, o que era fundo pode secar. */
  protected soak(base: number, line: number) {
    this.line = line;
    this.wells ??= this.haunts.map((h) => ({ y: h.y, wet: h.wet }));
    for (const [i, h] of this.haunts.entries()) {
      const { y } = this.wells[i]!;
      if (h.kind === 'water') h.y = y + line - base;
      else if (h.kind === 'deep') h.y = Math.max(y, line + 12);
      else h.wet = h.y - 6 > line;
    }
    // Ninho de quem não é da água não aguenta debaixo dela.
    for (const c of [...this.clutches]) if (c.y - 5 > line && !SPECIES[c.kind].brood?.nest.some((n) => n === 'deep' || n === 'water')) this.clutches.splice(this.clutches.indexOf(c), 1);
  }

  /** A sala, para quem anda deste jeito: só com os lugares a que ele chega. */
  reachable(legs: Legs): Haunt[] {
    // Os lugares são sempre os da sala inteira, mesmo perguntado no meio de uma vista.
    const all = this.whole ?? this.haunts;
    let v = this.views.get(legs);
    if (!v) {
      const reach = placesOf(this.id).reach(legs);
      this.views.set(legs, (v = all.filter((_, i) => reach[i] ?? true)));
    }
    return v;
  }
  /** Pensa vendo só os lugares aonde estas pernas chegam. É a própria cena, e não uma cópia dela: isto roda o tempo todo. */
  think(mind: { think(scene: Scene, dt: number): void }, legs: Legs, dt: number) {
    const seen = this.reachable(legs);
    this.whole = this.haunts;
    this.haunts = seen;
    try { mind.think(this as unknown as Scene, dt); } finally { this.haunts = this.whole; this.whole = null; }
  }

  /** Todos veem a mesma cena de fora, então basta fazer a conta uma vez a cada instante. */
  toward(o: Life): Life | null {
    let a = this.aims.get(o);
    if (!a || this.time - a.at > 0.08) {
      const who = toward(o, this.lives);
      a = { at: this.time, who: who && this.clear(o.x, o.y, who.x, who.y) ? who : null };
      this.aims.set(o, a);
    }
    return a.who;
  }

  // Um só acontecimento para ouvidos, desenho e áudio. A decisão e a reação do corpo
  // podem coincidir no mesmo passo. Só a primeira passa, inclusive na sala distante.
  private readonly spoke = new WeakMap<Life, number>();

  say(from: Life, mood: Mood) {
    const kind = mood === 'reply' ? 'reply' : mood === 'greet' ? 'greet' : mood === 'threat' ? 'warning' : 'voice';
    this.call({ from, kind, about: null, x: from.x, y: from.y, far: 170 });
  }

  protected voiced(_call: Call) {}

  call(call: Omit<Call, 'at'>) {
    const { from, kind } = call;
    if (!SPECIES[from.badge.kind].voice) return;
    const interval = kind === 'voice' ? 2.4 : kind === 'calm' && has(from.badge.kind, 'calm') ? 2 : 0.45;
    if (this.time - (this.spoke.get(from) ?? -Infinity) < interval) return;
    this.spoke.set(from, this.time);
    const made = { ...call, at: this.time };
    this.calls.push(made);
    this.voiced(made);
    if (call.far > 300) this.realm?.echo(made, this);
  }
  /** Para que lado fica um lugar, para quem mora nele ou o conhece. */
  way(who: Being, to: string) {
    return this.realm ? this.realm.way(who, this.id, to) : this.haunts.some((h) => h.to === to) ? to : null;
  }

  /** De onde vem o cheiro de um par; nulo se o ar não traz nenhum. */
  scent(who: Being) {
    return this.realm?.scent(who, this.id) ?? null;
  }
  musk(who: Being, room: string) {
    return this.realm?.musk(who, room) ?? 0;
  }

  band() {
    return this.realm?.next() ?? Math.floor(this.random() * 1e9);
  }
  /** A marca nova cobre a que houver no mesmo canto, de quem quer que fosse. */
  brand({ being, x, foot }: Self) {
    for (let i = this.marks.length - 1; i >= 0; i--) { const m = this.marks[i]!; if (Math.abs(m.x - x) < 26 && Math.abs(m.y - foot) < 30) this.marks.splice(i, 1); }
    this.marks.push({ x: Math.round(x), y: Math.round(foot), clan: claimOf(being), kind: being.kind, coat: being.coat, at: this.time });
    if (this.marks.length > MARKS) this.marks.shift();
  }

  enter(who: P) {
    this.lives.push(who);
  }
  /** Sai por uma passagem; quem estava atrás dele fica sabendo por onde. Quem ele segura vai junto, e quem o segura, se for mais leve. */
  leave(who: P, by: Haunt) {
    if (!this.lives.includes(who)) return;
    const lighter = (a: P, b: P) => massOf(a.being) <= massOf(b.being) * 1.15;
    const tie = this.ties.find((t) => t.by === who && (t.who.dead || t.who.wriggle <= 0 || lighter(t.who, who))) ?? this.ties.find((t) => t.who === who && lighter(t.by, who));
    const tow = tie && { by: tie.by.being.id, who: tie.who.being.id, firm: tie.firm };
    // Montados, vão os dois, se quem carrega couber na passagem.
    const { rider, steed } = who;
    const ride = rider ? { by: rider.being.id, who: who.being.id, firm: 1, ride: true } : steed && by.kind === 'door' ? { by: who.being.id, who: steed.being.id, firm: 1, ride: true } : null;
    const along = ride ? ((rider ?? steed) as P) : tie && (tie.by === who ? tie.who : tie.by);
    this.remove(who);
    who.close();
    this.fade(who, by);
    for (const l of this.lives) l.lost(who, by);
    this.realm?.left(who, by, this, ride ?? tow);
    if (!along || !this.remove(along)) return;
    along.close();
    this.fade(along, by, who);
    this.realm?.left(along, by, this, ride ?? tow);
  }
  /** Já saiu, para as regras; onde há corpos de verdade, ainda se vê o resto dele passar. `behind`: vai preso a este. */
  protected fade(_who: P, _by: Haunt, _behind?: P) {}
  /** O cadáver acabou: comido ou desfeito. */
  vanish(who: P) {
    if (!this.remove(who)) return;
    this.feed(who, 0.25 + Math.min(1, massOf(who.being) * 0.2));
    this.realm?.gone(who);
  }
  protected remove(who: P): boolean {
    const i = this.lives.indexOf(who);
    if (i < 0) return false;
    this.lives.splice(i, 1);
    this.aims.delete(who);
    for (let k = this.ties.length - 1; k >= 0; k--) { const t = this.ties[k]!; if (t.by === who || t.who === who) this.untie(t, false, true); }
    if (who.steed) this.part(who, who.steed as P);
    if (who.rider) this.part(who.rider as P, who);
    return true;
  }

  // ------------------------------------------------------------------ montar

  /** `by` sobe nas costas de `on`, se ele deixar. `sure` é para quem já vinha montado. */
  mount(by: P, on: P, sure = false): boolean {
    if (by === on || by.dead || on.dead || by.steed || by.rider || on.rider || on.steed || by.captor || on.captor || by.grip || massOf(by.being) > massOf(on.being) * 0.42) return false;
    if (!sure && !carries(on.being, badgeOf(by.being))) return false;
    by.steed = on;
    on.rider = by;
    by.sit(on.seat.x, on.seat.y, on);
    return true;
  }
  dismount(by: P, thrown = false) {
    const steed = by.steed as P | null;
    if (!steed) return;
    this.part(by, steed);
    by.alight(steed, thrown);
  }
  private part(by: P, on: P) {
    by.steed = on.rider = null;
  }
  /** Quem vai montado acompanha quem o leva; quem perdeu a confiança, ou as forças, joga o outro no chão. */
  protected astride() {
    for (const l of [...this.lives]) {
      const on = l.steed;
      if (!on) continue;
      if (l.dead || on.dead) this.dismount(l);
      else if (on.stunned || on.captor || !carries(on.being, badgeOf(l.being))) this.dismount(l, true);
      else l.sit(on.seat.x, on.seat.y, on);
    }
  }

  // ------------------------------------------------------------------ segurar

  /** `by` agarra `who`, vivo ou morto. Quem já segura alguém, ou está na mão dele, não pode. */
  clasp(by: P, who: P, firm = 1): boolean {
    if (who.rules?.(by.being.kind) || !HOLDING.on || by === who || by.grip || by.dead || by.steed === who || who.steed === by || who.grip === by || who.hidden >= 1) return false;
    this.ties.push({ by, who, firm, taut: 0, since: this.time });
    by.grip = who;
    who.captor = by;
    return true;
  }
  /** Abre a mão. */
  release(by: P) {
    const t = this.ties.find((q) => q.by === by);
    if (t) this.untie(t, false);
  }
  private untie(t: Tie<P>, fought: boolean, gone = false) {
    const i = this.ties.indexOf(t);
    if (i < 0) return;
    this.ties.splice(i, 1);
    const { by, who } = t;
    by.grip = null;
    who.captor = this.ties.find((q) => q.who === who)?.by ?? null;
    if (gone) return;
    who.freed(by, fought);
    if (fought) by.slipped(who);
  }
  /** Quem não quer ser levado se debate, e quem disputa a mesma carcaça puxa: a pega cede até soltar. */
  protected wrestle(dt: number) {
    for (const t of [...this.ties]) {
      const { by, who } = t;
      if (by.dead || by.stunned || who.hidden >= 1) { this.untie(t, false); continue; }
      let fight = 0;
      if (who.dead) { for (const q of this.ties) if (q !== t && q.who === who) fight += loosen(by.being, q.by.being, by.jaw, min(t.taut, q.taut) * 0.5); }
      else if (who.wriggle > 0) {
        fight = loosen(by.being, who.being, by.jaw, who.wriggle);
        spend(who.being, 'push', who.wriggle * dt);
        spend(by.being, 'push', min(1, who.wriggle) * dt);
      }
      t.firm = fight ? t.firm - fight * dt : min(1, t.firm + GRIP.mend * dt);
      if (t.firm <= 0) this.untie(t, true);
    }
  }

  /** Todos os que `by` bateu ou deixou de bater são vistos pelos outros. */
  fought(by: Life, who: Life) {
    for (const l of this.lives) if (l === by || l === who) { l.being.foe = (l === by ? who : by).badge.id; l.being.fightingUntil = this.time + 3; }
    this.strife = Math.min(4, this.strife + 0.05);
    this.realm?.fought(by.badge.kind, who.badge.kind);
    for (const l of this.lives) if (l !== by && l !== who && !l.dead) l.saw(by, who);
  }

  drop(item: Item, x: number, y: number, vx = 0, vy = -60, by = 0): Thing {
    const thing: Thing = { item, x, y, vx, vy, angle: item.type === 'spear' ? (vx < 0 ? Math.PI : 0) : 0, still: false, by, age: 0, kept: false };
    this.things.push(thing);
    return thing;
  }
  /** Separam-se no pouso, mesmo quando o corpo esconde as três peças. */
  safePlace(item: Item, x: number, y: number) {
    const place = this.landing(x, y);
    const side = item.type === 'raw' && relics.get(item.of);
    if (side) {
      const dx = side.side === 'shaft' ? -1 : 1;
      const spot = this.reachable(SPECIES.penguin.legs).find(h => h.x === place.x && h.y === place.y);
      place.x += dx * Math.min(17, Math.max(0, ((spot?.wide ?? 0) - 6) / 2));
    }
    return place;
  }
  /** Onde uma alma pousa: o mais perto possível de onde caiu, mas só onde um pinguim chega. */
  landing(x: number, y: number) {
    let best = { x, y };
    let top = Infinity;
    for (const h of this.reachable(SPECIES.penguin.legs)) {
      if (h.to || h.kind === 'deep' || h.kind === 'water') continue;
      const d = hypot(h.x - x, (h.y - y) * 1.3) + (h.wet ? 160 : 0);
      if (d < top) [best, top] = [{ x: h.x, y: h.y }, d];
    }
    return best;
  }
  /** Uma coisa que já parou: a lança cravada, no ângulo em que ficou. */
  rest(item: Item, x: number, y: number, angle: number, by = 0): Thing {
    if (item.type === 'spear' && relics.has(item.shaft)) {
      const p = this.landing(x,y);
      if (hypot(p.x-x,p.y-y) > 32) { x = p.x; y = p.y; angle = 0; }
    }
    const thing = this.drop(item, x, y, 0, 0, by);
    thing.angle = angle;
    thing.still = thing.stuck = true;
    return thing;
  }
  /** Alguém leva uma coisa. Se era do tesouro de quem está vendo, ele não perdoa; se alguém a deixou ali para ele, agradece. */
  take(thing: Thing, by?: P) {
    if (thing.pin) return false;
    const i = this.things.indexOf(thing);
    if (i < 0) return false;
    this.things.splice(i, 1);
    const owner = by && thing.by && thing.by !== by.being.id ? this.lives.find((l) => l.being.id === thing.by && !l.dead) : null;
    if (!owner || !by) return true;
    const { den, home } = owner.being;
    if (owner.mind && home === this.id && den && hypot(den.x - thing.x, den.y - thing.y) < 110) { if ((owner.mind.tracks.get(by.being.id)?.sure ?? 0) > 0.35) owner.mind.wronged(by, 0.55, this.time); }
    else if (by.mind && thing.age < 40 && (by.mind.tracks.get(owner.being.id)?.sure ?? 0) > 0.4) by.mind.pleased(owner, 0.12 + by.being.temper.greedy * 0.14, this.time);
    return true;
  }

  /** Põe os ovos, ou deixa os filhotes, neste lugar. */
  lay(being: Being, x: number, y: number) {
    const { brood } = being;
    if (!brood) return;
    being.brood = null;
    const { way, wait } = SPECIES[being.kind].brood!;
    const due = this.time + (way === 'live' ? 0 : way === 'bud' ? 6 : wait * DAY);
    being.nest = { room: this.id, x, y, until: due + 0.6 * DAY };
    if (this.realm?.fits(being.kind, this) === false) return;
    if (way === 'live') { for (const [i, g] of brood.eggs.entries()) this.realm?.hatched(g, x + (i - (brood.eggs.length - 1) / 2) * 9, y, this); return; }
    this.clutches.push({ id: this.realm?.next() ?? 0, kind: being.kind, coat: being.coat, x, y, laid: this.time, due, eggs: brood.eggs });
  }
  /** Os ninhos que já podem abrir. */
  protected incubate() {
    for (const c of [...this.clutches]) if (this.time >= c.due) {
      this.clutches.splice(this.clutches.indexOf(c), 1);
      this.opened(c);
      c.eggs.forEach((g, i) => this.realm?.hatched(g, c.x + (i - (c.eggs.length - 1) / 2) * 8, c.y, this));
    }
  }
  protected opened(_c: Clutch) {}

  /** De quem é o lugar: do bando, ou do solitário, mais forte entre os que moram nele. */
  protected census(dt: number) {
    const sums = new Map<number, number>();
    for (const { being, dead } of this.lives) if (!dead && being.home === this.id && being.grown > 0.6) sums.set(claimOf(being), (sums.get(claimOf(being)) ?? 0) + might(being) * (being.rank === 'apex' || being.rank === 'king' ? 3 : 1));
    let [top, best, next, second] = [0, 0, 0, 0];
    // Quem já manda leva vantagem.
    for (const [who, k] of sums) {
      const sum = k * (who === this.owner ? 1.3 : 1);
      if (sum > best) [next, second, top, best] = [top, best, who, sum];
      else if (sum > second) [next, second] = [who, sum];
    }
    // De quem saiu só para caçar, o lugar continua sendo por um tempo.
    if (top) { this.owner = top; this.rival = second > best * 0.55 ? next : 0; this.vacant = 0; } else if ((this.vacant += dt) > 0.8 * DAY) this.owner = this.rival = 0;
    this.strife = Math.max(0, this.strife - dt / (0.8 * DAY));
    // A chuva lava as marcas mais depressa.
    const { weather, force } = this.sky;
    const wash = (weather === 'rain' || weather === 'storm' ? force * 2.5 : 0) * dt;
    for (let i = this.marks.length - 1; i >= 0; i--) { const m = this.marks[i]!; m.at -= this.roofed(m.x, m.y - 6) ? 0 : wash; if (this.time - m.at > MARKED * DAY) this.marks.splice(i, 1); }
  }
  vacant = 0;

  /**
   * O mato volta conforme o tempo: com luz, chuva e calor cresce; na seca e no inverno, quase para. Onde foi comido até a
   * raiz, demora: ele brota do que sobrou. A terra em que um corpo se desfez dá mais.
   */
  protected sprout(dt: number) {
    const k = dt * 0.0088 * growth(this.sky);
    for (const h of this.haunts) if (!h.to) {
      const rich = h.rich ?? 0;
      if (h.lush < 1) h.lush = Math.min(1, h.lush + k * (0.06 + h.lush) * (1.04 - h.lush) * (1 + rich));
      if (rich > 0) h.rich = Math.max(0, rich - dt / (4 * DAY));
    }
    this.bear(dt);
  }
  /** Um corpo se desfazendo alimenta o chão em volta. */
  protected feed(who: Life, amount: number) {
    let [near, best] = [70, null as Haunt | null];
    for (const h of this.haunts) if (!h.to) { const d = hypot(h.x - who.x, h.y - who.foot); if (d < near) [near, best] = [d, h]; }
    if (best) best.rich = Math.min(1.5, (best.rich ?? 0) + amount);
  }

  // ------------------------------------------------------------------ frutas

  /** As que um corpo destes alcança. */
  picks(legs: Legs): readonly Fruit[] {
    const key = legsKey(legs);
    let list = this.orchards.get(key);
    if (!list || (list.length && !this.fruits.includes(list[0]!))) {
      const p = placesOf(this.id);
      this.orchards.set(key, (list = this.fruits.filter((_, i) => p.picks(legs, i))));
    }
    return list;
  }
  /** Tira do pé, que descansa um pouco antes de dar outra. */
  pluck(f: Fruit): Item {
    f.ripe = -0.1 - this.random() * 0.25;
    return { type: 'fruit', of: f.kind };
  }
  /** Solta-se do pé e cai. */
  shed(f: Fruit): Thing {
    const t = this.drop(this.pluck(f), f.x, this.land ? f.y : f.low, 0, 0);
    t.still = this.land === null;
    return t;
  }
  private bear(dt: number) {
    const { weather, force, day, summer, rise } = this.sky;
    const rain = weather === 'rain' || weather === 'storm' ? force * 0.5 : 0;
    // No verão os pés carregam; no inverno e na seca, quase param. No fundo da terra e da água, tanto faz.
    const season = Math.max(0.3, 1 + summer * 0.35) * (rise < -9 ? 0.6 : 1);
    for (const f of this.fruits) {
      const { days, dark } = FRUITS[f.kind];
      f.ripe += (dt / (days * DAY)) * (dark ? 1 : (0.5 + day * 0.9) * (1 + rain) * season);
      if (f.ripe < OVER) continue;
      // Passou do ponto. Com muitas no chão, murcha no pé mesmo.
      if (this.things.reduce((n, t) => n + +(t.item.type === 'fruit'), 0) < FALLEN) this.shed(f); else this.pluck(f);
    }
    for (let i = this.things.length - 1; i >= 0; i--) { const { item, kept } = this.things[i]!; if (isFood(item) && !kept && ages(item, dt)) this.things.splice(i, 1); }
  }
}
