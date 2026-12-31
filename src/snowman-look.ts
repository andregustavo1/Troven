import type { Shape } from './debris';
import { BROKEN, HURT, WHOLE, type Harm } from './living';
import type { Plot, Point } from './penguin';

export type SnowPart = 'head' | 'arm' | 'guard' | 'leg' | 'trunk';
/** O que o desenho precisa saber do boneco; quem manda é o corpo dele (`life/snowrig.ts`). */
export interface SnowShape {
  readonly x: number;
  readonly facing: 1 | -1;
  /** Quanto a cabeça e os galhos desceram, com a base quebrada. */
  readonly drop: number;
  /** Quanto está desmanchado: 0 inteiro, 1 num montinho. */
  readonly melt: number;
  readonly alive: boolean;
  /** Vida que resta, de 0 a 1. */
  readonly life: number;
  readonly tired: boolean;
  readonly hatless: boolean;
  /** Os olhos estão arregalados. */
  readonly alarmed: boolean;
  /** Partes quebradas. */
  readonly broken: number;
  readonly stun: number;
  /** Quanto o galho de trás está na frente do rosto, de 0 a 1. */
  readonly guard: number;
  readonly tilt: number;
  /** Fase do andar, em pulinhos; zero parado. */
  readonly stride: number;
  readonly wince: number;
  readonly flinch: number;
  /** Onde doeu por último. */
  readonly sore: SnowPart;
  readonly harm: Readonly<Record<'head' | 'arm' | 'guard' | 'leg', Harm>>;
  readonly gaze: { readonly turn: number; readonly nod: number; readonly eyes: Point; readonly shifted: boolean };
  readonly arm: { readonly angle: number; readonly length: number; readonly lean: number };
  /** No meio da batida, e a erguer o galho ou batendo. */
  readonly swinging: boolean;
  readonly attacking: boolean;
}

export const HEIGHT = 24;
/** De onde sai o galho que bate, e as poses dele: descanso, erguido para trás, fim da batida e caído. */
export const ARM = { x: 6, y: -12, rest: -0.35, raised: -1.8, low: 0.55, limp: 0.9, length: [9, 7, 4], extra: [8, 7, 6] } as const;

const PALETTE: Record<string, string> = {
  W: '#f6f4ef', G: '#c9cddb', D: '#99a1bf', E: '#1b1a2c', K: '#2a2338', R: '#4c6fa8', O: '#f39a2d',
};
const WOOD = '#5b3a2e';
const SPLINTER = '#c9955f';
/** A parte que doeu continua corada um pouco depois do clarão. */
const SORE: Record<string, string> = { W: '#f0b4b6', G: '#cf8f9c' };

/** Olhando para a direita, em quatro blocos; o rosto e os botões são postos por cima, porque se viram. */
const HAT = ['......KKKKK.....', '......KKKKK.....', '......RRRRR.....', '....KKKKKKKKK...'];
const HEAD = ['.....WWWWWWW....', '....WWWWWWWWW...', '....WWWWWWWWW...', '....WWWWWWWWW...', '....WWWWWWWWW...', '....GWWWWWWWW...', '.....GWWWWWW....'];
const TRUNK = ['....GWWWWWWWW...', '...GWWWWWWWWWW..', '..GWWWWWWWWWWWW.', '..GWWWWWWWWWWWW.', '..GWWWWWWWWWWWW.', '..GGWWWWWWWWWWW.', '...GGWWWWWWWWW..', '...GGGWWWWWWWW..'];
/** A base inteira, com um pedaço arrancado na frente, e desabada, quando ele passa a se arrastar. */
const BASE = [
  ['.GGWWWWWWWWWWWW.', 'GGWWWWWWWWWWWWWW', 'GGGWWWWWWWWWWWWW', 'GGGGWWWWWWWWWWWG', '.GGGGGGGGGGGGGG.'],
  ['.GGWWWWWWWWWWD..', 'GGWWWWWWWWWDD...', 'GGGWWWWDWWDD....', 'GGGGWWWWDWD...W.', '.GGGGGGGGGD..WGG'],
  ['.GDGGGGDGGGGDGW.'],
];
/** Rachaduras da cabeça, em [linha, coluna]: com a primeira ferida e depois. */
const CRACKS: readonly (readonly [number, number])[][] = [[], [[0, 7], [1, 6], [2, 7]], [[0, 7], [1, 6], [2, 7], [3, 6], [4, 6], [5, 7], [2, 8], [5, 5]]];

