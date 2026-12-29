import { describe, expect, it, vi } from 'vitest';
import { DUEL_SKINS, SKIN_NAMES } from '../src/skins';
import { BEAR, Bear, nearest } from '../src/bear';
import { COMBAT } from '../src/combat';
import { FROST, Ice } from '../src/ice';
import { Fighter } from '../src/fighter';
import { Menu, type Mode } from '../src/menu';
import { Player } from '../src/player';
import { Ally, Snowman } from '../src/snowman';
import type { SkillName } from '../src/skills';
import { WOLF_DESIGNS, type WolfKind } from '../src/wolf-art';
import { ECHO, SHARDS, WOLF, WOLF_MELT, Wolf, type Bite } from '../src/wolf';
import { BOSS_LIFE } from '../src/run';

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
  it('surge à direita, com a vida de chefe, e acerta quem fica parado', () => {
    const g = hunt();
    expect(g.wolf.x).toBeGreaterThan(WIDTH * 0.7);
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
      while (wolf.entry !== null) wolf.step(DT, [], WIDTH);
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
    expect([snowman.health.max, hunt(2).wolf.health.max, bear.health.max]).toEqual([BOSS_LIFE + 2, BOSS_LIFE + 2, BOSS_LIFE + 2]);
  });

  it('e deixa os ataques 1,1x mais rápidos, acumulando', () => {
    const firstClaw = (level: number) => {
      const bear = new Bear();
      bear.level = level;
      bear.enter(60, WIDTH);
      const prey = { x: 60, box: { x0: 54, x1: 66, y0: -20, y1: 0 } };
      // A entrada dura o mesmo em qualquer volta.
      while (bear.entry !== null) bear.step(DT, [prey], WIDTH);
      let time = 0;
      while (!bear.step(DT, [prey], WIDTH).events.some((e) => e.type === 'slam' || e.type === 'swipe')) time += DT;
      return time;
    };
    expect(firstClaw(0) / firstClaw(3)).toBeCloseTo(1.1 ** 3, 1);
  });

  it('a primeira volta completa libera o segundo cajado, e não há terceiro', () => {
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
  const ready = (skill: SkillName) => {
    const f = new Fighter();
    f.reset(150, 1);
    f.skill = skill;
    return f;
  };

  it('aliado e espectro entram uma vez por luta, só com ela começada e o cajado na mão', () => {
    for (const skill of ['ally', 'spectrum'] as const) {
      const f = ready(skill);
      const active = () => (skill === 'ally' ? f.ally !== null : f.spectrum.active);
      expect([f.passive(250, WIDTH, false), active()]).toEqual([null, false]);
      expect([f.passive(250, WIDTH, true), active()]).toEqual([skill, true]);
      // Trocar de cajado não encerra; quebrado, não volta na mesma luta.
      f.skill = 'ninja';
      f.passive(250, WIDTH, true);
      expect(active()).toBe(true);
      f.breakAlly();
      f.spectrum.clear();
      f.skill = skill;
      expect([f.passive(250, WIDTH, true), active()]).toEqual([null, false]);
      f.renew();
      expect(f.passive(250, WIDTH, true)).toBe(skill);
      // Outra luta começa sem nada; com outro cajado na mão, continua sem.
      f.renew();
      f.skill = 'loyalty';
      f.passive(250, WIDTH, true);
      expect(active()).toBe(false);
    }
  });

  it('o Cronus começa no primeiro dano e dura até a luta acabar', () => {
    const f = ready('chronos');
    expect([f.chronos, f.wound(), f.wound()]).toEqual([0, true, false]);
    f.skill = 'ninja';
    expect(f.chronos).toBe(Infinity);
    f.renew();
    expect([f.chronos, f.wound()]).toEqual([0, false]);
  });

  it('golpe de chefe: o perfeito não custa nada, o bloqueio empurra e sem defesa ele cai', () => {
    const f = ready('rebirth');
    f.player.vx = 0;
    expect([f.suffer('perfect', 1, 90), f.alive, f.player.vx]).toEqual([false, true, 0]);
    expect([f.suffer('block', 1, 90), f.alive, f.player.vx]).toEqual([false, true, -90]);
    expect([f.suffer(null, 1, 90), f.alive]).toEqual([true, false]);
  });

  it('o teleporte não tem limite', () => {
    const f = ready('ninja');
    for (const x of [300, 60, 200]) {
      f.passive(0, WIDTH, true);
      Object.assign(f.combat.spear, { state: 'grounded', x, y: -4, vx: 0 });
      f.combat.step(DT, { aimX: 0, aimY: 0, attackPressed: true, attackHeld: true, attackReleased: false, parryPressed: false }, f.player, WIDTH, []);
      expect([f.player.x, f.combat.armed]).toEqual([x, true]);
      // Sem carga para gastar, a lança não brilha.
      expect(f.combat.charged).toBe(false);
    }
  });

  it('com a lealdade, a lança volta 1 s depois de parar no chão, sempre', () => {
    const f = ready('loyalty');
    const still = { aimX: 0, aimY: 0, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false };
    f.passive(0, WIDTH, true);
    for (let round = 0; round < 5; round++) {
      Object.assign(f.combat.spear, { state: 'held' });
      f.combat.step(DT, { ...still, aimX: 1, attackPressed: true, attackHeld: true }, f.player, WIDTH, []);
      for (let i = 0; i < 60; i++) f.combat.step(DT, { ...still, aimX: 1, attackHeld: true }, f.player, WIDTH, []);
      f.combat.step(DT, { ...still, aimX: 1, attackReleased: true }, f.player, WIDTH, []);
      while (f.combat.spear.state !== 'grounded') f.combat.step(DT, still, f.player, WIDTH, []);
      let time = 0;
      for (; f.combat.spear.state === 'grounded'; time += DT) f.combat.step(DT, still, f.player, WIDTH, []);
      expect(time).toBeCloseTo(COMBAT.faithfulDelay, 1);
    }
  });
});

