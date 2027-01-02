import { precious, LAMP_KEYS, LAMPS, coldForge, revive, type ForgeState } from '../items';
import { mishap } from '../mishap';
import { Actor } from '../life/actor';
import { Folk } from '../life/folk';
import { feel, KING, massOf, type Being, type Bond, shapeOf, gird } from '../life/being';
import { adult, hatch, ripe, type Genes } from '../life/brood';
import type { Ground, Peer, Realm, Tow } from '../life/ground';
import type { Call, Clutch, Haunt, Life, Mark, Self, Thing } from '../life/life';
import type { Mind } from '../life/mind';
import { fade, type Place } from '../life/memory';
import { KINDS, SPECIES, hunts, isApex, type Kind } from '../life/species';
import { blank, buried, packed, unpacked, type Packed, type Stats } from '../stats';
import { MUTE, Stage, type Dweller, type Fx, type Lit } from '../life/stage';
import { ROOMS, plan, type RegionKey } from './atlas';
import type { Site } from './build';
import { Chronicle, type Log } from './chronicle';
import { Field, Ghost } from './field';
import type { Item } from '../items';
import { halfOf, isPiece, plenty, relic, relicRooms, RELICS_AT_FIRST, sprung, treasures } from './lodes';
import { dice, type Dice } from './random';
import { most, settlers, spread, thin, whole } from './settlers';
import { exitsOf, hop, roomFor } from './spots';
import { DAY, eclipseAt, quakeNear } from './sky';

/**
 * O mundo inteiro. Todos existem o tempo todo, com nome, lugar e memória: a sala do jogador tem corpos de verdade
 * (`Stage`), as outras têm os mesmos indivíduos em corpos simples (`Field`), e a cabeça de cada um passa de um para o
 * outro. Ninguém é criado para repor ninguém: só nasce quem tem pais.
 */

/** O que ficou no chão de quem morreu ali, depois de a carne acabar. */
export interface Bones { x: number; y: number; kind: Kind; size: number; at: number }
/** Alguém no meio de uma passagem. */
interface Passage { who: Being; mind: Mind | null; from: string; to: string; at: number; tow?: Tow }
/** Um lugar que o jogador já viu, com o que ele sabe de lá. */
export type Embody = (being: Being, stage: Stage, x: number, y: number, mind?: Mind) => Dweller;

/** O corpo de cada um: os pinguins têm o deles. */
const embodied: Embody = (b, stage, x, y, mind) => (b.kind === 'penguin' ? new Folk(b, stage, x, y, mind) : new Actor(b, stage, x, y, mind));

/** Dias que os ossos levam para sumir. */
const DUSTY = 7;
const VERSION = 5;
/** As que vieram antes de o mundo guardado dizer quais espécies conhece. */
const LATE: readonly Kind[] = ['lobo', 'urso', 'ursorei', 'skraev'];
/** Segundos de jogo para atravessar uma passagem. */
const CROSS = 1.1;

export class World implements Realm {
  time = 0.3 * DAY;
  readonly beings = new Map<number, Being>();
  readonly fields = new Map<string, Field>();
  readonly bones = new Map<string, Bones[]>();
  /** A sala em que o jogador está, com corpos de verdade. */
  stage: Stage | null = null;
  private live: Field | null = null;
  private passing: Passage[] = [];
  private last = 0;
  private aged = 0.3 * DAY;
  /** Quando a terra repôs suas peças pela última vez, e o que ficou na forja do templo. */
  private unearthed = 0;
  private surveyAt = 0;
  private sown = 0.3 * DAY;
  readonly forge = coldForge();
  readonly random: Dice;
  /** Quem é o do jogador: o mundo só precisa saber para não o fazer andar sozinho. */
  hero = 0;
  /** Por onde o do jogador acaba de sair. */
  gate: Haunt | null = null;
  /** As salas em que o do jogador já esteve. */
  readonly known = new Set<string>();
  /** O caderno de quem joga: só a tela de pausa o lê. */
  stats: Stats = blank();
  /** Só para conferir e para os testes: ninguém do mundo lê isto. */
  readonly tally = { births: 0, deaths: 0, crossings: 0, by: {} as Record<string, number> };

  /** O diário: o que aconteceu, para quem joga e para quem faz o jogo. Ninguém do mundo lê isto. */
  readonly log = new Chronicle(0.3 * DAY);

