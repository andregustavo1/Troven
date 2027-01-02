import type { Screen } from '../screen';
import { drawSoul, SOULS } from '../souls';
import type { Origin } from '../relics';
import type { PlayerEvent } from '../player';
import type { Hero, Pad } from './hero';
import type { Blow, Life, Outcome } from './life';
import { SPECIES, type ShotKind, type Kind } from './species';

const { abs, min, max, sin, cos, PI, hypot, round } = Math;

/** Só o corpo de quem joga tem estes reflexos. O que atravessa a morte fica no indivíduo. */
export class Gifts {
  constructor(private h: Hero) {}
  has(k: Origin) { return this.h.being.souls?.includes(k) ?? false; }
  private taking: { of: Kind; at: number } | null = null;
  private quiet = 0;
  private foresaw = false;
  private avoided = new WeakSet<object>();
  private previous = -Infinity;
  // Só a silhueta sai do eixo. A posição física e os controles seguem intactos.
  get sidestep() {
    if (!this.safe) return 0;
    const h = this.h, offset = -h.facing * round(6*sin(this.safe*PI/0.23));
    return h.stage.land.solid(h.x+offset,h.y) ? 0 : offset;
  }
  get busy() { return !!this.taking; }
  get bow() { return this.taking && this.now - this.taking.at > 2.65 && this.now - this.taking.at < 3.6; }
  interrupt() { this.taking = null; }
  private vision = 0;


  private safe = 0;

  slow = 0;
  private get now() { return this.h.stage.time; }
  private flare(k: Origin, size = 9) {
    const { stage, x, y } = this.h;
    const c = SOULS[k]!.ramp;
    stage.dust.star(x, y, size, c[2]);
    stage.dust.spark(x, y, size, 70, -PI / 2, 2.4, c[1]);
  }
  consume() {
    const h = this.h;
    const { being, stage } = h;
    const i = being.carry;
    if (i?.type !== 'soul' || !SOULS[i.of] || being.souls?.includes(i.of)) return false;
    if (this.taking) return false;
    this.taking = { of: i.of, at: stage.time };
    h.reach();
    h.bagged = false;
    this.flare(i.of as Origin, 13);
    stage.fx.sound('full', h.x, h.y, 0.75, 0.74);
    return true;
  }
  reset() {
    this.quiet = 0; this.foresaw = false; this.previous = -Infinity;
    this.vision = this.safe = this.slow = 0;
    this.taking = null;
  }
  get veiled() {
    const { player, combat } = this.h;
    return this.has('semrosto') && player.ducking && !player.sliding && !combat.stabbing && !combat.aiming;
  }

