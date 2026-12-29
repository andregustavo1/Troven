import { COMBAT, handOf, type Combat } from './combat';
import type { Carry, Held, Penguin, Plot, Point } from './penguin';
import type { Player } from './player';
import { SKINS, type SkinArt, type SkinName } from './skins';

type Binding = readonly [string, string];
const RED_BINDING: Binding = ['#d8343c', '#9c2036'];
/** A do irmão do jogador, da cor do cachecol dele. */
export const TWIN_BINDING: Binding = ['#3f9be8', '#2361a8'];
export const CLONE_BINDING: Binding = ['#4a83dc', '#1d3f94'];
/** Cor do ar atrás dos rastros, que somem nela; cada cenário tem a sua. */
export const AIR = { color: '#adb1bc' };
const WHITE = '#ffffff';
/** Pontos da mira: distância entre eles e velocidade com que correm pela trajetória. */
const DOT_GAP = 9;
export const HALF = COMBAT.spearLength / 2;
/**
 * Parry: a lança gira como uma hélice em volta do punho, em radianos por segundo. Ela nunca para de repente: aparado o
 * golpe, segue girando (embalada no perfeito, perdendo força no bloqueio) e no fim freia até a ponta voltar para a frente.
 * O rastro cobre `smear` segundos de giro, mais que um quadro, para uma posição se ligar à outra.
 */
const TWIRL = { guard: [34, 44], perfect: [50, 30], block: [34, 18], smear: 0.062, brake: 0.36 } as const;
const RING_TIME = 0.16;
/** Radianos já rodados quando o vento sopra: meia volta. */
const WHOOSH = 3;

/** Ângulo relativo ao lado para onde o pinguim olha: 0 é a frente, negativo é para cima. */
const facingAngle = (angle: number, facing: 1 | -1) => (facing > 0 ? angle : Math.PI - angle);
/** A mesma volta, entre -π e π. */
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
/** Mola do ângulo da lança carregada: passa um pouco do ponto e assenta, como algo com peso. */
const SPRING = { pull: 460, drag: 27 };
/** Segundos em que a mão sai do descanso e entra no golpe. */
const DRAW_IN = 0.03;
const easeOut = (t: number) => 1 - (1 - Math.min(1, t)) ** 2;

/** Desenha a lança na mão, no ar e no chão. */
export class SpearView {
  /** Como a lança está sendo carregada; o giro dos mortais é somado por cima. */
  private carry: Carry = { x: -4, y: -9, angle: -0.08, ahead: 1 };
  private swing = 0;
  private facing: 1 | -1 = 1;
  /** Giro do parry: ângulo atual e quanto já rodou. */
  private twirl = { angle: 0, turned: 0, speed: 0 };
  /** Fim do giro: o que falta rodar, freando por igual. */
  private coast: { left: number; time: number; turn: number } | null = null;
  /** Neste passo o giro embalou: hora do sopro de vento. */
  whirled = false;
  /** Último golpe: terminado, a lança volta ao descanso a partir de onde ele parou. */
  private struck: Carry | null = null;
  /** Onde ela estava fora da mão, para voltar dali. */
  private away: { x: number; y: number; angle: number } | null = null;
  private time = 0;
  private flow = 0;
  skin: SkinName = 'common';

  /** `binding` são as cores da amarração, que dizem de quem é a lança. */
  constructor(private binding: Binding = RED_BINDING, private dots = true) {}

  update(dt: number, player: Player, combat: Combat, penguin: Penguin) {
    this.time += dt;
    this.flow = combat.aiming ? this.flow + (14 + combat.power * 40) * dt : 0;
    this.settle(dt, player, combat, penguin);
  }

  /** Tira das costas: parte de trás do ombro, com a ponta para cima. */
  unsheathe() {
    this.carry = { x: -5, y: -19, angle: -2.2, ahead: 0 };
    this.swing = 0;
    this.struck = this.away = this.coast = null;
  }

