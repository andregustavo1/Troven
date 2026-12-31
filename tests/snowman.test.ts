import { describe, expect, it } from 'vitest';
import { PACE, WARN } from '../src/pace';
import { Player, TUNING, type Controls } from '../src/player';
import { BROKEN, DIZZY, type Menace } from '../src/living';
import { SNOWMAN, Snowman, type SnowmanStep } from '../src/snowman';

/** Um passo de tempo real, e quanto o jogo anda nele. */
const TICK = 1 / 120;
const DT = TICK * PACE;
const WIDTH = 390;

function arena(at = 60, random?: () => number) {
  const snowman = new Snowman(random);
  snowman.home = snowman.x = 300;
  const player = new Player();
  player.x = at;
  const step = () => snowman.step(DT, player, WIDTH);
  /** Avança até o acontecimento e devolve os segundos reais que levou. */
  const until = (event: keyof SnowmanStep, limit = 10) => {
    for (let t = 0; t < limit; t += TICK) if (step()[event]) return t;
    throw new Error(`${event} não aconteceu`);
  };
  const run = (seconds: number) => Array.from({ length: Math.round(seconds / DT) }, step);
  return { snowman, player, step, until, run };
}

describe('boneco de neve', () => {
  it('anda até chegar perto e só então ataca, dos dois lados', () => {
    for (const at of [60, 380]) {
      const { snowman, player, until } = arena(at);
      until('warned');
      const gap = Math.abs(player.x - snowman.x);
      expect(gap).toBeLessThanOrEqual(snowman.range);
      expect(gap).toBeGreaterThan(TUNING.halfWidth + 7);
      expect(Math.sign(player.x - snowman.x)).toBe(snowman.facing);
    }
  });

  it('o aviso varia de 0,45 a 0,7 s reais', () => {
    const { until } = arena(280);
    const times = Array.from({ length: 50 }, () => {
      until('warned');
      return until('swung');
    });
    expect(Math.min(...times)).toBeGreaterThan(WARN.min - 2 * TICK);
    expect(Math.max(...times)).toBeLessThan(WARN.max + 2 * TICK);
    expect(Math.max(...times) - Math.min(...times)).toBeGreaterThan(0.12);
  });

  it('acerta uma vez quem ficou parado na frente, em pé ou abaixado', () => {
    for (const ducking of [false, true]) {
      const { player, until, run } = arena(280);
      if (ducking) player.step(DT, { axis: 0, jumpPressed: true, aimX: 0, aimY: 1 }, 0, WIDTH);
      expect(player.ducking).toBe(ducking);
      until('swung');
      expect(run(SNOWMAN.swing + 0.3).filter((e) => e.hit)).toHaveLength(1);
    }
  });

  it('erra quem recuou, passou para trás dele ou pulou por cima', () => {
    const escapes: ((p: Player, s: Snowman) => void)[] = [
      (p, s) => { p.x = s.x - s.reach - TUNING.halfWidth - 1; },
      (p, s) => { p.x = s.x + 20; },
      (p) => { p.y = -SNOWMAN.high - 1; },
    ];
    for (const escape of escapes) {
      const { player, snowman, until, run } = arena(280);
      until('warned');
      escape(player, snowman);
      until('swung');
      expect(run(SNOWMAN.swing).some((e) => e.hit)).toBe(false);
    }
  });

  it('não ataca quem está caído', () => {
    const { player, run } = arena(280);
    player.dead = true;
    expect(run(3).some((e) => e.warned || e.hit)).toBe(false);
  });

  it('parado perde 1 no corpo e 1,5 no ponto fraco, e nem ele interrompe o ataque', () => {
    const { snowman, until } = arena(280);
    until('warned');
    expect(snowman.hit(snowman.x, -5, 0)).toMatchObject({ weak: false, damage: 1, destroyed: false });
    expect(snowman.hit(snowman.x, -20, 0)).toMatchObject({ weak: true, damage: 1.5, destroyed: false, dazed: false });
    expect(snowman.health.current).toBe(SNOWMAN.life - 2.5);
    expect(until('swung')).toBeLessThan(WARN.max + 2 * TICK);
  });

  it('o parry perfeito desfaz o ataque e atordoa, sem tirar vida', () => {
    const { snowman, until, run } = arena(280);
    until('hit');
    snowman.daze(1);
    expect(run(0.49).some((e) => e.warned || e.hit)).toBe(false);
    expect(snowman.health.current).toBe(SNOWMAN.life);
    until('warned');
  });

  it('derrotado, se desmancha e se monta de novo inteiro, nunca em cima do pinguim', () => {
    const { snowman, player, until, run } = arena(280);
    for (let i = 0; i < SNOWMAN.life; i++) snowman.hit(snowman.x, -5, 0);
    expect(snowman.alive).toBe(false);
    player.x = snowman.home;
    expect(run(SNOWMAN.down + 2).some((e) => e.rebuilt || e.warned || e.hit)).toBe(false);
    player.x = 60;
    until('rebuilt');
    run(0.5);
    expect([snowman.alive, snowman.health.current]).toEqual([true, SNOWMAN.life]);
  });

  it('tem peso: a trombada o empurra e segura o pinguim, e andando dá para arrastá-lo devagar', () => {
    /** Vai para cima dele; devolve o que ele andou e as velocidades logo depois da batida. */
    const ram = (input: Partial<Controls>, seconds: number, from = 262) => {
      const { snowman, player } = arena(from);
      snowman.x = 300;
      let after: [number, number] | null = null;
      let last = 0;
      for (let t = 0; t < seconds; t += DT) {
        player.step(DT, { axis: 1, jumpPressed: t === 0, aimX: 1, ...input }, 0, 900);
        player.collide(snowman.box, snowman);
        if (player.bump > 60) after ??= [player.vx, snowman.vx];
        last = snowman.x;
        snowman.step(DT, player, 900);
      }
      return { moved: snowman.x - 300, after: after!, player, pace: (snowman.x - last) / DT };
    };
    const walk = ram({ jumpPressed: false }, 1.2);
    expect(walk.player.pushing).toBe(true);
    expect(walk.pace).toBeGreaterThan(25);
    expect(walk.pace).toBeLessThan(TUNING.runSpeed * 0.6);
    const slide = ram({ axis: 0, aimY: 1 }, 0.6);
    expect(slide.after[0]).toBeLessThan(slide.after[1]);
    expect(slide.moved).toBeGreaterThan(6);
    // Nunca um dentro do outro.
    for (const r of [walk, slide]) expect(300 + r.moved - r.player.x).toBeGreaterThan(14);
  });

  it('encostado no limite, é uma parede', () => {
    const { snowman, player } = arena(270);
    for (let i = 0; i < 400; i++) {
      player.step(DT, { axis: 1, jumpPressed: false }, 0, WIDTH);
      player.collide(snowman.box, snowman);
      snowman.step(DT, player, WIDTH);
    }
    const end = snowman.x;
    expect(WIDTH - snowman.box.x1).toBeGreaterThanOrEqual(TUNING.halfWidth * 2);
    player.step(DT, { axis: 1, jumpPressed: false }, 0, WIDTH);
    player.collide(snowman.box, snowman);
    expect([snowman.x, player.x]).toEqual([end, end - 15]);
  });

  it('empurrado contra a parede, ainda deixa espaço para o pinguim', () => {
    const { snowman, run } = arena(60);
    snowman.x = 370;
    snowman.knock(200);
    run(0.5);
    expect(WIDTH - snowman.box.x1).toBeGreaterThanOrEqual(TUNING.halfWidth * 2);
  });

  it('desenha tudo na grade de pixels e acima do chão, inteiro ou aos pedaços, em qualquer momento', () => {
    const ground = 100;
    for (const ruin of [() => {}, (s: Snowman) => wound(s, 'leg', 4), (s: Snowman) => { wound(s, 'leg', 8); wound(s, 'head', 6); }, (s: Snowman) => { wound(s, 'arm', 5); wound(s, 'head', 6); }]) {
      const { snowman, step } = arena(200);
      ruin(snowman);
      for (let i = 0; i < 1500; i++) {
        step();
        if (i === 900) snowman.daze(1);
        if (i === 1200) while (snowman.alive) snowman.hit(snowman.x, -5, 0);
        snowman.draw((x, y) => {
          if (!Number.isInteger(x) || !Number.isInteger(y) || y >= ground) throw new Error(`pixel em ${x}, ${y}`);
        }, ground);
      }
    }
  });
});

