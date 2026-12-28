import { COMBAT, aimAngle, fly, handOf, launch, stabDirection, tipOf, type Spear } from './combat';
import type { Buttons } from './duel';
import type { Fighter } from './fighter';
import { TUNING, type Box } from './player';

/**
 * O cérebro do clone. Ele só aperta os mesmos botões do jogador e só sabe o que se vê na tela;
 * a dificuldade vem daqui, não de regras diferentes.
 */
export const BRAIN = {
  /** Segundos até notar um golpe, um parry ou um arremesso do adversário. */
  reaction: 0.12,
  /** O mesmo para um arremesso que ele já via sendo carregado. */
  alert: 0.05,
  /** Antecedência do parry contra algo que vem pelo ar, e o quanto ela erra para mais ou para menos. */
  parryLead: 0.05,
  parryError: 0.045,
  /** Espera para espetar quem entrou no alcance. */
  strikeFrom: 0.02,
  strikeTo: 0.08,
  /** O mesmo contra quem costuma receber com um parry: espera o parry sair e pune. */
  patientFrom: 0.28,
  patientTo: 0.6,
  /** Distância que mantém enquanto estuda o adversário: logo fora do alcance da lança. */
  spacing: 54,
  /** Tentativas por segundo de adivinhar um espeto, arriscar um arremesso e avançar. */
  guess: 1.5,
  toss: 0.3,
  lunge: 1.1,
  /** Tempo para se achar de novo quando o adversário se teletransporta: perde o ataque que preparava. */
  lost: 0.2,
  /** Parado no começo da luta, para dar tempo de se situar. */
  opening: 0.7,
};

const STAB_LENGTH = COMBAT.spearLength / 2 + 4 + COMBAT.stabReach;
/** Tempo do toque de um espeto e quanto a lança leva para se esticar. */
const TAP = 0.04;
const STAB_PEAK = 0.06;

type Stick = { x: number; y: number };

export class Brain {
  private attack: 'up' | 'tap' | 'charge' = 'up';
  private held = 0;
  private strikeIn = -1;
  private error = 0;
  private threatened = false;
  /** Direção do vaivém enquanto estuda, e quanto falta para mudar de ideia. */
  private drift = 0;
  private driftLeft = 0;
  private advance = 0;
  /** Tempo restante tentando o pulo da parede. */
  private climb = 0;
  private duckLeft = 0;
  /** Força mínima do arremesso que está preparando. */
  private wanted = 0;
  private shot: number | null = null;
  private tick = 0;
  /** Quanto o adversário costuma dar parry de perto, de 0 a 1. Aprende durante a sessão. */
  private wary = 0.35;
  /** Segundos que ainda espera; negativo é há quanto tempo parou de esperar. */
  private patience = -1;
  private sawParry = false;
  private charging = 0;
  private opening = BRAIN.opening;
  /** Quem enfrentava e onde estava no passo anterior; e quanto ainda leva para se achar. */
  private seen: { foe: Fighter; x: number } | null = null;
  private lost = 0;
  /** Há quanto tempo está sem a lança. */
  private bare = 0;

  constructor(private random: () => number = Math.random) {}

  /** Outra luta; o que aprendeu sobre o adversário fica. */
  reset(opening = BRAIN.opening) {
    this.attack = 'up';
    this.held = this.driftLeft = this.advance = this.duckLeft = 0;
    this.strikeIn = this.patience = -1;
    this.charging = 0;
    this.opening = opening;
    this.threatened = false;
    this.shot = null;
    this.seen = null;
    this.lost = 0;
  }

