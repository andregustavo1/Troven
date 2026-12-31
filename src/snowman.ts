import { damageOf, type Foe } from './damage';
import { Health, STUN } from './health';
import { warning } from './pace';
import type { Plot } from './penguin';
import { TUNING, touches, type Box, type Mass, type Player } from './player';

/** O boneco de neve: anda até o pinguim e bate com o galho, o único ataque dele. */
export const SNOWMAN = {
  life: 20,
  speed: 34,
  /** Peso em pinguins, e quanto a neve o segura quando é empurrado. */
  mass: 2.2,
  friction: 7,
  /** Até onde o golpe chega, a partir do meio dele, e até que altura; o pulo passa por cima. */
  reach: 25,
  high: 22,
  /** Distância do meio dele ao do pinguim em que para de andar e prepara o golpe. */
  range: 28,
  /** O golpe: quanto dura e o trecho em que acerta. O aviso antes dele é sorteado (`pace.ts`). */
  swing: 0.14,
  hitFrom: 0.06,
  /** Parado depois de bater: a hora de revidar. */
  recover: 0.7,
  /** Desmanchado, quanto espera para se montar de novo. */
  down: 3,
};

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
const HAT_ROWS = 4;
/** Daqui para cima é a cabeça, o ponto fraco dele. */
const HEAD_Y = -13;
/** Quanto dura desmanchar-se e montar-se. */
const MELT = 0.3;
/** Galho do golpe: ângulo em descanso, erguido para trás e no fim da batida, e quanto ele se estica. */
const ARM = { rest: -0.35, raised: -1.8, low: 0.55, length: 9, extra: 8 };

type State = 'walk' | 'warn' | 'swing' | 'recover';

export interface SnowmanStep {
  /** Acabou de erguer o galho, de bater ou de se montar de novo. */
  warned: boolean;
  swung: boolean;
  rebuilt: boolean;
  /** O golpe chegou no pinguim neste passo, uma vez por golpe. */
  hit: boolean;
}

export class Snowman implements Mass, Foe {
  readonly mass = SNOWMAN.mass;
  x = 0;
  /** Onde se monta. */
  home = 0;
  facing: 1 | -1 = -1;
  health = new Health(SNOWMAN.life);
  private state: State = 'walk';
  /** Segundos no estado atual. */
  private age = 0;
  /** Quanto dura o aviso deste golpe. */
  private warn = 0;
  private landed = false;
  vx = 0;
  /** Velocidade do próprio andar. */
  private gait = 0;
  /** Segundos desde que se desmanchou; negativo enquanto está de pé. */
  private down = -1;
  private stun = 0;
  private flash = 0;
  private tilt = 0;
  private tiltSpeed = 0;
  /** Fase do andar, em pulinhos; zero parado. */
  private stride = 0;

  constructor(private random: () => number = Math.random) {}

  get box(): Box {
    return { x0: this.x - 7, x1: this.x + 7, y0: -HEIGHT, y1: 0 };
  }

  get weakPoint(): Box {
    return { ...this.box, y1: HEAD_Y };
  }

  /** Erguendo o galho ou batendo. */
  get attacking() {
    return this.alive && this.stun <= 0 && (this.state === 'warn' || this.state === 'swing');
  }

  get motion() {
    return this.vx + this.gait;
  }

  get alive() {
    return this.down < 0;
  }

  /** Volta inteiro para o lugar de origem. */
  reset() {
    this.health.refill();
    this.x = this.home;
    this.facing = -1;
    this.down = -1;
    this.vx = this.tilt = this.tiltSpeed = this.stun = this.flash = this.stride = 0;
    this.become('walk');
  }

  /** Golpe em (x, y), com a velocidade do encontro; devolve o dano. Nenhum golpe interrompe o ataque dele. */
  hit(x: number, y: number, closing: number): { weak: boolean; damage: number; destroyed: boolean } {
    const weak = touches(this.weakPoint, x, y);
    const damage = damageOf(closing, weak);
    this.health.damage(damage);
    this.flash = 0.09;
    const destroyed = this.health.current === 0;
    if (destroyed) this.down = this.stun = 0;
    return { weak, damage, destroyed };
  }

