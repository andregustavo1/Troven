import { TimeBubble } from './bubble';
import { Bear, type BearHit } from './bear';
import { Brain } from './brain';
import { COMBAT, handOf, type Combat, type Defense, type CombatEvent } from './combat';
import { Health } from './health';
import { Spectrum, type EchoHit } from './spectrum';
import { FROST, Ice } from './ice';
import { stepDuel, type Buttons } from './duel';
import { Drop } from './drop';
import { Dust } from './dust';
import { Fighter, type Twin } from './fighter';
import { drawHud } from './hud';
import { Input, type View } from './input';
import { Menu, drawStatuses, type Mode, type Status } from './menu';
import { CLONE_PALETTE, CLONE_TWIN_PALETTE, Penguin, SPECTRUM_PALETTE, TWIN_PALETTE, type Plot } from './penguin';
import { jumpKind, type Player, type PlayerEvent } from './player';
import { BLUE_TWIN, CHRONOS, CRONUS, SKILLS, SPECTRUM, TWIN_TIME, type SkillName } from './skills';
import { Ally, CHILL, CHILL_TINT, Snowman, drawStars, frost, type Ball } from './snowman';
import { Sound, type BeastSound, type Prize, type SoundName, type SoundOptions } from './sound';
import { SKIN_NAMES, STAFF_GLOW, STAFF_SKILL, type SkinName } from './skins';
import { isUpright, TurnScreen } from './turn';
import { Hall, stands, type Stand } from './hall';
import { STAFF_BOSS, drawTrophy } from './trophies';
import { Scenery, campHome, drawVeil, type Place } from './scenery';
import { ENTRY } from './entrance';
import { AIR, CLONE_BINDING, SpearView, TWIN_BINDING, drawSpear, mix } from './spear';
import { Mammoth, type MammothHit } from './mammoth';
import { hash } from './flame';
import { Phoenix, REBIRTH, type PhoenixHit } from './phoenix';
import { FIRE, ROYAL, drawFireWings, drawPillar } from './phoenix-art';
import { Skraev, type SkraevHit } from './skraev';
import { TENSE, type Tense } from './skraev-art';
import { WOLF_MELT, Wolf, type Bite } from './wolf';
import { WOLF_DESIGNS } from './wolf-art';

/** Menor lado da tela, em pixels do jogo (aproximado: a escala é sempre inteira). */
const TARGET_SIZE = 180;
const STEP = 1 / 120;
/** Vida de cada pinguim no combate. */
const DUEL_LIFE = 3;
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
  // Com a cortina fechando, nada mais se escolhe.
  if (leaving()) return true;
  const [hand, back] = [menu.skin, menu.stowed];
  const action = menu.tap(x, y);
  if (action === 'toggle') onPause();
  if (action === 'restart') {
    onPause();
    const again = () => {
      freeze = shake = 0;
      veil = null;
      retry();
    };
    // Voltar à aldeia troca de cenário.
    if (mode === 'snowman' && stage !== 'snowman') travel(again);
    else again();
  }
  if (action === 'mute') {
    sound.setMuted(menu.muted);
    // Só se ouve ao religar.
    sfx('pickup');
  }
  if (action === 'staff') {
    // Trocados de lugar na janela, cada cajado leva a sua lança, esteja ela onde estiver.
    if (menu.skin === back) exchange();
    if (menu.stowed !== hand && menu.stowed !== back) combat.other.state = 'held';
    wield();
    sfx('pickup');
  }
  if (action === 'home') {
    onPause();
    travel(() => {
      menu.leave();
      clearFight();
    });
  }
  if (action === 'snowman' || action === 'clone' || action === 'practice') {
    sfx('pickup');
    travel(() => {
      menu.enter(action);
      mode = action;
      input.reset();
      clearFight();
      restart();
    });
  }
  return action !== null;
});

/** Um lutador com o que é preciso para mostrá-lo. */
interface Actor {
  fighter: Fighter;
  penguin: Penguin;
  spear: SpearView;
  /** A outra lança, das duas que leva. */
  spare?: SpearView;
  /** Interrompe o rangido da lança sendo puxada, se estiver tocando. */
  stopAim: (() => void) | null;
  /** O espectro dele, quando em cena. */
  shade?: { penguin: Penguin; spear: SpearView } | null;
}
const me: Actor = { fighter: new Fighter(), penguin: new Penguin(), spear: new SpearView(), spare: new SpearView(), stopAim: null };
const clone: Actor = { fighter: new Fighter(), penguin: new Penguin(CLONE_PALETTE), spear: new SpearView(CLONE_BINDING), spare: new SpearView(CLONE_BINDING), stopAim: null };
/** O pinguim da tela de início. */
const camper = { fighter: new Fighter(), penguin: new Penguin(), spear: new SpearView() };
camper.spear.skin = 'wood';
camper.penguin.waiting = true;
/** Os irmãos em cena; cada um ganha a sua aparência ao entrar. */
const twins = new Map<Fighter, Actor>();
const { player, combat } = me.fighter;
const brain = new Brain();
const { spectrum } = me.fighter;
/** A outra lança passa a ser a da vez, com o rastro e o fogo dela. */
function exchange() {
  const stowed = combat.other.state === 'held';
  combat.swap();
  [me.spear, me.spare] = [me.spare!, me.spear];
  if (stowed) me.spear.unsheathe();
}

/** Põe na mão do jogador o cajado escolhido, com a habilidade dele. */
function wield() {
  me.spear.skin = menu.skin;
  if (menu.stowed) me.spare!.skin = menu.stowed;
  combat.otherBlink = menu.stowed !== null && STAFF_SKILL[menu.stowed] === 'ninja';
  if (me.shade) me.shade.spear.skin = menu.skin;
  if (mode === 'clone') return;
  // Na troca durante a luta o efeito continua; ele só acaba quando o cajado sai do espaço.
  const kept = menu.carried.map((staff) => STAFF_SKILL[staff]);
  if (!kept.includes('ally')) breakAlly();
  if (!kept.includes('chronos')) me.fighter.chronos = 0;
  if (!kept.includes('spectrum') && spectrum.active) fadeSpectrum(me);
  me.fighter.skill = STAFF_SKILL[menu.skin];
}
/** Contra quem é a luta. */
let mode: Mode = 'snowman';
const dust = new Dust();
/** Segundos em que a tela ainda mostra que o Cronus começou; depois, só o ícone sobre o chefe. */
let slowShow = 0;
const snowman = new Snowman();
const bear = new Bear();
const mammoth = new Mammoth();
const phoenix = new Phoenix();
const skraev = new Skraev();
/** Os três lobos, na ordem em que aparecem. */
const WOLVES = { wolf: new Wolf('shadow'), hunter: new Wolf('hunter'), spirit: new Wolf('spirit') };
/** O que está ou esteve em cena por último. */
let wolf = WOLVES.wolf;
type Foe = Snowman | Bear | Wolf | Mammoth | Phoenix | Skraev;
/** O gelo da rosa gélida, em volta do chefe que ele prendeu. */
const ice = new Ice<Foe>();
/** Quem os chefes podem atingir. */
type Victim = Fighter | Ally | Spectrum;
/** Quem está em cena na luta contra os inimigos. */
type Boss = 'snowman' | keyof typeof WOLVES | 'bear' | 'mammoth' | 'phoenix' | 'skraev';
/** Os lugares da aventura: o de cada chefe e, no fim, a sala de troféus, onde não há luta. */
type Stage = Boss | 'hall';
let stage: Stage = 'snowman';
/** Quantas vezes todas as fases já foram vencidas sem cair. */
let level = 0;
/** Tempo até a saída da direita se abrir, depois de vencer a etapa. */
let advance = 0;
/** A sala de troféus desta volta. */
let hall = new Hall();
/** A saída está aberta: dá para sair andando pela direita. */
let gate = false;
/** Segundos com a saída aberta, para a seta. */
let gateAge = 0;
/** O jogador anda sozinho para dentro da tela nova. */
let walkIn = false;
/** Tempo até o chefe começar a entrada, contado com o jogador já em cena. */
let summon = 0;
/** Segundos desde que o chefe terminou de entrar: a barra de vida se abre. */
let shown = 9;
/** Cortina entre dois lugares: cobre, troca no escuro (`swap`) e descobre. */
let veil: { t: number; color: string; swap: (() => void) | null; /** Entre a tela de início e a luta: cobre também os botões, e o jogo espera. */ whole?: boolean } | null = null;
const VEIL = { cover: 0.42, open: 0.5 };
/** Espera antes da entrada do chefe: chegando a um lugar novo e recomeçando a luta. */
const SUMMON = { arrive: 1.3, again: 0.7 };
const scenery = new Scenery();
/** A arma que o chefe derrotado largou. */
let drop: Drop | null = null;

const onWolves = () => stage in WOLVES;
/** De pé e já lutando: dá para acertar e esbarrar. */
const fighting = (e: Foe) => e.alive && e.entry === null;

/** Os inimigos da etapa atual, de pé ou não. */
function enemies(): Foe[] {
  if (onWolves()) return [wolf];
  if (stage === 'mammoth') return [mammoth];
  if (stage === 'phoenix') return [phoenix];
  if (stage === 'skraev') return [skraev];
  return stage === 'bear' ? [bear] : [snowman];
}

/** O inimigo de pé mais perto de `x`. */
function nearestEnemy(x: number): Foe {
  const far = (e: Foe) => (fighting(e) ? 0 : 1e6) + Math.abs(e.x - x);
  return enemies().reduce((a, b) => (far(b) < far(a) ? b : a));
}

/** Os inimigos vistos pelo cérebro do irmão: adversários sem lança, com as suas bolas. */
const decoys = [0, 1].map(() => {
  const fighter = new Fighter();
  const balls = fighter.ally = new Ally(0);
  return { fighter, balls };
});
const sound = new Sound(menu.muted);

/** Congela a ação por um instante nos golpes fortes, para dar peso. */
let freeze = 0;
let shake = 0;
/** Tempo até recomeçar depois de ser derrubado. */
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
      hushAims();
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
  snowman.home = old ? (snowman.home / old) * width : width * 0.78;
  snowman.x = old ? (snowman.x / old) * width : snowman.home;
  snowman.balls = [];
  if (old) bear.x *= width / old;
  if (old && drop) drop.x *= width / old;
  bear.waves = [];
  if (old) phoenix.x *= width / old;
  phoenix.balls = [];
  phoenix.room = Math.min(106, groundY - view.safe.top - 32);
  if (old) skraev.x *= width / old;
  skraev.spectres = [];
  skraev.trail.clear();
  if (old) mammoth.x *= width / old;
  mammoth.quakes = [];
  mammoth.rocks = [];
  if (old) wolf.x *= width / old;
  wolf.shards = [];
  wolf.echoes = [];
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
  if (e.repeat || leaving() || (e.code !== 'Escape' && e.code !== 'KeyP')) return;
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
  const before = shake;
  shake = Math.max(0, shake - STEP);
  if (rising !== null) stepRise();
  else if (mode === 'clone') stepClone();
  else stepEnemies();
  if (respawn > 0) {
    respawn -= STEP;
    if (respawn <= 0) {
      if (mode === 'clone') restart();
      else lower(retry);
    }
  }
  if (veil && !veil.whole) stepVeil(veil, STEP);
  // Todo tremor mexe com o cenário.
  if (shake > before) scenery.jolt(shake);
  scenery.update(STEP * (slowOwner() ? CHRONOS.speed : 1));
  dust.update(STEP * (slowOwner() ? CHRONOS.speed : 1));
  const owner = slowOwner() ?? bubbleOwner;
  bubbleOwner = owner;
  bubble.update(STEP, slowOwner() !== null, owner.fighter.x, owner.fighter.player.y - 11);
}

/** Fecha a cortina, faz a troca no escuro e abre de novo. */
function lower(swap: () => void) {
  veil = { t: 0, color: scenery.veil, swap };
}

/** Troca a tela toda por trás da cortina. */
function travel(swap: () => void) {
  veil = { t: 0, color: scenery.veil, swap, whole: true };
}

/** A cortina da tela toda ainda está fechando. */
const leaving = () => veil?.whole === true && veil.t < 1;

/** O lugar que aparece agora. */
const place = (): Place => (menu.home ? 'home' : mode === 'clone' ? 'arena' : stage);

