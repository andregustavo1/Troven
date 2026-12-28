import { describe, expect, it } from 'vitest';
import { BEAR, Bear } from '../src/bear';
import { COMBAT } from '../src/combat';
import type { Buttons } from '../src/duel';
import { Fighter } from '../src/fighter';
import { Menu } from '../src/menu';
import { Player, type Box } from '../src/player';
import { slotsAt } from '../src/run';
import { Snowman } from '../src/snowman';
import { PASSIVE, SPECTRUM, type SkillName } from '../src/skills';
import { WOLF_DESIGNS, type WolfKind } from '../src/wolf-art';
import { ECHO, SHARDS, WOLF, WOLF_MELT, Wolf, type Bite } from '../src/wolf';

const DT = 1 / 120;
const WIDTH = 363;

/** Sorteio que se repete igual a cada execução. */
function seeded(seed = 7) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function hunt(level = 0, x = 180, width = WIDTH, random: () => number = seeded(), kind: WolfKind = 'shadow') {
  const wolf = new Wolf(kind, random);
  const player = new Player();
  player.x = x;
  const prey = { get x() { return player.x; }, get looking() { return player.facing; }, get alive() { return !player.dead; }, get box() { return player.hurtbox; } };
  const bites: Bite<typeof prey>[] = [];
  const count = { windup: 0, appear: 0 };
  wolf.level = level;
  wolf.enter(1, width, 0.7);
  const step = (seconds: number, each?: () => void) => {
    for (let i = 0; i < seconds / DT; i++) {
      const out = wolf.step(DT, [prey], width);
      bites.push(...out.hits);
      for (const { type } of out.events) if (type === 'windup' || type === 'appear') count[type]++;
      each?.();
    }
  };
  return { wolf, player, bites, step, count };
}

describe('lobo', () => {
  it('entra pela direita, com a vida de chefe, e acerta quem fica parado', () => {
    const g = hunt();
    expect(g.wolf.x).toBeGreaterThan(WIDTH);
    expect(g.wolf.health.current).toBe(WOLF.health);
    g.step(20);
    expect(g.bites.length).toBeGreaterThan(5);
    expect(g.count.windup).toBeGreaterThan(0);
    expect(g.count.appear).toBeGreaterThan(g.count.windup / 2);
  });

  it('surge quase sempre atrás do alvo, às vezes na frente, e sempre virado para ele', () => {
    const g = hunt();
    let behind = 0;
    for (let i = 0; i < 300 / DT; i++) {
      const before = g.count.appear;
      g.step(DT);
      if (g.count.appear === before) continue;
      expect(Math.sign(g.player.x - g.wolf.x)).toBe(g.wolf.facing);
      if (g.wolf.facing === g.player.facing) behind++;
    }
    expect(behind / g.count.appear).toBeGreaterThan(0.55);
    expect(behind / g.count.appear).toBeLessThan(0.9);
  });

  it('avisa por tempo bastante antes de as garras descerem', () => {
    const g = hunt(0, 180, WIDTH, () => 0.5);
    while (!g.count.appear) g.step(DT);
    let time = 0;
    while (!g.bites.length) { g.step(DT); time += DT; }
    expect(time).toBeGreaterThan(WOLF.arrive - 0.02);
    expect(time).toBeLessThan(WOLF.arrive + WOLF.strike);
  });

  it('fica na tela em qualquer largura, e pulando alto nenhum ataque pega', () => {
    for (const width of [167, WIDTH]) {
      const g = hunt(0, width / 2, width);
      g.step(3);
      g.step(20, () => { expect(g.wolf.x > 20 && g.wolf.x < width - 20).toBe(true); });
    }
    const g = hunt();
    g.player.y = -50;
    g.step(16);
    expect(g.bites).toHaveLength(0);
  });

  it('sumido, nada o acerta nem esbarra nele', () => {
    const g = hunt(0, 180, WIDTH, () => 0.5);
    while (!g.wolf.gone) g.step(DT);
    expect(g.wolf.solid).toBe(false);
    expect(g.wolf.box.x1).toBeLessThan(0);
  });

  it('é chefe: o crítico fere mais, mas só o parry perfeito corta o ataque', () => {
    for (const parry of [false, true]) {
      const g = hunt(0, 180, WIDTH, () => 0.1);
      while (!g.count.windup) g.step(DT);
      const { wolf } = g;
      if (parry) wolf.punish(-wolf.facing);
      else expect(wolf.hit(-wolf.facing, 0, -38, wolf.x + wolf.facing * 28).critical).toBe(true);
      expect(wolf.health.current).toBe(WOLF.health - (parry ? 1 : 2));
      g.step(WOLF.windup * 0.8);
      expect(wolf.clawing).toBe(!parry);
    }
  });

  it('os três desenhos têm corpo, e o que morre se desfaz por completo', () => {
    for (const kind of Object.keys(WOLF_DESIGNS) as WolfKind[]) {
      const wolf = new Wolf(kind);
      wolf.enter(1, WIDTH, 1);
      expect(wolf.ashes().length).toBeGreaterThan(900);
      while (wolf.alive) wolf.hit(1, 0, 0);
      for (let t = 0; t < WOLF_MELT.from + WOLF_MELT.time + 0.1; t += DT) wolf.step(DT, [], WIDTH);
      expect(wolf.ashes()).toHaveLength(0);
    }
  });
});

