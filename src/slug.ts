import { Gaze, type Sight } from './gaze';
import type { Act, Carry, Held, Plot, Point } from './penguin';
import { TUNING, airTime, type Player, type PlayerEvent } from './player';

/**
 * O slugpenguin: corpo mole, sem quadros prontos. O jogador manda só na posição (`Player`); aqui, duas bolas presas
 * a uma distância fixa são puxadas para a pose do momento por molas, a cabeça segue o peito, o rabo é uma corrente
 * firme na base e mole na ponta, e os pés pisam em pontos do chão. É tudo desenho: não muda alcance, tempo nem acerto.
 */

const COLORS = {
  body: '#16151f', arm: '#3b3d5e', eye: '#ffffff', feet: '#f39a2d', beak: '#f39a2d', beakLow: '#c4661f',
  scarf: '#d8343c', scarfLow: '#9c2036',
};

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
};

/** Mesma interface do `Penguin`, para os dois poderem ser trocados no jogo. */
export class Slug {
  act: Act | null = null;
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
  private blinkAt = 2;
  private flip: { move: (typeof FLIPS)[keyof typeof FLIPS]; time: number; side: 1 | -1 } | null = null;
  private thrown = { left: 0, angle: 0 };
  /** Quanto o peito está fora da pose, para a lança ir junto. */
  private sway: Point = at(0, 0);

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
    if (event === 'pounce') this.squashSpeed += 7;
    if (event === 'jump' || event === 'slideJump' || event === 'wallJump') {
      this.squashSpeed += 6;
      this.flip = { move: FLIPS[event], time: 0, side: player.facing };
    }
    if (event === 'land') {
      this.flip = null;
      this.squashSpeed -= 2 + player.impact / 45;
    }
  }

  update(dt: number, player: Player) {
    this.time += dt;
    const { last } = this;
    // Renasceu ou foi posto em outro lugar: nada chega arrastado.
    if (!last || Math.abs(player.x - last.x) > 40) this.settle(player);
    const jolt = last ? at(player.vx - last.vx, player.vy - last.vy) : at(0, 0);
    this.last = { x: player.x, y: player.y, vx: player.vx, vy: player.vy };

    if (player.leaning || player.dead || player.stun > 0) this.flip = null;
    if (this.flip) this.flip.time += dt;
    this.thrown.left = Math.max(0, this.thrown.left - dt);
    const moving = player.grounded && Math.abs(player.vx) > TUNING.runSpeed * 0.05;
    this.still = player.grounded && !moving && !player.ducking && !this.act && player.stun <= 0 && !player.dead ? this.still + dt : 0;
    if (moving) this.stride += (Math.abs(player.vx) * dt) / 9;
    this.squashSpeed += (-this.squash * 380 - this.squashSpeed * 20) * dt;
    this.squash = clamp(this.squash + this.squashSpeed * dt, -0.32, 0.25);
    const { act } = this;
    this.gaze.update(dt, {
      head: this.world(player, this.head),
      facing: player.facing,
      calm: this.still > 0.6,
      busy: !player.grounded || player.sliding || Math.abs(player.vx) > TUNING.runSpeed * 0.35,
      aim: act?.kind === 'stab' || act?.kind === 'aim' ? act.angle : null,
      blind: !!this.flip || player.stun > 0 || player.dead,
    }, this.sights);
    const pitch = player.sliding || player.ducking || player.dead ? 0 : clamp(player.vy / 700, -0.3, 0.35) * player.facing;
    this.tilt = lerp(this.tilt, pitch, ease(12, dt));
    if (this.time > this.blinkAt + 0.12) this.blinkAt = this.time + 1.5 + Math.random() * 3;
    // Quem vira o olhar de uma vez costuma piscar no caminho.
    if (this.gaze.shifted && this.time < this.blinkAt && Math.random() < 0.6) this.blinkAt = this.time;

    const pose = this.pose(player);
    this.pull(this.hip, pose.hip, SOFT.hip, jolt, dt, player);
    this.pull(this.chest, pose.chest, SOFT.chest, jolt, dt, player);
    this.pull(this.head, at(this.chest.x + pose.head.x - pose.chest.x, this.chest.y + pose.head.y - pose.chest.y), SOFT.head, jolt, dt, player);
    this.join(player);
    this.sway = at(clamp(this.chest.x - pose.chest.x, -4, 4), clamp(this.chest.y - pose.chest.y, -4, 4));

    this.walk(dt, player, pose, moving);
    this.dragTail(dt, player, pose, jolt);
    this.dragScarf(dt, player);
    // A nadadeira solta balança com o corpo; caindo, bate para segurar a queda.
    const flap = !player.grounded && player.vy > 0 ? Math.sin(this.time * 34) * 4 : 0;
    const free = !player.grounded && player.vy > 0 ? at(this.chest.x - player.facing * 8, this.chest.y - 3 + flap) : at(this.chest.x + player.facing * 2, this.chest.y + 8);
    this.pull(this.hand, free, { rate: 24, feel: 0.8 }, jolt, dt, player);
  }

  /** Tudo parado no lugar, sem embalo. */
  private settle(player: Player) {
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
      from = at(from.x + way.x * TAIL.long[i]!, Math.min(-1, from.y + way.y * TAIL.long[i]!));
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
    const bone = BONE * (1 + this.squash * 0.7);
    const [dx, dy] = [chest.x - hip.x, chest.y - hip.y];
    const d = Math.hypot(dx, dy) || 1;
    const off = (d - bone) / d;
    hip.x += dx * off * 0.3;
    hip.y += dy * off * 0.3;
    chest.x -= dx * off * 0.7;
    chest.y -= dy * off * 0.7;
    const [nx, ny] = [head.x - chest.x, head.y - chest.y];
    const n = Math.hypot(nx, ny) || 1;
    if (n > NECK) {
      head.x = chest.x + (nx / n) * NECK;
      head.y = chest.y + (ny / n) * NECK;
    }
    if (this.flip) return;
    for (const [part, radius] of [[hip, SIZE.hip], [chest, SIZE.chest], [head, SIZE.head]] as const) {
      const floor = -player.y - radius + 0.4;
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
      // Armando o bote, recua e arqueia as costas; pronto, treme de leve.
      const c = player.charge;
      const shiver = c === 1 ? Math.sin(this.time * 55) * 0.45 : 0;
      hip = at(lerp(-2.5, -5, c) + shiver, lerp(-4.6, -6.2, c));
      chest = at(lerp(3, 0, c) + shiver, lerp(-7.5, -9.6, c) - breath * 0.3);
      head = at(lerp(8, 6, c) + shiver, lerp(-11.6, -9.6, c) - breath * 0.3);
      feet = [at(-4, 0), at(4, 0)];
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
        : act.kind === 'block' ? [-4.5, 2, 4]
        : act.kind === 'counter' ? [4.5, 1.5, 4] : [1, 1, 2.5];
      chest.x += push * side;
      chest.y += sink + push * up * 0.4;
      head.x += push * side * 1.6;
      head.y += sink * 1.3 + push * up * 0.6;
      hip.y += sink * 0.8;
      if (player.grounded && !player.ducking) feet = [at(-3 - wide * 0.6, 0), at(3 + wide, 0)];
    }
    const flat = (p: Point) => at(p.x * f, p.y);
    // A cabeça vai um pouco para onde ele olha: estica para cima, abaixa para baixo.
    if (!player.dead) {
      const { turn, nod } = this.gaze;
      head = at(head.x + (turn * f - 1) * 1.3 + Math.abs(nod) * turn * f, head.y + nod * (nod > 0 ? 3.2 : 1.6));
    }
    return { hip: flat(hip), chest: flat(chest), head: flat(head), tail: tail.map(flat), feet: [flat(feet[0]), flat(feet[1])] };
  }

  /** No chão, cada pé fica onde pisou até o corpo passar dele; no ar, pende atrás do quadril. */
  private walk(dt: number, player: Player, pose: Pose, moving: boolean) {
    this.stepped = false;
    const planted = player.grounded && !player.sliding && !player.dead && !player.leaping;
    const way = Math.sign(player.vx) || player.facing;
    this.feet.forEach((foot, i) => {
      const home = pose.feet[i as 0 | 1];
      if (!planted) {
        const near = ease(player.dead ? 9 : 24, dt);
        foot.x = lerp(foot.x, home.x, near);
        foot.y = Math.min(-player.y, lerp(foot.y, home.y, near));
        foot.at = foot.from = player.x + foot.x;
        foot.swing = 1;
        return;
      }
      const goal = player.x + (moving ? way * (STEP.reach - 2) + player.vx * STEP.time * 0.35 : home.x);
      if (foot.swing < 1) {
        foot.swing = Math.min(1, foot.swing + dt / STEP.time);
        const k = foot.swing * foot.swing * (3 - 2 * foot.swing);
        foot.at = lerp(foot.from, goal, k);
        if (foot.swing === 1) this.stepped = moving;
      } else {
        const other = this.feet[1 - i]!;
        const gap = foot.at - player.x;
        const late = moving ? gap * way < -STEP.reach + 3 : Math.abs(foot.at - goal) > 1.5;
        // Um pé de cada vez, a não ser que ele tenha ficado muito para trás.
        if (late && (other.swing >= 1 || Math.abs(gap) > STEP.reach + 6)) {
          foot.from = foot.at;
          foot.swing = 0;
        }
      }
      foot.x = clamp(foot.at - player.x, -STEP.reach - 5, STEP.reach + 5);
      foot.y = -Math.sin(foot.swing * Math.PI) * (moving ? STEP.lift : 1.5);
    });
  }

  private dragTail(dt: number, player: Player, pose: Pose, jolt: Point) {
    const spin = this.spin(player);
    const base = this.world(player, this.hip);
    // De barriga ela fica quase firme, levada com o corpo; no resto, o ar a segura para trás.
    const drag = Math.exp(-(player.sliding ? 45 : TAIL.drag) * dt);
    const along = player.sliding ? player.vx : 0;
    const firm = player.dead ? 0.3 : !player.grounded ? 0.45 : 1;
    const wag = Math.sin(this.time * 1.7) * 0.12 + (this.still > 0 ? 0 : Math.sin(this.stride) * 0.25);
    let prev: Point = base;
    this.tail.forEach((n, i) => {
      const long = TAIL.long[i]!;
      const way = turned(pose.tail[i]!, spin + wag * (i / 3) * player.facing);
      const size = Math.hypot(way.x, way.y);
      const k = player.sliding ? 1500 : TAIL.stiff[i]! * firm;
      // De barriga, acompanha inteiro: a freada não a joga por cima do corpo.
      n.vx += jolt.x * (player.sliding ? 1 : TAIL.follow);
      n.vx = along + (n.vx - along + (prev.x + (way.x / size) * long - n.x) * k * dt) * drag;
      n.vy = (n.vy + ((prev.y + (way.y / size) * long - n.y) * k + TAIL.gravity) * dt) * drag;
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
      n.y = Math.min(prev.y + (dy / d) * long, -SIZE.tail[i + 1]!);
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
      n.y = Math.min(prev.y + (dy / d) * 2, -2);
      n.vx = clamp((n.x - ox) / dt, -500, 500);
      n.vy = clamp((n.y - oy) / dt, -500, 500);
    });
  }

  private nape(): Point {
    return at(lerp(this.chest.x, this.head.x, 0.48), lerp(this.chest.y, this.head.y, 0.48));
  }

  /** Um ponto do corpo já com o giro do mortal, em relação ao ponto entre os pés. */
  private around(p: Point, spin: number): Point {
    const { x, y } = turned(at(p.x, p.y - PIVOT), spin);
    return at(x, y + PIVOT);
  }

  private world(player: Player, p: Point): Point {
    const { x, y } = this.around(p, this.spin(player));
    return at(player.x + x, player.y + y);
  }

  private spin(player: Player) {
    if (!this.flip || player.dead) return 0;
    const t = clamp((this.flip.time / airTime(this.flip.move.height) - 0.03) / 0.87, 0, 1);
    const eased = lerp(t, t * t * (3 - 2 * t), 0.7);
    return eased * Math.PI * 2 * this.flip.move.turns * this.flip.side;
  }

  /** Onde a lança descansa agora. Parado, em pé no chão, na frente dele. */
  carry(player: Player): Carry {
    const speed = Math.abs(player.vx) / TUNING.runSpeed;
    if (player.stun > 0 || player.dead) return { x: -5, y: -13, angle: -0.8, ahead: 0 };
    if (player.sliding) return { x: 3, y: -9.5, angle: -0.04, ahead: -1, under: true };
    if (player.ducking) return { x: 2, y: -4.5, angle: -0.04, ahead: 1 };
    if (player.leaning) return player.leaning === player.facing ? { x: -6, y: -11, angle: -1.15, ahead: 1 } : { x: 5, y: -11, angle: -0.35, ahead: 1 };
    if (player.leaping) return { x: 1, y: -7.5, angle: -0.05, ahead: 1 };
    if (!player.grounded) {
      const fall = clamp(player.vy / 220, -1, 1);
      return { x: 6, y: -13 - fall, angle: -0.2 + fall * 0.3, ahead: 0 };
    }
    if (speed > 0.05) return { x: 0, y: -9 - Math.abs(Math.sin(this.stride)), angle: -0.12 + Math.sin(this.stride * 2) * 0.05, ahead: 1 };
    if (this.still > REST) return { x: 8, y: -11, angle: -1.45, ahead: 6 };
    return { x: 2, y: -9, angle: -0.12, ahead: 1 };
  }

  /** Leva um ponto da pose para a tela, com o giro e o balanço do peito. */
  place(player: Player, lx: number, ly: number): Point & { spin: number } {
    const spin = this.spin(player);
    // Apoiada no chão, a lança não balança com ele.
    const loose = this.still > REST ? 0 : 0.7;
    const { x, y } = this.around(at(player.facing * lx + this.sway.x * loose, ly + this.sway.y * loose), spin);
    return { x, y, spin };
  }

  /** (x, y) é o ponto entre os pés, na tela. */
  draw(plot: Plot, x: number, y: number, player: Player, held: Held | null = null) {
    const f = player.facing;
    const [ox, oy] = [Math.round(x), Math.round(y)];
    const ground = Math.round(y - player.y);
    const spin = this.spin(player);
    const hurt = player.stun > 0.27;
    const put: Plot = (px, py, color) => {
      if (oy + py < ground) plot(ox + px, oy + py, hurt ? '#ffffff' : color);
    };
    // As partes do mundo passam para a mesma origem, para não tremerem em relação ao corpo.
    const local = (n: Point) => at(n.x - player.x, n.y - player.y);
    const [hip, chest, head] = [this.hip, this.chest, this.head].map((p) => this.around(p, spin)) as [Point, Point, Point];
    const wide = 1 - this.squash * 0.55;

    // Pernas da cor do corpo, pés laranja.
    for (const foot of this.feet) {
      const planted = player.grounded && !player.sliding && !player.dead && !player.leaping;
      const to = planted ? at(foot.x, foot.y) : this.around(foot, spin);
      const toe = planted ? at(f, 0) : player.dead ? at(0.5 * f, -0.8) : player.sliding || player.leaping ? at(-0.9 * f, 0.3) : turned(at(0.6 * f, 0.8), spin);
      blob(put, at(lerp(hip.x, to.x, 0.35), lerp(hip.y, to.y, 0.35)), at(to.x, to.y - 1.5), 2.1, 1.4, COLORS.body);
      blob(put, at(to.x - toe.x * 0.8, to.y - 1), at(to.x + toe.x * 3, to.y - 1 + toe.y * 3), 1.1, 1, COLORS.feet);
    }
    if (held?.behind) held.draw();

    // Rabo, tronco e cabeça são uma mancha só.
    let from = hip;
    this.tail.forEach((n, i) => {
      const to = local(n);
      blob(put, from, to, SIZE.tail[i]!, SIZE.tail[i + 1]!, COLORS.body);
      from = to;
    });
    blob(put, hip, chest, SIZE.hip * wide, SIZE.chest * wide, COLORS.body);
    blob(put, chest, head, SIZE.chest - 0.6, SIZE.head - 0.6, COLORS.body);
    blob(put, head, head, SIZE.head, SIZE.head, COLORS.body);

    this.drawScarf(put, player, chest, head, local);
    this.drawFace(put, head, spin, player);
    if (held && !held.behind) held.draw();
    this.drawArm(put, chest, held, spin);
  }

  private drawFace(put: Plot, head: Point, spin: number, player: Player) {
    const { turn: look, eyes } = this.gaze;
    const bow = this.tilt + this.gaze.nod * look;
    const spot = (u: number, v: number, angle = spin + bow) => {
      const p = turned(at(u, v), angle);
      return at(Math.floor(head.x + p.x), Math.floor(head.y + p.y));
    };
    const shut = player.dead || this.time > this.blinkAt;
    for (const side of [-1.7, 1.7]) {
      const across = clamp(look * 1.7 + side * (1 - Math.abs(look) * 0.05) + eyes.x, -3.3, 3.3);
      // Os olhos se inclinam menos que o bico e ficam sempre em pé, para não se quebrarem na grade de pixels.
      const level = -0.4 + eyes.y * 0.9 + (look * 1.7 + eyes.x) * bow;
      const eye = spot(across, level, spin);
      if (shut) {
        put(eye.x, eye.y, COLORS.arm);
        continue;
      }
      const up = spot(across, level - 1, spin);
      put(eye.x, eye.y, COLORS.eye);
      put(up.x, up.y, COLORS.eye);
    }
    // De lado o bico sai da cabeça; de frente, no meio da virada, fica no rosto.
    for (let i = -1; i <= 1; i++) {
      const top = spot(look * 4.7 + i, 1);
      put(top.x, top.y, COLORS.beak);
      if (i * Math.sign(look) <= 0) {
        const low = spot(look * 4.7 + i, 2);
        put(low.x, low.y, COLORS.beakLow);
      }
    }
  }

  private drawScarf(put: Plot, player: Player, chest: Point, head: Point, local: (n: Point) => Point) {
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
      if (Math.abs(qy * vx - qx * vy) / d <= SIZE.chest && Math.abs(along) <= 1.2) put(x, y, along > -0.4 ? COLORS.scarf : COLORS.scarfLow);
    }
  }

  /** Uma nadadeira só, a de perto: vai do ombro até a lança ou, sem ela, balança solta. */
  private drawArm(put: Plot, chest: Point, held: Held | null, spin: number) {
    let to = held?.hand ?? this.around(this.hand, spin);
    const [dx, dy] = [to.x - chest.x, to.y - chest.y];
    const far = Math.hypot(dx, dy);
    if (far > ARM) to = at(chest.x + (dx / far) * ARM, chest.y + (dy / far) * ARM);
    // Ao soltar a lança, ela parte de onde estava.
    if (held) this.hand = { ...this.around(to, -spin), vx: 0, vy: 0 };
    blob(put, chest, at(to.x + 0.5, to.y + 0.5), 1.9, 1.2, COLORS.arm);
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
