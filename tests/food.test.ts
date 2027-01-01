import { describe, expect, it } from 'vitest';
import { feel, fullLife } from '../src/life/being';
import { carcass, eat, fed, full, reserveOf, savor, spoil, tear } from '../src/life/hunger';
import { isFood, type Food } from '../src/items';
import { ROOMS } from '../src/world/atlas';
import { build } from '../src/world/build';
import { Field, Ghost } from '../src/world/field';
import { AIR, T } from '../src/terrain';
import { arena, hero, put, run, someone } from './arena';

const TAP = { attackPressed: true, attackHeld: true }, UP = { attackReleased: true };
const fruit = (): Food => ({ type: 'fruit', of: 'figo' });

describe('a barriga cheia', () => {
  it('para de comer o cadáver, que continua lá', () => {
    const [b, prey] = [someone('raio'), someone('furia')];
    carcass(prey);
    b.fuel = reserveOf(b) * 0.9;
    for (let i = 0; i < 2000; i++) eat(b, prey, 0.05);
    expect(full(b)).toBe(true);
    const left = prey.flesh;
    expect(left).toBeGreaterThan(0);
    expect(eat(b, prey, 1)).toBe(0);
    expect(prey.flesh).toBe(left);
  });
  it('o que não coube continua na mão', () => {
    const b = someone('penguin');
    const item: Food = { type: 'meat', from: 'raio', food: 50 };
    expect(savor(b, item)).toBe(false);
    expect(fed(b)).toBeCloseTo(1, 5);
    expect(item.food).toBeLessThan(50);
  });
});

describe('os pedaços', () => {
  const pieces = (kind: 'furia' | 'elo') => { const [b, prey] = [someone('penguin'), someone(kind)]; carcass(prey); let n = 0; while (tear(b, prey)) n++; return n; };
  it('bicho grande dá muitos, pequeno dá poucos', () => {
    expect(pieces('elo')).toBeGreaterThan(0);
    expect(pieces('elo')).toBeLessThan(4);
    expect(pieces('furia')).toBeGreaterThan(pieces('elo') * 3);
  });
  it('apodrecem na mão e se desfazem', () => {
    const b = someone('penguin');
    b.carry = { type: 'meat', from: 'raio', food: 50 };
    spoil(b, 60);
    expect(b.carry).not.toBeNull();
    spoil(b, 780);
    expect(b.carry).toBeNull();
  });
});

describe('os botões', () => {
  it('um toque arranca, outro come', () => {
    const stage = arena();
    const h = hero(stage, 200);
    h.being.fuel *= 0.3;
    const prey = put(stage, someone('raio'), 214);
    prey.die(null);
    stage.things = [];
    run(stage, 0.5, h);
    run(stage, 0.05, h, TAP);
    run(stage, 0.1, h, UP);
    expect(h.being.carry?.type).toBe('meat');
    const before = h.being.fuel;
    run(stage, 0.5, h);
    expect(h.being.fuel).toBeLessThanOrEqual(before);
    run(stage, 0.05, h, TAP);
    run(stage, 1.2, h, UP);
    expect(h.being.fuel).toBeGreaterThan(before);
    expect(h.being.carry).toBeNull();
  });
  it('a fruta também só se come no segundo toque, e o secundário a guarda na bolsa, ou larga se segurado', () => {
    const stage = arena();
    const h = hero(stage, 200);
    h.being.fuel *= 0.3;
    h.being.carry = fruit();
    run(stage, 0.05, h, { parryPressed: true, parryHeld: true });
    run(stage, 0.5, h);
    expect(h.being.carry).toBeNull();
    expect(h.being.bag.some((i) => i?.type === 'fruit')).toBe(true);
    expect(stage.things.some((t) => t.item.type === 'fruit')).toBe(false);
    h.being.carry = fruit();
    run(stage, 0.05, h, { parryPressed: true, parryHeld: true });
    run(stage, 0.9, h, { parryHeld: true });
    run(stage, 0.3, h);
    expect(h.being.carry).toBeNull();
    expect(stage.things.some((t) => t.item.type === 'fruit')).toBe(true);
    run(stage, 0.05, h, TAP);
    run(stage, 1.2, h, UP);
    expect(h.being.carry).toMatchObject({ type: 'fruit' });
  });
  it('de barriga cheia não come', () => {
    const stage = arena();
    const h = hero(stage, 200);
    h.being.fuel = reserveOf(h.being);
    h.being.carry = fruit();
    run(stage, 0.05, h, TAP);
    run(stage, 1.2, h, UP);
    expect(h.being.carry).toMatchObject({ type: 'fruit' });
  });
  it('segurando diante de um ferido, a comida vai para ele, que come e melhora', () => {
    const stage = arena();
    const h = hero(stage, 200);
    h.being.carry = fruit();
    const king = put(stage, someone('penguin'), 216);
    king.being.life = fullLife(king.being) * 0.4;
    king.being.fuel = reserveOf(king.being) * 0.5;
    feel(king.being, h.being.id, { like: 0.5 }, stage.time);
    run(stage, 0.4, h, TAP);
    expect(h.being.carry).toBeNull();
    const before = king.being.life;
    run(stage, 6, h);
    expect(king.being.life).toBeGreaterThan(before + 0.01);
  });
});

