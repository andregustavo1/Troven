/** Física do jogador. Unidades em pixels do jogo; y cresce para baixo, chão em y = 0. */

export const TUNING = {
  runSpeed: 112.5,
  /** Carregando o arremesso ele não anda; o impulso do pulo e do deslize sai com esta fração. */
  aimDash: 0.25,
  /**
   * Peso: o arrasto cresce com a velocidade, então ele arranca forte e custa a chegar ao máximo; ao soltar, o atrito
   * do chão o segura aos poucos, e ele ainda escorrega um pouco. No ar quase não há o que o freie.
   */
  groundAccel: 850,
  groundDrag: 4.5,
  friction: 360,
  frictionDrag: 3.2,
  /** Virar no chão empurra contra o embalo, além do atrito. */
  turnPush: 400,
  airAccel: 560,
  airDrag: 1.2,
  airFriction: 150,
  gravity: 800,
  /** A queda é mais rápida que a subida, para o pulo não parecer flutuante. */
  fallGravity: 1.4,
  maxFall: 380,
  /** Altura do pulo médio (direcional solto ou para os lados). */
  jumpHeight: 32,
  /** Direcional para cima. */
  highJumpHeight: 56,
  /** Direcional para baixo: abaixa enquanto o botão estiver apertado, no mínimo por este tempo. */
  duckTime: 0.3,
  /** Impulso do pulo para os lados: velocidade, duração e freada até a velocidade normal. */
  dashSpeed: 240,
  dashTime: 0.12,
  dashBrake: 900,
  /**
   * Direcional na diagonal para baixo: deslize rasteiro, abaixado, que vai freando na neve.
   * Pouco mais curto que o pulo para os lados, e esbarra nos corpos.
   */
  slideSpeed: 280,
  slideBrake: 500,
  slideTime: 0.38,
  /** Entre o início de um deslize e o do próximo. Os pulos não esperam nada: tocou o chão, já pode. */
  slideCooldown: 0.95,
  /** Tempo de deslize até poder pular dele. */
  slideJumpWait: 0.18,
  /** Pulo no meio do deslize: sai com o embalo dele, no mínimo a esta velocidade, e quase não freia no ar. */
  slideJumpSpeed: 210,
  carryBrake: 130,
  /**
   * Segundo pulo, no ar, tomando impulso na parede: altura, velocidade para longe dela e por quanto
   * tempo o direcional não manda. Só um até voltar ao chão.
   */
  wallJumpHeight: 32,
  wallSpeed: 170,
  wallTime: 0.14,
  /** Ainda vale por este tempo depois de desencostar. */
  wallGrace: 0.08,
  /** Agarrado na parede, desce devagar: velocidade, e quanto ela segura uma queda mais rápida. */
  wallFall: 48,
  wallGrip: 1500,
  /** Depois de um pulo alto, tempo no chão para terminar de sair de dentro de um inimigo. */
  throughTime: 0.15,
  /** Apertar pouco antes de poder pular também vale. */
  buffer: 0.12,
  halfWidth: 8,
  /** Altura que pode ser atingida: a do desenho, até o alto da cabeça. */
  height: 27,
  /** Altura do corpo sólido, em que se esbarra: a cabeça passa rente, e os pulos por cima continuam os mesmos. */
  solidHeight: 22,
  duckHeight: 13,
  /** Abaixado, a lança de quem está de pé passa por cima. */
  duckHurtHeight: 10,
};

/** Corpo sólido de um personagem. */
export interface Box { x0: number; x1: number; y0: number; y1: number }
/** Um corpo que pode ser empurrado; o pinguim tem massa 1. */
export interface Mass {
  mass: number;
  vx: number;
  /** Recebe um tranco: a mudança de velocidade. */
  push(dv: number): void;
}
/** Trombada: acima desta velocidade os dois quicam um pouco; abaixo, seguem juntos. */
const BUMP = { speed: 100, bounce: 0.25 };
/** Segundos sem encostar até ele deixar a pose de empurrar. */
const PUSH_GRACE = 0.1;
/** O ponto está no alvo? */
export function touches(box: Box, x: number, y: number): boolean {
  return x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;
}

export interface Controls {
  /** -1 esquerda, 0 parado, 1 direita. */
  axis: number;
  /** Verdadeiro só no passo em que o botão foi apertado. */
  jumpPressed: boolean;
  jumpHeld?: boolean;
  /** Direcional completo, de -1 a 1 (y para baixo): escolhe o tipo de pulo. */
  aimX?: number;
  aimY?: number;
  /** No ar, mantém o embalo em vez de obedecer ao direcional. */
  coast?: boolean;
  /** Carregando o arremesso: anda mais devagar. */
  slow?: boolean;
}

