import { describe, expect, it, vi } from 'vitest';
import { MUTE } from '../src/life/stage';
import { arena, hero, put, run, someone, still } from './arena';

describe('uma emissão, uma voz e um círculo', () => {
  it('o gesto que acompanha o toque não emite outro chamado', () => {
    const room = arena();
    const h = hero(room, 300);
    const sound = vi.fn();
    room.fx = { ...MUTE, sound };
    const ring = vi.spyOn(room.dust, 'ring');
    for (const y of [0, -1, 1]) {
      run(room, 0.18, h, { attackPressed: true, attackHeld: true, aimY: y });
      run(room, 0.1, h, { attackHeld: true, aimX: 1 });
      run(room, 0.42, h, { attackReleased: true });
    }
    expect(room.calls.map(c => c.kind)).toEqual(['warning', 'calm']);
    expect(h.stats.voices).toBe(3);
    const voices = sound.mock.calls.filter(c => c[0] === 'nutt');
    expect(voices).toHaveLength(3);
    expect(ring).toHaveBeenCalledTimes(3);
    for (const v of voices) expect(v.slice(3)).toEqual([0.42 * 1.78, 1, false, true]);
    for (const c of ring.mock.calls) expect(c.slice(2)).toEqual([0, '#ffffff', 9, 0.32]);
  });

  it('chamado social, ameaça e dor usam o mesmo som e desenho até quando a cabeça e o corpo falam juntos', () => {
    const room = arena();
    const a = put(room, someone('empilhado'), 300);
    const sound = vi.fn();
    room.fx = { ...MUTE, sound };
    const ring = vi.spyOn(room.dust, 'ring');
    for (const mood of ['greet', 'threat', 'hurt'] as const) {
      room.time += 3;
      a.say(mood);
      a.say('call');
    }
    expect(room.calls).toHaveLength(3);
    expect(sound).toHaveBeenCalledTimes(3);
    expect(ring).toHaveBeenCalledTimes(3);
    for (const v of sound.mock.calls) expect(v).toEqual(['stone', expect.any(Number), expect.any(Number), 0.42, 0.9, false, true]);
    for (const c of ring.mock.calls) expect(c.slice(2)).toEqual([0, '#ffffff', 9, 0.32]);
  });

  it('outra espécie ouve mesmo no mudo, responde e não começa uma corrente de respostas', () => {
    const room = arena();
    const a = put(room, someone('bule'), 300);
    still(a);
    const b = put(room, someone('penguin'), 400);
    b.being.signs.bule = -1; // mundo anterior à 4.0
    const say = vi.spyOn(room, 'call');
    a.say('greet');
    run(room, 3);
    expect(b.mind.tracks.get(a.badge.id)?.beckon).toBeGreaterThan(0);
    expect(say.mock.calls.filter(([c]) => c.kind === 'reply')).toHaveLength(1);
    expect(b.being.signs.bule).toBe(-1);
  });

  it('mesmo no mesmo instante, ouve o vizinho que falou depois da sua vez', () => {
    const room = arena();
    const b = put(room, someone('penguin'), 300);
    const a = put(room, someone('empilhado'), 430);
    b.mind.think(room, 0.2);
    a.say('greet');
    room.time += 0.2;
    b.mind.think(room, 0.2);
    const t = b.mind.know(a);
    expect(t.beckon).toBeGreaterThan(0.4);
    const before = t.beckon;
    room.time += 0.2;
    b.mind.think(room, 0.2);
    expect(t.beckon).toBeLessThan(before);
  });
});
