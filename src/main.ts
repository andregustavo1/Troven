import { TimeBubble } from './bubble';
import { COMBAT, Combat, handOf, type CombatEvent } from './combat';
import { Dust } from './dust';
import { drawHud } from './hud';
import { Input, type View } from './input';
import { Menu, drawStatuses, type Status } from './menu';
import { Penguin, type Plot } from './penguin';
import { Player, jumpKind } from './player';
import { CHRONOS, SKILLS } from './skills';
import { Ally, Snowman, type Ball } from './snowman';
import { Sound, type SoundName, type SoundOptions } from './sound';
import { SpearView } from './spear';

const SKY = '#adb1bc';
const GROUND = '#1f1626';
const GROUND_EDGE = '#3a3044';

/** Menor lado da tela, em pixels do jogo (aproximado: a escala é sempre inteira). */
const TARGET_SIZE = 180;
const STEP = 1 / 120;
const LOYAL = SKILLS.loyalty.color;

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d', { alpha: false })!;
const view: View = { width: 0, height: 0, scale: 1, safe: { left: 0, right: 0, top: 0, bottom: 0 } };
let groundY = 0;

const menu = new Menu(view);
/** Segundos que restam do tempo lento. */
let chronos = 0;
const bubble = new TimeBubble();
/** Interrompe o som de fundo do tempo lento, se estiver tocando. */
let stopSlowmo: (() => void) | null = null;
let ally: Ally | null = null;
const input = new Input(canvas, view, (x, y) => {
  const action = menu.tap(x, y);
  if (action === 'toggle') onPause();
  if (action === 'skill') {
    // Trocar encerra o que estava ativo: só vale uma por vez.
    chronos = 0;
    ally = null;
    combat.loyalty = 0;
    sfx('pickup');
  }
  return action !== null;
});
const player = new Player();
const penguin = new Penguin();
const dust = new Dust();
const combat = new Combat();
const spearView = new SpearView();
const snowman = new Snowman();
const sound = new Sound();
/** Interrompe o rangido da lança sendo puxada, se estiver tocando. */
let stopAim: (() => void) | null = null;

/** Congela a ação por um instante nos golpes fortes, para dar peso. */
let freeze = 0;
let shake = 0;
/** Tempo até recomeçar depois de ser derrubado. */
let respawn = 0;

/** Medidas usadas no último layout, para só refazê-lo quando algo mudar. */
let measured = '';

/**
 * Cada pixel do jogo ocupa um número inteiro de pixels físicos, então nada fica borrado.
 * Ao girar, o iPhone avisa antes de atualizar o tamanho e as margens seguras; por isso o laço
 * do jogo também chama esta função, e o layout se acerta assim que as medidas certas chegam.
 */
