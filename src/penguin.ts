import { Layer } from './layer';
import { TUNING, airTime, type Player, type PlayerEvent } from './player';

export type Plot = (x: number, y: number, color: string) => void;

type Palette = Record<'K' | 'N' | 'W' | 'G' | 'E' | 'O' | 'D' | 'R' | 'S', string>;

const PALETTE: Palette = {
  K: '#1b1a2c', // penas
  N: '#3b3d5e', // brilho das penas
  W: '#f6f4ef', // barriga
  G: '#c9cddb', // sombra da barriga
  E: '#1b1a2c', // olho
  O: '#f39a2d', // bico e pés
  D: '#c4661f',
  R: '#d8343c', // cachecol
  S: '#9c2036',
};

/** O clone: penas azuis e capa dourada. */
export const CLONE_PALETTE: Palette = {
  K: '#1d3f94', N: '#4a83dc', W: '#e4f0fc', G: '#a9c6ea', E: '#131a3d', O: '#f39a2d', D: '#c4661f', R: '#f2bd42', S: '#b9782a',
};

/** O irmão que o clone chama: azul mais claro, com a capa dourada dele. */
export const CLONE_TWIN_PALETTE: Palette = { ...PALETTE, K: '#2a6fb0', N: '#74bdf0', G: '#bcd3ec', R: CLONE_PALETTE.R, S: CLONE_PALETTE.S };

/** O irmão do jogador: igual a ele, de cachecol azul. */
export const TWIN_PALETTE: Palette = { ...PALETTE, R: '#3f9be8', S: '#2361a8' };

/** O espectro: todo roxo, de cachecol magenta. */
export const SPECTRUM_PALETTE: Palette = {
  K: '#4a1f9c', N: '#8a4fe0', W: '#d9b8ff', G: '#b58cf0', E: '#2a0f5c', O: '#e58bff', D: '#a95bd6', R: '#f04de0', S: '#a02ab8',
};

