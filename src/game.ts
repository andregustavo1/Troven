import { precious } from './items';
import { setGrit } from './dust';
import { Diary } from './diary';
import { Forge } from './forge';
import type { Bed, Mix } from './ambience';
import { mishap } from './mishap';
import type { RegionKey } from './world/atlas';
import { drawItem, lift } from './goods';
import { born, type Being } from './life/being';
import { Hero, IDLE, type Pad } from './life/hero';
import { Ink } from './life/ink';
import type { Haunt, Life } from './life/life';
import { isFood } from './items';
import { reserveOf } from './life/hunger';
import { SPECIES } from './life/species';
import type { Fx, Stage } from './life/stage';
import { PACE } from './pace';
import { Sway, drawPlant, shine } from './paint/fruit';
import { FRUITS } from './world/fruits';
import { turnOf } from './paint/season';
import { DAY } from './world/sky';
import { pack } from './paint/surface';
import { Scenery, type Scene } from './scenery';
import { RIM, Screen } from './screen';
import { meet } from './stats';
import { SOULS } from './souls';
import { drawBones, drawClutch } from './traces';
import { TUNING } from './player';
import { plan } from './world/atlas';
import { fade } from './fade';
import { World } from './world/ecology';
import { exitsOf, roomFor } from './world/spots';

/** Um som pedido pelo jogo, já com o volume de quem está longe; devolve como interrompê-lo. */
export type Ears = (name: string, options: { volume: number; rate: number; pan: number; fixed?: boolean }) => () => void;

/** Passos fixos de tempo real, e quanto o jogo anda em cada um. */
export const TICK = 1 / 120;
export const STEP = TICK * PACE;
/** Segundos para a tela escurecer numa passagem, e para voltar a clarear. */
const SHUT = 0.14, OPEN = 0.26;
/** Caído, até a tela se fechar em volta dele; e quanto ela leva para fechar. */
const FALLEN = 1.7, CLOSE = 0.6, WAKE = 0.9;
/** Quanto do que está embaixo da sala ainda se vê, para os botões não cobrirem os pés dele. */
const BELOW = 26;
/** Onde o do jogador começa. */
export const START = 'vi1';
/** Salas em que os pinguins vivem ou acampam. */
const havens = (id: string) => { const { region, has } = plan(id); return id === START || region === 'village' || has?.some((h) => h === 'camp' || h === 'treehouse' || h === 'oasis' || h === 'balloon') || false; };

const { abs, cos, exp, hypot, max, min, round, sin } = Math;
const clamp = (v: number, lo: number, hi: number) => max(lo, min(hi, v));
const rgb = (c: number): [number, number, number] => [(c & 255) / 210, ((c >> 8) & 255) / 210, ((c >> 16) & 255) / 210];

/**
 * O jogo, sem a página em volta: o mundo, o pinguim de quem joga, a sala em que ele está e a câmera. Quem o usa diz os
 * botões de cada passo e pede os quadros.
 */
export class Game implements Fx {
  readonly screen = new Screen();
  readonly scenery = new Scenery();
  readonly hero: Hero;
  stage!: Stage;
  scene!: Scene;
  /** Congela a ação por um instante nos golpes fortes, para dar peso. */
  private freeze = 0;
  private quake = 0;
  private jolt = 0;
  /** O que a tela está fazendo: jogando, fechando ou abrindo. */
  private phase: 'play' | 'shut' | 'open' = 'play';
  private veil = 0;
  private iris = false;
  private fallen = 0;
  private cam = { x: 0, y: 0, lead: 0, peek: 0 };
  private idle = 0;
  private ink = new Ink();
  private sway = new Sway();
  /** O quanto cada cipó, pano e alga do cenário foi empurrado por quem passou. */
  private stirred: { at: number; speed: number }[] = [];
  private forge: Forge | null = null;
  private stopAim: (() => void) | null = null;
  /** As ondas de quem mexeu na água há pouco. */
  private ripples: { x: number; age: number; force: number }[] = [];

