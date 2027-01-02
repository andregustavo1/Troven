import { legendary } from '../relics';
import { COMBAT, Combat, handOf } from '../combat';
import { material } from '../items';
import type { Material } from '../materials';
import type { Lance } from './being';
import { pack } from '../paint/surface';
import type { Plot } from '../penguin';
import { Player, SWIM, TUNING, type Lead } from '../player';
import { Slug, type Gesture, type Look } from '../slug';
import { SpearView } from '../spear';
import { bare as mark, type Ink, type Spot } from './ink';
import type { Pulse, Signs } from './signs';
import type { Puppet, Rig } from './puppet';
import { ease, type Zone } from './rig';

const { abs, cos, max, min, sin, PI } = Math;

/** A lança do indivíduo, com o desenho dela e a densidade do cabo. */
export function lanceOf(spear: Lance | null): { shaft: Material; tip: Material } | null {
  return spear && { shaft: material(spear.shaft), tip: material(spear.tip) };
}

/** Onde um golpe pega num pinguim: a cabeça, o corpo e as pernas. Abaixado ou nadando, quase tudo é corpo. */
export function zonesOf(player: Player, size: number): Zone[] {
  const { x, y, facing: f } = player;
  const h = (player.swimming ? SWIM.tall : player.ducking ? TUNING.duckHurtHeight : TUNING.height) * size;
  const w = TUNING.halfWidth * size;
  if (player.swimming) return [{ part: 'head', x0: x + (f > 0 ? 3 : -13) * size, x1: x + (f > 0 ? 13 : -3) * size, y0: y - h, y1: y - 1 }, { part: 'body', x0: x - w, x1: x + w, y0: y - h, y1: y }];
  if (player.ducking || player.dead) return [{ part: 'head', x0: x + (f > 0 ? 2 : -13) * size, x1: x + (f > 0 ? 13 : -2) * size, y0: y - h, y1: y - 1 }, { part: 'body', x0: x - w, x1: x + w, y0: y - h, y1: y }];
  return [
    { part: 'head', x0: x - 5.5 * size, x1: x + 5.5 * size, y0: y - h, y1: y - 17 * size },
    { part: 'body', x0: x - w, x1: x + w, y0: y - 17 * size, y1: y - 5 * size },
    { part: 'leg', x0: x - w, x1: x + w, y0: y - 5 * size, y1: y },
  ];
}

type Mark = [x: number, y: number, color: string, alpha: number];

/**
 * O pinguim que não é o do jogador, para o corpo de bicho que anda sozinho: o desenho, as poses e a lança são os mesmos,
 * só que quem diz onde ele está é a marionete.
 */
export class SlugRig implements Rig {
  readonly shadow = new Player();
  readonly combat = new Combat();
  readonly view = new SpearView();
  readonly slug: Slug;
  /** Riscos de vento e de giro: entram por cima, com transparência. */
  readonly marks: Mark[] = [];
  gesture: Gesture | null = null;
  /** Levou a lança às costas? */
  stowed = false;
  stoop = 0;
  /** Armando um bote para fugir, de 0 a 1, e no meio dele. */
  coil = 0;
  bolt = false;
  carrying = false;
  /** Onde a nadadeira pegou em quem ele segura. */
  grasp: Spot | null = null;
  asleep = false;
  private drop = 0;
  private swung = 0;
  mouth: Spot = { x: 0, y: 0 };
  eye: Spot = { x: 0, y: 0 };
  hand: Spot = { x: 0, y: 0 };
  stepped = false;

  constructor(look: Look, random: () => number) {
    this.slug = new Slug(look, random);
    this.combat.arm(null);
  }

  /** As marcas de como ele está. */
  ill(signs: Signs, ail: Pulse['ail']) {
    this.slug.gore = signs.gore;
    this.slug.gaunt = signs.gaunt;
    this.slug.ail = ail;
  }

  /** Outra lança, ou nenhuma. */
  hold(spear: Lance | null) {
    const lance = lanceOf(spear);
    this.view.lance = lance;
    this.combat.arm(lance ? lance.shaft.density : null, lance && legendary(lance.shaft.key) ? 5 : 0);
  }