/** Golpes parados, pela frente, numa parte dele; no galho, só com ele esticado. */
function wound(s: Snowman, part: 'head' | 'leg' | 'arm', times: number) {
  const front = s.facing > 0 ? Math.PI : 0;
  for (let i = 0; i < times; i++) {
    if (part === 'arm') {
      s.state = 'recover';
      s.age = 0.1;
    }
    const { y0 } = s.box;
    const blow = s.hit(s.x + s.facing * 7, part === 'head' ? y0 + 3 : part === 'leg' ? -7 : -11 + s.drop, 0, { angle: front });
    if (blow.part !== part && blow.part !== 'trunk') throw new Error(`pegou em ${blow.part}`);
  }
  s.stun = 0;
}

describe('partes do boneco', () => {
  /** Distância que ele anda em alguns segundos, com o pinguim longe. */
  const walked = (ruin: (s: Snowman) => void, menace?: Menace) => {
    const { snowman, player } = arena(-900);
    ruin(snowman);
    const from = snowman.x;
    for (let t = 0; t < 4; t += DT) snowman.step(DT, player, 2000, menace);
    return (from - snowman.x) / 4;
  };

  it('a altura da lança decide a parte: em pé, tronco; abaixado, base; em cima, cabeça', () => {
    const at = (y: number, angle = 0) => new Snowman().hit(-7, y, 0, { angle }).part;
    expect([at(-11), at(-7), at(-18)]).toEqual(['trunk', 'leg', 'head']);
  });

  it('todo golpe tira do corpo o mesmo tanto, pegue onde pegar', () => {
    for (const y of [-11, -7]) {
      const s = new Snowman();
      expect(s.hit(-7, y, 0).damage).toBe(1);
      expect(s.health.current).toBe(SNOWMAN.life - 1);
    }
  });

  it('base ferida manca, quebrada se arrasta: anda cada vez menos', () => {
    const [whole, limp, crawl] = [walked(() => {}), walked((s) => wound(s, 'leg', 4)), walked((s) => wound(s, 'leg', 8))];
    expect(whole).toBeCloseTo(SNOWMAN.speed, 0);
    expect(limp / whole).toBeGreaterThan(0.45);
    expect(limp / whole).toBeLessThan(0.65);
    expect(crawl / whole).toBeGreaterThan(0.3);
    expect(crawl / whole).toBeLessThan(0.4);
  });

  it('sem a base ele fica mais baixo: a cabeça desce para a altura do golpe em pé', () => {
    const s = new Snowman();
    const tall = s.box.y0;
    wound(s, 'leg', 8);
    expect(s.parts.leg.harm).toBe(BROKEN);
    expect(s.box.y0).toBe(tall + SNOWMAN.drop);
    expect(s.hit(-7, -11, 0, { angle: 0 }).part).toBe('head');
  });

  it('com a base ferida, demora a se virar, mas a cabeça acompanha', () => {
    const { snowman, player, run } = arena(200, () => 0.5);
    wound(snowman, 'leg', 4);
    run(0.6);
    player.x = 400;
    run(0.15);
    expect(snowman.facing).toBe(-1);
    expect(snowman.gaze.turn).toBeGreaterThan(0);
    run(0.2);
    expect(snowman.facing).toBe(1);
  });

  it('esticado depois de bater, o galho leva o golpe no lugar do tronco, e partido alcança menos', () => {
    const { snowman, player, until, run } = arena(280);
    until('swung');
    run(SNOWMAN.swing + 0.05);
    expect(snowman.hit(293, -11, 0, { angle: 0 }).part).toBe('arm');
    // Por trás, ou com o galho recolhido, é o tronco.
    expect(snowman.hit(307, -11, 0, { angle: Math.PI }).part).toBe('trunk');
    wound(snowman, 'arm', 4);
    expect(snowman.parts.arm.harm).toBe(BROKEN);
    expect(snowman.reach).toBe(SNOWMAN.reach[2]);
    // O golpe curto erra a distância que antes acertava, e ele aprende a chegar mais perto.
    snowman.state = 'walk';
    until('warned');
    expect(Math.abs(player.x - snowman.x)).toBeLessThanOrEqual(snowman.range);
    player.x = snowman.x - 30;
    until('swung');
    expect(run(SNOWMAN.swing).some((e) => e.hit)).toBe(false);
  });

  it('pancadas seguidas na cabeça atordoam e desfazem o ataque; da segunda vez, custa mais', () => {
    const { snowman, until, run } = arena(280);
    until('warned');
    const daze = () => {
      for (let n = 1; n < 20; n++) if (snowman.hit(293, -17, 0, { angle: 0 }).dazed) return n;
      return 0;
    };
    expect(daze()).toBe(4);
    expect(snowman.attacking).toBe(false);
    expect(run(DIZZY.stun - 0.02).some((e) => e.warned || e.hit)).toBe(false);
    until('warned');
    expect(daze()).toBe(7);
  });

  it('golpes espaçados na cabeça não atordoam', () => {
    const { snowman, run } = arena(280);
    for (let i = 0; i < 5; i++) {
      expect(snowman.hit(293, -17, 0, { angle: 0 }).dazed).toBe(false);
      run(2.4);
    }
  });

  it('a dor o faz recuar quando está livre, mas não interrompe o ataque', () => {
    const free = arena(150);
    free.run(0.2);
    free.snowman.hit(free.snowman.x - 7, -11, 400, { angle: 0 });
    const from = free.snowman.x;
    free.run(0.15);
    expect(free.snowman.x).toBeGreaterThan(from);
    const busy = arena(280);
    busy.until('warned');
    busy.snowman.hit(293, -11, 400, { angle: 0 });
    expect(busy.until('swung')).toBeLessThan(WARN.max + 2 * TICK);
  });

  it('cada parte quebrada encurta o descanso depois do golpe', () => {
    const rest = (ruin: (s: Snowman) => void) => {
      const { snowman, until } = arena(280);
      ruin(snowman);
      snowman.state = 'walk';
      until('swung');
      return until('warned');
    };
    expect(rest((s) => wound(s, 'arm', 5))).toBeLessThan(rest(() => {}) - 0.08);
  });

  it('refeito, volta com todas as partes', () => {
    const { snowman, player, until, run } = arena(280);
    wound(snowman, 'leg', 8);
    wound(snowman, 'head', 3);
    while (snowman.alive) snowman.hit(snowman.x, -5, 0);
    player.x = 60;
    until('rebuilt');
    run(0.5);
    expect(Object.values(snowman.parts).map((p) => p.harm)).toEqual([0, 0, 0, 0]);
    expect(snowman.box.y0).toBe(-24);
  });

  it('sem a lança na mão do pinguim, vem mais rápido', () => {
    const away: Menace = { state: 'away', x: 0, y: 0, angle: 0 };
    expect(walked(() => {}, away) / walked(() => {})).toBeCloseTo(SNOWMAN.bold, 1);
  });
});

