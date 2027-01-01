/**
 * O que se desenha por cima do jogo precisa aparecer em qualquer fundo: claro no escuro, como sempre, e cinza-escuro no claro.
 * Cada coisa guarda o seu tom, e só o troca quando o fundo muda de verdade, para não piscar enquanto a câmera anda.
 */
export const PALE = '#f6f4ef', DEEP = '#34303c';
const LIGHT = 0.56, DIM = 0.44;

export class Contrast {
  private readonly tones = new Map<string, { level: number; dark: boolean }>();
  constructor(private readonly behind: (x: number, y: number) => number) {}

  /** Em volta de (x, y) está claro? Então `key` se desenha escura. */
  dark(key: string, x: number, y: number, r: number): boolean {
    let sum = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) sum += this.behind(Math.round(x + (i * r) / 2), Math.round(y + (j * r) / 2));
    const now = sum / 25;
    const t = this.tones.get(key);
    if (!t) { this.tones.set(key, { level: now, dark: now > (LIGHT + DIM) / 2 }); return now > (LIGHT + DIM) / 2; }
    t.level += (now - t.level) * 0.12;
    if (t.dark ? t.level < DIM : t.level > LIGHT) t.dark = !t.dark;
    return t.dark;
  }
}
