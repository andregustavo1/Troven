import { Brain } from './brain';
import { COMBAT, Combat, type CombatEvent, type Defense } from './combat';
import { Health } from './health';
import { Player } from './player';
import { CHRONOS, SKILL_COOLDOWN, TWIN_TIME, type SkillName } from './skills';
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
  /** Quanto falta para cada habilidade poder ser usada de novo. Corre também com o cajado nas costas. */
  private waits = new Map<SkillName, number>();
  /** Habilidades equipadas: todas se ativam juntas. Contra os inimigos, só há a do cajado que está na mão. */
  skills: readonly SkillName[] = [];
  /** Golpes que aguenta: 1, a não ser no combate contra o clone. */
  health = new Health(1);
  /** Repete o que ele faz, enquanto ativo. */
  readonly spectrum = new Spectrum();
  /** Segundos que restam do tempo lento que ele ativou. */
  chronos = 0;
  /** Segundos que restam do congelamento da névoa: tudo o que é dele fica mais lento. */
  chill = 0;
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

  /** Segundos que faltam para a habilidade da vez. O Spectrum não tem espera: só o tempo que ele ainda dura. */
  get wait() {
    if (this.skill === 'spectrum') return this.spectrum.left;
    return (this.skill && this.waits.get(this.skill)) || 0;
  }

  cool(dt: number) {
    // A do Cronus só corre depois que o tempo volta ao normal.
    for (const [name, left] of this.waits) if (name !== 'chronos' || this.chronos <= 0) this.waits.set(name, Math.max(0, left - dt));
  }

  /** O parry perfeito zera a espera de todas. */
  refresh() {
    this.waits.clear();
  }

  /** O botão faria algo agora? O teleporte precisa da lança fora da mão, e a lealdade, de lugar para mais um acúmulo. */
  get castReady() {
    const { skill } = this;
    if (skill === 'loyalty' && this.combat.loyalty >= COMBAT.loyaltyMax) return false;
    return skill !== null && this.alive && this.player.stun <= 0 && this.wait <= 0 && (skill !== 'ninja' || this.combat.canLeap);
  }

  /** Dá para trocar de cajado: com o atual na mão, sem golpe nem parry no meio. */
  get canSwap() {
    const { armed, aiming, stabbing, parrying } = this.combat;
    return this.alive && this.player.stun <= 0 && armed && !aiming && !stabbing && !parrying;
  }

  /** Aperta o botão de habilidade; devolve o que ela fez com o corpo, ou nulo se não saiu. */
  cast(foeX: number, width: number): { skill: SkillName; event: CombatEvent | null } | null {
    const { skill } = this;
    if (!skill || !this.castReady) return null;
    this.waits.set(skill, SKILL_COOLDOWN);
    if (skill === 'ninja') return { skill, event: this.combat.leap(this.player, width) };
    this.useSkill(foeX, width);
    return { skill, event: null };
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
    if (this.health.current === 0) this.fall(from);
    else this.player.knock(-from * 130, -90, HURT_STUN);
  }

  /** Derrubado por um golpe vindo do lado `from`. */
  fall(from: 1 | -1) {
    this.player.facing = from;
    this.player.knock(-from * 110, -150, 0.35);
    this.player.dead = true;
    this.combat.disarm(this.player);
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
    this.player.revive(x, facing);
    this.combat.reset();
    this.health.refill();
    this.clearSkill();
    this.refresh();
    this.chill = 0;
  }
}