  readonly diary: Diary;
  constructor(readonly world: World, private ears: Ears = () => () => {}) {
    const being = world.beings.get(world.hero) ?? this.settle();
    this.hero = new Hero(being);
    this.hero.stats = world.stats;
    this.diary = new Diary(world,this.hero,rate=>this.ears('flap',{volume:0.48,rate,pan:0}));
    const born1 = !world.known.size;
    this.open(being.room);
    if (born1 || Number.isNaN(being.x)) this.lay(this.cradle());
    // O terreno pode ter mudado de uma versão para outra: quem ficaria dentro da pedra acorda num canto livre.
    else if (this.stage.land.solid(being.x, being.y - 4) || this.stage.land.solid(being.x, being.y - 18)) this.lay(this.nook());
    else {
      this.hero.enter(this.stage, being.x, being.y);
      if (being.died !== null) this.wake();
    }
    this.aim(true);
    this.phase = 'open';
    this.iris = true;
    this.veil = 1;
  }

  /** O indivíduo de quem joga: um pinguim como os outros. Nascer dele não mexe em mais ninguém. */
  private settle(): Being {
    const { world } = this;
    const being = born({ id: world.next(), kind: 'penguin', seed: world.seed ^ 0x2f1b, room: START, role: 'hero', size: 1 });
    being.temper = { ...SPECIES.penguin.temper };
    being.size = being.prime = 1;
    being.tough = being.force = being.swift = being.heft = 1;
    being.life = SPECIES.penguin.life;
    being.scars = [];
    being.trait = null;
    being.fuel = reserveOf(being) * 0.72;
    world.beings.set(being.id, being);
    world.hero = being.id;
    return being;
  }
  /** Onde ele acorda pela primeira vez: na vila, entre os seus, e fora do alcance de quem caça por ali. */
  private cradle(): { x: number; y: number } {
    const { stage } = this;
    const kin = stage.lives.filter((l) => !l.dead && l !== this.hero && l.badge.kind === 'penguin');
    const wild = stage.lives.filter((l) => !l.dead && l.badge.kind !== 'penguin' && SPECIES[l.badge.kind].attacks.length);
    const score = (h: Haunt) => kin.reduce((s, l) => { const d = hypot(l.x - h.x, l.y - h.y); return s + (d < 26 ? -0.8 : max(0, 1 - d / 170)); }, 0) - wild.reduce((s, l) => s + max(0, 1.6 - hypot(l.x - h.x, l.y - h.y) / 150), 0) * 1.5;
    const list = roomFor(SPECIES.penguin.legs, stage.id).filter((h) => !h.to && !h.wet && (h.kind === 'floor' || h.kind === 'lamp' || h.kind === 'hollow'));
    return list.sort((a, b) => score(b) - score(a))[0] ?? this.nook();
  }
  /** Um canto bom para acordar: uma toca, se houver, longe de quem caça pinguim. */
  private nook(): { x: number; y: number } {
    const { stage } = this;
    const list = roomFor(SPECIES.penguin.legs, stage.id);
    const score = (h: Haunt) => {
      let s = (h.kind === 'hollow' ? 2.2 : h.kind === 'lamp' ? 1 : h.kind === 'floor' ? 0.6 : h.kind === 'high' ? 0.3 : -5) + (h.roofed ? 0.5 : 0) - (h.wet ? 3 : 0);
      for (const l of stage.lives) if (!l.dead && SPECIES[l.badge.kind].attacks.length && l.bulk > 0.7) s -= max(0, 1.6 - hypot(l.x - h.x, l.y - h.y) / 150);
      return s;
    };
    const best = [...list].sort((a, b) => score(b) - score(a))[0];
    return best ?? { x: stage.land.width / 2, y: stage.land.height / 2 };
  }
  private lay({ x, y }: { x: number; y: number }) {
    const { hero, stage } = this;
    hero.enter(stage, x, y);
    hero.waking = 2.4;
  }

