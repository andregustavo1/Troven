import type { Kind } from './life/species';

/**
 * O rosto de cada criatura, para as estatísticas, no jeito dos ícones dos antigos chefes: cabeça grande, contorno preto
 * e poucas cores, chapadas. Uma letra por pixel; o contorno é posto sozinho. Os dragões dividem meia dúzia de cabeças,
 * como os lobos de antes, e cada um tem os seus chifres, a sua crina e as suas marcas.
 */
export const FACE = { w: 28, h: 25 } as const;

/** Um pedaço: onde o canto dele fica, a partir do canto da cabeça, e as linhas dele separadas por barras. */
type Piece = readonly [x: number, y: number, rows: string];
interface Art { colors: Record<string, string>; rows: string; half?: boolean; back?: readonly Piece[]; over?: readonly Piece[] }

const INK = '#140f1c';
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const mix = (a: string, b: string, k: number) => { const [p, q] = [rgb(a), rgb(b)]; return `#${p.map((v, i) => Math.round(v + (q[i]! - v) * k).toString(16).padStart(2, '0')).join('')}`; };
/** Os três tons de uma cor: a da luz, a própria e a da sombra. */
const tones = (b: string) => ({ a: mix(b, '#ffffff', 0.45), b, c: mix(b, '#1a0f2a', 0.48), f: '#ffffff', k: INK });
const dragon = (rows: string, tone: string, colors: Record<string, string>, back: readonly Piece[], over: readonly Piece[] = []): Art => ({ rows, colors: { ...tones(tone), ...colors }, back, over });
/** Um rosto de frente: só a metade esquerda, com a coluna do meio; a outra é o espelho. */
const front = (tone: string, colors: Record<string, string>, rows: string): Art => ({ rows, half: true, colors: { ...tones(tone), ...colors } });
const side = (tone: string, colors: Record<string, string>, rows: string): Art => ({ rows, colors: { ...tones(tone), ...colors } });

const WEDGE = `
.......bbbbb.........
.....bbbbbccbbbaa....
....bbbbbbkkccbbbaa..
....bbbbbbaeebbbbbba.
....bbbbbbbaabbbbbcca
...bbbbbbbccc........
...bbbbbbc.f.ff.f.f..
...bbbbbbc...........
...cbbbbbaf.ff.f.f...
...ccbbbbbaaaaaaa....
....cccccccccc.......`;
const NEEDLE = `
......bbbbb............
....bbbbbbbb...........
...bbbbbkkbbbb.........
...bbbbbaebbbbbaaaaaaa.
...bbbbbbabbbbbbbbbbbba
...bbbbbcc.f.f.f.f.f...
...bbbbbc..............
...cbbbbaaf.f.f.f.f....
...ccbbbbbbaaaaaaaaa...
....ccccccccc..........`;
const GATOR = `
......bb...............
....bbaabb.........aa..
...bbbkebbbbaabbaabbba.
...bbbbbbbbbbbbbbbbbbbb
...bbbbbbbccf.ff.ff.f.c
...bbbbbc..............
...cbbbbbf.ff.ff.f.f...
...ccbbbbaaaaaaaaaaaa..
....cccccccccccccc.....`;
const ROUND = `
......bbbbbbb....
....bbbbbbbbbbb..
...bbbbbbaaabbbb.
..bbbbbbaEEEEabbb
..bbbbbbaEEeeabba
..bbbbbbaEEeeabbb
..bbbbbbbaaaabbbc
..cbbbbbbbbbbbbbc
..cbbbbbc..f.f.f.
..ccbbbbbf.f.f...
...cccbbbbaaaaa..
.....cccccccc....`;
const BEAK = `
......bbbbb..........
....bbbbbbbbb........
...bbbbbkkbbbhh......
...bbbbbaeebhhhhhh...
...bbbbbbaabhhhhhhhh.
...bbbbbbbbcHHHHHHHhh
...bbbbbbbc......HHhh
...cbbbbbbchhhhh...Hh
...ccbbbbbbHHHH.....h
....ccccccc..........`;
const BLUNT = `
.....bbbbbbb.........
...bbbbbbbbbbbaaa....
..bbbbbbkkkbbbbbbaa..
..bbbbbbbeebbbbbbbba.
..bbbbbbbaabbbbbbkba.
..bbbbbbbbbbbbbbbbbb.
..bbbbbbccc.........c
..cbbbbc.f.ff.ff.f...
..cbbbbbbbf.f.ff.f...
..ccbbbbbbaaaaaaa....
...ccccccccccc.......`;

