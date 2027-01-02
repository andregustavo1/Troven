import { hypot } from '../fast';
import { plan } from '../world/atlas';
import { chance } from '../world/random';
import { DAY } from '../world/sky';
import { leavesOf } from '../world/spots';
import { STILL, type Intent, type Mood } from './acts';
import { bondOf, claimOf, feel, fullLife, massOf, regard, whim } from './being';
import { adult, grow, ripe, ripen } from './brood';
import { spring } from './climate';
import { MARKED } from './ground';
import type { Call, Haunt, Life, Mark, Scene, Self } from './life';
import { judge, note, recall, rivals, route, turfOf, worthOf } from './memory';
import { Senses, clamp, type Track } from './senses';
import { SPECIES, has, hunts, rangeOf, snug, vassal } from './species';

/** Por que dois se medem: pela terra, pelo posto no bando, por um par ou pela comida. */
export type Dispute = 'land' | 'rank' | 'mate' | 'food';
interface Feud { id: number; about: Dispute; since: number; nerve: number; met: number }

const { abs, max, min, sign, sin } = Math;
/** Quem tem lugar certo no mundo: não se muda, e volta para casa quando pode. */
export const bound = (b: { role: string }) => b.role === 'villager' || b.role === 'guard' || b.role === 'king';

/**
 * A vida entre os outros: a casa, a terra e as marcas dela, o bando e quem manda nele, as disputas, os filhos, e para onde
 * ir quando aqui não dá mais. Tudo sai do que ele mesmo viu e lembra; ninguém sabe de quem é uma terra sem farejar.
 */
export abstract class Society extends Senses {
  intent: Intent = { act: 'idle', who: null, thing: null, fruit: null, to: null, haste: 0, strike: false, hold: false, face: null, pose: { ...STILL }, exit: null, field: null, since: 0 };
  /** O que ele quer dizer agora; o corpo fala e apaga. */
  says: Mood | null = null;
  /** Quanto está acordado agora, de 0 a 1. */
  awake = 1;
  /** Fome: 0 de barriga cheia, 1 com pouca reserva, e daí para cima definhando. */
  drive = 0;
  /** O ninho em que já pode pôr: o corpo põe e apaga. */
  lays = false;
  /** Larga no chão o que leva; o corpo larga e apaga. */
  sheds = false;
  protected clock = 0;
  /** O maior perigo à vista. */
  protected worst = 0;
  /** Há alguém por perto que o preocupa. */
  get uneasy() { return this.worst > 0.3; }

  constructor(me: Self, protected readonly random: () => number) {
    super(me);
  }

  // ------------------------------------------------------------------ a terra

  /** A sala é dele ou do bando dele? Quanto cheira a terra alheia, e de quem. */
  protected mineHere = false;
  protected trespass = 0;
  protected foreign: Mark | null = null;
  protected lord = 0;
  protected came = 0;
  private here = '';
  /** Quanto não se sente bem aqui. */
  private ill = 0;
  /** O cheiro de outros caçadores aqui, e quando volta a farejar. */
  private rank = 0;
  private sniff = 0;

