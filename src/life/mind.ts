import { hypot } from '../fast';
import { isFood, shiny, worth, type Food, type Item } from '../items';
import type { Fruit } from '../world/fruits';
import { chance } from '../world/random';
import { DAY } from '../world/sky';
import { stand } from '../world/spots';
import { STILL, type Act } from './acts';
import { bondOf, ebb, feel, fullLife, massOf, regard, reigns, whim } from './being';
import { ripe } from './brood';
import { omen, pelting, stirs, strain } from './climate';
import { alert, nocturnal, prowl } from './clock';
import { GRIP, HOLDING } from './grip';
import { caloriesOf, craves, fed, full, grazes, hunts, lack, palatable, reserveOf } from './hunger';
import { warningOf, type Display } from './language';
import type { Haunt, Life, Scene, Self, Thing } from './life';
import { judge, learn, note, recall, relish, skill, taste, turfOf, type Tactic } from './memory';
import { clamp, smooth, type Track } from './senses';
import { Leisure } from './leisure';
import type { Dispute } from './society';
import { DAZZLE, SPECIES, has, isApex, rangeOf, snug, vassal } from './species';

export * from './acts';

/** O nome do gosto: a fruta, ou o bicho de quem era a carne. */
const keyOf = (item: Food) => (item.type === 'fruit' ? item.of : item.from);

/**
 * A cabeça de quem é vivo. Umas cinco vezes por segundo ele revê tudo o que percebe da sala, em todas as direções, dá uma
 * nota a cada coisa que poderia fazer e fica com a melhor. Nada aqui sabe quem é jogador, nem lê o que os outros têm por
 * dentro: só as próprias necessidades e os palpites de `senses.ts`, que podem estar errados.
 */
interface Option { act: Act; score: number; who: Track | null; thing: Thing | null; fruit: Fruit | null; about?: Dispute }
type Fidget = 'none' | 'gaze' | 'preen' | 'stretch' | 'scratch' | 'lie' | 'rear' | 'sniff' | 'shake' | 'look';
/** Do que se abriga, e onde: do que cai do céu, da água que sobe ou da terra que treme. */
type Refuge = 'roof' | 'high' | 'open';

const { abs, exp, max, min, sign, sin } = Math;
/** Quanto a ideia de agora vale a mais: sem isto, ele viveria mudando de ideia. */
const STICKY = 1.28;

export class Mind extends Leisure {
  /** Depois de uma caçada, descansa até esta hora. */
  restUntil = 0;
  /** Encurralado: fugir não está adiantando. */
  cornered = 0;
  /** Ainda não pode golpear de novo. */
  private tactic: { kind: Tactic; until: number; side: number } = { kind: 'close', until: 0, side: 1 };
  private fidget: { kind: Fidget; until: number; next: number } = { kind: 'none', until: 0, next: 2 };
  /** Junto de quem vai dormir. */
  private beside: Track | null = null;
  private bluff = 0;
  private show: Display | null = null;
  warning(now: number) {
    return this.intent.act === 'warn' && this.show && now - this.show.at < 0.55 ? this.show : null;
  }
  private guard: { x: number; y: number; until: number } | null = null;
  private balks = 0;
  /** O que ele quis e não alcançou: por um tempo, não tenta de novo. */
  private vain: Thing | Fruit | null = null;
  private treat: { fruit: Fruit | null; thing: Thing | null; item: Food; want: number; x: number; y: number } | null = null;
  /** Comeu até não caber mais: só volta a comer depois que a barriga baixa um pouco. */
  private stuffed = false;
  /** Alguém que precisa de comida, e para quem ele a leva. */
  private ward: Track | null = null;
  private looked = 0;
  private playful = 0;
  /** Brinca com o que pegou até esta hora. */
  private toying = 0;
  /** O canto que vai marcar, e quando marcou o último. */
  private branded = 0;
  private gave = 0;
  /** Entrega o que leva a quem está na frente: o corpo entrega e apaga. */
  hands = false;
  private settled = 0;
  private saluted = -99;
  private royalFear = -99;
  /** Até quando não volta a cravar os dentes, nem a arrastar o que já levou. */
  private seized = 0;
  private hauled = 0;
  private room = '';
  private refuge: Refuge = 'roof';
  private felt = 0;
  /** Assustado com a terra, o raio ou o sol que some, até esta hora: ninguém dorme. */
  private startled = 0;
  private readonly range = rangeOf(this.me.being.kind);

  constructor(me: Self, random: () => number) {
    super(me, random);
    this.fidget.next = 1 + random() * 4;
  }

  get asleep() {
    return (this.intent.act === 'sleep' || (this.intent.act === 'nestle' && this.awake < 0.5 && this.intent.pose.lie > 0.8)) && !this.intent.to && this.clock - this.intent.since > 1.5;
  }

  // ------------------------------------------------------------------ o que acontece com ele

  /** A terra tremeu, caiu um raio, o sol sumiu: ninguém entende, todos se assustam. */
  shaken(power: number, now: number) {
    const { being } = this.me;
    this.scare(0.25 + power * 0.5);
    this.startled = now + 6 + power * 14 * (1.3 - being.temper.brave);
    being.dread = clamp(being.dread + power * 0.16 * (1.3 - being.temper.brave));
    if (this.random() < 0.3 + power * 0.4) this.says = 'alarm';
    if (this.intent.act === 'sleep') this.intent.since = -99;
  }

  /** Levou um golpe de alguém. Se foi de propósito, ele só pode julgar pelo que viu antes; quem é tolerante releva mais. */
  struck(from: Life | null, share: number, now: number) {
    this.intent.since = min(this.intent.since, now - 0.5);
    if (!from) return;
    const { me } = this;
    const { being } = me;
    const { temper } = being;
    const t = this.know(from);
    t.sure = 1;
    [t.x, t.y] = [from.x, from.y];
    if (from.rules?.(being.kind)) {
      this.royalFear = now + 7;
      t.heat = 0;
      this.scare(0.8);
      return;
    }
    const friend = max(0, regard(being, from.badge));
    // Vinha brigando com outro: deve ter sido sem querer.
    const slip = t.after !== 0 && t.after !== being.id && t.firm > 0.25;
    // De amigo, ou sem querer, dói menos no orgulho; quem decide se passa é o temperamento.
    const excuse = slip ? 0.35 + temper.tolerant * 0.45 + friend * 0.3 : friend * 0.5 * temper.tolerant;
    // Pediu paz e bateu: isso não se esquece.
    const lied = t.vow > 0 && now - t.vow < 9;
    // Disputa entre iguais é coisa da vida: dói, mas não vira ódio.
    const peer = from.badge.kind === being.kind && this.intent.act !== 'flee' ? 0.45 : 1;
    const sting = (0.35 + share * 2.2) * max(0.08, 1 - excuse) * (being.pack && being.pack === from.badge.clan ? 0.3 : 1) * (lied ? 1.6 : 1);
    t.bluffs = 0;
    t.challenged = -99;
    t.heat = min(1.6, t.heat + sting * (0.5 + peer * 0.5));
    t.face = 1;
    this.scare(0.15 + share);
    feel(being, from.badge.id, { like: -sting * peer * (lied ? 0.5 : 0.3), fear: share * (1.15 - temper.brave) }, now);
    // Daqui sai o que ele aprende: da espécie, do lugar, da presa e do jeito de atacar.
    const { kind } = from.badge;
    judge(being, kind, -sting * 0.1);
    if (lied) t.vow = 0;
    note(being, being.room, now, { bad: share * 0.7 + 0.05 });
    // De um igual com quem não tinha rixa, o primeiro golpe passa por engano: encara e avisa. Se vier outro, é briga.
    if (this.peers(from) && !lied && share < 0.5 && being.life > fullLife(being) * 0.3 && this.duel?.id !== from.badge.id && t.like > -0.35 && now - t.amiss > 25) {
      t.amiss = now;
      t.heat = min(t.heat, 0.3);
      this.wary = { id: from.badge.id, since: now, until: now + 5 + this.random() * 4 };
    } else if (!slip || this.random() > temper.tolerant) this.clash(t, -(0.05 + share * 1.5) * (1.25 - temper.brave * 0.6), now);
    const { act, who } = this.intent;
    if (who?.life === from && (act === 'hunt' || act === 'fight')) {
      learn(being, this.tactic.kind, -0.04 - share * 0.4);
      if (act === 'hunt') relish(being, kind, -share * 0.7);
    }
  }

  /** Da mesma espécie, e das que vivem melhor ajudando-se do que se devorando. */
  private peers(o: Life) { return o.badge.kind === this.me.being.kind && !has(o.badge.kind, 'cannibal'); }

  /** Pegou a presa: leva para o canto dele, se for perto, e fica de guarda. */
  won(x: number, y: number, now: number) {
    const { being } = this.me;
    const { who } = this.intent;
    if (who) relish(being, who.life.badge.kind, 0.12);
    note(being, being.room, now, { food: 0.12 });
    this.restUntil = now + 20 + this.random() * 30;
    this.keep(x, y, now, 5 + this.random() * 6);
  }
  /**
   * Acertou com a boca ou com a mão: segura, em vez de soltar? A presa mais leve, quem caça às vezes agarra e arrasta para
   * o canto dele; a que já morreu, leva se o canto for por aqui.
   */
  seizes(o: Life): boolean {
    const { intent, me: { being } } = this;
    const { act, who } = intent;
    const mass = massOf(being);
    if (!HOLDING.on || !who || who.life !== o || has(being.kind, 'rooted')) return false;
    if (o.dead) {
      const house = this.house(o);
      if (o.bulk > mass * 1.15 || !house || hypot(house.x - o.x, house.y - o.y) < 80) return false;
    } else if ((act !== 'hunt' && act !== 'stalk' && act !== 'ambush') || o.bulk > mass * 0.75 || this.clock < this.seized || this.random() > 0.3 + being.temper.fierce * 0.35) return false;
    this.seized = this.clock + 5;
    Object.assign(intent, { act: 'haul', hold: true, strike: false, to: null, exit: null, thing: null, fruit: null, field: null, since: this.clock });
    this.spot = null;
    return true;
  }
  /** Quem ele segurava escapou. */
  slipped(who: Life, now: number) {
    this.seized = now + 3;
    this.hauled = now + 6;
    const t = this.know(who);
    t.bored = min(0.95, t.bored + 0.1);
  }
  /** O canto dele nesta sala, se for perto o bastante para levar comida: o ninho ou onde dorme. */
  private house(o: { x: number; y: number }): { x: number; y: number } | null {
    const { being } = this.me;
    const at = being.nest?.room === being.room ? being.nest : being.home === being.room ? being.den : null;
    return at && hypot(at.x - o.x, at.y - o.y) < 640 ? at : null;
  }

  /** Achou uma coisa de que gosta: vai guardar. */
  gained(now: number) {
    const { being } = this.me;
    // Fruta é para comer, ou para levar a alguém: não prende ninguém num canto.
    if (isFood(being.carry)) return;
    // Quem não é de juntar coisas só brinca com ela um pouco, e larga.
    if (being.temper.greedy < 0.5 && !has(being.kind, 'thief') && being.kind !== 'penguin') this.toying = now + 5 + this.random() * 9;
    else this.keep(this.me.x, this.me.foot, now, 40);
  }
  /** Tirou uma coisa de alguém: melhor não estar por perto quando ele perceber. */
  robbed(from: Life, now: number) {
    this.know(from).unease = 1;
    feel(this.me.being, from.badge.id, { fear: 0.5 }, now);
    this.keep(this.me.x, this.me.foot, now, 40);
  }
  /** Aceitaria isto de alguém? O que brilha, quase sempre; de quem ele teme, nada. */
  wants(item: Item, by: Life): boolean {
    const { being } = this.me;
    const t = this.know(by);
    // De barriga cheia, comida não interessa; ferido, interessa mais.
    const tasty = isFood(item) ? (full(being) ? -1 : craves(being.kind, item) * (0.3 + min(1, this.drive) * 0.8 + (1 - being.life / fullLife(being)) * 0.5 + taste(being, keyOf(item)))) : 0;
    return t.threat < 0.5 && t.heat < 0.3 && tasty + (shiny(item) ? 0.4 : 0.1) + being.temper.greedy * 0.5 + being.temper.curious * 0.3 + t.like * 0.4 > 0.5;
  }
  private keep(x: number, y: number, now: number, time: number) {
    const { being } = this.me;
    const den = being.home === being.room ? being.den : null;
    const near = den && hypot(den.x - x, den.y - y) < 620;
    this.guard = { x: near ? den.x : x, y: near ? den.y : y, until: now + time };
  }

  /** O corpo não acha caminho para lá. */
  balked() {
    this.spot = null;
    const { who } = this.intent;
    if (who) {
      who.bored = min(0.95, who.bored + 0.12);
      if (this.intent.act === 'hunt') relish(this.me.being, who.life.badge.kind, -0.012);
    }
    if (this.intent.act === 'fetch' || this.intent.act === 'pick') { this.vain = this.intent.fruit ?? this.intent.thing; this.treat = null; }
    if (this.intent.act === 'travel' && ++this.balks > 5) {
      this.giveUp(this.clock);
      this.balks = 0;
    }
  }

  /** Quem ele acompanhava saiu da sala: vai atrás? */
  lost(who: Life, by: Haunt, now: number) {
    const t = this.tracks.get(who.badge.id);
    const { act, who: aim } = this.intent;
    // Só sabe por onde ele foi quem estava vendo.
    if (!t || t.sure < 0.3 || !by.to) return;
    const { being } = this.me;
    const { temper } = being;
    // Quem o guia foi embora: vai atrás, a não ser que esteja muito entretido.
    if (who.badge.id === being.parent || (being.pack && who.badge.clan === being.pack && this.leader()?.life === who)) {
      if (this.random() < 0.45 + temper.loyal * 0.55) { being.errand = { to: by.to, at: now }; being.aim = ''; this.led = true; t.sure = min(t.sure, 0.25); }
      return;
    }
    // Um amigo que ele escolheu seguir, de qualquer espécie: vai junto, se nada o prende aqui.
    if (this.chosen(t) && !being.nest && !being.brood && (act === 'follow' || act === 'play' || act === 'idle' || act === 'roam' || act === 'watch' || act === 'groom' || this.random() < 0.3)) {
      if (this.random() < 0.35 + temper.loyal * 0.6) { being.errand = { to: by.to, at: now }; being.aim = ''; this.led = true; t.sure = min(t.sure, 0.25); }
      return;
    }
    if (this.me.crowned && t.like > 0.3) return;
    const follow = act === 'follow' || act === 'play' ? 1 : act === 'trail' ? (this.tempted(who) ? 1 : 0) : act === 'hunt' ? temper.fierce * 0.5 + this.drive * 0.4 + 0.1 : act === 'fight' ? temper.fierce * 0.4 + t.heat * 0.3 : act === 'stalk' ? temper.fierce * 0.3 + this.drive * 0.3 : 0;
    if (aim?.life === who && this.random() < follow * (1 - t.bored)) { being.errand = { to: by.to, at: now }; being.aim = ''; }
  }

