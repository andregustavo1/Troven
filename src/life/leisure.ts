import { hypot } from '../fast';
import { chance } from '../world/random';
import { DAY } from '../world/sky';
import type { Act } from './acts';
import { feel, massOf } from './being';
import { pelting } from './climate';
import type { Haunt, Life, Scene } from './life';
import type { Track } from './senses';
import { Society } from './society';
import { SPECIES, has } from './species';

/**
 * O que se faz quando não há nada para fazer: banho, asseio, brincadeira, olhar a chuva, seguir de longe um desconhecido,
 * deitar encostado num amigo, e as manias de cada um. Nada aqui tem proveito: é vida que sobra da fome e do medo.
 */

/** Uma mania: coisa que alguém faz sem motivo, pegou gosto e repete. */
export const HABITS = ['spin', 'pace', 'nod', 'stare', 'drum', 'perch', 'song', 'hop'] as const;
export type Habit = (typeof HABITS)[number];
type Pastime = Extract<Act, 'wash' | 'preen' | 'behold' | 'trail' | 'habit' | 'nestle' | 'frolic'>;
type Put = (act: Act, score: number, who?: Track | null) => void;

const { abs, floor, max, min, sign, sin } = Math;
const clamp = (v: number, lo = 0, hi = 1) => max(lo, min(hi, v));

export abstract class Leisure extends Society {
  protected spot: { haunt: Haunt; until: number } | null = null;
  /** Quanto o frio (negativo) ou o calor o castiga agora. */
  chill = 0;
  /** Dá um pulinho: o corpo pula e apaga. */
  skips = false;
  private pastime: { act: Pastime; who: number; until: number } | null = null;
  /** Até quando fica sem inventar nada; zero, ainda não começou a contar. */
  private dull = 0;
  /** O quanto o corpo pede para se coçar e para se lavar. */
  private itch: number;
  private grime: number;
  /** O susto que ainda não passou. */
  fright = 0;
  private cried = false;
  /** Quem ele já seguiu por curiosidade, e até quando perdeu a graça. */
  private readonly stale = new Map<number, number>();
  /** A mania da vez, e o lado para onde está virado. */
  private whimsy: { what: Habit; x: number; y: number } | null = null;
  private side = 1;

  constructor(...of: ConstructorParameters<typeof Society>) {
    super(...of);
    this.itch = this.random();
    this.grime = this.random();
  }

  /** Um bom lugar da sala, pela nota que `rate` der a cada um. */
  protected find(scene: Scene, rate: (h: Haunt) => number): Haunt | null {
    let best: Haunt | null = null;
    let top = -Infinity;
    const { legs } = this.s;
    for (const h of scene.haunts) {
      if (h.wet && legs.swim === 'no' && h.kind !== 'deep' && h.kind !== 'water') continue;
      if (h.kind === 'deep' || h.kind === 'water' ? legs.swim === 'no' || (h.kind === 'deep' && legs.swim === 'float') : legs.swim === 'only') continue;
      if (h.kind === 'roof' && !legs.walls && !has(this.me.being.kind, 'hang')) continue;
      if ((h.kind === 'burrow' || h.kind === 'hollow') && !this.slips()) continue;
      const score = rate(h) + this.random() * 26;
      if (score > top) [best, top] = [h, score];
    }
    return best;
  }
  protected go(x: number, y: number, haste: number) {
    const { intent } = this;
    intent.to = { x, y };
    intent.haste = haste;
  }

  /** Levou um susto: `k` de 0 a 1. */
  protected scare(k: number) {
    this.fright = min(1, this.fright + k * (1.35 - this.me.being.temper.brave * 0.8));
  }

  // ------------------------------------------------------------------ escolher

