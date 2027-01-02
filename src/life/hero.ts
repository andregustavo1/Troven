import { legendary, edgeOf } from '../relics';
import { Echo } from './echo';
import { Gifts } from './gifts';
import type { Kind } from './species';
import { pack } from '../paint/surface';
import { COMBAT, Combat, handOf, tipOf, type CombatControls, type CombatEvent } from '../combat';
import { weightOf } from '../damage';
import { drawItem } from '../goods';
import type { Sight } from '../gaze';
import { isFood, shiny, type Item } from '../items';
import { STUN, type Harm } from '../living';
import { PACE } from '../pace';
import { crumbs } from '../paint/meat';
import { Player, SWIM, TUNING, type Controls, type PlayerEvent } from '../player';
import type { Screen } from '../screen';
import { HERO, Slug, type Gesture } from '../slug';
import { SpearView } from '../spear';
import { blank, won, type Stats } from '../stats';
import { FRUITS, type Fruit } from '../world/fruits';
import { badgeOf, carries, feel, fullLife, girds, lanceIn, massOf, type Badge, type Being, type Lance } from './being';
import { Pulse, signsOf, type Signs } from './signs';
import { felt, gait, jawOf, leftovers, stoopOf, suffer } from './blows';
import { FAINT, Wick, lampOf, lanceHurt, tend } from './folk';
import { GRIP, HOLDING, burden, hold, loadOf } from './grip';
import { HUNGER, burn, carcass, eat, eats, edible, full, lack, mend, pace, palatable, reserveOf, rot, savor, spend, springOf, tear } from './hunger';
import { throwable, type Display } from './language';
import { gapOf, type Blow, type Call, type Haunt, type Life, type Outcome, type Sign, type Thing, type Weapon } from './life';
import { beside } from './mold';
import type { Peer } from './ground';
import type { Mode } from './puppet';
import { clamp, ease, type Part, type Zone } from './rig';
import { lanceOf, zonesOf } from './slugrig';
import { SPECIES } from './species';
import type { Dweller, Stage, Threat } from './stage';

/** O que as mãos de quem joga pedem neste passo. */
export interface Pad extends Omit<Controls, 'aimX' | 'aimY'>, CombatControls { parryHeld?: boolean }
/** Segundos segurando o botão secundário até largar o que está na mão. */
const DROP = 0.4;
/** Segundos entre um "nutt" e outro, para o botão não virar metralhadora. */
const QUIET = 0.5 * PACE;
export const IDLE: Pad = { axis: 0, aimX: 0, aimY: 0, jumpPressed: false, jumpHeld: false, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false, parryHeld: false };

/** O que o botão de ação faria agora: o desenho dele muda junto. */
export type Verb = 'absorb' | 'stab' | 'take' | 'eat' | 'give' | 'forge' | 'hold' | 'map' | 'ride' | 'voice';
interface Deed { verb: Verb; thing?: Thing; fruit?: Fruit; who?: Dweller }

/** Um lugar em que o botão de ação põe e tira peças, como a forja do templo. */
export interface Bench {
  /** A mão dele tem o que fazer aqui? */
  offers(hero: Hero): boolean;
  use(hero: Hero): void;
}

const { abs, cos, hypot, max, min, sin, PI } = Math;
const sign = (v: number): 1 | -1 => (v < 0 ? -1 : 1);
/** Até onde a mão alcança uma coisa no chão, uma fruta no pé e a boca de quem está na frente. */
const GRASP = { thing: 19, fruit: 17, corpse: 9, give: 30 };
/** Segurar por este tempo deixa de ser um toque. */
const HOLD = 0.2;
/** Uma mordida, em segundos. */
const BITE = 0.36;
/**
 * Entrar numa toca é sempre de propósito: encostado na boca (`near`), insistir contra ela por `push`, ou bater nela, soltar e bater
 * de novo em até `again`; parado bem nela (`at`), segurar para cima por `push` também vale. Tempos em segundos.
 */
const ENTER = { push: 0.45, near: 8, at: 6, tap: 0.05, again: 0.8 };
/** Segundos parado até o corpo descansar. */
const RESTS = 3;

/**
 * O pinguim de quem joga. Para o mundo ele é só mais um: tem um indivíduo por trás, com fome, feridas e memória dos outros,
 * e quem olha para ele vê o mesmo que veria em qualquer pinguim. A diferença é que quem decide são os botões.
 */
export class Hero implements Dweller {
  readonly mind = null;
  readonly player = new Player();
  readonly combat = new Combat();
  readonly slug: Slug;
  readonly view = new SpearView();
  readonly badge: Badge;
  pad: Pad = IDLE;
  stage!: Stage;
  bench: Bench | null = null;
  /** Onde se anota o que ele faz. */
  stats: Stats = blank();
  /** A bolsa está aberta na tela. */
  bagged = false;
  album = false;
  page = 0;
  readonly gifts = new Gifts(this);
  private echoes: Echo[] = [];
  landedShot(target: Life) { this.gifts.hit(target); }
  rules(kind: Kind) {
    return kind === 'penguin' ? this.gifts.owns('penguin') : kind === 'urso' && this.gifts.owns('ursorei');
  }
  noise = 0;
  readonly full: number;
  readonly mass: number;
  /** Segundos sem sarar depois de apanhar. */
  private hot = 0;
  /** O que o botão está fazendo desde que foi apertado. */
  private deed: Deed | null = null;
  /** Há quanto tempo o botão está seguro. */
  private pressed = 0;
  /** Ainda pode virar gesto? */
  private open = false;
  private says: Sign | null = null;
  private gesture: Gesture | null = null;
  private voiced = 0;
  private attacker: { who: Life; at: number } | null = null;
  /** Segundos até poder soltar a voz de novo. */
  quiet = 0;
  private stretch = 0;
  /** Comendo: o quê, e quanto falta desta mordida. */
  private meal: { from: Dweller | null; left: number } | null = null;
  private chew = 0;
  private stow = -1;
  private entering = 0;
  /** Por quanto tempo ainda vale a batida de há pouco na boca da toca. */
  private knocked = 0;
  /** Acabou de sair de uma toca: só entra de novo depois de soltar o direcional. */
  private fresh = false;
  /** Segundos deitado até se levantar. */
  waking = 0;
  private still = 0;
  private acc = 0;
  /** Onde estava a lança que saiu da mão: volta a ser dele quando a pegar. */
  private away: Lance | null = null;
  /** Quem ele segura, quem o segura, e o quanto está se debatendo. */
  grip: Dweller | null = null;
  captor: Dweller | null = null;
  steed: Dweller | null = null;
  readonly rider = null;
  private fuss = 0;
  private throws = {};
  private stabs = {};
  /** O que o botão faria, para o desenho dele. */
  next: Deed = { verb: 'voice' };
  /** Some por uma passagem: ninguém o vê nem alcança. */
  absent = false;
  private boxes: Zone[] = [];

  constructor(readonly being: Being) {
    this.badge = badgeOf(being);
    this.full = fullLife(being);
    this.mass = massOf(being);
    this.slug = new Slug({ ...HERO, scars: being.scars });
    this.rearm();
  }

  /** A lança do indivíduo vai para a mão, ou para as costas se ela estiver ocupada. */
  rearm() {
    this.stray();
    const lance = lanceOf(this.being.spear);
    this.view.lance = lance;
    this.combat.arm(lance ? lance.shaft.density : null, lance && legendary(lance.shaft.key) ? 5 : 0);
    this.combat.stowed = !!lance && this.being.carry !== null;
  }
  /** A que ainda voava, se ele fica com outra ou sai da sala, cai onde está. */
  private stray() {
    const { away, being, combat, stage } = this;
    if (!away || !combat.loose) return;
    stage.drop({ type: 'spear', ...away }, clamp(combat.spear.x, 8, stage.land.width - 8), clamp(combat.spear.y, 8, stage.land.height - 8), 0, 0, being.id).kept = this.dead;
    this.away = null;
  }

  /** Pega uma lança que estava em (x, y); devolve a que ele tinha. */
  equip(lance: Lance, x: number, y: number, angle: number): Lance | null {
    const old = this.being.spear;
    this.being.spear = lance;
    this.rearm();
    this.view.fetch(x, y, angle);
    return old;
  }
  /** Entrega a lança que leva. */
  surrender(): Lance | null {
    const own = this.being.spear;
    this.being.spear = null;
    this.rearm();
    return own;
  }
  /** Estica a nadadeira por um instante. */
  reach() {
    this.gesture = { kind: 'give', power: 0.4 };
    this.stretch = 0.35;
  }

