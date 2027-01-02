import { edgeOf } from '../relics';
import { precious } from '../items';
import { strideSpeed } from '../life/acts';
import { hypot } from '../fast';
import { isFood, type Item } from '../items';
import { BROKEN } from '../living';
import { gauntOf, goreOf } from '../life/signs';
import { badgeOf, feel, fullLife, harmOf, massOf, pocket, type Badge, type Being } from '../life/being';
import { blowsOf, felt, gait, hurtOf, jawOf, lame, leftovers, parries, slip, stoopOf, suffer } from '../life/blows';
import { bud, ripe, wed } from '../life/brood';
import { GRIP, burden, loadOf } from '../life/grip';
import { Ground, type Peer, type Realm } from '../life/ground';
import { HUNGER, burn, carcass, eat, graze, lack, mend, pace, rot, savor, spend, tear, type Effort } from '../life/hunger';
import { gapOf, type Blow, type Haunt, type Life, type Outcome, type Weapon } from '../life/life';
import { Mind, bristles, pressing, rides, signOf } from '../life/mind';
import type { Mode } from '../life/puppet';
import type { Part, Zone } from '../life/rig';
import { SPECIES, has, snug, type Attack } from '../life/species';
import { plan, SCREEN, type RoomPlan } from './atlas';
import { pick } from './random';
import { DAY, skyAt, type Sky } from './sky';
import { orchardOf, placesOf, type Places } from './spots';

/**
 * As salas em que o jogador não está. Quem mora nelas usa a mesma cabeça (`Mind`), a mesma fome, os mesmos golpes e as
 * mesmas regras de quem está perto; só o corpo é simples: vai em linha reta de um lugar a outro e pensa menos vezes.
 */

const { abs, max, min, PI } = Math;
const clamp = (v: number, lo = 0, hi = 1) => max(lo, min(hi, v));
const NONE: readonly Zone[] = [];
/** O que se mexer custa em cada jeito de andar. */
const EFFORT: Partial<Record<Mode, Effort>> = { ground: 'run', climb: 'climb', cling: 'crawl', swim: 'swim', fly: 'fly' };

export class Field extends Ground<Ghost> {
  readonly plan: RoomPlan;
  readonly land = null;
  sky: Sky;
  /** Hora do próximo passo, e a do último. */
  next = 0;
  last: number;
  private readonly places: Places;
  /** Todos os lugares: na vista de cada um, `haunts` tem só os que ele alcança. */
  private readonly all: readonly Haunt[];
  /** A linha d'água de costume; negativa onde não há água. */
  private readonly base: number;
  private counted = 0;
  private seen = 0;

  constructor(readonly id: string, time: number, readonly seed: number, realm: Realm | null) {
    super(time, realm);
    this.plan = plan(id);
    this.places = placesOf(id);
    // O pasto é desta sala; os lugares são os mesmos para todos.
    this.haunts = this.all = this.places.haunts.map((h) => ({ ...h }));
    this.fruits = orchardOf(id);
    this.last = time;
    this.sky = skyAt(this.plan.region, time / DAY, seed);
    this.base = this.plan.water === undefined ? -1 : Math.round(this.plan.water * this.plan.h * SCREEN.rows) * 8 + 2;
    this.tide();
  }
  private tide() {
    if (this.base < 0) return;
    const line = max(24, min(this.height - 16, Math.round(this.base - this.sky.rise)));
    if (line !== this.line) this.soak(this.base, line);
  }
  get width() { return this.plan.w * SCREEN.cols * 8; }
  get height() { return this.plan.h * SCREEN.rows * 8; }

  /** O lugar conhecido mais próximo de um ponto. */
  near(x: number, y: number): Haunt {
    return this.all[this.places.at(x, y)]!;
  }
  light(x: number, y: number) {
    return this.near(x, y).roofed ? 0.16 : this.sky.day;
  }
  roofed(x: number, y: number) {
    return this.near(x, y).roofed;
  }
  /** Sem o terreno, o que atrapalha a vista é a distância e, dentro da terra, os andares. */
  clear(ax: number, ay: number, bx: number, by: number) {
    const dy = abs(by - ay);
    return dy < 64 || (hypot(bx - ax, dy) < 300 && !this.roofed((ax + bx) / 2, (ay + by) / 2));
  }

