import { hue, relics } from './relics';
import { COMBAT, handOf, type Combat } from './combat';
import { spearPixels, type Material } from './materials';
import type { Carry, Held, Holder, Plot, Point } from './penguin';
import type { Player } from './player';
import type { Land } from './terrain';

/** Espeto de madeira deitado, com a ponta para a direita, um caractere por pixel. */
const WOOD: { colors: Record<string, string>; rows: string[] } = {
  colors: { h: '#a8744a', H: '#c9955f', d: '#6b4329', D: '#4a2c1e', c: '#f0d2a0', e: '#cfa068' },
  rows: [
    '......h...........................',
    'hhhhhhhHhhhhhhhhhHhhhhhhhhhcccccc.',
    'dddddddddddDddddddddDdddddddeeeeee',
    '..................................',
  ],
};
const WHITE = '#ffffff';
/** Pontos da mira: distância entre eles e velocidade com que correm pela trajetória. */
const DOT_GAP = 9;
export const HALF = COMBAT.spearLength / 2;
/** Presa nas costas, porque a mão está ocupada. */
const BACK: Readonly<Carry> = { x: -4, y: -14, angle: -1.05, ahead: 1, under: true };
/**
 * Parry: a lança gira como uma hélice em volta do punho, em radianos por segundo. Ela nunca para de repente: aparado o
 * golpe, segue girando, embalada, e no fim freia até a ponta voltar para a frente. Sem aparar nada, para com a janela.
 * O rastro cobre `smear` segundos de giro, mais que um quadro, para uma posição se ligar à outra.
 */
