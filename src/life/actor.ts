import { edgeOf } from '../relics';
import { mime } from './language';
import { preparedShot } from './shots';
import { hypot } from '../fast';
import { Spin } from './spin';
import { pack } from '../paint/surface';
import { drawItem } from '../goods';
import { isFood, type Item } from '../items';
import { pelting } from './climate';
import type { Shape } from '../debris';
import { BROKEN, Dizziness, HURT, Pain, STUN, type Harm } from '../living';
import { warning } from '../pace';
import type { Screen } from '../screen';
import { chance } from '../world/random';
import { Pulse, bloodOf, ribbed, signsOf, type Signs } from './signs';
import { badgeOf, ebb, feel, fullLife, harmOf, massOf, pocket, reigns, type Badge, type Being } from './being';
import { bud, ripe, wed } from './brood';
import { felt, gait, hurtOf, jawOf, lame, leftovers, slip, stoopOf, suffer } from './blows';
import { Body } from './body';
import { crumbs } from '../paint/meat';
import { FRUITS } from '../world/fruits';
import { SOULS } from '../souls';
import { GRIP, burden, hold as spotOn, loadOf } from './grip';
import { HUNGER, burn, carcass, eat, graze, lack, mend, pace, rot, savor, spend, springOf, tear, type Effort } from './hunger';
import { Ink } from './ink';
import { gapOf, type Blow, type Haunt, type Life, type Outcome, type Weapon } from './life';
import type { Peer, Reins } from './ground';
import { Mind, bristles, rides, signOf, type Mood, type Pose } from './mind';
import type { Mode, Puppet, Rig, Strike } from './puppet';
import { carve, closest, meets, type Box } from './mold';
import { around, clamp, ease, ground, wrap, type Part, type Zone } from './rig';
import { SPECIES, has, type Attack, type Species } from './species';
import type { Dweller, Outward, Stage, Threat } from './stage';

/** Um golpe em andamento. */
export interface Swing { attack: Attack; phase: Strike['phase']; age: number; time: number; angle: number; at: Life; done: Set<Life>; shots: number; landed: boolean; x: number; y: number }

const { abs, cos, max, min, sign, sin, sqrt, PI } = Math;
const POSES: readonly (keyof Pose)[] = ['crouch', 'raise', 'fear', 'open', 'lie', 'rear', 'stretch', 'shake', 'scratch', 'preen', 'beat'];
/** O que se mexer custa, em cada jeito de andar; caindo, nada. */
const EFFORT: Partial<Record<Mode, Effort>> = { ground: 'run', climb: 'climb', cling: 'crawl', swim: 'swim', fly: 'fly', burrow: 'dig' };
/** As três estrelas de quem está tonto. */
const STAR = '#ffe27a';

/** Um bicho com corpo: junta o indivíduo, o corpo que anda, o desenho e a cabeça. */
export class Actor implements Dweller {
  readonly s: Species;
  readonly rig: Rig;
  readonly body: Body;
  readonly mind: Mind;
  readonly p: Puppet;
  half = 0;
  tall = 0;
  dead = false;
  noise = 0;
  /** Quanto se mistura com o fundo. */
  camo = 0;
  swing: Swing | null = null;
  stun = 0;
  flash = 0;
  /** Quem tem na boca ou na mão, e quem o tem. */
  grip: Dweller | null = null;
  captor: Dweller | null = null;
  steed: Dweller | null = null;
  rider: Dweller | null = null;
  readonly reins = null;
  /** Segundos sem poder sumir, cavar ou arrancar de novo. */
  protected trick = 0;
  /** Sumido, no meio de um salto pela sombra. */
  protected gone = 0;
  protected cool = 0.5;
  private think = 0;
  private lapse = 0;
  private acc = 0;
  protected wet = 0;
  protected air = 1;
  protected still = 0;
  protected hot = 0;
  protected burnt: { color: number; left: number } | null = null;
  protected readonly dizzy = new Dizziness();
  protected readonly pain = new Pain();
  private seenSpear: object | null = null;
  protected zoned = -1;
  protected boxes: Zone[] = [];
  /** As caixas como o desenho as dá, sem o giro. */
  private raw: Zone[] = [];
  /** O corpo ponto a ponto, como está desenhado, e até onde ele ia da última vez, a partir do meio. */
  private flesh: Zone[] = [];
  private fleshed = -99;
  private span: Box | null = null;
  private spin = new Spin(1);
  protected full = 1;
  mass = 1;
  badge: Badge;
  /** Quanto o corpo mostra fraqueza, venha ela de onde vier. */
  stoop = 0;
  /** O que o corpo mostra de como está, e o ritmo das fisgadas. */
  signs: Signs = { gore: 0, gaunt: 0, ebb: 0, lack: 0 };
  get gore() { return this.dead ? 0 : this.signs.gore; }
  get gaunt() { return this.dead ? 0 : this.signs.gaunt; }
  protected readonly pulse = new Pulse();
  /** Parado para tomar fôlego: segundos que faltam, e até a próxima pausa. */
  protected pant = 0;
  private wind = 4;
  private leapt = false;
  private kicked = 0;
  protected chew = 0;

  /** `mind`: a cabeça que ele já tinha longe daqui, com tudo de que se lembra. */
  constructor(readonly being: Being, readonly stage: Stage, x: number, y: number, mind?: Mind) {
    const s = (this.s = SPECIES[being.kind]);
    this.badge = badgeOf(being);
    this.rig = this.wear();
    this.body = new Body(stage, s.legs, s.half, s.tall);
    this.resize();
    this.mind = mind?.attach(this) ?? new Mind(this, stage.random);
    const land = stage.land;
    const wet = land.water(x, y) !== null;
    this.body.place(x, y, s.legs.swim === 'only' || (wet && s.legs.swim !== 'no') ? 'swim' : s.rest === 'fly' && land.floor(x, 4, y - 12, y + 40) === null ? 'fly' : 'ground');
    if (this.body.mode === 'fly' && !land.solid(x, y - 24 - s.tall)) this.body.y -= 20;
    this.body.facing = chance(being.seed, 4) < 0.5 ? -1 : 1;
    this.spin = new Spin(this.body.facing);
    this.think = stage.random() * 0.2;
    this.p = {
      x, y, vx: 0, vy: 0, facing: this.body.facing, mode: this.body.mode, land, size: being.size, heft: being.heft, time: chance(being.seed, 5) * 50, seed: being.seed & 0xffff, nx: 0, ny: -1,
      crouch: 0, bow: 0, raise: 0, fear: 0, open: 0, lie: 0, rear: 0, stretch: 0, shake: 0, scratch: 0, preen: 0, wall: 0, roof: 99, look: null, strike: null, stun: 0, dead: false, wince: 0, harm: {}, scars: being.scars, wet: 0, wind: 0, trait: being.trait, beat: 0, life: 1,
    };
    this.limbs();
    if (being.died !== null) {
      this.dead = this.p.dead = true;
      this.still = 9;
      this.inert();
      // Morreu longe, voando ou nadando: já está no chão ou à tona quando alguém o vê.
      const { body } = this;
      if (body.awash) for (let k = 0; k < 900 && !body.float(1 / 20); k++);
      else { const y = land.floor(body.cx, 4, body.cy, land.height); if (y !== null) body.place(body.cx, y, 'ground'); else { body.fall(); this.still = 0; } }
    }
    this.sync(1 / 60);
    this.rig.settle(this.p);
    // Quem já estava caído chega assentado; os outros, já com a boca e a mão no lugar.
    this.surround();
    for (let k = this.dead ? 70 : 1; k > 0; k--) this.rig.update(1 / 60, this.p);
  }

  /** O desenho que este indivíduo veste. */
  protected wear(): Rig {
    return this.s.rig(this.being.coat, this.being.seed, this.being.build);
  }
  /** Os golpes que sabe dar agora. */
  protected get attacks(): readonly Attack[] {
    return this.s.attacks;
  }

  /** O corpo do tamanho que o indivíduo tem agora: os filhotes crescem. */
  private resize() {
    const { being, s, body } = this;
    this.sized = being.size;
    this.half = body.half = s.half * being.size * being.heft;
    this.tall = body.tall = s.tall * being.size;
    body.walk = s.walk * being.swift * (0.7 + 0.3 * being.size);
    body.run = s.run * being.swift;
    this.full = fullLife(being);
    this.mass = massOf(being);
  }
  private sized = 0;

  // ------------------------------------------------------------------ como os outros o veem

  get x() { return this.body.cx; }
  get y() { return this.body.cy; }
  get foot() { return this.body.foot; }
  get vx() { return this.body.vx; }
  get vy() { return this.body.vy; }
  get facing() { return this.body.facing; }
  get mode() { return this.body.mode; }
  get stunned() { return this.stun > 0; }
  get weapon(): Weapon {
    if (!has(this.being.kind, 'spear') || (this.being.limbs.arm ?? 0) >= 1) return 'none';
    const { act } = this.mind.intent;
    return this.swing ? 'aimed' : bristles(act) ? 'held' : 'back';
  }
  get display() {
    return this.dead || this.stunned || this.swing ? null : this.mind.warning(this.stage.time);
  }
  get gaze() {
    if (this.dead || this.p.lie > 0.6) return null;
    if (this.swing) return this.swing.angle;
    const { face } = this.mind.intent;
    return face ? Math.atan2(face.y - this.y, face.x - this.x) : this.facing > 0 ? 0 : PI;
  }
  get tense() { return this.dead ? 0 : this.swing ? 1 : clamp(max(this.p.raise, this.p.open * 1.4, this.grip && this.grip.wriggle > 0 ? 0.7 : 0), 0, 1); }
  get bulk() { return this.mass * (1 + this.p.raise * 0.4) * (1 - this.p.lie * 0.15) * (this.p.heft / this.being.heft); }
  get young() { return this.being.grown < 0.8; }
  get crowned() { return this.being.rank === 'king'; }
  get remains() { return this.dead ? this.being.flesh / HUNGER.flesh : 0; }
  get striking() { return this.swing?.phase ?? null; }
  get hidden() {
    if (this.body.tunnel || this.gone > 0) return 1;
    return max(this.camo * 0.94, has(this.being.kind, 'still') && this.p.lie > 0.5 && this.body.speed < 6 ? 0.75 : 0);
  }
  get glow() {
    let top = 0;
    for (const l of this.rig.lights ?? []) if (l.power > top) top = l.power;
    return min(1, top);
  }
  get low() { return this.p.lie > 0.5 || (this.p.crouch > 0.6 && !this.swing); }
  get offer(): Item | null { return null; }
  get sign() { return this.dead || this.stun > 0 ? null : signOf(this.mind.intent.act); }
  get courting() { return !this.dead && this.mind.intent.act === 'court' && this.mind.intent.to === null; }
  get held(): Item | null { return this.being.carry; }
  get lightsOn() { return this.dead ? [] : this.spin.lights(this.rig.lights ?? []); }
  /** Só barra a passagem quem é pesado ou está de briga; os outros saem do caminho. */
  get wall() {
    if (this.dead || this.coming || this.body.mode !== 'ground' || this.gone > 0 || this.tall > 46) return null;
    const { act } = this.mind.intent;
    if (this.mass < 3.4 && !bristles(act)) return null;
    const half = this.half * 0.8;
    return { x0: this.x - half, x1: this.x + half, y0: this.foot - this.tall * 0.86, y1: this.foot };
  }
  zones(near?: Box): readonly Zone[] {
    if (this.gone > 0) return [];
    // Uma vez por passo basta.
    if (this.zoned !== this.stage.ticks) {
      this.zoned = this.stage.ticks;
      this.raw = this.rig.zones(this.p);
      this.boxes = this.spin.zones(this.raw);
    }
    return near ? this.solid(near) : this.boxes;
  }
  private solid(near: Box): readonly Zone[] {
    const { ticks } = this.stage;
    if (this.fleshed !== ticks) {
      const { span } = this;
      if (span) {
        // Longe de onde se pergunta, não vale o trabalho de desenhar.
        const [l, t, r, b] = boundsOf(this.boxes);
        if (!meets(near, { x0: min(l, this.x + span.x0) - 10, x1: max(r, this.x + span.x1) + 10, y0: min(t, this.y + span.y0) - 10, y1: max(b, this.y + span.y1) + 10 })) return NONE;
      }
      // Os enormes custam a desenhar, e mudam devagar.
      if (!span || ticks - this.fleshed > ((span.x1 - span.x0) * (span.y1 - span.y0) > 16000 ? 2 : 0) || ticks < this.fleshed) {
        this.fleshed = ticks;
        MOLD.begin(this.x, this.y);
        this.rig.draw(MOLD, this.p);
        this.spin.warp(MOLD);
        this.measure(MOLD);
        this.flesh = carve(MOLD, this.boxes);
      }
    }
    return this.flesh;
  }
  private measure(ink: Ink) {
    const { x0, x1, y0, y1 } = ink.bounds;
    this.span = { x0: x0 - this.x, x1: x1 - this.x, y0: y0 - this.y, y1: y1 - this.y };
  }

