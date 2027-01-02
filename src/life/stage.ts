import { legendary, snag } from '../relics';
import { precious } from '../items';
import { hypot } from '../fast';
import { Elements } from './elements';
import { mishap } from '../mishap';
import { Debris } from '../debris';
import { Dust } from '../dust';
import type { Nav, Leg, Legs } from '../nav';
import type { Lamp } from '../paint/room';
import { AIR, LEDGE, ROCK, T, WATER, type Terrain } from '../terrain';
import type { Site } from '../world/build';
import { chance } from '../world/random';
import { skyAt, DAY, type Sky } from '../world/sky';
import { orchardOf } from '../world/spots';
import type { Ink } from './ink';
import { GRIP, bears, hold, tether, type Tied } from './grip';
import { Ground, type Peer, type Realm } from './ground';
import type { Call, Clutch, Haunt, Life, Thing } from './life';
import { Shots } from './shots';
import type { Screen } from '../screen';
import type { Zone } from './rig';
import { beside, type Box } from './mold';
import { SPECIES } from './species';

/** O que se ouve, se sente e se vê de um acontecimento. Nos testes, nada disso existe. */
export interface Fx {
  /** `carries`: ouve-se da sala inteira, cada vez mais baixo com a distância. */
  sound(name: string, x: number, y: number, volume?: number, rate?: number, carries?: boolean, fixed?: boolean): void;
  shake(amount: number, x: number, y: number): void;
  /** A pausa curta do golpe certeiro; `by` é quem bateu e quem levou. */
  pause(seconds: number, a: Life | null, b: Life | null): void;
}
export const MUTE: Fx = { sound: () => {}, shake: () => {}, pause: () => {} };

/** Alguém com corpo de verdade, na sala em que o jogador está. */
export interface Dweller extends Peer, Omit<Tied, 'mode' | 'vx' | 'vy'> {
  /** Saiu da sala: diz se ainda há corpo para ver passar. */
  depart?(out: Outward, behind?: Dweller): boolean;
  /** Mais um passo de quem está saindo; falso quando já passou inteiro. */
  pass?(dt: number): boolean;
  /** Acabou de chegar por uma passagem: o corpo entra aos poucos. */
  emerge?(out: Outward): void;
  voiceAt(): { x: number; y: number };
  step(dt: number): void;
  draw(screen: Screen, ink: Ink): void;
  /** A arma dele, para quem está na frente: `id` muda a cada arremesso. */
  readonly menace: Threat | null;
  /** Um tranco de quem esbarrou nele. */
  nudge(dv: number): void;
  bind?(seconds: number): void;
  /** De onde sai a pega dele, e até onde o braço ou o pescoço estica sem puxar. */
  readonly arm: { x: number; y: number; long: number };
  /** Em quem se esbarra: a caixa do corpo, se ele barrar a passagem. */
  readonly wall: { x0: number; x1: number; y0: number; y1: number } | null;
  readonly lightsOn: readonly { x: number; y: number; r: number; power: number; color: number }[];
}

export interface Threat { state: 'held' | 'aiming' | 'stabbing' | 'flying' | 'away'; x: number; y: number; angle: number; id: object }

export interface Lit { open: Float32Array; lamps: readonly Lamp[] }

const { abs, floor, max, min } = Math;

/** O lado de fora de uma passagem: a direção, a linha em que a sala acaba e a própria passagem. */
export interface Outward { x: number; y: number; edge: number; at: { x: number; y: number } }

export class Stage extends Ground<Dweller> {
  readonly land: Terrain;
  readonly nav: Nav;
  readonly dust = new Dust();
  readonly debris = new Debris();
  readonly shots = new Shots();
  sky: Sky;
  ticks = 0;
  /** Quantas buscas de caminho ainda cabem agora. */
  private searches = 2;
  private vain = new Map<string, number>();
  private glows: { x: number; y: number; r: number; power: number }[] = [];