const ARTS: Record<Kind, Art> = {
  magma: dragon(WEDGE, '#ff6a1e', { d: '#4a2028', D: '#2c121c', e: '#ffe06a', y: '#ffd23a', r: '#ff3a1a' }, [[-4, 1, '..y/.yry/.ddd/ddDdd/.dDddd/yrdDdd/ddddDd/.dDddd'], [0, -5, '..y/.yry..y/.ddd.yry/ddDdddddd/dddDddDdd']], [[4, 5, 'y/.y/yy/.y']]),
  raio: dragon(NEEDLE, '#c8e02a', { d: '#2a2a4c', l: '#5af0ff', e: '#5af0ff' }, [[3, -7, '..l...l/.ll..ll/ll..ll/.ll..ll/..ll.l/..lll/...ll'], [-3, 1, 'lddd/.ddd/l.dd/lldd/.ddd/l.dd/lddd/.ddd']], [[4, 5, '.l/l/ll/.l']]),
  geodo: dragon(BLUNT, '#b040f0', { h: '#ffb0ff', H: '#7a28b8', e: '#ffe0ff' }, [[1, -6, '...h/..hh...h/..hH..hh/h.hH.hhH/hhhHhhHH/HhHHHhHH/.HHHHHHH'], [-3, 1, 'h/hh/hHh/.hHh/..hH/hhhH/.hHH/..HH']]),
  folha: dragon(WEDGE, '#5ac83a', { l: '#b8f060', g: '#2a7a34', e: '#fff26a' }, [[-4, 0, 'll/.llg/..lgg/lll.gg/.llggg/...ggg/lllgg/.lgggg'], [2, -5, '..l/..ll/..lgl/...gll/ll.ggll/.llgg']]),
  brejo: dragon(GATOR, '#a8c83e', { t: '#4a6a2a', q: '#b05a2c', e: '#ffffff' }, [[-1, -8, 'q...q/q...q..q/q.q.q..q/t.q.t..q/t.q.t..t/t.t.t..t/.tt.t.tt/.tttt.tt/..tttttt/..ttttt'], [-2, 2, 't.ttt/.tttt/ttttt/.tttt/t.ttt']]),
  cego: dragon(BLUNT, '#cfd8ea', { d: '#34344c', t: '#b06ad8', e: '#ffffff' }, [[-3, -1, '...d..d/d..dddddd/.dddddd/..ddd/ddddd/.dddd/..ddd/ddddd/.dddd/..ddd']], [[8, 2, 'bbb/ckc/bbb'], [12, 7, 'tttttttt/........t/.......t.t']]),
  radio: dragon(WEDGE, '#ff9a20', { d: '#8a4414', h: '#ffd890', H: '#b0682a', e: '#fff6b0' }, [[-4, -4, '..hhhhh/hhhHHHhhh/......HHhhh/........HHh'], [-4, 0, 'hhhh/.HHHhh/....HHh'], [-1, 4, '.ddd/dddd/.ddd/dddd/.ddd/..dd']]),
  furia: dragon(WEDGE, '#e81e2c', { m: '#ffb07a', h: '#ff7a62', H: '#8a1020', e: '#ffe0a0' }, [[5, -5, 'h/hh..h/.hH.hh/.hHhH/..HHH'], [-4, 0, 'h/.hh/hhHHH/.hHHH/hhHHH/.HHHH/hhHH/.HHHH']], [[4, 5, 'm/.m/m/.m']]),
  pulso: dragon(WEDGE, '#1eb4d0', { o: '#8afff4', d: '#1c4a5c', e: '#d0ffff' }, [[1, -4, 'ddd/.ddddd/...ddddd/.....dddd'], [-3, 1, '.dddd/odddd/.dddd/odddd/.dddd/odddd/.dddd']], [[3, 5, '.oo/o..o/.oo']]),
  camaleao: dragon(ROUND, '#ff9ac8', { E: '#ffffff', e: '#6a40ff', g: '#d84a8a', w: '#e8ecf8' }, [[-5, 1, 'g..g/gg.gg/.ggggg/..gggg/gggggg/..gggg/.ggggg/gg.gg/g..g'], [3, -3, '.w/wwww/.wwww']]),
  sombra: dragon(ROUND, '#5a48e0', { E: '#f0f0ff', e: '#1a1440', s: '#c8c0ff', d: '#2a1f5c' }, [[3, -7, 'b....b/bb...bb/bcb..bcb/bccb.bcb/.bccbbcb/.bcccbbb/..bbbbb'], [-2, 2, '.ddd/dddd/.ddd/dddd/.ddd']], [[4, 3, 's/./.s/./s']]),
  areia: dragon(NEEDLE, '#e8bc6c', { d: '#8a5c34', e: '#ff6a3a' }, [[-3, -3, '....bbbbb/..bbddbbdd/.bbddbbddb/bbddbbddb/dbbddbbd/ddbbddbb/bddbbddb/bbddbbdd/.bbddbb/..bbddb/...bbdd']]),
  mandibula: dragon(GATOR, '#4ab4e0', { d: '#1a4a7c', D: '#2e7cb0', e: '#e0ffff' }, [[-3, -3, '....DdDd/..DdDdDdD/.DdDdDdD/DdDdDdD/dDdDdD/DdDdDd/dDdDd/.dDdDd/..dDdD']]),
  costela: dragon(BEAK, '#8ab82a', { h: '#f0e8c0', H: '#9a8c60', e: '#e8ff6a' }, [[1, -5, 'hhh/.Hhhh/...Hhhh/....Hhhh/......Hh'], [-4, 1, 'hhhhH/..Hcc/hhhhH/..Hcc/hhhhH/..Hcc/hhhhH/..Hcc']]),
  chifre: dragon(WEDGE, '#625a78', { h: '#ffe668', H: '#c0942a', e: '#ffe06a' }, [[3, -8, 'h...h...h/hh..h..hh/.hh.hhhh/..hhhH/...hhH/...hH/..hhH/..HHH'], [-2, 1, '.ccc/cccc/.ccc/cccc/.ccc/cccc/.ccc']], [[4, 4, 'h/./.h/./h']]),
  ovo: dragon(ROUND, '#e83030', { E: '#ffe8d0', e: '#3a1020', p: '#7a2a7a', h: '#ffb8a0', H: '#b03a3a' }, [[4, -7, '...h/...hh/..hhH/..hhH/.hhHH/.hhHH/hhHHH/hHHH']], [[3, 4, 'p/./.p/p/.p']]),
  jardim: dragon(BLUNT, '#c8a86a', { g: '#5aa850', G: '#2f6a40', w: '#ff8ab0', y: '#ffe06a', t: '#d85a7a', e: '#e8ffe0' }, [[-3, -3, '...g.ggg/..gGgGggg/.gGgGGgGgg/gggGgGgG/.GgGgGg/gGGgg/.GgGg/gGgg/.GgG/..gGg'], [3, -6, '.w.....w/wyw...wyw/.w.....w/.G.....G']], [[14, 7, 'ttttt/.....t/....t.t']]),
  gelo: dragon(WEDGE, '#3ac4e0', { h: '#ffffff', H: '#9cc0dc', e: '#ffffff' }, [[1, -5, 'hhh/.hhhhh/..HHhhhh/.....Hhhh/.......Hh'], [-4, 0, 'h.h/.hhhh/hhhhhH/.hhhHH/hhhhhH/..hhHH/hhhhHH/..hHH']]),
  varal: dragon(NEEDLE, '#2a9a84', { w: '#e0f0d8', W: '#8aa898', t: '#ff8a1e', e: '#ff8a1e' }, [[-3, -7, 'w.....w/ww....ww/wWw...wWw/wWWw..wWWw/.wWWwwWWWw/.wWWWWWWWw/..wWWWWWW/...wWWWWW/....WWWW/....WWW']], [[15, 6, 'tttt/....t/...t.t']]),
  libelula: dragon(ROUND, '#ff3ac0', { E: '#fff06a', e: '#3a1030', w: '#ffb0ee', u: '#b02a98' }, [[-5, -7, '.www....www/wuuuw..wuuuw/wuuuuw.wuuuw/.wuuuuwwuuuw/..wuuuwuuuw/...wuuwuuw/....wuuuuw/.....wuuw'], [-4, 4, '.www/wuuuw/.wuuuw/..wuuw/...ww']]),
  navalha: dragon(BEAK, '#d8342a', { h: '#ff9468', H: '#8a1c20', e: '#ffe06a' }, [[-4, -4, 'hh/.hhhh/...Hhhhh/.....HHhhh/hhh....HHh/.Hhhhhh/...HHHhh/hhh..HH/.HhhhH/...HHH']]),
  pipa: dragon(WEDGE, '#ffc81e', { r: '#ff7a5a', R: '#c03a2a', d: '#2450a8', e: '#ffffff' }, [[3, -5, '..r..r/.rr.rr..r/.rRrrR.rr/r.RRRRrr/rrRRRRR/.RRRRR'], [-3, 1, '.dddd/ddddd/.dddd/ddddd/.dddd/ddddd/.dddd']]),
  tempestade: dragon(WEDGE, '#4a6ac8', { h: '#fff8a0', H: '#b89a3a', w: '#98a8e0', W: '#3a4c94', e: '#fff6a0' }, [[1, -8, 'h...h....h/hh..hh..hh/.hh..h..h/..hh.hhhh/...hhhhh/....hhH/....hH/....HHH'], [-4, 0, '..www/.wwwww/wwwwWW/.wwWWW/wwwWWW/.WWWWW/..WWW']], [[4, 4, '.h/h/hh/.h/h']]),
  mariposa: dragon(ROUND, '#a86ae0', { E: '#fff6d8', e: '#2a1a4a', w: '#eee0f8', W: '#b8a0d0', o: '#ffb040', y: '#ffe8a0' }, [[-7, -6, '..wwwwww/.wwwwwwwww/wwwooowwww/wwwokowwwww/wwwooowwwww/WwwwwwwwwwW/.WWwwwwwwWW/..WWwwwwWW/.wwwwwwwW/wwwoowwwW/WwwoowwW/.WwwwwwW/..WWWWW'], [8, -6, 'y.y..y.y/.yy..yy/..y..y/..yy.yy/...y.y/...y.y']]),
  salamandra: dragon(ROUND, '#ff5a9a', { E: '#2a1020', e: '#2a1020', p: '#ffb0cc', P: '#c83a78' }, [[-4, -1, 'p..p/pp.pp/.PpPpp/..PPPp/pppPPp/..PPPp/.pPPPp/ppPPp/p..p']], [[9, 3, 'f']]),
  fita: dragon(WEDGE, '#ff6a5a', { h: '#ffd8a0', H: '#d88a5a', s: '#4ac0c8', d: '#1f4a70', e: '#ffffff', t: '#c83a5a' }, [[1, -7, 'hh/hhhh/.hhhhh/..HHhhh/....HHhh/......Hhh/.......Hh'], [-4, 1, 'ssddss/.sddss/ssddss/.sddss/ssddss/.sddss/..ddss']], [[17, 6, '.tt/...t/tt.t/..t']]),
  abissal: dragon(BLUNT, '#4a38a0', { l: '#c8ffff', o: '#4af0ff', d: '#221c4c', e: '#c8ffff' }, [[6, -8, '..ddddd/.dd...dd/.d.....o/dd....ooo/d.....olo/d.....ooo/d/dd'], [-3, 1, 'dd.dd/.dddd/ddddd/.dddd/ddddd/.dddd/dd.dd']], [[4, 4, 'o/./.o/./o']]),
  coralino: dragon(NEEDLE, '#ff8a7a', { r: '#f05088', R: '#b02a64', p: '#8a2a5a', e: '#a0fff0' }, [[0, -9, 'r....r...r/rr..rr..rr/.r.rr..rr/.rrrR.rr/r.rR.rrr/rrrR.rR/..rRrrR/...rRR/...rRR/...RR'], [-3, 2, 'p.ppp/ppppp/.pppp/ppppp/p.ppp']]),
  martelo: dragon(BLUNT, '#86acd0', { d: '#2a4464', D: '#4a6c94', e: '#fff06a' }, [[-4, -5, '......D/.....DD/....DDD/...DDDDD/..DDDDDDD/.DDDDDDDD/DDDDDDD/DDDDDD/DDDDDD/DDDDDD/.DDDDD/..DDDD/...DDD']], [[4, 5, 'd.d/d.d/d.d']]),
  agulha: dragon(NEEDLE, '#c8e84a', { d: '#3a7a98', D: '#245068', e: '#ffffff', y: '#8ab02a' }, [[1, -4, '....y/..yyy/y.yyyyy/yyyyyyyy'], [-3, 1, 'd/ddddd/dddddd/.dDDDd/.DDDDd/dDDDDd/dd.DDD/d']]),
  ilhota: dragon(BLUNT, '#5aa890', { d: '#8a8290', D: '#5c5466', g: '#6ac84a', y: '#d8c05a', e: '#ffffff' }, [[-5, -7, '....g..g..g/...ggggggggg/..ddDdddDddd/.dddDdddDdddd/DDDDDDDDDDDD/ddDdddDdddD/ddDdddDddd/DDDDDDDDDD/dddDdddDd/dddDdddD/DDDDDDD/.DDDDD']], [[6, 11, 'y.y.yy.y/y.y..y/..y']]),
  livro: dragon(BEAK, '#4a7ae0', { h: '#ffd860', H: '#b88a30', w: '#f0e6c8', W: '#b0a078', e: '#ffe88a' }, [[-5, -6, '..wwwwwwwww/.wwWwWWwWwW/.wwwwwwwwww/wwWWwWwWWw/wwwwwwwwww/wWwWWwWwww/wwwwwwwwww/wwWwWWwWw/wwwwwwwww/wWWwWwWww/wwwwwwwww/.wwWwWWw/.wwwwwwww/..WWWWWWW']]),
  leviata: dragon(NEEDLE, '#c4d8ee', { h: '#5ad8e0', H: '#2a8a9c', e: '#ff3a2a' }, [[-2, -7, 'h....h/hh...hh/.hh..hhh/.Hhh.Hhh/..HhhHhhh/..HHhhHhh/...HHHHhh/....HHHH'], [-3, 1, '..hh/h.hhhh/hhHHHH/.HHHHH/hhHHHH/h.HHHH/..HH']]),
  alfa: dragon(WEDGE, '#423c5c', { h: '#ffffff', H: '#a0a0b8', r: '#e41a30', R: '#8a0c20', e: '#ff2a1e' }, [[-5, -6, 'hhh/.hhhhh/...Hhhhh/hhh..Hhhhh/.Hhhhh.Hhhhh/....HhhhHhhh/hhh...HHhhh/.Hhhhhhhh/....HHHHH/hhhh/..HHhh'], [-2, 8, '..ccccrrrrrrr/.ccccRRRRRRR/.cccrrrrrrr/ccccRRRRRR/cccrrrrrr']]),

  // ------------------------------------------------------------------ os esquisitos
  lume: side('#b07a3a', { d: '#6a4424', p: '#ff8a8a', o: '#ff8a1e', y: '#ffe88a', h: '#ffc85a', H: '#a8681e' }, `
.......ddd...p.p...
....ddddddd..ppp...
..dddbbbbbbb.pp.p..
.ddbbbbooooobpppp..
ddbbbbooyyyoobpp...
dbbbbooyykkyoohhh..
dbbbbooyykkyoohhhh.
dbbbbooyyyyyoohhhhh
ddbbbbooyyyoobHHHhh
.dbbbbbooooobb...Hh
.ddbbbbbbbbbbb.p...
..ddbbbbbbbbbppp...
...dddbbbbbd.pp....
.....ddddd....p....`),
  bule: side('#3aa8a8', { y: '#ffd070', Y: '#b87a30' }, `
......yy.............
.....YyyY............
...yyyyyyyy..........
..YYYYYYYYYY.........
...bbbbbbbb..........
..baabbbbbbbb.....aaa
.baabbbbbbbbbb...bbba
.babbffkbffkbbb.bbbb.
bbbbbffkbffkbbbbbbb..
bbbbbbbbbbbbbbbbbc...
bbbbbbbbbbbbbbbbc....
cbbbbbkkkkbbbbbc.....
.cbbbbbbbbbbbbc......
.ccbbbbbbbbbbcc......
..cccccccccccc.......
...cc......cc........`),
  corneta: side('#7a3a98', { y: '#ffd060', Y: '#d8782e', d: '#3a1a5a', e: '#fff06a' }, `
..............yy
............yyyY
.........yyyyYYY
......bYyyyYYddY
....bbbYyyYYdddd
...bbccYyyYYdkkd
..bbcc.YyyYYdkkd
..bbc..YyyYYdddd
..bbc...YyyYYddY
..bbbb....yyyYYY
..bbbbbbb...yyyY
..bbbbbbbbb...yy
.bbbkebbkebb....
.bbbeebbeebb....
.bbbbbbbbbbb....
.cbbkkkkkbbc....
..ccbbbbbcc.....
...ccccccc......`),
  fole: side('#d85a80', { d: '#5a1f4a', D: '#7c2c5c', w: '#fff4d8', W: '#c8b48c' }, `
....d..d..d.........
...dD.dD.dDwwwwww...
..dDb.dDbdDwwwwwwww.
..dDbdDbdDbwwwwwwwww
.ddDbdDbdDwwwwwkkwww
bbdDbdDbdDwwwwwkkwww
abdDbdDbdDwwwwwwwwww
abdDbdDbdDwwwwwwwwkk
bbdDbdDbdDwwwwwwwkkk
.ddDbdDbdDwwwwwwwkkk
..dDbdDbdDbwwwwwwwkk
..dDb.dDbdDWwwwwwwW.
...dD.dD.dDWWWWWWW..
....d..d..d.........`),
  elo: side('#5a50d8', { r: '#ff8a8a', R: '#c04a5c', y: '#fff04a', w: '#ffffff' }, `
........r.r.r........
........rrrrr........
.........RRR.........
.......bbbbbbbb......
.....bbbbbbbbbbbb....
.rrr.bbbyyybyyybbb...
rrrrrbbbykybykybbbb..
rR.rrbbbyyybyyybbbbb.
r...rbbbbbbbbbbbbbbb.
rR.rrbbbbbwbbwbwbwbb.
rrrrrbbbbbwbbwbwbwba.
.RRR.cbbbbwbbwbwbwbb.
.....cbbbbwbbwbwbwb..
......ccbbbbbbbbbb...
........ccccccccc....`),
  cilio: side('#d83a6a', { p: '#ff8aa8', P: '#8a1f48', w: '#fff4f0', o: '#ffa01e' }, `
.......p..p..p..p....
....p..pp.pp.pp.p..p.
....pp.pPpPPpPppp.pp.
.....pPPPPPPPPPPPpp..
..p..PPPwwwwwwwPPPp..
..ppPPwwwwwwwwwwwPPpp
...PPwwwwwooooowwwPP.
...PPwwwwookkkoowwPpp
bb.PPwwwwookfkoowwPP.
.bbPPwwwwookkkoowwPpp
..bPPwwwwwooooowwwPP.
..ppPPwwwwwwwwwwwPPpp
..p..PPPwwwwwwwPPPp..
.....pPPPPPPPPPPPpp..
....pp.pPpPPpPppp.pp.
....p..pp.pp.pp.p..p.
.......p..p..p..p....`),
  estirao: side('#8a9ae0', { g: '#5ae08a', G: '#2a8a5a', d: '#3a4070', y: '#fff6a0' }, `
...y....y............
..yyy..yyy..y........
...G....G..yyy.......
...G.gg.G...G........
..gggggggg.gG........
.ggGGgGGgggggbbbb....
ggGGGGGGGGgbbbbbbbb..
.gGGdGGGGgbbbbffkbbb.
ggGddGGGggbbbbfkkbbba
.gGdGGGGgbbbbbbbbbbba
ggGGGGGGggbbbbbbbbbbb
.ggGGgGGgbbbbbkkkkkkk
..ggggggg.cbbbbbbbbc.
..g.gg.gg..ccccbbbbc.
..g..g..g......cccc..
.....g...............`),
  sifao: front('#2a9ae0', { p: '#ff8ad0', P: '#b03a90', y: '#fff06a', d: '#1c3050' }, `
......pp..p
.......pp.p
.bbb...pppP
bbabb..PpPP
bb.bb.ddddd
bb..bddbbbd
ab..ddbbbbb
ab..dbyybbb
ab..dbyykbb
bb..dbbyybb
bb..dbbbbbp
bb..ddbbbpp
ab.bbddbbpP
ab.bb.dddpp
bb.ab..bb.p
bb.ab..ab.p
cc.cc..cc.p`),
  tripe: front('#b0583a', { d: '#5a2a2a', D: '#3a1a20', y: '#f0b86a', o: '#a0fff0', O: '#3ab8b0' }, `
.bb........
bbb......y.
bb....y..dd
bbb...ddddd
.bbb.ddddDD
..bbyddDDDD
..bbddDDooo
...bddDoooo
..yyddDookk
..yyddDookk
...bddDoooo
..bbddDDooo
..bbyddDDOO
.bbb.ddddDD
bbb...ddddd
bb....y..dd
bbb......y.
.bb........`),
  guardachuva: front('#e0405a', { p: '#ffb0b0', d: '#7a1c3c', w: '#d8d8f4', W: '#8a86b8', y: '#fff06a' }, `
..........d
.........dd
........dbb
.......dbpb
......dbbpb
.....dbpbbb
....dbbpbbb
...dbpbbbbb
..dbbpbyybb
..dbpbbykbb
.dbbpbbyybb
.dbpbbbbbbb
dbbpbbpbbpb
db.pb.pb.pb
d..b..b..wW
...b..b..wW
.........wW`),
  empilhado: front('#8a92a0', { o: '#3affd8', O: '#c8fff4', d: '#4a5060', g: '#5ac0a0' }, `
......ggaaa
.....abbbbb
.....bbbbbb
......cccbb
..aaaa..ccc
.abbbbbaaaa
.bbbbcbbooo
.bbbccbooOO
..cccbooOkk
....abooOkk
.aaabbooOOO
abbbbbbbooo
bbbbbccbbbb
bbbbcc.cccc
.cccc.aabbb
....abbbbbb
....bbbbbbb
.....cccccc`),
  arco: front('#e0509a', { d: '#2a3c70', s: '#5ab0f0', y: '#fff06a' }, `
......ddddd
....ddsdsds
...dsdsdsds
..ddsd.....
.dsds......
.sdsd......
.dsds......
.sdsd......
.bbbbb.....
bbabbbb....
babbbbbb...
bbyybbbba..
bbykbbba...
bbbbbbb....
cbbkkbb....
.cbbbc.....
..ccc......`),
  casario: side('#e87aa0', { t: '#9a6a34', T: '#5c3c20', r: '#ff6a5a', y: '#ffe07a', w: '#ffe8d8' }, `
....rr...rr..........
...rwrr.rrwr...rr....
...rrrr.rrrr..rwrr...
....ww...ww...rrrr...
....ww...ww....ww....
..tttttttttttttttt...
.ttTTttttttTTTtttt...
.tyyyttyyyttyyyttt.b.
.tykyTtykyttykytTt.bb
.tyyyttyyyTTyyyttt.b.
.ttTTTttttttttTTtt.b.
.tttttttttTTTttttbbb.
..TTTTTTTTTTTTTTbkbb.
..bbbbbbbbbbbbbbbbbb.
.bbabbbabbbabbbabbb..
.ccccccccccccccccc...`),
  mao: front('#4a98b0', { r: '#ff6a3a', w: '#ffffff', p: '#f0c8f0' }, `
.pp...pp.pp
.bbb..bbbbb
.abb..abbab
.bbb..bbbbb
.bbbb.bbbbb
..bbbbbbbbb
p.bbbbbbwww
bb.bbbwwwww
bbbbbwwwrrr
abbbbwwrrkk
.abbbwwrrkk
..bbbwwwrrr
..cbbbwwwww
...cbbbbwww
....cbbbbbb
.....cccccc`),
  bocarra: front('#d8502e', { w: '#fff4d8', W: '#c8b088', d: '#3a0f1a', r: '#a02038', p: '#ff9ae0', g: '#c8ff5a', y: '#fff0a0' }, `
.........pp
.......pppy
........ppp
.........g.
...bb....g.
..bbbbb.bbb
.bbbbbbbbbb
bbbgkbbbbbb
bbbggbbbbbb
bwwbwwbwwbw
bw.dw.ddw.d
ddddddrrrrr
dddddrrrrrr
bw.dw.ddw.d
bwwbwwbwwbw
cbbbbbbbbbb
.ccbbbbbbbb
...cccccccc`),
  espia: front('#3a9a5a', { p: '#c87af0', P: '#7a3ab0', w: '#fff8ec', o: '#ffa01e', g: '#8ae05a' }, `
...p..p..p.
p..pp.pp.pp
pp.pPpPPpPP
.ppPPPPPPPP
..PPPwwwwww
ppPPwwwwwww
.pPwwwwoooo
..Pwwwookkk
ppPwwwookkk
.pPwwwookkk
..Pwwwwoooo
ppPPwwwwwww
.ppPPwwwwww
pp.pPPPPPPP
p..pp.pccbb
......gbcbb
.....gggbbb
........cbb`),
  tesoura: side('#7a90b0', { o: '#ff9a7a', O: '#b84a3a', y: '#ffb03a' }, `
..bbb..................
.bbabb...........aaaaa.
bba.bbb........aaabbbb.
bb...bb.....aaabbbbcc..
bbb.bbb..ooobbbbcc.....
.bbbbbboooooOcc........
..ccbbooyyyooO.........
.....boyykkyoO.........
.....boyykkyoO.........
..ccbbooyyyooO.........
.bbbbbboooooOaa........
bbb.bbb..ooobbbbaa.....
bb...bb.....cccbbbbaa..
bba.bbb........cccbbbb.
.bbabb...........ccccc.
..bbb..................`),
  boia: front('#e8a83a', { t: '#3ab0b0', T: '#1f6a78', w: '#fff8e0', d: '#5a3a20' }, `
.........tt
........t..
.........tt
........TTT
......aabbb
....aabbbbb
...abbbbbbb
..abbbbbbww
..abbbbbwwk
..bbbbbbwwk
..bbbbbbbww
..cbbbbbbbb
ttttttttttt
TTTTTTTTTTT
..d..dd..dd
..d.bd...dd
.bb..d..tdd
.b...bb..dt`),
  roda: front('#2a8a6a', { p: '#ff7aa8', P: '#b03a70', y: '#ffe04a' }, `
........aaa
..aaa..abbb
.abbba.bbbb
.bbbbbbbbbc
.bbbbbcbbcc
..bbbbccccc
...bbccpppp
aaabccppppp
bbbbbcppPPP
bbbbccpPyyy
bbbbccpPykk
bbbbccpPyyy
bbbbbcppPPP
cccbccppppp
...bbccpppp
..bbbbccccc
.bbbbbcbbcc
.bbbbbbbbbc
.cbbbc.bbbb
..ccc..cbbb
........ccc`),
  colar: side('#7a6af0', { p: '#ff8ac0', P: '#b84a8a', r: '#e0507a', R: '#8a2a50' }, `
..................p..
................ppp..
.........aaaaa.ppp...
.......aabbbbbbpp....
......aabbbbbbbb.....
.pp...abbfffffbbb....
pppp.pabbffkkfbbb....
ppPPppbbbffkkfbbb....
PPPrrrbbbfffffbbb....
.PrrrrRbbbbbbbbb.....
..rrRRRcbbbbbbbcpp...
..rRRR..ccbbbcc.ppp..
...RR.....ccc....ppp.
..................p..`),
  cardume: side('#5ac84a', { o: '#ffa04a', O: '#b85a24', g: '#2a7a3a', w: '#ffffff' }, `
..........oo...o.....
.bb..b..ooooo.oo.....
bbwbbb.ooowoooo......
bbbbbb..OOOOO.Oo.....
.cc..b....OO...O.....
.......b..........aa.
......bb..bbbb..aaaaa
......bbbbbbwbbaaawaa
.......bbbbbbbbaaaaaa
......bbccccc...ccca.
..oo..b..............
ooooo..o....bb...b...
owoooooo..bbbbb.bb...
.OOOO.oo.bbbwbbbb....
..OO...o..ccccc.cb...
.............cc..c...`),
  veu: side('#4a9ad8', { p: '#f09aff', P: '#a04ac8', s: '#a0f0ff', e: '#ffffff' }, `
...pp..pp............
..ppppppppp..........
.pp.PPppppppp........
p..pppPPPppppbbb.....
..pp..ppPPPbbbbbbb...
.p...pp..bbbbbbbbbb..
......p.bbbbbfffkbbb.
.......bbbbbbffkkbbb.
.....bbbbbbbbfffkbbb.
..bbbbbbbbbbbbbbbbb..
bbbbbbbbbbbbbbbkkk...
cbbcbbcbbcbbcbbbb....
.s..p..s..p..s..c....
.s..p..s..p..s.......
..s..p..s..p..s......
.s..p..s..p..s.......
.s..p.....p..........
..s....s.....s.......`),
  guelra: front('#f0a8c0', { g: '#ff5aa8', G: '#a01a5a', y: '#2affe0', p: '#ffd8e4' }, `
.g..g......
ggg.gg...aa
.gGg.gGabbb
..gGgGabbbb
g..GGabbbbb
ggg.Gabbbbb
.gGGabbbbbb
..GGbbkkkbb
gg.Gbbkykbb
ggGGbbkkkbb
.gGGbppbbbb
...cbppbbkk
...cbbbbbbk
....ccbbbbb
......ccccc`),
  saltim: front('#d89a48', { d: '#6a4018', o: '#ffdca0', y: '#a8f05a' }, `
..bb.......
.bbbb......
.bbobb.....
.bboob.....
.bbooob....
..boood....
..bbood....
..dbbodbbbb
...dbbbbaab
....dbbbbbb
....bbkkkbb
....bbkykbb
....bbkkkbb
....bbbbboo
....dbobook
.....dbbooo
......ddddd`),
  candeeiro: front('#ffa02a', { i: '#3a3440', I: '#6e6478', y: '#fff2c0', o: '#ff6a1a' }, `
.........iI
........i..
.........iI
.......iiII
.....iiIIII
...iiIIIIII
..iiiiiiiii
...i..o..oI
...i.ob.obI
...i.obbobI
...i.obkbbI
...i.obkbyI
...iobbbyyI
...iobbyyyI
...iobyykkI
..iiiiiiiii
..iIIIIIIII`),
  veleiro: side('#4a9a9a', { o: '#ff9a4a', O: '#a83a2a', y: '#ffe06a' }, `
oo..................
ooOo....bbbb........
.ooOoobbbbbbb.......
...ooObbbaabbb......
ooo..ObbbkkybbOO....
.ooOOObbbkkybboooOO.
...ooObbbbbbboooooooO
......cbbbbbbOOOOOO.
......ccbbb.oooo....
.....cbbb...........
.....cbbb...........
.....ccbbb..........`),
  zagaia: front('#4a2c68', { r: '#ff5a3a', R: '#8a1a2a', w: '#fff0d0', W: '#b8a488', y: '#ffb02a' }, `
..........r
.......r.rr
....r..rrrr
.bb..rrrRrr
bbbb.RrrRrr
brrbbRRRRRR
brrbbwwwwww
bbbbwwwwwwr
.bbwwwwwwwr
..bwkkkkwwr
..bwkyyykwr
..bwwkkkkwr
..bwwwwwwwr
..cWwwwwwwr
...Wwwwwkkk
....Wwwkwkw
.....WWWwww`),
  capote: front('#a8864a', { d: '#5c4424', w: '#e8dcc8', W: '#a89880', y: '#ffd84a' }, `
.........bb
........bbb
.......bbbb
......abbbb
.....abbbdd
....abbdddd
....abddwww
...abbdwwww
...abdwyykw
...abdwykkw
..abbdwwwww
..abbdWwwww
..abbddWWWW
.abbbbddddd
.abbcbbbbbb
abbbcbbbcbb
abbbcbbbcbb
bcb.bbc.bbc
b.c..b...b.`),
  coral: front('#ff8a90', { w: '#fff0f0', W: '#e0b8c0', r: '#c83a5a', e: '#ff2a3a' }, `
b....b....b
bb..bb.b..b
.b..b..bb.b
.bbbb.b.bbb
b..bbbbbbbb
bbb.bbbbbcc
..bbbbccccc
b..bbccwwww
bbbbbcwwwww
..bbbcwkkww
.b.bbcwkeew
bb.bbcwwwww
.bbbbcWwwww
...bbcWwwww
....bbcWwkk
.....bbcWww
......b.ccc`),
  mato: front('#4a9a34', { w: '#fff8e0', o: '#ffb02a', g: '#9ae04a', G: '#24582c' }, `
..g....g..g
g.gg..gg.gg
gg.gg.ggggg
.ggbgggbbgb
..gbbbbbbbb
gggbbbbbbbb
.gbbbbwwwww
gbbbbwwwwww
gbbbwwwoooo
.bbbwwookkk
gbbbwwookkk
gbbbwwookkk
.bbbwwwoooo
gGbbbwwwwww
.GGbbbwwwww
..GGbbbbbbb
.g.GGGbbbbb
gg.g.GGGGGG
g..gg..gg.G`),
  cebola: front('#d8c8d8', { g: '#5ac88a', G: '#2a7a5a', p: '#a85a98', y: '#fff06a' }, `
...g...g..g
..gg..gg.gg
...gg.Gg.gg
....ggGGggg
.....GGGGGg
.......aabb
......abbpb
....aabpbpb
...abbbpbbb
..abbpbbbbb
..abpbkkkbb
.abbpbkyykb
.abbpbbyybb
.abbpbbbbbp
.cbbpbbbbbp
..bbbpbkkkk
..cbbpbbkbk
...ccbpbbbb
.....cccccc`),
  fardo: front('#6a35b8', { d: '#341a68', y: '#fff04a', t: '#3aa0a8' }, `
........ttt
.........tt
.aa.......t
abba....bbb
bb.ba.bbbbb
b...bbbbbbb
b..bbbybbbb
b.bbbyykbyy
b.bbbbybbyk
bb.bbbbbbyy
.bbbbbybbbb
..cbbbbbbbb
.bb.cbbbkkk
bba.bccb.f.
b...b..cccc
b..bb..b...
...b..bb...
..bb..b....`),
  colosso: front('#4a7a80', { o: '#3af0ff', w: '#ffffff', d: '#1f3c48' }, `
......aaaaa
...aaabbbbb
..abbbbbbdb
.abbdbbbbbb
.bbbbdbbooo
abbo.bboooo
bbbboboowww
bbbbboowwww
bdbbboowwkk
bbdbboowwkk
bbbbboowwkk
bbbbboowwww
bbbboboowww
cbbobbboooo
cdbbbdbbooo
.cbbdbbbbob
.cbdbbbbdbb
..ccbbbbdbb
....ccccccc`),
  caveira: front('#f0e4c8', { h: '#8a6a4a', H: '#5a4030', g: '#5affb0', G: '#1f8a6a' }, `
h...h......
hh..h......
.hh.hh.....
h.hhhH.....
hh.hhH.....
.hhhhHH....
...HHhHaabb
.....Habbbb
....abbbbbb
....abbbbbb
....bbkkkbb
....bbkggkb
....cbkggkb
.....cbkkbb
......bbbbk
......cbbkk
.......bbbb
.......bf.f
.......cbbb`),
  semrosto: front('#4a4a5c', { y: '#ffd04a', Y: '#b8782a', r: '#ff3a3a', d: '#16121e', p: '#d88a3a' }, `
...y...y..y
...yy..yy.y
...yyy.yyyy
...yYyyyYyr
...YYYYYYYY
...yyyyyyyy
..aabdddddd
..abddddddd
..abddddddd
..abdrrdddd
..abddrrddd
..abddddddd
..abddddddd
.aabbdddddd
aabbbbddddd
abcbbbbbbbb
bbccbbcbbbc
ppp.ccc.ccc`),
  espiral: front('#4a62b0', { p: '#8a3aa8', P: '#5a2078', w: '#f0e8d8', W: '#b8a898', y: '#ffe04a', s: '#f0a0ff' }, `
......ppppp
.....pppppp
.....pPpppp
.....pPpssp
.....pPpspp
.....pPpppp
.....PPPPPP
..aabbwwwww
.aabbwwwwww
.abbwwyyyww
.abbwwykyyw
.abbwwyyyww
.abbWwwwwww
.abbbWwwkkk
..bbbbWwwww
..cbbbbWWWW
aabbbbbbbbb
abbbbcbbbbb
cccccccccc.`),
  verme: front('#d8b070', { h: '#fff0c8', H: '#c89a5a', d: '#4a1f24', r: '#a03a3a' }, `
..h...h...h
..hh..hh.hh
h..hh.Hh.Hh
hh..HhbbbHb
.hhbbbbbbbb
..Hbbbccccc
h.bbbcddddd
hhHbcddhddh
.Hbbcddhhdh
..bbcdhdddd
hhHbcdhhdrr
hhHbcdhdrrr
..bbcdddrrr
.Hbbcdhhdrr
hhHbcddhddh
h.bbbcddhdh
..Hbbbccccc
.hhbbbbbbbb
hh..HbbbbHb
h..hh.hh.hh
..hh..h...h`),
  torre: front('#5c5046', { d: '#2e2630', y: '#ffd870', w: '#fff8e0', o: '#ffb03a' }, `
......aaaaa
....aabbbbb
...abbbbbbb
...abbbybbb
..abbbybbbb
..abbbbbwww
..abbbwwwww
..abbwwwwww
..abbwwwkkk
..abbwwwkkk
..abbwwwkkk
..abbwwwwww
..abbbwwwww
..cbybbbwww
..cbbybbbbb
..cbbbbbybb
..cdbdbbdbb
..d.dbd.dbd
..d..d..d.d`),
  eclipse: front('#ff9a4a', { d: '#1c1028', r: '#ff3a2a', w: '#ffffff', y: '#ffe08a' }, `
..........b
.....b...bb
..b..bb..bb
..bb.bbbbbb
...bbbyyyyy
.b.bbyydddd
.bbbyyddddd
..bbyddddww
..byydddwrr
bbbydddwrrk
.bbyddwrrkk
..byddwrrkk
.bbydddwrrk
bbbyyddddwr
..bbyddddww
.bbbyyddddd
.b.bbyydddd
...bbbyyyyy
..bb.bbbbbb
..b..bb..bb
.....b...bb
..........b`),
  nocego: front('#a8326a', { w: '#f4ecd0', W: '#b8a888', d: '#4a1538' }, `
.bbb....bbb
bbabb..bbab
bb.bbb.bb.b
bbb.bbbbbbb
.bbb.bbdddb
..bbbbddddd
.bbbbddwwww
bbbbddwwwww
bab.dwwwwww
bb..dwwwwkk
bbb.dwwwkkk
.bbbdwwwwkk
..bbdwwwwww
.bbbddWwwww
bbabbddWWWW
bb.bbbddddd
bbb.bbbbdbb
.bbbb.bbbbb
..cc.bb.bab
.....cc.cc.`),

  // Os aprovados de antes, tais quais.
  penguin: { colors: { k: '#140f1c', a: '#ffffff', b: '#a9b4d6', c: '#6a7296', d: '#6b4329', e: '#c9955f', f: '#5a5f92', g: '#2f3052', h: '#1f1d38', i: '#4a4a72', j: '#ffb04a', l: '#e07a1e', m: '#ff6b62', n: '#e23c48', o: '#9c2036' }, rows: `
.........................
.....................kk..
...................kkaak.
..................kaaaak.
.................kbaaak..
................kcaaaak..
................kdcabk...
........kkkkkkkkdedck....
......kkffggggggkkkkk....
.....kffggggggggghk......
....kffggggggggggghk.....
....kfgggggggggggghk.....
...kfgggggggggggggghk....
...kfgaaggggggggaaghk....
...kfgaaaaggggaaaaghk....
...kfggaaagiigaaagghk....
...kggggggiiiiggggghk....
....kggggjjjjllggghk.....
....kmmnnnjjjlnnnnok.....
...kmnnnnnnnnnnnnnook....
..kkonnnnnnnnnnnnoook....
.kdekkoooooooooookkk.....
kdedk.kkkkkkkkkkkk.......
kedk.....................
.kk......................` },
  snowman: { colors: { k: '#140f1c', a: '#77749c', b: '#4d4a70', c: '#332f50', d: '#e23c48', e: '#ffffff', f: '#e9ecf7', g: '#a9b4d6', h: '#ffb04a', i: '#c25a14' }, rows: `
....kkkkkkkkkk....
...kaaaaaaaaaak...
...kcccccccccck...
.kkkddddddddddkkk.
kaaaaaaaaaaaaaaaak
.kkkeeeeeeeeeekkk.
.keffkkffffkkffek.
.kfffkkffffkkfffk.
.kfffeefggfeeffgk.
.kffffffhhfffffgk.
.kffgfffiifffgfgk.
.kggkggfeefggkfgk.
..kgekkgfggkkegk..
...kgeeffffeegk...
....kggggggggk....
.....kkkkkkkk.....` },
  fenix: { colors: { k: '#1a0c14', w: '#fff3b0', y: '#ffd040', o: '#ff8a24', r: '#dc3a26', d: '#8f1a2a', t: '#4fe0d0' }, rows: `
.k.......k.k..........k.
kyk.....kokokk.......kyk
kyykk....koyyyk....kkyyk
koykyk..krywykyk..kykyok
koyyyk..koyyyywwk.kyyyok
kroyyyk..koyyykokkyyyork
krooyyykkkoyyykkkyyyoork
kokooyyyyyyyyyyyyyyookok
krokooyyyyyyyyyyyyookork
.krooooyyyyyyyyyyoooork.
..krkroooyyyyyyooorkrk..
...krrrroooooooorrrrk...
....kkkdroooooordkkk....
...kkrrkdroooordkrrkk...
..krrrkkrroooorrkkrrrk..
.krrkkkrrkroorkrrkkkrrk.
.ktk.krrkkroorkkrrk.ktk.
..k..ktk.kdttdk.ktk..k..
......k...kkkk...k......` },
  lobo: { colors: { k: '#0c0913', a: '#7a648c', b: '#443655', c: '#2a2138', d: '#0c0913', e: '#ff4a50', f: '#ffffff', r: '#ff4a50', R: '#b01c34' }, rows: `
........k...k.........
.......kak.kak........
...k...karkkark.......
..krakkkarkkarbk......
.k.krrakbbkabbbk......
.krraabbbbbccbbbaak...
.kkkbbbrbbbddccbbbak..
krrabbbrRbbaaeebbbbak.
.kkbbbbbrRbbbaabbbbcak
.kkkbbbbRcccckkkkkk...
krrabbbbckkfkffkfkfk..
.kkbbcbbck.k.kk.k.k...
krabckcbbakfkkfkfk....
.kkck.kbbbaaaaaaak....
...k...ccccccccck.....
.......kkkkkkkkk......` },
  ursorei: { colors: { k: '#140f1c', a: '#ffffff', b: '#d3f0ff', c: '#8fb4e0', d: '#e3edfb', e: '#58b8ff', f: '#e23c48', g: '#2f6fc4', h: '#c7b08c' }, rows: `
...kkk........kkk...
..kaaakkkkkkkkaaak..
.kbcddkaaaaaakddcbk.
kbekddaddddddfddkebk
kgekddddddddcfddkegk
.keaddddddddfaddaek.
.keccdddddddaddccek.
kbekkcddddddddckkebk
keeakkddddddddkkaeek
kegddackkkkkkcadcegk
.kgddckaakkaakddcgk.
.kgdddakhkkhkaddcgk.
..kcddckkkkkkdddck..
...kccckaaaakccck...
....kbbbbbbbbbbk....
.....kkkkkkkkkk.....` },
  skraev: { colors: { k: '#140f1c', a: '#b5fff8', b: '#15808f', c: '#35d8dc', d: '#ffffff', e: '#a9b4d6', f: '#e9ecf7', g: '#0f3f52', h: '#ffe48a', i: '#f2b233', j: '#b5701f', l: '#e2b4ff', m: '#a94bff', n: '#5a16b8' }, rows: `
.....kkk..kkk.....
....kaaakkaaak....
...kabkkkkkkbak...
..kackkkllkkkcak..
.kacckklmmlkkccak.
.kccckknmmnkkccck.
.kccckkknnkkkccck.
.kbcckkkkkkkkccbk.
..kbbaakkkkaabbk..
...kddddddddddk...
..kaeeffffffeeak..
.kacccefeefecccak.
.kbbdggehheggdcbk.
kakbfddkijkddebkak
kakbffekjjkffebkak
.kakeffdkkdffekak.
.kkbkakaaaakakbkk.
...k.bkkbbkkb.k...
.....k..kk..k.....` },
  urso: { colors: { k: '#140f1c', a: '#ffffff', c: '#8fb4e0', d: '#e3edfb' }, rows: `
...kkk......kkk...
..kdddkkkkkkdddk..
.kdccdkaaaakdccdk.
.kdccddddddddccdk.
..kdddddddddddddk.
..kddddddddddddk..
..kddckddddkcddk..
..kdddkkddkkdddk..
..kddddddddddddk..
..kdddckkkkcdddk..
..kddckaakkakcdk..
..kcddakkkkkaddk..
...kcddckkkcddk...
....kcckaaakkck...
.....kkkkkkkkk....` },
};