  tick(dt: number, pad: Pad) {
    const h = this.h, { player: p, being: b, stage } = h;
    this.safe = max(0, this.safe - dt);
    this.slow = max(0, this.slow - dt);
    this.vision = max(0, this.vision - dt);


    const engaged = stage.lives.some(l => {
      const i = l.mind?.intent;
      return !l.dead && i?.who?.life === h && (i.act === 'hunt' || i.act === 'fight' || i.strike);
    });
    this.quiet = engaged ? 0 : this.quiet + dt;
    if (this.quiet > 4) this.foresaw = false;
    if (this.taking) {
      const {of, at} = this.taking;
      if (b.carry?.type !== 'soul' || b.carry.of !== of) return this.interrupt();
      const age = this.now - at;
      if (age >= 1.4 && age - dt < 1.4) {
        const v = SPECIES[of].voice;
        if (v) stage.fx.sound(v.name,h.x,h.y,v.loud,v.rate,false,true);
      }
      if (age >= 4) {
        (b.souls ??= []).push(of);
        b.carry = null;
        this.taking = null;
        this.flare(of as Origin,22);
        stage.fx.sound('full', h.x,h.y);
        for (const l of stage.lives) if (l !== h && hypot(l.x-h.x,l.y-h.y)<155) l.mind?.shaken(1,this.now);
      }
      return;
    }
    if (this.has('leviata') && p.swimming) {
      p.air = 1;
      if (pad.jumpHeld) { p.vx = pad.aimX * 275; p.vy = pad.aimY * 275; }
    }
    if (this.has('penguin') && !p.grounded && !p.swimming && !p.climbing && !h.steed &&
        pad.jumpPressed && !h.stunned && !h.captor && !p.wallReady) {
      p.knock(p.vx + pad.axis*65, -245, 0);
      h.pad = { ...pad, jumpPressed: false };
      this.flare('penguin');
      stage.fx.sound('flap', h.x, h.y, 0.55);
    }
    if (this.has('cebola') && (h.stunned || h.captor) && pad.jumpPressed) {
      if (h.captor) stage.release(h.captor);
      h.pad = { ...pad, jumpPressed: false };
      this.fan('gum',8,PI/4,0);
      this.flare('cebola',18);
      p.knock(h.facing*220,-200,0);
    }
    if (this.has('mato') && p.ducking && !p.sliding) {
      for (const t of stage.things) {
        if (t.pin || t.root || t.goal || hypot(t.x-h.x,t.y-h.y)>175 || !stage.clear(h.x,h.y,t.x,t.y-3)) continue;
        const k = min(1,dt*6);
        t.x += (h.x-t.x)*k; t.y += (h.foot-t.y)*k;
        t.still = true; t.angle = 0;
        if (Math.abs(t.x-h.x)>10) stage.dust.spark(t.x,t.y,1,20,-PI/2,1,'#90cd44');
      }
    }
  }
  private fan(kind:ShotKind, n:number, step:number, angle:number) {
    const h = this.h;
    for (let i=0;i<n;i++) {
      const a = angle + (i-(n-1)/2)*step;
      h.stage.shots.add({kind,from:h,x:h.x,y:h.y,r:4,vx:cos(a)*310,vy:sin(a)*310,hurt:4,push:125});
    }
  }
  voice() {
    const h = this.h;
    if (this.has('nocego')) this.vision = 2.6;
    if (this.has('alfa')) this.fan('flame',7,0.13,Math.atan2(h.pad.aimY,h.pad.aimX || h.facing));
    if (this.has('fardo')) {
      const t = h.stage.things.find(t => t.by === h.being.id && t.item.type === 'spear' && !t.pin && t.still);
      if (t && !h.combat.owned && !h.being.carry && t.item.type === 'spear' && h.stage.take(t,h)) {
        h.equip(t.item,t.x,t.y,t.angle);
        this.flare('fardo');
      }
    }
  }
  body(e: PlayerEvent) {
    const { player } = this.h;
    if (e === 'pounce' && this.has('ursorei')) this.fan('frost',5,0.2,player.facing===1?0:PI);
    if (e === 'wallJump' && this.has('eclipse')) this.fan('moon',12,PI/6,0);
    if (e === 'stroke' && this.has('coral')) this.wave('coral', 68, 2.4);
    if (e === 'land' && player.impact > 235 && this.has('colosso')) this.wave('colosso', 62, min(5, player.impact / 95));
    if (e === 'slide' && this.has('verme')) this.wave('verme', 46, 2);
  }
  private wave(of: Origin, range: number, hurt: number) {

    const h = this.h, { stage } = h;

    this.flare(of);
    stage.fx.shake(1.6, h.x, h.y);
    for (const l of [...stage.lives]) {
      if (l === h || l === h.steed || l.dead || hypot(l.x - h.x, l.y - h.y) > range + l.half) continue;
      if (l.rules?.(h.badge.kind) || h.rules(l.badge.kind) || l.badge.clan && l.badge.clan === h.badge.clan) continue;
      if (!stage.clear(h.x, h.y, l.x, l.y) || (of === 'coral' && l.mode !== 'swim') ||
          (of === 'colosso' && l.mode !== 'ground') || (of === 'verme' && (l.x - h.x) * h.facing < 0)) continue;
      const did = l.take({ from: h, x: l.x, y: l.y, angle: l.x < h.x ? PI + 0.4 : -0.4, push: 280, hurt, how: 'quake' });
      if (did === 'hit') { this.hit(l); stage.fought(h, l); }
    }
  }
  hit(target: Life) {
    const { stage } = this.h;
    if (this.has('skraev')) {
      this.slow = 0.49;
      stage.dust.spark(target.x, target.y, 8, 55, -PI / 2, PI, '#adfffc');
    }
    this.quiet = 0;
  }
  defend(b: Blow): Outcome | null {
    if (b.hurt <= 0 || b.how === 'drown' || b.how === 'burn') return null;
    this.quiet = 0;
    if (b.how === 'shot' && this.has('torre') && this.h.player.ducking) {
      this.flare('torre');
      return 'parry';
    }
    if (!this.has('espiral')) return null;
    if (b.source && this.avoided.has(b.source)) return 'miss';
    if (this.foresaw && this.previous !== this.now) return null;
    if (b.source) this.avoided.add(b.source);
    if (!this.foresaw) {
      this.foresaw = true;
      this.previous = this.now;
      this.safe = 0.23;
      this.slow = max(0.12,this.slow);
      this.flare('espiral',15);
    }
    return 'miss';
  }
  rebirth() {
    const { being, player, full, stage } = this.h;
    if (being.life > 0 || !this.has('fenix')) return;
    being.life = full;
    this.fan('ember',16,PI/8,0);
    this.flare('fenix', 22);
    stage.fx.sound('revive', player.x, player.y, 0.8);
  }
  draw(screen: Screen) {
    const { x, y, stage, player } = this.h;
    const t = stage.time, plot = screen.plot;
    if (this.taking) {
      const { of, at } = this.taking, dt = t - at;
      const c = SOULS[of]!.ramp;
      const rise = min(1,dt/1.25), fall = min(1,max(0,(dt-2.1)/1.25));
      const q = rise*(1-fall);
      const dx = this.h.facing * (1-rise)*8, dy = 33*q;
      if (fall < 0.94) drawSoul(plot,of,x+dx,y-dy,t,(0.54+rise*1.3)*(1-fall));
      for (let i=0;i<28;i++) {
        const a=i*2.4+t*4, r=(12+i%13)*q;
        const v = (i/28 + dt*0.77)%1;
        plot(x+cos(a)*r*v,y-dy*v+sin(a)*r*0.45,c[1+i%3]!);
      }
      if (dt>3.45) for (const side of [-1,1]) for (let i=0;i<25;i++) {
        const u=(dt-3.45)/0.55, dist=u*(110-i);
        plot(x+side*dist,player.y-2-sin(i*PI/25)*5,c[1+i%3]!,1-u*u);
      }
      screen.glows.push({x,y:y-dy,r:68,power:0.9*sin(dt*PI/4),color:[1.3,1,0.5]});
    }
    if (this.safe) {
      const eye = x + this.sidestep + this.h.facing * 4;
      for (let i=0;i<7;i++) plot(eye-this.h.facing*i,y-8,'#f2fff9',1-i/7);
    }
    if (this.slow || this.safe) {
      const color = this.safe ? '#ffdb78' : '#a9faff';
      for (let i = 0; i < 12; i++) {
        const a = i * PI / 6, r = 18 + 2 * sin(t * 9 + i);
        plot(x + r * cos(a), y + r * sin(a), color);
      }
    }
    if (this.vision) for (const l of stage.lives) {
      const d = hypot(l.x - x, l.y - y);
      if (l === this.h || l.dead || d > min(220, (2.6 - this.vision) * 400)) continue;
      for (let i = -2; i <= 2; i++) plot(l.x + i, l.y - l.tall / 2 - 6 + abs(i), '#b7bfff', min(1,this.vision * 2));
    }
    if (this.has('penguin') || this.has('ursorei')) {
      const v = round(player.y - player.height - 5 + sin(t*3));
      for (let i = -3; i <= 3; i++) {
        plot(x + i, v, '#ffda59');
        if (i % 3 === 0) plot(x + i, v - 1, '#fff2b0');
      }
    }
  }
}
