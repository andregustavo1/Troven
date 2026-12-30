import { Layer } from './layer';
import { FIRE } from './phoenix-art';
import { TUNING, airTime, type Player, type PlayerEvent } from './player';

export type Plot = (x: number, y: number, color: string) => void;

type Palette = Record<'K' | 'N' | 'W' | 'G' | 'E' | 'O' | 'D' | 'R' | 'S', string>;

const PALETTE: Palette = {
  K: '#16151f', // penas
  N: '#3b3d5e', // brilho das penas
  W: '#f6f4ef', // barriga
  G: '#c9cddb', // sombra da barriga
  E: '#ffffff', // olho
  O: '#f39a2d', // bico e pés
  D: '#c4661f',
  R: '#d8343c', // cachecol
  S: '#9c2036',
};

/** O clone: igual ao jogador, só o cachecol é azul. */
export const CLONE_PALETTE: Palette = { ...PALETTE, R: '#3f74dc', S: '#1d3f94' };

/** O irmão que o clone chama: penas azuis, com o cachecol dele. */
export const CLONE_TWIN_PALETTE: Palette = { ...PALETTE, K: '#2a6fb0', N: '#74bdf0', G: '#bcd3ec', R: CLONE_PALETTE.R, S: CLONE_PALETTE.S };

/** O irmão do jogador: igual a ele, de cachecol azul. */
export const TWIN_PALETTE: Palette = { ...PALETTE, R: '#3f9be8', S: '#2361a8' };

/** O espectro: todo roxo, de cachecol magenta. */
export const SPECTRUM_PALETTE: Palette = {
  K: '#4a1f9c', N: '#8a4fe0', W: '#d9b8ff', G: '#b58cf0', E: '#fbefff', O: '#e58bff', D: '#a95bd6', R: '#f04de0', S: '#a02ab8',
};

/** Pinguim de perfil, olhando para a direita. Pés, cauda, nadadeira e ponta do cachecol são à parte. Só a nadadeira de perto existe. */
const BODY = [
  '......KKKKK.........',
  '....KKKKKKKK........',
  '...KKNNKKKKKK.......',
  '...KNNKKKKKKKK......',
  '...KKKKKKEEKKKKK....',
  '...KKKKKKKEKKKKKKK..',
  '...KKKKKKKKKKOOOO...',
  '...KKKKKKKKKKK......',
  '...RRRRRRRRRR.......',
  '..SSRRRRRRSSS.......',
  '...KKKKKWWWWWK......',
  '...KKKKWWWWWWK......',
  '..KKKKWWWWWWWWK.....',
  '..KKKKWWWWWWWWK.....',
  '..KKKKWWWWWWWWK.....',
  '..KKKKWWWWWWWWWK....',
  '..KKKWWWWWWWWWWK....',
  '..KKKWWWWWWWWWWK....',
  '..KKKWWWWWWWWWWK....',
  '..KKKGWWWWWWWWGK....',
  '..KKKGWWWWWWWWGK....',
  '...KKKGWWWWWWGGK....',
  '...KKKGGWWWWGGK.....',
  '...KKKKGGGGGGGK.....',
  '...KKKKKKKKKKK......',
];
/** Abaixado: a cabeça afunda no corpo, que se espalha. */
const DUCK = [
  '......KKKKK............',
  '....KKNNKKKK...........',
  '....KNNKKKKKK..........',
  '....KKKKKKEEKKKKK......',
  '....KKKKKKKEKKKKKKK....',
  '....KKKKKKKKKKOOOO.....',
  '....RRRRRRRRRRR........',
  '..KSSRRRRRRRSSSK.......',
  '.KKKKKKWWWWWWWWWK......',
  'KKKKKKWWWWWWWWWWWK.....',
  'KKKKKKGWWWWWWWWWGK.....',
  '.KKKKKGGWWWWWWGGGK.....',
  '..KKKKKKGGGGGGGKK......',
];
/** Deslizando sentado, jogado para trás e com os pés na frente. */
const SLIDE = [
  '.....KKKKK...............',
  '...KKNNKKKK..............',
  '...KNNKKKKKK.............',
  '...KKKKKKEEKKKKK.........',
  '...KKKKKKKEKKKKKKK.......',
  '...KKKKKKKKKKOOOO........',
  '..SRRRRRRRRRR......OO....',
  '..SSSRRRRRSSWKK...OOOD...',
  '.KKKKKKWWWWWWWKK.DOOD....',
  'KKKKKKWWWWWWWWWWKKDD.....',
  'KKKKKKWWWWWWWWWWWKKOOOO..',
  '.KKKKKGGWWWWWWWGGKDOOOO..',
  '..KKKKKKGGGGGGGGKKDDDD...',
];
const BODY_W = 20;
const BODY_H = BODY.length;
/** Coluna do desenho que fica bem acima do ponto entre os pés. */
const CENTER = 9;
const FEET_H = 2;
/** Cabeça e cachecol, que se movem inteiros: inclinados linha a linha, o olho se partiria. */
const HEAD_ROWS = 10;
const TORSO_ROWS = BODY_H - HEAD_ROWS;
/** Parado, ele alterna, em segundos: a lança ao lado do corpo, em pé no chão de `plant` a `lift`, e um ajeito nela em `fidget`. */
const REST = { cycle: 10.5, plant: 2.5, lift: 8, fidget: 9.2 };
/** A lança em pé: o punho, e o meio dela adiante dele, para o cabo encostar no chão. */
const PLANTED: Carry = { x: 10, y: -12, angle: -Math.PI / 2, ahead: 5 };
/** A nadadeira não passa disto, nem quando a lança ainda está chegando à mão. */
const ARM = 13;