function stepVeil(now: NonNullable<typeof veil>, dt: number) {
  now.t += dt / (now.t < 1 ? VEIL.cover : VEIL.open);
  if (now.t >= 1 && now.swap) {
    const { swap } = now;
    now.swap = null;
    swap();
    // A troca limpa a luta anterior, mas a cortina ainda precisa abrir, já na cor do lugar novo.
    scenery.set(place(), view.width, groundY, view.height);
    if (now.whole) Object.assign(now, { t: 1, color: scenery.veil });
    veil = now;
  }
  if (now.t >= 2) veil = null;
}

/** Quem ativou o tempo lento, se alguém. */
function slowOwner(): Actor | null {
  if (mode !== 'clone') return slowShow > 0 ? me : null;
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
      if (event.echoed) flashEcho(victim);
      if (kind === 'ball' && defense !== 'perfect') dust.spark(x, y, 9, 90, from > 0 ? 0 : Math.PI, 1.2, '#8fd0f5');
      showClash(actor, defense, from, x, y);
      // Perder o irmão não encerra a luta.
      if (!victim.alive && !twins.has(victim) && respawn <= 0) {
        respawn = 1.5;
        menu.countDuel(victim === clone.fighter);
      }
    } else if (event.type === 'daze') showDaze(event.x, event.y);
    else if (event.type === 'leave') leave(event.who);
    else if (event.type === 'fade') fadeSpectrum(actorOf(event.who));
    else if (event.type === 'echo') showEcho(actorOf(event.who), event.body, event.hit);
    else {
      const actor = actorOf(event.who);
      if (event.type === 'body') onBody(actor, event.event);
      if (event.type === 'bounce') onBounce(actor);
      if (event.type === 'swap' || (event.type === 'combat' && event.event.type === 'pickup' && event.event.stray)) {
        [actor.spear, actor.spare] = [actor.spare!, actor.spear];
        // Os espaços do canto acompanham a mão do jogador.
        if (actor === me) menu.swap();
      }
      if (event.type === 'swap') {
        if (event.drawn) actor.spear.unsheathe();
        showSwap(actor);
      }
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

/** O corpo acompanha a lança. */
function pose(penguin: Penguin, player: Player, combat: Combat) {
  const { act } = penguin;
  if (act?.kind === 'aim' && !combat.armed) penguin.release(act.angle);
  const ahead = player.facing > 0 ? 0 : Math.PI;
  penguin.act = combat.stabbing ? { kind: 'stab', angle: combat.stabAngle, power: combat.stabReach / COMBAT.stabReach }
    : combat.aiming ? { kind: 'aim', angle: combat.aim, power: combat.power }
    // No perfeito o corpo entra no contragolpe; no bloqueio, recua com a pancada.
    : combat.guarding ? { kind: !combat.recovering ? 'guard' : combat.defense === 'perfect' ? 'counter' : 'block', angle: ahead, power: 1 }
    : null;
}

/** Som, pose e lança acompanham o que o lutador faz. */
function updateActor(actor: Actor, dt: number) {
  const { penguin, spear, fighter: { player, combat } } = actor;
  if (combat.aiming && !actor.stopAim) actor.stopAim = sfx('aim', player.x, { rate: 1.4 });
  else if (!combat.aiming && actor.stopAim) {
    actor.stopAim();
    actor.stopAim = null;
  }
  pose(penguin, player, combat);
  penguin.update(dt, player);
  // O deslize espirra neve para trás.
  if (player.sliding && Math.random() < 0.3) dust.burst(player.x - player.facing * 6, 1, 70, -player.facing);
  if (penguin.stepped) sfx('step', player.x);
  spear.update(dt, player, combat, penguin);
  // No meio do giro do parry, um sopro de vento.
  if (spear.whirled) sfx('whirl', player.x);
  actor.spare?.update(dt, player, combat.stray, penguin);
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
  if (event === 'wallJump') {
    // A neve salta da parede, para o lado do impulso.
    const wall = player.x - player.facing * 8;
    dust.spark(wall, player.y - 6, 14, 130, player.facing > 0 ? 0 : Math.PI, 1.3, '#e4e6ec');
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

/** O que o boneco de neve faz preso no gelo: nada. */
const STILL: ReturnType<Snowman['step']> = { hitPlayer: null, hitSelf: null, hitAlly: null, broken: [], tossed: false, misted: false, chilled: false };

function stepEnemies() {
  const { fighter } = me;
  const pressed = { ...input.read(), slow: combat.aiming };
  // Entre uma tela e outra ele anda sozinho.
  const travelling = walkIn || (veil !== null && !player.dead && gate);
  const controls = travelling ? { ...pressed, ...WALK_ON } : pressed;
  const stand = standNear();
  if (controls.attackPressed && (stand || dropNear())) {
    if (stand) takeStand(stand);
    else collect();
    // O toque foi para pegar, não para golpear.
    controls.attackPressed = false;
  }
  if (controls.swapPressed) swapStaff();
  const foe = nearestEnemy(player.x);
  const started = fighter.passive(foe.x, view.width, fighting(foe));
  if (started) showSkill(me, started);
  stepIce();
  // Na névoa, corpo, golpes e lança andam menos a cada passo.
  const own = STEP * (fighter.chill > 0 ? 1 - CHILL.slow : 1);
  fighter.chill = Math.max(0, fighter.chill - STEP);
  fighter.grace = Math.max(0, fighter.grace - STEP);
  const moves = player.step(own, controls, walkIn ? -40 : 0, view.width + (gate ? 40 : 0));
  if (walkIn && player.x > 34) {
    walkIn = false;
    if (stage === 'hall') openGate();
  }
  if (stage === 'hall') stepHall();
  if (gate && !veil && player.x > view.width + 6) leaveScreen();
  for (const event of moves) onBody(me, event);
  touchEnemies(me);
  const blows = strikeEnemies(me, controls, own);
  // O parry corre no tempo normal: mais lento, a janela dele ficaria maior.
  combat.parryAge += STEP - own;
  if (spectrum.active || menu.carried.some((staff) => STAFF_SKILL[staff] === 'spectrum')) spectrum.record(player, combat, moves, blows, STEP);
  if (spectrum.active) stepSpectrum();
  // No tempo lento, inimigos e projéteis andam menos a cada passo; o pinguim, não.
  const pace = fighter.chronos > 0 ? 1 - CRONUS.slow : 1;
  slowShow = Math.max(0, slowShow - STEP);
  // Do time, o boneco mira também em quem estiver mais perto dele.
  const friends = [fighter.ally, fighter.twin?.fighter.alive ? fighter.twin.fighter : null].filter((f) => f !== null);
  const friend = friends.sort((a, b) => Math.abs(a.x - snowman.x) - Math.abs(b.x - snowman.x))[0] ?? null;
  const { hitPlayer, hitSelf, hitAlly, broken, tossed, misted, chilled } = ice.holds(snowman) ? STILL : snowman.step(STEP * pace, player, view.width, friend, fighter.team);
  if (misted) {
    sfx('splat', snowman.x, { rate: 0.6 });
    sfx('recall', snowman.x, { rate: 0.6, volume: 0.6 });
    dust.spark(snowman.x, -4, 14, 110, -Math.PI / 2, 2.6, '#d3effc');
  }
  if (chilled) {
    fighter.chill = CHILL.time;
    sfx('stick', player.x, { rate: 1.5, volume: 0.6 });
    dust.spark(player.x, player.y - 11, 12, 80, 0, Math.PI, '#8fd0f5');
  }
  if (hitAlly && friend instanceof Fighter) onTwinBall(friend, hitAlly);
  else if (hitAlly) breakAlly();
  if (fighter.twin) stepTwin(fighter.twin);
  for (const ally of fighter.throwers) stepAlly(ally);
  if (stage === 'bear' && !ice.holds(bear)) stepBear(STEP * pace);
  if (stage === 'mammoth' && !ice.holds(mammoth)) stepMammoth(STEP * pace);
  if (stage === 'phoenix' && !ice.holds(phoenix)) stepPhoenix(STEP * pace);
  if (stage === 'skraev' && !ice.holds(skraev)) stepSkraev(STEP * pace);
  if (onWolves() && !ice.holds(wolf)) stepWolf(STEP * pace);
  stepEntry();
  if (drop) stepDrop(drop, STEP * pace);
  if (tossed) {
    sfx('toss', snowman.x);
    voice('strike', snowman.x);
  }
  // Primeiro o jogador: a bola que ele apara não chega ao espectro.
  if (hitPlayer) onBall(hitPlayer);
  if (spectrum.active) for (const ball of snowman.balls) guardBall(ball);
  if (hitSelf) {
    dust.spark(hitSelf.x, hitSelf.y, 16, 130);
    freeze = 0.05;
    showDaze(hitSelf.x, hitSelf.y);
  }
  for (const ball of broken) {
    // As que saem da tela somem em silêncio.
    if (ball.y <= -2) continue;
    dust.spark(ball.x, -2, 5, 50, -Math.PI / 2, 1);
    sfx('splat', ball.x);
  }

  updateActor(me, own);
  if (advance > 0 && !player.dead) {
    advance -= STEP;
    if (advance <= 0) openGate();
  }
  if (gate) gateAge += STEP;
  if (summon > 0 && !walkIn && !veil && !player.dead) {
    summon -= STEP;
    if (summon <= 0) callBoss();
  }
}

const WALK_ON = { axis: 1, aimX: 0, aimY: 0, jumpPressed: false, jumpHeld: false, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false, swapPressed: false };
const ORDER: readonly Stage[] = ['snowman', 'bear', 'mammoth', 'wolf', 'hunter', 'spirit', 'phoenix', 'skraev', 'hall'];

/** Abre a saída da direita. */
function openGate() {
  gate = true;
  gateAge = 0;
  sfx('full', view.width, { rate: 1.3, volume: 0.6 });
}

/** Saiu pela direita: a cortina cobre e ele surge pela esquerda do lugar do próximo chefe. */
function leaveScreen() {
  lower(() => {
    const next = ORDER[ORDER.indexOf(stage) + 1];
    if (next) {
      stage = next;
      if (stage in WOLVES) wolf = WOLVES[stage as keyof typeof WOLVES];
      hideFoes();
    } else restart(level + 1);
    gate = false;
    walkIn = true;
    summon = stage === 'hall' ? 0 : SUMMON.arrive;
    hall = new Hall();
    const from = player.x;
    player.x = -14;
    player.facing = 1;
    me.penguin.shift(player.x - from);
    // O cajado vem junto; o que ele tinha ativado fica para trás.
    combat.equip();
    renew();
  });
}

/** Outra luta: nada do que estava ativo continua, e cada passiva só volta com o cajado dela na mão. */
function renew() {
  me.fighter.renew();
  me.shade = null;
  twins.clear();
  ice.clear();
  slowShow = 0;
}

/** Tira de cena todos os inimigos e o que eles deixaram. */
function hideFoes() {
  snowman.hide();
  bear.hide();
  mammoth.hide();
  phoenix.hide();
  skraev.hide();
  for (const one of Object.values(WOLVES)) one.hide();
}

/** O chefe do lugar começa a entrar, sempre pela direita: a aventura anda da esquerda para a direita. */
function callBoss() {
  if (stage === 'snowman') {
    snowman.home = view.width * 0.78;
    snowman.arrive(1);
  } else if (stage === 'bear') bear.enter(0, view.width);
  else if (stage === 'mammoth') mammoth.enter(0, view.width);
  else if (stage === 'phoenix') phoenix.enter(0, view.width);
  else if (stage === 'skraev') skraev.enter(0, view.width);
  else wolf.enter(1, view.width, 0.7);
  shown = 0;
  cued = -1;
}

/** A voz do chefe em cena. */
function voice(kind: BeastSound, x: number, options?: SoundOptions) {
  sfx(`${stage as Boss}-${kind}`, x, options);
}

/** Um instante da entrada: som, poeira e tremor. */
type Cue = readonly [at: number, play: (x: number) => void];
const thud = (power: number, count: number) => (x: number) => {
  sfx('landHard', x, { rate: 0.5 });
  dust.burst(x, count, 150);
  shake = power;
};
const howl = (x: number) => {
  voice('cry', x);
  dust.ring(x, -40, 0, wolfAura());
  dust.ring(x, -40, 0.12, wolfAura());
  dust.ring(x, -40, 0.24, '#ffffff');
  shake = 0.22;
};
const CUES: Record<Boss, readonly Cue[]> = {
  snowman: [
    ...[0, 0.32, 0.63].map((at): Cue => [at, (x) => sfx('step', x, { rate: 0.7 })]),
    [ENTRY.snowman.roll, (x) => { sfx('land', x); dust.burst(x, 12, 90); }],
    [ENTRY.snowman.head, (x) => { sfx('splat', x, { rate: 0.8 }); dust.spark(x, -13, 14, 100, 0, Math.PI, '#f6f8ff'); }],
    [ENTRY.snowman.hat, (x) => { sfx('duck', x); dust.spark(x, -21, 7, 70, 0, Math.PI, '#dfe7fb'); }],
    [ENTRY.snowman.arms, (x) => { voice('cry', x); dust.burst(x, 10, 80); shake = 0.08; }],
  ],
  wolf: [
    [0, (x) => sfx('recall', x, { rate: 0.4, volume: 0.8 })],
    [0.3, (x) => sfx('aim', x, { rate: 0.6, volume: 0.6 })],
    [ENTRY.shadow.form, (x) => sfx('revive', x, { rate: 0.6, volume: 0.8 })],
    [ENTRY.shadow.howl, howl],
  ],
  hunter: [
    ...[0, 0.43, 0.86].map((at): Cue => [at, (x) => { sfx('dash', view.width - x, { rate: 0.7, volume: 0.5 }); scenery.jolt(0.1); }]),
    [ENTRY.hunter.fall, (x) => sfx('throw', x, { rate: 0.6 })],
    [ENTRY.hunter.land, (x) => { thud(0.35, 30)(x); dust.spark(x, -3, 18, 150, -Math.PI / 2, 1.3, '#7fb56f'); }],
    [ENTRY.hunter.howl, howl],
  ],
  spirit: [
    ...[0, 1, 2].map((i): Cue => [i * ENTRY.spirit.gap, (x) => sfx('dash', x, { rate: 0.9 + i * 0.12, volume: 0.6 })]),
    ...[0, 1, 2].map((i): Cue => [i * ENTRY.spirit.gap + ENTRY.spirit.run, (x) => {
      sfx('recall', x, { rate: 0.8 + i * 0.25 });
      dust.ring(x, -20, 0, wolfAura());
      dust.spark(x, -20, 14, 120, 0, Math.PI, wolfAura());
    }]),
    [ENTRY.spirit.form, (x) => { dust.star(x, -20, 21, '#ecd6ff'); sfx('revive', x, { rate: 0.7 }); }],
    [ENTRY.spirit.howl, howl],
  ],
  bear: [
    [0, (x) => { sfx('crumble', x, { rate: 0.6 }); dust.burst(x, 20, 90); shake = 0.12; }],
    [0.4, (x) => { sfx('stick', x, { rate: 0.8 }); dust.spark(x, -2, 14, 130, -Math.PI / 2, 1, '#bfe4fa'); }],
    ...ENTRY.bear.cracks.map((at, i): Cue => [at, (x) => {
      sfx('stick', x, { rate: 1.3 - i * 0.15 });
      dust.spark(x, -36, 8 + i * 4, 90 + i * 30, 0, Math.PI, '#eafcff');
      shake = 0.06 + i * 0.05;
    }]),
    [ENTRY.bear.burst, (x) => {
      sfx('crumble', x, { rate: 1.1 });
      sfx('critical', x, { rate: 0.6 });
      dust.star(x, -36, 27, '#eafcff');
      for (const tone of ['#eafcff', '#a6e0ec', '#5aabc8']) dust.spark(x, -36, 30, 260, -Math.PI / 2, 2.6, tone);
      freeze = 0.1;
      shake = 0.4;
    }],
  ],
  mammoth: [
    ...ENTRY.mammoth.tremors.map((at, i): Cue => [at, (x) => {
      sfx('landHard', x, { rate: 0.4 + i * 0.04, volume: 0.45 + i * 0.25 });
      shake = 0.12 + i * 0.09;
    }]),
    [ENTRY.mammoth.rear, (x) => sfx('aim', x, { rate: 0.5 })],
  ],
  phoenix: [
    [0.15, (x) => sfx('recall', view.width - x, { rate: 0.45, volume: 0.6 })],
    [0.75, () => sfx('dash', view.width / 2, { rate: 0.5, volume: 0.5 })],
    [ENTRY.phoenix.pass, (x) => sfx('throw', x, { rate: 0.5 })],
    [ENTRY.phoenix.swoop, (x) => { sfx('dash', x, { rate: 0.55 }); dust.burst(x, 26, 170); shake = 0.12; }],
    [ENTRY.phoenix.open, (x) => {
      sfx('full', x, { rate: 0.7 });
      dust.star(x, -66, 27, '#ffffff');
      dust.ring(x, -66, 0, ROYAL[2]);
      dust.ring(x, -66, 0.12, ROYAL[3]);
      dust.spark(x, -66, 34, 190, 0, Math.PI, ROYAL[4]);
      shake = 0.2;
    }],
  ],
  skraev: [
    [0, (x) => sfx('aim', x, { rate: 0.4 })],
    ...[0.35, 0.6, 0.85, 1.1].map((at, i): Cue => [at, (x) => sfx('perfect', x, { rate: 0.5 + i * 0.1, volume: 0.35 })]),
    [ENTRY.skraev.eyes, (x) => sfx('full', x, { rate: 0.6 })],
    [ENTRY.skraev.eyes2, (x) => sfx('full', x, { rate: 0.75 })],
    [ENTRY.skraev.form, (x) => sfx('revive', x, { rate: 0.4 })],
    [ENTRY.skraev.formed, (x) => {
      voice('cry', x);
      dust.star(x, -66, 27, TENSE.past.light);
      dust.ring(x, -66, 0, TENSE.past.color);
      dust.ring(x, -66, 0.12, TENSE.future.color);
      shake = 0.15;
    }],
  ],
};

/** Até que instante da entrada as deixas já tocaram. */
let cued = Infinity;

/** Toca o que aconteceu na entrada; o cenário acompanha. */
function stepEntry() {
  if (stage === 'hall') return;
  const [foe] = enemies() as [Foe];
  const { entry } = foe;
  if (entry === null) shown += STEP;
  const now = entry ?? Infinity;
  if (cued < now) for (const [at, play] of CUES[stage]) if (at > cued && at <= now) play(foe.x);
  cued = Math.max(cued, now);
  scenery.gust = stage === 'mammoth' && (entry !== null || summon > 0) ? 1 : 0;
  const { rebirth } = phoenix;
  // Ao morrer, a fênix leva a luz embora; do ovo em diante, o vulcão acorda com ela.
  scenery.gloom = (entry !== null && (stage === 'skraev' || stage === 'wolf')) || (rebirth !== null && rebirth > REBIRTH.shatter * 0.5 && rebirth < REBIRTH.burst) ? 1 : 0;
  // O relógio do fundo obedece ao Skraev, e o lugar escurece para os espectros brilharem; partido o tempo, não clareia mais.
  const time = stage === 'skraev' && skraev.alive;
  scenery.tide = time ? skraev.tide : null;
  if (time && entry === null) scenery.gloom = skraev.tide ? 0.7 : skraev.split ? 0.4 : 0;
  scenery.heat = stage === 'phoenix' && phoenix.form === 'fire' ? 1 : 0;
}

/** As partículas do chefe se juntam na arma, que espera o tempo que for. */
function stepDrop(drop: Drop, dt: number) {
  const event = drop.step(dt);
  if (event === 'gather') {
    sfx('rebuild', drop.x, { rate: 0.8 });
    // O monte de neve inteiro vira o cajado.
    snowman.hide();
  }
  if (event !== 'ready') return;
  dust.star(drop.x, -22, 19, mix(drop.glow, '#ffffff', 0.6));
  dust.ring(drop.x, -22, 0, drop.glow);
  dust.ring(drop.x, -22, 0.1);
  dust.spark(drop.x, -22, 22, 130, 0, Math.PI, drop.glow);
  sfx('full', drop.x);
  sfx('recall', drop.x, { rate: 1.2 });
}

/** O jogador está perto o bastante para pegar a arma. */
function dropNear() {
  return drop !== null && !player.dead && drop.near(player.x, player.y);
}

/** Pega a arma, já na mão, e o jogo segue. */
function collect() {
  const { glow, skin } = drop!;
  menu.unlock(skin);
  wield();
  // As que estavam longe voltam junto.
  combat.equip();
  dust.star(drop!.x, -22, 15, mix(glow, '#ffffff', 0.6));
  dust.ring(player.x, player.y - 11, 0, glow);
  dust.ring(player.x, player.y - 11, 0.1);
  dust.spark(player.x, player.y - 11, 26, 140, 0, Math.PI, glow);
  sfx('pickup', player.x, { volume: 0.6 });
  sfx(`${skin as Prize}-prize`, player.x);
  freeze = 0.08;
  drop = null;
  advance = 0.7;
}

/** As lanças da sala se acendem uma a uma, como uma escala. */
function stepHall() {
  const stand = hall.step(STEP, view.width);
  if (!stand) return;
  const at = SKIN_NAMES.indexOf(stand.skin);
  const y = -stand.high - 17;
  dust.star(stand.x, y, 9, mix(STAFF_GLOW[stand.skin], '#ffffff', 0.6));
  dust.spark(stand.x, y, 6, 60, -Math.PI / 2, 2, STAFF_GLOW[stand.skin]);
  sfx('full', stand.x, { rate: 0.7 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][at]! / 12), volume: 0.35 });
}

/** A lança do pedestal mais perto, se dá para trocar por ela. */
function standNear(): Stand | null {
  return stage === 'hall' && mode !== 'clone' && !walkIn && !veil ? hall.near(player.x, view.width, menu.carried) : null;
}

/** Troca a lança da mão pela do pedestal; a antiga volta para o lugar dela. */
function takeStand({ skin, x, high }: Stand) {
  const old = menu.stowed ? menu.skin : null;
  menu.take(skin);
  wield();
  combat.equip();
  const glow = STAFF_GLOW[skin];
  dust.star(x, -high - 17, 15, mix(glow, '#ffffff', 0.6));
  dust.ring(player.x, player.y - 11, 0, glow);
  dust.spark(player.x, player.y - 11, 20, 130, 0, Math.PI, glow);
  const home = old && stands(view.width).find((s) => s.skin === old);
  if (home) dust.spark(home.x, -home.high - 17, 14, 80, 0, Math.PI, STAFF_GLOW[old]);
  sfx('pickup');
}

/** Dá para pegar algo daqui: a arma que o chefe largou ou uma da sala. */
const canTake = () => dropNear() || standNear() !== null;

/** Quem os inimigos podem atacar. */
function prey(): Victim[] {
  const { ally, twin } = me.fighter;
  return [me.fighter, ...(ally ? [ally] : []), ...(twin ? [twin.fighter] : []), ...(spectrum.active ? [spectrum] : [])];
}

/** Cor da aura do lobo em cena. */
const wolfAura = () => WOLF_DESIGNS[wolf.kind].aura[2]!;

function stepWolf(dt: number) {
  const { hits, events } = wolf.step(dt, prey(), view.width);
  for (const { type, x, y } of events) {
    if (type === 'step') sfx('step', x, { rate: 0.65, volume: 0.8 });
    if (type === 'windup') {
      voice('strike', x);
      sfx('duck', x, { rate: 0.7 });
      dust.burst(x, 6, 55);
    }
    if (type === 'dash') {
      sfx('dash', x, { rate: 0.75 });
      dust.burst(x, 14, 130, -wolf.facing);
    }
    if (type === 'vanish') {
      sfx('recall', x, { rate: 0.7 });
      dust.spark(x, -20, 22, 110, 0, Math.PI, wolfAura());
    }
    if (type === 'appear') {
      voice('strike', x);
      dust.spark(x, -3, 16, 120, -Math.PI / 2, 1.2, wolfAura());
    }
    if (type === 'hurl') {
      sfx('throw', x, { rate: 1.1 });
      dust.spark(x, y, 7, 90, wolf.facing > 0 ? 0 : Math.PI, 1, wolfAura());
    }
    if (type === 'catch') {
      sfx('pickup', x, { rate: 0.8, volume: 0.6 });
      dust.spark(x, y, 6, 70, 0, Math.PI, wolfAura());
    }
    if (type === 'echo') {
      sfx('dash', x, { rate: 1, volume: 0.7 });
      dust.spark(x, -14, 14, 110, 0, Math.PI, wolfAura());
    }
    if (type === 'returned') {
      dust.spark(x, y, 16, 140, 0, Math.PI, '#fffaf0');
      dazeFoe(wolf, Math.sign(wolf.x - player.x) || 1, x, y);
    }
    if (type === 'swipe') {
      sfx('throw', x, { rate: 0.75 });
      dust.burst(x + wolf.facing * 26, 8, 90, wolf.facing);
    }
  }
  for (const hit of hits) onBite(hit);
}

/** O jogador caiu diante dos inimigos: recomeça daqui a pouco. O treino não entra na conta de mortes. */
function die() {
  // Recém-renascido, nada o derruba.
  if (!player.dead) return;
  if (me.fighter.rise()) {
    rising = 0;
    return;
  }
  respawn = 1.5;
  if (mode === 'snowman') menu.countDeath();
}

/** Segundos desde que o pinguim caiu com o cajado da fênix na mão, ou nulo: a luta para até ele renascer. */
let rising: number | null = null;
/** O corpo vira brasa, as brasas se juntam, a coluna de fogo sobe com as asas e elas se apagam com ele já de pé. */
const RISE = { burn: 0.35, gather: 0.95, blaze: 1.05, up: 1.75, fade: 0.5, grace: 0.9 };

function stepRise() {
  const before = rising!;
  const now = rising = before + STEP;
  const passed = (at: number) => before < at && now >= at;
  scenery.gloom = 1;
  if (now < RISE.gather) for (const event of player.step(STEP, { ...WALK_ON, axis: 0 }, 0, view.width)) if (event === 'land') onBody(me, event);
  me.penguin.update(STEP, player);
  const middle = player.y - 11;
  if (passed(RISE.burn)) {
    sfx('recall', player.x, { rate: 0.45 });
    dust.spark(player.x, middle, 30, 120, -Math.PI / 2, 2, FIRE[2]);
  }
  if (now > RISE.burn && now < RISE.blaze && Math.random() < 0.35) dust.spark(player.x + (Math.random() - 0.5) * 30, -2, 1, 60, -Math.PI / 2, 0.4, FIRE[3]);
  if (passed(RISE.blaze)) {
    sfx('critical', player.x, { rate: 0.6 });
    sfx('revive', player.x, { rate: 0.6 });
    dust.star(player.x, middle, 27, '#ffffff');
    for (const [i, c] of ['#ffffff', FIRE[3], FIRE[2]].entries()) {
      dust.ring(player.x, middle, i * 0.08, c);
      dust.spark(player.x, middle, 26, 260, 0, Math.PI, c);
    }
    dust.burst(player.x, 34, 200);
    shake = 0.45;
    // O fogo consome o que estava a caminho.
    for (const foe of enemies()) clearShots(foe, FIRE[3]);
    const { facing, x } = player;
    player.revive(x, facing);
    combat.reset();
    wield();
  }
  if (now < RISE.up) return;
  rising = null;
  me.fighter.grace = RISE.grace;
  player.vy = 0;
  scenery.gloom = 0;
  sfx('full', player.x, { rate: 1.2 });
}

/** O pinguim caído vira brasa e volta de dentro da coluna de fogo, com as asas abertas atrás dele. */
function drawRise(now: number, clock: number) {
  const { x } = player;
  const y = groundY + player.y;
  const body = (paint: (color: string, u: number, v: number) => string | null, lift = 0) => me.penguin.draw((px, py, color) => {
    const shown = paint(color, px - Math.round(x), py - Math.round(y));
    if (shown) plot(px, py - lift, shown);
  }, x, y, player);
  if (now < RISE.gather) {
    const t = Math.max(0, now - 0.1) / (RISE.gather - 0.1);
    body((color, u, v) => {
      const left = hash(u, v) * 0.7 + (-v / 24) * -0.3 + 0.3 - t * 1.5;
      return left < -0.12 ? null : left < 0.05 ? FIRE[4] : left < 0.2 ? FIRE[2] : left < 0.4 ? '#5a1a24' : color;
    });
  }
  if (now > RISE.burn && now < RISE.blaze) {
    // As brasas giram e se fecham no peito.
    const t = (now - RISE.burn) / (RISE.blaze - RISE.burn);
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4 + t * t * 9;
      const far = (1 - t * t) * (14 + hash(i, 2) * 30);
      const [px, py] = [Math.round(x + Math.cos(a) * far), Math.round(y - 11 + Math.sin(a) * far * 0.6)];
      if (py < groundY) for (let k = 0; k < (i % 3 ? 1 : 2); k++) plot(px + k, py, FIRE[1 + ((i + Math.floor(clock * 20)) % 4)]!);
    }
  }
  if (now < RISE.blaze) return;
  const since = now - RISE.blaze;
  const t = since / (RISE.up - RISE.blaze);
  if (since < 0.5) drawPillar(plot, x, groundY, since / 0.5, clock);
  // Ergue-se do chão e pousa de novo no fim.
  const lift = Math.round(Math.sin(t * Math.PI) * 9);
  drawFireWings(plot, x, y - 15 - lift, 1 - (1 - Math.min(1, t * 1.7)) ** 3, 0, clock);
  body((color) => (t < 0.3 ? '#ffffff' : t < 0.45 ? '#fff3b0' : t < 0.6 ? mix(color, '#ffc53a', 0.55) : color), lift);
}

