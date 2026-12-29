import { describe, expect, it } from 'vitest';
import { BEAR, Bear, type BearEvent, type BearHit } from '../src/bear';
import { Player } from '../src/player';
import { BOSS_LIFE } from '../src/run';

const DT = 1 / 120;
const WIDTH = 363;

/** Urso já na luta, com o alvo a `gap` pixels do centro dele. */
function arena(gap: number) {
  const bear = new Bear();
  bear.enter(60, WIDTH);
  const player = new Player();
  player.x = 60;
  const prey = { player, get x() { return player.x; }, get alive() { return !player.dead; }, get box() { return player.body; } };
  const events: (BearEvent & { at: number })[] = [];
  const hits: (BearHit<typeof prey> & { at: number })[] = [];
  let now = 0;
  const step = (n = 1, act?: () => void) => {
    for (let i = 0; i < n; i++) {
      act?.();
      const out = bear.step(DT, [prey], WIDTH);
      now += DT;
      events.push(...out.events.map((e) => ({ ...e, at: now })));
      hits.push(...out.hits.map((h) => ({ ...h, at: now })));
    }
  };
  // Entra e ruge sem atacar.
  while (!events.some((e) => e.type === 'roar')) step();
  step(Math.round(0.81 / DT));
  const entrance = hits.length;
  player.x = bear.x - gap;
  events.length = 0;
  const until = (type: BearEvent['type'], limit = 6) => {
    const start = now;
    while (!events.some((e) => e.type === type) && now - start < limit) step();
    return events.find((e) => e.type === type);
  };
  return { bear, player, events, hits, step, until, entrance, time: () => now };
}

describe('urso polar', () => {
  it('entra sem atacar e com a vida de todo chefe; a cabeça vale 2', () => {
    const a = arena(200);
    expect(a.entrance).toBe(0);
    expect(a.bear.health.current).toBe(BOSS_LIFE);
    // Em pé, a cabeça fica fora do alcance de um golpe reto do chão.
    expect(a.bear.hit(-1, 70, -14, a.bear.x - 14).critical).toBe(false);
    expect(a.bear.hit(-1, 70, -54, a.bear.x - 14).critical).toBe(true);
    expect(a.bear.health.current).toBe(BOSS_LIFE - 3);
  });

  it('de perto usa a garra; recuar a tempo desvia', () => {
    for (const escape of [false, true]) {
      const a = arena(42);
      while (!a.bear.clawing) a.step();
      if (escape) a.player.x -= 25;
      a.step(60);
      expect(a.events.some((e) => e.type === 'swipe')).toBe(true);
      expect(a.hits.map((h) => h.kind)).toEqual(escape ? [] : ['claw']);
    }
  });

  it('de longe, os espinhos sobem um a um até a posição do alvo', () => {
    const a = arena(170);
    a.until('slam');
    const target = a.player.x;
    a.step(150);
    const spikes = a.events.filter((e) => e.type === 'spike') as { x: number; at: number }[];
    expect(spikes.length).toBeGreaterThan(8);
    for (let i = 1; i < spikes.length; i++) {
      expect(spikes[i]!.x).toBeLessThan(spikes[i - 1]!.x);
      expect(spikes[i]!.at).toBeGreaterThan(spikes[i - 1]!.at);
    }
    expect(spikes.at(-1)!.x).toBeCloseTo(target, 5);
    expect(a.hits.map((h) => h.kind)).toEqual(['spike']);
  });

  /** O alvo escapa dos espinhos fazendo `act` a cada passo depois da batida? */
  const escapes = (gap: number, act: (step: number) => { axis: number; jumpPressed: boolean }) => {
    const a = arena(gap);
    a.until('slam');
    let n = 0;
    a.step(150, () => a.player.step(DT, act(n++), 0, WIDTH));
    return a.hits.length === 0;
  };

  it('dá para sair do lugar ou pular os espinhos em qualquer distância, mas o pulo exige tempo certo', () => {
    for (let gap = 120; gap <= 200; gap += 10) {
      expect([gap, escapes(gap, () => ({ axis: -1, jumpPressed: false }))]).toEqual([gap, true]);
      let good = 0;
      for (let at = 0; at < 110; at++) if (escapes(gap, (n) => ({ axis: 0, jumpPressed: n === at }))) good++;
      expect(good).toBeGreaterThan(2);
      expect(good * DT).toBeLessThan(0.12);
    }
  });

  it('parry perfeito nos espinhos os manda de volta, com dano e atordoamento só na chegada', () => {
    const a = arena(170);
    a.until('slam');
    while (!a.hits.length) a.step();
    a.bear.reflect(a.hits[0]!.wave!, a.player.x);
    expect(a.bear.health.current).toBe(BOSS_LIFE);
    expect(a.until('returned')).toBeDefined();
    a.bear.punish(1);
    expect(a.bear.health.current).toBe(BOSS_LIFE - 1);
    expect(a.hits).toHaveLength(1);
  });

  it('com metade da vida ataca 1,5x mais rápido e com as duas garras', () => {
    const calm = arena(42);
    calm.until('swipe');
    calm.step(100);
    expect(calm.events.filter((e) => e.type === 'swipe')).toHaveLength(1);

    const a = arena(42);
    while (a.bear.health.current > a.bear.health.max / 2) a.bear.hit(1, 0, 0);
    // O corpo do urso empurra o alvo, como no jogo.
    a.step(1200, () => a.player.collide(a.bear.box));
    const swipes = a.events.filter((e) => e.type === 'swipe').map((e) => e.at);
    expect(swipes[1]! - swipes[0]!).toBeCloseTo(BEAR.clawAgain / BEAR.rageSpeed, 1);
    expect(swipes.length).toBeGreaterThan(5);
    // Cada garra conta como um golpe.
    expect(a.hits.filter((h) => h.kind === 'claw').length).toBe(swipes.length);
  });

  it('atordoado não ataca, e derrubado deixa a luta', () => {
    const a = arena(42);
    while (!a.bear.clawing) a.step();
    a.bear.punish(1);
    a.step(Math.round((BEAR.stun - 0.05) / DT));
    expect(a.hits).toHaveLength(0);
    for (let i = 0; i < 9; i++) a.bear.hit(1, 0, 0);
    expect(a.bear.alive).toBe(false);
  });
});
