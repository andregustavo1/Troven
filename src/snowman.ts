import { ENTRY, between } from './entrance';
import { noise } from './flame';
import { Health } from './health';
import type { Plot } from './penguin';
import { TUNING, type Box, type Player } from './player';
import type { Combat } from './combat';
import { BOSS_LIFE, hasteAt, lifeAt } from './run';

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
const ATTACK_EVERY = 2.1;
/** Duas bolas por ataque: em sequência, com este intervalo, ou juntas, com a segunda mais alta e lenta. */
const PAIR = { again: 0.34, slower: 1.3, extra: 0.14 };
/** Pulinho rápido para longe de um golpe. Preparando o arremesso ou atordoado, ele não desvia. */
export const DODGE = { cooldown: 3, time: 0.3, speed: 230, height: 24, near: 42, notice: 0.17, reaction: 0.09 };
/** Névoa gélida que ele solta ao pular de quem chegou perto: raio, altura, quanto leva para se abrir e quanto dura. */
export const MIST = { radius: 38, height: 17, grow: 0.16, time: 1.3 };
const MIST_COLORS = ['#7fb8e8', '#a9d8f5', '#d3effc', '#ffffff'];
/** Velocidade andando e a distância que procura manter do alvo; ele muda de ideia de tempos em tempos. */
const WALK = { speed: 34, near: 75, far: 150 };
/** Congelamento, das bolas do aliado e da névoa: quanto atrasa quem o sofre e por quantos segundos. */
export const CHILL = { slow: 0.25, time: 3 };
/** Intervalo entre as bolas do aliado. */
const ALLY_EVERY = 3;
/** Quanto o congelamento puxa a cor para o azul. */
export const CHILL_TINT = 0.45;

/** Quem ameaça o boneco. */
export interface Rival { player: Player; combat: Combat }

export interface Ball { x: number; y: number; vx: number; vy: number; reflected: boolean; dead: boolean }

/** Primeiro chefe; na prática, se remonta depois de desmanchar e joga bolas de neve para praticar o parry. */
export class Snowman {
  x = 0;
  /** Para onde volta ao se remontar. */
  home = 0;
  /** Volta atual: mais vida e mais velocidade. */
  level = 0;
  health = new Health(BOSS_LIFE);
  /** Segundos de congelamento que restam; passa também quando ele se desmancha. */
  chill = 0;
  private vx = 0;
  /** Segundos desde que se desmanchou; negativo enquanto está de pé. */
  private down = -1;
  balls: Ball[] = [];
  private wait = 2;
  private stun = 0;
  private flash = 0;
  private tilt = 0;
  private tiltSpeed = 0;
  private swing = 0;
  /** Movimento do outro braço. */
  private swingBack = 0;
  /** Tempo até a segunda bola da sequência; zero sem nenhuma. */
  private second = 0;
  /** Tempo restante do desvio, para que lado, e espera até o próximo. */
  private dodge = 0;
  private dodgeSide: 1 | -1 = 1;
  private dodgeWait = 0;
  /** A névoa no ar: onde, há quanto tempo, e se já pegou o jogador. */
  private mist: { x: number; age: number; spent: boolean } | null = null;
  /** Desligado, joga uma bola só por ataque. */
  pair = true;
  /** Desligado, ele luta sem sair do lugar. */
  walks = true;
  /** Desligado, não se remonta depois de cair. */
  returns = true;
  private range = 120;
  private rangeLeft = 0;
  /** Fase do andar, em pulinhos; zero parado. */
  private stride = 0;
  private facing: 1 | -1 = -1;

  constructor(private random: () => number = Math.random) {}

  /** Segundos desde que começou a se montar em cena; negativo se já luta. */
  private birth = -1;

  /** Como nos outros chefes: nulo se já luta. Entrando, ninguém o acerta. */
  get entry() {
    return this.birth < 0 ? null : this.birth;
  }

  /** Entra em cena: uma bola rola até o lugar dele, a cabeça cai em cima e o chapéu por último. */
  arrive(side: 1 | -1) {
    this.reset();
    this.away = side;
    this.facing = -this.away as 1 | -1;
    this.birth = 0;
  }
  /** Lado de onde a bola vem: a parede mais perto. */
  private away: 1 | -1 = 1;

  /** Altura do pulinho do desvio. */
  private get up() {
    return this.dodge > 0 ? Math.sin((1 - this.dodge / DODGE.time) * Math.PI) * DODGE.height : 0;
  }