/** A mordida chegou em alguém. */
function onBite({ victim, from, x, y, shard, echo }: Bite<Victim>) {
  if (victim instanceof Ally) {
    breakAlly();
    return;
  }
  if (victim instanceof Spectrum) {
    strikeSpectrum(from);
    return;
  }
  const actor = actorOf(victim);
  const defense = actor === me ? defendMe(from) : victim.combat.defend(victim.player.facing, from);
  if (victim.suffer(defense, from, 90) && actor === me) die();
  showClash(actor, defense, from, x, y);
  if (defense !== 'perfect') return;
  if (shard) wolf.returnShard(shard);
  else if (echo) {
    // A cópia se desfaz; atordoar, só devolvendo o golpe do próprio lobo.
    echo.broken = true;
    dust.spark(echo.x, -20, 34, 130, 0, Math.PI, wolfAura());
  } else dazeFoe(wolf, from, wolf.x - from * 14, -26);
}

function stepMammoth(dt: number) {
  mammoth.rot(dt);
  if (!mammoth.alive) return;
  const { hits, events } = mammoth.step(dt, prey(), view.width);
  const { x, facing } = mammoth;
  for (const event of events) {
    if (event.type === 'step') {
      dust.burst(x, 5, 55);
      sfx('landHard', x, { rate: 0.6, volume: 0.35 });
    }
    if (event.type === 'roar') {
      voice('cry', x);
      sfx('landHard', x, { rate: 0.5, volume: 0.7 });
      dust.burst(x, 26, 140);
      shake = 0.4;
    }
    if (event.type === 'slash' || event.type === 'charge' || event.type === 'dig') voice('strike', x);
    if (event.type === 'slash') sfx('throw', x, { rate: 0.6 });
    if (event.type === 'charge') {
      sfx('dash', x, { rate: 0.6 });
      dust.burst(x, 18, 150, -facing);
      shake = 0.12;
    }
    if (event.type === 'stomp') {
      sfx('landHard', event.x, { rate: 0.5 });
      sfx('crumble', event.x, { rate: 0.7, volume: 0.8 });
      dust.burst(event.x, 34, 170);
      shake = 0.35;
    }
    if (event.type === 'arrive') {
      sfx('landHard', event.x, { rate: 0.45 });
      sfx('crumble', event.x, { rate: 0.6 });
      dust.burst(event.x, 46, 210);
      dust.spark(event.x, -3, 30, 170, -Math.PI / 2, 1.1, '#fff4e2');
      shake = 0.5;
    }
    if (event.type === 'quake') dust.spark(event.x, -2, 2, 80, -Math.PI / 2, 0.8, '#8a7288');
    if (event.type === 'dig') sfx('stick', x + facing * 40, { rate: 0.6 });
    if (event.type === 'heave') {
      sfx('toss', event.x, { rate: 0.6 });
      sfx('crumble', event.x, { rate: 1.1, volume: 0.6 });
      dust.spark(event.x, -4, 20, 150, -Math.PI / 2, 0.9, '#8a7288');
      shake = 0.14;
    }
    if (event.type === 'shatter') {
      sfx('crumble', event.x, { rate: 1.2, volume: 0.7 });
      dust.spark(event.x, -3, 16, 120, -Math.PI / 2, 1.4, '#8f8799');
      dust.burst(event.x, 8, 80);
      shake = Math.max(shake, 0.1);
    }
    if (event.type === 'shed') {
      sfx('crumble', x, { rate: 0.8 });
      sfx('full', x, { rate: 0.6 });
      const { x: tx, y } = mammoth.throat;
      dust.ring(tx, y - 14);
      dust.spark(tx, y - 14, 26, 160, 0, Math.PI, '#6b98ba');
      shake = 0.35;
      freeze = 0.12;
    }
    if (event.type === 'maskland') {
      sfx('drop', event.x, { rate: 0.7 });
      dust.burst(event.x, 10, 70);
    }
    if (event.type === 'returned') {
      dust.spark(event.x, event.y, 18, 140, -Math.PI / 2, 1.6, '#c3bccb');
      dazeFoe(mammoth, Math.sign(x - player.x) || 1, event.x, event.y);
    }
  }
  for (const hit of hits) onMammothHit(hit);
}

