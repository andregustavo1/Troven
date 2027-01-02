import { accepts, edgeOf, legendary, multiplier, relics } from './relics';
import { drawPiece } from './goods';
import { COMBAT } from './combat';
import { damageOf } from './damage';
import type { Lance } from './life/being';
import type { Bench, Hero } from './life/hero';

import type { Stage } from './life/stage';
import { coldForge, material, type ForgeState } from './items';
import { BURN, flame, motes, type Ramp } from './paint/flame';
import { FORGE, MARKS, pins } from './paint/forge';
import { GLOW, as, pack } from './paint/surface';
import type { Plot } from './penguin';
import { TUNING } from './player';
import type { Screen } from './screen';
import { hue } from './relics';
import { drawLance } from './spear';

const { abs, floor, max, min, round, sin, PI } = Math;
/** Batidas na bigorna para as duas peças virarem uma lança. */
const BLOWS = 3;
function fireOf(key: string) {
  const part = relics.get(key);
  return part ? { ramp: hue(part.of) } : BURN[key] ?? BURN.madeira!;
}
export const DIG: Record<string, string[]> = {
  0: ['.##.', '#..#', '#..#', '#..#', '#..#', '#..#', '.##.'], 1: ['.#..', '##..', '.#..', '.#..', '.#..', '.#..', '###.'], 2: ['.##.', '#..#', '...#', '..#.', '.#..', '#...', '####'],
  3: ['###.', '...#', '...#', '.##.', '...#', '...#', '###.'], 4: ['#..#', '#..#', '#..#', '####', '...#', '...#', '...#'], 5: ['####', '#...', '###.', '...#', '...#', '#..#', '.##.'],
  6: ['.##.', '#...', '#...', '###.', '#..#', '#..#', '.##.'], 7: ['####', '...#', '..#.', '..#.', '.#..', '.#..', '.#..'], 8: ['.##.', '#..#', '#..#', '.##.', '#..#', '#..#', '.##.'],
  9: ['.##.', '#..#', '#..#', '.###', '...#', '...#', '.##.'], ',': ['..', '..', '..', '..', '..', '.#', '#.'],
};
/** Peso, dano e a espera entre espetos: uma balança, um golpe e um relógio. */
const SIGNS = [
  ['..###..', '..#.#..', '.#####.', '.#####.', '#######', '#######', '#######'],
  ['#..#..#', '.#.#.#.', '..###..', '###.###', '..###..', '.#.#.#.', '#..#..#'],
  ['..###..', '.#...#.', '#..#..#', '#..##.#', '#.....#', '.#...#.', '..###..'],
];

/** Os dois pedestais aceitam peças da mesma classe. O âmbar solta somente as lendárias. */
export class Forge implements Bench {
  private readonly cx: number;
  private readonly floor: number;
  /** Clarão de quando algo acontece, e a espera até a próxima batida. */
  private flash = 0;
  private wait = 0;
  private examined: string | null = null;
  private tilt = -3;

  constructor(readonly state: ForgeState, private stage: Stage, place: { x: number; y: number }) {
    [this.cx, this.floor] = [round(place.x), place.y];
  }

  get x() { return this.cx; }