  // ------------------------------------------------------------------ segurar e ser segurado

  get arm() {
    const at = this.rig.hand ?? this.rig.mouth;
    return { x: at.x, y: at.y, long: 3 };
  }
  get jaw() { return jawOf(this.being); }
  /** Debate-se aos arrancos, com a força que tem. */
  get wriggle() {
    if (this.dead || this.stun > 0 || this.mind.intent.act !== 'struggle') return 0;
    return (0.55 + 0.75 * max(0, sin(this.p.time * 5.3 + this.p.seed))) * (1 - lack(this.being) * 0.4);
  }
  tug(dx: number, dy: number, dvx: number, dvy: number) {
    this.still = 0;
    this.body.tug(dx, dy, dvx, dvy);
  }
  hoist() {
    this.body.fall();
  }
  freed(_by: Life, fought: boolean) {
    this.still = 0;
    if (!fought || this.dead) return;
    this.say('happy');
    this.stage.dust.burst(this.x, this.foot, 5, 60);
  }
  slipped(who: Life) {
    this.cool = max(this.cool, 0.7);
    this.mind.slipped(who, this.stage.time);
  }
  /** Segura quem a cabeça quer segurar, e larga quem ela já não quer. */
  private clutch() {
    const { stage, grip } = this;
    const { hold, who } = this.mind.intent;
    if (grip) { if (!hold || who?.life !== grip) stage.release(this); return; }
    if (!hold || !who || this.swing || gapOf(this, who.life) > GRIP.reach || !stage.lives.includes(who.life as Dweller)) return;
    // Só com a boca, ou a mão, virada para ele.
    const at = spotOn(who.life, this.arm);
    if (hypot(at.x - this.arm.x, at.y - this.arm.y) < GRIP.tear * 0.8 && stage.clasp(this, who.life as Dweller)) stage.fx.sound('turn', this.x, this.y, 0.35, 0.8);
  }

  // ------------------------------------------------------------------ passar de uma sala a outra

  /** O corpo passa inteiro pela passagem, da cabeça ao rabo, em vez de sumir na beira. */
  private way: { out: Outward; speed: number; left: number } | null = null;
  /** Quem chega: o quanto o corpo ainda está para fora de onde pisa. */
  private off = { x: 0, y: 0 };
  /** Do passo de quem atravessa: nem devagar demais para o tamanho, nem mais devagar do que já vinha. */
  private stridePast(long: number, secs: number) {
    const { body } = this;
    return max(hypot(body.vx, body.vy), body.run * 0.55, 30, long / secs);
  }
  depart(out: Outward, behind?: Dweller) {
    if (this.dead && !behind) return false;
    this.swing = null;
    this.coming = false;
    this.off = { x: 0, y: 0 };
    const [l, t, r, b] = boundsOf(this.rig.zones(this.p));
    const speed = behind instanceof Actor && behind.way ? behind.way.speed : this.stridePast((out.x ? r - l : b - t) * 1.35 + 20, 1.6);
    this.way = { out, speed, left: 4.5 };
    return true;
  }
  pass(dt: number) {
    const { way, body, p, stage: { land } } = this;
    if (!way || (way.left -= dt) <= 0) return false;
    const { out, speed } = way;
    p.time += dt;
    body.vx = out.x * speed;
    body.vy = out.y * speed;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    if (out.x) body.facing = out.x > 0 ? 1 : -1;
    else {
      // Pelo teto ou pelo chão: primeiro para o meio da boca.
      body.x += (out.at.x - body.x) * ease(7, dt);
      if (body.mode === 'ground') body.mode = 'air';
    }
    if (out.x && body.mode === 'ground') body.y = ground(land, clamp(body.x, 2, land.width - 2), body.y, 8, 12);
    this.sync(dt);
    this.surround();
    this.rig.update(dt, p);
    const [l, t, r, b] = boundsOf(this.rig.zones(p));
    // O rabo e os fios vão além das caixas.
    const spare = (out.x ? r - l : b - t) * 0.35 + 6;
    return out.x ? (out.x > 0 ? l < out.edge + spare : r > out.edge - spare) : out.y > 0 ? t < out.edge + spare : b > out.edge - spare;
  }
  emerge(out: Outward) {
    const { body, p } = this;
    // Quem foi parar longe da passagem, por não caber ali, não veio por ela.
    if (this.dead || !(out.x || out.y) || hypot(out.at.x - this.x, out.at.y - this.foot) > 110 + this.half) return;
    body.facing = out.x > 0 ? -1 : out.x < 0 ? 1 : body.facing;
    this.spin = new Spin(body.facing);
    const [l, t, r, b] = boundsOf(this.rig.zones(p));
    // O rabo, a espada e os fios vão além das caixas.
    const spare = (out.x ? r - l : b - t) * 0.42 + 4;
    const x = out.x > 0 ? out.edge + max(p.x - l, r - p.x) + spare - p.x : out.x < 0 ? out.edge - max(r - p.x, p.x - l) - spare - p.x : out.at.x - p.x;
    const y = out.y > 0 ? out.edge - t + spare : out.y < 0 ? out.edge - b - spare : 0;
    this.off = { x, y };
    this.coming = true;
    this.way = { out, speed: this.stridePast(abs(x) + abs(y), 1.15), left: 3 };
    this.sync(0);
    this.zoned = -1;
    this.rig.settle(p);
    this.surround();
    this.rig.update(1 / 60, p);
  }
  private coming = false;
  /** Mais um passo para dentro: de cima ou de baixo, primeiro a altura, depois o lado. */
  private arrive(dt: number) {
    const { off, way, body } = this;
    let go = way!.speed * dt;
    for (const k of ['y', 'x'] as const) {
      const d = min(go, abs(off[k]));
      off[k] -= sign(off[k]) * d;
      go -= d;
    }
    body.halt();
    body.update(dt, 0, true);
    if ((way!.left -= dt) <= 0 || (abs(off.x) < 0.5 && abs(off.y) < 0.5)) { this.coming = false; this.way = null; this.off = { x: 0, y: 0 }; }
  }

  // ------------------------------------------------------------------ o passo

  step(dt: number) {
    // Metade dos passos do jogador: os corpos são muitos.
    this.acc += dt;
    if ((this.stage.ticks + this.being.id) & 1) return;
    const d = this.acc;
    this.acc = 0;
    this.tick(d);
  }

  protected tick(dt: number) {
    const { body, p, being, stage, mind, pain, s } = this;
    // Para o morto o tempo acabou: nada nele respira, pisca nem balança.
    if (!this.dead) p.time += dt;
    this.flash = max(0, this.flash - dt);
    this.noise = max(0, this.noise - dt * 2.2);
    if (this.dead) { this.lieDead(dt); return; }
    this.stun = max(0, this.stun - dt);
    this.cool -= dt * (1 - (being.weakness ?? 0) * 0.55);
    this.trick -= dt;
    this.hot = max(0, this.hot - dt);
    if (this.burnt && (this.burnt.left -= dt) <= 0) this.burnt = null;
    this.dizzy.update(dt);
    pain.update(dt);

    this.lapse += dt;
    if (this.lapse >= this.think) {
      stage.think(mind, s.legs, this.lapse);
      this.lapse = 0;
      this.think = 0.16 + stage.random() * 0.09;
      if (mind.says) { this.say(mind.says); mind.says = null; }
      if (this.badge.clan !== being.pack) this.badge = badgeOf(being);
      if (being.size > this.sized * 1.02) { this.resize(); p.size = being.size; }
    }

    const { intent } = mind;
    const free = this.stun <= 0;
    if (!free || this.swing?.at.rules?.(being.kind)) this.swing = null;
    this.clutch();
    this.board();
    if (this.coming) this.arrive(dt);
    else if (this.gone > 0) this.reappear(dt);
    else if (this.swing) this.strike(dt);
    else if (!free) { body.halt(); body.update(dt, 0, true); }
    else if (pain.flinch > 0 && body.mode === 'ground' && intent.act !== 'flee') {
      body.halt();
      body.update(dt, 0, true);
      p.fear = max(p.fear, 0.5);
    } else if (this.steed) this.perch();
    else {
      this.obey(dt);
      if (intent.strike && this.cool <= 0) this.pick();
    }
    this.gifts(dt);
    this.offerings();
    this.woo(dt);
    this.breathe(dt);
    if (body.tunnel && !stage.land.solid(body.x, body.y) && this.stun > 0) body.tunnel = false;

    this.toil(dt);
    this.ailing(dt);
    if (!this.hot) mend(being, this.full, dt, mind.asleep ? 160 : 420);

    this.sync(dt);
    this.surround();
    this.rig.update(dt, p);
    this.sounds();
  }

  /** Viver e se mexer gasta calorias; quando elas faltam, o corpo sente. */
  protected toil(dt: number) {
    const { being, body, s, mind } = this;
    burn(being, dt, mind.asleep, mind.chill);
    const effort = EFFORT[body.mode];
    const hard = clamp(body.speed / max(30, s.run * being.swift), 0, 1.4);
    if (effort && hard > 0.08) spend(being, effort, hard ** 1.4 * dt);
    if (body.jumping && !this.leapt) spend(being, 'jump');
    this.leapt = body.jumping;
    if (body.kicks !== this.kicked) { this.kicked = body.kicks; spend(being, 'jump'); }
    const load = loadOf(this.grip, this.captor) + (this.rider ? this.rider.mass * 0.4 : 0);
    if (load && body.speed > 6) spend(being, 'push', min(1.4, load / this.mass) * dt);
    body.grit = this.wriggle > 0 ? 1.35 : 1;
    const k = (1 - (being.weakness ?? 0) * 0.55) * pace(being) * burden(this.mass, load) * ((being.snaggedUntil ?? 0) > this.stage.time ? 0.44 : 1);
    body.spry = springOf(being);
    body.walk = s.walk * being.swift * (0.7 + 0.3 * being.size) * k;
    body.run = s.run * being.swift * k;
  }