export interface Point { x: number; y: number }
/** O golpe em curso, para o corpo ir junto. `angle` é o da tela; `power` vai de 0 a 1. */
export interface Act { kind: 'stab' | 'aim' | 'guard' | 'block' | 'counter'; angle: number; power: number }
/**
 * Como a lança é carregada: o punho em coordenadas do pinguim (x para a frente, y para baixo, 0 no chão), o ângulo
 * (0 é a frente, negativo é para cima) e quanto o meio dela fica adiante do punho.
 */
export interface Carry extends Point { angle: number; ahead: number }
/** A lança na mão. `hand` é relativo ao ponto entre os pés; `behind` a põe entre o corpo e a cabeça, sem cobrir o rosto. */
export interface Held { hand: Point; behind: boolean; draw: () => void }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Aproximação suave que não depende da taxa de quadros. */
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Acrobacias do pulo alto. Voltas positivas giram para a frente, negativas para trás. */
const FLIPS = {
  /** Parado: mortal para trás, com o corpo arqueado. */
  back: { turns: -1, crouch: 0, lean: -4, flipper: 2.5 },
  /** Correndo: mortal duplo, encolhido como uma bola. */
  tuck: { turns: 2, crouch: 1, lean: 2, flipper: 0.5 },
  /** Impulso na parede: uma volta para a frente, meio encolhido. */
  kick: { turns: 1, crouch: 0.7, lean: 2.5, flipper: 1.8 },
};

/** O giro é mostrado em poses, como numa animação quadro a quadro. */
const SPIN_POSES = 24;
const GHOST_COLORS = ['#c6cad3', '#bcc0ca', '#b4b8c3'];
const GHOST_EVERY = 0.045;

interface Flip { move: (typeof FLIPS)[keyof typeof FLIPS]; time: number; direction: 1 | -1 }

interface Knot { x: number; y: number; px: number; py: number }

/** Pose e animação do pinguim. Tudo é desenhado em pixels inteiros, sem suavização. */
export class Penguin {
  private time = 0;
  private stride = 0;
  /** Um pé tocou o chão neste passo da simulação. */
  stepped = false;
  private lean = 0;
  /** A cabeça segue o corpo com um instante de atraso. */
  private nod = 0;
  /** Nadadeira: 0 aponta para baixo, positivo para trás, π para cima. Com a lança na mão, é ela que manda no braço. */
  private near = 0.3;
  /** Onde ficou o olho no último desenho, em coordenadas dele. */
  private eye: Point = { x: 3, y: -21 };
  private squash = 0;
  private squashSpeed = 0;
  private turn = 0;
  /** 0 de pé, 1 totalmente encolhido. */
  private crouch = 0;
  /** 0 de pé, 1 abaixado. */
  private duck = 0;
  /** 0 de pé, 1 caído de costas. */
  private fallen = 0;
  /** Quanto os pés estão abertos: um avança e o outro firma atrás. */
  private wide = 0;
  /** Fica sempre com a lança apoiada no chão, como na tela de início. */
  waiting = false;
  /** Segundos parado; de tempos em tempos ele apoia a lança no chão ou a ajeita. */
  private still = 0;
  private flip: Flip | null = null;
  /** Tempo restante da pose de pouso do mortal. */
  private flourish = 0;
  act: Act | null = null;
  /** Acabou de soltar a lança: o braço segue o arremesso. */
  private thrown = { left: 0, angle: 0 };
  private layer = new Layer();
  /** Silhuetas recentes do giro, da mais nova para a mais velha. */
  private ghosts: { at: number; cells: number[] }[] = [];
  private blinkAt = 2;
  private scarf: Knot[] = [];