/** Pinguim de perfil, olhando para a direita. Pés, nadadeira e ponta do cachecol são à parte. */
const BODY = [
  '.....KKKKK......',
  '...KKKKKKKKK....',
  '..KKNNKKKKKKK...',
  '..KNKKKKWWWKK...',
  '..KKKKKWWWWWK...',
  '..KKKKKWWEWWOO..',
  '..KKKKKWWEWWOOO.',
  '..KKKKKWWWWWDD..',
  '...KKKKKWWWKK...',
  '..SRRRRRRRRRR...',
  '..SSRRRRRRRRS...',
  '..KKKKKWWWWWWK..',
  '.KKKKKWWWWWWWK..',
  '.KKKKKWWWWWWWK..',
  '.KKKKKWWWWWWWWK.',
  'KKKKKKWWWWWWWWK.',
  'KKKKKKGWWWWWWGK.',
  'KKKKKKGGWWWWGGK.',
  '..KKKKKGGGGGGK..',
  '....KKKKKKKK....',
];
/** Deslizando sentado, jogado para trás e com os pés na frente. */
const SLIDE = [
  '...KKKKKK..............',
  '..KNNKKKKK.............',
  '..KNKKWWWWK............',
  '..KKKKWWEWWOO..........',
  '..KKKKWWEWWOOO.........',
  '..KKKKKWWWDD.....OO....',
  '.SRRRRRRRRKK.....OOO...',
  '.SSRRRRRWWWWKK..DOOO...',
  '.KNNKKWWWWWWWWKKDOO....',
  'KKNNNKWWWWWWWWWKKOOOO..',
  '.KKNNKKGWWWWWWGGKOOOO..',
  '..KKKKKGGGGGGGGKDDDD...',
];
/** A nuca, onde a capa se prende, a partir do meio do desenho. */
const SLIDE_NAPE = { x: -9, y: -6 };
const BODY_W = 16;
const BODY_H = BODY.length;
const FEET_H = 2;
const EYE_ROW = 5;
/** Linhas da cabeça, que se move inteira: inclinada linha a linha, o olho se partiria. */
const HEAD_ROWS = 9;
const TORSO_ROWS = BODY_H - HEAD_ROWS;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Aproximação suave que não depende da taxa de quadros. */
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Acrobacias do pulo alto. Voltas positivas giram para a frente, negativas para trás. */
const FLIPS = {
  /** Parado: mortal para trás, com o corpo arqueado. */
  back: { turns: -1, crouch: 0, lean: -3, flipper: 2.5 },
  /** Correndo: mortal duplo, encolhido como uma bola. */
  tuck: { turns: 2, crouch: 1, lean: 1.5, flipper: -0.7 },
  /** Impulso na parede: uma volta para a frente, meio encolhido. */
  kick: { turns: 1, crouch: 0.7, lean: 2, flipper: 1.8 },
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
  private flipper = 0.2;
  private squash = 0;
  private squashSpeed = 0;
  private turn = 0;
  /** 0 de pé, 1 totalmente encolhido. */
  private crouch = 0;
  /** 0 de pé, 1 abaixado. */
  private duck = 0;
  /** 0 de pé, 1 caído de costas. */
  private fallen = 0;
  private flip: Flip | null = null;
  /** Tempo restante da pose de pouso do mortal. */
  private flourish = 0;
  /** Para onde a nadadeira aponta ao golpear, mirar ou aparar; nulo segue a animação. */
  arm: number | null = null;
  /** Inclinação forçada do corpo (parry): positiva avança, negativa recua. */
  brace: number | null = null;
  private layer = new Layer();
  /** Silhuetas recentes do giro, da mais nova para a mais velha. */
  private ghosts: { at: number; cells: number[] }[] = [];
  private blinkAt = 2;
  private scarf: Knot[] = [];

  constructor(private palette: Palette = PALETTE) {}

  /** A tela mudou de tamanho e o pinguim com ela: a capa vai junto, sem esvoaçar. */
  shift(dx: number) {
    for (const k of this.scarf) {
      k.x += dx;
      k.px += dx;
    }
    this.ghosts = [];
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

    // Escorar na parede interrompe o mortal.
    if (player.leaning) this.flip = null;
    if (this.flip) this.flip.time += dt;
    this.flourish = player.grounded ? Math.max(0, this.flourish - dt) : 0;
    const spinning = this.flipProgress() > 0.08 && this.flipProgress() < 0.84;
    const pose = spinning && this.flip ? this.flip.move : null;
    const crouch = pose ? pose.crouch : this.flourish > 0 ? 0.55 : 0;
    this.crouch = lerp(this.crouch, crouch, ease(crouch ? 20 : pose || !this.flip ? 45 : 18, dt));

    this.duck = lerp(this.duck, player.ducking ? 1 : 0, ease(38, dt));

    let lean = 0;
    let flipper = 0.2 + Math.sin(this.time * 2.4) * 0.08;
    if (!player.grounded) {
      lean = (forward / TUNING.runSpeed) * 2;
      flipper = player.vy < 0 ? 0.9 : 2 + Math.sin(this.time * 34) * 0.45;
    } else if (speed > 0.03) {
      const waddle = Math.sin(this.stride) * lerp(1.6, 1, speed);
      lean = forward < 0 ? -3 : waddle + speed * 2.2;
      flipper = 0.3 + speed * 0.9 + Math.sin(this.stride) * 0.25;
    }
    if (pose) {
      lean = pose.lean;
      flipper = pose.flipper + Math.sin(this.time * 30) * 0.12;
    } else if (this.flourish > 0) {
      lean = 1;
      flipper = 2.1;
    }
    if (player.ducking) {
      lean = 1.5;
      flipper = 0.7;
    }
    if (player.dashing) {
      // Esticado para a frente, nadadeiras coladas para trás.
      lean = 6;
      flipper = 1.5;
    }
    if (player.leaning) {
      // Corpo inclinado para a parede, nadadeira apoiada nela.
      lean = 5 * player.leaning * player.facing;
      flipper = -1.7 * player.leaning * player.facing;
    }
    if (player.stun > 0 || player.dead) {
      this.flip = null;
      lean = -4;
      flipper = 2.2;
    } else if (this.arm !== null) {
      const angle = Math.atan2(-Math.cos(this.arm) * player.facing, Math.sin(this.arm));
      flipper = angle > Math.PI / 2 ? angle - Math.PI * 2 : angle;
      if (this.brace !== null) lean = this.brace;
    }
    this.lean = lerp(this.lean, lean, ease(24, dt));
    this.flipper = lerp(this.flipper, flipper, ease(20, dt));

    if (this.time > this.blinkAt + 0.12) this.blinkAt = this.time + 1.5 + Math.random() * 3;
    this.updateScarf(dt, player);
  }

  private updateScarf(dt: number, player: Player) {
    const f = player.facing;
    // A capa fica presa na nuca, que dá a volta junto com o corpo.
    const angle = this.spin(player);
    const pivot = this.pivot();
    const nx = f * (player.sliding ? SLIDE_NAPE.x : -5);
    const ny = (player.sliding ? SLIDE_NAPE.y : -FEET_H - this.torso(1) + 1) - pivot;
    const ax = player.x + nx * Math.cos(angle) - ny * Math.sin(angle);
    const ay = player.y + pivot + nx * Math.sin(angle) + ny * Math.cos(angle);
    if (!this.scarf.length) {
      for (let i = 0; i < 6; i++) this.scarf.push({ x: ax - f * i, y: ay + i, px: ax - f * i, py: ay + i });
    }
    const drag = Math.exp(-7 * dt);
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
      const flutter = Math.sin(this.time * 13 - i * 1.1) * (30 + Math.abs(player.vx) * 2.2);
      k.x += vx - f * 45 * dt * dt;
      k.y += vy + (230 + flutter) * dt * dt;
    });
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 1; i < this.scarf.length; i++) {
        const a = this.scarf[i - 1]!;
        const b = this.scarf[i]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        b.x = a.x + (dx / d) * 2;
        b.y = Math.min(a.y + (dy / d) * 2, -2);
      }
    }
  }

  /** (x, y) é o ponto entre os pés, em pixels do jogo. */
  draw(plot: Plot, x: number, y: number, player: Player) {
    const f = player.facing;
    const ox = Math.round(x);
    // Deitado, o corpo encosta no chão.
    const oy = Math.round(y + this.fallen * 2);
    // Coordenadas locais: x para a frente do pinguim, y para baixo, 0 no chão.
    const angle = this.spin(player);
    const cells: number[] = [];
    const place: Plot = (px, py, color) => {
      plot(ox + px, oy + py, color);
      cells.push(ox + px, oy + py);
    };
    const target = angle ? this.layer.set : place;
    const put: Plot = (lx, ly, color) => target(f > 0 ? lx : -lx - 1, ly, player.stun > 0.27 ? '#ffffff' : color);
    if (angle) this.layer.clear();

    const moving = player.grounded && Math.abs(player.vx) > TUNING.runSpeed * 0.03;
    const breath = player.grounded && !moving && Math.sin(this.time * 2.4) > 0.3 ? 1 : 0;
    const bob = moving && Math.abs(Math.sin(this.stride)) > 0.7 ? 1 : 0;
    // Agachar encolhe só o tronco; a cabeça desce inteira.
    const stretch = 1 + this.squash;
    const torso = Math.max(3, this.torso(stretch) - breath);
    const head = Math.max(6, Math.round(HEAD_ROWS * stretch));
    const width = Math.max(8, Math.round(BODY_W * (1 - this.squash * 0.8) * (1 - this.turn * 0.4)));
    const base = -FEET_H - bob;
    const shear = (up: number) => Math.round((this.lean * up) / BODY_H);

    this.drawScarf(plot, ox - player.x, oy - player.y);
    const blink = this.time > this.blinkAt || player.dead;
    const sliding = player.sliding && !angle;
    if (sliding) {
      SLIDE.forEach((row, dy) => [...row].forEach((cell, dx) => {
        if (cell === '.') return;
        put(dx - 11, dy - SLIDE.length, this.palette[(blink && cell === 'E' && dy === 3 ? 'W' : cell) as keyof Palette]);
      }));
      if (this.arm !== null) this.drawFlipper((px, py, color) => py < 0 && put(px, py, color), -4, -5);
    } else this.drawFeet(put, player, moving);

    for (let up = 0; !sliding && up < torso + head; up++) {
      const inHead = up >= torso;
      const row = inHead
        ? HEAD_ROWS - 1 - Math.floor(((up - torso + 0.5) / head) * HEAD_ROWS)
        : BODY_H - 1 - Math.floor(((up + 0.5) / torso) * TORSO_ROWS);
      const wide = inHead ? width : width + Math.round(Math.max(this.crouch * 2, this.duck * 4));
      const left = -Math.floor(wide / 2);
      const tilt = shear(inHead ? BODY_H - HEAD_ROWS / 2 : up);
      for (let c = 0; c < wide; c++) {
        let cell = BODY[row]![Math.floor(((c + 0.5) / wide) * BODY_W)]!;
        if (cell === '.') continue;
        if (blink && cell === 'E' && row === EYE_ROW) cell = 'W';
        put(left + c + tilt, base - 1 - up, this.palette[cell as keyof Palette]);
      }
    }

    const shoulder = Math.round(torso * 0.76);
    if (!sliding) this.drawFlipper(put, -2 + shear(shoulder), base - shoulder);

    if (angle) {
      this.layer.rotate(angle, this.pivot(), place);
    }
    if (((this.flip && angle) || player.dashing || sliding) && (!this.ghosts[0] || this.time - this.ghosts[0].at >= GHOST_EVERY)) {
      this.ghosts.unshift({ at: this.time, cells });
    }
  }

  /** Onde a lança em repouso é segurada, `ahead` pixels à frente do corpo, e o giro atual. */
  grip(player: Player, ahead: number) {
    const angle = this.spin(player);
    // No deslize, inclinada nas costas, sem cobrir o rosto nem os pés.
    if (player.sliding && !angle) return { x: player.x - 9 * player.facing, y: player.y - 7, angle };
    const pivot = this.pivot();
    const x = ahead * player.facing;
    const y = -FEET_H - this.torso(1) * 0.8 - pivot;
    return {
      x: player.x + x * Math.cos(angle) - y * Math.sin(angle),
      y: player.y + pivot + x * Math.sin(angle) + y * Math.cos(angle),
      angle,
    };
  }

  /** Onde fica o cajado guardado nas costas, e a inclinação dele: a ponta aparece atrás da cabeça. */
  back(player: Player) {
    const f = player.facing;
    const spin = this.spin(player);
    if (player.sliding && !spin) return { x: player.x - 3 * f, y: player.y - 5, angle: f > 0 ? Math.PI : 0 };
    const pivot = this.pivot();
    const x = -4 * f;
    const y = -FEET_H - this.torso(1) * 0.85 - pivot;
    return {
      x: player.x + x * Math.cos(spin) - y * Math.sin(spin),
      y: player.y + pivot + x * Math.sin(spin) + y * Math.cos(spin),
      angle: -Math.PI / 2 - f * (0.65 + this.duck * 0.6) + spin,
    };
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
    return Math.max(3, Math.round(TORSO_ROWS * stretch - this.crouch * 6 - this.duck * 8));
  }

  private drawFeet(put: Plot, player: Player, moving: boolean) {
    for (const side of [0, 1]) {
      let fx = side ? 1 : -5;
      let fy = 0;
      if (!player.grounded) {
        // No ar os pés ficam pendurados e um pouco para trás.
        fx -= side ? 1 : 0;
        fy = side ? 0 : 1;
      } else if (moving) {
        const phase = this.stride + side * Math.PI;
        fx = Math.round(-2 + Math.cos(phase) * 4);
        fy = -Math.round(Math.max(0, Math.sin(phase)) * 2);
      }
      for (let i = 0; i < 5; i++) {
        if (i < 4) put(fx + i, fy - 2, this.palette.O);
        put(fx + i, fy - 1, this.palette[side ? 'O' : 'D']);
      }
    }
  }

  /** Nadadeira afilada, presa no ombro: 0 aponta para baixo, π para cima, por trás. */
  private drawFlipper(put: Plot, sx: number, sy: number) {
    const length = 7;
    const dx = -Math.sin(this.flipper);
    const dy = Math.cos(this.flipper);
    for (let y = -11; y <= 11; y++) {
      for (let x = -11; x <= 11; x++) {
        const along = Math.max(0, Math.min(length, x * dx + y * dy));
        const dist = Math.hypot(x - dx * along, y - dy * along);
        const radius = 1.7 - (along / length) * 0.9;
        if (dist < radius) put(sx + x, sy + y, this.palette.N);
        else if (dist < radius + 0.8) put(sx + x, sy + y, this.palette.K);
      }
    }
  }

  private drawScarf(plot: Plot, dx: number, dy: number) {
    for (let i = 1; i < this.scarf.length; i++) {
      const a = this.scarf[i - 1]!;
      const b = this.scarf[i]!;
      for (const t of [0.5, 1]) {
        const x = Math.round(lerp(a.x, b.x, t) + dx);
        const y = Math.round(lerp(a.y, b.y, t) + dy);
        for (const w of [0, 1]) plot(x + w, y, this.palette.R);
        for (const w of [0, 1]) plot(x + w, y + 1, this.palette.S);
      }
    }
  }
}
