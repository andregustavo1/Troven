import { COMBAT, handOf, type Combat } from './combat';
import type { Penguin, Plot } from './penguin';
import type { Player } from './player';
import { FLAME, drawFlame } from './flame';
import { SKINS, type SkinName } from './skins';

const DARK = '#15121d';
const COLORS = {
  /** Lado iluminado e lado na sombra de cada parte. */
  shaft: ['#453f58', DARK],
  binding: ['#d8343c', '#9c2036'],
  steel: ['#747a96', '#3b3d58'],
} as const;
type Binding = readonly [string, string];
/** A do irmão do jogador, da cor do cachecol dele. */
export const TWIN_BINDING: Binding = ['#3f9be8', '#2361a8'];
export const CLONE_BINDING: Binding = ['#4a83dc', '#1d3f94'];
/** Cor do ar atrás dos rastros, que somem nela; cada cenário tem a sua. */
export const AIR = { color: '#adb1bc' };
const WHITE = '#ffffff';
/** Brilho da lealdade. */
const LOYAL = '#35d9c0';
const LOYAL_LIGHT = '#a6fff0';
/** Brilho de quem pode se teleportar até ela. */
const NINJA = '#ff5a6a';
const NINJA_LIGHT = '#ffc2c8';
const TRAIL = 9;
/** Força do fogo com a lança quieta. */
export const AURA = 0.45;
/** Pontos da mira: distância entre eles e velocidade com que correm pela trajetória. */
const DOT_GAP = 9;
const HALF = COMBAT.spearLength / 2;
/** Parry: a lança dá uma volta completa; no perfeito, emenda num corte de cima para baixo. */
const TWIRL_FROM = -1.9;
const SLASH_FROM = -2.5;
const SLASH_TO = 0.75;
const SLASH_TIME = 0.1;

/** Ângulo relativo ao lado para onde o pinguim olha: 0 é a frente, negativo é para cima. */
const facingAngle = (angle: number, facing: 1 | -1) => (facing > 0 ? angle : Math.PI - angle);
const easeOut = (t: number) => 1 - (1 - Math.min(1, t)) ** 2;

/** Desenha a lança na mão, no ar e no chão. */
export class SpearView {
  /** Inclinação de descanso, suavizada; o giro dos mortais é somado por cima. */
  private rest = -2;
  private time = 0;
  private flow = 0;
  /** Últimas posições da lança leal no ar, da mais nova para a mais antiga. */
  private trail: { x: number; y: number; angle: number }[] = [];
  private tick = 0;
  /** Força do fogo na lâmina: queima sempre, cresce ao carregar, até 1, e mais ainda no ar. */
  private fire = AURA;
  skin: SkinName = 'common';

  /** `binding` são as cores da amarração, que dizem de quem é a lança. */
  constructor(private binding: Binding = COLORS.binding, private dots = true) {}

  update(dt: number, player: Player, combat: Combat) {
    this.time += dt;
    const { spear } = combat;
    if (combat.armed || !spear.loyal) this.trail = [];
    else if (++this.tick % 2 === 0) {
      this.trail.unshift({ x: spear.x, y: spear.y, angle: spear.angle });
      this.trail.length = Math.min(this.trail.length, TRAIL);
    }
    const heat = combat.aiming ? 0.35 + combat.power * 0.65 : !combat.armed && spear.state === 'flying' ? 1.5 : AURA;
    this.fire += Math.max(-5 * dt, Math.min(9 * dt, heat - this.fire));
    this.flow = combat.aiming ? this.flow + (14 + combat.power * 40) * dt : 0;
    const f = player.facing;
    let target = -Math.PI / 2 - 0.42 * f;
    if (!player.grounded) target = -Math.PI / 2 + 0.9 * f;
    else if (Math.abs(player.vx) > 20) target = -Math.PI / 2 + 1.35 * f;
    if (player.ducking) target = -Math.PI / 2 + (player.sliding ? -0.85 : 1.35) * f;
    const delta = Math.atan2(Math.sin(target - this.rest), Math.cos(target - this.rest));
    this.rest += delta * (1 - Math.exp(-(player.sliding ? 45 : 18) * dt));
    // Terminado o parry, a lança volta ao descanso a partir de onde parou.
    if (combat.guarding) this.rest = facingAngle(guardAngle(combat), f);
  }