  /** `by` acertou `who`: quem viu ou ouviu decide se quem apanha é amigo, inimigo ou ninguém para ele. */
  saw(by: Life, who: Life, now: number) {
    const { me } = this;
    const { being } = me;
    if (by === me || who === me) return;
    const known = max(this.tracks.get(by.badge.id)?.sure ?? 0, this.tracks.get(who.badge.id)?.sure ?? 0);
    if (known < 0.25) return;
    const t = this.know(by);
    t.sure = max(t.sure, 0.8);
    [t.x, t.y] = [by.x, by.y];
    [t.after, t.firm] = [who.badge.id, 1.2];
    const like = regard(being, who.badge);
    // Viu morrer quem lhe importava: o lugar e quem matou ficam marcados.
    if (who.dead && like > 0.3) {
      note(being, being.room, now, { bad: 0.22 * like });
      judge(being, by.badge.kind, -0.12 * like);
      feel(being, by.badge.id, { fear: 0.14 * (1.3 - being.temper.brave) }, now);
    }
    // Quem estava em cima dele apanhou: ganhou um aliado, ou pelo menos um alívio.
    if ((this.tracks.get(who.badge.id)?.eyes ?? 0) > 0.5) this.pleased(by, 0.16 + being.temper.loyal * 0.1, now);
    else if (like > 0.3) {
      t.heat = min(1.2, t.heat + like * (0.1 + being.temper.loyal * 0.26));
      feel(being, by.badge.id, { like: -0.12 * like, fear: 0.05 }, now);
    } else if (like < -0.3) feel(being, by.badge.id, { like: 0.05 }, now);
    else if (by.weapon !== 'none' || t.bulk > massOf(being)) feel(being, by.badge.id, { fear: 0.04 * (1.2 - being.temper.brave) }, now);
  }

  /** Quer subir agora em quem está ao lado. */
  climbs = false;
  private feet = 0;
  /** Desceu, ou não o deixaram subir: por um tempo, vai a pé. */
  walked(now: number, rest: number) {
    this.feet = now + rest * (0.6 + this.random() * 0.8);
  }

  /**
   * A briga em que está metido. Começa no primeiro golpe de propósito e, para eles, é vida ou morte: poucas
   * acabam de outro jeito, com alguém correndo ou se rendendo, e quais, depende do gênio e do momento de cada um. `nerve` é o quanto ainda aguenta apanhar antes de desistir: a maioria não
   * desiste. Quem desistiu corre até `lost`.
   */
  private duel: { id: number; nerve: number; last: number; lost: number } | null = null;
  private clash(t: Track, by: number, now: number) {
    const { being } = this.me;
    const { temper } = being;
    const { badge } = t.life;
    if (t.life.dead || t.like > 0.3 || being.grown < 0.5) return;
    let d = this.duel;
    if (d?.id !== badge.id) {
      // No meio de uma, só troca de adversário se este bater forte.
      if (d && now - d.last < 5 && (d.lost || by > -0.2)) return;
      const armed = this.s.attacks.length || (has(being.kind, 'spear') && being.spear);
      // Quem reina e quem guarda ninho não desiste nunca. Nos outros, o medo de morrer pesa com a covardia, a desvantagem e as feridas que já trazia.
      // Apanhou de quem não tem como vencer, e há por onde sair: nem entra na briga, corre.
      const bolts = by < 0 && !reigns(being) && !being.nest && !being.brood && this.cornered < 1 && t.odds < 0.42 && this.random() > temper.brave * 0.5;
      // Dois apex têm muito a perder um com o outro; e entre iguais, render-se costuma bastar.
      const peer = badge.kind === being.kind ? 0.22 : isApex(being.kind) && isApex(badge.kind) ? 0.6 : 0;
      const quits = (!reigns(being) || peer > 0.5) && !being.nest && !being.brood && this.random() < peer + (1 - temper.brave) ** 1.5 * (0.15 + (1 - t.odds) * 0.35 + (1 - being.life / fullLife(being)) * 0.4);
      d = this.duel = { id: badge.id, nerve: armed && !bolts ? (quits ? 0.1 + this.random() * 0.6 : 99) : -1, last: now, lost: 0 };
    }
    if (d.lost) return;
    d.last = now;
    d.nerve += by;
    if (d.nerve <= 0) this.rout(t, now);
  }
  /** Perdeu: larga tudo e some dali. Entre os do mesmo bando, baixar a cabeça basta. */
  private rout(t: Track, now: number) {
    const { being } = this.me;
    const { badge } = t.life;
    feel(being, badge.id, { over: -0.3, fear: 0.16 * (1.3 - being.temper.brave) }, now);
    this.feud = null;
    if (being.pack && being.pack === badge.clan) { this.cowed = { id: badge.id, until: now + 4 + this.random() * 4 }; t.heat = 0; this.duel = null; return; }
    this.duel = { id: badge.id, nerve: 0, last: now, lost: now + 9 + this.random() * 7 };
  }
  /** O que a briga pede dele agora. */
  private settleDuel(t: Track, now: number, dt: number, put: (act: Act, score: number, who: Track) => void) {
    const d = this.duel!;
    // O rei chegou para apartar: a maioria baixa a cabeça antes de apanhar dele.
    if (!d.lost && this.peers(t.life)) for (const k of this.tracks.values()) {
      if (!k.life.crowned || k.life.dead || k.life.badge.kind !== this.me.being.kind || k.sure < 0.5 || k.gap > 130 || k.like < -0.4 || this.random() > dt * 0.9) continue;
      this.duel = null;
      t.heat = 0;
      this.cowed = { id: k.life.badge.id, until: now + 4 + this.random() * 4 };
      return;
    }
    if (d.lost) {
      // Foge até estar longe, e não até a raiva do outro passar.
      if (now > d.lost && (t.gap > 190 || t.sure < 0.25 || now > d.lost + 14)) { this.duel = null; t.heat *= 0.2; return; }
      put('flee', 1.7 * (this.cornered > 1 ? 0.45 : 1), t);
      return;
    }
    // Só ele bateu, e o outro corre: muitos se dão por satisfeitos.
    const chased = t.yields && t.after !== this.me.being.id && t.gap > 50 && now - d.last > 1.5 + this.me.being.temper.fierce * 5;
    // Sumiu de vista, ou se rendeu aos pés dele: a terra, a comida ou a honra ficam com ele.
    if (chased || t.gap > 520 || t.sure < 0.08 || (t.gap > 220 && t.yields && now - d.last > 7) || (t.yields && t.life.low && t.gap < 90 && now - d.last > 1.5 + this.me.being.temper.fierce * 6)) { this.duel = null; this.win(t, now); return; }
    // Um não alcança o outro: a vontade se gasta, e alguém acaba indo embora.
    if (now - d.last > 18) { d.nerve = min(d.nerve, 1) - dt * 0.07; if (d.nerve <= 0) { this.rout(t, now); return; } }
    // De mãos vazias, a lança caída vem antes de encarar.
    const bare = has(this.me.being.kind, 'spear') && !this.me.being.spear;
    if (this.intent.act !== 'hunt') put('fight', bare ? 0.7 : 1.45, t);
  }

  /** Com quem acabou de trocar golpes, e até quando fica de olho nele. */
  private wary: { id: number; since: number; until: number } | null = null;
  /** Não quer acertar este: é do bando, é amigo, ou é um igual que enfrenta o mesmo inimigo. */
  spares(l: Life): boolean {
    const { being } = this.me;
    const { who, act } = this.intent;
    if (l.dead || (l === who?.life && (act === 'fight' || act === 'hunt' || act === 'stalk' || act === 'ambush'))) return false;
    if (being.pack && l.badge.clan === being.pack) return true;
    const t = this.tracks.get(l.badge.id);
    return !!t && (t.like > 0.3 || (l.badge.kind === being.kind && t.like > -0.4 && (this.battle || (!!who && t.after === who.life.badge.id))));
  }
  /** Há um perigo de fora por perto, e a briga é com ele: as rixas entre iguais esperam. */
  private battle = false;
  /** Um dos seus está na frente: dá a volta antes de atacar. */
  crossed(now: number) {
    this.tactic = { kind: 'flank', until: now + 0.6 + this.random() * 0.6, side: this.random() < 0.5 ? -1 : 1 };
  }

  /** O golpe acabou: decide se insiste, recua ou dá a volta. */
  struckOut(landed: boolean, now: number) {
    const { temper } = this.me.being;
    const r = this.random();
    const kind = r < 0.3 + (1 - temper.fierce) * 0.45 ? 'back' : r > 0.86 ? 'flank' : 'close';
    // O jeito que deu certo volta mais vezes; o que não deu, menos.
    learn(this.me.being, this.tactic.kind, landed ? 0.07 : -0.02);
    this.tactic = { kind: landed && this.random() < 0.4 ? 'back' : kind, until: now + 0.45 + this.random() * 1.1, side: this.random() < 0.5 ? -1 : 1 };
    const { who, act } = this.intent;
    // Um golpe não acaba a briga: enquanto o outro estiver ali, de pé e sem ceder, não lhe dá as costas.
    if (who) this.wary = { id: who.life.badge.id, since: this.wary?.id === who.life.badge.id ? this.wary.since : now, until: now + 5 + this.random() * 5 };
    // Acertar anima: a raiva só passa com o desfecho.
    if (landed && who && (act === 'fight' || act === 'hunt' || act === 'ambush' || act === 'stalk')) this.clash(who, 0.1, now);
  }

  // ------------------------------------------------------------------ decidir

