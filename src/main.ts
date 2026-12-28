import { TimeBubble } from './bubble';
import { Brain } from './brain';
import { COMBAT, handOf, type Defense, type CombatEvent } from './combat';
import { stepDuel } from './duel';
import { Dust } from './dust';
import { Fighter, type Twin } from './fighter';
import { drawHud } from './hud';
import { Input, type View } from './input';
import { Menu, drawBadge, drawStatuses, type Mode, type Status } from './menu';
import { CLONE_PALETTE, CLONE_TWIN_PALETTE, Penguin, TWIN_PALETTE, type Plot } from './penguin';
import { jumpKind, type PlayerEvent } from './player';
import { BLUE_TWIN, CHRONOS, SKILLS, SKILL_NAMES, TWIN_TIME, type SkillName } from './skills';
import { Ally, CHILL, Snowman, drawSnowman, type Ball } from './snowman';
import { Sound, type SoundName, type SoundOptions } from './sound';
import { CLONE_BINDING, SpearView, TWIN_BINDING } from './spear';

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
const bubble = new TimeBubble();
/** Interrompe o som de fundo do tempo lento, se estiver tocando. */
let stopSlowmo: (() => void) | null = null;
const input = new Input(canvas, view, (x, y) => {
  const action = menu.tap(x, y);
  if (action === 'toggle') onPause();
  if (action === 'restart') {
    onPause();
    freeze = shake = 0;
    restart();
  }
  if (action === 'mute') {
    sound.setMuted(menu.muted);
    // Só se ouve ao religar.
    sfx('pickup');
  }
  if (action === 'skill') {
    // Trocar encerra o que estava ativo: só vale uma por vez.
    twins.clear();
    me.fighter.clearSkill();
    me.fighter.skill = menu.skill;
    sfx('pickup');
  }
  if (action === 'home') {
    onPause();
    clearFight();
  }
  if (action === 'snowman' || action === 'clone') {
    mode = action;
    input.reset();
    clearFight();
    restart();
  }
  return action !== null;
});

/** Um lutador com o que é preciso para mostrá-lo. */
interface Actor {
  fighter: Fighter;
  penguin: Penguin;
  spear: SpearView;
  /** Interrompe o rangido da lança sendo puxada, se estiver tocando. */
  stopAim: (() => void) | null;
}
const me: Actor = { fighter: new Fighter(), penguin: new Penguin(), spear: new SpearView(), stopAim: null };
const clone: Actor = { fighter: new Fighter(), penguin: new Penguin(CLONE_PALETTE), spear: new SpearView(CLONE_BINDING), stopAim: null };
/** Os irmãos em cena; cada um ganha a sua aparência ao entrar. */
const twins = new Map<Fighter, Actor>();
const { player, combat } = me.fighter;
me.fighter.skill = menu.skill;
const brain = new Brain();
/** O boneco de neve visto pelo cérebro do irmão: um adversário sem lança, com as suas bolas. */
const decoy = new Fighter();
const decoyBalls = decoy.ally = new Ally(0);
/** Contra quem é a luta. */
let mode: Mode = 'snowman';
/** Tempo restante mostrando a habilidade que o clone recebeu. */
let badge = 0;
const dust = new Dust();
const snowman = new Snowman();
const sound = new Sound(menu.muted);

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
  for (const { fighter, penguin } of [me, clone, ...twins.values()]) {
    const start = fighter === me.fighter ? 0.3 : 0.78;
    const from = fighter.player.x;
    fighter.player.x = old ? (from / old) * width : width * start;
    penguin.shift(fighter.player.x - from);
    if (old) fighter.combat.resize(width / old, width);
    for (const ally of fighter.throwers) {
      ally.x *= width / old;
      ally.balls = [];
    }
  }
  snowman.home = width * 0.78;
  snowman.x = old ? (snowman.x / old) * width : snowman.home;
  snowman.balls = [];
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
  if (menu.open) hushAims();
}

function hushAims() {
  for (const actor of [me, clone, ...twins.values()]) {
    actor.stopAim?.();
    actor.stopAim = null;
  }
}
addEventListener('keydown', (e) => {
  if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return;
  const before = menu.open;
  menu.togglePause();
  if (menu.open !== before) onPause();
});

