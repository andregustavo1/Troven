import { Brain } from './brain';
import { Combat, type Defense } from './combat';
import { Health, STUN } from './health';
import { Player } from './player';
import { CHRONOS, TWIN_TIME, type SkillName } from './skills';
import { Ally } from './snowman';
import { Spectrum } from './spectrum';

/** Atordoamento de quem leva um golpe e continua de pé. */
const HURT_STUN = 0.2;

/** O irmão gêmeo: luta sozinho, com as mesmas regras, até o tempo acabar ou ser derrubado. */
export class Twin {
  readonly fighter = new Fighter();
  readonly brain = new Brain();
  left = TWIN_TIME;

  constructor(x: number, facing: 1 | -1) {
    this.fighter.reset(x, facing);
    this.brain.reset(0.15);
  }

  /** Conta o tempo; falso quando ele deve sumir. Derrubado, ainda cai antes de ir. */
  tick(dt: number): boolean {
    this.left -= dt;
    if (!this.fighter.alive) this.left = Math.min(this.left, 0.6);
    return this.left > 0;
  }
}

/** Um pinguim que luta: corpo, lança e habilidade. O jogador e o clone são iguais nisto. */
export class Fighter {
  readonly player = new Player();
  readonly combat = new Combat();
  private dazed = false;
  /** As passivas de uma vez por luta que já entraram nesta. */
  private spent = new Set<SkillName>();
  /** Habilidades equipadas: todas se ativam juntas. Contra os inimigos, só há a do cajado que está na mão. */
  skills: readonly SkillName[] = [];
  /** Golpes que aguenta: 1, a não ser no combate contra o clone. */
  health = new Health(1);
  /** Repete o que ele faz, enquanto ativo. */
  readonly spectrum = new Spectrum();
  /** Segundos que restam do tempo lento que ele ativou; sem fim, no do cajado. */
  chronos = 0;
  /** Segundos que restam do congelamento da névoa: tudo o que é dele fica mais lento. */
  chill = 0;
  /** Segundos sem que nada o derrube, logo depois de renascer. */
  grace = 0;
  ally: Ally | null = null;
  /** Aliados desmanchados que ainda têm bolas no ar. */
  fallen: Ally[] = [];
  twin: Twin | null = null;

  get skill(): SkillName | null {
    return this.skills[0] ?? null;
  }

  set skill(name: SkillName | null) {
    this.skills = name ? [name] : [];
  }

  get x() {
    return this.player.x;
  }

  get looking() {
    return this.player.facing;
  }

  get alive() {
    return !this.player.dead;
  }

  get box() {
    return this.player.hurtbox;
  }

  /** O aliado se desmancha, mas o que ele já jogou continua. */
  breakAlly() {
    if (!this.ally) return;
    this.ally.crumble();
    this.fallen.push(this.ally);
    this.ally = null;
  }

  /** O aliado e os que só têm bolas no ar, já sem os que terminaram. */
  get throwers(): Ally[] {
    this.fallen = this.fallen.filter((a) => a.balls.length);
    return this.ally ? [this.ally, ...this.fallen] : [...this.fallen];
  }

  /** Ele e o irmão, se estiver na luta. */
  get team(): Fighter[] {
    return this.twin ? [this, this.twin.fighter] : [this];
  }

  /** Velocidade de tudo o que ele faz, contra este adversário. */
  paceAgainst(foe: Fighter) {
    return foe.chronos > 0 ? CHRONOS.speed : 1;
  }

  /** Ativa as habilidades equipadas; o aliado novo toma o lugar do antigo. */
  useSkill(foeX: number, width: number): SkillName | null {
    if (this.skills.includes('chronos')) this.chronos = CHRONOS.time;
    if (this.skills.includes('loyalty')) this.combat.gainLoyalty();
    if (this.skills.includes('ninja')) this.combat.blink = true;
    if (this.skills.includes('spectrum')) this.spectrum.start();
    // Atrás dele, longe do inimigo; sem espaço ali, na frente.
    const side = foeX > this.x ? -1 : 1;
    const behind = this.x + side * 28;
    const spot = behind > 12 && behind < width - 12 ? behind : this.x - side * 28;
    if (this.skills.includes('ally')) {
      this.breakAlly();
      this.ally = new Ally(spot);
    }
    if (this.skills.includes('twin')) {
      // Com o boneco atrás, o irmão entra pela frente, se couber.
      const front = this.x * 2 - spot;
      this.twin = new Twin(this.ally && front > 12 && front < width - 12 ? front : spot, side > 0 ? -1 : 1);
    }
    return this.skill;
  }

  /**
   * As passivas do cajado na mão, na aventura. O boneco aliado entra com a luta começada, uma vez por luta;
   * o espectro acompanha a lança dele, sempre. Devolve a que acabou de entrar.
   */
  passive(foeX: number, width: number, started: boolean): SkillName | null {
    const { skill } = this;
    this.combat.gift.blink = skill === 'ninja';
    this.combat.gift.loyal = skill === 'loyalty';
    if (!this.alive) return null;
    if (skill === 'spectrum' && !this.spectrum.active) {
      this.spectrum.start(true);
      return skill;
    }
    if (skill !== 'ally' || !started || this.spent.has(skill)) return null;
    this.spent.add(skill);
    return this.useSkill(foeX, width);
  }