  /** Um abalo forte solta pedras: aqui também, de vez em quando, alguém é pego por uma. */
  private quake() {
    const shock = this.frights();
    if (shock > 0.4) for (const g of [...this.lives]) if (!g.dead && this.roofed(g.x, g.y) && this.random() < (shock - 0.3) * 0.12) g.take({ from: null, hurt: 1 + this.random() * 2.5, x: g.x, y: g.y - g.tall / 2, angle: PI / 2, push: 40, how: 'shot', shot: 'stone' });
  }

  /** Um passo largo: de quem está calmo, segundos; quando há briga, caça ou namoro, bem mais curto. */
  step(now: number) {
    const dt = now - this.last;
    this.last = this.time = now;
    this.wither(dt);
    for (const t of this.things) t.age += dt;
    if (now - this.seen > 6) { this.seen = now; this.sky = skyAt(this.plan.region, now / DAY, this.seed); this.tide(); this.quake(); }
    while (this.calls.length && this.calls[0]!.at < now - max(6, dt * 1.6)) this.calls.shift();
    let busy = false;
    let alive = 0, awake = 0;
    for (const g of [...this.lives]) {
      // Alguém de antes dele na lista pode tê-lo tirado daqui.
      if (g.field !== this || !this.lives.includes(g)) continue;
      // Cada um no seu ritmo: quem dorme ou está calmo não pensa mais depressa só porque há uma briga na sala.
      g.owed += dt;
      if (g.owed >= g.rhythm) { const own = g.owed; g.owed = 0; g.turn(own); }
      if (g.dead) continue;
      alive++;
      if (!g.mind.asleep) awake++;
      const { act } = g.mind.intent;
      busy ||= pressing(act) || (act === 'travel' && g.being.errand !== null);
    }
    if (this.ties.length) { this.wrestle(dt); this.haul(); busy = true; }
    this.astride();
    this.incubate();
    if ((this.counted += dt) > 10) { this.census(this.counted); this.sprout(this.counted); this.counted = 0; }
    this.next = now + (busy ? 0.9 : awake ? 2.6 + this.random() * 1.2 : alive ? 4.5 : 9);
  }
  /** Sem corpos de verdade, basta que não se afastem: o mais pesado é quem decide onde os dois ficam. */
  private haul() {
    for (const t of this.ties) {
      const { by, who } = t;
      const [dx, dy] = [who.x - by.x, who.foot - by.foot];
      const d = hypot(dx, dy);
      const over = d - (by.half + who.half + 2);
      t.taut = over > 0 ? 1 : t.taut * 0.5;
      if (over <= 0) continue;
      const k = by.mass / (by.mass + who.mass);
      who.x -= (dx / d) * over * k;
      who.y -= (dy / d) * over * k;
      by.x += (dx / d) * over * (1 - k);
      by.y += (dy / d) * over * (1 - k);
    }
  }
}

/** O corpo simples de quem está longe: a mesma pessoa, sem o terreno em volta. */
export class Ghost implements Peer {
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  mode: Mode = 'ground';
  dead: boolean;
  noise = 0;
  badge: Badge;
  half = 0;
  tall = 0;
  mass = 1;
  readonly mind: Mind;
  grip: Ghost | null = null;
  captor: Ghost | null = null;
  steed: Ghost | null = null;
  rider: Ghost | null = null;
  readonly reins = null;
  get seat() { return { x: this.x, y: this.foot - this.tall * 0.75 }; }
  sit(x: number, foot: number, { vx, vy, facing }: Peer) {
    this.x = x;
    this.y = foot - this.tall / 2;
    [this.vx, this.vy, this.facing] = [vx, vy, facing];
  }
  alight(steed: Life) { this.y = steed.foot - this.tall / 2; }
  /** Sobe em quem quer, e desce quando precisa dos pés no chão. */
  private board() {
    const { field, mind } = this;
    if (this.steed && !rides(mind.intent.act)) { field.dismount(this); mind.walked(field.time, 30); }
    if (!mind.climbs) return;
    mind.climbs = false;
    const on = mind.intent.who?.life as Ghost | undefined;
    if (!on || gapOf(this, on) > 14 || !field.lives.includes(on)) return;
    mind.walked(field.time, field.mount(this, on) ? 0 : 90);
  }
  /** Segundos que passaram desde a última vez em que pensou. */
  owed = 0;
  /** De quanto em quanto tempo ele precisa pensar agora. */
  get rhythm() {
    const { mind } = this;
    const { act } = mind.intent;
    if (this.dead) return 2.4;
    if (this.stun > 0 || this.hot > 0 || this.grip || this.captor || this.steed || this.rider || mind.uneasy || pressing(act)) return 0;
    return mind.asleep ? 5.5 : act === 'travel' || act === 'hide' ? 1.6 : 2.6;
  }
  private stun = 0;
  private hot = 0;
  private cool = 0;
  private dance = 0;
  /** Deu um golpe há pouco. */
  private struckAt = -9;

