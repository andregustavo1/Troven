import { hypot } from '../fast';
import { owl } from './clock';
import { chance } from '../world/random';
import { bondOf, claimOf, feel, fullLife, looks, massOf, might, preyFor, regard } from './being';
import { ripe } from './brood';
import { murk } from './climate';
import { hunts } from './hunger';
import { gapOf, type Life, type Scene, type Self } from './life';
import { credence, heed, judge } from './memory';
import { SPECIES, has, isApex, type Kind, type Species } from './species';

/**
 * Os sentidos: tudo o que alguém sabe dos outros passa por aqui. Ele vê, ouve e fareja, e do que percebe tira palpites:
 * o tamanho, a força, a fraqueza, de quem o outro está atrás. Cada um lê do seu jeito, e de longe, no escuro ou com pressa
 * quase nada se nota, então o palpite pode estar errado. A fome, a vida e as intenções dos outros ninguém conhece.
 */

/** O que ele sabe, ou acha que sabe, de alguém. */
export interface Track {
  /** O corpo que ele percebeu: só a parte de fora. */
  life: Life;
  /** Certeza de que está ali, de 0 a 1, e onde o percebeu por último. */
  sure: number;
  x: number;
  y: number;
  /** Segundos desde que o percebeu pela primeira vez, nesta visita. */
  known: number;
  /** Quando conferiu, pela última vez, que ele ainda está na sala. */
  here: number;
  gap: number;
  /** Velocidade com que chega perto. */
  coming: number;
  /** O peso que ele parece ter, e quanto parece fraco, de 0 a 1. */
  bulk: number;
  frail: number;
  /** Quanto parece ferido e quanto parece passar fome: uma coisa não se confunde com a outra. */
  sore: number;
  lean: number;
  /** Quando reparou que o outro está mal, pela última vez; zero é não ter reparado. */
  noted: number;
  /** Quanto parece estar de olho nele, de 0 a 1. */
  eyes: number;
  /** Está indo embora, sem encarar: cedeu. */
  yields: boolean;
  /** De quem parece estar atrás (0 é ninguém), e há quanto tempo a impressão se mantém. */
  after: number;
  firm: number;
  /** Pausas que o viu fazer, há pouco. */
  halts: number;
  moving: boolean;
  /** Raiva recente, incômodo com a presença e cansaço de correr atrás. */
  heat: number;
  unease: number;
  bored: number;
  warned: number;
  /** Quanto assusta agora, e a chance de levar a melhor. */
  threat: number;
  odds: number;
  like: number;
  prey: number;
  /** Já o viu, ouviu ou farejou bem o bastante para saber quem é? Até lá, é só mais um da espécie. */
  face: number;
  /** Medo que lhe passaram dele, e de que espécie veio o aviso: só o tempo diz se era verdade. */
  rumor: number;
  /** Hora do último golpe de um igual que passou por engano. */
  amiss: number;
  rung: Kind | null;
  /** Hora em que ele pediu paz, e em que o ameaçou de longe; zero é nunca. */
  vow: number;
  dared: number;
  /** Quanto o bando, ou alguém de confiança, o aponta como alvo; e quanto ele próprio chama para perto. */
  called: number;
  beckon: number;
  /** Segundos largado no chão, sem olhar para nada. */
  dozing: number;
  /** Até quando a disputa entre os dois está resolvida. */
  settled: number;
}

const { abs, atan2, exp, max, min, sqrt } = Math;
export const clamp = (v: number, lo = 0, hi = 1) => max(lo, min(hi, v));
export const smooth = (lo: number, hi: number, v: number) => { const t = clamp((v - lo) / (hi - lo)); return t * t * (3 - 2 * t); };

/** Raio em que alguém conta como companhia. */
export const BAND = 180;
/** A arma à mostra pesa na conta. */
const armed = (l: Life) => (l.weapon === 'aimed' ? 1.5 : l.weapon === 'held' ? 1 : 0);

export class Senses {
  readonly tracks = new Map<number, Track>();
  protected readonly s: Species;
  private heard = 0;
  /** Vai responder a quem chamou, nesta hora; zero é ninguém. */
  protected answers = 0;
  private replied = -99;
  /** Quanto se sente preso com quem o ameaça: 0 com saídas de sobra, 1 sem nenhuma. */
  protected trapped = 0;