  /** Outra sala passa a ser a de agora. */
  private open(id: string) {
    this.scenery.turn = turnOf(this.world.time / DAY);
    const scene = (this.scene = this.scenery.get(id));
    const { site, pic } = scene;
    this.stage = this.world.open(site, this, { open: pic.open, lamps: pic.lamps });
    const altar = site.marks.get('forge');
    this.forge = altar ? new Forge(this.world.forge, this.stage, altar) : null;
    this.hero.bench = this.forge;
    this.world.known.add(id);
    this.screen.enter(site, pic);
    setGrit([hex(pic.theme.rock[4]!), hex(pic.theme.rock[3]!)]);
    this.sway = new Sway();
    this.stirred = scene.pic.props.map(() => ({ at: 0, speed: 0 }));
    this.ripples = [];
  }

  // ------------------------------------------------------------------ o tempo

  /** Um passo de tempo real. */
  step(pad: Pad = IDLE) {
    if (this.freeze > 0) {
      this.freeze -= STEP;
      // Apertos no meio da pausa não se perdem.
      this.hold(pad);
      return;
    }
    const { hero, stage, world } = this;
    // Relógio único para a sala, a física, as partículas e os vizinhos.
    const dt = STEP * (hero.dead ? 1 : 1 - 0.67 * min(1, hero.gifts.slow / 0.17));
    this.quake = max(0, this.quake - dt);
    if (!this.quake) this.jolt = 0;
    hero.pad = this.phase === 'shut' ? IDLE : this.join(pad);
    stage.step(dt);
    stage.dust.update(dt);
    stage.debris.update(dt, stage.land);
    this.forge?.step(dt, hero);
    if(hero.dead)this.diary.close();
    else this.diary.discover();
    world.step(stage.time, 1);
    this.jot();
    this.stir();
    this.sway.update(dt, stage.fruits, stage.lives);
    this.brush();
    // A terra tremendo se sente na sala inteira.
    const { tremor } = stage.sky;
    if (tremor > 0.05) {
      this.quake = max(this.quake, 0.05);
      this.jolt = max(this.jolt, tremor > 0.55 ? 2 : 1);
      if (stage.ticks % 90 === 0) this.ears('rumble', { volume: 0.35 + tremor * 0.6, rate: 0.8 + (stage.ticks % 7) * 0.03, pan: 0 });
      if (stage.ticks % 14 === 0) { const x = screenX(this.screen, stage.ticks); const y = stage.land.ceiling(x, 0, this.screen.y + 80, this.screen.y - 40); if (y !== null) stage.dust.spark(x, y + 2, 2, 24, Math.PI / 2, 0.4); }
    }
    this.aim(false);
    if (hero.combat.aiming && !this.stopAim) this.stopAim = this.ears('aim', { volume: 1, rate: 1.4, pan: 0 });
    else if (!hero.combat.aiming) this.hush();

    if (this.phase === 'open') { this.veil = max(0, this.veil - STEP / (this.iris ? WAKE : OPEN)); if (!this.veil) this.phase = 'play'; }
    if (hero.dead) {
      this.fallen += STEP;
      if (this.fallen > FALLEN && this.phase !== 'shut') { this.phase = 'shut'; this.iris = true; }
    } else if (world.gate && this.phase !== 'shut') { this.phase = 'shut'; this.iris = false; }
    if (this.phase === 'shut') {
      this.veil = min(1, this.veil + STEP / (this.iris ? CLOSE : SHUT));
      if (this.veil < 1) return;
      if (hero.dead) this.wake();
      else this.cross(world.gate!);
      this.phase = 'open';
    }
  }
  /** Anota no caderno dele o tempo, o caminho e quem apareceu na tela. */
  private jot() {
    const { world: { stats }, hero, stage, screen } = this;
    if (hero.dead || hero.absent) return;
    stats.time += TICK;
    stats.life += TICK;
    stats.best = max(stats.best, stats.life);
    const step = hypot(hero.vx, hero.vy) * STEP;
    if (hero.player.grounded || hero.player.climbing || hero.player.swimming) stats.walked += step;
    if (stage.ticks % 30 || this.phase === 'shut') return;
    for (const l of stage.lives) if (l !== hero && l.hidden < 0.6 && !stats.met.has(l.being.id) && screen.sees(l.x, l.y, -4) && (stage.light(l.x, l.y) > 0.14 || hypot(l.x - hero.x, l.y - hero.y) < 70)) meet(stats, l.being);
  }
  /** Interrompe o rangido da lança sendo puxada, se estiver tocando. */
  hush() {
    this.stopAim?.();
    this.stopAim = null;
  }