  /** Entra numa sala, no lugar e com o embalo que vierem da passagem. */
  enter(stage: Stage, x: number, y: number, more: Partial<Pick<Player, 'vx' | 'vy' | 'facing'>> = {}) {
    const { player } = this;
    this.stage = stage;
    this.gifts.changeRoom();
    player.revive(x, more.facing ?? player.facing, y);
    Object.assign(player, more);
    player.land = this.view.land = stage.land;
    player.grounded = stage.land.floor(x, TUNING.foot, y - 1, y + 1) !== null;
    this.absent = false;
    this.fresh = true;
    this.deed = this.meal = null;
    this.attacker = this.motion = null;
    this.entering = this.quiet = 0;
    this.being.room = stage.id;
    this.slug.settle(player);
    stage.enter(this);
  }
  /** O mesmo indivíduo, de volta depois de cair: inteiro, com alguma fome e de mãos vazias. */
  rise() {
    const { being, combat } = this;
    being.died = null;
    being.life = this.full;
    being.fuel = reserveOf(being) * 0.55;
    being.flesh = being.whole = 0;
    being.limbs = {};
    being.spear = being.carry = being.belt = this.away = null;
    being.bag.fill(null);
    combat.reset();
    this.rearm();
    this.hot = this.noise = 0;
    this.gifts.reset();
    being.blazeUntil = 0;
    being.snaggedUntil = 0;
    this.says = this.gesture = this.deed = this.meal = null;
    this.waking = 1.6;
  }

  // ------------------------------------------------------------------ como os outros o veem

  spare(target: Life) { return this.gifts.protect(target); }
  get x() { return this.player.x; }
  get y() { return this.player.y - this.tall / 2; }
  get foot() { return this.player.y; }
  get vx() { return this.player.vx; }
  get vy() { return this.player.grounded ? 0 : this.player.vy; }
  readonly half = TUNING.halfWidth;
  get tall() { return this.player.height; }
  get facing() { return this.player.facing; }
  get mode(): Mode { const p = this.player; return p.swimming ? 'swim' : p.climbing ? 'climb' : p.grounded ? 'ground' : 'air'; }
  get dead() { return this.player.dead; }
  get stunned() { return this.player.stun > 0; }
  private motion: Display | null = null;
  get display() {
    if (this.stunned || this.dead) return null;
    if (this.motion && this.stage.time - this.motion.at < 0.36) return this.motion;
    return null;
  }
  get restingWeapon() { return this.weapon === 'held' && this.slug.restingWeapon; }
  get weapon(): Weapon {
    const { combat } = this;
    return combat.spear.state === 'flying' ? 'thrown' : !combat.owned ? 'none' : combat.stowed ? 'back' : combat.aiming || combat.stabbing ? 'aimed' : 'held';
  }
  get gaze() {
    const { combat } = this;
    if (this.dead) return null;
    return combat.stabbing ? combat.stabAngle : combat.aiming ? combat.aim : this.facing > 0 ? 0 : PI;
  }
  get poised() { return !this.dead && this.player.coiling; }
  get tense() { return this.dead ? 0 : this.combat.aiming || this.combat.stabbing || this.player.coiling || this.player.pouncing ? 1 : this.says === 'threat' ? 0.8 : 0; }
  get striking() { return this.dead ? null : this.combat.stabbing ? 'act' as const : this.combat.aiming || this.player.coiling ? 'warn' as const : null; }
  get hidden() {
    if (this.absent) return 1;
    if (this.gifts.veiled) return 1;
    const { player } = this;
    if (!player.ducking || player.sliding) return player.submerged ? 0.35 : 0;
    // Abaixado some mais, e num buraco da parede mais ainda.
    return this.stage.haunts.some((h) => h.kind === 'hollow' && abs(h.x - player.x) < 22 && abs(h.y - player.y) < 14) ? 0.82 : 0.42;
  }
  get glow() { return this.dead ? 0 : 0.8 * this.wick.level; }
  readonly wick = new Wick();
  get low() { return this.player.ducking || this.says === 'calm'; }
  readonly crowned = false;
  get bulk() { return this.mass * (this.says === 'threat' ? 1.35 : this.low ? 0.9 : 1); }
  signs: Signs = { gore: 0, gaunt: 0, ebb: 0, lack: 0 };
  get gore() { return this.dead ? 0 : this.signs.gore; }
  get gaunt() { return this.dead ? 0 : this.signs.gaunt; }
  private pulse = new Pulse();
  get stoop() { return this.dead ? 0 : stoopOf(this.being); }
  readonly young = false;
  readonly courting = false;
  get remains() { return this.dead ? this.being.flesh / HUNGER.flesh : 0; }
  get sign() { return this.says; }
  get offer() { return this.gesture?.kind === 'give' ? this.being.carry : null; }
  get held() { return this.combat.armed ? null : this.being.carry; }
  readonly wall = null;
  zones(): readonly Zone[] { return this.absent ? [] : this.boxes.length ? this.boxes : (this.boxes = zonesOf(this.player, 1)); }
  get lightsOn() {
    const item = this.dead ? null : lampOf(this.being);
    const l = this.wick.light(item);
    if (!l) return [];
    const hand = this.slug.handAt(this.player);
    return [{ ...l, ...(item === this.being.belt ? this.slug.thighAt(this.player) : { x: hand.x, y: hand.y + 4 }) }];
  }
  get menace(): Threat | null {
    const { combat, player } = this;
    const { spear } = combat;
    if (spear.state === 'flying') { const t = tipOf(spear); return { state: 'flying', x: t.x, y: t.y, angle: spear.angle, id: this.throws }; }
    if (!combat.armed) return null;
    const hand = handOf(player);
    const [state, aim, long] = combat.stabbing ? ['stabbing', combat.stabAngle, 21 + combat.extra + combat.stabReach] as const : combat.aiming ? ['aiming', combat.aim, 12] as const : ['held', combat.aim, 12] as const;
    return { state, x: hand.x + cos(aim) * long, y: hand.y + sin(aim) * long, angle: aim, id: this.stabs };
  }

  // ------------------------------------------------------------------ o passo

  private felt = 0;
  chill = 0;
  step(dt: number) {
    const { player, combat, stage, being } = this;
    if (this.gifts.busy) this.pad = IDLE;
    const pad = this.pad;
    // Lutar fecha a bolsa.
    if (pad.parryPressed || (pad.attackPressed && this.combat.armed) || this.player.dead) this.bagged = false;
    if (pad.attackPressed || pad.parryPressed || player.dead) this.album = false;
    this.boxes = [];
    this.noise = max(0, this.noise - dt * 2.2);
    this.voiced = max(0, this.voiced - dt);
    this.quiet = max(0, this.quiet - dt);
    if (this.absent) return;
    if (player.dead) { this.lie(dt); return; }
    this.hot = max(0, this.hot - dt);
    // O frio e o calor cobram dele o mesmo que de todos.
    if (this.stage.time > this.felt) { this.felt = this.stage.time + 1; this.chill = this.stage.harsh(this); }

    burn(being, dt, false, this.chill);
    combat.vigor = (this.gifts.slow && this.gifts.has('skraev') ? 3 : 1) * pace(being) * (1 - (being.weakness ?? 0)*0.55);
    player.spring = springOf(being);
    player.vigor = (1 + this.gifts.blaze * 0.65) * (1 - (being.weakness ?? 0) * 0.55) * pace(being) * ((being.snaggedUntil ?? 0) > stage.time ? 0.44 : 1) * min(1, gait(being)) * burden(this.mass, loadOf(this.grip, this.captor));
    this.squirm(dt, pad);
    player.weight = combat.owned ? combat.density : 1;
    if (this.gifts.busy || being.souls?.length) this.gifts.tick(dt, pad);

    if (this.waking > 0) {
      const { jumpPressed, attackPressed, parryPressed, axis } = pad;
      this.waking = this.waking < 0.9 && (axis || jumpPressed || attackPressed || parryPressed) ? 0 : this.waking - dt;
      this.pad = IDLE;
    }
    const pads = this.wield(dt, this.pad);
    if (this.steed && this.saddle(dt, pads)) { /* quem anda é o outro */ }
    else {
      for (const event of player.step(dt, { ...pads, slow: pads.slow || combat.aiming }, stage.land)) this.onBody(event);
      this.toil(dt);
    }
    this.ailing(dt);
    const lamp = lampOf(being);
    this.wick.step(dt, lamp, lamp ? stage.ambient(player.x, player.y - 12, FAINT) : 1);
    if (tend(lamp, dt, player.x, player.y, stage.lit?.lamps ?? [], this.wick.level > 0)) { stage.fx.sound('bell', player.x, player.y, 0.5, 1.2); stage.dust.spark(player.x + player.facing * 8, player.y - 12, 5, 40, -PI / 2, 1.2); }
    if (player.dead) { being.ache = player.air <= 0 ? 'drown' : 'fall'; this.die(null); return; }
    this.bumps();
    const targets = stage.targets(this, combat.reaching(player));
    const { boxes, whose } = targets;
    if (this.echoes.length) this.echoes = this.echoes.filter(echo =>
      echo.step(dt, stage, stage.targets(this, echo.flight.reaching(player)), (e, hit) => this.strike(e, hit.whose[e.target]!, hit.boxes[e.target]!.part === 'head', echo)));
    // A lança pode atingir algo no próprio quadro em que é solta.
    let echo: Echo | undefined;
    for (const event of combat.step(dt, pads, player, stage.land, boxes)) {
      if (event.type === 'throw' && being.spear && this.gifts.has('zagaia')) {
        echo = new Echo(being.spear, combat);
        this.echoes.push(echo);
      }
      this.onCombat(event, whose, boxes, echo);
    }
    if (echo) combat.arm(echo.flight.density, echo.flight.spear.extra);

    if ((stage.ticks & 7) === 0) this.next = this.choose();
    this.lava(dt);

    const resting = player.grounded && abs(player.vx) < 4 && !this.deed && !combat.aiming && !combat.stabbing;
    this.still = resting ? this.still + dt : 0;
    if (!this.hot) mend(being, this.full, dt, this.still > RESTS ? 160 : 420);
    this.pose(dt);
    this.exits(dt);
  }

