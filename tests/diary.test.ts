import { expect, it } from 'vitest';
import { Diary, story } from '../src/diary';
import { World } from '../src/world/ecology';
import { Chronicle } from '../src/world/chronicle';
import { DAY } from '../src/world/sky';
import { NAMES } from '../src/names';
import { Stage, MUTE } from '../src/life/stage';
import { room, run, hero } from './arena';

it('o exemplar chega a um mundo antigo, abre uma vez e fica mesmo depois da morte', () => {
  const w = new World(11);
  w.log.note(w.time, 'tempo', '*', 'eclipse');
  const old = JSON.parse(w.save());
  delete old.log.book;
  const world = World.load(JSON.stringify(old))!;
  const stage = new Stage(room('ca1'), 200, 7, MUTE);
  const h = hero(stage, 124, 344);
  const book = new Diary(world, h, () => {});
  book.toggle();
  expect(book.opened).toBe(false);
  expect(world.log.pages().at(-1)?.gold).toBe(true);
  expect(book.discover()).toBe(false);
  run(stage, 2, h, { aimY: 1 });
  run(stage, 2, h, { axis: 1, aimX: 1 }, () => book.discover() ? 'chega' : undefined);
  expect(book.opened).toBe(true);
  expect(world.log.unread).toBe(false);
  book.close();
  h.die(null);
  h.rise();
  expect(book.discover()).toBe(false);
  const back = World.load(world.save())!;
  expect(back.log.found).toBe(true);
  expect(back.log.pages()).toEqual(world.log.pages());
  expect(new World(11).log.found).toBe(false);
});

it('o registro técnico nunca vira pista e uma baixa desconhecida não se revela no censo', () => {
  const w = new World(7);
  expect(story(w, [0, 'eu', 'alma', 'skraev'])).toBeNull();
  expect(story(w, [0, 'dono', 'hill', 'vi1', 'penguin'])).toBeNull();
  expect(story(w, [0, 'erro', 'segredo'])).toBeNull();
  expect(story(w, [0, 'morte', 'bule', 'vi1', 'eu', 'common'])).toBeNull();
  expect(story(w, [10, 'tempo', '*', 'eclipse'])).toBeNull();
  expect(story(w, [0, 'extinta', 'skraev'])).toBeNull();
  const line = () => story(w, [0, 'morte', 'skraev', 'vi1', 'bule', 'apex'])!;
  expect(line().faces.map((f) => f.hidden)).toEqual([true, true]);
  w.stats.seen.bule = 1;
  expect(line().detail).toContain(NAMES.bule);
  expect(line().faces.map((f) => f.hidden)).toEqual([true, false]);
});

it('retém os dias dourados além da rotação dos registros e limita cada página a quatro gravuras', () => {
  const w = new World(9),
    c = new Chronicle(0);
  c.observe = () => {};
  c.note(0, 'tempo', '*', 'eclipse');
  for (const kind of ['storm', 'storm', 'flood', 'blizzard', 'drought']) c.note(0, 'tempo', 'hill', kind);
  c.note(0, 'morte', 'skraev', 'vi1', 'eu', 'apex');
  for (let i = 0; i < 1700; i++) c.note(0, 'erro', '...');
  expect(c.events.some((e) => e[1] === 'tempo')).toBe(false);
  for (let i = 1; i <= 36; i++) c.look(i * DAY, 9, [], [], w.stats);
  const pages = c.pages();
  expect(pages).toHaveLength(32);
  expect(pages[0]).toMatchObject({ day: 0, gold: true });
  expect(pages[0]!.lines.map((e) => e[1])).toEqual(['morte', 'tempo', 'tempo', 'tempo']);
  expect(pages[1]!.day).toBe(6);
  const next = new Chronicle(36 * DAY);
  next.unpack(JSON.parse(JSON.stringify(c.pack())));
  expect(next.pages()).toEqual(pages);
  expect(next.unread).toBe(true);
});

it('a maré sozinha não anuncia cheia nem seca', () => {
  const c = new Chronicle(0);
  for (let t = 0; t < DAY / 2; t += 10) c.observe(t, 11);
  expect(c.events.filter((e) => e[3] === 'flood' || e[3] === 'drought')).toEqual([]);
});
