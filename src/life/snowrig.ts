import type { Shape } from '../debris';
import { BROKEN, HURT, WHOLE, type Harm } from '../living';
import { pack } from '../paint/surface';
import type { Plot, Point } from '../penguin';
import { ARM, HEIGHT, PIECES, SnowmanLook, type SnowPart, type SnowShape } from '../snowman-look';
import type { Ink, Spot } from './ink';
import type { Puppet, Rig } from './puppet';
import { clamp, ease, type Part, type Zone } from './rig';

/** Alturas que separam as partes, com ele inteiro: a cabeça, ponto fraco, fica acima de uma, e a base, abaixo da outra. */
const HEAD_Y = -13, LEG_Y = -8;
/** Quanto dura desmanchar-se. */
const MELT = 0.3;
/** Sem a base, ele fica mais baixo; sem o chapéu, também. */
const DROP = 4, HAT = 4;
/** Segundos de um pulinho, e quanto ele anda nele. */
const HOP = 0.32, STRIDE = 11;
const { abs, atan2, cos, floor, hypot, max, min, round, sign, sin } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);

/** O corpo do boneco de neve: o desenho aprovado do protótipo, movido pela marionete como o de qualquer bicho. */
export class SnowRig implements Rig, SnowShape {
  x = 0;
  facing: 1 | -1 = 1;
  melt = 0;
  alive = true;
  life = 1;
  alarmed = false;
  stun = 0;
  guard = 0;
  tilt = 0;
  stride = 0;
  wince = 0;
  flinch = 0;
  sore: SnowPart = 'trunk';
  harm: Record<'head' | 'arm' | 'guard' | 'leg', Harm> = { head: WHOLE, arm: WHOLE, guard: WHOLE, leg: WHOLE };
  readonly gaze = { turn: 1, nod: 0, eyes: { x: 0, y: 0 } as Point, shifted: false };
  arm = { angle: ARM.rest as number, length: ARM.length[0] as number, lean: 0 };
  swinging = false;
  attacking = false;
  mouth: Spot = { x: 0, y: 0 };
  eye: Spot = { x: 0, y: 0 };
  hand: Spot = { x: 0, y: 0 };
  stepped = false;
  private readonly look = new SnowmanLook(this);
  private lean = 0;
  private was = 0;
  private ground = 0;
  private size = 1;
  private readonly cells = new Map<number, number>();

  get tired() { return this.life < 0.3; }
  get hatless() { return this.harm.head !== WHOLE; }
  get broken() { return +(this.harm.head === BROKEN) + +(this.harm.arm === BROKEN) + +(this.harm.guard === BROKEN) + +(this.harm.leg === BROKEN); }
  get drop() { return this.harm.leg === BROKEN ? DROP : 0; }

  winds() { return true; }
  settle(p: Puppet) {
    this.facing = p.facing;
    this.gaze.turn = p.facing;
    this.was = p.vx;
    this.melt = p.dead ? 1 : 0;
    this.look.reset();
    this.update(1 / 60, p);
  }