  private lead(p: Puppet, dt: number): Lead {
    const mode = p.mode === 'swim' ? 'swim' : p.mode === 'climb' ? 'climb' : p.mode === 'ground' ? 'ground' : 'air';
    const tall = TUNING.height * p.size;
    const want = mode === 'ground' || mode === 'climb' ? 0 : mode === 'swim' ? (SWIM.float - 3) * p.size : tall / 2;
    // Entrando na água, o corpo se deita sem dar um salto.
    this.drop = mode === 'swim' && dt ? this.drop + (want - this.drop) * ease(10, dt) : want;
    return { x: p.x, y: p.y + this.drop, vx: p.vx, vy: p.vy, facing: p.facing, mode, low: p.crouch > 0.7 && !p.strike && !this.gesture && !this.asleep && this.stoop < 0.3, coil: p.strike?.kind === 'leap' ? (p.strike.phase === 'warn' ? max(0.02, min(1, p.strike.t * 1.3)) : 0) : this.coil,
      pounce: this.bolt || (p.strike?.kind === 'leap' && p.strike.phase === 'act'), stun: p.stun, dead: p.dead };
  }

  winds() { return true; }
  settle(p: Puppet) {
    this.shadow.follow(1 / 60, this.lead(p, 0), p.land);
    this.slug.size = p.size;
    this.slug.update(1 / 60, this.shadow);
    this.spots();
  }

  update(dt: number, p: Puppet) {
    const { shadow, combat, slug, view } = this;
    if (abs(slug.size - p.size) > 0.02) slug.size = p.size;
    for (const event of shadow.follow(dt, this.lead(p, dt), p.land)) slug.react(event, shadow);
    const { strike } = p;
    const armed = combat.owned && !combat.stowed;
    const spear = strike?.kind === 'spear' && armed;
    // O aviso é o braço que recua, com a lança apontada; o golpe é o mesmo espeto de quem joga.
    combat.mimic(dt, spear && strike.phase === 'warn' ? { angle: strike.angle, power: min(1, 0.25 + strike.t * 0.7) } : null);
    const leap = strike?.kind === 'leap';
    if ((spear || (leap && armed)) && strike.phase === 'act' && !this.swung) combat.thrust(strike.angle);
    this.swung = strike?.phase === 'act' ? 1 : 0;
    combat.stowed = combat.owned && this.stowed && !strike && !combat.guarding;
    slug.act = combat.stabbing ? { kind: 'stab', angle: combat.stabAngle, power: combat.stabReach / COMBAT.stabReach }
      : combat.aiming ? { kind: 'aim', angle: combat.aim, power: combat.power }
      : combat.guarding ? { kind: combat.recovering ? 'counter' : 'guard', angle: p.facing > 0 ? 0 : PI, power: 1 }
      : strike && !leap ? strike.phase === 'warn' ? { kind: 'aim', angle: strike.angle, power: 0.3 + strike.t * 0.6 } : strike.phase === 'act' ? { kind: 'stab', angle: strike.angle, power: sin(strike.t * PI) } : null
      : null;
    slug.gesture = strike ? null : this.gesture;
    slug.stoop = this.stoop;
    slug.asleep = this.asleep;
    slug.carrying = this.carrying && (combat.stowed || !combat.owned);
    slug.grasp = this.grasp;
    slug.sights = p.look ? [{ what: 'mind', x: p.look.x, y: p.look.y, pull: strike || p.fear > 0.3 ? 6 : 3 }] : [];
    slug.update(dt, shadow);
    view.land = p.land;
    view.update(dt, shadow, combat, slug);
    this.stepped = slug.stepped;
    this.spots();
  }
  /** O ombro: de onde sai a pega. */
  get shoulder(): Spot {
    const { x, y, facing } = this.shadow;
    const s = this.slug.size;
    return { x: x + facing * 2 * s, y: y - (this.shadow.ducking ? 7 : 13) * s };
  }
  private spots() {
    const { slug, shadow } = this;
    this.mouth = slug.mouthAt(shadow);
    this.eye = slug.headAt(shadow);
    this.hand = slug.handAt(shadow);
  }

  /** A ponta da lança durante o espeto, onde ela aparece. */
  tip(): Spot | null {
    const { combat, shadow } = this;
    if (!combat.stabbing) return null;
    const from = handOf(shadow);
    const far = COMBAT.spearLength / 2 + combat.extra + 4 + combat.stabReach;
    return { x: from.x + cos(combat.stabAngle) * far, y: from.y + sin(combat.stabAngle) * far };
  }

  draw(ink: Ink, _p: Puppet) {
    const { shadow, slug, view, combat, marks } = this;
    marks.length = 0;
    const put: Plot = (x, y, color) => ink.dot(x, y, pack(color));
    const fx: Plot = (x, y, color, alpha = 1) => { marks.push([x, y, color, alpha]); };
    const bare: Plot = (x, y, color) => ink.dot(x, y, mark(pack(color)));
    const held = view.held(bare, 0, shadow, slug, combat, fx);
    slug.draw(put, shadow.x, shadow.y, shadow, held);
  }

  zones(p: Puppet): Zone[] {
    return zonesOf(this.shadow, p.size);
  }
}