  /** Come do que está na frente dele: um bocado de cada vez, e larga quando quiser. */
  protected feed(dt: number) {
    const { being, stage, rig } = this;
    const { intent } = this.mind;
    const { who, field } = intent;
    this.chew -= dt;
    this.savor(dt);
    if (intent.to) { this.fumble = 0; return; }
    if (intent.act === 'pick') { this.harvest(dt); return; }
    if (intent.act === 'tear') { this.rip(dt); return; }
    if (intent.act === 'graze' && field) {
      graze(being, dt, field.lush);
      field.lush = max(0, field.lush - dt * 0.006 * this.mass ** 0.5);
      if (this.chew > 0 || this.p.crouch < 0.5) return;
      this.chew = 0.9 + stage.random() * 0.8;
      stage.fx.sound('graze', this.x, this.foot, 0.16, clamp(1.5 - this.mass * 0.05, 0.6, 1.5));
      stage.dust.burst(rig.mouth.x, this.foot, 2, 24);
      return;
    }
    if (intent.act !== 'eat' || !who?.life.dead || this.p.crouch < 0.45) return;
    const prey = who.life as Dweller;
    if (gapOf(this, prey) > 9 || !eat(being, prey.being, dt)) return;
    if (this.chew > 0) return;
    this.chew = 0.42 + stage.random() * 0.4;
    this.noise = max(this.noise, 0.3);
    stage.fx.sound('chew', this.x, this.y, 0.3, clamp(1.4 - this.mass * 0.04, 0.55, 1.4));
    stage.dust.spark(clamp(rig.mouth.x, prey.x - prey.half, prey.x + prey.half), prey.y, 3, 46, -PI / 2, 1, crumbs({ type: 'meat', from: prey.being.kind, food: 1 }));
  }

  /** As viradas de saúde e as fisgadas aparecem no corpo inteiro: o que escorre, o que ronca, o alívio de quem melhora. */
  private ailing(dt: number) {
    const { being, stage, rig, pulse, body } = this;
    const { fx, dust } = stage;
    this.signs = signsOf(being);
    const asleep = this.mind.asleep;
    const beat = pulse.step(dt, this.signs, stage.random);
    const k = clamp(this.mass / 12, 0.1, 1);
    if (beat === 'hurt') {
      if (body.mode === 'ground') this.reel = max(this.reel, 0.35);
      this.say('hurt');
    } else if (beat === 'better') {
      // Sacode o corpo, como quem acorda de um mau tempo.
      this.relief = 0.5;
      if (!asleep && !this.swing) this.say('happy');
    } else if (beat === 'starve' || (beat === 'pang' && !asleep)) {
      fx.sound('purr', this.x, this.y, 0.1 + k * 0.14, clamp(0.72 - k * 0.3, 0.4, 0.75));
      if (ribbed(being)) dust.spark(rig.mouth.x, rig.mouth.y + 2, 2, 10, PI / 2, 0.5, '#cfe6ee');
    } else if (beat === 'ache') {
      if (!asleep && being.kind !== 'penguin' && stage.random() < 0.6) this.say('hurt');
    }
    this.relief = max(0, this.relief - dt);
  }
  private relief = 0;

  /** No fim das forças, o corpo falha sozinho: cambaleia no meio do passo, perde altura, geme baixo. */
  private falter(dt: number, dying: number) {
    const { body, stage } = this;
    this.reel = max(0, this.reel - dt);
    if (dying < 0.3 || this.reel > 0 || body.speed < 8 || stage.random() > dt * dying * 0.55) return;
    this.reel = 0.2 + stage.random() * 0.35 * dying;
    if (body.mode === 'fly') body.vy += 30 + dying * 50;
    else if (body.mode === 'ground') body.vx *= 0.35;
    if (stage.random() < 0.5) this.say('hurt');
  }
  private reel = 0;

  // ------------------------------------------------------------------ montar e ser montado

  /** O meio das costas, onde cabe alguém. */
  get seat() {
    const back = this.zones().reduce<Zone | null>((best, z) => (z.part === 'body' && (!best || z.x1 - z.x0 > best.x1 - best.x0) ? z : best), null);
    return back ? { x: (back.x0 + back.x1) / 2, y: back.y0 + 3 } : { x: this.x, y: this.foot - this.tall };
  }
  sit(x: number, foot: number, steed: Peer) {
    const { body, stage: { land } } = this;
    this.swept = land.solid(x, foot - 10) && !land.solid(body.x, body.y - 10);
    body.mode = 'ground';
    if (!this.swept) { body.x = x; body.y = foot; }
    [body.vx, body.vy] = [steed.vx, steed.vy];
  }
  alight(steed: Life, thrown: boolean) {
    this.body.spring((thrown ? 90 : 30) * -steed.facing, thrown ? -150 : -90);
    this.mind.walked(this.stage.time, thrown ? 120 : 40);
    this.stage.fx.sound('jump', this.x, this.y, 0.25);
  }
  private swept = false;
  /** Sobe em quem quer, e desce quando precisa dos pés no chão. */
  private board() {
    const { stage, mind } = this;
    if (this.steed && (this.swept || !rides(mind.intent.act))) stage.dismount(this);
    if (!mind.climbs) return;
    mind.climbs = false;
    const on = mind.intent.who?.life as Dweller | undefined;
    if (!on || gapOf(this, on) > 10 || !stage.lives.includes(on)) return;
    const up = stage.mount(this, on);
    mind.walked(stage.time, up ? 0 : 90);
    if (up) stage.fx.sound('land', this.x, this.y, 0.25, 1.2);
  }
  /** Nas costas do outro: olha para o que lhe interessa, e golpeia de lá. */
  private perch() {
    const { body, mind: { intent }, steed } = this;
    body.halt();
    body.facing = intent.face && abs(intent.face.x - this.x) > 12 ? (intent.face.x < this.x ? -1 : 1) : steed!.facing;
    if (intent.strike && this.cool <= 0) this.pick();
  }
  /** Levando alguém de mãos firmes: anda, nada ou voa para onde ele puxa. */
  private heed({ x, y }: Reins, dt: number) {
    const { body, s } = this;
    const { mode } = body;
    const run = body.run * (abs(x) > 0.05 ? x : 0);
    const k = (abs(run) > abs(body.vx) ? 300 : 420) * dt;
    const vx = body.vx + clamp(run - body.vx, -k, k);
    if (mode === 'ground' && y < -0.6 && this.hopped <= 0) {
      this.hopped = 0.5;
      if (s.legs.fly && harmOf(this.being, 'wing') < BROKEN) { body.takeoff(); return; }
      body.spring(vx, -Math.sqrt(1300 * max(24, s.legs.jump)));
      return;
    }
    this.hopped -= dt;
    if (mode === 'fly' && y > 0.6 && body.settle(dt)) return;
    const float = mode === 'fly' || mode === 'swim';
    body.rush(dt, vx, float ? body.vy + clamp(y * body.run * 0.8 - body.vy, -k, k) : 0);
  }
  private hopped = 0;

  /** Leva o corpo aonde a cabeça quer: a dele ou, se carrega alguém de confiança, a de quem está montado. */
  protected obey(dt: number) {
    const { body, stage, s, being, rider } = this;
    const carry = rider && this.mind.intent.act === 'carry';
    if (carry && rider.reins) { this.heed(rider.reins, dt); return; }
    const intent = carry && rider.mind ? rider.mind.intent : this.mind.intent;
    const haste = intent.haste;
    // Sem reserva, a corrida não rende: para de tempos em tempos, até fugindo.
    const dying = ebb(being);
    const weak = max(lack(being), dying * 0.85);
    if (this.pant > 0) this.pant -= dt;
    else if (weak && intent.to && haste > 0.12 && (this.wind -= dt * (0.4 + haste)) <= 0) {
      this.pant = (0.4 + stage.random() * 0.9) * (0.5 + weak) * (intent.act === 'flee' ? 0.5 : 1);
      this.wind = 2.4 + stage.random() * 4 * (1.2 - weak);
    }
    this.falter(dt, dying);
    if (intent.to && this.pant <= 0 && this.reel <= 0) body.go(intent.to.x, intent.to.y);
    else body.halt();
    const lazy = intent.pose.lie > 0.5 || intent.act === 'sleep' || (s.rest === 'ground' && !intent.to);
    if (body.mode === 'fly' && !intent.to && lazy && body.settle(dt)) { /* pousou */ }
    if (body.mode === 'ground' && s.rest === 'fly' && !lazy && !intent.to && s.legs.fly && this.trick < 0 && stage.random() < dt * 0.2) body.takeoff();
    // Sem para onde ir, vira-se para o que lhe interessa.
    if (!intent.to && intent.face && body.mode !== 'cling' && abs(intent.face.x - body.cx) > 6) body.facing = intent.face.x < body.cx ? -1 : 1;
    body.update(dt, intent);
    if ((intent.act === 'back' || intent.act === 'bow') && intent.face && body.mode === 'ground') {
      body.facing = intent.face.x < body.cx ? -1 : 1;
    }
    const { exit } = intent;
    // Num túnel ninguém entra de passagem: primeiro insiste um pouco na boca.
    const at = !!exit?.to && this.near(exit);
    this.insists = at && exit.kind === 'burrow' ? this.insists + dt : 0;
    if (at && (exit.kind !== 'burrow' || this.insists > 0.45)) stage.leave(this, exit);
    if (carry) {
      // Não há caminho para quem o leva: o outro desce e vai a pé.
      if (body.lost) { body.lost = false; stage.dismount(rider); }
      return;
    }
    this.groomed(dt);
    this.feed(dt);
    if (body.lost && intent.act !== 'flee') this.mind.balked();
    const { thing } = intent;
    if (thing && intent.act === 'fetch' && hypot(thing.x - this.x, thing.y - this.foot) < this.half + 12 && stage.take(thing, this)) {
      const rest = pocket(being, thing.item);
      if (rest) stage.drop(rest, this.x, this.y, 0, -40, being.id);
      this.say('happy');
      this.mind.gained(stage.time);
    }
  }
  /** O que sobra no ar de quem se lava, se coça ou pula por pular. */
  private groomed(dt: number) {
    const { mind, body, stage, p } = this;
    if (mind.skips) { mind.skips = false; if (body.mode === 'ground' && this.s.legs.jump) body.spring(body.facing * 24, -70 - Math.min(70, this.s.legs.jump)); }
    const washing = mind.intent.act === 'wash' && !mind.intent.to;
    const often = Math.min(2, 0.6 + this.half / 12);
    if (p.shake > 0.5 && (washing || this.wet > 0.25) && stage.random() < dt * 11 * often) {
      const line = stage.land.water(body.x, body.y);
      if (line !== null) stage.dust.splash(this.x + (stage.random() - 0.5) * this.half * 2, line, 3, 46);
      else if (this.wet > 0.1 || (pelting(stage.sky) > 0.25 && !stage.roofed(this.x, this.y))) stage.dust.spark(this.x, this.y, 2, 62, -PI / 2, 1.3, '#d8f2ff');
      else stage.dust.burst(this.x, this.foot, 2, 34);
      if (stage.random() < 0.16) stage.fx.sound(line !== null ? 'splash' : 'step', this.x, this.y, 0.14, 1.25);
    } else if (p.scratch > 0.6 && body.mode === 'ground' && !mind.intent.to && stage.random() < dt * 2.4 * often) stage.dust.burst(this.x - body.facing * this.half * 0.5, this.foot, 1, 20);
  }
  /** Há quanto tempo está na boca de um túnel, querendo entrar. */
  private insists = 0;
  protected near(exit: Haunt) {
    const [dx, dy] = [abs(exit.x - this.x), abs(exit.y - this.foot)];
    // Num buraco do teto ou do chão, vale a boca inteira: quem vai pela parede dele já chegou.
    if (exit.kind === 'door' && exit.x > 10 && exit.x < this.stage.land.width - 10) return dx < exit.wide / 2 + 14 + this.half && dy < 34 + this.half;
    return exit.kind === 'burrow' ? dx < 14 && dy < 16 : dx < 18 + this.half && dy < 34 + this.half;
  }

