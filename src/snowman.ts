import { Health } from './health';
import type { Plot } from './penguin';
import { TUNING, type Box, type Player } from './player';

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
const BALL_GRAVITY = 110;
/**
 * Alturas de saída e de alvo da bola. A alta acerta quem está de pé e passa por cima de quem se
 * abaixa; a rasteira acerta os dois e pede um pulo ou parry.
 */
const HIGH = { from: 20, aim: 20 };
const LOW = { from: 8, aim: 8 };
/** Tempo para o boneco perceber que o pinguim se abaixou ou se levantou. */
const NOTICE = 0.25;
const WINDUP = 0.55;
const HAT_ROWS = 4;
/** Golpes acima desta altura pegam na cabeça. */
const HEAD_Y = -13;
/** Tempo desmanchado antes de se montar de novo, e quanto dura cada transição. */
const DOWN_TIME = 3;
const MELT = 0.3;
const STUN_TIME = 0.2;
/** Intervalo entre os ataques. */
const ATTACK_EVERY = 2.6;

export interface Ball { x: number; y: number; vx: number; vy: number; reflected: boolean; dead: boolean }

/** Inimigo de treino: 3 de vida, se remonta depois de desmanchar e joga bolas de neve para praticar o parry. */
export class Snowman {
  x = 0;
  /** Para onde volta ao se remontar. */
  home = 0;
  health = new Health(3);
  private vx = 0;
  /** Segundos desde que se desmanchou; negativo enquanto está de pé. */
  private down = -1;
  balls: Ball[] = [];
  private wait = 2.5;
  private stun = 0;
  private flash = 0;
  private tilt = 0;
  private tiltSpeed = 0;
  private swing = 0;
  private facing: 1 | -1 = -1;
  /** Percebeu o pinguim abaixado e vai jogar rasteiro. */
  low = false;
  private unnoticed = 0;

  get box(): Box {
    return { x0: this.x - 7, x1: this.x + 7, y0: -HEIGHT, y1: 0 };
  }

  get alive() {
    return this.down < 0;
  }

  /** Tira 2 de vida na cabeça e 1 no corpo; `power` é a força do empurrão. */
  hit(direction: number, power: number, y: number): { critical: boolean; destroyed: boolean } {
    const critical = y < HEAD_Y;
    this.health.damage(critical ? 2 : 1);
    if (critical) this.daze();
    this.flash = 0.09;
    this.tiltSpeed += direction * power;
    this.vx = direction * power * 0.9;
    const destroyed = this.health.current === 0;
    if (destroyed) this.down = 0;
    return { critical, destroyed };
  }

  /** Volta inteiro para o lugar de origem. */
  reset() {
    this.health.refill();
    this.x = this.home;
    this.down = -1;
    this.balls = [];
    this.vx = this.tilt = this.tiltSpeed = this.stun = this.swing = 0;
    this.wait = 2.5;
    this.low = false;
    this.unnoticed = 0;
  }

  /** Atordoado por um crítico ou parry perfeito: perde o ataque que preparava e recomeça a contagem. */
  daze() {
    this.stun = STUN_TIME;
    this.wait = ATTACK_EVERY;
    this.swing = 0;
  }

  step(dt: number, player: Player, width: number): { hitPlayer: Ball | null; hitSelf: Ball | null; broken: Ball[]; tossed: boolean; rebuilding: boolean } {
    let tossed = false;
    let rebuilding = false;
    this.flash -= dt;
    this.health.update(dt);
    // Sempre sobra espaço para o pinguim entre ele e a parede.
    const margin = 7 + TUNING.halfWidth * 2 + 2;
    this.vx *= Math.exp(-7 * dt);
    this.x = Math.max(margin, Math.min(width - margin, this.x + this.vx * dt));
    if (!this.alive) {
      this.down += dt;
      if (this.down < DOWN_TIME) this.vx *= 0.9;
      else if (this.down - dt < DOWN_TIME) {
        // Não se remonta em cima do pinguim.
        this.x = this.home;
        if (Math.abs(player.x - this.home) < 20) this.down -= dt;
        else {
          this.health.refill();
          rebuilding = true;
        }
      } else if (this.down > DOWN_TIME + MELT) {
        this.down = -1;
        this.wait = 1.8;
        this.stun = 0;
      }
    }
    this.swing = Math.max(0, this.swing - dt);
    this.tiltSpeed += (-this.tilt * 260 - this.tiltSpeed * 9) * dt;
    this.tilt = Math.max(-7, Math.min(7, this.tilt + this.tiltSpeed * dt));

    if (this.stun > 0) this.stun -= dt;
    else if (this.alive && !player.dead) {
      this.facing = player.x > this.x ? 1 : -1;
      this.unnoticed = player.ducking === this.low ? 0 : this.unnoticed + dt;
      if (this.unnoticed >= NOTICE) {
        this.low = player.ducking;
        this.unnoticed = 0;
      }
      this.wait -= dt;
      if (this.wait <= 0) {
        this.wait = ATTACK_EVERY;
        this.swing = 0.15;
        this.balls.push(this.toss(player));
        tossed = true;
      }
    }

    let hitPlayer: Ball | null = null;
    let hitSelf: Ball | null = null;
    const broken: Ball[] = [];
    // Quem recebeu a bola no passo anterior pode tê-la destruído (parry ou golpe).
    this.balls = this.balls.filter((b) => !b.dead);
    for (const b of this.balls) {
      b.vy += (b.reflected ? 0 : BALL_GRAVITY) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const { x0, x1, y0, y1 } = this.box;
      if (b.reflected && this.alive && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) hitSelf = b;
      else if (!b.reflected && !player.dead && Math.abs(b.x - player.x) < 9 && b.y > player.y - player.height - 2 && b.y < player.y + 1) hitPlayer = b;
      else if (b.y > -2 || b.x < -10 || b.x > width + 10 || b.y < -600) broken.push(b);
      else continue;
      if (b !== hitPlayer) b.dead = true;
    }
    this.balls = this.balls.filter((b) => !b.dead);
    return { hitPlayer, hitSelf, broken, tossed, rebuilding };
  }