  constructor(readonly seed: number, readonly embody: Embody = embodied, empty = false) {
    this.random = dice(seed ^ 0x5bd1e995);
    for (const r of ROOMS) {
      const f = new Field(r.id, this.time, seed, this);
      f.random = this.random;
      this.fields.set(r.id, f);
    }
    if (empty) return;
    for (const b of settlers(this.random, () => this.next())) this.admit(b);
    for (const [room, item] of treasures()) { const t = sprung(room, this.field(room).things, this.random, item); if (t) this.field(room).things.push(t); }
    this.lamps();
    this.maps();
    this.relics();
    this.sow(1);
    this.log.census(this.beings.values());
    // Os passos das salas não caem todos juntos.
    let i = 0;
    for (const f of this.fields.values()) f.next = this.time + (i++ / this.fields.size) * 3;
  }

  // ------------------------------------------------------------------ pôr no lugar

  /** As lanternas do mundo: as que os exploradores levam na coxa e as esquecidas em três cantos. Só há estas. */
  private lamps() {
    const lit = (fuel: number): Item => ({ type: 'lantern', fuel, color: LAMPS.ferro });
    for (const b of this.beings.values()) if (b.role === 'explorer' && b.died === null && b.id !== this.hero) b.belt ??= lit(0.5 + this.random() * 0.5);
    for (const room of ['vi2', 'co5', 'va4']) { const t = sprung(room, this.field(room).things, this.random, lit(0.8)); if (t) this.field(room).things.push(t); }
    this.lampLooks();
  }
  /** Dá um modelo às que ainda não têm, um de cada em roda, para haver de todos. A que o jogador já levava continua como era. */
  private lampLooks() {
    let n = this.seed;
    const dress = (i: Item | null, mine = false) => {
      if (i?.type !== 'lantern' || i.look) return;
      i.look = mine ? 'ferro' : LAMP_KEYS[n++ % LAMP_KEYS.length]!;
      i.color = LAMPS[i.look];
    };
    for (const f of this.fields.values()) for (const t of f.things) dress(t.item);
    for (const b of this.beings.values()) for (const i of [b.carry, b.belt, ...b.bag]) dress(i, b.id === this.hero);
  }
  /** Os mapas do mundo: poucos, na bolsa de quem anda longe e num canto de quem andou antes. */
  private maps() {
    const walkers = [...this.beings.values()].filter((b) => b.role === 'explorer' && b.died === null && b.id !== this.hero && b.bag.includes(null));
    for (const b of walkers.slice(0, 2)) b.bag[b.bag.indexOf(null)] = { type: 'map' };
    for (const room of ['bo4', 'ca3']) { const t = sprung(room, this.field(room).things, this.random, { type: 'map' }); if (t) this.field(room).things.push(t); }
  }
  /** Umas poucas lanças que outros deixaram para trás, cada uma no seu lugar. */
  private relics() {
    const rooms = relicRooms().filter((id) => id !== this.beings.get(this.hero)?.room);
    for (let n = 0; n < RELICS_AT_FIRST && rooms.length; ) { const id = rooms.splice(Math.floor(this.random() * rooms.length), 1)[0]!; const t = relic(id, this.field(id).things, this.random, 1); if (t) { this.field(id).things.push(t); n++; } }
  }
  /** Entra no mundo por um lugar que lhe sirva. */
  admit(b: Being) {
    b.dawn ||= this.time - (b.grown + this.random() * 6) * DAY;
    this.beings.set(b.id, b);
    if (Number.isNaN(b.x)) {
      const spots = roomFor(SPECIES[b.kind].legs, b.room);
      const mates = [...this.field(b.room).lives].find((g) => b.pack && g.being.pack === b.pack);
      const h = mates && this.random() < 0.8 ? null : spots[Math.floor(this.random() * spots.length)];
      [b.x, b.y] = h ? [h.x, h.y] : mates ? [mates.x + (this.random() - 0.5) * 40, mates.foot] : [this.field(b.room).width / 2, 60];
    }
    this.put(b, b.room, b.x, b.y, null);
  }
  field(id: string): Field {
    return this.fields.get(id)!;
  }
  /** O lugar vivo ou simples desta sala. */
  ground(id: string): Ground {
    return this.stage?.id === id ? this.stage : this.field(id);
  }
  /** `y` é onde pisa. */
  private put(b: Being, room: string, x: number, y: number, mind: Mind | null) {
    b.room = room;
    if (this.stage?.id === room) {
      const at = this.seat(b, x, y);
      this.stage.enter(this.embody(b, this.stage, at.x, at.y, mind ?? undefined));
    } else {
      const field = this.field(room);
      field.enter(new Ghost(b, field, x, y - (SPECIES[b.kind].tall * b.size) / 2, mind ?? undefined));
      // Chegou alguém: a sala acorda logo.
      field.next = Math.min(field.next, this.time + 0.6);
    }
  }
  /** Um ponto de verdade para o corpo: se este cai dentro da rocha ou no ar, o lugar mais perto a que ele chega. */
  private seat(b: Being, x: number, y: number): { x: number; y: number } {
    const { land } = this.stage!;
    const { legs, rest } = SPECIES[b.kind];
    const inside = x > 4 && x < land.width - 4 && y > 4 && y < land.height + 8;
    const free = inside && !land.solid(x, y - 5);
    const firm = legs.swim === 'only' ? land.water(x, y - 4) !== null : rest === 'fly' || land.floor(x, 4, y - 10, y + 20) !== null || land.water(x, y - 4) !== null;
    if (free && firm) return { x, y };
    let best = { x, y };
    let top = Infinity;
    const own = roomFor(legs, b.room);
    // Quem só vive na água não espera na porta, que fica no seco.
    for (const h of own.length && legs.swim === 'only' ? own : [...own, ...this.stage!.haunts.filter((q) => q.to)]) {
      const d = Math.hypot(h.x - x, h.y - y) + (h.to ? 60 : 0);
      if (d < top) [best, top] = [{ x: h.x, y: h.y }, d];
    }
    return best;
  }

