/** Física do jogador. Unidades em pixels do jogo; y cresce para baixo, chão em y = 0. */

export const TUNING = {
  runSpeed: 112.5,
  /** Carregando o arremesso ele não anda; o bote, o deslize e o salto dele saem com esta fração. */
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
  /** Altura do pulo, sempre a mesma. */
  jumpHeight: 44,
  /** Direcional para baixo: abaixa enquanto o botão estiver apertado, no mínimo por este tempo. */
  duckTime: 0.3,
  /** Bote: abaixado por este tempo com o botão seguro, soltar apontando para um lado dispara rasteiro, mais rápido que o deslize. */
  pounceCharge: 0.35,
  pounceSpeed: 360,
  /** Baixo, para a lança não passar por cima do alvo. */
  pounceHeight: 12,
  pounceTime: 0.16,
  /** Freada depois do arranque, forte: é rápido, mas não vai mais longe. */
  pounceBrake: 2400,
  /** No começo do salto do deslize a velocidade não muda; no bote, por `pounceTime`. */
  launchTime: 0.12,
  /** Acima da velocidade de corrida, no ar, sem embalo guardado: freada até ela. */
  overBrake: 900,
  /**
   * Direcional na diagonal para baixo: deslize rasteiro, abaixado, que vai freando no chão.
   * Esbarra nos corpos.
   */
  slideSpeed: 280,
  slideBrake: 500,
  slideTime: 0.38,
  /** Entre o início de um deslize e o do próximo. Os pulos não esperam nada: tocou o chão, já pode. */
  slideCooldown: 0.95,
  /** Tempo de deslize até poder pular dele. */
  slideJumpWait: 0.18,
  /** Salto no meio do deslize, o mais longo: sai com o embalo dele, no mínimo a esta velocidade, e quase não freia no ar. */
  slideJumpSpeed: 210,
  slideJumpHeight: 32,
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
  /** Depois de um pulo, tempo no chão para terminar de sair de dentro de um inimigo. */
  throughTime: 0.15,
  /** Apertar pouco antes de poder pular também vale. */
  buffer: 0.12,
  halfWidth: 8,
  /** Altura que pode ser atingida: a do desenho, até o alto da cabeça. */
  height: 27,
  /** Altura do corpo sólido, em que se esbarra: a cabeça passa rente, para os pulos por cima. */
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
  /** Seguro, abaixado, ele arma o bote. */
  jumpHeld?: boolean;
  /** Direcional completo, de -1 a 1 (y para baixo). */
  aimX?: number;
  aimY?: number;
  /** No ar, mantém o embalo em vez de obedecer ao direcional. */
  coast?: boolean;
  /** Carregando o arremesso: anda mais devagar. */
  slow?: boolean;
}

export type JumpKind = 'jump' | 'duck' | 'slide' | 'slideJump' | 'pounce';
export type PlayerEvent = JumpKind | 'wallJump' | 'land' | 'turn';

/** Inclinação na divisa entre uma direção reta e a diagonal vizinha. */
const SECTOR = Math.tan(Math.PI / 8);

/** O direcional aponta para um dos lados, e não só para cima ou para baixo? */
const sideways = (x: number, y: number) => x !== 0 && Math.abs(x) >= Math.abs(y) * SECTOR;

/**
 * O que o botão de pulo faz, de pé, com o direcional nesta posição: para baixo abaixa, na diagonal para baixo desliza
 * (setores de 45 graus); no resto é o mesmo pulo.
 */
