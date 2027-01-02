import type { Dust } from '../dust';
import type { Terrain } from '../terrain';
import { GLOW, as, pack } from './ink';
import type { Life } from './life';
import type { ShotKind } from './species';

/** O que alguém lança: cada coisa voa, pesa e acaba do seu jeito. Bate em quem estiver no caminho, seja quem for. */
export interface Shot {
  kind: ShotKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hurt: number;
  push: number;
  from: Life | null;
  age: number;
  /** Já rebatido por um parry. */
  back: boolean;
  gone: boolean;
}

interface Kind {
  /** Peso, quanto dura no ar e quanto o ar o segura. */
  fall: number;
  life: number;
  drag: number;
  colors: readonly [string, string, string];
  glow: number;
  /** Atravessa os corpos, em vez de sumir no primeiro. */
  through?: boolean;
  /** O que espirra quando acaba. */
  end: 'spark' | 'splash' | 'smoke' | 'chips' | 'none';
  trail?: 'ember' | 'drop' | 'smoke';
}
const KINDS: Record<ShotKind, Kind> = {
  ember: { fall: 240, life: 2.4, drag: 0, colors: ['#fff0b0', '#ff8a2a', '#a82a14'], glow: 46, end: 'spark', trail: 'ember' },
  flame: { fall: -30, life: 1.1, drag: 0.4, colors: ['#fff6c0', '#ffa83a', '#d83a1a'], glow: 56, end: 'smoke', trail: 'ember' },
  bolt: { fall: 0, life: 0.9, drag: 0, colors: ['#ffffff', '#a8f0ff', '#4a7aff'], glow: 70, end: 'spark' },
  water: { fall: 300, life: 1.8, drag: 0.1, colors: ['#f0ffff', '#8ad8f0', '#3a88b8'], glow: 0, end: 'splash', trail: 'drop' },
  stone: { fall: 430, life: 3, drag: 0, colors: ['#c8ccd4', '#868a98', '#4a4c5c'], glow: 0, end: 'chips' },
  spike: { fall: 70, life: 1.6, drag: 0, colors: ['#fff6e0', '#d8c8a8', '#8a7460'], glow: 0, end: 'chips' },
  gum: { fall: 130, life: 1.2, drag: 0.3, colors: ['#ffe0f0', '#ff8ab8', '#a83a6a'], glow: 0, end: 'splash' },
  ring: { fall: 0, life: 0.55, drag: 0.6, colors: ['#ffffff', '#ffffff', '#d8e0ff'], glow: 0, end: 'none', through: true },
  frost: { fall: 60, life: 1.4, drag: 0.5, colors: ['#ffffff', '#c0f0ff', '#6ab8e0'], glow: 26, end: 'chips' },
  moon: { fall: 0, life: 3, drag: 0, colors: ['#ffffff', '#ffc8d8', '#c85a8a'], glow: 48, end: 'spark' },
  dust: { fall: -6, life: 1.6, drag: 1.6, colors: ['#fff0c0', '#e8d09a', '#b89a6a'], glow: 0, end: 'none', through: true },
  seed: { fall: 360, life: 2.4, drag: 0, colors: ['#f0ffb0', '#a8d84a', '#4a7a2a'], glow: 0, end: 'chips' },
};
const PIXELS = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.colors.map((c) => (v.glow ? as(pack(c), GLOW) : pack(c)))])) as unknown as Record<ShotKind, readonly [number, number, number]>;
const EDGE = pack('#1b1420');

const { hypot, max, round, floor } = Math;

/** Ainda preso ao bico. O pequeno fragmento segue a boca até o disparo ou o fim do blefe. */
export function preparedShot(put: (x: number, y: number, color: number) => void, kind: ShotKind, x: number, y: number, angle: number) {
  if (kind === 'ring' || kind === 'dust') return;
  const [light, mid, dark] = PIXELS[kind];
  const u = Math.cos(angle), v = Math.sin(angle);
  // A forma inteira aparece no começo, sem indicar quanto falta para o disparo.
  const long = kind === 'bolt' || kind === 'spike';
  const size = long ? 6 : 5;
  for (let i = 0; i < size; i++) {
    const wide = long ? (i === size - 1 ? 0 : 1) : i === 0 || i === size - 1 ? 1 : 2;
    for (let j = -wide; j <= wide; j++) {
      put(round(x + (i + 2) * u - j * v), round(y + (i + 2) * v + j * u), j * u < 0 ? light : j === 0 ? mid : dark);
    }
  }
}

export class Shots {
  list: Shot[] = [];

  add(s: Omit<Shot, 'age' | 'back' | 'gone'>) {
    if (this.list.length < 60) this.list.push({ ...s, age: 0, back: false, gone: false });
  }

