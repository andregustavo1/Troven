import type { Screen } from '../screen';
import { drawSoul, SOULS } from '../souls';
import type { Origin } from '../relics';
import { dawnDay } from '../world/sky';
import { bondOf, lit, regard } from './being';
import type { Dweller } from './stage';
import type { PlayerEvent } from '../player';
import type { Hero, Pad } from './hero';
import type { Blow, Life, Outcome } from './life';
import { SPECIES, type Kind } from './species';

const { abs, min, max, sin, cos, PI, hypot, round } = Math;

/** Só o corpo de quem joga tem estes reflexos. O que atravessa a morte fica no indivíduo. */
export class Gifts {
  constructor(private h: Hero) {}
  owns(k: Origin) {
    return this.h.being.souls?.includes(k) ?? false;
  }
  get active() {
    return lit(this.h.being);
  }
  has(k: Origin) {
    return !!this.h.being.souls?.length && this.active.includes(k);
  }
  get ashes() {
    return this.h.being.ashes === dawnDay(this.now);
  }
  get blaze() {
    return this.h.being.blazeUntil && this.has('fenix') ? min(1, max(0, (this.h.being.blazeUntil - this.now) / 3)) : 0;
  }
  private hostile(l: Dweller) {
    const i = l.mind?.intent;
    return (
      l !== this.h &&
      !l.dead &&
      ((i?.who?.life === this.h && (i.act === 'hunt' || i.act === 'fight' || !!i.strike)) ||
        (l.being.foe === this.h.badge.id && (l.being.fightingUntil ?? 0) > this.now))
    );
  }
  get locked() {
    const h = this.h,
      b = h.being;
    return (
      h.dead ||
      this.busy ||
      !!h.captor ||
      h.stunned ||
      !!h.striking ||
      h.weapon === 'thrown' ||
      max(b.clashUntil ?? 0, b.fightingUntil ?? 0) > this.now ||
      h.stage.lives.some((l) => this.hostile(l))
    );
  }
  flashUntil = 0;
  toggle(k: Origin) {
    const current = this.active;
    if (!this.owns(k)) return false;
    if (this.locked || (current.length >= 3 && !current.includes(k))) {
      this.flashUntil = this.now + 0.42;
      return false;
    }
    this.h.being.litSouls = current.includes(k) ? current.filter((v) => v !== k) : [...current, k];
    if (k === 'nocego') this.vision = 0;
    if (k === 'mato') this.roots = 0;
    if (k === 'semrosto') this.hiddenUntil = 0;
    if (k === 'cebola') this.scar = null;
    if (k === 'eclipse') this.shadow.clear();
    if (k === 'coral') this.barbs.clear();
    this.h.stage.fx.sound('bell', this.h.x, this.h.y, 0.45, this.has(k) ? 1.25 : 0.72);
    return true;
  }
  protect(l: Life) {
    const h = this.h;
    if (l === h || l.dead || l === h.steed || l === h.rider || h.rules(l.badge.kind) || l.rules?.(h.badge.kind)) return true;
    if ((l.badge.clan && l.badge.clan === h.badge.clan) || bondOf(h.being, l.badge.id).like > 0.2 || regard(h.being, l.badge) > 0.3) return true;
    const other = h.stage.lives.find((o) => o === l);
    return !!other && (bondOf(other.being, h.badge.id).like > 0.2 || regard(other.being, h.badge) > 0.3);
  }
  private clash() {
    this.quiet = 0;
    this.h.being.clashUntil = this.now + 4;
  }
  private taking: { of: Kind; at: number } | null = null;
  private quiet = 0;
  // O golpe previsto fica suspenso até ser devolvido pela ponta.
  private riposte = 0;
  private readonly touched = new WeakSet<Life>();
  private foresaw = false;
  private avoided = new WeakSet<object>();
  private previous = -Infinity;
  // Só a silhueta sai do eixo. A posição física e os controles seguem intactos.
  get sidestep() {
    if (!this.safe) return 0;
    const h = this.h,
      offset = -h.facing * round(6 * sin((this.safe * PI) / 0.23));
    return h.stage.land.solid(h.x + offset, h.y) ? 0 : offset;
  }
  get busy() {
    return !!this.taking;
  }
  get bow() {
    return this.taking && this.now - this.taking.at > 2.65 && this.now - this.taking.at < 3.6;
  }
  interrupt() {
    this.taking = null;
  }
  private vision = 0;

