import { GLYPHS } from './glyphs';
import { FACE, faceOf } from './faces';
import type { Kind } from './life/species';
import type { View } from './input';
import type { Story } from './diary';
import type { Leaf } from './world/chronicle';

const { round, floor, min, max, abs, sin, cos, PI } = Math;
type Box = (x: number, y: number, w: number, h: number, c: string) => void;
const gold = '#f6ca72',
  paper = '#efd69d',
  ink = '#472436',
  midnight = '#231c38',
  pale = '#fff0b6';
function brush(ctx: CanvasRenderingContext2D): Box {
  return (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(round(x), round(y), round(w), round(h));
  };
}
function disk(b: Box, x: number, y: number, r: number, c: string) {
  for (let j = -r; j <= r; j++) {
    const dx = round(Math.sqrt(r * r - j * j));
    b(x - dx, y + j, dx * 2 + 1, 1, c);
  }
}
function star(b: Box, x: number, y: number, c: string, r = 2) {
  b(x - r, y, r * 2 + 1, 1, c);
  b(x, y - r, 1, r * 2 + 1, c);
  if (r >= 3) b(x - 1, y - 1, 3, 3, c);
}
function label(b: Box, x: number, y: number, words: string, color: string, size = 1, progress = 1) {
  const text = words.toUpperCase(),
    advance = (c: string) => (c === ' ' ? 4 : 6);
  let px = round(x - ((Array.from(text).reduce((w, c) => w + advance(c), 0) - 1) * size) / 2);
  for (const c of text.slice(0, Math.ceil(progress * text.length))) {
    const rows = GLYPHS[c];
    if (rows)
      for (const [j, bits] of rows.entries())
        for (let k = 0; k < 5; k++) if (bits & (16 >> k)) b(px + size * k, y + j * size, size, size, color);
    px += advance(c) * size;
  }
  if (progress < 1) star(b, px, y + 6, gold, 1);
}
export function bookArea({ width: w, height: h, safe: s }: View) {
  const width = min(396, 2 * floor((w - s.left - s.right - 10) / 2)),
    height = min(192, floor(h - s.top - s.bottom - 31));
  const left = round((w + s.left - s.right - width) / 2),
    top = round(s.top + 26);
  return { left, top, width, height, ribbon: left + width - 29 };
}
export function drawSeal(ctx: CanvasRenderingContext2D, x: number, y: number, dark: boolean, news: boolean, t: number, open: boolean) {
  const b = brush(ctx),
    c = dark ? '#332938' : '#fff1c3';
  b(x - 7, y - 7, 14, 15, dark ? '#ffebbf' : '#201628');
  b(x - 6, y - 6, 12, 13, c);
  b(x - 4, y - 5, 9, 10, '#47223a');
  b(x - 2, y - 4, 6, 8, midnight);
  star(b, x + 1, y, gold, 2);
  b(x - 4, y + 5, 9, 1, paper);
  b(x + 2, y + 5, 2, 4, '#dc5550');
  if (news || open) {
    for (let i = 0; i < 4; i++) star(b, x + round(cos(t + (i * PI) / 2) * 10), y + round(sin(t + (i * PI) / 2) * 10), gold, i % 2 ? 1 : 2);
  }
}