  think(scene: Scene, dt: number) {
    this.clock = scene.time;
    const { me, s, intent } = this;
    const { being } = me;
    const { temper } = being;
    const now = scene.time;
    this.sense(scene, dt, this.asleep);
    this.visit(scene, dt);
    if (this.room !== being.room) { this.room = being.room; this.spot = this.treat = this.guard = null; }
    this.corner(scene);
    this.weigh(scene, dt, intent.act === 'eat' || intent.act === 'guard' || intent.act === 'brood');
    // A coroa se reconhece mesmo entre estranhos. O medo de um golpe não vira vingança.
    for (const t of this.tracks.values()) if (t.life.rules?.(being.kind)) {
      if (t.aimed || (t.after === being.id && t.pressure > 0.46)) this.royalFear = now + 5;
      t.like = 1;
      t.prey = t.heat = t.called = t.unease = 0;
      t.threat = this.royalFear > now ? 1.6 : 0;
      if (this.duel?.id === t.life.badge.id) this.duel = null;
      if (this.feud?.id === t.life.badge.id) this.feud = null;
    }
    // Só a própria fome ele conhece.
    const left = fed(being);
    const drive = (this.drive = clamp((0.86 - left) / 0.62) + lack(being) * 0.6);
    if (full(being)) this.stuffed = true; else if (left < 0.93) this.stuffed = false;
    const { sky } = scene;
    // Os que caçam longe comem até não poder mais e somem para dormir; quando a fome volta, saem. Outros, só uma catástrofe tira da cama.
    const { range } = this;
    if (range === 'omen') {
      const far = omen(being.kind, sky);
      if (far) being.out = max(being.out, now + far * DAY);
      being.sated = now >= being.out || (being.sated ? left > 0.8 && now > this.startled : left > 0.97);
    } else if (range === 'hunter' || range === 'roamer') being.sated = being.sated ? left > (range === 'hunter' ? 0.5 : 0.7) && now > this.startled : left > 0.82;
    // Morreu, ou sumiu de vez: a disputa acabou.
    if (this.duel) { const t = this.tracks.get(this.duel.id); if (!t || t.life.dead) this.duel = null; }
    this.battle = false;
    for (const t of this.tracks.values()) if (!t.life.dead && t.life.badge.kind !== being.kind && t.sure > 0.4 && t.gap < 260 && (t.heat > 0.08 || t.threat > 0.35 || this.wary?.id === t.life.badge.id)) this.battle = true;
    const loose = range === 'roamer' || range === 'hunter' || range === 'omen' ? !being.sated : false;
    if (now > this.felt) { this.felt = now + 0.8 + this.random() * 0.6; this.chill = scene.harsh(me); }
    const bad = min(1, abs(this.chill) * 1.6);
    const awake = (this.awake = being.sated && now > this.startled ? 0.04 : now < this.startled ? 1 : clamp((range === 'omen' ? 0.6 : 0) + alert(being, sky.phase, whim(being, 1, now, 0.02)) + stirs(being, sky) - bad * 0.2 + drive * 0.3 - (left > 0.93 ? 0.16 : 0) - (hunts(being) > 0.5 && !ripe(being) ? clamp((left - 0.5) / 0.4) * 0.34 : 0)));
    this.homing(scene, awake);
    // Ferido de morte, poupa o que resta: passeia e caça menos, e para num canto enquanto ninguém o ameaça.
    const dying = ebb(being);
    const energy = (1 - lack(being) * 0.4) * (1 - dying * 0.6);
    this.kindred(scene, dt);
    const ready = ripe(being);
    const list: Option[] = [];
    const put = (act: Act, score: number, who: Track | null = null, thing: Thing | null = null, fruit: Fruit | null = null, about?: Dispute) => {
      if (who?.life.rules?.(being.kind) && !['greet', 'bow', 'flee', 'follow', 'watch', 'give', 'mourn'].includes(act)) return;
      if (score > 0.02 && (act !== 'haul' || HOLDING.on)) list.push({ act, score: score * (0.86 + 0.28 * whim(being, act.length * 13 + act.charCodeAt(0), now, 0.12)), who, thing, fruit, about });
    };
    // Alguém o chamou: responde.
    if (this.answers && now > this.answers) { this.answers = 0; if (!this.asleep && !this.battle && !me.stunned) this.says ??= 'reply'; }
    if (this.feud && now - this.feud.since > 30) this.feud = null;

    // Só de estar vivo: descansar, passear, olhar em volta.
    put('idle', 0.2 + lack(being) * 0.12 + dying * 0.3);
    put('sleep', (1 - awake) * 0.44);
    put('roam', (0.12 + 0.3 * whim(being, 2, now, 0.07)) * awake * energy);
    this.brave(scene, put, bad);
    if (this.guard && now < this.guard.until) put('guard', 0.55 + temper.greedy * 0.3);
    // A ninhada: procura onde deixar, e depois não larga o ninho, a não ser por fome ou medo.
    if (being.brood) put('nest', 0.4 + clamp((now - being.brood.due) / 60 + 1) * 0.45);
    else if (ready && s.brood!.way === 'bud') put('nest', 0.4);
    const { nest } = being;
    if (nest && (now > nest.until || nest.room !== being.room)) being.nest = null;
    else if (nest) put('brood', (0.34 + temper.loyal * 0.34) * (1 - min(0.8, drive * 0.75)));
    const pasture = grazes(being);
    if (pasture) put('graze', pasture * (0.1 + drive * 0.85) * (0.4 + awake * 0.6) * (this.stuffed ? 0 : 1));

    // A marca da casa: por onde se entra, e em cima das marcas dos outros.
    const turf = turfOf(being);
    if (turf > 0.22 && (this.mineHere || (this.trespass > 0.2 && being.home === being.room && temper.brave > 0.5)) && now > this.branded && !has(being.kind, 'rooted')) put('mark', (0.12 + turf * 0.3 + (this.foreign ? 0.24 : 0)) * awake * (1 - min(0.8, drive * 0.6)));
    if (being.carry && now < this.toying) put('toy', 0.42 + (1 - being.grown) * 0.2);
    else if (this.toying && now >= this.toying) { this.toying = 0; if (being.carry) this.sheds = true; }

    let worst = 0;
    for (const t of this.tracks.values()) if (!t.life.dead && t.sure > 0.3) worst = max(worst, t.threat);
    this.worst = worst;
    const { captor, grip } = me;
    // Alguém o segura: quem é de confiança pode, e ele vai junto; dos outros, quer se soltar.
    if (captor) {
      const t = this.touched(captor, now);
      if (t.like > 0.5 - temper.tolerant * 0.2 || captor.badge.id === being.parent) put('follow', 0.45 + t.like * 0.3, t);
      else {
        // Um miúdo pendurado num grandalhão mal o incomoda.
        const matters = clamp(0.15 + (captor.bulk / massOf(being)) * 1.4, 0.1, 1);
        t.heat = min(1.4, t.heat + dt * 0.3 * matters * (1.25 - temper.tolerant));
        t.unease = min(1.3, t.unease + dt * 0.4 * matters);
        feel(being, captor.badge.id, { like: -0.03 * dt * matters, fear: 0.03 * dt * min(1, t.threat) }, now);
        put('struggle', (0.85 + t.threat * 0.8 + t.heat * 0.5) * matters, t);
      }
    }
    // Leva nas costas quem ele aceitou; só um susto, a fome ou o sono falam mais alto.
    if (me.rider) { const t = this.touched(me.rider, now); put('carry', 0.95 + max(0, t.like) * 0.25, t); }
    // Ele é que segura: leva a presa, a comida ou o filhote, a não ser que apareça coisa pior.
    if (grip) {
      const t = this.touched(grip, now);
      if (grip.dead) { if (now > this.hauled) put('haul', 0.75 + temper.greedy * 0.25 + min(1, drive) * 0.2 - worst * 0.9, t); }
      else if (t.like > 0.4) { if (now > this.hauled) put('haul', 0.9 + temper.loyal * 0.5, t); }
      else put('haul', 0.9 + drive * 0.5 - max(0, worst - t.threat) * 0.8 - t.bored * 0.4, t);
    }
    let food = pasture;
    /** Um par à vista: a viagem pode esperar. */
    let suitor = 0;
    // Fruta madura, no pé ou caída.
    const treat = this.stuffed ? null : this.forage(scene);
    if (treat) {
      food = max(food, treat.want);
      const fill = min(1, 0.3 + (caloriesOf(treat.item) / reserveOf(being)) * 3.2);
      put('pick', treat.want * (0.1 + drive * 1.05) * fill * clamp(1.1 - hypot(treat.x - me.x, treat.y - me.y) / 700, 0.4, 1) * (0.45 + awake * 0.55), null, treat.thing, treat.fruit);
    }
    for (const t of this.tracks.values()) {
      const o = t.life;
      const { badge } = o;
      if (t.sure < 0.3) continue;
      const near = clamp(1.15 - t.gap / 320, 0.1, 1);
      const kin = being.pack !== 0 && being.pack === badge.clan && t.face > 0.35;
      if (o.rules?.(being.kind)) {
        if (o.dead) continue;
        if (now < this.royalFear) put('flee', 6, t);
        else if (t.gap < 155 && t.face > 0.35 && !this.asleep) {
          if (now - this.saluted > 18) {
            this.saluted = now;
            feel(being, badge.id, { like: 1.5, fear: -1 }, now);
          }
          if (now - this.saluted < 1.45) put('greet', 1.42, t);
          else if (now - this.saluted < 2.7) put('bow', 1.4, t);
          else if (t.gap > 90 && t.beckon > 0.35) put('follow', 0.82, t);
        }
        continue;
      }
      if (o.dead) {
        const eats = !palatable(being.kind, badge.kind) || (badge.kind === being.kind && (kin || t.like > 0.2)) ? 0 : (s.diet[SPECIES[badge.kind].made] ?? 0) * (1 + taste(being, badge.kind) * 0.5);
        // Um cadáver é comida para quem come aquilo, e luto para quem gostava dele.
        if (eats > 0 && o.remains > 0.02 && !this.stuffed) {
          const worthwhile = min(1, 0.35 + (o.remains / massOf(being)) * 2.4);
          food = max(food, eats);
          put('eat', eats * (0.12 + drive * 1.15) * worthwhile * (0.55 + near * 0.45) * (intent.act === 'eat' && intent.who === t ? 1.25 : 1) * (o === grip ? 0.6 : 1), t);
          // Levar daqui: para o canto dele, para o ninho, ou para longe de quem também quer. Se outro já está puxando, puxa de volta.
          if (o !== grip && now > this.hauled && o.remains > 0.05 && o.bulk < massOf(being) * 1.15 && !has(being.kind, 'rooted')) {
            let rival = 0;
            for (const p of this.tracks.values()) if (!p.life.dead && p.sure > 0.3 && p.like < 0.3 && p.life !== o && hypot(p.x - t.x, p.y - t.y) < 130) rival = max(rival, 0.3 + min(0.5, p.threat * 0.6) + (o.captor === p.life ? 0.25 : 0));
            const house = this.house(t);
            const far = house ? hypot(house.x - t.x, house.y - t.y) : 0;
            put('haul', (rival * (0.35 + temper.greedy) + (far > 90 ? 0.14 + temper.greedy * 0.24 + (being.nest ? 0.2 : 0) : 0)) * eats * (0.4 + drive * 0.8) * (0.5 + near * 0.5), t);
          }
        }
        if (t.like > 0.35 && t.known < 60) put('mourn', t.like * temper.loyal * 0.8 * clamp(1.1 - t.known / 50) * (1 - worst), t);
        continue;
      }

      // Quem ele leva, ou o leva, já está resolvido.
      if (o === me.steed || o === me.rider) continue;

      // Um visitante de saída não recebe nova ameaça na soleira.
      if (being.kind === 'penguin' && (being.room === 'te1' || being.room === 'te2') &&
          badge.kind !== 'penguin' && t.sure > 0.45 && !this.asleep) {
        if (t.approach < -9 && !o.striking) { put('watch', 1.2, t); continue; }
        const violent = o.striking === 'act' || t.heat > 0.5;
        const limit = t.like > 0.3 ? 4 : 2;
        put(violent || t.warned >= limit ? 'fight' : 'warn', violent ? 4 : 1.95, t);
        continue;
      }
      // Uma luz forte chegando: uns se afastam dela, outros se encolhem, e uns poucos vêm ver o que é.
      const dazzle = o.glow > 0.6 && t.gap < 110 && badge.kind !== being.kind ? DAZZLE[being.kind] : undefined;
      if (dazzle) {
        const glare = o.glow * (0.35 + near * 0.65) * (1 - drive * 0.4);
        if (dazzle === 'drawn') { if (t.gap > 30) put('inspect', glare * 0.95 * (0.5 + temper.curious * 0.6) * (0.3 + awake * 0.7) * (1 - t.unease * 0.55), t); }
        else if (dazzle === 'still') { if (t.gap < 75) put('freeze', glare * 0.62, t); }
        else put(t.gap < 30 ? 'hide' : 'back', glare * (0.95 - temper.brave * 0.25), t);
      }

      // Fugir, esconder-se ou só se afastar.
      const shy = 1.4 - temper.brave * 0.85;
      const watched = t.eyes > 0.5;
      const over = t.face > 0.35 ? bondOf(being, badge.id).over : 0;
      const aims = t.aimed && t.like < 0.5;
      // Ferido e com alguém em cima, a vontade de brigar acaba antes da vida.
      const worn = 1 - being.life / fullLife(being);
      const beaten = worn > 0.3 && !reigns(being) && (watched || t.heat > 0.2) ? (worn - 0.2) * 2.5 * shy * (1.25 - t.odds * 0.7) : 0;
      // Na mão dele, não adianta correr.
      // Alguém de quem ele gosta está em apuros: quem é leal e tem coragem para isso entra na briga do outro, em vez de correr.
      const stand = this.cause(t) * (1 - worn * 0.85);
      if (stand > 0.05) {
        // Entrar na briga do outro é arriscar a vida por ele: só por quem vale isso, e só com ela acontecendo.
        if (being.rank === 'king' || (o.striking || o.grip) && stand * (0.35 + temper.brave * 0.5) * (0.5 + t.odds) > 0.62) put('fight', stand, t);
        else put('warn', stand * 0.75, t);
      }
      if (o !== captor) put('flee', max(t.threat * (1 - min(0.8, stand * 1.15)), min(1.3, beaten * near)) * shy * (this.cornered > 1 ? 0.35 : 1) * (this.duel && !this.duel.lost ? (this.duel.id === badge.id ? 0.25 : 0.6) : 1), t);
      const still = has(being.kind, 'still') || has(being.kind, 'camo');
      // O filhote em perigo vai na boca.
      if (o.young && !grip && worst > 0.25 && t.gap < 150 && o.captor === null && now > this.hauled && (badge.clan === being.pack || t.like > 0.6) && bondOf(being, badge.id).like > 0.4 && o.bulk < massOf(being) * 0.45) put('haul', (0.5 + temper.loyal * 0.8) * min(1.1, 0.35 + worst), t);
      if (t.threat > 0.25 && !watched && t.gap > 44) put(still ? 'freeze' : 'hide', t.threat * (1 - min(0.8, stand * 1.15)) * shy * (still ? 1.2 : 0.95) * (being.rank === 'common' ? 1 : 0.5), t);

      // Brigar: por raiva, para se defender, por birra antiga, pela comida, porque o aviso não adiantou ou por não haver saída.
      const patience = 1 + temper.tolerant * 2.4;
      const mine = intent.act === 'eat' && intent.who && hypot(t.x - intent.who.x, t.y - intent.who.y) < 60 && t.like < 0.3 ? drive * (0.06 + temper.greedy * 0.14) : 0;
      // Encurralado, vira-se contra quem o encurrala, e não contra quem está passando. E quem é grande não liga para o miúdo.
      const pressed = (this.cornered > 1 || (this.trapped === 1 && t.gap < 44)) && t.threat > 0.2 && t.gap < 70 && ((o.striking === 'warn' && watched && t.gap < 50) || (t.heat > 0.3 && t.gap < 50) || (t.gap < 26 && t.approach > 14 && t.threat > 0.6));
      const matters = clamp(0.2 + (t.bulk / massOf(being)) * 1.6, 0.2, 1);
      const truce = this.battle && badge.kind === being.kind && o !== captor ? 0.1 : 1;
      // O que já foi decidido entre os dois não se briga de novo tão cedo.
      const calm = now < t.settled ? 0.2 : 1;
      const reason = (aims && t.gap < 120 ? 0.42 * (0.5 + temper.brave * 0.8) : 0) + t.heat * (0.42 + temper.fierce * 0.66) + matters * max(0, -t.like - 0.34) * temper.fierce * 0.9 * awake * calm * (t.gap < 150 ? 1 : 0.35) + mine
        + (t.warned > patience ? matters * t.unease * calm * (0.35 + temper.fierce * 0.6) : 0) + (pressed ? 0.8 : 0)
        + (t.called > 0.3 && t.like < 0.2 ? t.called * temper.loyal * temper.brave * 0.35 : 0);
      // Ganhou: quem vai embora, ou parece no fim e não ameaça mais, ele deixa ir. A briga era para isso.
      const won = aims ? 1 : t.yields ? 0.1 + temper.fierce * 0.25 : t.frail > 0.55 ? 0.25 : 1;
      // Sem jeito de sair e com um estranho em cima: avisa, ou abre espaço, em vez de já morder.
      if (!pressed && t.gap < 44 && t.like < 0.25 && !kin && (t.threat > 0.2 || t.unease > 0.15)) put(t.odds * (0.5 + temper.brave * 0.8) > 0.45 ? 'warn' : 'back', 0.62, t);
      // Briga é vida ou morte, e todos sabem: antes de começar uma, a maioria avisa, mede forças ou vai embora.
      const grave = (pressed ? 1 : 0.2 + temper.fierce * 0.4) * (this.peers(o) ? 0.5 : 1);
      if (s.attacks.length || has(being.kind, 'spear')) put('fight', reason * won * grave * (0.35 + t.odds * 1.15) * (0.55 + near * 0.45) * (pressed ? 1 : (1 - worn * 0.85) * (1 - max(0, -over) * 0.45)) * truce, t);

      if (this.duel?.id === badge.id) this.settleDuel(t, now, dt, put);
      const { wary } = this;
      if (wary?.id === badge.id) {
        if (now > wary.until || t.gap > 210 || t.sure < 0.25 || (t.yields && t.gap > 90)) this.wary = null;
        else {
          if (aims && now - wary.since < 30) wary.until = max(wary.until, now + 3);
          put(t.odds * (0.5 + temper.brave * 0.8) > 0.4 ? 'warn' : 'back', (0.5 + temper.fierce * 0.2) * truce, t);
        }
      }

      // Antes da briga, os dois se medem: quem se sente mais fraco cede, e ninguém se machuca.
      const row = truce < 1 ? null : this.quarrel(t, scene);
      if (row) put('contest', row[1] * (this.feud?.id === badge.id ? 1.7 : 1) * awake ** 0.4, t, null, null, row[0]);
      if (this.cowed && this.cowed.id === badge.id) { if (now > this.cowed.until) this.cowed = null; else put('bow', 0.95, t); }
      else if (vassal(being.kind, badge.kind) && t.known < 9 && t.gap < 210 && awake > 0.25) put('bow', (1.3 - temper.brave * 0.8) * 0.95, t);
      else if (!this.mineHere && now - t.dared < 2.5 && t.odds < 0.5 && t.gap < 200) put('bow', (1.15 - t.odds) * (1.15 - temper.brave) * 0.6 * (1 - max(0, t.heat)), t);

      // Caçar: por fome, se a hora for boa e a conta fechar. Quem parece fraco chama mais atenção.
      const drawn = max(t.frail, t.sore * 0.8) * (0.12 + temper.fierce * 0.4) + (t.dozing > 3 ? 0.08 + temper.fierce * 0.14 : 0);
      if (t.prey > 0.05 && now > this.restUntil && (s.attacks.length || has(being.kind, 'spear')) && drive + drawn > 0.12) {
        food = max(food, t.prey);
        const mood = 0.6 + whim(being, badge.kind.length * 7 + 5, now, 0.03) * 0.7;
        const want = t.prey * (1 + taste(being, badge.kind)) * (1 + t.called * 0.5) * (0.03 + drive * 0.95 + drawn * 0.7) * (0.5 + temper.fierce * 0.5) * (0.3 + awake * 0.7) * prowl(being, sky, drive) * energy * mood * smooth(0.3 + max(0, t.bulk / massOf(being) - 1) * 0.09, 0.6 + max(0, t.bulk / massOf(being) - 1) * 0.07, t.odds) * max(0, 1 - max(0, t.like) * 1.7) * (1 - t.bored) * near * max(0, 1 - worn * 1.5);
        const unseen = !watched && !(o.facing * (me.x - o.x) > 0 && t.gap < 90) && t.gap > 30;
        // Acabou de ver que este está mal: larga a presa boa pela mais fácil.
        const easier = t.noted && now - t.noted < 3 && intent.who !== t ? 1 + drawn : 1;
        put(unseen && intent.act !== 'hunt' && !has(being.kind, 'rooted') ? 'stalk' : 'hunt', want * 1.12 * easier, t);
      } else if (t.like < 0.4 && t.unease > 0.12 && !kin) {
        // Avisar antes: ninguém começa uma briga que dá para evitar.
        put('warn', t.unease * (0.5 + temper.brave * 0.6) * (t.odds > 0.3 ? 1 : 0.45), t);
        put('back', t.unease * (1.1 - temper.brave) * (now - t.dared < 4 ? 1.1 : 0.75), t);
      }

      // Querer um par: dança para quem lhe agrada. Só vê se o outro dança também; quem parece fraco agrada menos.
      if (ready && badge.kind === being.kind && !o.young && s.brood!.way !== 'bud' && badge.id !== being.parent && being.parent !== being.id && t.like > -0.25 && t.unease < 0.7) {
        const charm = clamp(0.55 + t.like * 0.4 + (chance(being.id, badge.id, 31) - 0.5) * 0.5 + (t.bulk / massOf(being) - 1) * 0.2 - t.frail * 0.8, 0.1, 1.2);
        const heart = (0.46 + being.urge * 0.26 + (o.courting ? 0.26 : 0) + (being.mate === badge.id ? 0.2 : 0)) * charm * (0.45 + near * 0.55) * (1 - worst * 0.8) * (0.45 + awake * 0.55) * (1 - min(0.85, drive) * 0.8);
        suitor = max(suitor, heart);
        put('court', heart, t);
      }

      // Viu que o outro está mal: para e encara, antes de decidir o que isso vale para ele.
      const ill = max(t.frail, t.sore, t.lean);
      if (t.noted && now - t.noted < 2.4 && t.gap > 20 && t.threat < 0.5 && !this.worry) put('watch', (0.5 + temper.curious * 0.3) * near * (0.4 + awake * 0.6), t);
      // Um dos seus ficou para trás: espera por ele. Os outros, não.
      if (!me.crowned && t.sore > 0.4 && t.like > 0.4 && t.gap > 70 && t.gap < 420 && !this.asleep && !this.worry) put('follow', temper.loyal * 0.36 * min(1, t.sore * 1.3) * (1 - worst * 0.7) * (1 - min(0.6, drive * 0.5)), t);
      // Está no fim, e para este aqui vai virar comida: segue de longe, sem pressa, até ele cair.
      const carrion = ill > 0.55 && max(t.frail, t.sore) > 0.45 && t.like < 0.3 && !this.stuffed ? (s.diet[SPECIES[badge.kind].made] ?? 0) : 0;
      if (carrion > 0.3 && badge.kind !== being.kind && t.threat < 0.45 && hunts(being) > 0.2) put('follow', carrion * (0.14 + drive * 0.5 + temper.greedy * 0.14) * near * awake * energy, t);

      // Conviver.
      const news = exp(-t.known / (14 + temper.curious * 30));
      if (!kin && t.threat < 0.35) {
        put('watch', (0.08 + temper.curious * 0.36) * (0.14 + news + whim(being, 17, now, 0.08) * 0.35) * near * awake, t);
        if (t.gap > 26) put('inspect', temper.curious * 0.52 * news * near * awake * (1 - t.unease), t);
        // Chamou para perto: quem gosta dele, ou é curioso, vai ver o que é.
        if (t.beckon > 0.12 && t.gap > 30 && t.like > -0.25) put('inspect', (temper.curious * 0.3 + max(0, t.like) * 0.6) * t.beckon * (0.6 + near * 0.4) * awake, t);
      }
      if (kin && !me.crowned && t.beckon > 0.25 && t.gap > 150) put('follow', temper.loyal * 0.45 * t.beckon, t);
      // Leva um agrado a quem quer bem: ao filhote, ao par, ao amigo.
      if (being.carry && now > this.gave && t.like > 0.45 && !o.held && t.gap < 280 && this.gift(t)) put('give', 0.3 + t.like * 0.25 + (o.young ? 0.15 : 0), t);
      // Filhote brinca até com quem acabou de conhecer, de qualquer espécie.
      const pup = being.grown < 0.85 && o.young && t.like > -0.1 && t.threat < 0.1 && t.prey < 0.05 && !o.striking;
      if (pup) put('play', (0.3 + temper.curious * 0.3 + t.beckon * 0.25) * awake * energy * (1 - min(1, drive) * 0.8) * (1 - min(1, worst * 2)) * whim(being, 9, now, 0.09) * (t.gap < 200 ? 1 : 0.3), t);
      if (t.like > 0.25 && !o.striking) {
        if (t.known > 1 && news > 0.8 && t.gap < 130 && !kin) put('greet', 0.3 + t.like * 0.3, t);
        // Ninguém chama para brincar quem mal se aguenta em pé.
        put('play', (t.like * 0.5 + (1 - being.grown) * 0.4) * (0.3 + temper.curious * 0.9) * awake * energy * (1 - min(1, drive) * 0.8) * (1 - min(1, worst * 2)) * (whim(being, 9, now, 0.09) ** 2 * 2.1 + t.beckon * 0.3) * (t.gap < 160 ? 1 : 0.3) * (1 - min(1, max(t.frail, t.sore) * 2.5)), t);
        // Um dos seus está mal: fica junto dele, se ninguém os ameaça.
        // Cuidar é de quem tem ferida aberta; a quem só tem fome, melhor levar comida.
        if (max(t.frail, t.sore) > 0.3 && t.like > 0.35 && t.gap < 260) put('groom', max(t.frail * (t.lean > t.sore ? 0.6 : 1), t.sore * 0.55) * (0.25 + temper.loyal * 0.6) * (1 - worst) * (1 - min(0.7, drive * 0.6)), t);
        else if (kin) put('groom', t.like * 0.3 * whim(being, 11, now, 0.05) * (t.gap < 60 ? 1 : 0.5) * (1 - worst), t);
      }
      // Há quem viaje nas costas dos grandes que se deixam montar. Se este deixa, só tentando para saber.
      if (has(being.kind, 'rider') && !me.steed && !me.rider && !grip && !captor && has(badge.kind, 'mount') && !o.rider && !o.young && !o.low && t.like > 0.3 && now > this.feet && being.grown > 0.7 && worst < 0.4) put('mount', (0.3 + temper.curious * 0.25 + (being.errand ? 0.2 : 0)) * near * awake * energy * (1 - min(0.7, drive * 0.6)), t);
      // Ir com o mais velho do bando, ou com quem ele escolheu seguir.
      const leads = kin && this.leader() === t;
      const chosen = !kin && this.chosen(t);
      if (leads || chosen || badge.id === being.parent) put('follow', temper.loyal * (0.12 + smooth(50, 210, t.gap) * 0.7) + (chosen ? 0.24 + t.like * 0.1 : 0), t);
    }
    if (!being.errand) this.waited = 0;
    if (this.rethink) { this.rethink = false; this.depart(scene); }
    if (being.errand && being.errand.at < now) put('travel', (being.sated || this.led ? 0.62 : 0.34 + awake * 0.2 + drive * 0.12) * (suitor > 0.12 ? 0.3 : 1));
    // Com fome, quem caça sai procurando; com a presa à vista, para de passear.
    const stroll = list.find((o) => o.act === 'roam');
    if (stroll && hunts(being)) stroll.score = stroll.score * (1 - 0.4 * drive * food) + drive * 0.24 * awake * energy * (1 - food * 0.8);
    this.provide(scene, dt, put);
    // Quem tem alguém para alimentar, ou nas costas de quem subir, não se distrai.
    this.loaf(scene, dt, put, (this.worry !== null && now < this.worry.until) || list.some((o) => o.act === 'mount'));
    this.jot(scene, dt, food);
    this.starve(scene, dt, food);
    this.wander(scene, dt, ready);
    // De barriga cheia e curioso, vai conhecer o que nunca viu.
    if (!being.role && !being.errand && !being.brood && !being.nest && worst < 0.2 && drive < 0.35 && awake > 0.5 && !being.parent && this.random() < (dt / 520) * temper.curious ** 2 * 2) this.depart(scene);
    // Quem é de andar pelo mundo não para muito tempo no mesmo lugar.
    const king = being.rank === 'king' && being.home === 'ca2';
    const guard = being.role === 'guard' && being.home === 'te1';
    if ((king || guard) && worst < 0.3) {
      const local = king ? ['ca1','ca2','te1','te2'].includes(being.room) : being.room === 'te1';
      // O passeio e uma caçada ainda cabem na ronda. Fora de casa, uma vez
      // saciado ou sem comida à vista, não emenda uma viagem aleatória na outra.
      if (!local && now - this.came > 12 && (drive < 0.65 || food < 0.15)) {
        const to = this.wayTo(scene, being.home);
        if (to) {
          if (being.errand?.to !== to) being.errand = { to, at: now };
          being.aim = being.home;
          put('travel', 1.1);
        }
      } else if (king && local && !being.errand && awake > 0.4 && drive < 0.65 && this.random() < dt/45) {
        const aim = being.room === 'te2' ? 'ca2' : this.random() < 0.28 ? 'vi1' : 'te2';
        const to = this.wayTo(scene, aim);
        if (to) { being.errand = { to, at: now }; being.aim = aim; }
      }
    }
    // O rei anda pela terra dos seus, e chama o bando para ir junto.
    if (being.rank === 'king' && !being.errand && !being.nest && !being.brood && awake > 0.5 && worst < 0.2 && drive < 0.6 && (this.friends() > 0 || this.company().length > 0) && this.random() < dt / 360 && this.depart(scene)) {
      being.errand!.at = now + 2.5;
      this.checked = now + 90 + this.random() * 120;
      scene.call({ from: me, kind: 'here', about: null, x: me.x, y: me.y, far: 420 });
      this.says = 'call';
    }
    if (being.role === 'explorer' && !being.errand && awake > 0.5 && worst < 0.3 && this.random() < dt / 120) this.depart(scene);
    // E o apex que está solto vai de sala em sala, atrás de quem comer.
    if (loose && !being.errand && awake > 0.3 && food < 0.15 && this.random() < dt / (range === 'roamer' ? 100 : 55)) this.depart(scene);

    // Coisas no chão: o que brilha, o que serve.
    const bare = being.kind === 'penguin' && !being.spear && being.grown > 0.6;
    if (temper.greedy > 0.35 || bare) for (const thing of scene.things) {
      const lance = bare && thing.item.type === 'spear';
      if (!thing.still || thing.kept || thing === this.vain || (isFood(thing.item) && !shiny(thing.item)) || (!lance && (thing.age < 1.5 || thing.by === being.id))) continue;
      const d = hypot(thing.x - me.x, thing.y - me.y);
      if (d > (lance ? 420 : 240)) continue;
      // Desarmado, uma lança no chão vale quase tudo.
      if (lance) { put('fetch', this.duel && !this.duel.lost ? 1.6 - d / 900 : (0.95 - d / 900) * (1 - worst * 0.35), null, thing); continue; }
      const want = (temper.greedy - 0.25) * min(1, worth(thing.item) / 3) * (shiny(thing.item) ? 1.3 : has(being.kind, 'spear') ? 0.9 : 0.3) * (1 - d / 300);
      if (!being.carry) put('fetch', want * (has(being.kind, 'thief') ? 1.4 : 0.9), null, thing);
    }
    // Uma alma é troféu: quem tem coragem, ou cobiça, leva para casa.
    if (!being.carry && !reigns(being)) for (const thing of scene.things) if (thing.item.type === 'soul' && thing.still && thing.by !== being.id && thing !== this.vain) {
      const d = hypot(thing.x - me.x, thing.y - me.y);
      if (d < 420) put('fetch', (0.16 + temper.brave * 0.2 + temper.greedy * 0.3) * (1 - d / 560) * (1 - worst), null, thing);
    }
    // Os novos e os curiosos pegam qualquer coisa só para ver o que é.
    if (!being.carry && !has(being.kind, 'rooted') && worst < 0.15 && drive < 0.6 && temper.curious + (1 - being.grown) * 0.4 > 0.5) for (const thing of scene.things) {
      if (!thing.still || thing.kept || thing.by === being.id || thing.age < 6 || thing.item.type === 'spear' || isFood(thing.item) || thing.item.type === 'soul' || thing === this.vain) continue;
      const d = hypot(thing.x - me.x, thing.y - me.y);
      if (d < 150) put('fetch', (temper.curious - 0.3 + (1 - being.grown) * 0.3) * 0.5 * (1.1 - d / 170) * whim(being, 83, now, 0.06), null, thing);
    }
    // O ladrão prefere o que está na mão dos outros; e qualquer ganancioso se tenta, se o dono dorme ou olha para outro lado.
    if (!being.carry && (has(being.kind, 'thief') || temper.greedy > 0.62)) for (const t of this.tracks.values()) if (t.life.held && shiny(t.life.held) && t.sure > 0.4 && t.threat < 0.6 && t.like < 0.5 && (has(being.kind, 'thief') || t.eyes < 0.25)) put('stalk', temper.greedy * (has(being.kind, 'thief') ? 0.62 : 0.36 + min(0.2, t.dozing * 0.03)) * clamp(1.2 - t.gap / 260), t);
    if (has(being.kind, 'lure') || has(being.kind, 'rooted') || (has(being.kind, 'camo') && temper.fierce > 0.45)) if (now > this.restUntil && worst < 0.3) put('ambush', 0.12 + awake * 0.16 + min(1, drive) * 0.24, null);

    let best: Option | null = null;
    for (const o of list) {
      if (o.act === intent.act && (o.who?.life ?? null) === (intent.who?.life ?? null)) o.score *= STICKY;
      if (!best || o.score > best.score) best = o;
    }
    if (!best) return;
    this.settle(best, scene);
    this.act(scene, dt);
    // Um ruído pode interromper um passeio, nunca uma fuga ou uma defesa.
    if (this.attention && this.attention.until > now && (intent.act === 'idle' || intent.act === 'roam' || intent.act === 'watch')) {
      intent.to = null;
      intent.face = this.attention;
      intent.pose.rear = 0.35;
    }
  }