  private safe = 0;

  slow = 0;
  private get now() {
    return this.h.stage.time;
  }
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
  changeRoom() {
    this.barbs.clear();
    this.shadow.clear();
    this.crossed.clear();
    this.scar = this.trail = null;
  }
  reset() {
    this.quiet = 0;
    this.foresaw = false;
    this.previous = -Infinity;
    this.vision = this.safe = this.slow = this.riposte = 0;
    this.taking = null;
    this.changeRoom();
    this.hiddenUntil = this.roots = this.breath = this.dive = this.shed = 0;
  }
  get veiled() {
    const { player, combat } = this.h;
    return this.has('semrosto') && player.ducking && !player.sliding && !combat.stabbing && !combat.aiming;
  }

  tick(dt: number, pad: Pad) {
    const h = this.h,
      { player: p, being: b, stage } = h;
    this.safe = max(0, this.safe - dt);
    this.slow = max(0, this.slow - dt);
    this.vision = max(0, this.vision - dt);

    if (stage.lives.some((l) => this.hostile(l))) this.clash();
    else this.quiet += dt;
    if (this.quiet > 4) {
      this.foresaw = false;
      this.riposte = 0;
    }
    if (this.taking) {
      const { of, at } = this.taking;
      if (b.carry?.type !== 'soul' || b.carry.of !== of) return this.interrupt();
      const age = this.now - at;
      if (age >= 1.4 && age - dt < 1.4) {
        const v = SPECIES[of].voice;
        if (v) stage.fx.sound(v.name, h.x, h.y, v.loud, v.rate, false, true);
      }
      if (age >= 4) {
        const chosen = (b.litSouls ??= [...this.active]);
        (b.souls ??= []).push(of);
        if (b.souls.length <= 3) chosen.push(of);
        b.carry = null;
        this.taking = null;
        this.flare(of as Origin, 22);
        stage.fx.sound('full', h.x, h.y);
        for (const l of stage.lives) if (l !== h && hypot(l.x - h.x, l.y - h.y) < 155) l.mind?.shaken(1, this.now);
      }
      return;
    }
    if (this.has('leviata') && p.swimming && !h.stunned && !h.captor) {
      p.air = 1;
      if (pad.jumpHeld) {
        p.vx = pad.aimX * 275;
        p.vy = pad.aimY * 275;
      }
    }
    if (
      this.has('penguin') &&
      !p.grounded &&
      !p.swimming &&
      !p.climbing &&
      !h.steed &&
      pad.jumpPressed &&
      !h.stunned &&
      !h.captor &&
      !p.wallReady
    ) {
      p.knock(p.vx + pad.axis * 65, -245, 0);
      h.pad = { ...pad, jumpPressed: false };
      this.flare('penguin');
      stage.fx.sound('flap', h.x, h.y, 0.55);
    }
    // O salto de emergência tem prioridade sobre o de voo.
    if (this.has('cebola') && (h.stunned || h.captor) && pad.jumpPressed) {
      if (h.captor) stage.release(h.captor);
      h.pad = { ...pad, jumpPressed: false };
      this.peel();
      p.knock(h.facing * 220, -200, 0);
    }
    // A braçada e a batida de asas nunca armam gelo. Fora do chão, o gatilho é
    // o avanço de um inimigo contra a mira vertical de quem não está saltando.
    if (this.has('ursorei') && !p.grounded && !h.stunned && !h.captor && !pad.jumpHeld && !pad.jumpPressed && pad.aimY < -0.65) this.ice();
    if (
      this.has('verme') &&
      !p.grounded &&
      !pad.jumpHeld &&
      !h.stunned &&
      !h.captor &&
      abs(p.vx) > 85 &&
      pad.aimY > 0.6 &&
      !p.ducking &&
      this.dive <= this.now
    ) {
      this.dive = this.now + 0.5;
      this.crossed.clear();
    }
    if (this.veiled) this.hiddenUntil = this.now + 1.6;
    if (this.has('fardo') && !h.combat.owned && !h.stunned && !h.captor && !b.carry) this.recall();
    if (this.roots > this.now && this.has('mato')) {
      for (const t of stage.things) {
        if (t.pin || t.root || t.goal || hypot(t.x - h.x, t.y - h.y) > 210 || !stage.clear(h.x, h.y, t.x, t.y - 3)) continue;
        const k = min(1, dt * 7);
        t.x += (h.x - t.x) * k;
        t.y += (h.foot - t.y) * k;
        t.still = true;
        t.angle = 0;
        if (abs(t.x - h.x) > 10) stage.dust.spark(t.x, t.y, 1, 20, -PI / 2, 1, '#90cd44');
      }
    }
    this.battle(dt, pad);
  }

