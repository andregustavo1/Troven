import type { AttackStage } from '../figure/animations';

/** A espada inicial do Veloren é lenta. */
const SWORD_TEMPO = 0.8;
/** Tempos do `basic_double_slash`, em segundos. */
const STRIKES: Record<AttackStage, number>[] = [
  { buildup: 0.15, action: 0.05, recover: 0.1 },
  { buildup: 0.1, action: 0.1, recover: 0.2 },
];

/** Combo de dois golpes: atacar de novo durante o golpe emenda o segundo. */
export class Attack {
  active = false;
  strike = 0;
  stage: AttackStage = 'buildup';
  /** Verdadeiro só no passo em que o golpe acerta. */
  landed = false;
  private timer = 0;

  /** `tempo` divide todas as durações: menor é mais lento. */
  constructor(private readonly tempo = SWORD_TEMPO) {}

  private get duration() {
    return STRIKES[this.strike][this.stage] / this.tempo;
  }

  /** Fração já decorrida da etapa atual, de 0 a 1. */
  get progress() {
    return Math.min(1, this.timer / this.duration);
  }

  cancel() {
    this.active = this.landed = false;
  }

  /** `wanted` = botão apertado ou toque guardado. Devolve true se o consumiu. */
  step(wanted: boolean, dt: number): boolean {
    this.landed = false;
    if (!this.active) {
      if (!wanted) return false;
      this.active = true;
      this.enter(0, 'buildup');
      return true;
    }
    this.timer += dt;
    if (this.timer < this.duration) return false;
    if (this.stage === 'buildup') {
      this.enter(this.strike, 'action');
    } else if (this.stage === 'action') {
      // Emendar pula a recuperação deste golpe.
      if (wanted && this.strike + 1 < STRIKES.length) {
        this.enter(this.strike + 1, 'buildup');
        return true;
      }
      this.enter(this.strike, 'recover');
    } else {
      this.active = false;
    }
    return false;
  }

  private enter(strike: number, stage: AttackStage) {
    this.strike = strike;
    this.stage = stage;
    this.timer = 0;
    this.landed = stage === 'action';
  }
}
