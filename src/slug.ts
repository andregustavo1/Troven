import { Gaze, type Sight } from './gaze';
import type { LampKey } from './items';
import type { Act, Carry, Held, Plot, Point } from './penguin';
import { TUNING, airTime, type Player, type PlayerEvent } from './player';

/**
 * O slugpenguin: corpo mole, sem quadros prontos. O jogador manda só na posição (`Player`); aqui, duas bolas presas
 * a uma distância fixa são puxadas para a pose do momento por molas, a cabeça segue o peito, o rabo é uma corrente
 * firme na base e mole na ponta, e os pés pisam em pontos do chão. É tudo desenho: não muda alcance, tempo nem acerto.
 */

/** As cores e os enfeites de cada pinguim. O protagonista é o `HERO`; os outros mudam o cachecol, o tamanho e o que levam. */
export interface Look {
  body: string; arm: string; eye: string; feet: string; beak: string; beakLow: string; scarf: string; scarfLow: string;
  /** 1 é o tamanho do protagonista. */
  size?: number;
  /** Comprimento do rabo e gordura; 1 é o dele. */
  tail?: number;
  girth?: number;
  crown?: boolean;
  /** Capuz, chapéu, penacho ou barba, para se saber de longe quem é. */
  extra?: 'hood' | 'cap' | 'feather' | 'beard' | 'helm' | 'goggles';
  tint?: string;
  bag?: boolean;
  scars?: readonly number[];
}
export const HERO: Look = {
  body: '#16151f', arm: '#3b3d5e', eye: '#ffffff', feet: '#f39a2d', beak: '#f39a2d', beakLow: '#c4661f',
  scarf: '#d8343c', scarfLow: '#9c2036', bag: true,
};
/** A bolsa da coxa, aprovada. */
/** A lanterna na coxa, menor que a da mão: o metal e o vidro apagado de cada modelo. */
const LAMP = { ahead: 3.5, down: 1, rows: ['..o..', '.bbb.', 'ogggo', 'ogggo', '.bbb.'], looks: {
  ferro: ['#a8804a', '#5a6478'], papel: ['#c8323c', '#8a4a40'], gelo: ['#b8e4f8', '#4a88c8'], caveira: ['#e8dcc0', '#5a4a48'], concha: ['#e8a0b4', '#9a6a80'], cristal: ['#d8b0ff', '#5a3a90'],
} satisfies Record<LampKey, readonly [string, string]> } as const;
const BAG = { rows: ['.lllllll.', 'lllllllbk', 'bbbbbbbbk', 'bbbggbbbk', 'bkkggkkbk', 'bbbbbbbbk', '.kkkkkkk.'], colors: { k: '#3a2218', b: '#8a5430', l: '#b5773f', g: '#f0c24a' } as Record<string, string> };
const CROWN = ['g.g.g', 'ggrgg', 'yyyyy'];
/** O que o corpo diz ou faz sem ser golpe: crescer para ameaçar, curvar-se em paz, apontar, chamar, comer, estender o que tem na mão. */
export interface Gesture { kind: 'rise' | 'bow' | 'point' | 'voice' | 'eat' | 'give'; /** De 0 a 1. */ power: number }

/** Raios de cada parte, em pixels. */
const SIZE = { hip: 5, chest: 4.5, head: 4.7, tail: [4, 3.2, 2.5, 1.8, 1.2] };
/** Distância entre as duas bolas do corpo, e até onde a cabeça se afasta do peito. */
const BONE = 6.8;
const NECK = 10;
/** Molas: rapidez com que cada parte volta à pose e quanto do tranco do movimento ela sente. */
const SOFT = { hip: { rate: 42, feel: 0.35 }, chest: { rate: 27, feel: 0.8 }, head: { rate: 25, feel: 1 } };
/** Abaixo de 1 a mola passa um pouco do ponto antes de assentar. */
const DAMPING = 0.72;
/** Rabo: comprimento e firmeza de cada pedaço, da base para a ponta; `follow` é quanto ele acompanha os trancos do corpo. */
const TAIL = { long: [5, 4, 3.6, 3.2], stiff: [620, 260, 120, 60], gravity: 230, drag: 5, follow: 0.6 };
/** Centro em volta do qual ele gira nos mortais. */
const PIVOT = -13;
const ARM = 13;
/** Passada: até onde o pé fica para trás e quanto dura no ar. */
const STEP = { reach: 10, time: 0.13, lift: 3.5 };
/** Segundos parado até apoiar a lança no chão. */
const REST = 0.3;
/** E segundos desde a última vez em que houve luta: no meio dela, a espera entre golpes não é descanso. */
const PEACE = 6;

/** Mortais, sempre para a frente: voltas, quanto o corpo se encolhe e a altura do salto, que dá a duração. */
const FLIPS = {
  jump: { turns: 2, tuck: 0.8, height: TUNING.jumpHeight },
  slideJump: { turns: 1, tuck: 0.8, height: TUNING.slideJumpHeight },
  wallJump: { turns: 1, tuck: 0.6, height: TUNING.jumpHeight },
};

interface Node { x: number; y: number; vx: number; vy: number }
interface Foot extends Point {
  /** Onde o pé está pisando, no mundo. */
  at: number;
  from: number;
  /** De 0 a 1 enquanto passa para a frente; 1 é no chão. */
  swing: number;
}
interface Pose { hip: Point; chest: Point; head: Point; tail: Point[]; feet: [Point, Point] }

const node = (x: number, y: number): Node => ({ x, y, vx: 0, vy: 0 });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const at = (x: number, y: number): Point => ({ x, y });
const turned = ({ x, y }: Point, angle: number): Point => ({ x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) });

/** Para onde o rabo aponta em cada pose, da base para a ponta; x positivo é a frente. */
const TAILS = {
  rest: [at(-0.7, 0.7), at(-0.95, 0.3), at(-1, 0.1), at(-1, 0)],
  run: [at(-1, -0.15), at(-0.97, -0.25), at(-1, 0.2), at(-0.85, 0.5)],
  belly: [at(-1, -0.05), at(-0.97, -0.25), at(-0.9, -0.45), at(-0.85, -0.55)],
  air: [at(-0.55, 0.83), at(-0.5, 0.86), at(-0.65, 0.75), at(-0.9, 0.4)],
  swim: [at(-1, 0.05), at(-1, 0), at(-1, -0.05), at(-1, -0.1)],
};

/** Mesma interface do `Penguin`, para os dois poderem ser trocados no jogo. */
export class Slug {
  /** Tamanho do corpo em relação ao do protagonista; os filhotes crescem. */
  size: number;
  act: Act | null = null;
  gesture: Gesture | null = null;
  /** Quanto o corpo pende, de fome ou de ferida, de 0 a 1. */
  stoop = 0;
  /** Cortes abertos e magreza, de 0 a 1, e a fisgada de dor ou de fome do momento. */
  gore = 0;
  gaunt = 0;
  ail: 'ache' | 'pang' | null = null;
  /** Um pé tocou o chão neste passo. */
  stepped = false;
  /** Em relação ao ponto entre os pés do jogador, sem o giro do mortal. */
  private hip = node(0, -7.2);
  private chest = node(0.5, -13.9);
  private head = node(1.5, -22);
  /** Rabo e cachecol ficam no mundo: é o que faz arrastarem. */
  private tail: Node[] = [];
  private scarf: Node[] = [];
  private feet: [Foot, Foot] = [{ x: -3, y: 0, at: 0, from: 0, swing: 1 }, { x: 3, y: 0, at: 0, from: 0, swing: 1 }];
  private hand = node(6, -8);
  private last: { x: number; y: number; vx: number; vy: number } | null = null;
  /** O que há em volta para ele olhar, dado pelo jogo a cada passo. */
  sights: readonly Sight[] = [];
  private gaze = new Gaze();
  private tilt = 0;
  /** Tronco que achata no pouso e estica no salto. */
  private squash = 0;
  private squashSpeed = 0;
  private time = 0;
  private stride = 0;
  private still = 0;
  /** Está em luta agora? Dito a cada passo por quem tem este corpo. */
  fighting = false;
  private peace = Infinity;
  get restingWeapon() { return this.still > REST && this.peace > PEACE; }
  private blinkAt = 2;
  private flip: { move: (typeof FLIPS)[keyof typeof FLIPS]; time: number; long: number; side: 1 | -1 } | null = null;
  private thrown = { left: 0, angle: 0 };
  /** Quanto o peito está fora da pose, para a lança ir junto. */
  private sway: Point = at(0, 0);

