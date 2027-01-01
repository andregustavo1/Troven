import type { Item } from '../items';
import type { Life } from './life';
import type { Strike } from './puppet';
import type { Attack, ShotKind } from './species';

/** O que se vê de um gesto breve. Conserva a direção original mesmo depois de virarem a cabeça. */
export interface Display {
  kind: 'bite' | 'snap' | 'spit' | 'spear' | 'raise' | 'toss' | 'throw';
  angle: number;
  at: number;
  shot?: ShotKind;
}

export const throwable = (item: Item | null) => item?.type === 'fruit' || (item?.type === 'raw' && item.of === 'pedra');

/** O aviso usa um movimento que este corpo já sabe fazer. De perto mostra os dentes, de longe arma o disparo. */
export function warningOf(who: Life, attacks: readonly Attack[], target: { x: number; y: number; gap: number }, now: number): Display | null {
  const angle = Math.atan2(target.y - who.y, target.x - who.x);
  if (who.weapon === 'held') return { kind: 'spear', angle, at: now };
  if (throwable(who.held)) return { kind: 'raise', angle, at: now };
  const mouth = attacks.find(a => a.kind === 'bite' || a.kind === 'snap');
  const spit = attacks.find(a => a.by === 'shot' && a.shot);
  if (spit && (!mouth || target.gap > spit.near)) return { kind: 'spit', shot: spit.shot, angle, at: now };
  if (mouth) return { kind: mouth.kind === 'snap' ? 'snap' : 'bite', angle, at: now };
  return null;
}

/** Só para a marionete. Não existe Swing, projétil solto ou caixa de dano neste gesto. */
export function mime(d: Display, now: number): Strike | null {
  const { kind, angle } = d;
  if (kind === 'raise' || kind === 'throw' || kind === 'toss') return null;
  const elapsed = now - d.at;
  const mouth = kind === 'bite' || kind === 'snap';
  const wind = mouth ? 0.22 : 0.46;
  if (elapsed < wind) return { kind, angle, phase: 'warn', age: elapsed, t: elapsed / wind };
  const age = elapsed - wind;
  if (mouth && age < 0.16) return { kind, angle, phase: 'act', age, t: age / 0.16 };
  return null;
}

/** Componente de aproximação do outro, descontando o próprio movimento do observador.
 * A passada que vai passar ao lado pesa pouco, mesmo a toda velocidade. */
export function approachTo(who: Life, observer: Life): number {
  const dx = observer.x - who.x, dy = observer.y - who.y;
  const vv = who.vx ** 2 + who.vy ** 2;
  if (vv < 1) return 0;
  const along = dx * who.vx + dy * who.vy;
  const closing = along / Math.max(1, Math.sqrt(dx * dx + dy * dy));
  if (closing <= 0) return closing;
  const miss = Math.abs(dx * who.vy - dy * who.vx) / Math.sqrt(vv);
  const width = observer.half + who.half + 10;
  return closing * (width / Math.max(width, miss)) ** 2;
}
