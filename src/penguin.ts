import { TUNING, type Player, type PlayerEvent } from './player';

export type Plot = (x: number, y: number, color: string) => void;

const PALETTE: Record<string, string> = {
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

interface Knot { x: number; y: number; px: number; py: number }

/** Pose e animação do pinguim. Tudo é desenhado em pixels inteiros, sem suavização. */
export class Penguin {
  private time = 0;
  private stride = 0;
  private lean = 0;
  private flipper = 0.2;
  private squash = 0;
  private squashSpeed = 0;
  private turn = 0;
  /** 0 de pé, 1 totalmente agachado para o pulo alto. */
  private crouch = 0;
  private blinkAt = 2;
  private scarf: Knot[] = [];

  react(event: PlayerEvent, player: Player) {
    if (event === 'jump') this.squashSpeed = 5;
    if (event === 'highJump') this.squashSpeed = 9;
    if (event === 'land') this.squashSpeed = -(2 + player.impact / 60);
    if (event === 'turn') this.turn = 1;
  }

  update(dt: number, player: Player) {
    this.time += dt;
    const speed = Math.abs(player.vx) / TUNING.runSpeed;
    const forward = player.vx * player.facing;

    if (player.grounded) this.stride += (Math.abs(player.vx) * dt) / 9;
    if (speed < 0.03) this.stride = Math.round(this.stride / Math.PI) * Math.PI;

    // Mola amortecida: estica no pulo, achata no pouso e volta sozinha.
    this.squashSpeed += (-this.squash * 420 - this.squashSpeed * 26) * dt;
    this.squash = Math.max(-0.32, Math.min(0.28, this.squash + this.squashSpeed * dt));
    this.turn = Math.max(0, this.turn - dt / 0.12);

    // Agacha um pouco na hora e continua descendo até carregar; ao soltar, estica de vez.
    const windup = player.charge > 0 ? 0.4 + 0.6 * Math.min(1, player.charge / TUNING.chargeTime) : 0;
    this.crouch = lerp(this.crouch, windup, ease(windup ? 20 : 45, dt));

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
    if (player.charge > 0) {
      // Tronco para a frente e nadadeiras para trás, tomando impulso.
      lean = 1 + windup * 1.6;
      flipper = 0.5 + windup * 1.1;
    }
    this.lean = lerp(this.lean, lean, ease(24, dt));
    this.flipper = lerp(this.flipper, flipper, ease(20, dt));

    if (this.time > this.blinkAt + 0.12) this.blinkAt = this.time + 1.5 + Math.random() * 3;
    this.updateScarf(dt, player);
  }

  private updateScarf(dt: number, player: Player) {
    const f = player.facing;
    const ax = player.x - f * 5;
    const ay = player.y - FEET_H - this.torso(1) + 1;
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
    const oy = Math.round(y);
    // Coordenadas locais: x para a frente do pinguim, y para baixo, 0 no chão.
    const put: Plot = (lx, ly, color) => plot(f > 0 ? ox + lx : ox - lx - 1, oy + ly, color);

    const moving = player.grounded && Math.abs(player.vx) > TUNING.runSpeed * 0.03;
    const breath = player.grounded && !moving && Math.sin(this.time * 2.4) > 0.3 ? 1 : 0;
    const bob = moving && Math.abs(Math.sin(this.stride)) > 0.7 ? 1 : 0;
    // Agachar encolhe só o tronco; a cabeça desce inteira.
    const stretch = 1 + this.squash;
    const torso = Math.max(4, this.torso(stretch) - breath);
    const head = Math.max(6, Math.round(HEAD_ROWS * stretch));
    const width = Math.max(8, Math.round(BODY_W * (1 - this.squash * 0.8) * (1 - this.turn * 0.4)));
    // Carregado, ele treme de leve: é o sinal de que já pode soltar.
    const tremble = player.charged && Math.sin(this.time * 75) > 0 ? 1 : 0;
    const base = -FEET_H - bob;
    const shear = (up: number) => Math.round((this.lean * up) / BODY_H);

    this.drawScarf(plot, ox - player.x, oy - player.y);
    this.drawFeet(put, player, moving);

    const blink = this.time > this.blinkAt;
    for (let up = 0; up < torso + head; up++) {
      const inHead = up >= torso;
      const row = inHead
        ? HEAD_ROWS - 1 - Math.floor(((up - torso + 0.5) / head) * HEAD_ROWS)
        : BODY_H - 1 - Math.floor(((up + 0.5) / torso) * TORSO_ROWS);
      const wide = inHead ? width : width + Math.round(this.crouch * 2);
      const left = -Math.floor(wide / 2) + tremble;
      const tilt = shear(inHead ? BODY_H - HEAD_ROWS / 2 : up);
      for (let c = 0; c < wide; c++) {
        let cell = BODY[row]![Math.floor(((c + 0.5) / wide) * BODY_W)]!;
        if (cell === '.') continue;
        if (blink && cell === 'E' && row === EYE_ROW) cell = 'W';
        put(left + c + tilt, base - 1 - up, PALETTE[cell]!);
      }
    }

    const shoulder = Math.round(torso * 0.76);
    this.drawFlipper(put, -2 + shear(shoulder) + tremble, base - shoulder);
  }

  /** Altura do tronco, em pixels, com o agachamento atual. */
  private torso(stretch: number) {
    return Math.round(TORSO_ROWS * stretch - this.crouch * 6);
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
        if (i < 4) put(fx + i, fy - 2, PALETTE.O!);
        put(fx + i, fy - 1, PALETTE[side ? 'O' : 'D']!);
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
        if (dist < radius) put(sx + x, sy + y, PALETTE.N!);
        else if (dist < radius + 0.8) put(sx + x, sy + y, PALETTE.K!);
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
        for (const w of [0, 1]) plot(x + w, y, PALETTE.R!);
        for (const w of [0, 1]) plot(x + w, y + 1, PALETTE.S!);
      }
    }
  }
}