  private kept: Partial<Pad> | null = null;
  private hold(pad: Pad) {
    const { jumpPressed, attackPressed, attackReleased, parryPressed } = pad;
    if (!(jumpPressed || attackPressed || attackReleased || parryPressed)) return;
    const k = this.kept ?? {};
    this.kept = { jumpPressed: k.jumpPressed || jumpPressed, attackPressed: k.attackPressed || attackPressed, attackReleased: k.attackReleased || attackReleased, parryPressed: k.parryPressed || parryPressed };
  }
  private join(pad: Pad): Pad {
    const { kept } = this;
    if (!kept) return pad;
    this.kept = null;
    return { ...pad, jumpPressed: pad.jumpPressed || !!kept.jumpPressed, attackPressed: pad.attackPressed || !!kept.attackPressed, attackReleased: pad.attackReleased || !!kept.attackReleased, parryPressed: pad.parryPressed || !!kept.parryPressed };
  }

  // ------------------------------------------------------------------ de uma sala para outra

  private cross(gate: Haunt) {
    const { world, hero } = this;
    const from = this.stage.id;
    const { player } = hero;
    const { vx, vy, facing } = player;
    const [dx, dy] = [player.x - gate.x, player.y - gate.y];
    const climbing = player.climbing;
    const height0 = this.stage.land.height;
    world.gate = null;
    this.open(gate.to!);
    const { stage } = this;
    const { land } = stage;
    const door = stage.haunts.find((h) => h.to === from && h.kind === gate.kind) ?? stage.haunts.find((h) => h.to === from) ?? stage.haunts[0]!;
    if (gate.kind === 'burrow' || door.kind === 'burrow') {
      const hole = this.scene.site.burrows.find((b) => b.to === from);
      hero.enter(stage, door.x, door.y, { facing: hole ? (-hole.side as 1 | -1) : facing });
    } else if (door.x < 10 || door.x > land.width - 10) {
      const side = door.x < 10 ? 1 : -1;
      const y = door.y + clamp(dy, -door.wide + TUNING.solidHeight + 2, 0);
      hero.enter(stage, door.x + side * 5, y, { vx: vx * side > 0 ? vx : 0, vy: y < door.y ? vy : 0, facing: side });
    } else {
      const x = door.x + clamp(dx, -13, 13);
      const down = gate.y > height0 - 10;
      hero.enter(stage, x, down ? 32 : land.height - 6, { vx: vx * 0.5, vy: down ? max(0, vy) : -90, facing });
      // Quem sobe chega segurando o cipó; quem caiu continua caindo.
      if (!down || climbing) player.cling(land);
    }
    world.join(hero);
    this.aim(true);
    this.prepare(door);
  }
  /** Adianta as salas para onde dá para ir, as mais perto primeiro. */
  private prepare(at: { x: number; y: number }) {
    const doors = this.stage.haunts.filter((h) => h.to).sort((a, b) => hypot(a.x - at.x, a.y - at.y) - hypot(b.x - at.x, b.y - at.y));
    this.scenery.ahead([...new Set(doors.map((h) => h.to!))]);
  }
  /** Tempo que sobra no quadro: pinta mais um pedaço das vizinhas. */
  spare(ms: number) {
    if (this.phase === 'play' && !this.freeze) this.scenery.work(ms);
  }

