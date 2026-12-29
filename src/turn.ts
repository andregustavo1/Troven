/** Tela de quem segura o celular em pé: só um celular que gira até deitar, com duas setas no sentido do giro. O jogo é sempre deitado. */

const PHONE = { long: 62, short: 31, corner: 6 };
const COLORS = { back: '#0b1130', shell: '#f6f4ef', side: '#8d8aa3', off: '#1c2450', on: '#ffd25a' };
/** Segundos em pé, girando, deitado e se apagando até recomeçar. */
const PACE = { stand: 0.7, turn: 0.8, rest: 1.3, fade: 0.35 };
const LOOP = PACE.stand + PACE.turn + PACE.rest + PACE.fade;
/** Pixels do desenho no menor lado da tela, como no jogo. */
const TARGET = 120;

const between = (t: number, from: number, time: number) => Math.max(0, Math.min(1, (t - from) / time));

/** O celular no instante `t`: quanto já girou (0 em pé, 1 deitado) e quanto está aceso e à vista. */
export function phoneAt(t: number) {
  const now = t % LOOP;
  const k = between(now, PACE.stand, PACE.turn);
  // Sai devagar, passa um pouco do ponto e assenta.
  const turned = k < 1 ? 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2 : 1;
  const landed = PACE.stand + PACE.turn;
  return { turned, lit: between(now, landed - 0.1, 0.2), shown: Math.min(between(now, 0, 0.25), 1 - between(now, LOOP - PACE.fade, PACE.fade)) };
}

/** Cor do ponto (x, y) a partir do meio do aparelho, já girado `angle`; nulo fora dele. */
export function phonePixel(x: number, y: number, angle: number, lit: number): string | null {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  // `u` corre no comprimento, com a câmera na ponta positiva.
  const u = x * sin - y * cos;
  const v = x * cos + y * sin;
  const inset = (long: number, short: number, corner: number) => {
    const [a, b] = [Math.abs(u) - long + corner, Math.abs(v) - short + corner];
    return Math.hypot(Math.max(0, a), Math.max(0, b)) + Math.min(0, Math.max(a, b)) - corner;
  };
  const edge = inset(PHONE.long / 2, PHONE.short / 2, PHONE.corner);
  if (edge > 0) return null;
  if (edge > -1.1) return COLORS.side;
  if (edge > -3.1) return COLORS.shell;
  if (Math.abs(u - PHONE.long / 2 + 5.5) < 1.1 && Math.abs(v) < 4.6) return COLORS.shell;
  // A tela se acende do meio para fora quando ele assenta deitado.
  return Math.hypot(u, v) < lit * PHONE.long * 0.62 ? COLORS.on : COLORS.off;
}

/** As duas setas em volta do aparelho: arcos opostos, no sentido em que ele gira. */
const ARROW = { radius: 42, from: -0.3, to: -1.12, thick: 1.5, head: 8, wide: 5.5 };

/** O ponto (x, y) é de uma das setas? `slip` é quanto elas já andaram, em radianos. */
export function arrowPixel(x: number, y: number, slip: number): boolean {
  const one = (px: number, py: number) => {
    const angle = Math.atan2(py, px) + slip;
    if (Math.abs(Math.hypot(px, py) - ARROW.radius) <= ARROW.thick && angle <= ARROW.from && angle >= ARROW.to) return true;
    const end = ARROW.to - slip;
    const [dx, dy] = [px - Math.cos(end) * ARROW.radius, py - Math.sin(end) * ARROW.radius];
    const along = dx * Math.sin(end) - dy * Math.cos(end);
    const aside = dx * Math.cos(end) + dy * Math.sin(end);
    return along >= -0.5 && along <= ARROW.head && Math.abs(aside) <= ARROW.wide * (1 - along / ARROW.head);
  };
  // A segunda é a primeira virada meia volta, pixel a pixel.
  return one(x, y) || one(-x, -y);
}

/** O celular está em pé? No toque, o aparelho sabe melhor que as medidas da página, que o iPhone às vezes informa erradas. */
export function isUpright(width: number, height: number, orientation: string | undefined, touch: boolean): boolean {
  return height > width || (touch && orientation?.startsWith('portrait') === true);
}

/** Fica por cima do jogo enquanto a tela está mais alta do que larga. */
export class TurnScreen {
  private box = document.createElement('div');
  private canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d', { alpha: false })!;
  private time = 0;

  constructor() {
    this.box.id = 'turn';
    this.box.hidden = true;
    this.box.style.background = COLORS.back;
    this.box.append(this.canvas);
    document.body.append(this.box);
  }

  /** Mostra ou esconde; ao aparecer, a animação começa do início. */
  show(on: boolean) {
    if (on === !this.box.hidden) return;
    this.box.hidden = !on;
    this.time = 0;
  }

  draw(dt: number) {
    const { canvas, ctx } = this;
    this.time += dt;
    const dpr = devicePixelRatio || 1;
    const [w, h] = [this.box.clientWidth * dpr, this.box.clientHeight * dpr];
    const zoom = Math.max(1, Math.round(Math.min(w, h) / TARGET));
    const [width, height] = [Math.floor(w / zoom), Math.floor(h / zoom)];
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    canvas.style.width = `${(width * zoom) / dpr}px`;
    canvas.style.height = `${(height * zoom) / dpr}px`;
    ctx.fillStyle = COLORS.back;
    ctx.fillRect(0, 0, width, height);
    const { turned, lit, shown } = phoneAt(this.time);
    // Surge e some em degraus, sem meio-tom.
    ctx.globalAlpha = Math.round(shown * 4) / 4;
    const [cx, cy] = [Math.floor(width / 2), Math.floor(height / 2)];
    const reach = Math.ceil(PHONE.long / 2) + 1;
    for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
      const color = phonePixel(x, y, (-turned * Math.PI) / 2, lit);
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
    // Acompanham o giro e se apagam quando ele termina.
    ctx.globalAlpha *= 1 - Math.round(lit * 4) / 4;
    ctx.fillStyle = COLORS.on;
    const around = ARROW.radius + 8;
    for (let y = -around; y <= around; y++) for (let x = -around; x <= around; x++) if (arrowPixel(x, y, turned * 0.45)) ctx.fillRect(cx + x, cy + y, 1, 1);
    ctx.globalAlpha = 1;
  }
}