  /** O que a mão dele faria aqui; nulo é nada. */
  private act(hero: Hero): (() => void) | null {
    const { state, cx } = this;
    const { being, combat, player } = hero;
    if (abs(player.y - this.floor) > 30) return null;
    const dx = player.x - cx;
    const { carry } = being;
    for (const part of ['shaft', 'tip'] as const) {
      if (abs(dx - (part === 'shaft' ? -FORGE.stand : FORGE.stand)) > 15 || state.done) continue;
      if (carry?.type === 'raw' && !state[part] && accepts(part, carry.of, part === 'shaft' ? state.tip : state.shaft)) return () => { state[part] = carry.of; state.blows = 0; being.carry = null; this.spark(part === 'shaft' ? -FORGE.stand : FORGE.stand, carry.of); };
      if (!carry && state[part]) return () => { being.carry = { type: 'raw', of: state[part]! }; if (combat.owned) combat.stowed = true; state[part] = null; state.blows = 0; this.sound('stash'); };
    }
    if (abs(dx) > 22) return null;
    if (state.done) {
      const { shaft, tip } = state;
      if (!shaft || !tip) return null;
      if (carry?.type === (legendary(shaft) ? 'amber' : 'resin')) return () => {
        being.carry = null;
        state.done = false;
        state.blows = 0;
        this.blaze('crumble');
      };
      if (carry) return null;
      return () => {
        const old = hero.equip({ shaft, tip }, cx, this.floor - 70, -PI / 2);
        Object.assign(state, coldForge());
        // A que ele trazia nas costas fica no fogo.
        if (old) this.take(old);
        this.sound('pickup');
        this.flash = 0.6;
      };
    }
    if (carry) return null;
    if (state.shaft && state.tip && accepts('shaft', state.shaft, state.tip) &&
      accepts('tip', state.tip, state.shaft)) return () => this.beat(hero);
    if (!state.shaft && !state.tip && combat.owned) return () => { const own = hero.surrender(); if (own) { this.take(own); this.blaze('stick'); } };
    return null;
  }
  offers(hero: Hero) { return this.act(hero) !== null; }
  use(hero: Hero) {
    if (this.wait > 0) return;
    const go = this.act(hero);
    if (!go) return;
    hero.reach();
    go();
  }

  private take({ shaft, tip }: Lance) { Object.assign(this.state, { shaft, tip, soul: null, done: true, blows: BLOWS }); }
  private beat(hero: Hero) {
    const { state, stage, cx } = this;
    const { dust, fx } = stage;
    this.wait = 0.32;
    this.flash = 0.8;
    state.blows++;
    const [a, b] = [fireOf(state.shaft!), fireOf(state.tip!)];
    dust.spark(cx, this.floor - 17, 9, 130, -PI / 2, 1.2, a.ramp[2]);
    dust.spark(cx, this.floor - 17, 9, 130, -PI / 2, 1.2, b.ramp[2]);
    dust.star(cx, this.floor - 17, 8, '#fff0a8');
    this.sound('block', 0.85 + state.blows * 0.12);
    fx.shake(1, hero.x, hero.y);
    if (state.blows < BLOWS) return;
    state.done = true;
    hero.stats.forged++;
    this.blaze('perfect');
  }
  private blaze(sound: string) {
    const { stage, cx } = this;
    this.flash = 1.4;
    this.sound(sound);
    stage.dust.ring(cx, this.floor - 58, 0, '#fff0a8', 40, 0.5);
    stage.dust.ring(cx, this.floor - 58, 0.12, '#ffc23c', 52, 0.6);
    stage.dust.spark(cx, this.floor - 50, 22, 150, -PI / 2, 1.5, '#ffc23c');
    stage.fx.shake(1.6, cx, this.floor);
  }
  private spark(dx: number, of: string) {
    this.flash = 0.7;
    this.stage.dust.spark(this.cx + dx, this.floor - FORGE.top - 4, 12, 80, -PI / 2, 1.1, fireOf(of).ramp[2]);
    this.sound('stick', 1.2);
  }
  private sound(name: string, rate = 1) { this.stage.fx.sound(name, this.cx, this.floor - 20, 0.9, rate); }

  step(dt: number, hero: Hero) {
    this.wait = max(0, this.wait - dt);
    this.flash = max(0, this.flash - dt * 1.6);
    const { being } = hero;
    const at = abs(hero.x - (this.cx - FORGE.center + FORGE.scale)) < 24 && abs(hero.player.y - this.floor) < 24;
    // Só o cabo decide o peso; é ele que a balança lê.
    this.examined = !at ? null : being.carry?.type === 'raw' ? being.carry.of : being.spear?.shaft ?? null;
    this.tilt += ((this.examined ? 5 : -3) - this.tilt) * min(1, dt * 7);
  }