/** O que se solta dele. */
export const PIECES: Record<'hat' | 'branch' | 'twig' | 'eye' | 'lump', Shape> = {
  hat: { rows: HAT.map((r) => r.slice(4, 13)), colors: PALETTE, sides: 4 },
  branch: { rows: ['.........S', 'BBBBBBBBB.'], colors: { B: WOOD, S: SPLINTER }, sides: 2 },
  twig: { rows: ['BBBS'], colors: { B: WOOD, S: SPLINTER }, sides: 2 },
  eye: { rows: ['EE'], colors: PALETTE, sides: 2 },
  lump: { rows: ['.WW.', 'GWWW', 'GGWG'], colors: PALETTE, sides: 4 },
};

type Block = 'hat' | 'head' | 'trunk' | 'base';
const FIRST = { head: 4, trunk: 11, base: 19 };

/** O corpo do boneco: três bolas de neve soltas uma da outra, com chapéu. Tudo aqui é desenho. */
export class SnowmanLook {
  /** Cabeça e chapéu vêm atrasados e passam do ponto: deslocamento e velocidade. */
  private head = { x: 0, v: 0 };
  private hat = { x: 0, v: 0, up: 0, rise: 0 };
  /** Virada do tronco, de -1 a 1. */
  private turn = -1;
  private blink = 0;
  private nextBlink = 2;
  private breath = 0;
  /** Lascas tiradas pela lança, em cada linha do corpo: quantos pixels faltam na frente e atrás. */
  private chips = new Map<number, [front: number, back: number]>();
  private lean = 0;

  constructor(private readonly me: SnowShape) {}

  reset() {
    this.head = { x: 0, v: 0 };
    this.hat = { x: 0, v: 0, up: 0, rise: 0 };
    this.turn = this.me?.facing ?? -1;
    this.chips.clear();
    this.lean = 0;
  }

  /** Levou um golpe: a neve lasca onde a lança pegou, e a cabeça e o chapéu saltam. */
  struck(y: number, front: boolean, part: SnowPart, weight: number) {
    const { me } = this;
    if (part === 'head') {
      this.head.v -= (front ? me.facing : -me.facing) * (70 + weight * 170);
      this.hat.rise = 55 + weight * 60;
    }
    if (part === 'arm' || part === 'guard') return;
    const row = Math.round(HEIGHT + y - me.drop + (Math.random() * 2 - 1.2));
    const size = weight > 0.3 ? 1 : 0;
    for (let r = row - size; r <= row + size; r++) {
      if (r < FIRST.head || r >= HEIGHT - 1) continue;
      const chip = this.chips.get(r) ?? [0, 0];
      const side = front ? 0 : 1;
      // No rosto, menos: os olhos e o nariz precisam de onde ficar.
      chip[side] = Math.min(r < FIRST.trunk ? 1 : 3, chip[side]! + (r === row && weight > 0.15 ? 2 : 1));
      this.chips.set(r, chip);
    }
  }

  update(dt: number) {
    const { me } = this;
    const { gaze } = me;
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    this.turn += (me.facing - this.turn) * ease(16);
    const hop = this.hop;
    // Mancando, cai para o lado ferido no passo ruim; arrastando-se, vai e volta com o puxão.
    const harm = me.harm.leg;
    const side = Math.floor(me.stride) % 2;
    const sway = harm === HURT ? (side ? 3.2 * me.facing : -0.6 * me.facing) : harm === BROKEN ? 3 * me.facing : side ? 1.3 : -1.3;
    const rest = harm === HURT ? 1.2 * me.facing : 0;
    this.lean = me.tilt + rest + hop * sway + me.arm.lean * me.facing + (me.guard - me.flinch * 6) * -me.facing;
    const top = (this.lean * 17) / HEIGHT;
    const spring = (s: { x: number; v: number }, to: number, stiff: number, damp: number, loose: number) => {
      s.v += ((to - s.x) * stiff - s.v * damp) * dt;
      s.x = Math.max(to - loose, Math.min(to + loose, s.x + s.v * dt));
    };
    spring(this.head, top + gaze.turn * Math.abs(gaze.nod) * 1.6, 520, 17, 3);
    spring(this.hat, this.head.x + this.lean * 0.15, 420, 13, 2);
    this.hat.rise -= 520 * dt;
    this.hat.up = Math.max(0, this.hat.up + this.hat.rise * dt);
    if (!this.hat.up) this.hat.rise = Math.max(0, this.hat.rise);
    // Respira; cansado, ofega.
    this.breath = (this.breath + dt / (me.tired ? 0.62 : 2.1)) % 1;
    this.nextBlink -= dt;
    this.blink -= dt;
    if (this.nextBlink <= 0 || (gaze.shifted && this.nextBlink < 2)) {
      this.nextBlink = 2 + Math.random() * 3.5;
      this.blink = 0.1;
    }
  }

  /** Altura do pulinho, de 0 a 1. */
  private get hop() {
    const { me } = this;
    return me.alive ? Math.sin((me.stride % 1) * Math.PI) : 0;
  }