  /** O corpo dele mostra como está do mesmo jeito que o de todos. */
  private ailing(dt: number) {
    const { being, stage, player, slug } = this;
    this.signs = signsOf(being);
    const beat = this.pulse.step(dt, this.signs, Math.random);
    // No meio da luta a fisgada não mexe no corpo: só quem joga manda nele.
    slug.ail = this.hot || combatBusy(this.combat) ? null : this.pulse.ail;
    slug.gore += (this.signs.gore - slug.gore) * ease(8, dt);
    slug.gaunt = this.signs.gaunt;
    const { x, y, facing } = player;
    if (beat === 'better') stage.dust.feather(x, y - 16, 3, HERO.arm, 30);
    else if (beat === 'pang' || beat === 'starve') {
      stage.fx.sound('purr', x, y, 0.14, 0.68);
      const at = slug.mouthAt(player);
      stage.dust.spark(at.x + facing, at.y + 1, 2, 10, PI / 2, 0.5, '#cfe6ee');
    }
  }

  private toil(dt: number) {
    const { player, being } = this;
    const v = hypot(player.vx, player.vy);
    if (player.swimming) { if (v > 20) spend(being, 'swim', (v / SWIM.speed) * dt); }
    else if (player.climbing) { if (abs(player.vy) > 6) spend(being, 'climb', dt); }
    else if (player.grounded && abs(player.vx) > 8) spend(being, player.pushing ? 'push' : 'run', min(1.4, abs(player.vx) / TUNING.runSpeed) ** 1.4 * dt);
  }

  private lava(dt: number) {
    const { player, stage } = this;
    if (stage.land.fluid(player.x, player.y - 2) === 2 && stage.random() < dt * 6) this.take({ from: null, hurt: 0.5, x: player.x, y: player.y, angle: -PI / 2, push: 260, how: 'burn', part: 'leg' });
  }

  // ------------------------------------------------------------------ os botões

  /** Traduz os botões no que o corpo e a lança fazem agora. */
  /** Com o mapa aberto, e o quanto ele já se desenrolou. */
  reading = false;
  unfold = 0;
  private wield(dt: number, pad: Pad): Pad {
    const { player } = this;
    const out: Pad = { ...pad };
    this.stowing(dt, out);
    if (player.stun > 0) this.deed = this.meal = null;
    if (pad.attackPressed && player.stun <= 0) {
      this.deed = this.choose();
      this.pressed = 0;
      this.open = true;
      if (this.deed.verb !== 'stab') this.begin(this.deed);
    }
    // Andar, pular, lutar ou apanhar fecha o mapa.
    if (this.reading && (this.being.carry?.type !== 'map' || player.stun > 0 || player.dead || pad.axis !== 0 || pad.jumpPressed || pad.parryPressed || player.swimming || this.captor)) this.reading = false;
    this.unfold = this.reading ? min(1, this.unfold + dt * 5) : max(0, this.unfold - dt * 7);
    const { deed } = this;
    if (deed && deed.verb !== 'stab') {
      out.attackPressed = out.attackHeld = out.attackReleased = false;
      if (pad.attackHeld) {
        this.pressed += dt;
        // Segurou a comida diante de alguém: estende a ele, em vez de comer.
        if (deed.verb === 'eat' && deed.who && !deed.who.dead && this.pressed > HOLD && this.being.carry && hypot(pad.aimX, pad.aimY) < 0.5) {
          this.meal = null;
          this.hand(deed.who, this.being.carry);
          this.deed = { verb: 'voice' };
          this.open = false;
        }
        this.speak(pad);
        // Espera o primeiro gesto ou a soltura, o que vier antes. Um toque, uma emissão.
        if (deed.verb === 'voice' && this.open && this.pressed >= 0.1 && !this.says) this.voice('call');
        if (this.pressed > HOLD && !this.grip) out.slow = true;
      } else {
        if (pad.attackReleased || this.pressed > 0) this.finish(deed, pad);
        this.deed = null;
      }
    }
    if (this.grip && !pad.parryHeld) this.stage.release(this);
    if (!this.deed || this.deed.verb === 'stab') { if (!this.meal) this.says = null; }
    if (this.meal) { this.dine(dt, pad); out.slow = true; }
    return out;
  }

  /** Quem o botão secundário agarraria agora: só de mão livre e com alguém ao alcance. */
  get graspable(): Dweller | null {
    const { being, combat, player } = this;
    return this.grip ?? (!HOLDING.on || being.carry || combat.armed || combat.loose || player.dead ? null : this.within());
  }
  /** A nadadeira fecha em quem está junto, e só abre quando ele soltar o botão. */
  private seize(): boolean {
    const who = this.graspable;
    if (!who || !this.stage.clasp(this, who)) return false;
    this.deed = this.meal = this.says = null;
    this.stage.fx.sound('turn', this.x, this.y, 0.5, 0.85);
    this.noise = max(this.noise, 0.2);
    return true;
  }
  /** Quem está ao alcance da nadadeira, de preferência na frente. */
  private within(): Dweller | null {
    let best: Dweller | null = null;
    let near: number = GRIP.reach;
    for (const l of this.stage.lives) {
      if (l === this || l.hidden > 0.6) continue;
      const gap = gapOf(this, l) + ((l.x - this.x) * this.facing < -4 ? 4 : 0);
      if (gap < near) [best, near] = [l, gap];
    }
    return best;
  }

  // ------------------------------------------------------------------ montado

  readonly seat = { x: 0, y: 0 };
  get reins() {
    const { pad, combat, player } = this;
    const idle = player.stun > 0 || this.waking > 0;
    return { x: idle ? 0 : pad.axis, y: idle || combat.aiming || this.deed ? 0 : pad.aimY };
  }
  sit(x: number, foot: number, { vx, vy }: Peer) {
    const { player, stage: { land } } = this;
    player.uncoil();
    if (player.climbing) player.hoist();
    // Passou rente a uma pedra: ela o varre das costas do outro.
    this.swept = land.solid(x, foot - 13) && !land.solid(player.x, player.y - 13);
    if (!this.swept) [player.x, player.y] = [x, foot];
    [player.vx, player.vy, player.grounded] = [vx, vy, true];
  }
  alight({ facing }: Life, thrown: boolean) {
    const { player, stage } = this;
    player.grounded = false;
    if (!thrown) return;
    player.knock(-facing * 130, -170, 0.25);
    stage.fx.sound('hurt', player.x, player.y, 0.5);
    stage.dust.burst(player.x, player.y, 8, 80);
  }
  private swept = false;
  /** Nas costas do outro. Pular desce, e a água pela cabeça também. Falso se ele já não está lá. */
  private saddle(dt: number, pad: Pad): boolean {
    const { player, stage } = this;
    player.stun = max(0, player.stun - dt);
    const line = stage.land.water(player.x, player.y - 9);
    if (pad.jumpPressed || line !== null || this.swept) {
      this.swept = false;
      stage.dismount(this);
      player.grounded = true;
      return false;
    }
    if (pad.axis) player.facing = sign(pad.axis);
    this.stats.ridden += dt;
    return true;
  }

  // ------------------------------------------------------------------ segurar e ser segurado

  get arm() {
    const { x, y, facing, ducking } = this.player;
    return { x: x + facing * 2, y: y - (ducking ? 7 : 13), long: 11 };
  }
  get jaw() { return jawOf(this.being); }
  get wriggle() { return this.captor && !this.dead && !this.stunned ? this.fuss * (1 - lack(this.being) * 0.4) : 0; }
  /** Preso, puxar para longe já é se debater; cada botão apertado é um safanão. */
  private squirm(dt: number, pad: Pad) {
    const { captor, player } = this;
    if (!captor) { this.fuss = 0; return; }
    const away = pad.axis !== 0 && pad.axis * (captor.x - player.x) <= 0 ? 0.6 : pad.axis || abs(pad.aimY) > 0.5 ? 0.3 : 0;
    this.fuss += (away - this.fuss) * ease(this.fuss > away ? 3 : 12, dt);
    if (pad.jumpPressed || pad.attackPressed || pad.parryPressed) this.fuss = min(1.5, this.fuss + 0.55);
  }
  tug(dx: number, dy: number, dvx: number, dvy: number) { this.player.tug(dx, dy, dvx, dvy); }
  hoist() { this.player.hoist(); }
  freed(_by: Life, fought: boolean) {
    if (!fought || this.dead) return;
    const { player, stage } = this;
    stage.dust.burst(player.x, player.y, 6, 70);
    stage.fx.sound('turn', player.x, player.y, 0.6, 1.3);
  }
  slipped() {
    const { stage, player } = this;
    this.deed = null;
    this.stretch = 0;
    stage.fx.sound('turn', player.x, player.y, 0.6, 1.1);
    stage.dust.burst(player.x + player.facing * 8, player.y - 8, 4, 50);
  }