  draw(plot: Plot, groundY: number, player: Player, penguin: Penguin, combat: Combat) {
    const { spear } = combat;
    // O que passa do chão some dentro dele: cabo na mão ou ponta enterrada.
    const above: Plot = (x, y, color) => {
      if (y < groundY) plot(x, y, color);
    };
    if (combat.armed) {
      this.drawHeld(above, groundY, player, penguin, combat);
      return;
    }
    if (spear.state === 'flying' && !spear.loyal) this.drawStreak(plot, groundY, combat);
    if (spear.state === 'flying' || spear.state === 'returning') {
      // Fantasmas azul-esverdeados que se apagam para trás.
      for (let i = this.trail.length - 1; i > 0; i -= 2) {
        const ghost = this.trail[i]!;
        const color = mix(AIR.color, LOYAL, 0.75 * (1 - i / TRAIL));
        drawSpear((x, y) => above(x, y, color), ghost.x, groundY + ghost.y, ghost.angle, undefined, this.binding, this.skin);
      }
    }
    // No ar, o vento sopra o fogo para trás.
    const back = spear.state === 'flying' ? 0.75 : 0;
    this.burn(above, spear.x, groundY + spear.y, spear.angle, -Math.cos(spear.angle) * back, -Math.sin(spear.angle) * back - 1 + back * 0.35);
    drawSpear(above, spear.x, groundY + spear.y, spear.angle, spear.loyal || (combat.charged && !spear.reflected) ? this.glow(combat) : combat.reach === 'spear' ? mix(AIR.color, WHITE, 0.6 + Math.sin(this.time * 4) * 0.2) : undefined, this.binding, this.skin);
  }

  private burn(plot: Plot, x: number, y: number, angle: number, rx = 0, ry = -1) {
    if (this.fire <= 0 || !SKINS[this.skin]?.fire) return;
    const long = Math.hypot(rx, ry) || 1;
    drawFlame(plot, x, y, angle, this.time, this.fire, rx / long, ry / long);
  }

  /** Contorno que pulsa entre os dois tons. */
  private glow({ charged }: Combat) {
    return mix(charged ? NINJA : LOYAL, charged ? NINJA_LIGHT : LOYAL_LIGHT, 0.5 + Math.sin(this.time * 7) * 0.5);
  }

  private drawHeld(plot: Plot, groundY: number, player: Player, penguin: Penguin, combat: Combat) {
    const hand = handOf(player);
    const outline = combat.loyalty > 0 || combat.charged ? this.glow(combat) : undefined;
    if (combat.aiming) {
      const { aim, power } = combat;
      const shake = power === 1 && Math.sin(this.time * 70) > 0 ? 1 : 0;
      const back = 7 - power * 6;
      if (this.dots) this.drawDots(plot, groundY, player, combat);
      const x = hand.x + Math.cos(aim) * back;
      const y = groundY + hand.y - 2 + shake + Math.sin(aim) * back;
      this.burn(plot, x, y, aim);
      drawSpear(plot, x, y, aim, outline, this.binding, this.skin);
    } else if (combat.stabbing) {
      const a = combat.stabAngle;
      const d = 4 + combat.stabReach;
      drawWind(plot, hand.x, groundY + hand.y, a, combat.stabAge / COMBAT.stabTime);
      this.burn(plot, hand.x + Math.cos(a) * d, groundY + hand.y + Math.sin(a) * d, a);
      drawSpear(plot, hand.x + Math.cos(a) * d, groundY + hand.y + Math.sin(a) * d, a, outline, this.binding, this.skin);
    } else if (combat.guarding) {
      this.drawGuard(plot, groundY, player, penguin, combat);
    } else {
      const { x, y, angle } = penguin.grip(player, -2);
      this.burn(plot, x, groundY + y, this.rest + angle);
      drawSpear(plot, x, groundY + y, this.rest + angle, outline, this.binding, this.skin);
    }
  }