  // ------------------------------------------------------------------ o jogador entra e sai

  /** A sala passa a ter corpos de verdade: cada um retoma de onde estava. */
  open(site: Site, fx: Fx = MUTE, lit: Lit | null = null): Stage {
    this.close();
    const field = this.field(site.plan.id);
    const stage = (this.stage = new Stage(site, this.time, this.seed, fx, this, lit));
    this.live = field;
    if (this.hero) this.log.entered(this.time, field.id);
    stage.random = this.random;
    for (const [i, h] of field.haunts.entries()) { const s = stage.haunts[i]; if (s) s.lush = h.lush; }
    stage.things = field.things;
    // As coisas largadas longe daqui ainda não sabem onde é o chão.
    for (const t of stage.things) {
      t.still = !!t.stuck;
      const half = halfOf(t.item) - 4;
      if (stage.land.solid(t.x, t.y - (half ? 0 : 5))) this.dig(stage, t, half);
      if (!t.root) continue;
      let low = stage.land.floor(t.x, 0, t.y - 12, t.y + 40);
      if (low === null) { this.dig(stage, t, half); low = stage.land.floor(t.x, 0, t.y - 12, t.y + 40); }
      if (low !== null) t.y = low - half;
    }
    stage.clutches = field.clutches;
    for (const c of stage.clutches) if (stage.land.solid(c.x, c.y - 5)) { const { x, y } = c; this.dig(stage, c); for (const b of this.beings.values()) if (b.nest?.room === field.id && Math.hypot(b.nest.x - x, b.nest.y - y) < 6) [b.nest.x, b.nest.y] = [c.x, c.y]; }
    for (const b of this.bones.get(field.id) ?? []) { const low = stage.land.floor(b.x, 0, b.y - 12, b.y + 60); if (low === null || stage.land.solid(b.x, b.y - 5)) this.dig(stage, b); else b.y = low; }
    stage.fruits = field.fruits;
    this.hand(field, stage);
    for (const g of field.lives) { g.close(); this.put(g.being, field.id, g.being.x, g.being.y, g.mind); }
    this.rebind(field, stage);
    field.lives = [];
    field.things = [];
    field.clutches = [];
    return stage;
  }
  /** O desenho da sala mudou de uma versão para outra, e isto ficou dentro da rocha: vai para o lugar livre mais perto. */
  private dig(stage: Stage, at: { x: number; y: number }, half = 0) {
    let best: Haunt | null = null;
    for (const h of roomFor(SPECIES.penguin.legs, stage.id)) if (!h.to && h.wide > 14 && (!best || Math.hypot(h.x - at.x, h.y - at.y) < Math.hypot(best.x - at.x, best.y - at.y))) best = h;
    if (best) [at.x, at.y] = [Math.round(best.x), best.y - half];
  }
  /** A sala volta a ser simples, e todos continuam nela. */
  close() {
    const { stage, live } = this;
    if (!stage || !live) return;
    this.stage = this.live = null;
    for (const [i, h] of live.haunts.entries()) { const s = stage.haunts[i]; if (s) h.lush = s.lush; }
    live.things = stage.things;
    for (const t of live.things) {
      if (!t.still && precious(t.item)) Object.assign(t, live.safePlace(t.item,t.x,t.y), { angle: 0, goal: undefined });
      t.still = true;
      t.pin = undefined;
    }
    live.clutches = stage.clutches;
    live.calls = [];
    this.hand(stage, live);
    live.last = live.time = this.time;
    live.next = this.time + 0.4;
    for (const l of stage.lives) {
      l.close();
      if (l.being.id !== this.hero) this.put(l.being, live.id, l.being.x, l.being.y, l.mind);
    }
    this.rebind(stage, live);
    stage.lives = [];
  }
  /** Quem estava preso a alguém continua, no corpo novo. */
  private rebind(from: Ground, to: Ground) {
    for (const { by, who, firm } of from.ties) this.bind({ by: by.being.id, who: who.being.id, firm }, to);
    from.ties.length = 0;
    for (const l of from.lives) if (l.steed) this.bind({ by: l.being.id, who: l.steed.being.id, firm: 1, ride: true }, to);
  }
  private bind(tow: Tow | undefined, g: Ground) {
    if (!tow) return;
    const of = (id: number) => g.lives.find((l) => l.being.id === id);
    const [by, who] = [of(tow.by), of(tow.who)];
    if (by && who) { if (tow.ride) g.mount(by, who, true); else g.clasp(by, who, tow.firm); }
  }
  private hand(from: Ground, to: Ground) {
    to.owner = from.owner;
    to.rival = from.rival;
    to.strife = from.strife;
    to.vacant = from.vacant;
    to.marks = from.marks;
  }