  constructor(readonly being: Being, readonly field: Field, public x: number, public y: number, mind?: Mind) {
    this.badge = badgeOf(being);
    this.dead = being.died !== null;
    this.measure();
    this.mind = mind?.attach(this) ?? new Mind(this, field.random);
    this.mode = this.modeAt(null);
  }

  // ------------------------------------------------------------------ como os outros o veem

  get foot() { return this.y + this.tall / 2; }
  get stunned() { return this.stun > 0; }
  get bulk() { const { act } = this.mind.intent; return massOf(this.being) * (act === 'warn' || act === 'contest' ? 1.4 : 1); }
  get crowned() { return this.being.rank === 'king'; }
  get gore() { return this.dead ? 0 : goreOf(this.being); }
  get gaunt() { return this.dead ? 0 : gauntOf(this.being); }
  get stoop() { return this.dead ? 0 : stoopOf(this.being); }
  get young() { return this.being.grown < 0.8; }
  get remains() { return this.dead ? this.being.flesh / HUNGER.flesh : 0; }
  get weapon(): Weapon {
    const { being } = this;
    if (!has(being.kind, 'spear') || (being.kind === 'penguin' ? !being.spear : (being.limbs.arm ?? 0) >= 1)) return 'none';
    const { act } = this.mind.intent;
    return this.striking ? 'aimed' : bristles(act) ? 'held' : 'back';
  }
  get display() { return this.dead || this.stunned || this.striking ? null : this.mind.warning(this.field.time); }
  get gaze() {
    const { face, act } = this.mind.intent;
    if (this.dead || act === 'sleep') return null;
    return face ? Math.atan2(face.y - this.y, face.x - this.x) : this.facing > 0 ? 0 : PI;
  }
  get tense() {
    if (this.dead) return 0;
    const { act } = this.mind.intent;
    return this.striking ? 1 : bristles(act) ? 0.6 : 0;
  }
  get striking() { return !this.dead && this.field.time - this.struckAt < 1.4 ? 'act' as const : null; }
  get hidden() {
    const { act } = this.mind.intent;
    const { kind } = this.being;
    const quiet = act === 'freeze' || act === 'hide' || act === 'ambush' || act === 'sleep';
    return has(kind, 'camo') ? (quiet ? 0.88 : act === 'stalk' ? 0.6 : 0) : has(kind, 'still') && quiet ? 0.75 : act === 'hide' && this.mind.intent.to === null ? 0.5 : 0;
  }
  get glow() {
    const { being, field } = this;
    if (this.dead) return 0;
    // No escuro, a lanterna na coxa está acesa.
    if (being.belt?.type === 'lantern' && being.belt.fuel > 0 && field.light(this.x, this.y) < 0.45) return 0.8;
    return has(being.kind, 'lamp') ? 0.5 : 0;
  }
  get low() { const { act } = this.mind.intent; return act === 'sleep' || act === 'hide' || act === 'freeze' || act === 'brood' || act === 'bow'; }
  get courting() { return !this.dead && this.mind.intent.act === 'court' && this.mind.intent.to === null; }
  get offer() { return null; }
  get sign() { return this.dead || this.stun > 0 ? null : signOf(this.mind.intent.act); }
  get held(): Item | null { return this.being.carry; }
  zones() { return NONE; }

  // ------------------------------------------------------------------ segurar e ser segurado

  get jaw() { return jawOf(this.being); }
  get wriggle() { return this.dead || this.stun > 0 || this.mind.intent.act !== 'struggle' ? 0 : 0.8 * (1 - lack(this.being) * 0.4); }
  freed() {}
  slipped(who: Life) {
    this.cool = max(this.cool, 0.7);
    this.mind.slipped(who, this.field.time);
  }
  private clutch() {
    const { field, grip } = this;
    const { hold, who } = this.mind.intent;
    if (grip) { if (!hold || who?.life !== grip) field.release(this); return; }
    if (hold && who && gapOf(this, who.life) <= GRIP.reach + 4 && field.lives.includes(who.life as Ghost)) field.clasp(this, who.life as Ghost);
  }

