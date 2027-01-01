import { expect, it } from 'vitest';
import { fade } from '../src/fade';
import { arena, hero, put, someone } from './arena';

it('todo dano, de quem for e do que for, toca a pancada, e ela se ouve da sala inteira', () => {
  for (const how of ['body', 'shot', 'quake', 'burn'] as const) for (const mine of [false, true]) {
    const stage = arena();
    const heard: [string, boolean | undefined][] = [];
    stage.fx = { sound: (name, _x, _y, _v, _r, carries) => { heard.push([name, carries]); }, shake: () => {}, pause: () => {} };
    const who = mine ? hero(stage, 300) : put(stage, someone('lobo'), 300);
    expect(who.take({ from: null, hurt: 0.5, x: 300, y: who.y, angle: 0, push: 50, how, part: 'body' })).toBe('hit');
    expect(heard.filter(([n]) => n === 'hit'), `${how} ${mine}`).toEqual([['hit', true]]);
  }
});
it('quanto mais longe, mais baixo, sem sumir no outro lado da maior sala; os outros sons somem logo', () => {
  const far = [0, 100, 400, 900, 1800].map((d) => fade(d, true));
  far.forEach((v, i) => expect(v).toBeLessThan(i ? far[i - 1]! : 1.01));
  expect(0.55 * far[4]!).toBeGreaterThan(0.06);
  expect([fade(0, false), fade(300, false)]).toEqual([1, 0]);
});