  // ------------------------------------------------------------------ o tempo

  /** Anda até `time`: as salas longe do jogador dão o passo quando chega a vez delas, poucas de cada vez. */
  step(time: number, budget = 3) {
    this.time = time;
    this.log.observe(time,this.seed);
    const midnight = Math.floor(time/DAY)>this.log.today.day;
    if(midnight) this.log.look(time,this.seed,this.beings.values(),[...this.fields.keys()].map(id=>this.ground(id)),this.stats);
    for (let i = this.passing.length - 1; i >= 0; i--) if (this.passing[i]!.at <= time) this.arrive(this.passing.splice(i, 1)[0]!);
    for (; budget > 0; budget--) {
      let late: Field | null = null;
      for (const f of this.fields.values()) if (f !== this.live && f.next <= time && (!late || f.next < late.next)) late = f;
      if (!late) break;
      try { late.step(time); } catch (error) { mishap(error); late.last = time; late.next = time + 5; }
    }
    if (this.unearthed !== 3 && time >= this.surveyAt) {
      this.surveyAt = time + 8;
      const day = time / DAY;
      if (eclipseAt(day, this.seed) > 0.95) this.reveal(1,'pi5','shaft:aurum');
      const quake = quakeNear(day,this.seed,0.06);
      if (quake && quake.t < day && quake.power > 0.76) this.reveal(2,'ab6','tip:aurum');
    }
    if (time - this.sown > DAY * 0.65) { this.sown = time; this.sow(0.17); }
    if (time - this.aged > 60) { this.age(time - this.aged); this.aged = time; this.log.look(time, this.seed, this.beings.values(), [...this.fields.keys()].map((id) => this.ground(id)), this.stats); }
  }
  /** Só o mundo distante, sem jogador, por tantos segundos: o que veio antes dele. */
  skip(seconds: number, tick = 0.5) {
    const end = this.time + seconds;
    while (this.time < end) this.step(Math.min(end, this.time + tick), 99);
  }

  /** A terra repõe devagar o que dela levaram: materiais para lança, cada um no seu lugar. Nunca à vista de quem joga. */
  private reveal(bit: number, room: string, of: string) {
    if (this.unearthed & bit) return;
    const g = this.ground(room);
    const places = g.reachable(SPECIES.penguin.legs).filter(h => !h.to && h.wide >= 12 &&
      (bit === 1 ? h.kind === 'high' || h.kind === 'floor' : h.kind === 'deep'));
    const spot = places.sort((a,b) => bit === 1 ? a.y-b.y : b.y-a.y)[0];
    if (!spot) return;
    const t = g.drop({type:'raw',of},spot.x,spot.y,0,0);
    t.root = t.still = t.stuck = true;
    this.unearthed |= bit;
  }

