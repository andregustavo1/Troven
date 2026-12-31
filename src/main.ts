import { COMBAT, Combat, handOf, tipOf, type CombatEvent } from './combat';
import { Debris } from './debris';
import type { Sight } from './gaze';
import { weightOf } from './damage';
import { Dust, SNOW, grit } from './dust';
import { drawHud } from './hud';
import { Input, type View } from './input';
import { BROKEN, type Menace } from './living';
import { PACE } from './pace';
import { Penguin, type Plot } from './penguin';
import { Player, type PlayerEvent } from './player';
import { Slug } from './slug';
import { Snowman, type Blow } from './snowman';
import { PIECES } from './snowman-look';
import { Sound, type SoundName, type SoundOptions } from './sound';
import { SKY, SpearView } from './spear';
import { TurnScreen, isUpright } from './turn';

const GROUND = '#1f1626';
const GROUND_EDGE = '#3a3044';
/** Sombra dos corpos no fundo, logo abaixo e à direita. */
const SHADE = '#969aa7';
/** Menor lado da tela, em pixels do jogo (aproximado: a escala é sempre inteira). */
const TARGET_SIZE = 180;
/** Passos fixos de tempo real, e quanto o jogo anda em cada um. */
const TICK = 1 / 120;
const STEP = TICK * PACE;
/** Onde cada um começa, em fração da largura da tela. */
const START = 0.3;
const HOME = 0.78;
/** Segundos caído até renascer. */
const RESPAWN = 1.5;

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d', { alpha: false })!;
const view: View = { width: 0, height: 0, scale: 1, safe: { left: 0, right: 0, top: 0, bottom: 0 } };
let groundY = 0;

const input = new Input(canvas, view);
const sound = new Sound();
const player = new Player();
const combat = new Combat();
/** O slugpenguin; com `?pinguim` no endereço entra o pinguim de antes, para comparar os dois. */
const penguin = new URLSearchParams(location.search).has('pinguim') ? new Penguin() : new Slug();
const spear = new SpearView();
const snowman = new Snowman();
const dust = new Dust();
/** O que se soltou do boneco: chapéu, galhos. Fica no chão até ele se refazer. */
const debris = new Debris();

/** Interrompe o rangido da lança sendo puxada, se estiver tocando. */
let stopAim: (() => void) | null = null;
/** Congela a ação por um instante nos golpes fortes, para dar peso. */
let freeze = 0;
let shake = 0;
/** Tempo até renascer depois de ser derrubado. */
let respawn = 0;

/** O celular está em pé: o jogo para, e só se vê o aviso de girar. */
let upright = false;
const turn = new TurnScreen();

/** Medidas usadas no último layout, para só refazê-lo quando algo mudar. */
let measured = '';

/**
 * Cada pixel do jogo ocupa um número inteiro de pixels físicos, então nada fica borrado.
 * Ao girar, o iPhone avisa antes de atualizar o tamanho e as margens seguras; por isso o laço
 * do jogo também chama esta função, e o layout se acerta assim que as medidas certas chegam.
 */
function layout() {
  const dpr = devicePixelRatio || 1;
  // O jogo só existe deitado: em pé, o espaço é medido como se já tivesse girado.
  const w = Math.max(innerWidth, innerHeight) * dpr;
  const h = Math.min(innerWidth, innerHeight) * dpr;
  const standing = isUpright(innerWidth, innerHeight, screen.orientation?.type, matchMedia('(pointer: coarse)').matches);
  if (standing !== upright) {
    upright = standing;
    // Mais largo que a tela em pé, o jogo faria o iPhone informar a largura errada.
    canvas.style.display = standing ? 'none' : '';
    turn.show(standing);
    sound.hush(standing);
    if (standing) {
      input.reset();
      hushAim();
    }
  }
  if (!w || !h) return;
  const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(document.body);
  const now = [w, h, dpr, paddingLeft, paddingRight, paddingTop, paddingBottom].join();
  if (now === measured) return;
  measured = now;
  // Girar pode deixar a página rolada, o que deslocaria tudo.
  scrollTo(0, 0);

  const zoom = Math.max(1, Math.round(Math.min(w, h) / TARGET_SIZE));
  const old = view.width;
  const width = Math.ceil(w / zoom);
  const height = Math.ceil(h / zoom);
  view.scale = zoom / dpr;
  view.safe.left = parseFloat(paddingLeft) / view.scale;
  view.safe.right = parseFloat(paddingRight) / view.scale;
  view.safe.top = parseFloat(paddingTop) / view.scale;
  view.safe.bottom = parseFloat(paddingBottom) / view.scale;
  canvas.style.width = `${width * view.scale}px`;
  canvas.style.height = `${height * view.scale}px`;
  if (width === old && height === view.height) return;

  view.width = canvas.width = width;
  view.height = canvas.height = height;
  groundY = Math.round(height * 0.66);
  // Girar o aparelho mantém todos na mesma posição relativa.
  const from = player.x;
  player.x = old ? (from / old) * width : width * START;
  penguin.shift(player.x - from);
  if (old) combat.resize(width / old, width);
  snowman.x = old ? (snowman.x / old) * width : width * HOME;
  snowman.home = width * HOME;
}
for (const type of ['resize', 'orientationchange', 'pageshow']) addEventListener(type, layout);
layout();