  draw(plot: Plot, groundY: number) {
    const { me, chips } = this;
    const { facing: f, melt } = me;
    const leg = me.harm.leg;
    // Um pulinho por passo; no lado ferido ele mal sai do chão, e arrastando-se, nem isso.
    const lift = leg === BROKEN ? 0 : leg === HURT && Math.floor(me.stride) % 2 ? 0.6 : 2;
    const ground = groundY - Math.round(this.hop * lift);
    const ox = Math.round(me.x);
    const put = (x: number, y: number, color: string) => plot(ox + x, Math.min(groundY - 1, ground + y), color);

    const rows: { block: Block; row: number; text: string }[] = [];
    BASE[leg]!.forEach((text, i) => rows.push({ block: 'base', row: leg === BROKEN ? HEIGHT - 1 : FIRST.base + i, text }));
    rows.reverse();
    // Inspirando, o tronco cresce uma linha.
    const inhale = this.breath < 0.45 && me.stun <= 0;
    for (let i = TRUNK.length - 1; i >= 0; i--) {
      rows.push({ block: 'trunk', row: FIRST.trunk + i, text: TRUNK[i]! });
      if (i === 3 && inhale && !melt && !me.attacking) rows.push({ block: 'trunk', row: FIRST.trunk + i, text: TRUNK[i]! });
    }
    for (let i = HEAD.length - 1; i >= 0; i--) rows.push({ block: 'head', row: FIRST.head + i, text: HEAD[i]! });

    const shear = (up: number) => (this.lean * up) / HEIGHT;
    const solid = 1 - melt;
    // Exausto, a cabeça pende um pouco sobre o corpo.
    const droop = me.tired && !inhale && !melt ? 1 : 0;
    const tall = Math.round(rows.length * (1 - melt * 0.78));
    const headX = Math.round(this.head.x * solid);
    /** Linha da tela em que ficou cada linha do desenho. */
    const at = new Map<number, number>();
    for (let up = 0; up < tall; up++) {
      const { block, row, text } = rows[Math.floor(((up + 0.5) / tall) * rows.length)]!;
      const dx = block === 'head' ? headX : Math.round(shear(up) * (block === 'base' ? 0.6 : 1));
      const y = -1 - up + (block === 'head' ? droop : 0);
      at.set(row, y);
      const [front, back] = melt ? [0, 0] : chips.get(row) ?? [0, 0];
      const [lo, hi] = [text.search(/[^.]/), text.length - 1 - [...text].reverse().join('').search(/[^.]/)];
      for (let c = lo; c <= hi; c++) {
        let cell = text[c]!;
        if (cell === '.') continue;
        if (melt > 0.3) cell = up ? 'W' : 'G';
        // A lasca, e a neve funda que aparece na beira dela.
        const [toFront, toBack] = [hi - c, c - lo];
        if (toFront < front || toBack < back) continue;
        if ((front && toFront === front) || (back && toBack === back)) cell = 'D';
        const sore = me.wince > 0 && ((me.sore === 'head' && block === 'head') || (me.sore === 'leg' && block === 'base') || (me.sore === 'trunk' && block === 'trunk'));
        put((f > 0 ? c - 8 : 7 - c) + dx, y, (sore && SORE[cell]) || PALETTE[cell]!);
      }
    }
    if (!me.hatless) this.drawHat(put, tall - droop, melt);
    if (melt) return;
    this.drawButtons(put, at, shear);
    this.drawFace(put, at, headX);
    this.drawArms(put, shear);
  }

  private drawHat(put: Plot, tall: number, melt: number) {
    const { me, hat } = this;
    const dx = Math.round(hat.x * (1 - melt));
    HAT.forEach((text, i) => [...text].forEach((cell, c) => {
      if (cell !== '.') put((me.facing > 0 ? c - 8 : 7 - c) + dx, -tall - (HAT.length - i) - Math.round(hat.up), PALETTE[cell]!);
    }));
  }

  private drawButtons(put: Plot, at: Map<number, number>, shear: (up: number) => number) {
    // Caindo aos pedaços, perde os botões de cima para baixo.
    const { life } = this.me;
    [13, 15, 17].forEach((row, i) => {
      const y = at.get(row);
      if (y === undefined || life < 0.5 - i * 0.2) return;
      put(Math.round(this.turn * 3.5 - 0.5 + shear(-1 - y)), y, PALETTE.E!);
    });
  }