  /** Inclinação de quem nada, do peito para a frente, e o ritmo das pernadas. */
  private dive = 0;
  private kicks = 0;

  constructor(public look: Look = HERO, private random: () => number = Math.random) {
    this.size = look.size ?? 1;
    const s = this.size;
    for (const n of [this.hip, this.chest, this.head, this.hand]) Object.assign(n, { x: n.x * s, y: n.y * s });
  }

  /** Altura do chão em `x`, no mundo; longe de qualquer um, nada segura. */
  private low(player: Player, x: number): number {
    return player.land ? player.land.floor(x, 0, player.y - 12, player.y + 60) ?? Infinity : 0;
  }

  /** A tela mudou de tamanho: tudo o que está no mundo vai junto. */
  shift(dx: number) {
    for (const n of [...this.tail, ...this.scarf]) n.x += dx;
    for (const f of this.feet) {
      f.at += dx;
      f.from += dx;
    }
    if (this.last) this.last.x += dx;
  }

  release(angle: number) {
    this.thrown = { left: 0.26, angle };
    // O corpo vai atrás da lança que saiu.
    this.chest.vx += Math.cos(angle) * 90;
    this.chest.vy += Math.sin(angle) * 40;
    this.head.vx += Math.cos(angle) * 60;
  }

  react(event: PlayerEvent, player: Player) {
    if (event === 'jump' || event === 'slideJump' || event === 'wallJump') {
      this.squashSpeed += 6;
      const move = FLIPS[event];
      const long = player.aloft ?? airTime(move.height);
      // Num pulinho, não dá tempo de girar.
      this.flip = player.aloft !== null && long < 0.4 ? null : { move, time: 0, long, side: player.facing };
    }
    if (event === 'pounce') this.squashSpeed += 7;
    if (event === 'land') {
      this.flip = null;
      this.squashSpeed -= 2 + player.impact / 45;
    }
  }

  update(dt: number, player: Player) {
    this.time += dt;
    const { last } = this;
    // Renasceu ou foi posto em outro lugar: nada chega arrastado.
    if (!last || Math.hypot(player.x - last.x, player.y - last.y) > 40) this.settle(player);
    const jolt = last ? at(player.vx - last.vx, player.vy - last.vy) : at(0, 0);
    this.last = { x: player.x, y: player.y, vx: player.vx, vy: player.vy };

    if (player.leaning || player.dead || player.stun > 0 || player.climbing || player.swimming) this.flip = null;
    if (this.flip) this.flip.time += dt;
    this.thrown.left = Math.max(0, this.thrown.left - dt);
    const moving = player.grounded && Math.abs(player.vx) > TUNING.runSpeed * 0.05;
    this.still = player.grounded && !moving && !player.ducking && !player.coiling && !this.act && player.stun <= 0 && !player.dead ? this.still + dt : 0;
    this.peace = this.fighting || this.act || player.coiling || player.pouncing ? 0 : this.peace + dt;
    if (moving) this.stride += (Math.abs(player.vx) * dt) / (9 * this.size);
    if (player.climbing) this.stride += (Math.abs(player.vy) * dt) / 7;
    if (player.swimming) this.swim(dt, player);
    this.squashSpeed += (-this.squash * 380 - this.squashSpeed * 20) * dt;
    this.squash = clamp(this.squash + this.squashSpeed * dt, -0.32, 0.25);
    const { act } = this;
    this.gaze.update(dt, {
      head: this.world(player, this.head),
      facing: player.facing,
      calm: this.still > 0.6 && this.peace > PEACE,
      busy: !player.grounded || player.sliding || Math.abs(player.vx) > TUNING.runSpeed * 0.35,
      aim: act?.kind === 'stab' || act?.kind === 'aim' ? act.angle : null,
      blind: !!this.flip || player.stun > 0 || player.dead,
    }, this.sights);
    const pitch = player.sliding || player.ducking || player.dead || player.climbing ? 0 : player.swimming ? this.dive * 0.7 : clamp(player.vy / 700, -0.3, 0.35) * player.facing;
    this.tilt = lerp(this.tilt, pitch, ease(12, dt));
    if (this.time > this.blinkAt + 0.12) this.blinkAt = this.time + 1.5 + this.random() * 3;
    // Quem vira o olhar de uma vez costuma piscar no caminho.
    if (this.gaze.shifted && this.time < this.blinkAt && this.random() < 0.6) this.blinkAt = this.time;

    const pose = this.pose(player);
    this.pull(this.hip, pose.hip, SOFT.hip, jolt, dt, player);
    this.pull(this.chest, pose.chest, SOFT.chest, jolt, dt, player);
    this.pull(this.head, at(this.chest.x + pose.head.x - pose.chest.x, this.chest.y + pose.head.y - pose.chest.y), SOFT.head, jolt, dt, player);
    this.join(player);
    this.sway = at(clamp(this.chest.x - pose.chest.x, -4, 4), clamp(this.chest.y - pose.chest.y, -4, 4));
    const s = this.size;

    this.walk(dt, player, pose, moving);
    this.dragTail(dt, player, pose, jolt);
    this.dragScarf(dt, player);
    // A nadadeira solta balança com o corpo; caindo, bate para segurar a queda.
    const falling = !player.grounded && player.vy > 0 && !player.climbing && !player.swimming;
    const flap = falling ? Math.sin(this.time * 34) * 4 : 0;
    const free = player.climbing && !this.grasp ? at(-0.5 * player.facing, this.chest.y - (6 + Math.sin(this.stride) * 5) * s)
      : player.swimming && !this.grasp ? this.paddle(player)
      : falling && !this.grasp ? at(this.chest.x - player.facing * 8 * s, this.chest.y - 3 * s + flap) : this.reach(player) ?? at(this.chest.x + player.facing * 2 * s, this.chest.y + 8 * s);
    this.pull(this.hand, free, { rate: 24, feel: 0.8 }, jolt, dt, player);
  }

