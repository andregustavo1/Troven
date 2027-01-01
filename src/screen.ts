import type { Lamp, Picture } from './paint/room';
import { FAR, GLOW, LIT, SKY, as, blend, dither, pack } from './paint/surface';
import { LAVA, ROCK, T, type Terrain } from './terrain';
import type { Site } from './world/build';
import { chance, wave } from './world/random';
import type { Rgb, Sky } from './world/sky';

/**
 * A tela: um quadro de números, um por pixel do jogo, montado inteiro e mandado de uma vez ao canvas. A sala já vem
 * pintada; por cima entram os corpos, e no fim a luz, em degraus pontilhados, a água e o que cai do céu.
 */

/** Lado da célula de luz, em pixels: o mesmo do pontilhado. */
const CELL = 4;
const LEVELS = 9;
/** Quanto do paredão se vê depois da beira da sala, no lado em que o mundo acaba. */
export const RIM = 22;
const BAYER = Float32Array.from({ length: 16 }, (_, i) => (dither(i & 3, i >> 2) - 1 / 32) * 0.8);
const WHITE = pack('#ffffff');

/** Luz que anda: a lanterna de alguém, um vaga-lume, uma brasa. */
export type Glow = Pick<Lamp, 'x' | 'y' | 'r' | 'power' | 'color'>;