  /** Caiu: o mesmo indivíduo acorda no território de pinguins mais perto que já conhece; o que levava ficou onde caiu. */
  private wake() {
    const { world, hero, stage } = this;
    const { being } = hero;
    const from = stage.id;
    if (being.flesh > 0) {
      const list = world.bones.get(from) ?? [];
      list.push({ x: round(hero.x), y: round(hero.foot), kind: 'penguin', size: 1, at: stage.time });
      world.bones.set(from, list.slice(-12));
    }
    this.fallen = 0;
    world.gate = null;
    hero.rise();
    this.open(this.haven(from));
    this.lay(this.nook());
    this.aim(true);
    this.prepare(hero);
    this.sound('revive', hero.x, hero.y);
  }
  /** O território de pinguins conhecido a menos salas daqui. */
  haven(from: string): string {
    const { known } = this.world;
    const seen = new Set([from]);
    const line = [from];
    for (const id of line) {
      if (known.has(id) && havens(id)) return id;
      for (const to of exitsOf(SPECIES.penguin.legs, id)) if (!seen.has(to)) { seen.add(to); line.push(to); }
    }
    return START;
  }

  // ------------------------------------------------------------------ o que se ouve e se sente

  sound(name: string, x: number, y: number, volume = 1, rate = 1, carries = false, fixed = false) {
    const { screen, hero } = this;
    const [cx, cy] = [screen.x + screen.width / 2, screen.y + screen.height / 2];
    // Fora da tela, o som some com a distância.
    const far = max(0, abs(x - cx) - screen.width / 2, (abs(y - cy) - screen.height / 2) * 1.2);
    const loud = volume * (hero.gifts.busy && (x !== hero.x || y !== hero.y) ? 0.22 : 1) * fade(far, carries) * (hero.player.submerged ? 0.6 : 1);
    if (loud < 0.03) return;
    this.ears(name, { volume: loud, fixed, rate: !fixed && hero.player.submerged ? rate * 0.82 : rate, pan: clamp((x - cx) / screen.width, -1, 1) * 1.1 });
  }
  shake(amount: number, x: number, y: number) {
    const near = clamp(1.25 - hypot(x - this.hero.x, y - this.hero.y) / 260, 0, 1);
    if (amount * near < 0.2) return;
    this.quake = max(this.quake, min(0.5, amount * near * 0.08));
    this.jolt = max(this.jolt, amount * near > 2 ? 2 : 1);
  }
  pause(seconds: number, a: Life | null, b: Life | null) {
    if (a === this.hero || b === this.hero) this.freeze = max(this.freeze, seconds);
  }

  // ------------------------------------------------------------------ a câmera

  /** Vai atrás dele, um pouco adiantada para onde ele corre. */
  private aim(snap: boolean) {
    const { cam, hero, screen, stage } = this;
    const { player } = hero;
    if (!hero.absent) {
      const lead = clamp(player.vx * 0.26 + player.facing * 14, -58, 58);
      cam.lead += (lead - cam.lead) * (snap ? 1 : 1 - exp(-2.2 * STEP));
      // Parado, segurar para cima ou para baixo espia.
      const { aimY } = hero.pad;
      this.idle = player.grounded && abs(player.vx) < 4 && abs(aimY) > 0.8 && !hero.combat.aiming ? this.idle + STEP : 0;
      // Diante da forja, a câmera sobe para caber o fogo inteiro e a laje.
      const altar = this.forge && abs(player.x - this.forge.x) < 200 ? -36 : 0;
      // Perto de alguém enorme, também: a cabeça dele é o que mais importa ver.
      let tower = 0;
      for (const l of stage.lives) if (!l.dead && l.bulk > 8 && abs(l.x - player.x) < 190 && l.y < player.y + 20) tower = max(tower, player.y - 16 - (l.foot - l.tall * 1.5));
      const peek = altar || (tower > 56 ? -clamp(tower - 56, 0, 46) : this.idle > 0.6 ? (aimY < 0 ? -52 : 44) : clamp(player.vy * 0.07, -10, 34) * +!player.grounded);
      cam.peek += (peek - cam.peek) * (snap ? 1 : 1 - exp(-3.4 * STEP));
      const [x, y] = [player.x + cam.lead, player.y - 16 + cam.peek];
      if (snap) [cam.x, cam.y] = [x, y];
      else {
        cam.x += (x - cam.x) * (1 - exp(-9 * STEP));
        cam.y += (y - cam.y) * (1 - exp(-(abs(y - cam.y) > 46 ? 11 : player.grounded || player.climbing || player.swimming ? 5.5 : 2.6) * STEP));
      }
    }
    const { width, height } = stage.land;
    const at = (c: number, view: number, room: number, below: number, above = 0) => (room + below + above <= view ? round((room + below - above - view) / 2) : round(clamp(c - view / 2, -above, room + below - view)));
    // Onde não há passagem o mundo acaba ali: a câmera vai um pouco além da beira e mostra o paredão.
    const rim = (side: 'left' | 'right') => (stage.site.doors.some((d) => d.side === side) ? 0 : RIM);
    screen.x = at(cam.x, screen.width, width, rim('right'), rim('left'));
    screen.y = at(cam.y + 6, screen.height, height, BELOW);
  }