  /** Para onde vai a nadadeira solta quando ele diz alguma coisa com o corpo ou segura algo; nulo é deixá-la cair. */
  private reach(player: Player): Point | null {
    const { gesture, carrying, grasp } = this;
    const f = player.facing;
    const s = this.size;
    const from = (x: number, y: number) => at(this.chest.x + x * f * s, this.chest.y + y * s);
    if (grasp) {
      const [x, y] = [grasp.x - player.x - this.chest.x, grasp.y - player.y - this.chest.y];
      const k = Math.min(1, (ARM * s) / Math.max(1, Math.hypot(x, y)));
      return at(this.chest.x + x * k, this.chest.y + y * k);
    }
    if (gesture && player.grounded) {
      const shake = Math.sin(this.time * 26);
      if (gesture.kind === 'rise') return from(3 + shake * 1.6, -11);
      if (gesture.kind === 'bow') return from(7, 6);
      if (gesture.kind === 'point') return from(13, -1.5);
      if (gesture.kind === 'give') return from(11, 0.5 + Math.sin(this.time * 4) * 0.6);
      if (gesture.kind === 'eat') return from(6, 5 + Math.sin(this.time * 9) * 1.4);
    }
    return carrying ? from(6, 3.4) : null;
  }
  /** Leva alguma coisa na mão que não é a lança. */
  carrying = false;
  /** Segura alguém: o ponto, no mundo, em que a nadadeira pegou. */
  grasp: Point | null = null;

  // Pontos do corpo no mundo, para quem precisa saber onde estão a mão, o bico e os olhos.
  handAt(player: Player): Point { return this.world(player, this.hand); }
  headAt(player: Player): Point { return this.world(player, this.head); }
  mouthAt(player: Player): Point { return this.world(player, at(this.head.x + player.facing * 6 * this.size, this.head.y + 1.6 * this.size)); }

  /** Nadando: o corpo se deita na direção em que vai, e as pernas batem no ritmo da velocidade. */
  private swim(dt: number, player: Player) {
    const speed = Math.hypot(player.vx, player.vy);
    this.kicks += (2.4 + speed / 13) * dt;
    const want = speed > 26 ? clamp(Math.atan2(player.vy, Math.abs(player.vx) + 12), -1.35, 1.35) * player.facing : 0;
    this.dive += (want - this.dive) * ease(9, dt);
  }

  /** A nadadeira livre rema: para a frente devagar, para trás com força. */
  private paddle(player: Player): Point {
    const t = this.kicks * 0.5;
    const reach = turned(at(player.facing * (1 + Math.cos(t) * 7) * this.size, (2 + Math.sin(t) * 5) * this.size), this.dive);
    return at(this.chest.x + reach.x, this.chest.y + reach.y);
  }

  /** Tudo parado no lugar, sem embalo. */
  settle(player: Player) {
    this.flip = null;
    this.thrown.left = this.squash = this.squashSpeed = this.tilt = this.still = 0;
    this.gaze.settle(player.facing);
    const pose = this.pose(player);
    Object.assign(this.hip, node(pose.hip.x, pose.hip.y));
    Object.assign(this.chest, node(pose.chest.x, pose.chest.y));
    Object.assign(this.head, node(pose.head.x, pose.head.y));
    this.tail = [];
    let from = at(player.x + pose.hip.x, player.y + pose.hip.y);
    pose.tail.forEach((way, i) => {
      from = at(from.x + way.x * TAIL.long[i]! * this.size * (this.look.tail ?? 1), Math.min(player.floorY - 1, from.y + way.y * TAIL.long[i]! * this.size * (this.look.tail ?? 1)));
      this.tail.push(node(from.x, from.y));
    });
    const nape = this.world(player, this.nape());
    this.scarf = Array.from({ length: 7 }, (_, i) => node(nape.x - player.facing * (2 + i * 2), nape.y));
    this.feet.forEach((foot, i) => {
      foot.at = foot.from = player.x + pose.feet[i as 0 | 1].x;
      foot.x = pose.feet[i as 0 | 1].x;
      foot.y = 0;
      foot.swing = 1;
    });
  }

  /** Mola até `to`, no referencial do jogador; cada tranco dele joga a parte para o lado contrário. */
  private pull(n: Node, to: Point, { rate, feel }: { rate: number; feel: number }, jolt: Point, dt: number, player: Player) {
    // Derrubado, o corpo fica mole.
    const k = player.dead ? 13 : player.stun > 0 ? 18 : player.leaping || player.sliding ? rate * 1.2 : rate;
    n.vx += -clamp(jolt.x, -300, 300) * feel + ((to.x - n.x) * k * k - n.vx * 2 * DAMPING * k) * dt;
    n.vy += -clamp(jolt.y, -300, 300) * feel + ((to.y - n.y) * k * k - n.vy * 2 * DAMPING * k) * dt;
    n.x += n.vx * dt;
    n.y += n.vy * dt;
  }

  /** Prende as bolas à distância certa e não as deixa entrar no chão. */
  private join(player: Player) {
    const { hip, chest, head } = this;
    const s = this.size;
    const bone = BONE * s * (1 + this.squash * 0.7);
    const [dx, dy] = [chest.x - hip.x, chest.y - hip.y];
    const d = Math.hypot(dx, dy) || 1;
    const off = (d - bone) / d;
    hip.x += dx * off * 0.3;
    hip.y += dy * off * 0.3;
    chest.x -= dx * off * 0.7;
    chest.y -= dy * off * 0.7;
    const [nx, ny] = [head.x - chest.x, head.y - chest.y];
    const n = Math.hypot(nx, ny) || 1;
    if (n > NECK * s) {
      head.x = chest.x + (nx / n) * NECK * s;
      head.y = chest.y + (ny / n) * NECK * s;
    }
    if (this.flip) return;
    for (const [part, radius] of [[hip, SIZE.hip], [chest, SIZE.chest], [head, SIZE.head]] as const) {
      const floor = Math.max(this.low(player, player.x + part.x), player.floorY) - player.y - radius * s + 0.4;
      if (part.y > floor) {
        part.y = floor;
        part.vy = Math.min(0, part.vy);
      }
    }
  }

