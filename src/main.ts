import * as THREE from 'three';
import { Input } from './core/input';
import { loadSave, writeSave } from './core/save';
import { Stage } from './core/scene';
import { FollowCamera } from './player/camera';
import { Character } from './player/character';
import { Player } from './player/player';
import { Terrain } from './world/terrain';
import { World } from './world/world';

const VIEW_RADIUS = 6;
const STEP = 1 / 60;
const SAVE_INTERVAL = 5;
/** Raio, em chunks, que precisa estar pronto antes de o jogo aparecer. */
const START_RADIUS = 2;

const canvas = document.getElementById('game') as HTMLCanvasElement;
const loading = document.getElementById('loading')!;
const loadingText = document.getElementById('loading-text')!;
const debug = document.getElementById('debug')!;
const params = new URLSearchParams(location.search);
debug.hidden = !params.has('debug');

const save = loadSave();
const seed = save?.seed ?? Math.floor(Math.random() * 2 ** 31);
const terrain = new Terrain(seed);
const stage = new Stage(canvas, VIEW_RADIUS);
const world = new World(seed, VIEW_RADIUS);
const input = new Input(canvas);
const player = new Player();
const character = new Character();
const follow = new FollowCamera(stage.camera);
stage.scene.add(world.group, character.root);

if (save) {
  Object.assign(player, { x: save.x, y: save.y, z: save.z });
  follow.yaw = save.yaw;
} else {
  const spawn = terrain.findSpawn();
  Object.assign(player, { x: spawn.x + 0.5, y: terrain.height(spawn.x, spawn.z), z: spawn.z + 0.5 });
}

player.facing = follow.yaw + Math.PI; // de costas para a câmera

function persist() {
  writeSave({ seed, x: player.x, y: player.y, z: player.z, yaw: follow.yaw });
}

let started = false;
let accumulator = 0;
let sinceSave = 0;
let last = performance.now();
let fps = 60;
/** Posição no passo de física anterior, para interpolar entre passos. */
const previous = { x: player.x, y: player.y, z: player.z };
let smoothY = player.y;
const cameraTarget = new THREE.Vector3();

function start() {
  started = true;
  player.unstuck(world.isSolid);
  Object.assign(previous, { x: player.x, y: player.y, z: player.z });
  smoothY = player.y;
  loading.classList.add('done');
}

function frame(now: number) {
  const elapsed = (now - last) / 1000;
  last = now;
  // Depois de uma pausa longa (app em segundo plano) não simula o tempo perdido.
  const dt = Math.min(elapsed, 0.1);

  world.update(player.x, player.z);
  if (!started) {
    const progress = world.progress(START_RADIUS);
    loadingText.textContent = `Gerando o mundo… ${Math.round(progress * 100)}%`;
    if (progress < 1) return;
    start();
  }

  input.update();
  const look = input.consumeLook();
  follow.rotate(look.x, look.y);

  accumulator += dt;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    Object.assign(previous, { x: player.x, y: player.y, z: player.z });
    if (world.hasChunkAt(player.x, player.z)) player.step(input, follow.yaw, world.isSolid, STEP);
  }

  const t = accumulator / STEP;
  const x = previous.x + (player.x - previous.x) * t;
  const y = previous.y + (player.y - previous.y) * t;
  const z = previous.z + (player.z - previous.z) * t;
  // Suaviza o "teleporte" de 1 bloco ao subir degraus.
  smoothY = player.onGround ? smoothY + (y - smoothY) * (1 - Math.exp(-dt * 18)) : y;

  character.root.position.set(x, smoothY, z);
  character.root.rotation.y = player.facing;
  character.animate(dt, Math.hypot(player.vx, player.vz), player.onGround, player.swimming);
  follow.update(cameraTarget.set(x, smoothY + 1.5, z), world.blocksCamera, dt);
  world.viewDistance = follow.distance;
  stage.follow(x, y, z);
  stage.adaptResolution(dt);
  stage.render();

  sinceSave += dt;
  if (sinceSave > SAVE_INTERVAL) {
    sinceSave = 0;
    persist();
  }

  if (!debug.hidden) {
    fps += (1 / Math.max(elapsed, 0.001) - fps) * 0.05;
    const { calls, triangles } = stage.renderer.info.render;
    debug.textContent = [
      `${fps.toFixed(0)} fps · ${stage.renderer.getPixelRatio()}x`,
      `${calls} draws · ${(triangles / 1000).toFixed(0)}k tris · ${world.loaded} chunks`,
      `${player.x.toFixed(1)} ${player.y.toFixed(1)} ${player.z.toFixed(1)}`,
      `${terrain.biome(Math.floor(player.x), Math.floor(player.z))} · seed ${seed}`,
    ].join('\n');
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && started) persist();
});
// Reduz a chance de o iOS apagar o progresso; se não houver suporte, segue sem.
void navigator.storage?.persist?.().catch(() => {});

stage.renderer.setAnimationLoop(frame);