  /** Chegou, ou continua aqui: fareja as marcas e sente se o lugar lhe serve. */
  protected visit(scene: Scene, dt: number) {
    const { me } = this;
    const { being } = me;
    const now = scene.time;
    if (this.here !== being.room) {
      this.here = being.room;
      this.came = now;
      this.trespass = this.trapped = this.ill = this.lord = 0;
      note(being, being.room, now, {});
      this.onward(scene);
    }
    const claim = claimOf(being);
    this.mineHere = scene.owner === claim;
    let fresh = 0;
    this.foreign = null;
    for (const m of scene.marks) {
      if (m.clan === claim || abs(m.x - me.x) > 90 || abs(m.y - me.foot) > 70) continue;
      if (!rivals(being.kind, m.kind) && SPECIES[m.kind].mass < massOf(being) * 1.5) continue;
      const k = 1 - (now - m.at) / (MARKED * DAY);
      if (k > fresh) [fresh, this.foreign] = [k, m];
    }
    if (this.foreign) {
      this.lord = this.foreign.clan;
      if (!this.mineHere) being.places[being.room]!.owner = this.lord;
    }
    this.trespass = fresh > this.trespass ? fresh : max(0, this.trespass - dt / 120);
    const range = rangeOf(being.kind);
    if (now >= this.sniff) [this.sniff, this.rank] = [now + 4, hunts(being.kind) && !bound(being) && !range ? scene.musk(being, being.room) : 0];
    // Em terra alheia, ou onde já se deu mal, vai ficando com vontade de ir embora; a fome segura.
    const bad = recall(being, being.room)!.bad;
    // Quem procura par não foge do cheiro dos iguais: é onde os vai encontrar.
    const scented = this.foreign?.kind === being.kind && ripe(being) ? 0.2 : 1;
    const fret = (this.mineHere ? 0 : this.trespass * scented * (1.15 - being.temper.brave)) + (bad > 0.35 ? bad * (1.25 - being.temper.brave) : 0)
      // Caçador demais num lugar só não tem caça que chegue: quem não é dali vai procurar outro canto, e o dono custa mais a ceder.
      + (this.rank ? max(0, this.rank - (this.mineHere ? 1.6 : 0.7)) * 0.4 : 0);
    this.ill = max(0, this.ill + (fret - 0.28) * dt * (1 - min(0.8, this.drive * 0.7)));
    if (this.ill > 24 && !being.errand && !being.brood && !being.nest) {
      this.ill = 0;
      const wasHome = being.home === being.room;
      if (this.depart(scene) && wasHome && !bound(being)) this.moveTo(being.aim || being.errand!.to);
    }
  }

  /** O que fica deste lugar na memória: sossego, susto e comida. */
  protected jot(scene: Scene, dt: number, food: number) {
    const { being } = this.me;
    const { act, to } = this.intent;
    const eating = !to && (act === 'eat' || act === 'tear' || act === 'graze' || act === 'pick');
    note(being, being.room, scene.time, {
      good: this.worst < 0.15 ? dt / (DAY * 0.4) : 0,
      bad: (this.worst > 0.4 ? (this.worst * dt) / 120 : 0) + (this.rank > 1.2 && !this.mineHere ? dt / 260 : 0),
      food: eating ? dt / 24 : this.drive > 0.5 && food < 0.1 ? -dt / 130 : 0,
    });
    // Terra que não cheira a ninguém, e a de casa apertada, pobre ou longe: fica com ela.
    const turf = turfOf(being);
    if (turf > 0.2 && being.home !== being.room && !being.errand && !bound(being) && being.role !== 'explorer' && this.trespass < 0.05 && this.worst < 0.2 && scene.time - this.came > 60) {
      const old = worthOf(being, being.home, min(1, this.drive));
      if (this.random() < (dt / 160) * (0.3 + turf + being.crowd * 0.6 + max(0, worthOf(being, being.room, min(1, this.drive)) - old))) this.settleHere();
    }
  }

  // ------------------------------------------------------------------ disputas

  protected feud: Feud | null = null;
  /** Cedeu a alguém: baixa a cabeça para ele até esta hora. */
  protected cowed: { id: number; until: number } | null = null;