  // ------------------------------------------------------------------ golpes

  protected reach(a: Attack) {
    return a.far * (0.5 + 0.5 * this.being.size) + (a.by === 'body' || a.by === 'mouth' ? 2 : 0);
  }

  /** O golpe que melhor serve agora: pela distância, pela altura e pelo que ainda está inteiro. */
  protected pick() {
    const { who } = this.mind.intent;
    const { body, stage } = this;
    if (!who || who.life.dead || who.life.rules?.(this.being.kind) || !stage.lives.includes(who.life as Dweller)) return;
    const o = who.life;
    const gap = gapOf(this, o);
    const [dx, dy] = [o.x - this.x, o.y - this.y];
    let best: Attack | null = null;
    let top = 0;
    let crossed = false;
    for (const a of this.attacks) {
      if (a.in ? !a.in.includes(body.mode) : body.mode === 'climb') continue;
      if (gap < a.near * 0.9 || gap > this.reach(a)) continue;
      // Curvado, não tem espaço para investir nem para erguer as mãos: sobra o golpe rente ao chão.
      if (body.bow > 0.35 && (a.kind === 'charge' || a.by === 'ground' || a.kind === 'leap')) continue;
      const level = abs(dy) < (this.tall + o.tall) / 2 + 8;
      if (body.mode === 'ground' && !level && a.by !== 'shot' && a.kind !== 'leap' && a.by !== 'hand') continue;
      if ((a.kind === 'charge' || a.by === 'ground') && (body.mode === 'ground' ? abs(o.foot - body.foot) > 16 && !(a.by === 'ground' && this.underfoot(a, o)) : body.mode !== 'swim')) continue;
      // A pancada no chão não chega a quem está no ar, na parede ou fundo na água.
      if (a.by === 'ground' && o.mode !== 'ground' && !this.underfoot(a, o)) continue;
      if (a.kind === 'leap' && (dy < -90 || body.tunnel === false && body.mode === 'swim')) continue;
      if (a.kind === 'dive' && dy < 6) continue;
      if (a.by === 'shot' && !stage.clear(this.x, this.y, o.x, o.y)) continue;
      if (this.crowds(a, o)) { crossed = true; continue; }
      const harm = lame(this.being, a);
      const score = a.odds * (0.55 + stage.random() * 0.9) * (harm === BROKEN ? 0.25 : harm === HURT ? 0.75 : 1) * 0.55 ** (this.vain.get(a) ?? 0);
      if (score > top) [best, top] = [a, score];
    }
    if (!best) { if (crossed) { this.cool = 0.25; this.mind.crossed(stage.time); } return; }
    this.swing = { attack: best, phase: 'warn', age: 0, time: warning(stage.random), angle: Math.atan2(dy, dx), at: o, done: new Set(), shots: 0, landed: false, x: this.x, y: this.y };
    if (body.tunnel) this.surface(o);
  }

  /** Golpes que erraram várias vezes seguidas: ele percebe e tenta outro. */
  private vain = new Map<Attack, number>();
  /** Rente ao pé que bate, boiando: a pancada na água o pega como a do chão. */
  private underfoot(a: Attack, o: Life) {
    const r = a.r * (0.5 + 0.5 * this.being.size);
    return o.mode === 'swim' && o.y - o.tall / 2 < this.foot + 16 && o.foot > this.foot - max(12, this.tall * 0.6) && abs(o.x - this.x) < this.half + 10 + r;
  }

  /** Com este golpe, pegaria um dos seus: na linha do tiro ou da investida, ou perto demais da pancada no chão. */
  private crowds(a: Attack, o: Life): boolean {
    const shot = a.by === 'shot';
    const quake = a.by === 'ground';
    if (!shot && !quake && a.kind !== 'charge' && a.kind !== 'leap' && a.kind !== 'dive') return false;
    const [dx, dy] = [o.x - this.x, o.y - this.y];
    const d = hypot(dx, dy) || 1;
    for (const l of this.stage.lives) {
      if (l === this || l === o || l === this.rider || l === this.steed || !this.mind.spares(l)) continue;
      const [ox, oy] = [l.x - this.x, l.y - this.y];
      if (quake) { if (hypot(ox - sign(dx) * 10, oy) < a.r * (0.5 + 0.5 * this.being.size) + l.half) return true; continue; }
      const along = (ox * dx + oy * dy) / d;
      // O tiro que erra segue adiante: conta também quem está logo atrás do alvo.
      if (along > 0 && along < d + (shot ? 36 : 0) && abs(ox * dy - oy * dx) / d < l.tall / 2 + (shot ? 7 : 2)) return true;
    }
    return false;
  }

  protected strike(dt: number) {
    const w = this.swing!;
    const { attack: a } = w;
    const { body, stage, being } = this;
    w.age += dt;
    const o = w.at;
    if (w.phase === 'warn') {
      // Segue o alvo até quase o fim; depois a direção não muda mais, e dá para sair dela.
      if (w.age < w.time * 0.72 && !o.dead) {
        const lead = a.by === 'shot' ? clamp(hypot(o.x - this.x, o.y - this.y) / a.dash, 0, 0.5) * 0.6 : 0;
        const aim = Math.atan2(o.y + o.vy * lead - this.y, o.x + o.vx * lead - this.x);
        w.angle += wrap(aim - w.angle) * ease(18, dt);
      }
      if (abs(cos(w.angle)) > 0.12) body.facing = cos(w.angle) < 0 ? -1 : 1;
      body.halt();
      body.update(dt, 0, true);
      if (w.age < w.time) return;
      // O outro já ia embora, e a briga era só para isso: o golpe fica na ameaça.
      const { act } = this.mind.intent;
      if (act !== 'hunt' && act !== 'stalk' && act !== 'ambush' && this.mind.tracks.get(o.badge.id)?.yields && gapOf(this, o) > 8) { this.swing = null; this.cool = 0.8; return; }
      // Alguém dos seus entrou na frente durante o aviso: segura o golpe.
      if (this.crowds(a, o)) { this.swing = null; this.cool = 0.3; this.mind.crossed(stage.time); return; }
      w.phase = 'act';
      w.age = 0;
      w.time = a.act;
      w.x = this.x;
      w.y = this.y;
      this.begin(w, o);
      return;
    }
    if (w.phase === 'act') {
      const k = clamp(w.age / w.time, 0, 1);
      const speed = a.dash * (0.8 + 0.2 * being.swift) * (lame(this.being, a) === BROKEN ? 0.6 : 1) * (0.4 + 0.6 * pace(this.being));
      if (a.kind === 'leap') body.update(dt, 0, true);
      else if (a.by === 'shot' || !a.dash || (body.mode === 'cling' && a.dash < 170)) body.update(dt, 0, true);
      else {
        const go = a.kind === 'charge' || a.kind === 'dive' ? min(1, 0.4 + k * 4) : 1 - k * 0.8;
        body.rush(dt, cos(w.angle) * speed * go, sin(w.angle) * speed * go);
      }
      if (a.by === 'ground') { if (!w.shots && w.age > 0.09) { w.shots = 1; this.pound(w); } } else if (a.by === 'shot') this.fire(w);
      else this.connect(w);
      if (!this.swing) return;
      if ((a.kind === 'charge' || a.kind === 'dive') && body.bumped && !w.landed) {
        // Errou e deu com a cara na parede.
        this.swing = null;
        this.stun = max(this.stun, 0.55);
        stage.fx.shake(1.4, this.x, this.y);
        stage.fx.sound('crumble', this.x, this.y, 0.4);
        stage.dust.spark(this.x + body.facing * this.half, this.y, 8, 100);
        this.mind.struckOut(false, stage.time);
        return;
      }
      if (w.age < w.time && !(a.kind === 'leap' && w.age > 0.12 && body.mode === 'ground')) return;
      w.phase = 'rest';
      w.age = 0;
      w.time = (a.rest * (0.85 + stage.random() * 0.3)) / pace(this.being) * (1 + body.bow * 0.7);
      return;
    }
    body.halt();
    body.update(dt, 0, true);
    if (w.age < w.time) return;
    this.swing = null;
    if (w.landed) this.vain.clear();
    else if (a.by !== 'shot') this.vain.set(a, min(4, (this.vain.get(a) ?? 0) + 1));
    this.cool = ((0.2 + stage.random() * 0.9) * (1.35 - being.temper.fierce * 0.7)) / pace(being);
    this.mind.struckOut(w.landed, stage.time);
  }

  /** O primeiro instante do golpe. */
  protected begin(w: Swing, o: Life) {
    const { attack: a } = w;
    const { body, stage } = this;
    this.noise = max(this.noise, 0.8);
    this.camo = 0;
    spend(this.being, 'strike', a.dash > 150 ? 1.6 : 1);
    if (a.kind === 'leap') {
      const [dx, dy] = [o.x + o.vx * 0.12 - this.x, o.y - this.y];
      const time = clamp(hypot(dx, dy) / a.dash, 0.26, 0.55);
      const legs = lame(this.being, a) === BROKEN ? 0.65 : 1;
      body.spring(clamp(dx / time, -a.dash * 1.4, a.dash * 1.4) * legs, clamp(dy / time - 900 * time * 0.5, -430, 200) * legs);
      w.time = min(a.act, time + 0.12);
    }
    stage.fx.sound('snowman-strike', this.x, this.y, clamp(0.25 + this.mass * 0.05, 0.25, 0.7), clamp(1.5 - this.being.size * 0.4 - this.mass * 0.02, 0.6, 1.6));
    if (body.mode === 'ground' && a.dash > 100) stage.dust.burst(body.x, body.y, 6, 70, -body.facing);
  }

  /** De onde sai o golpe: a boca, a mão, ou a frente do corpo em quem não tem mão à mostra. */
  protected tip(w: Swing): { x: number; y: number } {
    const { attack: a } = w;
    const { rig } = this;
    if (a.by === 'mouth') return rig.mouth;
    if (rig.hand) return rig.hand;
    const far = this.half + this.reach(a) * 0.55 * sin(clamp(w.age / w.time, 0, 1) * PI);
    return { x: this.x + cos(w.angle) * far, y: this.y + sin(w.angle) * far };
  }

  protected connect(w: Swing) {
    const { attack: a } = w;
    const { stage, being } = this;
    if (w.age < 0.03) return;
    const r = a.r * (0.6 + 0.4 * being.size);
    const spots: Zone[] = [];
    // Fere com o que está desenhado: o corpo inteiro na investida, o rabo na rabada e, na mordida, tudo o que há do olho para a frente.
    const own = a.by === 'body' || a.by === 'tail' || a.by === 'mouth' ? this.zones(ALL) : NONE;
    if (a.by === 'body') spots.push(...own);
    else if (a.by === 'tail') for (const z of own) { if (z.part === 'tail') spots.push({ part: 'tail', x0: z.x0 - r, x1: z.x1 + r, y0: z.y0 - r, y1: z.y1 + r }); }
    else {
      if (a.by === 'mouth') {
        const eye = this.spin.spot(this.rig.eye);
        const [ux, uy] = [cos(w.angle), sin(w.angle)];
        for (const z of own) if (z.part === 'head' && ((z.x0 + z.x1) / 2 - eye.x) * ux + ((z.y0 + z.y1) / 2 - eye.y) * uy > 0) spots.push(z);
      }
      for (const t of this.edge(w)) spots.push({ part: 'head', x0: t.x - r, x1: t.x + r, y0: t.y - r, y1: t.y + r });
    }
    if (!spots.length) return;
    const [x0, y0, x1, y1] = boundsOf(spots);
    const near = { x0, x1, y0, y1 };
    const tip = this.tip(w);
    for (const l of stage.lives) {
      if (l === this || l.dead || w.done.has(l) || abs(l.x - this.x) > 260) continue;
      // Entre os do bando, um sai da frente do outro.
      if (l === this.rider || l === this.steed || (l !== w.at && this.mind.spares(l))) continue;
      // Pega onde a ponta do golpe chegou mais perto.
      const part = closest(l.zones(near).filter((z) => meets(z, near) && spots.some((q) => meets(q, z))), tip.x, tip.y);
      if (!part) continue;
      w.done.add(l);
      this.deal(w, l, part);
      if (!this.swing) return;
    }
  }

