import type { Box } from './combat';
import type { Plot } from './penguin';
import type { Player } from './player';

const PALETTE: Record<string, string> = {
  W: '#f6f4ef', G: '#c9cddb', E: '#1b1a2c', K: '#2a2338', R: '#4c6fa8', O: '#f39a2d',
};

/** Boneco de neve olhando para a direita. */
const BODY = [
  '......KKKKK.....',
  '......KKKKK.....',
  '......RRRRR.....',
  '....KKKKKKKKK...',
  '.....WWWWWWW....',
  '....WWWWWWWWW...',
  '....WWWWWEWWE...',
  '....WWWWWEWWE...',
  '....WWWWWWWOOOO.',
  '....GWWWWWWWW...',
  '.....GWWWWWW....',
  '....GWWWWWWWW...',
  '...GWWWWWWWWWW..',
  '..GWWWWWWWWEWWW.',
  '..GWWWWWWWWWWWW.',
  '..GWWWWWWWWEWWW.',
  '..GGWWWWWWWWWWW.',
  '...GGWWWWWWEWW..',
  '...GGGWWWWWWWW..',
  '.GGWWWWWWWWWWWW.',
  'GGWWWWWWWWWWWWWW',
  'GGGWWWWWWWWWWWWW',
  'GGGGWWWWWWWWWWWG',
  '.GGGGGGGGGGGGGG.',
];
const HEIGHT = BODY.length;
const BALL_GRAVITY = 200;
const WINDUP = 0.55;

export interface Ball { x: number; y: number; vx: number; vy: number; reflected: boolean; dead: boolean }

/** Alvo de treino: aguenta qualquer golpe e joga bolas de neve para praticar o parry. */
export class Snowman {
  x = 0;
  balls: Ball[] = [];
  private wait = 2.5;
  private stun = 0;
  private flash = 0;
  private tilt = 0;
  private tiltSpeed = 0;
  private swing = 0;
  private facing: 1 | -1 = -1;

  get box(): Box {
    return { x0: this.x - 7, x1: this.x + 7, y0: -HEIGHT, y1: 0 };
  }

  hit(direction: number, power: number) {
    this.flash = 0.09;
    this.tiltSpeed += direction * power;
  }

  /** Atordoado por uma bola devolvida: para de atacar por um tempo. */
  daze() {
    this.stun = 1.6;
    this.wait = 1.4;
  }

  step(dt: number, player: Player, width: number): { hitPlayer: Ball | null; hitSelf: Ball | null; broken: Ball[] } {
    this.flash -= dt;
    this.swing = Math.max(0, this.swing - dt);
    this.tiltSpeed += (-this.tilt * 260 - this.tiltSpeed * 9) * dt;
    this.tilt = Math.max(-7, Math.min(7, this.tilt + this.tiltSpeed * dt));

    if (this.stun > 0) this.stun -= dt;
    else {
      this.facing = player.x > this.x ? 1 : -1;
      this.wait -= dt;
      if (this.wait <= 0) {
        this.wait = 2.6;
        this.swing = 0.15;
        this.balls.push(this.toss(player));
      }
    }

    let hitPlayer: Ball | null = null;
    let hitSelf: Ball | null = null;
    const broken: Ball[] = [];
    for (const b of this.balls) {
      b.vy += (b.reflected ? 0 : BALL_GRAVITY) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const { x0, x1, y0, y1 } = this.box;
      if (b.reflected && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) hitSelf = b;
      else if (!b.reflected && Math.abs(b.x - player.x) < 9 && b.y > player.y - 24 && b.y < player.y + 1) hitPlayer = b;
      else if (b.y > -2 || b.x < -10 || b.x > width + 10 || b.y < -600) broken.push(b);
      else continue;
      if (b !== hitPlayer) b.dead = true;
    }
    this.balls = this.balls.filter((b) => !b.dead);
    return { hitPlayer, hitSelf, broken };
  }

  /** Parry perfeito: a bola volta em linha reta para o boneco. */
  reflect(ball: Ball) {
    const dx = this.x - ball.x;
    const dy = -14 - ball.y;
    const d = Math.hypot(dx, dy) || 1;
    ball.vx = (dx / d) * 420;
    ball.vy = (dy / d) * 420;
    ball.reflected = true;
  }

  private toss(player: Player): Ball {
    const x = this.x + this.facing * 8;
    const y = -20;
    const dx = player.x - x;
    const time = Math.max(0.35, Math.abs(dx) / 200);
    const dy = player.y - 11 - y;
    return { x, y, vx: dx / time, vy: dy / time - (BALL_GRAVITY * time) / 2, reflected: false, dead: false };
  }

  draw(plot: Plot, groundY: number) {
    const f = this.facing;
    const ox = Math.round(this.x);
    const winding = this.stun <= 0 && this.wait < WINDUP ? 1 - this.wait / WINDUP : 0;
    const bend = this.tilt - winding * 1.5 * f;
    const shear = (up: number) => Math.round((bend * up) / HEIGHT);
    const put: Plot = (x, y, color) => plot(ox + x, groundY + y, this.flash > 0 ? '#e0525a' : color);

    for (let up = 0; up < HEIGHT; up++) {
      const row = HEIGHT - 1 - up;
      for (let c = 0; c < 16; c++) {
        let cell = BODY[row]![c]!;
        if (cell === '.') continue;
        // Atordoado, os olhos viram dois riscos.
        if (this.stun > 0 && cell === 'E' && row === 6) cell = 'W';
        put((f > 0 ? c - 8 : 7 - c) + shear(up), -1 - up, PALETTE[cell]!);
      }
    }

    // Braço de galho: recua ao preparar e vem para a frente ao jogar.
    const angle = this.swing > 0 ? 0.3 : -0.35 - winding * 2;
    let hx = 0;
    let hy = 0;
    for (let i = 0; i <= 9; i++) {
      hx = Math.round(f * (3 + Math.cos(angle) * i)) + shear(12);
      hy = Math.round(-12 + Math.sin(angle) * i);
      put(hx, hy, '#5b3a2e');
    }
    if (winding > 0.15) drawBall((x, y, c) => put(x, y, c), hx, hy - 2);
    for (const b of this.balls) drawBall(plot, Math.round(b.x), groundY + Math.round(b.y));
  }
}

function drawBall(plot: Plot, x: number, y: number) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) === 4) continue;
      plot(x + dx, y + dy, dy === 2 || dx === -2 ? '#8b91a6' : '#f6f4ef');
    }
  }
}
