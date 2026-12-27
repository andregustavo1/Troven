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
  snowman.x = view.width * 0.78;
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
  const { aiming } = combat;
  const move = { ...controls, axis: aiming && player.grounded ? 0 : controls.axis, coast: aiming };
  for (const event of player.step(STEP, move, 0, view.width)) {
    penguin.react(event, player);
    if (event === 'jump') dust.burst(player.x, 5, 45);
    if (event === 'highJump') dust.burst(player.x, 14, 95);
    if (event === 'charged') dust.burst(player.x, 6, 55);
    if (event === 'land') dust.burst(player.x, player.impact > 300 ? 16 : 8, player.impact > 300 ? 100 : 70);
    if (event === 'turn' && Math.abs(player.vx) > 60) dust.burst(player.x, 4, 60, -player.facing);
  }
  for (const event of combat.step(STEP, controls, player, view.width, [snowman.box])) onCombat(event);

  const { hitPlayer, hitSelf, broken } = snowman.step(STEP, player, view.width);
  if (hitPlayer) onBall(hitPlayer);
  if (hitSelf) {
    snowman.hit(Math.sign(hitSelf.vx), 130);
    snowman.daze();
    dust.spark(hitSelf.x, hitSelf.y, 16, 130);
    freeze = 0.05;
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
  if (event.type === 'level') dust.spark(hand.x, hand.y - 4, 2 + event.level * 2, 40 + event.level * 20);
  if (event.type === 'throw') {
    dust.spark(hand.x, hand.y, 3 * event.level, 60 * event.level, combat.spear.angle + Math.PI, 0.5);
    if (event.level === 3) shake = 0.08;
  }
  if (event.type === 'stick') dust.burst(combat.spear.x, 5, 40);
  if (event.type === 'pickup') dust.spark(hand.x, hand.y, 6, 50);
  if (event.type === 'hit') {
    const power = event.kind === 'stab' ? 70 : 60 + event.level * 45;
    snowman.hit(Math.cos(event.angle) >= 0 ? 1 : -1, power);
    dust.spark(event.x, event.y, 8 + event.level * 5, 90 + event.level * 25, event.angle + Math.PI, 1);
    freeze = 0.035 + event.level * 0.015;
    if (event.level > 1) shake = 0.1;
  }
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
    player.knock(-from * 120, -120, 0.35);
    shake = 0.12;
    freeze = 0.05;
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
  snowman.draw(plot, groundY);
  // Mirando, a lança passa por trás para não cobrir o rosto.
  if (combat.aiming) spearView.draw(plot, groundY, player, penguin, combat);
  penguin.draw(plot, player.x, groundY + player.y, player);
  if (!combat.aiming) spearView.draw(plot, groundY, player, penguin, combat);
  drawParry();
  dust.draw(plot, groundY);
  ctx.restore();

  drawHud(ctx, input, {
    fill: { jump: Math.min(1, player.charge / TUNING.chargeTime), attack: combat.level / 3, parry: 1 },
    ready: { jump: true, attack: combat.armed || combat.canPick, parry: combat.parryReady },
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