  /** Tem o que tirar a limpo com ele? O motivo, e quanto quer. */
  protected quarrel(t: Track, scene: Scene): [Dispute, number] | null {
    const { being } = this.me;
    const { temper } = being;
    const o = t.life;
    const { badge } = o;
    if (o.young || o.dead || being.grown < 0.92 || t.sure < 0.5 || t.gap > 230 || scene.time < t.settled || (!this.s.attacks.length && !has(being.kind, 'spear'))) return null;
    const mass = massOf(being);
    const near = clamp(1.25 - t.gap / 230, 0.1, 1);
    const nerve = (0.3 + t.odds) * (1 - (1 - being.life / fullLife(being)) * 0.8) * (1 - min(0.5, this.drive * 0.2));
    const { over } = bondOf(being, badge.id);
    const kin = being.pack !== 0 && being.pack === badge.clan;
    let best: [Dispute, number] | null = null;
    const put = (about: Dispute, k: number) => { if (k > (best?.[1] ?? 0.05)) best = [about, k]; };
    // Quem se entende falando deixa passar quem vem sem arma na mão.
    const polite = badge.kind === being.kind && has(being.kind, 'gossip') && o.weapon !== 'held' && o.weapon !== 'aimed' ? 0.25 : 1;
    const rival = !kin && t.like < 0.35 && t.bulk > mass * 0.4 && rivals(being.kind, badge.kind);
    // Na época do par, o igual que chega pode ser o par.
    const turf = turfOf(being) * (badge.kind === being.kind && (o.courting || ripe(being)) ? 0.12 : 1);
    // O dono não quer outro igual na sua terra; e quem precisa de uma desafia o dono da que lhe serve.
    if (rival && this.mineHere) put('land', turf * (t.yields || o.low ? 0.1 : 0.95) * near * nerve * polite * (being.nest || being.brood ? 1.5 : 1) * (1 - max(0, over) * 0.3));
    else if (rival && this.lord && (badge.clan === this.lord || -badge.id === this.lord) && being.home !== being.room && scene.time - this.came > 14 && temper.brave > 0.45 && over > -0.2) put('land', turf * temper.brave * 0.7 * near * nerve * polite);
    // No bando, dois do mesmo porte que ainda não sabem quem passa na frente; e quem manda, se fraqueja à vista, é desafiado.
    if (kin && badge.id !== being.parent && !being.role && (abs(over) < 0.2 || (over < 0 && max(t.frail, t.sore) > 0.45 && temper.brave > 0.4)) && temper.fierce > 0.3 && t.bulk > mass * 0.72 && t.bulk < mass * 1.4 && this.worst < 0.2) put('rank', temper.fierce * 0.5 * near * nerve * whim(being, 71, scene.time, 0.03));
    const { act, who } = this.intent;
    // Outro pretendente em volta de quem ele corteja, ou outra boca na sua comida.
    if (act === 'court' && who && who !== t && badge.kind === being.kind && o.courting && hypot(t.x - who.x, t.y - who.y) < 90) put('mate', 0.75 * near * nerve);
    if (act === 'eat' && who && t.like < 0.3 && !kin && hypot(t.x - who.x, t.y - who.y) < 74 && t.bulk > mass * 0.25) put('food', (0.15 + min(1, this.drive) * 0.5 + temper.greedy * 0.35) * nerve);
    return best;
  }