  private drawGuard(plot: Plot, groundY: number, player: Player, penguin: Penguin, combat: Combat) {
    const f = player.facing;
    const now = guardAngle(combat);
    const perfect = combat.recovering && combat.defense === 'perfect';
    const jolt = combat.recovering && !perfect ? Math.round(3 * (1 - combat.defenseAge / 0.16)) : 0;
    const { x, y } = penguin.grip(player, (perfect ? 4 : 9) - jolt);
    // A lâmina do corte sai do punho e alcança mais longe.
    const push = perfect ? 8 : 0;
    const at = facingAngle(now, f);
    if (perfect) this.drawSlash(plot, x, groundY + y, now, combat.defenseAge, f);
    else if (!combat.recovering) {
      const strength = combat.parryAge < COMBAT.perfectWindow ? 1 : 0.5;
      const swept = now - TWIRL_FROM;
      // O rastro do giro fica só na frente, para não cobrir o rosto.
      const front: Plot = (px, py, color) => {
        if ((px - Math.round(x)) * f > 1) plot(px, py, color);
      };
      drawArc(front, x, groundY + y, now, Math.min(swept, 2.4), HALF, 4, strength, f);
      drawArc(front, x, groundY + y, now + Math.PI, Math.min(swept, 1.8), HALF - 1, 2, strength * 0.7, f);
    }
    this.burn(plot, x + Math.cos(at) * push, groundY + y + Math.sin(at) * push, at);
    drawSpear(plot, x + Math.cos(at) * push, groundY + y + Math.sin(at) * push, at, undefined, this.binding, this.skin);
  }

  /** Meia-lua do contragolpe: cresce com o corte e se desfaz a partir do começo. */
  private drawSlash(plot: Plot, x: number, y: number, now: number, age: number, facing: 1 | -1) {
    const gone = Math.max(0, (age - SLASH_TIME) / 0.16);
    if (gone >= 1) return;
    const swept = (now - SLASH_FROM) * (1 - gone);
    drawArc(plot, x, y, now, swept, HALF + 11, 8 * (1 - gone * 0.6), 1, facing);
  }

  /** Os pontos correm para a frente e a linha cresce com a força; as pontas somem aos poucos. */
  private drawDots(plot: Plot, groundY: number, player: Player, combat: Combat) {
    const length = 30 + combat.power * 115;
    for (const p of combat.preview(player, this.flow % DOT_GAP, DOT_GAP, length)) {
      const fade = Math.min(1, p.along / 14, (length - p.along) / 30);
      if (fade > 0.05) plot(Math.round(p.x), groundY + Math.round(p.y), mix(AIR.color, WHITE, fade));
    }
  }

  private drawStreak(plot: Plot, groundY: number, combat: Combat) {
    const s = combat.spear;
    const length = 15 + s.power * 20;
    for (let i = 0; i < length; i++) {
      if (i > length / 2 && i % 2) continue;
      const d = HALF + 1 + i;
      const x = Math.round(s.x - Math.cos(s.angle) * d);
      const y = Math.round(groundY + s.y - Math.sin(s.angle) * d);
      if (y < groundY) plot(x, y, SKINS[this.skin]?.fire ? FLAME[i < length / 3 ? 3 : i < length * 0.65 ? 2 : 1]! : i < length / 2 ? '#dfe2ea' : '#c6cad3');
    }
  }
}

/** Ângulo da lança durante o parry, relativo à frente do pinguim. */
function guardAngle(combat: Combat): number {
  if (combat.recovering && combat.defense === 'perfect') {
    return SLASH_FROM + (SLASH_TO - SLASH_FROM) * easeOut(combat.defenseAge / SLASH_TIME);
  }
  // Bloqueio: em pé diante do corpo, vibrando com a pancada.
  if (combat.recovering) return -Math.PI / 2 + Math.sin(combat.defenseAge * 110) * 0.22 * (1 - combat.defenseAge / 0.16);
  return TWIRL_FROM + Math.PI * 2 * easeOut(combat.parryAge / COMBAT.parryWindow);
}

/** Rastro curvo que termina em `end`, afinando e sumindo para trás ao longo de `sweep` radianos. */
function drawArc(plot: Plot, cx: number, cy: number, end: number, sweep: number, radius: number, thick: number, strength: number, facing: 1 | -1) {
  if (sweep <= 0) return;
  const r = Math.ceil(radius);
  const full = Math.PI * 2;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d > radius || d < radius - thick) continue;
      const behind = (((end - Math.atan2(y, x * facing)) % full) + full) % full;
      const fresh = 1 - behind / sweep;
      if (fresh <= 0 || radius - d > thick * Math.min(1, fresh * 1.6)) continue;
      plot(Math.round(cx) + x, Math.round(cy) + y, mix(AIR.color, WHITE, strength * (fresh > 0.6 ? 1 : fresh > 0.3 ? 0.7 : 0.4)));
    }
  }
}

/**
 * Vento cortado pelo espeto. Cada risco é [afastamento da haste na ponta, abertura para trás,
 * início, fim, grossura, atraso]; as distâncias são ao longo da lança, a partir da mão.
 */