  /** O tempo e a terra: do que cai do céu, do que vem vindo, da água que sobe, do tremor, do frio e do calor. */
  private brave(scene: Scene, put: (act: Act, score: number) => void, bad: number) {
    const { me, s } = this;
    const { being } = me;
    const { sky, time: now } = scene;
    if (has(being.kind, 'rooted')) return;
    const bare = !scene.roofed(me.x, me.y);
    let [refuge, urge] = [this.refuge, 0];
    const seek = (r: Refuge, k: number) => { if (k > urge) [refuge, urge] = [r, k]; };
    const wet = pelting(sky);
    if (bare && wet > 0.3 && s.rain < 0.3) seek('roof', (0.35 - s.rain * 0.3) * wet * (sky.weather === 'storm' || sky.weather === 'blizzard' ? 1.35 : 1));
    // Quem tem o ouvido fino, ou os pés no chão, percebe antes o que está por vir. Nem todos percebem.
    const { omen } = sky;
    if (omen) {
      const keen = omen.near * (0.25 + min(1, s.ears / 220) * 0.6) * (0.6 + whim(being, 61, now, 0.02) * 0.8);
      const dry = s.legs.swim === 'no' || s.legs.swim === 'float';
      if (omen.kind === 'quake') { if (!bare && !s.legs.fly) seek('open', keen * 0.75); }
      else if (omen.kind === 'flood') { if (dry && !s.legs.fly && scene.line >= 0 && me.foot > scene.line - 90) seek('high', keen * 0.6); }
      else if (bare && s.rain < 0.5) seek('roof', keen * (0.42 - s.rain * 0.3));
    }
    if (sky.tremor > 0.04 && !s.legs.fly && s.legs.swim !== 'only') seek('open', bare ? 0.2 : 0.55 + sky.tremor * (1.2 - being.temper.brave));
    // A água chegou aos pés de quem não é dela.
    if (scene.line >= 0 && me.foot > scene.line + 4 && s.legs.swim === 'no') seek('high', 1);
    if (urge) { this.refuge = refuge; put('shelter', urge); }
    // Frio ou calor demais: um fogo, um teto, os outros por perto, ou a água.
    if (bad > 0.1) put('warm', bad * (0.62 - min(0.3, this.drive * 0.25)) * (1 - this.worst * 0.7));
  }
  /** Quão bom é este canto para passar o frio, ou o calor, que faz. */
  private cosy(scene: Scene, q: Haunt) {
    const { me } = this;
    const { kind, pack } = me.being;
    let good = -abs(strain(scene.warmth(q.x, q.y - 6), kind)) * 320;
    // No frio, os do mesmo bando se juntam.
    if (this.chill < 0) for (const t of this.tracks.values()) if (!t.life.dead && t.sure > 0.3 && t.like > 0.2 && (pack ? t.life.badge.clan === pack : t.life.badge.kind === kind)) good += max(0, 60 - hypot(t.x - q.x, t.y - q.y)) * 0.7;
    return good;
  }

