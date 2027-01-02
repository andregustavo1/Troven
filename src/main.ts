import { drawBag, tapBag } from './bag';
import { Game, TICK } from './game';
import { chartArea, drawChart } from './chart';
import { Contrast } from './contrast';
import { drawHud } from './hud';
import { Input, type View } from './input';
import { mishap, onMishap } from './mishap';
import { Pause } from './pause';
import { openLogin } from './login';
import { copyReport } from './report';
import { cloud, forget, load, store } from './saved';
import { Sound } from './sound';
import { TurnScreen, isUpright } from './turn';
import { World } from './world/ecology';

/** Menor lado da tela, em pixels do jogo (aproximado: a escala é sempre inteira). */
const TARGET_SIZE = 180;
/** Segundos entre uma guardada e outra do mundo, com o jogo aberto. */
const SAVE_EVERY = 40;
/** E entre uma cópia e outra para a nuvem. */
const SEND_EVERY = 120;

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d', { alpha: false })!;
const view: View = { width: 0, height: 0, scale: 1, safe: { left: 0, right: 0, top: 0, bottom: 0 } };

const input = new Input(canvas, view);
const sound = new Sound();
const asked = new URLSearchParams(location.search);
/** `?novo` começa outro mundo; `?mundo=número` escolhe qual. */
const world = (asked.has('novo') || asked.has('mundo') ? null : load()) ?? new World(Number(asked.get('mundo')) || (Date.now() ^ (Math.random() * 1e9)) & 0x7fffffff);
const game = new Game(world, (name, options) => sound.play(name, options));

input.tap = (x, y, id) => {
  if(game.diary.down(view,x,y,id))return true;
  return tapBag(view,game.hero,x,y,world.log.found);
};
for(const type of ['pointerup','pointercancel'] as const) addEventListener(type,e=>{
  game.diary.up(view,e.clientX/view.scale,e.clientY/view.scale,e.pointerId,type==='pointercancel'||pause.on||upright);
});
// No teclado: E abre a bolsa, 1 a 7 trocam com a mão, Q devolve a lança a ela.
input.key = (code) => {
  const { hero } = game;
  if(code==='KeyB' && world.log.found){game.diary.toggle();return true;}
  if(game.diary.opened){
    if(code==='ArrowLeft'||code==='ArrowRight')game.diary.turn(code==='ArrowLeft'?-1:1);
    else if(code==='Enter')game.diary.turn(-1,true);
    else game.diary.close();
    return true;
  }
  if (code === 'KeyE') { hero.album = false; hero.bagged = !hero.bagged; }
  else if (code === 'KeyR' && hero.being.souls?.length) { hero.bagged = false; hero.page = 0; hero.album = !hero.album; }
  else if (code === 'KeyQ') hero.clearHand();
  else if (/^Digit[1-7]$/.test(code)) hero.swap(+code[5]! - 1);
  else return false;
  return true;
};

/** Parado, nada anda e nada se ouve; sem som, o jogo segue calado até ele o pedir de volta. */
const pause: Pause = new Pause(view, world, () => {
  input.reset();
  game.hush();
  hush();
  if (pause.on) { keep(); send(); }
}, () => {
  // Outro mundo, do nada: esquece o guardado e abre o jogo de novo, sem deixar o de agora se guardar na saída.
  ended = true;
  cloud.anew();
  forget();
  location.replace(location.pathname);
}, {
  get state() { return cloud.state; },
  open: () => {
    if(cloud.inside){keep();send();}
    openLogin(cloud,()=>{keep();send();},()=>copyReport(world));
  },
});
onMishap((text) => world.log.note(world.time, 'erro', text));
world.log.note(world.time, 'eu', 'abriu', new Date().toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }));
let ended = false;
input.menu = pause;
const hush = () => sound.hush(upright || pause.on || pause.muted);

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
    hush();
    if (standing) {
      input.reset();
      game.hush();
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
  const width = Math.ceil(w / zoom);
  const height = Math.ceil(h / zoom);
  view.scale = zoom / dpr;
  view.safe.left = parseFloat(paddingLeft) / view.scale;
  view.safe.right = parseFloat(paddingRight) / view.scale;
  view.safe.top = parseFloat(paddingTop) / view.scale;
  view.safe.bottom = parseFloat(paddingBottom) / view.scale;
  canvas.style.width = `${width * view.scale}px`;
  canvas.style.height = `${height * view.scale}px`;
  if (width === view.width && height === view.height) return;
  view.width = canvas.width = width;
  view.height = canvas.height = height;
  game.resize(width, height);
}
hush();
for (const type of ['resize', 'orientationchange', 'pageshow']) addEventListener(type, layout);
layout();

