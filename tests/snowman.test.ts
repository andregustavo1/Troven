import { describe, expect, it } from 'vitest';
import { PACE, WARN } from '../src/pace';
import { Player, TUNING, type Controls } from '../src/player';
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
      expect(gap).toBeLessThanOrEqual(SNOWMAN.range);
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
      (p, s) => { p.x = s.x - SNOWMAN.reach - TUNING.halfWidth - 1; },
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
    expect(snowman.hit(snowman.x, -5, 0)).toEqual({ weak: false, damage: 1, destroyed: false });
    expect(snowman.hit(snowman.x, -20, 0)).toEqual({ weak: true, damage: 1.5, destroyed: false });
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
    const dash = ram({ axis: 0 }, 0.5);
    expect(dash.after[0]).toBeLessThan(dash.after[1]);
    expect(dash.moved).toBeGreaterThan(6);
    const slide = ram({ axis: 0, aimY: 1 }, 0.6);
    expect(slide.moved).toBeGreaterThan(6);
    // Nunca um dentro do outro.
    for (const r of [walk, dash, slide]) expect(300 + r.moved - r.player.x).toBeGreaterThan(14);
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

  it('desenha tudo na grade de pixels e acima do chão, em qualquer momento', () => {
    const { snowman, step } = arena(200);
    const ground = 100;
    for (let i = 0; i < 1500; i++) {
      step();
      if (i === 900) snowman.daze(1);
      if (i === 1200) while (snowman.alive) snowman.hit(snowman.x, -5, 0);
      snowman.draw((x, y) => {
        if (!Number.isInteger(x) || !Number.isInteger(y) || y >= ground) throw new Error(`pixel em ${x}, ${y}`);
      }, ground);
    }
  });
});
