import type { View } from './input';
import type { Hero } from './life/hero';
import { DESIGNS, type Origin } from './relics';
import { SOULS, drawSoul } from './souls';

const { round, min, max, floor, ceil, sin, abs } = Math;
// Letras de cinco pontos na mesma grade do mundo. Sem depender de fontes do aparelho.
const GLYPHS: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [7, 2, 2, 2, 2, 2, 7],
  J: [7, 1, 1, 1, 1, 17, 14],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 21, 19, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  '.': [0, 0, 0, 0, 0, 3, 3],
  ',': [0, 0, 0, 0, 3, 2, 4],
};
function layout(view: View, h: Hero) {
  const { safe, width, height } = view;
  const cols = width - safe.left - safe.right >= 344 ? 2 : 1;
  const count = h.being.souls?.length ?? 0;
  const rows = min(3, max(1, floor((height - safe.top - safe.bottom - 64) / 32)));
  const size = cols * rows;
  const pages = max(1, ceil(count / size));
  const tall = 29 + min(rows, ceil(count / cols)) * 32;
  const wide = cols * 164 + 8;
  const left = round((width - wide + safe.left - safe.right) / 2);
  const top = round(safe.top + 29);
  return { cols, size, pages, tall, wide, left, top };
}
export function tapAlbum(view: View, hero: Hero, x: number, y: number) {
  const { pages, tall, wide, left, top, cols, size } = layout(view, hero);
  if (y < top || y >= top + tall || x < left || x >= left + wide) hero.album = false;
  else if (y >= top + tall - 24) {
    const dx = x - left - wide / 2;
    // Em qualquer página o rodapé permite apagar uma das chamas.
    if (Math.abs(dx) <= 33) {
      const k = hero.gifts.active[floor((dx + 33) / 22)];
      if (k) hero.gifts.toggle(k as Origin);
    } else if (pages > 1) hero.page = (hero.page + (dx > 0 ? 1 : pages - 1)) % pages;
  } else {
    const col = floor((x - left - 4) / 164),
      row = floor((y - top - 5) / 32);
    const k = hero.being.souls?.[(hero.page % pages) * size + row * cols + col];
    if (k && row >= 0 && col >= 0 && col < cols) hero.gifts.toggle(k as Origin);
  }
  return true;
}
export function album(ctx: CanvasRenderingContext2D, view: View, hero: Hero, time: number, x: number, y: number) {
  const souls = hero.being.souls;
  if (!souls?.length) return;
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(round(x), round(y), w, h);
  };
  const dark = '#100e1c',
    gold = '#f7c875',
    trim = '#946137';
  const frame = (x: number, y: number, w: number, h: number, c: string) => {
    box(x + 2, y, w - 4, h, c);
    box(x, y + 2, w, h - 4, c);
    box(x + 1, y + 1, w - 2, h - 2, c);
  };
  ctx.globalAlpha = 1;
  frame(x - 8, y - 8, 17, 17, dark);
  frame(x - 7, y - 7, 15, 15, hero.album ? '#fff6cd' : gold);
  frame(x - 6, y - 6, 13, 13, '#272036');
  const active = hero.gifts.active;
  const ramp = active.length ? SOULS[active[active.length - 1]!]!.ramp : (['#392738', '#78453e', '#b85c3e', '#ffa95f'] as const);
  const spark = sin(time * 5) > 0 ? -1 : 0;
  box(x, y - 4 + spark, 1, 2, ramp[2]);
  box(x - 1, y - 2, 3, 6, ramp[1]);
  box(x - 2, y - 1, 5, 4, ramp[2]);
  box(x - 3, y, 7, 2, ramp[2]);
  box(x - 1, y, 3, 3, dark);
  box(x, y, 1, 2, ramp[3]);
  if (!hero.album) return;
  const { cols, pages, size, wide, tall, left, top } = layout(view, hero);
  const page = hero.page % pages;
  const entries = souls.slice(page * size, page * size + size);
  frame(left, top, wide, tall, dark);
  frame(left + 1, top + 1, wide - 2, tall - 2, trim);
  frame(left + 2, top + 2, wide - 4, tall - 4, '#211c30');
  for (let j = 0; j < entries.length; j++) {
    const k = entries[j] as Origin;
    const ox = left + 5 + (j % cols) * 164,
      oy = top + 5 + floor(j / cols) * 32;
    const { ramp } = SOULS[k]!;
    const lit = hero.gifts.has(k),
      ash = k === 'fenix' && hero.gifts.ashes;
    frame(ox, oy, 162, 30, lit ? ramp[2] : '#42374b');
    frame(ox + 1, oy + 1, 160, 28, lit ? '#2a2131' : '#141221');
    box(ox + 1, oy + 6, 1, 18, lit ? ramp[1] : '#593d43');
    box(ox + 29, oy + 7, 1, 16, '#41324b');
    if (ash) {
      for (let i = -8; i <= 8; i++) box(ox + 15 + i, oy + 21, 1, -max(1, round(6 - abs(i) * 0.65 + sin(i * 4))), i % 3 ? '#858091' : '#afa5a5');
      for (let i = 0; i < 4; i++) box(ox + 11 + 3 * i, oy + 13 - ((time * 6 + i * 4) % 8), 1, 1, '#827789');
    } else if (lit) {
      drawSoul(
        (u, v, c, a = 1) => {
          ctx.globalAlpha = a;
          box(u, v, 1, 1, c);
        },
        k,
        ox + 15,
        oy + 17,
        time + j * 0.2,
        0.73
      );
    } else {
      drawSoul(
        (u, v, c, a = 1) => {
          ctx.globalAlpha = a * 0.46;
          box(u, v, 1, 1, c);
        },
        k,
        ox + 15,
        oy + 18,
        0,
        0.58
      );
      ctx.globalAlpha = 1;
      for (let i = -5; i <= 5; i++) box(ox + 15 + i, oy + 23 - (i % 2), 1, 1, sin(time * 4 + i) > 0 ? '#f08c48' : '#843830');
    }
    ctx.globalAlpha = 1;
    let px = ox + 36;
    for (const c of DESIGNS[k][4].toUpperCase()) {
      const glyph = GLYPHS[c];
      if (glyph)
        for (const [row, bits] of glyph.entries()) for (let i = 0; i < 5; i++) if (bits & (16 >> i)) box(px + i, oy + 12 + row, 1, 1, '#f5e9d4');
      px += c === ' ' || c === '.' || c === ',' ? 3 : 6;
    }
  }
  const mx = left + wide / 2,
    my = top + tall - 12;
  const blocked = hero.gifts.locked,
    rejected = hero.gifts.flashUntil > hero.stage.time;
  for (let i = 0; i < 3; i++) {
    const px = mx + (i - 1) * 22,
      k = active[i];
    frame(px - 9, my - 10, 19, 19, rejected ? '#ff795e' : blocked ? '#705b67' : k ? gold : trim);
    frame(px - 8, my - 9, 17, 17, dark);
    if (k === 'fenix' && hero.gifts.ashes) {
      box(px - 4, my + 2, 9, 2, '#9c9094');
      box(px - 2, my, 5, 2, '#766c77');
    } else if (k) {
      drawSoul(
        (u, v, c, a = 1) => {
          ctx.globalAlpha = a;
          box(u, v, 1, 1, c);
        },
        k,
        px,
        my + 1,
        time,
        0.47
      );
      ctx.globalAlpha = 1;
    }
    if (blocked) {
      box(px + 3, my + 3, 6, 5, '#eed7bf');
      box(px + 4, my, 4, 4, '#eed7bf');
      box(px + 5, my + 1, 2, 2, dark);
    }
  }
  for (let i = 0; i < pages; i++) {
    const px = mx - wide / 4 + (i - (pages - 1) / 2) * 6;
    const c = i === page ? gold : '#695472';
    box(px - 1, my, 3, 1, c);
    box(px, my - 1, 1, 3, c);
  }
  for (const d of [-1, 1]) {
    if (pages > 1) for (let i = -4; i <= 4; i++) box(mx + d * (wide / 2 - 15 - Math.abs(i)), my + i, 2, 1, gold);
  }
}