  /**
   * Os dois se medem: chegam a uma distância de respeito, se erguem e esperam. Quem se sente mais fraco cede, e ninguém se
   * machuca; se nenhum cede, vai a briga.
   */
  protected measure(t: Track, scene: Scene, dt: number) {
    const { me, intent } = this;
    const { being } = me;
    const { pose } = intent;
    const now = scene.time;
    const f = this.feud ?? (this.feud = { id: t.life.badge.id, about: 'land', since: now, nerve: 0, met: 0 });
    const keep = 30 + me.half * 0.7;
    const side = sign(me.x - t.x) || 1;
    if (t.gap > keep + 16) { intent.to = { x: t.x + side * (keep + me.half + t.life.half), y: t.y }; intent.haste = 0.35; } else intent.to = null;
    const beat = sin(now * 2.6 + being.id);
    pose.raise = 1;
    pose.rear = max(0, beat) * 0.7;
    pose.open = 0.3 + max(0, -beat) * 0.4;
    pose.beat = 0.5 + sin(now * 9) * 0.5;
    if (t.yields && now - f.since > 1) { this.win(t, now); return; }
    const meets = t.eyes > 0.35 && (t.life.tense > 0.2 || now - t.dared < 1.5);
    if (meets) f.met += dt;
    if (!meets && now - f.since < 2.4) return;
    const { over } = bondOf(being, t.life.badge.id);
    const pull = (t.odds - 0.5) * 1.5 + (being.temper.brave - 0.5) * 0.4 + over * 0.3 + (f.about === 'land' && this.mineHere ? 0.14 : 0) + (f.about === 'food' ? (this.drive - 0.5) * 0.3 : 0) + (whim(being, 61, now, 0.25) - 0.5) * 0.5;
    // Não dura para sempre: quem está em dúvida acaba se decidindo.
    f.nerve += dt * (pull + (f.met > 8 ? sign(f.nerve || pull) * 0.3 : 0));
    if (f.nerve < -0.6) this.concede(t, scene);
    else if (f.nerve > 0.9) { t.heat = max(t.heat, 1); this.feud = null; t.settled = now + 25; }
  }
  /** O outro cedeu: basta. */
  protected win(t: Track, now: number) {
    const { being } = this.me;
    feel(being, t.life.badge.id, { over: 0.32 }, now);
    t.settled = now + 80;
    t.heat *= 0.2;
    t.unease = t.warned = 0;
    this.feud = null;
    note(being, being.room, now, { good: 0.06 });
    this.says = 'call';
  }
  /** Cede: baixa a cabeça, sai de perto e, se era pela terra, vai morar em outro lugar. */
  protected concede(t: Track, scene: Scene) {
    const { being } = this.me;
    const now = scene.time;
    const about = this.feud?.id === t.life.badge.id ? this.feud.about : null;
    this.feud = null;
    feel(being, t.life.badge.id, { over: -0.35, fear: 0.05 * (1.2 - being.temper.brave) }, now);
    t.settled = now + 60;
    t.heat *= 0.2;
    this.cowed = { id: t.life.badge.id, until: now + 3.5 + this.random() * 4 };
    if (about === 'rank' || about === 'food' || about === 'mate') return;
    note(being, being.room, now, { bad: 0.14 });
    if (bound(being) || being.pack !== 0 || being.brood || being.nest) return;
    const lost = being.home === being.room;
    if (this.depart(scene) && lost) this.moveTo(being.aim || being.errand!.to);
  }

  // ------------------------------------------------------------------ os seus

  /**
   * A vida entre os seus: quanto os encontra, os sustos que leva, o tempo de ter filhotes e o de crescer. Ele não sabe
   * quantos existem; só que tem visto poucos ou muitos.
   */
  protected kindred(scene: Scene, dt: number) {
    const { me, s } = this;
    const { being } = me;
    let seen = 0;
    let scare = 0;
    for (const t of this.tracks.values()) {
      if (t.life.dead || t.sure < 0.3) continue;
      if (t.life.badge.kind === being.kind) seen++;
      scare = max(scare, t.threat);
    }
    being.company += ((seen ? 1 : 0) - being.company) * min(1, dt / (seen ? 45 : DAY * 1.1));
    being.crowd += (seen / (s.group[1] + 1) - being.crowd) * min(1, dt / (DAY * 0.3));
    // Entre os seus, o susto passa mais depressa.
    being.dread = clamp(being.dread + (scare > 0.35 ? (scare * dt * 0.014) / (1 + seen * 0.7) : 0) - dt / (DAY * 0.45));
    if (this.cover < 0 || this.random() < dt * 0.05) this.cover = clamp(0.4 + (scene.roofed(me.x, me.y) ? 0.25 : 0) + (scene.haunts.some((h) => h.kind === 'hollow' || h.kind === 'deep') ? 0.25 : 0) + (this.mineHere ? 0.25 : 0));
    ripen(being, dt, 1 - being.dread, this.cover, spring(scene.sky));
    const young = !adult(being);
    grow(being, dt);
    if (young && adult(being)) this.leave(scene);
    this.gather(scene, dt);
  }
  private cover = -1;
  protected sang = 0;
  /** Segundos sem ver ninguém do bando. */
  private apart = 0;