/** As presas, o tremor ou uma pedra chegaram em alguém. */
function onMammothHit({ kind, victim, from, x, y, quake, rock }: MammothHit<Victim>) {
  if (rock) dust.spark(x, y, 14, 120, from > 0 ? 0 : Math.PI, 1.3, '#8f8799');
  if (victim instanceof Ally) {
    breakAlly();
    return;
  }
  if (victim instanceof Spectrum) {
    strikeSpectrum(from);
    return;
  }
  const actor = actorOf(victim);
  const defense = actor === me ? defendMe(from) : victim.combat.defend(victim.player.facing, from);
  if (defense && quake) quake.spent = true;
  if (defense === 'perfect') {
    if (quake) mammoth.returnQuake(quake, victim.x);
    if (rock) {
      rock.dead = false;
      mammoth.returnRock(rock);
    }
  }
  if (victim.suffer(defense, from, kind === 'tusk' ? 150 : 80) && actor === me) die();
  showClash(actor, defense, from, x, y);
  if (defense === 'perfect' && kind === 'tusk') dazeFoe(mammoth, -from, mammoth.x - from * -24, -16);
}

function stepSkraev(dt: number) {
  skraev.rot(dt);
  if (!skraev.alive) return;
  const { hits, events } = skraev.step(dt, prey(), view.width);
  for (const event of events) {
    const { type, x, y } = event;
    // Ele flutua: em vez de passos, um sopro.
    if (type === 'step') sfx('turn', x, { rate: 0.45, volume: 0.35 });
    if (type === 'roar') {
      dust.ring(x, -40, 0, TENSE.past.color);
      dust.ring(x, -40, 0.14, TENSE.future.color);
      shake = 0.35;
    }
    if (type === 'claw' || type === 'crouch') voice('strike', x);
    if (type === 'claw') sfx('throw', x, { rate: 0.7 });
    if (type === 'crouch') sfx('duck', x, { rate: 0.6 });
    if (type === 'rise') {
      sfx('jump', x, { rate: 0.55 });
      dust.burst(x, 26, 150);
    }
    if (type === 'lock') sfx('aim', x, { rate: 1.3 });
    if (type === 'land') {
      sfx('landHard', x, { rate: 0.6 });
      dust.burst(x, 30, 170);
      dust.spark(x, -3, 20, 150, -Math.PI / 2, 2.4, TENSE.future.color);
      shake = 0.3;
    }
    if (type === 'split') {
      // O tempo se parte: dali em diante os dois espectros lutam juntos.
      sfx('critical', x, { rate: 0.45 });
      sfx('crumble', x, { rate: 0.5 });
      voice('cry', x, { rate: 0.8 });
      for (const [i, tense] of (['past', 'future', 'past', 'future'] as const).entries()) dust.ring(x, -62, i * 0.12, TENSE[tense].color);
      dust.star(x, -62, 27, '#ffffff');
      for (const tense of ['past', 'future'] as const) dust.spark(x, -50, 34, 220, tense === 'past' ? Math.PI : 0, 1.2, TENSE[tense].color);
      freeze = 0.14;
      shake = 0.5;
    }
    if (!('tense' in event)) continue;
    // O passado soa grave e de trás para a frente; o futuro, agudo.
    const past = event.tense === 'past';
    const { color, light } = TENSE[event.tense];
    if (type === 'call') {
      sfx('recall', x, { rate: past ? 0.6 : 1.25, reverse: past });
      voice('strike', x, { rate: past ? 0.8 : 1.2, reverse: past });
      dust.ring(x, y, 0, color);
    }
    if (type === 'chase') {
      sfx('dash', x, { rate: 0.5, reverse: true });
      dust.spark(x, y, 18, 130, -Math.PI / 2, 2.4, color);
    }
    if (type === 'mark') {
      sfx('turn', x, { rate: past ? 0.7 : 1.5, reverse: past });
      sfx('perfect', x, { rate: past ? 0.6 : 1.1, volume: 0.25, reverse: past });
      dust.spark(x, y - 11, 8, 60, 0, Math.PI, color);
    }
    if (type === 'cut') {
      sfx('throw', x, { rate: past ? 0.7 : 1.3, volume: 0.9 });
      dust.spark(x, y - 12, 14, 150, -Math.PI / 2, 2.2, light);
      if (y > -4) dust.burst(x, 8, 90);
    }
  }
  for (const hit of hits) onSkraevHit(hit);
}