  /** O botão secundário cuida do que está na mão: um toque guarda (ou traz a lança das costas), segurar larga no chão. De mão livre, segurar agarra. */
  private stowing(dt: number, out: Pad) {
    const { being, combat, player, stage } = this;
    const pressed = out.parryPressed;
    // O parry saiu por enquanto: a lança nunca recebe o aperto.
    out.parryPressed = false;
    if (pressed) this.stow = 0;
    if (this.stow < 0) return;
    if (player.stun > 0 || player.dead) { this.stow = -1; return; }
    const busy = combat.aiming || combat.stabbing || combat.recovering;
    if (out.parryHeld) {
      this.stow += dt;
      // De mão livre, junto de um corpo ou de um bicho, segurar é agarrar.
      if (this.stow > HOLD && this.seize()) { this.stow = -1; return; }
      if (this.stow < DROP || busy) return;
      if (being.carry) this.lay(0, -6);
      else if (combat.armed && being.spear) {
        const lance = being.spear;
        being.spear = null;
        this.rearm();
        stage.drop({ type: 'spear', ...lance }, player.x + player.facing * 9, player.y - 6, 0, -6, being.id);
        stage.fx.sound('drop', player.x, player.y, 0.5);
      } else return;
      this.stow = -1;
      return;
    }
    this.stow = -1;
    if (busy) return;
    if (being.carry) {
      // Sem espaço na bolsa, um toque não joga nada fora.
      if (!being.bag.includes(null)) return;
      this.putAway();
      if (combat.owned) combat.stowed = false;
      stage.fx.sound('stash', player.x, player.y, 0.8);
    } else if (combat.owned) {
      combat.stowed = !combat.stowed;
      if (combat.stowed) this.gifts.sheath();
      stage.fx.sound(combat.stowed ? 'duck' : 'pickup', player.x, player.y, 0.65, 1.2);
    }
  }
  /** O que está na mão vai para a bolsa ou, sem espaço, para o chão. */
  private putAway() {
    const { being, player, stage } = this;
    const { carry } = being;
    if (!carry) return;
    being.carry = null;
    const free = being.bag.indexOf(null);
    if (free >= 0) being.bag[free] = carry;
    else stage.drop(carry, player.x + player.facing * 6, player.y - 8, player.facing * 20, -30, being.id);
  }
  /** Troca o que está na mão com um espaço da bolsa. */
  swap(slot: number) {
    if (this.gifts.busy) return;
    const { being, combat, player, stage } = this;
    if (player.dead || combat.aiming) return;
    const item = being.bag[slot] ?? null;
    if (!item && !being.carry) return;
    being.bag[slot] = being.carry;
    being.carry = item;
    if (combat.owned) combat.stowed = item !== null;
    stage.fx.sound('stash', player.x, player.y, 0.8, item ? 1.1 : 0.95);
  }
  /** O encaixe da coxa: tira dele a lanterna para a mão, ou prende nele a que está na mão. */
  unhook() {
    const { being, combat, player, stage } = this;
    if (player.dead || combat.aiming) return;
    const { belt } = being;
    if (being.carry && being.carry.type !== 'lantern') {
      if (!belt || !being.bag.includes(null)) return;
      this.putAway();
    }
    if (!belt && !being.carry) return;
    [being.belt, being.carry] = [being.carry, belt];
    if (combat.owned) combat.stowed = being.carry !== null;
    stage.fx.sound('stash', player.x, player.y, 0.8, 1.15);
  }
  /** Devolve à bolsa o que está na mão, e a lança volta para ela. */
  clearHand() {
    if (this.gifts.busy) return;
    this.putAway();
    if (this.combat.owned) this.combat.stowed = false;
  }

  /** O que o botão de ação faria agora. Com a lança na mão, é sempre ela. */
  private choose(): Deed {
    const { combat, player, being, stage } = this;
    if (this.grip) return this.grip.dead && this.grip.being.flesh > 0 && edible(this.grip.being) && !full(being) ? { verb: 'eat', who: this.grip } : { verb: 'voice' };
    if (combat.armed || combat.canPick) return { verb: 'stab' };
    const [x, y] = [player.x, player.y];
    if (this.bench?.offers(this)) return { verb: 'forge' };
    const { carry } = being;
    // Aberto, o mapa se fecha antes de qualquer outra coisa.
    if (this.reading) return { verb: 'map' };
    if (carry?.type === 'soul') return { verb: 'absorb' };
    // Comida na mão é para comer; segurando, diante de alguém, é para dar. De barriga cheia, só resta dar, ou largar.
    if (isFood(carry) && !full(being) && eats(being.kind, carry)) return { verb: 'eat', who: this.ahead(GRASP.give) ?? undefined };
    if (carry && carry.type !== 'map') {
      const who = this.ahead(GRASP.give);
      if (who) return { verb: 'give', who };
    }
    let best: Deed | null = null;
    let near = Infinity;
    for (const t of stage.things) {
      if (t.pin) continue;
      const [dx, dy] = [t.x - x, t.y - (player.swimming ? y - 6 : y)];
      const d = t.item.type === 'spear' ? this.along(t) : hypot(dx, dy * (dy < 0 ? 0.6 : 1));
      if (d > GRASP.thing || d >= near) continue;
      // De mão cheia e desarmado, a lança vale mais que o resto.
      [best, near] = [{ verb: 'take', thing: t }, d - (t.item.type === 'spear' ? 8 : 0)];
    }
    if (best) return best;
    if (carry?.type === 'map') return { verb: 'map' };
    for (const f of stage.fruits) {
      if (f.ripe < 1) continue;
      const d = hypot(f.x - x - player.facing * 3, (f.y - (y - 15)) * 0.72);
      if (d < GRASP.fruit && d < near) [best, near] = [{ verb: 'take', fruit: f }, d];
    }
    if (best) return best;
    for (const l of stage.lives) if (l !== this && l.dead && l.being.flesh > 0 && edible(l.being) && palatable(this.being.kind, l.being.kind) && gapOf(this, l) < GRASP.corpse) return { verb: 'take', who: l };
    // Junto de quem confia nele a ponto de o levar.
    if (this.steed) return { verb: 'ride' };
    const friend = this.ahead(10);
    if (friend && !carry && !friend.rider && massOf(friend.being) > this.mass / 0.42 && carries(friend.being, this.badge)) return { verb: 'ride', who: friend };
    return { verb: 'voice' };
  }
  /** Distância até a lança caída, contada pela haste. */
  private along(t: Thing) {
    const { x, y } = this.player;
    const [dx, dy] = [cos(t.angle), sin(t.angle)];
    const [px, py] = [x - t.x, y - 6 - t.y];
    const k = clamp(px * dx + py * dy, -17, t.item.type === 'spear' && legendary(t.item.shaft) ? 22 : 17);
    return hypot(px - dx * k, py - dy * k);
  }
  /** Quem está na frente dele, vivo e acordado. */
  private ahead(reach: number): Dweller | null {
    let best: Dweller | null = null;
    let near = reach;
    for (const l of this.stage.lives) {
      if (l === this || l.dead || l.hidden > 0.6 || (l.x - this.x) * this.facing < -4) continue;
      const gap = gapOf(this, l);
      if (gap < near) [best, near] = [l, gap];
    }
    return best;
  }

  /** O instante em que o botão desce. */
  private begin(deed: Deed) {
    if (deed.verb === 'absorb') {
      const item = this.being.carry;
      if (item?.type === 'soul') this.gifts.consume();
      this.open = false;
      return;
    }
    if (deed.verb === 'forge') { this.bench!.use(this); return; }
    if (deed.verb === 'take') { this.grab(deed); return; }
    if (deed.verb === 'eat') {
      const from = deed.who?.dead ? deed.who : null;
      if (from) this.stats.meals++;
      this.meal = { from, left: BITE * (from ? 1 : 2) };
      this.open = true;
      return;
    }
    if (deed.verb === 'ride') { this.climb(deed.who ?? null); return; }
  }
  /** Sobe em quem deixou, ou desce de quem o leva. */
  private climb(who: Dweller | null) {
    const { stage, player } = this;
    if (!who) { stage.dismount(this); return; }
    if (!stage.mount(this, who)) { this.voice('call'); return; }
    stage.fx.sound('land', player.x, player.y, 0.5, 1.2);
    stage.dust.burst(player.x, player.y, 5, 40);
  }