  /** Enfrenta o adversário de pé mais próximo, de olho no que os outros jogam. */
  think(dt: number, me: Fighter, foes: readonly Fighter[], width: number): Buttons {
    const far = (f: Fighter) => (f.alive ? 0 : 1e6) + Math.abs(f.x - me.x);
    const foe = foes.reduce((a, b) => (far(b) < far(a) ? b : a));
    const { player, combat } = me;
    const out: Buttons = {
      axis: 0, aimX: 0, aimY: 0, jumpPressed: false, jumpHeld: false,
      attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false,
    };
    this.tick++;
    this.duckLeft -= dt;
    this.advance -= dt;
    this.patience -= dt;
    this.opening -= dt;
    this.bare = combat.armed ? 0 : this.bare + dt;
    this.study(dt, me, foe);
    this.lost -= dt;
    // Sumiu de um lugar e apareceu em outro: recomeça a preparação do ataque, como os outros inimigos.
    if (this.seen?.foe === foe && Math.abs(foe.x - this.seen.x) > 20) {
      this.lost = BRAIN.lost;
      this.attack = 'up';
      this.strikeIn = -1;
      this.shot = null;
    }
    this.seen = { foe, x: foe.x };
    if (this.opening > 0 || player.dead || player.stun > 0 || !foe.alive) {
      if (this.attack !== 'up') this.attack = 'up';
      return out;
    }
    const chance = (perSecond: number) => this.random() < perSecond * dt;
    const point = ({ x, y }: Stick) => {
      out.aimX = x;
      out.aimY = y;
      out.axis = Math.abs(x) > Math.abs(y) * Math.tan(Math.PI / 8) ? Math.sign(x) : 0;
    };
    const jump = (x: number, y: number) => {
      point({ x, y });
      out.jumpPressed = true;
    };
    const duck = (time = 0.3) => {
      jump(0, 1);
      this.duckLeft = time;
    };
    if (player.ducking && this.duckLeft > 0) out.jumpHeld = true;

    const dx = foe.x - me.x;
    const side = dx >= 0 ? 1 : -1;
    const gap = Math.abs(dx);
    const wall = side > 0 ? me.x : width - me.x;
    const see = BRAIN.reaction;
    const foePace = foe.paceAgainst(me);
    const myPace = me.paceAgainst(foe);

    // 1. O que vem pelo ar: apara no último instante; sem lança ou sem parry, sai da frente.
    const danger = this.incoming(me, foes);
    if (danger && !this.threatened) this.error = (this.random() * 2 - 1) * BRAIN.parryError;
    this.threatened = danger !== null;
    if (danger) {
      const time = danger.time * myPace;
      const canParry = combat.armed && danger.parry && (combat.parryReady || combat.parrying);
      if (canParry) {
        if (time < 0.3 && player.facing !== danger.from) point({ x: danger.from, y: 0 });
        if (combat.parryReady && time < BRAIN.parryLead + this.error) {
          out.parryPressed = true;
          this.attack = 'up';
        }
        if (time < 0.3) return out;
      } else if (this.canBlink(me) && time < 0.12) {
        // Sem como aparar, some da frente do golpe.
        out.attackPressed = true;
        return out;
      } else if (time < 0.2 && player.grounded && !player.ducking) {
        if (danger.high) duck(Math.max(0.3, danger.time + 0.08));
        else if (player.jumpReady) jump(0, -1);
        this.attack = 'up';
        return out;
      }
    }

    if (this.lost > 0) return out;

    // 2. Ataque já começado: solta o toque ou espera o momento do arremesso.
    if (this.attack !== 'up') {
      this.held += dt;
      if (this.attack === 'tap') {
        if (this.held < TAP) out.attackHeld = true;
        else {
          out.attackReleased = true;
          this.attack = 'up';
        }
        const angle = this.stabAngle(me, foe, foePace);
        if (angle !== null) point({ x: Math.cos(angle), y: Math.sin(angle) });
        else point({ x: side, y: 0 });
        return out;
      }
      // Alguém chegou perto demais: vira espeto só se ainda der tempo; senão, larga com a força que tem.
      const rushed = gap < 62;
      if (combat.aiming && (combat.power >= this.wanted || rushed) && this.tick % 4 === 0) this.shot = this.solve(me, foe, foePace);
      const angle = this.shot ?? (side > 0 ? -0.25 : Math.PI + 0.25);
      point({ x: Math.cos(angle), y: Math.sin(angle) });
      const guarded = foe.combat.parrying && foe.combat.parryAge > see;
      if (combat.aiming && this.shot !== null && !guarded) {
        out.attackReleased = true;
        this.attack = 'up';
        this.shot = null;
      } else if (this.held > 2.2) this.attack = 'up';
      else out.attackHeld = true;
      return out;
    }

    // Subindo pela parede: escora e pula de novo perto do alto.
    if (this.climb > 0) {
      this.climb = player.grounded ? 0 : this.climb - dt;
      if (player.wallReady && player.vy > -90) {
        jump(side, -1);
        this.climb = 0;
      } else point({ x: -side, y: 0 });
      return out;
    }

    // 3. Sem a lança: buscá-la é tudo, sem passar pela ponta da do adversário.
    if (!combat.armed) {
      this.strikeIn = -1;
      this.unarmed(me, foe, width, out, { point, jump, duck, chance, side, gap });
      return out;
    }

    // 4. Espetar quem está ao alcance, no corpo ou no boneco aliado.
    const foeCombat = foe.combat;
    const angle = this.stabAngle(me, foe, foePace);
    const guarding = foeCombat.parrying && foeCombat.parryAge > see;
    // Errou o parry ou o espeto, está sem lança ou caindo sem poder se virar: é a hora.
    const open = !foeCombat.armed || foe.player.stun > 0
      || (!foeCombat.parryReady && foeCombat.parryAge > Math.max(see, COMBAT.parryWindow))
      || (foeCombat.stabAge > see && foeCombat.stabAge < COMBAT.stabCooldown - 0.05 && !foeCombat.parrying);
    if (combat.stabReady && !combat.parrying) {
      if (angle !== null && !guarding) {
        if (this.strikeIn < 0) {
          this.strikeIn = BRAIN.strikeFrom + this.random() * (BRAIN.strikeTo - BRAIN.strikeFrom);
          // Depois de esperar uma vez, ataca: a paciência não dura para sempre.
          if (!open && this.patience < -0.8 && this.random() < this.wary) {
            this.patience = BRAIN.patientFrom + this.random() * (BRAIN.patientTo - BRAIN.patientFrom);
          }
        }
        // Entrou de vez sem levantar a guarda: não há mais o que esperar.
        if (open || (this.patience > 0 && gap < 36)) {
          this.patience = Math.min(this.patience, 0);
          this.strikeIn = Math.min(this.strikeIn, 0.03);
        }
        this.strikeIn -= dt;
        if (this.strikeIn <= 0 && this.patience <= 0) {
          this.strikeIn = -1;
          this.press('tap', out);
          point({ x: Math.cos(angle), y: Math.sin(angle) });
          return out;
        }
      } else if (angle === null) {
        this.strikeIn = -1;
        // Abaixado, só se acerta quem se abaixa também.
        if (foe.player.ducking && gap < 38 && player.grounded && !player.ducking && !guarding && chance(9)) {
          duck(0.35);
          return out;
        }
        const ally = foe.ally && this.reach(me, foe.ally.box);
        if (ally !== null && ally !== undefined && gap > 50) {
          this.press('tap', out);
          point({ x: Math.cos(ally), y: Math.sin(ally) });
          return out;
        }
      }
    }

    // 5. Adivinhar o espeto dele, quando está ao alcance e pode atacar.
    const menaced = foeCombat.armed && foeCombat.stabReady && gap < STAB_LENGTH + TUNING.halfWidth + 4;
    if (menaced && combat.parryReady && player.facing === side && chance(this.patience > 0 ? 9 : combat.stabReady ? BRAIN.guess : BRAIN.guess * 4)) {
      out.parryPressed = true;
      return out;
    }

    // De perto não dá tempo de ver o arremesso sair: apara no palpite.
    const winding = this.charging > see && foeCombat.aiming;
    if (winding && gap < 75 && gap > 30 && combat.parryReady && player.facing === side && chance(2.5)) {
      out.parryPressed = true;
      return out;
    }

    // 6. Movimento.
    // Provocando o parry: entra e sai do alcance até ele gastar.
    if (this.patience > 0 && player.grounded && !player.ducking && wall > 24) {
      point({ x: -side, y: 0 });
      return out;
    }
    if (player.ducking) {
      point({ x: side, y: 0 });
      return out;
    }
    if (combat.parrying) {
      point({ x: side * 0.01, y: 0.02 });
      return out;
    }
    const eager = me.chronos > 0 || me.spectrum.active || open || (winding && gap < 100);
    if (gap > 85 && player.grounded && combat.stabReady && chance(combat.loyalty > 0 || combat.blink ? 2.5 : BRAIN.toss)) {
      this.wanted = 0.3 + this.random() * 0.6;
      this.press('charge', out);
      point({ x: side, y: 0 });
      return out;
    }
    // Encurralado, passa por cima.
    if (wall < 40 && gap < 60 && menaced && player.grounded && player.jumpReady && chance(3)) {
      // Às vezes sobe para a parede e toma impulso nela, passando bem mais alto.
      if (this.random() < 0.5) {
        jump(-side * 0.5, -1);
        this.climb = 0.45;
        return out;
      }
      jump(side * 0.5, -1);
      this.advance = 0.4;
      return out;
    }
    if (this.advance <= 0 && player.grounded && combat.stabReady && chance(BRAIN.lunge)) this.advance = 0.15 + this.random() * 0.3;
    if (eager || this.advance > 0) {
      const far = gap > 62 && gap < 110;
      if (far && player.grounded && player.jumpReady && chance(eager ? 5 : 1.2)) jump(side, 0);
      else if (gap > 30) point({ x: side, y: 0 });
      return out;
    }
    // Espera o espeto dele passar em branco: recua ao ser alcançado, volta quando sobra espaço.
    this.driftLeft -= dt;
    if (this.driftLeft <= 0) {
      this.driftLeft = 0.12 + this.random() * 0.3;
      this.drift = (this.random() * 2 - 1) * 16;
    }
    const ideal = BRAIN.spacing + this.drift + (combat.stabReady ? 0 : 14);
    if (gap < ideal - 5 && wall > 24) {
      point({ x: -side, y: 0 });
      if (gap < 36 && player.grounded && player.jumpReady && !combat.stabReady && chance(4)) jump(-side, 0);
    } else if (gap > ideal + 5) point({ x: side, y: 0 });
    else if (player.facing !== side) point({ x: side, y: 0 });
    return out;
  }