  /** Acertou um golpe crítico: com o cajado do Skraev na mão, o tempo fica lento; de novo, a contagem recomeça. */
  crit(): boolean {
    if (this.skill !== 'chronos') return false;
    this.chronos = CHRONOS.time;
    return true;
  }

  /** Luta nova: tudo o que estava ativo acaba, e as de uma vez por luta voltam a valer. */
  renew() {
    this.clearSkill();
    this.spent.clear();
    this.chill = this.grace = 0;
  }

  /** Dá para trocar de cajado: com a mão livre ou o atual em punho, sem golpe nem parry no meio, e com o outro à mão. */
  get canSwap() {
    const { canReachOther, aiming, stabbing, parrying } = this.combat;
    return this.alive && this.player.stun <= 0 && canReachOther && !aiming && !stabbing && !parrying;
  }

  /** Um ataque chegou, vindo do lado `from`: vale o melhor entre o parry dele e o do espectro. */
  defend(from: 1 | -1): { defense: Defense; echoed: boolean } {
    const own = this.combat.defend(this.player.facing, from);
    if (own === 'perfect') return { defense: own, echoed: false };
    const echo = this.spectrum.defend(from);
    return !echo || (own && echo === 'block') ? { defense: own, echoed: false } : { defense: echo, echoed: true };
  }

  /** Um golpe entrou: perde 1 de vida e, se ainda sobrar alguma, é só jogado para trás. */
  hurt(from: 1 | -1) {
    if (!this.alive) return;
    this.health.damage(1);
    this.dazed = false;
    if (this.health.current === 0) this.fall(from);
    else this.player.knock(-from * 130, -90, HURT_STUN);
  }

  /** Atordoado por um parry perfeito, e não só empurrado por um golpe. */
  get stunned() {
    return this.alive && this.dazed && this.player.stun > 0;
  }

  /** O próprio golpe voltou por um parry perfeito: não fere, mas atordoa, e o que ele preparava se perde. */
  daze(from: 1 | -1) {
    if (!this.alive) return;
    this.player.knock(-from * 130, -90, STUN);
    this.dazed = true;
    this.combat.interrupt();
  }

  /** O golpe seria o fim: com o cajado da fênix na mão, uma vez por luta, ele renasce. */
  rise(): boolean {
    if (this.skill !== 'rebirth' || this.spent.has('rebirth')) return false;
    this.spent.add('rebirth');
    return true;
  }

  /** Já renasceu nesta luta: os olhos dele ardem até ela acabar. */
  get reborn() {
    return this.spent.has('rebirth');
  }

  /** O golpe de um chefe chegou: o parry perfeito não custa nada, o bloqueio empurra e, sem defesa, ele cai. Diz se caiu. */
  suffer(defense: Defense, from: 1 | -1, push: number): boolean {
    if (defense === 'block') this.player.vx = -from * push;
    if (defense) return false;
    this.fall(from);
    return true;
  }

  /** Derrubado por um golpe vindo do lado `from`. */
  fall(from: 1 | -1) {
    if (this.grace > 0) return;
    this.player.facing = from;
    this.player.knock(-from * 110, -150, 0.35);
    this.player.dead = true;
    this.combat.disarm(this.player);
  }

  /** A lança desta habilidade se quebrou: tudo o que ela deixou ativo nele para na hora. O que veio da outra continua. */
  quench(skill: SkillName | null) {
    if (skill === 'ally') {
      this.ally = null;
      this.fallen = [];
    }
    if (skill === 'chronos') this.chronos = 0;
    if (skill === 'spectrum') this.spectrum.clear();
    // Os olhos deixam de arder.
    if (skill === 'rebirth') this.spent.delete(skill);
    if (skill === 'ninja') this.combat.gift.blink = false;
    if (skill === 'loyalty') this.combat.gift.loyal = false;
  }

  /** De pé de novo onde caiu, sem a lança que se quebrou, e `grace` segundos sem que nada o derrube. `fresh`: há uma nova para a mão. */
  recover(grace: number, fresh = true) {
    this.player.revive(this.player.x, this.player.facing);
    this.combat.replace(fresh);
    this.dazed = false;
    this.chill = 0;
    this.grace = grace;
  }

  /** Encerra o que a habilidade deixou ativo. */
  clearSkill() {
    this.chronos = 0;
    this.ally = this.twin = null;
    this.fallen = [];
    this.combat.loyalty = 0;
    this.combat.blink = false;
    this.spectrum.clear();
  }

  reset(x: number, facing: 1 | -1) {
    this.dazed = false;
    this.player.revive(x, facing);
    this.combat.reset();
    this.health.refill();
    this.renew();
  }
}