  constructor(private palette: Palette = PALETTE) {}

  /** A tela mudou de tamanho e o pinguim com ela: o cachecol vai junto, sem esvoaçar. */
  shift(dx: number) {
    for (const k of this.scarf) {
      k.x += dx;
      k.px += dx;
    }
    this.ghosts = [];
  }

  /** Soltou a lança na direção `angle`. */
  release(angle: number) {
    this.thrown = { left: 0.26, angle };
  }

  react(event: PlayerEvent, player: Player) {
    if (event === 'jump') this.squashSpeed = 5;
    // O impulso alonga o corpo na horizontal.
    if (event === 'dashJump') this.squashSpeed = -6;
    if (event === 'highJump') {
      this.squashSpeed = 9;
      const running = Math.abs(player.vx) > TUNING.runSpeed * 0.3;
      this.flip = { move: running ? FLIPS.tuck : FLIPS.back, time: 0, direction: player.facing };
    }
    if (event === 'wallJump') {
      this.squashSpeed = 9;
      this.flip = { move: FLIPS.kick, time: 0, direction: player.facing };
    }
    if (event === 'land' && this.flip) {
      this.flip = null;
      this.flourish = 0.22;
    }
    if (event === 'land') this.squashSpeed = -(2 + player.impact / 60);
    if (event === 'turn') this.turn = 1;
  }

