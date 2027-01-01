import { expect, it } from 'vitest';
import { HERO, Slug } from '../src/slug';

/** O rosto e o que vai na cabeça, em todo tamanho, olhar e inclinação. */
function* heads() {
  for (let k = 0; k < 960; k++) {
    const size = 0.8 + (k % 12) * 0.04;
    yield { size, angle: (Math.floor(k / 12) % 8) * 0.13 - 0.45, turn: (k % 5) / 2 - 1, eyes: { x: ((k % 7) - 3) * 0.3, y: ((k % 4) - 1.5) * 0.5 }, head: { x: (0.37 * k) % 1, y: (0.61 * k) % 1 } };
  }
}
const slug = (h: { size: number; turn: number; eyes: object }, look: object) => {
  const s = new Slug({ ...HERO, size: h.size, ...look }) as never as Record<string, any>;
  Object.assign(s.gaze, { turn: h.turn, eyes: h.eyes });
  Object.assign(s, { size: h.size, blinkAt: 1e9, time: 0 });
  return s;
};
it('o olho é sempre de dois pontos colados, um em cima do outro', () => {
  for (const h of heads()) {
    const seen = new Map<string, string>();
    slug(h, {}).drawFace((x: number, y: number, c: string) => seen.set(`${x},${y}`, c), h.head, h.angle, { dead: false });
    const white = [...seen].filter((q) => q[1] === HERO.eye).map((q) => q[0].split(',').map(Number) as [number, number]);
    expect(white.length).toBeGreaterThanOrEqual(2);
    for (const [x, y] of white) expect([seen.get(`${x},${y - 1}`), seen.get(`${x},${y + 1}`)], JSON.stringify(h)).toContain(HERO.eye);
  }
});
it('chapéu, capuz, elmo e barba não abrem buracos', () => {
  const holes: string[] = [];
  for (const extra of ['cap', 'hood', 'helm', 'beard']) for (const h of heads()) {
    const on = new Set<string>();
    slug(h, { extra, tint: '#c03a8a' }).drawExtra((x: number, y: number) => on.add(`${x},${y}`), h.head, h.angle);
    for (let y = -16; y < 16; y++) for (let x = -16; x < 16; x++) if (!on.has(`${x},${y}`) && on.has(`${x - 1},${y}`) && on.has(`${x + 1},${y}`) && on.has(`${x},${y - 1}`) && on.has(`${x},${y + 1}`)) holes.push(extra);
  }
  expect(holes).toEqual([]);
});
