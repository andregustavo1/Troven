import type { Point } from './penguin';

/** Algo que chama a atenção: `pull` é o quanto, e acima de `URGENT` ele olha na hora, mesmo correndo. */
export interface Sight {
  /** O mesmo nome enquanto for a mesma coisa. */
  what: string;
  x: number;
  y: number;
  pull: number;
}
export const URGENT = 4;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
/** Distância em que o interesse cai pela metade. */
const FAR = 260;
/** O jeito de olhar de cada um. */
export interface Habits {
  /** Só repara no que está neste círculo em volta dele, em pixels; no que é urgente, um pouco mais longe. */
  near: number;
  urgent: number;
  /** Segundos que uma coisa sem urgência prende o olhar, e de descanso depois, olhando para a frente: mínimo e sorteio. */
  interest: readonly [min: number, extra: number];
  rest: readonly [min: number, extra: number];
}
/** O pinguim: distraído, na maior parte do tempo olha para a frente. */
const CALM: Habits = { near: 95, urgent: 150, interest: [1, 1.2], rest: [3, 3.5] };
/** Um inimigo: vê a tela toda e quase não tira os olhos do pinguim e da lança. */
export const HUNTER: Habits = { near: Infinity, urgent: Infinity, interest: [2.5, 3], rest: [0.3, 0.5] };
/** Quanto o alvo atual vale a mais: sem isto, ele ficaria indeciso entre dois parecidos. */
const LOYAL = 1.35;
/** Rapidez dos olhos e da cabeça, e quanto a cabeça se inclina no máximo, em radianos. */
const SPEED = { eyes: 38, turn: 13, nod: 9 };
const NOD = 0.55;

export interface Watcher {
  /** Cabeça, no mundo. */
  head: Point;
  facing: 1 | -1;
  /** Quieto no chão: só assim ele se distrai. */
  calm: boolean;
  /** Correndo ou saltando: só vira para trás por algo urgente. */
  busy: boolean;
  /** Golpeando ou mirando: olha para onde a lança aponta. */
  aim: number | null;
  /** Girando, atordoado ou caído: não olha para nada. */
  blind: boolean;
}

/** Para onde ele olha. Os olhos vão primeiro e a cabeça vem atrás; só desenho, nada disto muda o jogo. */
export class Gaze {
  /** Virada da cabeça: 1 é a direita, -1 a esquerda. */
  turn = 1;
  /** Inclinação da cabeça, em radianos; positiva é para baixo. */
  nod = 0;
  /** Quanto os olhos estão adiantados em relação à cabeça, em pixels. */
  eyes: Point = { x: 0, y: 0 };
  /** Acabou de virar para o outro lado: é quando se pisca. */
  shifted = false;
  private focus: string | null = null;
  private next: string | null = null;
  private wait = 0;
  private side: 1 | -1 = 1;
  private pitch = 0;
  /** Distração: tempo até a próxima, quanto resta desta e para onde. */
  private idle = 4;
  /** Quanto ainda aguenta olhar para algo sem urgência, e quanto falta do descanso. */
  private interest: number;
  private rest = 0;
  private glance = { left: 0, side: 1 as 1 | -1, pitch: 0 };

  constructor(private random: () => number = Math.random, private habits: Habits = CALM) {
    this.interest = habits.interest[0];
  }

  settle(facing: 1 | -1) {
    this.turn = this.side = facing;
    this.nod = this.pitch = this.wait = this.glance.left = 0;
    this.eyes = { x: 0, y: 0 };
    this.focus = this.next = null;
  }