  update(dt: number, player: Player) {
    this.time += dt;
    const speed = Math.abs(player.vx) / TUNING.runSpeed;
    const forward = player.vx * player.facing;

    const foot = Math.floor(this.stride / Math.PI);
    if (player.grounded) this.stride += (Math.abs(player.vx) * dt) / 9;
    this.stepped = speed >= 0.2 && Math.floor(this.stride / Math.PI) !== foot;
    if (speed < 0.03) this.stride = Math.round(this.stride / Math.PI) * Math.PI;

    // Mola amortecida: estica no pulo, achata no pouso e volta sozinha.
    this.squashSpeed += (-this.squash * 420 - this.squashSpeed * 26) * dt;
    this.fallen = player.dead ? Math.min(1, this.fallen + dt / 0.28) : 0;
    this.squash = Math.max(-0.32, Math.min(0.28, this.squash + this.squashSpeed * dt));
    this.turn = Math.max(0, this.turn - dt / 0.12);
    this.thrown.left = Math.max(0, this.thrown.left - dt);

    // Escorar na parede interrompe o mortal.
    if (player.leaning) this.flip = null;
    if (this.flip) this.flip.time += dt;
    this.flourish = player.grounded ? Math.max(0, this.flourish - dt) : 0;
    const spinning = this.flipProgress() > 0.08 && this.flipProgress() < 0.84;
    const pose = spinning && this.flip ? this.flip.move : null;
    const { act } = this;
    const crouch = pose ? pose.crouch
      : this.flourish > 0 ? 0.45
      : !player.grounded || player.ducking ? 0
      : act?.kind === 'stab' ? act.power * 0.3
      : act?.kind === 'block' ? 0.4
      : act?.kind === 'guard' ? 0.18
      : act?.kind === 'counter' ? 0.28
      : act?.kind === 'aim' ? 0.12 + act.power * 0.2
      : 0;
    this.crouch = lerp(this.crouch, crouch, ease(crouch ? 20 : pose || !this.flip ? 45 : 18, dt));
    this.duck = lerp(this.duck, player.ducking ? 1 : 0, ease(38, dt));

    const idle = player.grounded && speed <= 0.03 && !player.ducking && !act && player.stun <= 0 && !player.dead;
    this.still = idle ? this.still + dt : 0;

    let lean = 0;
    let wide = 0;
    let near = 0.3 + Math.sin(this.time * 2.4 - 0.6) * 0.08;
    if (!player.grounded) {
      lean = (forward / TUNING.runSpeed) * 2.6;
      // Subindo, colada ao corpo; caindo sem a lança, bate para segurar a queda.
      near = player.vy < 0 ? 0.9 : 2 + Math.sin(this.time * 34) * 0.45;
    } else if (speed > 0.03) {
      const swing = Math.sin(this.stride);
      lean = forward < 0 ? -4 : swing * lerp(2.4, 1.7, speed) + speed * 2.8;
      near = 0.35 + speed * 0.5 - swing * 0.5;
    }
    if (pose) {
      lean = pose.lean;
      near = pose.flipper + Math.sin(this.time * 30) * 0.12;
    } else if (this.flourish > 0) {
      lean = 2.5;
      near = 1.4;
      wide = 0.9;
    }
    if (player.ducking) {
      lean = 2;
      near = 0.9;
    }
    if (player.dashing) {
      // Esticado para a frente, nadadeira colada para trás.
      lean = 8;
      near = 1.5;
    }
    if (player.leaning) {
      // Corpo inclinado para a parede, com os pés apoiados nela.
      const wall = player.leaning * player.facing;
      lean = 5 * wall;
      near = 0.9 * wall;
    }
    let hurry = 20;
    if (player.stun > 0 || player.dead) {
      this.flip = null;
      lean = -6;
      near = 2.2;
    } else if (this.thrown.left > 0) {
      // O corpo inteiro vai atrás da lança que saiu.
      const t = this.thrown.left / 0.26;
      const side = Math.cos(this.thrown.angle) * player.facing;
      lean += side * 8 * t;
      wide = 1;
      near = lerp(near, this.toward(this.thrown.angle, player), Math.min(1, t * 2));
      hurry = 45;
    } else if (act) {
      const side = Math.cos(act.angle) * player.facing;
      near = this.toward(act.angle, player);
      if (act.kind === 'stab') {
        // Estocada: o tronco se joga, os joelhos dobram e um pé avança.
        lean = act.power * side * 8 + (1 - act.power) * lean * 0.5;
        wide = 0.4 + act.power * 0.6;
        hurry = 60;
      }
      if (act.kind === 'aim') {
        // Arma como um arco: o peso vai todo para o pé de trás conforme a força.
        lean = -side * (2 + act.power * 4);
        wide = 0.5 + act.power * 0.5;
      }
      if (act.kind === 'guard') {
        lean = 2;
        wide = 0.7;
      }
      if (act.kind === 'block') {
        lean = -6;
        wide = 1;
        hurry = 45;
      }
      if (act.kind === 'counter') {
        lean = 7;
        wide = 1;
        hurry = 45;
      }
    }
    this.lean = lerp(this.lean, lean, ease(act?.kind === 'stab' || this.thrown.left > 0 ? 45 : 24, dt));
    this.nod = lerp(this.nod, this.lean, ease(18, dt));
    this.near = lerp(this.near, near, ease(hurry, dt));
    this.wide = lerp(this.wide, wide, ease(wide ? 40 : 14, dt));

    if (this.time > this.blinkAt + 0.12) this.blinkAt = this.time + 1.5 + Math.random() * 3;
    this.updateScarf(dt, player);
  }

  /** Ângulo de nadadeira que aponta para `angle` da tela, por cima quando vai para trás. */
  private toward(angle: number, player: Player) {
    const at = Math.atan2(-Math.cos(angle) * player.facing, Math.sin(angle));
    return at > Math.PI / 2 + 0.01 ? at - Math.PI * 2 : at;
  }

  /** 0 fora do gesto; sobe e desce enquanto ele, parado há um tempo, ajeita a lança na mão. */
  private fidget() {
    const t = (this.still % REST.cycle) - REST.fidget;
    return t > 0 && t < 0.7 ? Math.sin((t / 0.7) * Math.PI) : 0;
  }

  /** Parado, com a lança em pé e o cabo no chão. */
  private get planted() {
    const t = this.still % REST.cycle;
    return this.still > 0 && (this.waiting || (t >= REST.plant && t < REST.lift));
  }