export function jumpKind(x = 0, y = 0): JumpKind {
  if (y <= 0 || y < Math.abs(x) * SECTOR) return 'jump';
  return sideways(x, y) ? 'slide' : 'duck';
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
  /** Tempo restante do arranque do bote ou do salto do deslize. */
  private launch = 0;
  private leap: 'slideJump' | 'pounce' | null = null;
  /** Segundos abaixado com o botão seguro, armando o bote. */
  private coil = 0;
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
  /** Tempo restante atravessando corpos: todo o pulo e um instante depois do pouso. */
  private through = 0;

  /** Fazendo força contra um corpo. */
  get pushing() {
    return this.push > 0;
  }

  /** O pulo passa por dentro dos inimigos; os golpes deles continuam acertando. */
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

  /** O que o botão de pulo faria agora: no meio do deslize, a não ser para trás, é o salto embalado; armado, o bote. */
  nextJump(aimX = 0, aimY = 0): JumpKind {
    const side = sideways(aimX, aimY);
    if (this.sliding) return side && aimX * this.facing < 0 ? 'jump' : 'slideJump';
    return this.charge === 1 && side ? 'pounce' : jumpKind(aimX, aimY);
  }

  /** Quanto o bote está armado, de 0 a 1. */
  get charge() {
    return Math.min(1, this.coil / TUNING.pounceCharge);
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

  /** Esticado no ar, no bote ou no salto do deslize. */
  get leaping() {
    return this.leap !== null && !this.grounded;
  }

  /** Deslizando; conta como abaixado. */
  get sliding() {
    return this.slide > 0;
  }

  /** Recomeça de pé em `x`. */
  revive(x: number, facing: 1 | -1 = 1) {
    Object.assign(this, { x, y: 0, vx: 0, vy: 0, facing, grounded: true, stun: 0, dead: false });
    this.buffer = this.launch = this.slide = this.slideWait = this.kick = this.wallLeft = this.push = this.bump = this.coil = this.through = 0;
    this.kicked = this.carrying = false;
    this.leap = null;
    this.duck = -1;
  }

  /**
   * Não deixa atravessar um inimigo: pelos lados ele barra; por cima, o pinguim escorrega
   * para o lado mais próximo. No pulo, atravessa; se pousar dentro, sai deslizando.
   * Com `other`, a batida divide o embalo entre os dois conforme a massa; sem ele, o corpo é uma parede.
   */
  collide(body: Box, other?: Mass): 'side' | 'top' | null {
    this.bump = 0;
    const half = TUNING.halfWidth;
    if (this.x + half <= body.x0 || this.x - half >= body.x1) {
      // Pousou fora dele: volta a esbarrar.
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
      this.launch = this.kick = 0;
      this.leap = null;
      return 'top';
    }
    this.x = side > 0 ? body.x1 + half : body.x0 - half;
    if (!other) {
      if (this.vx * side < 0) this.vx = this.launch = this.slide = this.kick = 0;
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
    this.launch = this.kick = 0;
    return 'side';
  }

  /** Levou um golpe: é jogado para trás e perde o controle por um instante. */
  knock(vx: number, vy: number, stun: number) {
    this.vx = vx;
    this.vy = vy;
    this.grounded = false;
    this.buffer = this.launch = this.slide = this.kick = this.coil = this.through = 0;
    this.leap = null;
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
      if (input.jumpHeld && !this.sliding) this.coil += dt;
      else if (!this.sliding) {
        // Soltou armado e apontando para um lado: dá o bote.
        const [aimX, aimY] = [input.aimX ?? 0, input.aimY ?? 0];
        if (this.nextJump(aimX, aimY) === 'pounce') {
          this.buffer = t.buffer;
          this.queued = 'pounce';
          this.queuedSide = aimX < 0 ? -1 : 1;
        } else if (this.duck >= t.duckTime) this.duck = -1;
        this.coil = 0;
      }
    } else this.coil = 0;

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
    this.launch = Math.max(0, this.launch - dt);
    this.kick = Math.max(0, this.kick - dt);
    if (this.grounded) this.through = Math.max(0, this.through - dt);
    if (Math.abs(this.vx) <= t.runSpeed) this.carrying = false;
    if (this.launch > 0 || this.kick > 0) {
      // No arranque, a velocidade não muda.
    } else if (this.sliding) this.vx = approach(this.vx, 0, t.slideBrake * dt);
    else if (!this.grounded && !input.coast && Math.abs(this.vx) > t.runSpeed) {
      // Acabou o impulso: freia até a velocidade normal.
      const side = Math.sign(this.vx);
      this.vx = approach(this.vx, input.axis * side < 0 ? target : side * t.runSpeed, (this.leap === 'pounce' ? t.pounceBrake : this.carrying && input.axis * side >= 0 ? t.carryBrake : t.overBrake) * dt);
    } else if (this.grounded || !(input.coast || keep)) this.vx = approach(this.vx, target, rate * dt);

    if (this.launch <= 0 && !this.sliding && this.kick <= 0 && input.axis !== 0 && Math.sign(input.axis) !== this.facing) {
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
        const leap = kind === 'jump' ? null : kind;
        const height = leap === 'pounce' ? t.pounceHeight : leap ? t.slideJumpHeight : t.jumpHeight;
        this.vy = -Math.sqrt(2 * t.gravity * height);
        this.grounded = false;
        this.duck = -1;
        this.coil = 0;
        this.leap = leap;
        this.through = leap ? 0 : t.throughTime;
        // O pulo comum só leva a velocidade que ele já tinha; para trás, no meio do deslize, perde o embalo.
        this.carrying = leap === 'slideJump' || (!leap && this.carrying && !this.sliding);
        if (leap) {
          const weight = input.slow ? t.aimDash : 1;
          if (kind === 'pounce') this.facing = this.queuedSide;
          this.vx = this.facing * (kind === 'pounce' ? t.pounceSpeed * weight : Math.max(Math.abs(this.vx), t.slideJumpSpeed * weight));
          this.launch = kind === 'pounce' ? t.pounceTime : t.launchTime;
        }
        this.slide = 0;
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
      this.launch = this.wallLeft = 0;
      this.carrying = false;
      this.leap = null;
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
        this.launch = this.kick = this.wallLeft = 0;
        this.kicked = false;
        this.leap = null;
        events.push('land');
      }
    }

    this.x += this.vx * dt;
    const lo = minX + t.halfWidth;
    const hi = Math.max(lo, maxX - t.halfWidth);
    if (this.x < lo || this.x > hi) {
      this.x = Math.min(hi, Math.max(lo, this.x));
      this.vx = this.launch = this.slide = this.kick = 0;
    }
    this.wallLeft = Math.max(0, this.wallLeft - dt);
    if (!this.grounded && (this.x === lo || this.x === hi)) {
      this.wall = this.x === lo ? -1 : 1;
      this.wallLeft = t.wallGrace;
      this.leap = null;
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