  /** Junta-se aos seus, chama quem se perdeu, e sai quando o bando já não cabe em si. */
  private gather(scene: Scene, dt: number) {
    const { me } = this;
    const { being } = me;
    const { group } = this.s;
    if (group[1] < 2 || being.grown < 0.5 || being.role) return;
    const now = scene.time;
    if (!being.pack) {
      if (being.grown < 0.92) return;
      for (const t of this.tracks.values()) {
        const { badge } = t.life;
        if (badge.kind !== being.kind || t.life.dead || t.life.young || t.known < 20 || t.gap > 170 || t.like < -0.05 || t.unease > 0.3 || t.heat > 0.1) continue;
        // Um bando grande demais não o deixa ficar.
        if (badge.clan) { let n = 0; for (const p of this.tracks.values()) if (!p.life.dead && p.life.badge.clan === badge.clan) n++; if (n >= group[1]) continue; }
        if (this.random() > dt * 0.07 * (0.4 + being.temper.loyal)) continue;
        being.pack = badge.clan || scene.band();
        this.says = 'happy';
        return;
      }
      return;
    }
    const near = this.friends();
    this.apart = near ? 0 : this.apart + dt;
    if (this.apart > 9 && now > this.sang) {
      this.sang = now + 14 + this.random() * 16;
      this.says = 'call';
      scene.call({ from: me, kind: 'here', about: null, x: me.x, y: me.y, far: 340 });
    }
    // Sozinho há dias, já não é de bando nenhum.
    if (this.apart > DAY * 1.2) { being.pack = 0; this.apart = 0; }
    // Gente demais: um dos que não mandam vai embora, e quem gosta dele às vezes vai junto.
    if (near + 1 > group[1] * 1.2 && being.grown >= 0.92 && !being.nest && !being.brood && this.leader() && this.random() < dt / 260) { being.pack = 0; this.depart(scene); }
  }

  /** Quem o bando segue: aquele a quem ele já cedeu, ou o que parece mais forte. Nulo quando é ele mesmo. */
  protected leader(): Track | null {
    const { me } = this;
    const { being } = me;
    if (me.crowned) return null;
    let top: Track | null = null;
    let [best, id] = [me.bulk * (1 - me.stoop * 0.6), me.badge.id];
    for (const t of this.tracks.values()) {
      const { badge } = t.life;
      if (t.life.dead || t.life.young || badge.clan !== being.pack) continue;
      // Quem tem a coroa guia, e ninguém discute.
      if (t.life.crowned) return t;
      const k = t.bulk * (1 - t.frail * 0.6) * (1 - bondOf(being, badge.id).over * 0.9);
      if (k > best + 0.02 || (abs(k - best) <= 0.02 && badge.id < id)) [top, best, id] = [t, k, badge.id];
    }
    return top;
  }

  /** Cresceu: quem é de viver só vai achar o seu canto; quem é de bando fica, se ainda couber. */
  private leave(scene: Scene) {
    const { being } = this.me;
    const { group } = this.s;
    being.parent = 0;
    // Entre os pinguins, os mais curiosos saem pelo mundo; os outros ficam na vila em que nasceram.
    if (being.kind === 'penguin' && being.role !== 'exile') being.role = being.temper.curious + this.random() * 0.5 > 1.05 ? 'explorer' : 'villager';
    // Adulto, faz o seu espeto.
    if (being.kind === 'penguin') being.spear ??= { shaft: 'espeto', tip: 'espeto' };
    if (being.role === 'villager') return;
    if (group[1] > 1 && this.friends() < group[1]) return;
    being.pack = 0;
    this.depart(scene);
  }

  /** Pronto para ter filhotes e sem ninguém que sirva por aqui: vai procurar os seus em outro lugar. */
  protected wander(scene: Scene, dt: number, ready: boolean) {
    const { me } = this;
    const { being } = me;
    if (!ready || this.s.brood!.way === 'bud' || this.worst > 0.3) return;
    let mates = false;
    for (const t of this.tracks.values()) if (!t.life.dead && t.life.badge.kind === being.kind && !t.life.young && t.life.badge.id !== being.parent) mates = true;
    this.lonely = mates ? 0 : this.lonely + dt * (1.4 - being.company);
    // Canta por um par; quem estiver no mesmo ponto, por perto, vem.
    if (this.lonely > 14 && scene.time > this.sang) {
      this.sang = scene.time + 16 + this.random() * 18;
      this.says = 'ask';
      scene.call({ from: me, kind: 'court', about: null, x: me.x, y: me.y, far: 420 });
    }
    if (this.lonely < 40 || being.errand) return;
    this.lonely = 0;
    // Segue o cheiro de um par, se o ar trouxer algum; senão, procura a esmo.
    const from = scene.scent(being);
    const to = from && (scene.way(being, from) ?? null);
    if (to && (rangeOf(being.kind) !== 'lair' || plan(to).region === plan(being.home).region)) { [being.errand, being.aim] = [{ to, at: scene.time }, from]; return; }
    this.depart(scene);
  }
  private lonely = 0;