  /** Os amigos que estão parados e em que dá para se encostar. */
  protected pillow(far: number): Track | null {
    const { me } = this;
    let [best, top] = [null as Track | null, 0];
    for (const t of this.tracks.values()) {
      const o = t.life;
      if (o.dead || t.sure < 0.3 || t.like < 0.4 || t.threat > 0.12 || t.heat > 0.1 || t.gap > far || hypot(o.vx, o.vy) > 8 || o.striking || o.steed || o.rider || o.mode === 'fly' || (o.mode === 'swim') !== (me.mode === 'swim')) continue;
      const k = (t.like + (o.low ? 0.5 : 0) + (o.badge.id === me.being.parent || o.badge.id === me.being.mate ? 0.3 : 0)) * (1.2 - t.gap / far);
      if (k > top) [best, top] = [t, k];
    }
    return best;
  }
  /** Ao lado dele, do lado em que já está. */
  protected flank(t: Track): { x: number; y: number } {
    const { me } = this;
    return { x: t.x + (sign(me.x - t.x) || (me.being.id & 1 ? 1 : -1)) * (me.half + t.life.half), y: t.life.foot };
  }

  /** Já está encostado nele, sem ficar por cima? Dos dois, só um se ajeita. */
  protected snugged(t: Track): boolean {
    const { me } = this;
    return t.gap < 3 && (me.being.id < t.life.badge.id || abs(me.x - t.x) > me.half + t.life.half - 5);
  }

  /** Alguém de confiança, para quando o susto passa e o corpo ainda treme. */
  private haven(): Track | null {
    const { being } = this.me;
    let [best, top] = [null as Track | null, 0.38];
    for (const t of this.tracks.values()) {
      const { badge, dead } = t.life;
      if (dead || t.sure < 0.1 || t.threat > 0.15 || t.like < 0.3) continue;
      const k = t.like * 0.7 + (badge.id === being.parent ? 0.5 : 0) + (badge.id === being.mate ? 0.3 : 0) + (t.bulk / massOf(being) > 1 ? 0.1 : 0) - min(0.3, t.gap / 1600);
      if (k > top) [best, top] = [t, k];
    }
    return best;
  }