export class Screen {
  px = new Uint32Array(1);
  width = 1;
  height = 1;
  /** Canto de cima da câmera, em pixels da sala. */
  x = 0;
  y = 0;
  /** Luzes deste quadro, além das que já são da sala. */
  readonly glows: Glow[] = [];
  private image: ImageData | null = null;
  private pic!: Picture;
  private land!: Terrain;
  private grid = new Float32Array(4);
  /** Até onde a chuva desce em cada coluna de tijolos; 0 onde há teto desde o alto. */
  private roof = new Int16Array(1);
  private stars: { x: number; y: number; at: number }[] = [];

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    const bytes = new Uint8ClampedArray(width * height * 4);
    this.px = new Uint32Array(bytes.buffer);
    this.image = typeof ImageData === 'undefined' ? null : new ImageData(bytes, width, height);
  }

  /** Outra sala. */
  enter(site: Site, pic: Picture) {
    this.pic = pic;
    this.land = site.land;
    const { cols, rows, tiles } = site.land;
    this.roof = new Int16Array(cols);
    for (let c = 0; c < cols; c++) {
      if (site.back[c] || tiles[c] === 1) continue;
      let r = 0;
      while (r < rows && !tiles[r * cols + c] && !site.land.flood[r * cols + c]) r++;
      this.roof[c] = r * T;
    }
    this.stars = [];
    for (let y = 0; y < pic.height; y += 13) for (let x = 0; x < pic.width; x += 13) {
      const [sx, sy] = [x + Math.floor(chance(x, y, 71) * 13), y + Math.floor(chance(x, y, 72) * 13)];
      if (chance(x, y, 73) < 0.6 && sx < pic.width && sy < pic.height && pic.back[sy * pic.width + sx]! >>> 24 === SKY) this.stars.push({ x: sx, y: sy, at: chance(x, y, 74) });
    }
  }

  /** Começa um quadro com a câmera em (x, y): copia o pedaço da sala que se vê. */
  begin(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.glows.length = 0;
    const { pic, px, width, height } = this;
    const void0 = pic.theme.rock[0]!;
    const from = Math.max(0, -x);
    const to = Math.min(width, pic.width - x);
    for (let r = 0; r < height; r++) {
      const at = r * width;
      const row = y + r;
      if (row < 0 || row >= pic.height || to <= from) {
        px.fill(void0, at, at + width);
        // Abaixo da sala, a rocha continua por um pedaço.
        if (row >= pic.height && row < pic.height + 24) for (let c = from; c < to; c++) {
          const v = pic.back[(pic.height * 2 - 1 - row) * pic.width + x + c]!;
          if (v >>> 24 === LIT && this.land.solid(x + c, pic.height - 1)) px[at + c] = blend(v, void0, (row - pic.height + 1) / 24);
        }
        continue;
      }
      if (from) px.fill(void0, at, at + from);
      if (to < width) px.fill(void0, at + to, at + width);
      // Nos lados, igual: no fim do mundo o paredão ainda se vê por um pedaço, e depois é só escuro.
      for (const [c0, c1, edge] of [[Math.max(0, from - RIM), from, 0], [to, Math.min(width, to + RIM), pic.width - 1]] as const) for (let c = c0; c < c1; c++) {
        const past = edge ? x + c - edge : -(x + c);
        const v = pic.back[row * pic.width + (edge ? edge - past + 1 : past - 1)]!;
        if (v >>> 24 === LIT) px[at + c] = blend(v, void0, past / RIM);
      }
      px.set(pic.back.subarray(row * pic.width + x + from, row * pic.width + x + to), at + from);
    }
  }

  /** Um ponto, em coordenadas da sala. */
  readonly put = (x: number, y: number, color: number) => {
    x = (x | 0) - this.x;
    y = (y | 0) - this.y;
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.px[y * this.width + x] = color;
  };

  /** O mesmo, com a cor em texto e, se vier, a transparência. */
  readonly plot = (x: number, y: number, color: string, alpha = 1) => {
    x = Math.round(x) - this.x;
    y = Math.round(y) - this.y;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = y * this.width + x;
    this.px[i] = alpha >= 1 ? pack(color) : as(blend(this.px[i]!, pack(color), alpha), LIT);
  };

  readonly mist = (x: number, y: number, color: number, alpha: number) => {
    x = Math.round(x) - this.x;
    y = Math.round(y) - this.y;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = y * this.width + x;
    this.px[i] = blend(this.px[i]!, color, alpha);
  };

  /** Cor pintada da sala neste ponto: quem se camufla se tinge dela. */
  readonly under = (x: number, y: number): number => {
    const { pic } = this;
    x = Math.max(0, Math.min(pic.width - 1, x | 0));
    y = Math.max(0, Math.min(pic.height - 1, y | 0));
    return pic.front[y * pic.width + x]! || pic.back[y * pic.width + x]!;
  };

  sees(x: number, y: number, far = 0) {
    return x > this.x - far && y > this.y - far && x < this.x + this.width + far && y < this.y + this.height + far;
  }

  /** O céu da hora: estrelas, sol e lua, sempre atrás de tudo. */
  heavens(sky: Sky, time: number) {
    const { pic, px, width } = this;
    if (sky.stars > 0.05) for (const s of this.stars) {
      const [x, y] = [s.x - this.x, s.y - this.y];
      if (x < 0 || y < 0 || x >= width || y >= this.height || s.at > sky.stars) continue;
      const i = y * width + x;
      const beat = wave(time * 0.8 + s.at * 40, 5);
      if (px[i]! >>> 24 === SKY && beat > 0.3) px[i] = as(blend(px[i]!, WHITE, beat > 0.62 ? 0.95 : 0.55), GLOW);
    }
    // Sol e lua nascem de um lado da sala e se põem do outro.
    const disc = (t: number, r: number, color: number, moon: boolean) => {
      if (t < 0 || t > 1) return;
      // A lua mostra a sua fase; o sol, o pedaço que a lua tapa.
      const [bx, by, bite] = moon ? [(sky.wax ? -1 : 1) * r * (0.35 + sky.moon * 2.1), r * 0.2, sky.moon > 0.92 ? 0 : r * (1.02 + sky.moon * 0.35)] : [(1 - sky.eclipse) * r * 2.3, (1 - sky.eclipse) * -r * 0.6, sky.eclipse > 0.02 ? r * 1.02 : 0];
      const crown = moon ? 0 : sky.eclipse;
      const cx = Math.round(pic.width * (0.06 + 0.88 * t));
      const cy = Math.round(pic.height * 0.62 - Math.sin(t * Math.PI) * pic.height * 0.5);
      const halo = crown > 0.9 ? 9 : 3;
      for (let v = -r - halo; v <= r + halo; v++) for (let u = -r - halo; u <= r + halo; u++) {
        const d = Math.hypot(u, v);
        const [x, y] = [cx + u - this.x, cy + v - this.y];
        if (d > r + halo || x < 0 || y < 0 || x >= width || y >= this.height) continue;
        const i = y * width + x;
        const kind = px[i]! >>> 24;
        if (kind !== SKY && kind !== GLOW) continue;
        if (d <= r + 0.3) {
          if (bite && Math.hypot(u - bx, v - by) < bite) { if (!moon) px[i] = as(pack('#0a0812'), GLOW); continue; }
          px[i] = as(color, GLOW);
        } else if (!moon && dither(cx + u, cy + v) > (d - r) / (halo + 0.4) + (halo > 3 ? 0.25 - 0.25 * Math.cos(Math.atan2(v, u) * 7 + time * 0.4) : 0)) px[i] = as(blend(px[i]!, color, 0.5), SKY);
      }
    };
    if (sky.aurora > 0.05) this.aurora(sky.aurora, time);
    if (sky.shower > 0.1) this.meteors(sky.shower, time);
    const veil = sky.weather !== 'clear' && sky.force > 0.5;
    if (!veil) {
      // O dia é mais curto no inverno: o sol nasce mais tarde e se põe mais cedo.
      const half = 6.9 + sky.summer * 1.4;
      disc((sky.hour - 12.3 + half) / (half * 2), 9, pack(sky.phase === 'day' ? '#fff6cf' : '#ffd59a'), false);
      if (sky.moon > 0.04) disc(((sky.hour + 24 - 12.3 - half + 0.3) % 24) / (23.4 - half * 2), 7, pack('#eef2ff'), true);
    }
  }

  /** Cortinas de luz que ondulam no céu das noites frias. */
  private aurora(force: number, time: number) {
    const { px, width, height } = this;
    const [low, high] = [pack('#5affb4'), pack('#8a6aff')];
    for (let sx = 0; sx < width; sx++) {
      const x = sx + this.x;
      for (let band = 0; band < 2; band++) {
        const foot = this.pic.height * (0.24 + band * 0.12) + Math.sin(x * 0.017 + time * 0.12 + band * 2) * 16 + Math.sin(x * 0.041 - time * 0.21) * 7 - this.y;
        const long = 34 + Math.sin(x * 0.09 + time * 0.5 + band) * 13;
        const glow = force * (0.55 + 0.45 * Math.sin(x * 0.053 + time * 0.33 + band * 1.7));
        for (let y = Math.max(0, Math.round(foot - long)); y < Math.min(height, foot); y++) {
          const i = y * width + sx;
          if (px[i]! >>> 24 !== SKY) continue;
          const t = (foot - y) / long;
          const k = glow * (1 - t) * 0.6;
          if (dither(x, y + this.y) < k * 1.5) px[i] = as(blend(px[i]!, t < 0.45 ? low : high, 0.2 + k * 0.45), SKY);
        }
      }
    }
  }
  /** Estrelas caindo, uma aqui e outra ali. */
  private meteors(force: number, time: number) {
    const { px, width, height } = this;
    for (let lane = 0; lane < 5; lane++) {
      const beat = time / (2.6 + lane * 0.7) + lane * 0.37;
      const [turn, t] = [Math.floor(beat), (beat % 1) * 4];
      if (t > 1 || wave(turn * 7.3 + lane * 3, 97) > force) continue;
      const from = { x: this.pic.width * wave(turn * 12.9 + lane, 41), y: this.pic.height * 0.35 * wave(turn * 5.1 + lane * 2, 23) };
      for (let k = 0; k < 16; k++) {
        const [x, y] = [Math.round(from.x + t * 120 - k * 1.6 - this.x), Math.round(from.y + t * 52 - k * 0.7 - this.y)];
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const i = y * width + x;
        const kind = px[i]! >>> 24;
        if (kind === SKY || kind === GLOW) px[i] = as(blend(px[i]!, WHITE, 0.95 - k * 0.055), GLOW);
      }
    }
  }

  /** Um raio, do céu ao chão. */
  bolt(x: number, y: number, seed: number, age: number) {
    if (age > 0.09 && age < 0.15) return;
    const top = this.y - 4;
    let at = x + (wave(seed, 31) - 0.5) * 90;
    const steps = Math.max(4, Math.round((y - top) / 9));
    for (let i = 0; i < steps; i++) {
      const next = i === steps - 1 ? x : at + (x - at) / (steps - i) + (wave(seed + i * 5.7, 13) - 0.5) * 17;
      const [y0, y1] = [top + ((y - top) * i) / steps, top + ((y - top) * (i + 1)) / steps];
      for (let k = 0; k <= 9; k++) {
        const px0 = Math.round(at + ((next - at) * k) / 9);
        const py = Math.round(y0 + ((y1 - y0) * k) / 9);
        this.plot(px0, py, '#ffffff');
        if (age < 0.09) { this.plot(px0 + 1, py, '#bfeaff'); this.plot(px0 - 1, py, '#8fd0ff', 0.6); }
      }
      if (i > 1 && wave(seed + i * 9.1, 7) > 0.72) for (let k = 0; k < 12; k++) this.plot(Math.round(next + k * (i % 2 ? 1 : -1)), Math.round(y1 + k * 0.9), '#bfeaff', 0.8 - k * 0.05);
      at = next;
    }
    this.glows.push({ x, y: y - 6, r: 130, power: 0.9, color: [0.8, 0.95, 1.2] });
  }

  /** O que a sala tem na frente dos corpos. */
  front() {
    const { pic, px, width, height, x, y } = this;
    const from = Math.max(0, -x);
    const to = Math.min(width, pic.width - x);
    for (let r = Math.max(0, -y); r < Math.min(height, pic.height - y); r++) {
      let i = (y + r) * pic.width + x + from;
      for (let c = r * width + from; c < r * width + to; c++, i++) {
        const v = pic.front[i]!;
        if (v) px[c] = v;
      }
    }
  }

  /** Água e lava por cima de quem está dentro delas. */
  fluids(time: number, stir: (x: number) => number) {
    const { land, px, width, height, pic } = this;
    const w = pic.theme.water;
    const { falls } = land;
    const [c0, c1] = [Math.max(0, Math.floor(this.x / T)), Math.min(land.cols - 1, Math.floor((this.x + width) / T))];
    const [r0, r1] = [Math.max(0, Math.floor(this.y / T)), Math.min(land.rows - 1, Math.floor((this.y + height) / T))];
    for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) {
      const kind = land.flood[r * land.cols + c]!;
      if (!kind) continue;
      const top = r === 0 || !land.flood[(r - 1) * land.cols + c];
      const depth = land.water(c * T + 4, r * T + T - 1)!;
      // Encostada num teto de pedra a água não tem superfície: nem linha, nem marola.
      const open = depth > 0 && land.at(c, Math.floor((depth - 1) / T)) !== ROCK;
      for (let u = 0; u < T; u++) {
        const x = c * T + u;
        const sx = x - this.x;
        if (sx < 0 || sx >= width) continue;
        const swell = Math.sin(x / 9 + time * 1.9) * 0.9 + Math.sin(x / 23 - time * 1.1) * 0.8 + stir(x);
        for (let v = 0; v < T; v++) {
          const y = r * T + v;
          const sy = y - this.y;
          if (sy < 0 || sy >= height) continue;
          const i = sy * width + sx;
          const line = depth + (open ? Math.round(swell) : 0);
          const d = y - line;
          if (d < 0 && top) continue;
          const old = px[i]!;
          if (kind === LAVA) {
            const n = wave(x / 13 + Math.sin(y / 9 + time * 0.5) * 1.2 + time * 0.22, 9 + (y >> 3)) + wave(x / 5 - time * 0.4, 21 + (y >> 2)) * 0.3;
            px[i] = as(d < 1 ? w[4]! : d < 2 ? w[3]! : n > 0.82 - Math.min(0.2, 3 / (d + 4)) ? w[3]! : n > 0.55 ? w[2]! : d > 26 + n * 10 ? w[0]! : w[1]!, GLOW);
            continue;
          }
          const fall = falls.length && falls.find((f) => x >= f.x0 && x < f.x1 && y < f.y1 + 5);
          if (fall) {
            // Queda d'água: fios que descem depressa, cada um no seu passo, beira rasgada e espuma onde bate.
            const edge = Math.min(x - fall.x0, fall.x1 - 1 - x);
            const lane = chance(x, 7, 61);
            const run = y - time * (190 + lane * 90);
            if (edge < 2 && wave(run / 9 + lane * 50, 5) < 0.45 - edge * 0.2) continue;
            const near = fall.y1 - y;
            if (near < 7 && wave(x / 3 + time * 9, 12 + (y & 3)) > near / 11) { px[i] = as(blend(old, WHITE, 0.82), LIT); continue; }
            const n = wave(run / (11 + lane * 12), x & 31);
            px[i] = as(blend(old, n > 0.74 ? WHITE : n > 0.4 ? w[4]! : w[3]!, n > 0.74 ? 0.78 : n > 0.4 ? 0.6 : 0.5), LIT);
            continue;
          }
          if (d < 1 && open) {
            px[i] = as(blend(old, w[4]!, 0.85), LIT);
            continue;
          }
          // Mais fundo, mais fechada; faixas de luz descem ondulando.
          const ray = d < 60 && dither(x, y) < 0.5 && wave((x + d * 0.5) / 11 + time * 0.35, 31) > 0.72 ? 0.14 : 0;
          const thick = 0.34 + Math.min(0.24, d / 260) - ray;
          px[i] = as(blend(old, d < 3 && open ? w[3]! : w[2 - (d > 46 + dither(x, y) * 14 ? 1 : 0)]!, thick), old >>> 24 === GLOW ? GLOW : LIT);
        }
      }
    }
  }

  /** Chuva, neve, cinza e areia: só onde o céu alcança. */
  fall(sky: Sky, time: number) {
    const { weather, force, wind } = sky;
    if (force < 0.05 || weather === 'clear' || weather === 'cloud') return;
    const { roof, width, height } = this;
    if (weather === 'fog') {
      // Da cor do céu desta hora: de noite, a neblina também é escura.
      const base = this.pic.theme.sky[this.pic.theme.sky.length - 2]!;
      const hue = (shift: number, k: number) => Math.min(255, ((base >>> shift) & 255) * k) << shift;
      const fog = (0xff000000 | hue(0, sky.tint[0]) | hue(8, sky.tint[1]) | hue(16, sky.tint[2])) >>> 0;
      const { cols, rows } = this.land;
      const cell = (c: number, r: number) => this.pic.open[(r < 0 ? 0 : r >= rows ? rows - 1 : r) * cols + (c < 0 ? 0 : c >= cols ? cols - 1 : c)]!;
      const open = (x: number, y: number) => {
        const [fx, fy] = [x / T - 0.5, y / T - 0.5];
        const [c, r] = [Math.floor(fx), Math.floor(fy)];
        const [u, v] = [fx - c, fy - r];
        return (cell(c, r) * (1 - u) + cell(c + 1, r) * u) * (1 - v) + (cell(c, r + 1) * (1 - u) + cell(c + 1, r + 1) * u) * v;
      };
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const [wx, wy] = [x + this.x, y + this.y];
        const air = open(wx, wy) * force;
        if (air < 0.05) continue;
        const thick = air * (0.14 + 0.62 * wave(wx / 60 + time * 0.16 + wy / 90, 3) * wave(wy / 26 + wave(wx / 45 - time * 0.1, 8), 4));
        // Véus lisos, um por cima do outro. Só a beira de cada um é pontilhada, e de leve: pontos fortes viravam uma rede na tela.
        const veil = Math.min(6, Math.floor(thick * 11 + dither(wx, wy) * 0.7));
        if (veil > 0) this.px[y * width + x] = blend(this.px[y * width + x]!, fog, veil * 0.075);
      }
      return;
    }
    const wet = weather === 'rain' || weather === 'storm';
    const [count, speed, long] = wet ? [Math.round(width * 0.42 * force), 420, 7] : weather === 'sand' ? [Math.round(width * 0.7 * force), 46, 5] : weather === 'blizzard' ? [Math.round(width * 0.9 * force), 120, 2] : [Math.round(width * 0.34 * force), 34, 1];
    const color = wet ? pack('#b8d4e6') : weather === 'ash' ? pack('#8d8088') : weather === 'sand' ? pack('#f0cf94') : WHITE;
    const drift = weather === 'sand' ? 330 * Math.sign(wind || 1) : weather === 'blizzard' ? 240 * wind : wet ? 120 * wind : 26 * wind;
    const tall = height + 40;
    for (let k = 0; k < count; k++) {
      const a = chance(k, 1, 91);
      const rate = speed * (0.75 + chance(k, 2, 91) * 0.5);
      const run = time * rate + a * tall;
      const lap = Math.floor(run / tall);
      const y = Math.floor(run - lap * tall) - 20 + this.y - (this.y % 1);
      const sway = wet ? 0 : Math.sin(time * 1.3 + k) * 5;
      const span = width + 60;
      const raw = chance(k, lap, 92) * span + (time * drift * (0.7 + a * 0.6)) + sway;
      const x = Math.floor((((raw - this.x) % span) + span) % span) - 30 + this.x;
      const c = Math.floor(x / T);
      if (c < 0 || c >= roof.length) continue;
      const base = roof[c]!;
      // A chuva para no primeiro teto; neve, cinza e areia o vento leva até debaixo dele, onde se vê o céu.
      if (wet ? !base || y > base : y < 0 || y >= this.pic.height || this.pic.open[Math.floor(y / T) * this.land.cols + c]! < 0.4) continue;
      if (wet && base - y < 7 && base <= this.pic.height - 8) {
        // Respingo.
        this.mist(x - 1 - (k % 2), base - 1, color, 0.5);
        this.mist(x + 1 + (k % 2), base - 1, color, 0.5);
        this.mist(x + (k % 3) - 1, base - 2, color, 0.7);
        continue;
      }
      for (let u = 0; u < long; u++) this.mist(x - (wet || weather === 'sand' ? (u * drift) / (wet ? 420 : 160) : u), y - (weather === 'sand' ? 0 : u), color, wet ? 0.42 : weather === 'sand' ? 0.4 : 0.85);
      if (weather === 'snow' && k % 5 === 0) this.mist(x + 1, y, color, 0.8);
    }
  }

  /** A luz: a do céu, que entra pelas aberturas, mais a de cada fonte. */
  shade(sky: Sky, time: number) {
    const { pic, px, width, height, land } = this;
    const { cols, rows } = land;
    const { dark, lit, ambient } = pic.theme;
    const [ox, oy] = [((this.x % CELL) + CELL) % CELL, ((this.y % CELL) + CELL) % CELL];
    const [gw, gh] = [Math.ceil((width + ox) / CELL), Math.ceil((height + oy) / CELL)];
    if (this.grid.length < gw * gh * 4) this.grid = new Float32Array(gw * gh * 4);
    const { grid } = this;
    const { open } = pic;
    const day = sky.day + sky.flash * 0.7;
    const [dr, dg, db] = sky.flash ? [1.1, 1.15, 1.3] : sky.light;
    const at = (c: number, r: number) => open[(r < 0 ? 0 : r >= rows ? rows - 1 : r) * cols + (c < 0 ? 0 : c >= cols ? cols - 1 : c)]!;
    for (let j = 0; j < gh; j++) {
      const fy = (this.y - oy + j * CELL + 2) / T - 0.5;
      const r = Math.floor(fy);
      const v = fy - r;
      for (let i = 0; i < gw; i++) {
        const fx = (this.x - ox + i * CELL + 2) / T - 0.5;
        const c = Math.floor(fx);
        const u = fx - c;
        const o = ((at(c, r) * (1 - u) + at(c + 1, r) * u) * (1 - v) + (at(c, r + 1) * (1 - u) + at(c + 1, r + 1) * u) * v) * day;
        const k = (j * gw + i) * 4;
        grid[k] = ambient + o;
        grid[k + 1] = ambient + o * dr;
        grid[k + 2] = ambient + o * dg;
        grid[k + 3] = ambient + o * db;
      }
    }
    const add = (x: number, y: number, r: number, power: number, color: Rgb) => {
      const [i0, i1] = [Math.max(0, Math.floor((x - r - this.x + ox) / CELL)), Math.min(gw - 1, Math.floor((x + r - this.x + ox) / CELL))];
      const [j0, j1] = [Math.max(0, Math.floor((y - r - this.y + oy) / CELL)), Math.min(gh - 1, Math.floor((y + r - this.y + oy) / CELL))];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const [dx, dy] = [this.x - ox + i * CELL + 2 - x, this.y - oy + j * CELL + 2 - y];
        const l = power * (1 - Math.sqrt(dx * dx + dy * dy) / r);
        if (l <= 0) continue;
        const k = (j * gw + i) * 4;
        grid[k]! += l;
        grid[k + 1]! += l * color[0];
        grid[k + 2]! += l * color[1];
        grid[k + 3]! += l * color[2];
      }
    };
    for (const l of pic.lamps) {
      if (!this.sees(l.x, l.y, l.r)) continue;
      const beat = l.kind === 'fire' ? 0.9 + wave(time * 6 + l.x, 3) * 0.16 : l.kind === 'pulse' ? 0.72 + 0.28 * Math.sin(time * 1.4 + l.x) : 1;
      add(l.x, l.y, l.r * (l.kind === 'fire' ? 0.96 + beat * 0.05 : 1), l.power * beat, l.color);
    }
    for (const g of this.glows) add(g.x, g.y, g.r, g.power, g.color);

    const [far0, far1, far2] = sky.tint.map((v) => Math.round((v + sky.flash * 0.6) * 256)) as [number, number, number];
    const low = [0, 0, 0];
    const high = [0, 0, 0];
    for (let j = 0; j < gh; j++) {
      const [y0, y1] = [Math.max(0, j * CELL - oy), Math.min(height, (j + 1) * CELL - oy)];
      for (let i = 0; i < gw; i++) {
        const k = (j * gw + i) * 4;
        const sum = grid[k]!;
        const l = sum < 0 ? 0 : sum > 1 ? 1 : sum;
        const f = l * LEVELS;
        const step = Math.floor(f);
        const rest = f - step;
        const [p, q] = [step / LEVELS, Math.min(1, (step + 1) / LEVELS)];
        for (let n = 0; n < 3; n++) {
          const hue = sum > 0 ? (lit[n]! * grid[k + 1 + n]!) / sum : lit[n]!;
          low[n] = (dark[n]! * (1 - p) + hue * p) * 256;
          high[n] = (dark[n]! * (1 - q) + hue * q) * 256;
        }
        const x0 = Math.max(0, i * CELL - ox);
        const x1 = Math.min(width, (i + 1) * CELL - ox);
        // Números soltos e inteiros: esta é a conta que mais se repete no jogo.
        const l0 = low[0]! | 0, l1 = low[1]! | 0, l2 = low[2]! | 0;
        const h0 = high[0]! | 0, h1 = high[1]! | 0, h2 = high[2]! | 0;
        for (let y = y0; y < y1; y++) {
          const by = ((y + oy) & 3) * 4;
          for (let x = x0, a = y * width + x0; x < x1; x++, a++) {
            const c = px[a]!;
            const kind = c >>> 24;
            if (kind === GLOW) {
              px[a] = (c | 0xff000000) >>> 0;
              continue;
            }
            let red, green, blue;
            if (kind === SKY || kind === FAR) {
              red = ((c & 255) * far0) >> 8;
              green = (((c >> 8) & 255) * far1) >> 8;
              blue = (((c >> 16) & 255) * far2) >> 8;
            } else if (rest + BAYER[by + ((x + ox) & 3)]! >= 1) {
              red = ((c & 255) * h0) >> 8;
              green = (((c >> 8) & 255) * h1) >> 8;
              blue = (((c >> 16) & 255) * h2) >> 8;
            } else {
              red = ((c & 255) * l0) >> 8;
              green = (((c >> 8) & 255) * l1) >> 8;
              blue = (((c >> 16) & 255) * l2) >> 8;
            }
            if (red > 255) red = 255;
            if (green > 255) green = 255;
            if (blue > 255) blue = 255;
            px[a] = (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
          }
        }
      }
    }
  }

  /** Escurece em pontilhado, de 0 a 1; com `iris`, fecha em volta de um ponto. */
  fade(k: number, iris?: { x: number; y: number }) {
    if (k <= 0) return;
    const { px, width, height } = this;
    const [cx, cy] = iris ? [iris.x - this.x, iris.y - this.y] : [0, 0];
    const far = Math.hypot(width, height) * (1 - k);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const v = iris ? (Math.hypot(x - cx, y - cy) - far) / 14 + 0.5 : k * 1.1;
      if (v > dither(x, y)) px[y * width + x] = 0xff0c070a;
    }
  }

  /** Quanto está claro neste ponto da tela, de 0 a 1, já com a luz. */
  light(x: number, y: number) {
    const c = this.px[Math.max(0, Math.min(this.height - 1, y)) * this.width + Math.max(0, Math.min(this.width - 1, x))]!;
    return ((c & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + ((c >> 16) & 255) * 0.11) / 255;
  }

  show(ctx: CanvasRenderingContext2D, shakeX = 0, shakeY = 0) {
    if (!this.image) return;
    ctx.putImageData(this.image, shakeX, shakeY);
  }
}
