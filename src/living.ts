/**
 * O que faz um inimigo parecer vivo, qualquer que seja o corpo dele: partes com vida própria, tontura e dor.
 * As regras gerais estão em `INIMIGOS.md`; cada inimigo diz quais partes tem, onde ficam e o que perde com elas.
 */

/** Como está uma parte: inteira, ferida (metade da vida) ou quebrada. */
export type Harm = 0 | 1 | 2;
export const WHOLE = 0, HURT = 1, BROKEN = 2;

/** Uma parte do corpo. Todo golpe tira vida do corpo e, na mesma medida, da parte em que pegou. */
export class Limb {
  private left: number;

  constructor(readonly max: number) {
    this.left = max;
  }

  get harm(): Harm {
    return this.left <= 1e-6 ? BROKEN : this.left <= this.max / 2 + 1e-6 ? HURT : WHOLE;
  }

  /** Leva o golpe; devolve o estado novo, só quando ele muda. */
  strike(damage: number): Harm | null {
    const before = this.harm;
    this.left = Math.max(0, this.left - damage);
    return this.harm === before ? null : this.harm;
  }

  heal() {
    this.left = this.max;
  }
}

/** Tontura: pancadas seguidas na cabeça se somam até atordoar. Quem já ficou tonto aguenta mais da próxima vez. */
export const DIZZY = { limit: 6, harder: 1.6, stun: 0.8, wait: 0.8, fade: 1 };

export class Dizziness {
  private level = 0;
  private limit = DIZZY.limit;
  private calm = 0;

  /** Pancada na cabeça; verdadeiro quando ela atordoa. */
  strike(damage: number): boolean {
    this.level += damage;
    this.calm = 0;
    if (this.level < this.limit - 1e-6) return false;
    this.level = 0;
    this.limit *= DIZZY.harder;
    return true;
  }

  /** Sem levar mais na cabeça, passa aos poucos. */
  update(dt: number) {
    this.calm += dt;
    if (this.calm > DIZZY.wait) this.level = Math.max(0, this.level - DIZZY.fade * dt);
  }

  reset() {
    this.level = this.calm = 0;
    this.limit = DIZZY.limit;
  }
}

/** Dor forte o bastante para fazê-lo recuar, de 0 a 1 (o peso da pancada), e o fôlego até recuar de novo. */
const FLINCH = { from: 0.12, base: 0.16, extra: 0.26, again: 1.6 };

/** Dor: aperta os olhos, recua se estiver livre e depois olha para onde doeu. */
export class Pain {
  /** Segundos de olhos apertados. */
  wince = 0;
  /** Segundos recuando. */
  flinch = 0;
  /** Segundos olhando para a ferida, depois de abrir os olhos. */
  tend = 0;
  private brave = 0;

  /** `free`: não está no meio de um ataque. A dor nunca interrompe um golpe; só o parry e a tontura fazem isso. */
  feel(weight: number, free: boolean) {
    this.wince = Math.max(this.wince, 0.14 + weight * 0.3);
    this.tend = this.wince + 0.3 + weight * 0.3;
    if (!free || weight < FLINCH.from || this.brave > 0) return;
    this.flinch = FLINCH.base + weight * FLINCH.extra;
    this.brave = FLINCH.again;
  }

  update(dt: number) {
    this.wince = Math.max(0, this.wince - dt);
    this.flinch = Math.max(0, this.flinch - dt);
    this.tend = Math.max(0, this.tend - dt);
    this.brave = Math.max(0, this.brave - dt);
  }

  reset() {
    this.wince = this.flinch = this.tend = this.brave = 0;
  }
}

/** A lança, aos olhos do inimigo: onde está a ponta e para onde vai. */
export interface Menace {
  /** Na mão, sendo mirada, no meio do espeto, voando ou longe da mão do pinguim. */
  state: 'held' | 'aiming' | 'stabbing' | 'flying' | 'away';
  x: number;
  y: number;
  angle: number;
}

/** Segundos que o inimigo fica atordoado quando um parry devolve o golpe dele: não perde vida, mas perde o ataque. */
export const STUN = 0.5;