  /** Há tempo de sobra? Escolhe com que o gastar, por um tempo; depois, a vida comum volta por outro tanto. */
  protected loaf(scene: Scene, dt: number, put: Put, busy: boolean) {
    const { me, intent } = this;
    const { being } = me;
    const { temper } = being;
    const now = scene.time;
    const { act } = intent;
    if (act === 'flee' || act === 'hide') this.scare(dt * 0.22);
    else this.fright = max(0, this.fright - dt / (act === 'comfort' && !intent.to ? 11 : 45));
    if (has(being.kind, 'rooted') || me.captor || me.grip || me.steed || me.rider) { this.pastime = null; return; }
    if (this.fright < 0.1) this.cried = false;
    else if (this.fright > 0.25 || act === 'comfort') {
      const t = this.haven();
      if (t) put('comfort', (0.3 + this.fright * 0.5) * (1.15 - temper.brave * 0.45) * (1 - min(1, this.worst)), t);
      else if (!this.cried && this.worst < 0.2 && being.pack) { this.cried = true; this.says ??= 'fear'; scene.call({ from: me, kind: 'here', about: null, x: me.x, y: me.y, far: 260 }); }
    }

    this.itch = min(2, this.itch + dt / 110);
    this.grime = min(2, this.grime + dt / (DAY * 0.45));
    this.dull ||= now + 5 + this.random() * 35;
    const calm = !busy && this.worst < 0.15 && this.drive < 0.62 && this.fright < 0.3 && !being.errand && !being.brood && !being.nest;
    // Passou alguém que ele não conhece: larga o que fazia à toa e vai atrás, de longe.
    const idle = !this.pastime || (this.pastime.act !== 'nestle' && this.pastime.act !== 'trail' && this.pastime.act !== 'wash');
    if (calm && idle && this.awake > 0.3 && temper.curious > 0.42 && being.role !== 'guard' && this.random() < dt * temper.curious ** 2 * 0.1) {
      const t = this.oddity(now);
      if (t) this.pastime = { act: 'trail', who: t.life.badge.id, until: now + 24 + this.random() * 50 };
    }
    const { pastime } = this;
    if (pastime) {
      const who = pastime.who ? this.tracks.get(pastime.who) ?? null : null;
      const gone = pastime.who !== 0 && (!who || who.life.dead || who.sure < 0.2 || who.threat > 0.3);
      if (!calm || gone || now > pastime.until) { this.pastime = null; this.dull = now + 14 + this.random() * 46; if (pastime.act === 'trail') this.stale.set(pastime.who, now + 150 + this.random() * 300); return; }
      put(pastime.act, pastime.act === 'nestle' ? 0.42 + (1 - this.awake) * 0.36 : pastime.act === 'trail' ? 0.52 : 0.44, who);
      return;
    }
    if (!calm || now < this.dull) return;
    const options: [Pastime, number, number, number][] = [];
    const add = (a: Pastime, weight: number, time: number, who = 0) => { if (weight > 0) options.push([a, weight, time, who]); };
    const near = this.pillow(260);
    if (near) add('nestle', (0.35 + temper.loyal * 0.6) * (1.5 - this.awake), 30 + this.random() * 70, near.life.badge.id);
    if (this.awake > 0.3) {
      const pour = pelting(scene.sky) > 0.25;
      if (this.chill > -0.12) add('wash', this.grime > 0.7 ? this.grime ** 2 * (this.bath(scene) || (pour && !scene.roofed(me.x, me.y)) ? 1.3 : 0.35) : 0, 20 + this.random() * 12);
      add('preen', this.itch > 0.5 ? this.itch * 0.8 : 0, 4 + this.random() * 6);
      add('behold', (pour && this.s.rain < 0.75 ? 1.5 : 0.14 + temper.curious * 0.3) * (this.s.legs.swim === 'only' ? 0 : 1), 16 + this.random() * 30);
      const own = Object.values(being.habits);
      add('habit', 0.2 + max(0, ...own) * 1.1, 7 + this.random() * 8);
      add('frolic', (1 - being.grown) * 1.6 + temper.curious * 0.12, 5 + this.random() * 7);
    }
    let r = this.random() * options.reduce((n, o) => n + o[1], 0.15);
    for (const [a, weight, time, who] of options) if ((r -= weight) < 0) { this.pastime = { act: a, who, until: now + time }; this.whimsy = null; break; }
    if (!this.pastime) this.dull = now + 8 + this.random() * 14;
  }

  /** Alguém que não conhece, não assusta, não é comida e está indo a algum lugar. */
  private oddity(now: number): Track | null {
    const { being } = this.me;
    let [best, top] = [null as Track | null, 0];
    for (const t of this.tracks.values()) {
      const { dead, badge } = t.life;
      if (dead || t.sure < 0.4 || t.gap < 30 || t.gap > 420 || t.threat > 0.25 || t.prey > 0.1 || t.like < -0.2 || t.heat > 0.1 || t.unease > 0.3 || (being.pack && badge.clan === being.pack) || (this.stale.get(badge.id) ?? 0) > now) continue;
      const k = (t.moving ? 1 : 0.35) * (badge.kind === being.kind ? 0.5 : 1) * (0.5 + chance(being.id, badge.id, 77));
      if (k > top) [best, top] = [t, k];
    }
    return best;
  }
  /** Onde há água que lhe sirva, e não funda demais. */
  private bath(scene: Scene): Haunt | null {
    if (this.s.legs.swim === 'no' || this.s.legs.swim === 'only') return null;
    let [best, top] = [null as Haunt | null, 620];
    for (const h of scene.haunts) if (h.kind === 'water') { const d = hypot(h.x - this.me.x, h.y - this.me.y); if (d < top) [best, top] = [h, d]; }
    return best;
  }
  /** Para que lado se vê o céu mais perto daqui; zero, para nenhum. */
  private outside(scene: Scene, x: number, y: number): number {
    for (let d = 24; d <= 168; d += 24) for (const f of [1, -1]) if (!scene.roofed(x + f * d, y)) return f;
    return 0;
  }

