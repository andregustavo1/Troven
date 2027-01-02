import { expect, it } from 'vitest';
import type { Kind } from '../src/life/species';
import { arena, hero, put, run, someone, still } from './arena';

// Os miúdos ficam abaixo da altura da mão: é para baixo que se bate neles.
const SMALL: Kind[] = ['lume', 'ovo', 'elo', 'folha', 'espia'];

const stab = (kind: Kind, gap: number, aim: { aimX?: number; aimY?: number }) => {
  const stage = arena();
  const h = hero(stage, 300, undefined, true);
  const o = put(stage, someone(kind, { size: 0.8 }), 300);
  still(o);
  o.body.x = 300 + gap + o.half;
  run(stage, 0.05, h, {});
  const before = o.being.life;
  run(stage, 0.05, h, { ...aim, attackPressed: true, attackHeld: true });
  run(stage, 0.3, h, { ...aim, attackReleased: true });
  return o.being.life < before;
};

it('de pé no chão, o jogador acerta um bicho baixo apontando para baixo', () => {
  for (const kind of SMALL) {
    expect([kind, 'aos pés', stab(kind, 2, { aimY: 1 })]).toEqual([kind, 'aos pés', true]);
    expect([kind, 'à frente', stab(kind, 8, { aimX: 0.9, aimY: 0.4 })]).toEqual([kind, 'à frente', true]);
  }
  // Reto para a frente, a lança encosta na ponta desenhada destes dois, e por isso acerta.
  for (const kind of ['folha', 'elo'] as const) expect([kind, stab(kind, 2, { aimX: 1 })]).toEqual([kind, true]);
});

it('os outros pinguins já miram no corpo do alvo, e também acertam os baixos', () => {
  for (const kind of SMALL) {
    const stage = arena();
    const a = put(stage, someone('penguin', { seed: 9 }), 300);
    a.being.spear = { shaft: 'espeto', tip: 'espeto' };
    const o = put(stage, someone(kind, { size: 0.8 }), 300);
    still(o);
    o.body.x = 306 + o.half;
    const mind = still(a);
    const before = o.being.life;
    let low = 0;
    run(stage, 6, undefined, {}, () => {
      Object.assign(mind.intent, { act: 'fight', who: { life: o }, strike: true });
      if (a.swing?.phase === 'act') low = Math.max(low, Math.sin(a.swing.angle));
    });
    expect([kind, o.being.life < before, low > 0.1]).toEqual([kind, true, true]);
  }
});
