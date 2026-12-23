import type { AttackStage } from '../figure/animations';

/** A espada inicial do Veloren é lenta. */
const SWORD_TEMPO = 0.8;
/** Segundos entre o começo de um golpe e o do seguinte. */
const SWORD_INTERVAL = 1;
/** Um toque adiantado até este tempo é guardado; antes disso, é ignorado. */
const EARLY = 0.3;
/** Duração das etapas, em segundos. */
const STAGES: Record<AttackStage, number> = { buildup: 0.15, action: 0.08, recover: 0.2 };
/** Variações do golpe, que se alternam. */
export const STRIKES = 3;

/** Um golpe por vez, alternando as variações. */
export class Attack {
  active = false;
  /** Qual das variações. */
  strike = STRIKES - 1;
  stage: AttackStage = 'buildup';
  /** Verdadeiro só no passo em que o golpe acerta. */
  landed = false;
  private timer = 0;
  /** Quanto falta para poder golpear de novo. */
  private wait = 0;

  /** `tempo` divide a duração das etapas: menor é mais lento. */
  constructor(
    private readonly tempo = SWORD_TEMPO,
    private readonly interval = SWORD_INTERVAL,
  ) {}

  private get duration() {
    return STAGES[this.stage] / this.tempo;
  }

  /** Fração já decorrida da etapa atual, de 0 a 1. */
  get progress() {
    return Math.min(1, this.timer / this.duration);
  }

  cancel() {
    this.active = this.landed = false;
  }

  /**
   * `wanted` = botão apertado ou toque guardado. Devolve true se o toque deve ser
   * esquecido: virou golpe ou veio cedo demais.
   */
  step(wanted: boolean, dt: number): boolean {
    this.landed = false;
    this.wait = Math.max(0, this.wait - dt);
    if (!this.active) {
      if (!wanted || this.wait > 0) return this.wait > EARLY;
      this.active = true;
      this.strike = (this.strike + 1) % STRIKES;
      this.wait = this.interval;
      this.enter('buildup');
      return true;
    }
    this.timer += dt;
    if (this.timer >= this.duration) {
      if (this.stage === 'buildup') this.enter('action');
      else if (this.stage === 'action') this.enter('recover');
      else this.active = false;
    }
    return this.wait > EARLY;
  }

  private enter(stage: AttackStage) {
    this.stage = stage;
    this.timer = 0;
    this.landed = stage === 'action';
  }
}