/** O que há de claro por baixo de cada botão: a sala, ou a folha do mapa, quando aberta. */
const contrast = new Contrast((x, y) => {
  if (game.hero.unfold > 0.5 && !game.hero.dead) { const { x: left, y: top, w, h } = chartArea(view); if (x >= left && y >= top && x < left + w && y < top + h) return 0.82; }
  return game.screen.light(x, y);
});

function draw() {
  game.draw();
  const { hero } = game;
  const tremor = pause.on ? 0 : game.tremor;
  const jog = () => (tremor ? Math.round((Math.random() * 2 - 1) * tremor) : 0);
  if (tremor) {
    ctx.fillStyle = '#0a070c';
    ctx.fillRect(0, 0, view.width, view.height);
  }
  game.screen.show(ctx, jog(), jog());

  const { player, combat } = hero;
  input.off = hero.dead;
  pause.began = performance.now();
  if (pause.on) { pause.draw(ctx); return; }
  if (hero.unfold > 0 && !hero.dead) {
    const { land, id } = game.stage;
    drawChart(ctx, view, game.world.known, { room: id, u: player.x / land.width, v: player.y / land.height }, game.stage.time, hero.unfold);
  }
  const { x: aimX, y: aimY } = input.aim;
  const jump = player.nextJump(aimX, aimY);
  const { verb } = hero.next;
  const grasp = hero.graspable !== null;
  drawHud(ctx, input, {
    jump,
    jumpSide: aimX ? (aimX < 0 ? -1 : 1) : player.facing,
    fill: { jump: player.coiling ? player.charge : 1, attack: verb === 'stab' ? combat.power : 1, parry: 1 },
    ready: {
      jump: player.canJump(jump),
      attack: verb === 'stab' ? (combat.armed ? combat.stabReady : combat.canPick) : verb !== 'voice' || hero.quiet <= 0,
      parry: grasp || combat.owned || hero.being.carry !== null,
    },
    verb,
    pickup: combat.canPick || (verb !== 'stab' && verb !== 'voice'),
    stowed: !combat.armed,
    grasp,
    lone: hero.unfold > 0 && !hero.dead,
  }, contrast);
  if (!hero.dead) {
    if(!game.diary.opened)drawBag(ctx, view, hero, game.stage.time,world.log.found);
    game.diary.draw(ctx,view,contrast);
  }
  pause.draw(ctx, contrast);
}

// O mundo fica guardado no aparelho: de tempos em tempos e sempre que o jogo sai da tela.
let unsaved = 0;
const keep = () => { unsaved = 0; if (!ended) store(game.world); };
addEventListener('pagehide', keep);
/** A cópia da nuvem: na pausa, ao sair, ao voltar e de tempos em tempos. Um mundo só de experiência não vai para lá. */
let unsent = 0;
const send = () => { unsent = 0; if (!ended && !asked.has('novo') && !asked.has('mundo')) void cloud.sync(); };
cloud.swapped = () => { ended = true; location.reload(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); send(); });
addEventListener('online', send);
send();

let last = performance.now();
let pending = 0;
/** Quando o som de fundo é acertado de novo. */
let listen = 0;

function frame(now: number) {
  // O próximo quadro é pedido antes de tudo: nenhum erro deixa o jogo congelado.
  requestAnimationFrame(frame);
  try { turnPage(now); } catch (error) { mishap(error); }
}

function turnPage(now: number) {
  const began = performance.now();
  // Depois de uma pausa longa, retoma de onde parou em vez de simular tudo.
  const passed = Math.min(0.1, (now - last) / 1000);
  last = now;
  layout();
  if (upright) turn.draw(passed);
  else if (pause.on) {
    pending = 0;
    draw();
  } else {
    pending += passed;
    while (pending >= TICK) {
      pending -= TICK;
      const found=world.log.found;
      game.step(input.read());
      if(!found && world.log.found){input.reset();keep();}
    }
    draw();
    if (now > listen) {
      listen = now + 250;
      sound.around(game.ambience(), game.hero.player.submerged);
    }
    unsent += passed;
    if ((unsaved += passed) > SAVE_EVERY && game.calm) { keep(); if (unsent > SEND_EVERY) send(); }
    // O que sobra do quadro adianta a pintura das salas vizinhas.
    const left = 11 - (performance.now() - began);
    if (left > 2) game.spare(Math.min(4, left));
  }
}
requestAnimationFrame(frame);
if (import.meta.env.DEV) Object.assign(window, { game, input });