  // ------------------------------------------------------------------ viver

  /** O tamanho muda só quando ele cresce. */
  private measure() {
    const { kind, size, heft } = this.being;
    this.half = SPECIES[kind].half * size * heft;
    this.tall = SPECIES[kind].tall * size;
    this.mass = massOf(this.being);
  }

  turn(dt: number) {
    const { being, field, mind } = this;
    if (being.grown < 1) this.measure();
    if (this.dead) {
      this.vx = this.vy = this.noise = 0;
      if (rot(being, dt)) field.vanish(this);
      return;
    }
    this.stun = max(0, this.stun - dt);
    this.hot = max(0, this.hot - dt);
    this.noise = 0;
    field.think(mind, SPECIES[being.kind].legs, dt);
    if (mind.says) { field.say(this, mind.says); mind.says = null; }
    if (this.badge.clan !== being.pack) this.badge = badgeOf(being);
    burn(being, dt, mind.asleep, mind.chill);
    if (!this.hot) mend(being, fullLife(being), dt, mind.asleep ? 160 : 420);
    if (this.stun > dt) { this.vx = this.vy = 0; return; }
    this.clutch();
    this.board();
    if (this.steed) {
      this.snack(dt);
      if (mind.intent.strike) this.strike(dt); else this.cool = max(-1, this.cool - dt);
      return;
    }
    if (this.move(dt)) return;
    this.feed(dt);
    this.snack(dt);
    this.offerings();
    this.woo(dt);
    if (mind.intent.strike) this.strike(dt);
    else this.cool = max(-1, this.cool - dt);
    if (has(being.kind, 'calm') && field.random() < 0.5) field.call({ from: this, kind: 'calm', about: null, x: this.x, y: this.y, far: 150 });
  }

  /** Em linha reta até onde a cabeça quer, na velocidade que o corpo dele tem agora. Verdadeiro se saiu da sala. */
  private move(dt: number): boolean {
    const { being, field } = this;
    const s = SPECIES[being.kind];
    // Montado por alguém de confiança, vai aonde ele quer ir.
    const intent = this.rider && this.mind.intent.act === 'carry' ? this.rider.mind.intent : this.mind.intent;
    const { to, exit } = intent;
    this.vx = this.vy = 0;
    if (to && !has(being.kind, 'rooted')) {
      const [walk, run] = [s.walk * being.swift * (0.7 + 0.3 * being.size), s.run * being.swift];
      // O caminho de verdade dá voltas, e quem está fraco para no meio.
      const load = loadOf(this.grip, this.captor);
      // De longe, o bote da fuga do pinguim é só um pouco mais de chão.
      const speed = (1 - (being.weakness ?? 0) * 0.55) * strideSpeed(intent, walk, run) * ((being.snaggedUntil ?? 0) > field.time ? 0.44 : 1) * (being.kind === 'penguin' && intent.act === 'flee' ? 1.12 : 1) * pace(being) * gait(being) * burden(this.mass, load);
      const [dx, dy] = [to.x - this.x, to.y - this.foot];
      const d = hypot(dx, dy);
      const go = min(d, speed * 0.72 * dt);
      if (d > 0.5) {
        this.x += (dx / d) * go;
        this.y += (dy / d) * go;
        [this.vx, this.vy] = [(dx / d) * speed * min(1, go / (speed * 0.72 * dt)), (dy / d) * speed * 0.4 * min(1, go / (speed * 0.72 * dt))];
        if ((intent.act === 'back' || intent.act === 'bow') && intent.face) this.facing = intent.face.x < this.x ? -1 : 1;
        else if (abs(dx) > 4) this.facing = dx < 0 ? -1 : 1;
        this.mode = this.modeAt(to);
        const effort = EFFORT[this.mode];
        const hard = clamp(speed / max(30, run), 0, 1.4);
        if (effort && hard > 0.08) spend(being, effort, hard ** 1.4 * (go / (speed * 0.72)));
        if (load) spend(being, 'push', min(1.4, load / this.mass) * (go / (speed * 0.72)));
        this.noise = clamp((speed / 260) * min(1.4, 0.4 + massOf(being) / 10));
      }
      if (exit?.to && hypot(exit.x - this.x, exit.y - this.foot) < 30 + this.half) { field.leave(this, exit); return true; }
    } else {
      if (intent.face && abs(intent.face.x - this.x) > 6) this.facing = intent.face.x < this.x ? -1 : 1;
      this.mode = this.modeAt(null);
    }
    const { thing } = intent;
    if (this.rider) return false;
    if (thing && intent.act === 'fetch' && hypot(thing.x - this.x, thing.y - this.foot) < this.half + 14 && field.take(thing, this)) {
      const rest = pocket(being, thing.item);
      if (rest) field.drop(rest, this.x, this.foot, 0, 0, being.id).still = true;
      this.mind.gained(field.time);
    }
    return false;
  }
  private modeAt(to: { x: number; y: number } | null): Mode {
    const { legs, rest } = SPECIES[this.being.kind];
    if (legs.swim === 'only') return 'swim';
    const at = this.field.near(this.x, this.foot);
    const near = abs(at.x - this.x) + abs(at.y - this.foot) < 60 ? at : null;
    // Quem não sabe nadar dá a volta.
    if (legs.swim !== 'no' && (near?.kind === 'deep' || (near?.kind === 'water' && near.wet))) return 'swim';
    if (legs.fly && harmOf(this.being, 'wing') < BROKEN && (to ? hypot(to.x - this.x, to.y - this.foot) > 90 : rest === 'fly' && !this.mind.asleep)) return 'fly';
    return near?.kind === 'roof' && legs.walls ? 'cling' : 'ground';
  }