  constructor(public me: Self) {
    this.s = SPECIES[me.badge.kind];
  }
  /** Passa a mandar em outro corpo do mesmo indivíduo: o de perto do jogador ou o simples, de longe. */
  attach(me: Self): this {
    this.me = me;
    for (const t of this.tracks.values()) t.gap = 999;
    return this;
  }

  know(life: Life): Track {
    const { id } = life.badge;
    let t = this.tracks.get(id);
    if (!t) {
      const { x, y, bulk } = life;
      this.tracks.set(id, (t = {
        life, sure: 0, x, y, known: 0, here: 0, gap: 999, coming: 0, bulk, frail: 0, sore: 0, lean: 0, noted: 0, eyes: 0, yields: false, after: 0, firm: 0, halts: 0, moving: false, heat: 0, unease: 0, bored: 0, warned: 0, threat: 0, odds: 0.5, like: 0, prey: 0,
        face: 0, rumor: 0, amiss: -99, rung: null, vow: 0, dared: -99, called: 0, beckon: 0, dozing: 0, settled: 0,
      }));
    }
    // Quem saiu e voltou é outro corpo com o mesmo dono.
    t.life = life;
    return t;
  }

  /** O que chega até ele agora, em todas as direções. */
  protected sense(scene: Scene, dt: number, asleep: boolean) {
    const { me, s } = this;
    const { being } = me;
    const rain = scene.sky.weather === 'rain' || scene.sky.weather === 'storm' || scene.sky.weather === 'blizzard' ? scene.sky.force : 0;
    const night = max(owl(being.kind), has(being.kind, 'lamp') ? 0.7 : 0);
    // Neblina, nevasca e areia encurtam a vista; embaixo de um teto, não chegam.
    const haze = scene.roofed(me.x, me.y) ? 1 : 1 - murk(scene.sky);
    const nose = hunts(being) > 0.2;
    for (const o of scene.lives) {
      if (o === me) continue;
      const known = this.tracks.get(o.badge.id);
      const [dx, dy] = [o.x - me.x, o.y - me.y];
      const d = hypot(dx, dy);
      // Carniça se fareja de longe; sangue fresco, um pouco.
      const reek = !nose ? 0 : o.dead ? 90 + 170 * min(1.6, sqrt(o.remains)) : o.gore > 0.3 ? 40 + 110 * o.gore : 0;
      if (!known && d > s.sight && d > s.ears && d > reek) continue;
      const t = this.know(o);
      t.here = scene.time;
      // O olho se acostuma: meia-luz, como a do amanhecer, já basta para ver quase tudo.
      const lit = max(1 - (1 - min(1, scene.light(o.x, o.y))) ** 1.6, o.glow);
      const eyes = s.sight * haze * (0.28 + 0.72 * max(lit, night * 0.8)) * (asleep ? 0.1 : 1) * (me.facing * dx > -8 ? 1 : 0.42);
      let gain = 0;
      let view = 0;
      if (d < eyes && scene.clear(me.x, me.y, o.x, o.y)) {
        const moving = min(1, hypot(o.vx, o.vy) / 90);
        const shown = 1 - o.hidden * (d > 34 ? 0.94 : 0.45);
        gain = (1.25 - d / eyes) * shown * (0.5 + moving * 0.5) * (o.low ? 0.65 : 1) * 2.6;
        view = clamp(1.1 - d / eyes) * shown;
      }
      // Ouvir vale em volta toda, até de olhos fechados; o cheiro de carniça também.
      const loud = s.ears * o.noise * (1 - rain * 0.5);
      if (d < loud) gain = max(gain, (1.1 - d / loud) * (asleep ? 1.1 : 2));
      if (d < reek && !asleep) gain = max(gain, 0.5);
      const gap = gapOf(me, o);
      if (gap < 5) gain = max(gain, 4);
      t.coming += ((t.gap === 999 ? 0 : (t.gap - gap) / dt) - t.coming) * 0.5;
      t.gap = gap;
      if (gain > 0.08) {
        t.sure = min(1, t.sure + gain * dt);
        [t.x, t.y] = [o.x, o.y];
      } else t.sure = max(0, t.sure - dt / (o.dead ? 40 : 5 + being.temper.curious * 5 + t.heat * 8));
      t.known = t.sure > 0.25 ? t.known + dt : max(0, t.known - dt * 0.1);
      // De perto, o cheiro também diz quem é.
      t.face = min(1, t.face + (view * 2.6 + (gap < 40 ? 2 : 0)) * dt);
      if (o.dead) { t.heat = t.unease = t.eyes = t.after = t.threat = t.rumor = t.called = t.beckon = 0; continue; }
      t.dozing = o.low && !o.striking && hypot(o.vx, o.vy) < 5 && t.eyes < 0.2 ? t.dozing + dt : 0;
      if (view > 0.05) this.read(t, view, scene, dt);
      else t.eyes *= exp(-dt * 0.8);
      this.prove(t, scene.time, dt);
      // Quem recua, se deita ou se esconde, e já não encara, deixa de irritar depressa: a briga era para isso.
      const leaving = (o.vx * dx + o.vy * dy) / (d || 1);
      const yields = (t.yields = t.eyes < 0.4 && !o.striking && (o.low || leaving > 22 || t.gap > 110));
      t.heat *= exp(yields ? -dt * (0.55 - being.temper.fierce * 0.3) : -dt / (7 + 24 * (1 - being.temper.tolerant)));
      t.bored = max(0, t.bored - dt * 0.02);
      t.warned = max(0, t.warned - dt / 45);
    }
    for (const [id, t] of this.tracks) if (t.here !== scene.time) {
      t.sure = max(0, t.sure - dt * 0.12);
      if (!t.sure) this.tracks.delete(id);
    }
    this.listen(scene);
  }

