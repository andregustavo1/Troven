import type { Kind } from './life/species';
import { flame, type Ramp } from './paint/flame';
import type { Plot } from './penguin';

/** A alma de um apex: o rosto dele, escuro, dentro de uma chama que tem a sua cor e espalha uma aura. */
interface Soul { ramp: Ramp; face: readonly string[] }
const { floor, hypot, round, sin } = Math;
const soul = (colors: string, face: string): Soul => ({ ramp: colors.split(' ') as unknown as Ramp, face: face.split('/') });

/** `#` é a máscara, `b` o que nela é mais claro, `e` os olhos e `s` o sinal da testa. */
export const SOULS: Readonly<Partial<Record<Kind, Soul>>> = {
  coral: soul('#8a2a4a #f0607a #ffb0a0 #fff0e0', 'b.b.b.b.b/bb.bbb.bb/.#######./####s####/#ee#s#ee#/##ee#ee##/.#######./..#####../...#.#...'),
  mato: soul('#1f5a2a #4ab04a #b0e870 #f4ffd0', '..b...b../.bb.b.bb./..#####../.##bsb##./##e#s#e##/##ee#ee##/.#######./..##b##../...###...'),
  cebola: soul('#5a2a6a #b058c0 #f0a8e0 #fff0ff', '....s..../...###.../..#b#b#../.#b#s#b#./#be#s#eb#/#bee#eeb#/.#b#b#b#./..#####..'),
  fardo: soul('#6a4a1a #d08a2a #ffd070 #fff8d8', 'b.......b/bb.###.bb/.b##s##b./.###s###./.#e###e#./.#ee#ee#./..#####../..#b#b#../...###...'),
  colosso: soul('#2a4a9a #5a9af0 #b0e0ff #ffffff', '..b...b../.b#b.b#b./.#######./###bsb###/#ee#s#ee#/##e###e##/.##b#b##./..#####../...#b#...'),
  caveira: soul('#5a5a4a #b8b890 #f0ecc8 #ffffff', '..bbbbb../.bbbsbbb./bbbbsbbbb/bee#b#eeb/beeebeeeb/.bbb#bbb./..bbbbb../..b.b.b..'),
  semrosto: soul('#3a3a4a #8a8aa8 #d0d0e8 #ffffff', '..#####../.#######./#########/####s####/###s.s###/####s####/####s####/.#######./..#####..'),
  fenix: soul('#b8321f #f8a72c #ffe489 #ffffff', '.b..b..b./..b.b.b../..#####../.###s###./.#e#s#e#./.##e#e##./..##b##../...bbb.../....b....'),
  espiral: soul('#1a6a6a #3ad0c0 #a8fff0 #ffffff', '..#####../.#sssss#./#s#####s#/#s#sss#s#/#s#s#s#s#/#s#s##s##/.#s#ss##./..#####..'),
  ursorei: soul('#1b2f9e #2368ec #45b8ff #e6fbff', '.bb...bb./b##b.b##b/.#######./#########/#e#####e#/#ee###ee#/####b####/.##bsb##./..#####..'),
  zagaia: soul('#4a1a6a #e0482a #ffd08a #fff8e0', 's.b.s.b.s/b.b#s#b.b/#bb###bb#/##sssss##/##seseb##/.#sssss#./.##sbs##./..#sss#../...###...'),
  skraev: soul('#0f5a7a #35c8d0 #b0fff4 #ffffff', 'b..sss..b/#b.sss.b#/##b...b##/.#######./#########/#ee#s#ee#/##ee#ee##/.##bsb##./..##b##..'),
  alfa: soul('#4a0616 #d01a30 #ff6a4a #ffe4d0', 'b.......b/.b#...#b./b.#####.b/.b##s##b./.#ee#ee#./.##eee##./..#####../..#b#b#../...###...'),
  leviata: soul('#102a6a #2a6ad0 #6ac8f0 #e0fbff', '#.......#/##.....##/.##.#.##./.#######./##e#s#e##/#ee#s#ee#/.#######./..#.#.#../..#...#..'),
  verme: soul('#5a2a1a #b05a2a #f0a860 #ffe8c0', '..#####../.#b#b#b#./##.....##/#b.sss.b#/##.s.s.##/#b.sss.b#/##.....##/.#b#b#b#./..#####..'),
  torre: soul('#3a4a5a #8ab0c8 #fff0a0 #ffffff', '...#.#.../..#####../..##s##../..#eee#../..#ese#../..#eee#../..##s##../..#####../..#.#.#..'),
  eclipse: soul('#2a0a3a #8a2ad0 #ff8a2a #fff0a0', '..bbbbb../.b#####b./b#######b/b#e###e#b/b#ee#ee#b/b###s###b/b#######b/.b#####b./..bbbbb..'),
  // O rei dos pinguins, de coroa.
  penguin: soul('#34187a #7a3ad8 #ffce3a #fff6d0', 's...s...s/ss.sss.ss/sssssssss/.#######./#########/##e###e##/##e###e##/.###s###./..#####..'),
  nocego: soul('#0a0a1a #2a2a5a #6a5ad0 #c8b8ff', '.##...##./####.####/##.###.##/.##.#.##./.#e#s#e#./.##.#.##./##.###.##/####.####/.##...##.'),
};

const RAISED = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const shade = (hex: string, k: number) => `#${[1, 3, 5].map((i) => round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
const DARKS = new Map<Kind, { mask: string; edge: string }>();

/** (x, y) é o meio do rosto; `big` é o tamanho da chama. O rosto nunca muda de tamanho. */
export function drawSoul(plot: Plot, of: Kind, x: number, y: number, time: number, big = 1) {
  const s = SOULS[of];
  if (!s) return;
  const { ramp, face } = s;
  let dark = DARKS.get(of);
  if (!dark) DARKS.set(of, (dark = { mask: shade(ramp[0], 0.3), edge: shade(ramp[1], 0.62) }));
  [x, y] = [round(x), round(y)];
  // A aura: um halo pontilhado que respira.
  const r = round((15 + sin(time * 2.1) * 1.5) * big);
  for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
    const d = hypot(u, v) / r;
    if (d < 1 && (1 - d) * 0.8 > (RAISED[(y + v) & 3]![(x + u) & 3]! + 0.5) / 16) plot(x + u, y + v, ramp[1], 0.3);
  }
  const h = 22 * big;
  flame(plot, x, y + 8 * big, h, 7.4 * big, time, ramp, { thin: 0.2, wild: 0.7 });
  // Línguas que se soltam.
  for (let i = 0; i < 4; i++) {
    const u = (time * 0.7 + i / 4) % 1;
    const [px, py] = [x + sin(i * 2.6 + u * 5) * (4 + 4 * big), y + 8 * big - h * (0.55 + u * 0.75)];
    plot(px, py, ramp[u < 0.5 ? 2 : 1]);
    if (u < 0.6) plot(px, py + 1, ramp[1]);
  }
  const left = x - 4;
  const top = y - floor(face.length / 2) + round(sin(time * 2.6) * 0.6);
  for (const [j, row] of face.entries()) for (let i = 0; i < 9; i++) {
    const c = row[i];
    if (c && c !== '.') plot(left + i, top + j, c === '#' ? dark.mask : c === 'b' ? dark.edge : c === 'e' ? ramp[3] : ramp[2]);
  }
}
