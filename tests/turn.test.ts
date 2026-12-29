import { expect, it } from 'vitest';
import { arrowPixel, isUpright, phoneAt, phonePixel } from '../src/turn';

const size = (angle: number) => {
  let [w, h] = [0, 0];
  for (let y = -40; y <= 40; y++) for (let x = -40; x <= 40; x++) if (phonePixel(x, y, angle, 0)) [w, h] = [Math.max(w, Math.abs(x)), Math.max(h, Math.abs(y))];
  return [w, h] as const;
};

it('o celular do aviso começa em pé, termina deitado e recomeça', () => {
  expect(phoneAt(0.5).turned).toBeCloseTo(0);
  expect([phoneAt(0.5).lit, phoneAt(0.5).shown]).toEqual([0, 1]);
  expect(phoneAt(2)).toEqual({ turned: 1, lit: 1, shown: 1 });
  expect(phoneAt(3.15).turned).toBeCloseTo(0);
  const [w, h] = size(0);
  expect(h).toBeGreaterThan(w * 1.8);
  expect(size(-Math.PI / 2)).toEqual([h, w]);
});

it('as duas setas são iguais, viradas uma para a outra, e nunca encostam no celular', () => {
  for (const turned of [0, 0.5, 1]) for (let y = -50; y <= 50; y++) for (let x = -50; x <= 50; x++) {
    const arrow = arrowPixel(x, y, turned * 0.45);
    expect(arrow).toBe(arrowPixel(-x, -y, turned * 0.45));
    if (arrow) expect(phonePixel(x, y, (-turned * Math.PI) / 2, 0)).toBeNull();
  }
});

it('em pé é percebido mesmo quando o iPhone informa uma largura errada', () => {
  expect(isUpright(390, 844, undefined, true)).toBe(true);
  expect(isUpright(846, 844, 'portrait-primary', true)).toBe(true);
  expect(isUpright(844, 390, 'landscape-primary', true)).toBe(false);
  // Janela larga num monitor em pé: não há o que girar.
  expect(isUpright(1000, 800, 'portrait-primary', false)).toBe(false);
});