  private sow(chance: number, only?: ReadonlySet<string>) {
    for (const f of this.fields.values()) {
      if (f === this.live || (only && !only.has(f.id))) continue;
      if (chance < 1) { const t = relic(f.id, f.things, this.random); if (t) f.things.push(t); }
      const want = plenty(f.id);
      for (let i = f.things.filter((t) => isPiece(t) && !t.by).length; i < want; i++) if (this.random() < chance) { const t = sprung(f.id, f.things, this.random); if (t) f.things.push(t); }
    }
  }

  /** Quem vive muito e apanha muito fica maior, mais duro e mais marcado que os outros. */
  private age(dt: number) {
    for (const b of this.beings.values()) {
      if (b.died === null) fade(b, dt, this.time);
      if (b.rank !== 'common' || b.died !== null || !adult(b) || b.scars.length < 3 || this.time - b.dawn < 9 * DAY || this.random() > 0.03) continue;
      b.rank = 'elder';
      b.prime *= 1.12;
      b.size = b.prime;
      b.tough *= 1.25;
      b.temper.brave = Math.min(1, b.temper.brave + 0.15);
    }
    for (const [id, list] of this.bones) {
      const left = list.filter((q) => this.time - q.at < DUSTY * DAY);
      if (left.length) this.bones.set(id, left); else this.bones.delete(id);
    }
  }

  // ------------------------------------------------------------------ o que as salas avisam

  next() { return ++this.last; }

  left(who: Self, by: Haunt, from: Ground, tow?: Tow) {
    const { being } = who;
    if (being.id === this.hero) { this.gate = by; return; }
    if (being.errand) being.errand = null;
    being.trail = [from.id, ...being.trail.filter((r) => r !== from.id)].slice(0, 3);
    this.tally.crossings++;
    this.log.moved();
    this.passing.push({ who: being, mind: (who as Dweller).mind, from: from.id, to: by.to!, at: this.time + CROSS, tow });
  }
  private arrive({ who, mind, from, to, tow }: Passage) {
    const g = this.ground(to);
    const door = g.haunts.find((h) => h.to === from) ?? g.haunts[0]!;
    this.put(who, to, door.x, door.y, mind);
    if (g === this.stage && !tow) this.stage.lives.find((l) => l.being === who)?.emerge?.(this.stage.outward(door));
    this.bind(tow, g);
  }
  /** O do jogador acaba de entrar numa sala: quem atravessou preso a ele chega junto. */
  join(hero: Peer) {
    const { stage } = this;
    const { id } = hero.being;
    for (const p of this.passing.filter((q) => q.to === stage?.id && (q.tow?.by === id || q.tow?.who === id))) {
      this.passing.splice(this.passing.indexOf(p), 1);
      // Quem o leva nas costas chega no mesmo ponto, ainda que no ar.
      if (p.tow?.ride && !stage!.land.solid(hero.x, hero.foot - 5)) { p.who.room = p.to; stage!.enter(this.embody(p.who, stage!, hero.x, hero.foot, p.mind ?? undefined)); }
      else this.put(p.who, p.to, hero.x, hero.foot, p.mind);
      this.bind(p.tow, stage!);
    }
  }

  died(who: Self, by: Life | null, _from: Ground) {
    this.tally.deaths++;
    const key = `${by ? by.badge.kind : '-'}>${who.being.kind}`;
    this.tally.by[key] = (this.tally.by[key] ?? 0) + 1;
    this.log.died(this.time, who.being, by && by.badge, this.hero);
    if (this.hero) buried(this.stats, this.hero, who.being, by && by.badge);
  }
  fought(by: Kind, who: Kind) { this.log.fought(by, who); }
  /** A carne acabou. Ficam os ossos, por uns dias; e quem ele era sai do mundo de vez. */
  gone(who: Self) {
    const { being } = who;
    if (being.id === this.hero) return;
    const { made } = SPECIES[being.kind];
    if (made === 'meat' || made === 'fish') {
      const list = this.bones.get(being.room) ?? [];
      list.push({ x: Math.round(who.x), y: Math.round(who.foot), kind: being.kind, size: being.size, at: this.time });
      this.bones.set(being.room, list.slice(-12));
    }
    this.beings.delete(being.id);
    for (const b of this.beings.values()) b.bonds.delete(being.id);
  }

