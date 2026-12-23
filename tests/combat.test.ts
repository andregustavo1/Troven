import { describe, expect, it } from 'vitest';
import { Goblin, STATS } from '../src/combat/goblin';
import { Horde, MAX_GOBLINS, type Ground } from '../src/combat/horde';
import { inReach } from '../src/combat/reach';
import { Player } from '../src/player/player';

const DT = 1 / 60;
const FLOOR = 30;
const flat: Ground = { height: () => FLOOR, solid: (_, y) => y < FLOOR, ready: () => true };

function rng(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function setup(ground = flat) {
  const player = new Player();
  Object.assign(player, { x: 0.5, y: FLOOR, z: 0.5, onGround: true });
  const log = { hits: 0, hurt: [] as number[] };
  const horde = new Horde(
    ground,
    { hit: () => log.hits++, playerHurt: (damage) => log.hurt.push(damage) },
    rng(7),
  );
  return { player, horde, log };
}

describe('inReach', () => {
  const from = { x: 0, y: 0, z: 0, facing: 0 };
  it('acerta na frente e perto, não atrás, longe ou noutra altura', () => {
    expect(inReach(from, { x: 0, y: 0, z: 2 }, 3)).toBe(true);
    expect(inReach(from, { x: 1.5, y: 0, z: 1.5 }, 3)).toBe(true);
    expect(inReach(from, { x: 0, y: 0, z: -2 }, 3)).toBe(false);
    expect(inReach(from, { x: 0, y: 0, z: 4 }, 3)).toBe(false);
    expect(inReach(from, { x: 0, y: 3, z: 2 }, 3)).toBe(false);
  });
});

describe('combate', () => {
  it('a espada de madeira derruba o clássico em 4 golpes, um acerto por golpe', () => {
    const { player, horde, log } = setup();
    const goblin = new Goblin('classic', 0.5, FLOOR, 2.5);
    horde.goblins.push(goblin);
    let swings = 0;
    for (let i = 0; i < 600 && !goblin.dead; i++) {
      Object.assign(goblin, { x: 0.5, z: 2.5 });
      player.attack.step(true, DT);
      if (player.attack.landed) swings++;
      horde.step(player, 5, DT);
    }
    expect(goblin.dead).toBe(true);
    expect([swings, log.hits]).toEqual([4, 4]);
    for (let i = 0; i < 120; i++) horde.step(player, 5, DT);
    expect(horde.goblins).not.toContain(goblin);
  });

  it('o goblin persegue, alcança e fere o jogador', () => {
    const { player, horde, log } = setup();
    horde.goblins.push(new Goblin('classic', 0.5, FLOOR, 10.5));
    for (let i = 0; i < 60 * 5; i++) horde.step(player, 5, DT);
    expect(log.hurt.length).toBeGreaterThan(1);
    expect(player.hp).toBe(player.maxHp - log.hurt.reduce((a, b) => a + b));
  });

  it('dá para desviar saindo do alcance enquanto ele arma o golpe', () => {
    const { player, horde, log } = setup();
    const goblin = new Goblin('brute', 0.5, FLOOR, 2.5);
    horde.goblins.push(goblin);
    for (let i = 0; i < 300 && !goblin.attack.active; i++) horde.step(player, 5, DT);
    expect(goblin.attack.active).toBe(true);
    player.z -= 5;
    while (goblin.attack.active) horde.step(player, 5, DT);
    expect(log.hurt).toEqual([]);
  });

  it('o bruto é mais forte que os outros', () => {
    for (const other of [STATS.classic, STATS.scout]) {
      expect(STATS.brute.hp).toBeGreaterThan(other.hp);
      expect(STATS.brute.damage).toBeGreaterThan(other.damage);
    }
  });

  it('o jogador morre, renasce e recupera vida fora de combate', () => {
    const { player } = setup();
    const input = { moveX: 1, moveY: 0, jump: false, attack: true, attackQueued: false };
    player.hurt(500, { x: 5, z: 0 });
    expect([player.hp, player.dead]).toEqual([0, true]);
    player.step(input, 0, flat.solid, DT);
    expect(player.attack.active).toBe(false);
    player.revive();
    expect(player.hp).toBe(player.maxHp);
    player.hurt(10, { x: 5, z: 0 });
    for (let i = 0; i < 60 * 3; i++) player.step(input, 0, flat.solid, DT);
    expect(player.hp).toBe(90);
    for (let i = 0; i < 60 * 10; i++) player.step(input, 0, flat.solid, DT);
    expect(player.hp).toBe(100);
  });
});

describe('arma guardada', () => {
  const idle = { moveX: 0, moveY: 0, jump: false, attack: false, attackQueued: false };
  const wait = (player: Player, seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) player.step(idle, 0, flat.solid, DT);
  };

  it('fica na mão até 2 s depois do último golpe', () => {
    const { player } = setup();
    expect(player.ready).toBe(false);
    player.step({ ...idle, attack: true }, 0, flat.solid, DT);
    while (player.attack.active) player.step(idle, 0, flat.solid, DT);
    wait(player, 1.8);
    expect(player.ready).toBe(true);
    wait(player, 0.4);
    expect(player.ready).toBe(false);
  });

  it('não guarda enquanto um goblin persegue', () => {
    const { player, horde } = setup();
    horde.goblins.push(new Goblin('classic', 0.5, FLOOR, 12.5));
    for (let i = 0; i < 30; i++) horde.step(player, 5, DT);
    expect(player.ready).toBe(true);
    horde.clear();
    wait(player, 2.1);
    expect(player.ready).toBe(false);
  });
});

describe('surgimento', () => {
  it('espalha os três tipos em volta, longe do jogador e até o limite', () => {
    const { player, horde } = setup();
    const kinds = new Set<string>();
    for (let round = 0; round < 5; round++) {
      horde.clear();
      horde.populate(player);
      expect(horde.goblins.length).toBe(MAX_GOBLINS);
      for (const goblin of horde.goblins) {
        kinds.add(goblin.kind);
        expect(Math.hypot(goblin.x - player.x, goblin.z - player.z)).toBeGreaterThan(22);
      }
    }
    expect([...kinds].sort()).toEqual(['brute', 'classic', 'scout']);
    for (let i = 0; i < 60 * 10; i++) horde.step(player, 5, DT);
    expect(horde.goblins.length).toBeLessThanOrEqual(MAX_GOBLINS);
  });

  it('nunca surge na água, dentro de blocos ou em terreno não carregado', () => {
    for (const ground of [
      { ...flat, height: () => 10 },
      { ...flat, solid: () => true },
      { ...flat, ready: () => false },
    ]) {
      const { player, horde } = setup(ground);
      horde.populate(player);
      expect(horde.goblins).toEqual([]);
    }
  });
});