  draw(screen: Screen, time: number, hero: Hero) {
    const { state, cx, floor: G, flash } = this;
    const { plot } = screen;
    if (!screen.sees(cx + 30, G - 60, 260)) return;
    const hot: Plot = (x, y, color, alpha = 1) => (alpha < 1 ? screen.mist(x, y, pack(color), alpha) : screen.put(round(x), round(y), as(pack(color), GLOW)));
    const { shaft, tip, done } = state;
    const lit = (key: string | null) => (key ? fireOf(key) : null);
    const [a, b] = [lit(shaft), lit(tip)];
    // Os cravos da borda e os sulcos do degrau levam a cor de cada peça até o fogo.
    for (const pin of pins(cx, G - 58)) { const c = (pin.left ? a : b)?.ramp[2]; if (c) for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) hot(pin.x + u, pin.y + v, c); }
    for (const [fire, side] of [[a, -1], [b, 1]] as const) if (fire) for (let i = 0; i < 19; i++) hot(cx + side * (30 - i), G - 8, (i - floor(time * 14)) % 6 ? fire.ramp[2] : '#ffffff');
    // As peças nos pedestais, cada uma com o seu fogo.
    for (const [key, fire, part, side] of [[shaft, a, 'shaft', -1], [tip, b, 'tip', 1]] as const) {
      if (!key || !fire) continue;
      const x = cx + side * FORGE.stand;
      const top = G - FORGE.top;
      MARKS[part].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') hot(x - 3 + i, top + 6 + j, fire.ramp[2]); }));
      if (done) continue;
      flame(hot, x, top - 1, 15, 4.6, time, fire.ramp, { seed: side, wild: 0.8 });
      const cut = material(key).head.from - 17;
      drawPiece(plot, part, key, x, top - 2 - (part === 'tip' ? (17 - cut) / 2 : (cut + 24) / 2) - sin(time * 2 + side) * 0.8, -PI / 2, time);
      motes(hot, x, top - 1, 24, 5, time, key, 4, side);
      screen.glows.push({ x, y: top - 10, r: 44, power: 0.5, color: tone(fire.ramp[1]) });
    }
    const y = G - 41;
    const blaze = 1 + flash * 0.5;
    if (done) {
      const over = G - 72 + round(sin(time * 1.8) * 1.5);
      const lance = () => drawLance(plot, cx, over, -PI / 2, material(shaft!), material(tip!), time);
      this.pyre(hot, y, time, blaze, a!.ramp, b!.ramp);
      lance();
    } else if (a && b) this.pyre(hot, y, time, blaze, a.ramp, b.ramp);
    else {
      // Apagado: brasas mortas e um fio de fumaça. Só as duas peças juntas o acordam.
      for (let i = 0; i < 7; i++) for (let v = 0; v < 3 + ((i * 3) % 4); v++) for (let u = 0; u < 4; u++) plot(cx - 15 + round(i * 4.4) + u, y - 2 - v, i % 2 ? '#4a3a42' : '#5f4c52');
      for (let i = 0; i < 9; i++) { const u = (time / 3.4 + i / 9) % 1; plot(cx + sin(u * 7 + i) * (1 + u * 4), y - 5 - u * 30, u < 0.6 ? '#6f5660' : '#54404a'); }
    }
    const heart = done || (a && b) ? a!.ramp : null;
    if (heart) {
      const beat = 0.05 * sin(time * 9);
      screen.glows.push({ x: cx, y: G - 60, r: 150 * blaze, power: 0.75 + beat + flash * 0.2, color: tone(heart[1]) }, { x: cx, y: G - 45, r: 60, power: 0.35, color: tone(heart[2]) });
    } else if (flash) screen.glows.push({ x: cx, y: G - 50, r: 90, power: flash * 0.6, color: [1.2, 1, 0.7] });
    this.scale(plot, hot, screen, hero);
  }

  /** O fogo das duas peças: por fora a cor do cabo, por dentro a da ponta. O material leve queima alto e nervoso; o denso, baixo e lento. */
  private pyre(hot: Plot, y: number, time: number, k: number, shaft: Ramp, tip: Ramp) {
    const { state, cx } = this;
    const q = min(1, max(0, (material(state.shaft!).density - 0.7) / 0.8));
    const [h, w] = [(34 - q * 13) * 1.3 * k, (8 + q * 5) * 1.2 * k];
    flame(hot, cx, y, h, w, time, [shaft[0], shaft[1], tip[1], tip[2]], { wild: 1.25 - q * 0.7 });
    for (const [i, of] of [state.shaft!, state.tip!].entries()) motes(hot, cx, y, h, w, time, of, 6, i);
  }

  /** A balança e a laje: o único lugar do jogo em que há números. */
  private scale(plot: Plot, hot: Plot, screen: Screen, hero: Hero) {
    const { cx, floor: G, tilt } = this;
    const ex = cx - FORGE.center + FORGE.scale;
    const y = G - 46;
    const [hi, md, lo] = ['#ffe08c', '#c98a3c', '#7a4c2c'];
    const line = (x0: number, y0: number, x1: number, y1: number, color: string) => { const n = max(abs(x1 - x0), abs(y1 - y0), 1); for (let i = 0; i <= n; i++) plot(round(x0 + ((x1 - x0) * i) / n), round(y0 + ((y1 - y0) * i) / n), color); };
    const [left, right] = [y + round(tilt), y - round(tilt)];
    for (const [d, color] of [[1, md], [0, md], [-1, hi]] as const) { line(ex - 26, left + d, ex, y + d, color); line(ex, y + d, ex + 27, right + d, color); }
    for (const [x, at, long] of [[ex - 26, left, 24], [ex + 27, right, 20]] as const) {
      const pan = at + long;
      line(x, at, x - 8, pan, lo);
      line(x, at, x + 8, pan, lo);
      for (let i = -10; i <= 10; i++) { plot(x + i, pan, hi); plot(x + i, pan + 1, md); if (abs(i) < 8) plot(x + i, pan + 2, lo); }
      if (x > ex) for (const [from, tall] of [[-7, 6], [0, 7]] as const) for (let v = 0; v < tall; v++) for (let u = 0; u < 6; u++) plot(x + from + u, pan - 1 - v, v === tall - 1 ? '#a7a0ba' : '#5b566c');
    }
    const { examined } = this;
    if (!examined) return;
    const d = material(examined).density;
    const top = G - FORGE.floor + 39;
    // O peso, a força de um espeto correndo e quanto se espera até o próximo.
    for (const [i, v] of [d, damageOf(TUNING.runSpeed, false) * d * multiplier(examined, d), COMBAT.stabCooldown * d].entries()) {
      SIGNS[i]!.forEach((row, j) => [...row].forEach((c, k) => { if (c === '#') hot(ex - 15 + k, top + i * 11 + j, '#ff9a30'); }));
      let x = ex - 4;
      for (const ch of v.toFixed(2).replace('.', ',')) { DIG[ch]!.forEach((row, j) => [...row].forEach((c, k) => { if (c === '#') hot(x + k, top + i * 11 + j, '#fff0a8'); })); x += DIG[ch]![0]!.length + 1; }
    }
    screen.glows.push({ x: ex, y: G - 78, r: 50, power: 0.55, color: [1.2, 1, 0.75] });
    // A gravação da ponta não precisa de palavras.
    const tip = hero.being.carry?.type === 'raw' ? examined : hero.being.spear?.tip;
    if (tip && relics.get(tip)?.side !== 'shaft') {
      const mark = {
        cut: ['......#','.....##','....##.','...##..','..##...','.#.....','#......'],
        hook: ['...#...','...##..','...#.#.','...#...','#..#...','#..#...','.##....'],
        crush: ['.#####.','#######','.#####.','...#...','...#...','...#...','...#...'],
      }[edgeOf(tip)];
      mark.forEach((row,j) => [...row].forEach((c,i) => { if (c === '#') hot(ex - 3 + i, top - 10 + j, '#ffe598'); }));
    }
  }
}
/** A luz que uma cor de fogo joga na sala. */
function tone(color: string): [number, number, number] {
  const v = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const top = max(...v, 1);
  return v.map((c) => 0.5 + (0.67 * c) / top) as [number, number, number];
}