  /** Enquanto o botão está seguro, o direcional diz o que ele quer com a voz. */
  private speak(pad: Pad) {
    if (!this.open || this.pressed < 0.1) return;
    const [x, y] = [pad.aimX, pad.aimY];
    if (hypot(x, y) < 0.5) return;
    const { being } = this;
    const next: Sign = y < -0.5 && abs(y) >= abs(x) ? 'threat' : y > 0.5 && abs(y) >= abs(x) ? 'calm' : 'point';
    if (being.carry && next !== 'threat') return;
    // Junto de alguém, para o lado é puxar, não apontar.
    if (next === 'point' && (this.grip || this.deed?.verb === 'eat')) return;
    this.meal = null;
    // O gesto pode mudar depois de chamar. O som não se repete.
    if (this.says === next || (this.quiet > 0 && this.says !== 'call')) return;
    const { player } = this;
    if (next === 'point') player.facing = sign(x);
    if (next === 'threat' && throwable(being.carry)) {
      this.motion = { kind: 'raise', at: this.stage.time, angle: this.facing > 0 ? 0 : PI };
    }
    if (being.carry || this.says) this.says = next;
    else this.voice(next);
  }

  private finish(deed: Deed, pad: Pad) {
    const { being } = this;
    if (deed.verb === 'voice' && this.open && !this.says && this.pressed < 0.1) this.voice('call');
    const tap = this.pressed < HOLD;
    const { carry } = being;
    if (deed.verb === 'map' && tap) {
      this.reading = !this.reading;
      this.stage.fx.sound('turn', this.player.x, this.player.y, 0.5, this.reading ? 1.3 : 1);
      return;
    }
    if (carry && deed.verb !== 'take' && !tap && this.open) {
      // Com algo na mão, para baixo é pousar no chão e para o lado é jogar.
      if (pad.aimY > 0.5 && abs(pad.aimY) >= abs(pad.aimX)) this.lay(0, -6);
      else if (abs(pad.aimX) > 0.5) this.lay(sign(pad.aimX) * 190, -150);
      return;
    }
    if (deed.verb === 'give' && deed.who && carry) this.hand(deed.who, carry);
  }
  private lay(vx: number, vy: number) {
    const { being, player, stage } = this;
    const { carry } = being;
    if (!carry) return;
    being.carry = null;
    if (vx && throwable(carry)) this.motion = { kind: 'toss', angle: vx > 0 ? 0 : PI, at: stage.time };
    stage.drop(carry, player.x + player.facing * 9, player.y - (vx ? 14 : 4), vx + player.vx * 0.5, vy, being.id);
    stage.fx.sound(vx ? 'throw' : 'drop', player.x, player.y, 0.4, 1.3);
    this.noise = max(this.noise, 0.3);
  }
  /** Estende o que tem na mão; quem decide se quer é o outro. */
  private hand(who: Dweller, item: Item) {
    const { being, stage, player } = this;
    this.gesture = { kind: 'give', power: 0.4 };
    this.stretch = 0.7;
    if (!who.receive(item, this)) { this.voice('call'); return; }
    being.carry = null;
    this.stats.gifts++;
    stage.fx.sound(item.type === 'spear' ? 'pickup' : 'stash', player.x, player.y, 0.7, 1.15);
    stage.dust.ring((who.x + player.x) / 2, player.y - 14, 0, '#ffe9a8', 7, 0.4);
    feel(being, who.badge.id, { like: 0.2 }, stage.time);
  }

  private grab({ thing, fruit, who }: Deed) {
    const { being, stage, player, combat } = this;
    let item: Item | null = null;
    if (fruit) item = stage.pluck(fruit);
    else if (who) item = tear(being, who.being);
    else if (thing && stage.take(thing, this)) item = thing.item;
    if (!item) return;
    this.noise = max(this.noise, 0.2);
    const at = fruit ?? thing ?? { x: clamp(player.x + player.facing * 8, who!.x - who!.half, who!.x + who!.half), y: who!.y };
    if (item.type === 'spear') {
      const old = being.spear;
      being.spear = lanceIn(item);
      const [x, y, angle] = [thing!.x, thing!.y, thing!.angle];
      this.rearm();
      this.view.fetch(x, y, angle);
      if (old) stage.drop({ type: 'spear', ...old }, player.x, player.y - 6, -player.facing * 30, -40, being.id);
      stage.fx.sound('pickup', player.x, player.y);
      const hand = handOf(player);
      stage.dust.spark(hand.x, hand.y, 6, 50);
      return;
    }
    // A lanterna vai direto para a coxa.
    if (girds(being, item)) { being.belt = item; stage.fx.sound('stash', player.x, player.y, 0.9, 1.15); return; }
    // O que já estava na mão abre lugar.
    this.putAway();
    being.carry = item;
    if (item.type === 'soul') won(this.stats, item.of);
    if (combat.owned) combat.stowed = true;
    if (!who) stage.fx.sound(item.type === 'fruit' ? 'pluck' : 'stash', player.x, player.y, 0.9);
    if (isFood(item)) stage.dust.spark(at.x, at.y, 5, 50, -PI / 2, 1.4, crumbs(item));
    if (who) stage.fx.sound('chew', at.x, at.y, 0.35, 0.9);
  }

  /** Come o que está à frente, ou o que tem na mão. Do cadáver, um toque basta: segue comendo até ele se mexer. */
  private dine(dt: number, pad: Pad) {
    const { being, stage, player, slug } = this;
    const m = this.meal!;
    m.left -= dt;
    this.chew -= dt;
    const mouth = slug.mouthAt(player);
    if (m.from) {
      const off = m.left <= 0 && (pad.axis !== 0 || pad.jumpPressed || pad.parryPressed || abs(pad.aimY) > 0.6);
      if (off || gapOf(this, m.from) > GRASP.corpse + 6 || !eat(being, m.from.being, dt * 1.6)) { this.meal = null; return; }
      if (this.chew <= 0) {
        this.chew = 0.34;
        this.noise = max(this.noise, 0.3);
        stage.fx.sound('chew', player.x, player.y, 0.3, 1.2);
        stage.dust.spark(mouth.x, min(mouth.y, player.y - 3), 3, 46, -PI / 2, 1, crumbs({ type: 'meat', from: m.from.being.kind, food: 1 }));
      }
      return;
    }
    const { carry } = being;
    if (!isFood(carry)) { this.meal = null; return; }
    if (this.chew <= 0) {
      this.chew = 0.3;
      stage.fx.sound('chew', player.x, player.y, 0.3, 1.5);
      stage.dust.spark(mouth.x, mouth.y, 3, 40, -PI / 2, 1.2, crumbs(carry));
    }
    if (m.left > 0) return;
    // O que não coube na barriga continua na mão.
    if (savor(being, carry)) { being.carry = null; this.stats.meals++; }
    if (carry.type === 'fruit' && FRUITS[carry.of].air) player.air = 1;
    this.meal = null;
  }

  voiceAt() {
    this.gifts.voice();
    this.stats.voices++;
    this.voiced = 0.3;
    this.noise = max(this.noise, 0.75);
    const at = this.slug.mouthAt(this.player);
    return { x: at.x + this.facing * 3, y: at.y };
  }

  private voice(what: Sign) {
    if (this.quiet > 0) return;
    const { stage, attacker } = this;
    this.quiet = QUIET;
    this.says = what;
    let kind: Call['kind'] = 'greet';
    let about: Life | null = null;
    if (what === 'threat') kind = 'warning';
    else if (what === 'calm' || this.low) kind = 'calm';
    else if (what === 'point') { kind = 'point'; about = this.pointed(); }
    else if (attacker && stage.time - attacker.at < 4 && !attacker.who.dead && stage.lives.some(l => l === attacker.who)) {
      about = attacker.who;
      kind = (this.x - about.x) * this.vx > 0 && abs(this.vx) > 45 ? 'alarm' : 'help';
    } else if (abs(this.vx) > 65) {
      // Uma fuga só denuncia uma perseguição observável, nunca a intenção de quem corre atrás.
      const behind = stage.lives.find(l => l !== this && !l.dead && (this.x - l.x) * this.vx > 0 &&
        l.vx * this.vx > 0 && abs(l.vx) > 40 && gapOf(this, l) < 110 && l.tense > 0.3 && stage.toward(l) === this && stage.clear(this.x, this.y, l.x, l.y));
      if (behind) { kind = 'alarm'; about = behind; }
    }
    stage.call({ from: this, kind, about, x: this.x, y: this.y, far: 240 });
  }
  /** Quem está na direção em que ele aponta. */
  private pointed(): Life | null {
    let best: Life | null = null;
    let near = 240;
    for (const l of this.stage.lives) {
      const dx = (l.x - this.x) * this.facing;
      if (l === this || l.dead || dx < 4 || abs(l.y - this.y) > dx * 0.8 + 24 || l.hidden > 0.6) continue;
      if (!this.stage.clear(this.x, this.y, l.x, l.y)) continue;
      if (dx < near) [best, near] = [l, dx];
    }
    return best;
  }

  // ------------------------------------------------------------------ o que acontece