  // ------------------------------------------------------------------ ir e voltar

  /** Por qual sala vizinha se vai até lá: pelo que lembra, longe dos sustos; sem lembrar, pelo faro de casa. */
  protected wayTo(scene: Scene, to: string) {
    const { being } = this.me;
    const way = route(being, this.s.legs, being.room, to) ?? scene.way(being, to);
    return way && this.shunned(way, scene.time) ? null : way;
  }
  /** Saídas que ele tentou alcançar e não conseguiu: por um bom tempo, pensa em outras. */
  private shun = new Map<string, number>();
  private shunned(to: string, now: number) {
    return (this.shun.get(`${this.me.being.room}>${to}`) ?? 0) > now;
  }
  private trek = { key: '', left: 0 };
  /** A caminho de uma saída. Demorando muito mais do que a distância pede, vê que por ali não vai. */
  protected trudge(dt: number, far: number, now: number) {
    const { being } = this.me;
    if (!being.errand) return;
    const key = `${being.room}>${being.errand.to}`;
    if (this.trek.key !== key) this.trek = { key, left: 30 + (far * 6) / this.s.walk };
    if ((this.trek.left -= dt) < 0) this.giveUp(now);
  }
  /** Desiste desta saída e, parado para pensar um instante, escolhe outra. */
  protected giveUp(now: number) {
    const { being } = this.me;
    if (being.errand) this.shun.set(`${being.room}>${being.errand.to}`, now + 260 + this.random() * 200);
    this.trek.key = '';
    being.errand = null;
    being.aim = '';
    this.rethink = true;
  }
  protected rethink = false;
  /** Ainda não chegou aonde queria: segue para a próxima sala. */
  private onward(scene: Scene) {
    const { being } = this.me;
    if (!being.aim || being.errand) return;
    const to = being.aim === being.room ? null : this.wayTo(scene, being.aim);
    if (to) being.errand = { to, at: scene.time + 0.6 + this.random() * 3 };
    else being.aim = '';
  }

  /** Com sono e longe de casa, volta para ela; se não há como, a casa passa a ser aqui. */
  protected homing(scene: Scene, awake: number) {
    const { being } = this.me;
    this.led = being.errand !== null && this.led;
    if (being.home === being.room || being.errand || being.brood || being.nest || scene.time < this.checked) return;
    // Junto do rei, a casa espera.
    if (awake > 0.3 && this.drive < 0.6 && this.leader()?.life.crowned) return;
    if (awake > 0.4 && !being.sated && !(bound(being) && this.drive < 0.6)) return;
    this.checked = scene.time + 6 + this.random() * 8;
    const to = being.grown < 0.8 ? null : this.wayTo(scene, being.home);
    if (to && (bound(being) || this.random() < 0.8)) { being.errand = { to, at: scene.time }; being.aim = being.home; }
    else if (!to || this.random() < 0.2) this.settleHere();
  }
  protected checked = 0;
  /** Vai atrás de quem o guia. */
  protected led = false;
  protected settleHere() {
    this.moveTo(this.me.being.room);
  }
  private moveTo(room: string) {
    const { being } = this.me;
    // Não transfere por acidente a sede do reino nem a guarda da entrada.
    if (being.rank === 'king' || being.role === 'guard' && being.home === 'te1') return;
    // Um apex não muda de casa; só o que ronda o mundo, que não tem nenhuma.
    if (being.rank === 'apex' && rangeOf(being.kind) !== 'roamer') return;
    being.home = room;
    being.den = null;
  }