  update(dt: number, me: Watcher, sights: readonly Sight[]) {
    const from = this.side;
    this.aimAt(dt, me, sights);
    this.shifted = this.side !== from;
    this.turn += (this.side - this.turn) * ease(SPEED.turn, dt);
    // A cabeça faz a maior parte da inclinação, e os olhos completam.
    this.nod += (clamp(this.pitch * 0.7, -NOD, NOD) - this.nod) * ease(SPEED.nod, dt);
    const k = ease(SPEED.eyes, dt);
    this.eyes.x += (clamp((this.side - this.turn) * 1.4, -1, 1) - this.eyes.x) * k;
    this.eyes.y += (clamp((this.pitch - this.nod) * 2.2, -1, 1) - this.eyes.y) * k;
  }

  private aimAt(dt: number, me: Watcher, sights: readonly Sight[]) {
    if (me.blind) {
      this.side = me.facing;
      this.pitch = 0;
      this.focus = this.next = null;
      this.glance.left = 0;
      return;
    }
    if (me.aim !== null) {
      this.look(me, Math.cos(me.aim) * 100, Math.sin(me.aim) * 100, true);
      return;
    }

    let best: Sight | null = null;
    let most = 0;
    this.rest = Math.max(0, this.rest - dt);
    for (const s of sights) {
      const far = Math.hypot(s.x - me.head.x, s.y - me.head.y);
      const alarm = s.pull >= URGENT;
      // Na beira do círculo, o que ele já olha não fica entrando e saindo.
      if (far > (alarm ? this.habits.urgent : this.habits.near) * (s.what === this.focus ? 1.15 : 1) || (!alarm && this.rest > 0)) continue;
      const worth = (s.pull / (1 + far / FAR)) * (s.what === this.focus ? LOYAL : 1);
      if (worth > most) [best, most] = [s, worth];
    }
    // Percebe um instante depois; por algo urgente, quase na hora.
    if ((best?.what ?? null) !== this.focus) {
      if ((best?.what ?? null) !== this.next) {
        this.next = best?.what ?? null;
        this.wait = best && best.pull >= URGENT ? 0.04 + this.random() * 0.04 : 0.12 + this.random() * 0.2;
      }
      this.wait -= dt;
      if (this.wait <= 0) this.focus = this.next;
    } else this.next = this.focus;
    const seen = sights.find((s) => s.what === this.focus) ?? null;
    const urgent = !!best && best.pull >= URGENT;
    const { interest, rest } = this.habits;
    if (urgent) this.interest = interest[0];
    else if (seen && this.rest <= 0) {
      this.interest -= dt;
      if (this.interest <= 0) {
        this.rest = rest[0] + this.random() * rest[1];
        this.interest = interest[0] + this.random() * interest[1];
      }
    }

    // Quieto, de vez em quando ele dá uma olhada em volta.
    this.glance.left = me.calm && !urgent ? Math.max(0, this.glance.left - dt) : 0;
    this.idle = me.calm && !urgent ? this.idle - dt : 3 + this.random() * 2;
    if (this.idle <= 0) {
      this.idle = 5 + this.random() * 5;
      this.glance = {
        left: 0.45 + this.random() * 0.6,
        side: this.random() < 0.35 ? (-this.side as 1 | -1) : this.side,
        pitch: this.random() < 0.6 ? -0.35 - this.random() * 0.5 : 0.4 + this.random() * 0.3,
      };
    }
    if (this.glance.left > 0) {
      this.side = this.glance.side;
      this.pitch = this.glance.pitch;
    } else if (seen) this.look(me, seen.x - me.head.x, seen.y - me.head.y, seen.pull >= URGENT);
    else {
      this.side = me.facing;
      this.pitch = 0;
    }
  }

  private look(me: Watcher, dx: number, dy: number, urgent: boolean) {
    // Bem em cima ou embaixo dele, não fica virando de um lado para o outro.
    const side = Math.abs(dx) > 7 ? (dx > 0 ? 1 : -1) : this.side;
    if (side !== me.facing && me.busy && !urgent) {
      this.side = me.facing;
      this.pitch = 0;
      return;
    }
    this.side = side;
    this.pitch = clamp(Math.atan2(dy, Math.max(12, Math.abs(dx))), -1.1, 1);
  }
}