  /** O tempo confirma, ou não, o que lhe disseram e o que lhe prometeram. */
  private prove(t: Track, now: number, dt: number) {
    const { being } = this.me;
    const { kind } = t.life.badge;
    t.called = max(0, t.called - dt / 9);
    t.beckon = max(0, t.beckon - dt / 7);
    if (t.rumor > 0 && (t.rumor -= dt / 8) <= 0) {
      t.rumor = 0;
      // O alarme de outra espécie valeu? Quem grita à toa deixa de ser ouvido.
      if (t.rung) heed(being, t.rung, t.threat > 0.3 || t.eyes > 0.5 ? 0.12 : -0.035);
      t.rung = null;
    }
    if (t.vow && now - t.vow > 9) {
      t.vow = 0;
      heed(being, kind, 0.05);
      feel(being, t.life.badge.id, { like: 0.035 * (kind === being.kind ? 1 : this.s.tame), fear: -0.05 }, now);
    }
  }

  /** Olhando para o outro, tira os seus palpites. `view` é o quanto o enxerga bem. */
  private read(t: Track, view: number, scene: Scene, dt: number) {
    const { me } = this;
    const { id, temper } = me.being;
    const o = t.life;
    const s = SPECIES[o.badge.kind];
    // O tamanho: de longe engana.
    const error = 1 + (chance(id, o.badge.id, 12) - 0.5) * 0.7 * (1 - view);
    t.bulk += (o.bulk * error - t.bulk) * min(1, dt * 3);
    // A fraqueza: o corpo curvado, a corrida que não rende, as pausas. Nada disso diz de onde ela vem.
    const speed = hypot(o.vx, o.vy);
    if (speed > 22) t.moving = true;
    else if (speed < 5 && t.moving) { t.moving = false; t.halts = min(4, t.halts + 1); }
    t.halts = max(0, t.halts - dt * 0.09);
    const slow = speed > s.walk * 1.1 ? clamp(1 - speed / (s.run * 0.8)) : 0;
    const bias = (chance(id, o.badge.id, 11) - 0.5) * 0.36;
    const guess = clamp(o.stoop * 0.85 + slow * 0.3 + clamp(t.halts - 1.6) * 0.16 + bias * (1.1 - view) - 0.05);
    // Quem é desatento quase não repara.
    const heed = (0.2 + temper.curious * 0.22 + temper.fierce * 0.26) * view;
    t.frail += (guess - t.frail) * min(1, heed * dt * 1.8);
    // Corte aberto salta aos olhos; magreza pede que se repare.
    t.sore += (o.gore - t.sore) * min(1, view * dt * 1.6);
    t.lean += (clamp(o.gaunt + bias * (1 - view)) - t.lean) * min(1, heed * dt * 1.4);
    // Reparou que o outro está mal: é novidade, e para tudo para olhar.
    const ill = max(t.frail, t.sore, t.lean);
    if (!t.noted && ill > 0.34) t.noted = scene.time;
    else if (t.noted && ill < 0.16) t.noted = 0;
    // De quem ele está atrás: a impressão muda devagar, então um golpe de passagem não apaga a briga que se viu antes.
    const who = scene.toward(o)?.badge.id ?? 0;
    if (who === t.after) t.firm = min(1.6, t.firm + dt * 1.6);
    else if ((t.firm -= dt * 2.2) <= 0) { t.after = who; t.firm = 0.1; }
    const mine = who === me.badge.id ? 0.35 + o.tense * 0.65 : 0;
    t.eyes += (mine - t.eyes) * min(1, dt * 5);
    if (o.sign) this.gesture(t, view, scene, dt);
  }