  /** Com fome e sem nada que sirva por aqui, vai procurar em outro lugar. */
  protected starve(scene: Scene, dt: number, food: number) {
    const { being } = this.me;
    this.barren = this.drive > 0.45 && food < 0.1 ? this.barren + dt * (0.5 + this.drive) : max(0, this.barren - dt * 3);
    if (this.barren < 26 || being.errand) return;
    this.barren = 0;
    this.depart(scene);
  }
  private barren = 0;

  /**
   * Escolhe para onde ir: um lugar de que se lembra bem, mesmo longe, ou uma saída por onde o corpo dele passe, de
   * preferência para o tipo de região de que a espécie gosta. O curioso prefere o que nunca viu; o medroso, o conhecido.
   */
  protected depart(scene: Scene): boolean {
    const { being } = this.me;
    const { temper } = being;
    if (has(being.kind, 'rooted') || being.grown < 0.8) return false;
    const hunger = min(1, this.drive);
    const range = rangeOf(being.kind);
    const inside = (id: string) => range !== 'lair' || plan(id).region === plan(being.home).region;
    if (!bound(being) && this.random() > temper.curious * 0.7) {
      let goal = '';
      let top = 0.22 + this.random() * 0.3;
      for (const id of Object.keys(being.places)) {
        const k = !inside(id) || id === being.room || being.trail[0] === id ? 0 : worthOf(being, id, hunger);
        if (k > top) [goal, top] = [id, k];
      }
      const to = goal && route(being, this.s.legs, being.room, goal);
      if (to && !this.shunned(to, scene.time) && !(hunts(being.kind) && !range && scene.musk(being, to) > 0.7 + this.random() * 1.6)) { [being.errand, being.aim] = [{ to, at: scene.time }, goal]; return true; }
    }
    let best: string | null = null;
    let top = 0;
    const open = leavesOf(this.s.legs, being.room);
    for (const { to } of scene.haunts) if (to && to !== best && inside(to) && !this.shunned(to, scene.time) && (open.includes(to) || scene.way(being, to) === to)) {
      const kindly: number = range ? 1 : bound(being) ? (plan(to).region === plan(being.home).region ? 1 : 0.12) : being.role ? 1 : this.s.homes[plan(to).region] ? 1 : 0.3;
      const lure: number = being.places[to] ? max(0.05, 0.9 + worthOf(being, to, hunger) * 1.4) : 0.55 + temper.curious;
      // Há lugares por onde quase ninguém passa.
      const empty: number = plan(to).quiet && !being.places[to] ? 0.4 : 1;
      // Cheirou a caçador do outro lado da passagem: melhor outra.
      const clear: number = 1 / (1 + scene.musk(being, to) * (hunts(being.kind) ? 1.4 : 0.5));
      const k: number = clear * kindly * empty * lure * (being.trail.includes(to) ? 0.3 : 1) * (0.25 + this.random());
      if (k > top) [best, top] = [to, k];
    }
    if (!best) return false;
    being.errand = { to: best, at: scene.time };
    being.aim = '';
    return true;
  }

  /** Um chamado forte veio da sala ao lado: vai ver? */
  hears(call: Call, from: string, now: number) {
    const { being } = this.me;
    if (being.errand || being.brood || being.nest || being.grown < 0.8 || has(being.kind, 'rooted') || (this.intent.act === 'sleep' && !this.intent.to)) return;
    const { badge } = call.from;
    if (call.kind === 'court') {
      if (badge.kind === being.kind && badge.id !== being.parent && ripe(being)) being.errand = { to: from, at: now + 1 + this.random() * 4 };
      return;
    }
    // A voz do bando: quem está só vai até ela.
    if (call.kind === 'here') {
      if (being.pack && being.pack === badge.clan && !this.me.crowned && !this.friends() && this.random() < 0.35 + being.temper.loyal * 0.5) { being.errand = { to: from, at: now + 0.5 + this.random() * 2 }; this.led = true; }
      return;
    }
    // O rugido do Alfa chama os dragões, e quem tem brio vai atrás dele.
    if (vassal(being.kind, badge.kind) && call.kind !== 'alarm') {
      if (this.random() < 0.2 + being.temper.brave * 0.35) { being.errand = { to: from, at: now + 0.5 + this.random() * 3 }; this.led = true; }
      return;
    }
    const trust = regard(being, badge);
    // Os enormes vão atrás de barulho.
    const drawn = being.rank === 'apex' ? (being.sated ? 0 : 0.5) : trust < 0.35 ? 0 : (call.kind === 'help' || call.kind === 'hunt' ? being.temper.loyal * trust * (0.4 + being.temper.brave * 0.6) : 0);
    if (this.random() < drawn) being.errand = { to: from, at: now + 0.5 + this.random() * 2 };
    else if (call.kind === 'alarm' && trust > 0.15) { being.dread = clamp(being.dread + 0.1); note(being, from, now, { bad: 0.08 }); }
  }