  constructor(readonly site: Site, time: number, readonly seed: number, public fx: Fx = MUTE, realm: Realm | null = null, readonly lit: Lit | null = null) {
    super(time, realm);
    this.land = site.land;
    this.nav = site.nav;
    this.dust.land = site.land;
    this.sky = skyAt(site.plan.region, time / DAY, seed);
    // Os lugares são contados com a água na altura de costume; depois ela sobe ou desce até onde está hoje.
    if (this.land.tide(0)) this.nav.soak();
    this.haunts = hauntsOf(site, lit?.lamps ?? []);
    this.tide();
    if (!realm) this.fruits = orchardOf(site.plan.id);
  }

  get id() { return this.site.plan.id; }
  /** Quem já saiu da sala, mas cujo corpo ainda está passando: só se vê. */
  leaving: Dweller[] = [];
  protected fade(who: Dweller, by: Haunt, behind?: Dweller) { if (who.depart?.(this.outward(by), behind)) this.leaving.push(who); }
  /** Para que lado fica o lado de fora de uma passagem. */
  outward(by: Haunt): Outward {
    const { width, height } = this.land;
    if (by.kind === 'burrow') {
      const hole = this.site.burrows.find((b) => b.to === by.to && abs(b.x - by.x) < 20);
      return { x: hole?.side ?? 0, y: 0, edge: by.x + (hole?.side ?? 0) * 10, at: by };
    }
    if (by.x < 10) return { x: -1, y: 0, edge: 0, at: by };
    if (by.x > width - 10) return { x: 1, y: 0, edge: width, at: by };
    return by.y < height / 2 ? { x: 0, y: -1, edge: 0, at: by } : { x: 0, y: 1, edge: height, at: by };
  }
  /** Raios e pedras que se soltam. */
  readonly elements = new Elements();

  protected voiced({ from }: Call) {
    const voice = SPECIES[from.badge.kind].voice!;
    const at = (from as Dweller).voiceAt();
    this.dust.ring(at.x, at.y, 0, '#ffffff', 9, 0.32);
    this.fx.sound(voice.name, at.x, at.y, 0.42 * voice.loud, voice.rate, false, true);
  }

  private tide() {
    const { land } = this;
    if (land.base < 0) return;
    const was = this.line;
    if (land.tide(this.sky.rise)) this.nav.soak();
    if (land.line !== was) this.soak(land.base, land.line);
  }

  // ------------------------------------------------------------------ o que os vivos perguntam

  light(x: number, y: number): number {
    let sum = this.ambient(x, y);
    for (const l of this.glows) sum += l.power * max(0, 1 - hypot(l.x - x, l.y - y) / l.r);
    return min(1, sum);
  }
  /** A luz do lugar, sem contar a que alguém carrega. `lamps` é quanto pesam os lampiões e o que brilha por ali. */
  ambient(x: number, y: number, lamps = 1): number {
    const { land, lit, sky } = this;
    const [c, r] = [max(0, min(land.cols - 1, floor(x / T))), max(0, min(land.rows - 1, floor(y / T)))];
    const i = r * land.cols + c;
    let sum = (lit ? lit.open[i]! : this.site.back[i] ? 0.12 : 1) * sky.day + 0.06;
    for (const l of lit?.lamps ?? []) sum += lamps * l.power * max(0, 1 - hypot(l.x - x, l.y - y) / l.r);
    return min(1, sum);
  }

  roofed(x: number, y: number): boolean {
    return covered(this.land, x, y);
  }

  clear(ax: number, ay: number, bx: number, by: number): boolean {
    const [dx, dy] = [bx - ax, by - ay];
    const n = Math.ceil(hypot(dx, dy) / 7);
    for (let i = 1; i < n; i++) if (this.land.solid(ax + (dx * i) / n, ay + (dy * i) / n)) return false;
    return true;
  }

  /** Um caminho, se ainda couber uma busca neste passo. */
  path(from: { x: number; y: number }, to: { x: number; y: number }, legs: Legs, shun?: readonly { x: number; y: number }[]): { legs: Leg[]; whole: boolean } | null | undefined {
    if (this.searches < 1) return undefined;
    this.searches--;
    // Aonde não se chega não se procura com a mesma vontade de novo.
    const key = `${legs.jump}:${legs.tall}:${legs.swim}:${this.nav.tile(to.x, to.y) >> 2}`;
    const failed = (this.vain.get(key) ?? -99) > this.time - 8;
    const found = this.nav.path(from, to, legs, failed ? 500 : 4200, shun);
    if (!found?.whole) this.vain.set(key, this.time);
    return found;
  }