  /** O que o corpo do outro diz: ele entende tanto quanto acredita, e isso se aprende. */
  private gesture(t: Track, view: number, scene: Scene, dt: number) {
    const { being } = this.me;
    const o = t.life;
    const faith = credence(being, o.badge);
    if (o.sign === 'calm') { if (t.gap < 200) this.appease(t, faith * view * dt * 1.6, scene.time); }
    else if (o.sign === 'threat') {
      if (t.eyes < 0.4) return;
      t.dared = scene.time;
      t.unease = min(1.3, t.unease + dt * 0.12 * (1.25 - being.temper.brave) * (0.5 + max(0, faith) * 0.5));
    } else if (o.sign === 'call') t.beckon = min(1, t.beckon + dt * view * max(0, 0.3 + faith));
    else if (faith > 0.2) {
      const at = scene.toward(o);
      if (at && at !== this.me) this.point(at, faith, scene.time);
    }
  }
  /** Pediram-lhe paz: a raiva e o incômodo cedem, na medida em que ele acredita. */
  protected appease(t: Track, k: number, now: number) {
    if (k <= 0) return;
    const left = exp(-k);
    t.heat *= left;
    t.unease *= left;
    if (!t.vow) t.vow = now;
  }
  /** Alguém de confiança lhe mostrou aquele ali. */
  private point(at: Life, faith: number, now: number) {
    const p = this.know(at);
    if (p.sure < 0.5) { p.sure = 0.5; [p.x, p.y] = [at.x, at.y]; p.here = now; }
    p.called = max(p.called, faith);
  }

  /**
   * O que os outros gritam. A voz já diz quem é e onde está; o que ela quer dizer, entre iguais, se sabe de nascença, e das
   * outras espécies se aprende: se depois do alarme veio mesmo o perigo, da próxima vez vale como o de um irmão.
   */
  private listen(scene: Scene) {
    const { me, s } = this;
    const { being } = me;
    const now = scene.time;
    for (const c of scene.calls) {
      if (c.at <= this.heard || c.from === me || hypot(c.x - me.x, c.y - me.y) > c.far + s.ears * 0.4) continue;
      const { badge } = c.from;
      const trust = regard(being, badge);
      const faith = credence(being, badge);
      const by = this.know(c.from);
      by.face = 1;
      by.here = now;
      if (by.sure < 0.5) { by.sure = 0.5; [by.x, by.y] = [c.x, c.y]; }
      if (c.kind === 'calm') {
        if (has(badge.kind, 'calm')) this.soothe(0.12);
        else this.appease(by, faith * 0.5, now);
        continue;
      }
      if (c.kind === 'greet' || c.kind === 'here' || c.kind === 'court') {
        by.beckon = min(1, by.beckon + max(0, 0.25 + faith * 0.5));
        // Quem é da mesma fala responde; os outros só viram a cabeça.
        if (badge.kind === being.kind && trust > -0.2 && now > this.replied + 7) { this.replied = now; this.answers = now + 0.35 + chance(being.id, Math.floor(now), 41) * 0.9; }
        continue;
      }
      if (!c.about) continue;
      // Caçada declarada contra ele: o susto é dele.
      if (c.about === me) { if (c.kind !== 'mourn') { by.unease = min(1.2, by.unease + 0.3); by.rumor = max(by.rumor, 0.5); } continue; }
      if (trust < 0.15 && faith < 0.12) continue;
      const t = this.know(c.about);
      if (t.sure < 0.6) {
        // Só sabe mais ou menos onde é.
        t.sure = 0.6;
        t.here = now;
        [t.x, t.y] = [c.about.x + (chance(being.id, c.about.badge.id, 3) - 0.5) * 80, c.about.y];
      }
      if (c.kind === 'alarm') {
        t.rumor = min(1, t.rumor + max(0, faith) * 0.6 + max(0, trust) * 0.25);
        t.unease = min(1, t.unease + 0.2);
        if (badge.kind !== being.kind) t.rung ??= badge.kind;
      }
      if (c.kind === 'hunt') t.called = max(t.called, max(trust, faith * 0.6));
      if (c.kind === 'help') { t.heat = min(1, t.heat + trust * being.temper.loyal * 0.4); t.called = max(t.called, trust * 0.8); }
      // Fama corre: quem ouve mal de alguém já não o recebe igual.
      if (c.kind === 'alarm' || c.kind === 'help') { feel(being, c.about.badge.id, { like: -0.04 * max(trust, faith) }, now); judge(being, c.about.badge.kind, -0.006 * max(trust, faith)); }
    }
    this.heard = now;
  }
  /** Alguém o acalma. */
  soothe(k: number) {
    for (const t of this.tracks.values()) { t.heat *= 1 - k; t.unease *= 1 - k; }
  }