  // ------------------------------------------------------------------ cumprir

  protected abstract rest(scene: Scene, dt: number): void;
  /** Aonde este passatempo o leva; nulo quando já está lá. */
  private reach(h: { x: number; y: number }, haste: number, slack = 20): boolean {
    const { me } = this;
    if (abs(h.x - me.x) <= slack && abs(h.y - me.foot) < 40 + me.tall) { this.intent.to = null; return true; }
    this.go(h.x, h.y, haste);
    return false;
  }
  private settleAt(scene: Scene, rate: (h: Haunt) => number): Haunt | null {
    if (!this.spot) { const h = this.find(scene, rate); if (h) this.spot = { haunt: h, until: Infinity }; }
    return this.spot?.haunt ?? null;
  }

  protected relax(scene: Scene, dt: number) {
    const { me, intent, s } = this;
    const { being } = me;
    const { pose } = intent;
    const now = scene.time;
    const age = now - intent.since;
    const t = intent.who;
    const beat = now + being.id * 1.7;
    switch (intent.act) {
      case 'comfort': {
        if (!t) break;
        pose.fear = this.fright * 0.5;
        if (t.gap > 5) { const q = this.flank(t); this.go(q.x, q.y, 0.45 + this.fright * 0.4); break; }
        // Chegou: encolhe-se junto dele até parar de tremer.
        intent.to = null;
        pose.crouch = 0.75;
        pose.lie = this.fright < 0.5 ? 0.45 : 0;
        being.dread = max(0, being.dread - dt / (DAY * 0.3));
        feel(being, t.life.badge.id, { like: dt * 0.004 }, now);
        break;
      }
      case 'nestle': {
        if (!t) break;
        if (!this.snugged(t) && age < 30) { const q = this.flank(t); this.go(q.x, q.y, 0.1); if (t.gap < 12) pose.crouch = 0.5; break; }
        // Encostado, deita; de vez em quando ajeita o pelo do outro.
        intent.to = null;
        pose.lie = this.awake < 0.5 || sin(beat * 0.13) > 0 ? 1 : 0.5;
        if (sin(beat * 0.31) > 0.93) { pose.lie = 0.4; pose.scratch = 0.6 + sin(now * 14) * 0.4; }
        this.fright = max(0, this.fright - dt / 20);
        break;
      }
      case 'wash': this.bathe(scene, dt, beat); break;
      case 'preen': {
        intent.to = null;
        this.itch = max(0, this.itch - dt / 6);
        const way = floor(intent.since * 7 + being.id) % 3;
        intent.face = null;
        if (way === 0) { pose.scratch = 0.65 + sin(now * 19) * 0.35; pose.crouch = 0.25; }
        else if (way === 1) { pose.preen = 1; pose.open = max(0, sin(now * 9)) * 0.3; }
        // Rola no chão, ou se esfrega onde está.
        else if (age < 2.6) { pose.lie = 0.9; pose.shake = sin(beat * 2.1) > 0 ? 0.55 : 0; } else { pose.preen = 1; pose.scratch = 0.5 + sin(now * 17) * 0.3; }
        break;
      }
      case 'behold': {
        const pour = pelting(scene.sky) > 0.25 && s.rain < 0.75;
        const h = this.settleAt(scene, (q) => {
          if (q.to) return -400;
          const d = hypot(q.x - me.x, q.y - me.y);
          if (pour) return (scene.roofed(q.x, q.y) ? 120 + (this.outside(scene, q.x, q.y) ? 110 : 0) : 0) - (q.wet ? 100 : 0) - d * 0.35;
          return (q.kind === 'high' ? 110 : q.kind === 'edge' ? 70 : 0) + (scene.roofed(q.x, q.y) ? 0 : 30) - d * 0.3;
        });
        if (h && age < 18 && !this.reach(h, pour ? 0.35 : 0.08)) break;
        intent.to = null;
        // Sentado, de cara para fora: a cabeça passeia devagar, e sobe para ver o que cai.
        pose.lie = 0.45;
        pose.crouch = 0.2;
        const out = this.outside(scene, me.x, me.y) || me.facing;
        const other = pour ? null : this.passer();
        intent.face = other && sin(beat * 0.4) > -0.2 ? { x: other.x, y: other.y } : { x: me.x + out * 110, y: me.y - 24 + sin(beat * (pour ? 0.9 : 0.35)) * 46 };
        break;
      }
      case 'trail': if (t) this.shadow(t, beat); break;
      case 'frolic': {
        // Corre, para, pula e corre atrás de nada.
        const k = (now * 0.6 + being.id * 0.37) % 1;
        if (k < 0.5) this.go(me.x + sign(sin(beat * 0.9)) * 70, me.y, 0.7);
        else { intent.to = null; pose.beat = 0.5 + sin(now * 12) * 0.5; pose.crouch = k < 0.7 ? 0.8 : 0; pose.stretch = k < 0.7 ? 0.5 : 0; if (this.random() < dt * 2.4) this.skips = true; }
        if (this.random() < dt * 0.15) this.says ??= 'happy';
        break;
      }
      case 'habit': this.indulge(scene, dt, age); break;
    }
  }
  /** Quem está se mexendo por perto, para acompanhar com os olhos. */
  private passer(): Track | null {
    let best: Track | null = null;
    for (const t of this.tracks.values()) if (!t.life.dead && t.sure > 0.35 && t.moving && (!best || t.gap < best.gap)) best = t;
    return best;
  }