  /** Por onde o golpe fere: da ponta para trás. */
  protected edge(w: Swing): { x: number; y: number }[] { return [this.tip(w)]; }

  protected deal(w: Swing, l: Dweller, z: Zone) {
    const { attack: a } = w;
    const { stage, being } = this;
    if (l.rules?.(being.kind)) return;
    const hurt = hurtOf(being, a);
    const [x, y] = [clamp(this.tip(w).x, z.x0, z.x1), clamp(this.tip(w).y, z.y0, z.y1)];
    const angle = a.push < 0 ? w.angle + PI : abs(cos(w.angle)) < 0.2 ? w.angle : cos(w.angle) < 0 ? PI + 0.35 : -0.35;
    const did = l.take({ source: w, from: this, hurt, x, y, angle, push: abs(a.push), edge: (a.kind === 'spear' || a.kind === 'leap' && being.kind === 'penguin') && being.spear ? edgeOf(being.spear.tip) : undefined, how: 'body', part: z.part, kind: a.kind });
    if (did === 'parry') { this.parried(); return; }
    if (did === 'miss') return;
    w.landed = true;
    stage.fought(this, l);
    if (l.dead) this.mind.won(this.x, this.y, stage.time);
    // Cravou os dentes: às vezes não solta mais.
    if (this.grip || (a.by !== 'mouth' && a.by !== 'hand') || a.kind === 'spear' || !this.mind.seizes(l) || !stage.clasp(this, l)) return;
    this.swing = null;
    this.cool = l.dead ? 0.4 : 1.1 + stage.random() * 1.1;
  }

  /** Pancada no chão: quem estiver pisando por perto sente. */
  private pound(w: Swing) {
    const { attack: a } = w;
    const { stage, being } = this;
    const r = a.r * (0.5 + 0.5 * being.size);
    const x = this.x + cos(w.angle) * min(this.reach(a) * 0.5, this.half + 10);
    const y = this.foot;
    stage.fx.shake(clamp(this.mass / 6, 0.6, 3), x, y);
    stage.fx.sound('landHard', x, y, 0.8, clamp(1.2 - this.mass * 0.02, 0.6, 1.1));
    this.noise = 1;
    for (const s of [-1, 1]) stage.dust.burst(x + s * r * 0.4, y, 9, 60 + r * 1.6, s);
    for (const l of stage.lives) {
      if (l.rules?.(being.kind)) continue;
      if (l === this || l.dead || abs(l.x - x) > r + l.half || (l.mode === 'ground' ? abs(l.foot - y) > 12 : !this.underfoot(a, l)) || (l !== w.at && this.mind.spares(l))) continue;
      const did = l.take({ source: w, from: this, hurt: hurtOf(being, a), x: l.x, y: l.foot - 3, angle: l.x < x ? PI + 0.9 : -0.9, push: a.push, how: 'quake', kind: a.kind });
      if (did === 'hit') { w.landed = true; stage.fought(this, l); }
    }
  }

  protected fire(w: Swing) {
    const { attack: a } = w;
    const { stage, being } = this;
    const count = a.count ?? 1;
    while (w.shots < count && w.age >= ((w.shots + 0.35) / count) * w.time) {
      const from = this.rig.mouth;
      const o = w.at;
      const d = hypot(o.x - from.x, o.y - from.y);
      const heavy = a.shot === 'stone' || a.shot === 'seed' || a.shot === 'ember' || a.shot === 'water' ? { stone: 430, seed: 360, ember: 240, water: 300 }[a.shot] : 0;
      const spread = count > 1 ? (w.shots / (count - 1) - 0.5) * (a.shot === 'dust' ? 1.6 : 0.5) : 0;
      // O que pesa sai mais para cima, para cair em cima do alvo.
      const lift = heavy ? min(0.7, (heavy * d) / (2 * a.dash * a.dash)) : 0;
      const angle = w.angle + spread - lift * sign(cos(w.angle) || 1);
      stage.shots.add({ kind: a.shot!, x: from.x + cos(angle) * 4, y: from.y + sin(angle) * 4, vx: cos(angle) * a.dash, vy: sin(angle) * a.dash, r: a.r, hurt: hurtOf(being, a), push: a.push, from: this });
      stage.fx.sound('throw', from.x, from.y, 0.4, 0.8);
      w.shots++;
    }
  }

  bind(seconds: number) { this.stun = max(this.stun,seconds); this.swing = null; }

  /** O golpe dele foi aparado. */
  parried() {
    this.swing = null;
    this.stun = STUN;
    this.cool = 0.4;
    this.noise = 1;
  }

  // ------------------------------------------------------------------ apanhar

  take(b: Blow): Outcome {
    const { being, stage, pain } = this;
    if (this.dead || this.gone > 0 || this.body.tunnel) return 'miss';
    let part: Part = b.part ?? this.partAt(b.x, b.y);
    if (b.how === 'quake') part = 'leg' in being.limbs || this.boxes.some((z) => z.part === 'leg') ? 'leg' : 'body';
    // Atento, ele quase sempre escapa de uma mordida por pouco: leva só o raspão. Dormindo, tonto ou definhando, não.
    const known = b.from ? this.mind.tracks.get(b.from.badge.id) : null;
    const dodged = b.how === 'body' && b.from !== null && b.from.weapon !== 'aimed' && !!known && known.sure > 0.5 && this.stun <= 0 && !this.captor && !this.mind.asleep && stage.random() < slip(being, this.mass, b.from.bulk, this.body.bow > 0.35 ? 0.5 : this.body.limp);
    const hurt = felt(being, b.hurt, b.how, part, dodged);
    const { share, weight, changed } = suffer(being, hurt, part, stage.random, b.edge);
    this.flash = 0.08;
    // Todo dano se ouve, e de longe: a lança já traz o seu próprio som.
    if (b.how !== 'spear' && b.how !== 'throw') stage.fx.sound('hit', b.x, b.y, 0.55 + weight * 0.5, clamp(1.25 - this.mass * 0.02 - weight * 0.2, 0.65, 1.25), true);
    this.hot = 8;
    this.camo = 0;
    if (this.grip && weight > 0.12) stage.release(this);
    this.noise = max(this.noise, 0.6);
    const v = b.push * (b.edge === 'crush' ? 1 + min(1.75, hurt * 0.4) : 1) / (0.7 + this.mass);
    this.body.shove(cos(b.angle) * v, sin(b.angle) * v - min(50, v * 0.4), v > 150);
    pain.feel(weight, !this.swing);
    if (b.shot === 'frost') { this.stun = max(this.stun, 0.3); this.burnt = { color: 0xffffe0b0, left: 0.8 }; }
    if (b.shot === 'gum') this.stun = max(this.stun, 0.35);
    const hammer = b.edge === 'crush';
    if ((part === 'head' || hammer) && this.dizzy.strike(hurt * Math.sqrt(20 / this.full) * (hammer ? part === 'head' ? 2.2 : 1.2 : 1))) {
      this.stun = max(this.stun, 0.8);
      this.swing = null;
    }
    this.rig.struck?.(b.x, b.y, part, weight);
    if (changed) {
      this.limbs();
      this.shed(b, part, changed);
      if (changed === BROKEN) {
        stage.fx.sound('crumble', b.x, b.y, 0.6);
        stage.fx.shake(1.2, b.x, b.y);
        stage.dust.spark(b.x, b.y, 12, 130, b.angle, 1.2, '#f0e6d8');
      }
    }
    if (b.from) this.mind.struck(b.from, share, stage.time);
    this.say('hurt');
    if (!b.from) being.ache = b.how;
    if (being.life <= 0) this.die(b.from);
    else if (this.p.mode === 'cling' && weight > 0.7) this.body.fall();
    return 'hit';
  }

  /** Pedaços que caem de uma parte que se feriu: os do desenho dele ou, em quem não tem, lascas da sua cor. */
  private shed(b: Blow, part: Part, harm: Harm) {
    const { stage, being } = this;
    const own = this.rig.shed?.(part, harm);
    const [dark, light] = this.s.tone(being.coat, being.build);
    const chip: Shape = { rows: ['.A.', 'ABA', '.B.'], colors: { A: light, B: dark }, sides: 4 };
    for (const [i, shape] of (own ?? (harm === BROKEN && this.s.made !== 'light' ? [chip, chip, chip] : [])).entries()) {
      stage.debris.toss(shape, b.x, b.y - 2, cos(b.angle) * 50 + (stage.random() - 0.5) * 90, -110 - stage.random() * 70 - i * 14, stage.random() * 6, being.id);
    }
  }

  protected partAt(x: number, y: number): Part {
    let best: Part = 'body';
    let near = Infinity;
    for (const z of this.zones()) {
      const d = hypot(max(z.x0 - x, 0, x - z.x1), max(z.y0 - y, 0, y - z.y1));
      if (d < near) [best, near] = [z.part, d];
    }
    return best;
  }

  /** O que as feridas mudam no corpo. */
  protected limbs() {
    const { being, body, p, s } = this;
    p.harm = {};
    for (const part of Object.keys(being.limbs) as Part[]) p.harm[part] = harmOf(being, part);
    // Mancando, anda menos; de asa quebrada, vai a pé; sem a casca, fica leve e mais bravo.
    body.limp = gait(being);
    if (s.legs.fly) body.legs = p.harm.wing === BROKEN && s.legs.swim !== 'only' ? { ...s.legs, fly: false, jump: max(34, s.legs.jump), leap: max(100, s.legs.leap) } : s.legs;
  }

  die(by: Life | null) {
    const { being, stage, body } = this;
    this.dead = this.p.dead = true;
    this.swing = null;
    this.stun = 0;
    this.still = 0;
    being.life = 0;
    being.died = stage.time;
    carcass(being);
    body.halt();
    body.tunnel = false;
    body.grit = 0.62;
    this.inert();
    body.fall();
    this.say('die');
    // O corpo fica, com o que ele tinha de bom.
    for (const [i, item] of leftovers(being, stage.random).entries()) stage.drop(item, this.x, this.y - 4, (stage.random() * 2 - 1) * (40 + i * 20), -130, being.id);
    stage.realm?.died(this, by, stage);
  }

  /** O corpo morto só tem peso: não voa, não se agarra e não nada. */
  private inert() {
    const { body } = this;
    body.legs = { ...body.legs, fly: false, walls: false };
  }