function stepPhoenix(dt: number) {
  phoenix.rot(dt);
  if (!phoenix.alive) return;
  const { hits, events } = phoenix.step(dt, prey(), view.width);
  const hot = phoenix.form === 'fire';
  const [, deep, tone, light] = hot ? FIRE : ROYAL;
  for (const { type, x, y, power = 0 } of events) {
    if (type === 'flap') sfx('duck', x, { rate: 0.55, volume: 0.45 });
    if (type === 'cry') {
      voice('cry', x, { rate: hot ? 0.85 : 1 });
      for (const [i, c] of [tone, light, '#ffffff'].entries()) dust.ring(x, y, i * 0.1, c);
      shake = hot ? 0.45 : 0.2;
    }
    if (type === 'aim') {
      sfx('aim', x, { rate: hot ? 0.75 : 0.95 });
      voice('strike', x, { rate: hot ? 0.85 : 1 });
      dust.spark(x, y, 9, 80, 0, Math.PI, light);
    }
    if (type === 'lock') {
      sfx('full', x, { rate: 1.4, volume: 0.6 });
      dust.spark(x, -2, 5, 60, -Math.PI / 2, 0.8, tone);
    }
    if (type === 'dive') {
      sfx('dash', x, { rate: 0.7 });
      sfx('throw', x, { rate: 0.6 });
      dust.spark(x, y, 16, 120, -Math.PI / 2, 1, tone);
    }
    if (type === 'skim') {
      sfx('turn', x, { rate: 0.6 });
      dust.burst(x, 18, 170, -phoenix.facing);
      dust.spark(x, -3, 20, 190, phoenix.facing > 0 ? -2.6 : -0.5, 0.5, light);
      shake = 0.1;
    }
    if (type === 'land') {
      sfx('landHard', x, { rate: 0.6 });
      sfx('crumble', x, { rate: hot ? 0.8 : 1, volume: 0.8 });
      dust.burst(x, 30, 170);
      for (const c of [deep, tone, light]) dust.spark(x, -3, 12, 190, -Math.PI / 2, 1.3, c);
      shake = 0.25;
    }
    if (type === 'charge') {
      sfx('aim', x, { rate: 0.5 });
      dust.ring(x, y, 0, tone);
    }
    if (type === 'spit') {
      sfx('toss', x, { rate: 0.7 + Math.random() * 0.2 });
      dust.spark(x, y, 9, 130, -Math.PI / 2, 0.7, light);
    }
    if (type === 'mark') sfx('turn', x, { rate: 1.4, volume: 0.4 });
    if (type === 'burst') {
      sfx('crumble', x, { rate: 1.25, volume: 0.6 });
      dust.spark(x, -3, 14, 160, -Math.PI / 2, 1.2, light);
      shake = Math.max(shake, 0.08);
    }
    if (type === 'returned') {
      dust.spark(x, y, 24, 170, 0, Math.PI, light);
      dazeFoe(phoenix, Math.sign(phoenix.x - player.x) || 1, x, y);
    }
    if (type === 'crash') {
      sfx('landHard', x, { rate: 0.5 });
      dust.burst(x, 30, 150);
      shake = 0.3;
      freeze = 0.1;
    }
    if (type === 'shatter') {
      sfx('crumble', x, { rate: 0.8 });
      sfx('recall', x, { rate: 0.6 });
      dust.star(x, y, 25, FIRE[4]);
      for (const c of [FIRE[3], FIRE[1], '#4a3440']) dust.spark(x, y, 22, 210, -Math.PI / 2, 2.2, c);
      freeze = 0.14;
      shake = 0.3;
    }
    if (type === 'ember') {
      sfx('recall', x, { rate: 0.4 });
      dust.spark(x, -3, 8, 60, -Math.PI / 2, 0.8, FIRE[3]);
    }
    if (type === 'beat') {
      // O coração do ovo, cada vez mais forte e mais perto do outro.
      sfx('landHard', x, { rate: 0.45 + power * 0.06, volume: 0.6 + power * 0.13 });
      dust.ring(x, y, 0, FIRE[2]);
      dust.spark(x, y, 8 + power * 5, 90 + power * 30, 0, Math.PI, FIRE[3]);
      shake = 0.08 + power * 0.05;
    }
    if (type === 'blaze') {
      sfx('critical', x, { rate: 0.5 });
      sfx('crumble', x, { rate: 0.6 });
      dust.star(x, y, 27, '#ffffff');
      for (const [i, c] of ['#ffffff', FIRE[3], FIRE[2], FIRE[1]].entries()) {
        dust.ring(x, y, i * 0.07, c);
        dust.spark(x, y, 34, 300 - i * 30, 0, Math.PI, c);
      }
      dust.burst(x, 40, 220);
      freeze = 0.2;
      shake = 0.7;
    }
    // A barra da segunda vida se abre como a de um chefe que acabou de chegar.
    if (type === 'reborn') shown = 0;
  }
  // Pingos de fogo que ela deixa pelo caminho.
  const { rebirth } = phoenix;
  if ((phoenix.entry === null || (rebirth !== null && rebirth > REBIRTH.burst)) && Math.random() < (phoenix.clawing ? 0.5 : 0.09)) dust.spark(phoenix.x + (Math.random() - 0.5) * 40, -phoenix.up, 1, 20, Math.PI / 2, 1, Math.random() < 0.5 ? tone : light);
  for (const hit of hits) onPhoenixHit(hit);
}

/** A investida, o tombo no chão ou uma bola de fogo chegaram em alguém. */
function onPhoenixHit({ kind, victim, from: side, x, y, ball }: PhoenixHit<Victim>) {
  if (victim instanceof Ally) {
    breakAlly();
    return;
  }
  if (victim instanceof Spectrum) {
    strikeSpectrum(side);
    return;
  }
  const actor = actorOf(victim);
  // Vindo de cima não há lado: vale para onde ele olha.
  const source = ball ? ball.x : phoenix.x;
  const from = Math.abs(source - victim.x) < 10 ? victim.player.facing : side;
  const defense = actor === me ? defendMe(from) : victim.combat.defend(victim.player.facing, from);
  if (ball) {
    ball.spent = true;
    dust.spark(x, y, 14, 130, -Math.PI / 2, 1.8, FIRE[3]);
  }
  if (defense === 'perfect') {
    if (ball) phoenix.returnBall(ball);
  }
  if (victim.suffer(defense, from, kind === 'dive' ? 150 : 80) && actor === me) die();
  showClash(actor, defense, from, x, y);
  if (defense === 'perfect' && !ball) dazeFoe(phoenix, Math.sign(phoenix.x - victim.x) || -from, phoenix.x, -phoenix.up);
}

/** A garra, o mergulho ou um espectro chegaram em alguém. */
function onSkraevHit({ kind, victim, from: side, x, y, spectre }: SkraevHit<Victim>) {
  if (victim instanceof Ally) {
    breakAlly();
    return;
  }
  if (victim instanceof Spectrum) {
    strikeSpectrum(side);
    return;
  }
  const actor = actorOf(victim);
  // Em cima do corpo não há lado: vale para onde ele olha.
  const source = spectre ? spectre.x : skraev.x;
  const from = kind !== 'claw' && Math.abs(source - victim.x) < 10 ? victim.player.facing : side;
  const defense = actor === me ? defendMe(from) : victim.combat.defend(victim.player.facing, from);
  if (victim.suffer(defense, from, spectre ? 100 : 140) && actor === me) die();
  showClash(actor, defense, from, x, y);
  if (defense !== 'perfect') return;
  // O espectro é ele mesmo, em outro tempo: quebrado, fere e atordoa o corpo de longe.
  shatterSpectres();
  dazeFoe(skraev, Math.sign(skraev.x - victim.x) || 1, skraev.x, -30 - skraev.up);
}

/** Os espectros em cena estilhaçam. */
function shatterSpectres() {
  for (const { x, up, tense } of skraev.spectres) {
    if (up > 120) continue;
    const { color, light } = TENSE[tense];
    dust.star(x, -up - 22, 21, light);
    for (const tone of [color, light]) dust.spark(x, -up - 22, 22, 190, 0, Math.PI, tone);
    sfx('stick', x, { rate: tense === 'past' ? 0.8 : 1.4 });
  }
}

/** Silhueta do jogador no passado ou no futuro: pontilhada, fecha até o instante do corte. */
function drawTense(x: number, y: number, tense: Tense, near: number) {
  const { color, light, dark } = TENSE[tense];
  const cells = new Map<number, string>();
  const [cx, cy] = [Math.round(x), Math.round(groundY + y)];
  me.penguin.draw((px, py, c) => cells.set((px + 512) * 4096 + py + 1024, c), cx, cy, player);
  for (const [key, c] of cells) {
    const [px, py] = [Math.floor(key / 4096) - 512, (key % 4096) - 1024];
    const edge = [key + 1, key - 1, key + 4096, key - 4096].some((k) => !cells.has(k));
    if (!edge && (px + py) % 2 && near < 0.75) continue;
    plot(px, py, edge ? (near > 0.75 ? light : color) : c === '#ffffff' || c === '#f6f4ef' ? light : dark);
  }
  // Ponteiro que dá uma volta: chega ao alto na hora do corte.
  for (let i = 0; i < 20; i++) {
    if (i / 20 > near) break;
    const a = -Math.PI / 2 + (i / 20) * Math.PI * 2 * (tense === 'past' ? -1 : 1);
    plot(Math.round(cx + Math.cos(a) * 5), Math.round(cy - 38 + Math.sin(a) * 5), near > 0.75 ? light : color);
  }
}

/** Não deixa atravessar os inimigos. */
function touchEnemies(actor: Actor) {
  for (const e of enemies()) {
    if (fighting(e) && e.solid && actor.fighter.alive && actor.fighter.player.collide(e.box) === 'top') onBounce(actor);
  }
}

/** A lança de alguém do time contra os inimigos de pé. */
function strikeEnemies(actor: Actor, controls: Buttons, dt = STEP): CombatEvent[] {
  const targets = enemies().filter(fighting);
  const { player, combat } = actor.fighter;
  const events = combat.step(dt, controls, player, view.width, targets.map((e) => e.box));
  for (const event of events) {
    // Pegou a outra lança do chão: é o cajado dela que está na mão agora.
    if (event.type === 'pickup' && event.stray && menu.swap()) {
      [me.spear, me.spare] = [me.spare!, me.spear];
      wield();
    }
    onCombat(actor, event);
    if (event.type !== 'hit') continue;
    // Solta, a lança ainda tem a habilidade do cajado dela, e não a do que está na mão.
    const { skill } = me.fighter;
    if (event.stray && menu.stowed) me.fighter.skill = STAFF_SKILL[menu.stowed];
    const target = targets[event.target]!;
    const power = event.kind === 'stab' ? 70 : 105 + event.power * 90;
    // O golpe que quebra o gelo não congela de novo.
    const free = !ice.holds(target);
    const result = target.hit(Math.cos(event.angle) >= 0 ? 1 : -1, power, event.y, event.x);
    showStrike(target, result, event.x, event.y);
    const landed = fighting(target) && !('blocked' in result && result.blocked);
    if (free && landed && actor === me && me.fighter.skill === 'frost' && event.kind === 'throw' && event.power === 1) freezeFoe(target);
    if (event.stray) me.fighter.skill = skill;
  }
  return events;
}