  private settle(o: Option, scene: Scene) {
    const { intent, me } = this;
    if (o.act === intent.act && (o.who?.life ?? null) === (intent.who?.life ?? null) && o.thing === intent.thing && o.fruit === intent.fruit) {
      intent.who = o.who;
      return;
    }
    const was = intent.act;
    // Brigou, ou se mediu, e agora só quer sair dali: perdeu.
    if (o.act === 'flee' && (was === 'fight' || was === 'contest') && o.who && intent.who === o.who) this.concede(o.who, scene);
    if (o.act === 'contest' && o.who && this.feud?.id !== o.who.life.badge.id) this.feud = { id: o.who.life.badge.id, about: o.about ?? 'land', since: scene.time, nerve: 0, met: 0 };
    const violent = (a: Act) => a === 'hunt' || a === 'fight' || a === 'warn' || a === 'contest';
    Object.assign(intent, { act: o.act, who: o.who, thing: o.thing, fruit: o.fruit, to: null, exit: null, field: null, hold: false, since: scene.time });
    this.spot = null;
    this.bluff = 0;
    this.show = null;
    if (violent(o.act) && !violent(was)) this.tactic = { kind: 'close', until: 0, side: this.random() < 0.5 ? -1 : 1 };
    const about = o.who?.life ?? null;
    if (o.act === 'flee' && was !== 'hide' && was !== 'freeze') {
      this.says = 'alarm';
      scene.call({ from: me, kind: 'alarm', about, x: me.x, y: me.y, far: has(me.being.kind, 'caller') ? 420 : 170 });
    } else if (o.act === 'hunt') {
      this.says = 'threat';
      if (me.being.pack) scene.call({ from: me, kind: 'hunt', about, x: me.x, y: me.y, far: has(me.being.kind, 'caller') ? 420 : 200 });
    } else if (o.act === 'stalk' && me.being.pack) scene.call({ from: me, kind: 'hunt', about, x: me.x, y: me.y, far: has(me.being.kind, 'caller') ? 420 : 130 });
    else if (o.act === 'fight') {
      this.says = 'threat';
      if ((o.who?.heat ?? 0) > 0.3) scene.call({ from: me, kind: 'help', about, x: me.x, y: me.y, far: has(me.being.kind, 'caller') ? 420 : 200 });
    } else if (o.act === 'struggle') {
      this.says = 'hurt';
      scene.call({ from: me, kind: 'help', about, x: me.x, y: me.y, far: 200 });
    } else if (o.act === 'warn' || o.act === 'contest') this.says = 'threat';
    else if (o.act === 'bow') this.says = 'fear';
    else if (o.act === 'greet') this.says = 'greet';
    else if (o.act === 'play') this.says = 'happy';
    else if (o.act === 'inspect') this.says = 'ask';
    else if (o.act === 'mourn') {
      this.says = 'fear';
      scene.call({ from: me, kind: 'mourn', about, x: me.x, y: me.y, far: 200 });
    }
  }

  // ------------------------------------------------------------------ cumprir

  /** Para longe de tudo o que ameaça, contando com as saídas, a água, o alto e os buracos. */
  private away(scene: Scene): Haunt | null {
    const { me, s } = this;
    const threats = [...this.tracks.values()].filter((t) => t.threat > 0.18);
    return this.find(scene, (h) => {
      const mine = hypot(h.x - me.x, h.y - me.y);
      let score = -mine * 0.42;
      for (const t of threats) {
        const far = hypot(h.x - t.x, h.y - t.y);
        score += min(far, 420) * 0.8;
        // Passar por dentro do perigo não é fuga.
        const [ax, ay, bx, by] = [h.x - me.x, h.y - me.y, t.x - me.x, t.y - me.y];
        if ((ax * bx + ay * by) / ((mine || 1) * (hypot(bx, by) || 1)) > 0.45 && mine > hypot(bx, by) * 0.6) score -= 190;
        if ((h.kind === 'water' || h.kind === 'deep') && SPECIES[t.life.badge.kind].legs.swim === 'no') score += 120;
        if (h.kind === 'high' && !SPECIES[t.life.badge.kind].legs.fly && !SPECIES[t.life.badge.kind].legs.walls) score += 60;
      }
      if (h.kind === 'burrow') score += 110;
      if (h.kind === 'hollow') score += 90;
      if (h.kind === 'door') score += 50;
      // Para onde já se deu mal, só em último caso; para casa, de preferência.
      if (h.to) score -= (recall(me.being, h.to)?.bad ?? 0) * 130 - (h.to === me.being.home ? 50 : 0);
      if ((h.kind === 'water' || h.kind === 'deep') && s.legs.swim === 'dive') score += 40;
      if (has(me.being.kind, 'lamp')) score -= scene.light(h.x, h.y) * 20;
      return score;
    });
  }