describe('levar comida a quem precisa', () => {
  const scene = (like: number, n = 0) => {
    const [a, b, prey] = [someone('penguin', n ? { seed: 100 + n * 7 } : {}), someone('penguin', n ? { seed: 200 + n * 7 } : {}), someone('raio')];
    a.fuel = reserveOf(a) * 0.95;
    // Os desatentos nem reparam em quem está mal: aqui, um atento.
    a.temper.loyal = 0.9;
    a.temper.curious = 0.8;
    a.pack = b.pack = like > 0 ? 77 : 0;
    b.life = fullLife(b) * 0.25;
    b.fuel = reserveOf(b) * 0.3;
    b.limbs.leg = 1;
    feel(a, b.id, { like }, 390);
    feel(b, a.id, { like }, 390);
    return { a, b, prey };
  };
  it('perto do jogador: arranca um pedaço e entrega ao ferido', () => {
    // Nem todo par chega lá: uns só cuidam dele. Entre vários, a maioria leva comida.
    let gave = 0;
    for (let n = 0; n < 6; n++) {
      const stage = arena();
      stage.time = 390;
      const { a, b, prey } = scene(0.8, n);
      put(stage, prey, 120).die(null);
      const helper = put(stage, a, 390);
      helper.body.facing = 1;
      const sick = put(stage, b, 420);
      sick.mind.think = () => {};
      let got = false;
      const own = sick.receive.bind(sick);
      sick.receive = (item, by) => { const ok = own(item, by); if (ok && isFood(item) && by.badge.id === a.id) got = true; return ok; };
      for (let i = 0; i < 90 && !got; i++) run(stage, 1, undefined, {}, () => { b.fuel = reserveOf(b) * 0.3; });
      if (got) gave++;
    }
    expect(gave).toBeGreaterThanOrEqual(3);
  }, 20000);
  it('longe, o mesmo', () => {
    const { a, b, prey } = scene(0.8);
    const field = new Field('vi1', 390, 5, null);
    for (const q of [a, b, prey]) q.room = 'vi1';
    field.things = [];
    field.fruits = [];
    const spots = field.haunts.filter((q) => q.kind === 'floor');
    const pairs = spots.flatMap((u) => spots.map((v) => [u, v, Math.hypot(u.x - v.x, (u.y - v.y) * 4)] as const)).filter((w) => w[2] > 110).sort((u, v) => u[2] - v[2]);
    const [p, q] = pairs[0]!;
    for (const [who, s] of [[prey, p], [a, q], [b, q]] as const) { who.x = s.x; who.y = s.y; field.lives.push(new Ghost(who, field, s.x, s.y)); }
    field.lives.find((l) => l.being === prey)!.die(null);
    const sick = field.lives.find((l) => l.being === b)!;
    sick.mind.think = () => {};
    let gave = false;
    const own = sick.receive.bind(sick);
    sick.receive = (item, by) => { const ok = own(item, by); if (ok && isFood(item)) gave = true; return ok; };
    for (let i = 0; i < 1200 && !gave; i++) { b.fuel = reserveOf(b) * 0.3; b.life = fullLife(b) * 0.25; field.step(390 + i * 0.25); }
    expect(gave).toBe(true);
  }, 20000);
});

describe('plantas', () => {
  it('nada em que se sobe flutua: ou pende da rocha, ou nasce do chão', () => {
    for (const { id } of ROOMS.slice(0, 30)) {
      const { land } = build(id);
      for (const v of land.vines) {
        const at = (y: number) => land.at(Math.floor(v.x / T), Math.floor(y / T));
        if (v.root === undefined) expect([v.y0 - 3, v.y0 - 11, v.y0 + 1].some((y) => at(y) !== AIR), `${id} ${v.x}`).toBe(true);
        else expect(v.root >= land.height || at(v.root + 1) !== AIR || land.fluid(v.x, v.root + 2) === 2, `${id} ${v.x}`).toBe(true);
      }
    }
  }, 30000);
});