  /** A água se mexe com quem entra, sai e nada na superfície. */
  private stir() {
    const { stage, ripples } = this;
    for (const r of ripples) r.age += STEP;
    if (ripples.length && ripples[0]!.age > 2.4) ripples.shift();
    if (stage.ticks % 9) return;
    for (const l of stage.lives) {
      const v = hypot(l.vx, l.vy);
      if (v < 26 || ripples.length > 14) continue;
      const line = stage.land.water(l.x, l.foot - 2);
      if (line === null || l.y - l.tall / 2 > line + 6 || l.foot < line - 4) continue;
      ripples.push({ x: l.x, age: 0, force: min(2.4, 0.5 + v / 130 + abs(l.vy) / 160) });
    }
  }
  private wave = (x: number) => {
    let sum = 0;
    for (const { x: from, age, force } of this.ripples) {
      const d = abs(x - from);
      const front = age * 74;
      if (d < front + 12) sum += force * exp(-age * 1.9) * cos((d - front) * 0.24) * exp(-(((d - front) / 26) ** 2));
    }
    return sum;
  };

  // ------------------------------------------------------------------ o quadro

  /** Monta o quadro inteiro na tela de números. */
  draw() {
    const { screen, stage, hero, ink, scene, world, sway } = this;
    const { time, elements } = stage;
    const sky = elements.flare > stage.sky.flash ? { ...stage.sky, flash: elements.flare } : stage.sky;
    const { put, plot } = screen;
    this.aimScreen();
    screen.begin(screen.x, screen.y);
    screen.heavens(sky, time);
    const sees = (x: number, y: number, far = 24) => screen.sees(x, y, far);
    for (const [i, q] of scene.pic.props.entries()) if (!q.front && screen.sees(q.x + q.w / 2, q.y + q.h / 2, max(q.w, q.h) / 2 + 16)) q.draw(put, time, sky.wind + (this.stirred[i]?.at ?? 0));

    this.forge?.draw(screen, time, hero);
    this.diary.drawItem(screen);
    for (const b of world.bones.get(stage.id) ?? []) if (sees(b.x, b.y, 40)) drawBones(plot, b, time);
    for (const [i, f] of stage.fruits.entries()) if (sees(f.x, f.y, 70)) drawPlant(plot, f, time, sky.wind, sway.of(i));
    for (const c of stage.clutches) if (sees(c.x, c.y, 30)) drawClutch(plot, c, time);
    const near = hero.next.thing;
    for (const t of stage.things) {
      // A alma se vê por cima de tudo, até do cadáver de quem a deixou.
      if (!sees(t.x, t.y) || precious(t.item)) continue;
      const y = t.angle && t.item.type === 'spear' ? t.y : t.y - lift(t.item);
      drawItem(plot, t.item, t.x, y, t.angle, time, t === near);
      // O que serve para fazer lança pisca de vez em quando, para quem procura.
      const beat = (time * 0.42 + t.x * 0.37) % 1;
      if (!isFood(t.item) && beat < 0.09) { const [gx, gy, r] = [t.x + ((t.x * 7) % 5) - 2, y - (t.root && t.item.type === 'spear' ? 7 : 2), beat < 0.03 || beat > 0.06 ? 1 : 2]; for (let k = -r; k <= r; k++) { plot(gx + k, gy, '#ffffff', 0.9); plot(gx, gy + k, '#ffffff', 0.9); } }
    }
    // Os maiores atrás, os caídos antes de todos.
    const order = [...stage.lives, ...stage.leaving].filter((l) => l !== hero).sort((a, b) => +b.dead - +a.dead || b.bulk - a.bulk);
    // O desenho de um só nunca derruba o quadro inteiro.
    for (const l of order) {
      try { l.draw(screen, ink); } catch (error) { mishap(error); }
    }
    for (const t of stage.things) if (precious(t.item) && sees(t.x, t.y, 60)) {
      const soul = t.item.type === 'soul';
      const y = t.angle && t.item.type === 'spear' ? t.y : t.y - lift(t.item);
      const c = t.item.type === 'soul' ? SOULS[t.item.of] : null;
      // Poeira de ouro sobe em duas voltas desencontradas.
      for (let i = 0; i < 9; i++) {
        const u = (time * 0.62 + i / 9 + t.x * 0.01) % 1;
        const x = t.x + Math.sin(u * 5 + i * 2.4) * (soul ? 10 : 7);
        const h = y + 4 - u * (soul ? 28 : 19);
        plot(x, h, u < 0.48 ? '#ffbd38' : '#fff0a0', Math.sin(u * Math.PI));
        if (u > 0.42 && u < 0.49) for (const d of [-1, 1]) { plot(x+d,h,'#ffc84f'); plot(x,h+d,'#ffc84f'); }
      }
      drawItem(plot, t.item, t.x, y, t.angle, time, t === near);
      if (!c) screen.glows.push({ x: t.x, y, r: 38, power: 0.42 + Math.sin(time * 4) * 0.09, color: [1.3, 0.93, 0.36] });
      if (c) screen.glows.push({ x: t.x, y: y - 6, r: 70, power: 0.7, color: rgb(pack(c.ramp[1])) });
    }
    stage.shots.draw(put);
    stage.debris.draw(plot);
    hero.drawAway(screen);
    hero.draw(screen);
    if (hero.next.fruit) this.glint(hero.next.fruit.x, hero.next.fruit.y, time);
    for (const [i, q] of scene.pic.props.entries()) if (q.front && screen.sees(q.x + q.w / 2, q.y + q.h / 2, max(q.w, q.h) / 2 + 16)) q.draw(put, time, sky.wind + (this.stirred[i]?.at ?? 0));
    screen.front();
    stage.dust.draw(plot);
    screen.fluids(time, this.wave);
    stage.lights((x, y, r, power, color) => screen.glows.push({ x, y, r, power, color }));
    for (const f of stage.fruits) { const g = shine(f); if (g > 0 && sees(f.x, f.y, 60)) screen.glows.push({ x: f.x, y: f.y, r: 34, power: g * 0.5, color: GLOWS[f.kind] ??= rgb(pack(FRUITS[f.kind].glow ? '#ffd890' : '#ffffff')) }); }
    for (const b of elements.bolts) screen.bolt(b.x, b.y, b.seed, b.age);
    screen.shade(sky, time);
    screen.fall(sky, time);
    if (this.veil > 0) screen.fade(this.veil, this.iris ? { x: hero.x, y: hero.y } : undefined);
  }
  /** Quem passa por um cipó, um pano ou uma alga os leva consigo; depois eles balançam até parar. */
  private brush() {
    const { stage, scene, stirred, screen } = this;
    for (const [i, q] of scene.pic.props.entries()) {
      const s = stirred[i]!;
      const seen = screen.sees(q.x + q.w / 2, q.y + q.h / 2, max(q.w, q.h) / 2 + 30);
      if (!seen) { s.at = s.speed = 0; continue; }
      let push = 0;
      for (const l of stage.lives) if (!l.dead && l.x + l.half > q.x - 2 && l.x - l.half < q.x + q.w + 2 && l.y + l.tall / 2 > q.y && l.y - l.tall / 2 < q.y + q.h) push += clamp(l.vx / 26 + sin(l.y * 0.2) * abs(l.vy) / 60, -5, 5);
      s.speed += (clamp(push, -6, 6) * 46 - s.at * 52 - s.speed * 2.6) * STEP;
      s.at = clamp(s.at + s.speed * STEP, -4, 4);
    }
  }
  private aimScreen() {
    // Um tamanho novo de tela vale já neste quadro.
    const { cam } = this;
    if (Number.isFinite(cam.x)) this.aim(false);
  }
  /** Um brilho pequeno em volta do que ele pegaria agora. */
  private glint(x: number, y: number, time: number) {
    for (let i = 0; i < 4; i++) {
      const a = time * 2.4 + (i * Math.PI) / 2;
      this.screen.plot(x + cos(a) * 7, y + sin(a) * 6, '#ffffff', 0.85);
    }
  }
  /** O que se ouve em volta: o som do lugar, a noite e o tempo que faz, conforme o quanto de céu há por perto. */
  ambience(): Mix {
    const { stage, hero, scene } = this;
    const { sky } = stage;
    const { region } = scene.site.plan;
    const { open } = scene.pic;
    const cols = stage.land.width >> 3;
    // Um punhado de pontos em volta dele diz se ali é lugar aberto.
    let air = 0;
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 3; j++) air += open[clamp(((hero.x >> 3) + i * 6), 0, cols - 1) + max(0, ((hero.y >> 3) - 1 - j * 6)) * cols] ?? 0;
    air = clamp(air / 9, 0.12, 1);
    const wild = sky.weather === 'storm' || sky.weather === 'blizzard' || sky.weather === 'sand' ? 1 : sky.weather === 'rain' ? 0.75 : sky.weather === 'snow' || sky.weather === 'ash' ? 0.3 : 0;
    const storm = wild * sky.force * (0.25 + air * 0.75);
    const mix: Mix = { tempestade: storm, vento: 0.25 * air + abs(sky.wind) * 0.5 * air };
    const night = clamp(1 - sky.day * 1.6, 0, 1) * air * (1 - storm);
    if (CRICKETS.includes(region)) mix.noite = night * 0.9;
    const calm = 1 - storm * 0.6;
    const base = PLACES[region];
    if (base) mix[base[0]] = max(mix[base[0]] ?? 0, base[1] * calm * (base[0] === 'mata' ? 1 - night * 0.6 : 1));
    if (air < 0.3 && region !== 'volcano' && region !== 'temple') mix.gruta = 0.8;
    return mix;
  }
  /** Nada de urgente acontecendo com ele: dá para gastar um instante guardando o mundo. */
  get calm() {
    const { hero, stage } = this;
    return this.phase === 'play' && !this.freeze && hero.player.grounded && !stage.lives.some((l) => l !== hero && !l.dead && l.striking && abs(l.x - hero.x) < 160);
  }
  /** Quanto a imagem treme agora. */
  get tremor() {
    return this.quake > 0 ? this.jolt : 0;
  }

  resize(width: number, height: number) {
    this.screen.resize(width, height);
    if (this.stage) this.aim(true);
  }
}
/** O som de fundo de cada região, e o quanto dele. */
/** Onde há quem cante à noite. */
const CRICKETS: readonly RegionKey[] = ['village', 'valley', 'forest', 'swamp', 'canopy', 'plains'];
const PLACES: Partial<Record<RegionKey, [Bed, number]>> = {
  coast: ['mar', 1], reef: ['mar', 0.8], village: ['mar', 0.4], valley: ['vento', 0.8], peaks: ['vento', 1], forest: ['mata', 1], swamp: ['brejo', 1],
  bones: ['brejo', 0.55], ruins: ['vento', 0.7], crystal: ['gruta', 1], crater: ['vulcao', 0.4], volcano: ['vulcao', 1], temple: ['templo', 1],
  salt: ['vento', 0.75], abyss: ['mar', 0.5], mine: ['gruta', 1], fungi: ['brejo', 0.7], hive: ['brejo', 0.35], canopy: ['mata', 1], plains: ['vento', 0.55], ashwood: ['vento', 0.5], dunes: ['vento', 1],
};
const screenX = (s: Screen, k: number) => s.x + ((k * 137) % Math.max(1, s.width));
const GLOWS: Partial<Record<string, [number, number, number]>> = {};
const hex = (c: number) => `#${(((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255)).toString(16).padStart(6, '0')}`;
