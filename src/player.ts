import type { Land, Vine } from './terrain';

/** Física do jogador. Unidades em pixels do jogo; y cresce para baixo. */

export const TUNING = {
  runSpeed: 112.5,
  /** Carregando o arremesso ele não anda; o deslize e o salto dele saem com esta fração. */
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
  /**
   * Bote: no chão, segurar o botão de pulo além de um toque (`pounceTap`) o arma; cheio, depois de `pounceCharge`, soltar o dispara
   * rasteiro para o lado apontado ou, sem apontar, para a frente. Solto antes da hora, é o pulo de sempre.
   */
  pounceTap: 0.13,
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
  /** O mais rápido que uma descida embala o deslize. */
  slideMax: 360,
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
   * Segundo pulo, no ar, tomando impulso na parede: sobe rente a ela, para alcançar lugares mais altos. Apontando para o
   * outro lado, sai para longe, a esta velocidade, e por este tempo o direcional não manda. Só um até voltar ao chão.
   */
  wallJumpHeight: 44,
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
  /** Meia largura dos pés, degrau que ele sobe andando, e quanto ainda pode pular depois de sair de uma beira. */
  foot: 5,
  step: 8,
  edgeGrace: 0.07,
  /** Segurar para baixo por este tempo numa plataforma fina desce por ela. */
  sink: 0.16,
  /** Cipó: subir, descer, e o pulo que sai dele. */
  climbUp: 92,
  climbDown: 112,
  climbJump: 34,
  climbLeap: 128,
  climbAgain: 0.28,
  /** A que distância ele alcança um cipó: pedindo para cima, e passando por ele no ar. */
  climbReach: 12,
  climbCatch: 10,
};

/** Na água ele é outro bicho: rápido, em qualquer direção. */
export const SWIM = {
  speed: 158, accel: 700, drag: 2.2,
  /** Profundidade em que começa a nadar, em que boia e em que volta a pisar no fundo. */
  deep: 13, float: 11, shallow: 9,
  rise: 26,
  /** Arrancada debaixo d'água, com o botão de pulo, e salto para fora. */
  stroke: 330, strokeTime: 0.17, strokeWait: 0.62,
  leap: 40, leapSpeed: 150,
  tall: 15,
  /** Segundos de fôlego, quanto uma arrancada gasta, e a rapidez com que ele volta na superfície. */
  breath: 17, effort: 0.055, gasp: 0.9,
  /** Abaixo disto ele fraqueja; no zero, ainda se debate por `drown` segundos. */
  weak: 0.22, drown: 1.5,
  /** Profundidade em que a cabeça afunda. */
  under: 15,
};