  private feed(dt: number) {
    const { being, mind } = this;
    const { act, who, field, to } = mind.intent;
    if (to) return;
    if (act === 'graze' && field) {
      // Parte do tempo levanta a cabeça e olha em volta.
      graze(being, dt * 0.7, field.lush);
      field.lush = max(0, field.lush - dt * 0.7 * 0.006 * massOf(being) ** 0.5);
    } else if (act === 'eat' && who?.life.dead && gapOf(this, who.life) < 14) {
      this.noise = 0.3;
      eat(being, (who.life as Ghost).being, dt * 0.7);
    } else if (act === 'pick') {
      const { fruit, thing } = mind.intent;
      const got = fruit && fruit.ripe >= 1 ? this.field.pluck(fruit) : thing && this.field.take(thing, this) ? thing.item : null;
      if (!got) return;
      if (being.carry) this.field.drop(being.carry, this.x, this.floor(), 0, 0, being.id).still = true;
      being.carry = got;
      this.savoring = 2;
      mind.treated(got);
    } else if (act === 'tear' && who?.life.dead && gapOf(this, who.life) < 14) {
      const piece = isFood(being.carry) ? null : tear(being, (who.life as Ghost).being);
      if (piece) {
        if (being.carry) this.field.drop(being.carry, this.x, this.floor(), 0, 0, being.id).still = true;
        being.carry = piece;
      }
      mind.treated();
    }
  }
  /** Entrega o que leva a quem está na frente, ou larga. */
  private offerings() {
    const { being, mind, field } = this;
    if (mind.hands) {
      mind.hands = false;
      const o = mind.intent.who?.life as Ghost | undefined;
      const { carry } = being;
      if (o && carry && !o.dead && gapOf(this, o) < 16) {
        const taken = o.receive(carry, this);
        if (taken) being.carry = null;
        mind.given(taken, field.time);
      }
    }
    if (mind.sheds) {
      mind.sheds = false;
      if (being.carry) { const t = field.drop(being.carry, this.x, this.floor(), 0, 0, being.id); t.still = true; being.carry = null; }
    }
  }
  /** O que ganhou de comer, come com calma. */
  private snack(dt: number) {
    const { being, mind } = this;
    const { carry } = being;
    if (!isFood(carry) || !mind.peckish(carry)) { this.savoring = 0; return; }
    if ((this.savoring += dt) < 2.5) return;
    this.savoring = 0;
    const done = savor(being, carry);
    mind.ate(carry);
    if (done) being.carry = null;
  }
  private savoring = 0;