  /** O rosto se vira e se inclina com o olhar: os olhos vão na frente, e o nariz aponta para onde ele olha. */
  private drawFace(put: Plot, at: Map<number, number>, headX: number) {
    const { me } = this;
    const { turn, nod, eyes } = me.gaze;
    const harm = me.harm.head;
    const tilt = Math.max(-1, Math.min(1, Math.round(nod * 2.4)));
    const line = (row: number) => at.get(row + tilt)!;
    const dot = (x: number, row: number, color: string) => {
      const y = line(Math.max(FIRST.head, Math.min(FIRST.trunk - 2, row + tilt)) - tilt);
      if (y !== undefined) put(x + headX, y, color);
    };
    for (const [row, col] of CRACKS[harm]!) put((me.facing > 0 ? col - 8 : 7 - col) + headX, at.get(FIRST.head + row)!, PALETTE.D!);

    const middle = Math.max(-3.5, Math.min(2.5, turn * 3 - 0.5 + eyes.x));
    const [near, far] = [Math.round(middle - 1.5), Math.round(middle + 1.5)];
    // Com a cabeça quebrada, falta o olho da frente.
    const lost = harm === BROKEN ? (turn > 0 ? far : near) : null;
    const [E, up] = [PALETTE.E!, Math.round(eyes.y * 0.8)];
    /** Primeira coluna da cabeça, que tem 9. */
    const edge = me.facing > 0 ? -4 : -5;
    for (const [x, inner] of [[near, 1], [far, -1]] as const) {
      if (x === lost) {
        dot(x, 7, PALETTE.D!);
        continue;
      }
      if (me.stun > 0) {
        // Zonzo: os olhos rodam.
        const spin = Math.floor(me.stun * 9) % 2;
        dot(x, 6, spin ? E : PALETTE.W!);
        dot(x + inner * (spin ? 1 : 0), 7, E);
        dot(x + inner, 6, spin ? PALETTE.W! : E);
      } else if (me.wince > 0) {
        // Apertados de dor: > <
        dot(x, 6, E);
        dot(x + inner, 7, E);
      } else if (this.blink > 0) dot(x, 7, E);
      else {
        dot(x, 6 + up, E);
        dot(x, 7 + up, E);
        if (me.alarmed) dot(x, 5 + up, E);
        // Com raiva de quem lhe quebrou alguma parte: os olhos se inclinam para o meio.
        else if (me.broken && x - inner >= edge && x - inner <= edge + 8) dot(x - inner, 5 + up, E);
        else if (me.tired) dot(x, 6 + up, PALETTE.G!);
      }
    }
    const long = Math.abs(turn) * 3;
    const from = turn * 3.5 - 0.5;
    const end = from + Math.sign(turn) * long;
    for (let x = Math.round(Math.min(from, end)); x <= Math.round(Math.max(from, end)) + (long < 1 ? 1 : 0); x++) {
      // A ponta sobe ou desce mais que a base.
      const tip = Math.abs(x - from) > 1.6 ? Math.round(Math.max(-1, Math.min(1, nod * 2.2))) : 0;
      dot(x, 8 + tip, PALETTE.O!);
    }
  }

  private drawArms(put: Plot, shear: (up: number) => number) {
    const { me } = this;
    const { facing: f, drop, harm } = me;
    const y0 = ARM.y + drop;
    const lean = Math.round(shear(-y0));
    const branch = (from: number, angle: number, length: number, snapped: boolean, sore: boolean) => {
      const color = sore && me.wince > 0 ? '#b0474a' : WOOD;
      for (let i = 0; i <= length; i++) {
        put(Math.round(f * (from + Math.cos(angle) * i)) + lean, Math.round(y0 + Math.sin(angle) * i), snapped && i > length - 1 ? SPLINTER : color);
      }
      // Um raminho perto da ponta, enquanto ela existe.
      if (!snapped) {
        const [a, i] = [angle - 0.9, length - 3];
        for (const k of [1, 2]) put(Math.round(f * (from + Math.cos(angle) * i + Math.cos(a) * k)) + lean, Math.min(-1, Math.round(y0 + Math.sin(angle) * i + Math.sin(a) * k)), color);
      }
    };
    // O galho de trás: em descanso, aberto; protegendo, dá a volta por cima até a frente do rosto.
    const g = me.guard * me.guard * (3 - 2 * me.guard);
    const back = me.stun > 0 ? Math.PI - ARM.limp : -(Math.PI + ARM.rest);
    const size = [9, 7, 3][harm.guard]!;
    branch(-4 + 10 * g, back + (-1.4 - back) * g, size + g, harm.guard !== WHOLE, me.sore === 'guard');

    const { angle, length } = me.arm;
    if (me.swinging && me.stun <= 0) {
      // Rastro do galho: o arco que ele acabou de varrer, mais claro perto dele.
      for (let a = angle; a > Math.max(ARM.raised, angle - 1.8); a -= 0.04) {
        for (let r = length - 4; r <= length; r++) {
          if (angle - a > 0.9 && r % 2) continue;
          put(Math.round(f * (ARM.x + Math.cos(a) * r)) + lean, Math.min(-1, Math.round(y0 + Math.sin(a) * r)), '#ffffff');
        }
      }
    }
    branch(ARM.x, angle, length, harm.arm !== WHOLE, me.sore === 'arm');
  }
}