const TWIRL = { guard: [34, 44], perfect: [50, 30], smear: 0.062, brake: 0.36 } as const;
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
  private coast: { left: number; time: number; turn: number; speed: number } | null = null;
  /** Neste passo o giro embalou: hora do sopro de vento. */
  whirled = false;
  /** Último golpe: terminado, a lança volta ao descanso a partir de onde ele parou. */
  private struck: Carry | null = null;
  /** Onde ela estava fora da mão, para voltar dali. */
  private away: { x: number; y: number; angle: number } | null = null;
  private time = 0;
  private flow = 0;
  /** De que é feita; sem isto, é a de madeira de antes. */
  lance: { shaft: Material; tip: Material } | null = null;
  /** Onde o cenário a esconde: sem ele, abaixo da linha do chão. */
  land: Land | null = null;

  /** Pegou uma do chão: ela vem de onde estava. */
  fetch(x: number, y: number, angle: number) {
    this.away = { x, y, angle };
  }

  /** Só o que não está dentro da rocha. */
  private over(plot: Plot, groundY: number): Plot {
    const { land } = this;
    return (x, y, color, alpha) => {
      if (land ? !land.solid(x + 0.5, y + 0.5 - groundY) : y < groundY) plot(x, y, color, alpha);
    };
  }

  private body(plot: Plot, x: number, y: number, angle: number, outline = 0) {
    if (this.lance) drawLance(plot, x, y, angle, this.lance.shaft, this.lance.tip, this.time, outline);
    else drawSpear(plot, x, y, angle, outline);
  }

  update(dt: number, player: Player, combat: Combat, penguin: Holder) {
    this.time += dt;
    this.flow = combat.aiming ? this.flow + (14 + combat.power * 40) * dt : 0;
    this.settle(dt, player, combat, penguin);
  }

  /** Leva a lança carregada para o descanso desta pose, a partir de onde ela estiver. */
  private settle(dt: number, player: Player, combat: Combat, penguin: Holder) {
    const f = player.facing;
    if (f !== this.facing) {
      // Ao se virar, ela passa por cima, de um lado para o outro.
      this.facing = f;
      const { x, angle } = this.carry;
      this.carry = { ...this.carry, x: -x, angle: -Math.PI - wrap(angle) };
      this.swing = -this.swing;
    }
    if (!combat.owned) {
      const { x, y, angle } = combat.spear;
      this.away = { x, y, angle };
      this.struck = this.coast = null;
      return;
    }
    const target = combat.stowed ? BACK : penguin.carry(player);
    if (this.away) {
      // Do chão ou do ar para a mão; de longe demais, já aparece nela.
      const x = (this.away.x - player.x) * f;
      const y = this.away.y - player.y;
      this.carry = Math.hypot(x, y + 9) < 36 ? { x, y, angle: wrap(facingAngle(this.away.angle, f)), ahead: 0 } : { ...target };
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
        // Completa a volta no mesmo sentido, com espaço para frear; enquanto o parry valer, ela não para.
        const full = Math.PI * 2;
        const { speed } = this.twirl;
        const left = combat.parrying ? COMBAT.parryWindow - combat.parryAge : 0;
        const least = left ? (speed * left) / 3 : 2.4;
        let turn = (((target.angle - this.carry.angle) % full) + full) % full;
        while (turn < least) turn += full;
        const time = left || Math.min(TWIRL.brake, (2 * turn) / speed);
        this.coast = { left: time, time, turn, speed };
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
    const near = 1 - Math.exp(-(player.sliding || player.leaping ? 45 : 22 * loose) * dt);
    carry.x += (target.x - carry.x) * near;
    carry.y += (target.y - carry.y) * near;
    carry.ahead += (target.ahead - carry.ahead) * near;
    if (coast) {
      // Sai na velocidade em que girava e chega parada, sem nunca voltar.
      const { left, time, turn, speed } = coast;
      const u = 1 - Math.max(0, left / time);
      this.twirl.speed = (turn / time) * 6 * u * (1 - u) + speed * (1 - u) * (1 - 3 * u);
      carry.angle = target.angle - turn + turn * u * u * (3 - 2 * u) + speed * time * u * (1 - u) ** 2;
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
    // Aparado o golpe, a mão avança.
    const jolt = combat.recovering ? 1 : 0;
    const pose = { x: 10 + jolt, y: high - 2, angle: this.twirl.angle, ahead: 0 };
    return combat.recovering ? pose : { ...blend(pose, combat.parryAge / DRAW_IN), angle: pose.angle };
  }

  /** A lança na mão, para o pinguim desenhar no meio do próprio corpo; nulo quando ela está fora dela. O vento e a mira saem em `fx`. */
  held(plot: Plot, groundY: number, player: Player, penguin: Holder, combat: Combat, fx = plot): Held | null {
    if (!combat.owned) return null;
    const f = player.facing;
    const strike = this.strike(player, combat);
    const pose = strike ?? this.carry;
    const at = strike ? { x: f * pose.x, y: pose.y, spin: 0 } : penguin.place(player, pose.x, pose.y);
    return {
      hand: combat.stowed ? null : at,
      // Mirando, aparando ou apontada para cima, ela passa atrás da cabeça.
      behind: combat.aiming || combat.guarding || this.coast !== null || Math.sin(pose.angle) < (strike ? -0.3 : -0.6)
        || (!strike && (combat.stowed || penguin.carry(player).under === true)),
      draw: () => this.draw(plot, fx, groundY, player, at, facingAngle(pose.angle, f) + at.spin, pose.ahead, combat),
    };
  }

  /** Fora da mão: no ar ou no chão. */
  drawAway(plot: Plot, groundY: number, combat: Combat, fx = plot, mine = true) {
    if (combat.owned || combat.spear.state === 'none') return;
    const { spear } = combat;
    // O que passa do chão some dentro dele: a ponta enterrada.
    const above = this.over(plot, groundY);
    if (spear.state === 'flying') this.drawStreak(this.over(fx, groundY), groundY, combat);
    // O contorno só avisa quem joga de que já dá para pegar a sua.
    this.body(above, spear.x, groundY + spear.y, spear.angle, mine && combat.canPick ? 0.6 + Math.sin(this.time * 4) * 0.2 : 0);
  }

  /** `hand` é relativo ao ponto entre os pés, e o meio da lança fica `ahead` pixels adiante dela. */
  private draw(plot: Plot, fx: Plot, groundY: number, player: Player, hand: Point, angle: number, ahead: number, combat: Combat) {
    const light = this.over(fx, groundY);
    const x = player.x + hand.x;
    const y = groundY + player.y + hand.y;
    if (combat.aiming) {
      this.drawDots(light, groundY, player, combat);
    } else if (combat.stabbing) {
      const from = handOf(player);
      drawWind(light, from.x, groundY + from.y, angle, combat.stabAge / COMBAT.stabTime);
    } else if (combat.guarding || this.coast) this.drawGuard(light, x, y, player.facing, angle, combat);
    const [cx, cy] = [x + Math.cos(angle) * ahead, y + Math.sin(angle) * ahead];
    this.body(this.over(plot, groundY), cx, cy, angle);
  }

  /** O disco do giro: borrão das duas metades da lança e linhas de vento em volta do punho. Aparado o golpe, um anel se abre. */
  private drawGuard(plot: Plot, x: number, y: number, f: 1 | -1, angle: number, combat: Combat) {
    // Passa por trás do tronco, para não apagar o corpo.
    const behind: Plot = (px, py, color, alpha) => {
      const across = (px - Math.round(x)) * f;
      if (across > -4 || across < -18 || py < Math.round(y) - 5) plot(px, py, color, alpha);
    };
    // Forte enquanto defende.
    const strength = combat.parrying || combat.recovering ? 1 : 0.6;
    const turned = combat.guarding ? this.twirl.turned : Infinity;
    drawSpin(behind, x, y, facingAngle(angle, f), Math.min(turned, this.twirl.speed * TWIRL.smear), strength, f);
    const t = combat.defenseAge / RING_TIME;
    if (!combat.recovering || t >= 1) return;
    const radius = HALF + 4 + easeOut(t) * 9;
    const wide = Math.ceil(radius);
    for (let dy = -wide; dy <= wide; dy++) {
      for (let dx = -wide; dx <= wide; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= radius && d > radius - 2.4 * (1 - t) - 0.6) behind(Math.round(x) + dx, Math.round(y) + dy, WHITE, 1 - t * 0.7);
      }
    }
  }

  /** Os pontos correm para a frente e a linha cresce com a força; as pontas somem aos poucos. */
  private drawDots(plot: Plot, groundY: number, player: Player, combat: Combat) {
    const length = 30 + combat.power * 115;
    for (const p of combat.preview(player, this.flow % DOT_GAP, DOT_GAP, length, this.land ?? undefined)) {
      const fade = Math.min(1, p.along / 14, (length - p.along) / 30);
      if (fade > 0.05) plot(Math.round(p.x), groundY + Math.round(p.y), WHITE, fade);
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
      plot(x, y, WHITE, i < length / 2 ? 0.6 : 0.3);
    }
  }
}