describe('lobo caçador', () => {
  /** Roda até ele largar todas as garras e presas. */
  const hurled = (roll: number, wounded = false) => {
    const g = hunt(0, 100, WIDTH, () => roll, 'hunter');
    if (wounded) while (g.wolf.health.current * 2 > g.wolf.health.max) g.wolf.hit(1, 0, 0);
    let most = 0;
    g.step(12, () => { most = Math.max(most, g.wolf.shards.length); });
    return { g, most };
  };

  it('arremessa três garras e presas, quatro com metade da vida', () => {
    expect(hurled(0.6).most).toBe(SHARDS.count);
    expect(hurled(0.6, true).most).toBe(SHARDS.count + SHARDS.more);
  });

  it('elas voltam em arco, e ele não ataca enquanto não as recolhe', () => {
    const g = hunt(0, 100, WIDTH, () => 0.6, 'hunter');
    while (!g.wolf.shards.length) g.step(DT);
    let [peak, away] = [0, 0];
    g.step(0.9);
    while (g.wolf.shards.length) {
      const attacks = g.count.windup;
      g.step(DT);
      away += DT;
      expect(g.count.windup).toBe(attacks);
      for (const s of g.wolf.shards) if (s.phase === 'back') peak = Math.max(peak, -s.y);
    }
    expect(peak).toBeGreaterThan(40);
    expect(away).toBeGreaterThan(0.3);
    expect(away).toBeLessThan(4);
  });

  it('a presa passa por cima de quem se abaixa, e a garra, por baixo de quem pula', () => {
    for (const [roll, y, height, hits] of [[0.4, 0, 22, true], [0.4, 0, 10, false], [0.6, 0, 22, true], [0.6, -20, 22, false]] as const) {
      const wolf = new Wolf('hunter', () => roll);
      wolf.enter(1, WIDTH, 0);
      const prey = { x: 100, box: { x0: 93, x1: 107, y0: y - height, y1: y } };
      let hit = false;
      // Só a ida: na volta elas vêm por cima.
      for (let i = 0; i < 8 / DT; i++) {
        const out = wolf.step(DT, [prey], WIDTH);
        if (out.hits.some((h) => h.shard && Math.abs(h.y - (roll < 0.5 ? SHARDS.high : SHARDS.low)) < 1)) hit = true;
      }
      expect([roll, y, height, hit]).toEqual([roll, y, height, hits]);
    }
  });

  it('o parry perfeito devolve a garra, que fere o lobo', () => {
    const g = hunt(0, 100, WIDTH, () => 0.6, 'hunter');
    let returned = 0;
    for (let i = 0; i < 10 / DT; i++) {
      const out = g.wolf.step(DT, [{ x: 100, box: g.player.hurtbox }].map((p) => ({ ...p, box: { x0: 93, x1: 107, y0: -22, y1: 0 } })), WIDTH);
      for (const { shard } of out.hits) if (shard) g.wolf.returnShard(shard);
      returned += out.events.filter((e) => e.type === 'returned').length;
    }
    expect(returned).toBeGreaterThan(2);
  });
});

