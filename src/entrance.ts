import { hash } from './flame';
import type { Plot } from './penguin';
import { mix } from './spear';

/** Momentos das entradas dos chefes, em segundos. Enquanto entram, ninguém os fere nem se machuca neles. */
export const ENTRY = {
  /** A bola que rola, a que cai em cima, o chapéu e os braços. */
  snowman: { roll: 0.95, head: 1.35, hat: 1.95, arms: 2.15, end: 2.6 },
  /** Olhos no escuro, depois a sombra toma corpo e ele uiva. */
  shadow: { form: 0.95, howl: 1.85, end: 2.6 },
  /** Salta de tronco em tronco no fundo e despenca do alto. */
  hunter: { hops: 1.3, fall: 1.65, land: 1.88, howl: 2.25, end: 2.9 },
  /** Três ecos correm até o mesmo ponto e viram um só. */
  spirit: { gap: 0.3, run: 0.8, form: 1.4, howl: 1.95, end: 2.6 },
  /** O gelo cresce, trinca três vezes e estoura. */
  bear: { grown: 0.85, cracks: [1.15, 1.45, 1.7], burst: 1.95 },
  /** Três tremores antes de sair da nevasca; ao chegar, ergue-se e pisa. */
  mammoth: { tremors: [0.25, 0.75, 1.25], walk: 1.5, rear: 3.02, stomp: 3.6, end: 3.85 },
  /** Um vulto cruza o céu; ela desce de asas fechadas, freia e as abre. */
  phoenix: { pass: 1.35, swoop: 2.05, open: 2.3, end: 3.1 },
  /** O relógio se desenha, os olhos abrem aos pares, o corpo se junta e desce. */
  skraev: { dial: 1.3, eyes: 1.45, eyes2: 1.75, form: 2.05, formed: 3, land: 3.4 },
} as const;

/** Fração do caminho entre dois instantes, de 0 a 1. */
export const between = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)));

/** Par de olhos que se abre no escuro: dois traços inclinados com um halo em volta. */
export function drawEyes(plot: Plot, x: number, y: number, open: number, apart: number, wide: number, color: string, halo: string) {
  if (open <= 0) return;
  const tall = open > 0.6 ? 2 : 1;
  for (const side of [-1, 1]) for (let u = -1; u <= wide; u++) for (let v = -1; v <= tall; v++) {
    const rim = u < 0 || u === wide || v < 0 || v === tall;
    if (rim && ((u < 0 || u === wide) && (v < 0 || v === tall))) continue;
    // O canto de fora sobe.
    const lift = u >= wide - 1 ? 1 : 0;
    plot(Math.round(x) + side * (Math.ceil(apart / 2) + u), Math.round(y) - v - lift, rim ? halo : v === tall - 1 && u < 2 && open > 0.9 ? '#ffffff' : color);
  }
}

/** Fumaça que sai do chão e se enrola em volta de `x`. */
export function drawSmoke(plot: Plot, x: number, groundY: number, time: number, strength: number, tones: readonly string[]) {
  for (let i = 0; i < 150 * strength; i++) {
    const t = (time * (0.5 + hash(i, 3) * 0.5) + hash(i, 5)) % 1;
    const a = i * 2.4 + time * 2.2;
    const far = (30 - t * 16) * (0.35 + hash(i, 7) * 0.65);
    const [px, py] = [Math.round(x + Math.cos(a) * far), Math.round(groundY - 1 - t * 46)];
    const size = t < 0.4 ? 5 : t < 0.75 ? 4 : 2;
    for (let u = 0; u < size; u++) for (let v = 0; v < size; v++) if ((size < 4 || (u % (size - 1) !== 0 || v % (size - 1) !== 0)) && py - v < groundY) plot(px + u, py - v, tones[i % tones.length]!);
  }
}

/** Sombra no chão de quem vai cair ali. */
export function drawShade(plot: Plot, x: number, groundY: number, half: number, color: string) {
  for (let u = -Math.round(half); u <= half; u++) for (let v = 0; v < 2; v++) if (v === 0 || Math.abs(u) < half * 0.7) plot(Math.round(x) + u, groundY + v, color);
}

