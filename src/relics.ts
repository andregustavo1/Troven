import type { ApexKind, Kind } from './life/species';
import { MATERIALS, type Head, type Material } from './materials';
import { SOULS } from './souls';

export type Origin = ApexKind | 'penguin';
export type Edge = 'cut' | 'crush' | 'hook';
type Side = 'shaft' | 'tip';
type Design = readonly [weight: number, edge: Edge, stem: string, point: string, verse: string];

/** Um par por origem. A inscrição só aparece depois que a alma é consumida. */
export const DESIGNS: Record<Origin, Design> = {
  coral:    [1.10, 'hook',  'Reef branch', 'Tide crown', 'The reef remembers.'],
  mato:     [1.00, 'hook',  'Heartwood', 'Briar', 'Roots in the rain.'],
  cebola:   [0.90, 'crush', 'Violet reed', 'Pearl bulb', 'Layer upon layer.'],
  fardo:    [1.40, 'crush', 'Amber spine', 'Old knuckle', 'A road without end.'],
  colosso:  [1.50, 'crush', 'Glacier core', 'Blue monolith', 'Mountains kneel.'],
  caveira:  [0.95, 'hook',  'Ivory flute', 'Hollow fang', 'An unfinished song.'],
  semrosto: [0.80, 'cut',   'Pale thread', 'Blank mask', 'No name remains.'],
  fenix:    [0.75, 'cut',   'Ember quill', 'Sun feather', 'Ashes dream.'],
  espiral:  [1.15, 'hook',  'Sea glass', 'Nautilus', 'A circle unbroken.'],
  ursorei:  [1.45, 'crush', 'Polar bone', 'North star', 'Winter has a heart.'],
  zagaia:   [1.00, 'cut',   'War braid', 'Red needle', 'An oath unspent.'],
  skraev:   [0.85, 'hook',  'Moon quill', 'Frost talon', 'A sky of glass.'],
  alfa:     [1.30, 'cut',   'Dragon vein', 'Scarlet wing', 'The first flame.'],
  leviata:  [1.25, 'hook',  'Trench rib', 'Abyss tooth', 'Below the last star.'],
  verme:    [1.20, 'hook',  'Dune spine', 'Sand maw', 'The earth listens.'],
  torre:    [1.50, 'crush', 'Spire', 'Keystone', 'The bell is silent.'],
  eclipse:  [1.05, 'cut',   'Dusk ray', 'Black sun', 'Night wears a halo.'],
  penguin:  [1.55, 'cut',   'Royal staff', 'Royal crest', 'A small, warm light.'],
  nocego:   [0.70, 'crush', 'Night cord', 'Braided knot', 'Lost in the hush.'],
};

const COMMON: Record<string, Edge> = {
  espeto: 'cut', bambu: 'cut', fenix: 'cut', espinha: 'hook', gelo: 'cut', osso: 'hook', chifre: 'hook',
  madeira: 'cut', ametista: 'crush', coral: 'hook', concha: 'hook', pedra: 'crush', pyro: 'crush',
  obsidiana: 'cut', diamante: 'cut', ferro: 'cut', ouro: 'crush', meteorito: 'crush', rei: 'cut',
};
export const keyOf = (of: Kind, side: Side) => side + ':' + of;
export const origins = Object.keys(DESIGNS) as Origin[];
export const relics = new Map<string, { of: Source; edge: Edge; side: Side; material: Material }>();
export const edgeOf = (key: string): Edge => {
  const part = relics.get(key);
  return part ? part.edge : COMMON[key] ?? 'cut';
};
export const legendary = (key: string) => key === 'rei' || relics.has(key);
export const multiplier = (key: string, density: number) =>
  (legendary(key) ? 2 : 1) * (1 + Math.max(0, Math.min(0.08, (density - 1) * 0.16)));
export const snag = (hurt: number) => Math.min(3.8, Math.max(0.35, hurt * 0.72));
export function accepts(side: Side, key: string, other: string | null) {
  const part = relics.get(key);
  return (!part || part.side === side) && (!other || legendary(other) === legendary(key));
}

/** Perfil de cada lâmina em meios pixels espelhados. O chanfro e o veio
 * seguem o contorno quando a arma gira. Os vazios são vazios de verdade. */