  /** Leva a lança carregada para o descanso desta pose, a partir de onde ela estiver. */
  private settle(dt: number, player: Player, combat: Combat, penguin: Penguin) {
    const f = player.facing;
    if (f !== this.facing) {
      // Ao se virar, ela passa por cima, de um lado para o outro.
      this.facing = f;
      const { x, angle } = this.carry;
      this.carry = { ...this.carry, x: -x, angle: -Math.PI - wrap(angle) };
      this.swing = this.coast ? -14 : -this.swing;
      this.coast = null;
    }
    if (!combat.armed) {
      const { x, y, angle } = combat.spear;
      this.away = { x, y, angle };
      this.struck = this.coast = null;
      return;
    }
    const target = penguin.carry(player);
    if (this.away) {
      // Do chão ou do ar para a mão; de longe demais, já aparece nela.
      const x = (this.away.x - player.x) * f;
      const y = this.away.y - player.y;
      this.carry = Math.hypot(x, y + 9) < 36 ? { x, y, angle: wrap(facingAngle(this.away.angle, f)), ahead: 0 } : target;
      this.swing = 0;
      this.away = null;
    }
    this.whirled = false;
    if (combat.guarding) {
      const { twirl } = this;
      if (!twirl.turned) twirl.angle = this.carry.angle;
      twirl.speed = twirlSpeed(combat);
      const before = twirl.turned;
      twirl.turned += twirl.speed * dt;
      twirl.angle += twirl.speed * dt;
      this.whirled = before < WHOOSH && twirl.turned >= WHOOSH;
    }
    const strike = this.strike(player, combat);
    if (strike) {
      this.struck = strike;
      this.coast = null;
      return;
    }
    if (this.struck) {
      this.carry = { ...this.struck, angle: wrap(this.struck.angle - penguin.place(player, 0, 0).spin * f) };
      this.swing = 0;
      if (this.twirl.turned) {
        // Completa a volta no mesmo sentido, com espaço para frear.
        const full = Math.PI * 2;
        let turn = (((target.angle - this.carry.angle) % full) + full) % full;
        if (turn < 2.4) turn += full;
        const time = Math.min(TWIRL.brake, (2 * turn) / this.twirl.speed);
        this.coast = { left: time, time, turn };
        this.twirl.turned = 0;
      }
      this.struck = null;
    }
    const { carry } = this;
    const { coast } = this;
    if (coast) {
      coast.left -= dt;
      if (coast.left <= 0) this.coast = null;
    }
    // Enquanto ela ainda gira, a mão fica à frente e só volta no fim.
    const loose = this.coast ? (1 - this.coast.left / this.coast.time) ** 2 : 1;
    const near = 1 - Math.exp(-(player.sliding || player.dashing ? 45 : 22 * loose) * dt);
    carry.x += (target.x - carry.x) * near;
    carry.y += (target.y - carry.y) * near;
    carry.ahead += (target.ahead - carry.ahead) * near;
    if (coast) {
      const { left, time, turn } = coast;
      const k = Math.max(0, left / time);
      this.twirl.speed = (2 * turn * k) / time;
      carry.angle = target.angle - turn * k * k;
      return;
    }
    this.swing += ((target.angle - carry.angle) * SPRING.pull - this.swing * SPRING.drag) * dt;
    carry.angle += this.swing * dt;
  }

  /** Mão e lança durante um golpe, em relação ao lado para onde o pinguim olha; nulo quando ela só é carregada. */
  private strike(player: Player, combat: Combat): Carry | null {
    const high = handOf(player).y - player.y;
    const blend = (to: Carry, t: number): Carry => {
      const k = easeOut(t);
      const { carry } = this;
      return {
        x: carry.x + (to.x - carry.x) * k, y: carry.y + (to.y - carry.y) * k,
        angle: carry.angle + wrap(to.angle - carry.angle) * k, ahead: carry.ahead + (to.ahead - carry.ahead) * k,
      };
    };
    if (combat.aiming) {
      // Dardo: o braço recua com a força, e a lança com ele.
      const { power } = combat;
      const angle = facingAngle(combat.aim, player.facing);
      const back = 5 + power * 4;
      const shake = power === 1 && Math.sin(this.time * 70) > 0 ? 1 : 0;
      return blend({ x: -Math.cos(angle) * back, y: high - 3 + shake - Math.sin(angle) * back, angle, ahead: 6 }, power * 4);
    }
    if (combat.stabbing) {
      const angle = facingAngle(combat.stabAngle, player.facing);
      const middle = 4 + combat.stabReach;
      // A mão acompanha até onde o braço alcança; o cabo corre dentro dela.
      const hand = 2 + combat.stabReach * 0.55;
      return blend({ x: Math.cos(angle) * hand, y: high + Math.sin(angle) * hand, angle, ahead: middle - hand }, combat.stabAge / DRAW_IN);
    }
    if (!combat.guarding) return null;
    // No perfeito a mão avança; no bloqueio, cede com a pancada e volta.
    const jolt = !combat.recovering ? 0 : combat.defense === 'perfect' ? 1 : -Math.round(4 * (1 - combat.defenseAge / 0.16));
    const pose = { x: 10 + jolt, y: high - 2, angle: this.twirl.angle, ahead: 0 };
    return combat.recovering ? pose : { ...blend(pose, combat.parryAge / DRAW_IN), angle: pose.angle };
  }

