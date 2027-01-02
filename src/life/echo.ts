import { snag } from '../relics';
import { Combat, type CombatEvent } from '../combat';
import { drawItem } from '../goods';
import type { Screen } from '../screen';
import type { Lance } from './being';
import type { Dweller, Stage } from './stage';

/** Um arremesso sem item. A mesma balística das outras lanças, mas sem coleta,
 * troca, salvamento nem sobras no chão. Conserva o desenho e o peso que tinha ao sair. */
export class Echo {
  readonly flight = new Combat();
  private age = 0;
  private fading = -1;
  private span = 0.82;
  private pin?: { who: Dweller; dx: number; dy: number };
  constructor(readonly lance: Lance, source: Combat) {
    this.flight.spear = { ...source.spear };
    this.flight.density = source.density;
  }
  stop(target?: Dweller, hit?: { x: number; y: number; angle: number }, hook = false, now = 0, hurt = 0) {
    const s = this.flight.spear;
    this.fading = 0;
    if (target && hit) {
      s.angle = hit.angle;
      s.x = hit.x - Math.cos(s.angle) * (14 + (s.extra ?? 0));
      s.y = hit.y - Math.sin(s.angle) * (14 + (s.extra ?? 0));
      if (hook && !target.dead) {
        this.pin = { who: target, dx: s.x - target.x, dy: s.y - target.y };
        this.span = snag(hurt);
        target.being.snaggedUntil = Math.max(target.being.snaggedUntil ?? 0,now + this.span);
      }
    }
  }
  step(dt: number, stage: Stage, targets: ReturnType<Stage['targets']>, strike: (e: Extract<CombatEvent, { type: 'hit' }>, hit: ReturnType<Stage['targets']>) => void) {
    this.age += dt;
    const s = this.flight.spear;
    if (this.fading < 0) {
      for (const e of this.flight.travel(dt, stage.land, targets.boxes)) {
        if (e.type === 'hit') strike(e, targets);
        if (e.type === 'stick' || e.type === 'drop') {
          stage.fx.sound(e.type, s.x, s.y, 0.45);
          this.stop();
        }
      }
      if (this.age > 8) this.stop();
      return true;
    }
    if (this.pin) {
      const { who, dx, dy } = this.pin;
      if (!who.dead && stage.lives.includes(who)) { s.x = who.x + dx; s.y = who.y + dy; }
      else this.pin = undefined;
    }
    this.fading += dt / this.span;
    return this.fading < 1;
  }
  draw(screen: Screen, time: number) {
    const s = this.flight.spear;
    const k = Math.max(0, (this.fading - 0.28) / 0.72);
    drawItem((x,y,c) => {
      const u = ((x - s.x) * Math.cos(s.angle) + (y - s.y) * Math.sin(s.angle) + 25) / 44;
      const wave = k - u * 0.72;
      if (wave > 0.23) return;
      if (wave > 0 && k > 0) {
        const lift = wave * 65;
        screen.plot(x + Math.sin(x * 9 + lift) * lift * 0.25, y - lift, wave < 0.08 ? '#fffce0' : '#ffbc52', 1 - wave * 4);
      } else screen.plot(x, y, c);
    }, { type: 'spear', ...this.lance }, s.x, s.y, s.angle, time);
  }
}