  private act(scene: Scene, dt: number) {
    const { me, s, intent } = this;
    const { being } = me;
    const { temper } = being;
    const now = scene.time;
    const age = now - intent.since;
    const t = intent.who;
    const pose = Object.assign(intent.pose, STILL);
    intent.strike = intent.hold = false;
    intent.exit = null;
    intent.field = null;
    intent.face = t ? { x: t.x, y: t.y } : null;
    const rooted = has(being.kind, 'rooted');
    if (intent.act !== 'flee') this.cornered = max(0, this.cornered - dt * 0.5);

    switch (intent.act) {
      case 'idle': this.rest(scene, dt); break;
      case 'sleep': {
        // Um amigo já deitado vale mais do que a cama: dorme encostado nele.
        const warm = this.spot ? null : this.pillow(170);
        if (!this.spot) this.beside = warm?.life.low ? warm : null;
        if (this.beside && warm) this.spot = { haunt: { ...this.flank(warm), kind: 'floor', wide: 30, lush: 0, roofed: true, wet: false }, until: now };
        else if (!this.spot) this.spot = { haunt: being.den && being.home === being.room ? { ...being.den, kind: 'floor', wide: 30, lush: 0, roofed: true, wet: false } : this.find(scene, (h) => (h.kind === 'hollow' ? 60 : h.kind === 'high' ? 24 : 0) + (scene.roofed(h.x, h.y) ? 30 : 0) - scene.light(h.x, h.y) * 30 + (this.chill ? this.cosy(scene, h) * 0.5 : 0) - (h.wet ? 60 : 0) - hypot(h.x - me.x, h.y - me.y) * 0.3 + (s.rest === 'wall' && h.kind === 'roof' ? 60 : 0))!, until: now + 60 };
        const { haunt } = this.spot;
        const there = !haunt || (this.beside ? this.snugged(this.beside) : hypot(haunt.x - me.x, haunt.y - me.y) < 34) || age > 25;
        if (there) {
          intent.to = null;
          pose.lie = 1;
          if (!being.den && being.home === being.room) being.den = { x: me.x, y: me.foot };
        } else this.go(haunt.x, haunt.y, 0.15);
        break;
      }
      case 'roam': case 'shelter': case 'travel': case 'ambush': {
        const { errand } = being;
        if (!this.spot || now > this.spot.until) {
          const door = intent.act === 'travel' && errand ? scene.haunts.find((h) => h.to === errand.to) : null;
          const h = door ?? this.find(scene, (q) => {
            if (q.to) return -200;
            const d = hypot(q.x - me.x, q.y - me.y);
            const dark = 1 - scene.light(q.x, q.y);
            if (intent.act === 'shelter') return (this.refuge === 'high' ? (scene.line < 0 ? -q.y : min(140, scene.line - q.y)) * 1.6 : scene.roofed(q.x, q.y) === (this.refuge === 'roof') ? 200 : 0) - (q.wet ? 80 : 0) - d * 0.5;
            if (intent.act === 'ambush') return dark * 60 - abs(d - 90) * 0.4 + (q.kind === 'roof' && s.legs.walls ? 50 : 0) + (q.kind === 'floor' ? 16 : 0) + this.baited(scene, q) * 60;
            // Cada um passeia por onde gosta: na luz ou no escuro, no alto, na água, perto de casa.
            let good = min(d, 60 + temper.curious * 260) * 0.35 + (nocturnal(being.kind) ? dark : 1 - dark) * 24;
            if (q.kind === 'high') good += temper.curious * 24;
            if (q.kind === 'lamp') good += (s.diet.light ?? 0) * 70;
            if (q.kind === 'edge' || q.kind === 'water') good += s.rain * 26;
            // Com fome, vai mais longe e passa por onde há movimento.
            good += min(d, 500) * min(1, this.drive) * 0.12;
            if (hunts(being) > 0.5) good += this.baited(scene, q) * min(1, this.drive) * 40;
            for (const o of this.tracks.values()) if (o.threat > 0.15) good -= max(0, 220 - hypot(q.x - o.x, q.y - o.y)) * 0.6;
            return good;
          });
          if (!h) { this.rest(scene, dt); break; }
          this.spot = { haunt: h, until: now + (intent.act === 'ambush' ? 30 + this.random() * 40 : 6 + this.random() * 9) };
        }
        const { haunt } = this.spot;
        const d = hypot(haunt.x - me.x, haunt.y - me.y);
        if (intent.act === 'travel' && me.crowned && this.waited < 9) {
          // O rei vai na frente, e espera quem ficou para trás: para, olha e chama. Se ninguém vem, segue.
          const late = this.company().find((o) => o.gap > 120 && hypot(o.x - haunt.x, o.y - haunt.y) > d + 60);
          if (late) {
            if (this.waited % 4 < dt) { this.says = 'call'; scene.call({ from: me, kind: 'here', about: null, x: me.x, y: me.y, far: 420 }); }
            this.waited += dt;
            intent.to = null;
            intent.face = { x: late.x, y: late.y };
            break;
          }
        }
        if (intent.act === 'travel') {
          this.trudge(dt, d, now);
          if (!being.errand) { this.spot = null; this.rest(scene, dt); break; }
        }
        if (rooted) intent.to = null;
        else if (d > 24) this.go(haunt.x, haunt.y, intent.act === 'shelter' ? 0.55 : intent.act === 'travel' ? 0.35 : 0.05 + whim(being, 21, now, 0.2) * 0.22);
        else {
          intent.to = null;
          if (intent.act === 'travel') intent.exit = haunt;
          else if (intent.act === 'ambush') pose.crouch = 0.8;
          else { this.rest(scene, dt); if (this.random() < dt * 0.35) this.spot = null; }
        }
        if (intent.act === 'travel') { intent.exit = haunt; if (haunt.kind === 'floor') being.errand = null; }
        break;
      }
      case 'warm': {
        // Vai para onde o corpo aguenta e fica: encolhido no frio, esparramado e de boca aberta no calor.
        if (!this.spot || now > this.spot.until) {
          const h = this.find(scene, (q) => (q.to ? -200 : this.cosy(scene, q) - hypot(q.x - me.x, q.y - me.y) * 0.3 - (q.wet && s.legs.swim === 'float' ? 60 : 0)));
          if (!h) { this.rest(scene, dt); break; }
          this.spot = { haunt: h, until: now + 40 + this.random() * 40 };
        }
        const { haunt } = this.spot;
        if (hypot(haunt.x - me.x, haunt.y - me.foot) > 20 + me.half) { this.go(haunt.x, haunt.y, 0.3); break; }
        intent.to = null;
        if (this.chill < 0) { pose.lie = 0.75; pose.shake = sin(now * 1.7 + being.id) > 0.2 ? 0.35 : 0; }
        else { pose.lie = sin(now * 0.2 + being.id) > 0 ? 1 : 0.4; pose.open = 0.25 + max(0, sin(now * 9)) * 0.25; }
        break;
      }
      case 'watch': {
        intent.to = null;
        if (t && t.gap > 150 && sin(now * 0.7) > 0.4) pose.rear = 0.6;
        break;
      }
      case 'inspect': {
        if (!t) break;
        // Chega aos poucos, para e olha; se o outro se mexe de repente, recua um passo.
        const want = 26 + (1 - temper.brave) * 34;
        if (t.gap > want && sin(now * 1.3 + being.id) > -0.3) this.go(t.x - sign(t.x - me.x) * want, t.y, 0.12);
        else intent.to = null;
        pose.crouch = 0.35;
        pose.stretch = t.gap < want + 10 ? 0.5 : 0;
        break;
      }
      case 'greet': {
        intent.to = null;
        pose.beat = 0.5 + sin(now * 9) * 0.5;
        pose.rear = 0.4;
        if (t?.life.rules?.(being.kind)) {
          intent.face = t;
          pose.crouch = 0.25 + 0.65 * sin(age * Math.PI) ** 2;
          pose.open = 0.4;
        }
        if (age > 1.6 && t) t.known += 30;
        break;
      }
      case 'warn': {
        if (!t) break;
        intent.to = null;
        pose.raise = 1;
        pose.open = 0.6;
        pose.beat = 0.5 + sin(now * 14) * 0.5;
        // Dá espaço a quem cede. O aviso só conta como ignorado se o outro insiste.
        if (t.yields || (t.approach < 4 && t.pressure < 0.24 && age > 0.8 && !this.cause(t))) {
          pose.raise = 0.35;
          pose.open = 0;
          pose.beat = 0;
          t.unease *= exp(-dt * 1.2);
          if (t.yields && this.show) feel(being, t.life.badge.id, { like: 0.018, fear: -0.025 }, now);
          this.show = null;
          break;
        }
        // Entre o amigo e a ameaça, com o rosto voltado para quem a fez.
        const friend = t.after && t.after !== being.id ? this.tracks.get(t.after) : null;
        if (!rooted && friend && friend.like > 0.35 && friend.sure > 0.4 && !friend.life.dead && this.cause(t) > 0.2) {
          const side = sign(t.x - friend.x);
          const x = friend.x + side * min(abs(t.x - friend.x) * 0.48, me.half + friend.life.half + 12);
          if (abs(x - me.x) > 9) this.go(x, friend.y, 0.65);
        }
        if (age > 0.35 && !this.show && t.gap < 160 && t.sure > 0.3) this.show = warningOf(me, s.attacks, t, now);
        if (age > 1.5 && this.bluff === 0) {
          t.warned++;
          feel(being, t.life.badge.id, { warned: 1 }, now);
          this.bluff = t.approach > 8 || t.unease > 0.8 ? now : -1;
          this.says = 'threat';
          if (this.bluff > 0) {
            this.show = warningOf(me, s.attacks, t, now);
            scene.call({ from: me, kind: 'help', about: t.life, x: me.x, y: me.y, far: 120 });
          }
        }
        if (!intent.to && this.bluff > 0 && now - this.bluff < 0.32 && t.gap > 18 && temper.brave > 0.35 && !rooted) {
          this.go(t.x - sign(t.x - me.x) * (me.half + t.life.half + 14), t.y, 0.65);
        }
        if (age > 3.4) { intent.since = now; this.bluff = 0; this.show = null; t.unease *= 0.72; }
        break;
      }
      case 'back': {
        if (!t) break;
        this.go(me.x + sign(me.x - t.x || 1) * 60, me.y, 0.18);
        pose.crouch = 0.4;
        pose.fear = 0.3;
        break;
      }
      case 'contest': if (t) this.measure(t, scene, dt); break;
      case 'bow': {
        if (!t) break;
        if (t.life.rules?.(being.kind)) {
          intent.to = null;
          intent.face = t;
          pose.crouch = 1;
          pose.rear = 0;
          pose.fear = 0;
          break;
        }
        // De cabeça baixa, sai de lado, sem dar as costas.
        if (t.gap < 78) this.go(me.x + sign(me.x - t.x || 1) * 60, me.y, 0.14);
        else intent.to = null;
        pose.crouch = 1;
        pose.lie = 0.35;
        pose.fear = 0.4;
        break;
      }
      case 'mark': {
        const theirs = this.foreign;
        if (!this.spot) {
          const h = theirs ? null : this.find(scene, (q) => {
            if (q.kind === 'roof' || q.kind === 'high' || q.kind === 'hollow') return -300;
            let near = Infinity;
            for (const m of scene.marks) if (m.kind === being.kind) near = min(near, hypot(m.x - q.x, m.y - q.y));
            return (q.to ? 90 : q.kind === 'edge' ? 40 : 0) + min(near, 220) * 0.7 - hypot(q.x - me.x, q.y - me.y) * 0.3;
          });
          if (!h && !theirs) { this.branded = now + 30; break; }
          this.spot = { haunt: h ?? { x: theirs!.x, y: theirs!.y, kind: 'floor', wide: 20, roofed: false, wet: false, lush: 0 }, until: now + 40 };
        }
        const { haunt } = this.spot;
        const side = haunt.to ? sign(me.x - haunt.x) || 1 : 0;
        if (hypot(haunt.x + side * 34 - me.x, haunt.y - me.foot) > 22 + me.half * 0.5 && age < 24) this.go(haunt.x + side * 34, haunt.y, 0.22);
        else {
          intent.to = null;
          pose.scratch = 0.5 + sin(now * 11) * 0.5;
          pose.rear = 0.4;
          if ((this.settled += dt) > 1.4) { this.settled = 0; scene.brand(me); this.branded = now + 45 + this.random() * 110; this.spot = null; intent.since = -99; }
        }
        break;
      }
      case 'haul': if (t) this.lug(scene, t); break;
      case 'mount': {
        if (!t || me.steed) break;
        // Chega devagar, pela lateral, deixa-se cheirar e sobe.
        if (t.gap > 6) this.go(t.x, t.y, 0.35);
        else { intent.to = null; pose.stretch = 0.6; if ((this.settled += dt) > 0.7) { this.settled = 0; this.climbs = true; } }
        if (age > 20) { this.walked(now, 60); intent.since = -99; }
        break;
      }
      // Quem manda nas pernas agora é quem está em cima.
      case 'carry': intent.to = null; break;
      case 'struggle': {
        if (!t) break;
        // Puxa para o lado de lá, se sacode, e quem tem coragem, ou nada a perder, bate em quem o segura.
        const side = sign(me.x - t.x) || (being.id & 1 ? 1 : -1);
        this.go(me.x + side * 90, me.y - (s.legs.fly ? 60 : 0), 1);
        pose.fear = 0.5;
        pose.open = 0.3 + max(0, sin(now * 13)) * 0.4;
        pose.shake = sin(now * 5.3 + being.id) > 0 ? 1 : 0.3;
        intent.strike = temper.brave * 0.6 + temper.fierce * 0.5 + (1 - being.life / fullLife(being)) * 0.5 > 0.55;
        break;
      }
      case 'give': {
        if (!t) break;
        if (t.gap > 7) this.go(t.x + sign(me.x - t.x) * (me.half + t.life.half + 3), t.y, 0.3);
        else { intent.to = null; pose.stretch = 0.8; pose.crouch = 0.3; if (age > 0.6) this.hands = true; }
        break;
      }
      case 'toy': {
        // Joga para cima, sacode, corre um pouco com aquilo.
        const k = (now * 0.5 + being.id * 0.37) % 1;
        if (k < 0.4) this.go(me.x + sign(sin(now * 0.8 + being.id)) * 60, me.y, 0.5);
        else intent.to = null;
        pose.shake = k > 0.6 ? 1 : 0;
        pose.beat = 0.5 + sin(now * 11) * 0.5;
        pose.rear = k > 0.4 && k < 0.6 ? 0.8 : 0;
        break;
      }
      case 'freeze': {
        intent.to = null;
        pose.crouch = 1;
        pose.lie = 0.6;
        break;
      }
      case 'hide': {
        if (!this.spot) {
          const h = this.find(scene, (q) => (q.kind === 'hollow' ? 130 : q.kind === 'burrow' ? 40 : 0) + (1 - scene.light(q.x, q.y)) * 60 - hypot(q.x - me.x, q.y - me.y) * 0.6 + (t ? min(200, hypot(q.x - t.x, q.y - t.y)) * 0.5 + (scene.clear(q.x, q.y - 6, t.x, t.y) ? -90 : 50) : 0));
          if (h) this.spot = { haunt: h, until: now + 20 };
        }
        const h = this.spot?.haunt;
        if (h && hypot(h.x - me.x, h.y - me.y) > 20) this.go(h.x, h.y, 0.75);
        else { intent.to = null; pose.crouch = 1; pose.lie = 0.5; }
        pose.fear = 0.6;
        break;
      }
      case 'flee': {
        pose.fear = 0.75;
        if (rooted) { intent.to = null; pose.crouch = 1; pose.lie = 1; break; }
        const h = this.spot?.haunt;
        const there = h && hypot(h.x - me.x, h.y - me.y) < 26;
        // Num buraco em que o outro não cabe, fica quieto até ele desistir.
        if (there && t && (h.kind === 'hollow' || h.kind === 'burrow') && snug(t.life.badge.kind)) { intent.to = null; pose.crouch = 1; pose.lie = 0.6; this.cornered = 0; break; }
        if (!h || there || now > this.spot!.until) {
          const to = this.away(scene);
          if (to) this.spot = { haunt: to, until: now + 2.2 + this.random() * 1.5 };
          // Chegou aonde dava e o perigo continua em cima.
          if (t && t.gap < 46) this.cornered = min(3, this.cornered + 0.7);
        }
        const go = this.spot?.haunt;
        if (go) {
          this.go(go.x, go.y, 1);
          if (go.kind === 'door' || go.kind === 'burrow') intent.exit = go;
        }
        if (t && t.gap < 30 && t.coming > 0) this.cornered = min(3, this.cornered + dt * 1.4);
        break;
      }
      case 'stalk': case 'hunt': case 'fight': if (t) this.chase(scene, t, dt); break;
      case 'eat': if (t) this.dine(t, now); break;
      case 'tear': {
        if (!t) break;
        // Firma os pés e puxa, até o pedaço se soltar.
        if (t.gap > 4) { this.go(t.x, t.y, 0.5); break; }
        intent.to = null;
        pose.crouch = 0.8;
        pose.open = 0.4;
        pose.shake = sin(now * 7) > 0 ? 1 : 0.2;
        break;
      }
      case 'court': {
        if (!t) break;
        // Chega de lado, ergue-se, abre o que tiver de abrir e balança; se o outro dança também, ficam os dois nisso.
        const beat = sin(now * 5.2 + being.id);
        if (t.gap > 12) this.go(t.x + sign(me.x - t.x) * (me.half + t.life.half + 5), t.y, 0.16);
        else intent.to = null;
        pose.beat = 0.5 + sin(now * 10) * 0.5;
        pose.rear = max(0, beat) * 0.8;
        pose.raise = 0.35;
        pose.crouch = max(0, -beat) * 0.6;
        if (this.random() < dt * 0.3) this.says = 'happy';
        break;
      }
      case 'nest': {
        if (!this.spot) {
          const { nest } = s.brood!;
          const h = this.find(scene, (q) => {
            if (q.to) return -400;
            let good = (nest.includes(q.kind as (typeof nest)[number]) ? 120 : 0) + (scene.roofed(q.x, q.y) ? 40 : 0) - scene.light(q.x, q.y) * 20 - hypot(q.x - me.x, q.y - me.y) * 0.25;
            for (const o of this.tracks.values()) if (!o.life.dead && o.like < 0.4) good -= max(0, 200 - hypot(q.x - o.x, q.y - o.y)) * 0.5;
            return good;
          });
          if (!h) { this.rest(scene, dt); break; }
          this.spot = { haunt: h, until: now + 60 };
        }
        const { haunt } = this.spot;
        if (!rooted && age < 40 && hypot(haunt.x - me.x, haunt.y - me.foot) > 24 + me.half * 0.5) this.go(haunt.x, haunt.y, 0.2);
        else {
          // Ajeita o chão antes de pôr.
          intent.to = null;
          pose.crouch = 0.6 + sin(now * 4) * 0.3;
          pose.scratch = max(0, sin(now * 2.2));
          if ((this.settled += dt) > 5) { this.settled = 0; this.lays = true; }
        }
        break;
      }
      case 'brood': {
        const n = being.nest!;
        if (hypot(n.x - me.x, n.y - me.foot) > 16 + me.half * 0.5) this.go(n.x, n.y, 0.3);
        else {
          intent.to = null;
          pose.lie = 0.7;
          pose.crouch = 0.5;
          if (sin(now * 0.5 + being.id) > 0.75) { pose.lie = 0.2; intent.face = { x: me.x + (sin(now * 1.1) > 0 ? 70 : -70), y: me.y - 8 }; }
        }
        break;
      }
      case 'graze': this.browse(scene, now); break;
      case 'pick': {
        const { fruit, thing } = intent;
        const at = fruit ?? thing;
        if (!at || (fruit ? fruit.ripe < 1 : !scene.things.includes(thing!))) { intent.since = -99; intent.thing = intent.fruit = null; intent.act = 'idle'; break; }
        const p = fruit ? stand(fruit, s.legs) : { x: at.x, y: at.y, jumps: false };
        intent.face = { x: at.x, y: at.y };
        // Já embaixo dela, quem pega é o corpo: estica-se, pula ou abaixa a cabeça.
        if (abs(p.x - me.x) > 7 + me.half * 0.5 || (p.y === at.y && fruit ? abs(p.y - me.y) > me.tall / 2 + 10 : p.y < me.foot - 26 || p.y > me.foot + 40)) this.go(p.x, p.y, 0.18 + min(1, this.drive) * 0.42);
        else intent.to = null;
        if (at.y < me.y - me.tall * 0.3) { pose.stretch = 0.7; pose.rear = 0.5; } else if (at.y > me.y + me.tall * 0.1) pose.crouch = 0.7;
        pose.open = max(0, sin(now * 8)) * 0.5;
        break;
      }
      case 'mourn': {
        if (!t) break;
        // Fica perto de quem morreu, quieto, e cutuca de vez em quando.
        if (t.gap > 8) this.go(t.x + sign(me.x - t.x) * 10, t.y, 0.2);
        else { intent.to = null; pose.crouch = 0.55 + max(0, sin(now * 0.9)) * 0.35; pose.fear = 0.25; }
        break;
      }
      case 'follow': {
        if (!t) break;
        // Atrás de quem está morrendo, como quem não quer nada: longe, e de olho.
        const trails = t.like < 0.3 && !this.chosen(t);
        const near = (trails ? 92 : 28) + ((being.id * 37) % 40);
        if (t.gap > near) this.go(t.x - sign(t.life.vx || t.life.facing) * near, t.y, clamp((t.gap - 60) / 160, 0.1, 1));
        else { intent.to = null; this.rest(scene, dt); }
        break;
      }
      case 'play': {
        if (!t) break;
        // Pega-pega, luta de mentira ou corrida em volta, sem ninguém ganhar; de tempos em tempos muda.
        this.playful += dt;
        const k = (this.playful * 0.45 + being.id * 0.3) % 1;
        const game = Math.floor(this.playful / 7 + being.id) % 3;
        const away = sign(me.x - t.x) || 1;
        if (game === 0 && k < 0.6) this.go(k < 0.3 ? t.x : me.x + away * 80, t.y, 0.8);
        else if (game === 1 && t.gap > 10) this.go(t.x + away * (me.half + t.life.half + 4), t.y, 0.5);
        else if (game === 1) { intent.to = null; pose.rear = k < 0.4 ? 0.8 : 0; pose.open = k < 0.4 ? 0.4 : 0; pose.crouch = k > 0.6 ? 0.9 : 0; if (this.random() < dt) this.skips = true; }
        else if (game === 2 && k < 0.45) this.go(t.x + sign(sin(this.playful * 1.7 + being.id)) * (40 + (being.id % 5) * 9), t.y, 0.75);
        else { intent.to = null; pose.crouch = 0.8; pose.beat = 0.5 + sin(now * 12) * 0.5; pose.stretch = 0.6; if (this.random() < dt * 0.8) this.skips = true; }
        if (this.random() < dt * 0.25) this.says = 'happy';
        if (age > 14) this.playful = 0;
        break;
      }
      case 'groom': {
        if (!t) break;
        if (t.gap > 5) this.go(t.x, t.y, 0.1);
        else {
          intent.to = null;
          pose.scratch = 0.5 + sin(now * 8) * 0.5;
          this.pleased(t.life, dt * 0.01, now);
        }
        break;
      }
      case 'guard': {
        const g = this.guard!;
        if (hypot(g.x - me.x, g.y - me.foot) > 22) this.go(g.x, g.y, 0.35);
        else {
          intent.to = null;
          pose.crouch = 0.5 + sin(now * 5) * 0.3;
          // No canto dele, junta com o resto do que guarda.
          if (being.carry && age > 2 && !has(being.kind, 'spear')) this.sheds = true;
        }
        break;
      }
      case 'fetch': {
        const { thing } = intent;
        if (!thing || !scene.things.includes(thing)) { intent.since = -99; intent.thing = null; intent.act = 'idle'; break; }
        this.go(thing.x, thing.y, has(being.kind, 'thief') ? 0.7 : 0.3);
        intent.face = { x: thing.x, y: thing.y };
        break;
      }
      default: this.relax(scene, dt);
    }
  }