  /** Observa os hábitos do adversário. */
  private study(dt: number, me: Fighter, foe: Fighter) {
    const { combat } = foe;
    if (combat.aiming) this.charging += dt;
    else if (combat.armed) this.charging = 0;
    const parried = combat.parrying && combat.parryAge > BRAIN.reaction;
    const near = Math.abs(foe.x - me.x) < 75 && me.combat.armed;
    if (near) this.wary = Math.max(0.05, this.wary - 0.04 * dt);
    // Parry sem nada para aparar é isca, ou medo: de um jeito ou de outro, vale esperar.
    if (parried && !this.sawParry && near) this.wary += (0.98 - this.wary) * 0.6;
    else if (near && foe.combat.stabAge < dt) this.wary += (0.05 - this.wary) * 0.15;
    this.sawParry = parried;
  }

  /** Tem a carga do teleporte e uma lança solta para onde ir. */
  private canBlink({ combat }: Fighter) {
    return combat.blink && !combat.armed && !combat.spear.reflected;
  }

  private press(kind: 'tap' | 'charge', out: Buttons) {
    this.attack = kind;
    this.held = 0;
    this.shot = null;
    out.attackPressed = out.attackHeld = true;
  }

  private unarmed(me: Fighter, foe: Fighter, width: number, out: Buttons, act: {
    point: (s: Stick) => void; jump: (x: number, y: number) => void; duck: (t?: number) => void;
    chance: (perSecond: number) => boolean; side: number; gap: number;
  }) {
    const { player, combat } = me;
    const { side, gap } = act;
    if (combat.canPick) {
      out.attackPressed = true;
      return;
    }
    const s = combat.spear;
    if (this.canBlink(me) && this.bare > BRAIN.reaction) {
      const past = (s.x - foe.x) * side;
      const armed = foe.combat.armed && foe.combat.stabReady;
      // No ar, aparece nas costas dele, já ao alcance; no chão, onde não caia na ponta da lança.
      const behind = s.state === 'flying' && past > 14 && past < 42 && s.y > -45;
      const safe = s.state === 'grounded' && (Math.abs(s.x - foe.x) > 42 || !armed);
      if (behind || safe || (armed && gap < 42 && s.state !== 'flying')) {
        out.attackPressed = true;
        return;
      }
    }
    const to = s.x - me.x;
    const way = Math.sign(to) || side;
    const armedFoe = foe.combat.armed && foe.combat.stabReady;
    const blocked = armedFoe && way === side && Math.abs(to) > gap - 25 && gap < 70;
    if (blocked && !s.loyal && this.bare > 1.5) {
      // Cansou de esperar uma brecha: corre e salta por cima.
      if (player.grounded && player.jumpReady && gap < 50) act.jump(side * 0.4, -1);
      else act.point({ x: side, y: 0 });
      return;
    }
    if (s.loyal || blocked) {
      // Foge da ponta até a lança voltar, ou salta por cima dele para chegar nela.
      const wall = side > 0 ? me.x : width - me.x;
      const cornered = wall < 36;
      if (blocked && player.grounded && player.jumpReady && gap < 58 && gap > 30 && act.chance(cornered ? 8 : 3)) act.jump(side * 0.4, -1);
      else if (!player.grounded) act.point({ x: blocked ? side : -side, y: 0 });
      else if (gap < 80 && !cornered) act.point({ x: -side, y: 0 });
      else if (cornered && gap < 46 && !player.ducking && act.chance(6)) act.duck(0.4);
      return;
    }
    if (Math.abs(to) > 4) {
      if (player.grounded && player.jumpReady && Math.abs(to) > 50 && act.chance(6)) act.jump(way, 0);
      else act.point({ x: way, y: 0 });
    }
  }

