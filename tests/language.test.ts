import { describe, expect, it } from 'vitest';
import { strideSpeed } from '../src/life/acts';
import { Senses } from '../src/life/senses';
import type { Scene } from '../src/life/life';
import { arena, hero, put, run, someone, still } from './arena';

class Observer extends Senses {
  look(scene: Scene, dt = 0.2) {
    this.sense(scene, dt, false);
    this.weigh(scene, dt, false);
  }
}

function encounter(armed = true) {
  const stage = arena();
  const h = hero(stage, 280, undefined, armed);
  const a = put(stage, someone('penguin'), 338);
  still(a);
  a.body.facing = -1;
  const eyes = new Observer(a);
  const t = eyes.know(h);
  const look = () => { stage.time += 0.2; eyes.look(stage); };
  return { stage, a, h, t, eyes, look };
}

describe('ler a cena', () => {
  it('mede a aproximação do outro e não a corrida de quem olha', () => {
    const { h, a, t, look } = encounter(false);
    a.body.vx = -100;
    look();
    expect(t.approach).toBe(0);
    h.player.vx = 18;
    look();
    const slow = t.pressure;
    h.player.vx = 110;
    look();
    expect(t.pressure).toBeGreaterThan(slow + 0.2);
    h.player.y -= 54;
    look();
    expect(t.approach).toBeLessThan(30);
  });

  it('distingue a lança apoiada, empunhada e guardada', () => {
    const { h, t, look, stage } = encounter();
    look();
    const held = t.pressure;
    run(stage, 0.6, h);
    expect(h.restingWeapon).toBe(true);
    for (let i = 0; i < 6; i++) look();
    expect(t.pressure).toBeLessThan(held / 2);
    const rest = t.pressure;
    h.combat.stowed = true;
    look();
    expect(t.pressure).toBeLessThan(rest);
  });

  it('a mira pesa mais para quem está na linha, e de costas ninguém lê a arma', () => {
    const { h, t, look, stage } = encounter();
    const side = put(stage, someone('penguin'), 222);
    still(side);
    side.body.facing = 1;
    const behind = put(stage, someone('penguin'), 366);
    still(behind);
    behind.body.facing = 1;
    run(stage, 0.55, h, { attackPressed: true, attackHeld: true, aimX: 1 });
    look();
    expect(t.aimed).toBe(true);
    const observer = new Observer(side);
    observer.look(stage);
    expect(observer.know(h).pressure).toBeLessThan(t.pressure * 0.4);
    const other = new Observer(behind);
    other.look(stage);
    expect(other.know(h).armed).toBe(0);
    expect(other.know(h).pressure).toBe(0);
  });

  it('golpear o ar para cima intimida sem inventar um alvo, e o efeito cede', () => {
    const { h, t, look, stage } = encounter();
    run(stage, 0.05, h, { attackPressed: true, attackHeld: true, aimY: -1 });
    run(stage, 0.04, h, { attackReleased: true, aimY: -1 });
    look();
    expect(t.aimed).toBe(false);
    expect(t.pressure).toBeGreaterThan(0.42);
    run(stage, 0.8, h);
    h.combat.stowed = true;
    h.player.vx = -30;
    for (let i = 0; i < 10; i++) look();
    expect(t.yields).toBe(true);
    expect(t.pressure).toBeLessThan(0.1);
  });

  it('blefar várias vezes perde força para aquele observador', () => {
    const { h, t, look, stage, a } = encounter();
    const threat = () => {
      run(stage, 0.05, h, { attackPressed: true, attackHeld: true, aimX: 1 });
      run(stage, 0.04, h, { attackReleased: true, aimX: 1 });
      look();
      return t.pressure;
    };
    const first = threat();
    run(stage, 1.8, h);
    for (let i = 0; i < 7; i++) look();
    expect(threat()).toBeLessThan(first);
    const fresh = new Observer(a);
    fresh.look(stage);
    expect(fresh.know(h).bluffs).toBe(0);
  });

  it('erguer uma pedra e lançá-la são gestos diferentes de largá-la', () => {
    const { h, stage, look, t } = encounter(false);
    h.being.carry = { type: 'raw', of: 'pedra' };
    run(stage, 0.22, h, { attackPressed: true, attackHeld: true, aimY: -1 });
    expect(h.display?.kind).toBe('raise');
    expect(h.offer).toBeNull();
    run(stage, 0.02, h, { attackReleased: true, aimX: 1 });
    expect(h.display?.kind).toBe('toss');
    look();
    expect(t.pressure).toBeGreaterThan(0.4);
    expect(stage.things[0]?.vx).toBeGreaterThan(0);
  });

  it('um companheiro próximo acompanha o passo, sem ultrapassar a corrida da espécie', () => {
    const { a, t, h } = encounter(false);
    const intent = a.mind.intent;
    intent.act = 'follow';
    intent.who = t;
    t.gap = 52;
    t.like = 0.6;
    h.player.vx = 20;
    expect(strideSpeed(intent, 30, 95)).toBe(20);
    h.player.vx = 115;
    expect(strideSpeed(intent, 30, 95)).toBe(95);
    intent.act = 'inspect';
    expect(strideSpeed(intent, 30, 95)).toBeLessThan(30);
  });
});

describe('avisos sem dano', () => {
  it.each(['lobo', 'empilhado', 'mato'] as const)('%s mostra a arma natural sem atingir ninguém', kind => {
    const stage = arena();
    const a = put(stage, someone(kind), 300);
    const b = put(stage, someone('penguin'), 352);
    still(b);
    const m = still(a);
    const t = m.know(b);
    Object.assign(t, { gap: 35, sure: 1, approach: 50, unease: 1 });
    Object.assign(m.intent, { act: 'warn', who: t, since: stage.time - 0.5 });
    // Exercita a execução de um aviso já decidido sem sortear se o animal vai fugir.
    m['act'](stage, 0.2);
    const before = b.being.life;
    const expected = kind === 'lobo' ? 'bite' : 'spit';
    expect(a.display?.kind).toBe(expected);
    if (kind !== 'lobo') expect(a.display?.shot).toBe(kind === 'mato' ? 'seed' : 'stone');
    run(stage, 0.1);
    expect(a.p.strike?.phase).toBe('warn');
    run(stage, 0.18);
    if (kind === 'lobo') expect(a.p.strike?.phase).toBe('act');
    run(stage, 0.42);
    expect(a.p.strike).toBeNull();
    expect(a.swing).toBeNull();
    expect(stage.shots.list).toHaveLength(0);
    expect(b.being.life).toBe(before);
  });
});