  /** Sente quem lhe toca, mesmo sem ver. */
  private touched(o: Life, now: number): Track {
    const t = this.know(o);
    t.sure = t.face = 1;
    t.here = now;
    [t.x, t.y] = [o.x, o.y];
    return t;
  }

  /** Arrasta alguém: a presa para o canto dele, a carcaça para longe dos outros, o filhote para longe do perigo. */
  private lug(scene: Scene, t: Track) {
    const { me, intent } = this;
    const { being } = me;
    const { pose } = intent;
    const now = scene.time;
    const o = t.life;
    intent.hold = true;
    if (me.grip !== o) {
      if (now - intent.since > 9) { this.hauled = now + 30; intent.since = -99; }
      if (t.gap > GRIP.reach * 0.6) this.go(t.x + sign(me.x - t.x) * (me.half + o.half) * 0.7, t.y, o.dead ? 0.4 : 0.9);
      else { intent.to = null; pose.crouch = 0.7; pose.open = 0.5; }
      return;
    }
    const own = !o.dead && t.like > 0.4;
    if (!this.spot) this.spot = { haunt: this.lair(scene, t, own), until: now + 26 };
    const { haunt, until } = this.spot;
    pose.open = 0.35;
    if (hypot(haunt.x - me.x, haunt.y - me.foot) > 26 + me.half * 0.5 && now < until) {
      this.go(haunt.x, haunt.y, o.dead ? 0.45 : own ? 1 : 0.7);
      if (haunt.to) intent.exit = haunt;
    } else {
      intent.to = null;
      // Chegou: larga o que trouxe. A presa viva, só quando acabar.
      if (o.dead || own) { intent.hold = false; this.hauled = now + 40; intent.since = -99; }
    }
    if (o.dead || own) return;
    intent.strike = true;
    pose.shake = sin(now * 3.1 + being.id) > 0.5 ? 1 : 0;
  }
  /** Para onde levar o que tem na boca. */
  private lair(scene: Scene, t: Track, own: boolean): Haunt {
    const { me } = this;
    const { being } = me;
    const spot = (x: number, y: number): Haunt => ({ x, y, kind: 'floor', wide: 30, roofed: true, wet: false, lush: 0 });
    const house = own ? null : this.house(me);
    if (house) return spot(house.x, house.y);
    // A casa é na sala ao lado? Vai por ela.
    if (!own && being.home !== being.room && this.random() < 0.7) {
      const door = scene.haunts.find((h) => h.to === being.home);
      if (door && hypot(door.x - me.x, door.y - me.y) < 520) return door;
    }
    const h = own ? this.away(scene) : this.find(scene, (q) => {
      if (q.to) return -300;
      let good = (scene.roofed(q.x, q.y) ? 40 : 0) + (1 - scene.light(q.x, q.y)) * 40 - hypot(q.x - me.x, q.y - me.y) * 0.4;
      for (const p of this.tracks.values()) if (p !== t && !p.life.dead && p.like < 0.4) good += min(260, hypot(q.x - p.x, q.y - p.y)) * 0.5;
      return good;
    });
    return h ?? spot(me.x, me.foot);
  }

  /** À mesa: espera de longe se houver alguém pior em cima da comida; senão, come. */
  private dine(t: Track, now: number) {
    const { me, intent } = this;
    const { pose } = intent;
    let boss: Track | null = null;
    for (const p of this.tracks.values()) if (p.threat > 0.12 && p.like < 0.45 && p.sure > 0.3 && hypot(p.x - t.x, p.y - t.y) < 74 && (!boss || p.threat > boss.threat)) boss = p;
    // No bando, quem manda come primeiro, se a fome dos outros deixar.
    if (!boss && this.drive < 0.7) for (const p of this.tracks.values()) if (!p.life.dead && p !== t && p.face > 0.35 && p.life.badge.clan === me.being.pack && me.being.pack && bondOf(me.being, p.life.badge.id).over < -0.2 && hypot(p.x - t.x, p.y - t.y) < 30 + p.life.half + t.life.half) {
      const side = sign(me.x - t.x) || 1;
      intent.face = { x: t.x, y: t.y };
      if (t.gap < 26) this.go(t.x + side * (44 + me.half + t.life.half), t.y, 0.2);
      else { intent.to = null; pose.crouch = 0.4; if (sin(now * 0.5 + me.being.id) > 0.2) pose.lie = 0.7; }
      return;
    }
    // Quanto mais fome, mais perto ele arrisca esperar.
    const keep = 128 - min(1, this.drive) * 54;
    if (boss && boss.threat > 0.16 + this.drive * 0.22) {
      const side = sign(me.x - t.x) || 1;
      const d = abs(me.x - t.x);
      intent.face = { x: boss.x, y: boss.y };
      if (d < keep - 14 || d > keep + 30) this.go(t.x + side * keep, t.y, 0.3);
      else { intent.to = null; pose.crouch = 0.6; if (sin(now * 0.35 + me.being.id) > 0.5) pose.lie = 0.8; }
      return;
    }
    if (t.gap > 4) { this.go(t.x, t.y, 0.25 + min(1, this.drive) * 0.45); return; }
    intent.to = null;
    pose.crouch = 0.85;
    pose.open = 0.25 + max(0, sin(now * 11)) * 0.5;
    // Entre um bocado e outro, levanta a cabeça e confere em volta.
    if (sin(now * 0.8 + me.being.id * 2) > 0.8) { pose.crouch = 0.1; pose.open = 0; intent.face = { x: me.x + (sin(now * 1.9) > 0 ? 80 : -80), y: me.y - 12 }; }
  }

  /** A fruta que mais lhe convém, das que vê ou fareja de onde está: perto, cheia e sem perigo em volta. */
  private forage(scene: Scene) {
    const { me, s } = this;
    if (this.treat && (this.treat.fruit ? this.treat.fruit.ripe < 1 : !scene.things.includes(this.treat.thing!))) this.treat = null;
    if (scene.time < this.looked) return this.treat;
    this.looked = scene.time + 1.4 + this.random() * 1.6;
    const far = max(s.sight, 260);
    let best: typeof this.treat = null;
    let top = 0.04;
    const rate = (fruit: Fruit | null, thing: Thing | null, item: Food, x: number, y: number) => {
      const d = hypot(x - me.x, y - me.y);
      const want = craves(me.being.kind, item);
      if (!want || d > far || (fruit ?? thing) === this.vain) return;
      let k = ((0.5 + min(1, caloriesOf(item) / 60)) / (1 + d / 200)) * (1 + taste(me.being, keyOf(item))) * (0.85 + this.random() * 0.3) * (this.treat && (this.treat.fruit ?? this.treat.thing) === (fruit ?? thing) ? 1.3 : 1);
      for (const o of this.tracks.values()) if (o.threat > 0.15) k -= max(0, 1 - hypot(x - o.x, y - o.y) / 170) * o.threat * 1.4;
      if (k > top) [best, top] = [{ fruit, thing, item, want, x, y }, k];
    };
    if (s.diet.fruit) for (const f of scene.picks(s.legs)) if (f.ripe >= 1) rate(f, null, { type: 'fruit', of: f.kind }, f.x, f.y);
    for (const t of scene.things) if (isFood(t.item) && t.still && !t.kept && this.reachable(scene, t)) rate(null, t, t.item, t.x, t.y);
    return (this.treat = best);
  }
  private reachable(scene: Scene, t: Thing) {
    return !(this.s.legs.swim === 'no' && scene.land?.water(t.x, t.y - 4));
  }
  /** Já tem a comida: agora é comê-la, ou levá-la a quem a espera. */
  treated(_item?: Item) {
    this.treat = null;
    this.looked = 0;
    this.intent.since = -99;
  }
  /** Comeu: pega gosto. */
  ate(item: Food) {
    relish(this.me.being, keyOf(item), 0.05);
  }
  /** Comeria agora o que tem na mão? Ferido, come mesmo sem muita fome. O que é para outro, só se a própria fome apertar. */
  peckish(item: Food): boolean {
    const { being } = this.me;
    if (this.stuffed || full(being) || !craves(being.kind, item)) return false;
    if (this.ward && this.drive < 0.7 && craves(this.ward.life.badge.kind, item)) return false;
    return this.drive >= 0.25 || being.life < fullLife(being) * 0.85;
  }

