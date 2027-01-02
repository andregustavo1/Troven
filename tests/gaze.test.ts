import { describe, expect, it } from 'vitest';
import { Gaze, type Sight, type Watcher } from '../src/gaze';

const DT = 1 / 120;
const me: Watcher = { head: { x: 100, y: -22 }, facing: 1, calm: false, busy: false, aim: null, blind: false };
const foe: Sight = { what: 'inimigo', x: 160, y: -20, pull: 2 };
const bolt = (x: number, y = -22): Sight => ({ what: 'projétil', x, y, pull: 9 });
const watch = (g: Gaze, seconds: number, sights: Sight[], who: Partial<Watcher> = {}) => {
  for (let t = 0; t < seconds; t += DT) g.update(DT, { ...me, ...who }, sights);
};

describe('olhar', () => {
  it('segue um projétil que passa por cima, sem ficar virando de um lado para o outro', () => {
    const g = new Gaze(() => 0.5);
    let [turns, side, highest] = [0, 1, 0];
    for (let x = 200; x > 0; x -= 3) {
      g.update(DT, me, [foe, bolt(x, -70)]);
      highest = Math.min(highest, g.nod);
      if (Math.sign(g.turn) !== side) [turns, side] = [turns + 1, Math.sign(g.turn)];
    }
    expect([turns, side]).toEqual([1, -1]);
    expect(highest).toBeLessThan(-0.3);
  });

  it('os olhos vão antes da cabeça', () => {
    const g = new Gaze(() => 0.5);
    watch(g, 0.5, [foe]);
    let [eyes, head] = [0, 0];
    for (let t = DT; t < 0.6; t += DT) {
      g.update(DT, me, [bolt(20)]);
      if (!eyes && g.eyes.x < -0.5) eyes = t;
      if (!head && g.turn < -0.5) head = t;
    }
    expect(eyes).toBeGreaterThan(0.03);
    expect(head).toBeGreaterThan(eyes + 0.03);
  });

  it('correndo, só vira para trás por algo urgente', () => {
    const behind = { ...foe, x: 40 };
    const g = new Gaze(() => 0.5);
    watch(g, 1, [behind], { busy: true });
    expect(g.turn).toBeGreaterThan(0.95);
    watch(g, 1, [{ ...behind, pull: 5 }], { busy: true });
    expect(g.turn).toBeLessThan(-0.95);
    watch(g, 1, [behind], { blind: true });
    expect(g.turn).toBeGreaterThan(0.95);
  });

  it('não fica indeciso entre duas coisas parecidas, e mirando olha para onde aponta', () => {
    const g = new Gaze(() => 0.5);
    const twin = { ...foe, what: 'outro', x: 40 };
    watch(g, 0.5, [foe]);
    let shifts = 0;
    for (let i = 0; i < 90; i++) {
      g.update(DT, me, [{ ...foe, pull: 2 + Math.sin(i / 9) * 0.2 }, twin]);
      if (g.shifted) shifts++;
    }
    expect(shifts).toBe(0);
    watch(g, 0.6, [foe], { aim: -2.4 });
    expect(g.turn).toBeLessThan(-0.95);
    expect(g.nod).toBeLessThan(-0.3);
  });

  it('só repara no que está perto, num círculo em volta dele', () => {
    const turned = (x: number, pull: number) => {
      const g = new Gaze(() => 0.5);
      watch(g, 0.6, [{ what: 'algo', x: me.head.x - x, y: -20, pull }]);
      return g.turn < 0;
    };
    expect([turned(60, 2), turned(130, 2), turned(130, 9), turned(200, 9)]).toEqual([true, false, true, false]);
  });

  it('cansa de olhar para a mesma coisa e descansa olhando para a frente; o perigo o acorda', () => {
    const behind = { ...foe, x: 50 };
    const g = new Gaze();
    let looking = 0;
    for (let i = 0; i < 7200; i++) {
      g.update(DT, me, [behind]);
      if (g.turn < 0) looking++;
    }
    expect(looking / 7200).toBeGreaterThan(0.1);
    expect(looking / 7200).toBeLessThan(0.45);
    while (g.turn < 0.99) g.update(DT, me, [behind]);
    watch(g, 0.4, [{ ...behind, pull: 5 }]);
    expect(g.turn).toBeLessThan(0);
  });

  it('quieto, dá uma olhada em volta de vez em quando e volta; com perigo, não', () => {
    const wander = (pull: number) => {
      const g = new Gaze();
      let away = 0;
      for (let i = 0; i < 3600; i++) {
        g.update(DT, { ...me, calm: true }, [{ ...foe, pull }]);
        if (Math.abs(g.nod) > 0.15) away++;
      }
      return away / 3600;
    };
    expect(wander(2)).toBeGreaterThan(0.01);
    expect(wander(2)).toBeLessThan(0.25);
    expect(wander(5)).toBe(0);
  });
});