/** As letras de um rosto, num quadro do tamanho certo para ele. */
function sheet(art: Art): string[][] {
  let rows = art.rows.slice(1).split('\n');
  const wide = Math.max(...rows.map((r) => r.length));
  rows = rows.map((r) => r.padEnd(wide, '.'));
  if (art.half) rows = rows.map((r) => r + [...r].slice(0, -1).reverse().join(''));
  const size = 60, mid = 20;
  const grid = Array.from({ length: size }, () => new Array<string>(size).fill('.'));
  const lay = (x: number, y: number, lines: readonly string[]) => lines.forEach((line, j) => [...line].forEach((ch, i) => { if (ch !== '.') grid[mid + y + j]![mid + x + i] = ch; }));
  for (const [x, y, p] of art.back ?? []) lay(x, y, p.split('/'));
  // O contorno separa a cabeça do que vem atrás dela.
  if (art.back) edge(rows).forEach(([i, j]) => { if (grid[mid + j]![mid + i] !== '.') grid[mid + j]![mid + i] = 'k'; });
  lay(0, 0, rows);
  for (const [x, y, p] of art.over ?? []) lay(x, y, p.split('/'));
  return grid;
}
/** As casas vazias encostadas no desenho. */
function edge(rows: readonly (string | string[])[]): [number, number][] {
  const out: [number, number][] = [];
  const at = (x: number, y: number) => (rows[y]?.[x] ?? '.') !== '.';
  for (let y = -1; y <= rows.length; y++) for (let x = -1; x <= rows[0]!.length; x++) if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) out.push([x, y]);
  return out;
}