/** A rosa gélida prende o chefe; o que ele já tinha lançado se desfaz. */
function freezeFoe(foe: Foe) {
  clearShots(foe, '#bfe4fa');
  ice.freeze(foe);
  const y = (foe.box.y0 + foe.box.y1) / 2;
  dust.star(foe.x, y, 25, '#eafcff');
  dust.ring(foe.x, y, 0, '#8fd6f2');
  dust.ring(foe.x, y, 0.1, '#ffffff');
  for (const tone of ['#ffffff', '#a6e0ec']) dust.spark(foe.x, y, 20, 170, 0, Math.PI, tone);
  dust.burst(foe.x, 18, 110);
  sfx('stick', foe.x, { rate: 0.7 });
  sfx('perfect', foe.x, { rate: 1.5, volume: 0.6 });
  sfx('rebuild', foe.x, { rate: 1.4, volume: 0.7 });
  freeze = 0.12;
  shake = 0.2;
}

/** Desfaz tudo o que o chefe já tinha lançado. */
function clearShots(foe: Foe, color: string) {
  const shots = foe instanceof Snowman ? foe.balls : foe instanceof Bear ? foe.waves.flatMap((w) => w.spikes.map(({ x }) => ({ x, y: -8 }))) : foe instanceof Wolf ? foe.shards : foe instanceof Mammoth ? foe.rocks : foe instanceof Phoenix ? foe.balls : foe.spectres.map(({ x, up }) => ({ x, y: -up - 14 }));
  for (const { x, y } of shots) dust.spark(x, y, 6, 70, 0, Math.PI, color);
  if (foe instanceof Snowman) foe.balls = [];
  else if (foe instanceof Bear) foe.waves = [];
  else if (foe instanceof Wolf) foe.shards = foe.echoes = [];
  else if (foe instanceof Mammoth) foe.quakes = foe.rocks = [];
  else if (foe instanceof Phoenix) foe.balls = [];
  else foe.spectres = [];
}

/** Quebra o gelo em pedaços, por um golpe ou porque o tempo acabou. */
function shatterIce() {
  const { foe } = ice;
  if (!foe) return;
  const y = (foe.box.y0 + foe.box.y1) / 2;
  ice.shatter(groundY);
  dust.star(foe.x, y, 19, '#eafcff');
  for (const tone of ['#ffffff', '#a6e0ec', '#5aabc8']) dust.spark(foe.x, y, 14, 200, -Math.PI / 2, 2.4, tone);
  sfx('crumble', foe.x, { rate: 1.3 });
  sfx('stick', foe.x, { rate: 1.6 });
  shake = Math.max(shake, 0.16);
}

function stepIce() {
  const event = ice.step(STEP);
  const { foe } = ice;
  if (!foe) return;
  // Vapor frio que escorre pelo chão.
  if (Math.random() < 0.12) dust.spark(foe.x + (Math.random() - 0.5) * 50, -3, 1, 14, 0, Math.PI, '#d2f4ff');
  if (event === 'crack') {
    sfx('stick', foe.x, { rate: 1.4, volume: 0.7 });
    dust.spark(foe.x, -20, 7, 90, 0, Math.PI, '#eafcff');
  }
  if (event === 'thaw') shatterIce();
}

/**
 * Um golpe alcançou o espectro. O mesmo que o jogador acabou de aparar não conta, e o parry dele também o salva;
 * senão, se ninguém aparar em seguida, ele se quebra e só volta na próxima luta.
 */
function strikeSpectrum(from: 1 | -1): Defense {
  if (!spectrum.active || combat.recovering || spectrum.combat.recovering) return null;
  const defense = spectrum.defend(from);
  if (defense) {
    flashEcho(me.fighter);
    return defense;
  }
  spectrum.strain(from);
  return null;
}

/** O golpe que ninguém aparou quebra o espectro. */
function breakSpectrum() {
  const { x, y } = spectrum.player;
  dust.star(x, y - 11, 13, '#ecd6ff');
  dust.ring(x, y - 11, 0, SKILLS.spectrum.color);
  dust.spark(x, y - 11, 20, 150, 0, Math.PI, '#ecd6ff');
  sfx('crumble', x, { rate: 1.5, volume: 0.7 });
  fadeSpectrum(me);
}

/** As bolas de neve também quebram o espectro, e se desfazem nele. */
function guardBall(ball: Ball) {
  const { x0, x1, y0, y1 } = spectrum.box;
  if (!spectrum.active || ball.reflected || ball.dead || ball.x < x0 - 2 || ball.x > x1 + 2 || ball.y < y0 - 2 || ball.y > y1) return;
  const from = ball.vx < 0 ? 1 : -1;
  // Com o parry do jogador armado para ela, passa e chega até ele.
  if (combat.parrying && player.facing === from) return;
  if (strikeSpectrum(from) === 'perfect') {
    snowman.reflect(ball);
    return;
  }
  ball.dead = true;
  dust.spark(ball.x, ball.y, 9, 90, ball.vx > 0 ? Math.PI : 0, 1.2, SKILLS.spectrum.color);
}

/** O espectro repete o jogador e fere quem estiver no caminho. */
function stepSpectrum() {
  const targets = enemies().filter(fighting);
  const { alive, body, hit } = spectrum.step(STEP, targets.map((e) => e.box));
  if (!alive || !me.fighter.alive) {
    fadeSpectrum(me);
    return;
  }
  const fate = spectrum.settle(STEP, combat.recovering);
  if (fate === 'echo') flashEcho(me.fighter);
  if (fate === 'broken') {
    breakSpectrum();
    return;
  }
  showEcho(me, body, hit);
  if (!hit) return;
  const target = targets[hit.target]!;
  showStrike(target, target.hit(Math.cos(hit.angle) >= 0 ? 1 : -1, hit.kind === 'stab' ? 70 : 105 + hit.power * 90, hit.y, hit.x), hit.x, hit.y);
}

/** O espectro se mexe com quem ele repete, e faíscas roxas marcam onde ele acertou. */
function showEcho(actor: Actor, body: PlayerEvent[], hit: EchoHit | null) {
  const { fighter: { spectrum }, shade } = actor;
  if (shade) {
    const { penguin, spear } = shade;
    for (const event of body) penguin.react(event, spectrum.player);
    pose(penguin, spectrum.player, spectrum.combat);
    penguin.update(STEP, spectrum.player);
    spear.update(STEP, spectrum.player, spectrum.combat, penguin);
  }
  if (!hit) return;
  dust.spark(hit.x, hit.y, 10 + hit.power * 10, 110, hit.angle + Math.PI, 1, SKILLS.spectrum.color);
  freeze = Math.max(freeze, 0.03);
}

/** O espectro some em faíscas. */
function fadeSpectrum(actor: Actor) {
  const { spectrum } = actor.fighter;
  const { x, y } = spectrum.player;
  spectrum.clear();
  actor.shade = null;
  dust.spark(x, y - 11, 22, 100, 0, Math.PI, SKILLS.spectrum.color);
  sfx('recall', x, { volume: 0.5, rate: 0.8 });
}

/** O parry que valeu foi o do espectro. */
function flashEcho({ spectrum: { player } }: Fighter) {
  dust.ring(player.x, player.y - 11, 0, SKILLS.spectrum.color);
  dust.spark(player.x, player.y - 11, 12, 120, 0, Math.PI, SKILLS.spectrum.color);
}

/** Um ataque dos inimigos chegou no jogador. */
function defendMe(from: 1 | -1): Defense {
  const result = me.fighter.defend(from);
  if (result.echoed) {
    flashEcho(me.fighter);
    // Aparado pelo espectro também conta: libera outro parry na hora.
    if (!combat.parrying) combat.parryAge = Infinity;
  }
  return result.defense;
}

function stepBear(dt: number) {
  bear.rot(dt);
  if (!bear.alive) return;
  const { hits, events } = bear.step(dt, prey(), view.width);
  const front = bear.x + bear.facing * 24;
  for (const event of events) {
    if (event.type === 'step') {
      dust.burst(bear.x, 3, 40);
      sfx('step', bear.x, { rate: 0.55 });
    }
    if (event.type === 'swipe' || event.type === 'slam') voice('strike', bear.x);
    if (event.type === 'swipe') sfx('throw', bear.x, { rate: 0.75 });
    if (event.type === 'roar') {
      voice('cry', bear.x);
      sfx('landHard', bear.x, { rate: 0.6, volume: 0.7 });
      dust.burst(bear.x, 24, 130);
      shake = 0.35;
    }
    if (event.type === 'slam') {
      sfx('landHard', front, { rate: 0.65 });
      sfx('crumble', front, { rate: 0.8, volume: 0.7 });
      dust.burst(front, 26, 150);
      shake = 0.2;
    }
    if (event.type === 'spike') {
      sfx('stick', event.x, { rate: 1.5, volume: 0.45 });
      dust.spark(event.x, -2, 4, 80, -Math.PI / 2, 0.7, '#bfe4fa');
    }
    if (event.type === 'returned') {
      dust.spark(event.x, -10, 16, 130, -Math.PI / 2, 1.6, '#bfe4fa');
      dazeFoe(bear, Math.sign(bear.x - player.x) || 1, event.x, -12);
    }
  }
  for (const hit of hits) onBearHit(hit);
}

/** A garra ou os espinhos chegaram em alguém. */
function onBearHit({ kind, victim, from, x, y, wave }: BearHit<Victim>) {
  if (victim instanceof Ally) {
    breakAlly();
    return;
  }
  if (victim instanceof Spectrum) {
    strikeSpectrum(from);
    return;
  }
  const actor = actorOf(victim);
  const defense = actor === me ? defendMe(from) : victim.combat.defend(victim.player.facing, from);
  if (defense && wave) wave.spent = true;
  if (kind === 'spike') dust.spark(x, y, 9, 100, -Math.PI / 2, 1.4, '#bfe4fa');
  if (defense === 'perfect') {
    if (wave) bear.reflect(wave, victim.x);
  }
  if (victim.suffer(defense, from, kind === 'claw' ? 120 : 70) && actor === me) die();
  showClash(actor, defense, from, x, y);
  // O golpe físico volta na hora: dano e atordoamento juntos.
  if (defense === 'perfect' && !wave) dazeFoe(bear, -from, bear.x + from * 20, -16);
}