describe('lobo espírito', () => {
  it('cada bote deixa uma cópia que o repete do ponto de partida; duas com metade da vida', () => {
    for (const wounded of [false, true]) {
      const g = hunt(0, 100, WIDTH, () => 0.9, 'spirit');
      if (wounded) while (g.wolf.health.current * 2 > g.wolf.health.max) g.wolf.hit(1, 0, 0);
      while (!g.wolf.echoes.length) g.step(DT);
      const start = g.wolf.echoes[0]!.x;
      expect(g.wolf.echoes).toHaveLength(wounded ? 2 : 1);
      g.step(ECHO.delay - 0.05);
      expect(g.wolf.echoes[0]!.x).toBe(start);
      g.bites.length = 0;
      g.step(WOLF.longDash + 0.05);
      expect(Math.abs(g.wolf.echoes[0]!.x - start)).toBeGreaterThan(100);
      expect(g.bites.some((b) => b.echo)).toBe(true);
      g.step(ECHO.again + ECHO.fade + 0.1);
      expect(g.wolf.echoes).toHaveLength(0);
    }
  });

  it('caído ou fora de cena, não sobra cópia nem garra', () => {
    for (const kind of ['hunter', 'spirit'] as const) {
      const g = hunt(0, 100, WIDTH, () => 0.6, kind);
      while (!g.wolf.shards.length && !g.wolf.echoes.length) g.step(DT);
      while (g.wolf.alive) g.wolf.hit(1, 0, 0);
      expect([g.wolf.shards.length, g.wolf.echoes.length]).toEqual([0, 0]);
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
    expect([snowman.health.max, hunt(2).wolf.health.max, bear.health.max]).toEqual([5, WOLF.health + 2, BEAR.health + 2]);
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

  it('a primeira volta completa libera o segundo cajado, e não há terceiro', () => {
    expect([0, 1, 2, 50].map(slotsAt)).toEqual([1, 2, 2, 2]);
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

describe('passivas dos cajados', () => {
  const idle: Buttons = {
    axis: 0, aimX: 0, aimY: 0, jumpPressed: false, jumpHeld: false,
    attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false,
  };
  const wielding = (skill: SkillName | null) => {
    const f = new Fighter();
    f.reset(150, 1);
    f.skill = skill;
    const events: string[] = [];
    const step = (seconds: number, input: Partial<Buttons> = {}, targets: Box[] = []) => {
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        f.passive(DT, 300, WIDTH);
        for (const e of f.combat.step(DT, { ...idle, ...input }, f.player, WIDTH, targets)) events.push(e.type);
      }
    };
    const toss = (targets: Box[] = []) => {
      step(DT, { attackPressed: true, attackHeld: true });
      step(0.6, { attackHeld: true });
      step(DT, { attackReleased: true, aimX: 1 }, targets);
    };
    return { f, events, step, toss };
  };

  it('o boneco aliado aparece sozinho e volta 1 s depois de destruído', () => {
    const { f, step } = wielding('ally');
    step(DT);
    expect(f.ally).not.toBeNull();
    f.breakAlly();
    step(PASSIVE.ally - 0.05);
    expect(f.ally).toBeNull();
    step(0.1);
    expect(f.ally).not.toBeNull();
    // Com o cajado nas costas ele continua em cena, mas não volta.
    f.skill = 'ninja';
    step(2);
    expect(f.ally).not.toBeNull();
    f.breakAlly();
    step(3);
    expect(f.ally).toBeNull();
    // O parry perfeito dispensa a espera.
    f.skill = 'ally';
    step(DT);
    f.breakAlly();
    step(DT);
    f.refresh();
    step(DT);
    expect(f.ally).not.toBeNull();
  });

  it('com a lança longe, o botão de ataque teletransporta, quantas vezes quiser', () => {
    const { f, events, step, toss } = wielding('ninja');
    for (let i = 0; i < 2; i++) {
      f.player.x = 60;
      toss();
      step(0.2);
      expect(f.combat.armed).toBe(false);
      step(DT, { attackPressed: true });
      expect([f.combat.armed, f.player.x > 70]).toEqual([true, true]);
    }
    expect(events.filter((e) => e === 'blink')).toHaveLength(2);
    const other = wielding(null);
    other.f.player.x = 60;
    other.toss();
    other.step(0.2);
    other.step(DT, { attackPressed: true });
    expect(other.f.combat.armed).toBe(false);
  });

  it('com a lealdade, a lança volta 1 s depois de bater no chão ou no alvo, sempre', () => {
    for (const targets of [[], [{ x0: 200, x1: 214, y0: -60, y1: 0 }]]) {
      const { f, events, step, toss } = wielding('loyalty');
      for (let i = 1; i <= 4; i++) {
        toss(targets);
        const mark = events.length;
        const struck = () => events.slice(mark).some((e) => e === 'hit' || e === 'stick');
        for (let n = 0; n < 600 && !struck(); n++) step(DT, {}, targets);
        step(COMBAT.faithfulDelay - 0.05, {}, targets);
        expect(events.filter((e) => e === 'recall')).toHaveLength(i - 1);
        step(0.1, {}, targets);
        expect(events.filter((e) => e === 'recall')).toHaveLength(i);
        step(1.5, {}, targets);
        expect(f.combat.armed).toBe(true);
      }
    }
  });

  it('recomeçar a luta desliga as passivas, que não passam para o combate contra o clone', () => {
    for (const skill of ['loyalty', 'ninja'] as const) {
      const { f, events, step } = wielding(skill);
      step(DT);
      f.reset(150, 1);
      Object.assign(f.combat.spear, { state: 'falling', x: 300, y: -20, vx: 0, vy: 0, loyal: false });
      for (let i = 0; i < 3 / DT; i++) {
        for (const e of f.combat.step(DT, { ...idle, attackPressed: i === 60 }, f.player, WIDTH, [])) events.push(e.type);
      }
      expect(events.filter((e) => e === 'recall' || e === 'blink')).toEqual([]);
    }
  });

  it('o espectro fica enquanto o cajado está na mão e some 5 s depois da troca', () => {
    const { f } = wielding('spectrum');
    const step = (seconds: number) => {
      let started = 0;
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        if (f.passive(DT, 300, WIDTH) === 'spectrum') started++;
        f.spectrum.record(f.player, f.combat, [], [], DT);
        if (f.spectrum.active) f.spectrum.step(DT, []);
      }
      return started;
    };
    expect([step(20), f.spectrum.active]).toEqual([1, true]);
    f.skill = 'ally';
    step(SPECTRUM.time - 0.1);
    expect(f.spectrum.active).toBe(true);
    step(0.2);
    expect(f.spectrum.active).toBe(false);
    // Volta na hora, sem espera.
    f.skill = 'spectrum';
    expect([step(DT), f.spectrum.active]).toEqual([1, true]);
  });
});

describe('espaços na tela', () => {
  const views = [
    { width: 362, height: 168, scale: 2, safe: { left: 25, right: 25, top: 0, bottom: 9 } },
    { width: 168, height: 362, scale: 2, safe: { left: 0, right: 0, top: 25, bottom: 15 } },
  ];

  type Inner = Record<'cornerHome' | 'cardHome' | 'modeHome', (i: number) => { x: number; y: number }>;
  const touch = (menu: Menu, view: (typeof views)[number]) => {
    const at = (kind: keyof Inner, i: number, dx: number, dy: number) => {
      const { x, y } = (menu as unknown as Inner)[kind](i);
      expect(x >= 0 && y >= 0 && x + dx < view.width && y + dy < view.height).toBe(true);
      return menu.tap(x + dx, y + dy);
    };
    return { slot: (i: number) => at('cornerHome', i, 11, 11), card: (i: number) => at('cardHome', i, 9, 70), mode: (i: number) => at('modeHome', i, 20, 40) };
  };

  it('os três modos cabem na tela inicial e abrem ao toque', () => {
    for (const view of views) {
      const home = (i: number) => (new Menu(view) as unknown as { modeHome(i: number): { x: number; y: number } }).modeHome(i);
      expect(home(0).x).toBeGreaterThanOrEqual(3);
      expect(home(2).x + home(1).x - home(0).x).toBeLessThanOrEqual(view.width + 8);
      (['snowman', 'clone', 'practice'] as const).forEach((mode, i) => expect(new Menu(view).tap(home(i).x + 20, home(i).y + 40)).toBe(mode));
    }
  });

  it('começa só com o espeto; o que falta ganhar não dá para equipar', () => {
    for (const view of views) {
      const menu = new Menu(view);
      const t = touch(menu, view);
      expect([menu.skin, menu.stowed, menu.owns('common')]).toEqual(['wood', null, false]);
      expect(t.slot(0)).toBe('toggle');
      for (const i of [0, 1, 2, 3, 4, 5]) expect(t.card(i)).toBe('none');
    }
  });

  it('um cajado ganho entra na mão; com dois espaços, o outro vai para as costas', () => {
    const view = views[0]!;
    const menu = new Menu(view);
    const t = touch(menu, view);
    t.mode(0);
    menu.unlock('snow');
    expect([menu.skin, menu.swap()]).toEqual(['snow', false]);
    menu.setSlots(2);
    expect(menu.swap()).toBe(false);
    menu.unlock('common');
    expect([menu.skin, menu.stowed]).toEqual(['common', 'snow']);
    expect([menu.swap(), menu.skin, menu.stowed]).toEqual([true, 'snow', 'common']);
    // Escolher um que está no outro espaço troca os dois de lugar.
    t.slot(0);
    expect(t.card(2)).toBe('staff');
    expect(menu.carried).toEqual(['common', 'snow']);
    // O segundo pode ficar vazio; o primeiro, não.
    expect(t.card(2)).toBe('none');
    t.slot(1);
    expect(t.card(1)).toBe('staff');
    expect([menu.carried, menu.stowed]).toEqual([['common'], null]);
    expect(t.card(2)).toBe('none');
  });

  it('no combate continuam a habilidade e a lança, cada uma na sua janela', () => {
    const view = views[0]!;
    const menu = new Menu(view);
    const t = touch(menu, view);
    t.mode(1);
    t.slot(0);
    expect([t.card(4), menu.skill]).toEqual(['skill', 'ninja']);
    expect([t.card(4), menu.skill]).toEqual(['skill', null]);
    expect(t.slot(1)).toBe('toggle');
    expect(menu.stowed).toBeNull();
  });
});
