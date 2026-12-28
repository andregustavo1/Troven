import { Combat } from './combat';
import { Player } from './player';
import { CHRONOS, type SkillName } from './skills';
import { Ally } from './snowman';

/** Um pinguim que luta: corpo, lança e habilidade. O jogador e o clone são iguais nisto. */
export class Fighter {
  readonly player = new Player();
  readonly combat = new Combat();
  skill: SkillName | null = null;
  /** Segundos que restam do tempo lento que ele ativou. */
  chronos = 0;
  ally: Ally | null = null;

  get x() {
    return this.player.x;
  }

  get alive() {
    return !this.player.dead;
  }

  get box() {
    return this.player.hurtbox;
  }

  /** Velocidade de tudo o que ele faz, contra este adversário. */
  paceAgainst(foe: Fighter) {
    return foe.chronos > 0 ? CHRONOS.speed : 1;
  }

  /** O parry perfeito ativa a habilidade equipada; o aliado novo toma o lugar do antigo. */
  useSkill(foeX: number, width: number): SkillName | null {
    if (this.skill === 'chronos') this.chronos = CHRONOS.time;
    if (this.skill === 'loyalty') this.combat.gainLoyalty();
    if (this.skill === 'ally') {
      // Atrás dele, longe do inimigo; sem espaço ali, na frente.
      const side = foeX > this.x ? -1 : 1;
      const behind = this.x + side * 28;
      this.ally = new Ally(behind > 12 && behind < width - 12 ? behind : this.x - side * 28);
    }
    return this.skill;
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
    this.ally = null;
    this.combat.loyalty = 0;
  }

  reset(x: number, facing: 1 | -1) {
    this.player.revive(x, facing);
    this.combat.reset();
    this.clearSkill();
  }
}