  /** No desvio, passa por cima dos outros. */
  get solid() {
    return this.alive && this.birth < 0 && this.dodge <= 0;
  }

  get box(): Box {
    return { x0: this.x - 7, x1: this.x + 7, y0: -HEIGHT - this.up, y1: -this.up };
  }

  get alive() {
    return this.down < 0;
  }

  /** Tira 2 de vida na cabeça e 1 no corpo; `power` é a força do empurrão. Nenhum golpe interrompe o ataque dele. */
  hit(direction: number, power: number, y: number): { critical: boolean; destroyed: boolean } {
    const critical = y + this.up < HEAD_Y;
    this.health.damage(critical ? 2 : 1);
    this.flash = 0.09;
    this.tiltSpeed += direction * power;
    this.vx = direction * power * 0.9;
    const destroyed = this.health.current === 0;
    if (destroyed) {
      this.down = 0;
      this.chill = this.second = this.dodge = 0;
    }
    return { critical, destroyed };
  }

  /** O jogador se teletransportou: se já preparava o arremesso, prepara de novo, do começo. */
  lose() {
    if (this.wait < WINDUP) this.wait = WINDUP;
  }

  /** Bola do aliado: tira 1 de vida e deixa mais lento de uma vez. */
  freeze(direction: number) {
    this.chill = CHILL.time;
    return this.hit(direction, 45, 0);
  }

  /** Preso no gelo, só a vida perdida continua a se mostrar. */
  hold(dt: number) {
    this.flash = 0;
    this.health.update(dt);
  }

  /** Volta inteiro para o lugar de origem. */
  reset() {
    this.health = new Health(lifeAt(BOSS_LIFE, this.level));
    this.x = this.home;
    this.down = -1;
    this.balls = [];
    this.vx = this.tilt = this.tiltSpeed = this.stun = this.swing = 0;
    this.wait = 2;
    this.stride = this.rangeLeft = 0;
    this.second = this.swingBack = this.dodge = this.dodgeWait = 0;
    this.chill = 0;
    this.mist = null;
    this.birth = -1;
  }

  /** Fora da luta. */
  hide() {
    this.reset();
    this.down = DOWN_TIME / 2;
  }

  /** Atordoado pelo contragolpe de um parry perfeito, sempre junto com o dano: perde o ataque que preparava e recomeça a contagem. */
  daze() {
    this.stun = STUN_TIME;
    this.wait = ATTACK_EVERY;
    this.swing = this.swingBack = this.second = this.dodge = 0;
  }

  /** Alguém chegou perto, ou uma lança vai alcançá-lo: para que lado pular? */
  private threat(rivals: readonly Rival[]): { away: 1 | -1; close: boolean } | null {
    for (const { player, combat: { spear } } of rivals) {
      const dx = this.x - player.x;
      const away = dx >= 0 ? 1 : -1;
      if (player.dead) continue;
      if (Math.abs(dx) < DODGE.near) return { away, close: true };
      const left = (this.x - spear.x) / (spear.vx || 1);
      const coming = spear.state === 'flying' && !spear.reflected && spear.age > DODGE.reaction && left > 0 && left < DODGE.notice;
      if (coming && spear.y + spear.vy * left > -HEIGHT - 12) return { away, close: false };
    }
    return null;
  }