  /** Empurrão de um golpe. */
  knock(speed: number) {
    this.tiltSpeed += speed;
    this.vx = speed * 0.9;
  }

  /** Trombada do pinguim: sai do lugar e balança, sem interromper o ataque. */
  push(dv: number) {
    this.vx += dv;
    this.tiltSpeed += dv * 0.8;
  }

  /** Parry perfeito: atordoa e desfaz o ataque, sem tirar vida. */
  daze(direction: number) {
    this.stun = STUN;
    this.tiltSpeed += direction * 60;
    this.vx = direction * 60;
    this.become('walk');
  }

  step(dt: number, player: Player, width: number): SnowmanStep {
    this.gait = 0;
    const events: SnowmanStep = { warned: false, swung: false, rebuilt: false, hit: false };
    this.flash -= dt;
    this.health.update(dt);
    this.tiltSpeed += (-this.tilt * 260 - this.tiltSpeed * 9) * dt;
    this.tilt = Math.max(-7, Math.min(7, this.tilt + this.tiltSpeed * dt));
    // Sempre sobra espaço para o pinguim entre ele e a parede.
    const margin = 7 + TUNING.halfWidth * 2 + 2;
    this.vx *= Math.exp(-SNOWMAN.friction * dt);
    const to = this.x + this.vx * dt;
    this.x = clamp(to, margin, width - margin);
    if (this.x !== to) this.vx = 0;

    if (!this.alive) {
      this.rebuild(dt, player, events);
      return events;
    }
    if (this.stun > 0) {
      this.stun -= dt;
      return events;
    }
    this.age += dt;
    if (this.state === 'walk' && !player.dead) {
      this.facing = player.x > this.x ? 1 : -1;
      if (Math.abs(player.x - this.x) > SNOWMAN.range) {
        this.x = clamp(this.x + this.facing * SNOWMAN.speed * dt, margin, width - margin);
        this.gait = this.facing * SNOWMAN.speed;
        this.stride += dt / 0.32;
      } else {
        this.warn = warning(this.random);
        this.become('warn');
        events.warned = true;
      }
    } else if (this.state === 'warn' && this.age >= this.warn) {
      this.landed = false;
      this.become('swing');
      events.swung = true;
    } else if (this.state === 'swing') {
      if (!this.landed && this.age >= SNOWMAN.hitFrom && this.touches(player)) events.hit = this.landed = true;
      if (this.age >= SNOWMAN.swing) this.become('recover');
    } else if (this.state === 'recover' && this.age >= SNOWMAN.recover) this.become('walk');
    // Parado, termina o pulinho que começou.
    if (this.state !== 'walk' && this.stride % 1) {
      const next = (this.stride % 1) + dt / 0.32;
      this.stride = next >= 1 ? 0 : next;
    }
    return events;
  }

  /** O golpe varre a frente dele, do chão até `high`; quem está atrás ou acima escapa. */
  private touches(player: Player): boolean {
    if (player.dead) return false;
    const { x0, x1, y1 } = player.hurtbox;
    const end = this.x + this.facing * SNOWMAN.reach;
    return x1 > Math.min(this.x, end) && x0 < Math.max(this.x, end) && y1 > -SNOWMAN.high;
  }

  private rebuild(dt: number, player: Player, events: SnowmanStep) {
    const before = this.down;
    this.down += dt;
    if (this.down < SNOWMAN.down) return;
    if (before < SNOWMAN.down) {
      // Não se monta em cima do pinguim.
      if (Math.abs(player.x - this.home) < 24) {
        this.down = before;
        return;
      }
      this.x = this.home;
      this.vx = 0;
      events.rebuilt = true;
    }
    if (this.down >= SNOWMAN.down + MELT) this.reset();
  }

  private become(state: State) {
    this.state = state;
    this.age = 0;
  }