  /** A linha d'água em que o corpo parou de boiar. */
  private tide: number | null = null;
  protected lieDead(dt: number) {
    const { body, p, stage } = this;
    // A carne se perde com o tempo, e o corpo some com ela.
    if (rot(this.being, dt)) { this.stage.vanish(this); return; }
    // A água subiu ou baixou: quem boia vai com ela.
    if (this.still >= 3 && body.mode === 'swim') { const line = stage.land.water(body.x, body.y); if (line === null || abs(line - (this.tide ?? line)) > 1.5) this.still = 0; this.tide ??= line; }
    if (this.still < 3 || this.captor) {
      let rests: boolean;
      if (body.awash) { rests = body.float(dt); this.tide = stage.land.water(body.x, body.y); }
      else { body.update(dt, 0, true); rests = body.mode === 'ground' && body.speed < 3; }
      this.still = rests ? this.still + dt : max(0, this.still - dt);
    } else return;
    this.sync(dt);
    this.surround();
    this.rig.update(dt, p);
  }

  nudge(dv: number) {
    if (this.body.mode === 'ground') this.body.vx += dv;
  }

  // ------------------------------------------------------------------ par e ninho

  /** Colhe a fruta que quer: salta até ela, se estiver alta, ou abaixa para a que caiu. */
  private harvest(dt: number) {
    const { being, stage, body, rig } = this;
    const { fruit, thing } = this.mind.intent;
    const at = fruit && fruit.ripe >= 1 ? fruit : thing && stage.things.includes(thing) ? thing : null;
    if (!at) { this.fumble = 0; return; }
    this.fumble += dt;
    const from = rig.hand && hypot(rig.hand.x - at.x, rig.hand.y - at.y) < hypot(rig.mouth.x - at.x, rig.mouth.y - at.y) ? rig.hand : rig.mouth;
    const far = hypot(from.x - at.x, from.y - at.y);
    if (far < 11 + this.half * 0.5 || (abs(at.x - this.x) < this.half + 8 && at.y > this.y - this.tall && at.y < this.foot + 6)) {
      this.grasp += dt;
      if (this.grasp < 0.35 && body.mode !== 'air') return;
      const item = fruit && at === fruit ? stage.pluck(fruit) : stage.take(thing!, this) ? thing!.item : null;
      this.grasp = this.fumble = 0;
      if (!item) return;
      // O que já levava fica no lugar da comida.
      if (being.carry) stage.drop(being.carry, this.x, this.y, 0, -40, being.id);
      being.carry = item;
      this.bites = 0;
      this.mind.treated(item);
      return;
    }
    this.grasp = 0;
    // Alta demais para o bico: um pulo.
    if (body.mode === 'ground' && at.y < this.y - this.tall * 0.4 && this.cool <= 0) {
      const h = clamp(this.y - this.tall * 0.3 - at.y, 8, this.s.legs.jump + 4);
      body.spring(clamp((at.x - this.x) * 2.4, -70, 70), -Math.sqrt(1800 * h));
      this.cool = 0.9;
    }
    if (this.fumble > 3.4) { this.fumble = 0; this.mind.balked(); }
  }
  /** Puxa até arrancar um pedaço do cadáver, e fica com ele. */
  private rip(dt: number) {
    const { being, stage, rig } = this;
    const prey = this.mind.intent.who?.life as Dweller | undefined;
    if (!prey?.dead || gapOf(this, prey) > 9) { this.grasp = 0; return; }
    if ((this.grasp += dt) < 0.8) return;
    this.grasp = 0;
    const item = isFood(being.carry) ? null : tear(being, prey.being);
    if (item) {
      if (being.carry) stage.drop(being.carry, this.x, this.y, 0, -40, being.id);
      being.carry = item;
      stage.fx.sound('chew', this.x, this.y, 0.35, clamp(1.1 - this.mass * 0.03, 0.5, 1.1));
      stage.dust.spark(clamp(rig.mouth.x, prey.x - prey.half, prey.x + prey.half), prey.y, 6, 70, -PI / 2, 1.2, crumbs(item));
    }
    this.mind.treated();
  }
  /** A comida que tem na boca ou na mão vai em poucas mordidas; quem não tem fome, ou a leva para alguém, a guarda. */
  private savor(dt: number) {
    const { being, stage, rig } = this;
    const { carry } = being;
    if (!isFood(carry) || this.swing || !this.mind.peckish(carry)) { this.bites = 0; return; }
    this.bites += dt;
    if (this.chew > 0) return;
    this.chew = 0.34 + stage.random() * 0.2;
    const at = rig.hand ?? rig.mouth;
    stage.fx.sound('chew', this.x, this.y, 0.24, clamp(1.6 - this.mass * 0.04, 0.7, 1.6));
    stage.dust.spark(at.x, at.y, 3, 40, -PI / 2, 1, crumbs(carry));
    if (this.bites < 0.8) return;
    this.bites = 0;
    const done = savor(being, carry);
    if (carry.type === 'fruit' && FRUITS[carry.of].air) this.air = 1;
    this.mind.ate(carry);
    if (!done) return;
    being.carry = null;
    this.mind.treated();
  }
  private fumble = 0;
  private grasp = 0;
  private bites = 0;

  /** Entrega o que leva a quem está na frente, ou larga no chão. */
  private offerings() {
    const { being, mind, stage } = this;
    if (mind.hands) {
      mind.hands = false;
      const o = mind.intent.who?.life as Dweller | undefined;
      const { carry } = being;
      if (o && carry && !o.dead && gapOf(this, o) < 14) {
        const taken = o.receive(carry, this);
        if (taken) being.carry = null;
        mind.given(taken, stage.time);
      }
    }
    if (mind.sheds) {
      mind.sheds = false;
      const at = this.rig.hand ?? this.rig.mouth;
      if (being.carry) { stage.drop(being.carry, at.x, at.y, this.facing * 16, -40, being.id); being.carry = null; }
    }
  }

  /** Os dois dançando um para o outro por um tempo: aceitaram-se. E, com a ninhada pronta, põe. */
  protected woo(dt: number) {
    const { being, stage, mind } = this;
    const { act, who } = mind.intent;
    if (mind.lays) {
      mind.lays = false;
      if (!being.brood && ripe(being) && this.s.brood?.way === 'bud') bud(being, stage.time, stage.random);
      if (being.brood && stage.time >= being.brood.due) {
        if (!being.pack && this.s.brood!.way !== 'bud') this.found();
        stage.lay(being, this.x, this.foot);
      }
      return;
    }
    const o = act === 'court' && who?.life.courting && who.gap < 24 ? (who.life as Dweller) : null;
    if (!o || o.badge.kind !== being.kind) { this.dance = max(0, this.dance - dt); return; }
    this.dance += dt;
    if (this.dance < 3.4 || !ripe(o.being) || !ripe(being)) return;
    this.dance = 0;
    wed(being, o.being, stage.time, stage.random);
    for (const [a, b] of [[being, o.being], [o.being, being]] as const) feel(a, b.id, { like: 0.5, fear: -1 }, stage.time);
    this.say('happy');
    for (const x of [this.x, o.x]) stage.dust.ring(x, this.y - this.tall * 0.4, 0, '#ffd0f0', 5, 0.5);
  }
  private dance = 0;
  /** Quem vive só, com filhotes, passa a ter uma família. */
  private found() {
    const { being, stage } = this;
    being.pack = stage.realm?.next() ?? being.id;
    this.badge = badgeOf(being);
    for (const g of being.brood!.eggs) g.pack = being.pack;
  }

  // ------------------------------------------------------------------ o que cada um sabe fazer

  protected gifts(dt: number) {
    const { being, body, stage, mind } = this;
    const { intent } = mind;
    const { kind } = being;
    // Camuflagem: parado, some no fundo; mexeu, aparece.
    if (has(kind, 'camo')) {
      const wants = intent.act === 'freeze' || intent.act === 'hide' || intent.act === 'ambush' || intent.act === 'stalk' || intent.act === 'sleep' || (kind === 'camaleao' && intent.act === 'idle');
      const top = this.swing ? 0 : wants ? (body.speed < 9 ? 0.93 : 0.62) : 0;
      this.camo += (top - this.camo) * ease(top > this.camo ? 1.7 : 7, dt);
    }
    if (this.swing || this.stun > 0 || this.grip) return;
    this.dodge();
    const urgent = intent.act === 'hunt' || intent.act === 'fight' || intent.act === 'flee' || intent.act === 'struggle';
    if (has(kind, 'burrow') && !this.captor) this.dig(urgent || intent.act === 'stalk' || intent.act === 'travel');
    if (this.trick > 0) return;
    if (has(kind, 'blink') && urgent && intent.who && (intent.act === 'flee' || intent.act === 'struggle' ? intent.who.gap < 60 : intent.who.gap > 50 && intent.who.gap < 230) && stage.random() < dt * 1.4) { spend(being, 'trick'); this.vanish(); }
    if (has(kind, 'jet') && urgent && body.mode === 'ground' && intent.to && abs(intent.to.x - this.x) > 90 && stage.random() < dt * 2.5) {
      this.trick = 1.8 + stage.random() * 2;
      spend(being, 'dash');
      const way = sign(intent.to.x - this.x);
      body.spring(way * 240, -210);
      stage.dust.spark(this.x - way * this.half, this.foot - 3, 12, 130, way > 0 ? PI : 0, 0.5);
      stage.fx.sound('dash', this.x, this.y, 0.5, 0.8);
      this.noise = 1;
    }
    if (has(kind, 'float') && body.mode === 'ground' && intent.act === 'flee' && stage.random() < dt * 3) {
      this.trick = 3;
      body.spring((intent.to ? sign(intent.to.x - this.x) : -body.facing) * 80, -330);
    }
    // Planando: guarda-chuva aberto, balão cheio.
    if (body.mode === 'air' && !body.jumping && body.vy > 34 && (has(kind, 'umbrella') || (has(kind, 'float') && this.trick > 0))) body.vy = 34;
    if (has(kind, 'wind') && body.mode === 'fly') body.vx += stage.sky.wind * 60 * dt;
    if (has(kind, 'calm') && stage.random() < dt * 2) stage.call({ from: this, kind: 'calm', about: null, x: this.x, y: this.y, far: 150 });
    if (has(kind, 'hang') && body.mode === 'fly' && !intent.to && (intent.act === 'idle' || intent.act === 'sleep')) {
      // Pendura-se no teto que alcançar.
      for (let d = 2; d < 40; d += 4) if (stage.land.solid(body.x, body.y - this.tall / 2 - d)) {
        body.ny = 1;
        body.place(body.x, body.y - this.tall / 2 - d + 4, 'cling');
        body.nx = 0;
        break;
      }
    }
    if (!being.carry && intent.act === 'stalk' && intent.who?.life.held && intent.who.gap < 8 && (has(kind, 'thief') || being.temper.greedy > 0.62)) this.rob(intent.who.life as Dweller);
    if (has(kind, 'garden') && body.mode !== 'fly' && stage.random() < dt * 0.006 && stage.things.length < 14) stage.drop({ type: 'trinket', what: 'flower' }, this.x + stage.random() * 20 - 10, this.y - this.tall * 0.4, 0, -20);
  }

  private rob(from: Dweller) {
    const got = from.snatch(this);
    if (!got) return;
    this.being.carry = got;
    this.trick = 2;
    this.say('happy');
    this.mind.robbed(from, this.stage.time);
  }
  /** Alguém tira o que ele leva. */
  snatch(by: Life): Item | null {
    const { carry } = this.being;
    if (!carry) return null;
    this.being.carry = null;
    this.mind.struck(by, 0.1, this.stage.time);
    return carry;
  }

