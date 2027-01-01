import { handOf, tipOf } from '../combat';
import { damageOf } from '../damage';
import { isFood, type Item } from '../items';
import type { Screen } from '../screen';
import type { Gesture } from '../slug';
import { Actor, type Swing } from './actor';
import { pocket, type Being, type Lance } from './being';
import { BEAK, HURL, SPEAR, parries } from './blows';
import { hold } from './grip';
import { lack, spend, strength } from './hunger';
import type { Ink } from './ink';
import type { Blow, Life, Outcome, Weapon } from './life';
import { lookOf } from './look';
import { bristles, type Mind, type Mood } from './mind';
import { ease } from './rig';
import { SlugRig, zonesOf } from './slugrig';
import type { Attack } from './species';
import type { Dweller, Stage, Threat } from './stage';

const { cos, hypot, max, min } = Math;
/** Cor da luz de uma lanterna: a do fogo dentro dela. */
export const lantern = (item: Item | null) => {
  if (item?.type !== 'lantern' || item.fuel <= 0) return null;
  // No fim, a chama encolhe e vacila: é assim que se vê que está acabando.
  const low = min(1, 0.45 + item.fuel * 2.2);
  return { r: 104 * low, power: 0.95 * low, color: item.color };
};
/** Acesa, a lanterna se gasta; junto de um fogo ou de um lampião, enche de novo. Verdadeiro quando acabou de encher. */
export function tend(item: Item | null, dt: number, x: number, y: number, lamps: readonly { x: number; y: number }[]): boolean {
  if (item?.type !== 'lantern') return false;
  const was = item.fuel;
  const fed = lamps.some((l) => hypot(l.x - x, l.y - y) < 46);
  item.fuel = fed ? min(1, was + dt * 0.5) : max(0, was - dt / 420);
  return fed && was < 0.95 && item.fuel >= 0.95;
}

/** O que uma lança de verdade tira, pela velocidade do encontro: a mesma conta para quem joga e para os outros. */
export function lanceHurt(b: Being, speed: number, target: Life, angle: number, weak: boolean, density: number): number {
  const motion = target.vx * cos(angle) + target.vy * Math.sin(angle);
  return damageOf(max(0, speed - motion), weak) * density * b.force * strength(b);
}

/**
 * Um pinguim que não é o do jogador: anda, decide, sente fome e apanha como qualquer bicho, mas o desenho é o do pinguim e
 * a lança é uma lança de verdade, que ele espeta, atira, vai buscar e gira para aparar.
 */
export class Folk extends Actor {
  /** Lança que saiu da mão dele e ainda voa. */
  private flight: Lance | null = null;
  /** A lança que o desenho dele mostra. */
  private worn: Lance | null = null;
  private voiced = 0;
  private mood: { kind: Gesture['kind']; power: number } | null = null;
  private seenBy = {};

  constructor(being: Being, stage: Stage, x: number, y: number, mind?: Mind) {
    super(being, stage, x, y, mind);
    this.worn = being.spear;
  }

  private get skin() {
    return this.rig as SlugRig;
  }
  protected wear() {
    const rig = new SlugRig(lookOf(this.being), this.stage.random);
    rig.hold(this.being.spear);
    return rig;
  }
  protected get attacks(): readonly Attack[] {
    if (!this.being.spear) return [BEAK];
    return this.body.mode === 'climb' || this.body.mode === 'swim' ? [SPEAR] : [SPEAR, HURL];
  }

  // ------------------------------------------------------------------ como os outros o veem

  get weapon(): Weapon {
    if (this.skin.combat.spear.state === 'flying') return 'thrown';
    if (!this.being.spear) return 'none';
    const { act } = this.mind.intent;
    return this.swing ? 'aimed' : bristles(act) || act === 'stalk' || act === 'ambush' || (act === 'back' && this.p.fear > 0.3) ? 'held' : 'back';
  }
  get menace(): Threat | null {
    const { combat } = this.skin;
    const { spear } = combat;
    if (spear.state === 'flying') { const t = tipOf(spear); return { state: 'flying', x: t.x, y: t.y, angle: spear.angle, id: this.seenBy }; }
    const { swing } = this;
    if (!swing || !this.being.spear) return null;
    const t = this.skin.tip() ?? this.rig.hand!;
    return { state: swing.phase === 'act' ? 'stabbing' : 'aiming', x: t.x, y: t.y, angle: swing.angle, id: swing };
  }
  get lightsOn() {
    const l = this.dead ? null : lantern(this.being.carry);
    return l ? [{ ...l, x: this.rig.hand!.x, y: this.rig.hand!.y + 4 }] : [];
  }
  get glow() { return lantern(this.being.carry) ? 0.8 : 0; }
  get arm() { return { ...this.skin.shoulder, long: 11 * this.being.size }; }
  zones() {
    // Rolando ou abaixado, a caixa muda no mesmo passo.
    return zonesOf(this.skin.shadow, this.being.size);
  }