function layout() {
  const dpr = devicePixelRatio || 1;
  const w = innerWidth * dpr;
  const h = innerHeight * dpr;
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
  player.x = old ? (player.x / old) * width : width * 0.3;
  if (old) combat.resize(width / old, width);
  snowman.home = width * 0.78;
  snowman.x = old ? (snowman.x / old) * width : snowman.home;
  snowman.balls = [];
  if (ally) {
    ally.x = old ? (ally.x / old) * width : ally.x;
    ally.balls = [];
  }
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

/** Abrir ou fechar a janela solta os controles, para nada ficar preso. */
function onPause() {
  input.reset();
  sfx('pickup', view.width / 2, { volume: 0.6 });
  if (!menu.open) return;
  stopAim?.();
  stopAim = null;
}
addEventListener('keydown', (e) => {
  if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return;
  menu.toggle();
  onPause();
});

let last = performance.now();
let pending = 0;

function step() {
  if (freeze > 0) {
    freeze -= STEP;
    return;
  }
  shake = Math.max(0, shake - STEP);
  const controls = { ...input.read(), slow: combat.aiming };
  for (const event of player.step(STEP, controls, 0, view.width)) {
    penguin.react(event, player);
    if (event === 'jump') {
      dust.burst(player.x, 5, 45);
      sfx('jump');
    }
    if (event === 'highJump') {
      dust.burst(player.x, 14, 95);
      sfx('flip');
    }
    if (event === 'duck') {
      dust.burst(player.x, 4, 40);
      sfx('duck');
    }
    if (event === 'dashJump') {
      dust.burst(player.x, 10, 120, -player.facing);
      sfx('dash');
    }
    if (event === 'land') {
      const hard = player.impact > 300;
      dust.burst(player.x, hard ? 16 : 8, hard ? 100 : 70);
      sfx(hard ? 'landHard' : 'land');
    }
    if (event === 'turn' && Math.abs(player.vx) > 60) {
      dust.burst(player.x, 4, 60, -player.facing);
      sfx('turn');
    }
  }
  if (snowman.alive && !player.dead && player.collide(snowman.box) === 'top') {
    dust.spark(player.x, player.y, 6, 60);
    sfx('land');
  }
  for (const event of combat.step(STEP, controls, player, view.width, snowman.alive ? [snowman.box] : [])) onCombat(event);
  if (combat.aiming && !stopAim) stopAim = sfx('aim');
  else if (!combat.aiming && stopAim) {
    stopAim();
    stopAim = null;
  }
  if (player.dead) {
    respawn -= STEP;
    if (respawn <= 0) restart();
  }

  // No tempo lento, inimigos e projéteis andam menos a cada passo; o pinguim, não.
  const pace = chronos > 0 ? CHRONOS.speed : 1;
  chronos = Math.max(0, chronos - STEP);
  const { hitPlayer, hitSelf, hitAlly, broken, tossed, rebuilding } = snowman.step(STEP * pace, player, view.width, ally);
  if (hitAlly) breakAlly();
  if (ally) stepAlly(ally);
  if (tossed) sfx('toss', snowman.x);
  if (rebuilding) sfx('rebuild', snowman.x);
  if (hitPlayer) onBall(hitPlayer);
  if (hitSelf) {
    dust.spark(hitSelf.x, hitSelf.y, 16, 130);
    freeze = 0.05;
    strike(Math.sign(hitSelf.vx), 130, hitSelf.x, hitSelf.y);
  }
  for (const ball of broken) {
    // As que saem da tela somem em silêncio.
    if (ball.y <= -2) continue;
    dust.spark(ball.x, -2, 5, 50, -Math.PI / 2, 1);
    sfx('splat', ball.x);
  }

  penguin.arm = combat.stabbing ? combat.stabAngle
    : combat.aiming ? combat.aim
    : combat.guarding ? (player.facing > 0 ? 0 : Math.PI)
    : null;
  // No perfeito o corpo entra no contragolpe; no bloqueio, recua com a pancada.
  penguin.brace = !combat.guarding ? null : !combat.recovering ? 0.5 : combat.defense === 'perfect' ? 4 : -3;
  penguin.update(STEP, player);
  if (penguin.stepped) sfx('step', player.x, { rate: combat.aiming ? 0.92 : 1 });
  spearView.update(STEP, player, combat);
  dust.update(STEP * pace);
  bubble.update(STEP, chronos > 0, player.x, player.y - 11);
}

function onCombat(event: CombatEvent) {
  const hand = handOf(player);
  if (event.type === 'stab') sfx('stab');
  if (event.type === 'parry') sfx('guard');
  if (event.type === 'full') {
    dust.spark(hand.x, hand.y - 4, 9, 100);
    sfx('full');
  }
  if (event.type === 'throw') {
    dust.spark(hand.x, hand.y, 3 + 6 * event.power, 60 + 120 * event.power, combat.spear.angle + Math.PI, 0.5);
    if (event.power > 0.9) shake = 0.08;
    // Mais força soa mais rápido e mais alto.
    sfx('throw', player.x, { volume: 0.6 + 0.4 * event.power, rate: 0.88 + 0.27 * event.power });
  }
  if (event.type === 'stick' || event.type === 'drop') {
    dust.burst(combat.spear.x, 5, 40);
    sfx(event.type, combat.spear.x);
  }
  if (event.type === 'pickup') {
    dust.spark(hand.x, hand.y, 6, 50);
    sfx('pickup');
  }
  if (event.type === 'recall') {
    dust.ring(combat.spear.x, combat.spear.y, 0, LOYAL);
    dust.spark(combat.spear.x, combat.spear.y, 12, 110, -Math.PI / 2, 1.8, LOYAL);
    sfx('recall', combat.spear.x);
  }
  if (event.type === 'catch') {
    dust.star(hand.x, hand.y, 9, '#a6fff0');
    dust.spark(hand.x, hand.y, 12, 100, 0, Math.PI, LOYAL);
    sfx('pickup');
  }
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
  sfx(critical ? 'critical' : 'hit', x);
  if (critical) {
    dust.ring(x, y);
    dust.spark(x, y, 14, 170, 0, Math.PI, '#ffd25a');
    freeze = Math.max(freeze, 0.1);
    shake = 0.14;
  }
  if (destroyed) {
    sfx('crumble', snowman.x);
    dust.spark(snowman.x, -12, 34, 150, -Math.PI / 2, 1.6, '#f6f4ef');
    dust.burst(snowman.x, 16, 90);
    freeze = Math.max(freeze, 0.12);
    shake = 0.18;
  }
}

/** O parry perfeito ativa a habilidade equipada. */
function useSkill() {
  if (menu.skill === 'chronos') {
    chronos = CHRONOS.time;
    // Ativar de novo recomeça a contagem e o som.
    stopSlowmo?.();
    stopSlowmo = null;
    dust.ring(player.x, player.y - 11);
    dust.ring(player.x, player.y - 11, 0.1);
  }
  if (menu.skill === 'loyalty') {
    combat.gainLoyalty();
    dust.ring(player.x, player.y - 11, 0.12, LOYAL);
    dust.spark(player.x, player.y - 11, 14, 120, 0, Math.PI, LOYAL);
  }
  if (menu.skill === 'ally') {
    // Só um por vez: o novo toma o lugar do antigo, que se desmancha.
    breakAlly();
    // Atrás do pinguim, longe do inimigo; sem espaço ali, na frente.
    const side = snowman.x > player.x ? -1 : 1;
    const behind = player.x + side * 28;
    ally = new Ally(behind > 12 && behind < view.width - 12 ? behind : player.x - side * 28);
    sfx('rebuild', ally.x);
    dust.burst(ally.x, 14, 80);
    dust.spark(ally.x, -12, 14, 90, -Math.PI / 2, 1.6, '#8fd0f5');
  }
}

function stepAlly(friend: Ally) {
  const { hitEnemy, broken, tossed } = friend.step(STEP, snowman, view.width);
  if (tossed) sfx('toss', friend.x);
  for (const ball of hitEnemy) {
    snowman.freeze(Math.sign(ball.vx));
    dust.spark(ball.x, ball.y, 9, 90, ball.vx > 0 ? Math.PI : 0, 1.2, '#8fd0f5');
    sfx('splat', ball.x);
  }
  for (const ball of broken) if (ball.y > -2) dust.spark(ball.x, -2, 5, 50, -Math.PI / 2, 1);
}

function breakAlly() {
  if (!ally) return;
  sfx('crumble', ally.x);
  dust.spark(ally.x, -12, 26, 130, -Math.PI / 2, 1.6, '#f6f4ef');
  dust.burst(ally.x, 12, 80);
  ally = null;
}

/** Depois de cair, tudo volta ao começo da luta. */
function restart() {
  player.revive(view.width * 0.3);
  combat.reset();
  snowman.reset();
  chronos = 0;
  bubble.reset();
  ally = null;
  sfx('revive');
  dust.burst(player.x, 14, 80);
  dust.spark(player.x, -11, 14, 90);
}

/** Uma bola de neve chegou no pinguim: aparada, devolvida ou no alvo. */
function onBall(ball: Ball) {
  // O lado de onde a bola veio, mesmo que ela já esteja passando do corpo.
  const from = ball.vx < 0 ? 1 : -1;
  const defense = combat.defend(player.facing, from);
  if (defense === 'perfect') {
    snowman.reflect(ball);
    useSkill();
    sfx('perfect');
    dust.star(ball.x, ball.y, 17, '#ffe9a8');
    dust.ring(ball.x, ball.y);
    dust.ring(ball.x, ball.y, 0.07);
    dust.spark(ball.x, ball.y, 12, 170, from > 0 ? 0 : Math.PI, 1);
    dust.spark(ball.x, ball.y, 10, 130, 0, Math.PI, '#ffd25a');
    freeze = 0.11;
    shake = 0.12;
    return;
  }
  ball.dead = true;
  dust.spark(ball.x, ball.y, 9, 90, from > 0 ? 0 : Math.PI, 1.2);
  if (defense === 'block') {
    player.vx = -from * 70;
    dust.star(ball.x, ball.y, 8);
    if (player.grounded) dust.burst(player.x, 4, 60, -from);
    sfx('block');
    freeze = 0.04;
  } else {
    player.facing = from;
    player.knock(-from * 110, -150, 0.35);
    player.dead = true;
    sfx('hurt');
    combat.disarm(player);
    respawn = 1.5;
    shake = 0.2;
    freeze = 0.14;
  }
}

/** Liga e desliga a câmera lenta do som; pausar interrompe o fundo, e voltar retoma do mesmo ponto. */
function updateSlowmo() {
  sound.setSlow(chronos > 0);
  const on = chronos > 0 && !menu.open;
  if (on && !stopSlowmo) stopSlowmo = sfx('slowmo', view.width / 2, { from: CHRONOS.time - chronos, raw: true });
  else if (!on && stopSlowmo) {
    stopSlowmo();
    stopSlowmo = null;
  }
}

/** No tempo lento, as bolas deixam no ar as posições por onde passaram. */
function drawEchoes() {
  if (chronos <= 0) return;
  ctx.fillStyle = '#ffffff';
  for (const b of [...snowman.balls, ...(ally?.balls ?? [])]) {
    for (let k = 4; k > 0; k--) {
      ctx.globalAlpha = 0.4 - k * 0.08;
      ctx.fillRect(Math.round(b.x - b.vx * k * 0.035) - 1, groundY + Math.round(b.y - b.vy * k * 0.035) - 1, 3, 3);
    }
  }
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.fillStyle = SKY;
  ctx.fillRect(0, 0, view.width, groundY);
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, groundY, view.width, view.height - groundY);
  ctx.fillStyle = GROUND_EDGE;
  ctx.fillRect(0, groundY + 2, view.width, 1);

  ctx.save();
  if (shake > 0 && !menu.open) ctx.translate(Math.round(Math.random() * 2 - 1), Math.round(Math.random() * 2 - 1));
  penguin.drawGhosts(plot);
  snowman.draw(plot, groundY);
  ally?.draw(plot, groundY);
  bubble.draw(ctx, view, groundY);
  drawEchoes();
  // Mirando, a lança passa por trás para não cobrir o rosto.
  if (combat.aiming) spearView.draw(plot, groundY, player, penguin, combat);
  penguin.draw(plot, player.x, groundY + player.y, player);
  if (!combat.aiming) spearView.draw(plot, groundY, player, penguin, combat);
  dust.draw(plot, groundY);
  if (!player.dead && combat.loyalty > 0) {
    drawStatuses(ctx, [{ skill: 'loyalty', stacks: combat.loyalty }], player.x, Math.round(groundY + player.y) - 32);
  }
  if (snowman.alive) {
    const statuses: Status[] = [];
    if (chronos > 0) statuses.push({ skill: 'chronos', left: chronos / CHRONOS.time });
    if (snowman.chill > 0) statuses.push({ skill: 'ally', stacks: snowman.chill });
    // Logo acima da barra de vida.
    drawStatuses(ctx, statuses, snowman.x, groundY + snowman.box.y0 - 16);
  }
  ctx.restore();

  const { x: aimX, y: aimY } = input.aim;
  const jump = jumpKind(aimX, aimY);
  if (!menu.open) drawHud(ctx, input, {
    jump,
    parryTurn: combat.parrying ? Math.floor((combat.parryAge / COMBAT.parryWindow) * 4) : 0,
    jumpSide: aimX < 0 ? -1 : 1,
    fill: { jump: 1, attack: combat.power, parry: 1 },
    ready: { jump: !player.dead && (jump === 'duck' || player.jumpReady), attack: !player.dead && (combat.armed ? combat.stabReady : combat.canPick), parry: !player.dead && combat.armed && combat.parryReady },
    pickup: combat.canPick,
  });
  menu.draw(ctx);
}

function frame(now: number) {
  // Depois de uma pausa longa, retoma de onde parou em vez de simular tudo.
  if (!menu.open) pending += Math.min(0.1, (now - last) / 1000);
  last = now;
  layout();
  while (pending >= STEP) {
    step();
    pending -= STEP;
  }
  updateSlowmo();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