  /** Parry perfeito: a bola volta em linha reta para o boneco. */
  reflect(ball: Ball) {
    const dx = this.x - ball.x;
    const dy = -9 - ball.y;
    const d = Math.hypot(dx, dy) || 1;
    ball.vx = (dx / d) * 420;
    ball.vy = (dy / d) * 420;
    ball.reflected = true;
  }

  private toss(player: Player): Ball {
    const x = this.x + this.facing * 8;
    const throwing = this.low ? LOW : HIGH;
    const y = -throwing.from;
    const dx = player.x - x;
    const dy = player.y - throwing.aim - y;
    const time = Math.max(0.1, Math.hypot(dx, dy) / 200);
    return { x, y, vx: dx / time, vy: dy / time - (BALL_GRAVITY * time) / 2, reflected: false, dead: false };
  }

  draw(plot: Plot, groundY: number) {
    const f = this.facing;
    const ox = Math.round(this.x);
    // Desmanchado: o corpo vira um montinho, com o chapéu por cima.
    const melt = this.alive ? 0 : Math.min(1, this.down / MELT, Math.max(0, DOWN_TIME + MELT - this.down) / MELT);
    const trunk = Math.round((HEIGHT - HAT_ROWS) * (1 - melt * 0.78));
    const winding = this.alive && this.stun <= 0 && this.wait < WINDUP ? 1 - this.wait / WINDUP : 0;
    const bend = this.tilt - winding * 1.5 * f;
    const shear = (up: number) => Math.round((bend * up) / HEIGHT);
    const put: Plot = (x, y, color) => plot(ox + x, groundY + y, this.flash > 0 ? '#e0525a' : color);

    for (let up = 0; up < trunk + HAT_ROWS; up++) {
      const row = up < trunk
        ? HEIGHT - 1 - Math.floor(((up + 0.5) / trunk) * (HEIGHT - HAT_ROWS))
        : HAT_ROWS - 1 - (up - trunk);
      for (let c = 0; c < 16; c++) {
        let cell = BODY[row]![c]!;
        if (cell === '.') continue;
        if (melt > 0.3 && up < trunk) cell = up ? 'W' : 'G';
        // Atordoado, os olhos viram dois riscos.
        if (this.stun > 0 && cell === 'E' && row === 6) cell = 'W';
        put((f > 0 ? c - 8 : 7 - c) + shear(up), -1 - up, PALETTE[cell]!);
      }
    }

    for (const b of this.balls) drawBall(plot, Math.round(b.x), groundY + Math.round(b.y));
    if (melt) return;
    this.health.draw(plot, this.x, groundY - HEIGHT - 12);
    if (this.stun > 0) {
      // Estrelinhas girando em volta da cabeça.
      for (let i = 0; i < 3; i++) {
        const a = this.stun * 22 + (i * Math.PI * 2) / 3;
        const x = ox + shear(20) + Math.round(Math.cos(a) * 10);
        const y = groundY - 20 + Math.round(Math.sin(a) * 3);
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) plot(x + dx, y + dy, dx || dy ? '#ffd25a' : '#ffffff');
      }
    }

    // Braço de galho: recua ao preparar e vem para a frente ao jogar.
    // Para a rasteira, o braço desce em vez de subir.
    const angle = this.swing > 0 ? 0.3 : -0.35 + winding * (this.low ? 1.35 : -2);
    let hx = 0;
    let hy = 0;
    for (let i = 0; i <= 9; i++) {
      hx = Math.round(f * (3 + Math.cos(angle) * i)) + shear(12);
      hy = Math.round(-12 + Math.sin(angle) * i);
      put(hx, hy, '#5b3a2e');
    }
    if (winding > 0.15) drawBall((x, y, c) => put(x, y, c), hx, hy - 2);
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