const TIP = HALF + 4 + COMBAT.stabReach;
const WIND = [
  // Os dois que abrem a partir da ponta, como a esteira de um barco.
  [1, 0.2, 5, TIP + 3, 2, 0],
  [-1, 0.2, 5, TIP + 3, 2, 0],
  // Rajadas soltas, mais afastadas.
  [6, 0.1, 10, TIP - 5, 1, 0.1],
  [-7, 0.1, 4, TIP - 10, 1, 0.16],
] as const;

/** `t` vai de 0 a 1 no espeto: os riscos disparam até a ponta e se desfazem de trás para a frente. */
function drawWind(plot: Plot, x: number, y: number, angle: number, t: number) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  for (const [side, open, from, to, thick, delay] of WIND) {
    const own = (t - delay) / (1 - delay);
    if (own <= 0 || own >= 1) continue;
    const head = from + (to - from) * easeOut(own / 0.3);
    const tail = from + (to - from) * Math.max(0, (own - 0.2) / 0.8) ** 1.4;
    for (let u = tail; u < head; u += 0.5) {
      // Finos e apagados atrás, cheios perto da ponta.
      const near = (u - tail) / Math.max(1, to - from);
      const color = mix(AIR.color, WHITE, Math.min(1, 0.25 + near * 1.3) * (1 - own * 0.35));
      for (let k = 0; k < (near > 0.4 ? thick : 1); k++) {
        const v = side + Math.sign(side) * ((to - u) * open + k);
        plot(Math.round(x + dx * u - dy * v), Math.round(y + dy * u + dx * v), color);
      }
    }
  }
}

/** Meia largura da lança a `t` pixels da ponta: lâmina em folha, amarração e haste. */
function profile(t: number): number {
  if (t < 0 || t > COMBAT.spearLength) return 0;
  if (t < 3) return 1;
  if (t < 7) return 2;
  if (t < 10) return 1;
  return 1;
}

/** `outline` é a cor de um contorno de um pixel; sem ela, não há contorno. */
export function drawSpear(plot: Plot, cx: number, cy: number, angle: number, outline?: string, binding: Binding = COLORS.binding, skin: SkinName = 'common') {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  // O eixo passa sempre entre dois pixels: reta, a lança mantém os dois lados e a lâmina.
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const reach = HALF + 3;
  const filled = new Set<number>();
  const key = (x: number, y: number) => (y + 64) * 128 + x + 64;
  const art = SKINS[skin];
  const paint = (x: number, y: number, color: string) => {
    filled.add(key(x, y));
    plot(ox + x, oy + y, color);
  };
  // A luz vem de cima, mesmo com a lança virada para a esquerda.
  const upright = dx > -1e-6 ? 1 : -1;
  for (let y = -reach; y <= reach; y++) {
    for (let x = -reach; x <= reach; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const along = px * dx + py * dy;
      const side = (py * dx - px * dy) * upright;
      if (art) {
        const color = art.colors[art.rows[Math.floor(side + art.rows.length / 2)]?.[Math.floor(along + HALF)] ?? '.'];
        if (color) paint(x, y, color);
        continue;
      }
      const t = HALF - along;
      if (Math.abs(side) >= profile(t)) continue;
      paint(x, y, (t < 8 ? COLORS.steel : t < 10 ? binding : COLORS.shaft)[side < 0 ? 0 : 1]);
    }
  }
  if (art?.flower) {
    const { at, rows, colors } = art.flower;
    const fx = Math.round(dx * (at - HALF) - rows.length / 2);
    const fy = Math.round(dy * (at - HALF) - rows.length / 2);
    rows.forEach((row, y) => [...row].forEach((c, x) => colors[c] && paint(fx + x, fy + y, colors[c])));
  }
  if (!outline) return;
  for (let y = -reach - 1; y <= reach + 1; y++) {
    for (let x = -reach - 1; x <= reach + 1; x++) {
      if (filled.has(key(x, y))) continue;
      const touches = filled.has(key(x + 1, y)) || filled.has(key(x - 1, y))
        || filled.has(key(x, y + 1)) || filled.has(key(x, y - 1));
      if (touches) plot(ox + x, oy + y, outline);
    }
  }
}

/** Mistura duas cores #rrggbb. */
export function mix(a: string, b: string, amount: number): string {
  const channel = (at: number) => {
    const from = parseInt(a.slice(at, at + 2), 16);
    const to = parseInt(b.slice(at, at + 2), 16);
    return Math.round(from + (to - from) * amount).toString(16).padStart(2, '0');
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}