  /** Quem está por perto de alguém e, pelo que se vê, do lado dele. */
  private backing(x: number, y: number, side: (t: Track) => boolean, except: Track | null) {
    let sum = 0;
    for (const p of this.tracks.values()) {
      if (p === except || p.sure < 0.25 || p.life.dead || p.life.stunned || abs(p.x - x) > BAND || abs(p.y - y) > BAND || !side(p)) continue;
      sum += looks(p.life.badge.kind, p.bulk, armed(p.life), p.frail) * 0.6;
    }
    return sum;
  }

  /** Quantos do bando estão com ele. */
  protected friends() {
    const { me } = this;
    let n = 0;
    if (me.being.pack) for (const t of this.tracks.values()) if (!t.life.dead && t.sure > 0.2 && t.life.badge.clan === me.being.pack && hypot(t.x - me.x, t.y - me.y) < BAND) n++;
    return n;
  }

  /** O que cada um representa para ele agora: perigo, presa, incômodo ou companhia. `busy`: comendo ou guardando algo. */
  protected weigh(scene: Scene, dt: number, busy: boolean) {
    const { me } = this;
    const { being } = me;
    const { temper } = being;
    const mass = massOf(being);
    const mine = might(being, armed(me)) + this.backing(me.x, me.y, (t) => t.like > 0.45, null);
    const wounded = 1 - being.life / fullLife(being);
    const home = scene.owner !== 0 && scene.owner === claimOf(being);
    // Quem é de viver só não divide o seu canto com outro igual, a não ser na época do par.
    const alone = this.s.group[1] === 1 && being.grown >= 0.92 && !ripe(being);
    const pack = this.friends();
    for (const t of this.tracks.values()) {
      const o = t.life;
      const { badge } = o;
      const bond = bondOf(being, badge.id);
      // Sem reconhecer quem é, só conta o que pensa da espécie.
      t.like = t.face > 0.35 ? regard(being, badge) : clamp((this.s.likes[badge.kind] ?? 0) + (being.views[badge.kind] ?? 0), -1, 1);
      if (o.dead) { t.prey = t.threat = 0; continue; }
      const theirs = looks(badge.kind, t.bulk, armed(o), t.frail) * (o.crowned ? 4 : 1) + this.backing(t.x, t.y, (p) => p.like < 0.3 && (p.life.badge.kind === badge.kind || (badge.clan !== 0 && p.life.badge.clan === badge.clan)), t);
      t.odds = mine / (mine + theirs);
      // Parecendo fraco, um bicho grande demais também vira presa; em bando, dá para sonhar mais alto.
      const size = t.bulk / (1 + t.frail * 1.1);
      const lone = preyFor(being.kind, mass, badge.kind, size);
      t.prey = pack > 1 && !lone ? preyFor(being.kind, mass, badge.kind, size, 1 + pack * 0.5) * 0.8 : lone;
      const aims = t.eyes > 0.5 && ((o.striking !== null && o.striking !== 'rest') || o.weapon === 'aimed');
      const apex = isApex(badge.kind) || o.crowned ? 0.9 : 0;
      const huge = t.bulk > mass * 3 ? 0.14 : 0;
      // Deitado ou comendo, até quem caça assusta menos.
      const calm = o.low && t.eyes < 0.3 ? 0.62 : 1;
      const known = t.face > 0.35 ? bond.fear * 0.85 + max(0, -bond.over) * 0.18 : 0;
      const scary = (preyFor(badge.kind, t.bulk, being.kind, mass) * 0.75 + huge) * calm + known + (aims ? 0.7 : 0) + max(0, -t.like) * 0.35 + apex + min(0.4, t.heat * 0.2) + t.rumor * 0.45;
      const near = clamp(1.2 - t.gap / 210, 0.12, 1.1) * (0.8 + clamp(t.coming / 160, -0.2, 0.5));
      t.threat = o.stunned ? 0 : scary * (0.3 + (1 - t.odds) * 1.35) * (1 + (preyFor(badge.kind, t.bulk, being.kind, mass) > 0 ? t.lean * 0.6 : 0)) * (1 + wounded * 0.9 + this.trapped * 0.5) * near * t.sure * (t.like > 0.45 ? 0.12 : 1);
      // Espaço de cada um: quem chega depressa, armado ou encarando incomoda mais; quem vem devagar quase não incomoda.
      const space = 50 + (1 - temper.tolerant) * 74 + me.half + (home ? 34 : 0) + (busy ? 24 : 0);
      if (t.gap < space && t.sure > 0.4) {
        // O miúdo quase não incomoda quem é grande, a não ser que aponte alguma coisa para ele.
        const matters = o.weapon === 'aimed' || o.striking ? 1 : clamp(0.3 + t.bulk / mass, 0.3, 1);
        const pushy = matters * (0.16 + min(1, hypot(o.vx, o.vy) / 130) * 0.45 + clamp(t.coming / 120, 0, 0.35) + (o.weapon === 'aimed' ? 0.6 : o.weapon === 'held' ? 0.2 : 0) + max(t.eyes * 0.45, o.striking ? 0.25 : 0) + (busy ? 0.16 : 0) + (alone && badge.kind === being.kind && !o.young && !o.courting && badge.id !== being.mate ? 0.16 + (home ? 0.22 : 0) : 0)) - (o.low ? 0.42 : 0);
        // Cada um tem o seu limite, e a quem está por perto há tempo ele se acostuma.
        const bear = 0.2 + temper.tolerant * 0.36 + max(0, t.like) * 0.6 + min(0.3, t.known * 0.008) - (home ? 0.08 : 0)
          // Na época do par, um da mesma espécie pode chegar bem perto, mais ainda se vem dançando.
          + (badge.kind === being.kind && !o.young && !o.striking && ripe(being) ? (o.courting ? 0.7 : 0.35) : 0);
        t.unease = clamp(t.unease + (pushy > bear ? (pushy - bear) * (1 - t.gap / space) * 2.1 : -0.1) * dt, 0, 1.4);
        // Companhia tranquila, sem arma na mão, amansa quem é de se amansar.
        if (pushy < 0.24 && o.weapon !== 'held' && t.heat < 0.1 && t.like < 0.42 && t.known > 3) this.pleased(o, dt * 0.012 * (0.4 + temper.curious), scene.time);
      } else t.unease = max(0, t.unease - dt * (0.06 + temper.tolerant * 0.12));
    }
  }