  /** Banho: na água, se souber entrar nela; na chuva, se estiver caindo; senão, na poeira. */
  private bathe(scene: Scene, dt: number, beat: number) {
    const { me, intent } = this;
    const { pose } = intent;
    const pool = this.bath(scene);
    const rains = !pool && pelting(scene.sky) > 0.25;
    if (!this.spot) {
      const h = pool ?? (rains ? this.find(scene, (q) => (q.to ? -300 : scene.roofed(q.x, q.y) ? -100 : 60) - hypot(q.x - me.x, q.y - me.y) * 0.4) : null);
      this.spot = { haunt: h ?? { x: me.x, y: me.foot, kind: 'floor', wide: 20, roofed: false, wet: false, lush: 0 }, until: Infinity };
    }
    if (!this.reach(this.spot.haunt, 0.18, 26 + me.half * 0.5)) { if (this.pastime) this.pastime.until = max(this.pastime.until, scene.time + 9); return; }
    this.grime = max(0, this.grime - dt / 8);
    intent.face = null;
    // Mergulha o corpo, sacode, e alisa um lado de cada vez.
    const k = (beat * 0.24) % 1;
    if (k < 0.34) { pose.crouch = 0.9; pose.lie = pool ? 0.3 : 0.8; }
    else if (k < 0.6) { pose.shake = 0.9; pose.beat = 0.5 + sin(beat * 13) * 0.5; }
    else pose.preen = 1;
    if (!this.grime && this.pastime) { this.pastime.until = 0; this.itch = 0; }
  }

  /** Vai atrás de longe, sem chegar perto; olhado de frente, disfarça. */
  private shadow(t: Track, beat: number) {
    const { me, intent } = this;
    const { pose } = intent;
    const want = 92 + (me.being.id % 5) * 13 + me.half;
    const side = sign(me.x - t.x) || 1;
    const caught = t.eyes > 0.5 && t.gap < 210;
    if (t.gap > want + 26 && !caught) this.go(t.x + side * want, t.y, clamp((t.gap - want) / 220, 0.1, 0.65));
    else if (t.gap < want - 42) this.go(me.x + side * 60, me.y, 0.25);
    else {
      intent.to = null;
      if (caught) { intent.face = { x: me.x + side * 60, y: me.y + 12 }; if (sin(beat * 1.1) > 0) pose.preen = 1; else pose.crouch = 0.6; }
      else { pose.crouch = 0.3; pose.stretch = sin(beat * 0.8) > 0.3 ? 0.5 : 0; }
    }
  }