  /** A pose que o momento pede, em pixels a partir do ponto entre os pés. */
  private pose(player: Player): Pose {
    const f = player.facing;
    const speed = Math.min(1.3, Math.abs(player.vx) / TUNING.runSpeed);
    const breath = Math.sin(this.time * 2.4);
    let hip = at(0, -7.2);
    let chest = at(0.5, -13.9 - breath * 0.35);
    let head = at(1.5, -22 - breath * 0.6);
    let tail = TAILS.rest;
    let feet: [Point, Point] = [at(-3, 0), at(3, 0)];
    if (player.dead) {
      hip = at(5, -4.6);
      chest = at(-1.7, -4.4);
      head = at(-10, -5);
      tail = [at(0.9, 0.3), at(1, 0.1), at(1, 0), at(1, -0.2)];
      feet = [at(10, -7), at(12, -3)];
    } else if (player.sliding) {
      hip = at(-6.5, -4.6);
      chest = at(0.2, -4.4);
      head = at(8.7, -7.4);
      tail = TAILS.belly;
      feet = [at(-13, -2), at(-10, -0.5)];
    } else if (player.ducking) {
      hip = at(-2.5, -4.6);
      chest = at(3, -7.5 - breath * 0.3);
      head = at(8, -11.6 - breath * 0.3);
      feet = [at(-4, 0), at(4, 0)];
    } else if (player.swimming) {
      // Deitado na água, na direção em que vai; parado, boia quase em pé, só com a cabeça de fora.
      const go = Math.min(1, Math.hypot(player.vx, player.vy) / 70);
      const beat = Math.sin(this.kicks);
      const roll = (p: Point) => { const q = turned(at(p.x, p.y + 7), this.dive * f); return at(q.x, q.y - 7); };
      hip = roll(at(lerp(-1.5, -6.5, go), lerp(-3.5, -7 + beat * 0.6, go)));
      chest = roll(at(lerp(0.5, 0.3, go), lerp(-10, -7.4 - beat * 0.5, go) - breath * 0.4));
      head = roll(at(lerp(1.6, 8.6, go), lerp(-17.6, -8.6, go) - breath * 0.5));
      tail = TAILS.swim.map((p) => turned(at(p.x, p.y + Math.sin(this.kicks - 1) * 0.25), this.dive * f));
      feet = [roll(at(lerp(-4, -13, go), lerp(1 + beat * 2, -6 + beat * 3, go))), roll(at(lerp(1, -12, go), lerp(1 - beat * 2, -7 - beat * 3, go)))];
      if (player.drowning) {
        // Sem ar, se debate.
        const wild = Math.sin(this.time * 23) * 3;
        head = at(head.x + wild, head.y - 2);
        chest = at(chest.x - wild * 0.6, chest.y);
      }
    } else if (player.climbing) {
      // Agarrado no cipó, sobe alternando as patas e o tronco.
      const reach = Math.sin(this.stride);
      hip = at(-2.6, -8.4 - Math.max(0, reach) * 1.4);
      chest = at(-1.9 + reach * 0.7, -15.4 - reach * 1.1);
      head = at(0.6 + reach * 0.4, -23 - reach * 0.8 - breath * 0.4);
      tail = [at(-0.35, 0.94), at(-0.2, 1), at(-0.1, 1), at(-0.35, 0.9)];
      feet = [at(1, -1.5 - Math.max(0, reach) * 5), at(1.4, -2 - Math.max(0, -reach) * 5)];
    } else if (player.leaning) {
      // Colado na parede, com os pés nela.
      const wall = player.leaning * f;
      hip = at(1.5 * wall, -7.5);
      chest = at(2.8 * wall, -14);
      head = at(1.4 * wall, -21.8);
      tail = [at(-0.4 * wall, 0.9), at(-0.2 * wall, 1), at(0, 1), at(0.3 * wall, 0.9)];
      feet = [at(6 * wall, -3), at(6.5 * wall, -8)];
    } else if (player.leaping) {
      hip = at(-4.5, -9);
      chest = at(1.8, -11.4);
      head = at(9.4, -15);
      tail = TAILS.run;
      feet = [at(-12, -4), at(-9, -2.5)];
    } else if (!player.grounded) {
      const fall = clamp(player.vy / 220, -1, 1);
      hip = at(lerp(-3, 0.8, (fall + 1) / 2), -8.5);
      chest = at(lerp(1, -0.2, (fall + 1) / 2), -14.8);
      head = at(lerp(4.5, 1.6, (fall + 1) / 2), lerp(-22.2, -22.6, (fall + 1) / 2));
      tail = TAILS.air;
      // Subindo, as pernas ficam para trás; caindo, procuram o chão.
      feet = fall < 0.15 ? [at(-6.5, -1.5), at(-1.5, -2.5)] : [at(-4, 0), at(4.5, -0.5)];
    } else if (player.coiling) {
      // Armando o bote: o quadril afunda para trás, o peito se deita para a frente e a cabeça fica alta, mirando; o rabo se ergue. Pronto, treme.
      const c = player.charge;
      const shiver = c === 1 ? Math.sin(this.time * 55) * 0.5 : 0;
      hip = at(lerp(-2.5, -6.5, c) + shiver, lerp(-6.8, -6, c));
      chest = at(lerp(1, 0.5, c) + shiver, lerp(-13, -11.4, c));
      head = at(lerp(4, 7.5, c) + shiver, lerp(-21, -17.4, c));
      tail = [at(-0.9, -0.4), at(-0.75, -0.66), at(-0.5, -0.86), at(-0.3, -0.95)];
      feet = [at(lerp(-4, -8, c), 0), at(lerp(3, 3.5, c), 0)];
    } else if (player.pushing) {
      // Fazendo força: o quadril fica para trás, e o tronco se deita contra o corpo da frente.
      const effort = Math.sin(this.stride * 2) * 0.5;
      hip = at(-6, -7);
      chest = at(-0.6 + effort, -11.2);
      head = at(4.2 + effort, -18);
      tail = TAILS.run;
    } else if (speed > 0.05) {
      const way = player.vx * f > 0 ? 1 : -0.5;
      const bob = Math.abs(Math.sin(this.stride)) * 1.3 * speed;
      hip = at(-2 * speed * way, -7.7 - bob);
      chest = at(3 * speed * way + Math.sin(this.stride * 2) * 0.7, -13 - bob);
      head = at(7.6 * speed * way + 1, -20.3 - bob * 0.6);
      tail = TAILS.run;
    }
    const { gesture, stoop } = this;
    const calm = player.grounded && !player.sliding && !player.coiling && !player.dead && player.stun <= 0;
    if (calm && this.asleep) {
      // Deitado de barriga, enrolado no próprio rabo.
      hip = at(-4.5, -4.7);
      chest = at(1.6, -4.9 - breath * 0.5);
      head = at(8.4, -5 - breath * 0.35);
      tail = [at(-0.9, 0.4), at(-0.6, 0.7), at(0.4, 0.4), at(1, 0.1)];
      feet = [at(-7, 0), at(-3, 0)];
    } else if (calm && (stoop > 0.04 || this.ail)) {
      // Sem forças, o tronco pende e a respiração pesa.
      const pant = Math.sin(this.time * 5.2) * stoop;
      chest = at(chest.x + stoop * 2.2, chest.y + stoop * 2.4 - pant * 0.5);
      head = at(head.x + stoop * 4.4, head.y + stoop * 6 - pant * 0.9);
      // O aperto da fome o dobra sobre a barriga; a fisgada da ferida o encolhe de uma vez.
      const shiver = Math.sin(this.time * 44) * (this.ail ? 0.5 : 0);
      if (this.ail === 'pang') { chest = at(chest.x + 1.6, chest.y + 1.8); head = at(head.x + 2.6 + shiver, head.y + 3); }
      else if (this.ail === 'ache') { chest = at(chest.x - 1 + shiver, chest.y + 1.2); head = at(head.x - 1.4 + shiver, head.y + 1.8); }
    }
    if (calm && gesture) {
      const g = gesture.power;
      const bob = Math.sin(this.time * 9);
      if (gesture.kind === 'rise') {
        hip = at(hip.x - g, hip.y - g * 1.2);
        chest = at(chest.x - g * 0.6, chest.y - g * 3 + bob * 0.3);
        head = at(head.x - g * 0.2, head.y - g * 4.4 + bob * 0.4);
        feet = [at(-3 - g * 2, 0), at(3 + g * 2, 0)];
      } else if (gesture.kind === 'bow') {
        hip = at(hip.x - g * 4, hip.y + g * 0.8);
        chest = at(chest.x + g * 2.4, chest.y + g * 5.6);
        head = at(head.x + g * 7.4, head.y + g * 13.4);
      } else if (gesture.kind === 'eat') {
        chest = at(chest.x + g * 4, chest.y + g * 4.6);
        head = at(head.x + g * 8, head.y + g * (13 + bob * 1.6));
      } else {
        // Chamando, apontando ou estendendo a mão: o peito vai um pouco à frente.
        const lean = gesture.kind === 'voice' ? 1 : 2.4;
        chest = at(chest.x + g * lean, chest.y - (gesture.kind === 'voice' ? g * 1.2 : 0));
        head = at(head.x + g * (lean + 0.6), head.y - (gesture.kind === 'voice' ? g * 2.2 : 0));
      }
    }
    if (calm && this.grasp) {
      // Puxando, o corpo cai para o lado contrário do peso.
      const side = Math.sign(this.grasp.x - player.x) || 1;
      const pull = clamp(Math.abs(player.vx) / 40, 0, 1) * (player.vx * side < 0 ? 1 : 0.2);
      const low = clamp((this.grasp.y - player.y + 16) / 12, 0, 1);
      chest = at(chest.x + side * (1.6 - pull * 3.4) * f, chest.y + low * 3.4);
      head = at(head.x + side * (1.8 - pull * 4.6) * f, head.y + low * 4.6);
    }
    if (this.flip) {
      const { tuck } = this.flip.move;
      hip = at(lerp(-1, -2, tuck), lerp(-9.5, -10.5, tuck));
      chest = at(lerp(0.5, 2, tuck), lerp(-16, -14.5, tuck));
      head = at(lerp(-0.5, 5, tuck), lerp(-23.5, -17.5, tuck));
      feet = [at(lerp(-3, 1, tuck), lerp(-2, -5, tuck)), at(lerp(2, 5, tuck), lerp(-2.5, -6.5, tuck))];
    }
    const { act } = this;
    if (player.stun > 0 && !player.dead) {
      chest.x -= 4;
      head.x -= 7;
      head.y += 2;
    } else if (this.thrown.left > 0) {
      const side = Math.cos(this.thrown.angle) * f * (this.thrown.left / 0.26);
      chest.x += side * 4;
      head.x += side * 7;
      feet = [at(-5, feet[0].y), at(7, feet[1].y)];
    } else if (act) {
      const side = Math.cos(act.angle) * f;
      const up = Math.sin(act.angle);
      // Quanto o tronco avança e quanto os joelhos dobram em cada golpe.
      const [push, sink, wide] = act.kind === 'stab' ? [5.5 * act.power, 2 * act.power, 4]
        : act.kind === 'aim' ? [-1.5 - act.power * 2.5, act.power * 1.5, 2 + act.power * 3]
        : act.kind === 'counter' ? [4.5, 1.5, 4] : [1, 1, 2.5];
      chest.x += push * side;
      chest.y += sink + push * up * 0.4;
      head.x += push * side * 1.6;
      head.y += sink * 1.3 + push * up * 0.6;
      hip.y += sink * 0.8;
      if (player.grounded && !player.ducking) feet = [at(-3 - wide * 0.6, 0), at(3 + wide, 0)];
    }
    const s = this.size;
    const flat = (p: Point) => at(p.x * f * s, p.y * s);
    // A cabeça vai um pouco para onde ele olha: estica para cima, abaixa para baixo.
    if (!player.dead) {
      const { turn, nod } = this.gaze;
      head = at(head.x + (turn * f - 1) * 1.3 + Math.abs(nod) * turn * f, head.y + nod * (nod > 0 ? 3.2 : 1.6));
    }
    return { hip: flat(hip), chest: flat(chest), head: flat(head), tail: tail.map((p) => at(p.x * f, p.y)), feet: [flat(feet[0]), flat(feet[1])] };
  }