  protected opened(c: Clutch) {
    this.fx.sound('crack', c.x, c.y, 0.3, 1.5);
    for (const [i, color] of SPECIES[c.kind].tone(c.coat).entries()) this.dust.spark(c.x + i * 6 - 3, c.y - 4, 7, 60, -Math.PI / 2, 1.4, color);
  }

  /** Tudo em que uma lança pode pegar, e de quem é cada pedaço. */
  targets(except: Life, near: Box | null): { boxes: Zone[]; whose: Dweller[] } {
    const boxes: Zone[] = [];
    const whose: Dweller[] = [];
    if (!near) return { boxes, whose };
    for (const l of this.lives) {
      if (l === except || l.dead || l === except.steed || l.rules?.(except.badge.kind)) continue;
      // O ponto fraco vem antes: quando os dois se sobrepõem, vale ele.
      const zones = l.zones(near);
      for (const z of zones) if (z.part === 'head') { boxes.push(z); whose.push(l); }
      for (const z of zones) if (z.part !== 'head') { boxes.push(z); whose.push(l); }
    }
    return { boxes, whose };
  }

  // ------------------------------------------------------------------ o passo

  /** `dt` em segundos de jogo. */
  step(dt: number) {
    this.ticks++;
    this.wither(dt);
    this.time += dt;
    if (this.ticks % 4 === 0) this.searches = min(3, this.searches + 1);
    if (this.ticks % 12 === 0) {
      this.sky = skyAt(this.site.plan.region, this.time / DAY, this.seed);
      this.tide();
      // Com a terra tremendo, quem está pendurado pode cair.
      if (this.frights() || this.sky.tremor > 0.3) for (const l of this.lives) if ((l.mode === 'cling' || l.mode === 'climb') && this.random() < this.sky.tremor * 0.12) l.hoist();
      this.glows.length = 0;
      for (const l of this.lives) for (const g of l.lightsOn) this.glows.push(g);
    }
    this.elements.step(this, dt);
    if (this.ticks % 240 === 0) this.sprout(dt * 240);
    if (this.ticks % 1200 === 0) this.census(dt * 1200);
    if (this.calls.length && this.calls[0]!.at < this.time - 1.4) this.calls.shift();
    if (this.ticks % 60 === 0) this.incubate();
    for (const l of [...this.lives]) {
      try { l.step(dt); } catch (error) { mishap(error); }
    }
    if (this.leaving.length) this.leaving = this.leaving.filter((l) => l.pass!(dt));
    if (this.ties.length) { this.wrestle(dt); this.haul(); }
    this.astride();
    if (this.shots.list.length) this.shots.step(dt, this.land, this.dust, (s) => this.struck(s), (name, x, y, volume) => this.fx.sound(name, x, y, volume));
    for (const t of this.things) this.settle(t, dt);
  }

  /** Quem segura e quem é segurado se levam um ao outro, cada um na medida do seu peso. */
  private haul() {
    for (const t of [...this.ties]) {
      const { by, who } = t;
      const { arm } = by;
      const at = hold(who, arm);
      const [dx, dy] = [abs(at.x - arm.x), at.y - arm.y];
      // Leve, sai do chão na boca de quem o pegou; pesado, só se quem segura estiver acima e aguentar.
      if (who.mode === 'ground' && dy > arm.long * 0.5 && ((who.mass < by.mass * GRIP.lift && by.mode !== 'fly' && dy > arm.long) || (dy > 14 + arm.long && dy > dx * 0.5 && bears(by.mode, by.mass, who.mass)))) who.hoist();
      // Agarrado à parede, só aguenta até certo peso: dali em diante, cai junto.
      for (const [a, b] of [[by, who], [who, by]] as const) if ((a.mode === 'climb' || a.mode === 'cling') && b.mode === 'air' && !bears(a.mode, a.mass, b.mass)) a.hoist();
      const over = tether(by, who, arm, at, arm.long);
      t.taut += ((over > 0.02 ? 1 : 0) - t.taut) * 0.06;
      if (over > GRIP.tear) this.release(by);
    }
  }