export type JumpKind = 'jump' | 'highJump' | 'duck' | 'dashJump' | 'slide';
export type PlayerEvent = JumpKind | 'wallJump' | 'land' | 'turn';

/** Inclinação na divisa entre uma direção reta e a diagonal vizinha. */
const SECTOR = Math.tan(Math.PI / 8);

/**
 * O que o botão de pulo faz com o direcional nesta posição. Cada direção tem um setor de 45 graus: o impulso é só
 * dos lados, e as diagonais de cima contam como para cima.
 */
export function jumpKind(x = 0, y = 0): JumpKind {
  if (!x && !y) return 'jump';
  const [side, down] = [Math.abs(x), Math.abs(y)];
  if (y > 0 && side < down * SECTOR) return 'duck';
  if (down < side * SECTOR) return 'dashJump';
  return y > 0 ? 'slide' : 'highJump';
}

export class Player {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  grounded = true;
  /** Velocidade de queda no último pouso. */
  impact = 0;
  /** Tempo restante sem controle depois de levar um golpe. */
  stun = 0;
  /** Só tem 1 de vida: qualquer golpe não aparado derruba. */
  dead = false;
  /** Velocidade da última batida de lado contra um corpo; zero quando não encostou. */
  bump = 0;
  private push = 0;
  private buffer = 0;
  /** Pulo pedido, guardado até ele tocar o chão. */
  private queued: JumpKind = 'jump';
  private queuedSide: 1 | -1 = 1;
  private dash = 0;
  /** Tempo restante do deslize. */
  private slide = 0;
  private slideWait = 0;
  /** Leva o embalo do deslize: no ar quase não freia, até voltar à velocidade normal. */
  private carrying = false;
  /** Parede em que encostou no ar (-1 esquerda, 1 direita) e tempo restante em que ela ainda serve. */
  private wall: -1 | 0 | 1 = 0;
  private wallLeft = 0;
  /** Já usou o pulo da parede desde que saiu do chão. */
  private kicked = false;
  private kick = 0;
  /** Tempo restante atravessando corpos: todo o pulo alto e um instante depois do pouso. */
  private through = 0;

  /** Fazendo força contra um corpo. */
  get pushing() {
    return this.push > 0;
  }

  /** O pulo alto passa por dentro dos inimigos; os golpes deles continuam acertando. */
  get passing() {
    return this.through > 0;
  }

  /** Pode pular de novo, tomando impulso na parede. */
  get wallReady() {
    return !this.grounded && !this.kicked && this.wallLeft > 0 && this.stun <= 0 && !this.dead;
  }

  /** Lado da parede em que está agarrado no ar, tenha ou não o segundo pulo. */
  get leaning(): -1 | 0 | 1 {
    return !this.grounded && this.wallLeft === TUNING.wallGrace && this.stun <= 0 && !this.dead ? this.wall : 0;
  }

  /** O que o botão de pulo faria agora: no meio do deslize, para a frente, solto ou para baixo, é o pulo embalado. */
  nextJump(aimX = 0, aimY = 0): JumpKind {
    const kind = jumpKind(aimX, aimY);
    return this.sliding && (kind === 'slide' || kind === 'duck' || kind === 'jump') ? 'dashJump' : kind;
  }

  /** O botão de pulo faria alguma coisa agora? */
  canJump(kind: JumpKind) {
    if (this.stun > 0 || this.dead) return false;
    // O deslize precisa correr um pouco antes de virar pulo.
    if (this.slide > TUNING.slideTime - TUNING.slideJumpWait) return false;
    return this.wallReady || (this.grounded && (kind !== 'slide' || this.slideWait <= 0));
  }

  /** Segundos abaixado; negativo quando está de pé. */
  private duck = -1;

  get ducking() {
    return this.duck >= 0;
  }

  /** Altura do corpo que pode ser atingida. */
  get height() {
    return this.ducking ? TUNING.duckHeight : TUNING.height;
  }

  private get solid() {
    return this.ducking ? TUNING.duckHeight : TUNING.solidHeight;
  }

  /** Espaço que o corpo ocupa ao esbarrar. */
  get body(): Box {
    return { x0: this.x - TUNING.halfWidth, x1: this.x + TUNING.halfWidth, y0: this.y - this.solid, y1: this.y };
  }

  /** Onde um golpe de lança acerta. */
  get hurtbox(): Box {
    return { ...this.body, y0: this.y - (this.ducking ? TUNING.duckHurtHeight : TUNING.height) };
  }

  /** No impulso do pulo para os lados. */
  get dashing() {
    return this.dash > 0;
  }

  /** Deslizando; conta como abaixado. */
  get sliding() {
    return this.slide > 0;
  }