  update(dt: number, p: Puppet) {
    const { harm, gaze } = this;
    this.x = p.x;
    this.size = p.size;
    this.facing = p.facing;
    this.ground = p.mode === 'ground' || p.mode === 'climb' ? p.y : p.y + (HEIGHT * p.size) / 2;
    this.alive = !p.dead;
    this.life = p.life;
    this.stun = p.stun;
    for (const [mine, part] of [['head', 'head'], ['arm', 'arm'], ['guard', 'claw'], ['leg', 'leg']] as const) {
      const now = p.harm[part] ?? WHOLE;
      if (now > harm[mine]) this.sore = mine;
      harm[mine] = now;
    }
    this.melt = clamp(this.melt + (p.dead ? dt : -dt) / MELT, 0, 1);
    this.flinch = p.wince > this.wince + 0.05 && !p.strike ? 0.3 : max(0, this.flinch - dt);
    this.wince = p.wince;
    this.alarmed = p.fear > 0.4;
    // O galho de trás na frente do rosto: com medo da lança. Batendo, não.
    const up = (p.fear > 0.3 || p.raise > 0.4) && !p.strike && p.stun <= 0 && harm.guard !== BROKEN && !p.dead;
    this.guard = clamp(this.guard + (up ? dt / 0.09 : -dt / 0.14), 0, 1);
    // O corpo balança com o que o empurra.
    this.lean += (-this.tilt * 260 - this.lean * 9 + (p.vx - this.was) * 14) * dt;
    this.was = p.vx;
    this.tilt = clamp(this.tilt + this.lean * dt + p.stretch * dt * 3, -7, 7);
    this.walk(dt, p);
    this.watch(dt, p);
    this.swing(p);
    this.look.update(dt);
    const { size: k, facing: f, ground } = this;
    const y0 = ground + (ARM.y + this.drop) * k;
    this.hand = { x: this.x + f * (ARM.x + cos(this.arm.angle) * this.arm.length) * k, y: y0 + sin(this.arm.angle) * this.arm.length * k };
    this.eye = { x: this.x + gaze.turn * 3 * k, y: ground + (-17 + this.drop) * k };
    this.mouth = { x: this.x + f * 5 * k, y: ground + (-14 + this.drop) * k };
  }

  /** Anda aos pulinhos; ferido, manca, e sem a base se arrasta. Parado, termina o que começou. */
  private walk(dt: number, p: Puppet) {
    this.stepped = false;
    const before = floor(this.stride);
    const v = abs(p.vx);
    if (p.mode === 'ground' && v > 3 && !p.dead) this.stride += max(dt / 0.8, min(dt / 0.2, (v * dt) / (STRIDE * this.size)));
    else if (this.stride % 1) {
      const next = (this.stride % 1) + dt / HOP;
      this.stride = next >= 1 ? 0 : next;
    }
    this.stepped = floor(this.stride) !== before && p.mode === 'ground';
  }

  /** Olhos e cabeça vão atrás do que a cabeça dele quer ver. */
  private watch(dt: number, p: Puppet) {
    const { gaze } = this;
    const to = p.look;
    const [dx, dy] = to ? [to.x - this.eye.x, to.y - this.eye.y] : [p.facing * 40, 0];
    const side = abs(dx) > 5 ? sign(dx) : p.facing;
    const nod = clamp(atan2(dy, max(14, abs(dx))) / 1.1, -1, 1);
    gaze.shifted = side !== sign(gaze.turn || side);
    gaze.turn += (side - gaze.turn) * ease(13, dt);
    gaze.nod += (nod - gaze.nod) * ease(11, dt);
    const far = hypot(dx, dy) || 1;
    gaze.eyes.x += ((dx / far) * 0.8 - gaze.eyes.x) * ease(20, dt);
    gaze.eyes.y += ((dy / far) * 0.9 - gaze.eyes.y) * ease(20, dt);
  }

  /** O galho do golpe: direção, comprimento e quanto o corpo se inclina com ele. Partido, ele compensa com o corpo. */
  private swing({ strike, stun }: Puppet) {
    const harm = this.harm.arm;
    const [short, extra, far] = [ARM.length[harm], ARM.extra[harm], 6 + harm * 1.5];
    this.swinging = strike?.phase === 'act';
    this.attacking = strike !== null && strike.phase !== 'rest';
    if (stun > 0) this.arm = { angle: ARM.limp, length: short, lean: 0 };
    // Ergue o galho logo no começo do aviso, com a pose inteira.
    else if (strike?.phase === 'warn') this.arm = { angle: mix(ARM.rest, ARM.raised, strike.age / 0.1), length: mix(short, short + extra, strike.age / 0.1), lean: mix(0, -3, strike.age / 0.1) };
    else if (strike?.phase === 'act') this.arm = { angle: mix(ARM.raised, ARM.low, strike.age / 0.07), length: short + extra, lean: mix(-3, far, strike.age / 0.07) };
    else if (strike) {
      // Fica um instante caído para a frente e se endireita.
      const t = (strike.age - 0.3) / 0.25;
      this.arm = { angle: mix(ARM.low, ARM.rest, t), length: mix(short + extra, short, t), lean: mix(far, 0, t) };
    } else this.arm = { angle: ARM.rest, length: short, lean: 0 };
  }