  /** `rivals` são os que ele vigia para desviar. */
  step(dt: number, player: Player, width: number, ally: { x: number; box: Box } | null = null, rivals: readonly Rival[] = []): { hitPlayer: Ball | null; hitAlly: Ball | null; hitSelf: Ball | null; broken: Ball[]; tossed: boolean; rebuilding: boolean; dodged: boolean; misted: boolean; chilled: boolean } {
    let tossed = false;
    let misted = false;
    let dodged = false;
    let rebuilding = false;
    this.flash -= dt;
    this.health.update(dt);
    if (this.birth >= 0) {
      this.birth += dt;
      this.tiltSpeed += (-this.tilt * 260 - this.tiltSpeed * 9) * dt;
      this.tilt += this.tiltSpeed * dt;
      const { head, hat, end } = ENTRY.snowman;
      // Cada peça que pousa balança o corpo.
      for (const at of [head, hat]) if (this.birth >= at && this.birth - dt < at) this.tiltSpeed += at === head ? 75 : -45;
      if (this.birth >= end) {
        this.birth = -1;
        this.wait = 1.4;
      }
      return { hitPlayer: null, hitAlly: null, hitSelf: null, broken: [], tossed: false, rebuilding: false, dodged: false, misted: false, chilled: false };
    }
    // Sempre sobra espaço para o pinguim entre ele e a parede.
    const margin = 7 + TUNING.halfWidth * 2 + 2;
    this.vx *= Math.exp(-7 * dt);
    this.x = Math.max(margin, Math.min(width - margin, this.x + this.vx * dt));
    if (!this.alive) {
      // Sem volta, fica para sempre desmanchado.
      this.down = this.returns || this.down >= DOWN_TIME ? this.down + dt : Math.min(DOWN_TIME * 0.99, this.down + dt);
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
    const own = dt * (this.chill > 0 ? 1 - CHILL.slow : 1) * hasteAt(this.level);
    this.chill = Math.max(0, this.chill - dt);
    this.swing = Math.max(0, this.swing - own);
    this.swingBack = Math.max(0, this.swingBack - own);
    this.dodgeWait -= own;
    this.tiltSpeed += (-this.tilt * 260 - this.tiltSpeed * 9) * dt;
    this.tilt = Math.max(-7, Math.min(7, this.tilt + this.tiltSpeed * dt));

    if (this.stun > 0) this.stun -= dt;
    else if (this.alive && !player.dead) {
      // Ataca quem estiver mais perto.
      const target = ally && Math.abs(ally.x - this.x) < Math.abs(player.x - this.x) ? ally : player;
      this.facing = target.x > this.x ? 1 : -1;
      const room = (side: number) => (side > 0 ? width - margin - this.x : this.x - margin);
      if (this.dodge > 0) {
        this.x = Math.max(margin, Math.min(width - margin, this.x + this.dodgeSide * DODGE.speed * own));
        this.dodge -= own;
      } else if (this.dodgeWait <= 0 && this.wait > WINDUP && this.second <= 0) {
        const threat = this.threat(rivals);
        if (threat) {
          const { away, close } = threat;
          if (close) {
            this.mist = { x: this.x, age: 0, spent: false };
            misted = true;
          }
          // Encurralado, pula por cima de quem ataca.
          this.dodgeSide = room(away) > 40 ? away : -away as 1 | -1;
          this.dodge = DODGE.time;
          this.dodgeWait = DODGE.cooldown;
          this.stride = 0;
          dodged = true;
        }
      }
      // No ar não prepara o arremesso.
      if (this.dodge <= 0 || this.wait > WINDUP) this.wait -= own;
      if (this.walks && this.dodge <= 0) this.walk(own, target.x, margin, width - margin);
      const aim = () => (target === player ? player.y - (player.ducking ? AIM_DUCKING : AIM_STANDING) : (ally!.box.y0 + ally!.box.y1) / 2);
      if (this.wait <= 0) {
        this.wait = ATTACK_EVERY;
        this.swing = 0.15;
        this.balls.push(lob(this.x, this.facing, target.x, aim()));
        tossed = true;
        if (this.pair) {
          if (this.random() < 0.5) this.second = PAIR.again;
          else {
            this.swingBack = 0.15;
            this.balls.push(lob(this.x, this.facing, target.x, aim(), PAIR.slower, PAIR.extra));
          }
        }
      }
      if (this.second > 0 && !tossed) {
        this.second -= own;
        if (this.second <= 0) {
          this.second = 0;
          this.swingBack = 0.15;
          this.balls.push(lob(this.x, this.facing, target.x, aim()));
          tossed = true;
        }
      }
    }

    const chilled = this.spread(own, player);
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
    return { hitPlayer, hitSelf, hitAlly, broken, tossed, rebuilding, dodged, misted, chilled };
  }

  private get mistReach() {
    const { age } = this.mist!;
    return MIST.radius * Math.sin(Math.min(1, age / MIST.grow) * (Math.PI / 2));
  }

  /** A névoa se abre pelo chão e some; verdadeiro quando pega o jogador. É baixa: dá para pular por cima. */
  private spread(dt: number, player: Player): boolean {
    const { mist } = this;
    if (!mist) return false;
    mist.age += dt;
    if (mist.age >= MIST.time) this.mist = null;
    // No fim, já rala, não pega mais.
    if (mist.spent || player.dead || mist.age > MIST.time - 0.25) return false;
    const { x0, x1, y1 } = player.hurtbox;
    if (x1 < mist.x - this.mistReach || x0 > mist.x + this.mistReach || y1 < -MIST.height) return false;
    mist.spent = true;
    return true;
  }

  /** Vai na frente dos personagens, com falhas por onde eles aparecem. */
  drawMist(plot: Plot, groundY: number) {
    const { mist } = this;
    if (!mist) return;
    const { x, age } = mist;
    const reach = this.mistReach;
    const left = Math.min(1, (MIST.time - age) / 0.5);
    for (let u = -Math.ceil(reach); u <= reach; u++) {
      for (let v = 0; v < MIST.height + 5; v++) {
        // Rolos que se afastam do meio e sobem devagar.
        const puff = noise((Math.abs(u) - age * 26) / 6, (v - age * 7) / 4.5);
        const body = (1 - (u / (reach + 1)) ** 4) * (1 - v / (MIST.height + 5)) * left;
        const thick = body * 1.15 + puff * 0.8 - 0.72;
        if (thick <= 0 || (thick < 0.3 && (u + v) % 2)) continue;
        plot(Math.round(x) + u, groundY - 1 - v, MIST_COLORS[thick > 0.62 ? 3 : thick > 0.42 ? 2 : thick > 0.2 ? 1 : 0]!);
      }
    }
  }

  /** Anda aos pulinhos para perto ou longe do alvo; para preparar o arremesso, fica no lugar. */
  private walk(dt: number, target: number, min: number, max: number) {
    this.rangeLeft -= dt;
    if (this.rangeLeft <= 0) {
      this.rangeLeft = 0.8 + Math.random() * 1.4;
      this.range = WALK.near + Math.random() * (WALK.far - WALK.near);
    }
    const gap = Math.abs(target - this.x);
    const way = Math.abs(gap - this.range) < 4 ? 0 : gap > this.range ? this.facing : -this.facing;
    const next = Math.max(min, Math.min(max, this.x + way * WALK.speed * dt));
    // Termina o pulinho antes de parar.
    if (this.wait > WINDUP && next !== this.x) {
      this.x = next;
      this.stride += dt / 0.32;
    } else if (this.stride % 1) this.stride = this.stride % 1 + dt / 0.32 >= 1 ? 0 : this.stride + dt / 0.32;
  }

  /** Parry perfeito: a bola volta em linha reta para o boneco. */
  reflect(ball: Ball) {
    sendBack(ball, this.x);
    // A que acertou um aliado já tinha saído da lista.
    ball.dead = false;
    if (!this.balls.includes(ball)) this.balls.push(ball);
  }

  private drawEntry(plot: Plot, groundY: number) {
    const { birth: t, away } = this;
    const { roll, head, hat, arms } = ENTRY.snowman;
    if (t < roll) {
      // Vem rolando e engordando, com um risco que mostra o giro.
      const k = t / roll;
      const x = this.home + away * 92 * (1 - k) ** 1.4;
      const r = 3 + k * 5;
      const y = groundY - r - Math.abs(Math.sin(k * Math.PI * 3)) * 7 * (1 - k);
      const spin = (x / r) * 1;
      for (let dy = -Math.ceil(r); dy <= r; dy++) for (let dx = -Math.ceil(r); dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r + 1) continue;
        const [a, b] = [dx * Math.cos(spin) + dy * Math.sin(spin), dy * Math.cos(spin) - dx * Math.sin(spin)];
        plot(Math.round(x + dx), Math.round(y + dy), (Math.abs(a) < 1 && b < -r * 0.2) || (a > r * 0.3 && Math.abs(b) < 1) ? PALETTE.G! : dx + dy < r * 0.7 ? PALETTE.W! : PALETTE.G!);
      }
      return;
    }
    const drop = (from: number, to: number, high: number) => Math.round(high * (1 - between(t, from, to) ** 2));
    drawSnowman(plot, groundY, {
      x: this.x, facing: this.facing, tilt: this.tilt, melt: 0, swing: 0, flash: false, stun: 0, chill: false, ally: false,
      winding: between(t, arms, arms + 0.12) * (1 - between(t, arms + 0.3, arms + 0.45)),
      built: { head: t < roll + 0.05 ? null : drop(roll + 0.05, head, 190), hat: t < head ? null : drop(head, hat, 150), arms: t >= arms, sway: Math.round(Math.sin((t - head) * 13) * 5 * (1 - between(t, head, hat))) },
    });
  }