  /** Esbarra em quem barra a passagem. */
  private bumps() {
    const { stage, player } = this;
    for (const l of stage.lives) {
      const { wall } = l;
      if (!wall || l === this || l === this.steed) continue;
      const side = player.collide(wall, { mass: l.bulk, vx: l.vx, push: (dv) => l.nudge(dv) });
      if (side === 'top') {
        stage.dust.spark(player.x, player.y, 6, 60);
        stage.fx.sound('land', player.x, player.y);
      } else if (side && player.bump > 60) {
        const force = min(1, player.bump / 260);
        const to = l.x > player.x ? 1 : -1;
        stage.dust.burst(player.x + to * 8, player.y, Math.round(3 + force * 9), 40 + force * 70, to);
        stage.fx.sound('land', player.x, player.y, 0.5 + force * 0.5, 0.85);
        if (force > 0.7) { stage.fx.pause(0.04, this, l); stage.fx.shake(0.9, player.x, player.y); }
      }
    }
  }

  private onBody(event: PlayerEvent) {
    const { player, slug, stage, being } = this;
    const { dust, fx } = stage;
    const { x, y } = player;
    this.gifts.body(event);
    slug.react(event, player);
    if (event === 'jump' || event === 'wallJump' || event === 'slideJump' || event === 'pounce') this.stats.jumps++;
    if (event === 'jump') {
      dust.burst(x, y, 14, 95);
      fx.sound('flip', x, y);
      spend(being, 'jump');
      this.noise = max(this.noise, 0.35);
    } else if (event === 'wallJump') {
      const wall = x + player.wall * 8;
      dust.spark(wall, y - 6, 14, 130, player.wall < 0 ? 0 : PI, 1.3);
      fx.sound('flip', x, y, 1, 1.15);
      fx.sound('land', x, y, 0.7);
      spend(being, 'jump');
      this.noise = max(this.noise, 0.45);
    } else if (event === 'duck') {
      dust.burst(x, y, 4, 40);
      fx.sound('duck', x, y);
    } else if (event === 'slide') {
      dust.burst(x, y, 10, 110, -player.facing);
      fx.sound('dash', x, y, 1, 0.8);
      fx.sound('turn', x, y);
      spend(being, 'dash');
      this.noise = max(this.noise, 0.5);
    } else if (event === 'coil') {
      dust.burst(x, y, 3, 30);
      fx.sound('turn', x, y, 0.45, 0.8);
    } else if (event === 'pounce' || event === 'slideJump') {
      dust.burst(x, y, 12, 120, -player.facing);
      fx.sound(event === 'pounce' ? 'dash' : 'flip', x, y);
      spend(being, 'dash');
      this.noise = max(this.noise, 0.5);
    } else if (event === 'land') {
      const hard = player.impact > 300;
      dust.burst(x, y, hard ? 16 : 8, hard ? 100 : 70);
      fx.sound(hard ? 'landHard' : 'land', x, y);
      this.noise = max(this.noise, hard ? 0.8 : player.impact > 120 ? 0.35 : 0.12);
    } else if (event === 'turn') {
      if (abs(player.vx) < 60) return;
      dust.burst(x, y, 4, 60, -player.facing);
      fx.sound('turn', x, y);
    } else if (event === 'splash') {
      const line = stage.land.water(x, y - 1) ?? y;
      const force = clamp(abs(player.vy) / 260, 0.25, 1);
      dust.splash(x, line, Math.round(8 + force * 14), 80 + force * 90);
      fx.sound('splash', x, line, 0.35 + force * 0.4, 1.15);
      this.noise = max(this.noise, 0.4 + force * 0.4);
    } else if (event === 'stroke') {
      dust.bubble(x - player.facing * 6, y - 7, 5);
      fx.sound('dash', x, y, 0.4, 0.7);
      spend(being, 'stroke');
      this.noise = max(this.noise, 0.35);
    } else if (event === 'bubble') {
      const at = slug.mouthAt(player);
      dust.bubble(at.x, at.y, player.air > 0.2 ? 1 : 2);
      if (player.air < 0.35) fx.sound('bubble', x, y, 0.25, 1 + (1 - player.air) * 0.4);
    } else if (event === 'gasp') fx.sound('splash', x, y, 0.25, 1.6);
    else if (event === 'grab') fx.sound('turn', x, y, 0.4, 1.3);
  }

  private onCombat(event: CombatEvent, whose: readonly Dweller[], boxes: readonly Zone[], echo?: Echo) {
    const { player, combat, stage, being, slug } = this;
    const { dust, fx } = stage;
    const { x, y, angle } = combat.spear;
    const hand = handOf(player);
    if (event.type === 'stab') {
      this.motion = { kind: 'spear', angle: combat.stabAngle, at: stage.time };
      this.stats.stabs++; this.stabs = {}; fx.sound('stab', player.x, player.y); spend(being, 'strike'); this.noise = max(this.noise, 0.4);
    }
    if (event.type === 'parry') { fx.sound('guard', player.x, player.y); spend(being, 'parry'); }
    if (event.type === 'full') { dust.spark(hand.x, hand.y - 4, 9, 100); fx.sound('full', player.x, player.y); }
    if (event.type === 'throw') {
      this.motion = { kind: 'throw', angle, at: stage.time };
      this.stats.throws++;
      if (!echo) { this.away = being.spear; being.spear = null; }
      this.throws = {};
      slug.release(angle);
      dust.spark(hand.x, hand.y, 3 + 6 * event.power, 60 + 120 * event.power, angle + PI, 0.5);
      if (event.power > 0.9) fx.shake(1, player.x, player.y);
      fx.sound('throw', player.x, player.y, 0.6 + 0.4 * event.power, 0.88 + 0.27 * event.power);
      spend(being, 'throw');
      this.noise = max(this.noise, 0.4);
    }
    if (event.type === 'stick' || event.type === 'drop') {
      dust.burst(x, y, 5, 40);
      fx.sound(event.type, x, y);
      if (echo) echo.stop();
      else this.rest(x, y, angle);
    }
    if (event.type === 'pickup') {
      being.spear = this.away;
      this.away = null;
      combat.stowed = being.carry !== null;
      dust.spark(hand.x, hand.y, 6, 50);
      fx.sound('pickup', player.x, player.y);
    }
    if (event.type === 'hit') this.strike(event, whose[event.target]!, boxes[event.target]!.part === 'head', echo);
  }
  /** A lança parou: agora é uma coisa no chão, de quem a pegar. */
  private rest(x: number, y: number, angle: number) {
    const { away, stage, combat, being } = this;
    if (away) stage.rest({ type: 'spear', ...away }, x, y, angle, being.id);
    this.away = null;
    combat.arm(null);
    combat.density = 1;
  }

  /** A lança acertou alguém: o peso do dano aparece na pausa, no tranco, nas faíscas e no som. */
  private strike({ x, y, angle, speed, kind }: Extract<CombatEvent, { type: 'hit' }>, o: Dweller, weak: boolean, echo?: Echo) {
    const { stage, being, combat, player } = this;
    const { dust, fx } = stage;
    if (echo && this.gifts.protect(o)) { echo.stop(); return; }
    const lance = echo?.lance ?? (kind === 'throw' ? this.away : being.spear);
    const edge = lance && edgeOf(lance.tip);
    const hurt = this.gifts.counter(o) + this.gifts.force(o) * lanceHurt(being, speed, o, angle, weak || this.gifts.located(o), echo?.flight.density ?? combat.density, lance);
    const weight = weightOf(hurt);
    const did = o.take({ from: this, edge: edge ?? undefined, hurt, x, y, angle, push: (kind === 'stab' ? 70 : 95) + weight * 110, how: kind === 'stab' ? 'spear' : 'throw', part: weak ? 'head' : partOf(o, x, y), kind: 'spear' });
    echo?.stop(o, { x, y, angle }, did === 'hit' && edge === 'hook', stage.time, hurt);
    if (did === 'miss') return;
    if (did === 'parry') {
      if (kind === 'stab') { player.knock(-sign(cos(angle)) * 90, -90, STUN); fx.pause(0.07, this, o); }
      return;
    }
    this.stats.hits++;
    this.gifts.hit(o);
    this.gifts.pierced(o, hurt);
    if (edge === 'hook' && kind === 'throw' && !echo && lance) {
      stage.pin(lance, o, { x, y, angle }, being.id, hurt);
      this.away = null;
      combat.arm(null);
    }
    if (edge === 'cut') {
      for (const side of [-1, 1]) dust.spark(x, y, 4, 85, angle + side * PI / 2, 0.14, '#fff8df');
    } else if (edge === 'crush') {
      dust.star(x, y, 11, '#ffda89');
      fx.shake(1.4, x, y);
    }
    dust.spark(x, y, 7 + weight * 22, 85 + weight * 110, angle + PI, 1);
    fx.pause(0.06 + weight * 0.12, this, o);
    if (weight > 0.2) fx.shake(0.8 + weight * 1.8, x, y);
    fx.sound(weak ? 'critical' : 'hit', x, y, 0.65 + weight * 0.5, 1.1 - weight * 0.3, true);
    if (weight > 0.4) fx.sound('landHard', x, y, 0.6 + weight * 0.6, 0.8);
    if (weak) {
      dust.ring(x, y);
      if (weight > 0.5) dust.ring(x, y, 0.06);
      dust.spark(x, y, 8 + weight * 14, 140 + weight * 60, 0, PI, '#ffd25a');
    }
    for (const color of SPECIES[o.badge.kind].tone(o.being.coat, o.being.build)) dust.spark(x, y, 2 + Math.round(weight * 5), 60 + weight * 60, angle, 1.2, color);
    stage.fought(this, o);
  }

