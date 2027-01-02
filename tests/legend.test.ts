import { describe, expect, it } from 'vitest';
import { tapBag } from '../src/bag';
import { Game, STEP } from '../src/game';
import { material, precious } from '../src/items';
import { leftovers, suffer } from '../src/life/blows';
import { lanceHurt } from '../src/life/folk';
import { APEXES, SPECIES } from '../src/life/species';
import { spearPixels } from '../src/materials';
import { accepts, edgeOf, keyOf, origins } from '../src/relics';
import { World } from '../src/world/ecology';
import { arena, corners, hero, put, run, someone, still } from './arena';

describe('a herança dos apex', () => {
  it('cada origem deixa uma de cada peça, uma alma, e nunca uma segunda lança do rei', () => {
    expect([...origins].sort()).toEqual([...Object.keys(APEXES), 'penguin'].sort());
    for (const k of origins) {
      const b = someone(k, { rank: k === 'penguin' ? 'king' : 'apex' });
      if (k === 'penguin') b.spear = { shaft: 'rei', tip: 'rei' };
      const loot = leftovers(b, () => 0.2).filter(precious);
      expect(loot).toEqual([{ type: 'soul', of: k }, { type: 'raw', of: keyOf(k,'shaft') }, { type: 'raw', of: keyOf(k,'tip') }]);
    }
  });
  it('todas as combinações têm desenho, peso e ponta, as duas ordens rejeitam mistura comum', () => {
    for (const a of origins) for (const b of origins) {
      const s = material(keyOf(a,'shaft')), t = material(keyOf(b,'tip'));
      expect(accepts('shaft', s.key, t.key)).toBe(true);
      expect(accepts('tip', t.key, s.key)).toBe(true);
      expect(accepts('shaft', s.key, 'osso')).toBe(false);
      expect(accepts('tip', 'ferro', s.key)).toBe(false);
      const pts = spearPixels(s,t,0.4,0.15);
      expect(pts.length).toBeGreaterThan(70);
      expect(pts.every(([x,y,c]) => Number.isFinite(x+y) && /^#[0-9a-f]{6}$/i.test(c))).toBe(true);
    }
  });
});

describe('no impacto', () => {
  it('dobro exato com o mesmo cabo, até em ponto fraco e em movimento', () => {
    const s = arena(), h = hero(s,200), a = put(s, someone('urso'), 340);
    a.body.vx = -32;
    for (const of of origins) {
      const shaft = keyOf(of,'shaft'), tip = keyOf(of,'tip'), d = material(shaft).density;
      for (const weak of [true,false]) {
        const hit = (shaft: string) => lanceHurt(h.being, 160, a, 0.3, weak, d, { shaft, tip });
        expect(hit(shaft)).toBeCloseTo(hit('madeira') * 2);
      }
    }
  });
  it('cortar desgasta mais a parte sem mudar a vida e esmagar dá mais impulso e atordoa', () => {
    const a = someone('urso'), b = structuredClone(a);
    suffer(a, 0.25, 'leg', Math.random, 'cut');
    suffer(b, 0.25, 'leg', Math.random, 'crush');
    expect(a.limbs.leg!).toBeGreaterThan(b.limbs.leg!);
    expect(a.life).toBe(b.life);
    const st = arena();
    const hit = (k: string) => {
      const animal = put(st, someone('urso'), 400);
      animal.take({ from: null, hurt: 9, how: 'spear', x: 400, y: animal.y, push: 80, angle: 0, part: 'body', edge: edgeOf(k) });
      return animal;
    };
    const cut = hit('ferro'), smash = hit('pedra');
    expect(smash.vx).toBeGreaterThan(cut.vx);
    expect(smash.stunned).toBe(true);
    expect(cut.stunned).toBe(false);
  });
  it.each([true,false])('a haste fisga e se solta, a original existe uma vez (eco %s)', echo => {
    const stage = arena(), h = hero(stage,230);
    const a = put(stage, someone('urso'),320);
    still(a);
    h.being.souls = echo ? ['zagaia','skraev'] : ['skraev'];
    const spear = { shaft:'madeira', tip:'osso' };
    h.equip(spear,230,h.y,0);
    run(stage,0.6,h,{attackPressed:true,attackHeld:true,aimX:1});
    run(stage,0.35,h,{attackReleased:true,aimX:1},()=>h.stats.hits ? 'chega' : undefined);
    expect(h.stats.hits).toBe(1);
    expect(h.gifts.slow).toBeGreaterThan(0);
    expect(a.being.snaggedUntil!).toBeGreaterThan(stage.time);
    expect(h.being.spear).toEqual(echo ? spear : null);
    expect(h.combat.owned).toBe(echo);
    expect(stage.things.filter(t => t.pin)).toHaveLength(echo ? 0 : 1);
    expect(h.astray).toBeFalsy();
    run(stage,2.9,h);
    expect(h.gifts.slow).toBe(0);
    expect(h['echoes']).toHaveLength(0);
    expect(stage.things.filter(t => t.item.type === 'spear')).toHaveLength(echo ? 0 : 1);
    expect(stage.things.some(t => t.pin)).toBe(false);
  });
  it('vários arremessos errados deixam só a original', () => {
    const stage = arena(), h = hero(stage,230,undefined,true);
    h.being.souls = ['zagaia'];
    for (let i=0;i<3;i++) {
      run(stage,0.25,h,{attackPressed:true,attackHeld:true,aimX:1});
      run(stage,0.025,h,{attackReleased:true,aimX:1});
      expect(h.combat.armed).toBe(true);
    }
    expect(h.stats.throws).toBe(3);
    expect(h['echoes'].length).toBeGreaterThan(1);
    run(stage,3.5,h);
    expect(stage.things).toHaveLength(0);
    expect(h['echoes']).toHaveLength(0);
  });
});

describe('almas consumidas', () => {
  it('o mesmo botão consome, abre a coleção paginada e mantém todas depois da morte', () => {
    const stage = arena(), h = hero(stage,200);
    const view = { width: 422, height: 195, scale: 2, safe:{left:0,right:0,top:0,bottom:0} };
    expect(tapBag(view,h,373,15)).toBe(false);
    for (const of of origins) {
      h.being.carry = {type:'soul',of};
      run(stage,0.03,h,{attackPressed:true,attackHeld:true});
      run(stage,0.03,h,{attackReleased:true});
      expect(h.being.carry?.type).toBe("soul");
      run(stage,4.1,h);
      expect(h.being.carry).toBeNull();
    }
    expect(tapBag(view,h,373,15)).toBe(true);
    expect(h.album).toBe(true);
    tapBag(view,h,300,70);
    expect(h.page).toBe(1);
    tapBag(view,h,30,100);
    expect(h.album).toBe(false);
    h.die(null); h.rise();
    expect(h.being.souls).toEqual(origins);
    expect(stage.things.filter(t=>t.item.type==='soul')).toHaveLength(0);
    expect(h.being.rank).toBe('common');
  });
  it('o tempo do mundo acompanha o efeito e a coleção acompanha o save', () => {
    const w = new World(7), g = new Game(w);
    g.hero.being.souls = [...origins];
    g.hero.gifts.hit(g.hero);
    const t0 = g.stage.time;
    g.step();
    expect(g.stage.time - t0).toBeGreaterThan(0);
    expect(g.stage.time - t0).toBeLessThan(STEP * 0.5);
    expect(w.time).toBe(g.stage.time);
    const back = World.load(w.save())!;
    expect(back.beings.get(w.hero)!.souls).toEqual(origins);
    expect([...back.beings.values()].filter(b => b.souls?.length)).toHaveLength(1);
  });
  it.each(['penguin','urso'] as const)('%s saúda, recua da mira e não revida nem golpe recebido', kind => {
    const stage = arena(), h = hero(stage,260), a = put(stage,someone(kind),330);
    corners(stage);
    h.being.souls = ['ursorei','penguin','alfa'];
    a.body.facing = -1;
    const m = a.mind;
    for (let i=0;i<5;i++) { stage.time += 0.2; m.think(stage,0.2); }
    expect(m.intent.act).toBe('greet');
    expect(h.rules('magma')).toBe(false);
    h.equip({shaft:'madeira',tip:'osso'},260,h.y,0);
    run(stage,0.62,h,{attackPressed:true, attackHeld:true,aimX:1});
    expect(m.intent.act).toBe('flee');
    m.struck(h,0.3,stage.time);
    run(stage,2,h);
    expect(m.intent.act).toBe('flee');
    expect(a.swing).toBeFalsy();
    expect(stage.targets(a,{x0:0,x1:500,y0:-500,y1:500}).whose.includes(h)).toBe(false);
    expect(h.take({from:a,hurt:20,x:h.x,y:h.y,angle:0,push:40,how:'body'})).toBe('miss');
  });
});

describe('a quinta era', () => {
  it('interromper no último instante deixa a alma intacta', () => {
    const s=arena(), h=hero(s,220);
    h.being.carry = {type:'soul',of:'alfa'};
    expect(h.gifts.consume()).toBe(true);
    run(s,3.92,h);
    h.take({from:null,hurt:0.2,x:h.x,y:h.y,angle:0,push:1,how:'body'});
    run(s,0.3,h);
    expect(h.being.carry).toEqual({type:'soul',of:'alfa'});
    expect(h.gifts.has('alfa')).toBe(false);
    expect(h.gifts.busy).toBe(false);
  });
  it('uma defesa por combate, incluindo contatos simultâneos e repetidos', () => {
    const s=arena(), h=hero(s,220);
    h.being.souls=['espiral'];
    const blow={from:null,hurt:0.2,x:h.x,y:h.y,angle:0,push:10,how:'body' as const,source:{}};
    h.take({...blow,how:'burn'});
    h.take({...blow,hurt:0});
    const before=h.being.life;
    expect(h.take(blow)).toBe('miss');
    expect(h.take({...blow,source:{}})).toBe('miss');
    run(s,0.12,h);
    expect(h.take(blow)).toBe('miss');
    expect(h.being.life).toBe(before);
    expect(h.take({...blow,source:{}})).toBe('hit');
    run(s,4.2,h);
    expect(h.take({...blow,source:{}})).toBe('miss');
  });
  it('a pressão depende da postura e se dissipa', () => {
    const s=arena(), h=hero(s,220), a=put(s,someone('caveira'),320);
    still(a);
    h.equip({shaft:'ferro',tip:'pedra'},220,h.y,0);
    run(s,0.3,h);
    expect(h.being.weakness ?? 0).toBe(0);
    run(s,1.65,h,{attackPressed:true,attackHeld:true,aimX:1});
    expect(h.being.weakness).toBeGreaterThan(0.8);
    h.player.x=60;
    run(s,1,h);
    expect(h.being.weakness).toBe(0);
  });
  it('as duas descobertas continuam únicas ao voltar ao mundo', () => {
    const w=new World(18);
    const check=(world:World) => {
      world['reveal'](1,'pi5','shaft:aurum');
      world['reveal'](2,'ab6','tip:aurum');
      const items = [...world.fields.values()].flatMap(f=>f.things).filter(t=>t.item.type==='raw' && t.item.of.endsWith(':aurum'));
      expect(items).toHaveLength(2);
      expect(items.every(t=>t.still && precious(t.item))).toBe(true);
    };
    check(w);
    check(World.load(w.save())!);
    for (const id of ['te1','te2']) expect(w.field(id).things).toHaveLength(0);
    const exits=(id:string)=>w.field(id).reachable(hLegs).map(q=>q.to);
    const hLegs=SPECIES.penguin.legs;
    for(const [a,b] of [['vi1','ca1'],['ca1','ca2'],['ca2','te1'],['te1','te2']] as const){
      expect(exits(a)).toContain(b);
      expect(exits(b)).toContain(a);
    }
  });
  it('os reflexos funcionam isolados e com todas as heranças', () => {
    for (const of of ['alfa','ursorei','eclipse','fenix','torre','penguin','cebola','mato','semrosto','fardo','leviata','nocego'] as const) {
      for (const together of [false,true]) {
        const s=arena(), h=hero(s,200);
        h.being.souls=together?[...origins]:[of];
        const p=h.player;
        const count=()=>s.shots.list.length;
        switch(of){
          case 'alfa': h.gifts.voice(); expect(count()).toBeGreaterThan(0); break;
          case 'ursorei': h.gifts.body('pounce'); expect(count()).toBeGreaterThan(0); break;
          case 'eclipse': h.gifts.body('wallJump'); expect(count()).toBeGreaterThan(0); break;
          case 'fenix': h.being.life=0; h.gifts.rebirth(); expect(h.being.life).toBe(h.full); break;
          case 'torre':
          case 'semrosto':
          case 'mato': {
            const t=s.drop({type:'resin'},260,h.foot,0,0);
            run(s,0.4,h,{jumpPressed:true,jumpHeld:true,aimY:1});
            if(of==='mato') expect(t.x).toBeLessThan(240);
            if(of==='semrosto') expect(h.hidden).toBe(1);
            if(of==='torre') expect(h.take({from:null,hurt:1,x:200,y:h.y,angle:0,push:40,how:'shot'})).toBe('parry');
            break;
          }
          case 'penguin': p.grounded=false; h.gifts.tick(0.01,{...h.pad,jumpPressed:true}); expect(p.vy).toBeLessThan(-200); break;
          case 'nocego': h.gifts.voice(); expect(h.gifts['vision']).toBeGreaterThan(1); break;
          case 'leviata': p.swimming=true; p.air=0.2; h.gifts.tick(0.01,{...h.pad,jumpHeld:true,aimX:1}); expect(p.vx).toBeGreaterThan(240); break;
          case 'cebola': {
            p.knock(-120,-45,1);
            h.gifts.tick(0.01,{...h.pad,jumpPressed:true});
            expect(p.stun).toBe(0);
            expect(count()).toBe(8);
            break;
          }
          case 'fardo':
            s.rest({type:'spear',shaft:'osso',tip:'osso'},310,h.foot,0,h.being.id);
            h.gifts.voice();
            expect(h.being.spear?.tip).toBe('osso');
        }
      }
    }
  });
  it.each(['verme','coral','colosso'] as const)('impacto de %s', of=>{
    const s=arena(), h=hero(s,220), a=put(s,someone('urso'),250);
    h.being.souls=[of];
    const before=a.being.life;
    a.body.mode=of==='coral'?'swim':'ground';
    h.player.impact=300;
    h.gifts.body(of==='verme'?'slide':of==='coral'?'stroke':'land');
    expect(a.being.life).toBeLessThan(before);
  });
});