  hatched(genes: Genes, x: number, y: number, from: Ground) {
    const baby = hatch(genes, this.next(), from.id, this.time);
    this.tally.births++;
    this.log.born(baby.kind);
    this.beings.set(baby.id, baby);
    // Os pais que estiverem por perto o reconhecem.
    for (const l of from.lives) if (l.being.id === genes.parent || (genes.pack && l.being.pack === genes.pack)) feel(l.being, baby.id, { like: l.being.id === genes.parent ? 0.7 : 0.3 }, this.time);
    this.put(baby, from.id, x, y, null);
  }

  /** O que a terra sustenta: além disto, os ninhos não vingam. Conta só por dentro; bicho nenhum sabe. */
  fits(kind: Kind, from: Ground) {
    // De cada apex só existe um, para sempre.
    if (isApex(kind)) return false;
    const { region } = plan(from.id);
    let [here, all] = [0, 0];
    const count = (room: string, n: number) => { all += n; if (plan(room).region === region) here += n; };
    for (const b of this.beings.values()) if (b.kind === kind && b.died === null) count(b.room, 1);
    // Os ovos que já estão no chão também vão precisar de lugar.
    for (const f of this.fields.values()) for (const c of this.ground(f.id).clutches) if (c.kind === kind) count(f.id, c.eggs.length);
    return here < most(kind, region) && all < whole(kind);
  }

  way(who: Being, from: string, to: string) {
    return hop(SPECIES[who.kind].legs, from, to);
  }

  musk(who: Being, room: string): number {
    let sum = 0;
    for (const { dead, being: b } of this.ground(room).lives) if (!dead && b !== who && hunts(b.kind) && !(who.pack && b.pack === who.pack) && b.parent !== who.id && who.parent !== b.id && b.id !== who.mate) sum += b.grown * Math.min(2, (massOf(b) / 2) ** 0.4);
    return sum;
  }

  /** Quem está pronto para ter filhotes solta um cheiro que o ar leva longe, sala a sala: só os da mesma espécie o sentem. */
  scent(who: Being, from: string): string | null {
    const { legs } = SPECIES[who.kind];
    const seen = new Set([from]);
    let line = [from];
    for (let far = 0; far < 12 && line.length; far++) {
      const next: string[] = [];
      for (const at of line) for (const to of exitsOf(legs, at)) {
        if (seen.has(to)) continue;
        seen.add(to);
        next.push(to);
        for (const l of this.ground(to).lives) if (!l.dead && l.mind && l.being.kind === who.kind && l.being.id !== who.parent && l.being.parent !== who.id && ripe(l.being)) return to;
      }
      line = next;
    }
    return null;
  }

  /** O que é gritado bem alto se ouve nas salas vizinhas. */
  echo(call: Call, from: Ground) {
    for (const h of this.field(from.id).haunts) {
      if (!h.to) continue;
      const g = this.ground(h.to);
      for (const l of g.lives) if (!l.dead && l.mind && exitsOf(SPECIES[l.being.kind].legs, g.id).includes(from.id)) l.mind.hears(call, from.id, this.time);
    }
  }

  // ------------------------------------------------------------------ contas, só para conferir

  census(): Map<Kind, number> {
    const out = new Map<Kind, number>();
    for (const b of this.beings.values()) if (b.died === null) out.set(b.kind, (out.get(b.kind) ?? 0) + 1);
    return out;
  }
  living(region?: RegionKey) {
    let n = 0;
    for (const b of this.beings.values()) if (b.died === null && (!region || plan(b.room).region === region)) n++;
    return n;
  }

  // ------------------------------------------------------------------ guardar

