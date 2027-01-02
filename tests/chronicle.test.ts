import { readFileSync, readdirSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { story } from '../src/diary';
import { SPECIES, KINDS } from '../src/life/species';
import { NAMES } from '../src/names';
import { dawn } from '../src/saved';
import { Chronicle, rare } from '../src/world/chronicle';
import { World } from '../src/world/ecology';
import { DAY } from '../src/world/sky';

describe('o diário do mundo', () => {
  const w = new World(7);
  w.skip(1.2 * DAY);
  it('anota quem morreu, onde e de quê, e fecha a conta do dia', () => {
    const deaths = w.log.events.filter((e) => e[1] === 'morte');
    expect(deaths.length).toBe(w.tally.deaths);
    for (const [, , kind, room, cause] of deaths) { expect(SPECIES).toHaveProperty(kind as string); expect(room).toMatch(/^\w+$/); expect(cause).toBeTruthy(); }
    expect(w.log.days.length).toBeGreaterThan(0);
    expect(w.log.days[0]!.alive).toBeGreaterThan(300);
  });
  it('volta igual do mundo guardado, e mundo sem diário abre do mesmo jeito', () => {
    expect(World.load(w.save())!.log.pack()).toEqual(w.log.pack());
    const old = JSON.parse(w.save());
    delete old.log;
    expect(World.load(JSON.stringify(old))!.log.events).toEqual([]);
  });
  it('não cresce sem fim, e guarda o raro por mais tempo que o comum', () => {
    const c = new Chronicle(0);
    c.note(0, 'extinta', 'bule');
    for (let i = 0; i < 9000; i++) c.note(i, 'morte', 'elo', 'vi1', 'fome', 'common', 3);
    expect(c.events.length).toBeLessThanOrEqual(1500);
    expect(c.events[0]![1]).toBe('extinta');
    expect(c.events.at(-1)![0]).toBeCloseTo(8999 / DAY, 2);
  });
  it('cabe no aparelho, mesmo cheio', () => {
    const c = new Chronicle(0);
    const day = w.log.days.reduce((a, b) => (JSON.stringify(a).length > JSON.stringify(b).length ? a : b));
    for (let i = 0; i < 1500; i++) c.note(i, 'morte', 'guardachuva', 'vi1', 'salamandra', 'common', 30);
    c.days = Array.from({ length: 30 }, () => day);
    expect(JSON.stringify(c.pack()).length).toBeLessThan(230_000);
  });
  it('não conta o que ainda não se descobriu', () => {
    const world = new World(7);
    const hidden = KINDS.filter((k) => k !== 'penguin');
    const all = hidden.map((k) => {
      const line = story(world,[0.1,'morte',k,'pa4','fome','apex',2])!;
      expect(line.faces[0]!.hidden).toBe(true);
      return line.title+' '+line.detail;
    }).join(' ');
    for (const k of hidden) expect(all).not.toContain(NAMES[k]);
    expect(all).toContain('A distant land');
  });
  it('a espécie que se acabou no mundo inteiro aparece pelo nome, e só quando não resta nem um ovo', () => {
    expect(story(new World(7),[0.1,'extinta','bule'])?.title).toBe(NAMES.bule);
    const c = new Chronicle(0);
    const all = [...w.beings.values()].filter((b) => b.died === null);
    const left = all.filter((b) => b.kind !== 'bule');
    const room = (...clutches: { kind: 'bule' }[]) => [{ id: 'vi1', owner: 0, clutches }];
    const lost = () => c.events.filter((e) => e[1] === 'extinta').map((e) => e[2]);
    c.look(0, 7, all, room(), w.stats);
    c.look(DAY, 7, left, room({ kind: 'bule' }), w.stats);
    expect(lost()).toEqual([]);
    c.look(2 * DAY, 7, left, room(), w.stats);
    expect(lost()).toEqual(['bule']);
  });
  it('destaca só o que é raro', () => {
    expect([[1, 'morte', 'alfa', 'vi1', 'eu', 'apex', 9], [1, 'extinta', 'bule'], [1, 'tempo', 'mine', 'quake'], [1, 'tempo', '*', 'eclipse']].every((e) => rare(e as never))).toBe(true);
    expect([[1, 'morte', 'elo', 'vi1', 'fome', 'common', 9], [1, 'tempo', 'mine', 'storm'], [1, 'eu', 'sala', 'vi1']].some((e) => rare(e as never))).toBe(false);
    expect(w.log.events.filter(rare).length).toBeLessThan(w.log.events.length * 0.1);
  });
  it('nenhuma cabeça o lê', () => {
    for (const f of readdirSync('src/life')) expect(readFileSync(`src/life/${f}`, 'utf8'), f).not.toMatch(/chronicle|diary/);
  });
});

describe('a era nova', () => {
  const mem = new Map<string, string>();
  beforeEach(() => {
    mem.clear();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) };
  });
  it('esquece o mundo antigo uma vez só', () => {
    mem.set('troven.mundo', 'antigo');
    expect(dawn()).toBe(true);
    expect(mem.has('troven.mundo')).toBe(false);
    mem.set('troven.mundo', 'novo');
    expect(dawn()).toBe(false);
    expect(mem.get('troven.mundo')).toBe('novo');
  });
  it('quem nunca jogou não perde nada, nem depois', () => {
    expect(dawn()).toBe(false);
    mem.set('troven.mundo', 'primeiro');
    dawn();
    expect(mem.get('troven.mundo')).toBe('primeiro');
  });
});