  /** No chão, cada pé fica onde pisou até o corpo passar dele; no ar, pende atrás do quadril. */
  private walk(dt: number, player: Player, pose: Pose, moving: boolean) {
    this.stepped = false;
    const planted = player.grounded && !player.sliding && !player.dead && !player.leaping;
    const way = Math.sign(player.vx) || player.facing;
    const reach = STEP.reach * this.size;
    this.feet.forEach((foot, i) => {
      const home = pose.feet[i as 0 | 1];
      if (!planted) {
        const near = ease(player.dead ? 9 : 24, dt);
        foot.x = lerp(foot.x, home.x, near);
        foot.y = player.climbing || player.swimming ? lerp(foot.y, home.y, near) : Math.min(player.floorY - player.y, lerp(foot.y, home.y, near));
        foot.at = foot.from = player.x + foot.x;
        foot.swing = 1;
        return;
      }
      const goal = player.x + (moving ? way * (reach - 2) + player.vx * STEP.time * 0.35 : home.x);
      if (foot.swing < 1) {
        foot.swing = Math.min(1, foot.swing + dt / STEP.time);
        const k = foot.swing * foot.swing * (3 - 2 * foot.swing);
        foot.at = lerp(foot.from, goal, k);
        if (foot.swing === 1) this.stepped = moving;
      } else {
        const other = this.feet[1 - i]!;
        const gap = foot.at - player.x;
        const late = moving ? gap * way < -reach + 3 : Math.abs(foot.at - goal) > 1.5;
        // Um pé de cada vez, a não ser que ele tenha ficado muito para trás.
        if (late && (other.swing >= 1 || Math.abs(gap) > reach + 6)) {
          foot.from = foot.at;
          foot.swing = 0;
        }
      }
      foot.x = clamp(foot.at - player.x, -reach - 5, reach + 5);
      // Cada pé pisa onde o chão está, no plano, na rampa ou no degrau.
      foot.y = player.under(player.x + foot.x) - Math.sin(foot.swing * Math.PI) * (moving ? STEP.lift : 1.5);
    });
  }

  private dragTail(dt: number, player: Player, pose: Pose, jolt: Point) {
    const spin = this.spin(player);
    const base = this.world(player, this.hip);
    // De barriga ela fica quase firme, levada com o corpo; no resto, o ar a segura para trás.
    const wet = player.swimming;
    const drag = Math.exp(-(player.sliding ? 45 : wet ? 9 : TAIL.drag) * dt);
    const along = player.sliding ? player.vx : 0;
    const firm = player.dead ? 0.3 : !player.grounded ? 0.45 : 1;
    const wag = Math.sin(this.time * 1.7) * 0.12 + (this.still > 0 ? 0 : Math.sin(this.stride) * 0.25);
    let prev: Point = base;
    this.tail.forEach((n, i) => {
      const long = TAIL.long[i]! * this.size * (this.look.tail ?? 1);
      const way = turned(pose.tail[i]!, spin + wag * (i / 3) * player.facing);
      const size = Math.hypot(way.x, way.y);
      const k = player.sliding ? 1500 : TAIL.stiff[i]! * firm;
      // De barriga, acompanha inteiro: a freada não a joga por cima do corpo.
      n.vx += jolt.x * (player.sliding ? 1 : TAIL.follow);
      n.vx = along + (n.vx - along + (prev.x + (way.x / size) * long - n.x) * k * dt) * drag;
      n.vy = (n.vy + ((prev.y + (way.y / size) * long - n.y) * k + (wet ? 0 : TAIL.gravity)) * dt) * drag;
      const [ox, oy] = [n.x, n.y];
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      // Preso ao pedaço anterior: não estica, e só encurta quando está virado para o lado errado. É o que o deixa passar
      // pelo corpo ao virar, em vez de ficar dobrado ali. O que isso corrige vira velocidade.
      const [dx, dy] = [n.x - prev.x, n.y - prev.y];
      const far = Math.hypot(dx, dy) || 1;
      const right = clamp((dx * way.x + dy * way.y) / (far * size), 0, 1);
      const d = far / clamp(far / long, right, 1);
      n.x = prev.x + (dx / d) * long;
      n.y = Math.min(prev.y + (dy / d) * long, this.low(player, n.x) - SIZE.tail[i + 1]! * this.size);
      n.vx = clamp((n.x - ox) / dt, -500, 500);
      n.vy = clamp((n.y - oy) / dt, -500, 500);
      prev = n;
    });
  }