  draw(plot: Plot, groundY: number) {
    if (this.birth >= 0) {
      this.drawEntry(plot, groundY);
      return;
    }
    const melt = this.alive ? 0 : Math.min(1, this.down / MELT, Math.max(0, DOWN_TIME + MELT - this.down) / MELT);
    // Um pulinho por passo, balançando para um lado e para o outro.
    const hop = this.alive ? Math.sin((this.stride % 1) * Math.PI) : 0;
    // Quem não volta some depois de um instante.
    const visible = this.alive || this.returns || this.down < 1.2 || this.down >= DOWN_TIME;
    if (visible) drawSnowman(plot, groundY - Math.round(hop * 2 + this.up), {
      x: this.x, facing: this.facing, tilt: this.tilt - (this.dodge > 0 ? this.dodgeSide * 4 : 0) + hop * (Math.floor(this.stride) % 2 ? 1.3 : -1.3), melt, swing: this.swing, flash: this.flash > 0, stun: this.stun, chill: this.chill > 0, ally: false,
      winding: this.alive && this.stun <= 0 && this.wait < WINDUP ? 1 - this.wait / WINDUP : 0,
      swingBack: this.swingBack, ready: this.second > 0,
    });
    for (const b of this.balls) drawBall(plot, Math.round(b.x), groundY + Math.round(b.y));
  }

