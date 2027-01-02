import { Actor } from '../src/life/actor';
import { born, type Being, type Origin } from '../src/life/being';
import { Folk } from '../src/life/folk';
import { Hero, IDLE, type Pad } from '../src/life/hero';
import { reserveOf } from '../src/life/hunger';
import type { Mind } from '../src/life/mind';
import type { Kind } from '../src/life/species';
import { MUTE, Stage, type Dweller } from '../src/life/stage';
import { Nav } from '../src/nav';
import { ROCK, T, Terrain, WATER } from '../src/terrain';
import { plan } from '../src/world/atlas';
import { build, type Site } from '../src/world/build';
import { dice } from '../src/world/random';

/** Uma sala vazia para os testes: chão plano, paredes dos lados e, se pedir, água ou mais rocha. O clima é o de `room`. */
export function arena({ cols = 90, rows = 24, water = 0, rock = [] as readonly (readonly [number, number, number, number])[], room = 'co1' } = {}): Stage {
  const land = new Terrain(cols, rows);
  const low = rows - 3;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r >= low || c < 1 || c >= cols - 1) land.tiles[r * cols + c] = ROCK;
    else if (r >= low - water) land.flood[r * cols + c] = WATER;
  }
  for (const [c0, r0, c1, r1] of rock) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) land.tiles[r * cols + c] = ROCK;
  const site: Site = { plan: plan(room), land, nav: new Nav(land), doors: [], burrows: [], back: new Uint8Array(cols * rows), floors: [], beds: [], hollows: [], marks: new Map(), trunks: [], caps: [], air: [], wood: null, props: [] };
  const stage = new Stage(site, 200, 7, MUTE);
  stage.random = dice(5);
  stage.fruits = [];
  return stage;
}
const rooms = new Map<string, Site>();
/** A sala de verdade, montada uma vez só por arquivo: apenas para olhar, nunca para mexer. */
export function room(id: string): Site {
  let site = rooms.get(id);
  if (!site) rooms.set(id, (site = build(id)));
  return site;
}
export const floorOf = (s: Stage) => s.land.height - 3 * T;

let last = 100;
/** Um indivíduo comum: sem marcas, sem fome e com o corpo de tabela, para as contas saírem iguais. */
export function someone(kind: Kind, more: Partial<Origin> & { plain?: boolean } = {}): Being {
  const b = born({ id: ++last, kind, seed: last * 7919, room: 'co1', size: 1, ...more });
  if (more.plain !== false) {
    b.heft = b.swift = b.force = b.tough = 1;
    b.scars = [];
    b.trait = null;
  }
  b.fuel = reserveOf(b) * 0.9;
  return b;
}
export function put(stage: Stage, being: Being, x: number, y = floorOf(stage)): Actor {
  const a = being.kind === 'penguin' ? new Folk(being, stage, x, y) : new Actor(being, stage, x, y);
  stage.enter(a);
  return a;
}
/** Uma cabeça que não decide nada: o corpo faz só o que o teste mandar. */
export function still(d: Dweller): Mind {
  const m = d.mind!;
  m.think = () => {};
  return m;
}
export function hero(stage: Stage, x: number, y = floorOf(stage), armed = false): Hero {
  const b = someone('penguin', { role: 'hero' });
  if (armed) b.spear = { shaft: 'espeto', tip: 'espeto' };
  const h = new Hero(b);
  h.enter(stage, x, y);
  return h;
}
/** Anda tantos segundos com estes botões; os apertos valem só no primeiro passo. Quem olha para antes devolvendo `'chega'`, quando o desfecho já não muda. */
export function run(stage: Stage, seconds: number, h?: Hero, pad: Partial<Pad> = {}, each?: () => unknown) {
  const dt = 1 / 120;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    if (h) {
      h.pad = { ...IDLE, ...pad };
      if (i) h.pad.jumpPressed = h.pad.attackPressed = h.pad.attackReleased = h.pad.parryPressed = false;
    }
    stage.step(dt);
    if (each?.() === 'chega') return;
  }
}
/** Cantos para a cabeça ter aonde ir: a sala vazia não tem nenhum. */
export function corners(stage: Stage, every = 130) {
  for (let x = 60; x < stage.land.width - 40; x += every) stage.haunts.push({ x, y: floorOf(stage), kind: 'floor', wide: every, roofed: false, wet: false, lush: 0.5 });
}