// Gravura em camadas de tinta. Só a folha de hoje tem reflexos e céu em movimento.
function vista(b: Box, x: number, y: number, w: number, h: number, t: number, weather?: string) {
  const water = floor(h * 0.74),
    cx = round(w * 0.56),
    cy = round(h * 0.38),
    r = max(5, min(13, round(h * 0.21)));
  const storm = weather === 'storm' || weather === 'blizzard',
    eclipse = weather === 'eclipse';
  const sky = storm ? ['#292b49', '#465679', '#657796', '#929db0'] : ['#31264c', '#64426b', '#af5b71', '#e78d69'];
  for (let i = 0; i < 4; i++) b(x, y + floor((i * water) / 4), w, Math.ceil(water / 4) + 1, sky[i]!);
  b(x, y + water, w, h - water, '#42517b');
  for (let i = 0; i < 32; i++) b(x + ((i * 43 + 5) % w), y + ((i * i * 7 + 2) % max(1, cy)), 1, 1, i % 3 ? '#cf9c9c' : pale);
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8;
    b(x + cx + cos(a) * (r + 3), y + cy + sin(a) * (r + 3), 1, 1, pale);
  }
  disk(b, x + cx, y + cy, r, pale);
  if (eclipse) disk(b, x + cx, y + cy, r - 2, midnight);
  else {
    disk(b, x + round(w * 0.18), y + 8, 4, pale);
    disk(b, x + round(w * 0.18) + 2, y + 7, 4, sky[0]!);
  }
  for (let j = 0; j < w; j++) {
    const u = j / w;
    const peak = min(abs(u - 0.28) * 1.45, abs(u - 0.77) * 1.65, abs(u - 0.91) * 1.5);
    const v = floor(h * (0.27 + peak) + sin(j * 0.43) * 1.2 + sin(j * 1.7));
    b(x + j, y + v, 1, water - v, '#544869');
    const snow = round(h * 0.12 - peak * h * 0.48 + sin(j * 1.17) * 2);
    if (snow > 0) b(x + j, y + v, 1, snow, '#ddbcc0');
    const near = round(water - (0.03 + 0.24 * abs(u - 0.55) + 0.06 * sin(j * 0.18)) * h);
    b(x + j, y + near, 1, water - near, '#342c50');
    if (u < 0.16 || u > 0.85) {
      const n = round(h * (0.1 + abs(u - 0.5) * 0.31) + 4 * sin(j));
      b(x + j, y + water - n, 1, n, midnight);
    }
  }
  for (let j = 1; j < h - water; j += 2) {
    b(x + cx + sin(t * 2 + j) * 3 - j * 0.6, y + water + j, 3 + j, 1, j % 4 === 1 ? gold : '#cc8180');
    b(x + ((j * 23) % (w - 12)), y + water + j, 9, 1, '#86718c');
  }
  for (const side of [0, 1])
    for (let j = 0; j < 5; j++) {
      const tx = x + (side ? w - 6 : 5) + (side ? -1 : 1) * j * 5,
        tall = round(h * (0.57 - j * 0.07));
      b(tx, y + water - tall, 1, tall + 2, '#20192e');
      for (let k = 3; k < tall; k += 2) {
        const d = round(k * 0.12 + (k % 6) / 3);
        b(tx - d, y + water - tall + k, 2 * d + 1, 2, '#20192e');
      }
    }
  if (storm)
    for (let i = 0; i < 32; i++) {
      const j = floor((t * 27 + i * 17) % (h - 3));
      b(x + ((i * 41 + j) % w), y + j, 1, weather === 'storm' ? 3 : 1, '#ded9ea');
    }
}
const icons = [
  ['..gg..g..', '..ggggg..', '...ggg...', '..ggggg..', '..ggggg..', '.ggggggg.', 'g.ggggg.g', '..ggggg..', '..gg.gg..'],
  ['.....gggg', '.....ggg.', 'ggg.ggg..', '.gggg....', '..ggg....', '....g....', '....g....', '..ggggg..', '.ggggggg.'],
  ['..ggggg..', '.ggggggg.', 'ggggggggg', 'g..ggg..g', 'g..ggg..g', '.ggg.ggg.', '..ggggg..', '..g.g.g..'],
];
const portraits = new Map<Kind, Uint32Array>();
function face(b: Box, f: Story['faces'][number], x: number, y: number, t: number, fade: boolean) {
  let pixels = portraits.get(f.kind);
  if (!pixels) {
    pixels = faceOf(f.kind);
    portraits.set(f.kind, pixels);
  }
  for (let j = 0; j < FACE.h; j++)
    for (let i = 0; i < FACE.w; i++) {
      const p = pixels[j * FACE.w + i]!;
      if (!p) continue;
      const dust = fade && i + j * 0.3 + sin(t * 2) * 2 > 23;
      if (dust && (j + i) % 3) continue;
      b(
        x + i - 14 + (dust ? (i * j) % 6 : 0),
        y + j - 12 - (dust ? (i * j) % 9 : 0),
        1,
        1,
        dust ? gold : f.hidden ? '#211a2f' : `rgb(${p & 255},${(p >> 8) & 255},${(p >> 16) & 255})`
      );
    }
}
function illustration(b: Box, s: Story, x: number, y: number, t: number) {
  if (s.faces.length) {
    s.faces.forEach((f, i) => {
      const fx = x + (s.faces.length > 1 ? (i ? 18 : -18) : 0);
      disk(b, fx, y, 14, '#987342');
      disk(b, fx, y, 13, f.hidden ? '#ac8157' : '#61516a');
      face(b, f, fx, y, t, !!s.fade);
    });
    if (s.faces.length === 2) star(b, x, y, gold, 2);
    return;
  }
  const phase = s.active ? t : 0;
  if (s.weather === 'eclipse') {
    disk(b, x, y, 10, gold);
    disk(b, x + sin(phase) * 1.5, y, 8, midnight);
    for (let i = 0; i < 8; i++) star(b, x + cos((i * PI) / 4) * 13, y + sin((i * PI) / 4) * 13, gold, 1);
  } else if (s.weather === 'quake') {
    for (let i = -11; i <= 11; i++) b(x + i, y + abs(i) - 8 + sin(phase * 11 + i) * 1.5, 1, 17 - abs(i), '#cc9060');
    for (let i = 0; i < 19; i++) b(x + round(sin(i * 0.53) * 3), y - 9 + i, 3, 2, midnight);
  } else if (s.weather === 'flood' || s.weather === 'drought') {
    for (let j = 0; j < 3; j++)
      for (let i = -11; i <= 11; i++) b(x + i, y + j * 5 - 5 + sin(i * 0.4 + phase * 3 + j) * 2, 1, 2, s.weather === 'flood' ? '#98c9e3' : gold);
  } else {
    disk(b, x - 6, y - 3, 5, '#a89bb5');
    disk(b, x + 5, y - 3, 5, '#c0afbf');
    disk(b, x, y - 6, 6, '#dfd3cf');
    for (let i = 0; i < 8; i++) b(x - 10 + i * 3, y + 4 + ((i * 7 + phase * 18) % 8), 1, s.weather === 'storm' ? 3 : 1, pale);
    if (s.weather === 'storm') for (let j = 0; j < 9; j++) b(x + 3 - (j % 5), y + j, 3, 1, gold);
  }
}
export function paintBook(
  ctx: CanvasRenderingContext2D,
  view: View,
  page: Leaf,
  lines: Story[],
  now: number,
  index: number,
  count: number,
  ribbon: boolean,
  age: number,
  turn: number
) {
  const q = bookArea(view),
    { width: w, height: h } = q,
    m = w / 2,
    l = round(m / 2),
    r = m + l;
  const today = index === count - 1,
    t = today ? now : 0,
    b = brush(ctx);
  ctx.save();
  ctx.globalAlpha = 0.62;
  b(0, 0, view.width, view.height, '#10091f');
  ctx.globalAlpha = 1;
  ctx.translate(q.left, q.top);
  // Capa de couro, cantoneiras, cadernos e costura.
  b(0, 2, w, h - 1, '#120d20');
  b(1, 0, w - 2, h - 2, '#53273b');
  b(3, 2, w - 6, h - 6, '#a96a40');
  for (const d of [1, -1]) {
    const x = d > 0 ? 5 : m + 2;
    b(x, 4, m - 7, h - 8, '#754236');
    b(x, 3, m - 7, h - 10, '#b78655');
    b(x, 4, m - 7, h - 13, d > 0 ? paper : midnight);
    const edge = d > 0 ? 6 : w - 7;
    for (let j = 6; j < h - 11; j += 4) b(edge, j, d * (1 + ((j * 3) % 5)), 1, d > 0 ? '#d6af79' : '#41334d');
    for (let i = 0; i < 5; i++)
      b(m - d * (i + 3), 4, 1, h - 13, d === 1 ? ['#784937', '#a46f49', '#c59562', '#dab47c', '#e5c78a'][i]! : '#33223b');
    for (const y of [9, h - 15]) {
      b(edge, y, 10 * d, 1, gold);
      b(edge, y, 1, y === 9 ? 9 : -9, gold);
      star(b, edge + d * 2, y, gold);
    }
  }
  b(m - 1, 2, 3, h - 6, '#382036');
  for (let j = 12; j < h - 8; j += 13) b(m - 2, j, 5, 1, '#b87c53');
  const sceneY = 32,
    sceneH = h - 86;
  const title = 'DAY ' + (page.day + 1);
  label(b, l, 12, title, ink, title.length * 12 < m - 28 ? 2 : 1);
  for (const side of [-1, 1]) star(b, l + side * (l - 21), 18, '#a56d42', 3);
  b(15, sceneY - 2, m - 28, sceneH + 4, '#a36a3e');
  const weather = lines.find((s) => s.active)?.weather ?? lines.find((s) => s.weather)?.weather;
  vista(b, 17, sceneY, m - 32, sceneH, t, weather);
  const counts = [page.alive, page.born, page.died];
  for (let j = 0; j < 3; j++) {
    const x = l + (j - 1) * floor((m - 18) / 3),
      y = h - 46;
    const color = ['#57303c', '#45634c', '#974733'][j]!;
    icons[j]!.forEach((row, v) =>
      [...row].forEach((p, u) => {
        if (p === 'g') b(x + u - 4, y + v, 1, 1, color);
      })
    );
    const n = counts[j]?.toString() ?? '-';
    label(b, x, y + 12, n, ink, n.length <= 3 ? 2 : 1);
    if (j < 2) b(x + floor((m - 18) / 6), y + 4, 1, 17, '#b98959');
  }
  const accent = page.gold ? gold : '#d1b8c6';
  label(b, r, 14, page.gold ? 'GOLDEN DAY' : lines.length ? 'CHRONICLE' : 'STILLNESS', accent);
  for (const side of [-1, 1]) {
    b(r + side * 4, 26, side * (l - 24), 1, '#795063');
    star(b, r + side * (l - 18), 26, accent, 1);
  }
  star(b, r, 26, gold, 2);
  if (!lines.length) {
    const y = h * 0.48;
    for (let i = 0; i < 22; i++) star(b, r + ((i * 29) % (m - 40)) - l + 20, 35 + ((i * 19) % max(1, h - 88)), i % 3 ? '#74607e' : gold, 1);
    disk(b, r, y, 16, gold);
    disk(b, r + 6, y - 5, 15, midnight);
    star(b, r + 4, y - 2, pale, 3);
    label(b, r, h - 43, 'The world breathes.', pale);
  }
  const span = (h - 51) / max(1, lines.length);
  lines.forEach((s, i) => {
    const reveal = min(s.ink ?? 1, max(0, (age - 0.9) / 1.35));
    const y = 32 + span * (i + 0.5);
    const big = lines.length === 1;
    if (i > 0) b(m + 17, y - span / 2, m - 34, 1, '#493349');
    const pic = big || span >= 49;
    if (pic) illustration(b, s, r, y - (big ? 13 : 10), t);
    else {
      const px = (v: number) => round(v * 0.65);
      illustration((x, v, w, h, c) => b(m + 27 + px(x), round(y) + px(v), px(x + w) - px(x), px(v + h) - px(v), c), s, 0, 0, t);
    }
    const x = pic ? r : r + 14,
      maxChars = floor((m - (pic ? 24 : 56)) / 6);
    const write = (text: string, base: number, color: string) => {
      const small = text.length > maxChars;
      if (small) {
        ctx.save();
        ctx.translate(x, base);
        ctx.scale(maxChars / text.length, 1);
        label(b, 0, 0, text, color, 1, reveal);
        ctx.restore();
      } else label(b, x, base, text, color, 1, reveal);
    };
    const base = round(y + (big ? 10 : pic ? 6 : -8));
    write(s.title, base, page.gold ? gold : '#fff1c8');
    write(s.detail, base + 10, page.gold ? pale : '#c7abbf');
  });
  if (today) {
    const wisp = round(sin(t * 3) * 3);
    star(b, r + wisp, h - 15, pale, 1);
    b(r + wisp + 2, h - 15, 9, 1, '#9e7061');
  }
  for (const d of [-1, 1])
    if (d < 0 ? index > 0 : index < count - 1) {
      const x = d < 0 ? 14 : w - 18;
      for (let i = -4; i <= 4; i++) b(x - d * abs(i), h - 14 + i, 2, 1, d < 0 ? ink : gold);
    }
  if (ribbon) {
    const x = q.ribbon - q.left;
    b(x - 6, -3, 13, 25, '#782641');
    b(x - 4, -3, 9, 25, '#bf3941');
    for (let j = 0; j < 6; j++) {
      b(x - 6, 22 + j, 6 - j, 1, '#ae3138');
      b(x + j + 1, 22 + j, 6 - j, 1, '#ae3138');
    }
    star(b, x, 12, pale, 3);
  }
  if (abs(turn) < 1) {
    const a = abs(turn) * PI,
      dx = round(cos(a) * (m - 9) * Math.sign(turn));
    b(m, 4, dx, h - 13, dx > 0 ? '#392b47' : '#edd1a1');
    b(m + dx, 5, 2, h - 15, gold);
    for (let i = 1; i < 7; i++) b(m + (dx * i) / 8, 10, 1, h - 25, dx > 0 ? '#453953' : '#d8b680');
  }
  ctx.restore();
}