  private dragScarf(dt: number, player: Player) {
    const f = player.facing;
    const nape = this.world(player, this.nape());
    const drag = Math.exp(-9 * dt);
    this.scarf.forEach((n, i) => {
      if (!i) {
        n.x = nape.x - f * 2;
        n.y = nape.y;
        return;
      }
      const prev = this.scarf[i - 1]!;
      const far = i / this.scarf.length;
      const wave = Math.sin(this.time * (6 + Math.min(5, Math.abs(player.vx) / 25)) - i * 0.9) * (0.4 + far * 2.2);
      const [ox, oy] = [n.x, n.y];
      n.vx = (n.vx + (nape.x - f * (2 + 2 * i) - n.x) * 330 * dt) * drag;
      n.vy = (n.vy + (nape.y + wave + far * far * 3 - n.y) * 300 * dt) * drag;
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      const [dx, dy] = [n.x - prev.x, n.y - prev.y];
      const d = Math.hypot(dx, dy) || 1;
      n.x = prev.x + (dx / d) * 2;
      n.y = Math.min(prev.y + (dy / d) * 2, this.low(player, n.x) - 2);
      n.vx = clamp((n.x - ox) / dt, -500, 500);
      n.vy = clamp((n.y - oy) / dt, -500, 500);
    });
  }

  private nape(): Point {
    return at(lerp(this.chest.x, this.head.x, 0.48), lerp(this.chest.y, this.head.y, 0.48));
  }

  /** Um ponto do corpo já com o giro do mortal, em relação ao ponto entre os pés. */
  private around(p: Point, spin: number): Point {
    const pivot = PIVOT * this.size;
    const { x, y } = turned(at(p.x, p.y - pivot), spin);
    return at(x, y + pivot);
  }

  private world(player: Player, p: Point): Point {
    const { x, y } = this.around(p, this.spin(player));
    return at(player.x + x, player.y + y);
  }

  private spin(player: Player) {
    if (!this.flip || player.dead) return 0;
    const t = clamp((this.flip.time / this.flip.long - 0.03) / 0.87, 0, 1);
    const eased = lerp(t, t * t * (3 - 2 * t), 0.7);
    // Num pulo curto, uma volta só.
    return eased * Math.PI * 2 * (player.aloft !== null && this.flip.long < 0.55 ? 1 : this.flip.move.turns) * this.flip.side;
  }

  /** Onde a lança descansa agora. Parado, em pé no chão, na frente dele. */
  carry(player: Player): Carry {
    const speed = Math.abs(player.vx) / TUNING.runSpeed;
    if (player.stun > 0 || player.dead) return { x: -5, y: -13, angle: -0.8, ahead: 0 };
    if (player.climbing) return { x: -5, y: -13, angle: -1.25, ahead: 0, under: true };
    if (player.swimming) return { x: 1.5, y: -7, angle: this.dive * player.facing - 0.05, ahead: 3, under: true };
    if (player.sliding) return { x: 3, y: -9.5, angle: -0.04, ahead: -1, under: true };
    if (player.ducking) return { x: 2, y: -4.5, angle: -0.04, ahead: 1 };
    if (player.leaning) return player.leaning === player.facing ? { x: -6, y: -11, angle: -1.15, ahead: 1 } : { x: 5, y: -11, angle: -0.35, ahead: 1 };
    if (player.coiling) return { x: 1, y: -9.5, angle: -0.06, ahead: 3 };
    if (player.leaping) return { x: 1, y: -7.5, angle: -0.05, ahead: 1 };
    if (!player.grounded) {
      const fall = clamp(player.vy / 220, -1, 1);
      return { x: 6, y: -13 - fall, angle: -0.2 + fall * 0.3, ahead: 0 };
    }
    if (speed > 0.05) return { x: 0, y: -9 - Math.abs(Math.sin(this.stride)), angle: -0.12 + Math.sin(this.stride * 2) * 0.05, ahead: 1 };
    if (this.restingWeapon) return { x: 8, y: -11, angle: -1.45, ahead: 6 };
    return { x: 2, y: -9, angle: -0.12, ahead: 1 };
  }

  /** Leva um ponto da pose para a tela, com o giro e o balanço do peito. */
  place(player: Player, lx: number, ly: number): Point & { spin: number } {
    const spin = this.spin(player);
    // Apoiada no chão, a lança não balança com ele.
    const loose = this.restingWeapon ? 0 : 0.7;
    const { x, y } = this.around(at(player.facing * lx * this.size + this.sway.x * loose, ly * this.size + this.sway.y * loose), spin);
    return { x, y, spin };
  }

  /** (x, y) é o ponto entre os pés, na tela. */
  draw(plot: Plot, x: number, y: number, player: Player, held: Held | null = null) {
    const f = player.facing;
    const COLORS = this.look;
    const s = this.size;
    const [ox, oy] = [Math.round(x), Math.round(y)];
    const spin = this.spin(player);
    const hurt = player.stun > 0.27;
    const { land } = player;
    const [wx, wy] = [Math.round(player.x) + 0.5, Math.round(player.y) + 0.5];
    const put: Plot = (px, py, color) => {
      if (!(land ? land.solid(wx + px, wy + py) : wy + py >= 0)) plot(ox + px, oy + py, hurt ? '#ffffff' : color);
    };
    // As partes do mundo passam para a mesma origem, para não tremerem em relação ao corpo.
    const local = (n: Point) => at(n.x - player.x, n.y - player.y);
    const [hip, chest, head] = [this.hip, this.chest, this.head].map((p) => this.around(p, spin)) as [Point, Point, Point];
    const wide = (1 - this.squash * 0.55) * (1 - (player.dead ? 0 : this.gaunt) * 0.42);

    // Pernas da cor do corpo, pés laranja.
    for (const foot of this.feet) {
      const planted = player.grounded && !player.sliding && !player.dead && !player.leaping;
      const to = planted ? at(foot.x, foot.y) : this.around(foot, spin);
      const toe = planted ? at(f, 0) : player.swimming ? turned(at(-0.95 * f, 0.2), this.dive) : player.dead ? at(0.5 * f, -0.8) : player.sliding || player.leaping ? at(-0.9 * f, 0.3) : turned(at(0.6 * f, 0.8), spin);
      blob(put, at(lerp(hip.x, to.x, 0.35), lerp(hip.y, to.y, 0.35)), at(to.x, to.y - 1.5 * s), 2.1 * s, 1.4 * s, COLORS.body);
      blob(put, at(to.x - toe.x * 0.8, to.y - 1), at(to.x + toe.x * 3 * s, to.y - 1 + toe.y * 3 * s), 1.1 * s, s, COLORS.feet);
    }
    if (held?.behind) held.draw();

    // Rabo, tronco e cabeça são uma mancha só.
    let from = hip;
    this.tail.forEach((n, i) => {
      const to = local(n);
      blob(put, from, to, SIZE.tail[i]! * s, SIZE.tail[i + 1]! * s, COLORS.body);
      from = to;
    });
    blob(put, hip, chest, SIZE.hip * wide * s * (this.look.girth ?? 1), SIZE.chest * wide * s * (0.5 + (this.look.girth ?? 1) * 0.5), COLORS.body);
    blob(put, chest, head, (SIZE.chest - 0.6) * s, (SIZE.head - 0.6) * s, COLORS.body);
    blob(put, head, head, SIZE.head * s, SIZE.head * s, COLORS.body);
    if (!player.dead) this.drawIlls(put, hip, chest, head, f, false);
    if (this.look.scars) this.drawScars(put, hip, chest, head);
    if (this.look.bag) this.drawBag(put, player, hip, chest, spin);

    this.drawScarf(put, player, chest, head, local);
    this.drawFace(put, head, spin, player);
    this.drawExtra(put, head, spin);
    if (held && !held.behind) held.draw();
    this.drawArm(put, chest, held, spin);
    this.drawLamp(put, player, hip, spin);
    // Os cortes por último: a nadadeira não os esconde.
    if (!player.dead) this.drawIlls(put, hip, chest, head, f, true);
  }

