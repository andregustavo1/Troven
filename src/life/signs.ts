import { ebb, fullLife, type Being } from './being';
import { fed, lack } from './hunger';
import { SPECIES } from './species';

/**
 * O que o corpo mostra de como ele está, igual para todos. Ferida e fome têm cada uma o seu jeito, para não se confundirem:
 * a ferida é um corte que fica no corpo (sem sangue pingando: decisão do usuário), mancar e gemer; a fome é seca e funda (corpo fino, costelas, cor sem viço,
 * boca que pinga, barriga que ronca, tremor). As duas crescem aos poucos, e cada virada tem o seu momento.
 */
export interface Signs {
  /** Cortes abertos, de 0 a 1: desde cedo, para se ver a diferença entre um arranhão e o fim. */
  gore: number;
  /** Magreza, de 0 a 1: aparece bem antes de a fome tirar forças. */
  gaunt: number;
  /** Quanto a vida se esvai e quanto as forças faltam. */
  ebb: number;
  lack: number;
}
const { max, min } = Math;
const clamp = (v: number) => max(0, min(1, v));

export const goreOf = (b: Being) => clamp((0.9 - b.life / fullLife(b)) / 0.78);
export const gauntOf = (b: Being) => clamp((0.45 - fed(b)) / 0.42);
export const signsOf = (b: Being): Signs => ({ gore: goreOf(b), gaunt: gauntOf(b), ebb: ebb(b), lack: lack(b) });

/** De que cor é a ferida: a beira e o fundo. Pedra racha, luz se abre em escuro. */
export function bloodOf(b: Being): readonly [string, string] {
  const { made, tone } = SPECIES[b.kind];
  if (made === 'meat' || made === 'fish') return ['#b04a56', '#4e1420'];
  if (made === 'bug') return ['#d8e860', '#3c4a12'];
  if (made === 'plant' || made === 'fruit') return ['#f0c860', '#4a3212'];
  if (made === 'light') return ['#1a1430', '#0a0714'];
  return [tone(b.coat, b.build)[1], '#0a0810'];
}
/** Quem tem costelas as mostra; pedra, planta e luz ressecam em manchas. */
export const ribbed = (b: Being) => { const { made } = SPECIES[b.kind]; return made === 'meat' || made === 'fish' || made === 'bug'; };

/** Os degraus por que ele passa: inteiro, tocado, mal, no fim. Só muda de verdade, sem ficar indo e voltando na beira. */
const STEPS = [0.1, 0.42, 0.74] as const;
export function stepOf(level: number, was: number): number {
  let n = 0;
  for (const [i, s] of STEPS.entries()) if (level > s - (was > i ? 0.06 : 0)) n = i + 1;
  return n;
}

/**
 * O ritmo dos sinais que vêm e vão. Diz, a cada passo, se algo acontece agora: piorou de ferida, piorou de fome, melhorou,
 * uma fisgada de dor ou um aperto de fome. Quem o usa mostra no corpo que tem.
 */
export type Beat = 'hurt' | 'starve' | 'better' | 'ache' | 'pang';
export class Pulse {
  private sore = -1;
  private thin = -1;
  private next = 3;
  /** O aperto que está sentindo, e quanto falta para passar. */
  ail: 'ache' | 'pang' | null = null;
  left = 0;
  step(dt: number, s: Signs, random: () => number): Beat | null {
    if ((this.left = max(0, this.left - dt)) === 0) this.ail = null;
    const [sore, thin] = [stepOf(s.gore, this.sore), stepOf(s.gaunt, this.thin)];
    const [was, had] = [this.sore, this.thin];
    [this.sore, this.thin] = [sore, thin];
    if (was < 0) return null;
    if (sore > was) return 'hurt';
    if (thin > had) return this.feel('pang', 1.1, 'starve');
    if (sore < was || thin < had) return 'better';
    const worst = max(s.gore > 0.42 ? s.gore : 0, s.gaunt > 0.1 ? s.gaunt : 0);
    if (!worst || (this.next -= dt) > 0) return null;
    this.next = (5 + random() * 7) * (1.5 - worst);
    return s.gore > 0.42 && random() * (s.gore + s.gaunt) < s.gore ? this.feel('ache', 0.45, 'ache') : this.feel('pang', 0.9, 'pang');
  }
  private feel(ail: 'ache' | 'pang', left: number, beat: Beat): Beat {
    [this.ail, this.left] = [ail, left];
    return beat;
  }
}