  /** Recomeça de pé em `x`. */
  revive(x: number, facing: 1 | -1 = 1) {
    Object.assign(this, { x, y: 0, vx: 0, vy: 0, facing, grounded: true, stun: 0, dead: false });
    this.buffer = this.dash = this.slide = this.slideWait = this.kick = this.wallLeft = this.through = this.push = this.bump = 0;
    this.kicked = this.carrying = false;
    this.duck = -1;
  }

  /**
   * Não deixa atravessar um inimigo: pelos lados ele barra; por cima, o pinguim escorrega
   * para o lado mais próximo. No pulo alto, atravessa; se pousar dentro, sai deslizando.
   * Com `other`, a batida divide o embalo entre os dois conforme a massa; sem ele, o corpo é uma parede.
   */
  collide(body: Box, other?: Mass): 'side' | 'top' | null {
    this.bump = 0;
    const half = TUNING.halfWidth;
    if (this.x + half <= body.x0 || this.x - half >= body.x1) {
      // Pousou fora dele: o próximo pulo volta a esbarrar.
      if (this.grounded) this.through = 0;
      return null;
    }
    if (this.y <= body.y0 || this.y - this.solid >= body.y1) return null;
    const middle = (body.x0 + body.x1) / 2;
    const side = this.x === middle ? -this.facing : Math.sign(this.x - middle);
    if (this.passing) {
      if (this.grounded) {
        const out = side > 0 ? body.x1 + half - this.x : this.x - body.x0 + half;
        this.x += side * Math.min(3, out);
      }
      return null;
    }
    if (this.vy > 0 && this.y - body.y0 < 8) {
      this.y = body.y0;
      this.vy = -120;
      this.vx = side * 95;
      this.dash = this.kick = 0;
      return 'top';
    }
    this.x = side > 0 ? body.x1 + half : body.x0 - half;
    if (!other) {
      if (this.vx * side < 0) this.vx = this.dash = this.slide = this.kick = 0;
      return 'side';
    }
    const closing = (other.vx - this.vx) * side;
    if (closing <= 0) return 'side';
    this.bump = closing;
    if (this.vx * side < 0) this.push = PUSH_GRACE;
    // Deslizando, ele segue colado, empurrando de barriga.
    const bounce = closing > BUMP.speed && !this.sliding ? BUMP.bounce : 0;
    const blow = (side * closing * (1 + bounce)) / (1 + other.mass);
    this.vx += blow * other.mass;
    other.push(-blow);
    this.dash = this.kick = 0;
    return 'side';
  }

  /** Levou um golpe: é jogado para trás e perde o controle por um instante. */
  knock(vx: number, vy: number, stun: number) {
    this.vx = vx;
    this.vy = vy;
    this.grounded = false;
    this.buffer = this.dash = this.slide = this.kick = this.through = 0;
    this.duck = -1;
    this.stun = stun;
  }