function onCombat({ fighter: { player, combat } }: Actor, event: CombatEvent) {
  const spear = event.stray && event.type !== 'pickup' ? combat.other : combat.spear;
  const hand = handOf(player);
  if (event.type === 'stab') sfx('stab', player.x);
  if (event.type === 'parry') sfx('guard', player.x);
  if (event.type === 'full') {
    dust.spark(hand.x, hand.y - 4, 9, 100);
    sfx('full', player.x);
  }
  if (event.type === 'throw') {
    dust.spark(hand.x, hand.y, 3 + 6 * event.power, 60 + 120 * event.power, spear.angle + Math.PI, 0.5);
    if (event.power > 0.9) shake = 0.08;
    // Mais força soa mais rápido e mais alto.
    sfx('throw', player.x, { volume: 0.6 + 0.4 * event.power, rate: 0.88 + 0.27 * event.power });
  }
  if (event.type === 'stick' || event.type === 'drop') {
    dust.burst(spear.x, 5, 40);
    sfx(event.type, spear.x);
  }
  if (event.type === 'pickup') {
    dust.spark(hand.x, hand.y, 6, 50);
    sfx('pickup', player.x);
  }
  if (event.type === 'blink') {
    // Quem miraria no lugar novo prepara o ataque de novo; o lobo já trava a direção do bote e escolhe onde surgir na hora.
    snowman.lose();
    bear.lose(player.x);
    mammoth.lose(player.x);
    // Fumaça nas duas pontas e um risco entre elas.
    const { color } = SKILLS.ninja;
    for (const [x, y] of [[event.x, event.y - 11], [player.x, player.y - 11]] as const) {
      dust.spark(x, y, 18, 90, 0, Math.PI, '#3b3650');
      dust.spark(x, y, 8, 130, 0, Math.PI, color);
    }
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      dust.spark(event.x + (player.x - event.x) * t, event.y - 11 + (player.y - event.y) * t, 1, 20, 0, Math.PI, color);
    }
    dust.star(player.x, player.y - 11, 11, '#ffc2c8');
    freeze = 0.04;
    sfx('dash', event.x, { rate: 1.3 });
    sfx('recall', player.x, { rate: 1.4, volume: 0.7 });
  }
  if (event.type === 'recall') {
    dust.ring(spear.x, spear.y, 0, LOYAL);
    dust.spark(spear.x, spear.y, 12, 110, -Math.PI / 2, 1.8, LOYAL);
    sfx('recall', spear.x);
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

/** O cajado que cada um larga ao cair pela primeira vez. */
const PRIZES: Record<Boss, SkinName | null> = { snowman: 'snow', wolf: 'common', hunter: 'jaw', spirit: 'moon', bear: 'rose', mammoth: 'mammoth', phoenix: 'plume', skraev: 'horn' };

/** Destaque para golpes no ponto fraco e para o último. */
function showStrike(foe: Foe, { critical, destroyed, blocked }: { critical: boolean; destroyed: boolean; blocked?: boolean }, x: number, y: number) {
  if (blocked) {
    // Bateu nas presas ou na máscara: nada acontece com ele.
    sfx('block', x, { rate: 0.8 });
    dust.star(x, y, 8, '#fff6e2');
    dust.spark(x, y, 8, 120, x > foe.x ? 0 : Math.PI, 1, '#e8dcc0');
    return;
  }
  sfx(critical ? 'critical' : 'hit', x);
  voice(destroyed ? 'fall' : 'wound', foe.x);
  // O eco do arremesso que acabou de congelar não conta como outro golpe.
  if (ice.holds(foe) && (!fighting(foe) || ice.age > SPECTRUM.delay * 2)) shatterIce();
  if (mode !== 'clone' && !destroyed && me.fighter.wound()) {
    slowShow = CRONUS.show;
    showSkill(me, 'chronos');
  }
  if (critical) {
    dust.ring(x, y);
    dust.spark(x, y, 14, 170, 0, Math.PI, '#ffd25a');
    freeze = Math.max(freeze, 0.1);
    shake = 0.14;
  }
  if (!destroyed) return;
  sfx('crumble', foe.x);
  dust.spark(foe.x, -12, 34, 150, -Math.PI / 2, 1.6, foe === wolf ? wolfAura() : foe === phoenix ? FIRE[2] : foe === skraev ? TENSE.past.color : '#f6f4ef');
  dust.burst(foe.x, 16, 90);
  freeze = Math.max(freeze, 0.12);
  shake = 0.18;
  if (foe !== snowman) {
    sfx('landHard', foe.x, { rate: 0.55 });
    dust.ring(foe.x, -16);
    dust.ring(foe.x, -16, 0.12, '#ffd25a');
    freeze = 0.25;
    shake = 0.4;
  }
  snowman.balls = [];
  // Quem ainda não tem o cajado dele precisa pegá-lo para seguir.
  const prize = PRIZES[stage as Boss];
  if (!prize || menu.owns(prize)) advance = { snowman: 1.4, wolf: 2.8, hunter: 2.8, spirit: 2.8, bear: 4, mammoth: 4, phoenix: 4, skraev: 4 }[stage as Boss];
  else drop = new Drop(Math.max(24, Math.min(view.width - 24, foe.x)), prize, () => foe.ashes(), stage === 'bear' || foe === mammoth || foe === skraev || foe === phoenix ? undefined : foe === wolf ? WOLF_MELT : { from: 0.9, time: 0.5 });
}

/** O golpe que o parry perfeito devolveu: o chefe não perde vida, mas fica atordoado e perde o ataque. */
function dazeFoe(foe: Exclude<Foe, Snowman>, direction: number, x: number, y: number) {
  foe.punish(direction);
  showDaze(x, y);
}

function showDaze(x: number, y: number) {
  sfx('block', x, { rate: 0.7 });
  dust.star(x, y, 13, '#ffe9a8');
  dust.spark(x, y, 12, 130, 0, Math.PI, '#ffd25a');
  freeze = Math.max(freeze, 0.05);
}

/** Mostra a habilidade que acabou de ser ativada. */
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
  if (skill === 'ninja') {
    dust.ring(player.x, player.y - 11, 0.12, SKILLS.ninja.color);
    dust.spark(player.x, player.y - 11, 14, 120, 0, Math.PI, SKILLS.ninja.color);
  }
  if (skill === 'spectrum') {
    actor.shade ??= { penguin: new Penguin(SPECTRUM_PALETTE), spear: new SpearView(undefined, false) };
    wield();
    dust.ring(player.x, player.y - 11, 0.12, SKILLS.spectrum.color);
    dust.spark(player.x, player.y - 11, 20, 130, 0, Math.PI, SKILLS.spectrum.color);
    sfx('revive', player.x, { rate: 0.8, volume: 0.7 });
  }
  if (skill === 'ally' && ally) {
    sfx('rebuild', ally.x);
    dust.burst(ally.x, 14, 80);
    dust.spark(ally.x, -12, 14, 90, -Math.PI / 2, 1.6, '#8fd0f5');
  }
}

/** O irmão contra os inimigos. */
function stepTwin(twin: Twin) {
  const { fighter, brain: mind } = twin;
  if (!twin.tick(STEP)) {
    me.fighter.twin = null;
    leave(fighter);
    return;
  }
  const actor = actorOf(fighter);
  const seen = enemies().map((e, i) => {
    const { fighter: decoy, balls } = decoys[i]!;
    // Dos chefes, vale a borda mais próxima; com um golpe a caminho, ele é tratado como quem vai espetar.
    const inset = e === bear ? 9 : e === mammoth ? 22 : e === skraev || e === phoenix ? 14 : 0;
    decoy.player.x = balls.x = e.x + Math.sign(fighter.x - e.x) * inset;
    decoy.player.dead = !fighting(e);
    decoy.combat.spear.state = !(e instanceof Snowman) && e.clawing ? 'held' : 'grounded';
    balls.balls = e instanceof Snowman ? e.balls : [];
    return decoy;
  });
  const controls = mind.think(STEP, fighter, seen, view.width);
  for (const event of fighter.player.step(STEP, { ...controls, slow: fighter.combat.aiming }, 0, view.width)) onBody(actor, event);
  touchEnemies(actor);
  strikeEnemies(actor, controls);
  updateActor(actor, STEP);
}

/** Uma bola chegou no irmão, que se defende como o jogador, mas sem mexer na habilidade. */
function onTwinBall(twin: Fighter, ball: Ball) {
  const from = ball.vx < 0 ? 1 : -1;
  const defense = twin.combat.defend(twin.player.facing, from);
  if (defense === 'perfect') snowman.reflect(ball);
  else if (defense === 'block') twin.player.vx = -from * 70;
  else twin.fall(from);
  showClash(actorOf(twin), defense, from, ball.x, ball.y);
}

function stepAlly(friend: Ally) {
  const { hitEnemy, broken, tossed } = friend.step(STEP, enemies(), view.width);
  if (tossed) sfx('toss', friend.x);
  for (const { ball, target } of hitEnemy) {
    showStrike(target, target.freeze(Math.sign(ball.vx)), ball.x, ball.y);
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
  rising = null;
  drop = null;
  veil = null;
  summon = 0;
  menu.begin();
  hushAims();
  twins.clear();
  for (const { fighter } of [me, clone]) fighter.clearSkill();
  renew();
  bubble.reset();
}

/** Quem caiu ou recomeçou: na aventura, volta ao começo de tudo; no treino, ao chefe em que estava, na mesma volta. */
function retry() {
  if (mode === 'practice') restart(level, stage);
  else restart();
}

/** Começa a volta `next` no lugar `place`. Na aventura, a primeira volta tira todos os cajados. */
function restart(next = 0, place: Stage = 'snowman') {
  level = next;
  // No treino os cajados da vez continuam.
  if (!level && mode !== 'practice') menu.begin();
  for (const foe of [snowman, bear, ...Object.values(WOLVES), mammoth, phoenix, skraev]) foe.level = level;
  hideFoes();
  respawn = advance = 0;
  rising = null;
  gate = walkIn = false;
  shown = 9;
  cued = Infinity;
  drop = null;
  stage = place;
  hushAims();
  renew();
  me.fighter.skill = null;
  wield();
  for (const actor of [me, clone]) {
    actor.shade = null;
    actor.fighter.health = new Health(mode === 'clone' ? DUEL_LIFE : 1);
  }
  me.fighter.reset(view.width * (mode === 'clone' ? 0.3 : 0.22), 1);
  bubble.reset();
  scenery.gust = scenery.gloom = 0;
  if (mode === 'clone') {
    [clone.spear.skin, clone.spare!.skin] = ['azure', 'scarlet'];
    clone.fighter.reset(view.width * 0.78, -1);
    brain.reset();
  } else if (stage === 'hall') {
    hall = new Hall();
    openGate();
  } else summon = SUMMON.again;
  sfx('revive');
  for (const { fighter: { player } } of mode === 'clone' ? [me, clone] : [me]) {
    dust.burst(player.x, 14, 80);
    dust.spark(player.x, -11, 14, 90);
  }
}

/** Passa ao outro cajado, das costas ou do chão; o da mão vai para as costas, o arremessado segue solto. O que estava ativo continua. */
function swapStaff() {
  if (!me.fighter.canSwap || !menu.swap()) return;
  exchange();
  wield();
  showSwap(me);
}

function showSwap({ fighter: { player } }: Actor) {
  const hand = handOf(player);
  dust.spark(hand.x, hand.y, 7, 70);
  sfx('drop', player.x, { rate: 1.4, volume: 0.6 });
  sfx('pickup', player.x, { rate: 1.2 });
}

/** Uma bola de neve chegou no pinguim: aparada, devolvida ou no alvo. */
function onBall(ball: Ball) {
  // O lado de onde a bola veio, mesmo que ela já esteja passando do corpo.
  const from = ball.vx < 0 ? 1 : -1;
  const defense = defendMe(from);
  if (defense === 'perfect') {
    snowman.reflect(ball);
  } else {
    ball.dead = true;
    dust.spark(ball.x, ball.y, 9, 90, from > 0 ? 0 : Math.PI, 1.2);
    if (defense === 'block') player.vx = -from * 70;
    else {
      me.fighter.fall(from);
      die();
    }
  }
  showClash(me, defense, from, ball.x, ball.y);
}

/** Efeitos de um golpe que chegou em alguém: devolvido, bloqueado ou certeiro. */
function showClash({ fighter: { player, grace } }: Actor, defense: Defense, from: 1 | -1, x: number, y: number) {
  if (!defense && grace > 0) {
    // O fogo de quem acabou de renascer engole o golpe.
    dust.spark(x, y, 10, 110, 0, Math.PI, FIRE[3]);
    return;
  }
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
  if (on && !stopSlowmo) stopSlowmo = sfx('slowmo', view.width / 2, { from: CHRONOS.time - (mode === 'clone' ? owner.fighter.chronos : slowShow), raw: true });
  else if (!on && stopSlowmo) {
    stopSlowmo();
    stopSlowmo = null;
  }
}

/** A lança do espectro, com as mesmas luzes em tons de roxo. */
const VIOLET = new Map<string, string>();
function violet(color: string): string {
  let tone = VIOLET.get(color);
  if (!tone) {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)) as [number, number, number];
    tone = mix('#4a1f9c', '#ecd6ff', Math.min(1, (r * 0.3 + g * 0.59 + b * 0.11) / 200));
    VIOLET.set(color, tone);
  }
  return tone;
}

/** O espectro com uma aura em volta, que aparece mesmo quando ele está atrás do jogador. */
function drawSpectrum({ fighter: { spectrum }, shade }: Actor) {
  if (!spectrum.active || !shade) return;
  const { player: body, combat: arms, left, endless, age } = spectrum;
  // Pisca quando está para acabar.
  if (!endless && left < 0.8 && Math.floor(left / 0.08) % 2) return;
  const { penguin, spear } = shade;
  penguin.drawGhosts((x, y) => plot(x, y, '#a58fd0'));
  const cells = new Map<number, string>();
  const at = (x: number, y: number) => (x + 512) * 4096 + y + 1024;
  const keep: Plot = (x, y, color) => cells.set(at(x, y), color);
  const weapon: Plot = (x, y, color) => keep(x, y, violet(color));
  penguin.draw(keep, body.x, groundY + body.y, body, spear.held(weapon, groundY, body, penguin, arms));
  spear.drawAway(weapon, groundY, arms);
  const aura = Math.sin(age * 14) > 0 ? '#c27bff' : '#9a45f0';
  const paint = (key: number, color: string) => plot(Math.floor(key / 4096) - 512, (key % 4096) - 1024, color);
  for (const key of cells.keys()) {
    for (const beside of [key + 1, key - 1, key + 4096, key - 4096]) if (!cells.has(beside)) paint(beside, aura);
  }
  for (const [key, color] of cells) paint(key, color);
}