/** Quanto cada ponto de densidade a mais tira do movimento. */
const HEFT = 0.16;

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
/** Um pinguim que não é guiado pelos botões: onde o corpo dele está, e como se segura. */
export interface Lead { x: number; y: number; vx: number; vy: number; facing: 1 | -1; mode: 'ground' | 'air' | 'climb' | 'swim'; low: boolean; /** Armando o bote, de 0 a 1, e no meio dele. */ coil: number; pounce: boolean; stun: number; dead: boolean }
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
  /** Seguro, ele continua abaixado; de pé e parado, arma o bote. */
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
export type PlayerEvent = JumpKind | 'coil' | 'wallJump' | 'land' | 'turn' | 'grab' | 'splash' | 'stroke' | 'bubble' | 'gasp' | 'drown';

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
  /** Fôlego: 1 é cheio. Acaba debaixo d'água, e as arrancadas gastam mais. */
  air = 1;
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
  /** Tempo restante do arranque do salto do deslize. */
  private launch = 0;
  private leap: 'slideJump' | 'pounce' | null = null;
  /** Segundos parado com o botão de pulo seguro; negativo quando não está. */
  private poise = -1;
  private runningTap = 0;
  /** Tempo restante do deslize. */
  private slide = 0;
  private slideWait = 0;
  /** Leva o embalo do deslize: no ar quase não freia, até voltar à velocidade normal. */
  private carrying = false;
  /** Parede em que encostou no ar (-1 esquerda, 1 direita) e tempo restante em que ela ainda serve. */
  /** A parede em que se encostou por último. */
  wall: -1 | 0 | 1 = 0;
  private wallLeft = 0;
  /** Já usou o pulo da parede desde que saiu do chão. */
  private kicked = false;
  private kick = 0;
  /** Tempo restante atravessando corpos: todo o pulo e um instante depois do pouso. */
  private through = 0;
  /** Cipó em que está agarrado, e o último que soltou, por um instante. */
  vine: Vine | null = null;
  private let: { vine: Vine; left: number } | null = null;
  swimming = false;
  /** Densidade do que leva na mão; de mão vazia, 1. */
  weight = 1;
  /** O chão debaixo dele, por perto; longe de qualquer um, bem abaixo. */
  floorY = 0;
  /** O lugar em que ele está, para o desenho saber onde pisa. */
  land: Land | null = null;
  /** Tempo em que ainda pode pular depois de sair de uma beira. */
  private edge = 0;
  /** Há quanto tempo segura para baixo, e quanto resta atravessando a plataforma. */
  private sinking = 0;
  private dropping = 0;
  /** Há quanto tempo o fôlego acabou, e até a próxima bolha. */
  private choke = 0;
  private bubble = 0;

  /** Quanto dura o pulo de agora, quando não é o pulo de sempre: é o tempo que o mortal tem. */
  aloft: number | null = null;
  /** O que a fome e as feridas deixam da velocidade, de 0 a 1. A altura do pulo não muda. */
  vigor = 1;
  /** Rapidez do pulo: fraco, ele chega à mesma altura, mais devagar. */
  spring = 1;
  /** A do pulo que está dando. */
  private lift = 1;

  /** Quanto o peso da lança muda corrida, pulo e deslize. */
  get pace() {
    return 1 - (this.weight - 1) * HEFT;
  }

  /** O mesmo, para o que é velocidade: aqui entram também a fome e as feridas. */
  get speed() {
    return this.pace * this.vigor;
  }

  get climbing() {
    return this.vine !== null;
  }

  /** Altura do chão em `x`, em relação aos pés dele, para cada pé pisar onde há chão. */
  under(x: number): number {
    return (this.land?.floor(x, 0, this.y - 9, this.y + 9) ?? this.y) - this.y;
  }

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
    return !this.grounded && !this.vine && !this.swimming && !this.kicked && this.wallLeft > 0 && this.stun <= 0 && !this.dead;
  }

  /** Lado da parede em que está agarrado no ar, tenha ou não o segundo pulo. */
  get leaning(): -1 | 0 | 1 {
    // No segundo pulo ele sobe solto, girando.
    return !this.grounded && !this.vine && !this.swimming && !(this.kicked && this.vy < 0) && this.wallLeft === TUNING.wallGrace && this.stun <= 0 && !this.dead ? this.wall : 0;
  }

  /** O que o botão de pulo faria agora: no meio do deslize, a não ser para trás, é o salto embalado. */
  nextJump(aimX = 0, aimY = 0): JumpKind {
    const side = sideways(aimX, aimY);
    if (this.sliding) return side && aimX * this.facing < 0 ? 'jump' : 'slideJump';
    const kind = jumpKind(aimX, aimY);
    // Armado, só apontar bem para cima ainda dá o pulo comum.
    return kind === 'jump' && this.charge === 1 && (side || aimY > -0.5) ? 'pounce' : kind;
  }

  /** Armando o bote: de pé, encolhido para a frente. Nada a ver com abaixar, que é pedir paz. */
  get coiling() {
    return this.poise > TUNING.pounceTap + this.runningTap && this.grounded;
  }
  /** Quanto o bote está armado, de 0 a 1. */
  get charge() {
    return this.coiling ? Math.min(1, (this.poise - TUNING.pounceTap - this.runningTap) / (TUNING.pounceCharge * this.weight)) : 0;
  }
  /** No ar, no meio do bote. */
  get pouncing() {
    return this.leap === 'pounce' && !this.grounded;
  }
  uncoil() {
    this.poise = -1;
  }

  /** O botão de pulo faria alguma coisa agora? */
  canJump(kind: JumpKind) {
    if (this.stun > 0 || this.dead) return false;
    if (this.vine) return true;
    if (this.swimming) return this.slideWait <= 0;
    // O deslize precisa correr um pouco antes de virar pulo.
    if (this.slide > TUNING.slideTime - TUNING.slideJumpWait) return false;
    return this.wallReady || (this.footing && (kind !== 'slide' || this.slideWait <= 0));
  }

  /** Segundos abaixado; negativo quando está de pé. */
  duck = -1;

  get ducking() {
    return this.duck >= 0;
  }

  /** No chão, ou acabou de sair dele por uma beira. */
  private get footing() {
    return this.grounded || this.edge > 0;
  }

  /** Altura do corpo que pode ser atingida. */
  get height() {
    return this.swimming ? SWIM.tall : this.ducking ? TUNING.duckHeight : TUNING.height;
  }

  get solid() {
    return this.swimming ? SWIM.tall : this.ducking ? TUNING.duckHeight : TUNING.solidHeight;
  }

  /** Espaço que o corpo ocupa ao esbarrar. */
  get body(): Box {
    return { x0: this.x - TUNING.halfWidth, x1: this.x + TUNING.halfWidth, y0: this.y - this.solid, y1: this.y };
  }

  /** Onde um golpe de lança acerta. */
  get hurtbox(): Box {
    return { ...this.body, y0: this.y - (this.swimming ? SWIM.tall : this.ducking ? TUNING.duckHurtHeight : TUNING.height) };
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
  revive(x: number, facing: 1 | -1 = 1, y = 0) {
    Object.assign(this, { x, y, vx: 0, vy: 0, facing, grounded: true, stun: 0, dead: false, floorY: y, air: 1 });
    this.choke = this.bubble = 0;
    this.buffer = this.launch = this.slide = this.slideWait = this.kick = this.wallLeft = this.push = this.bump = this.through = 0;
    this.edge = this.sinking = this.dropping = 0;
    this.kicked = this.carrying = this.swimming = false;
    this.vine = this.let = null;
    this.leap = null;
    this.duck = this.poise = -1;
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
        this.shove(this.x + side * Math.min(3, out));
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
    this.shove(side > 0 ? body.x1 + half : body.x0 - half);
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

  /**
   * Guiado por outro corpo: só copia onde ele está e como se segura, para as poses saírem iguais às de quem joga.
   * Devolve o que aconteceu, para o desenho reagir.
   */
  follow(dt: number, to: Lead, land: Land): PlayerEvent[] {
    const events: PlayerEvent[] = [];
    const was = this.vine ? 'climb' : this.swimming ? 'swim' : this.grounded ? 'ground' : 'air';
    const fall = this.vy;
    this.land = land;
    [this.x, this.y, this.vx, this.vy, this.facing, this.stun, this.dead] = [to.x, to.y, to.vx, to.vy, to.facing, to.stun, to.dead];
    this.grounded = to.mode === 'ground';
    this.swimming = to.mode === 'swim';
    this.vine = to.mode === 'climb' ? this.vine ?? land.vine(to.x, to.y, TUNING.solidHeight) ?? { x: to.x, y0: to.y - 40, y1: to.y + 40 } : null;
    this.poise = to.coil && this.grounded ? TUNING.pounceTap + 0.001 + to.coil * TUNING.pounceCharge * this.weight : -1;
    this.leap = to.pounce && !this.grounded ? 'pounce' : null;
    this.duck = to.low && this.grounded ? Math.max(0, this.duck) + dt : -1;
    this.floorY = land.floor(this.x, TUNING.foot, this.y - 6, this.y + 90) ?? this.y + 90;
    // Subiu de novo no meio do ar: foi o impulso na parede.
    if (was === 'air' && to.mode === 'air' && to.vy < -110 && to.vy < fall - 110) {
      this.aloft = (-2 * to.vy) / 900;
      events.push('wallJump');
    }
    if (was === to.mode) return events;
    if (to.mode === 'ground' && was === 'air') {
      this.impact = Math.max(0, fall);
      events.push('land');
    } else if (to.mode === 'swim') events.push('splash');
    else if (to.mode === 'climb') events.push('grab');
    else if (to.mode === 'air' && to.vy < -150 && !to.pounce) {
      // Só um pulo de verdade dá tempo para o mortal.
      this.aloft = (-2 * to.vy) / 900;
      events.push('jump');
    }
    return events;
  }

  /** Chega segurando o cipó que passar por aqui; sem um, continua solto. */
  cling(land: Land): boolean {
    this.vine = land.vine(this.x, this.y, TUNING.solidHeight) ?? null;
    if (this.vine) { this.grounded = false; this.vx = 0; }
    return this.vine !== null;
  }

  /** Empurrado para `x`, sem atravessar parede. */
  private shove(x: number) {
    this.x = this.land ? this.land.slide(this.x, x, TUNING.halfWidth, this.y, this.solid, TUNING.step) : x;
  }

  /** Levado por um puxão: anda isto, até onde a rocha deixar, e ganha este embalo. */
  tug(dx: number, dy: number, dvx: number, dvy: number) {
    const { land } = this;
    this.vx += dvx;
    this.shove(this.x + dx);
    if (this.grounded) {
      const floor = land?.floor(this.x, TUNING.foot, this.y - TUNING.step - 1, this.y + TUNING.step + 1) ?? null;
      if (floor !== null) this.y = floor;
      else if (land) this.grounded = false;
      return;
    }
    this.vy += dvy;
    const roof = dy < 0 ? land?.ceiling(this.x, TUNING.halfWidth - 2, this.y - this.solid, this.y + dy - this.solid) ?? null : null;
    const floor = dy > 0 ? land?.floor(this.x, TUNING.foot, this.y, this.y + dy) ?? null : null;
    this.y = roof !== null ? roof + this.solid : floor ?? this.y + dy;
  }
  /** Outro o levantou, ou o arrancou do cipó. */
  hoist() {
    this.release();
    this.grounded = false;
    this.launch = this.slide = this.kick = this.edge = 0;
    this.leap = null;
    this.duck = this.poise = -1;
  }

  /** Levou um golpe: é jogado para trás e perde o controle por um instante. */
  knock(vx: number, vy: number, stun: number) {
    this.vx = vx;
    this.vy = vy;
    this.grounded = false;
    this.release();
    this.edge = 0;
    this.buffer = this.launch = this.slide = this.kick = this.through = 0;
    this.leap = null;
    this.duck = this.poise = -1;
    this.stun = stun;
  }

  /** Solta o cipó; por um instante não volta a agarrar o mesmo. */
  private release() {
    if (this.vine) this.let = { vine: this.vine, left: TUNING.climbAgain };
    this.vine = null;
  }

  /** Para de pé em `y`, vindo de um cipó ou da água. */
  private stand(y: number) {
    this.release();
    this.y = y;
    this.vy = 0;
    this.grounded = true;
    this.kicked = this.swimming = false;
    this.leap = null;
    this.poise = -1;
  }

  /** Com a cabeça debaixo d'água. */
  get submerged() {
    if (!this.land) return false;
    const line = this.land.water(this.x, this.y - 1);
    return line !== null && this.y - line > SWIM.under;
  }

  /** O fôlego acabou, e ele se debate. */
  get drowning() {
    return this.air <= 0 && !this.dead;
  }

  private breathe(dt: number, events: PlayerEvent[]) {
    if (this.dead) return;
    if (!this.submerged) {
      if (this.air < 0.5 && this.air + dt * SWIM.gasp >= 0.5) events.push('gasp');
      this.air = Math.min(1, this.air + dt * SWIM.gasp);
      this.choke = 0;
      return;
    }
    this.air = Math.max(0, this.air - dt / SWIM.breath - (events.includes('stroke') ? SWIM.effort : 0));
    // As bolhas contam o que resta: cada vez mais, até ele se debater.
    this.bubble -= dt;
    if (this.bubble <= 0) {
      this.bubble = this.air > 0 ? 0.22 + this.air * 2.1 : 0.09;
      events.push('bubble');
    }
    if (this.air > 0) return;
    this.choke += dt;
    if (this.choke < SWIM.drown) return;
    this.dead = true;
    events.push('drown');
  }

  /** Avança um passo fixo no terreno e devolve o que aconteceu. */
  step(dt: number, input: Controls, land: Land): PlayerEvent[] {
    this.land = land;
    const events = this.advance(dt, input, land);
    this.breathe(dt, events);
    this.floorY = land.floor(this.x, TUNING.foot, this.y - 2, this.y + 90) ?? this.y + 90;
    return events;
  }

  private advance(dt: number, input: Controls, land: Land): PlayerEvent[] {
    const t = TUNING;
    const m = this.speed;
    const events: PlayerEvent[] = [];
    if (this.stun > 0 || this.dead) {
      this.stun -= dt;
      input = { axis: 0, jumpPressed: false, coast: true };
      this.poise = -1;
    }
    if (this.let && (this.let.left -= dt) <= 0) this.let = null;
    this.edge = Math.max(0, this.edge - dt);
    this.dropping = Math.max(0, this.dropping - dt);

    const line = land.water(this.x, this.y - 1);
    const depth = line === null ? 0 : this.y - line;
    if (!this.swimming && depth > SWIM.deep) {
      // Mergulhou: a água segura a queda.
      this.swimming = true;
      if (Math.abs(this.vy) > 60) events.push('splash');
      this.release();
      this.grounded = false;
      this.vy *= 0.55;
      this.duck = this.poise = -1;
      this.leap = null;
      this.slide = this.launch = this.kick = this.wallLeft = this.buffer = 0;
      this.kicked = false;
    }
    if (this.swimming) {
      this.swim(dt, input, land, depth, events);
      return events;
    }
    if (!this.vine && this.reach(input, land)) events.push('grab');
    if (this.vine) {
      this.climb(dt, input, land, events);
      return events;
    }

    if (this.ducking) {
      this.duck += dt;
      this.slide = Math.max(0, this.slide - dt);
      // Soltou o botão: levanta, e nada mais. Abaixar é gesto de paz, não arma golpe nenhum.
      if (!input.jumpHeld && !this.sliding && this.duck >= t.duckTime) this.duck = -1;
    }

    const released = this.hold(dt, input, events);

    // Abaixado, armando o bote ou carregando o arremesso ele não anda, mas pode se virar.
    const target = this.ducking || this.coiling || input.slow ? 0 : input.axis * t.runSpeed * m;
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
    } else if (this.sliding) this.glide(dt, land);
    else if (!this.grounded && !input.coast && Math.abs(this.vx) > t.runSpeed) {
      // Acabou o impulso: freia até a velocidade normal.
      const side = Math.sign(this.vx);
      this.vx = approach(this.vx, input.axis * side < 0 ? target : side * t.runSpeed * m, (this.leap === 'pounce' ? t.pounceBrake : this.carrying && input.axis * side >= 0 ? t.carryBrake : t.overBrake) * dt);
    } else if (this.grounded || !(input.coast || keep)) this.vx = approach(this.vx, target, rate * dt);

    if (this.launch <= 0 && !this.sliding && this.kick <= 0 && input.axis !== 0 && Math.sign(input.axis) !== this.facing) {
      this.facing = input.axis > 0 ? 1 : -1;
      if (this.grounded) events.push('turn');
    }

    this.buffer -= dt;
    this.push = this.grounded ? this.push - dt : 0;
    this.slideWait -= dt;
    if (released || (input.jumpPressed && this.poise < 0)) {
      this.buffer = t.buffer;
      this.queued = released ?? this.nextJump(input.aimX, input.aimY);
      this.queuedSide = input.aimX ? (input.aimX < 0 ? -1 : 1) : this.facing;
    }
    if (this.footing && this.buffer > 0 && this.canJump(this.queued) && (this.grounded || this.queued !== 'duck')) {
      const kind = this.queued;
      this.edge = 0;
      this.buffer = 0;
      if (kind === 'duck') this.duck = 0;
      else if (kind === 'slide') {
        this.duck = 0;
        this.slide = t.slideTime;
        this.slideWait = t.slideCooldown;
        this.facing = this.queuedSide;
        this.vx = this.facing * t.slideSpeed * m * (input.slow ? t.aimDash : 1);
      }
      else {
        const leap = kind === 'jump' ? null : kind;
        const height = (leap === 'pounce' ? t.pounceHeight : leap ? t.slideJumpHeight : t.jumpHeight) * this.pace;
        this.vy = -this.bound(height);
        this.grounded = false;
        this.duck = -1;
        this.leap = leap;
        this.through = leap ? 0 : t.throughTime;
        // O pulo comum só leva a velocidade que ele já tinha; para trás, no meio do deslize, perde o embalo.
        this.carrying = leap === 'slideJump' || (!leap && this.carrying && !this.sliding);
        if (leap) {
          const weight = (input.slow ? t.aimDash : 1) * m;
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
      this.vy = -this.bound(t.wallJumpHeight * this.pace);
      const away = input.axis * this.wall < 0;
      this.facing = this.wall > 0 === away ? -1 : 1;
      this.vx = away ? this.facing * t.wallSpeed : 0;
      this.kick = away ? t.wallTime : 0;
      this.launch = this.wallLeft = 0;
      this.carrying = false;
      this.leap = null;
      events.push('wallJump');
    }

    // Segurando para baixo numa plataforma fina, desce por ela.
    const down = (input.aimY ?? 0) > 0.8 && !input.slow && !this.ducking && Math.abs(input.aimX ?? 0) < 0.5;
    this.sinking = down && this.grounded && land.thin(this.x, t.foot, this.y) ? this.sinking + dt : 0;
    if (this.sinking >= t.sink) {
      this.sinking = 0;
      this.dropping = 0.2;
      this.grounded = false;
      this.vy = 40;
    }

    if (this.grounded) this.lift = 1;
    else {
      const g = t.gravity * this.lift ** 2 * (this.vy >= 0 ? t.fallGravity : 1);
      const before = this.vy;
      const held = this.leaning !== 0 && this.vy >= 0 && !down;
      this.vy = held ? approach(this.vy, t.wallFall, (this.vy > t.wallFall ? t.wallGrip : g) * dt) : Math.min(this.vy + g * dt, t.maxFall);
      const from = this.y;
      this.y += ((before + this.vy) / 2) * dt;
      const floor = this.vy > 0 ? land.floor(this.x, t.foot, from, this.y, this.dropping > 0) : null;
      const roof = this.vy < 0 ? land.ceiling(this.x, t.halfWidth - 2, from - this.solid, this.y - this.solid) : null;
      if (roof !== null) {
        this.y = roof + this.solid;
        this.vy = 0;
      }
      if (floor !== null) {
        this.impact = this.vy;
        this.y = floor;
        this.vy = 0;
        this.grounded = true;
        this.launch = this.kick = this.wallLeft = this.dropping = 0;
        this.kicked = false;
        this.leap = null;
        events.push('land');
      }
    }

    const to = this.x + this.vx * dt;
    this.x = land.slide(this.x, to, t.halfWidth, this.y, this.solid, this.grounded ? t.step : 3);
    const blocked = this.x !== to;
    const side = this.vx > 0 ? 1 : -1;
    if (blocked) this.vx = this.launch = this.slide = this.kick = 0;
    if (this.grounded) {
      const floor = land.floor(this.x, t.foot, this.y - t.step - 1, this.y + t.step + 1);
      if (floor !== null) this.y = floor;
      else {
        if (this.poise >= 0) { this.buffer = t.buffer; this.queued = 'jump'; }
        // Passou da beira: cai, com o embalo que tinha.
        this.grounded = false;
        this.edge = t.edgeGrace;
        this.carrying = this.sliding;
        this.slide = 0;
        this.duck = this.poise = -1;
      }
    }
    const was = this.wallLeft > 0 ? this.wall : 0;
    this.wallLeft = Math.max(0, this.wallLeft - dt);
    if (!this.grounded) {
      // Encosta-se na parede em que bateu ou contra a qual faz força, e fica até se afastar.
      for (const s of [-1, 1] as const) {
        if (!((blocked && side === s) || Math.sign(input.axis) === s || was === s) || !land.wall(this.x, t.halfWidth, this.y, this.solid, s)) continue;
        this.wall = s;
        this.wallLeft = t.wallGrace;
        this.leap = null;
      }
    }
    return events;
  }

  /**
   * O botão de pulo espera para saber se é um toque ou se ele quer armar o bote.
   * Correndo, o toque tem uma pequena folga antes de começar a frear.
   */
  private hold(dt: number, input: Controls, events: PlayerEvent[]): JumpKind | null {
    const [aimX, aimY] = [input.aimX ?? 0, input.aimY ?? 0];
    if (this.poise < 0) {
      if (input.jumpPressed && input.jumpHeld && !this.sliding && this.grounded && !this.ducking && this.canJump('jump') && jumpKind(aimX, aimY) === 'jump') {
        this.runningTap = input.axis || Math.abs(this.vx) >= 45 ? 0.045 : 0;
        this.poise = 0;
      }
      return null;
    }
    if (input.jumpHeld) {
      const was = this.coiling;
      this.poise += dt;
      if (this.coiling && !was) events.push('coil');
      return null;
    }
    // Apontando para baixo ao soltar, desiste.
    const kind = jumpKind(aimX, aimY) === 'jump' ? this.nextJump(aimX, aimY) : null;
    this.poise = -1;
    return kind;
  }

  /** Deslizando, a descida embala e a subida freia. */
  private glide(dt: number, land: Land) {
    const t = TUNING;
    const way = Math.sign(this.vx) || this.facing;
    const [back, front] = [land.floor(this.x - way * 4, 0, this.y - 9, this.y + 9), land.floor(this.x + way * 4, 0, this.y - 9, this.y + 9)];
    const slope = back === null || front === null ? 0 : (front - back) / 8;
    if (slope > 0.3) this.slide = Math.min(t.slideTime, this.slide + dt);
    this.vx = slope > 0 ? approach(this.vx, way * t.slideMax, 420 * slope * dt) : approach(this.vx, 0, t.slideBrake * (1 - slope * 1.4) * dt);
  }

  /** Direcional para cima agarra o cipó que estiver ao alcance; para baixo, o que desce de onde ele pisa. No ar, ele se agarra sozinho, a não ser que aponte para baixo. */
  private reach(input: Controls, land: Land): boolean {
    const [aimX, aimY] = [input.aimX ?? 0, input.aimY ?? 0];
    if (input.slow || this.stun > 0 || this.dead || this.ducking) return false;
    const upright = Math.abs(aimX) <= Math.abs(aimY) * 1.4;
    const below = upright && aimY > 0.6 && this.grounded;
    const asks = upright && aimY <= -0.45;
    const passing = !this.grounded && !this.leaping && aimY < 0.5;
    if (!below && !asks && !passing) return false;
    let vine = land.vine(this.x, below ? this.y + 8 : this.y, this.solid, asks ? TUNING.climbReach : below ? 8 : TUNING.climbCatch);
    // De pé no alto de um, com outro subindo dali: quer o de cima.
    if (vine && !below && this.grounded && vine.y0 > this.y - 12) vine = land.vine(this.x, this.y - 12, this.solid, TUNING.climbReach);
    if (!vine || (this.let?.vine === vine && !below) || (below && vine.y1 < this.y + 12)) return false;
    // De pé no alto dele, não há mais para onde subir.
    if (!below && this.grounded && vine.y0 > this.y - 12) return false;
    this.vine = vine;
    if (below) this.y += 3;
    this.vx = this.vy = this.launch = this.kick = this.slide = this.wallLeft = this.buffer = this.through = 0;
    this.grounded = this.kicked = this.carrying = false;
    this.leap = null;
    this.edge = 0;
    return true;
  }

  /** A velocidade de saída de um pulo que chega a essa altura. */
  private bound(height: number) {
    this.lift = this.spring;
    return Math.sqrt(2 * TUNING.gravity * height) * this.lift;
  }

  private climb(dt: number, input: Controls, land: Land, events: PlayerEvent[]) {
    const t = TUNING;
    const vine = this.vine!;
    const m = this.speed;
    const [aimX, aimY] = [input.aimX ?? input.axis, input.aimY ?? 0];
    this.x = approach(this.x, vine.x, 110 * dt);
    if (input.axis) this.facing = input.axis > 0 ? 1 : -1;
    const want = input.slow || Math.abs(aimY) < 0.35 || Math.abs(aimX) > Math.abs(aimY) * 1.4 ? 0 : aimY < 0 ? -t.climbUp * m : t.climbDown;
    this.vy = approach(this.vy, want, 900 * dt);
    if (input.jumpPressed) {
      this.release();
      this.grounded = false;
      if (aimY > 0.6 && !input.axis) {
        // Largou porque quis: não volta a ele na queda.
        this.vy = 30;
        this.let!.left = 1.2;
      } else {
        this.vy = -this.bound(t.climbJump * this.pace);
        this.vx = Math.sign(input.axis) * t.climbLeap * m;
        this.carrying = true;
        this.through = t.throughTime;
        events.push('jump');
      }
      return;
    }
    const from = this.y;
    let to = from + this.vy * dt;
    if (this.vy < 0) {
      const roof = land.ceiling(this.x, 3, from - this.solid, to - this.solid);
      if (roof !== null) to = roof + this.solid;
      if (to <= vine.y0) {
        // No alto: de pé, se houver onde pisar.
        const floor = land.floor(this.x, t.foot, vine.y0 - 4, vine.y0 + 4);
        if (floor !== null) return this.stand(floor);
        to = vine.y0;
      }
      if (to > from + this.vy * dt) this.vy = 0;
    } else if (this.vy > 0) {
      const floor = land.floor(this.x, t.foot, from, to, true);
      if (floor !== null) {
        events.push('land');
        this.impact = 0;
        return this.stand(floor);
      }
      if (to > vine.y1 + 14) {
        this.release();
        return;
      }
    }
    this.y = to;
    // Para o lado, sai andando, se houver chão na altura dos pés.
    if (input.axis && Math.abs(aimX) > Math.abs(aimY)) {
      const floor = land.floor(this.x + Math.sign(input.axis) * 9, 2, this.y - 8, this.y + 5);
      if (floor !== null && land.ceiling(this.x, 4, this.y - this.solid, floor - this.solid) === null) {
        this.stand(floor);
        this.vx = Math.sign(input.axis) * 40;
      }
    }
  }

  private swim(dt: number, input: Controls, land: Land, depth: number, events: PlayerEvent[]) {
    const t = TUNING;
    // Sem fôlego, as forças vão embora; no fim, só se debate.
    const m = this.speed * (this.air > SWIM.weak ? 1 : this.air > 0 ? 0.72 : 0.4);
    const [aimX, aimY] = [input.aimX || input.axis, input.aimY ?? 0];
    const size = Math.hypot(aimX, aimY);
    this.slideWait -= dt;
    this.launch = Math.max(0, this.launch - dt);
    const surface = depth < 21;
    if (input.jumpPressed && this.slideWait <= 0) {
      if (surface && aimY < 0.5) {
        // Salta para fora d'água.
        this.swimming = false;
        this.vy = -this.bound(SWIM.leap * this.pace);
        if (input.axis) this.vx = Math.sign(input.axis) * Math.max(Math.abs(this.vx), SWIM.leapSpeed * m);
        this.carrying = true;
        this.y -= Math.max(0, depth - SWIM.deep + 1);
        events.push('jump', 'splash');
        return;
      }
      const way = size > 0.2 ? { x: aimX / size, y: aimY / size } : { x: this.facing, y: 0 };
      this.vx = way.x * SWIM.stroke * m;
      this.vy = way.y * SWIM.stroke * m;
      this.launch = SWIM.strokeTime;
      this.slideWait = SWIM.strokeWait;
      events.push('stroke');
    }
    if (this.launch <= 0) {
      const top = SWIM.speed * m * Math.min(1, size) * (input.slow ? 0.4 : 1);
      const push = size > 0.2 && !input.coast ? 1 : 0;
      const goalX = push ? (aimX / size) * top : 0;
      // Solto, ele boia: sobe devagar e fica na linha d'água.
      let goalY = push && Math.abs(aimY) > 0.25 ? (aimY / size) * top : this.dead ? 14 : depth > 30 ? -SWIM.rise : (SWIM.float - depth) * 5;
      if (depth <= SWIM.float && goalY < 0) goalY = (SWIM.float - depth) * 5;
      const grip = push ? SWIM.accel : SWIM.accel * 0.45;
      this.vx = approach(this.vx, goalX, grip * dt);
      this.vy = approach(this.vy, goalY, grip * dt);
    }
    if (Math.abs(this.vx) > 8 && input.axis) this.facing = this.vx > 0 ? 1 : -1;
    const from = this.y;
    let to = from + this.vy * dt;
    const line = from - depth;
    // Só o salto tira o corpo da água.
    if (depth > 0 && to < line + SWIM.float - 3) {
      to = Math.max(to, Math.min(from, line + SWIM.float - 3));
      this.vy = Math.max(this.vy, -10);
    }
    const floor = this.vy >= 0 ? land.floor(this.x, t.foot, from, to + 0.5, true) : null;
    const roof = this.vy < 0 ? land.ceiling(this.x, t.halfWidth - 2, from - SWIM.tall, to - SWIM.tall) : null;
    if (roof !== null) {
      to = roof + SWIM.tall;
      this.vy = 0;
    }
    if (floor !== null) {
      to = floor;
      this.vy = 0;
    }
    this.y = to;
    const goal = this.x + this.vx * dt;
    // Na beira, sobe sozinho um degrau para a terra.
    this.x = land.slide(this.x, goal, t.halfWidth, this.y, SWIM.tall, surface ? 14 : 8);
    if (this.x !== goal) this.vx = 0;
    const ground = land.floor(this.x, t.foot, this.y - (surface ? 14 : 8), this.y + 1, true);
    if (ground !== null && ground < this.y) this.y = ground;
    const now = land.water(this.x, this.y - 1);
    const left = now === null ? 0 : this.y - now;
    if (left < SWIM.shallow) {
      const bottom = land.floor(this.x, t.foot, this.y - 2, this.y + 4);
      if (bottom !== null) this.stand(bottom);
      else if (left <= 0) this.swimming = false;
    }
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