let last = performance.now();
let pending = 0;

function step() {
  if (freeze > 0) {
    freeze -= STEP;
    return;
  }
  shake = Math.max(0, shake - STEP);
  if (mode === 'clone') stepClone();
  else stepSnowman();
  if (respawn > 0) {
    respawn -= STEP;
    if (respawn <= 0) restart();
  }
  dust.update(STEP * (slowOwner() ? CHRONOS.speed : 1));
  const owner = slowOwner() ?? bubbleOwner;
  bubbleOwner = owner;
  bubble.update(STEP, slowOwner() !== null, owner.fighter.x, owner.fighter.player.y - 11);
}

/** Quem ativou o tempo lento, se alguém. */
function slowOwner(): Actor | null {
  return me.fighter.chronos > 0 ? me : clone.fighter.chronos > 0 ? clone : null;
}
let bubbleOwner = me;

/** Quem mostra este lutador. */
function actorOf(fighter: Fighter): Actor {
  return fighter === me.fighter ? me : fighter === clone.fighter ? clone : twins.get(fighter)!;
}

/** O irmão entra em cena. */
function enter({ fighter }: Twin, owner: Actor) {
  const mine = owner === me;
  twins.set(fighter, { fighter, penguin: new Penguin(mine ? TWIN_PALETTE : CLONE_TWIN_PALETTE), spear: new SpearView(mine ? TWIN_BINDING : CLONE_BINDING), stopAim: null });
  sfx('revive', fighter.x);
  dust.burst(fighter.x, 14, 80);
  dust.ring(fighter.x, -11, 0, SKILLS.twin.color);
  dust.spark(fighter.x, -11, 16, 110, 0, Math.PI, SKILLS.twin.color);
}

/** O irmão some em faíscas azuis. */
function leave(fighter: Fighter) {
  twins.get(fighter)?.stopAim?.();
  if (!twins.delete(fighter)) return;
  const { x, y } = fighter.player;
  dust.spark(x, y - 11, 24, 100, 0, Math.PI, SKILLS.twin.color);
  dust.burst(x, 8, 60);
  sfx('recall', x, { volume: 0.6 });
}

function stepClone() {
  badge -= STEP;
  const pair = [me.fighter, clone.fighter] as const;
  const paces = [pair[0].paceAgainst(pair[1]), pair[1].paceAgainst(pair[0])] as const;
  const buttons = [input.read(), brain.think(STEP, pair[1], pair[0].team, view.width)] as const;
  for (const event of stepDuel(STEP, pair, buttons, view.width)) {
    if (event.type === 'toss') sfx('toss', event.x);
    else if (event.type === 'crumble') crumble(event.x);
    else if (event.type === 'splat') {
      dust.spark(event.x, -2, 5, 50, -Math.PI / 2, 1);
      sfx('splat', event.x);
    } else if (event.type === 'clash') {
      const { victim, defense, from, kind, x, y } = event;
      const actor = actorOf(victim);
      if (kind === 'ball' && defense !== 'perfect') dust.spark(x, y, 9, 90, from > 0 ? 0 : Math.PI, 1.2, '#8fd0f5');
      showClash(actor, defense, from, x, y);
      // Perder o irmão não encerra a luta.
      if (!victim.alive && !twins.has(victim) && respawn <= 0) respawn = 1.5;
    } else if (event.type === 'leave') leave(event.who);
    else {
      const actor = actorOf(event.who);
      if (event.type === 'body') onBody(actor, event.event);
      if (event.type === 'bounce') onBounce(actor);
      if (event.type === 'combat') onCombat(actor, event.event);
      if (event.type === 'skill') {
        if (event.replaced !== null) crumble(event.replaced);
        showSkill(actor, event.skill);
      }
    }
  }
  updateActor(me, STEP * paces[0]);
  updateActor(clone, STEP * paces[1]);
  pair.forEach(({ twin }, i) => twin && updateActor(actorOf(twin.fighter), STEP * paces[i]!));
}

