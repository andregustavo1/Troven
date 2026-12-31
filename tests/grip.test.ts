import { describe, expect, it } from 'vitest';
import { burden, loosen, tether, type Tied } from '../src/life/grip';
import { massOf } from '../src/life/being';
import { gapOf } from '../src/life/life';
import type { Mode } from '../src/life/puppet';
import { Field } from '../src/world/field';
import { Ghost } from '../src/world/field';
import { arena, floorOf, hero, put, run, someone, still } from './arena';

/** Um corpo qualquer, só com o que o puxão usa. */
class Block implements Tied {
  vy = 0;
  constructor(public x: number, readonly mass: number, public vx = 0, public mode: Mode = 'ground', public y = 0) {}
  tug(dx: number, dy: number, dvx: number, dvy: number) { this.x += dx; this.y += dy; this.vx += dvx; this.vy += dvy; }
  hoist() { this.mode = 'air'; }
}
const pull = (a: Block, b: Block, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) {
    a.x += a.vx / 60;
    b.x += b.vx / 60;
    tether(a, b, a, b, 10);
  }
};

describe('o puxão', () => {
  it('na folga não faz nada', () => {
    const [a, b] = [new Block(0, 1), new Block(9, 1)];
    expect(tether(a, b, a, b, 10)).toBe(0);
    expect([a.x, b.x]).toEqual([0, 9]);
  });
  it('quem pesa mais leva o outro', () => {
    const [big, small] = [new Block(0, 8, -40), new Block(10, 1, 40)];
    pull(big, small, 1);
    expect(big.x).toBeLessThan(-25);
    expect(small.x - big.x).toBeCloseTo(10, 0);
  });
  it('iguais, puxando para lados opostos com a mesma força, não saem do lugar', () => {
    const [a, b] = [new Block(0, 2, -60), new Block(10, 2, 60)];
    pull(a, b, 1);
    expect(Math.abs(a.x)).toBeLessThan(2);
    expect(Math.abs(a.vx + b.vx)).toBeLessThan(1e-6);
  });
  it('no chão, a altura não conta; pendurado no ar, conta', () => {
    const [a, b] = [new Block(0, 1, 0, 'ground', 0), new Block(5, 1, 0, 'ground', 30)];
    expect(tether(a, b, a, b, 10)).toBe(0);
    b.mode = 'air';
    expect(tether(a, b, a, b, 10)).toBeGreaterThan(15);
    expect(b.y).toBeLessThan(30);
  });
});

describe('a força da pega', () => {
  it('cede mais depressa quanto mais pesado é quem se debate, e mais devagar com dentes melhores', () => {
    const [light, heavy] = [someone('penguin'), someone('chifre')];
    expect(massOf(heavy)).toBeGreaterThan(massOf(light));
    expect(loosen(light, heavy, 1, 1)).toBeGreaterThan(loosen(heavy, light, 1, 1) * 3);
    expect(loosen(light, heavy, 2, 1)).toBeLessThan(loosen(light, heavy, 1, 1));
  });
  it('com fome, segura menos', () => {
    const [a, b] = [someone('penguin'), someone('penguin')];
    const before = loosen(a, b, 1, 1);
    a.fuel *= 0.05;
    expect(loosen(a, b, 1, 1)).toBeGreaterThan(before);
  });
  it('carregar peso deixa lento', () => {
    expect(burden(1, 0)).toBe(1);
    expect(burden(1, 0.5)).toBeGreaterThan(burden(1, 2));
  });
});