const plot: Plot = (x, y, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
};

/** Toca um som vindo de `x`; o estéreo é leve, para não cansar no fone. */
function sfx(name: SoundName, x = player.x, options: SoundOptions = {}) {
  return sound.play(name, { pan: (x / view.width - 0.5) * 1.1, ...options });
}

function hushAim() {
  stopAim?.();
  stopAim = null;
}

function step() {
  if (freeze > 0) {
    freeze -= STEP;
    return;
  }
  shake = Math.max(0, shake - STEP);
  if (respawn > 0) {
    respawn -= STEP;
    if (respawn <= 0) restart();
  }
  const controls = input.read();
  for (const event of player.step(STEP, { ...controls, slow: combat.aiming }, 0, view.width)) onBody(event);
  if (snowman.alive && !player.dead) onTouch(player.collide(snowman.box, snowman));
  for (const event of combat.step(STEP, controls, player, view.width, snowman.alive ? [snowman.box] : [])) onCombat(event);
  stepSnowman();
  updatePenguin();
  dust.update(STEP);
  debris.update(STEP, view.width);
}

/** Os corpos se encostaram: quanto mais forte a trombada, mais poeira e som. */
function onTouch(side: 'side' | 'top' | null) {
  if (side === 'top') {
    dust.spark(player.x, player.y, 6, 60);
    sfx('land');
  } else if (side && player.bump > 60) {
    const force = Math.min(1, player.bump / 260);
    const to = snowman.x > player.x ? 1 : -1;
    dust.burst(snowman.x - to * 6, Math.round(3 + force * 9), 40 + force * 70, to);
    sfx('land', snowman.x, { volume: 0.5 + force * 0.5, rate: 0.85 });
    if (force > 0.7) {
      freeze = 0.04;
      shake = 0.07;
    }
  }
}

/** A lança como os inimigos a veem: é o que os deixa em guarda, ou à vontade quando ela está longe da mão. */
function menace(): Menace {
  const { state, x, y, angle } = combat.spear;
  if (state === 'flying') return { state, ...tipOf(combat.spear), angle };
  if (state !== 'held') return { state: 'away', x, y, angle };
  const hand = handOf(player);
  const [now, aim, long] = combat.stabbing ? ['stabbing', combat.stabAngle, 21 + combat.stabReach] as const
    : combat.aiming ? ['aiming', combat.aim, 12] as const : ['held', combat.aim, 12] as const;
  return { state: now, x: hand.x + Math.cos(aim) * long, y: hand.y + Math.sin(aim) * long, angle: aim };
}

function stepSnowman() {
  const { warned, swung, rebuilt, hit, foot, shed } = snowman.step(STEP, player, view.width, menace());
  if (foot) {
    // A base ferida arrasta na neve.
    dust.burst(snowman.x, foot === 'drag' ? 5 : 3, 34, -snowman.facing, SNOW);
    sfx('turn', snowman.x, { volume: foot === 'drag' ? 0.55 : 0.4, rate: foot === 'drag' ? 0.7 : 0.85 });
  }
  if (shed) dust.spark(shed.x, shed.y, 1, 18, Math.PI / 2, 1, SNOW);
  if (warned) sfx('snowman-strike', snowman.x);
  if (swung) sfx('toss', snowman.x);
  if (rebuilt) {
    sfx('rebuild', snowman.x);
    debris.clear();
    dust.burst(snowman.x, 12, 70, 0, SNOW);
  }
  if (hit) onHit();
}