/** Som, pose e lança acompanham o que o lutador faz. */
function updateActor(actor: Actor, dt: number) {
  const { penguin, spear, fighter: { player, combat } } = actor;
  if (combat.aiming && !actor.stopAim) actor.stopAim = sfx('aim', player.x);
  else if (!combat.aiming && actor.stopAim) {
    actor.stopAim();
    actor.stopAim = null;
  }
  penguin.arm = combat.stabbing ? combat.stabAngle
    : combat.aiming ? combat.aim
    : combat.guarding ? (player.facing > 0 ? 0 : Math.PI)
    : null;
  // No perfeito o corpo entra no contragolpe; no bloqueio, recua com a pancada.
  penguin.brace = !combat.guarding ? null : !combat.recovering ? 0.5 : combat.defense === 'perfect' ? 4 : -3;
  penguin.update(dt, player);
  if (penguin.stepped) sfx('step', player.x, { rate: combat.aiming ? 0.92 : 1 });
  spear.update(dt, player, combat);
}

function onBounce({ fighter: { player } }: Actor) {
  dust.spark(player.x, player.y, 6, 60);
  sfx('land', player.x);
}

function onBody({ fighter: { player }, penguin }: Actor, event: PlayerEvent) {
  penguin.react(event, player);
  if (event === 'jump') {
    dust.burst(player.x, 5, 45);
    sfx('jump', player.x);
  }
  if (event === 'highJump') {
    dust.burst(player.x, 14, 95);
    sfx('flip', player.x);
  }
  if (event === 'duck') {
    dust.burst(player.x, 4, 40);
    sfx('duck', player.x);
  }
  if (event === 'dashJump') {
    dust.burst(player.x, 10, 120, -player.facing);
    sfx('dash', player.x);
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

function stepSnowman() {
  const { fighter } = me;
  const controls = { ...input.read(), slow: combat.aiming };
  for (const event of player.step(STEP, controls, 0, view.width)) onBody(me, event);
  if (snowman.alive && !player.dead && player.collide(snowman.box) === 'top') onBounce(me);
  for (const event of combat.step(STEP, controls, player, view.width, snowman.alive ? [snowman.box] : [])) {
    onCombat(me, event);
    if (event.type === 'hit') strikeWith(event);
  }
  // No tempo lento, inimigos e projéteis andam menos a cada passo; o pinguim, não.
  const pace = fighter.chronos > 0 ? CHRONOS.speed : 1;
  fighter.chronos = Math.max(0, fighter.chronos - STEP);
  const { hitPlayer, hitSelf, hitAlly, broken, tossed, rebuilding } = snowman.step(STEP * pace, player, view.width, fighter.ally ?? (fighter.twin?.fighter.alive ? fighter.twin.fighter : null));
  if (hitAlly && fighter.twin) onTwinBall(fighter.twin.fighter, hitAlly);
  else if (hitAlly) breakAlly();
  if (fighter.twin) stepTwin(fighter.twin);
  for (const ally of fighter.throwers) stepAlly(ally);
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

  updateActor(me, STEP);
}

function onCombat({ fighter: { player, combat } }: Actor, event: CombatEvent) {
  const hand = handOf(player);
  if (event.type === 'stab') sfx('stab', player.x);
  if (event.type === 'parry') sfx('guard', player.x);
  if (event.type === 'full') {
    dust.spark(hand.x, hand.y - 4, 9, 100);
    sfx('full', player.x);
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
    sfx('pickup', player.x);
  }
  if (event.type === 'recall') {
    dust.ring(combat.spear.x, combat.spear.y, 0, LOYAL);
    dust.spark(combat.spear.x, combat.spear.y, 12, 110, -Math.PI / 2, 1.8, LOYAL);
    sfx('recall', combat.spear.x);
  }
  if (event.type === 'catch') {
    dust.star(hand.x, hand.y, 9, '#a6fff0');
    dust.spark(hand.x, hand.y, 12, 100, 0, Math.PI, LOYAL);
    sfx('pickup', player.x);
  }
  if (event.type === 'hit') {
    dust.spark(event.x, event.y, 8 + event.power * 14, 90 + event.power * 75, event.angle + Math.PI, 1);
    freeze = 0.035 + event.power * 0.045;
    if (event.power > 0.4) shake = 0.1;
  }
}

/** Uma lança acertou o boneco de neve. */
function strikeWith(hit: Extract<CombatEvent, { type: 'hit' }>) {
  strike(Math.cos(hit.angle) >= 0 ? 1 : -1, hit.kind === 'stab' ? 70 : 105 + hit.power * 90, hit.x, hit.y);
}

/** Aplica o dano no boneco, com destaque para golpes na cabeça e para o último. */
function strike(direction: number, power: number, x: number, y: number) {
  showStrike(snowman.hit(direction, power, y), x, y);
}

function showStrike({ critical, destroyed }: { critical: boolean; destroyed: boolean }, x: number, y: number) {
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

/** O parry perfeito ativou a habilidade equipada. */
function showSkill(actor: Actor, skill: SkillName) {
  const { player, ally, twin } = actor.fighter;
  if (skill === 'twin' && twin) enter(twin, actor);
  if (skill === 'chronos') {
    // Ativar de novo recomeça a contagem e o som.
    stopSlowmo?.();
    stopSlowmo = null;
    dust.ring(player.x, player.y - 11);
    dust.ring(player.x, player.y - 11, 0.1);
  }
  if (skill === 'loyalty') {
    dust.ring(player.x, player.y - 11, 0.12, LOYAL);
    dust.spark(player.x, player.y - 11, 14, 120, 0, Math.PI, LOYAL);
  }
  if (skill === 'ally' && ally) {
    sfx('rebuild', ally.x);
    dust.burst(ally.x, 14, 80);
    dust.spark(ally.x, -12, 14, 90, -Math.PI / 2, 1.6, '#8fd0f5');
  }
}

/** O irmão contra o boneco de neve. */
function stepTwin(twin: Twin) {
  const { fighter, brain: mind } = twin;
  if (!twin.tick(STEP)) {
    me.fighter.twin = null;
    leave(fighter);
    return;
  }
  const actor = actorOf(fighter);
  decoy.player.x = snowman.x;
  decoy.player.dead = !snowman.alive;
  decoy.combat.spear.state = 'grounded';
  decoyBalls.x = snowman.x;
  decoyBalls.balls = snowman.balls;
  const controls = mind.think(STEP, fighter, [decoy], view.width);
  for (const event of fighter.player.step(STEP, { ...controls, slow: fighter.combat.aiming }, 0, view.width)) onBody(actor, event);
  if (snowman.alive && fighter.alive && fighter.player.collide(snowman.box) === 'top') onBounce(actor);
  for (const event of fighter.combat.step(STEP, controls, fighter.player, view.width, snowman.alive ? [snowman.box] : [])) {
    onCombat(actor, event);
    if (event.type === 'hit') strikeWith(event);
  }
  updateActor(actor, STEP);
}

/** Uma bola chegou no irmão, que se defende como o jogador, mas sem ativar habilidade. */
function onTwinBall(twin: Fighter, ball: Ball) {
  const from = ball.vx < 0 ? 1 : -1;
  const defense = twin.combat.defend(twin.player.facing, from);
  if (defense === 'perfect') snowman.reflect(ball);
  else if (defense === 'block') twin.player.vx = -from * 70;
  else twin.fall(from);
  showClash(actorOf(twin), defense, from, ball.x, ball.y);
}

function stepAlly(friend: Ally) {
  const { hitEnemy, broken, tossed } = friend.step(STEP, [snowman], view.width);
  if (tossed) sfx('toss', friend.x);
  for (const { ball } of hitEnemy) {
    showStrike(snowman.freeze(Math.sign(ball.vx)), ball.x, ball.y);
    freeze = Math.max(freeze, 0.04);
    dust.spark(ball.x, ball.y, 9, 90, ball.vx > 0 ? Math.PI : 0, 1.2, '#8fd0f5');
    sfx('splat', ball.x);
  }
  for (const ball of broken) if (ball.y > -2) dust.spark(ball.x, -2, 5, 50, -Math.PI / 2, 1);
}

function breakAlly() {
  const { ally } = me.fighter;
  if (!ally) return;
  crumble(ally.x);
  me.fighter.breakAlly();
}

/** Um boneco aliado se desmancha. */
function crumble(x: number) {
  sfx('crumble', x);
  dust.spark(x, -12, 26, 130, -Math.PI / 2, 1.6, '#f6f4ef');
  dust.burst(x, 12, 80);
}

/** Limpa o que sobrou da luta anterior. */
function clearFight() {
  freeze = shake = respawn = 0;
  hushAims();
  twins.clear();
  for (const { fighter } of [me, clone]) fighter.clearSkill();
  bubble.reset();
}

/** Depois de alguém cair, tudo volta ao começo da luta. */
function restart() {
  respawn = 0;
  hushAims();
  twins.clear();
  me.fighter.reset(view.width * 0.3, 1);
  bubble.reset();
  if (mode === 'clone') {
    clone.fighter.skill = SKILL_NAMES[Math.floor(Math.random() * SKILL_NAMES.length)]!;
    clone.fighter.reset(view.width * 0.78, -1);
    brain.reset();
    badge = 2;
  } else snowman.reset();
  sfx('revive');
  for (const { fighter: { player } } of mode === 'clone' ? [me, clone] : [me]) {
    dust.burst(player.x, 14, 80);
    dust.spark(player.x, -11, 14, 90);
  }
}

/** Uma bola de neve chegou no pinguim: aparada, devolvida ou no alvo. */
function onBall(ball: Ball) {
  // O lado de onde a bola veio, mesmo que ela já esteja passando do corpo.
  const from = ball.vx < 0 ? 1 : -1;
  const defense = combat.defend(player.facing, from);
  if (defense === 'perfect') {
    snowman.reflect(ball);
    // Só um aliado por vez: o novo toma o lugar do antigo, que se desmancha.
    if (me.fighter.skill === 'ally') breakAlly();
    if (me.fighter.skill === 'twin' && me.fighter.twin) leave(me.fighter.twin.fighter);
    const skill = me.fighter.useSkill(snowman.x, view.width);
    if (skill) showSkill(me, skill);
  } else {
    ball.dead = true;
    dust.spark(ball.x, ball.y, 9, 90, from > 0 ? 0 : Math.PI, 1.2);
    if (defense === 'block') player.vx = -from * 70;
    else {
      me.fighter.fall(from);
      respawn = 1.5;
    }
  }
  showClash(me, defense, from, ball.x, ball.y);
}

/** Efeitos de um golpe que chegou em alguém: devolvido, bloqueado ou certeiro. */
function showClash({ fighter: { player } }: Actor, defense: Defense, from: 1 | -1, x: number, y: number) {
  if (defense === 'perfect') {
    sfx('perfect', player.x);
    dust.star(x, y, 17, '#ffe9a8');
    dust.ring(x, y);
    dust.ring(x, y, 0.07);
    dust.spark(x, y, 12, 170, from > 0 ? 0 : Math.PI, 1);
    dust.spark(x, y, 10, 130, 0, Math.PI, '#ffd25a');
    freeze = 0.11;
    shake = 0.12;
  } else if (defense === 'block') {
    dust.star(x, y, 8);
    if (player.grounded) dust.burst(player.x, 4, 60, -from);
    sfx('block', player.x);
    freeze = 0.04;
  } else {
    sfx('hurt', player.x);
    dust.spark(x, y, 16, 130, from > 0 ? Math.PI : 0, 1.2);
    shake = 0.2;
    freeze = 0.14;
  }
}

/** Liga e desliga a câmera lenta do som; pausar interrompe o fundo, e voltar retoma do mesmo ponto. */
function updateSlowmo() {
  const owner = slowOwner();
  sound.setSlow(owner !== null);
  const on = owner !== null && !menu.open;
  if (on && !stopSlowmo) stopSlowmo = sfx('slowmo', view.width / 2, { from: CHRONOS.time - owner.fighter.chronos, raw: true });
  else if (!on && stopSlowmo) {
    stopSlowmo();
    stopSlowmo = null;
  }
}

/** O adversário de cada modo, no cartão da tela inicial. */
function drawFoe(which: Mode, x: number, y: number) {
  if (which === 'snowman') {
    drawSnowman(plot, y, { x, facing: -1, tilt: 0, melt: 0, winding: 0, swing: 0, flash: false, stun: 0, chill: false, ally: false });
    return;
  }
  const { fighter: { player, combat }, penguin, spear } = clone;
  penguin.shift(x - player.x);
  player.x = x;
  penguin.draw(plot, x, y, player);
  spear.draw(plot, y, player, penguin, combat);
}

/** Na tela inicial, o clone respira parado no cartão. */
function idleHome(dt: number) {
  const { fighter, penguin, spear } = clone;
  if (!fighter.player.grounded || fighter.player.dead || !fighter.combat.armed || fighter.player.facing > 0) fighter.reset(fighter.x, -1);
  penguin.arm = penguin.brace = null;
  penguin.update(dt, fighter.player);
  spear.update(dt, fighter.player, fighter.combat);
}

function drawFight() {
  const actors = [...twins.values(), ...(mode === 'clone' ? [clone, me] : [me])];
  for (const { penguin } of actors) penguin.drawGhosts(plot);
  if (mode === 'snowman') snowman.draw(plot, groundY);
  for (const { fighter } of actors) for (const ally of fighter.throwers) ally.draw(plot, groundY);
  for (const { fighter: { player, combat }, penguin, spear } of actors) {
    // Mirando, a lança passa por trás para não cobrir o rosto.
    if (combat.aiming) spear.draw(plot, groundY, player, penguin, combat);
    penguin.draw(plot, player.x, groundY + player.y, player);
    if (!combat.aiming) spear.draw(plot, groundY, player, penguin, combat);
  }
  dust.draw(plot, groundY);

  // Cada status aparece em cima de quem o sofre.
  for (const { fighter } of actors) {
    if (!fighter.alive) continue;
    const owner = [me.fighter, clone.fighter].find((f) => f.team.includes(fighter));
    const foe = owner === me.fighter ? clone.fighter : me.fighter;
    const statuses: Status[] = [];
    if (owner !== fighter && owner?.twin) statuses.push({ skill: 'twin', left: owner.twin.left / TWIN_TIME, colors: owner === clone.fighter ? BLUE_TWIN : undefined });
    if (fighter.combat.loyalty > 0) statuses.push({ skill: 'loyalty', stacks: fighter.combat.loyalty });
    if (mode === 'clone' && foe.chronos > 0) statuses.push({ skill: 'chronos', left: foe.chronos / CHRONOS.time });
    const top = Math.round(groundY + fighter.player.y) - 32;
    if (fighter === clone.fighter && badge > 0 && fighter.skill) drawBadge(ctx, fighter.skill, fighter.x, top + 2);
    else drawStatuses(ctx, statuses, fighter.x, top);
  }
  if (mode === 'snowman' && snowman.alive) {
    const { chronos } = me.fighter;
    const statuses: Status[] = [];
    if (chronos > 0) statuses.push({ skill: 'chronos', left: chronos / CHRONOS.time });
    if (snowman.chill > 0) statuses.push({ skill: 'ally', left: snowman.chill / CHILL.time });
    // Logo acima da barra de vida.
    drawStatuses(ctx, statuses, snowman.x, groundY + snowman.box.y0 - 16);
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
  if (shake > 0 && !menu.open) ctx.translate(Math.round(Math.random() * 2 - 1), Math.round(Math.random() * 2 - 1));
  // Só o cenário muda de cor: personagens e projéteis vêm por cima.
  bubble.draw(ctx, view, groundY);
  if (!menu.home) drawFight();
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
  menu.draw(ctx, drawFoe);
}

function frame(now: number) {
  // Depois de uma pausa longa, retoma de onde parou em vez de simular tudo.
  const passed = Math.min(0.1, (now - last) / 1000);
  if (!menu.open) pending += passed;
  if (menu.home) idleHome(passed);
  last = now;
  layout();
  while (pending >= STEP && !menu.open) {
    step();
    pending -= STEP;
  }
  updateSlowmo();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