const SPIRES = [[-27, 46, 8, -0.16], [27, 50, 8, 0.18], [-15, 68, 10, -0.05], [15, 72, 10, 0.07], [0, 82, 11, 0]] as const;
const ICE = ['#2f7fa8', '#5aabc8', '#a6e0ec', '#eafcff'] as const;

/** Bloco de cristais que sobe do chão. `shell` desenha só as arestas, por cima de quem está dentro. */
export function drawIce(plot: Plot, x: number, groundY: number, grown: number, shell: boolean) {
  for (const [i, [at, high, half, lean]] of SPIRES.entries()) {
    const part = between(grown, i * 0.1, 0.6 + i * 0.1);
    const tall = Math.round(high * (1 - (1 - part) ** 3));
    for (let v = 0; v < tall; v++) {
      const tip = tall - v;
      const r = Math.min(half, tip * 0.75);
      const cx = x + at + lean * v;
      for (let u = Math.ceil(-r); u <= r; u++) {
        const edge = Math.abs(u - Math.round(r * 0.2)) < 1 || u - 1 < -r || u + 1 > r;
        if (shell && !edge && !(u < -r * 0.4 && (u + v) % 7 < 2)) continue;
        plot(Math.round(cx) + u, groundY - 1 - v, edge ? ICE[u > r * 0.5 ? 1 : 3] : ICE[u < -r * 0.3 ? 2 : u < r * 0.2 ? 1 : 0]);
      }
    }
  }
}

/** Trincas que se espalham do meio do gelo; `count` é quantas vezes ele já estalou. */
export function drawCracks(plot: Plot, x: number, groundY: number, count: number) {
  for (let n = 0; n < count * 4; n++) {
    let [px, py, a] = [x, groundY - 36, n * 2.1 + 0.4];
    for (let k = 0; k < 16 + (n % 3) * 9; k++) {
      a += (hash(k >> 1, n + 60) - 0.5) * 0.9;
      px += Math.cos(a);
      py += Math.sin(a);
      if (py >= groundY) break;
      plot(Math.round(px), Math.round(py), k % 5 ? '#0f3459' : '#ffffff');
    }
  }
}

/** O relógio de luz se desenhando no ar, com os ponteiros cada vez mais rápidos. */
export function drawDial(plot: Plot, cx: number, cy: number, t: number, time: number, tones: readonly [string, string, string], other: readonly [string, string, string]) {
  const dot = (a: number, r: number, k: number) => {
    const cos = Math.cos(a);
    plot(Math.round(cx + cos * r), Math.round(cy + Math.sin(a) * r), (cos > 0 ? tones : other)[k]!);
  };
  // Cada metade nasce no alto e desce pelo seu lado.
  for (const side of [1, -1]) {
    const end = Math.PI * Math.min(1, t * 1.5);
    for (let s = 0; s < end; s += 0.025) {
      const a = -Math.PI / 2 + s * side;
      dot(a, 24, end - s < 0.25 && t < 0.66 ? 2 : 1);
      if (s < Math.PI * between(t, 0.2, 0.9)) dot(a, 19, 0);
    }
  }
  for (let i = 0; i < 12; i++) if (t > 0.35 + i * 0.045) for (let k = i % 3 ? 21 : 19; k < (i % 3 ? 24 : 27); k += 0.5) dot(-Math.PI / 2 + (i / 12) * Math.PI * 2, k, i % 3 ? 1 : 2);
  const spin = time * time * 5;
  if (t > 0.5) for (const [a, long] of [[spin, 17], [-spin * 0.4, 12]] as const) for (let k = 0; k < long * between(t, 0.5, 0.8); k += 0.5) dot(a, k, 1);
  // Faíscas atraídas para o centro.
  for (let i = 0; i < 26; i++) {
    const k = 1 - ((time * 0.9 + hash(i, 11)) % 1);
    dot(i * 2.4 + time, 8 + k * 56, i % 3);
  }
}

/** Escurece ou tinge: 0 é a cor original, 1 é `toward`. */
export const veiled = (toward: string, amount: number) => {
  const seen = new Map<string, string>();
  return (color: string) => {
    let tone = seen.get(color);
    if (!tone) seen.set(color, tone = mix(color, toward, amount));
    return tone;
  };
};