  take(b: Blow): Outcome {
    const { player, combat, being, stage } = this;
    if (player.dead || this.absent || (b.from && this.rules(b.from.badge.kind))) return 'miss';

    const { dust, fx } = stage;
    const from = b.from && abs(b.from.x - player.x) > 2 ? sign(b.from.x - player.x) : -sign(cos(b.angle)) as 1 | -1;
    if (b.how !== 'quake' && b.how !== 'burn' && combat.armed && combat.defend(player.facing, from)) {
      const x = player.x + player.facing * 14;
      fx.sound('perfect', x, player.y);
      fx.sound('block', x, player.y, 0.7);
      dust.star(x, player.y - 14, 17);
      dust.ring(x, player.y - 14);
      dust.ring(x, player.y - 14, 0.06);
      dust.spark(x, player.y - 14, 16, 170, player.facing > 0 ? 0 : PI, 1.1, '#ffe9a8');
      fx.pause(0.11, this, b.from);
      fx.shake(1.5, x, player.y);
      this.noise = 1;
      return 'parry';
    }
    let part: Part = b.part ?? this.partAt(b.x, b.y);
    if (b.how === 'quake') part = 'leg';
    if (!this.zones().some((z) => z.part === part)) part = 'body';
    if (b.hurt <= 0) return 'miss';
    const ward = this.gifts.defend(b);
    if (ward) return ward;
    this.gifts.interrupt();
    this.gifts.wound(b);
    if (b.from) this.attacker = { who: b.from, at: stage.time };
    const hurt = felt(being, b.hurt, b.how, part, false);
    const { weight } = suffer(being, hurt, part, stage.random, b.edge);
    this.hot = 8;
    const revived = b.how !== 'burn' && b.how !== 'drown' && this.gifts.rebirth();
    if (this.grip && weight > 0.12) stage.release(this);
    this.deed = this.meal = null;
    this.stow = -1;
    this.noise = max(this.noise, 0.6);
    const push = min(310, b.push * (b.edge === 'crush' ? 1 + min(1.75, hurt * 0.4) : 1) / 1.1);
    // Um golpe forte o derruba de quem o leva; um fraco, não.
    if (this.steed && (weight > 0.3 || b.push > 150)) stage.dismount(this);
    if (!revived && !this.steed) player.knock(cos(b.angle) * push || -from * push, min(-60, sin(b.angle) * push * 0.6 - 70), being.life <= 0 ? 0 : 0.2 + weight * 0.25 + (b.edge === 'crush' ? min(0.7,hurt*0.15) : 0));
    this.combat.defenseAge = Infinity;
    fx.sound('hurt', player.x, player.y, 0.5 + weight * 0.5);
    fx.sound('hit', b.x, b.y, 0.5 + weight * 0.4, 1, true);
    fx.pause(0.05 + weight * 0.09, this, b.from);
    fx.shake(0.8 + weight * 1.8, player.x, player.y);
    dust.spark(b.x, b.y, 8 + weight * 14, 90 + weight * 90, b.angle, 1);
    if (b.from) feel(being, b.from.badge.id, { like: -0.3, fear: weight * 0.3 }, stage.time);
    // Um golpe pesado arranca a lança da mão.
    if (!revived && combat.armed && (weight > 0.45 || being.life <= 0)) this.lose();
    if (!b.from) being.ache = b.how;
    if (being.life <= 0) this.die(b.from);
    return 'hit';
  }
  private lose() {
    const { combat, player, being } = this;
    if (!combat.owned) return;
    this.away = being.spear;
    being.spear = null;
    combat.disarm(player);
    combat.spear.struck = true;
  }
  private partAt(x: number, y: number): Part {
    let best: Part = 'body';
    let near = Infinity;
    for (const z of this.zones()) {
      const d = hypot(max(z.x0 - x, 0, x - z.x1), max(z.y0 - y, 0, y - z.y1));
      if (d < near) [best, near] = [z.part, d];
    }
    return best;
  }

  /** Morre como qualquer um: o corpo fica para quem quiser comer, e tudo o que levava, no chão, à espera dele. */
  die(by: Life | null) {
    const { player, being, stage, combat } = this;
    if (being.died !== null) return;
    this.gifts.interrupt();
    player.dead = true;
    if (combat.owned) this.lose();
    being.life = 0;
    being.died = stage.time;
    carcass(being);
    const { x, y } = player;
    for (const [i, item] of leftovers(being, stage.random).entries()) stage.drop(item, x, y - 8, (stage.random() * 2 - 1) * (36 + i * 16), -130 - stage.random() * 50, being.id).kept = true;
    stage.fx.sound('hurt', x, y, 1, 0.8);
    this.says = this.gesture = null;
    stage.realm?.died(this, by, stage);
  }
  private lie(dt: number) {
    const { player, stage, being, combat } = this;
    player.step(dt, IDLE, stage.land);
    for (const e of combat.travel(dt, stage.land, [])) if (e.type === 'stick' || e.type === 'drop') {
      const { away } = this;
      this.rest(combat.spear.x, combat.spear.y, combat.spear.angle);
      const last = stage.things[stage.things.length - 1];
      if (away && last) last.kept = true;
    }
    if (rot(being, dt)) being.flesh = 0.001;
    this.pose(dt);
  }

  // ------------------------------------------------------------------ passagens

  private exits(dt: number) {
    const { player, stage, pad } = this;
    const { land } = stage;
    const { x, y } = player;
    const { steed } = this;
    if (steed) {
      // Montado, basta chegar à beira puxando para fora.
      const [mid, high] = [land.width / 2, land.height / 2];
      const door = stage.haunts.find((h) => h.kind === 'door' && (h.x < 10 || h.x > land.width - 10 ? pad.axis * (h.x - mid) > 0 && abs(h.x - steed.x) < 14 + steed.half && abs(h.y - steed.foot) < 50 + steed.half : abs(h.x - steed.x) < 22 + steed.half && (h.y < high ? pad.aimY < -0.5 && steed.y - h.y < 24 + steed.tall / 2 : h.y - steed.foot < 24)));
      if (door) this.leave(door);
      return;
    }
    const gone = (test: (h: Haunt) => boolean, far: (h: Haunt) => number) => {
      let best: Haunt | null = null;
      for (const h of stage.haunts) if (h.kind === 'door' && test(h) && (!best || far(h) < far(best))) best = h;
      if (best) this.leave(best);
    };
    if (x < -3) return gone((h) => h.x < 10, (h) => abs(h.y - y));
    if (x > land.width + 3) return gone((h) => h.x > land.width - 10, (h) => abs(h.y - y));
    if (y < 2) return gone((h) => h.y < 20, (h) => abs(h.x - x));
    if (y - this.tall > land.height - 6) return gone((h) => h.y > land.height - 10, (h) => abs(h.x - x));
    // Numa toca: correndo, pulando ou deslizando contra a boca, ele entra. Quem acaba de sair de uma precisa antes soltar o direcional ou se afastar.
    // Do cipó também, apontando para a boca que fica ao lado: dali, para cima e para baixo é subir e descer.
    const { climbing } = player;
    const mouth = stage.haunts.find((h) => h.kind === 'burrow' && abs(h.x - x) < (climbing ? 26 : 16) && y - h.y < (climbing ? 20 : 12) && h.y - y < (climbing ? 36 : 22));
    const side = mouth ? stage.outward(mouth).x : 0;
    // Só vale já encostado na boca. O direcional precisa ir mais para ela do que para cima ou para baixo; para cima, só parado bem
    // nela e segurando um pouco, para não entrar sem querer. Para baixo é só abaixar.
    const ahead = mouth ? (mouth.x - x) * side : 0;
    const push = side !== 0 && pad.axis * side > 0.35 && abs(pad.aimX) >= abs(pad.aimY) && (climbing || ahead < ENTER.near);
    const aim = !climbing && !!mouth && player.grounded && abs(mouth.x - x) < ENTER.at && pad.aimY < -0.7 && abs(pad.aimX) < 0.35 && abs(player.vx) < 20;
    if (!mouth || (!(pad.axis * side > 0.35) && (climbing || abs(pad.aimY) < 0.4))) this.fresh = false;
    const hole = (push || aim) && !this.fresh && player.stun <= 0 && !combatBusy(this.combat) ? mouth : null;
    // Bateu e soltou: se bater de novo logo, é porque quer entrar.
    if (!hole && this.entering >= ENTER.tap && mouth && side !== 0 && player.stun <= 0 && !combatBusy(this.combat)) this.knocked = ENTER.again;
    else this.knocked = mouth && !this.fresh ? max(0, this.knocked - dt) : 0;
    this.entering = hole ? this.entering + dt : 0;
    if (hole && this.entering > (push && this.knocked > 0 ? ENTER.tap : ENTER.push)) this.leave(hole);
  }
  private leave(by: Haunt) {
    this.absent = true;
    this.pad = IDLE;
    this.stage.leave(this, by);
  }