  /** Costelas de quem passa fome, e as marcas de quem apanhou: no corpo preto, a única coisa que muda de cor. */
  private drawIlls(put: Plot, hip: Point, chest: Point, head: Point, f: number, cuts: boolean) {
    const s = this.size;
    const [gaunt, gore] = cuts ? [0, this.gore] : [this.gaunt, 0];
    const on = (from: Point, to: Point, t: number, across: number) => { const d = Math.hypot(to.x - from.x, to.y - from.y) || 1; return at(lerp(from.x, to.x, t) - ((to.y - from.y) / d) * across * f, lerp(from.y, to.y, t) + ((to.x - from.x) / d) * across * f); };
    if (gaunt > 0.3) for (let i = 0; i < (gaunt > 0.65 ? 4 : 3); i++) for (let k = 0; k < 4; k++) {
      // Do lado das costas, onde a nadadeira não cobre.
      const q = on(hip, chest, 0.2 + i * 0.3, (k - 3.4) * s * 0.8);
      put(Math.round(q.x), Math.round(q.y + (k === 3 ? 1 : 0)), gaunt > 0.65 ? '#8488b0' : '#565a80');
    }
    if (gore > 0.1) for (const [i, [t, across, up]] of ([[0.5, -2, 0], [0.85, 1.4, 0], [0.1, 1, 0], [0.45, 2.4, 0], [0.4, -3, 1], [1, -1.6, 0]] as const).entries()) {
      if (gore < 0.1 + i * 0.15) break;
      const q = up ? on(chest, head, t, across * s) : on(hip, chest, t, across * s);
      const long = gore > 0.5 ? 3 : 2;
      for (let k = 0; k < long; k++) put(Math.round(q.x + (i & 1 ? k : -k) * f * 0.7), Math.round(q.y) + k, k === long - 1 ? '#6e2436' : '#b04a56');
    }
  }

  private drawFace(put: Plot, head: Point, spin: number, player: Player) {
    const { turn: look, eyes } = this.gaze;
    const COLORS = this.look;
    const s = this.size;
    const bow = this.tilt + this.gaze.nod * look;
    const spot = (u: number, v: number, angle = spin + bow) => {
      const p = turned(at(u * s, v * s), angle);
      return at(Math.floor(head.x + p.x), Math.floor(head.y + p.y));
    };
    const shut = player.dead || this.time > this.blinkAt || this.asleep;
    const marks: [Point, string][] = [];
    for (const side of [-1.7, 1.7]) {
      const across = clamp(look * 1.7 + side * (1 - Math.abs(look) * 0.05) + eyes.x, -3.3, 3.3);
      // Os olhos se inclinam menos que o bico e ficam sempre em pé, para não se quebrarem na grade de pixels.
      const level = -0.4 + eyes.y * 0.9 + (look * 1.7 + eyes.x) * bow;
      const eye = spot(across, level, spin);
      if (shut) {
        marks.push([eye, COLORS.arm]);
        continue;
      }
      // Sempre um ponto em cima do outro, colados, em qualquer tamanho.
      marks.push([eye, COLORS.eye], [at(eye.x, eye.y - 1), COLORS.eye]);
    }
    // De lado o bico sai da cabeça; de frente, no meio da virada, fica no rosto.
    const bill: Patch[] = [];
    for (let i = -1; i <= 1; i++) {
      bill.push({ u: (look * 4.7 + i) * s, v: s, w: s, h: s, color: COLORS.beak });
      if (i * Math.sign(look) <= 0) bill.push({ u: (look * 4.7 + i) * s, v: (this.gesture?.kind === 'voice' && !shut ? 3 : 2) * s, w: s, h: s, color: COLORS.beakLow });
    }
    patches(put, head, spin + bow, bill);
    // Os olhos por cima do bico, para ele nunca comer metade de um.
    for (const [q, color] of marks) put(q.x, q.y, color);
  }

  /** Dormindo, só respira de olhos fechados. */
  asleep = false;
  /** A lanterna presa na coxa: o modelo, a cor do fogo e quanto dele está aceso. */
  lamp: { look?: LampKey; color: number; level: number } | null = null;

