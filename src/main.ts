import { COMBAT, Combat, handOf, type CombatEvent } from './combat';
import { Dust } from './dust';
import { drawHud } from './hud';
import { Input, type View } from './input';
import { Penguin, type Plot } from './penguin';
import { Player, TUNING } from './player';
import { Snowman, type Ball } from './snowman';
import { SpearView } from './spear';

const SKY = '#adb1bc';
const GROUND = '#1f1626';
const GROUND_EDGE = '#3a3044';

/** Menor lado da tela, em pixels do jogo (aproximado: a escala é sempre inteira). */
const TARGET_SIZE = 180;
const STEP = 1 / 120;

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d', { alpha: false })!;
const view: View = { width: 0, height: 0, scale: 1, safe: { left: 0, right: 0, bottom: 0 } };
let groundY = 0;

const input = new Input(canvas, view);
const player = new Player();
const penguin = new Penguin();
const dust = new Dust();
const combat = new Combat();
const spearView = new SpearView();
const snowman = new Snowman();

/** Congela a ação por um instante nos golpes fortes, para dar peso. */
let freeze = 0;
let shake = 0;
/** Tempo até recomeçar depois de ser derrubado. */
let respawn = 0;

/** Cada pixel do jogo ocupa um número inteiro de pixels físicos, então nada fica borrado. */
function resize() {
  const dpr = devicePixelRatio || 1;
  const w = innerWidth * dpr;
  const h = innerHeight * dpr;
  if (!w || !h) return;
  const old = view.width;
  const zoom = Math.max(1, Math.round(Math.min(w, h) / TARGET_SIZE));
  view.width = canvas.width = Math.ceil(w / zoom);
  view.height = canvas.height = Math.ceil(h / zoom);
  view.scale = zoom / dpr;
  canvas.style.width = `${view.width * view.scale}px`;
  canvas.style.height = `${view.height * view.scale}px`;
  const pad = getComputedStyle(document.body);
  view.safe.left = parseFloat(pad.paddingLeft) / view.scale;
  view.safe.right = parseFloat(pad.paddingRight) / view.scale;
  view.safe.bottom = parseFloat(pad.paddingBottom) / view.scale;
  groundY = Math.round(view.height * 0.66);
  // Girar o aparelho mantém o pinguim na mesma posição relativa.
  player.x = old ? (player.x / old) * view.width : view.width * 0.3;
  if (old) combat.resize(view.width / old, view.width);
  snowman.home = view.width * 0.78;
  snowman.x = old ? (snowman.x / old) * view.width : snowman.home;
  snowman.balls = [];
}
addEventListener('resize', resize);
resize();

const plot: Plot = (x, y, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
};

let last = performance.now();
let pending = 0;

function step() {
  if (freeze > 0) {
    freeze -= STEP;
    return;
  }
  shake = Math.max(0, shake - STEP);
  const controls = input.read();
  for (const event of player.step(STEP, controls, 0, view.width)) {
    penguin.react(event, player);
    if (event === 'jump') dust.burst(player.x, 5, 45);
    if (event === 'highJump') dust.burst(player.x, 14, 95);
    if (event === 'charged') dust.burst(player.x, 6, 55);
    if (event === 'land') dust.burst(player.x, player.impact > 300 ? 16 : 8, player.impact > 300 ? 100 : 70);
    if (event === 'turn' && Math.abs(player.vx) > 60) dust.burst(player.x, 4, 60, -player.facing);
  }
  if (snowman.alive && !player.dead && player.collide(snowman.box) === 'top') dust.spark(player.x, player.y, 6, 60);
  for (const event of combat.step(STEP, controls, player, view.width, snowman.alive ? [snowman.box] : [])) onCombat(event);
  if (player.dead) {
    respawn -= STEP;
    if (respawn <= 0) restart();
  }

  const { hitPlayer, hitSelf, broken } = snowman.step(STEP, player, view.width);
  if (hitPlayer) onBall(hitPlayer);
  if (hitSelf) {
    snowman.daze();
    dust.spark(hitSelf.x, hitSelf.y, 16, 130);
    freeze = 0.05;
    strike(Math.sign(hitSelf.vx), 130, hitSelf.x, hitSelf.y);
  }
  for (const ball of broken) dust.spark(ball.x, -2, 5, 50, -Math.PI / 2, 1);

  penguin.arm = combat.stabbing ? combat.stabAngle
    : combat.aiming ? combat.aim
    : combat.guarding ? (player.facing > 0 ? 0 : Math.PI)
    : null;
  penguin.update(STEP, player);
  spearView.update(STEP, player, combat);
  dust.update(STEP);
}