  barX(width: number) {
    return this.health.barX(this.x, width);
  }

  get barTop() {
    return -HEIGHT - 13 - Math.round(this.up);
  }

  drawBar(plot: Plot, groundY: number, width: number) {
    if (this.alive && this.birth < 0) this.health.draw(plot, this.barX(width), groundY + this.barTop, 'boss');
  }

  /** Os pontos do corpo agora, com o chão em y = 0. */
  ashes(): { x: number; y: number; color: string }[] {
    const points: { x: number; y: number; color: string }[] = [];
    this.draw((x, y, color) => points.push({ x, y, color }), 0);
    return points;
  }
}

/** Quem o aliado ataca. */
export interface Target { x: number; alive: boolean; box: Box; entry?: number | null }
/** De pé e já lutando. */
const ready = (e: Target) => e.alive && (e.entry ?? null) === null;

/** Boneco aliado: 1 de vida; joga bolas que empurram e congelam o inimigo. */
export class Ally {
  balls: Ball[] = [];
  /** Já se desmanchou: só restam as bolas que tinha jogado, que seguem até o alvo. */
  gone = false;
  private wait = 1;
  private swing = 0;
  private age = 0;
  private facing: 1 | -1 = 1;

  constructor(public x: number) {}

  get box(): Box {
    return { x0: this.x - 7, x1: this.x + 7, y0: -HEIGHT, y1: 0 };
  }

  /** Desmancha-se; as bolas que voltavam para ele perdem o alvo. */
  crumble() {
    this.gone = true;
    this.balls = this.balls.filter((b) => !b.reflected);
  }

  /** Parry perfeito contra uma bola: ela volta em linha reta para este boneco. */
  reflect(ball: Ball) {
    if (this.gone) return;
    sendBack(ball, this.x);
    this.balls.push(ball);
  }

  step<T extends Target>(dt: number, enemies: readonly T[], width: number): { hitEnemy: { ball: Ball; target: T }[]; hitSelf: Ball | null; broken: Ball[]; tossed: boolean } {
    let tossed = false;
    this.age += dt;
    this.swing = Math.max(0, this.swing - dt);
    const far = (e: Target) => (ready(e) ? 0 : 1e6) + Math.abs(e.x - this.x);
    const enemy = enemies.reduce((a, b) => (far(b) < far(a) ? b : a));
    this.facing = enemy.x > this.x ? 1 : -1;
    // Sem inimigo de pé, espera com a próxima bola quase pronta.
    if (ready(enemy) || this.wait > WINDUP) this.wait -= dt;
    if (this.wait <= 0 && !this.gone) {
      this.wait = ALLY_EVERY;
      this.swing = 0.15;
      this.balls.push(lob(this.x, this.facing, enemy.x, (enemy.box.y0 + enemy.box.y1) / 2));
      tossed = true;
    }
    const hitEnemy: { ball: Ball; target: T }[] = [];
    let hitSelf: Ball | null = null;
    const broken: Ball[] = [];
    this.balls = this.balls.filter((b) => {
      b.vy += (b.reflected ? 0 : BALL_GRAVITY) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const target = b.reflected ? undefined : enemies.find((e) => ready(e) && inside(b, e.box));
      if (b.reflected && inside(b, this.box)) hitSelf = b;
      else if (target) hitEnemy.push({ ball: b, target });
      else if (b.y > -2 || b.x < -10 || b.x > width + 10) broken.push(b);
      else return true;
      return false;
    });
    return { hitEnemy, hitSelf, broken, tossed };
  }