  private struck(s: { x: number; y: number; r: number; from: Life | null; age: number }): Life | null {
    for (const l of this.lives) {
      if (l === s.from || l.dead || (s.from && l === s.from.steed) || abs(l.x - s.x) > l.half + 60 + s.r || abs(l.y - s.y) > l.tall + 40 + s.r) continue;
      if (s.from?.spare?.(l)) continue;
      for (const z of l.zones(beside(s.x, s.y, s.r))) if (s.x > z.x0 - s.r && s.x < z.x1 + s.r && s.y > z.y0 - s.r && s.y < z.y1 + s.r) return l;
    }
    return null;
  }

  /** A haste real continua sendo o mesmo item enquanto acompanha a ferida. */
  pin(lance: { shaft: string; tip: string }, target: Dweller, at: { x: number; y: number; angle: number }, by: number, hurt: number) {
    const { angle } = at;
    const back = legendary(lance.shaft) ? 18 : 13;
    const x = at.x - back * Math.cos(angle), y = at.y - back * Math.sin(angle);
    const t = this.drop({ type: 'spear', ...lance }, x, y, 0, 0, by);
    t.angle = angle;
    t.pin = { id: target.badge.id, dx: x - target.x, dy: y - target.y, until: this.time + snag(hurt) };
    if (!target.dead) target.being.snaggedUntil = Math.max(target.being.snaggedUntil ?? 0,t.pin.until);
  }

  private settle(t: Thing, dt: number) {
    t.age += dt;
    if (t.pin) {
      const pin = t.pin;
      const l = this.lives.find(o => o.badge.id === pin.id);
      if (l && !l.dead && this.time < pin.until) {
        t.x = l.x + pin.dx;
        t.y = l.y + pin.dy;
        return;
      }
      t.pin = undefined;
      t.still = false;
      t.vx = -Math.cos(t.angle) * 32;
      t.vy = -34;
      if (this.land.solid(t.x, t.y)) Object.assign(t, this.landing(t.x, t.y));
    }
    if (t.still) return;
    // A alma não cai: desce devagar, como uma brasa, até um lugar a que se chega.
    if (precious(t.item)) {
      const to = (t.goal ??= this.safePlace(t.item, t.x, t.y));
      const [dx, dy] = [to.x - t.x, to.y - t.y];
      const d = hypot(dx, dy);
      const k = min(1, (min(90, 14 + d * 0.9) * dt) / (d || 1));
      t.x += dx * k;
      t.y += dy * k;
      if (d < 1) { [t.x, t.y] = [to.x, to.y]; t.still = true; t.goal = undefined; }
      return;
    }
    const { land } = this;
    const wet = land.water(t.x, t.y) !== null;
    t.vy = min(t.vy + (wet ? 90 : 640) * dt, wet ? 26 : 400);
    if (wet) t.vx *= Math.exp(-3 * dt);
    const to = t.x + t.vx * dt;
    const from = t.y;
    t.x = land.slide(t.x, to, 3, t.y, 5, 3);
    if (t.x !== to) t.vx *= -0.3;
    t.y += t.vy * dt;
    t.angle += (t.item.type === 'spear' ? t.vx / 14 : t.vx / 9) * dt;
    const y = t.vy > 0 ? land.floor(t.x, 1, from - 0.5, t.y) : null;
    if (y === null) return;
    t.y = y;
    if (t.vy > 100) { t.vy *= -0.32; t.vx *= 0.5; return; }
    t.vx = t.vy = 0;
    t.angle = 0;
    t.still = t.stuck = true;
  }

  /** Tudo o que os vivos levam aceso. */
  lights(add: (x: number, y: number, r: number, power: number, color: readonly [number, number, number]) => void) {
    for (const list of [this.lives, this.leaving]) for (const l of list) for (const g of l.lightsOn) add(g.x, g.y, g.r, g.power, [(g.color & 255) / 210, ((g.color >> 8) & 255) / 210, ((g.color >> 16) & 255) / 210]);
    this.shots.lights((x, y, r, c) => add(x, y, r, 0.7, c));
  }
}

function covered(land: Terrain, x: number, y: number) {
  const c = floor(x / T);
  for (let r = floor(y / T) - 1; r >= 0; r--) if (land.at(c, r) !== AIR && land.at(c, r) !== LEDGE) return true;
  return false;
}