  /** O jeito que só ele tem: começa por acaso, e quanto mais repete, mais é dele. */
  private indulge(scene: Scene, dt: number, age: number) {
    const { me, intent } = this;
    const { being } = me;
    const { habits } = being;
    const { pose } = intent;
    const now = scene.time;
    if (!this.whimsy) {
      const night = scene.sky.phase !== 'day';
      const swims = SPECIES[being.kind].legs.swim === 'only';
      const odds = HABITS.map((h, i) => ((h === 'song' && !night) || (swims && (h === 'hop' || h === 'perch' || h === 'drum')) ? 0 : 0.04 + chance(being.seed & 0xffff, i, 71) ** 2 * 0.3 + (habits[h] ?? 0) * 1.8));
      let r = this.random() * odds.reduce((a, b) => a + b, 0);
      const what = HABITS[odds.findIndex((k) => (r -= k) < 0)] ?? 'pace';
      habits[what] = (habits[what] ?? 0) + 0.17 * (1 - (habits[what] ?? 0));
      // O canto de que gosta, ele escolhe uma vez só.
      if (what === 'perch' && being.nook?.room !== being.room) {
        const h = this.find(scene, (q) => (q.to ? -300 : q.kind === 'high' || q.kind === 'edge' ? 60 : 0) - hypot(q.x - me.x, q.y - me.y) * 0.3);
        if (h) being.nook = { room: being.room, x: h.x, y: h.y };
      }
      this.whimsy = { what, x: me.x, y: me.foot };
      this.side = me.facing;
    }
    const { what, x, y } = this.whimsy;
    const pulse = 0.8 + chance(being.seed & 0xffff, 5, 72) * 0.8;
    intent.to = null;
    intent.face = null;
    const turned = (f: number) => { intent.face = { x: me.x + f * 60, y: me.y }; };
    switch (what) {
      // Dá voltas em torno de si mesmo antes de deitar.
      case 'spin': if (age < 4.5) turned(floor(age * 3 * pulse) % 2 ? this.side : -this.side); else pose.lie = 0.9; break;
      // Vai e volta, sempre pelo mesmo caminho.
      case 'pace': {
        const f = floor((age * pulse) / 2.2) % 2 ? -1 : 1;
        if (abs(x + f * 34 - me.x) > 8) this.go(x + f * 34, y, 0.05);
        break;
      }
      case 'nod': { pose.crouch = sin(now * 5 * pulse) > 0 ? 0.55 : 0; pose.rear = pose.crouch ? 0 : 0.25; break; }
      // Encara o nada, imóvel.
      case 'stare': intent.face = { x: me.x + this.side * 90, y: me.y - 4 }; pose.stretch = 0.25; break;
      case 'drum': { const k = (now * pulse) % 2; if (k < 1.1) pose.scratch = k * 5 % 1 < 0.5 ? 1 : 0; break; }
      case 'perch': { const { nook } = being; if (nook?.room === being.room && age < 9 && !this.reach(nook, 0.15)) { if (this.pastime) this.pastime.until = max(this.pastime.until, now + 9); break; } intent.to = null; pose.lie = 0.45; break; }
      case 'song': {
        pose.rear = 0.5;
        pose.open = sin(now * 1.6 * pulse) > 0.5 ? 0.7 : 0;
        intent.face = { x: me.x + this.side * 50, y: me.y - 80 };
        if (this.random() < dt * 0.3) this.says ??= 'call';
        break;
      }
      case 'hop': if (this.random() < dt * 1.7 * pulse) this.skips = true; pose.beat = 0.5 + sin(now * 9) * 0.5; break;
    }
  }

  /** Aquele de quem ele andava atrás saiu: a curiosidade o leva junto? */
  protected tempted(who: Life): boolean {
    return this.intent.act === 'trail' && this.intent.who?.life === who && this.random() < this.me.being.temper.curious * 0.75;
  }
}
