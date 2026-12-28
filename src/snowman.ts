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
 * Altura do corpo em que ele mira ao jogar. Em pé, é alta o bastante para a bola passar por cima
 * de quem se abaixa depois do arremesso.
 */
const AIM_STANDING = 20;
const AIM_DUCKING = 7;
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
/** Congelamento: quanto atrasa o inimigo. */
export const CHILL = { slow: 0.25 };
/** Intervalo entre as bolas do aliado. */
const ALLY_EVERY = 3;
/** Quanto o congelamento puxa a cor para o azul. */
const CHILL_TINT = 0.45;

export interface Ball { x: number; y: number; vx: number; vy: number; reflected: boolean; dead: boolean }

/** Inimigo de treino: 3 de vida, se remonta depois de desmanchar e joga bolas de neve para praticar o parry. */
export class Snowman {
  x = 0;
  /** Para onde volta ao se remontar. */
  home = 0;
  health = new Health(3);
  /** Congelado por uma bola do aliado; passa quando ele se desmancha. */
  chill = false;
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
    if (destroyed) {
      this.down = 0;
      this.chill = false;
    }
    return { critical, destroyed };
  }

  /** Bola do aliado: tira 1 de vida e deixa mais lento de uma vez. */
  freeze(direction: number) {
    this.chill = true;
    return this.hit(direction, 45, 0);
  }

  /** Volta inteiro para o lugar de origem. */
  reset() {
    this.health.refill();
    this.x = this.home;
    this.down = -1;
    this.balls = [];
    this.vx = this.tilt = this.tiltSpeed = this.stun = this.swing = 0;
    this.wait = 2.5;
    this.chill = false;
  }

  /** Atordoado ao levar um crítico ou o contragolpe de um parry perfeito, sempre junto com o dano: perde o ataque que preparava e recomeça a contagem. */
  daze() {
    this.stun = STUN_TIME;
    this.wait = ATTACK_EVERY;
    this.swing = 0;
  }

  step(dt: number, player: Player, width: number, ally: Ally | null = null): { hitPlayer: Ball | null; hitAlly: Ball | null; hitSelf: Ball | null; broken: Ball[]; tossed: boolean; rebuilding: boolean } {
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
    // O congelamento atrasa tudo o que é dele: os ataques e as bolas, inclusive as que já estão no ar.
    const own = dt * (this.chill ? 1 - CHILL.slow : 1);
    this.swing = Math.max(0, this.swing - own);
    this.tiltSpeed += (-this.tilt * 260 - this.tiltSpeed * 9) * dt;
    this.tilt = Math.max(-7, Math.min(7, this.tilt + this.tiltSpeed * dt));

    if (this.stun > 0) this.stun -= dt;
    else if (this.alive && !player.dead) {
      // Ataca quem estiver mais perto.
      const target = ally && Math.abs(ally.x - this.x) < Math.abs(player.x - this.x) ? ally : player;
      this.facing = target.x > this.x ? 1 : -1;
      this.wait -= own;
      if (this.wait <= 0) {
        this.wait = ATTACK_EVERY;
        this.swing = 0.15;
        const aim = target === player ? player.y - (player.ducking ? AIM_DUCKING : AIM_STANDING) : -12;
        this.balls.push(lob(this.x, this.facing, target.x, aim));
        tossed = true;
      }
    }

    let hitPlayer: Ball | null = null;
    let hitSelf: Ball | null = null;
    let hitAlly: Ball | null = null;
    const broken: Ball[] = [];
    // Quem recebeu a bola no passo anterior pode tê-la destruído (parry ou golpe).
    this.balls = this.balls.filter((b) => !b.dead);
    for (const b of this.balls) {
      // Devolvida, a bola já é do pinguim.
      const time = b.reflected ? dt : own;
      b.vy += (b.reflected ? 0 : BALL_GRAVITY) * time;
      b.x += b.vx * time;
      b.y += b.vy * time;
      const { x0, x1, y0, y1 } = this.box;
      if (b.reflected && this.alive && b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) {
        hitSelf = b;
        this.daze();
      }
      else if (!b.reflected && !player.dead && Math.abs(b.x - player.x) < 9 && b.y > player.y - player.height - 2 && b.y < player.y + 1) hitPlayer = b;
      else if (!b.reflected && ally && !hitAlly && inside(b, ally.box)) hitAlly = b;
      else if (b.y > -2 || b.x < -10 || b.x > width + 10 || b.y < -600) broken.push(b);
      else continue;
      if (b !== hitPlayer) b.dead = true;
    }
    this.balls = this.balls.filter((b) => !b.dead);
    return { hitPlayer, hitSelf, hitAlly, broken, tossed, rebuilding };
  }

  /** Parry perfeito: a bola volta em linha reta para o boneco. */
  reflect(ball: Ball) {
    sendBack(ball, this.x);
  }

  draw(plot: Plot, groundY: number) {
    const melt = this.alive ? 0 : Math.min(1, this.down / MELT, Math.max(0, DOWN_TIME + MELT - this.down) / MELT);
    drawSnowman(plot, groundY, {
      x: this.x, facing: this.facing, tilt: this.tilt, melt, swing: this.swing, flash: this.flash > 0, stun: this.stun, chill: this.chill, ally: false,
      winding: this.alive && this.stun <= 0 && this.wait < WINDUP ? 1 - this.wait / WINDUP : 0,
    });
    for (const b of this.balls) drawBall(plot, Math.round(b.x), groundY + Math.round(b.y));
    if (!melt) this.health.draw(plot, this.x, groundY - HEIGHT - 12);
  }
}