  /** Onde pende a lanterna, no mundo. */
  thighAt(player: Player): Point { return this.world(player, at(this.hip.x + player.facing * LAMP.ahead * this.size, this.hip.y + LAMP.down * this.size)); }
  /** Fica do lado da frente da coxa, sempre em pé, e balança um pouco com o passo. */
  private drawLamp(put: Plot, player: Player, hip: Point, spin: number) {
    const { lamp } = this;
    if (!lamp) return;
    const q = turned(at(player.facing * LAMP.ahead * this.size, LAMP.down * this.size), spin);
    const [x, y] = [Math.round(hip.x + q.x + clamp(-player.vx / 130, -1, 1) * 0.8), Math.round(hip.y + q.y)];
    const [metal, glass] = LAMP.looks[lamp.look ?? 'ferro'];
    const fire = `#${[lamp.color, lamp.color >> 8, lamp.color >> 16].map((v) => (v & 255).toString(16).padStart(2, '0')).join('')}`;
    LAMP.rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === '.') return;
      let color = c === 'o' ? '#2a1e1a' : c === 'b' ? metal : glass;
      if (c === 'g') {
        // A chama nasce de um ponto no fundo do vidro, sobe e só depois o enche.
        const far = (j === 3 ? 0 : 0.35) + (i === 2 ? 0 : 0.3);
        const flick = Math.sin(this.time * 17 + i * 2 + j) * 0.06;
        if (lamp.level > 0 && lamp.level + flick * lamp.level > far) color = i === 2 && lamp.level > (j === 3 ? 0.25 : 0.8) ? '#ffffff' : fire;
      }
      put(x + i - 2, y + j - 2, color);
    }));
  }

  /** A bolsa vai presa na coxa e gira com o corpo. */
  private drawBag(put: Plot, player: Player, hip: Point, chest: Point, spin: number) {
    const f = player.facing;
    const lean = Math.atan2((chest.x - hip.x) * f, hip.y - chest.y);
    let turn = Math.abs(lean) < 0.75 && !spin ? 0 : lean * f;
    turn = Math.round(turn / 0.26) * 0.26;
    const [c, n] = [Math.cos(turn), Math.sin(turn)];
    const [w, h] = [BAG.rows[0]!.length, BAG.rows.length];
    // O canto dela fica 8 atrás e 3 acima do quadril.
    const middle = turned(at((-8 + w / 2) * f, -3 + h / 2), turn);
    const [cx, cy] = [Math.round(hip.x) + middle.x, Math.round(hip.y) + middle.y];
    for (let y = Math.floor(cy - 7); y <= cy + 7; y++) for (let x = Math.floor(cx - 7); x <= cx + 7; x++) {
      const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
      const [u, v] = [(dx * c + dy * n) * f + w / 2, dy * c - dx * n + h / 2];
      const color = BAG.colors[BAG.rows[Math.floor(v)]?.[Math.floor(u)] ?? '.'];
      // Só onde o corpo a segura: metade dela fica por cima dele.
      if (color && Math.hypot(x - hip.x, y - hip.y) < SIZE.hip + 4.5) put(x, y, color);
    }
  }

  private drawScars(put: Plot, hip: Point, chest: Point, head: Point) {
    const pale = '#6a5a70';
    for (const [i, k] of (this.look.scars ?? []).entries()) {
      const base = k < 0.3 ? head : k < 0.7 ? chest : hip;
      const side = (i % 2 ? 1 : -1) * (1 + (k * 7) % 2);
      for (let v = 0; v < 4; v++) put(Math.round(base.x + side + v * 0.6), Math.round(base.y - 2 + v), pale);
    }
  }

  /** Coroa, capuz, chapéu: o que diz de longe quem ele é. */
  private drawExtra(put: Plot, head: Point, spin: number) {
    const { extra, crown, tint = '#5a4a78' } = this.look;
    if (!extra && !crown) return;
    const s = this.size;
    const { turn } = this.gaze;
    const list: Patch[] = [];
    const add = (u: number, v: number, color: string, w = 1, h = 1) => list.push({ u, v, w, h, color });
    const top = -SIZE.head * s;
    if (crown) {
      const gold: Record<string, string> = { g: '#ffd75a', y: '#d89a2c', r: '#e8474a' };
      CROWN.forEach((row, j) => [...row].forEach((c, i) => { if (gold[c]) add((i - 2) * 1.275 + (j ? 0.35 : 0), top - 2 + j, gold[c]!, j ? 1.7 : 1); }));
    }
    if (extra === 'feather') for (let v = 0; v < 6; v++) add(-1.5 - v * 0.7 * turn - (v < 4 ? 0.5 : 0), top + 1 - v * 0.9, v % 2 ? tint : '#f4e9d2', v < 4 ? 2 : 1);
    if (extra === 'cap' || extra === 'helm' || extra === 'hood') {
      const steel = extra === 'helm';
      for (let v = -1; v < (extra === 'hood' ? 5 : 3); v++) for (let u = -5; u <= 5; u++) {
        const r = Math.hypot(u / (SIZE.head + 0.6), (v + top + 1.6) / (SIZE.head + 0.9) / 1);
        const cover = extra === 'hood' ? u * turn < 1.5 - v * 0.2 || v < 1 : v < 2;
        if (r > 1.02 || !cover) continue;
        add(u * s, top + 0.5 + v * s, steel ? (v < 0 ? '#dfe6ee' : v === 1 ? '#5c6474' : '#9aa6b6') : v < 0 ? '#ffffff' : tint, s, s);
      }
      if (extra === 'cap') for (const [u, v] of [[0, 0], [1, 0], [0, -1]] as const) add(u, top + 0.2 - 1.5 * s + v, '#ffffff');
      if (steel) for (let u = 2; u < 7; u++) add(u * turn * s, top + 0.5 + 2 * s, '#5c6474', s, s);
    }
    if (extra === 'beard') for (let v = 0; v < 5; v++) for (let u = -2 + (v >> 1); u <= 2 - (v >> 1); u++) add((u + turn * 2.4) * s, (3 + v) * s, v > 2 ? '#c9cddb' : '#f6f4ef', s, s);
    if (extra === 'goggles') for (let u = -4; u <= 4; u++) add(u * s, -3.4 * s, Math.abs(u - turn * 2) < 2.2 ? '#ffd06a' : '#5a3a2a', s, s);
    patches(put, head, spin + this.tilt, list);
  }

  private drawScarf(put: Plot, player: Player, chest: Point, head: Point, local: (n: Point) => Point) {
    const COLORS = this.look;
    const knots = this.scarf.map(local);
    const trail = (part: (x: number, y: number, tip: boolean) => void) => {
      for (let i = 1; i < knots.length; i++) for (const t of [0.5, 1]) {
        const [a, b] = [knots[i - 1]!, knots[i]!];
        part(Math.round(lerp(a.x, b.x, t)), Math.round(lerp(a.y, b.y, t)), i === knots.length - 1);
      }
    };
    trail((x, y, tip) => { if (!tip) put(x, y + 1, COLORS.scarfLow); });
    trail((x, y) => { put(x, y, COLORS.scarf); put(x - player.facing, y, COLORS.scarf); });
    // A volta no pescoço, atravessada entre o peito e a cabeça.
    const [vx, vy] = [head.x - chest.x, head.y - chest.y];
    const d = Math.hypot(vx, vy) || 1;
    const [cx, cy] = [lerp(chest.x, head.x, 0.48), lerp(chest.y, head.y, 0.48)];
    for (let y = Math.floor(cy) - 6; y <= cy + 6; y++) for (let x = Math.floor(cx) - 6; x <= cx + 6; x++) {
      const [qx, qy] = [x + 0.5 - cx, y + 0.5 - cy];
      const along = (qx * vx + qy * vy) / d;
      if (Math.abs(qy * vx - qx * vy) / d <= SIZE.chest * this.size && Math.abs(along) <= 1.2 * this.size) put(x, y, along > -0.4 ? COLORS.scarf : COLORS.scarfLow);
    }
  }

  /** Uma nadadeira só, a de perto: vai do ombro até a lança ou, sem ela, balança solta. */
  private drawArm(put: Plot, chest: Point, held: Held | null, spin: number) {
    const s = this.size;
    let to = held?.hand ?? this.around(this.hand, spin);
    const [dx, dy] = [to.x - chest.x, to.y - chest.y];
    const far = Math.hypot(dx, dy);
    if (far > ARM * s) to = at(chest.x + (dx / far) * ARM * s, chest.y + (dy / far) * ARM * s);
    // Ao soltar a lança, ela parte de onde estava.
    if (held?.hand) this.hand = { ...this.around(to, -spin), vx: 0, vy: 0 };
    blob(put, chest, at(to.x + 0.5, to.y + 0.5), 1.9 * s, 1.2 * s, this.look.arm);
  }
}

/** Um pedacinho do que vai na cabeça: o meio, a largura, a altura e a cor. */
interface Patch { u: number; v: number; w: number; h: number; color: string }
/** Pinta os pedacinhos em volta de `head`, no ângulo dado. Cada ponto da tela pergunta o que cai nele: girado ou crescido, não abre buraco. */
function patches(put: Plot, head: Point, angle: number, list: readonly Patch[]) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const far = list.reduce((m, q) => Math.max(m, Math.hypot(q.u, q.v) + q.w + q.h), 0);
  for (let y = Math.floor(head.y - far); y <= head.y + far; y++) for (let x = Math.floor(head.x - far); x <= head.x + far; x++) {
    const [dx, dy] = [x + 0.5 - head.x, y + 0.5 - head.y];
    const [u, v] = [dx * c + dy * s, dy * c - dx * s];
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i]!;
      const [a, b] = [u - q.u + q.w / 2, v - q.v + q.h / 2];
      if (a > 1e-6 && a <= q.w + 1e-6 && b > 1e-6 && b <= q.h + 1e-6) { put(x, y, q.color); break; }
    }
  }
}

/** Cápsula cheia de `a` a `b`, que muda de grossura no caminho, em pixels inteiros. */
function blob(put: Plot, a: Point, b: Point, ra: number, rb: number, color: string) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const size = dx * dx + dy * dy || 1;
  const r = Math.max(ra, rb);
  for (let y = Math.floor(Math.min(a.y, b.y) - r); y <= Math.max(a.y, b.y) + r; y++) {
    for (let x = Math.floor(Math.min(a.x, b.x) - r); x <= Math.max(a.x, b.x) + r; x++) {
      const [px, py] = [x + 0.5 - a.x, y + 0.5 - a.y];
      const t = clamp((px * dx + py * dy) / size, 0, 1);
      if (Math.hypot(px - dx * t, py - dy * t) <= ra + (rb - ra) * t) put(x, y, color);
    }
  }
}
