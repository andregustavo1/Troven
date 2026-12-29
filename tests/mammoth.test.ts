import { describe, expect, it } from 'vitest';
import { MAMMOTH, Mammoth, type MammothEvent, type MammothHit } from '../src/mammoth';
import { Player } from '../src/player';
import { BOSS_LIFE } from '../src/run';

const DT = 1 / 120;
const WIDTH = 363;

/** Mamute já na luta, com o alvo a `gap` pixels do centro dele; `luck` escolhe o ataque. */
function arena(gap: number, luck = 0.1, bare = false, width = WIDTH) {
  const boss = new Mammoth(() => luck);
  const player = new Player();
  player.x = 60;
  boss.enter(60, width);
  const prey = { get x() { return player.x; }, get alive() { return !player.dead; }, get box() { return player.hurtbox; } };
  const events: MammothEvent[] = [];
  const hits: MammothHit<typeof prey>[] = [];
  const step = (n = 1, act?: () => void) => {
    for (let i = 0; i < n; i++) {
      act?.();
      const out = boss.step(DT, [prey], width);
      events.push(...out.events);
      hits.push(...out.hits);
    }
  };
  const until = (type: MammothEvent['type'], act?: () => void) => {
    for (let i = 0; i < 1200 && !events.some((e) => e.type === type); i++) step(1, act);
    return events.some((e) => e.type === type);
  };
  until('roar');
  step(Math.round(0.91 / DT));
  if (bare) {
    boss.health.current = 1;
    until('shed');
    step(Math.round(1 / DT));
  }
  const entrance = hits.length;
  player.x = boss.x - gap;
  events.length = hits.length = 0;
  return { boss, player, events, hits, step, until, entrance };
}

describe('mamute', () => {
  it('entra sem atacar e com a vida de todo chefe; a cabeça e as presas não sofrem dano', () => {
    const { boss, entrance } = arena(200);
    expect(entrance).toBe(0);
    expect(boss.health.current).toBe(BOSS_LIFE);
    expect(boss.hit(1, 70, -50, boss.x - 26)).toMatchObject({ blocked: true, critical: false });
    expect(boss.health.current).toBe(BOSS_LIFE);
    boss.hit(1, 70, -14, boss.x - 26);
    expect(boss.health.current).toBe(BOSS_LIFE - 1);
  });

  it('erguido para pisar, a garganta fica exposta e vale 2, sem interromper o ataque', () => {
    const a = arena(88, 0.1);
    expect(a.boss.exposed).toBe(false);
    while (!a.boss.exposed) a.step();
    a.step(35);
    const { throat, box } = a.boss;
    // O golpe chega pela frente do corpo, e o ponto fraco precisa alcançar essa borda.
    expect(a.boss.hit(1, 70, throat.y, box.x0 + 1)).toMatchObject({ critical: true, blocked: false });
    expect(a.boss.health.current).toBe(BOSS_LIFE - 2);
    expect(a.until('stomp')).toBe(true);
  });

  it('a pisada corre pelo chão: acerta quem fica, e o pulo escapa', () => {
    for (const jump of [false, true]) {
      const a = arena(80, 0.1);
      a.until('stomp');
      let n = 0;
      a.step(70, () => a.player.step(DT, { axis: 0, jumpPressed: jump && n++ === 8 }, 0, WIDTH));
      expect(a.hits.map((h) => h.kind)).toEqual(jump ? [] : ['quake']);
    }
  });

  it('o golpe de presas e a investida pegam quem está na frente; recuar a tempo desvia do golpe', () => {
    for (const escape of [false, true]) {
      const a = arena(48, 0.1);
      while (!a.boss.clawing) a.step();
      if (escape) a.player.x -= 40;
      a.step(60);
      expect(a.events.some((e) => e.type === 'slash')).toBe(true);
      expect(a.hits.map((h) => h.kind)).toEqual(escape ? [] : ['tusk']);
    }
    const c = arena(115, 0.1);
    expect(c.until('charge')).toBe(true);
    const from = c.boss.x;
    c.step(60);
    expect(from - c.boss.x).toBeGreaterThan(50);
    expect(c.hits.map((h) => h.kind)).toEqual(['tusk']);
  });

  it('com metade da vida ou menos a máscara cai, uma vez só, e as presas alcançam mais', () => {
    const calm = arena(70, 0.1);
    calm.boss.health.current = Math.floor(BOSS_LIFE / 2) + 1;
    calm.step(240);
    expect(calm.boss.bare).toBe(false);
    const a = arena(200, 0.1, true);
    expect(a.boss.bare).toBe(true);
    expect(a.boss.tusks).toBeCloseTo(MAMMOTH.tusks);
    a.until('maskland');
    a.step(600);
    expect(a.events.some((e) => e.type === 'shed')).toBe(false);

    // O mesmo lugar que era seguro na primeira fase deixa de ser.
    const gored = (bare: boolean) => {
      const b = arena(45, 0.1, bare);
      while (!b.boss.clawing) b.step();
      b.player.x = b.boss.x - 72;
      b.step(60);
      return b.hits.length;
    };
    expect(gored(false)).toBe(0);
    expect(gored(true)).toBe(1);
  });

  it('a pedra só vem na segunda fase, cai onde o alvo estava e dá para sair', () => {
    const early = arena(170, 0.1);
    early.step(1200);
    expect(early.events.some((e) => e.type === 'dig')).toBe(false);
    for (const gap of [120, 170, 230]) {
      for (const move of [false, true]) {
        const a = arena(gap, 0.1, true);
        expect(a.until('heave')).toBe(true);
        a.step(140, () => a.player.step(DT, { axis: move ? -1 : 0, jumpPressed: false }, 0, WIDTH));
        expect([gap, move, a.hits.map((h) => h.kind)]).toEqual([gap, move, move ? [] : ['rock']]);
        expect(a.boss.rocks).toHaveLength(0);
      }
    }
  });

  it('parry perfeito na pedra e no tremor os manda de volta, e o dano vem na chegada', () => {
    const a = arena(170, 0.1, true);
    a.until('heave');
    while (!a.hits.length) a.step();
    const rock = a.hits[0]!.rock!;
    rock.dead = false;
    a.boss.returnRock(rock);
    expect(a.until('returned')).toBe(true);
    expect(a.hits).toHaveLength(1);

    const b = arena(80, 0.1);
    b.until('stomp');
    while (!b.hits.length) b.step();
    b.boss.returnQuake(b.hits[0]!.quake!, b.player.x);
    expect(b.until('returned')).toBe(true);
    expect(b.hits).toHaveLength(1);
  });

  it('atordoado não ataca; é mais lento que o urso e fica mais forte a cada volta', () => {
    const a = arena(48, 0.1);
    while (!a.boss.clawing) a.step();
    a.boss.punish(1);
    a.step(Math.round((MAMMOTH.stun - 0.05) / DT));
    expect(a.hits).toHaveLength(0);
    a.boss.level = 2;
    a.boss.enter(60, WIDTH);
    expect(a.boss.health.current).toBe(BOSS_LIFE + 2);
    expect(MAMMOTH.walk).toBeLessThan(42);
  });

  it('em pé, na tela estreita, sempre sobra espaço para o pinguim', () => {
    const a = arena(60, 0.9, true, 167);
    a.step(3000, () => {
      a.player.collide(a.boss.box);
      expect(a.boss.x).toBeGreaterThanOrEqual(28 + 10);
      expect(a.boss.x).toBeLessThanOrEqual(167 - 28 - 10);
    });
    expect(a.hits.length).toBeGreaterThan(3);
  });
});