/** O que o pinguim pode acompanhar com o olhar; projétil ou inimigo novo entra aqui. */
function sights(): Sight[] {
  const { state, x, y } = combat.spear;
  const list: Sight[] = [
    // De pé, o boneco de neve; erguendo o galho, o galho; desmanchado, o monte de neve.
    snowman.alive ? { what: 'snowman', x: snowman.x, y: snowman.head.y - (snowman.attacking ? 13 : 2), pull: snowman.attacking ? 5 : 2 } : { what: 'snow', x: snowman.x, y: -3, pull: 1 },
  ];
  if (state !== 'held') list.push({ what: 'spear', x, y, pull: state === 'flying' ? 9 : state === 'falling' ? 6 : 2.2 });
  return list;
}

/** Som, pose e lança acompanham o que o pinguim faz. */
function updatePenguin() {
  if (combat.aiming && !stopAim) stopAim = sfx('aim', player.x, { rate: 1.4 });
  else if (!combat.aiming) hushAim();

  if (penguin.act?.kind === 'aim' && !combat.armed) penguin.release(penguin.act.angle);
  const ahead = player.facing > 0 ? 0 : Math.PI;
  penguin.act = combat.stabbing ? { kind: 'stab', angle: combat.stabAngle, power: combat.stabReach / COMBAT.stabReach }
    : combat.aiming ? { kind: 'aim', angle: combat.aim, power: combat.power }
    // Aparado o golpe, o corpo entra no contragolpe.
    : combat.guarding ? { kind: combat.recovering ? 'counter' : 'guard', angle: ahead, power: 1 }
    : null;
  if (penguin instanceof Slug) penguin.sights = sights();
  penguin.update(STEP, player);
  // O deslize levanta poeira para trás.
  if (player.sliding && Math.random() < 0.3) dust.burst(player.x - player.facing * 6, 1, 70, -player.facing);
  // Agarrado na parede, solta poeira dela ao descer.
  if (player.leaning && player.vy > 0 && Math.random() < 0.12) dust.spark(player.x + player.leaning * 8, player.y - 12, 1, 35, -Math.PI / 2, 0.8, grit());
  if (penguin.stepped) sfx('step');
  spear.update(STEP, player, combat, penguin);
  // No meio do giro do parry, um sopro de vento.
  if (spear.whirled) sfx('whirl');
}

function onBody(event: PlayerEvent) {
  penguin.react(event, player);
  if (event === 'jump') {
    dust.burst(player.x, 14, 95);
    sfx('flip', player.x);
  }
  if (event === 'wallJump') {
    // A poeira salta da parede, para o lado do impulso.
    const wall = player.x - player.facing * 8;
    for (let i = 0; i < 14; i++) dust.spark(wall, player.y - 6, 1, 130, player.facing > 0 ? 0 : Math.PI, 1.3, grit());
    sfx('flip', player.x, { rate: 1.15 });
    sfx('land', player.x, { volume: 0.7 });
  }
  if (event === 'duck') {
    dust.burst(player.x, 4, 40);
    sfx('duck', player.x);
  }
  if (event === 'slide') {
    dust.burst(player.x, 10, 110, -player.facing);
    sfx('dash', player.x, { rate: 0.8 });
    sfx('turn', player.x);
  }
  if (event === 'pounce' || event === 'slideJump') {
    dust.burst(player.x, 12, 120, -player.facing);
    sfx(event === 'pounce' ? 'dash' : 'flip', player.x);
  }
  if (event === 'land') {
    const hard = player.impact > 300;
    dust.burst(player.x, hard ? 16 : 8, hard ? 100 : 70);
    sfx(hard ? 'landHard' : 'land', player.x);
  }
  if (event === 'turn' && Math.abs(player.vx) > 60) {
    dust.burst(player.x, 4, 60, -player.facing);
    sfx('turn', player.x);
  }
}