  struck(x: number, y: number, part: Part, weight: number) {
    const mine: SnowPart = part === 'claw' ? 'guard' : part === 'head' || part === 'arm' || part === 'leg' ? part : 'trunk';
    this.sore = mine;
    this.look.struck((y - this.ground) / this.size, (x - this.x) * this.facing > 0, mine, weight);
  }
  /** O que se solta do corpo quando uma parte muda de estado. */
  shed(part: Part, harm: Harm): readonly Shape[] {
    if (part === 'head') return harm === HURT ? [PIECES.hat] : [PIECES.eye, PIECES.lump];
    if (part === 'arm' || part === 'claw') return [harm === HURT ? PIECES.twig : PIECES.branch];
    return harm === HURT ? [PIECES.lump] : [PIECES.lump, PIECES.lump];
  }

  draw(ink: Ink, _p: Puppet) {
    const { size, cells } = this;
    const [ox, oy] = [round(this.x), round(this.ground)];
    // Do tamanho comum, sai pixel por pixel; os miúdos e os enormes são o mesmo desenho, reamostrado sem borrar.
    if (abs(size - 1) < 0.08) {
      const put: Plot = (x, y, color) => ink.dot(x, y, pack(color));
      this.look.draw(put, oy);
      return;
    }
    cells.clear();
    this.look.draw((x, y, color) => { cells.set((round(y) + 80) * 256 + (round(x) - ox + 128), pack(color)); }, 0);
    const [w, h] = [Math.ceil(26 * size), Math.ceil(32 * size)];
    for (let y = -h; y < 0; y++) for (let x = -w; x <= w; x++) {
      const color = cells.get((floor((y + 0.5) / size) + 80) * 256 + (floor((x + 0.5) / size) + 128));
      if (color !== undefined) ink.dot(ox + x, oy + y, color);
    }
  }

  zones(p: Puppet): Zone[] {
    const { size: k, facing: f, ground: g, drop, harm } = this;
    if (p.dead) return [{ part: 'body', x0: p.x - 8 * k, x1: p.x + 8 * k, y0: g - 6 * k, y1: g }];
    const w = 7 * k;
    const box = (part: Part, a: number, b: number, y0: number, y1: number): Zone => ({ part, x0: p.x + min(f * a, f * b) * k, x1: p.x + max(f * a, f * b) * k, y0: g + y0 * k, y1: g + y1 * k });
    const out: Zone[] = [
      { part: 'head', x0: p.x - w, x1: p.x + w, y0: g + (-HEIGHT + drop + (this.hatless ? HAT : 0)) * k, y1: g + (HEAD_Y + drop) * k },
      { part: 'body', x0: p.x - w, x1: p.x + w, y0: g + (HEAD_Y + drop) * k, y1: g + (harm.leg === BROKEN ? 0 : LEG_Y * k) },
    ];
    if (harm.leg !== BROKEN) out.push({ part: 'leg', x0: p.x - w, x1: p.x + w, y0: g + LEG_Y * k, y1: g });
    // O galho esticado na frente leva o golpe no lugar do tronco, e o de trás, erguido, protege o rosto.
    if (harm.arm !== BROKEN && !p.strike) out.push(box('arm', 8, 6 + this.arm.length, -16 + drop, -10 + drop));
    if (this.guard > 0.6) out.push(box('claw', 7, 11, -22 + drop, -12 + drop));
    return out;
  }
}