  save(): string {
    // Quem está na sala do jogador também entra, do jeito que está agora.
    for (const f of this.fields.values()) for (const l of (f === this.live ? this.stage! : f).lives) l.mark();
    const rooms: Record<string, SavedRoom> = {};
    for (const f of this.fields.values()) {
      const g: Ground = f === this.live ? this.stage! : f;
      const flying = g.lives.flatMap((l): Thing[] => { const a = l.astray; return a ? [{ ...a, ...(precious(a.item) ? g.safePlace(a.item, a.x, a.y) : {}), vx: 0, vy: 0, angle: 0, still: true, by: l.being.id, age: 0, kept: l.dead }] : []; });
      rooms[f.id] = { marks: g.marks, owner: g.owner, rival: g.rival, strife: g.strife, vacant: g.vacant, things: flying.length ? [...g.things, ...flying] : g.things, clutches: g.clutches, fruits: g.fruits.map((q) => Math.round(q.ripe * 100)), bones: this.bones.get(f.id) ?? [], lush: g.haunts.slice(0, f.haunts.length).map((h) => Math.round(h.lush * 9)).join('') };
    }
    const data: Saved = { unearthed: this.unearthed, version: VERSION, seed: this.seed, time: this.time, last: this.last, sown: this.sown, forge: this.forge, hero: this.hero, kinds: KINDS, relics: true, sparse: true, known: [...this.known], stats: packed(this.stats, this.beings), log: this.log.pack(), beings: [...this.beings.values()].map((b) => ({ ...b, bonds: [...b.bonds].flatMap(([id, bond]) => [id, ...flat(bond, BOND)]), places: Object.fromEntries(Object.entries(b.places).map(([id, place]) => [id, flat(place, PLACE)])) })), rooms, passing: this.passing.map(({ who, from, to, at }) => ({ who: who.id, from, to, at })) };
    return JSON.stringify(data, (_, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v));
  }
  /** Volta de onde parou; nulo se o que foi guardado não serve mais. */
  static load(text: string, embody?: Embody): World | null {
    let data: Saved;
    try { data = JSON.parse(text, revive) as Saved; } catch { return null; }
    if (data?.version !== VERSION || !Array.isArray(data.beings)) return null;
    const w = new World(data.seed, embody, true);
    w.time = data.time;
    w.last = data.last;
    w.unearthed = data.unearthed ?? 0;
    w.sown = data.sown;
    Object.assign(w.forge, data.forge);
    w.hero = data.hero;
    for (const id of data.known ?? []) if (w.fields.has(id)) w.known.add(id);
    w.stats = unpacked(data.stats);
    if(data.log) w.log.unpack(data.log);
    else w.log.today.day=Math.floor(w.time/DAY);
    w.aged = data.time;
    let i = 0;
    for (const f of w.fields.values()) {
      const r = data.rooms[f.id];
      f.last = f.time = data.time;
      f.next = data.time + (i++ / w.fields.size) * 3;
      if (!r) continue;
      [f.owner, f.rival, f.strife, f.vacant, f.things, f.clutches, f.marks] = [r.owner, r.rival, r.strife, r.vacant, r.things, r.clutches, r.marks];
      if (r.bones.length) w.bones.set(f.id, r.bones);
      for (const [k, h] of f.haunts.entries()) h.lush = +(r.lush[k] ?? 5) / 9;
      for (const [k, q] of f.fruits.entries()) q.ripe = (r.fruits[k] ?? 50) / 100;
    }
    const crossing = new Map(data.passing.map((p) => [p.who, p]));
    for (const { bonds, places, ...rest } of data.beings) {
      const b: Being = { ...rest, habits: rest.habits ?? {}, nook: rest.nook ?? null, bonds: bondsIn(bonds), places: Object.fromEntries(Object.entries(places).map(([id, place]) => [id, Array.isArray(place) ? full(place, 0, PLACE) : place])) };
      // Mundos de antes das variações: cada um ganha o corpo que a semente dele daria.
      b.build ??= shapeOf(b);
      // E de antes de a lanterna ir na coxa.
      b.belt ??= null;
      if (b.souls) b.litSouls = [...new Set(b.litSouls ?? b.souls)].filter(k => b.souls!.includes(k)).slice(-3);
      gird(b);
      // O rei de antes de ser apex ganha a força de um, com a mesma parte da vida que tinha.
      if (b.rank === 'king' && b.tough < KING.tough * 0.7) {
        const k = KING.tough / KING.before.tough;
        b.tough *= k;
        b.life *= k;
        b.force *= KING.force / KING.before.force;
      }
      w.beings.set(b.id, b);
    }
    if(!data.log?.book) w.log.census(w.beings.values());
    w.widen(new Set(ROOMS.filter((r) => !data.rooms[r.id]).map((r) => r.id)), crossing);
    if (!data.sparse) w.part(crossing);
    for (const b of w.beings.values()) {
      const p = crossing.get(b.id);
      if (p) w.passing.push({ ...p, who: b, mind: null });
      else if (b.id !== w.hero) w.admit(b);
    }
    // Um mundo guardado antes de haver lanternas ganha as dele.
    if (!text.includes('"lantern"')) w.lamps();
    w.lampLooks();
    if (!text.includes('{"type":"map"}')) w.maps();
    if (!data.relics) w.relics();
    w.welcome(data.kinds);
    return w;
  }
  /** O mundo ficou com menos bicho: o excesso de um mundo de antes vai embora, menos quem o jogador conhece, tem por perto ou leva junto. */
  private part(crossing: ReadonlyMap<number, unknown>) {
    const hero = this.beings.get(this.hero);
    const near = new Set([hero?.room, ...crossing.keys()]);
    const stay = (b: Being) => near.has(b.room) || near.has(b.id) || !!b.nest || !!b.brood || b.rank !== 'common' || this.dear(b);
    for (const b of thin([...this.beings.values()], stay)) this.beings.delete(b.id);
    // Ninguém se acabou: o diário recomeça a conta de quem vive onde.
    this.log.recount();
  }
  /** Ele e o do jogador se querem bem? */
  private dear(b: Being) {
    const hero = this.beings.get(this.hero);
    return Math.max(hero?.bonds.get(b.id)?.like ?? 0, hero ? b.bonds.get(hero.id)?.like ?? 0 : 0) > 0.3;
  }
  /**
   * O mapa cresceu depois que este mundo foi guardado: a terra nova vem com o que é dela, e parte dos bichos parte para lá.
   * Não some ninguém de onde o jogador está, nem quem ele conhece de perto, nem quem guarda ovos.
   */
  private widen(rooms: ReadonlySet<string>, crossing: ReadonlyMap<number, unknown>) {
    if (!rooms.size) return;
    const fresh = new Set([...rooms].map((id) => plan(id).region).filter((r) => ROOMS.every((q) => q.region !== r || rooms.has(q.id))));
    const hero = this.beings.get(this.hero);
    const stay = (b: Being) => crossing.has(b.id) || b.room === hero?.room || !!b.nest || !!b.brood || this.dear(b) || (isApex(b.kind) && !!this.stats.seen[b.kind]);
    for (const [b, room] of spread(this.random, [...this.beings.values()], fresh, stay)) {
      b.room = b.home = room;
      b.x = b.y = NaN;
      b.den = b.nook = b.errand = null;
      b.aim = '';
      b.trail = [];
    }
    this.sow(1, rooms);
  }
  /** Espécies que este mundo ainda não conhecia chegam agora, uma vez só: quem some depois não volta. */
  private welcome(kinds?: readonly Kind[]) {
    const old = new Set<Kind>(kinds ?? KINDS.filter((k) => !LATE.includes(k)));
    const fresh = new Set(KINDS.filter((k) => !old.has(k)));
    if (fresh.size) for (const b of settlers(this.random, () => this.next(), fresh, [...this.beings.values()], this.beings.get(this.hero)?.room)) this.admit(b);
  }
}
/**
 * Laços e lugares lembrados são quase tudo o que um mundo tem para guardar, e o espaço do aparelho é curto: vão só os
 * números, na ordem daqui. Mundos de antes os guardavam com o nome de cada campo, e ainda abrem.
 */