  /** Dançar, aceitar-se, pôr os ovos: igual a quem está perto. */
  private woo(dt: number) {
    const { being, field, mind } = this;
    const { act, who } = mind.intent;
    const { brood } = SPECIES[being.kind];
    if (mind.lays) {
      mind.lays = false;
      if (!being.brood && ripe(being) && brood?.way === 'bud') bud(being, field.time, field.random);
      if (being.brood && field.time >= being.brood.due) {
        if (!being.pack && brood!.way !== 'bud') {
          being.pack = field.realm?.next() ?? being.id;
          this.badge = badgeOf(being);
          for (const g of being.brood.eggs) g.pack = being.pack;
        }
        field.lay(being, this.x, this.foot);
      }
      return;
    }
    const o = act === 'court' && who?.life.courting && who.gap < 28 ? (who.life as Ghost) : null;
    if (!o || o.badge.kind !== being.kind) { this.dance = max(0, this.dance - dt); return; }
    this.dance += dt;
    if (this.dance < 3.4 || !ripe(o.being) || !ripe(being)) return;
    this.dance = 0;
    wed(being, o.being, field.time, field.random);
    for (const [a, b] of [[being, o.being], [o.being, being]] as const) feel(a, b.id, { like: 0.5, fear: -1 }, field.time);
  }

  /** Está num buraco em que o outro não cabe? */
  sheltered(from: Being) {
    if (!snug(from.kind)) return false;
    const h = this.field.near(this.x, this.foot);
    return (h.kind === 'hollow' || h.kind === 'burrow') && hypot(h.x - this.x, h.y - this.foot) < 30;
  }

  // ------------------------------------------------------------------ golpes

  /** Os golpes que couberem neste passo, com o mesmo aviso, a mesma força e o mesmo descanso. */
  private strike(dt: number) {
    const { being, field, mind } = this;
    this.cool -= dt * (1 - (being.weakness ?? 0) * 0.55);
    for (let k = 0; k < 3 && this.cool <= 0 && !this.dead; k++) {
      const { who, act } = mind.intent;
      const o = who?.life as Ghost | undefined;
      if (!o || o.dead || !field.lives.includes(o)) return;
      const a = this.choose(gapOf(this, o));
      if (!a) return;
      // Num buraco em que não cabe, o caçador só fica do lado de fora.
      if (a.by !== 'shot' && o.sheltered(being)) { mind.balked(); return; }
      this.cool += 0.58 + a.act + (a.rest + (0.2 + field.random() * 0.9) * (1.35 - being.temper.fierce * 0.7)) / pace(being);
      spend(being, 'strike', a.dash > 150 ? 1.6 : 1);
      this.noise = 0.8;
      // O outro já ia embora, e a briga era só para isso.
      if (act !== 'hunt' && who!.yields && field.random() < 0.8) continue;
      this.struckAt = field.time;
      const away = hypot(o.vx, o.vy) / max(40, SPECIES[being.kind].run * being.swift);
      const aim = (a.by === 'shot' ? 0.42 : a.kind === 'charge' || a.kind === 'dive' || a.kind === 'leap' ? 0.46 : 0.6) * (o.stunned || o.low ? 1.35 : 1) * (1 - min(0.6, away * 0.45));
      if (field.random() > aim) { mind.struckOut(false, field.time); continue; }
      const did = o.take({ from: this, hurt: hurtOf(being, a), x: o.x, y: o.y, angle: o.x < this.x ? PI : 0, push: abs(a.push), edge: (a.kind === 'spear' || a.kind === 'leap' && being.kind === 'penguin') && being.spear ? edgeOf(being.spear.tip) : undefined, how: a.by === 'shot' ? 'shot' : a.by === 'ground' ? 'quake' : a.kind === 'spear' && being.spear ? 'spear' : 'body', kind: a.kind, shot: a.shot });
      if (did === 'parry') { this.stun = 0.5; mind.struckOut(false, field.time); return; }
      mind.struckOut(did === 'hit', field.time);
      if (did === 'miss') continue;
      field.fought(this, o);
      if (o.dead) mind.won(this.x, this.foot, field.time);
      if (!this.grip && (a.by === 'mouth' || a.by === 'hand') && a.kind !== 'spear' && mind.seizes(o)) field.clasp(this, o);
      if (o.dead) return;
    }
  }
  private choose(gap: number): Attack | null {
    const { being, field } = this;
    let best: Attack | null = null;
    let top = 0;
    for (const a of blowsOf(being)) {
      if (a.in && !a.in.includes(this.mode)) continue;
      if (gap > a.far * (0.5 + 0.5 * being.size) + 10) continue;
      const harm = lame(being, a);
      const score = a.odds * (0.55 + field.random() * 0.9) * (harm === BROKEN ? 0.25 : 1);
      if (score > top) [best, top] = [a, score];
    }
    return best;
  }