  lost() {}
  saw() {}
  nudge() {}
  snatch(by: Life): Item | null {
    const { being, stage, player } = this;
    const { carry } = being;
    if (!carry) return null;
    being.carry = null;
    stage.fx.sound('drop', player.x, player.y, 0.7, 1.4);
    feel(being, by.badge.id, { like: -0.2 }, stage.time);
    return carry;
  }
  /** Um presente: vai para a mão livre, para a bolsa ou, sem espaço, para o chão. */
  receive(item: Item, by: Life): boolean {
    const { being, stage, player, combat } = this;
    if (this.dead) return false;
    if (item.type === 'spear' && !combat.owned) { being.spear = lanceIn(item); this.rearm(); }
    else if (girds(being, item)) being.belt = item;
    else {
      const free = being.bag.indexOf(null);
      if (!being.carry && !combat.armed) being.carry = item;
      else if (free >= 0) being.bag[free] = item;
      else stage.drop(item, player.x + player.facing * 8, player.y - 8, 0, -30, by.badge.id);
    }
    stage.fx.sound(item.type === 'spear' ? 'pickup' : item.type === 'fruit' ? 'pluck' : 'stash', player.x, player.y, 0.9);
    return true;
  }
  mark() {
    this.being.x = this.player.x;
    this.being.y = this.player.y;
  }
  get astray() {
    const { away, combat: { spear: { x, y } } } = this;
    return away && { item: { type: 'spear' as const, ...away }, x, y };
  }
  close() {
    const { away, combat } = this;
    this.mark();
    this.absent = true;
    this.echoes.length = 0;
    // A lança que ainda voava fica por ali.
    if (away && combat.loose) { this.stray(); combat.arm(null); }
  }

  // ------------------------------------------------------------------ o desenho

  /** Acabou de apanhar, ou há por perto quem golpeie ou se arme para cima dele. Só muda a pose. */
  private get embattled() {
    return this.hot > 7.9 || this.stage.lives.some((l) => l !== this && l !== this.steed && !l.dead && abs(l.y - this.y) < 90 && abs(l.x - this.x) < 170
      && (l.striking !== null || (l.tense > 0.4 && l.facing === sign(this.x - l.x))));
  }
  private pose(dt: number) {
    const { slug, combat, player, view, stage, being } = this;
    if (slug.act?.kind === 'aim' && !combat.armed) slug.release(slug.act.angle);
    slug.act = combat.stabbing ? { kind: 'stab', angle: combat.stabAngle, power: combat.stabReach / COMBAT.stabReach }
      : combat.aiming ? { kind: 'aim', angle: combat.aim, power: combat.power }
      // Aparado o golpe, o corpo entra no contragolpe.
      : combat.guarding ? { kind: combat.recovering ? 'counter' : 'guard', angle: player.facing > 0 ? 0 : PI, power: 1 }
      : null;
    this.stretch = max(0, this.stretch - dt);
    const kind: Gesture['kind'] | null = this.dead ? null : this.gifts.busy ? this.gifts.bow ? 'bow' : 'rise' : this.meal ? (this.meal.from ? 'eat' : 'voice')
      : this.says === 'threat' ? (being.carry && !throwable(being.carry) ? 'give' : 'rise') : this.says === 'calm' ? 'bow' : this.says === 'point' ? 'point'
      : this.stretch > 0 ? 'give' : this.voiced > 0 ? 'voice' : null;
    if (kind !== this.gesture?.kind) this.gesture = kind && { kind, power: 0 };
    if (this.gesture) this.gesture.power += (1 - this.gesture.power) * ease(this.gesture.kind === 'voice' ? 24 : 13, dt);
    slug.gesture = this.gesture;
    slug.asleep = this.waking > 0;
    slug.fighting = this.embattled;
    slug.carrying = being.carry !== null && !combat.armed;
    slug.grasp = this.grip && hold(this.grip, this.arm);
    slug.lamp = being.belt?.type === 'lantern' ? { look: being.belt.look, color: being.belt.color, level: this.wick.level } : null;
    // Ferido ou com fome, o corpo mostra; de resto, não.
    slug.stoop += (this.stoop - slug.stoop) * ease(3, dt);
    this.acc += dt;
    if (this.acc > 0.1) { this.acc = 0; slug.sights = this.sights(); }
    // Montado, não são as pernas dele que andam.
    const { vx, vy, duck } = player;
    if (this.steed) { player.vx = player.vy = 0; if (!combatBusy(combat)) player.duck = 1; }
    slug.update(dt, player);
    [player.vx, player.vy, player.duck] = [vx, vy, duck];
    if (player.sliding && Math.random() < 0.3) stage.dust.burst(player.x - player.facing * 6, player.y, 1, 70, -player.facing);
    if (player.leaning && player.vy > 0 && Math.random() < 0.12) stage.dust.spark(player.x + player.leaning * 8, player.y - 12, 1, 35, -PI / 2, 0.8);
    if (slug.stepped) {
      stage.fx.sound('step', player.x, player.y);
      this.noise = max(this.noise, 0.16 + (abs(player.vx) / TUNING.runSpeed) * 0.16);
    }
    view.update(dt, player, combat, slug);
    if (view.whirled) stage.fx.sound('whirl', player.x, player.y);
  }

  /** O que ele pode acompanhar com o olhar; projétil ou inimigo novo entra aqui. */
  private sights(): Sight[] {
    const { stage, combat, player } = this;
    const list: Sight[] = [];
    const { state, x, y } = combat.spear;
    if (combat.loose) list.push({ what: 'spear', x, y, pull: state === 'flying' ? 9 : 6 });
    for (const l of stage.lives) {
      if (l === this || l.hidden > 0.6 || abs(l.x - player.x) > 260 || abs(l.y - player.y) > 180) continue;
      const big = min(1.6, 0.7 + l.bulk / 16);
      list.push({ what: `l${l.badge.id}`, x: l.x, y: l.y - l.tall * 0.28, pull: l.dead ? 0.7 : l.striking ? 5.5 : (hypot(l.vx, l.vy) > 60 ? 2.4 : 1.6) * big });
    }
    for (const [i, s] of stage.shots.list.entries()) if (s.from !== this) list.push({ what: `s${i}`, x: s.x, y: s.y, pull: 9 });
    for (const [i, t] of stage.things.entries()) if (hypot(t.x - player.x, t.y - player.y) < 150) list.push({ what: `t${i}`, x: t.x, y: t.y - 3, pull: t.item.type === 'spear' ? 2.2 : shiny(t.item) ? 1.8 : 0.8 });
    return list;
  }

  /** A lança que ele atirou, por trás de tudo o que está na frente. */
  drawAway(screen: Screen) {
    for (const echo of this.echoes) echo.draw(screen, this.stage.time);
    if (this.away || this.combat.loose) this.view.drawAway(screen.plot, 0, this.combat);
  }
  draw(screen: Screen) {
    if (this.absent) return;
    const { player, slug, view, combat, being } = this;
    if (!this.dead && (this.gifts.busy || being.souls?.length)) this.gifts.draw(screen);
    const held = view.held(screen.plot, 0, player, slug, combat);
    // A cor perde o viço com a vida e com a fome, como a de todos.
    const dull = this.dead ? 0 : Math.round(min(0.8, max(this.signs.ebb * 0.55, this.signs.gaunt * 0.62, being.weakness ?? 0)) * 8) / 8;
    const sidestep = this.gifts.sidestep;
    slug.draw(dull ? (x, y, color, alpha) => screen.plot(x, y, color === '#ffffff' || color === '#b04a56' ? color : wan(color, dull), alpha) : screen.plot, player.x + sidestep, player.y, player, held);
    if (being.carry && !combat.armed && !this.dead && !this.gifts.busy) {
      const at = slug.handAt(player);
      drawItem(screen.plot, being.carry, at.x + player.facing, at.y + (being.carry.type === 'lantern' ? 5 : 0), player.facing > 0 ? -0.6 : PI + 0.6, this.stage.time);
    }
  }
  /** O estado da perna, para o som e para os testes. */
  get leg(): Harm { return (this.being.limbs.leg ?? 0) >= 1 ? 2 : (this.being.limbs.leg ?? 0) >= 0.5 ? 1 : 0; }
}

const WAN = new Map<string, string>();
/** A mesma cor sem viço. */
function wan(color: string, k: number): string {
  const key = color + k;
  let out = WAN.get(key);
  if (!out) {
    const c = pack(color);
    const [r, g, b] = [c & 255, (c >> 8) & 255, (c >> 16) & 255];
    const gray = r * 0.3 + g * 0.59 + b * 0.11;
    out = `#${[r, g, b].map((v) => Math.round(v + (gray - v) * k).toString(16).padStart(2, '0')).join('')}`;
    WAN.set(key, out);
  }
  return out;
}
const combatBusy = (c: Combat) => c.aiming || c.stabbing || c.guarding;
/** Em que parte do outro a ponta pegou. */
const partOf = (o: Dweller, x: number, y: number): Part | undefined => o.zones(beside(x, y, 1)).find((z) => z.part !== 'head' && x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1)?.part;