  /** Um presente: fica com o que lhe serve, e guarda a lembrança de quem deu. */
  receive(item: Item, by: Life): boolean {
    const { being, stage } = this;
    if (this.dead || being.carry || !this.mind.wants(item, by)) return false;
    being.carry = item;
    this.mind.pleased(by, 0.3 + being.temper.greedy * 0.25, stage.time);
    this.mind.gained(stage.time);
    this.say('happy');
    return true;
  }

  /** Uma lança vindo: quem é rápido salta de lado; os outros só se encolhem. */
  private dodge() {
    const { stage, body, being } = this;
    for (const l of stage.lives) {
      const m = l === this ? null : l.menace;
      if (!m || (m.state !== 'flying' && m.state !== 'stabbing') || this.seenSpear === m.id) continue;
      const [dx, dy] = [this.x - m.x, this.y - m.y];
      const along = dx * cos(m.angle) + dy * sin(m.angle);
      const side = abs(-dx * sin(m.angle) + dy * cos(m.angle));
      if (along < 0 || along > (m.state === 'flying' ? 130 : 44) || side > this.tall / 2 + 10) continue;
      const known = this.mind.tracks.get(l.badge.id);
      this.seenSpear = m.id;
      if (!known || known.sure < 0.5) continue;
      const quick = has(being.kind, 'dodge') ? 0.72 : 0.1 + being.temper.curious * 0.14;
      if (stage.random() > quick * (1 - lack(being) * 0.6) * (body.limp < 0.9 ? 0.4 : 1)) { this.p.crouch = max(this.p.crouch, 0.8); continue; }
      const back = sign(cos(m.angle)) || 1;
      if (body.mode === 'ground') body.spring(back * (60 + stage.random() * 90), -190 - stage.random() * 70);
      else if (body.mode === 'fly' || body.mode === 'swim') { body.vy += (stage.random() < 0.5 ? -1 : 1) * 190; body.vx += back * 60; }
      else if (body.mode === 'cling') body.fall();
      this.trick = max(this.trick, 0.4);
      stage.dust.burst(this.x, this.foot, 5, 60);
    }
  }

  /** Por dentro da terra: entra quando quer chegar sem ser visto, sai embaixo de quem procura. */
  private dig(wants: boolean) {
    const { body, stage, mind } = this;
    const { land } = stage;
    const { intent } = mind;
    if (!body.tunnel) {
      if (!wants || this.trick > 0 || body.mode !== 'ground' || !intent.to || hypot(intent.to.x - this.x, intent.to.y - this.y) < 70) return;
      if (!land.solid(body.x, body.y + 12) || !land.solid(body.x, body.y + 26)) return;
      body.tunnel = true;
      body.y += 9;
      body.vy = 60;
      stage.dust.burst(body.x, body.y - 9, 14, 90);
      stage.fx.sound('crumble', this.x, this.y, 0.4, 1.3);
      return;
    }
    this.noise = max(this.noise, 0.5);
    if (body.speed > 20 && stage.random() < 0.4) {
      // O chão treme e solta terra por onde ele passa.
      const y = land.floor(body.x, 0, body.y - 60, body.y);
      if (y !== null) stage.dust.burst(body.x, y, 1, 30);
    }
    const goal = intent.to;
    if (goal) body.go(goal.x, goal.y + 12);
    const near = !goal || abs(goal.x - body.x) < 24;
    if (!wants || (near && !intent.strike)) this.surface(null);
  }
  /** Rompe o chão; com alvo, ainda fica com meio corpo para fora, armando o bote. */
  private surface(o: Life | null) {
    const { body, stage } = this;
    const { land } = stage;
    let y: number | null = null;
    for (let up = 0; up < 90 && y === null; up += 8) y = land.floor(body.x, 0, body.y - up - 8, body.y - up);
    if (y === null) return;
    body.tunnel = false;
    body.place(body.x, y);
    this.trick = 2 + stage.random() * 2.5;
    stage.dust.burst(body.x, y, 18, 110);
    stage.fx.sound('crumble', body.x, y, 0.6);
    stage.fx.shake(clamp(this.mass / 14, 0.3, 2.4), body.x, y);
    this.noise = 1;
    if (o) body.facing = o.x < body.x ? -1 : 1;
  }

  /** Some numa sombra e sai de outra. */
  private vanish() {
    const { stage } = this;
    this.gone = 0.32;
    this.trick = 3 + stage.random() * 3;
    for (let i = 0; i < 9; i++) stage.dust.smoke(this.x + stage.random() * 16 - 8, this.y + stage.random() * 14 - 7, '#2a1e3a');
    stage.fx.sound('whirl', this.x, this.y, 0.4, 0.6);
  }
  private reappear(dt: number) {
    const { stage, body, mind } = this;
    this.gone -= dt;
    if (this.gone > 0) return;
    const { who, act } = mind.intent;
    const base = who?.life ?? this;
    const { land } = stage;
    for (let k = 0; k < 14; k++) {
      const side = k % 2 ? -1 : 1;
      const far = act === 'flee' ? 120 + stage.random() * 80 : 34 + k * 5;
      const x = base.x - base.facing * side * far;
      const y = land.floor(x, 4, base.foot - 40, base.foot + 60);
      if (y === null || land.solid(x, y - this.tall) || land.solid(x, y - 4) || x < 20 || x > land.width - 20 || !stage.clear(base.x, base.y, x, y - 12)) continue;
      body.place(x, y);
      this.rig.settle(this.p);
      break;
    }
    body.facing = base.x < body.cx ? -1 : 1;
    for (let i = 0; i < 7; i++) stage.dust.smoke(this.x + stage.random() * 16 - 8, this.y + stage.random() * 14 - 7, '#2a1e3a');
  }

  protected breathe(dt: number) {
    const { body, being, s, stage } = this;
    const wet = body.mode === 'swim';
    if (body.splashed) {
      const line = stage.land.water(body.x, body.y);
      const force = clamp(body.splashed / 200, 0.15, 1) * clamp(this.half / 8, 0.5, 2);
      if (line !== null) stage.dust.splash(body.x, line, Math.round(4 + force * 10), 60 + force * 90);
      stage.fx.sound('splash', body.x, body.y, 0.2 + force * 0.4, clamp(1.3 - this.half / 40, 0.7, 1.3));
      this.noise = max(this.noise, 0.7);
    }
    this.wet = wet ? 1 : max(0, this.wet - dt * 0.22);
    const drowns = wet && s.legs.swim === 'no';
    const dry = s.legs.swim === 'only' && !wet && stage.land.water(body.x, body.y) === null;
    if (dry && body.mode === 'ground' && stage.random() < dt * 2.2) {
      // Peixe fora d'água: se debate na direção dela.
      const water = stage.haunts.filter((h) => h.kind === 'water').sort((a, b) => abs(a.x - body.x) - abs(b.x - body.x))[0];
      body.spring((water ? sign(water.x - body.x) : 1) * (40 + stage.random() * 50), -150 - stage.random() * 70);
      this.noise = max(this.noise, 0.4);
    }
    this.air = clamp(this.air + (drowns ? -dt / 13 : dry ? -dt / 16 : dt / 3), 0, 1);
    if (this.air <= 0 && stage.random() < dt * 1.5) {
      being.life -= this.full * 0.08;
      being.ache = 'drown';
      this.flash = 0.05;
      stage.fx.sound('hit', this.x, this.y, 0.4, 0.8, true);
      if (being.life <= 0) this.die(null);
    }
    // Lava queima quem não é do fogo.
    if (!s.legs.lava && stage.land.fluid(body.x, body.foot - 2) === 2 && stage.random() < dt * 6) this.take({ from: null, hurt: this.full * 0.12, x: this.x, y: this.foot, angle: -PI / 2, push: 260, how: 'burn', part: 'leg' });
  }

  // ------------------------------------------------------------------ mostrar

  /** O que o lugar faz com o que pende do corpo: paredes, vento e quem passa encostado. */
  private surround() {
    around.land = this.p.mode === 'burrow' ? null : this.stage.land;
    around.wind = this.p.wind;
    around.passers.length = 0;
    for (const l of this.stage.lives) if (l !== this && !l.dead && abs(l.x - this.x) < l.half + this.half * 2.4 + 30 && abs(l.y - this.y) < l.tall + this.tall + 24) {
      around.passers.push(l);
      if (around.passers.length > 3) break;
    }
  }

  /** Passa para o desenho tudo o que o corpo e a cabeça decidiram, sem saltos. */
  protected sync(dt: number) {
    const { p, body, being, stage, mind, swing, pain } = this;
    const { land } = stage;
    const { intent } = mind;
    p.x = body.x;
    p.y = body.y;
    p.vx = body.vx;
    p.vy = body.vy;
    if (this.coming) {
      const { off, way } = this;
      p.x += off.x;
      p.y += off.y;
      if (off.y) p.vy = -sign(off.y) * way!.speed;
      else p.vx = -sign(off.x) * way!.speed;
    }
    p.facing = this.spin.step(this.dead ? dt * 3 : dt, this.dead ? this.spin.facing : body.facing, p, this.rig, this.raw);
    p.mode = body.tunnel && body.mode === 'burrow' ? 'burrow' : this.coming && this.off.y && body.mode === 'ground' ? 'air' : body.mode;
    p.nx = body.nx;
    p.ny = body.ny;
    p.stun = this.stun;
    p.wince = pain.wince;
    p.life = clamp(being.life / this.full, 0, 1);
    p.wet = this.wet;
    p.wind = stage.sky.wind * (0.3 + stage.sky.force) * (land.water(this.x, this.y) !== null ? 0 : 1);
    const k = ease(9, dt);
    const { pose } = intent;
    const shy = this.dead ? 0 : 1;
    for (const key of POSES) p[key] += ((pose[key] * shy || 0) - p[key]) * (key === 'beat' || key === 'scratch' ? ease(24, dt) : k);
    p.crouch = max(p.crouch, body.coil);
    // Fraco, o corpo pende, afina e respira pesado: é o que os outros têm para adivinhar.
    const weak = lack(being);
    this.stoop = this.dead ? 0 : stoopOf(being);
    if (this.reel > 0 && !swing) p.crouch = max(p.crouch, 0.85);
    if (this.stoop > 0.05 && !swing) p.crouch = max(p.crouch, this.stoop * (0.42 + sin(p.time * (this.pant > 0 ? 9 : 3.4)) * 0.12));
    const { ail } = this.pulse;
    if (!this.dead && !swing) {
      // O aperto da fome dobra o corpo e abre a boca; a fisgada da ferida o encolhe. Definhando, treme parado.
      if (ail === 'pang' && body.speed < 20) { p.crouch = max(p.crouch, 0.35 + this.signs.gaunt * 0.3); p.open = max(p.open, 0.4); }
      if (ail === 'ache') p.wince = max(p.wince, 0.12);
      if (this.relief > 0) p.shake = max(p.shake, 0.8);
      else if (weak > 0.3 && body.speed < 10 && !mind.asleep) p.shake = max(p.shake, 0.16 + weak * 0.14);
    }
    p.heft = being.heft * (1 - this.signs.gaunt * 0.26) * (1 + being.build.fat * 0.13);
    if (pain.flinch > 0) p.fear = max(p.fear, 0.6);
    // O que está encostado no corpo agora: parede ao lado, teto em cima.
    const reach = this.half + 5;
    const h = this.tall * 0.35;
    p.wall = land.solid(this.x + reach, this.y - h) ? 1 : land.solid(this.x - reach, this.y - h) ? -1 : 0;
    if (this.s.legs.stand) this.duck(dt);
    p.bow = body.bow;
    let roof = 99;
    for (let d = 0; d < 60; d += 4) if (land.solid(this.x, this.y - this.tall / 2 - d)) { roof = d; break; }
    p.roof = roof;
    if (!this.dead && !swing && p.mode === 'ground') {
      // Sob um teto baixo ele se encolhe antes de bater nele; de cara na parede, para e ergue a frente para olhar por cima.
      // Quem se curva de corpo inteiro já cuidou disso, e não pode parecer que se rende.
      const tight = this.s.legs.stand ? 0 : clamp(1 - roof / (4 + this.tall * 0.28), 0, 1);
      // Quem passa raspando por alguém abaixa um pouco do lado dele; quanto maior o outro, mais.
      let brush = 0;
      for (const l of stage.lives) if (l !== this && !l.dead && l.hidden < 0.6 && abs(l.x - this.x) < l.half + this.half && abs(l.y - this.y) < (l.tall + this.tall) / 2) brush = max(brush, clamp(l.bulk / (this.bulk + l.bulk), 0.15, 0.9));
      this.squeeze += (max(tight * 0.75, brush * 0.45) - this.squeeze) * ease(7, dt);
      this.peek += ((p.wall === p.facing && abs(body.vx) < 12 ? 0.45 : 0) - this.peek) * ease(5, dt);
      p.crouch = max(p.crouch, this.squeeze);
      p.raise = max(p.raise, this.peek);
    }
    // Os olhos: em quem lhe interessa; na dor, na ferida; senão, no caminho.
    const face = this.grip && !swing ? this.grip : intent.face;
    if (this.grip) p.open = max(p.open, 0.3);
    const flank = p.preen > 0.35 && !swing && !this.dead ? { x: this.x - body.facing * this.half * 0.6, y: this.y + sin(p.time * 5) * this.tall * 0.14 } : null;
    p.look = flank ?? (this.dead || p.lie > 0.8 ? null : pain.tend > 0 && pain.wince <= 0 && !swing ? { x: this.x - body.facing * 4, y: this.y + this.tall * 0.3 } : face);
    p.strike = swing ? { kind: swing.attack.kind, phase: swing.phase, t: clamp(swing.age / swing.time, 0, 1), angle: swing.angle, age: swing.age } : null;
    const d = this.display;
    if (d) {
      p.strike = mime(d, stage.time);
      if (d.kind === 'bite' || d.kind === 'snap') {
        // Abre e fecha de repente, inclusive nas espécies que só usam a abertura da boca.
        const age = stage.time - d.at;
        p.open = age < 0.23 ? 1 : 0;
        p.stretch = max(0, 1 - abs(age - 0.27) * 9);
      }
    }
  }