function onCombat(event: CombatEvent) {
  const hand = handOf(player);
  if (event.type === 'full') dust.spark(hand.x, hand.y - 4, 9, 100);
  if (event.type === 'throw') {
    dust.spark(hand.x, hand.y, 3 + 6 * event.power, 60 + 120 * event.power, combat.spear.angle + Math.PI, 0.5);
    if (event.power > 0.9) shake = 0.08;
  }
  if (event.type === 'stick') dust.burst(combat.spear.x, 5, 40);
  if (event.type === 'pickup') dust.spark(hand.x, hand.y, 6, 50);
  if (event.type === 'hit') {
    const power = event.kind === 'stab' ? 70 : 105 + event.power * 90;
    dust.spark(event.x, event.y, 8 + event.power * 14, 90 + event.power * 75, event.angle + Math.PI, 1);
    freeze = 0.035 + event.power * 0.045;
    if (event.power > 0.4) shake = 0.1;
    strike(Math.cos(event.angle) >= 0 ? 1 : -1, power, event.x, event.y);
  }
}

/** Aplica o dano no boneco, com destaque para golpes na cabeça e para o último. */
function strike(direction: number, power: number, x: number, y: number) {
  const { critical, destroyed } = snowman.hit(direction, power, y);
  if (critical) {
    dust.ring(x, y);
    dust.spark(x, y, 14, 170, 0, Math.PI, '#ffd25a');
    freeze = Math.max(freeze, 0.1);
    shake = 0.14;
  }
  if (destroyed) {
    dust.spark(snowman.x, -12, 34, 150, -Math.PI / 2, 1.6, '#f6f4ef');
    dust.burst(snowman.x, 16, 90);
    freeze = Math.max(freeze, 0.12);
    shake = 0.18;
  }
}

/** Depois de cair, tudo volta ao começo da luta. */
function restart() {
  player.revive(view.width * 0.3);
  combat.reset();
  snowman.reset();
  dust.burst(player.x, 14, 80);
  dust.spark(player.x, -11, 14, 90);
}

/** Uma bola de neve chegou no pinguim: aparada, devolvida ou no alvo. */
function onBall(ball: Ball) {
  const from = ball.x > player.x ? 1 : -1;
  const defense = combat.defend();
  if (defense === 'perfect') {
    snowman.reflect(ball);
    dust.ring(ball.x, ball.y);
    dust.spark(ball.x, ball.y, 14, 150);
    freeze = 0.11;
    shake = 0.12;
    return;
  }
  ball.dead = true;
  dust.spark(ball.x, ball.y, 9, 90, from > 0 ? 0 : Math.PI, 1.2);
  if (defense === 'block') {
    player.vx = -from * 70;
    freeze = 0.04;
  } else {
    player.facing = from;
    player.knock(-from * 110, -150, 0.35);
    player.dead = true;
    combat.disarm(player);
    respawn = 1.5;
    shake = 0.2;
    freeze = 0.14;
  }
}

/** Arco à frente do pinguim enquanto o parry vale; mais forte no trecho perfeito. */
function drawParry() {
  if (!combat.parrying) return;
  const perfect = combat.parryAge < COMBAT.perfectWindow;
  const { x, y } = handOf(player);
  for (let i = -14; i <= 14; i++) {
    if (!perfect && i % 2) continue;
    const a = (i / 14) * 1.15;
    for (const r of perfect ? [15, 16] : [15]) {
      const py = Math.round(y + Math.sin(a) * r);
      if (py < 0) plot(Math.round(x + player.facing * Math.cos(a) * r), groundY + py, perfect ? '#ffffff' : '#dfe2ea');
    }
  }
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
  penguin.drawGhosts(plot);
  snowman.draw(plot, groundY);
  // Mirando, a lança passa por trás para não cobrir o rosto.
  if (combat.aiming) spearView.draw(plot, groundY, player, penguin, combat);
  penguin.draw(plot, player.x, groundY + player.y, player);
  if (!combat.aiming) spearView.draw(plot, groundY, player, penguin, combat);
  drawParry();
  dust.draw(plot, groundY);
  ctx.restore();

  drawHud(ctx, input, {
    fill: { jump: Math.min(1, player.charge / TUNING.chargeTime), attack: combat.power, parry: 1 },
    ready: { jump: true, attack: !player.dead && (combat.armed ? combat.stabReady : combat.canPick), parry: !player.dead && combat.armed && combat.parryReady },
    pickup: combat.canPick,
  });
}

function frame(now: number) {
  // Depois de uma pausa longa, retoma de onde parou em vez de simular tudo.
  pending += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (pending >= STEP) {
    step();
    pending -= STEP;
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