  // ------------------------------------------------------------------ saídas

  private measured = 0;
  /** Conta por onde daria para escapar de quem mais o assusta: as passagens, os buracos em que o outro não cabe, a água, o alto. */
  protected corner(scene: Scene) {
    if (scene.time < this.measured) return;
    this.measured = scene.time + 0.7;
    let foe: Track | null = null;
    for (const t of this.tracks.values()) if (t.threat > 0.18 && (!foe || t.threat > foe.threat)) foe = t;
    this.trapped = !foe || this.outs(scene, foe) > 1 ? 0 : this.outs(scene, foe) ? 0.4 : 1;
  }
  private outs(scene: Scene, foe: Track) {
    const { me } = this;
    const theirs = SPECIES[foe.life.badge.kind].legs;
    const [bx, by] = [foe.x - me.x, foe.y - me.y];
    const fd = hypot(bx, by) || 1;
    let n = 0;
    for (const h of scene.haunts) {
      const { kind } = h;
      const out = kind === 'door' ? true : kind === 'burrow' ? this.slips() : kind === 'hollow' ? this.slips() && snug(foe.life.badge.kind)
        : kind === 'high' ? me.foot - h.y > 40 && !theirs.fly && !theirs.walls && theirs.jump < me.foot - h.y
        : kind === 'water' || kind === 'deep' ? this.s.legs.swim !== 'no' && theirs.swim === 'no' : false;
      if (!out) continue;
      const [ax, ay] = [h.x - me.x, h.y - me.foot];
      const d = hypot(ax, ay) || 1;
      if (d > 640 || ((ax * bx + ay * by) / (d * fd) > 0.5 && d > fd * 0.6)) continue;
      if (++n > 1) break;
    }
    return n;
  }
  /** O corpo dele cabe num buraco? */
  protected slips() {
    const { legs } = this.s;
    return legs.tall <= 4 && legs.wide <= 1;
  }
  /** A saída que a presa vai procurar, do lado de lá dela. */
  protected exitOf(scene: Scene, t: Track): Haunt | null {
    let best: Haunt | null = null;
    let top = 420;
    const { me } = this;
    for (const h of scene.haunts) if (h.kind === 'door' || h.kind === 'burrow' || h.kind === 'hollow') {
      const d = hypot(h.x - t.x, h.y - t.y);
      if (d < top && (h.x - t.x) * (me.x - t.x) <= 0) [best, top] = [h, d];
    }
    return best;
  }

  // ------------------------------------------------------------------ rancor

  /** Alguém lhe tomou uma coisa: o que guardava, a comida, um ovo. */
  wronged(by: Life, how: number, now: number) {
    const { being } = this.me;
    const { temper } = being;
    const t = this.know(by);
    t.sure = 1;
    t.here = now;
    [t.x, t.y] = [by.x, by.y];
    t.heat = min(1.5, t.heat + how * (1.3 - temper.tolerant * 0.8) * (1 - max(0, t.like) * 0.6));
    feel(being, by.badge.id, { like: -how * 0.3 }, now);
    judge(being, by.badge.kind, -how * 0.05);
  }

  /** Uma nota própria de cada um, sempre a mesma para a mesma pergunta. */
  protected quirk(other: number, what: number) {
    return chance(this.me.being.id, other, what);
  }
}