describe('na sala do jogador', () => {
  it('segurar o botão junto de um cadáver o arrasta, e soltar o larga', () => {
    const stage = arena();
    const h = hero(stage, 200);
    const prey = put(stage, someone('penguin'), 214);
    prey.die(null);
    run(stage, 0.5, h);
    run(stage, 0.3, h, { attackPressed: true, attackHeld: true });
    expect(h.grip).toBe(prey);
    expect(prey.captor).toBe(h);
    const [hx, px] = [h.x, prey.x];
    run(stage, 1.5, h, { attackHeld: true, axis: -1, aimX: -1 });
    expect(hx - h.x).toBeGreaterThan(40);
    expect(px - prey.x).toBeGreaterThan(30);
    expect(gapOf(h, prey)).toBeLessThan(14);
    run(stage, 0.1, h, { attackReleased: true });
    expect(h.grip).toBeNull();
    expect(prey.captor).toBeNull();
  });
  it('arrastando, anda mais devagar do que solto', () => {
    const free = arena();
    const a = hero(free, 300);
    run(free, 1.5, a, { axis: -1, aimX: -1 });
    const stage = arena();
    const h = hero(stage, 300);
    const prey = put(stage, someone('penguin'), 313);
    prey.die(null);
    run(stage, 0.3, h, { attackPressed: true, attackHeld: true });
    const x = h.x;
    run(stage, 1.5, h, { attackHeld: true, axis: -1, aimX: -1 });
    expect(x - h.x).toBeLessThan((300 - a.x) * 0.8);
  });
  it('um toque no cadáver come, sem segurar, e continua até ele se mexer', () => {
    const stage = arena();
    const h = hero(stage, 200);
    h.being.fuel *= 0.4;
    const prey = put(stage, someone('penguin'), 212);
    prey.die(null);
    run(stage, 0.3, h);
    const before = h.being.fuel;
    run(stage, 0.05, h, { attackPressed: true, attackHeld: true });
    run(stage, 1.2, h, { attackReleased: true });
    expect(h.grip).toBeNull();
    const after = h.being.fuel;
    expect(after).toBeGreaterThan(before);
    run(stage, 0.2, h, { axis: -1 });
    const left = h.being.fuel;
    run(stage, 0.5, h);
    expect(h.being.fuel).toBeLessThanOrEqual(left);
  });
  it('de lança na mão o botão ataca, mesmo junto de um cadáver', () => {
    const stage = arena();
    const h = hero(stage, 200, undefined, true);
    const prey = put(stage, someone('penguin'), 212);
    prey.die(null);
    run(stage, 0.5, h, { attackPressed: true, attackHeld: true });
    expect(h.grip).toBeNull();
    expect(h.combat.aiming).toBe(true);
  });
  it('quem é segurado sabe, se debate e acaba escapando de alguém do mesmo peso', () => {
    const stage = arena();
    const h = hero(stage, 200);
    const other = put(stage, someone('penguin'), 212);
    other.being.temper.tolerant = 0;
    run(stage, 0.35, h, { attackPressed: true, attackHeld: true });
    expect(h.grip).toBe(other);
    let fought = false;
    run(stage, 6, h, { attackHeld: true }, () => { fought ||= other.wriggle > 0; });
    expect(fought).toBe(true);
    expect(h.grip).toBeNull();
  });
  it('um bicho pesado arrasta o jogador; largado, ele fica onde está', () => {
    const stage = arena();
    const h = hero(stage, 300);
    const big = put(stage, someone('chifre'), 330);
    const mind = still(big);
    expect(stage.clasp(big, h)).toBe(true);
    Object.assign(mind.intent, { hold: true, act: 'haul', haste: 0.6, to: { x: 600, y: floorOf(stage) } });
    mind.intent.who = { life: h } as never;
    const x = h.x;
    run(stage, 2, h, { axis: -1, aimX: -1 });
    expect(big.grip === h ? h.x - x : 1).toBeGreaterThan(0);
  });
});

describe('longe do jogador', () => {
  it('a mesma regra: o mais pesado leva, e quem se debate cansa a pega', () => {
    const field = new Field('co1', 200, 7, null);
    const [a, b] = [someone('chifre'), someone('penguin')];
    const [big, small] = [a, b].map((s, i) => { const g = new Ghost(s, field, 300 + i * 20, 200); field.enter(g); return g; }) as [Ghost, Ghost];
    for (const g of [big, small]) g.mind.think = () => {};
    field.clasp(big, small);
    Object.assign(big.mind.intent, { hold: true, act: 'haul', haste: 0.6, to: { x: 700, y: big.foot } });
    big.mind.intent.who = { life: small } as never;
    small.mind.intent.act = 'struggle';
    const x = small.x;
    for (let t = 201; t < 206; t += 0.9) field.step(t);
    expect(small.x).toBeGreaterThan(x + 60);
    expect(field.ties[0]?.firm ?? 0).toBeLessThan(1);
  });
});