  // ------------------------------------------------------------------ o passo

  protected tick(dt: number) {
    super.tick(dt);
    this.voiced = max(0, this.voiced - dt);
    this.fly(dt);
    // De mãos livres e sem briga, o que leva na mão vai para a bolsa. A lanterna só sai dela no escuro, e com fome a mão é para comer.
    const { being } = this;
    if (!this.dead) {
      if (tend(being.carry, dt, this.x, this.y, this.stage.lit?.lamps ?? [])) this.say('happy');
      if ((this.peer -= dt) < 0) {
        this.peer = 2 + this.stage.random() * 2;
        const held = being.carry?.type === 'lantern';
        const dark = this.stage.ambient(this.x, this.y) < (held ? 0.42 : 0.26) && lack(being) < 0.5 && this.mind.intent.act !== 'sleep';
        const at = held ? being.bag.indexOf(null) : being.bag.findIndex((i) => i?.type === 'lantern');
        if (at >= 0 && held !== dark && (held || !being.carry)) [being.bag[at], being.carry] = [being.carry, being.bag[at]!];
      }
    }
    const { carry } = being;
    if (!this.dead && carry && !isFood(carry) && carry.type !== 'lantern' && (this.idle += dt) > 6) {
      this.idle = 0;
      const free = being.bag.indexOf(null);
      if (free >= 0) { being.bag[free] = carry; being.carry = null; }
    } else if (!carry) this.idle = 0;
  }
  private idle = 0;
  private peer = 0;

  /** A lança que ele atirou: voa, acerta quem estiver no caminho e fica onde cair, para quem a pegar primeiro. */
  private fly(dt: number) {
    const { stage, being, flight } = this;
    const { combat } = this.skin;
    if (!flight || !combat.loose) return;
    const { boxes, whose } = stage.targets(this);
    for (const e of combat.travel(dt, stage.land, boxes)) {
      if (e.type === 'hit') this.pierce(e, whose[e.target]!, boxes[e.target]!.part === 'head');
      else if (e.type === 'stick' || e.type === 'drop') {
        const { x, y, angle } = combat.spear;
        stage.rest({ type: 'spear', ...flight }, x, y, angle, being.id);
        stage.fx.sound(e.type, x, y, 0.5);
        stage.dust.burst(x, y, 4, 40);
        this.flight = null;
        this.skin.hold(being.spear);
      }
    }
  }
  private pierce(e: { x: number; y: number; angle: number; speed: number }, o: Dweller, weak: boolean) {
    const { stage, being } = this;
    const did = o.take({ from: this, hurt: lanceHurt(being, e.speed, o, e.angle, weak, this.skin.combat.density), x: e.x, y: e.y, angle: e.angle, push: 95, how: 'throw', part: weak ? 'head' : undefined, kind: 'spear' });
    if (did !== 'hit') return;
    stage.fx.sound(weak ? 'critical' : 'hit', e.x, e.y, 0.6);
    stage.dust.spark(e.x, e.y, 9, 100, e.angle + Math.PI, 1);
    stage.fought(this, o);
    if (o.dead) this.mind.won(this.x, this.y, stage.time);
  }

  protected fire(w: Swing) {
    if (w.shots || !this.being.spear) return;
    w.shots = 1;
    const { being, stage, rig } = this;
    const { combat, shadow } = this.skin;
    const o = w.at;
    const d = Math.hypot(o.x - this.x, o.y - this.y);
    // Mira um pouco acima, para a queda não a levar ao chão antes.
    const lift = min(0.3, d / 700) * (cos(w.angle) < 0 ? 1 : -1);
    this.flight = being.spear;
    being.spear = this.worn = null;
    this.seenBy = {};
    combat.hurl(shadow, w.angle + lift, min(1, 0.45 + d / 260));
    this.skin.slug.release(w.angle);
    spend(being, 'throw');
    stage.fx.sound('throw', rig.hand!.x, rig.hand!.y, 0.7);
  }

  /** A lança fere pelo comprimento todo, como a do jogador: quem está colado, ou é baixo, não escapa por dentro dela. */
  protected edge(w: Swing) {
    const tip = this.tip(w);
    if (w.attack.kind !== 'spear' || !this.skin.tip()) return [tip];
    const hand = handOf(this.skin.shadow);
    return [1, 0.75, 0.5, 0.25].map((k) => ({ x: hand.x + (tip.x - hand.x) * k, y: hand.y + (tip.y - hand.y) * k }));
  }