/** Quem o aliado ataca. */
export interface Target { x: number; alive: boolean; box: Box }

/** Boneco aliado: 1 de vida; joga bolas que empurram e congelam o inimigo. */
export class Ally {
  balls: Ball[] = [];
  private wait = 1;
  private swing = 0;
  private age = 0;
  private facing: 1 | -1 = 1;

  constructor(public x: number) {}

  get box(): Box {
    return { x0: this.x - 7, x1: this.x + 7, y0: -HEIGHT, y1: 0 };
  }

  /** Parry perfeito contra uma bola: ela volta em linha reta para este boneco. */
  reflect(ball: Ball) {
    sendBack(ball, this.x);
    this.balls.push(ball);
  }

  step(dt: number, enemy: Target, width: number): { hitEnemy: Ball[]; hitSelf: Ball | null; broken: Ball[]; tossed: boolean } {
    let tossed = false;
    this.age += dt;
    this.swing = Math.max(0, this.swing - dt);
    this.facing = enemy.x > this.x ? 1 : -1;
    // Sem inimigo de pé, espera com a próxima bola quase pronta.
    if (enemy.alive || this.wait > WINDUP) this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = ALLY_EVERY;
      this.swing = 0.15;
      this.balls.push(lob(this.x, this.facing, enemy.x, (enemy.box.y0 + enemy.box.y1) / 2));
      tossed = true;
    }
    const hitEnemy: Ball[] = [];
    let hitSelf: Ball | null = null;
    const broken: Ball[] = [];
    this.balls = this.balls.filter((b) => {
      b.vy += (b.reflected ? 0 : BALL_GRAVITY) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.reflected && inside(b, this.box)) hitSelf = b;
      else if (!b.reflected && enemy.alive && inside(b, enemy.box)) hitEnemy.push(b);
      else if (b.y > -2 || b.x < -10 || b.x > width + 10) broken.push(b);
      else return true;
      return false;
    });
    return { hitEnemy, hitSelf, broken, tossed };
  }

  draw(plot: Plot, groundY: number) {
    drawSnowman(plot, groundY, {
      x: this.x, facing: this.facing, tilt: 0, melt: Math.max(0, 1 - this.age / MELT), swing: this.swing, flash: false, stun: 0, chill: false, ally: true,
      winding: this.wait < WINDUP ? 1 - Math.max(0, this.wait) / WINDUP : 0,
    });
    for (const b of this.balls) drawBall(plot, Math.round(b.x), groundY + Math.round(b.y));
  }
}

function sendBack(ball: Ball, x: number) {
  const dx = x - ball.x;
  const dy = -9 - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * 420;
  ball.vy = (dy / d) * 420;
  ball.reflected = true;
}

const inside = (b: Ball, { x0, x1, y0, y1 }: Box) => b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1;

