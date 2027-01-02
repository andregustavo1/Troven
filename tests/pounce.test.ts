import { describe, expect, it } from 'vitest';
import { Player, TUNING, type Controls } from '../src/player';
import { flat } from '../src/terrain';
import { Senses } from '../src/life/senses';
import type { Scene } from '../src/life/life';
import { arena, hero, put, run, someone, still } from './arena';

class Observer extends Senses {
  look(scene: Scene) { this.sense(scene, 0.2, false); this.weigh(scene, 0.2, false); }
}
const DT = 1 / 120;
/** Aperta, segura por `held` e solta com o direcional em `aim`; `go` é o direcional enquanto segura. */
function press(held: number, aim: Partial<Controls> = {}, go: Partial<Controls> = {}, p = new Player()) {
  const seen: string[] = [];
  const x = p.x;
  let [top, far, charge, ducked] = [0, 0, 0, false];
  const n = Math.round(held / DT);
  for (let i = 0; i < n + 130; i++) {
    const c = i < n ? { axis: 0, ...go, jumpPressed: i === 0, jumpHeld: true } : { axis: 0, ...(i < n + 4 ? aim : {}), jumpPressed: false };
    seen.push(...p.step(DT, c, flat(-2000, 2000)));
    [top, far, charge] = [Math.min(top, p.y), Math.max(far, Math.abs(p.x - x)), Math.max(charge, p.charge)];
    ducked ||= p.ducking;
  }
  return { seen, top: -top, far, charge, ducked, p };
}

describe('bote', () => {
  it('parado, segurar o pulo arma, e soltar dispara para o lado apontado ou para a frente', () => {
    for (const side of [1, -1, 0] as const) {
      const { seen, far, top, p, charge, ducked } = press(0.13 + TUNING.pounceCharge + 0.05, { axis: side, aimX: side });
      expect(seen.filter((e) => e === 'pounce' || e === 'jump')).toEqual(['pounce']);
      expect([charge, p.facing, ducked]).toEqual([1, side || 1, false]);
      expect(far).toBeGreaterThan(55);
      expect(top).toBeLessThan(16);
    }
  });
  it('um toque, ou soltar antes da hora, é o pulo de sempre, da mesma altura', () => {
    for (const held of [0, DT, 0.08, 0.3]) {
      const { seen, top } = press(held);
      if (!held) continue;
      expect(seen).toContain('jump');
      expect(seen).not.toContain('pounce');
      expect(Math.round(top)).toBe(TUNING.jumpHeight);
    }
  });
  it('correndo, o pulo sai ao soltar; para baixo, abaixa; soltar para baixo desiste; para cima, pula', () => {
    const p = new Player();
    for (let i = 0; i < 60; i++) p.step(DT, { axis: 1, jumpPressed: false }, flat(-2000, 2000));
    expect(p.step(DT, { axis: 1, jumpPressed: true, jumpHeld: true }, flat(-2000, 2000))).not.toContain('jump');
    expect(p.step(DT, { axis: 1, jumpPressed: false }, flat(-2000, 2000))).toContain('jump');
    expect(press(0.9, {aimX:1}, {axis:1,aimX:1}).seen).toContain('pounce');
    expect(press(0.7, {}, { aimY: 1 }).ducked).toBe(true);
    expect(press(0.7, { aimY: 1 }).seen.filter((e) => e !== 'coil')).toEqual([]);
    expect(press(0.7, { aimY: -1 }).seen).toContain('jump');
  });
  it('um golpe desfaz o bote armado', () => {
    const p = new Player();
    for (let i = 0; i < 70; i++) p.step(DT, { axis: 0, jumpPressed: i === 0, jumpHeld: true }, flat(-2000, 2000));
    expect(p.charge).toBe(1);
    p.knock(50, -60, 0.1);
    for (let i = 0; i < 90; i++) expect(p.step(DT, { axis: 0, jumpPressed: false }, flat(-2000, 2000))).not.toContain('pounce');
  });

  it('armado de frente é ameaça para quem olha; de costas, é quem vai embora; abaixado, paz', () => {
    const look = (pad: object, facing: 1 | -1) => {
      const stage = arena();
      const h = hero(stage, 200, undefined, true);
      const wolf = put(stage, someone('lobo'), 290);
      wolf.body.facing = -1;
      still(wolf);
      const eyes = new Observer(wolf);
      run(stage, 0.2, h);
      h.player.facing = facing;
      run(stage, 0.6, h, { jumpPressed: true, jumpHeld: true, ...pad });
      for (let i = 0; i < 6; i++) { stage.time += 0.2; eyes.look(stage); }
      return { h, t: eyes.know(h) };
    };
    const front = look({}, 1), back = look({}, -1), low = look({ aimY: 1 }, 1);
    expect([front.h.poised, front.h.low, front.h.striking]).toEqual([true, false, 'warn']);
    expect([low.h.poised, low.h.low]).toEqual([false, true]);
    expect(front.t!.pressure).toBeGreaterThan(0.7);
    expect(back.t!.pressure).toBeLessThan(front.t!.pressure / 2);
    expect(low.t!.pressure).toBeLessThan(front.t!.pressure / 2);
  });

  it('os outros pinguins também dão o bote: para atacar e para fugir', () => {
    let [attacks, escapes] = [0, 0];
    for (let n = 0; n < 12 && !(attacks && escapes); n++) {
      const stage = arena({ cols: 160 });
      for (let i = 0; i < n * 3; i++) stage.random();
      const me = put(stage, someone('penguin', { spear: true } as never), 500);
      me.being.spear ??= { shaft: 'espeto', tip: 'espeto' };
      const foe = put(stage, someone('lobo'), 590);
      still(foe);
      const { intent } = still(me);
      const t = { life: foe, gap: 80, approach: 0 };
      if (n % 2) Object.assign(intent, { act: 'flee', who: t, to: { x: 200, y: me.foot }, haste: 1, strike: false });
      else Object.assign(intent, { act: 'fight', who: t, to: null, strike: true });
      run(stage, 3, undefined, {}, () => {
        if (me.swing?.attack.kind === 'leap' && me.swing.phase === 'act') { attacks++; return 'chega'; }
        if (n % 2 && me.body.vx < -250) { escapes++; return 'chega'; }
        return undefined;
      });
    }
    expect([attacks > 0, escapes > 0]).toEqual([true, true]);
  });
});