function onCombat(event: CombatEvent) {
  const { x, angle } = combat.spear;
  const hand = handOf(player);
  if (event.type === 'stab') sfx('stab');
  if (event.type === 'parry') sfx('guard');
  if (event.type === 'full') {
    dust.spark(hand.x, hand.y - 4, 9, 100);
    sfx('full');
  }
  if (event.type === 'throw') {
    dust.spark(hand.x, hand.y, 3 + 6 * event.power, 60 + 120 * event.power, angle + Math.PI, 0.5);
    if (event.power > 0.9) shake = 0.08;
    // Mais força soa mais rápido e mais alto.
    sfx('throw', player.x, { volume: 0.6 + 0.4 * event.power, rate: 0.88 + 0.27 * event.power });
  }
  if (event.type === 'stick' || event.type === 'drop') {
    dust.burst(x, 5, 40);
    sfx(event.type, x);
  }
  if (event.type === 'pickup') {
    dust.spark(hand.x, hand.y, 6, 50);
    sfx('pickup');
  }
  if (event.type === 'hit') {
    strike(event);
  }
}

/** A lança acertou o boneco de neve: o peso do dano aparece na pausa, no tranco, nas faíscas e no som. */
function strike({ x, y, angle, speed, kind }: Extract<CombatEvent, { type: 'hit' }>) {
  const blow = snowman.hit(x, y, speed - snowman.motion * Math.cos(angle), { angle, thrown: kind === 'throw' });
  const { weak, damage, destroyed } = blow;
  const weight = weightOf(damage);
  snowman.knock((Math.cos(angle) >= 0 ? 1 : -1) * ((kind === 'stab' ? 70 : 95) + weight * 110));
  dust.spark(x, y, 7 + weight * 22, 85 + weight * 110, angle + Math.PI, 1);
  freeze = 0.06 + weight * 0.12;
  if (weight > 0.2) shake = 0.06 + weight * 0.14;
  // Quanto mais forte, mais alto e mais grave.
  sfx(weak ? 'critical' : 'hit', x, { volume: 0.65 + weight * 0.5, rate: 1.1 - weight * 0.3 });
  if (weight > 0.4) sfx('landHard', x, { volume: 0.6 + weight * 0.6, rate: 0.8 });
  sfx(destroyed ? 'snowman-fall' : 'snowman-wound', snowman.x);
  if (weak) {
    dust.ring(x, y);
    if (weight > 0.5) dust.ring(x, y, 0.06);
    dust.spark(x, y, 8 + weight * 14, 140 + weight * 60, 0, Math.PI, '#ffd25a');
  }
  // A neve arrancada pela lança.
  dust.spark(x, y, 3 + Math.round(weight * 8), 60 + weight * 60, angle, 1.2, SNOW);
  onWound(blow, x, y, Math.cos(angle) >= 0 ? 1 : -1);
  if (!destroyed) return;
  sfx('crumble', snowman.x);
  dust.spark(snowman.x, -12, 34, 150, -Math.PI / 2, 1.6, SNOW);
  dust.burst(snowman.x, 16, 90, 0, SNOW);
  freeze = Math.max(freeze, 0.12);
  shake = 0.18;
}

/** Uma parte dele se feriu ou quebrou, ou a tontura o derrubou: cada coisa se solta, soa e pesa do seu jeito. */
function onWound({ part, harm, dazed }: Blow, x: number, y: number, away: 1 | -1) {
  const { x: sx, facing } = snowman;
  if (harm) {
    freeze = Math.max(freeze, harm === BROKEN ? 0.13 : 0.09);
    shake = Math.max(shake, harm === BROKEN ? 0.16 : 0.09);
  }
  if (harm && part === 'head') {
    if (harm === BROKEN) debris.toss(PIECES.eye, sx + facing * 4, y, facing * 40, -90);
    else debris.toss(PIECES.hat, sx, snowman.head.y - 5, away * 55, -170);
    sfx(harm === BROKEN ? 'snowman-wound' : 'flip', x, { rate: 1.1 });
  }
  if (harm && (part === 'arm' || part === 'guard')) {
    const side = part === 'arm' ? facing : -facing;
    debris.toss(harm === BROKEN ? PIECES.branch : PIECES.twig, sx + side * 12, y - 2, away * 70, -140, side > 0 ? 0 : Math.PI);
    // Madeira partindo.
    sfx('stick', x, { rate: harm === BROKEN ? 1.15 : 1.5, volume: harm === BROKEN ? 1 : 0.6 });
  }
  if (harm && part === 'leg') {
    for (const side of harm === BROKEN ? [1, -1] : [facing]) debris.toss(PIECES.lump, sx + side * 8, -4, side * (45 + Math.random() * 25), -80);
    dust.burst(sx, harm === BROKEN ? 18 : 8, 80, 0, SNOW);
    sfx('crumble', sx, { rate: harm === BROKEN ? 1.15 : 1.4, volume: harm === BROKEN ? 0.8 : 0.45 });
  }
  if (dazed) {
    dust.star(sx, snowman.head.y, 14, '#ffe9a8');
    dust.ring(sx, snowman.head.y, 0.03, '#ffd25a');
    sfx('block', sx, { rate: 0.6 });
    freeze = Math.max(freeze, 0.13);
  }
}