  /** Onde a lança descansa agora: recuada, na horizontal, ao lado do corpo. */
  carry(player: Player): Carry {
    const speed = Math.abs(player.vx) / TUNING.runSpeed;
    const swing = Math.sin(this.stride);
    const breath = Math.sin(this.time * 2.4 - 0.5);
    const rest: Carry = { x: -4, y: -9, angle: -0.08, ahead: 1 };
    if (player.stun > 0 || player.dead) return { ...rest, x: -6, y: -14, angle: -0.8 };
    if (player.sliding) return { x: -11, y: -5, angle: -0.05, ahead: 0 };
    if (player.ducking) return { x: -7, y: -4, angle: -0.04, ahead: 1 };
    if (player.leaning) {
      return player.leaning === player.facing ? { x: -7, y: -11, angle: -1.15, ahead: 1 } : { x: 3, y: -10, angle: -0.35, ahead: 1 };
    }
    if (player.dashing) return { x: -8, y: -11, angle: 0.02, ahead: 2 };
    if (this.flourish > 0) return { x: -6, y: -9, angle: -0.35, ahead: 1 };
    if (!player.grounded) {
      // A ponta sobe com o salto e desce com a queda.
      const fall = Math.max(-1, Math.min(1, player.vy / 220));
      return { ...rest, x: -5, y: -10 - fall * 1.5, angle: -0.12 + fall * 0.3 };
    }
    if (speed > 0.03) {
      return { ...rest, x: -4 - speed - swing * 1.6 * speed, y: -9.5 - Math.abs(swing), angle: -0.12 + Math.sin(this.stride * 2) * 0.05 };
    }
    if (this.planted) {
      // Só a mão acompanha a respiração; a lança não sai do chão.
      const up = breath > 0 ? 0.6 : 0;
      return { ...PLANTED, y: PLANTED.y + up, ahead: PLANTED.ahead + up };
    }
    const lift = this.fidget();
    return { ...rest, x: -4 + lift * 1.5, y: -9 + (breath > 0 ? 0.6 : 0) - lift * 2, angle: -0.08 + breath * 0.02 - lift * 0.45 };
  }

  /** Leva um ponto do corpo, na pose e no giro atuais, para a tela, em relação ao ponto entre os pés. */
  place(player: Player, lx: number, ly: number): Point & { spin: number } {
    const spin = this.spin(player);
    const pivot = this.pivot();
    const x = player.facing * (lx + 0.5);
    const y = ly + 0.5 - pivot;
    return { x: x * Math.cos(spin) - y * Math.sin(spin) - 0.5, y: pivot + x * Math.sin(spin) + y * Math.cos(spin) - 0.5, spin };
  }