/** Ao fim da entrada, a barra de vida se abre do meio para os lados. */
function barPlot(foe: Foe): Plot {
  if (shown > 0.4) return plot;
  const middle = foe.barX(view.width);
  return (x, y, color) => Math.abs(x - middle) < (shown / 0.4) * 90 && plot(x, y, color);
}

/** As lanças nos pedestais e, sobre a que está ao alcance, o ícone do chefe dela; a do começo é do próprio pinguim. */
function drawHall() {
  const near = standNear();
  hall.draw(plot, groundY, view.width, menu.carried, near);
  if (near) drawTrophy(ctx, STAFF_BOSS[near.skin] ?? 'penguin', near.x, groundY - near.high - 54);
}

/** O caminho está aberto: no alto, sob a contagem de mortes, setas meio transparentes por onde uma luz branca passa da esquerda para a direita. */
function drawGate() {
  const [count, step, thick, half] = [3, 9, 4, 6];
  const left = Math.round((view.width - (step * (count - 1) + half + thick)) / 2);
  const cy = Math.round(view.safe.top) + 42;
  // A luz atravessa inclinada como a ponta da seta, some e volta depois de uma pausa.
  const light = ((gateAge * 52) % 62) - 8;
  const fade = Math.min(1, gateAge / 0.3);
  for (let i = 0; i < count; i++) for (let v = -half - 1; v <= half + 1; v++) for (let u = -1; u <= thick; u++) {
    const along = i * step + half - Math.abs(v) + u;
    const rim = u < 0 || u === thick || Math.abs(v) > half;
    if (Math.abs(v) > half && (u < 0 || u === thick)) continue;
    const far = Math.abs(i * step + u - light);
    ctx.globalAlpha = fade * (rim ? 0.22 : far < 3 ? 0.95 : far < 6 ? 0.62 : 0.34);
    plot(left + along, cy + v, rim ? '#1b1a2c' : '#ffffff');
  }
  ctx.globalAlpha = 1;
}

/** Sombra de contato, que encolhe quando ele sobe. */
function drawShadow(x: number, up: number, half: number) {
  const r = Math.round(half * Math.max(0.35, 1 - up / 90));
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = '#0b0a1a';
  ctx.fillRect(Math.round(x) - r, groundY, r * 2 + 1, 1);
  ctx.fillRect(Math.round(x) - r + 2, groundY + 1, Math.max(1, r * 2 - 3), 1);
  ctx.globalAlpha = 1;
}

/** O chefe, preso no gelo ou não. */
function drawFoe(foe: Foe) {
  if (ice.holds(foe)) ice.draw(plot, groundY, (into) => foe.draw(into, groundY));
  else foe.draw(plot, groundY);
}

function drawFight() {
  const actors = [...twins.values(), ...(mode === 'clone' ? [clone, me] : [me])];
  for (const { penguin } of actors) penguin.drawGhosts(plot);
  if (mode !== 'clone') {
    if (stage === 'bear') drawFoe(bear);
    drawFoe(snowman);
    // Erguidos, eles passam na frente da própria barra de vida.
    for (const foe of [wolf, mammoth, phoenix, skraev]) {
      if (!enemies().includes(foe)) continue;
      if (foe !== phoenix) foe.drawBar(barPlot(foe), groundY, view.width);
      drawFoe(foe);
    }
    ice.drawChunks(plot, groundY);
    if (stage === 'bear') bear.drawSpikes(plot, groundY);
    if (stage === 'mammoth') mammoth.drawThreats(plot, groundY);
    if (stage === 'phoenix') phoenix.drawThreats(plot, groundY, view.width);
    if (stage === 'skraev') skraev.drawThreats(plot, groundY, drawTense);
    drop?.draw(plot, groundY, dropNear());
  }
  for (const { fighter } of actors) for (const ally of fighter.throwers) ally.draw(plot, groundY);
  for (const actor of mode === 'clone' ? [clone, me] : [me]) drawSpectrum(actor);
  for (const { fighter: { player, combat, health, chill, grace }, penguin, spear, spare } of actors) {
    if (rising !== null && penguin === me.penguin) {
      drawRise(rising, scenery.time);
      continue;
    }
    if (grace > 0) drawFireWings(plot, player.x, groundY + player.y - 15, 1, 1 - grace / RISE.fade, scenery.time);
    const body: Plot = health.struck ? (x, y) => plot(x, y, '#e0525a') : chill > 0 ? (x, y, color) => plot(x, y, frost(color, CHILL_TINT)) : plot;
    const stowed = penguin === me.penguin ? menu.stowed : spare?.skin;
    if (spare && combat.other.state !== 'held') spare.drawAway(plot, groundY, combat.stray);
    else if (stowed) {
      const { x, y, angle } = penguin.back(player);
      // Nada do cajado guardado entra no chão.
      drawSpear((px, py, color) => py < groundY && plot(px, py, color), x, groundY + y, angle, undefined, penguin === clone.penguin ? CLONE_BINDING : undefined, stowed);
    }
    penguin.draw(body, player.x, groundY + player.y, player, spear.held(plot, groundY, player, penguin, combat));
    spear.drawAway(plot, groundY, combat);
  }
  for (const { fighter } of actors) if (fighter.stunned) drawStars(plot, fighter.x, groundY + fighter.player.y - 27, fighter.player.stun);
  if (mode !== 'clone') snowman.drawMist(plot, groundY);
  if (mode !== 'clone' && onWolves()) wolf.drawShards(plot, groundY);
  dust.draw(plot, groundY);

  // Cada status aparece em cima de quem o sofre.
  for (const { fighter } of actors) {
    if (!fighter.alive) continue;
    const owner = [me.fighter, clone.fighter].find((f) => f.team.includes(fighter));
    const foe = owner === me.fighter ? clone.fighter : me.fighter;
    const statuses: Status[] = [];
    if (owner !== fighter && owner?.twin) statuses.push({ skill: 'twin', left: owner.twin.left / TWIN_TIME, colors: owner === clone.fighter ? BLUE_TWIN : undefined });
    // Ainda pode renascer nesta luta.
    if (mode !== 'clone' && fighter.blessed) statuses.push({ skill: 'rebirth' });
    if (fighter.chill > 0) statuses.push({ skill: 'ally', left: fighter.chill / CHILL.time });
    if (fighter.combat.loyalty > 0) statuses.push({ skill: 'loyalty', stacks: fighter.combat.loyalty });
    // As passivas dos cajados não acabam: não há o que contar.
    if (mode === 'clone' && fighter.combat.blink) statuses.push({ skill: 'ninja' });
    if (fighter.spectrum.active && !fighter.spectrum.endless) statuses.push({ skill: 'spectrum', left: fighter.spectrum.left / SPECTRUM.time });
    if (mode === 'clone' && foe.chronos > 0) statuses.push({ skill: 'chronos', left: foe.chronos / CHRONOS.time });
    let top = Math.round(groundY + fighter.player.y) - 38;
    if (owner === fighter && fighter.health.max > 1) {
      fighter.health.draw(plot, fighter.x, top - 3);
      top -= 7;
    }
    drawStatuses(ctx, statuses, fighter.x, top);
  }
  if (mode === 'clone') return;
  if (stage === 'bear') bear.drawBar(barPlot(bear), groundY, view.width);
  if (stage === 'phoenix') phoenix.drawBar(barPlot(phoenix), groundY, view.width);
  if (stage === 'snowman') snowman.drawBar(barPlot(snowman), groundY, view.width);
  for (const foe of enemies()) {
    if (!fighting(foe) || foe === wolf && wolf.gone) continue;
    const { chronos } = me.fighter;
    const statuses: Status[] = [];
    if (chronos > 0) statuses.push({ skill: 'chronos' });
    if (ice.holds(foe)) statuses.push({ skill: 'frost', left: ice.left / FROST.time });
    if (foe.chill > 0) statuses.push({ skill: 'ally', left: foe.chill / CHILL.time });
    // Logo acima da barra de vida.
    drawStatuses(ctx, statuses, foe.barX(view.width), groundY + foe.barTop - 3);
  }
}

/** Na tela de início o pinguim espera ao lado da fogueira. */
function drawCamper() {
  const { fighter, penguin, spear } = camper;
  const home = campHome(view.width, groundY, view.height);
  fighter.player.x = home.x;
  penguin.draw(plot, home.x, home.y + 1, fighter.player, spear.held(plot, home.y + 1, fighter.player, penguin, fighter.combat));
}

function draw() {
  scenery.set(place(), view.width, groundY, view.height);
  AIR.color = scenery.haze;

  ctx.save();
  if (shake > 0 && !menu.open) ctx.translate(Math.round(Math.random() * 2 - 1), Math.round(Math.random() * 2 - 1));
  scenery.draw(ctx);
  // Só o cenário muda de cor: personagens e projéteis vêm por cima.
  bubble.draw(ctx, view, groundY);
  if (menu.home) drawCamper();
  else {
    drawShadow(player.x, -player.y, 8);
    if (mode === 'clone') drawShadow(clone.fighter.x, -clone.fighter.player.y, 8);
    else {
      for (const foe of enemies()) if (fighting(foe) && !(foe === wolf && wolf.gone)) drawShadow(foe.x, Math.max(0, -foe.box.y1), foe === snowman ? 8 : foe === wolf ? 22 : foe === mammoth ? 30 : 20);
    }
    if (mode !== 'clone' && stage === 'hall') drawHall();
    drawFight();
  }
  scenery.drawFront(ctx);
  ctx.restore();
  if (veil && !veil.whole) drawVeil(ctx, view.width, view.height, veil.t, veil.color);

  input.off = player.dead;
  const { x: aimX, y: aimY } = input.aim;
  const jump = jumpKind(aimX, aimY);
  input.swaps = menu.stowed !== null;
  if (gate && !veil && !menu.open) drawGate();
  if (!menu.open) drawHud(ctx, input, {
    jump,
    parryTurn: combat.parrying ? Math.floor((combat.parryAge / COMBAT.parryWindow) * 4) : 0,
    jumpSide: aimX < 0 ? -1 : 1,
    fill: { jump: 1, attack: combat.power, parry: 1 },
    ready: { jump: !player.dead && (jump === 'duck' || player.jumpReady || player.wallReady), attack: !player.dead && (combat.armed ? combat.stabReady || canTake() : combat.canPick || combat.blink || canTake()), parry: !player.dead && combat.armed && combat.parryReady },
    swap: me.fighter.canSwap,
    swapPicks: combat.reach === 'other',
    pickup: combat.canPick || canTake(),
  });
  menu.draw(ctx);
  if (veil?.whole) drawVeil(ctx, view.width, view.height, veil.t, veil.color);
}

function frame(now: number) {
  // Depois de uma pausa longa, retoma de onde parou em vez de simular tudo.
  const passed = Math.min(0.1, (now - last) / 1000);
  if (upright) {
    last = now;
    layout();
    turn.draw(passed);
    requestAnimationFrame(frame);
    return;
  }
  if (veil?.whole) stepVeil(veil, passed);
  // A luta espera a cortina; no combate, até ela se abrir toda, para ninguém atacar por trás dela.
  const held = menu.open || leaving() || (mode === 'clone' && veil?.whole === true);
  if (!held) pending += passed;
  last = now;
  layout();
  while (pending >= STEP && !held && !menu.open) {
    step();
    pending -= STEP;
  }
  // Na tela de início só o cenário se mexe.
  if (menu.home) {
    scenery.update(passed);
    camper.penguin.update(passed, camper.fighter.player);
    camper.spear.update(passed, camper.fighter.player, camper.fighter.combat, camper.penguin);
  }
  updateSlowmo();
  sound.surround(place(), scenery.gust, scenery.heat);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
