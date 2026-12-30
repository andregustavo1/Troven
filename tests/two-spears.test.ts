import { describe, expect, it } from 'vitest';
import type { CombatControls, CombatEvent } from '../src/combat';
import { Fighter } from '../src/fighter';
import type { Box } from '../src/player';

const DT = 1 / 120;
const WIDTH = 363;
const idle: CombatControls = { aimX: 0, aimY: 0, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false };

function rig(targets: Box[] = []) {
  const f = new Fighter();
  f.reset(100, 1);
  const events: CombatEvent[] = [];
  const step = (c: Partial<CombatControls> = {}) => {
    const out = f.combat.step(DT, { ...idle, ...c }, f.player, WIDTH, targets);
    events.push(...out);
    return out;
  };
  const wait = (seconds: number, c: Partial<CombatControls> = {}) => {
    for (let i = 0; i < seconds / DT; i++) step(c);
  };
  const toss = (aimX: number, hold = 0.5) => {
    step({ attackPressed: true, attackHeld: true, aimX });
    wait(hold, { attackHeld: true, aimX });
    step({ attackReleased: true, aimX });
  };
  return { f, combat: f.combat, events, step, wait, toss };
}

describe('dois cajados, duas lanças', () => {
  it('arremessada uma, dá para passar à outra e arremessá-la também; nada se equipa sozinho', () => {
    const { f, combat, wait, toss } = rig();
    toss(1);
    expect([combat.spear.state, combat.other.state, f.canSwap]).toEqual(['flying', 'held', true]);
    wait(2);
    expect(combat.armed).toBe(false);
    combat.swap();
    expect([combat.armed, combat.other.state, f.canSwap]).toEqual([true, 'grounded', false]);
    toss(-1);
    expect(combat.spear.state).toBe('flying');
    wait(2);
    expect([combat.spear.state, combat.other.state]).toEqual(['grounded', 'grounded']);
    // As duas longe: não há para o que trocar.
    expect(f.canSwap).toBe(false);
  });

  it('a que ficou no ar ainda acerta, e cada arremesso acerta uma vez', () => {
    const { combat, events, wait, toss } = rig([{ x0: 200, x1: 230, y0: -40, y1: 0 }]);
    toss(1, 0.9);
    combat.swap();
    wait(1);
    toss(1, 0.9);
    wait(1);
    const hits = events.filter((e) => e.type === 'hit');
    expect(hits.map((e) => !!e.stray)).toEqual([true, false]);
    expect(new Set(hits.map((e) => e.type === 'hit' && e.id)).size).toBe(2);
  });

  it('quebrada a da mão, a que está no chão fica lá: vem uma nova, ou ele volta de mãos vazias', () => {
    for (const fresh of [true, false]) {
      const { f, combat, step, wait, toss } = rig();
      toss(1);
      combat.swap();
      wait(2);
      const { x } = combat.other;
      f.fall(1);
      f.recover(0.9, fresh);
      const far = fresh ? combat.other : combat.spear;
      expect([combat.armed, far.state, far.x, f.alive]).toEqual([fresh, 'grounded', x, true]);
      if (fresh) continue;
      // De mãos vazias, só indo buscar.
      expect(f.canSwap && combat.other.state !== 'held').toBe(false);
      f.player.x = x;
      step();
      step({ attackPressed: true });
      expect(combat.armed).toBe(true);
    }
  });

  it('com a outra nas costas, ela assume; renascer não traz de volta a do chão', () => {
    const a = rig();
    a.f.fall(1);
    a.f.recover(0.9);
    expect([a.combat.armed, a.combat.other.state]).toEqual([true, 'held']);
    const b = rig();
    b.toss(1);
    b.combat.swap();
    b.wait(2);
    b.f.fall(1);
    b.combat.rearm();
    expect([b.combat.armed, b.combat.other.state]).toEqual([true, 'grounded']);
  });

  it('com uma em punho, a troca pega a outra do chão, só de perto', () => {
    const { f, combat, step, wait, toss } = rig();
    toss(1);
    combat.swap();
    wait(2);
    expect(f.canSwap).toBe(false);
    f.player.x = combat.other.x;
    step();
    expect([combat.reach, combat.canPick, f.canSwap]).toEqual(['other', false, true]);
    combat.swap();
    expect([combat.armed, combat.other.state]).toEqual([true, 'held']);
  });

  it('de mão vazia, o ataque pega qualquer uma das duas', () => {
    const { f, combat, step, wait, toss } = rig();
    toss(1);
    combat.swap();
    toss(-1);
    wait(2);
    const { x } = combat.other;
    f.player.x = x;
    step();
    expect(step({ attackPressed: true })).toEqual([{ type: 'pickup', stray: true }]);
    expect([combat.armed, combat.other.state]).toEqual([true, 'grounded']);
  });

  it('a do teleporte pode ser retomada de longe', () => {
    const { f, combat, step, wait, toss } = rig();
    toss(1);
    combat.swap();
    wait(2);
    expect(f.canSwap).toBe(false);
    combat.gift.otherBlink = true;
    expect(f.canSwap).toBe(true);
    const { x } = combat.other;
    combat.swap();
    combat.gift = { blink: true, loyal: false, otherBlink: false };
    step({ attackPressed: true });
    expect([f.player.x, combat.armed, combat.other.state]).toEqual([x, true, 'held']);
  });

  it('a da lealdade volta para as costas com a outra na mão', () => {
    const { combat, wait, toss } = rig();
    combat.gift.loyal = true;
    toss(1);
    combat.swap();
    combat.gift.loyal = false;
    wait(4);
    expect([combat.armed, combat.other.state]).toEqual([true, 'held']);
  });

  it('não troca mirando nem caído, e a luta nova devolve as duas', () => {
    const { f, combat, step, wait, toss } = rig();
    step({ attackPressed: true, attackHeld: true });
    wait(0.3, { attackHeld: true });
    expect(f.canSwap).toBe(false);
    step({ attackReleased: true });
    combat.swap();
    toss(1);
    f.fall(1);
    expect(f.canSwap).toBe(false);
    f.reset(100, 1);
    expect([combat.armed, combat.other.state]).toEqual([true, 'held']);
  });
});