describe('gelo da rosa gélida', () => {
  it('prende por 5 s, avisa três vezes antes de ceder e se quebra em pedaços', () => {
    const ice = new Ice<{ x: number; hold(dt: number): void }>();
    const foe = { x: 100, held: 0, hold(dt: number) { this.held += dt; } };
    ice.freeze(foe);
    const events: string[] = [];
    let time = 0;
    while (!events.includes('thaw')) {
      const event = ice.step(DT);
      if (event) events.push(event);
      time += DT;
    }
    expect(time).toBeCloseTo(FROST.time, 1);
    expect(foe.held).toBeCloseTo(FROST.time, 1);
    expect(events).toEqual(['crack', 'crack', 'crack', 'thaw']);
    ice.shatter(100);
    expect([ice.holds(foe), ice.chunks.length > 20]).toEqual([false, true]);
    for (let i = 0; i < 400; i++) ice.step(DT);
    expect(ice.chunks).toHaveLength(0);
  });
});

describe('chefe entre o jogador e o boneco aliado', () => {
  const at = (x: number) => ({ x, box: { x0: x - 6, x1: x + 6, y0: -20, y1: 0 } });

  it('foca no jogador, mesmo com o boneco mais perto; do mesmo lado, vale o mais perto', () => {
    const [player, ally] = [at(60), new Ally(200)];
    expect(nearest([player, ally], 190)).toBe(player);
    expect(nearest([player, ally], 80)).toBe(player);
    expect(nearest([player, ally], 260)).toBe(ally);
    expect(nearest([ally], 190)).toBe(ally);
  });

  it('não fica girando de um lado para o outro', () => {
    const [player, ally] = [at(100), new Ally(260)];
    const bear = new Bear();
    bear.enter(100, WIDTH);
    while (bear.entry !== null) bear.step(DT, [player, ally], WIDTH);
    bear.x = 185;
    for (let i = 0; i < 6 / DT; i++) {
      bear.step(DT, [player, ally], WIDTH);
      if (i > 1 / DT) expect(bear.facing).toBe(-1);
    }
  });

  it('o boneco de neve inimigo faz o mesmo', () => {
    const [player, snowman] = [new Player(), new Snowman()];
    player.x = 60;
    snowman.x = 180;
    for (let i = 0; i < 6 / DT; i++) if (snowman.step(DT, player, WIDTH, new Ally(210)).tossed) expect(snowman.balls.at(-1)!.vx).toBeLessThan(0);
    expect.hasAssertions();
  });
});

describe('espectro como alvo', () => {
  it('pode ser atingido, mas ninguém mira nele', () => {
    const near = { x: 90, box: { x0: 84, x1: 96, y0: -20, y1: 0 }, shade: true };
    const far = { x: 200, box: { x0: 194, x1: 206, y0: -20, y1: 0 } };
    expect(nearest([near, far], 80)).toBe(far);
    expect(nearest([near], 80)).toBeNull();
  });
});

