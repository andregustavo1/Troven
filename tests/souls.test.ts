import { describe, expect, it } from 'vitest';
import { Game } from '../src/game';
import { tapAlbum } from '../src/album';
import { feel } from '../src/life/being';
import { origins } from '../src/relics';
import { World } from '../src/world/ecology';
import { DAY } from '../src/world/sky';
import { arena, hero, put, run, someone, still } from './arena';

const view = { width: 422, height: 195, scale: 2, safe: { left: 0, right: 0, top: 0, bottom: 0 } };
const fatal = { from: null, hurt: 500, x: 200, y: 150, angle: 0, push: 0, how: 'body' as const };

describe('álbum', () => {
  it('migra o mundo anterior uma vez e guarda até a escolha de apagar tudo', () => {
    const w = new World(14);
    new Game(w).hero.being.souls = [...origins];
    const back = World.load(w.save())!;
    const h = new Game(back).hero;
    expect(h.gifts.active).toEqual(origins.slice(-3));
    expect(h.gifts.toggle(origins[0]!)).toBe(false);
    for (const k of origins.slice(-3)) expect(h.gifts.toggle(k)).toBe(true);
    expect(World.load(back.save())!.beings.get(w.hero)!.litSouls).toEqual([]);
    expect(h.rules('penguin')).toBe(true);
    expect(h.rules('urso')).toBe(true);
  });
  it('mantém as escolhas entre páginas, após morrer e durante uma perseguição', () => {
    const s = arena(),
      h = hero(s, 200);
    h.being.souls = [...origins];
    h.album = true;
    tapAlbum(view, h, 60, 51);
    expect(h.gifts.active).toEqual(origins.slice(-3));
    tapAlbum(view, h, 189, 143);
    tapAlbum(view, h, 60, 51);
    const chosen = [...origins.slice(-2), origins[0]];
    expect(h.gifts.active).toEqual(chosen);
    tapAlbum(view, h, 350, 145);
    expect(h.page).toBe(1);
    const a = put(s, someone('urso'), 300);
    s.fought(a, h);
    expect(h.gifts.toggle(origins[0]!)).toBe(false);
    h.die(null);
    h.rise();
    expect(h.gifts.active).toEqual(chosen);
  });
  it('não provoca nem ataca ao chamar ou se abaixar, com qualquer trio', () => {
    const s = arena(),
      h = hero(s, 200),
      a = put(s, someone('lobo'), 224);
    still(a);
    const hp = a.being.life;
    h.being.souls = [...origins];
    for (let i = 0; i < origins.length; i++)
      for (let j = i + 1; j < origins.length; j++)
        for (let k = j + 1; k < origins.length; k++) {
          h.being.litSouls = [origins[i]!, origins[j]!, origins[k]!];
          h.gifts.voice();
          h.player.duck = 0;
          h.gifts.tick(1 / 120, h.pad);
        }
    expect(a.being.life).toBe(hp);
    expect(a.stunned).toBe(false);
    expect(s.shots.list).toHaveLength(0);
  });
});

describe('cinzas', () => {
  it('salva uma vez e recarrega ao amanhecer, mesmo trocando e reabrindo', () => {
    const w = new World(11),
      h = new Game(w).hero;
    h.being.souls = ['fenix'];
    h.take(fatal);
    expect(h.being.life).toBe(h.full);
    expect(h.gifts.blaze).toBe(1);
    expect(h.stage.shots.list.length).toBe(16);
    const back = new Game(World.load(w.save())!).hero;
    expect(back.gifts.ashes).toBe(true);
    back.stage.time += 13;
    expect(back.gifts.blaze).toBe(0);
    expect(back.gifts.toggle('fenix')).toBe(true);
    expect(back.gifts.toggle('fenix')).toBe(true);
    back.stage.time = DAY * 1.03;
    expect(back.gifts.ashes).toBe(true);
    back.take(fatal);
    expect(back.dead).toBe(true);
    back.rise();
    expect(back.gifts.ashes).toBe(true);
    back.stage.time = DAY * 1.31;
    expect(back.gifts.ashes).toBe(false);
    back.being.life = 0;
    back.gifts.rebirth();
    expect(back.being.life).toBe(back.full);
  });
  it.each(['burn', 'drown', 'body'] as const)('não salva de %s se for do ambiente ou estiver apagada', (how) => {
    const h = hero(arena(), 200);
    h.being.souls = ['fenix'];
    if (how === 'body') h.being.litSouls = [];
    h.take({ ...fatal, how });
    expect(h.dead).toBe(true);
    expect(h.being.ashes).toBeUndefined();
  });
  it('não atinge um amigo no caminho', () => {
    const s = arena(),
      h = hero(s, 200),
      a = put(s, someone('lobo'), 226);
    still(a);
    feel(a.being, h.badge.id, { like: 1 }, s.time);
    const hp = a.being.life;
    h.being.souls = ['fenix'];
    h.take(fatal);
    run(s, 0.25, h);
    expect(a.being.life).toBe(hp);
  });
});