describe('o boneco reage à lança', () => {
  const aim = (x: number, angle = 0, state: Menace['state'] = 'aiming'): Menace => ({ state, x, y: -11, angle });
  const face = (menace: Menace, seconds: number, ruin?: (s: Snowman) => void) => {
    const { snowman, player } = arena(180, () => 0.5);
    ruin?.(snowman);
    for (let t = 0; t < seconds; t += DT) snowman.step(DT, player, WIDTH, menace);
    return snowman;
  };

  it('vendo a mira, ergue o galho na frente do rosto, depois de um instante', () => {
    expect(face(aim(192), 0.15).shielding).toBe(false);
    expect(face(aim(192), 0.5).shielding).toBe(true);
    expect(face(aim(192, 0, 'flying'), 0.5).shielding).toBe(true);
  });

  it('não vê a que vem por trás, em arco ou para outro lado', () => {
    for (const menace of [aim(390, Math.PI), aim(192, -0.8), aim(192, Math.PI), aim(192, 0, 'stabbing')]) expect(face(menace, 0.6).shielding).toBe(false);
  });

  it('protegido, a lança na cabeça pega no galho: sem ponto fraco nem tontura, até ele quebrar', () => {
    const s = face(aim(192), 0.5);
    const blow = s.hit(s.x - 7, -18, 500, { angle: 0, thrown: true });
    expect(blow).toMatchObject({ part: 'guard', weak: false, dazed: false });
    s.hit(s.x - 7, -18, 500, { angle: 0, thrown: true });
    expect(s.parts.guard.harm).toBe(BROKEN);
    expect(face(aim(192), 0.6, (x) => { while (x.parts.guard.harm !== BROKEN) x.parts.guard.strike(1); }).shielding).toBe(false);
    // De perto, o espeto passa por ele.
    const close = face(aim(192), 0.5);
    expect(close.hit(close.x - 7, -18, 0, { angle: 0 }).part).toBe('head');
  });

  it('batendo ou atordoado, não se protege', () => {
    const { snowman, player, until } = arena(280);
    until('warned');
    for (let t = 0; t < 0.4; t += DT) snowman.step(DT, player, WIDTH, aim(292));
    expect(snowman.shielding).toBe(false);
  });

  it('os olhos e a cabeça seguem o pinguim, mesmo com o corpo parado no golpe', () => {
    const { snowman, player, until, run } = arena(280, () => 0.5);
    until('swung');
    run(SNOWMAN.swing + 0.05);
    player.x = 340;
    player.y = -40;
    run(0.35);
    expect(snowman.facing).toBe(-1);
    expect(snowman.gaze.turn).toBeGreaterThan(0.9);
    expect(snowman.gaze.nod).toBeLessThan(-0.15);
  });

  it('ferido na base, olha para baixo, para a ferida', () => {
    const { snowman, run } = arena(200, () => 0.5);
    run(0.5);
    snowman.hit(snowman.x - 7, -7, 200, { angle: 0 });
    run(0.45);
    expect(snowman.gaze.nod).toBeGreaterThan(0.25);
  });
});