  private updateScarf(dt: number, player: Player) {
    const f = player.facing;
    // O cachecol fica preso na nuca, que dá a volta junto com o corpo.
    const seated = player.sliding || this.duck > 0.5;
    const top = seated ? -7 : -FEET_H - this.torso(1) - 2;
    const nape = this.place(player, (seated ? -6 : -5) + Math.round(this.lean * (seated ? 0.3 : 0.7)), top);
    const ax = player.x + nape.x;
    const ay = player.y + nape.y;
    if (!this.scarf.length) {
      for (let i = 0; i < 7; i++) this.scarf.push({ x: ax - f * 2 * i, y: ay, px: ax - f * 2 * i, py: ay });
    }
    const drag = Math.exp(-10 * dt);
    this.scarf.forEach((k, i) => {
      if (i === 0) {
        k.x = ax;
        k.y = ay;
        return;
      }
      const vx = (k.x - k.px) * drag;
      const vy = (k.y - k.py) * drag;
      k.px = k.x;
      k.py = k.y;
      // Uma brisa o puxa para a forma de descanso, esticado para trás, ondulando da nuca para a ponta.
      const far = i / this.scarf.length;
      const wave = Math.sin(this.time * (6 + Math.min(5, Math.abs(player.vx) / 25)) - i * 0.9) * (0.4 + far * 2.2);
      k.x += vx + (ax - f * 2 * i - k.x) * 330 * dt * dt;
      k.y += vy + (ay + wave + far * far * 3 - k.y) * 300 * dt * dt;
    });
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 1; i < this.scarf.length; i++) {
        const a = this.scarf[i - 1]!;
        const b = this.scarf[i]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        b.x = a.x + (dx / d) * 2;
        b.y = Math.min(a.y + (dy / d) * 2, -3);
      }
    }
  }

  /** (x, y) é o ponto entre os pés, em pixels do jogo. Com `held`, a nadadeira de perto fecha em volta da lança. */
  draw(plot: Plot, x: number, y: number, player: Player, held: Held | null = null) {
    const f = player.facing;
    const ox = Math.round(x);
    // Deitado, o corpo encosta no chão.
    const oy = Math.round(y + this.fallen * 5);
    // Coordenadas locais: x para a frente do pinguim, y para baixo, 0 no chão.
    const angle = this.spin(player);
    const cells: number[] = [];
    const tint = (color: string) => (player.stun > 0.27 ? '#ffffff' : color);
    const ground = Math.round(y - player.y);
    const place: Plot = (px, py, color) => {
      if (oy + py >= ground) return;
      plot(ox + px, oy + py, color);
      cells.push(ox + px, oy + py);
    };
    const target = angle ? this.layer.set : place;
    const put: Plot = (lx, ly, color) => target(f > 0 ? lx : -lx - 1, ly, tint(color));
    if (angle) this.layer.clear();

    const moving = player.grounded && Math.abs(player.vx) > TUNING.runSpeed * 0.03;
    const breath = player.grounded && !moving && Math.sin(this.time * 2.4) > 0.3 ? 1 : 0;
    const bob = moving && Math.abs(Math.sin(this.stride)) > 0.7 ? 1 : 0;
    // Esticar e encolher é só do tronco; a cabeça vai inteira, para o olho não se deformar.
    const stretch = 1 + this.squash;
    const torso = Math.max(3, this.torso(stretch) - breath);
    const face = Math.round(BODY_W * (1 - this.turn * 0.4));
    const width = Math.max(10, Math.round(BODY_W * (1 - this.squash * 0.7) * (1 - this.turn * 0.4)));
    const base = -FEET_H - bob;
    const shear = (up: number, lean = this.lean) => Math.round((lean * up) / BODY_H);
    // A cabeça atrasa no máximo um pixel, para não se soltar do pescoço.
    const neck = shear(torso);
    const tilt = Math.max(neck - 1, Math.min(neck + 2, shear(BODY_H - HEAD_ROWS / 2, this.nod)));

    this.drawScarf((px, py, color) => py < ground && plot(px, py, color), ox - player.x, oy - player.y);
    const blink = this.time > this.blinkAt || player.dead;
    const sheet = angle ? null : player.sliding ? SLIDE : this.duck > 0.5 ? DUCK : null;
    if (held?.behind && (sheet || angle)) held.draw();

    const high = sheet ? -6 : base - Math.round(torso * 0.8);
    const shift = sheet ? Math.round(this.lean * 0.3) : shear(-high - FEET_H);

    if (sheet) {
      const left = (sheet === SLIDE ? -10 : -CENTER - 1) + (sheet === SLIDE ? 0 : shift);
      const low = sheet === SLIDE ? 0 : -FEET_H;
      if (sheet === DUCK) {
        this.drawTail(put, 0, 0);
        this.drawFeet(put, player, false);
      }
      const sunk = sheet === DUCK && breath ? 1 : 0;
      sheet.forEach((row, dy) => [...row].forEach((cell, dx) => {
        if (cell === '.') return;
        const drop = dy < 8 ? sunk : 0;
        if (cell === 'E') this.eye = { x: left + dx, y: dy + drop - sheet.length + low };
        put(left + dx, dy + drop - sheet.length + low, this.palette[(blink && cell === 'E' ? 'K' : cell) as keyof Palette]);
      }));
    } else {
      this.drawTail(put, bob, moving ? Math.round(Math.sin(this.stride)) : this.fidget() > 0.5 ? Math.round(Math.sin(this.time * 30)) : 0);
      this.drawFeet(put, player, moving);
      for (let up = 0; up < torso + HEAD_ROWS; up++) {
        const inHead = up >= torso;
        if (up === torso && held?.behind && !angle) held.draw();
        const row = inHead
          ? HEAD_ROWS - 1 - (up - torso)
          : BODY_H - 1 - Math.floor(((up + 0.5) / torso) * TORSO_ROWS);
        const spread = inHead ? face : width + Math.round(Math.max(this.crouch * 3, this.duck * 4));
        const left = -Math.round((spread * CENTER) / BODY_W);
        const slant = inHead ? tilt : shear(up);
        for (let c = 0; c < spread; c++) {
          let cell = BODY[row]![Math.floor(((c + 0.5) / spread) * BODY_W)]!;
          if (cell === '.') continue;
          if (cell === 'E') this.eye = { x: left + c + slant, y: base - 1 - up };
          if (blink && cell === 'E') cell = 'K';
          put(left + c + slant, base - 1 - up, this.palette[cell as keyof Palette]);
        }
      }
    }
    if (angle) this.layer.rotate(angle, this.pivot(), place);

    if (held && !held.behind) held.draw();
    // A nadadeira é desenhada já na tela: o punho encontra a lança em qualquer pose.
    const sx = (sheet === SLIDE ? -5 : sheet ? -3 : -2) + shift;
    const from = this.place(player, sx, high);
    let to = held?.hand;
    if (to) {
      const far = Math.hypot(to.x - from.x, to.y - from.y);
      if (far > ARM) to = { x: from.x + ((to.x - from.x) * ARM) / far, y: from.y + ((to.y - from.y) * ARM) / far };
      // Ao soltar a lança, o braço parte de onde estava.
      const [dx, dy] = [to.x - from.x, to.y - from.y];
      this.near = Math.atan2(-(dx * Math.cos(angle) + dy * Math.sin(angle)) * f, dy * Math.cos(angle) - dx * Math.sin(angle));
    } else {
      const end = this.tip(sx, high, this.near, 9);
      to = this.place(player, end.x, end.y);
    }
    this.drawFlipper((px, py, color) => place(px, py, tint(color)), from, to, 2);

    if (((this.flip && angle) || player.dashing || player.sliding) && (!this.ghosts[0] || this.time - this.ghosts[0].at >= GHOST_EVERY)) {
      this.ghosts.unshift({ at: this.time, cells });
    }
  }

  /** Chamas saindo do olho, para trás e para cima. Vai depois do desenho dele. */
  drawEyeFire(plot: Plot, x: number, y: number, player: Player) {
    const eye = this.place(player, this.eye.x, this.eye.y);
    const [ex, ey] = [x + eye.x, y + this.fallen * 5 + eye.y];
    const drift = -player.facing * (0.3 + Math.min(1, Math.abs(player.vx) / 90) * 0.6);
    const long = 10 + Math.sin(this.time * 13) * 1.4 + Math.sin(this.time * 21);
    for (let i = Math.floor(long); i >= 0; i--) {
      const t = i / long;
      const sway = Math.sin(this.time * 16 - i * 0.9) * t * 1.3;
      const cx = Math.round(ex + drift * i + sway);
      const cy = Math.round(ey - i * 0.85);
      const half = t < 0.6 ? 1 : 0;
      for (let k = -half; k <= half; k++) plot(cx + k, cy, FIRE[Math.max(1, 4 - Math.floor(t * 3.2) - (k ? 1 : 0))]!);
    }
    for (const [dx, dy] of [[0, 0], [-1, 0], [0, 1], [-1, 1]] as const) plot(Math.round(ex) + dx * player.facing, Math.round(ey) - dy, '#fff6c8');
  }

  private tip(sx: number, sy: number, angle: number, length: number): Point {
    return { x: sx - Math.sin(angle) * length, y: sy + Math.cos(angle) * length };
  }

  /** Onde fica o cajado guardado nas costas, e a inclinação dele: a ponta aparece atrás da cabeça. */
  back(player: Player) {
    const f = player.facing;
    const spin = this.spin(player);
    if (player.sliding && !spin) return { x: player.x - 3 * f, y: player.y - 5, angle: f > 0 ? Math.PI : 0 };
    const low = this.duck > 0.5;
    const { x, y } = this.place(player, -5 + this.lean * 0.5, low ? -8 : -FEET_H - this.torso(1) * 0.85);
    return { x: player.x + x, y: player.y + y, angle: -Math.PI / 2 - f * (0.65 + this.duck * 0.6) + spin };
  }

  /** Rastro claro do giro, que some aos poucos. Vai atrás de tudo, para não recortar ninguém. */
  drawGhosts(plot: Plot) {
    const age = (at: number) => Math.floor((this.time - at) / GHOST_EVERY);
    this.ghosts = this.ghosts.filter((g) => age(g.at) < GHOST_COLORS.length);
    for (const g of [...this.ghosts].reverse()) {
      const color = GHOST_COLORS[age(g.at)]!;
      for (let i = 0; i < g.cells.length; i += 2) plot(g.cells[i]!, g.cells[i + 1]!, color);
    }
  }

  private flipProgress() {
    return this.flip ? this.flip.time / airTime(TUNING.highJumpHeight) : 0;
  }

  /** Ângulo atual do mortal na tela; 0 quando está de pé. Termina antes do pouso. */
  private spin(player: Player) {
    if (this.fallen) return -player.facing * (Math.PI / 2) * this.fallen;
    if (!this.flip) return 0;
    const t = Math.min(1, Math.max(0, (this.flipProgress() - 0.05) / 0.85));
    const eased = lerp(t, t * t * (3 - 2 * t), 0.6);
    const { move, direction } = this.flip;
    const pose = Math.round(eased * Math.abs(move.turns) * SPIN_POSES) % SPIN_POSES;
    return (pose / SPIN_POSES) * Math.PI * 2 * Math.sign(move.turns) * direction;
  }

  /** Centro do corpo, em torno do qual ele gira. */
  private pivot() {
    return -(FEET_H + this.torso(1) + HEAD_ROWS) / 2;
  }

  /** Altura do tronco, em pixels, com o agachamento atual. */
  private torso(stretch: number) {
    return Math.max(3, Math.round(TORSO_ROWS * stretch - this.crouch * 8 - this.duck * 9));
  }

  /** Presa ao corpo, `up` pixels acima do chão; abana para cima. */
  private drawTail(put: Plot, up: number, wag: number) {
    const lift = up + Math.max(0, wag);
    for (const [x, y] of [[-6, -2 - up], [-7, -2 - up], [-7, -1 - lift], [-8, -1 - lift]] as const) put(x, y, this.palette.K);
  }

  private drawFeet(put: Plot, player: Player, moving: boolean) {
    const bent = this.crouch > 0.5;
    for (const side of [1, 0]) {
      // Parado: o de perto atrás, o de longe à frente. Num golpe, eles se abrem.
      let fx = side ? 2 + Math.round(this.wide * 3) : -4 - Math.round(this.wide * 1.6);
      let fy = 0;
      if (player.dashing) {
        // No impulso, as pernas ficam para trás.
        fx = side ? -5 : -9;
        fy = side ? 0 : -1;
      } else if (player.leaning) {
        // Na parede, um pé escora mais alto e o outro logo abaixo.
        const wall = player.leaning * player.facing;
        fx = wall > 0 ? (side ? 4 : 1) : side ? -5 : -8;
        fy = (side > 0) === wall > 0 ? -3 : 0;
      } else if (!player.grounded) {
        // Subindo, os pés ficam pendurados; caindo, se abrem e pedalam à procura do chão.
        const falling = player.vy > 40 && !bent;
        const pedal = falling && Math.sin(this.time * 26) > 0 ? 1 : 0;
        fx = side ? (falling ? 3 : 1) : falling ? -5 : -4;
        fy = side ? pedal : bent ? 0 : 1 - pedal;
      } else if (moving) {
        const phase = this.stride + side * Math.PI;
        // Metade de um ciclo leva o pé para trás tanto quanto o corpo anda: ele não patina.
        fx = Math.round(-1 + Math.cos(phase) * 4.5);
        fy = -Math.round(Math.max(0, Math.sin(phase)) * 2.4);
      }
      const long = side ? 5 : 6;
      for (let i = 0; i < long; i++) {
        if (i < 4) put(fx + i, fy - 2, this.palette.O);
        put(fx + i, fy - 1, this.palette.D);
      }
    }
  }

  /** Nadadeira afilada, do ombro à ponta, com contorno. */
  private drawFlipper(put: Plot, from: Point, to: Point, thick: number) {
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const length = Math.hypot(dx, dy) || 1;
    for (let y = Math.floor(Math.min(from.y, to.y)) - 3; y <= Math.max(from.y, to.y) + 3; y++) {
      for (let x = Math.floor(Math.min(from.x, to.x)) - 3; x <= Math.max(from.x, to.x) + 3; x++) {
        const along = Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / (length * length)));
        const dist = Math.hypot(x - from.x - dx * along, y - from.y - dy * along);
        const radius = lerp(thick, 1.25, along);
        if (dist < radius - 0.55) put(x, y, this.palette.N);
        else if (dist < radius + 0.45) put(x, y, this.palette.K);
      }
    }
  }

  private drawScarf(plot: Plot, dx: number, dy: number) {
    const last = this.scarf.length - 1;
    const row = (part: (x: number, y: number, tip: boolean) => void) => {
      for (let i = 1; i <= last; i++) {
        const [a, b] = [this.scarf[i - 1]!, this.scarf[i]!];
        for (const t of [0.5, 1]) part(Math.round(lerp(a.x, b.x, t) + dx), Math.round(lerp(a.y, b.y, t) + dy), i === last);
      }
    };
    // A sombra primeiro, inteira, para não riscar a dobra seguinte. A ponta é mais fina.
    row((x, y, tip) => { for (const w of [0, 1]) plot(x + w, y + (tip ? 1 : 2), this.palette.S); });
    row((x, y, tip) => { for (const w of [0, 1]) for (let h = 0; h < (tip ? 1 : 2); h++) plot(x + w, y + h, this.palette.R); });
  }
}