const BOND = ['like', 'fear', 'warned', 'seen', 'over'] as const, PLACE = ['good', 'bad', 'food', 'owner', 'seen'] as const;
const flat = <K extends string>(of: Readonly<Record<K, number>>, keys: readonly K[]) => keys.map((k) => (k === 'seen' ? Math.floor(of[k]) : Math.round(of[k] * 1000) / 1000));
const full = <K extends string>(list: readonly number[], at: number, keys: readonly K[]) => Object.fromEntries(keys.map((k, i) => [k, list[at + i] ?? 0])) as Record<K, number>;
function bondsIn(list: readonly number[] | readonly [number, Bond][]): Map<number, Bond> {
  if (typeof list[0] !== 'number') return new Map(list as readonly [number, Bond][]);
  const all = new Map<number, Bond>();
  for (let i = 0; i < list.length; i += BOND.length + 1) all.set(list[i] as number, full(list as readonly number[], i + 1, BOND));
  return all;
}
interface SavedRoom { marks: Mark[]; owner: number; rival: number; strife: number; vacant: number; things: Thing[]; clutches: Clutch[]; fruits: number[]; bones: Bones[]; lush: string }
interface Saved { unearthed?: number; version: number; seed: number; time: number; last: number; sown: number; forge: ForgeState; hero: number; kinds?: readonly Kind[]; relics?: boolean; /** Já tem a população de agora, menor. */ sparse?: boolean; known?: string[]; stats?: Packed; log?: Log; beings: (Omit<Being, 'bonds' | 'places'> & { bonds: number[] | [number, Bond][]; places: Record<string, number[] | Place> })[]; rooms: Record<string, SavedRoom>; passing: { who: number; from: string; to: string; at: number }[] }