/** O golpe do boneco de neve chegou no pinguim: aparado ou certeiro. */
function onHit() {
  const from = snowman.x >= player.x ? 1 : -1;
  const [x, y] = [player.x + from * 9, player.y - 12];
  if (combat.defend(player.facing, from)) {
    snowman.daze(from);
    sfx('perfect');
    sfx('block', snowman.x, { rate: 0.7 });
    dust.star(x, y, 17, '#ffe9a8');
    dust.ring(x, y);
    dust.ring(x, y, 0.07);
    dust.spark(x, y, 12, 170, from > 0 ? 0 : Math.PI, 1);
    dust.spark(x, y, 10, 130, 0, Math.PI, '#ffd25a');
    freeze = 0.11;
    shake = 0.12;
  } else {
    player.facing = from;
    player.knock(-from * 110, -150, 0.35);
    player.dead = true;
    combat.disarm(player);
    respawn = RESPAWN;
    sfx('hurt');
    dust.spark(x, y, 16, 130, from > 0 ? Math.PI : 0, 1.2);
    shake = 0.2;
    freeze = 0.14;
  }
}

/** Renasceu: os dois voltam ao começo. */
function restart() {
  player.revive(view.width * START);
  combat.reset();
  snowman.reset();
  debris.clear();
  hushAim();
  sfx('revive');
  dust.burst(player.x, 14, 80);
  dust.spark(player.x, -11, 14, 90);
}

/** Desenha o que `paint` pintar, com a sombra dele por baixo. */
function cast(paint: (plot: Plot) => void) {
  const cells: [number, number, string][] = [];
  paint((x, y, color) => cells.push([x, y, color]));
  for (const [x, y] of cells) if (y + 2 < groundY) plot(x + 2, y + 2, SHADE);
  for (const [x, y, color] of cells) plot(x, y, color);
}

function draw() {
  ctx.fillStyle = SKY;
  ctx.fillRect(0, 0, view.width, groundY);
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, groundY, view.width, view.height - groundY);
  ctx.fillStyle = GROUND_EDGE;
  ctx.fillRect(0, groundY + 2, view.width, 1);

  ctx.save();
  if (shake > 0) ctx.translate(Math.round(Math.random() * 2 - 1), Math.round(Math.random() * 2 - 1));
  if (penguin instanceof Penguin) penguin.drawGhosts(plot);
  cast((to) => debris.draw(to, groundY));
  cast((to) => snowman.draw(to, groundY));
  cast((to) => penguin.draw(to, player.x, groundY + player.y, player, spear.held(to, groundY, player, penguin, combat, plot)));
  cast((to) => spear.drawAway(to, groundY, combat, plot));
  dust.draw(plot, groundY);
  snowman.drawBar(plot, groundY, view.width);
  ctx.restore();

  input.off = player.dead;
  const { x: aimX, y: aimY } = input.aim;
  const jump = player.nextJump(aimX, aimY);
  drawHud(ctx, input, {
    jump,
    parryTurn: combat.parrying ? Math.floor((combat.parryAge / COMBAT.parryWindow) * 4) : 0,
    jumpSide: aimX ? (aimX < 0 ? -1 : 1) : player.facing,
    // Abaixado, o botão enche enquanto o bote se arma.
    fill: { jump: player.ducking && !player.sliding ? player.charge : 1, attack: combat.power, parry: 1 },
    ready: {
      jump: player.canJump(jump),
      attack: combat.armed ? combat.stabReady : combat.canPick,
      parry: combat.armed && combat.parryReady,
    },
    pickup: combat.canPick,
  });
}

let last = performance.now();
let pending = 0;

function frame(now: number) {
  // Depois de uma pausa longa, retoma de onde parou em vez de simular tudo.
  const passed = Math.min(0.1, (now - last) / 1000);
  last = now;
  layout();
  if (upright) turn.draw(passed);
  else {
    pending += passed;
    for (; pending >= TICK; pending -= TICK) step();
    draw();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