/** Velocidade do giro do parry agora. */
function twirlSpeed(combat: Combat): number {
  const [[from, to], t] = combat.recovering ? [TWIRL.perfect, combat.defenseAge / 0.3] : [TWIRL.guard, combat.parryAge / 0.08];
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
      plot(Math.round(cx) + x, Math.round(cy) + y, WHITE, light * strength * (tip ? 1 : 0.75));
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
      const strength = Math.min(1, 0.25 + near * 1.3) * (1 - own * 0.35);
      for (let k = 0; k < (near > 0.4 ? thick : 1); k++) {
        const v = side + Math.sign(side) * ((to - u) * open + k);
        plot(Math.round(x + dx * u - dy * v), Math.round(y + dy * u + dx * v), WHITE, strength);
      }
    }
  }
}

/** As lanças feitas de materiais, já calculadas: a conta de cada ponto é cara, e o ângulo muda pouco. */
const CACHE = new Map<string, [number, number, string][]>();
export function lanceCells(shaft: Material, tip: Material, angle: number, time: number, extras = true) {
  const turn = Math.round((angle / Math.PI) * 48);
  const beat = Math.floor(((time % 2) + 2) % 2 * 10);
  const key = `${shaft.key}/${tip.key}/${turn}/${beat}/${extras ? 1 : 0}`;
  let cells = CACHE.get(key);
  if (!cells) {
    if (CACHE.size > 700) CACHE.clear();
    CACHE.set(key, (cells = spearPixels(shaft, tip, (turn * Math.PI) / 48, beat / 10, extras)));
  }
  return cells;
}

export function drawLance(plot: Plot, cx: number, cy: number, angle: number, shaft: Material, tip: Material, time: number, outline = 0) {
  const [ox, oy] = [Math.round(cx), Math.round(cy)];
  const cells = lanceCells(shaft, tip, angle, time);
  // Dois rastros independentes, inclusive nas armas misturadas. Só cor, sem luz de cenário.
  if (relics.has(shaft.key) || shaft.key === 'rei') {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    for (const part of [shaft,tip]) {
      const of = relics.get(part.key)?.of ?? 'penguin';
      const c = hue(of);
      const phase = of.charCodeAt(1) * 0.37;
      for (let i=0;i<6;i++) {
        const u = (time*(of==='fenix'?1.8:0.83)+phase+i*0.37)%1;
        const a = (part===tip ? 3 : -22) + i*3.1;
        const v = Math.sin(phase + i*2.8 + u*4);
        const x = ox + dx*a - dy*v*2 + v*u*2;
        const y = oy + dy*a + dx*v*2 - u*(part===tip ? 10 : 6);
        plot(x,y,c[2],0.7*Math.sin(Math.PI*u));
        plot(x,y+1,c[1],0.38*(1-u));
      }
    }
  }
  if (outline) {
    const filled = new Set(cells.map(([x, y]) => x * 512 + y));
    for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!filled.has((x + dx) * 512 + y + dy)) plot(ox + x + dx, oy + y + dy, WHITE, outline);
    }
  }
  for (const [x, y, color] of cells) plot(ox + x, oy + y, color);
}

/** `outline` é a força de um contorno de um pixel; sem ela, não há contorno. */
export function drawSpear(plot: Plot, cx: number, cy: number, angle: number, outline = 0) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  // O eixo passa sempre entre dois pixels: reta, a lança mantém os dois lados e a ponta.
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const reach = HALF + 3;
  const filled = new Set<number>();
  const key = (x: number, y: number) => (y + 64) * 128 + x + 64;
  // A luz vem de cima, mesmo com a lança virada para a esquerda.
  const upright = dx > -1e-6 ? 1 : -1;
  for (let y = -reach; y <= reach; y++) {
    for (let x = -reach; x <= reach; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const along = px * dx + py * dy;
      const side = (py * dx - px * dy) * upright;
      const color = WOOD.colors[WOOD.rows[Math.floor(side + WOOD.rows.length / 2)]?.[Math.floor(along + HALF)] ?? '.'];
      if (!color) continue;
      filled.add(key(x, y));
      plot(ox + x, oy + y, color);
    }
  }
  if (!outline) return;
  for (let y = -reach - 1; y <= reach + 1; y++) {
    for (let x = -reach - 1; x <= reach + 1; x++) {
      if (filled.has(key(x, y))) continue;
      const touches = filled.has(key(x + 1, y)) || filled.has(key(x - 1, y))
        || filled.has(key(x, y + 1)) || filled.has(key(x, y - 1));
      if (touches) plot(ox + x, oy + y, WHITE, outline);
    }
  }
}