  /** A lança na mão, para o pinguim desenhar no meio do próprio corpo; nulo quando ela está fora dela. */
  held(plot: Plot, groundY: number, player: Player, penguin: Penguin, combat: Combat): Held | null {
    if (!combat.armed) return null;
    const f = player.facing;
    const strike = this.strike(player, combat);
    const pose = strike ?? this.carry;
    const at = strike ? { x: f * pose.x, y: pose.y, spin: 0 } : penguin.place(player, pose.x, pose.y);
    return {
      hand: at,
      // Mirando, aparando ou apontada para cima, ela passa atrás da cabeça.
      behind: combat.aiming || combat.guarding || this.coast !== null || Math.sin(pose.angle) < (strike ? -0.3 : -0.6),
      draw: () => this.draw(plot, groundY, player, at, facingAngle(pose.angle, f) + at.spin, pose.ahead, combat),
    };
  }

  /** Fora da mão: no ar, voltando ou no chão. */
  drawAway(plot: Plot, groundY: number, combat: Combat) {
    if (combat.armed) return;
    const { spear } = combat;
    // O que passa do chão some dentro dele: a ponta enterrada.
    const above: Plot = (x, y, color) => {
      if (y < groundY) plot(x, y, color);
    };
    if (spear.state === 'flying') this.drawStreak(plot, groundY, combat);
    // O contorno só avisa que já dá para pegar.
    drawSpear(above, spear.x, groundY + spear.y, spear.angle, combat.reach === 'spear' ? mix(AIR.color, WHITE, 0.6 + Math.sin(this.time * 4) * 0.2) : undefined, this.binding, this.skin);
  }

  /** `hand` é relativo ao ponto entre os pés, e o meio da lança fica `ahead` pixels adiante dela. */
  private draw(plot: Plot, groundY: number, player: Player, hand: Point, angle: number, ahead: number, combat: Combat) {
    const above: Plot = (x, y, color) => {
      if (y < groundY) plot(x, y, color);
    };
    const x = player.x + hand.x;
    const y = groundY + player.y + hand.y;
    if (combat.aiming) {
      if (this.dots) this.drawDots(above, groundY, player, combat);
    } else if (combat.stabbing) {
      const from = handOf(player);
      drawWind(above, from.x, groundY + from.y, angle, combat.stabAge / COMBAT.stabTime);
    } else if (combat.guarding || this.coast) this.drawGuard(above, x, y, player.facing, angle, combat);
    const [cx, cy] = [x + Math.cos(angle) * ahead, y + Math.sin(angle) * ahead];
    drawSpear(above, cx, cy, angle, undefined, this.binding, this.skin);
  }

  /** O disco do giro: borrão das duas metades da lança e linhas de vento em volta do punho. No perfeito, um anel se abre. */
  private drawGuard(plot: Plot, x: number, y: number, f: 1 | -1, angle: number, combat: Combat) {
    // Passa por trás do tronco, para não apagar o corpo.
    const behind: Plot = (px, py, color) => {
      const across = (px - Math.round(x)) * f;
      if (across > -4 || across < -18 || py < Math.round(y) - 5) plot(px, py, color);
    };
    const perfect = combat.recovering && combat.defense === 'perfect';
    const strength = perfect || (combat.parrying && combat.parryAge < COMBAT.perfectWindow) ? 1 : combat.guarding ? 0.75 : 0.6;
    const turned = combat.guarding ? this.twirl.turned : Infinity;
    drawSpin(behind, x, y, facingAngle(angle, f), Math.min(turned, this.twirl.speed * TWIRL.smear), strength, f);
    const t = combat.defenseAge / RING_TIME;
    if (!perfect || t >= 1) return;
    const radius = HALF + 4 + easeOut(t) * 9;
    const wide = Math.ceil(radius);
    const color = mix(AIR.color, WHITE, 1 - t * 0.7);
    for (let dy = -wide; dy <= wide; dy++) {
      for (let dx = -wide; dx <= wide; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= radius && d > radius - 2.4 * (1 - t) - 0.6) behind(Math.round(x) + dx, Math.round(y) + dy, color);
      }
    }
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
      if (y < groundY) plot(x, y, i < length / 2 ? '#dfe2ea' : '#c6cad3');
    }
  }
}

/** Velocidade do giro do parry agora. */
function twirlSpeed(combat: Combat): number {
  const [[from, to], t] = !combat.recovering ? [TWIRL.guard, combat.parryAge / 0.08]
    : combat.defense === 'perfect' ? [TWIRL.perfect, combat.defenseAge / 0.3] : [TWIRL.block, combat.defenseAge / 0.16];
  return from + (to - from) * Math.min(1, t);
}

/**
 * Lança girando, vista de lado: atrás de cada metade fica o borrão do caminho que ela acabou de fazer, de `smear`
 * radianos, cheio perto da haste e desfeito em linhas de vento para trás. A metade da ponta marca mais que a do cabo.
 */