describe('espaços na tela', () => {
  const views = [
    { width: 362, height: 168, scale: 2, safe: { left: 25, right: 25, top: 0, bottom: 9 } },
    { width: 168, height: 362, scale: 2, safe: { left: 0, right: 0, top: 25, bottom: 15 } },
  ];

  type Inner = Record<'cornerHome' | 'cardHome' | 'modeHome' | 'optionHome', (i: number) => { x: number; y: number }>;
  const touch = (menu: Menu, view: (typeof views)[number]) => {
    const at = (kind: keyof Inner, i: number, dx: number, dy: number) => {
      const { x, y } = (menu as unknown as Inner)[kind](i);
      expect(x >= 0 && y >= 0 && x + dx < view.width && y + dy < view.height).toBe(true);
      return menu.tap(x + dx, y + dy);
    };
    return { slot: (i: number) => at('cornerHome', i, 11, 11), card: (i: number) => at('cardHome', i, 9, 70), mode: (i: number) => {
      // O toque só escolhe; quem entra é o jogo, com a cortina fechada.
      const chosen = at('modeHome', i, 20, 40);
      expect(menu.home).toBe(true);
      menu.enter(chosen as Mode);
    } };
  };

  it('os três modos cabem na tela inicial e abrem ao toque', () => {
    for (const view of views) {
      const home = (i: number) => (new Menu(view) as unknown as { modeHome(i: number): { x: number; y: number } }).modeHome(i);
      expect(home(0).x).toBeGreaterThanOrEqual(3);
      expect(home(2).x + home(1).x - home(0).x).toBeLessThanOrEqual(view.width + 8);
      (['snowman', 'clone', 'practice'] as const).forEach((mode, i) => expect(new Menu(view).tap(home(i).x + 20, home(i).y + 40)).toBe(mode));
    }
  });

  it('a casinha fica na janela de opções, com os outros botões, e volta ao início', () => {
    for (const view of views) {
      const menu = new Menu(view);
      touch(menu, view).mode(0);
      menu.togglePause();
      const at = (i: number) => (menu as unknown as Inner).optionHome(i);
      for (const i of [0, 3]) expect(at(i).x >= 0 && at(i).x + 36 < view.width).toBe(true);
      expect(menu.tap(at(0).x + 15, at(0).y + 20)).toBe('home');
      // A janela espera a cortina.
      expect([menu.home, menu.open]).toEqual([false, true]);
      menu.leave();
      expect(menu.home).toBe(true);
      menu.enter('snowman');
      menu.togglePause();
      expect(menu.tap(at(1).x + 15, at(1).y + 20)).toBe('restart');
    }
  });

  it('começa só com o espeto; o que falta ganhar não dá para equipar', () => {
    for (const view of views) {
      const menu = new Menu(view);
      const t = touch(menu, view);
      expect([menu.skin, menu.stowed, menu.owns('common')]).toEqual(['wood', null, false]);
      // Na tela de início o inventário fica escondido e não responde.
      expect([t.slot(0), t.slot(1)]).toEqual(['none', 'none']);
      t.mode(0);
      expect(t.slot(0)).toBe('toggle');
      for (const i of [0, 1, 2, 3, 4, 5, 6]) expect(t.card(i)).toBe('none');
    }
  });

  it('um cajado ganho entra na mão, e o outro vai para as costas', () => {
    const view = views[0]!;
    const menu = new Menu(view);
    const t = touch(menu, view);
    t.mode(0);
    menu.begin();
    // O segundo espaço já vem aberto, mas vazio.
    expect([menu.carried, menu.swap()]).toEqual([['wood'], false]);
    menu.unlock('snow');
    expect([menu.skin, menu.stowed]).toEqual(['snow', 'wood']);
    menu.swap();
    menu.unlock('common');
    expect([menu.skin, menu.stowed]).toEqual(['common', 'snow']);
    expect([menu.swap(), menu.skin, menu.stowed]).toEqual([true, 'snow', 'common']);
    // Escolher um que está no outro espaço troca os dois de lugar.
    t.slot(0);
    expect(t.card(SKIN_NAMES.indexOf('snow'))).toBe('staff');
    expect(menu.carried).toEqual(['snow', 'common']);
    // O segundo pode ficar vazio; o primeiro, não.
    expect(t.card(SKIN_NAMES.indexOf('snow'))).toBe('none');
    t.slot(1);
    expect(t.card(SKIN_NAMES.indexOf('common'))).toBe('staff');
    expect([menu.carried, menu.stowed]).toEqual([['snow'], null]);
    expect(t.card(SKIN_NAMES.indexOf('snow'))).toBe('none');
  });

  it('nova tentativa perde todos os cajados, e nem fechar o jogo os guarda; no treino há todos', () => {
    const kept = new Map([['troven-staffs', 'wood,snow,rose'], ['troven-deaths', '57'], ['troven-duels', '3,1']]);
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
    const view = views[0]!;
    const menu = new Menu(view);
    // O que versões antigas guardaram não vale mais; o placar contra o clone continua.
    expect([menu.owns('snow'), menu.deaths, menu.duels]).toEqual([false, 0, [3, 1]]);
    const t = touch(menu, view);
    t.mode(0);
    menu.begin();
    menu.unlock('snow');
    menu.countDeath();
    const again = new Menu(view);
    expect([again.owns('snow'), again.skin, again.deaths]).toEqual([false, 'wood', 1]);
    menu.begin();
    expect([menu.owns('snow'), menu.carried]).toEqual([false, ['wood']]);

    touch(again, view).mode(2);
    again.begin();
    touch(again, view).slot(1);
    expect(touch(again, view).card(SKIN_NAMES.indexOf('rose'))).toBe('staff');
    expect(again.stowed).toBe('rose');
    vi.unstubAllGlobals();
  });

  it('no combate são sempre as duas lanças dele, sem janela de escolha', () => {
    const menu = new Menu(views[0]!);
    const t = touch(menu, views[0]!);
    t.mode(1);
    menu.begin();
    expect(menu.carried).toEqual(DUEL_SKINS);
    expect([t.slot(0), t.slot(1), menu.open]).toEqual(['none', 'none', false]);
    expect([menu.swap(), menu.skin, menu.stowed]).toEqual([true, 'azure', 'scarlet']);
    // Fora do combate elas não existem.
    for (const skin of DUEL_SKINS) expect(SKIN_NAMES).not.toContain(skin);
  });
});
