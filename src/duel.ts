import type { CombatControls, CombatEvent, Defense } from './combat';
import type { Fighter } from './fighter';
import type { Controls, PlayerEvent } from './player';
import type { Ally } from './snowman';
import { CHRONOS, type SkillName } from './skills';
import type { EchoHit } from './spectrum';

export type Buttons = Controls & CombatControls & { swapPressed?: boolean };

/** O que aconteceu num passo do duelo, para a tela e o som. */
export type DuelEvent =
  | { type: 'body'; who: Fighter; event: PlayerEvent }
  | { type: 'bounce'; who: Fighter }
  /** Passou à outra lança, tirada das costas (`drawn`) ou do chão. */
  | { type: 'swap'; who: Fighter; drawn: boolean }
  | { type: 'combat'; who: Fighter; event: CombatEvent }
  /** Um ataque chegou em `victim`, vindo do lado `from`; `defense` nulo é um golpe certeiro. */
  | { type: 'clash'; kind: 'stab' | 'throw' | 'backfire' | 'ball'; victim: Fighter; defense: Defense; from: 1 | -1; power: number; x: number; y: number; angle: number; /** O parry foi do espectro. */ echoed?: boolean }
  | { type: 'skill'; who: Fighter; skill: SkillName; replaced: number | null }
  /** O espectro de `who` repetiu um passo, acertou algo ou sumiu. */
  | { type: 'echo'; who: Fighter; body: PlayerEvent[]; hit: EchoHit | null }
  | { type: 'fade'; who: Fighter }
  /** O irmão gêmeo foi embora, ou deu lugar a outro. */
  | { type: 'leave'; who: Fighter }
  | { type: 'toss'; x: number }
  | { type: 'splat'; x: number }
  | { type: 'crumble'; x: number };