  /**
   * Quem precisa de comida, entre os que vê: o que está curvado, mancando ou é filhote. Conta o quanto gosta dele, se é dos
   * seus, e o jeito de cada um: o manso e leal ajuda até quem não conhece. Quem está só pele e osso comove mais do que quem só manca.
   */
  private needy(): [Track, number] | null {
    const { being } = this.me;
    const { temper } = being;
    const kindly = temper.tolerant > 0.6 && temper.fierce < 0.35 ? 0.3 : 0;
    let best: [Track, number] | null = null;
    for (const t of this.tracks.values()) {
      const o = t.life;
      if (o.dead || o.held || o.striking || t.sure < 0.4 || t.gap > 460 || t.threat > 0.35 || t.heat > 0.2 || t.prey > 0.25) continue;
      const own = o.badge.kind === being.kind;
      // De barriga cheia, uns poucos dividem com bicho de outra espécie, sem pedir nada; com filhote, mais ainda.
      const alms = !own && kindly && this.drive < 0.3 && t.like > -0.1 && whim(being, 97, this.clock, 0.02) > (o.young ? 0.35 : 0.6) ? 0.3 : 0;
      const care = max(0, t.like) + (own ? 0.15 : 0) + (being.pack && o.badge.clan === being.pack ? 0.2 : 0) + kindly * (0.4 + temper.loyal * 0.6) + alms;
      const need = max(t.frail > 0.28 ? 0.25 + t.frail * 0.9 : 0, t.lean > 0.35 ? 0.2 + t.lean * 0.8 : 0, o.young && (t.like > 0.4 || alms) ? 0.45 : 0, alms ? 0.42 : 0);
      const k = min(1, need) * min(1, care) * (0.45 + temper.loyal * 0.6);
      if (care > 0.42 && k > 0.12 && k > (best?.[1] ?? 0)) best = [t, k];
    }
    return best;
  }
  /** Longe dos olhos, ainda se lembra por um tempo de quem deixou mal, e de onde ele estava. */
  private worry: { about: [Track, number]; until: number } | null = null;
  private recalled(now: number): [Track, number] | null {
    const { worry } = this;
    if (!worry) return null;
    const [t] = worry.about;
    if (now < worry.until && t.sure < 0.4 && this.tracks.get(t.life.badge.id) === t && !t.life.dead && t.threat < 0.35) return worry.about;
    return (this.worry = null);
  }
  /** Comida para outro: busca o que ele come, no pé, no chão ou de um cadáver, e leva até ele. */
  private provide(scene: Scene, dt: number, put: (act: Act, score: number, who?: Track | null, thing?: Thing | null, fruit?: Fruit | null) => void) {
    const { me, s } = this;
    const { being } = me;
    this.ward = null;
    if (has(being.kind, 'rooted') || being.grown < 0.5 || me.grip || me.captor) return;
    const { carry } = being;
    const found = this.worst < 0.35 && this.drive < 0.7 && scene.time > this.gave ? this.needy() ?? this.recalled(scene.time) : null;
    if (found && found !== this.worry?.about) this.worry = { about: found, until: scene.time + 75 };
    if (!found) {
      // Uma comida que não é para ele, e para ninguém: larga.
      if (isFood(carry) && !craves(being.kind, carry) && this.random() < dt / 12) this.sheds = true;
      return;
    }
    const [t, k] = found;
    const { kind } = t.life.badge;
    const calm = (1 - this.worst) * (1 - min(0.8, this.drive * 0.8)) * (being.sated ? 0.2 : 1);
    if (isFood(carry)) {
      if (!craves(kind, carry)) return;
      this.ward = t;
      put('give', (0.35 + k * 0.6) * calm, t);
      return;
    }
    const near = (x: number, y: number) => max(0, 1.05 - hypot(x - me.x, y - me.y) / 620);
    const will = (0.22 + k * 0.6) * calm;
    let [top, act] = [0.02, null as (() => void) | null];
    const rate = (score: number, go: () => void) => { if (score > top) [top, act] = [score, go]; };
    for (const q of this.tracks.values()) {
      const o = q.life;
      // Junto do corpo, o outro come sozinho.
      if (!o.dead || q.sure < 0.12 || o.remains < 0.04 || !palatable(kind, o.badge.kind) || hypot(q.x - t.x, q.y - t.y) < 80 || !craves(kind, { type: 'meat', from: o.badge.kind, food: 1 })) continue;
      rate(will * near(q.x, q.y), () => put('tear', top, q));
    }
    for (const q of scene.things) if (isFood(q.item) && q.still && !q.kept && q !== this.vain && craves(kind, q.item) && hypot(q.x - t.x, q.y - t.y) > 60 && this.reachable(scene, q)) rate(will * near(q.x, q.y), () => put('pick', top, null, q));
    if (SPECIES[kind].diet.fruit) for (const f of scene.picks(s.legs)) if (f.ripe >= 1 && f !== this.vain) rate(will * near(f.x, f.y) * 0.95, () => put('pick', top, null, null, f));
    act?.();
    if (act) this.ward = t;
    // Não sabe de comida nenhuma: entre um cuidado e outro, sai a procurar.
    else put('roam', (0.2 + k * 0.7) * calm * whim(being, 91, scene.time, 0.06));
  }
  /** O que leva serve de agrado para ele? Comida, a quem come disso; coisa bonita, a quem é da sua espécie. */
  /**
   * Quanto lhe importa o que `foe` está fazendo a alguém querido: pesa a afeição, a lealdade, a coragem e a conta das forças,
   * que já inclui quem está do lado dele. Um da mesma espécie conta mais, mesmo sem ser amigo.
   */
  private cause(foe: Track): number {
    const { being } = this.me;
    const { temper } = being;
    if (!foe.after || foe.after === being.id || foe.firm < 0.15 || being.grown < 0.7) return 0;
    for (const t of this.tracks.values()) {
      if (t.life.badge.id !== foe.after) continue;
      // O rei não deixa os seus se matarem: entra no meio, sem pensar, contra quem ele menos estima.
      if (being.rank === 'king' && t !== foe && !t.life.dead && foe.life.badge.kind === being.kind && t.life.badge.kind === being.kind && foe.life.tense > 0.3) return foe.like > t.like + 0.1 ? 0 : 2.2;
      const care = t.like + (t.life.badge.kind === being.kind && foe.life.badge.kind !== being.kind ? 0.25 : 0);
      if (t === foe || t.life.dead || t.sure < 0.3 || care < 0.35 || foe.like > t.like - 0.2) return 0;
      return 2 * temper.loyal * min(1, care) * (0.3 + temper.brave * 0.95) * (0.2 + foe.odds * 1.35);
    }
    return 0;
  }
  private gift(t: Track): boolean {
    const { being } = this.me;
    const { carry } = being;
    const { badge, young, courting } = t.life;
    if (!carry) return false;
    // A um amigo de outra espécie, leva de vez em quando o que achou de bonito, ou uma fruta que lhe sobra.
    if (badge.kind !== being.kind) return bondOf(being, badge.id).like > 0.5 && (carry.type === 'trinket' || (isFood(carry) && craves(badge.kind, carry) > 0 && this.drive < 0.3)) && whim(being, 41, this.gave + badge.id, 1) > 0.3;
    const mine = young && bondOf(being, badge.id).like > 0.5;
    const pair = badge.id === being.mate || courting;
    if (isFood(carry)) return craves(badge.kind, carry) > 0 && (mine || pair || (this.drive < 0.3 && t.frail > 0.3));
    return pair && shiny(carry);
  }
  /** Quanto o rei já esperou pelos que ficaram para trás nesta ida. */
  private waited = 0;
  /** Os da sua espécie de quem ele gosta, e que estão por perto: o bando do rei, seja quem for. */
  private company(): Track[] {
    const { kind } = this.me.being;
    return [...this.tracks.values()].filter((t) => !t.life.dead && t.life.badge.kind === kind && t.sure > 0.3 && t.face > 0.35 && t.like > 0.3 && t.gap < 460);
  }
  /** Alguém com quem ele quer andar, mesmo não sendo do bando. */
  private chosen(t: Track): boolean {
    const { being } = this.me;
    // Quem tem a coroa guia: não anda atrás de ninguém, por mais que goste.
    if (this.me.crowned) return false;
    return t.like > 0.6 && this.s.tame > 0.4 && (bondOf(being, t.life.badge.id).like > 0.45 || t.bulk > massOf(being));
  }
  /** O outro aceitou, ou não. */
  given(taken: boolean, now: number) {
    this.gave = now + (taken ? 25 : 60);
    this.worry = null;
    const { who } = this.intent;
    if (taken && who) { feel(this.me.being, who.life.badge.id, { like: 0.08 }, now); this.says = 'happy'; }
    this.intent.since = -99;
  }
  /** Onde há fruta madura, cedo ou tarde aparece alguém para comer: quem caça sabe disso. */
  private baited(scene: Scene, q: { x: number; y: number }) {
    let k = 0;
    for (const f of scene.picks(this.s.legs)) if (f.ripe >= 1) k = max(k, 1 - hypot(f.x - q.x, f.y - q.y) / 190);
    return k;
  }

  /** Pasta: planta no chão ou no fundo d'água, pedra nas paredes, luz perto do que brilha. */
  private browse(scene: Scene, now: number) {
    const { me, s, intent } = this;
    const { diet } = s;
    if (!this.spot || now > this.spot.until || this.spot.haunt.lush < 0.12) {
      const h = this.find(scene, (q) => {
        if (q.to || q.lush < 0.25) return -400;
        const lit = scene.light(q.x, q.y - 6);
        const swims = q.kind === 'water' || q.kind === 'deep';
        const plant = (diet.plant ?? 0) * (swims ? 0.8 : q.kind === 'roof' || q.kind === 'lamp' ? 0.2 : scene.roofed(q.x, q.y) ? 0.4 : 1);
        const ore = (diet.ore ?? 0) * (scene.roofed(q.x, q.y) ? 1 : 0.4);
        const glow = (diet.light ?? 0) * (q.kind === 'lamp' ? 1.5 : lit);
        let good = max(plant, ore, glow) * 130 * q.lush - hypot(q.x - me.x, q.y - me.y) * 0.4;
        for (const o of this.tracks.values()) if (o.threat > 0.15) good -= max(0, 240 - hypot(q.x - o.x, q.y - o.y)) * 0.7;
        return good;
      });
      if (!h) { intent.to = null; return; }
      this.spot = { haunt: h, until: now + 16 + this.random() * 20 };
    }
    const { haunt } = this.spot;
    if (hypot(haunt.x - me.x, haunt.y - me.foot) > 22 + me.half * 0.5) { this.go(haunt.x, haunt.y, 0.14 + min(1, this.drive) * 0.2); return; }
    intent.to = null;
    intent.field = haunt;
    const { pose } = intent;
    pose.crouch = 0.75;
    pose.open = max(0, sin(now * 6 + me.being.id)) * 0.35;
    if (sin(now * 0.6 + me.being.id * 3) > 0.7) { pose.crouch = 0; pose.open = 0; intent.face = { x: me.x + (sin(now * 1.3) > 0 ? 90 : -90), y: me.y - 10 }; }
  }

  /** Parado, o corpo inventa o que fazer com o que tem em volta. */
  protected rest(scene: Scene, _dt: number) {
    const { me, intent, fidget, s } = this;
    const { pose } = intent;
    intent.to = null;
    const now = scene.time;
    if (now > fidget.until && now > fidget.next) {
      const { land } = scene;
      const wall = land !== null && (land.solid(me.x + me.facing * (me.half + 6), me.y) || land.solid(me.x - me.facing * (me.half + 6), me.y));
      const high = land !== null && !land.solid(me.x + me.facing * 30, me.foot + 20) && me.mode === 'ground';
      const bag: Fidget[] = ['sniff', 'look', 'none', 'stretch', 'gaze', 'gaze', 'preen', 'scratch'];
      if (wall) bag.push('scratch', 'scratch', 'scratch');
      if (high) bag.push('rear', 'rear');
      if (this.awake < 0.6 || lack(me.being) > 0) bag.push('lie', 'lie');
      if ((pelting(scene.sky) > 0.3 && s.rain < 0.4 && !scene.roofed(me.x, me.y)) || this.chill < -0.12) bag.push('shake', 'shake');
      const kind = bag[Math.floor(this.random() * bag.length)]!;
      fidget.kind = kind;
      fidget.until = now + (kind === 'lie' || kind === 'gaze' ? 4 + this.random() * 7 : kind === 'shake' ? 0.6 : 0.9 + this.random() * 1.8);
      fidget.next = fidget.until + 0.6 + this.random() * 4;
    }
    if (now > fidget.until) return;
    const k = 0.5 + sin(now * 7) * 0.5;
    if (fidget.kind === 'stretch') pose.stretch = 1;
    else if (fidget.kind === 'scratch') pose.scratch = k;
    else if (fidget.kind === 'preen') pose.preen = 1;
    else if (fidget.kind === 'gaze') {
      // Sentado, acompanha o que se mexe por perto; sem ninguém, o horizonte.
      pose.lie = 0.45;
      let other: Track | null = null;
      for (const t of this.tracks.values()) if (!t.life.dead && t.sure > 0.35 && t.moving && (!other || t.gap < other.gap)) other = t;
      intent.face = other ? { x: other.x, y: other.y } : { x: me.x + me.facing * 100, y: me.y - 16 + sin(now * 0.5 + me.being.id) * 40 };
    } else if (fidget.kind === 'lie') pose.lie = 0.7;
    else if (fidget.kind === 'rear') pose.rear = 0.8;
    else if (fidget.kind === 'sniff') pose.crouch = 0.5 + k * 0.3;
    else if (fidget.kind === 'shake') pose.shake = 1;
    else if (fidget.kind === 'look') intent.face = { x: me.x + (sin(now * 1.4 + me.being.id) > 0 ? 60 : -60), y: me.y - 10 + sin(now * 0.9) * 40 };
  }

  /** Atrás de alguém: de mansinho enquanto não é visto, depois por tudo, mudando de jeito conforme o que o outro faz. */
  private chase(scene: Scene, t: Track, dt: number) {
    const { me, s, intent } = this;
    const { being } = me;
    const { temper } = being;
    const now = scene.time;
    const o = t.life;
    const { pose } = intent;
    const rooted = has(being.kind, 'rooted');
    if (intent.act === 'stalk') {
      pose.crouch = 1;
      const looks = o.facing * (me.x - o.x) > 0 && scene.clear(o.x, o.y, me.x, me.y) && t.gap < 200;
      // Sendo olhado, congela; quem se camufla some aqui.
      if (looks && t.gap > 40 && now - intent.since < 7) intent.to = null;
      else this.go(t.x, t.y, 0.16 + temper.fierce * 0.1);
      intent.strike = t.gap < 40;
      return;
    }
    intent.strike = true;
    pose.open = 0.35;
    t.bored = min(0.95, t.bored + dt * (t.gap > 60 ? 0.05 : 0.012) * (1.4 - temper.fierce));
    if (rooted) { intent.to = null; return; }
    // A briga era para ele sair: saiu, basta. Entre iguais, quem apanha mais desiste antes do fim, e o outro respeita.
    const equal = o.badge.kind === being.kind;
    if (intent.act === 'fight' && t.yields && (equal || t.gap > 64) && now - intent.since > 1.5) { this.win(t, now); return; }
    if (intent.act === 'fight' && equal && this.cornered < 1) {
      const worn = 1 - being.life / fullLife(being);
      if (worn > 0.2 + temper.brave * 0.3 && worn > t.frail * 0.8) { this.concede(t, scene); this.cowed = null; intent.since = -99; return; }
    }
    const { tactic } = this;
    const side = sign(me.x - t.x) || 1;
    if (now > tactic.until) {
      let crowded = false;
      if (being.pack) for (const p of this.tracks.values()) if (!p.life.dead && p.life.badge.clan === being.pack && p.after === o.badge.id && sign(p.x - t.x) === side && abs(p.x - t.x) < abs(me.x - t.x) + 10) crowded = true;
      const shooter = s.attacks.some((a) => a.by === 'shot' && a.hurt > 1);
      const r = this.random();
      // Cada jeito tem a sua hora, e volta mais quando já deu certo. Com os outros de um lado, fecha a saída do outro.
      const bag: [Tactic, number][] = [['close', 1], ['wait', 0.14], ['flank', crowded ? 1.5 : 0.12]];
      if (t.aimed || (shooter && t.gap < 60)) bag.push(['back', 0.6 + (1 - temper.brave) * 0.8]);
      if (s.legs.fly || s.legs.walls) bag.push(['high', 0.55]);
      if (crowded && this.exitOf(scene, t)) bag.push(['block', 1]);
      let sum = 0;
      for (const b of bag) sum += b[1] *= 1 + skill(being, b[0]) * 1.2;
      let pick = r * sum;
      let kind: Tactic = 'close';
      for (const [k, w] of bag) if ((pick -= w) <= 0) { kind = k; break; }
      this.tactic = { kind, until: now + 0.6 + this.random() * 1.3, side: crowded ? -side : this.random() < 0.5 ? 1 : -1 };
    }
    const lead = clamp(t.gap / 200, 0, 0.5);
    const [ox, oy] = [t.x + o.vx * lead, t.y];
    switch (this.tactic.kind) {
      case 'back': this.go(me.x + side * 60, me.y - (s.legs.fly ? 30 : 0), 0.6); break;
      case 'flank': this.go(ox + this.tactic.side * 46, oy, 1); break;
      case 'high': this.go(ox + this.tactic.side * 34, oy - 58, 0.9); break;
      case 'wait': intent.to = null; pose.raise = 0.7; break;
      case 'block': {
        const h = this.exitOf(scene, t);
        if (h && hypot(h.x - me.x, h.y - me.foot) > 24) this.go(h.x, h.y, 1);
        else { intent.to = null; pose.crouch = 0.7; }
        break;
      }
      default: this.go(ox, oy, 1);
    }
  }
}