/** Os lugares de uma sala: onde deitar, onde se esconder, por onde sair, onde beber. */
export function hauntsOf(site: Site, lamps: readonly Lamp[]): Haunt[] {
  const { land, doors, burrows, floors, hollows } = site;
  const { cols, rows } = land;
  const out: Omit<Haunt, 'lush' | 'roofed' | 'wet'>[] = [];
  for (const d of doors) {
    if (d.side === 'left' || d.side === 'right') out.push({ kind: 'door', to: d.to, wide: d.size * T, x: d.side === 'left' ? 6 : land.width - 6, y: d.at * T });
    else out.push({ kind: 'door', to: d.to, wide: d.size * T, x: (d.at + 0.5) * T, y: d.side === 'up' ? 14 : land.height - 4 });
  }
  for (const b of burrows) out.push({ kind: 'burrow', to: b.to, wide: 16, x: b.x, y: b.y });
  for (const h of hollows) out.push({ kind: 'hollow', wide: h.wide, x: h.x, y: h.y });
  // Os trechos planos, um ponto a cada tantos passos; o terço de cima da sala é o alto.
  let count = 0;
  for (const f of floors) {
    if (f.wide < 24 || count > 46) continue;
    const n = max(1, Math.round(f.wide / 130));
    for (let k = 0; k < n; k++) {
      const x = f.x - f.wide / 2 + (f.wide * (k + 0.5)) / n;
      out.push({ kind: f.y < land.height * 0.36 ? 'high' : 'floor', wide: f.wide / n, x, y: f.y });
      count++;
    }
    // Beira d'água ou de um buraco.
    for (const s of [-1, 1]) {
      const c = floor((f.x + (s * f.wide) / 2) / T) + (s > 0 ? 1 : -1);
      const r = floor(f.y / T);
      if (c < 0 || c >= cols) continue;
      if (land.at(c, r) === AIR && land.at(c, r + 2) === AIR) out.push({ kind: 'edge', wide: 16, x: f.x + s * (f.wide / 2 - 6), y: f.y });
    }
  }
  for (let c = 4; c < cols; c += 9) for (let r = 0; r < rows; r++) {
    const i = r * cols + c;
    if (land.flood[i] === WATER && (r === 0 || !land.flood[i - cols])) {
      let deep = 0;
      while (r + deep < rows && land.flood[i + deep * cols] === WATER && land.tiles[i + deep * cols] !== ROCK) deep++;
      out.push({ kind: 'water', wide: 30, x: (c + 0.5) * T, y: r * T + 9 });
      if (deep >= 5) out.push({ kind: 'deep', wide: 30, x: (c + 0.5) * T, y: (r + deep * 0.55) * T });
      if (deep >= 11) out.push({ kind: 'deep', wide: 30, x: (c + 0.5) * T, y: (r + deep - 3) * T });
      r += deep;
    }
  }
  for (let c = 5; c < cols; c += 13) for (let r = 1; r < rows - 6; r++) {
    if (land.at(c, r - 1) !== ROCK || land.at(c, r) !== AIR) continue;
    let free = 0;
    while (free < 7 && land.at(c, r + free) === AIR && !land.flood[(r + free) * cols + c]) free++;
    if (free >= 6) out.push({ kind: 'roof', wide: 24, x: (c + 0.5) * T, y: r * T + 6 });
  }
  // Os fogos: o da vila e os dos acampamentos.
  for (const [mark, dx] of [['hearth', 0], ['camp', 24]] as const) { const m = site.marks.get(mark); if (m) out.push({ kind: 'lamp', wide: 40, x: m.x + dx, y: m.y, hot: true }); }
  for (const l of lamps) if (out.length < 170) {
    const y = land.floor(l.x, 0, l.y - 4, l.y + 90);
    if (y !== null) out.push({ kind: 'lamp', wide: 30, x: l.x, y });
  }
  // Cada canto tem o seu tanto de pasto.
  return out.map((h) => ({ ...h, roofed: covered(land, h.x, h.y - 4), wet: land.water(h.x, h.y - 6) !== null, lush: h.to ? 0 : 0.45 + chance(floor(h.x), floor(h.y), 21) * 0.55 }));
}