  /** Ângulo em que um espeto agora acertaria o adversário, já contando o movimento dele. */
  private stabAngle(me: Fighter, foe: Fighter, foePace: number): number | null {
    const lead = STAB_PEAK + (this.attack === 'up' ? TAP : 0);
    const ahead = foe.player.vx * foePace * lead;
    const drop = foe.player.grounded ? 0 : foe.player.vy * foePace * lead;
    const { x0, x1, y0, y1 } = foe.box;
    const mine = me.player.vx * lead;
    return this.reach(me, { x0: x0 + ahead - mine + 1, x1: x1 + ahead - mine - 1, y0: y0 + drop, y1: Math.min(0, y1 + drop) });
  }

  private reach(me: Fighter, box: Box): number | null {
    const hand = handOf(me.player);
    const straight = Math.atan2((box.y0 + box.y1) / 2 - hand.y, (box.x0 + box.x1) / 2 - hand.x);
    const angle = stabDirection({ aimX: Math.cos(straight), aimY: Math.sin(straight) }, me.player.facing, me.player.grounded);
    for (let d = 4; d <= STAB_LENGTH - 1; d += 2) {
      const x = hand.x + Math.cos(angle) * d;
      const y = hand.y + Math.sin(angle) * d;
      if (x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1) return angle;
    }
    return null;
  }