/** Avança os dois lutadores com as mesmas regras; nada aqui sabe quem é o jogador. */
export function stepDuel(dt: number, pair: readonly [Fighter, Fighter], buttons: readonly [Buttons, Buttons], width: number): DuelEvent[] {
  const events: DuelEvent[] = [];
  const skill = (who: Fighter, foe: Fighter) => {
    const replaced = who.skill === 'ally' && who.ally ? who.ally.x : null;
    if (who.skill === 'twin' && who.twin) events.push({ type: 'leave', who: who.twin.fighter });
    const used = who.useSkill(foe.x, width);
    if (used) events.push({ type: 'skill', who, skill: used, replaced });
  };

  /** `lead` é o dono da habilidade: `f` é ele ou o irmão. */
  const act = (f: Fighter, lead: Fighter, rival: Fighter, input: Buttons) => {
    const time = dt * lead.paceAgainst(rival);
    const { player, combat } = f;
    const foes = rival.team.filter((foe) => foe.alive);
    f.health.update(dt);
    if (input.swapPressed && f.canSwap) {
      const drawn = combat.other.state === 'held';
      combat.swap();
      events.push({ type: 'swap', who: f, drawn });
    }
    const moves = player.step(time, { ...input, slow: combat.aiming }, 0, width);
    for (const event of moves) events.push({ type: 'body', who: f, event });
    for (const foe of foes) if (f.alive && !foe.player.passing && player.collide(foe.player.body) === 'top') events.push({ type: 'bounce', who: f });

    const boxes = foes.map((foe) => foe.box);
    if (rival.ally) boxes.push(rival.ally.box);
    const blows = combat.step(time, input, player, width, boxes);
    for (const event of blows) {
      events.push({ type: 'combat', who: f, event });
      if (event.type === 'backfire') {
        const from = event.angle > -Math.PI / 2 && event.angle < Math.PI / 2 ? -1 : 1;
        f.hurt(from);
        events.push({ type: 'clash', kind: 'backfire', victim: f, defense: null, from, power: 1, x: event.x, y: event.y, angle: event.angle });
      }
      if (event.type === 'hit') strike(event, false, event.stray);
    }
    if (f !== lead) return;
    // O espectro vem logo atrás, com os mesmos golpes; intangível, nada volta para ele.
    const { spectrum } = f;
    if (f.skills.includes('spectrum')) spectrum.record(player, combat, moves, blows, dt);
    if (!spectrum.active) return;
    const { alive, body, hit } = spectrum.step(dt, boxes);
    if (!alive || !f.alive) {
      spectrum.clear();
      events.push({ type: 'fade', who: f });
      return;
    }
    events.push({ type: 'echo', who: f, body, hit });
    if (hit) strike(hit, true);

    function strike(blow: EchoHit, echo: boolean, stray = false) {
      const foe = foes[blow.target];
      if (!foe) {
        if (rival.ally) events.push({ type: 'crumble', x: rival.ally.x });
        rival.breakAlly();
        return;
      }
      if (!foe.alive) return;
      const from = blow.kind === 'stab' ? ((echo ? f.spectrum.player.x : f.x) >= foe.x ? 1 : -1) : Math.cos(blow.angle) < 0 ? 1 : -1;
      const { defense, echoed } = foe.defend(from);
      events.push({ type: 'clash', kind: blow.kind, victim: foe, defense, from, power: blow.power, x: blow.x, y: blow.y, angle: blow.angle, echoed });
      if (!defense) foe.hurt(from);
      else if (defense === 'block') {
        foe.player.vx = -from * 60;
        if (blow.kind === 'stab' && !echo) player.vx = from * 110;
      } else {
        // Só o parry do próprio dono ativa a habilidade: nem o do espectro, nem o do irmão.
        if (!echoed) skill(foe, f);
        // O golpe volta para quem o deu: o espeto na hora, o arremesso pelo ar.
        if (echo) return;
        if (blow.kind === 'throw') combat.reflect(player, blow.x, blow.y, stray);
        else {
          const back = -from as 1 | -1;
          f.hurt(back);
          events.push({ type: 'clash', kind: 'backfire', victim: f, defense: null, from: back, power: 0, x: player.x, y: player.y - 11, angle: blow.angle + Math.PI });
        }
      }
    }
  };

  pair.forEach((f, i) => {
    const rival = pair[1 - i]!;
    act(f, f, rival, buttons[i]!);
    const { twin } = f;
    if (!twin) return;
    if (twin.tick(dt)) act(twin.fighter, f, rival, twin.brain.think(dt, twin.fighter, rival.team, width));
    else {
      events.push({ type: 'leave', who: twin.fighter });
      f.twin = null;
    }
  });

  const stepAlly = (ally: Ally, f: Fighter, foe: Fighter) => {
    const { hitEnemy, hitSelf, broken, tossed } = ally.step(dt * (foe.chronos > 0 ? CHRONOS.speed : 1), foe.team, width);
    if (tossed) events.push({ type: 'toss', x: ally.x });
    for (const ball of broken) if (ball.y > -2) events.push({ type: 'splat', x: ball.x });
    for (const { ball, target } of hitEnemy) {
      const from = ball.vx < 0 ? 1 : -1;
      const { defense, echoed } = target.defend(from);
      events.push({ type: 'clash', kind: 'ball', victim: target, defense, from, power: 0, x: ball.x, y: ball.y, angle: Math.atan2(ball.vy, ball.vx), echoed });
      if (defense === 'perfect') {
        ally.reflect(ball);
        if (!echoed) skill(target, f);
      } else if (!defense) target.hurt(from);
      else target.player.vx = -from * 70;
    }
    if (hitSelf && f.ally === ally) {
      events.push({ type: 'crumble', x: ally.x });
      f.breakAlly();
    }
  };

  pair.forEach((f, i) => {
    const foe = pair[1 - i]!;
    f.chronos = Math.max(0, f.chronos - dt);
    for (const ally of f.throwers) stepAlly(ally, f, foe);
  });
  return events;
}