/** O rosto pronto, no meio do quadro: um número por pixel, na ordem do canvas; zero é vazio. */
export function faceOf(kind: Kind): Uint32Array {
  const art = ARTS[kind];
  const grid = sheet(art);
  if (!art.colors.k || !art.rows.includes('.k')) for (const [x, y] of edge(grid)) grid[y]![x] = 'k';
  const on = grid.flatMap((row, y) => row.flatMap((ch, x) => (ch === '.' ? [] : [[x, y] as const])));
  const [xs, ys] = [on.map((p) => p[0]), on.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [dx, dy] = [Math.floor((FACE.w - (x1 - x0 + 1)) / 2) - x0, Math.floor((FACE.h - (y1 - y0 + 1)) / 2) - y0];
  const out = new Uint32Array(FACE.w * FACE.h);
  for (const [x, y] of on) {
    const [px, py] = [x + dx, y + dy];
    if (px < 0 || py < 0 || px >= FACE.w || py >= FACE.h) continue;
    const [r, g, b] = rgb(art.colors[grid[y]![x]!] ?? INK);
    out[py * FACE.w + px] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
  }
  return out;
}
/** Para os testes: o tamanho de cada rosto e as letras sem cor. */
export const checkFaces = () => (Object.entries(ARTS) as [Kind, Art][]).map(([kind, art]) => {
  const on = sheet(art).flatMap((row, y) => row.flatMap((ch, x) => (ch === '.' ? [] : [{ x, y, ch }])));
  const span = (v: number[]) => Math.max(...v) - Math.min(...v) + 1;
  return { kind, w: span(on.map((p) => p.x)), h: span(on.map((p) => p.y)), lost: [...new Set(on.map((p) => p.ch))].filter((ch) => !art.colors[ch]) };
});