const carvings = {
  coral:    ['2221234322332222332111','wbbabA','A pearl grew around a broken hook.'],
  mato:     ['2212345322344322322111','acabaA','The last green shoot grew through a snare.'],
  cebola:   ['2121234566556665544322','bAcabaw','A sleeping seed behind seven doors.'],
  fardo:    ['2211223444544566665553','wwababoo','A caravan carved its route in amber.'],
  colosso:  ['2211123555566665555444','cobbAbo','A city waits below the ice.'],
  caveira:  ['2212345555433222222111','cococbb','A whistle with the last note missing.'],
  semrosto: ['2111223445555544433211','bcbcooo','A mask polished until the eyes were gone.'],
  fenix:    ['2223344556556655443321','baAbwc','One blue tear survived the pyre.'],
  espiral:  ['2121234556665543322211','coAbcba','The tide turned back inside a shell.'],
  ursorei:  ['2221233455665554443322','abbwccb','Four winters scratched into a crown.'],
  zagaia:   ['2221222223333322221111','wawobo','The red cord binds two broken swords.'],
  skraev:   ['2221223445555544322111','bocbA','A claw caught the moon as it fell.'],
  alfa:     ['2212335546544443322211','oaabAao','A wing torn on the first mountain.'],
  leviata:  ['2211222322233322222111','oAooabb','The light at the end of a drowned road.'],
  verme:    ['2121223344555554433211','woabbao','Teeth from beneath the oldest dune.'],
  torre:    ['2121223344555555554444','bbocwo','The gate fell. Its bell still swings.'],
  eclipse:  ['2221234556665543322211','Accoooc','A day trapped in the rim of night.'],
  penguin:  ['','', 'The ruby has watched every coronation.'],
  nocego:   ['2221223345555566655432','aAcbo','Twin wings guarding a single echo.'],
  aurum:    ['2121222344544433322211','wcaAob','The last ray before the sky went dark.'],
} as const;
type Source = keyof typeof carvings;
const gold = '#ffcd61', white = '#fff5cf';
const sun = ['#642a19','#bb7122',gold,white] as const;
export const hue = (of: Source) => of === 'aurum' ? sun : SOULS[of]!.ramp;
function crest(of: Source): Head {
  const [dark, mid, bright, hot] = hue(of);
  const { sin, abs, PI, hypot, floor } = Math;
  if (of === 'penguin') {
    const old = MATERIALS.find(m => m.key === 'rei')!.head;
    return { ...old, shape: (a,o,s,t) => old.shape(a > 23 ? 23 + (a-23)*0.695 : a,o,s,t) };
  }
  const widths = Array.from(carvings[of][0], Number);
  const pendant = of === 'torre' ? 'a/a/aba/bcb/aaa/.c' : of === 'zagaia' ? 'ba/ab/ba/a.b/a..b/...a' :
    of === 'caveira' ? 'a/a/.a/bcb/b.b' : of === 'leviata' ? 'a/a/a/a/bcb/.c' : '';
  return {
    from: 19, slim: 1,
    charm: pendant ? {at:17, rows:pendant.split('/'), colors:{a:mid,b:bright,c:hot}} : undefined,
    shape(a,o,s,t) {
      const x = a - 17.5, i = floor(x);
      if (x < -6 || x >= 22) return;
      const r = hypot(x-10,s), up = s < 0;
      const glint = sin((x/22-t)*2*PI) > 0.97;
      const facet = up ? hot : bright;
      const line = (y:number,w=0.85) => abs(o-y)<w;
      let w:number = widths[i] ?? 0;
      switch(of) {
        case 'fenix':
          if (x < 1 && o < 2 && x > -4) return up ? gold : '#cd3826';
          if (x < 0) return;
          if (hypot(x-5,s)<2.15) return hypot(x-5.4,s+0.55)<1 ? '#b8ffff' : '#008eaa';
          if (o<0.94) return white;
          if (o > w || o>1.7 && (x+o*1.35+(up?0:2))%5 < 1.1) return;
          return o>w-1.25 ? '#ef3422' : glint ? white : up ? '#ffcf36' : '#ff741e';
        case 'coral':
          if (x>2 && x<15 && line(6-(x-2)%6*0.83)) return facet;
          if (hypot(x-9,s)<1.7) return white;
          break;
        case 'mato':
          if (x<16 && x>-2 && line(3+2.5*sin(x*0.68+(up?0:PI)))) return up ? bright : gold;
          if (x>3 && o>1 && (x+o)%6 < 1.3) return;
          break;
        case 'cebola':
          if (x>3 && o<w) return r<2 ? white : (hypot((x-14)*0.75,s)+t)%2.9 < 1 ? facet : mid;
          break;
        case 'fardo':
          if (x>5 && x<20 && o<w && (x+floor(s/2))%5 < 1.2) return gold;
          if (x>14 && x<20 && o>3 && i%3===0) return;
          break;
        case 'colosso':
          if (x>3 && x<18 && line(6-(x%5)*0.6)) return hot;
          if (o<w && abs(x-12+Math.round(s*0.5))<0.65) return '#284672';
          break;
        case 'caveira':
          if (hypot(x-6,o-2)<1.65) return '#25172d';
          if (x>9 && x<16 && line((16-x)*0.85,1.1)) return facet;
          break;
        case 'semrosto':
          if (x>5 && x<16 && o<1.3) return glint ? hot : '#161326';
          if (x>5 && x<16 && line(6.8,0.55)) return bright;
          break;
        case 'espiral':
          if (r<6) return r<1.4 ? white : (r+7+Math.atan2(s,x-10)/PI*1.35)%2.7 < 1 ? hot : dark;
          if (x>12 && x<18 && line(18-x)) return gold;
          break;
        case 'ursorei':
          if (x>9 && x<20 && line(6.7-abs(x-14)*0.75)) return white;
          if (x>5 && x<19 && o<w && i%3===0) return up ? white : gold;
          break;
        case 'zagaia':
          if (x>-5 && x<10 && line(1.8+(x+5)*0.29)) return up ? white : gold;
          if (x>4 && o<1) return '#ff3940';
          break;
        case 'skraev':
          if (x>3 && x<17 && hypot(x-10,s+1.5)<4.2) return o<0.65 ? '#9bedff' : undefined;
          if (x>1 && x<13 && line(6-(x-1)*0.43)) return white;
          break;
        case 'alfa':
          if (x>-5 && x<16 && line(7-(x+5)*0.3)) return facet;
          if (x>2 && o>1 && (x+o*0.8)%4<1.3) return '#ff7532';
          break;
        case 'leviata':
          if (x>0 && x<17 && line(5.6-x*0.25+sin(x*0.6),1)) return x<3 ? hot : mid;
          if (x>7 && o<1) return glint ? white : '#6ffffb';
          break;
        case 'verme':
          if (x>5 && x<19 && o<3) return o<(i%3===0?1:2.4) ? '#2b1218' : white;
          if (x>3 && x<16 && line(6-(x%4))) return gold;
          break;
        case 'torre':
          if (x>8 && o<2 && x<16) return x<10 ? dark : gold;
          if (x>18 && o>1 && o<3) return;
          if (x>6 && x<17 && o>4 && o<7 && i%4<2) return facet;
          break;
        case 'eclipse':
          if (r<6.1) return r>4.4 ? glint ? white : gold : '#160e28';
          if (x>2 && x<17 && line(abs(x-10),0.65)) return mid;
          break;
        case 'nocego':
          if (x>0 && x<16 && line(6.6-x*0.25)) return bright;
          if (x>5 && x<18 && o<w && (x-o+8)%4<1.25) return dark;
          break;
        case 'aurum':
          if (x>0 && x<17 && line(6-abs(x-8)*0.65)) return white;
          if (x>6 && x<15 && o<1.2) return '#54e8d7';
      }
      if (o>w || !w) return;
      if (i===1 || i===3) return up ? white : gold;
      if (glint || o>w-0.92) return facet;
      return o<0.85 ? gold : up ? mid : dark;
    },
  };
}

function pair(of:Source, density:number, edge:Edge, stem:string, point:string) {
  const [a,b,c,d] = hue(of);
  const royal = MATERIALS.find(m => m.key === 'rei')!;
  const head = crest(of);
  const [,braid,story] = carvings[of];
  const shaft = of === 'penguin' ? royal.shaft : {
    colors: [a,b,c,d,gold].join(' '), top: braid, low: braid.replace(/[wcA]/g,'a').replace(/b/g,'o'),
    deco: [[1, 0, braid], [4, 0, [...braid].reverse().join('')], [2, 1, 'wAw'],
      [1, 13, braid.slice(0,3)], [4, 14, braid.slice(0,3)], [2, 19, 'AwA']] as const,
    glow: { A: [a,b,c,d,c,b] },
  };
  for (const side of ['shaft', 'tip'] as const) {
    const key = side + ':' + of;
    relics.set(key, { of, edge, side, material: { key, density, name: side === 'shaft' ? stem : point, story, shaft, head } });
  }
}
for (const of of origins) {
  const [d,e,s,p] = DESIGNS[of];
  pair(of,d,e,s,p);
}
pair('aurum',1.1,'cut','Sundial','Last ray');