  /** Um gigante mede o teto de onde está e de logo adiante, e se curva só o que precisa, antes de bater nele. */
  private duck(dt: number) {
    const { body, being } = this;
    const { land } = this.stage;
    let want = 0;
    if (!this.dead && body.mode === 'ground' && this.gone <= 0) {
      const full = this.s.legs.stand! * 8 * being.size * 0.95;
      const least = this.s.legs.tall * 8;
      const ahead = body.facing * (10 + min(16, abs(body.vx) * 0.5));
      let free = full;
      for (const dx of [-12, 0, 12, ahead, ahead * 1.7]) {
        // Parede não é teto: só conta o que tem vão por baixo.
        if (land.solid(body.x + dx, body.y - least * 0.55)) continue;
        for (let h = least * 0.55; h < free; h += 4) if (land.solid(body.x + dx, body.y - h)) { free = h; break; }
      }
      want = clamp((full - free) / (full - least), 0, 1);
    }
    const was = body.bow;
    body.late = max(0, want - was - 0.12);
    body.bow = abs(want - was) < 0.01 ? want : was + (want - was) * ease(want > was ? 5.5 : 2.6, dt);
    if (body.bow < 0.25 || this.dead) return;
    // O esforço: as costas raspam na pedra e soltam pó, e a espada arrasta no chão.
    if (body.speed > 4 && (this.scrape -= dt * (0.5 + body.speed / 30)) <= 0) {
      this.scrape = 0.5 + this.stage.random() * 0.7;
      const x = body.x + (this.stage.random() - 0.5) * 20;
      for (let h = 24; h < 100; h += 4) if (land.solid(x, body.y - h)) { this.stage.dust.burst(x, body.y - h + 5, 2, 14, PI / 2); break; }
      this.stage.fx.sound('step', this.x, this.foot, 0.3, 0.45);
    }
  }
  private scrape = 0;

  private squeeze = 0;
  private peek = 0;

  protected sounds() {
    const { rig, stage, body, being } = this;
    const { fx } = stage;
    if (rig.stepped && body.mode === 'ground') {
      const loud = clamp(this.mass / 16, 0.03, 0.8) * clamp(body.speed / 80, 0.25, 1.2);
      this.noise = max(this.noise, clamp(loud * 1.4 + body.speed / 400, 0, 1) * (this.p.crouch > 0.5 ? 0.3 : 1));
      fx.sound('step', this.x, this.foot, min(0.55, loud * 0.8), clamp(1.35 - this.mass * 0.03, 0.5, 1.4));
      if (this.mass > 7) stage.dust.burst(this.x, this.foot, 3, 40);
      if (this.mass > 16) fx.shake(clamp(this.mass / 34, 0.4, 1.5), this.x, this.foot);
    } else if (body.speed > 30) this.noise = max(this.noise, clamp(body.speed / 420, 0, 0.6));
    for (const q of rig.sheds ?? []) stage.dust.feather(q.x, q.y, 1, stage.random() < 0.6 ? '#c81428' : '#6a0f1c', 22);
    if (rig.flapped) fx.sound('flap', this.x, this.y, clamp(0.08 + this.mass * 0.05, 0.08, 0.5), clamp(1.4 - being.size * 0.3 - this.mass * 0.03, 0.6, 1.5));
    if (body.landed > 120) {
      const loud = clamp((body.landed / 400) * (0.3 + this.mass / 8), 0.1, 1);
      fx.sound(this.mass > 4 ? 'landHard' : 'land', this.x, this.foot, loud * 0.6, clamp(1.2 - this.mass * 0.02, 0.6, 1.2));
      stage.dust.burst(this.x, this.foot, Math.round(3 + loud * 8), 40 + loud * 60);
      this.noise = max(this.noise, loud);
      if (this.mass > 7) fx.shake(clamp(this.mass / 16, 0.4, 2.4), this.x, this.foot);
    }
  }

  say(mood: Mood) { this.stage.say(this, mood); }

  voiceAt() {
    this.noise = max(this.noise, 0.75);
    // Algumas espécies usam a mão como origem dos disparos, mas a voz sai do rosto.
    const { mouth, hand, eye } = this.rig;
    return this.spin.spot(mouth === hand ? eye : mouth);
  }

  lost(who: Life, by: Haunt) {
    this.mind.lost(who, by, this.stage.time);
  }
  saw(by: Life, who: Life) {
    this.mind.saw(by, who, this.stage.time);
  }
  mark() {
    const { being } = this;
    being.x = this.x;
    being.y = this.foot;
  }
  close() { this.mark(); }
  get astray(): { item: Item; x: number; y: number } | null { return null; }
  get menace(): Threat | null { return null; }

  /** Atravessando, só se vê o que está do lado de cá. */
  private beyond({ x, y, edge }: Outward) {
    const { inside } = this.stage.land;
    return (a: number, b: number) => (x ? (a - edge) * x >= 0 : (b - edge) * y >= 0) || inside(a, b);
  }

  /** Quem reina tem um halo leve da cor da sua alma, sempre igual: não avisa golpe nenhum, e some com quem se esconde. */
  private get aura() {
    const soul = this.dead || !reigns(this.being) ? undefined : SOULS[this.being.kind];
    return soul ? { color: pack(soul.ramp[2]!), power: 1 - this.camo, time: this.p.time } : undefined;
  }

  draw(screen: Screen, ink: Ink) {
    if (this.gone > 0) return;
    const { p, rig, being } = this;
    const { way, off } = this;
    const [x, y] = [this.x + off.x, this.y + off.y];
    if (!screen.sees(x, y, 40 + this.tall + this.half * 3)) return;
    // A cor se apaga com a vida, e pulsa com a respiração pesada.
    const { signs } = this;
    const pale = this.dead ? 0 : signs.ebb * (0.24 + sin(p.time * 5) * 0.1);
    ink.begin(x, y);
    rig.draw(ink, p);
    const blood = bloodOf(being).map((c) => pack(c)) as [number, number];
    // O pinguim traz as marcas no próprio desenho.
    if (!this.dead && being.kind !== 'penguin' && (signs.gore > 0.1 || signs.gaunt > 0.3)) ink.ail(this.spin.turning ? rig.zones(p) : this.zones(), { size: being.size * sqrt(this.half / 9), facing: p.facing, seed: p.seed, gaunt: signs.gaunt, gore: signs.gore, weary: max(signs.ebb, signs.lack), ribs: ribbed(being), blood, eye: rig.eye });
    this.spin.warp(ink);
    if (!way) this.measure(ink);
    ink.stamp(screen.put, { aura: this.aura,  flash: this.flash > 0, camo: this.camo, under: this.camo > 0.02 || this.aura ? screen.under : undefined, hide: way ? this.beyond(way.out) : this.stage.land.inside, tint: this.burnt ? { color: this.burnt.color, amount: 0.5 } : pale > 0.05 ? { color: 0xff5c5256, amount: pale } : undefined, fresh: blood, dull: this.dead ? 0 : min(0.8, max(signs.ebb * 0.55, signs.gaunt * 0.62, being.weakness ?? 0)), gone: this.dead ? clamp((0.86 - being.flesh / max(1, being.whole)) / 0.86, 0, 1) : 0 });
    if (being.carry) {
      const at = this.spin.spot(rig.hand ?? rig.mouth);
      const lift = this.display?.kind === 'raise' ? sin((this.stage.time - this.display.at) * PI / 0.55) : 0;
      drawItem(screen.plot, being.carry, at.x, at.y + 2 - lift * 6, body(p.facing) - p.facing * lift, p.time);
    }
    const shot = this.swing?.phase === 'warn' ? this.swing.attack.shot : this.display?.shot;
    if (shot && p.strike && !this.dead && !this.stunned && this.camo < 0.6) {
      const at = this.spin.spot(rig.mouth);
      preparedShot(screen.put, shot, at.x, at.y, p.strike.angle);
    }
    if (this.stun > 0) stars(screen, this.spin.spot(rig.eye).x, rig.eye.y - 9 * being.size, p.time);
  }
}
/** Onde os corpos são recortados, fora da tela. */
const MOLD = new Ink();
const NONE: readonly Zone[] = [];
const ALL: Box = { x0: -1e9, x1: 1e9, y0: -1e9, y1: 1e9 };
const boundsOf = (zones: readonly Zone[]) => zones.reduce(([l, t, r, b], z) => [min(l, z.x0), min(t, z.y0), max(r, z.x1), max(b, z.y1)] as [number, number, number, number], [Infinity, Infinity, -Infinity, -Infinity] as [number, number, number, number]);
const body = (facing: number) => (facing > 0 ? -0.5 : PI + 0.5);

/** Três estrelas em volta da cabeça de quem está tonto. */
export function stars(screen: Screen, x: number, y: number, time: number) {
  for (let i = 0; i < 3; i++) {
    const a = time * 5 + (i / 3) * PI * 2;
    const [sx, sy] = [Math.round(x + cos(a) * 9), Math.round(y + sin(a) * 2.6)];
    screen.plot(sx, sy, '#ffffff');
    for (const [i2, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) screen.plot(sx + i2, sy + j, STAR);
  }
}