  /** Quanto está desmanchado: 0 inteiro, 1 num montinho com o chapéu por cima. */
  private get melt() {
    if (this.alive) return 0;
    return this.down < SNOWMAN.down ? Math.min(1, this.down / MELT) : Math.max(0, 1 - (this.down - SNOWMAN.down) / MELT);
  }

  /** Pose do galho do golpe, e quanto o corpo se inclina com ele. */
  private get arm() {
    const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);
    if (this.stun > 0) return { angle: 0.9, extra: 0, lean: 0 };
    // Ergue o galho logo no começo do aviso, com a pose inteira.
    if (this.state === 'warn') return { angle: mix(ARM.rest, ARM.raised, this.age / 0.1), extra: ARM.extra * clamp(this.age / 0.1, 0, 1), lean: mix(0, -3, this.age / 0.1) };
    if (this.state === 'swing') return { angle: mix(ARM.raised, ARM.low, this.age / 0.07), extra: ARM.extra, lean: mix(-3, 6, this.age / 0.07) };
    if (this.state === 'recover') {
      // Fica um instante caído para a frente e se endireita.
      const t = (this.age - 0.3) / 0.25;
      return { angle: mix(ARM.low, ARM.rest, t), extra: mix(ARM.extra, 0, t), lean: mix(6, 0, t) };
    }
    return { angle: ARM.rest, extra: 0, lean: 0 };
  }

  draw(plot: Plot, groundY: number) {
    const { facing: f, melt, arm } = this;
    // Um pulinho por passo, balançando para um lado e para o outro.
    const hop = this.alive ? Math.sin((this.stride % 1) * Math.PI) : 0;
    const floor = groundY - Math.round(hop * 2);
    const ox = Math.round(this.x);
    const trunk = Math.round((HEIGHT - HAT_ROWS) * (1 - melt * 0.78));
    const bend = this.tilt + hop * (Math.floor(this.stride) % 2 ? 1.3 : -1.3) + arm.lean * f;
    const shear = (up: number) => Math.round((bend * up) / HEIGHT);
    const put: Plot = (x, y, color) => plot(ox + x, floor + y, this.flash > 0 ? '#e0525a' : color);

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
    if (melt) return;
    if (this.stun > 0) drawStars(plot, ox + shear(20), floor - 20, this.stun);

    const branch = (from: number, side: number, angle: number, length: number) => {
      for (let i = 0; i <= length; i++) {
        put(Math.round(f * (from + side * Math.cos(angle) * i)) + shear(12), Math.round(-12 + Math.sin(angle) * i), '#5b3a2e');
      }
    };
    branch(-4, -1, ARM.rest, ARM.length);
    const long = ARM.length + arm.extra;
    if (this.state === 'swing' && this.stun <= 0) {
      // Rastro do galho: o arco que ele acabou de varrer, mais claro perto dele.
      for (let a = arm.angle; a > Math.max(ARM.raised, arm.angle - 1.8); a -= 0.04) {
        for (let r = long - 4; r <= long; r++) {
          if (arm.angle - a > 0.9 && r % 2) continue;
          put(Math.round(f * (6 + Math.cos(a) * r)) + shear(12), Math.min(-1, Math.round(-12 + Math.sin(a) * r)), '#ffffff');
        }
      }
    }
    branch(6, 1, arm.angle, long);
  }

  drawBar(plot: Plot, groundY: number, width: number) {
    if (this.alive) this.health.draw(plot, this.health.barX(this.x, width), groundY - HEIGHT - 8);
  }
}

/** Estrelinhas girando em volta da cabeça de quem está atordoado. */
function drawStars(plot: Plot, cx: number, cy: number, stun: number) {
  for (let i = 0; i < 3; i++) {
    const a = stun * 22 + (i * Math.PI * 2) / 3;
    // Em pixels inteiros: entre dois deles, as estrelas sairiam borradas.
    const x = Math.round(cx) + Math.round(Math.cos(a) * 10);
    const y = Math.round(cy) + Math.round(Math.sin(a) * 3);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) plot(x + dx, y + dy, dx || dy ? '#ffd25a' : '#ffffff');
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
