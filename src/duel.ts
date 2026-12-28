import type { CombatControls, CombatEvent, Defense } from './combat';
import type { Fighter } from './fighter';
import type { Controls, PlayerEvent } from './player';
import { CHRONOS, type SkillName } from './skills';

export type Buttons = Controls & CombatControls;

/** O que aconteceu num passo do duelo, para a tela e o som. */
export type DuelEvent =
  | { type: 'body'; who: Fighter; event: PlayerEvent }
  | { type: 'bounce'; who: Fighter }
  | { type: 'combat'; who: Fighter; event: CombatEvent }
  /** Um ataque chegou em `victim`, vindo do lado `from`; `defense` nulo é um golpe certeiro. */
  | { type: 'clash'; kind: 'stab' | 'throw' | 'backfire' | 'ball'; victim: Fighter; defense: Defense; from: 1 | -1; power: number; x: number; y: number; angle: number }
  | { type: 'skill'; who: Fighter; skill: SkillName; replaced: number | null }
  | { type: 'toss'; x: number }
  | { type: 'splat'; x: number }
  | { type: 'crumble'; x: number };

/** Avança os dois lutadores com as mesmas regras; nada aqui sabe quem é o jogador. */
export function stepDuel(dt: number, pair: readonly [Fighter, Fighter], buttons: readonly [Buttons, Buttons], width: number): DuelEvent[] {
  const events: DuelEvent[] = [];
  const skill = (who: Fighter, foe: Fighter) => {
    const replaced = who.skill === 'ally' && who.ally ? who.ally.x : null;
    const used = who.useSkill(foe.x, width);
    if (used) events.push({ type: 'skill', who, skill: used, replaced });
  };

  pair.forEach((f, i) => {
    const foe = pair[1 - i]!;
    const time = dt * f.paceAgainst(foe);
    const { player, combat } = f;
    const controls = { ...buttons[i]!, slow: combat.aiming };
    for (const event of player.step(time, controls, 0, width)) events.push({ type: 'body', who: f, event });
    if (f.alive && foe.alive && player.collide(foe.player.body) === 'top') events.push({ type: 'bounce', who: f });

    const targets = [foe.alive ? foe.box : null, foe.ally?.box ?? null];
    const present = targets.filter((t) => t !== null);
    for (const event of combat.step(time, controls, player, width, present)) {
      events.push({ type: 'combat', who: f, event });
      if (event.type === 'backfire') {
        const from = event.angle > -Math.PI / 2 && event.angle < Math.PI / 2 ? -1 : 1;
        f.fall(from);
        events.push({ type: 'clash', kind: 'backfire', victim: f, defense: null, from, power: 1, x: event.x, y: event.y, angle: event.angle });
      }
      if (event.type !== 'hit') continue;
      if (present[event.target] === targets[1]) {
        events.push({ type: 'crumble', x: foe.ally!.x });
        foe.ally = null;
        continue;
      }
      const from = event.kind === 'stab' ? (f.x >= foe.x ? 1 : -1) : Math.cos(event.angle) < 0 ? 1 : -1;
      const defense = foe.combat.defend(foe.player.facing, from);
      events.push({ type: 'clash', kind: event.kind, victim: foe, defense, from, power: event.power, x: event.x, y: event.y, angle: event.angle });
      if (!defense) foe.fall(from);
      else if (defense === 'block') {
        foe.player.vx = -from * 60;
        if (event.kind === 'stab') player.vx = from * 110;
      } else {
        skill(foe, f);
        // O golpe volta para quem o deu: o espeto na hora, o arremesso pelo ar.
        if (event.kind === 'throw') combat.reflect(player, event.x, event.y);
        else {
          const back = -from as 1 | -1;
          f.fall(back);
          events.push({ type: 'clash', kind: 'backfire', victim: f, defense: null, from: back, power: 0, x: player.x, y: player.y - 11, angle: event.angle + Math.PI });
        }
      }
    }
  });

  pair.forEach((f, i) => {
    const foe = pair[1 - i]!;
    f.chronos = Math.max(0, f.chronos - dt);
    const { ally } = f;
    if (!ally) return;
    const { hitEnemy, hitSelf, broken, tossed } = ally.step(dt * (foe.chronos > 0 ? CHRONOS.speed : 1), foe, width);
    if (tossed) events.push({ type: 'toss', x: ally.x });
    for (const ball of broken) if (ball.y > -2) events.push({ type: 'splat', x: ball.x });
    for (const ball of hitEnemy) {
      const from = ball.vx < 0 ? 1 : -1;
      const defense = foe.combat.defend(foe.player.facing, from);
      events.push({ type: 'clash', kind: 'ball', victim: foe, defense, from, power: 0, x: ball.x, y: ball.y, angle: Math.atan2(ball.vy, ball.vx) });
      if (defense === 'perfect') {
        ally.reflect(ball);
        skill(foe, f);
      } else if (!defense) foe.fall(from);
      else foe.player.vx = -from * 70;
    }
    if (hitSelf && f.ally === ally) {
      events.push({ type: 'crumble', x: ally.x });
      f.ally = null;
    }
  });
  return events;
}
