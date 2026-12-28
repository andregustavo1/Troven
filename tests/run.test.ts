import { describe, expect, it } from 'vitest';
import { BEAR, Bear } from '../src/bear';
import { Fighter } from '../src/fighter';
import { Menu } from '../src/menu';
import { Player } from '../src/player';
import { slotsAt } from '../src/run';
import { OFFERED_SKILLS } from '../src/skills';
import { Snowman } from '../src/snowman';
import { WOLF, Wolf, type Bite } from '../src/wolf';

const DT = 1 / 120;
const WIDTH = 363;

function pack(level = 0, x = 180, width = WIDTH) {
  const wolves = [new Wolf('#45b8ff'), new Wolf('#ff3b3b')] as const;
  const player = new Player();
  player.x = x;
  const prey = { get x() { return player.x; }, get alive() { return !player.dead; }, get box() { return player.hurtbox; } };
  const bites: (Bite<typeof prey> & { at: number; wolf: number })[] = [];
  const dashes: { at: number; wolf: number }[] = [];
  let now = 0;
  wolves.forEach((w, i) => {
    w.level = level;
    w.enter(i ? 1 : -1, width, 0.7);
  });
  const step = (seconds: number, each?: () => void) => {
    for (let i = 0; i < seconds / DT; i++) {
      now += DT;
      wolves.forEach((w, n) => {
        const out = w.step(DT, [prey], width, wolves[1 - n]!);
        bites.push(...out.hits.map((h) => ({ ...h, at: now, wolf: n })));
        if (out.events.includes('windup')) dashes.push({ at: now, wolf: n });
      });
      each?.();
    }
  };
  return { wolves, player, bites, dashes, step };
}

describe('lobos', () => {
  it('entram um de cada lado, com 4 de vida, e mordem dos dois lados', () => {
    const g = pack();
    expect(g.wolves.map((w) => w.x < 0)).toEqual([true, false]);
    expect(g.wolves.map((w) => w.health.current)).toEqual([4, 4]);
    g.step(10);
    expect(new Set(g.bites.map((b) => b.from))).toEqual(new Set([1, -1]));
  });

  it('não esperam um pelo outro: atacam dos dois lados ao mesmo tempo', () => {
    const g = pack();
    g.step(30);
    expect(g.dashes.length).toBeGreaterThan(15);
    const together = g.dashes.filter((d) => g.dashes.some((o) => o.wolf !== d.wolf && Math.abs(o.at - d.at) < 0.15));
    expect(together.length).toBeGreaterThan(g.dashes.length / 2);
  });

  it('ficam na tela em qualquer largura, e a mordida não pega quem pulou', () => {
    for (const width of [167, WIDTH]) {
      const g = pack(0, width / 2, width);
      g.step(3);
      g.step(10, () => { for (const w of g.wolves) expect(w.x > 20 && w.x < width - 20).toBe(true); });
    }
    const g = pack();
    g.player.y = -30;
    g.step(8);
    expect(g.dashes.length).toBeGreaterThan(3);
    expect(g.bites).toHaveLength(0);
  });

  it('crítico na cabeça corta o bote; no corpo, não', () => {
    for (const [y, stops] of [[-15, true], [-8, false]] as const) {
      const g = pack();
      while (!g.dashes.length) g.step(DT);
      const wolf = g.wolves[g.dashes[0]!.wolf]!;
      const { critical } = wolf.hit(-wolf.facing, 0, y, wolf.x + wolf.facing * 8);
      expect(critical).toBe(stops);
      expect(wolf.health.current).toBe(stops ? 2 : 3);
      expect(wolf.clawing).toBe(false);
      g.step(WOLF.windup * 0.7);
      expect(wolf.clawing).toBe(!stops);
    }
  });
});

describe('teletransporte', () => {
  it('faz o boneco recomeçar a preparação do arremesso, e só ela', () => {
    for (const [before, after] of [[0.05, 0.55], [0.4, 0.55], [1.2, 1.2]] as const) {
      const snowman = new Snowman();
      const player = new Player();
      player.x = 120;
      snowman.reset();
      const inner = snowman as unknown as { wait: number };
      while (inner.wait > before) snowman.step(DT, player, WIDTH);
      player.x = 200;
      snowman.lose();
      let time = 0;
      while (!snowman.step(DT, player, WIDTH).tossed) time += DT;
      expect(time).toBeCloseTo(after, 1);
    }
  });

  it('faz o urso virar e se erguer de novo antes de bater no chão', () => {
    const bear = new Bear();
    bear.enter(60, WIDTH);
    const prey = { x: 60, box: { x0: 54, x1: 66, y0: -20, y1: 0 } };
    const inner = bear as unknown as { state: string; time: number };
    while (inner.state !== 'slam' || inner.time < BEAR.slamWindup - 0.05) bear.step(DT, [prey], WIDTH);
    const other = bear.x + 60;
    Object.assign(prey, { x: other, box: { x0: other - 6, x1: other + 6, y0: -20, y1: 0 } });
    bear.lose(other);
    let time = 0;
    while (!bear.step(DT, [prey], WIDTH).events.some((e) => e.type === 'slam')) time += DT;
    expect(time).toBeCloseTo(BEAR.slamWindup, 1);
    expect(bear.facing).toBe(1);
    // Depois da batida, os espinhos já saíram: nada a recomeçar.
    bear.lose(60);
    expect(bear.facing).toBe(1);
  });
});