  /** Alguém fez algo por ele: presente, ajuda, um tempo tranquilo por perto. Quanto mais já gosta, mais custa gostar ainda mais. */
  pleased(by: Life, how: number, now: number) {
    const own = by.badge.kind === this.me.badge.kind ? 1 : this.s.tame;
    const t = this.know(by);
    t.heat = max(0, t.heat - how);
    t.unease = max(0, t.unease - how);
    feel(this.me.being, by.badge.id, { like: how * own * (1 - 0.65 * max(0, bondOf(this.me.being, by.badge.id).like)), fear: -how * 0.6 }, now);
    // O bem que um faz conta um pouco para toda a espécie dele.
    judge(this.me.being, by.badge.kind, how * 0.12 * own);
  }
}

/** De quem alguém parece estar atrás, só pela direção em que aponta e pelo corpo armado. */
export function toward(o: Life, lives: readonly Life[]): Life | null {
  if (o.gaze === null || o.dead || (o.tense < 0.22 && !o.striking)) return null;
  let best: Life | null = null;
  let near = Infinity;
  for (const l of lives) {
    if (l === o || l.dead || l.hidden > 0.8) continue;
    const [dx, dy] = [l.x - o.x, l.y - o.y];
    const d = hypot(dx, dy);
    if (d > 440) continue;
    const off = abs(turn(atan2(dy, dx) - o.gaze));
    if (off > 0.3 + (l.half + l.tall * 0.35) / max(24, d)) continue;
    const score = d + off * 150;
    if (score < near) [best, near] = [l, score];
  }
  return best;
}
const turn = (a: number) => atan2(Math.sin(a), Math.cos(a));