  /** A ponta da lança, ou o bico de quem está sem ela. */
  protected tip(w: Swing) {
    return (w.attack.kind === 'spear' && this.skin.tip()) || super.tip(w);
  }

  take(b: Blow): Outcome {
    const { being, stage, mind } = this;
    const known = b.from ? mind.tracks.get(b.from.badge.id) : null;
    const { combat } = this.skin;
    // Atento, de lança em punho, às vezes gira a tempo.
    if (!this.dead && being.spear && b.how !== 'quake' && b.how !== 'burn' && this.stun <= 0 && !mind.asleep && this.weapon !== 'back' && known && known.sure > 0.5 && !combat.stabbing && stage.random() < parries(being)) {
      combat.guard(true);
      if (this.swing) this.swing = null;
      if (b.from) this.body.facing = b.from.x < this.x ? -1 : 1;
      spend(being, 'parry');
      stage.fx.sound('perfect', this.x, this.y, 0.6);
      stage.dust.star(this.x + this.body.facing * 12, this.y - 2, 12);
      stage.dust.ring(this.x + this.body.facing * 12, this.y - 2);
      return 'parry';
    }
    return super.take(b);
  }

  say(mood: Mood) {
    const before = this.talk;
    super.say(mood);
    if (this.talk !== before && this.talk > 0.5) this.voiced = 0.3;
  }

  protected sync(dt: number) {
    super.sync(dt);
    const { being, mind, skin, p } = this;
    if (being.spear !== this.worn && !this.flight) { this.worn = being.spear; skin.hold(being.spear); }
    const { act, to, pose } = mind.intent;
    skin.stowed = this.weapon === 'back' || this.grip !== null;
    skin.grasp = this.grip && hold(this.grip, skin.shoulder);
    skin.stoop = this.stoop;
    skin.ill(this.signs, this.pulse.ail);
    skin.carrying = being.carry !== null;
    skin.asleep = !this.dead && !to && (mind.asleep || pose.lie > 0.5);
    const kind: Gesture['kind'] | null = this.dead || this.stun > 0 || skin.asleep ? null
      : act === 'warn' || act === 'contest' ? 'rise'
      : !to && (act === 'eat' || act === 'tear' || act === 'graze' || act === 'nest' || (act === 'pick' && pose.crouch > 0.5)) ? 'eat'
      : act === 'bow' || (!to && (act === 'mourn' || act === 'back' || (act === 'freeze' && p.fear > 0.4))) ? 'bow'
      // Alisa-se, ou cochicha com o chão: a mesma curvatura, em vaivém.
      : !to && (pose.preen > 0.3 || (act === 'habit' && pose.crouch > 0.4)) ? 'bow'
      : !to && pose.scratch > 0.3 ? 'eat'
      : this.offer || (act === 'give' && !to) ? 'give' : this.voiced > 0 ? 'voice' : null;
    if (kind !== this.mood?.kind) this.mood = kind && { kind, power: 0 };
    const goal = kind === 'bow' ? (pose.preen > 0.3 ? 0.6 + Math.sin(p.time * 5) * 0.3 : 0.55) : 1;
    if (this.mood) this.mood.power += (goal - this.mood.power) * ease(kind === 'voice' ? 22 : 9, dt);
    skin.gesture = this.mood;
  }

  die(by: Life | null) {
    super.die(by);
    this.worn = null;
    if (!this.flight) this.skin.hold(null);
  }

  get astray() {
    const { flight } = this;
    const { x, y } = this.skin.combat.spear;
    return flight && { item: { type: 'spear' as const, ...flight }, x, y };
  }
  close() {
    // Saindo com a lança ainda no ar, ela fica por ali.
    const { flight, stage, being } = this;
    if (flight) {
      const { x, y } = this.skin.combat.spear;
      stage.drop({ type: 'spear', ...flight }, x, y, 0, 0, being.id);
      this.flight = null;
      this.skin.hold(being.spear);
    }
    super.close();
  }

  draw(screen: Screen, ink: Ink) {
    super.draw(screen, ink);
    const { view, combat, marks } = this.skin;
    for (const [x, y, color, alpha] of marks) screen.plot(x, y, color, alpha);
    if (this.flight) view.drawAway(screen.plot, 0, combat);
  }

  /** O que tira da bolsa quando quer dar ou trocar. */
  wares(): Item[] {
    return this.being.bag.filter((i): i is Item => i !== null);
  }
  /** Guarda o que recebeu. */
  keep(item: Item) {
    const rest = pocket(this.being, item);
    if (rest) this.stage.drop(rest, this.x, this.y, 0, -60, this.being.id);
  }
}
