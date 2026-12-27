import { Dust } from './dust';
import { drawHud } from './hud';
import { Input, type View } from './input';
import { Penguin, type Plot } from './penguin';
import { Player, TUNING } from './player';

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
  for (const event of player.step(STEP, input.read(), 0, view.width)) {
    penguin.react(event, player);
    if (event === 'jump') dust.burst(player.x, 5, 45);
    if (event === 'highJump') dust.burst(player.x, 14, 95);
    if (event === 'charged') dust.burst(player.x, 6, 55);
    if (event === 'land') dust.burst(player.x, player.impact > 300 ? 16 : 8, player.impact > 300 ? 100 : 70);
    if (event === 'turn' && Math.abs(player.vx) > 60) dust.burst(player.x, 4, 60, -player.facing);
  }
  penguin.update(STEP, player);
  dust.update(STEP);
}

function draw() {
  ctx.fillStyle = SKY;
  ctx.fillRect(0, 0, view.width, groundY);
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, groundY, view.width, view.height - groundY);
  ctx.fillStyle = GROUND_EDGE;
  ctx.fillRect(0, groundY + 2, view.width, 1);

  penguin.draw(plot, player.x, groundY + player.y, player);
  dust.draw(plot, groundY);
  drawHud(ctx, input, Math.min(1, player.charge / TUNING.chargeTime));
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
