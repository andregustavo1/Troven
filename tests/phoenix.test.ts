import { warning } from '../src/pace';
import { describe, expect, it } from 'vitest';
import { Fighter } from '../src/fighter';
import { FIREBALL, PHOENIX, Phoenix, REBIRTH, type PhoenixEvent, type PhoenixHit } from '../src/phoenix';

const DT = 1 / 120;
/** O aviso com o sorteio no meio. */
const MID = warning(() => 0.5);
type Mark = { x: number; box: { x0: number; x1: number; y0: number; y1: number }; alive: boolean };
const mark = (x: number, height = 22): Mark => ({ x, alive: true, box: { x0: x - 6, x1: x + 6, y0: -height, y1: 0 } });

function fight(width = 363, x = 80, random = () => 0.5) {
  const phoenix = new Phoenix(random);
  const prey = mark(x);
  const hits: PhoenixHit<Mark>[] = [];
  const events: PhoenixEvent[] = [];
  const run = (until: () => boolean, limit = 20) => {
    let time = 0;
    for (; time < limit && !until(); time += DT) {
      const out = phoenix.step(DT, [prey], width);
      hits.push(...out.hits);
      events.push(...out.events);
      // Só ao entrar ela vem de fora da tela.
      if (phoenix.entry === null) expect(Math.abs(phoenix.x - width / 2)).toBeLessThan(width / 2);
    }
    return time;
  };
  phoenix.enter(x, width);
  run(() => phoenix.entry === null);
  const seen = (type: PhoenixEvent['type']) => events.some((e) => e.type === type);
  /** Mata a primeira forma e espera a segunda. */
  const reborn = () => {
    while (phoenix.rebirth === null) phoenix.hit(1, 0, 0);
    return run(() => phoenix.entry === null);
  };
  return { phoenix, prey, hits, events, run, seen, reborn };
}

describe('fênix', () => {
  for (const width of [363, 330]) {
    it(`numa tela de ${width}, voa alto e só ataca descendo, com aviso antes`, () => {
      const { phoenix, hits, events, run, seen } = fight(width, width * 0.3);
      expect(-phoenix.box.y1).toBeGreaterThan(30);
      run(() => seen('lock'));
      const warned = run(() => hits.length > 0);
      expect(warned).toBeGreaterThan(MID);
      expect(warned).toBeLessThan(MID + 0.4);
      expect(events.find((e) => e.type === 'lock')!.x).toBeCloseTo(width * 0.3);
      expect(hits[0]!.kind).toBe('dive');
    });
  }

  it('quem sai do ponto travado escapa da investida', () => {
    const { prey, hits, run, seen } = fight(363, 80, () => 0);
    run(() => seen('lock'));
    prey.x = 200;
    prey.box = { ...prey.box, x0: 194, x1: 206 };
    run(() => seen('land'));
    expect(hits).toHaveLength(0);
  });

  it('pousada, fica ao alcance e barra a passagem; depois levanta voo', () => {
    const { phoenix, run, seen } = fight(363, 80, () => 0);
    run(() => seen('land'));
    expect(phoenix.solid).toBe(true);
    expect(phoenix.box.y1).toBe(0);
    expect(run(() => !phoenix.solid)).toBeCloseTo(PHOENIX.landed, 1);
  });

  it('na primeira morte, renasce com a vida cheia e sem poder ser ferida no meio', () => {
    const { phoenix, hits, reborn, seen } = fight();
    hits.length = 0;
    const time = reborn();
    expect(time).toBeCloseTo(REBIRTH.end, 1);
    expect(hits).toHaveLength(0);
    expect(phoenix.form).toBe('fire');
    expect(phoenix.health.current).toBe(PHOENIX.health);
    for (const type of ['crash', 'shatter', 'ember', 'blaze', 'reborn'] as const) expect(seen(type)).toBe(true);
  });

  it('o golpe que mata a primeira forma não conta como o último; o que mata a segunda, sim', () => {
    const { phoenix, reborn } = fight();
    const ends: boolean[] = [];
    while (phoenix.rebirth === null) ends.push(phoenix.hit(1, 0, 0).destroyed);
    expect(ends).not.toContain(true);
    reborn();
    while (phoenix.alive) ends.push(phoenix.hit(1, 0, 0).destroyed);
    expect(ends.filter(Boolean)).toHaveLength(1);
    expect(phoenix.alive).toBe(false);
  });

  it('em chamas começa cuspindo; as bolas sobem, avisam e caem nas marcas', () => {
    const { phoenix, prey, hits, events, run, reborn, seen } = fight();
    reborn();
    hits.length = 0;
    run(() => seen('spit'));
    expect(phoenix.balls[0]!.phase).toBe('up');
    run(() => seen('mark'));
    const first = events.find((e) => e.type === 'mark')!;
    expect(first.x).toBeCloseTo(prey.x);
    const time = run(() => hits.length > 0);
    expect(hits[0]!.kind).toBe('ball');
    expect(time).toBeGreaterThan(FIREBALL.warn - 0.1);
    run(() => events.filter((e) => e.type === 'mark').length === PHOENIX.balls);
  });

  it('a bola aparada volta e a derruba sem ferir', () => {
    const { phoenix, hits, run, reborn, seen } = fight();
    reborn();
    hits.length = 0;
    run(() => hits.some((h) => h.kind === 'ball'));
    phoenix.returnBall(hits.find((h) => h.kind === 'ball')!.ball!);
    expect(run(() => seen('returned'))).toBeLessThan(1.5);
    phoenix.punish(1);
    expect(phoenix.health.current).toBe(PHOENIX.health);
  });

  it('em cada volta a vida das duas formas cresce', () => {
    const phoenix = new Phoenix();
    phoenix.level = 2;
    phoenix.enter(80, 363);
    expect(phoenix.health.max).toBe(PHOENIX.health + 2);
    while (phoenix.entry !== null) phoenix.step(DT, [], 363);
    while (phoenix.rebirth === null) phoenix.hit(1, 0, 0);
    while (phoenix.entry !== null) phoenix.step(DT, [], 363);
    expect(phoenix.health.max).toBe(PHOENIX.health + 2);
  });
});

describe('cajado da fênix', () => {
  it('renasce uma vez por luta, só com ele na mão', () => {
    const fighter = new Fighter();
    expect(fighter.rise()).toBe(false);
    fighter.skill = 'rebirth';
    expect(fighter.reborn).toBe(false);
    expect([fighter.rise(), fighter.reborn]).toEqual([true, true]);
    expect(fighter.rise()).toBe(false);
    fighter.renew();
    expect(fighter.rise()).toBe(true);
  });

  it('logo depois de renascer nada o derruba, por pouco tempo', () => {
    const fighter = new Fighter();
    fighter.grace = 0.5;
    fighter.fall(1);
    expect(fighter.alive).toBe(true);
    fighter.grace = 0;
    fighter.fall(1);
    expect(fighter.alive).toBe(false);
  });
});