  /** Procura a mira que acerta onde o adversário vai estar, com a força já acumulada. */
  private solve(me: Fighter, foe: Fighter, foePace: number): number | null {
    const facing = foe.x >= me.x ? 1 : -1;
    const dt = 1 / 60;
    for (let i = 0; i < 14; i++) {
      const lift = 0.1 - i * 0.075;
      const angle = aimAngle({ aimX: Math.cos(lift) * facing, aimY: Math.sin(lift) }, facing);
      const s = launch(me.player, angle, me.combat.power);
      for (let t = dt; t < 1.2; t += dt) {
        fly(s, dt);
        const tip = tipOf(s);
        if (tip.y > 0) break;
        const x = foe.x + foe.player.vx * foePace * Math.min(t, 0.35);
        const y = foe.player.grounded ? 0 : Math.min(0, foe.player.y + foe.player.vy * t + 450 * t * t);
        if (Math.abs(tip.x - x) < TUNING.halfWidth - 2 && tip.y < y - 2 && tip.y > y - foe.player.height + 2) return angle;
      }
    }
    return null;
  }

  /** O próximo projétil que vai acertar, em quanto tempo e de que lado. */
  private incoming(me: Fighter, foes: readonly Fighter[]): { time: number; from: 1 | -1; high: boolean; parry: boolean } | null {
    const threats: { time: number; from: 1 | -1; high: boolean; parry: boolean }[] = [];
    const { x, y } = me.player;
    const body = { x0: x - TUNING.halfWidth, x1: x + TUNING.halfWidth, y0: y - me.player.height, y1: y };
    const watch = (from: Spear, pace: number, parry: boolean) => {
      const s = { ...from };
      const dt = 1 / 120;
      for (let t = 0; t < 0.7; t += dt) {
        fly(s, dt);
        const tip = tipOf(s);
        if (tip.y > 0) return;
        if (tip.x < body.x0 || tip.x > body.x1 || tip.y < body.y0 || tip.y > body.y1) continue;
        threats.push({ time: t / pace, from: s.vx < 0 ? 1 : -1, high: tip.y < y - TUNING.duckHurtHeight, parry });
        return;
      }
    };
    const mine = me.combat.spear;
    if (mine.state === 'flying' && mine.reflected && mine.age > BRAIN.reaction) watch(mine, 1, false);
    for (const foe of foes) {
      const pace = foe.paceAgainst(me);
      for (const theirs of foe.spectrum.active ? [foe.combat.spear, foe.spectrum.combat.spear] : [foe.combat.spear]) if (theirs.state === 'flying' && !theirs.reflected && theirs.age > (this.charging > BRAIN.reaction ? BRAIN.alert : BRAIN.reaction) * pace) watch(theirs, pace, true);
      for (const ball of foe.throwers.flatMap((a) => a.balls)) {
        if (ball.reflected || ball.dead) continue;
        const time = ((ball.x - x) * -Math.sign(ball.vx) - TUNING.halfWidth) / Math.abs(ball.vx);
        if (time < 0 || time > 0.7) continue;
        const height = ball.y + ball.vy * time + 55 * time * time;
        if (height > y - me.player.height && height < y) threats.push({ time: time / pace, from: ball.vx < 0 ? 1 : -1, high: height < y - TUNING.duckHeight, parry: true });
      }
    }
    return threats.sort((a, b) => a.time - b.time)[0] ?? null;
  }
}