/** Bola jogada da altura do braço para chegar no ponto pedido. */
function lob(from: number, facing: number, tx: number, ty: number): Ball {
  const x = from + facing * 8;
  const y = -20;
  const dx = tx - x;
  const dy = ty - y;
  const time = Math.max(0.1, Math.hypot(dx, dy) / 200);
  return { x, y, vx: dx / time, vy: dy / time - (BALL_GRAVITY * time) / 2, reflected: false, dead: false };
}

interface Pose {
  x: number;
  facing: 1 | -1;
  tilt: number;
  /** 0 inteiro, 1 desmanchado num montinho com o chapéu por cima. */
  melt: number;
  /** 0 a 1 enquanto prepara o arremesso. */
  winding: number;
  swing: number;
  flash: boolean;
  stun: number;
  chill: boolean;
  /** O aliado usa cachecol e fita vermelhos, para não confundir com o inimigo. */
  ally: boolean;
}

const RED = '#d8434e';

/** Aproxima uma cor do azul de gelo. */
function frost(color: string, amount: number): string {
  if (!amount) return color;
  const ice = [70, 150, 240];
  const mixed = ice.map((c, i) => Math.round(parseInt(color.slice(1 + i * 2, 3 + i * 2), 16) * (1 - amount) + c * amount));
  return `rgb(${mixed.join()})`;
}

export function drawSnowman(plot: Plot, groundY: number, pose: Pose) {
  const { facing: f, melt, winding, stun, ally } = pose;
  const ox = Math.round(pose.x);
  const trunk = Math.round((HEIGHT - HAT_ROWS) * (1 - melt * 0.78));
  const bend = pose.tilt - winding * 1.5 * f;
  const shear = (up: number) => Math.round((bend * up) / HEIGHT);
  const put: Plot = (x, y, color) => plot(ox + x, groundY + y, pose.flash ? '#e0525a' : frost(color, pose.chill ? CHILL_TINT : 0));

  for (let up = 0; up < trunk + HAT_ROWS; up++) {
    const row = up < trunk
      ? HEIGHT - 1 - Math.floor(((up + 0.5) / trunk) * (HEIGHT - HAT_ROWS))
      : HAT_ROWS - 1 - (up - trunk);
    for (let c = 0; c < 16; c++) {
      let cell = BODY[row]![c]!;
      if (cell === '.') continue;
      if (melt > 0.3 && up < trunk) cell = up ? 'W' : 'G';
      // Atordoado, os olhos viram dois riscos.
      if (stun > 0 && cell === 'E' && row === 6) cell = 'W';
      const red = ally && (cell === 'R' || (melt <= 0.3 && (row === 10 || row === 11 || (row > 11 && row < 15 && (c === 9 || c === 10)))));
      put((f > 0 ? c - 8 : 7 - c) + shear(up), -1 - up, red ? RED : PALETTE[cell]!);
    }
  }
  if (melt) return;
  if (stun > 0) {
    // Estrelinhas girando em volta da cabeça.
    for (let i = 0; i < 3; i++) {
      const a = stun * 22 + (i * Math.PI * 2) / 3;
      const x = ox + shear(20) + Math.round(Math.cos(a) * 10);
      const y = groundY - 20 + Math.round(Math.sin(a) * 3);
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) plot(x + dx, y + dy, dx || dy ? '#ffd25a' : '#ffffff');
    }
  }

  // Braço de galho: recua ao preparar e vem para a frente ao jogar.
  const angle = pose.swing > 0 ? 0.3 : -0.35 - winding * 2;
  let hx = 0;
  let hy = 0;
  for (let i = 0; i <= 9; i++) {
    hx = Math.round(f * (3 + Math.cos(angle) * i)) + shear(12);
    hy = Math.round(-12 + Math.sin(angle) * i);
    put(hx, hy, '#5b3a2e');
  }
  if (winding > 0.15) drawBall((x, y, c) => put(x, y, c), hx, hy - 2);
}

function drawBall(plot: Plot, x: number, y: number) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) === 4) continue;
      plot(x + dx, y + dy, dy === 2 || dx === -2 ? '#8b91a6' : '#f6f4ef');
    }
  }
}