function drawSpin(plot: Plot, cx: number, cy: number, angle: number, smear: number, strength: number, facing: 1 | -1) {
  if (smear < 0.15) return;
  const full = Math.PI * 2;
  const edge = HALF + 1;
  for (let y = -edge; y <= edge; y++) {
    for (let x = -edge; x <= edge; x++) {
      const d = Math.hypot(x, y);
      if (d > edge - 0.2 || d < 3) continue;
      const lag = (((angle - Math.atan2(y, x * facing)) % full) + full) % full;
      const tip = lag < Math.PI;
      const fresh = 1 - (tip ? lag : lag - Math.PI) / Math.min(smear, Math.PI);
      if (fresh <= 0) continue;
      // Anéis: o de fora é a ponta; os de dentro, vento, cada vez mais curtos.
      const rim = d > edge - (tip ? 3 : 2) * Math.min(1, fresh * 1.7);
      const line = (d > 9.5 && d <= 10.5 && fresh > 0.3) || (d > 5.5 && d <= 6.5 && fresh > 0.5);
      const fan = fresh > 0.72 || (fresh > 0.5 && (x + y) % 2 === 0);
      if (!rim && !line && !fan) continue;
      const light = rim ? 0.35 + fresh * 0.65 : line ? 0.2 + fresh * 0.5 : fresh * 0.45;
      plot(Math.round(cx) + x, Math.round(cy) + y, mix(AIR.color, WHITE, light * strength * (tip ? 1 : 0.75)));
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

/** Cor da lâmina a `at` pixels do cabo e `side` do eixo: gume claro, face e nervura; nada fora dela. */
function bladeColor({ from, half, edge, face, ridge }: NonNullable<SkinArt['blade']>, at: number, side: number): string | undefined {
  const t = at - from - 0.5;
  if (t < -0.5 || t > half.length - 0.5) return undefined;
  const i = Math.min(half.length - 1, Math.max(0, Math.floor(t)));
  const wide = half[i]! + ((half[i + 1] ?? half[i]!) - half[i]!) * Math.max(0, t - i);
  return side >= wide ? undefined : wide > 1.5 && side > wide - 1 ? edge : side < 1 ? ridge : face;
}

/** Até que inclinação (seno do ângulo) a lança simétrica anda em degraus em vez de girar. */
const EVEN = 0.16;
/** Os degraus ficam no cabo: a lâmina inteira segue a altura do meio dela. */
const bend = (along: number) => (along > HALF - 14 ? HALF - 7 : along);

/** Até que diferença entre seno e cosseno vale a lâmina desenhada a 45 graus: metade do caminho até a reta. */
const TILT = 0.54;
/** Coluna em que cai a ponta da lança a 45 graus. */
const TILT_TIP = Math.floor(HALF * Math.SQRT1_2) - 1;

/** `outline` é a cor de um contorno de um pixel; sem ela, não há contorno. */
export function drawSpear(plot: Plot, cx: number, cy: number, angle: number, outline?: string, binding: Binding = RED_BINDING, skin: SkinName = 'common') {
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
      let along = px * dx + py * dy;
      let side = (py * dx - px * dy) * upright;
      if (art.even && Math.abs(dy) < EVEN) {
        along = px / dx;
        side = py - Math.round(bend(along) * dy);
      } else if (art.even && Math.abs(dx) < EVEN) {
        along = py / dy;
        side = (px - Math.round(bend(along) * dx)) * -Math.sign(dy) * upright;
      }
      if (art.shape) {
        // A 45 graus o eixo passa bem no meio dos pixels: sem arredondar, um lado sairia diferente do outro.
        const color = art.shape(along + HALF, Math.round(side * 1e6) / 1e6);
        if (color) paint(x, y, color);
        continue;
      }
      let cell = art.rows[Math.floor(side + art.rows.length / 2)]?.[Math.floor(along + HALF)] ?? '.';
      if (art.tilt && Math.abs(Math.abs(dx) - Math.abs(dy)) < TILT) {
        const tx = Math.floor((along + side) * Math.SQRT1_2) - TILT_TIP + art.tilt[0]!.length - 1;
        const tilted = art.tilt[Math.floor((side - along) * Math.SQRT1_2) + TILT_TIP + 1]?.[tx] ?? '.';
        if (tilted !== '.' || along > 5) cell = tilted;
      }
      const tie = art.tie?.indexOf(cell) ?? -1;
      const color = (art.blade && bladeColor(art.blade, along + HALF, Math.abs(side))) ?? (tie < 0 ? art.colors[cell] : binding[tie]);
      if (color) paint(x, y, color);
    }
  }
  if (art.flower) {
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
