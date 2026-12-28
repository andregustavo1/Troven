import { hash } from './flame';
import type { Plot } from './penguin';

const COLORS: Record<string, string> = {
  D: '#4b4f62', G: '#767b90', L: '#a3a8ba', W: '#dcdfe8', N: '#15151d', M: '#3a1524', R: '#d8505e', T: '#ffffff',
};
const OUTLINE = '#1f202b';

/** Lobo olhando para a direita, em partes: cada pose as desloca. */
const BODY = [
  '......DDDDDDD.......',
  '...DDDDDDDDDDDDDD...',
  '..DDDDDGGGGGDDDDDD..',
  '..DDGGGGGGGGGGDDGGG.',
  '..GGGGGGGGGGGGGGGGG.',
  '..GGGGGGGGGGGGGGLLL.',
  '..GGGGLLLLLLLGGGLLL.',
  '..GGGLWWWWWWWLGGLL..',
  '..GGG........GGGG...',
];
const EARS = ['.D..D......', '.DG.DG.....', 'DDGGGG.....', 'DGGGGGG....'];
const HEAD = [...EARS, 'DGGGGEEGG..', 'DGGGGEELLLN', 'DGGLLLLLLLL', '.GLLWMMMMM.', '.GLWWWWWW..', '..LWWW.....'];
const JAWS = [...EARS, 'DGGGGEEGLLN', 'DGGGGEELLLL', 'DGGLLLTMTMT', '.GLLMMMMM..', '.GLWMRRMMT.', '..LWWRRRW..', '....WWWW...'];

export interface WolfLook {
  eye: string;
  /** Fase das patas, em radianos; nulo parado. */
  stride: number | null;
  /** 0 a 1: encolhido, pronto para o bote. */
  crouch: number;
  /** No ar do bote, esticado e de boca aberta. */
  leap: boolean;
  dazed: boolean;
  /** Caído: 0 a 1 enquanto se desfaz; nulo de pé. */
  gone: number | null;
  /** Relógio da respiração e da cauda. */
  time: number;
}

/** Desenha o lobo em `x`; `tint` muda a cor de cada ponto. */
export function drawWolf(plot: Plot, x: number, groundY: number, facing: 1 | -1, look: WolfLook, tint: ((color: string) => string) | null) {
  const { eye, stride, crouch, leap, dazed, gone, time } = look;
  const cells = new Map<number, string>();
  const key = (u: number, v: number) => (u + 64) * 128 + v + 8;
  const put = (u: number, v: number, color: string) => cells.set(key(Math.round(u), Math.max(0, Math.round(v))), color);
  const fallen = gone !== null;
  const moving = stride !== null;
  const breath = moving || leap || fallen ? 0 : Math.sin(time * 5) > 0.3 ? 1 : 0;
  const bob = moving ? Math.round(Math.abs(Math.sin(stride))) : 0;
  const low = fallen ? -6 : leap ? 1 : bob - Math.round(crouch * 3);

  // Patas: as de trás do desenho mais escuras, em passo trocado com as da frente.
  const leg = (hip: number, phase: number, far: boolean, front: boolean) => {
    let foot = hip;
    let lift = 0;
    if (fallen) foot += front ? 6 : -4;
    else if (leap) {
      foot += front ? 7 : -7;
      lift = 3;
    } else if (moving) {
      foot += Math.sin(stride + phase) * 4;
      lift = Math.max(0, Math.cos(stride + phase)) * 2.5;
    } else foot += crouch * (front ? 2 : -2);
    const top = 7 + low;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      // O joelho dobra para trás.
      const u = hip + (foot - hip) * t - Math.sin(t * Math.PI) * (front ? 0.4 : 1.3);
      const v = top + (lift - top) * t;
      for (const side of [0, 1]) put(u + side, v, t > 0.85 && !far ? COLORS.L! : far ? COLORS.D! : COLORS.G!);
    }
  };
  leg(-5, Math.PI, true, false);
  leg(7, 0, true, true);

  // Cauda peluda.
  const raised = fallen ? -5 : leap ? 1 : crouch > 0 ? 4 : -2 + Math.sin(moving ? stride : time * 3) * 1.5;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const v = 12 + low + raised * t * t;
    const thick = Math.sin(0.5 + t * 2.4) * 1.7;
    for (let o = -thick; o <= thick; o += 0.6) put(-8 - i, v + o, t > 0.75 ? COLORS.L! : o > 0.3 ? COLORS.D! : COLORS.G!);
  }

  const stamp = (rows: string[], u: number, v: number) => rows.forEach((row, r) => [...row].forEach((c, i) => {
    if (c !== '.') put(u + i, v - r, c === 'E' ? (dazed || fallen ? COLORS.D! : eye) : COLORS[c]!);
  }));
  stamp(BODY, -10, 14 + low);
  leg(-7, 0, false, false);
  leg(5, Math.PI, false, true);
  stamp(leap ? JAWS : HEAD, 6 + (leap ? 3 : 0) + Math.round(crouch), 19 + low - Math.round(crouch * 3) - (leap ? 2 : 0) - (fallen ? 3 : 0) + breath - (dazed ? 1 : 0));

  const paint = (k: number, color: string) => {
    const u = Math.floor(k / 128) - 64;
    const v = (k % 128) - 8;
    if (v < 0 || (gone && hash(u, v) < gone)) return;
    plot(Math.round(x) + (facing > 0 ? u : -u - 1), groundY - 1 - v, tint ? tint(color) : color);
  };
  for (const k of cells.keys()) for (const beside of [k + 1, k - 1, k + 128, k - 128]) if (!cells.has(beside)) paint(beside, OUTLINE);
  for (const [k, color] of cells) paint(k, color);
}