  /** `near` devolve quem está encostado neste ponto. */
  step(dt: number, land: Terrain, dust: Dust, near: (s: Shot) => Life | null, sound: (name: string, x: number, y: number, volume: number) => void) {
    for (const s of this.list) {
      const k = KINDS[s.kind];
      s.age += dt;
      const wet = land.water(s.x, s.y) !== null;
      const slow = Math.exp(-(k.drag + (wet ? 2.6 : 0)) * dt);
      s.vx *= slow;
      s.vy = s.vy * slow + k.fall * (wet ? 0.3 : 1) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.kind === 'dust' || s.kind === 'ring') s.r += dt * (s.kind === 'ring' ? 26 : 9);
      if (k.trail === 'ember' && !wet && Math.random() < dt * 26) dust.ember(s.x, s.y, k.colors[1], 14);
      else if (k.trail === 'drop' && Math.random() < dt * 24) dust.spark(s.x, s.y, 1, 20, Math.PI / 2, 0.6, k.colors[1]);
      if (s.age > k.life || (wet && (s.kind === 'ember' || s.kind === 'flame'))) { s.gone = true; if (wet) dust.smoke(s.x, s.y, '#d8e0e8'); }
      const hit = s.gone ? null : near(s);
      if (hit) {
        // Quem defende devolve; o resto acaba aqui.
        const did = hit.take({ source: s, from: s.from, hurt: s.hurt, x: s.x, y: s.y, angle: Math.atan2(s.vy, s.vx), push: s.push, how: 'shot', kind: 'spit', shot: s.kind });
        if (did === 'hit') s.from?.landedShot?.(hit);
        if (did === 'parry') {
          const back = s.from;
          const speed = hypot(s.vx, s.vy) * 1.25;
          const a = back && !back.dead ? Math.atan2(back.y - s.y, back.x - s.x) : Math.atan2(-s.vy, -s.vx);
          Object.assign(s, { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - (k.fall > 100 ? 40 : 0), from: hit, back: true, age: 0 });
        } else if (did === 'hit' && !k.through) this.burst(s, dust, sound);
        continue;
      }
      if (!k.through && !s.gone && land.solid(s.x, s.y)) this.burst(s, dust, sound);
    }
    this.list = this.list.filter((s) => !s.gone);
  }

  private burst(s: Shot, dust: Dust, sound: (name: string, x: number, y: number, volume: number) => void) {
    const { end, colors } = KINDS[s.kind];
    s.gone = true;
    const [x, y] = [s.x - s.vx * 0.012, s.y - s.vy * 0.012];
    if (end === 'spark') { dust.star(x, y, 7, colors[1]); dust.spark(x, y, 7, 90, 0, Math.PI, colors[1]); }
    else if (end === 'splash') dust.splash(x, y, 8, 80, colors[1]);
    else if (end === 'smoke') for (let i = 0; i < 3; i++) dust.smoke(x, y, '#4a3a40');
    else if (end === 'chips') dust.spark(x, y, 6, 80, 0, Math.PI, colors[1]);
    sound(end === 'splash' ? 'splat' : end === 'chips' ? 'crack' : 'puff', x, y, 0.35);
  }

  draw(put: (x: number, y: number, color: number) => void) {
    for (const s of this.list) {
      const [core, body, rim] = PIXELS[s.kind];
      if (s.kind === 'ring') {
        const a = Math.atan2(s.vy, s.vx);
        for (let k = -8; k <= 8; k++) {
          const t = a + (k / 8) * 0.8;
          put(round(s.x + Math.cos(t) * s.r), round(s.y + Math.sin(t) * s.r), body);
          if (k % 2 && s.age < 0.35) put(round(s.x + Math.cos(t) * (s.r - 3)), round(s.y + Math.sin(t) * (s.r - 3)), rim);
        }
        continue;
      }
      if (s.kind === 'dust') {
        // Pó solto, cada vez mais ralo.
        for (let k = 0; k < 16; k++) {
          if ((k + floor(s.age * 14)) % 4 < s.age * 2.2) continue;
          const [a, d] = [k * 2.4 + s.age, ((k * 7) % 10) / 10 * s.r];
          put(round(s.x + Math.cos(a) * d), round(s.y + Math.sin(a) * d * 0.8), k % 3 ? body : core);
        }
        continue;
      }
      const speed = hypot(s.vx, s.vy) || 1;
      const [ux, uy] = [s.vx / speed, s.vy / speed];
      const long = s.kind === 'bolt' ? 9 : s.kind === 'spike' ? 6 : s.kind === 'flame' || s.kind === 'ember' ? 3 : 0;
      const r = max(1.2, s.r);
      const reach = Math.ceil(r + long) + 1;
      const [cx, cy] = [round(s.x), round(s.y)];
      for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
        const along = x * ux + y * uy;
        const side = Math.abs(x * uy - y * ux);
        // Cauda para trás, afinando.
        const back = along < 0 ? along / (1 + long / r) : along;
        const wave = s.kind === 'bolt' && along < -1 ? Math.abs(side - Math.abs(Math.sin(along * 1.3 + s.age * 50)) * 1.4) * 2 : side;
        const d = hypot(back, wave);
        if (d < r * 0.5) put(cx + x, cy + y, core);
        else if (d < r) put(cx + x, cy + y, body);
        else if (d < r + 0.9) put(cx + x, cy + y, KINDS[s.kind].glow ? rim : EDGE);
      }
    }
  }

  /** A luz de cada um, se ele brilha. */
  lights(add: (x: number, y: number, r: number, color: readonly [number, number, number]) => void) {
    for (const s of this.list) {
      const { glow } = KINDS[s.kind];
      if (!glow) continue;
      const c = PIXELS[s.kind][1];
      add(s.x, s.y, glow, [(c & 255) / 200, ((c >> 8) & 255) / 200, ((c >> 16) & 255) / 200]);
    }
  }
}