  private roots = 0;
  private hiddenUntil = 0;
  private shed = 0;
  private dive = 0;
  private breath = 0;
  private scar: Life | null = null;
  private trail: { x: number; y: number; at: number; of: Origin } | null = null;
  private barbs = new Map<Dweller, { x: number; y: number; distance: number; force: number }>();
  private shadow = new Set<Dweller>();
  private crossed = new Set<Life>();

  private link(l: { x: number; y: number }, of: Origin) {
    this.trail = { x: l.x, y: l.y, at: this.now, of };
    this.h.stage.dust.star(l.x, l.y, 10, SOULS[of]!.ramp[2]);
  }
  private strike(l: Life, hurt: number, of: Origin, push = 0) {
    const h = this.h;
    if (this.protect(l)) return false;
    const angle = Math.atan2(l.y - h.y, l.x - h.x);
    if (l.take({ from: h, x: l.x, y: l.y, angle, push, hurt: hurt * (1 + this.blaze), how: 'quake' }) !== 'hit') return false;
    this.hit(l);
    h.stage.fought(h, l);
    this.link(l, of);
    return true;
  }
  /** Um único adversário exposto, nunca uma seleção por espécie nem através da rocha. */
  private prey(range: number, test: (l: Dweller, dx: number, dy: number) => boolean) {
    const h = this.h;
    let best: Dweller | null = null;
    for (const l of h.stage.lives) {
      if (!this.hostile(l)) continue;
      const dx = l.x - h.x,
        dy = l.y - h.y,
        d = hypot(dx, dy) - l.half;
      if (d > range || !test(l, dx, dy) || this.protect(l) || !h.stage.clear(h.x, h.y, l.x, l.y)) continue;
      best = l;
      range = d;
    }
    return best;
  }
  sheath() {
    if (!this.has('mato')) return;
    this.roots = this.now + 1.6;
    this.flare('mato');
    const l = this.prey(210, () => true);
    if (!l) return;
    l.being.snaggedUntil = this.now + 5;
    l.nudge(Math.sign(this.h.x - l.x) * 240);
    l.bind?.(2.4);
    this.link(l, 'mato');
  }
  private recall() {
    const h = this.h;
    const t = h.stage.things.find((t) => t.by === h.being.id && t.item.type === 'spear' && t.still && !t.goal && t.age >= 0.18);
    if (!t || t.item.type !== 'spear' || !h.stage.take(t, h)) return;
    h.equip(t.item, t.x, t.y, t.angle);
    this.link(t, 'fardo');
    const dx = t.x - h.x,
      dy = t.y - h.y,
      d = hypot(dx, dy);
    const l = this.prey(d + 20, (o, x, y) => x * dx + y * dy >= 0 && abs(x * dy - y * dx) < (o.half + 15) * d);
    if (l) this.strike(l, 9, 'fardo', 190);
  }
  voice() {
    if (this.has('nocego')) this.vision = 4;
  }
  located(l: Life) {
    return (
      this.vision > 0 &&
      (4 - this.vision) * 400 >= hypot(l.x - this.h.x, l.y - this.h.y) &&
      this.has('nocego') &&
      hypot(l.x - this.h.x, l.y - this.h.y) <= 240 &&
      !this.protect(l)
    );
  }
  counter(l: Life) {
    return this.has('espiral') && !this.protect(l) ? this.riposte : 0;
  }
  force(l: Life) {
    if (this.protect(l)) return 1;
    return (1 + this.blaze) * (this.hiddenUntil > this.now && this.has('semrosto') ? 3 : 1) * (this.located(l) ? 1.55 : 1);
  }
  pierced(l: Dweller, hurt: number) {
    if (this.protect(l)) return;
    if (this.riposte && this.has('espiral')) {
      this.riposte = 0;
      l.bind?.(2);
      this.link(l, 'espiral');
    }
    if (this.hiddenUntil > this.now && this.has('semrosto')) {
      // Mesmo revelado pelo ataque, o vulto escapa antes de ser reconhecido.
      this.shed = this.now + 1.4;
      this.hiddenUntil = 0;
      this.link(l, 'semrosto');
    }
    if (this.has('coral')) {
      this.barbs.set(l, { x: l.x, y: l.y, distance: 0, force: max(4, hurt) });
      this.link(l, 'coral');
    }
    if (this.located(l)) l.bind?.(0.85);
  }
  private peel() {
    this.shed = this.now + 2.5;
    this.flare('cebola', 18);
    if (this.scar && this.h.stage.lives.some((l) => l === this.scar) && this.h.stage.clear(this.h.x, this.h.y, this.scar.x, this.scar.y))
      this.strike(this.scar, 8, 'cebola', 290);
    this.scar = null;
  }
  wound(b: Blow) {
    if (!b.from || b.how === 'burn' || b.how === 'drown') return;
    this.touched.add(b.from);
    this.shadow.delete(b.from as Dweller);
    if (this.has('cebola')) this.scar = b.from;
  }
  body(e: PlayerEvent) {
    if (e === 'slide' && this.has('verme')) {
      this.dive = this.now + 0.55;
      this.crossed.clear();
      this.flare('verme');
    }
    if (e === 'pounce' && this.has('ursorei')) this.ice();
  }
  private ice() {
    const h = this.h;
    const l = this.prey(172, (_, dx) => dx * h.facing >= 0);
    if (!l || l.stunned) return;
    l.bind?.(3);
    this.link(l, 'ursorei');
    this.flare('ursorei');
  }
  private battle(dt: number, pad: Pad) {
    const h = this.h,
      { player: p, stage, combat } = h;
    for (const [l, s] of this.barbs) {
      if (l.dead || !this.has('coral') || !stage.lives.includes(l) || this.protect(l)) {
        this.barbs.delete(l);
        continue;
      }
      s.distance += hypot(l.x - s.x, l.y - s.y);
      s.x = l.x;
      s.y = l.y;
      if (s.distance >= (l.mode === 'swim' ? 10 : 24) || l.striking === 'act') {
        this.barbs.delete(l);
        if (this.strike(l, s.force * 2, 'coral')) l.bind?.(1.4);
      }
    }
    if (this.has('eclipse')) {
      for (const l of stage.lives) {
        if (l.striking === 'act') {
          if (!this.touched.has(l) && this.hostile(l) && hypot(l.x - h.x, l.y - h.y) < 220) this.shadow.add(l);
          continue;
        }
        this.touched.delete(l);
        if (this.shadow.delete(l) && !l.dead && stage.clear(h.x, h.y, l.x, l.y) && this.strike(l, 16, 'eclipse')) {
          h.being.life = min(h.full, h.being.life + h.full * 0.6);
          l.bind?.(1.6);
        }
      }
    }
    if (h.stunned || h.captor || h.steed) return;
    if (this.has('alfa') && !p.ducking && combat.aiming && combat.power >= 0.55) {
      const u = cos(combat.aim),
        v = sin(combat.aim);
      const l = this.prey(205, (o, x, y) => x * u + y * v > 0 && abs(x * v - y * u) < o.half + 20);
      if (l) {
        this.breath -= dt;
        if (this.breath <= 0) {
          this.breath = 0.18;
          if (this.strike(l, 6, 'alfa', 30)) {
            // Derrete também o disparo que vem pelo mesmo corredor.
            for (const s of stage.shots.list) {
              const x = s.x - h.x,
                y = s.y - h.y;
              if (s.from === l && x * u + y * v > 0 && abs(x * v - y * u) < 20) s.gone = true;
            }
          }
        }
      }
    }
    if (this.has('colosso') && this.dive <= this.now && p.vy > (p.swimming ? 35 : 80) && !p.grounded) {
      const l = this.prey(82, (o, x, y) => y > 0 && abs(x) < o.half + 15);
      if (l && this.strike(l, max(9, p.vy / 16), 'colosso', 140)) {
        l.bind?.(1.8);
        p.knock(p.vx, -225, 0);
        stage.fx.shake(2, h.x, h.y);
      }
    }
    if (this.has('leviata') && !p.ducking && !p.sliding && this.dive <= this.now && abs(pad.axis) > 0.5) {
      const l = this.prey(130, (o, x) => x * pad.axis < 0 && o.striking === 'warn' && !o.stunned);
      if (l && this.strike(l, p.swimming ? 14 : 8, 'leviata', 380)) {
        l.bind?.(1);
        p.vx = pad.axis * 320;
      }
    }
    if (this.has('verme') && (p.sliding || this.dive > this.now)) {
      const l = this.prey(40, (o, x) => !this.crossed.has(o) && x * h.facing >= -o.half);
      if (l) {
        this.crossed.add(l);
        this.strike(l, 12, 'verme', 260);
      }
    }
  }
  private paint(screen: Screen) {
    const h = this.h,
      { x, y } = h,
      t = this.now,
      plot = screen.plot;
    const hot = this.blaze;
    if (hot)
      for (let i = 0; i < 20; i++) {
        const f = (t * 2 + i * 0.618) % 1;
        plot(
          round(x + sin(i * 3.7 + t * 7) * 8 - h.vx * f * 0.04),
          round(h.foot - 27 * f),
          f < 0.32 ? '#ffeca2' : f < 0.65 ? '#ff922f' : '#f74424',
          hot * (1 - f * f)
        );
      }
    if (this.riposte && this.has('espiral'))
      for (let i = 0; i < 9; i++) {
        const a = t * 6 + i * 0.4;
        plot(round(x + h.facing * 8 + cos(a) * 4), round(y + sin(a) * 4), '#ffe79c', 1 - i / 10);
      }
    if (this.shed > t || this.dive > t)
      for (let i = 0; i < 18; i++) {
        const a = (i * PI) / 9 + t * 4;
        plot(round(x + cos(a) * 12), round(y + sin(a) * 14), this.shed > t ? '#f3beff' : '#ffbd60', 0.85);
      }
    for (const [l, s] of this.barbs)
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3 + t,
          r = 8 + s.distance * 0.2;
        plot(round(l.x + cos(a) * r), round(l.y + sin(a) * r), '#ff817e');
      }
    if (this.trail && t - this.trail.at < 0.24) {
      const { of, x: tx, y: ty, at } = this.trail,
        fade = 1 - (t - at) / 0.24;
      const c = SOULS[of]!.ramp;
      for (let i = 1; i < 42; i++) {
        const u = i / 42,
          bend = sin(u * PI) * sin(12 * u - t * 22) * fade;
        const v = round(y + (ty - y) * u + bend * (of === 'mato' ? 12 : 4));
        plot(round(x + (tx - x) * u), v, c[1 + (i % 3)]!, fade);
        if (of === 'alfa') plot(round(x + (tx - x) * u), v - round(5 * abs(bend)), c[2], fade);
      }
    }
  }
  hit(target: Life) {
    const { stage } = this.h;
    if (this.has('skraev')) {
      this.slow = 0.49;
      stage.dust.spark(target.x, target.y, 8, 55, -PI / 2, PI, '#adfffc');
    }
    this.clash();
  }
  defend(b: Blow): Outcome | null {
    if (b.hurt <= 0 || b.how === 'drown' || b.how === 'burn') return null;
    this.clash();
    const h = this.h;
    if (this.has('verme') && (h.player.sliding || this.dive > this.now)) return 'miss';
    if ((this.has('cebola') || this.has('semrosto')) && this.shed > this.now) return 'miss';
    if (this.has('torre') && !h.player.ducking && !h.stunned && !h.striking && abs(h.vx) < 12) {
      this.flare('torre');
      if (b.how === 'shot') return 'parry';
      if (b.from && !this.protect(b.from)) {
        this.strike(b.from, b.hurt * 1.6, 'torre', 330);
        return 'parry';
      }
    }
    if (!this.has('espiral')) return null;
    if (b.source && this.avoided.has(b.source)) return 'miss';
    if (this.foresaw && this.previous !== this.now) return null;
    if (b.source) this.avoided.add(b.source);
    if (!this.foresaw) {
      this.foresaw = true;
      this.previous = this.now;
      this.safe = 0.23;
      this.riposte = max(9, b.hurt * 3);
      this.slow = max(0.12, this.slow);
      this.flare('espiral', 15);
    }
    return 'miss';
  }
  rebirth() {
    const { being, player, full, stage } = this.h;
    if (being.life > 0 || !this.has('fenix') || this.ashes) return false;
    being.ashes = dawnDay(this.now);
    being.blazeUntil = this.now + 12;
    being.life = full;
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      stage.shots.add({ kind: 'ember', from: this.h, x: this.h.x, y: this.h.y, r: 4, vx: cos(a) * 310, vy: sin(a) * 310, hurt: 5, push: 125 });
    }
    this.flare('fenix', 22);
    stage.fx.sound('revive', player.x, player.y, 0.8);
    if (this.h.captor) stage.release(this.h.captor);
    player.stun = 0;
    return true;
  }
  draw(screen: Screen) {
    const { x, y, stage, player } = this.h;
    const t = stage.time,
      plot = screen.plot;
    if (this.taking) {
      const { of, at } = this.taking,
        dt = t - at;
      const c = SOULS[of]!.ramp;
      const rise = min(1, dt / 1.25),
        fall = min(1, max(0, (dt - 2.1) / 1.25));
      const q = rise * (1 - fall);
      const dx = this.h.facing * (1 - rise) * 8,
        dy = 33 * q;
      if (fall < 0.94) drawSoul(plot, of, x + dx, y - dy, t, (0.54 + rise * 1.3) * (1 - fall));
      for (let i = 0; i < 28; i++) {
        const a = i * 2.4 + t * 4,
          r = (12 + (i % 13)) * q;
        const v = (i / 28 + dt * 0.77) % 1;
        plot(x + cos(a) * r * v, y - dy * v + sin(a) * r * 0.45, c[1 + (i % 3)]!);
      }
      if (dt > 3.45)
        for (const side of [-1, 1])
          for (let i = 0; i < 25; i++) {
            const u = (dt - 3.45) / 0.55,
              dist = u * (110 - i);
            plot(x + side * dist, player.y - 2 - sin((i * PI) / 25) * 5, c[1 + (i % 3)]!, 1 - u * u);
          }
      screen.glows.push({ x, y: y - dy, r: 68, power: 0.9 * sin((dt * PI) / 4), color: [1.3, 1, 0.5] });
    }
    if (this.safe) {
      const eye = x + this.sidestep + this.h.facing * 4;
      for (let i = 0; i < 7; i++) plot(eye - this.h.facing * i, y - 8, '#f2fff9', 1 - i / 7);
    }
    if (this.slow || this.safe) {
      const color = this.safe ? '#ffdb78' : '#a9faff';
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6,
          r = 18 + 2 * sin(t * 9 + i);
        plot(x + r * cos(a), y + r * sin(a), color);
      }
    }
    if (this.vision && this.has('nocego'))
      for (const l of stage.lives) {
        const d = hypot(l.x - x, l.y - y);
        if (l === this.h || l.dead || d > min(240, (4 - this.vision) * 400)) continue;
        for (let i = -2; i <= 2; i++) plot(l.x + i, l.y - l.tall / 2 - 6 + abs(i), '#b7bfff', min(1, this.vision * 2));
      }
    this.paint(screen);
    if (this.owns('penguin') || this.owns('ursorei')) {
      const v = round(player.y - player.height - 5 + sin(t * 3));
      for (let i = -3; i <= 3; i++) {
        plot(x + i, v, '#ffda59');
        if (i % 3 === 0) plot(x + i, v - 1, '#fff2b0');
      }
    }
  }
}