  /** Avança um passo fixo dentro de [minX, maxX] e devolve o que aconteceu. */
  step(dt: number, input: Controls, minX: number, maxX: number): PlayerEvent[] {
    const t = TUNING;
    const events: PlayerEvent[] = [];
    if (this.stun > 0 || this.dead) {
      this.stun -= dt;
      input = { axis: 0, jumpPressed: false, coast: true };
    }

    if (this.ducking) {
      this.duck += dt;
      this.slide = Math.max(0, this.slide - dt);
      if (!input.jumpHeld && !this.sliding && this.duck >= t.duckTime) this.duck = -1;
    }

    // Abaixado ou carregando o arremesso ele não anda, mas pode se virar.
    const target = this.ducking || input.slow ? 0 : input.axis * t.runSpeed;
    const speedingUp = target !== 0 && Math.sign(target) === Math.sign(this.vx || target)
      && Math.abs(target) > Math.abs(this.vx);
    const speed = Math.abs(this.vx);
    const rate = this.grounded
      ? speedingUp ? t.groundAccel - t.groundDrag * speed : t.friction + t.frictionDrag * speed + (target * this.vx < 0 ? t.turnPush : 0)
      : speedingUp ? t.airAccel - t.airDrag * speed : target === 0 ? t.airFriction + t.airDrag * speed : t.airAccel;
    // Mirar no ar não freia um pulo que já vinha embalado.
    const keep = input.slow && input.axis !== 0 && Math.sign(input.axis) === Math.sign(this.vx);
    this.dash = Math.max(0, this.dash - dt);
    this.kick = Math.max(0, this.kick - dt);
    if (this.grounded) this.through = Math.max(0, this.through - dt);
    if (Math.abs(this.vx) <= t.runSpeed) this.carrying = false;
    if (this.dash > 0 || this.kick > 0) {
      // No impulso, a velocidade não muda.
    } else if (this.sliding) this.vx = approach(this.vx, 0, t.slideBrake * dt);
    else if (!this.grounded && !input.coast && Math.abs(this.vx) > t.runSpeed) {
      // Acabou o impulso: freia até a velocidade normal.
      const side = Math.sign(this.vx);
      this.vx = approach(this.vx, input.axis * side < 0 ? target : side * t.runSpeed, (this.carrying && input.axis * side >= 0 ? t.carryBrake : t.dashBrake) * dt);
    } else if (this.grounded || !(input.coast || keep)) this.vx = approach(this.vx, target, rate * dt);

    if (!this.dashing && !this.sliding && this.kick <= 0 && input.axis !== 0 && Math.sign(input.axis) !== this.facing) {
      this.facing = input.axis > 0 ? 1 : -1;
      if (this.grounded) events.push('turn');
    }

    this.buffer -= dt;
    this.push = this.grounded ? this.push - dt : 0;
    this.slideWait -= dt;
    if (input.jumpPressed) {
      this.buffer = t.buffer;
      this.queued = this.nextJump(input.aimX, input.aimY);
      this.queuedSide = input.aimX ? (input.aimX < 0 ? -1 : 1) : this.facing;
    }
    if (this.grounded && this.buffer > 0 && this.canJump(this.queued)) {
      const kind = this.queued;
      this.buffer = 0;
      if (kind === 'duck') this.duck = 0;
      else if (kind === 'slide') {
        this.duck = 0;
        this.slide = t.slideTime;
        this.slideWait = t.slideCooldown;
        this.facing = this.queuedSide;
        this.vx = this.facing * t.slideSpeed * (input.slow ? t.aimDash : 1);
      }
      else {
        this.duck = -1;
        const slid = this.sliding && (kind !== 'dashJump' || this.queuedSide === this.facing);
        this.carrying = slid || (this.carrying && kind !== 'dashJump');
        this.slide = 0;
        this.vy = -Math.sqrt(2 * t.gravity * (kind === 'highJump' ? t.highJumpHeight : t.jumpHeight));
        this.grounded = false;
        // Saindo de dentro de um inimigo, continua atravessando.
        if (kind === 'highJump') this.through = t.throughTime;
      }
      if (kind === 'dashJump') {
        const weight = input.slow ? t.aimDash : 1;
        this.facing = this.queuedSide;
        this.vx = this.facing * (this.carrying ? Math.max(Math.abs(this.vx), t.slideJumpSpeed * weight) : t.dashSpeed * weight);
        this.dash = t.dashTime;
      }
      events.push(kind);
    }

    if (this.wallReady && this.buffer > 0 && this.queued !== 'duck') {
      this.buffer = 0;
      this.kicked = true;
      this.vy = -Math.sqrt(2 * t.gravity * t.wallJumpHeight);
      this.facing = this.wall > 0 ? -1 : 1;
      this.vx = this.facing * t.wallSpeed;
      this.kick = t.wallTime;
      this.dash = this.wallLeft = 0;
      this.carrying = false;
      events.push('wallJump');
    }

    if (!this.grounded) {
      const g = t.gravity * (this.vy >= 0 ? t.fallGravity : 1);
      const before = this.vy;
      const held = this.leaning !== 0 && this.vy >= 0;
      this.vy = held ? approach(this.vy, t.wallFall, (this.vy > t.wallFall ? t.wallGrip : g) * dt) : Math.min(this.vy + g * dt, t.maxFall);
      this.y += ((before + this.vy) / 2) * dt;
      if (this.y >= 0 && this.vy > 0) {
        this.impact = this.vy;
        this.y = this.vy = 0;
        this.grounded = true;
        this.dash = this.kick = this.wallLeft = 0;
        this.kicked = false;
        events.push('land');
      }
    }

    this.x += this.vx * dt;
    const lo = minX + t.halfWidth;
    const hi = Math.max(lo, maxX - t.halfWidth);
    if (this.x < lo || this.x > hi) {
      this.x = Math.min(hi, Math.max(lo, this.x));
      this.vx = this.dash = this.slide = this.kick = 0;
    }
    this.wallLeft = Math.max(0, this.wallLeft - dt);
    if (!this.grounded && (this.x === lo || this.x === hi)) {
      this.wall = this.x === lo ? -1 : 1;
      this.wallLeft = t.wallGrace;
    }
    return events;
  }
}

/** Duração de um pulo até voltar ao chão, em segundos. */
export function airTime(height: number): number {
  const { gravity, fallGravity } = TUNING;
  return Math.sqrt((2 * height) / gravity) + Math.sqrt((2 * height) / (gravity * fallGravity));
}

export function approach(value: number, target: number, delta: number): number {
  return value < target ? Math.min(value + delta, target) : Math.max(value - delta, target);
}