  draw(plot: Plot, groundY: number) {
    if (!this.gone) drawSnowman(plot, groundY, {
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

/** Bola jogada da altura do braço para chegar no ponto pedido; mais lenta, vai mais alto. */
function lob(from: number, facing: number, tx: number, ty: number, slower = 1, extra = 0): Ball {
  const x = from + facing * 8;
  const y = -20;
  const dx = tx - x;
  const dy = ty - y;
  const time = Math.max(0.1, Math.hypot(dx, dy) / 200) * slower + extra;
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
  /** Ainda se montando: a que altura estão a cabeça e o chapéu (nulo: ainda não vieram), e se já tem braços. */
  built?: { head: number | null; hat: number | null; arms: boolean; sway: number };
  /** O outro braço: acabou de jogar, ou ainda segura a segunda bola. Só o inimigo tem os dois. */
  swingBack?: number;
  ready?: boolean;
  /** O aliado usa cachecol e fita vermelhos, para não confundir com o inimigo. */
  ally: boolean;
}

const RED = '#d8434e';

/** Aproxima uma cor do azul de gelo. */
export function frost(color: string, amount: number): string {
  if (!amount) return color;
  const ice = [70, 150, 240];
  const mixed = ice.map((c, i) => Math.round(parseInt(color.slice(1 + i * 2, 3 + i * 2), 16) * (1 - amount) + c * amount));
  return `rgb(${mixed.join()})`;
}

/** Estrelinhas girando em volta da cabeça de quem está atordoado. */
export function drawStars(plot: Plot, cx: number, cy: number, stun: number) {
  for (let i = 0; i < 3; i++) {
    const a = stun * 22 + (i * Math.PI * 2) / 3;
    const x = cx + Math.round(Math.cos(a) * 10);
    const y = cy + Math.round(Math.sin(a) * 3);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) plot(x + dx, y + dy, dx || dy ? '#ffd25a' : '#ffffff');
  }
}

export function drawSnowman(plot: Plot, groundY: number, pose: Pose) {
  const { facing: f, melt, winding, stun, ally, built } = pose;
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
      let [lift, sway] = [0, 0];
      if (built && row < 12) {
        const high = row < HAT_ROWS ? built.hat : built.head;
        if (high === null) continue;
        lift = high;
        if (row < HAT_ROWS) sway = built.sway;
        else if (cell === 'E' || cell === 'O') if (!built.arms) cell = 'W';
      }
      if (melt > 0.3 && up < trunk) cell = up ? 'W' : 'G';
      // Atordoado, os olhos viram dois riscos.
      if (stun > 0 && cell === 'E' && row === 6) cell = 'W';
      const red = ally && (cell === 'R' || (melt <= 0.3 && (row === 10 || row === 11 || (row > 11 && row < 15 && (c === 9 || c === 10)))));
      put((f > 0 ? c - 8 : 7 - c) + shear(up) + sway, -1 - up - lift, red ? RED : PALETTE[cell]!);
    }
  }
  if (melt || (built && !built.arms)) return;
  if (stun > 0) {
    drawStars(plot, ox + shear(20), groundY - 20, stun);
  }

  // Braço de galho: recua ao preparar e vem para a frente ao jogar.
  const angle = pose.swing > 0 ? 0.3 : -0.35 - winding * 2;
  const arm = (from: number, side: number, a: number, ball: boolean) => {
    let hx = 0;
    let hy = 0;
    for (let i = 0; i <= 9; i++) {
      hx = Math.round(f * (from + side * Math.cos(a) * i)) + shear(12);
      hy = Math.round(-12 + Math.sin(a) * i);
      put(hx, hy, '#5b3a2e');
    }
    if (ball) drawBall((x, y, c) => put(x, y, c), hx, hy - 2);
  };
  if (ally) {
    arm(3, 1, angle, winding > 0.15);
    return;
  }
  // O inimigo ergue os dois, um de cada lado, cada um com a sua bola.
  const raise = -0.35 - Math.max(winding, pose.ready ? 1 : 0) * 0.95;
  if ((pose.swingBack ?? 0) > 0) arm(-3, 1, -0.6, false);
  else arm(-4, -1, raise, winding > 0.15 || !!pose.ready);
  arm(4, 1, pose.swing > 0 ? 0.3 : -0.35 - winding * 0.95, winding > 0.15);
}

function drawBall(plot: Plot, x: number, y: number) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) === 4) continue;
      plot(x + dx, y + dy, dy === 2 || dx === -2 ? '#8b91a6' : '#f6f4ef');
    }
  }
}
