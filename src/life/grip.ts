import { massOf, type Being } from './being';
import { strength } from './hunger';
import type { Mode } from './puppet';

/**
 * Segurar alguém, vivo ou morto, com a boca ou com a mão. A conta é uma só para todos, perto e longe do jogador: os dois
 * ficam presos por uma folga curta e, quando ela estica, o movimento se divide pelo peso. Quem pesa mais leva o outro; se
 * puxam para lados opostos, os dois fazem força, e a mão de quem segura vai cedendo.
 */
export interface Tie<P> {
  by: P;
  who: P;
  /** Quanto a pega ainda aguenta: 1 é firme, 0 é solta. */
  firm: number;
  /** Quanto está esticada agora, já amaciado: os dois fazem força um contra o outro. */
  taut: number;
  since: number;
}

/**
 * Segurar saiu do jogo, para todos, a pedido do usuário: o código fica guardado aqui, e nada se agarra enquanto isto estiver
 * desligado. Montar usa outro laço e continua.
 */
export const HOLDING = { on: false };

export const GRIP = {
  /** De beira a beira, até onde dá para agarrar. */
  reach: 8,
  /** Até esta fração do próprio peso ele levanta do chão; mais que isso, arrasta. */
  lift: 0.55,
  /** Daqui para cima, a mão escapa. */
  tear: 40,
  /** O mais que os dois se aproximam num passo: ninguém salta para a boca de ninguém. */
  snap: 2.4,
  /** Quanto a pega cede por segundo entre dois iguais, com o outro se debatendo de verdade. */
  slip: 0.8,
  /** E quanto se refaz, por segundo, quando ele sossega. */
  mend: 0.25,
} as const;

/** Quanto cada um aguenta pendurado nele, em fração do próprio peso, conforme se segura. */
const HANG: Record<Mode, number> = { ground: 1.1, climb: 1, cling: 1.2, air: 0.8, swim: 1, fly: 0.45, burrow: 1.5 };
/** Para que lados cada jeito de se segurar deixa o corpo ser levado: no chão, só para os lados; agarrado à parede, para nenhum. */
const FREE: Record<Mode, readonly [number, number]> = { ground: [1, 0], air: [1, 1], swim: [1, 1], fly: [1, 1], climb: [0, 0], cling: [0, 0], burrow: [0, 0] };

/** O que o puxão precisa saber de um corpo. */
export interface Tied {
  readonly mass: number;
  readonly mode: Mode;
  readonly vx: number;
  readonly vy: number;
  /** Levado pelo outro: anda isto e ganha este embalo. A rocha o segura. */
  tug(dx: number, dy: number, dvx: number, dvy: number): void;
  /** Perde o chão, ou a parede em que se agarrava. */
  hoist(): void;
}
interface Spot { x: number; y: number }

/** Quanto pesa, para quem anda, alguém preso a ele: morto, o peso inteiro; vivo, conforme se deixa levar ou resiste. */
export const loadOf = (grip: { mass: number; dead: boolean; wriggle: number } | null, captor: { mass: number } | null) =>
  grip ? grip.mass * (grip.dead ? 1 : 0.25 + grip.wriggle * 1.1) : captor ? captor.mass * 0.5 : 0;

const { abs, hypot, max, min, sign } = Math;

/** A velocidade que sobra a quem carrega este peso. */
export const burden = (mass: number, load: number) => 1 / (1 + (0.9 * load) / mass);
/** Aguenta o outro no ar, do jeito que está? */
export const bears = (mode: Mode, mass: number, load: number, force = 1) => load <= mass * HANG[mode] * force;

/** Quanto a pega cede por segundo: o peso e a força dos dois, os dentes de quem segura e o quanto o outro se debate. */
export function loosen(by: Being, who: Being, jaw: number, fight: number): number {
  return GRIP.slip * fight * ((massOf(who) * strength(who)) / (massOf(by) * strength(by) * jaw)) ** 0.6;
}

/**
 * Um puxão entre a mão de `a` e o ponto em que ela pegou em `b`. Dentro da folga nada acontece; esticada, os dois são
 * levados um para o outro, cada um na medida em que é leve, e o embalo que os afastava se reparte do mesmo jeito.
 * Devolve quanto passou da folga.
 */
export function tether(a: Tied, b: Tied, hand: Spot, at: Spot, slack: number): number {
  const [[ax, ay], [bx, by]] = [FREE[a.mode], FREE[b.mode]];
  const [dx, dy] = [at.x - hand.x, at.y - hand.y];
  // Os dois no chão: a altura não conta.
  const flat = !ay && !by;
  const d = flat ? abs(dx) : hypot(dx, dy);
  const over = d - slack;
  if (over <= 0) return 0;
  const [nx, ny] = flat ? [sign(dx), 0] : [dx / d, dy / d];
  const [ia, ib] = [1 / a.mass, 1 / b.mass];
  const w = ia * (ax * nx * nx + ay * ny * ny) + ib * (bx * nx * nx + by * ny * ny);
  if (w < 1e-6) return over;
  const apart = (b.vx * bx - a.vx * ax) * nx + (b.vy * by - a.vy * ay) * ny;
  const [p, j] = [min(over, GRIP.snap) / w, max(0, apart) / w];
  a.tug(nx * p * ia * ax, ny * p * ia * ay, nx * j * ia * ax, ny * j * ia * ay);
  b.tug(-nx * p * ib * bx, -ny * p * ib * by, -nx * j * ib * bx, -ny * j * ib * by);
  return over;
}

/** Onde a mão pega num corpo: o ponto mais perto dela, um pouco para dentro da beira. */
export function hold(o: { x: number; y: number; half: number; tall: number }, hand: Spot): Spot {
  const [w, h] = [o.half * 0.65, o.tall * 0.24];
  return { x: max(o.x - w, min(o.x + w, hand.x)), y: max(o.y - h, min(o.y + h, hand.y)) };
}