describe('heranças', () => {
  for (const of of origins)
    it(of, () => {
      for (const alone of [true, false]) {
        const s = arena(),
          h = hero(s, 200),
          a = put(s, someone('lobo'), 229);
        still(a);
        h.being.souls = [...origins];
        h.being.litSouls = alone ? [of] : [of, ...origins.filter((k) => k !== of && ['skraev', 'espiral', 'zagaia'].includes(k)).slice(0, 2)];
        const p = h.player,
          hp = a.being.life,
          tick = () => h.gifts.tick(0.02, h.pad);
        s.fought(h, a);
        switch (of) {
          case 'alfa':
            h.equip({ shaft: 'ferro', tip: 'pedra' }, 200, h.y, 0);
            run(s, 0.9, h, { attackPressed: true, attackHeld: true, aimX: 1 });
            expect(a.being.life).toBeLessThan(hp);
            break;
          case 'ursorei':
            h.gifts.body('pounce');
            expect(a.stunned).toBe(true);
            break;
          case 'eclipse':
            Object.defineProperty(a, 'striking', { value: 'act', configurable: true });
            tick();
            Object.defineProperty(a, 'striking', { value: null });
            tick();
            expect(a.being.life).toBeLessThan(hp);
            break;
          case 'fenix':
            h.being.life = 0;
            h.gifts.rebirth();
            expect(h.being.life).toBe(h.full);
            break;
          case 'torre':
            expect(h.take({ ...fatal, how: 'shot' })).toBe('parry');
            break;
          case 'semrosto':
            p.duck = 0;
            tick();
            expect(h.hidden).toBe(1);
            p.duck = -1;
            expect(h.gifts.force(a)).toBeGreaterThan(1);
            break;
          case 'mato': {
            const t = s.drop({ type: 'resin' }, 260, h.foot, 0, 0);
            h.gifts.sheath();
            tick();
            expect(t.x).toBeLessThan(260);
            expect(a.stunned).toBe(true);
            break;
          }
          case 'penguin':
            p.grounded = false;
            h.gifts.tick(0.01, { ...h.pad, jumpPressed: true });
            expect(p.vy).toBeLessThan(-200);
            break;
          case 'nocego':
            h.gifts.voice();
            h.gifts.tick(0.25, h.pad);
            expect(h.gifts.located(a)).toBe(true);
            break;
          case 'leviata':
            p.swimming = true;
            p.air = 0.2;
            h.gifts.tick(0.01, { ...h.pad, jumpHeld: true, aimX: 1 });
            expect(p.vx).toBeGreaterThan(240);
            p.swimming = false;
            Object.defineProperty(a, 'striking', { value: 'warn' });
            h.gifts.tick(0.01, { ...h.pad, axis: -1 });
            expect(a.being.life).toBeLessThan(hp);
            break;
          case 'cebola':
            p.knock(-120, -45, 1);
            h.gifts.tick(0.01, { ...h.pad, jumpPressed: true });
            expect(p.stun).toBe(0);
            expect(h.gifts.defend(fatal)).toBe('miss');
            break;
          case 'fardo':
            s.rest({ type: 'spear', shaft: 'osso', tip: 'osso' }, 310, h.foot, 0, h.being.id).age = 1;
            tick();
            expect(h.being.spear?.tip).toBe('osso');
            expect(a.being.life).toBeLessThan(hp);
            break;
          case 'verme':
            h.gifts.body('slide');
            tick();
            expect(a.being.life).toBeLessThan(hp);
            break;
          case 'coral':
            h.gifts.pierced(a, 3);
            a.body.x += 26;
            tick();
            expect(a.being.life).toBeLessThan(hp);
            break;
          case 'colosso':
            p.x = a.x;
            p.y -= 55;
            p.grounded = false;
            p.vy = 180;
            tick();
            expect(a.being.life).toBeLessThan(hp);
            expect(p.vy).toBeLessThan(0);
            break;
          case 'skraev':
            h.gifts.hit(a);
            expect(h.gifts.slow).toBeGreaterThan(0);
            break;
          case 'espiral':
            expect(h.take(fatal)).toBe('miss');
            break;
          case 'caveira':
            run(s, 0.2, h);
            expect(a.being.weakness).toBeGreaterThan(0);
            break;
          case 'zagaia':
            h.equip({ shaft: 'ferro', tip: 'pedra' }, 200, h.y, 0);
            run(s, 0.65, h, { attackPressed: true, attackHeld: true, aimX: 1 });
            run(s, 0.1, h, { attackReleased: true, aimX: 1 });
            expect(h.being.spear?.tip).toBe('pedra');
            break;
        }
      }
    });
});