  take(b: Blow): Outcome {
    const { being, field, mind } = this;
    if (this.dead) return 'miss';
    // O pinguim atento gira a lança a tempo, de vez em quando.
    if (being.kind === 'penguin' && being.spear && b.how !== 'quake' && this.stun <= 0 && !mind.asleep && field.random() < parries(being)) return 'parry';
    const part = b.how === 'quake' ? 'leg' : b.how !== 'burn' && field.random() < SPECIES[being.kind].shell ? 'shell' : b.part ?? pick(field.random, PARTS[being.kind] ??= partsOf(being));
    const known = b.from ? mind.tracks.get(b.from.badge.id) : null;
    const dodged = b.how === 'body' && b.from !== null && b.from.weapon !== 'aimed' && !!known && known.sure > 0.5 && this.stun <= 0 && !this.captor && !mind.asleep && field.random() < slip(being, massOf(being), b.from.bulk, gait(being));
    const { share, weight } = suffer(being, felt(being, b.hurt, b.how, part, dodged), part, field.random, b.edge);
    this.hot = 8;
    this.noise = max(this.noise, 0.6);
    if (this.grip && weight > 0.12) field.release(this);
    if (b.edge === 'crush' && weight > 0.3 && field.random() < 0.55) this.stun = 1.1;
    else if (part === 'head' && weight > 0.7 && field.random() < 0.3) this.stun = 0.8;
    if (b.from) mind.struck(b.from, share, field.time);
    if (!b.from) being.ache = b.how;
    if (being.life <= 0) this.die(b.from);
    return 'hit';
  }

  die(by: Life | null) {
    const { being, field } = this;
    this.dead = true;
    this.stun = 0;
    being.life = 0;
    being.died = field.time;
    carcass(being);
    for (const item of leftovers(being, field.random)) {
      const at = precious(item) ? field.safePlace(item, this.x, this.floor()) : { x: this.x + (field.random() * 2 - 1) * 24, y: this.floor() };
      const t = field.drop(item, at.x, at.y, 0, 0, being.id);
      t.still = true;
    }
    field.realm?.died(this, by, field);
  }
  /** O chão conhecido mais próximo, para as coisas não ficarem no ar. */
  private floor() {
    let y = this.foot;
    let top = Infinity;
    for (const h of this.field.haunts) if (h.kind === 'floor' || h.kind === 'high' || h.kind === 'edge') {
      const d = abs(h.x - this.x) + max(0, this.foot - h.y) * 3 + max(0, h.y - this.foot) * 0.6;
      if (d < top) [y, top] = [h.y, d];
    }
    return y;
  }

  lost(who: Life, by: Haunt) { this.mind.lost(who, by, this.field.time); }
  saw(by: Life, who: Life) { this.mind.saw(by, who, this.field.time); }
  mark() {
    this.being.x = this.x;
    this.being.y = this.foot;
  }
  close() { this.mark(); }
  readonly astray = null;
  snatch(by: Life): Item | null {
    const { carry } = this.being;
    if (!carry) return null;
    this.being.carry = null;
    this.mind.struck(by, 0.1, this.field.time);
    return carry;
  }
  receive(item: Item, by: Life): boolean {
    const { being } = this;
    if (this.dead || being.carry || !this.mind.wants(item, by)) return false;
    being.carry = item;
    this.mind.pleased(by, 0.3 + being.temper.greedy * 0.25, this.field.time);
    return true;
  }
}


const PARTS: Partial<Record<Being['kind'], readonly Part[]>> = {};
/** Em que partes um golpe costuma pegar, conforme o corpo: tirado dos golpes e do jeito de andar dele. */
function partsOf(b: Being): readonly Part[] {
  const s = SPECIES[b.kind];
  const out: Part[] = ['body', 'body', 'body', 'head'];
  if (s.legs.swim !== 'only' && !has(b.kind, 'rooted')) out.push('leg');
  if (s.legs.fly) out.push('wing', 'wing');
  if (s.attacks.some((a) => a.by === 'tail') || s.legs.swim === 'only') out.push('tail');
  if (s.attacks.some((a) => a.by === 'hand')) out.push('arm');
  return out;
}