describe('voltas', () => {
  it('cada volta dá 1 de vida a todos os inimigos', () => {
    const bear = new Bear();
    const snowman = new Snowman();
    bear.level = snowman.level = 2;
    bear.enter(60, WIDTH);
    snowman.reset();
    expect([snowman.health.max, pack(2).wolves[0].health.max, bear.health.max]).toEqual([5, 6, BEAR.health + 2]);
  });

  it('e deixa os ataques 1,1x mais rápidos, acumulando', () => {
    const firstClaw = (level: number) => {
      const bear = new Bear();
      bear.level = level;
      bear.enter(60, WIDTH);
      const prey = { x: 60, box: { x0: 54, x1: 66, y0: -20, y1: 0 } };
      let time = 0;
      while (!bear.step(DT, [prey], WIDTH).events.some((e) => e.type === 'slam' || e.type === 'swipe')) time += DT;
      return time;
    };
    expect(firstClaw(0) / firstClaw(3)).toBeCloseTo(1.1 ** 3, 1);
  });

  it('libera um espaço por volta, até caberem todas as habilidades', () => {
    expect([0, 1, 2, 3].map(slotsAt)).toEqual([1, 2, 3, 4]);
    expect(slotsAt(50)).toBe(OFFERED_SKILLS.length);
  });

  it('todas as equipadas se ativam no mesmo parry', () => {
    const f = new Fighter();
    f.reset(150, 1);
    f.skills = ['chronos', 'ally', 'twin', 'loyalty', 'ninja'];
    f.useSkill(250, WIDTH);
    expect([f.chronos > 0, !!f.ally, !!f.twin, f.combat.loyalty, f.combat.blink]).toEqual([true, true, true, 1, true]);
    expect(Math.abs(f.ally!.x - f.twin!.fighter.x)).toBeGreaterThan(30);
  });
});

describe('espaços na tela', () => {
  const views = [
    { width: 362, height: 168, scale: 2, safe: { left: 25, right: 25, top: 0, bottom: 9 } },
    { width: 168, height: 362, scale: 2, safe: { left: 0, right: 0, top: 25, bottom: 15 } },
  ];

  it('cabem todos, sem encostar na casa nem na pausa, e cada toque abre o seu', () => {
    for (const view of views) {
      const menu = new Menu(view);
      expect(menu.tap(20 + (view.width > 200 ? 40 : 0), view.height / 2)).toBe('snowman');
      menu.setSlots(6);
      const homes = Array.from({ length: 7 }, (_, i) => (menu as unknown as { cornerHome(i: number): { x: number; y: number } }).cornerHome(i));
      const right = view.width - view.safe.right - 12 - 23 - 23 - 9;
      for (const { x, y } of homes) expect(x + 23 <= right || y > view.safe.top + 32).toBe(true);
      for (const { x, y } of homes) {
        expect(menu.tap(x + 11, y + 11)).toBe('toggle');
        expect(menu.open).toBe(true);
      }
    }
  });

  it('os três modos cabem na tela inicial e abrem ao toque', () => {
    for (const view of views) {
      const home = (i: number) => (new Menu(view) as unknown as { modeHome(i: number): { x: number; y: number } }).modeHome(i);
      expect(home(0).x).toBeGreaterThanOrEqual(3);
      expect(home(2).x + home(1).x - home(0).x).toBeLessThanOrEqual(view.width + 8);
      (['snowman', 'clone', 'practice'] as const).forEach((mode, i) => expect(new Menu(view).tap(home(i).x + 20, home(i).y + 40)).toBe(mode));
    }
  });

  it('escolher uma que está em outro espaço troca as duas de lugar', () => {
    const menu = new Menu(views[0]!);
    const inner = menu as unknown as { cornerHome(i: number): { x: number; y: number }; cardHome(i: number): { x: number; y: number } };
    menu.tap(60, 84);
    menu.setSlots(2);
    const slot = (i: number) => { const { x, y } = inner.cornerHome(i); menu.tap(x + 11, y + 11); };
    const card = (i: number) => { const { x, y } = inner.cardHome(i); return menu.tap(x + 9, y + 60); };
    slot(0);
    card(0);
    slot(1);
    expect(card(5)).toBe('skill');
    expect(menu.equipped).toEqual([OFFERED_SKILLS[0], OFFERED_SKILLS[5]]);
    card(0);
    expect(menu.equipped).toEqual([OFFERED_SKILLS[5], OFFERED_SKILLS[0]]);
    menu.setSlots(1);
    expect(menu.equipped).toEqual([OFFERED_SKILLS[5]]);
  });
});
