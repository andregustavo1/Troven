import { Nav, PENGUIN_LEGS } from '../nav';
import { AIR, FALL, FALL_HIGH, FALL_LOW, LAVA, LEDGE, RISE, RISE_HIGH, RISE_LOW, ROCK, T, Terrain, WATER } from '../terrain';
import { BURROWS, SHELTERS, doorsOf, outdoor, plan as planOf, type Door, type Landmark, type RoomPlan } from './atlas';
import { between, chance, dice, hills, noise, seedOf, wave, type Dice } from './random';

/**
 * O terreno de cada sala, sempre o mesmo, feito a partir do mapa: primeiro a forma do estilo dela, depois as saídas, as
 * tocas e os esconderijos, e no fim uma conferência com o próprio corpo do pinguim, que abre passagem onde faltar.
 */

/** Um lugar plano: meio do chão, largura e altura livres, em pixels. */
export interface Place { x: number; y: number; wide: number; tall: number }
/** Chapéu de cogumelo gigante em que se pisa: meio, alto, meia largura e o chão de onde sobe; sem `base`, é uma orelha presa ao pé, para o lado `side`. */
export interface Cap { x: number; y: number; r: number; base: number; side: 1 | -1; hue: number }
/** Bolsa de ar debaixo d'água: meio, a linha da água nela e a largura. */
export interface Bubble { x: number; y: number; wide: number }
/** Boca de um túnel; entra-se empurrando para o lado `side`. */
export interface Burrow { key: string; to: string; x: number; y: number; side: 1 | -1 }

export interface Site {
  plan: RoomPlan;
  land: Terrain;
  nav: Nav;
  doors: readonly Door[];
  burrows: readonly Burrow[];
  /** 1 onde há parede no fundo; 0 onde se vê o céu. */
  back: Uint8Array;
  /** Lugares planos, do mais largo ao mais estreito; e os do fundo d'água. */
  floors: readonly Place[];
  beds: readonly Place[];
  /** Esconderijos: buracos com uma entrada só. */
  hollows: readonly Place[];
  marks: ReadonlyMap<Landmark, Place>;
  /** Troncos de árvore: meio, alto, pé e largura. */
  trunks: readonly { x: number; y0: number; y1: number; r: number }[];
  caps: readonly Cap[];
  air: readonly Bubble[];
  /** Onde a rocha é madeira, nas copas: 1 é galho, 2 é tronco. */
  wood: Uint8Array | null;
  /** Escoras das minas: meio, teto e chão. */
  props: readonly { x: number; y0: number; y1: number; r: number }[];
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (t: number) => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
const SOFT = [RISE, FALL, RISE_LOW, RISE_HIGH, FALL_HIGH, FALL_LOW];

/** Largura de chão plano, em tijolos, que cada marco pede. */
const NEEDS: Partial<Record<Landmark, number>> = {
  wreck: 20, igloos: 26, market: 14, throne: 16, giant: 24, ribcage: 18, gate: 8, arena: 28, bigTree: 10, forge: 40, meteor: 14, hearth: 8, tower: 6, camp: 8, nest: 8, statues: 12,
  ark: 34, pier: 18, saltmen: 16, city: 30, vents: 16, whale: 36, bell: 9, rails: 18, lift: 12, drill: 20, cavein: 14, eldercap: 20, ring: 14, queen: 18, honeyfall: 10,
  bloom: 14, treehouse: 16, windmill: 13, observatory: 20, monoliths: 26, balloon: 18, hamlet: 28, drowned: 16, sprout: 9, watch: 9, colossus: 36, hourglass: 15, oasis: 20, fulgur: 10, tomb: 18,
};
/** As regiões do mapa de fora, feitas depois: nelas o marco procura o canto mais alto do salão. */
const OUTER: readonly string[] = ['salt', 'abyss', 'mine', 'fungi', 'hive', 'canopy', 'plains', 'ashwood', 'dunes'];
/** Regiões em que o chão se alisa embaixo dos marcos, para eles não ficarem com um lado no ar. */
const LEVEL = ['salt', 'plains', 'ashwood', 'dunes'];
/** Onde o chão fica debaixo d'água, os marcos também ficam. */
const SUNK = ['reef', 'abyss'];

export function build(id: string): Site {
  const plan = planOf(id);
  for (let k = 0; ; k++) {
    const made = new Maker(plan, seedOf(id) + (plan.seed ?? 0) * 977 + k * 7919).make();
    if (made || k > 6) {
      if (!made) throw new Error(`Sala sem passagem: ${id}`);
      return made;
    }
  }
}

interface Spot { c: number; r: number }

export class Maker {
  readonly land: Terrain;
  readonly back: Uint8Array;
  readonly doors: Door[];
  readonly cols: number;
  readonly rows: number;
  private random: Dice;
  private hollows: Place[] = [];
  private burrows: Burrow[] = [];
  private trunks: { x: number; y0: number; y1: number; r: number }[] = [];
  private caps: Cap[] = [];
  private air: Bubble[] = [];
  private wood: Uint8Array | null = null;
  private props: { x: number; y0: number; y1: number; r: number }[] = [];
  /** Onde se pisa para usar as saídas de cima e de baixo: o pé do cipó e a boca do poço. */
  private feet = new Map<string, Spot>();
  /** Colunas em que não se mexe mais: saídas e poços. */
  private kept: Uint8Array;

  constructor(readonly plan: RoomPlan, private seed: number) {
    this.cols = plan.w * 48;
    this.rows = plan.h * 24;
    this.land = new Terrain(this.cols, this.rows);
    this.back = new Uint8Array(this.cols * this.rows);
    this.kept = new Uint8Array(this.cols);
    this.doors = doorsOf(plan.id);
    this.random = dice(seed);
  }

  make(): Site | null {
    const { plan } = this;
    ({ open: () => this.open(), forest: () => this.open(), bowl: () => this.open(), cave: () => this.cave(), flood: () => this.cave(), ribs: () => this.ribs(),
      built: () => this.built(), cliff: () => this.cliff(), shaft: () => this.shaft(), temple: () => this.temple(),
      dune: () => this.open(), boughs: () => this.open(), mine: () => this.mine(), caps: () => this.grove(), comb: () => this.comb() })[plan.style]();
    this.digMouths();
    this.shelter();
    this.exits();
    this.seal();
    if (plan.style !== 'temple') this.tidy();
    // A rua do mercado termina no portão, no mesmo pavimento do trono.
    if (plan.id === 'vi1' || plan.id === 'ca1') {
      const row = this.doors.find(d => d.key === 'vi1-ca1')!.at;
      const start = plan.id === 'vi1' ? this.cols - 23 : 0;
      this.fill(start,row-7,this.cols-1,row-1,AIR);
      // O castelo já tem piso, com alçapões de uma via sobre as cordas.
      if (plan.id === 'vi1') this.fill(start,row,this.cols-1,row,ROCK);
    }
    this.flood();
    this.plant(true);
    let nav = this.repair();
    if (!nav) return null;
    nav = this.tuck(nav);
    if (!nav) return null;
    this.plant(false);
    // O que o conserto abriu abaixo da linha d'água também se enche.
    if (plan.water !== undefined) { this.land.fill(Math.round(plan.water * this.rows)); this.bubbles(); nav.soak(); }
    nav.exits = this.doors.map((d) => (d.side === 'left' || d.side === 'right' ? { x: d.side === 'left' ? 6 : this.land.width - 6, y: d.at * T } : { x: (d.at + 0.5) * T, y: d.side === 'up' ? 14 : this.land.height - 4 }));
    // No fundo de uma toca não se põe marco nenhum.
    const floors = this.level().filter((f) => !this.burrows.some((b) => Math.abs(f.y - b.y) < 9 && Math.abs(f.x - b.x) < f.wide / 2 + 9 && f.wide < 90));
    const beds = this.level(true);
    const marks = this.landmarks(SUNK.includes(plan.region) || plan.has?.includes('drowned') ? [...floors, ...beds] : floors);
    return { plan, land: this.land, nav, doors: this.doors, burrows: this.burrows, back: this.back, floors, beds, hollows: this.hollows, marks, trunks: this.trunks, caps: this.caps, air: this.air, wood: this.wood, props: this.props };
  }

  /** Plataforma fina colada em outra, ou no chão, prende quem quer descer: sai. */
  private unstack() {
    for (let c = 0; c < this.cols; c++) for (let r = this.rows - 2; r > 0; r--) if (this.at(c, r) === LEDGE && (this.at(c, r - 1) === LEDGE || this.at(c, r + 1) >= ROCK && this.at(c, r + 1) !== LEDGE)) this.land.set(c, r, AIR);
  }

  /** No lado sem passagem o mundo acaba: um paredão de cima a baixo, sem vão nenhum. */
  private seal() {
    const { cols, rows } = this;
    for (const side of ['left', 'right'] as const) if (!this.side(side).length) for (const c of side === 'left' ? [0, 1] : [cols - 1, cols - 2]) this.fill(c, 0, c, rows - 1);
  }

  // ------------------------------------------------------------------ ferramentas

  private at = (c: number, r: number) => this.land.at(c, r);
  private free = (c: number, r: number) => this.land.at(c, r) !== ROCK;

  private fill(c0: number, r0: number, c1: number, r1: number, tile = ROCK) {
    for (let r = Math.max(0, r0); r <= Math.min(this.rows - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(this.cols - 1, c1); c++) this.land.set(c, r, tile);
  }

  /** Abre um vão dentro da terra: fica com parede no fundo. */
  /** Uma tábua de ponta a ponta do vão: não entra na rocha. */
  private plank(c0: number, r: number, c1: number) {
    for (let c = Math.max(0, c0); c <= Math.min(this.cols - 1, c1); c++) if (this.at(c, r) === AIR) this.land.set(c, r, LEDGE);
  }

  private dig(c0: number, r0: number, c1: number, r1: number) {
    for (let r = Math.max(0, r0); r <= Math.min(this.rows - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(this.cols - 1, c1); c++) {
      if (this.at(c, r) === ROCK) this.back[r * this.cols + c] = 1;
      this.land.set(c, r, AIR);
    }
  }

  /** Câmara de chão quase plano na linha `r`. */
  private chamber(c: number, r: number, rx: number, ry: number) {
    const s = Math.floor(this.random() * 1e6);
    for (let x = Math.ceil(c - rx); x <= c + rx; x++) {
      const u = (x - c) / rx;
      const arch = Math.sqrt(Math.max(0, 1 - u * u));
      const roof = r - Math.max(3, Math.round(ry * 1.7 * arch ** 0.7 + (wave(x / 5, s) - 0.5) * 3));
      const base = r + Math.round((hills(x / 12, s + 3) - 0.45) * 3 * arch) - (arch < 0.55 ? Math.round((0.55 - arch) * 5) : 0);
      if (base > roof + 2) this.dig(x, Math.max(2, roof), x, Math.min(this.rows - 3, base - 1));
    }
  }

  /** Um corredor entre dois pontos de chão: em rampa, se couber; se não, com um poço e um cipó no meio. */
  private tunnel(a: Spot, b: Spot, tall = 5) {
    const way = b.c >= a.c ? 1 : -1;
    const dc = Math.abs(b.c - a.c);
    const dr = b.r - a.r;
    const s = Math.floor(this.random() * 1e6);
    const carve = (c: number, r: number) => {
      const roof = r - tall - Math.round(wave(c / 4, s) * 2);
      this.dig(c, Math.max(1, roof), c, r - 1);
    };
    if (Math.abs(dr) <= Math.max(0, dc - 4) * 0.8) {
      for (let i = 0; i <= dc; i++) carve(a.c + i * way, a.r + Math.round(dr * smooth((i - 1) / Math.max(1, dc - 2))));
      return;
    }
    const at = a.c + way * Math.round(dc * between(this.random, 0.35, 0.65));
    for (let c = a.c; c !== at + way; c += way) carve(c, a.r);
    for (let c = at; c !== b.c + way; c += way) carve(c, b.r);
    this.well(at, Math.min(a.r, b.r), Math.max(a.r, b.r), tall);
  }

  /** Poço de `top` a `base` (linhas de chão), com um cipó no meio e uma ou outra saliência. */
  private well(c: number, top: number, base: number, tall = 5) {
    this.dig(c - 2, Math.max(1, top - tall), c + 2, base - 1);
    if (base - top > 5) this.vine(c, top - 2, base - 1);
    else if (base - top > 4) this.fill(c - 2, base - 3, c - 1, base - 3, LEDGE);
  }

  private vine(c: number, r0: number, r1: number) {
    this.land.vines.push({ x: (c + 0.5) * T, y0: Math.max(0, r0 * T), y1: Math.min(this.rows * T, r1 * T + 4) });
  }

  /**
   * O que pende precisa de rocha em cima, ou de um alçapão. O resto é planta: nasce do chão, e por isso vai até ele. Com
   * `grow` falso só se diz quem é planta, sem mexer no que os caminhos já contam.
   */
  private plant(grow: boolean) {
    const { rows, land } = this;
    for (const v of land.vines) {
      const c = Math.floor(v.x / T);
      // Pela saída de baixo sobe a planta que nasce na outra sala.
      const mouth = v.y1 >= rows * T && this.doors.find((d) => d.side === 'down' && d.at === c);
      if (mouth) { [v.root, v.kin] = [rows * T, mouth.to]; continue; }
      const held = (y: number) => y > 0 && this.at(c, Math.floor(y / T)) !== AIR;
      if (v.y0 > 0 && (held(v.y0 - 3) || held(v.y0 - 11) || held(v.y0 + 1))) { v.root = undefined; continue; }
      let r = Math.floor(v.y1 / T);
      let wet = Infinity;
      while (r < rows && this.at(c, r) === AIR && land.flood[r * this.cols + c] !== LAVA) { if (land.flood[r * this.cols + c] === WATER) wet = Math.min(wet, r * T + 6); r++; }
      v.root = r * T;
      if (grow && r < rows) v.y1 = Math.max(v.y1, Math.min(r * T - 9, wet));
    }
  }

  private side(side: Door['side']) {
    return this.doors.filter((d) => d.side === side).sort((a, b) => a.at - b.at);
  }

  /** Primeira linha de chão, descendo a partir de `from`. */
  private ground(c: number, from: number) {
    let r = Math.max(0, from);
    while (r < this.rows - 1 && this.at(c, r) !== ROCK && this.at(c, r) !== LEDGE) r++;
    return r;
  }

  // ------------------------------------------------------------------ estilos

  /** Linha do chão de uma sala aberta: morros e degraus entre as saídas dos lados. */
  private skyline(): number[] {
    const { cols, rows, plan, seed, random } = this;
    const [left, right] = [this.side('left')[0], this.side('right')[0]];
    const wet = plan.water !== undefined;
    const usual = clamp(rows - 9 - (plan.h - 1) * 7, 14, rows - 6);
    const a = left?.at ?? (wet ? rows - 4 : clamp((right?.at ?? usual) + Math.round(between(random, -3, 3)), 10, rows - 6));
    const b = right?.at ?? (wet ? rows - 4 : clamp((left?.at ?? usual) + Math.round(between(random, -3, 3)), 10, rows - 6));
    const rough = plan.rough ?? 0.5;
    const amp = plan.bare ? rough * 9 : 1.5 + rough * (plan.h > 1 && plan.style !== 'bowl' ? 17 : 6);
    const line: number[] = [];
    for (let c = 0; c < cols; c++) {
      const near = smooth(Math.min(c - 3, cols - 4 - c) / 16);
      let y = a + (b - a) * smooth(c / (cols - 1)) + (hills(c / 30, seed % 9973) - 0.5) * 2 * amp * near;
      if (plan.style === 'bowl') y += near ** 1.3 * Math.sin((Math.PI * c) / cols) ** 2 * (rows - 5 - Math.max(a, b));
      // O meio afunda: um vale, ou a altura de que os chapéus precisam.
      if (plan.sink) y += near ** 1.3 * plan.sink * Math.max(0, rows - 6 - Math.max(a, b)) * (0.55 + 0.45 * Math.sin((Math.PI * c) / cols) ** 2);
      // Em parte do caminho o morro vira degraus.
      const step = 3 + Math.floor(wave(c / 37, seed % 7919) * 2.5);
      const hard = rough > 0.25 ? smooth((wave(c / 21, seed % 6133) - 0.42) * 6) * near : 0;
      y += (Math.round(y / step) * step - y) * hard;
      line.push(clamp(Math.round(y), 8, rows - 3));
    }
    for (let k = 0; k < 2; k++) for (let c = 1; c < cols - 1; c++) if (line[c - 1] === line[c + 1]) line[c] = line[c - 1]!;
    // Um degrau não passa do pulo dele, e depois de um alto há onde pisar.
    for (const way of [1, -1, 1, -1]) {
      let hold = 0;
      for (let k = 1; k < cols; k++) {
        const c = way > 0 ? k : cols - 1 - k;
        const up = line[c - way]! - line[c]!;
        if (up > (hold > 0 ? 1 : 5)) line[c] = line[c - way]! - (hold > 0 ? 1 : 5);
        hold = line[c - way]! - line[c]! > 2 ? 4 : hold - 1;
      }
    }
    // Um lago raso, com ilhas secas aqui e ali: o céu inteiro cabe nele.
    if (plan.bare && wet) for (let c = 0; c < cols; c++) {
      const near = smooth(Math.min(c - 8, cols - 9 - c) / 22);
      line[c] = Math.round(line[c]! + (Math.round(plan.water! * rows) + 1 - (hills(c / 26, seed % 4001) > 0.63 ? 2 : 0) - line[c]!) * near);
    }
    this.clear(line);
    this.plateaus(line);
    if (plan.sink || LEVEL.includes(plan.region)) this.even(line);
    return line;
  }

  /** Um trecho plano para cada marco da sala, na altura do ponto mais alto dele. */
  private plateaus(line: number[]) {
    const { cols, plan } = this;
    if (!LEVEL.includes(plan.region)) return;
    for (const mark of plan.has ?? []) {
      if (mark === 'oasis') continue;
      const half = Math.ceil((NEEDS[mark] ?? 5) / 2) + 1;
      let [at, top] = [-1, Infinity];
      for (let c = half + 12; c < cols - half - 12; c++) {
        if (this.busy(c - half - 2, c + half + 2)) continue;
        const span = line.slice(c - half, c + half + 1);
        const d = Math.max(...span) - Math.min(...span) + Math.abs(c / cols - 0.5) * 9;
        if (d < top) [at, top] = [c, d];
      }
      if (at < 0) continue;
      line.fill(Math.min(...line.slice(at - half, at + half + 1)), at - half, at + half + 1);
      for (let c = at - half; c <= at + half; c++) this.kept[c] = 1;
    }
  }

  /** Nenhum degrau: só ladeiras. */
  private even(line: number[]) {
    for (let c = 1; c < line.length; c++) line[c] = Math.min(line[c]!, line[c - 1]! + 1);
    for (let c = line.length - 2; c >= 0; c--) line[c] = Math.min(line[c]!, line[c + 1]! + 1);
  }

  /** Deixa livre e plano o que fica perto das saídas de cima e de baixo. */
  private clear(line: number[]) {
    const { cols } = this;
    // Embaixo do cipó que sobe para outra sala, nada no caminho.
    for (const d of this.doors) if (d.side === 'up') for (let c = d.at - 4; c <= d.at + 4; c++) if (c >= 0 && c < cols) this.kept[c] = 1;
    // Em volta de um poço, chão plano.
    for (const d of this.doors) if (d.side === 'down') for (let c = d.at - 5; c <= d.at + 5; c++) if (c >= 0 && c < cols) {
      line[c] = line[clamp(d.at, 0, cols - 1)]!;
      this.kept[c] = 1;
    }
  }

  /** Dunas: subida mansa do lado do vento, descida mais curta do outro, sem degrau nenhum; no mais fundo delas, o oásis. */
  private ridges(): number[] {
    const { cols, rows, plan, seed, random } = this;
    const [left, right] = [this.side('left')[0], this.side('right')[0]];
    const usual = rows - 8 - (plan.h - 1) * 6;
    const a = left?.at ?? clamp((right?.at ?? usual) + Math.round(between(random, -4, 4)), 12, rows - 6);
    const b = right?.at ?? clamp((left?.at ?? usual) + Math.round(between(random, -4, 4)), 12, rows - 6);
    const amp = 3 + (plan.rough ?? 0.5) * (plan.h > 1 ? 16 : 6);
    const line = Array.from({ length: cols }, (_, c) => {
      const near = smooth(Math.min(c - 3, cols - 4 - c) / 18);
      const u = c / 41 + wave(c / 60, seed % 991) * 0.9;
      const t = u - Math.floor(u);
      const crest = (t < 0.66 ? smooth(t / 0.66) : smooth((1 - t) / 0.34)) * (0.4 + chance(Math.floor(u), 4, seed % 9973) * 0.6);
      return clamp(Math.round(a + (b - a) * smooth(c / (cols - 1)) - (crest - 0.3) * amp * near), 9, rows - 4);
    });
    this.clear(line);
    this.plateaus(line);
    this.even(line);
    if (plan.water !== undefined) {
      const wet = Math.round(plan.water * rows);
      let [at, top] = [cols >> 1, Infinity];
      for (let c = 30; c < cols - 30; c++) { const d = Math.abs(line[c]! - wet) + Math.abs(c - cols / 2) * 0.04; if (d < top && !this.busy(c - 24, c + 24)) [at, top] = [c, d]; }
      // A bacia, as margens planas de cada lado, e daí em diante as dunas de volta.
      for (let c = 0; c < cols; c++) { const d = Math.abs(c - at); line[c] = d < 17 ? wet + Math.round(5 * (1 - (d / 17) ** 2)) : d < 38 ? wet - 1 : Math.min(wet - 1, Math.max(line[c]!, wet + 37 - d)); }
      this.even(line);
      for (let c = at - 24; c <= at + 24; c++) if (c >= 0 && c < cols) this.kept[c] = 1;
    }
    return line;
  }

  private open() {
    const { cols, rows, plan } = this;
    const line = plan.style === 'dune' ? this.ridges() : this.skyline();
    for (let c = 0; c < cols; c++) this.fill(c, line[c]!, c, rows - 1);
    // Do lado sem saída, um paredão.
    for (const side of [-1, 1] as const) {
      if (this.side(side < 0 ? 'left' : 'right').length) continue;
      const s = this.seed + side;
      for (let r = 0; r < rows; r++) {
        const w = 2 + Math.round(noise(r / 7, 0, s % 999) * 5 + smooth((r - line[side < 0 ? 4 : cols - 5]! + 7) / 7) * 3);
        for (let k = 0; k < w; k++) this.land.set(side < 0 ? k : cols - 1 - k, r, ROCK);
      }
    }
    if (plan.style === 'forest') this.trees(line);
    else if (plan.style === 'boughs') this.crowns(line);
    else if (plan.region === 'plains' && !plan.bare) this.stools(line, Math.round(plan.w * 2.1), (c) => (c < 9 || c > cols - 10 ? line[c]! : 4));
    else if (plan.h > 1 && !plan.bare && plan.style !== 'dune') this.shelves(line);
    if (plan.h === 1 && plan.region !== 'village' && plan.region !== 'plains' && !plan.bare && plan.style !== 'boughs') this.boulders(line);
    this.cellars(line);
  }

  /** O que há debaixo do chão: bolsões com entrada pela superfície e os corredores das outras saídas dos lados. */
  private cellars(line: number[]) {
    const { cols, rows, plan, random } = this;
    const under = [...this.side('left').slice(1), ...this.side('right').slice(1)];
    // Bolsões debaixo do chão, com entrada pela superfície: abrigo para quem foge.
    const pockets = under.length ? 0 : plan.style === 'bowl' ? 2 : plan.w > 1 ? Math.round(plan.w * 0.6) : 0;
    for (let k = 0; k < pockets; k++) {
      const c = Math.round(between(random, 12, cols - 12));
      if (rows - line[c]! < 9 || this.busy(c - 9, c + 9)) continue;
      const deep = Math.min(rows - 3, line[c]! + 8);
      this.chamber(c + (random() < 0.5 ? 5 : -5), deep, 8, 3);
      this.well(c, line[c]!, deep, 1);
      this.cover(c, line[c]!);
      for (let x = c - 9; x <= c + 9; x++) this.kept[x] = 1;
    }
    for (const door of under) {
      const inward = door.side === 'left' ? 1 : -1;
      const edge = door.side === 'left' ? 0 : cols - 1;
      const at = this.spare(edge + inward * 22, inward);
      const deep = clamp(door.at + Math.round(between(random, -2, 2)), line[at]! + 7, rows - 4);
      this.chamber(at + inward * 3, deep, 11, 4);
      this.tunnel({ c: edge, r: door.at }, { c: at - inward * 4, r: deep }, door.size);
      this.well(at, line[at]!, deep, 1);
      this.cover(at, line[at]!);
      for (let x = at - 6; x <= at + 6; x++) if (x >= 0 && x < cols) this.kept[x] = 1;
    }
  }

  private busy(a: number, b: number) {
    for (let c = Math.max(0, a); c <= Math.min(this.cols - 1, b); c++) if (this.kept[c]) return true;
    return false;
  }

  /** A coluna livre mais perto de `c`, andando para dentro. */
  private spare(c: number, way: number) {
    for (let k = 0; k < this.cols; k += 3) if (!this.busy(c + way * k - 5, c + way * k + 5) && c + way * k > 8 && c + way * k < this.cols - 9) return c + way * k;
    return clamp(c, 8, this.cols - 9);
  }

  /** Tampa fina sobre um poço: pisa-se nela, e segurar para baixo desce. */
  private cover(c: number, r: number) {
    for (let k = -2; k <= 2; k++) if (this.at(c + k, r) === AIR) this.land.set(c + k, r, LEDGE);
    for (const v of this.land.vines) if (Math.abs(v.x - (c + 0.5) * T) < 2 && v.y0 < r * T && v.y1 > r * T) v.y0 = r * T;
  }

  /** Patamares de pedra acima do chão: presos às paredes quando dá, com cipó até embaixo. */
  private shelves(line: number[]) {
    const { cols, rows, plan, random } = this;
    const count = Math.round(plan.w * 1.7);
    for (let k = 0; k < count; k++) {
      const mid = Math.round(((k + between(random, 0.25, 0.75)) / count) * cols);
      let wide = Math.round(between(random, 14, 24));
      if (this.busy(mid - (wide >> 1), mid + (wide >> 1))) continue;
      let low = Infinity;
      for (let x = Math.max(0, mid - (wide >> 1)); x < Math.min(cols, mid + (wide >> 1)); x++) low = Math.min(low, line[x]!);
      // Uma torre de pedra ao fundo, com um a três patamares saindo dela.
      let top = low;
      for (let n = 0; n < 4; n++) {
        const r = top - Math.round(between(random, 5, 8));
        if (r < 7 || (n && random() < 0.25)) break;
        const c = clamp(mid - (wide >> 1) + Math.round(between(random, -4, 4)), 0, cols - wide);
        const s = Math.floor(random() * 9999);
        for (let x = c; x < c + wide; x++) {
          const u = Math.min(x - c, c + wide - 1 - x);
          this.fill(x, r + (u < 1 ? 1 : 0), x, r + Math.min(u, 1 + Math.round(wave(x / 3, s) * 2.6)));
          const trunk = Math.min((wide >> 1) - 1, 3 + Math.round(wave(x / 4, s + 1) * 3));
          if (u >= trunk) for (let y = r; y < (n ? top + 1 : line[x]!); y++) this.back[y * cols + x] = 1;
        }
        const hang = random() < 0.5 ? c - 1 : c + wide;
        if (top - r > 5 && hang > 3 && hang < cols - 3) this.vine(hang, r - 1, Math.min(n ? top + 6 : rows, line[clamp(hang, 0, cols - 1)]!) - 2);
        top = r;
        wide = Math.max(8, Math.round(wide * between(random, 0.6, 0.95)));
      }
    }
  }

  /** Rochedos no meio do caminho: sobe-se neles, ou passa-se por baixo das lajes. */
  private boulders(line: number[]) {
    const { cols, plan, random } = this;
    const count = Math.round(plan.w * 1.8);
    for (let k = 0; k < count; k++) {
      const c = Math.round(((k + between(random, 0.2, 0.8)) / count) * cols);
      if (c < 12 || c > cols - 13 || this.busy(c - 10, c + 10)) continue;
      const base = line[c]!;
      const span = line.slice(c - 10, c + 11);
      const even = Math.max(...span) - Math.min(...span) < 2;
      for (let x = c - 10; x <= c + 10; x++) this.kept[x] = 1;
      if (random() < 0.45 || !even) {
        // Um bloco, mais largo embaixo.
        const h = Math.round(between(random, 2, 4));
        const w = Math.round(between(random, 3, 6));
        for (let y = 0; y < h; y++) this.fill(c - w + y, base - 1 - y, c + w - y - (y > 1 ? 1 : 0), base + 1);
      } else {
        // Uma laje apoiada em pedras do fundo: passa-se por cima e por baixo.
        const w = Math.round(between(random, 6, 9));
        const r = base - 4;
        this.fill(c - w, r, c + w, r);
        for (let x = c - w + 1; x < c + w; x++) for (let y = r; y < line[x]!; y++) this.back[y * cols + x] = 1;
      }
    }
  }

  /** Árvores: o tronco é do fundo, e pisa-se nos galhos. */
  private trees(line: number[]) {
    const { cols, plan, random } = this;
    const count = Math.round(plan.w * 2.4);
    for (let k = 0; k < count; k++) {
      const c = Math.round(((k + between(random, 0.25, 0.75)) / count) * cols);
      if (c < 6 || c > cols - 7 || this.busy(c - 3, c + 3)) continue;
      const base = line[c]!;
      const big = plan.has?.includes('bigTree') && k === (count >> 1);
      const top = Math.max(1, base - Math.round(between(random, 13, 20) * (plan.h > 1 ? 1.7 : 1)));
      this.trunks.push({ x: (c + 0.5) * T, y0: top * T, y1: base * T + 4, r: big ? 17 : between(random, 6, 10) });
      let side = random() < 0.5 ? 1 : -1;
      for (let r = base - Math.round(between(random, 4, 5)); r > top + 1; r -= Math.round(between(random, 4, 5))) {
        const long = Math.round(between(random, 5, 9) + (big ? 4 : 0));
        const from = side > 0 ? c - 1 : c - long + 1;
        this.fill(from, r, from + long, r, LEDGE);
        if (random() < 0.34) this.vine(side > 0 ? from + long - 1 : from + 1, r + 1, Math.min(base - 2, r + Math.round(between(random, 6, 13))));
        side = -side;
      }
    }
  }

  private cave() {
    const { cols, rows, plan, random } = this;
    this.fill(0, 0, cols - 1, rows - 1);
    const spots: (Spot & { rx: number })[] = [];
    const wide = plan.style === 'flood' ? 1.25 : 1;
    const [nx, ny] = [Math.round(plan.w * 1.7), Math.round(plan.h * 1.6)];
    const hall = plan.has?.some((h) => h === 'nest' || h === 'crystalHeart' || h === 'ribcage' || h === 'lake' || h === 'arena') ? Math.floor(random() * nx) : -1;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const big = hall === i && j === ny - 1;
      if (!big && random() < (plan.h > 1 ? 0.22 : 0.1) && spots.length > 1) continue;
      const rx = (big ? 20 : between(random, 9, 15)) * wide;
      const ry = big ? 7.5 : between(random, 4.5, 6.5) * wide;
      const c = clamp(Math.round(((i + between(random, 0.3, 0.7)) / nx) * cols), Math.ceil(rx) + 2, cols - Math.ceil(rx) - 3);
      const r = clamp(Math.round(((j + between(random, 0.55, 0.85)) / ny) * rows), Math.ceil(ry) + 5, rows - 5);
      this.chamber(c, r, rx, ry);
      spots.push({ c, r, rx });
    }
    const cost = (a: Spot, b: Spot) => Math.abs(a.c - b.c) + Math.abs(a.r - b.r) * 1.7;
    // Liga todas pelas mais próximas, e deixa algumas voltas: sempre há mais de um caminho.
    const joined = [spots[0]!];
    const rest = spots.slice(1);
    while (rest.length) {
      let best: [Spot, Spot & { rx: number }, number] | null = null;
      for (const a of joined) for (const b of rest) if (!best || cost(a, b) < best[2]) best = [a, b, cost(a, b)];
      this.tunnel(best![0], best![1], Math.round(between(random, 5, 7)));
      joined.push(best![1]);
      rest.splice(rest.indexOf(best![1]), 1);
    }
    for (const a of spots) for (const b of spots) if (a !== b && a.c < b.c && cost(a, b) < 62 && random() < 0.3) this.tunnel(a, b, 5);
    for (const d of this.doors) this.lead(d, spots);
    this.stones();
  }

  /** Mina: galerias deitadas e escoradas, poços de escada entre elas, salões onde se cavou mais e túneis que não deram em nada. */
  private mine() {
    const { cols, rows, plan, random } = this;
    this.fill(0, 0, cols - 1, rows - 1);
    const sides = [...this.side('left'), ...this.side('right')];
    const levels: number[] = [];
    const apart = (r: number) => levels.every((q) => Math.abs(q - r) >= 11);
    for (const d of sides) if (apart(d.at)) levels.push(d.at);
    for (let r = rows - 5; r > 9; r -= 13) if (apart(r)) levels.push(r);
    levels.sort((p, q) => p - q);
    const spots: Spot[] = [];
    const halls = levels.map((at) => {
      const reaches = (side: 'left' | 'right') => this.side(side).some((d) => d.at === at);
      const [x0, x1] = [reaches('left') ? 0 : Math.round(between(random, 4, cols * 0.14)), reaches('right') ? cols - 1 : Math.round(cols - between(random, 5, cols * 0.14))];
      const s = Math.floor(random() * 9999);
      const floor: number[] = [];
      for (let c = 0; c < cols; c++) {
        const near = smooth(Math.min(c - 5, cols - 6 - c) / 14);
        floor.push(clamp(at + Math.round((hills(c / 46, s) - 0.5) * 7 * near), 9, rows - 4));
        if (c >= x0 && c <= x1) this.dig(c, floor[c]! - 6 - Math.round(wave(c / 9, s + 1) * 1.3), c, floor[c]! - 1);
      }
      const n = Math.max(1, Math.round((x1 - x0) / 52));
      for (let k = 0; k < n; k++) {
        const c = Math.round(x0 + ((k + between(random, 0.3, 0.7)) / n) * (x1 - x0));
        const rx = Math.min(between(random, 10, 15), c - 4, cols - 5 - c);
        if (rx > 6) this.chamber(c, floor[c]!, rx, between(random, 5, 6.5));
        spots.push({ c, r: floor[c]! });
      }
      return { x0, x1, floor };
    });
    halls.forEach((a, k) => {
      const b = halls[k + 1];
      if (b) for (let q = 0, n = Math.max(1, Math.round(plan.w * 0.7)); q < n; q++) {
        const [lo, hi] = [Math.max(a.x0, b.x0) + 5, Math.min(a.x1, b.x1) - 5];
        const c = Math.round(lo + ((q + between(random, 0.2, 0.8)) / n) * (hi - lo));
        if (this.busy(c - 4, c + 4)) continue;
        this.well(c, a.floor[c]!, b.floor[c]!, 5);
        this.cover(c, a.floor[c]!);
        for (let x = c - 4; x <= c + 4; x++) this.kept[x] = 1;
      }
      // Um veio que alguém seguiu até acabar.
      if (random() < 0.8) {
        const way = random() < 0.5 ? 1 : -1;
        const c = Math.round(between(random, cols * 0.25, cols * 0.75));
        const end = { c: clamp(c + way * Math.round(between(random, 15, 22)), 8, cols - 9), r: clamp(a.floor[c]! + Math.round(between(random, 4, 8)) * (k === halls.length - 1 || a.floor[c]! > rows - 12 ? -1 : 1), 9, rows - 4) };
        if (a.x0 < c && c < a.x1) { this.tunnel({ c, r: a.floor[c]! }, end, 4); this.chamber(end.c, end.r, 6, 3.5); }
      }
    });
    for (const d of this.doors) if (!levels.includes(d.at) || d.side === 'up' || d.side === 'down') this.lead(d, spots);
    // As escoras, de passo em passo.
    for (const h of halls) for (let c = h.x0 + 5; c < h.x1 - 4; c += 5 + Math.floor(random() * 3)) {
      let top = h.floor[c]! - 1;
      while (top > 1 && this.at(c, top) === AIR) top--;
      if (h.floor[c]! - top < 9 && random() < 0.82) this.props.push({ x: (c + 0.5) * T, y0: (top + 1) * T, y1: h.floor[c]! * T, r: Math.round(between(random, 12, 15)) });
    }
  }

  /** O bosque de cogumelos: um salão só, e chapéus enormes em que se sobe, uns mais altos que os outros. */
  private grove() {
    const { cols, rows, plan, seed } = this;
    const line = this.skyline();
    this.fill(0, 0, cols - 1, rows - 1);
    for (let c = 0; c < cols; c++) {
      const shut = Math.min(this.side('left').length ? 99 : c, this.side('right').length ? 99 : cols - 1 - c);
      if (shut < 4 + noise(c, 3, seed % 99) * 3) continue;
      const roof = 3 + Math.round(hills(c / 15, seed % 777) * 7 + (1 - smooth(Math.min(c, cols - 1 - c) / 10)) * 5);
      this.dig(c, Math.min(roof, line[c]! - 8), c, line[c]! - 1);
    }
    for (const d of this.doors) if (d.side === 'up') this.dig(d.at - 2, 0, d.at + 2, line[clamp(d.at, 0, cols - 1)]! - 1);
    this.stools(line, Math.round(plan.w * 2.4), (c) => { let roof = 0; while (roof < line[c]! && this.at(c, roof) === ROCK) roof++; return roof; });
    this.cellars(line);
  }

  /** Plantas enormes, de chapéu largo, em que se sobe: cogumelos no fundo da terra, flores nas planícies. */
  private stools(line: number[], count: number, roofOf: (c: number) => number) {
    const { cols, random } = this;
    const flower = this.plan.region === 'plains';
    let high = random() < 0.5;
    for (let k = 0; k < count; k++) {
      const c = Math.round(((k + between(random, 0.25, 0.75)) / count) * cols);
      if (c < 9 || c > cols - 10 || this.busy(c - 3, c + 3)) continue;
      const base = line[c]!;
      const roof = roofOf(c);
      const tall = clamp(Math.round((base - roof) * (high ? between(random, 0.58, 0.74) : between(random, 0.26, 0.42))), 5, 26);
      high = !high;
      if (base - roof - tall < 5) continue;
      const [r, half, hue] = [base - tall, flower ? Math.round(between(random, 3, 4.6)) : Math.round(clamp(tall * between(random, 0.34, 0.52), 4, 9)), Math.floor(random() * 3)];
      for (let x = c - half; x <= c + half; x++) if (this.at(x, r) === AIR) this.land.set(x, r, LEDGE);
      // Orelhas ou folhas presas ao pé, de um lado e do outro, para subir.
      let side: 1 | -1 = random() < 0.5 ? 1 : -1;
      for (let y = base - Math.round(between(random, 4, 5)); y > r + 2; y -= Math.round(between(random, 4, 5))) {
        for (let x = 0; x < 4; x++) if (this.at(c + side * x, y) === AIR) this.land.set(c + side * x, y, LEDGE);
        this.caps.push({ x: (c + 0.5 + side * 1.5) * T, y: y * T, r: 17, base: 0, side, hue });
        side = -side as 1 | -1;
      }
      this.caps.push({ x: (c + 0.5) * T, y: r * T, r: (half + 0.5) * T, base: base * T + 4, side, hue });
      if (!flower && tall > 9 && random() < 0.45) this.vine(c + side * (half - 1), r + 1, Math.min(base - 3, r + Math.round(between(random, 8, 16))));
      for (let x = c - 2; x <= c + 2; x++) this.kept[x] = 1;
    }
  }

  /** Colmeia: favos de seis lados, grandes como salões, abertos uns para os outros; alguns nunca foram abertos. */
  private comb() {
    const { cols, rows, plan, random } = this;
    this.fill(0, 0, cols - 1, rows - 1);
    const low = plan.h === 1;
    const [half, tall] = [10, low ? 7 : 7.5];
    const nx = Math.floor((cols - 6) / 17);
    const from = (cols - (nx - 1) * 17) / 2;
    const cells: (Spot & { i: number })[] = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < plan.h * 2; j++) {
      const r = low ? 19 - (i & 1) * 2 : 18 + j * 16 + (i & 1) * 8 - 2;
      if ((low && j) || r > rows - 4) continue;
      cells.push({ c: Math.round(from + i * 17), r, i });
    }
    const shut = new Set(cells.filter((_, k) => k > 1 && k < cells.length - 2 && random() < 0.13));
    const open = cells.filter((q) => !shut.has(q));
    for (const { c, r } of open) for (let x = -half; x <= half; x++) {
      const k = Math.abs(x) <= half / 2 ? 1 : (half + 0.6 - Math.abs(x)) / (half / 2);
      this.dig(c + x, Math.round(r - tall - tall * k), c + x, Math.round(r - tall + tall * k) - 1);
    }
    // Cada favo se abre para os do lado; os que ficariam sozinhos, para o mais perto.
    const joined = new Set([open[0]!]);
    const near = (a: Spot & { i: number }, b: Spot & { i: number }) => (Math.abs(a.i - b.i) === 1 && Math.abs(a.r - b.r) < 10) || (a.i === b.i && Math.abs(a.r - b.r) < 18);
    for (const a of open) for (const b of open) if (a.i < b.i && near(a, b) && random() < 0.7) this.tunnel(a, b, 5);
    while (joined.size < open.length) {
      let best: [Spot & { i: number }, Spot & { i: number }, number] | null = null;
      for (const a of joined) for (const b of open) { const d = Math.abs(a.c - b.c) + Math.abs(a.r - b.r) * 1.5; if (!joined.has(b) && (!best || d < best[2])) best = [a, b, d]; }
      this.tunnel(best![0], best![1], 5);
      joined.add(best![1]);
    }
    for (const d of this.doors) this.lead(d, open);
  }

  /** As copas: troncos que vêm de baixo, galhos grossos como estradas, um de cada lado, e cipós entre eles. */
  private crowns(line: number[]) {
    const { cols, rows, plan, random } = this;
    const wood = (this.wood = new Uint8Array(cols * rows));
    const put = (c: number, r: number) => { if (c >= 0 && c < cols && this.at(c, r) === AIR) { this.land.set(c, r, ROCK); wood[r * cols + c] = 1; } };
    const count = Math.round(plan.w * 1.25);
    for (let k = 0; k < count; k++) {
      const c = Math.round(((k + between(random, 0.3, 0.7)) / count) * cols);
      if (this.busy(c - 4, c + 4)) continue;
      this.trunks.push({ x: (c + 0.5) * T, y0: 0, y1: line[c]! * T + 5, r: between(random, 15, 24) });
      let side: 1 | -1 = random() < 0.5 ? 1 : -1;
      // O primeiro galho fica a um pulo do ponto mais alto do chão em volta; passa-se por baixo de todos.
      for (let r = Math.min(...line.slice(Math.max(0, c - 18), c + 19)) - 5; r > 7; r -= 4 + Math.round(random())) {
        const long = Math.round(between(random, 12, 24));
        const s = Math.floor(random() * 999);
        const rise = between(random, -0.5, 3);
        const at = (u: number) => Math.round(r - Math.sin((Math.max(0, u) / long) * 1.9) * rise);
        side = -side as 1 | -1;
        let reach = 0;
        for (let u = -2; u <= long; u++) {
          const x = c + side * u;
          if (x < 2 || x > cols - 3 || this.busy(x, x) || (u > 2 && [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5].some((v) => this.at(x, at(u) + v) !== AIR))) break;
          reach = u;
        }
        if (reach < 8) continue;
        // Madeira até perto do fim; a ponta é de folhas, que ainda aguentam quem pisa.
        const solid = reach - 5 - Math.floor(random() * 3);
        for (let u = -2; u <= reach; u++) {
          if (u > solid) { if (this.at(c + side * u, at(solid)) === AIR) this.land.set(c + side * u, at(solid), LEDGE); continue; }
          for (let v = 0, thick = 2 + Math.round((1 - u / solid) * 1.2 + wave(u / 5, s) * 0.3); v < thick; v++) put(c + side * u, at(u) + v);
        }
        if (random() < 0.5) this.vine(c + side * (solid - 1 - Math.floor(random() * 3)), at(solid) + 2, Math.min(line[c]! - 2, r + Math.round(between(random, 7, 15))));
      }
    }
  }

  /** Bolsas de ar presas no teto: dá para atravessar o fundo de fôlego em fôlego. */
  private bubbles() {
    const { cols, rows, plan, land, random } = this;
    if (!plan.air) return;
    const line = Math.round(plan.water! * rows);
    const free = (c: number, r: number) => this.at(c, r) !== ROCK;
    interface Trapped { cells: number[]; c: number; r: number; wide: number }
    const found: Trapped[] = [];
    for (let c = 6; c < cols - 6; c += 2) for (let r = line + 7; r < rows - 6; r++) {
      if (!free(c, r) || free(c, r - 1)) continue;
      // O ar enche de cima para baixo enquanto a pedra o segura dos lados.
      for (const deep of [5, 4, 3]) {
        const seen = new Set([r * cols + c]);
        const list = [r * cols + c];
        let [lo, hi, ok] = [c, c, true];
        for (const i of list) {
          const [x, y] = [i % cols, Math.floor(i / cols)];
          [lo, hi] = [Math.min(lo, x), Math.max(hi, x)];
          if (hi - lo > 30 || x < 3 || x > cols - 4 || y < line + 6) { ok = false; break; }
          for (const [p, q] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) { const j = q * cols + p; if (q < r + deep && free(p, q) && !seen.has(j)) { seen.add(j); list.push(j); } }
        }
        if (!ok || hi - lo < 6 || list.length < 16) continue;
        found.push({ cells: list, c: (lo + hi) / 2, r: r + deep, wide: hi - lo + 1 });
        break;
      }
    }
    const rest = found.map((f) => ({ f, score: random() + f.wide / 90 })).sort((a, b) => b.score - a.score);
    for (const { f } of rest) {
      if (this.air.length >= plan.air) break;
      if (this.air.some((o) => Math.hypot(o.x - f.c * T, o.y - f.r * T) < 300)) continue;
      for (const i of f.cells) land.flood[i] = 0;
      this.air.push({ x: (f.c + 0.5) * T, y: f.r * T, wide: f.wide * T });
    }
  }

  /** Da saída até a câmara mais perto. */
  private lead(d: Door, spots: Spot[]) {
    const { cols, rows } = this;
    const from = d.side === 'left' ? { c: 0, r: d.at } : d.side === 'right' ? { c: cols - 1, r: d.at } : { c: d.at, r: d.side === 'up' ? 1 : rows - 1 };
    const flat = d.side === 'left' || d.side === 'right';
    let best = spots[0]!;
    const cost = (s: Spot) => Math.abs(s.c - from.c) * (flat ? 1 : 1.6) + Math.abs(s.r - from.r) * (flat ? 1.6 : 1);
    for (const s of spots) if (cost(s) < cost(best)) best = s;
    if (flat) this.tunnel(from, best, d.size + 1);
    else if (d.side === 'up') {
      this.dig(d.at - 2, 0, d.at + 2, best.r - 1);
      this.tunnel({ c: d.at, r: best.r }, best, 6);
    } else this.tunnel({ c: d.at, r: best.r }, best, 6);
  }

  /** Pedras soltas, saliências e cipós dentro das câmaras. */
  private stones() {
    const { cols, rows, random } = this;
    for (let c = 6; c < cols - 6; c += 5 + Math.floor(random() * 6)) for (let r = 5; r < rows - 4; r++) {
      if (this.at(c, r) !== ROCK || this.at(c, r - 1) !== AIR) continue;
      let tall = 0;
      while (r - 1 - tall > 0 && this.at(c, r - 1 - tall) === AIR) tall++;
      const kind = random();
      if (tall >= 10 && kind < 0.75) {
        const w = 2 + Math.floor(random() * 4);
        for (let up = 4 + Math.floor(random() * 2); up < tall - 4; up += 4 + Math.floor(random() * 2)) {
          const x = c + Math.round(between(random, -6, 6));
          this.fill(x - w, r - up, x + w, r - up, LEDGE);
        }
      } else if (tall >= 8 && kind < 0.9) this.vine(c, r - tall, r - 3);
      else if (tall >= 7 && kind < 0.95) {
        const h = 1 + Math.floor(random() * 2);
        for (let k = 0; k < h; k++) this.fill(c - h + k, r - 1 - k, c + h - k, r - 1 - k);
      }
      r += 2;
    }
  }

  /** Um salão só, enorme, atravessado por costelas em que se sobe. */
  private ribs() {
    const { cols, rows, seed, random } = this;
    this.fill(0, 0, cols - 1, rows - 1);
    const line: number[] = [];
    const [left, right] = [this.side('left'), this.side('right')];
    const lowest = Math.max(rows - 9, ...[...left, ...right].map((d) => d.at));
    for (let c = 0; c < cols; c++) {
      line.push(clamp(lowest + Math.round((hills(c / 24, seed % 999) - 0.5) * 5), rows - 14, rows - 4));
      this.dig(c, 3 + Math.round(hills(c / 14, seed % 777) * 7 + (1 - smooth(Math.min(c, cols - 1 - c) / 10)) * 8), c, line[c]! - 1);
    }
    const count = Math.max(3, Math.round(this.plan.w * 2.6));
    for (let k = 0; k < count; k++) {
      const c = Math.round(((k + 0.5) / count) * cols + between(random, -4, 4));
      const reach = Math.round(between(random, 9, 14));
      const way = k % 2 ? 1 : -1;
      // Cada costela é um arco: degraus finos, um acima do outro.
      for (let s = 1; s <= 6; s++) {
        const a = (s / 7) * Math.PI * 0.62;
        const x = Math.round(c + way * reach * (1 - Math.cos(a)));
        const r = Math.round(line[clamp(c, 0, cols - 1)]! - Math.sin(a) * reach * 1.7);
        if (r > 6 && x > 3 && x < cols - 4) for (let q = -2; q <= 2; q++) if (this.at(x + q, r) === AIR) this.land.set(x + q, r, LEDGE);
      }
    }
    for (const d of [...left, ...right]) {
      const edge = d.side === 'left' ? 0 : cols - 1;
      const into = d.side === 'left' ? 12 : cols - 13;
      this.tunnel({ c: edge, r: d.at }, { c: into, r: line[into]! }, d.size + 1);
    }
    for (const d of this.doors) if (d.side === 'up') this.dig(d.at - 2, 0, d.at + 2, line[clamp(d.at, 0, cols - 1)]! - 1);
  }

  /** Andares, com paredes, vãos e correntes; nas ruínas, o tempo já derrubou uma parte. */
  private built() {
    const { cols, rows, plan, random } = this;
    const ruined = plan.region === 'ruins';
    this.back.fill(1);
    this.fill(0, 0, cols - 1, rows - 1, AIR);
    this.fill(0, 0, cols - 1, 1);
    const sides = [...this.side('left'), ...this.side('right')];
    const levels = [...new Set([...sides.map((d) => d.at), plan.h > 1 || !sides.length ? rows - 5 : sides[0]!.at])].sort((a, b) => a - b);
    const thick = 2;
    // Níveis próximos demais viram um degrau; vãos altos demais ganham um andar.
    const decks: number[] = [];
    for (const r of levels) if (!decks.length || r - decks[decks.length - 1]! >= 8) decks.push(r);
    const hall = plan.has?.includes('throne') || plan.has?.includes('arena');
    for (let k = 0; k < decks.length; k++) {
      const above = k ? decks[k - 1]! : 1;
      if (decks[k]! - above > (hall ? 26 : 17)) decks.splice(k, 0, Math.round((above + decks[k]!) / 2) + 1);
    }
    decks.forEach((r, k) => {
      const last = k === decks.length - 1;
      this.fill(0, r, cols - 1, last ? rows - 1 : r + thick - 1);
      if (last) return;
      const gaps = Math.max(1, Math.round(plan.w * 0.9));
      for (let g = 0; g < gaps; g++) {
        let c = 0;
        for (let k = 0; k < 9 && !c; k++) {
          const x = Math.round(((g + between(random, 0.15, 0.85)) / gaps) * cols);
          if (x > 7 && x < cols - 8 && !this.busy(x - 4, x + 4)) c = x;
        }
        if (!c) continue;
        this.fill(c - 2, r, c + 2, r + thick - 1, AIR);
        this.cover(c, r);
        this.vine(c, r, decks[k + 1]! - 1);
        for (let x = c - 4; x <= c + 4; x++) this.kept[x] = 1;
      }
    });
    // Paredes de fora, a não ser nas saídas; por dentro, paredes com vão em arco.
    for (let r = 0; r < rows; r++) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) this.land.set(side < 0 ? k : cols - 1 - k, r, ROCK);
    decks.forEach((r, k) => {
      const roof = k ? decks[k - 1]! + thick : 2;
      const count = hall && k === decks.length - 1 ? 0 : Math.round(plan.w * 1.2);
      for (let w = 0; w < count; w++) {
        const c = Math.round(((w + between(random, 0.25, 0.75)) / count) * cols);
        if (c < 8 || c > cols - 10 || this.busy(c - 5, c + 6)) continue;
        this.fill(c, roof, c + 1, r - 7);
      }
      // Sacadas e estantes, para ir por cima.
      for (let w = 0; w < plan.w * 2; w++) {
        if (r - roof < 11 || random() < 0.25) continue;
        const c = Math.round(between(random, 6, cols - 14));
        this.fill(c, r - 5, c + Math.round(between(random, 4, 8)), r - 5, LEDGE);
      }
    });
    if (hall) {
      // O trono fica num estrado.
      const r = decks[decks.length - 1]!;
      const c = plan.has?.includes('throne') ? cols - 22 : Math.round(cols / 2);
      if (plan.has?.includes('throne')) for (let k = 0; k < 3; k++) this.fill(c - 8 + k * 2, r - 1 - k, c + 10 - k, r - 1 - k);
    }
    for (const d of sides) {
      const edge = d.side === 'left' ? 0 : cols - 1;
      const into = d.side === 'left' ? 5 : cols - 6;
      for (let c = Math.min(edge, into); c <= Math.max(edge, into); c++) {
        this.fill(c, d.at - Math.min(d.size, 7), c, d.at - 1, AIR);
        this.fill(c, d.at, c, d.at + 1);
      }
      // Saída que ficou fora de um andar: um patamar com degraus.
      const deck = decks.find((r) => r >= d.at)!;
      for (let r = d.at + 3, c = into; r < deck; r += 3) {
        c += d.side === 'left' ? 3 : -3;
        this.fill(c - 2, r, c + 2, r, LEDGE);
      }
    }
    if (ruined) this.ruin(decks);
  }

  private ruin(decks: number[]) {
    const { cols, rows, plan, random } = this;
    const holes = Math.round(plan.w * 1.5);
    for (let k = 0; k < holes; k++) {
      const c = Math.round(between(random, 10, cols - 10));
      if (this.busy(c - 6, c + 6)) continue;
      const deck = Math.floor(random() * decks.length);
      const r = decks[deck]!;
      if (deck === decks.length - 1) {
        // Entulho amontoado.
        const h = 1 + Math.floor(random() * 3);
        for (let y = 0; y < h; y++) this.fill(c - (h - y) * 2, r - 1 - y, c + (h - y) * 2, r - 1 - y);
        continue;
      }
      const w = 3 + Math.floor(random() * 4);
      for (let y = r - 1; y < r + 3; y++) for (let x = c - w; x <= c + w; x++) if (chance(x, y, 5) < 0.88) this.land.set(x, y, AIR);
      this.vine(c - w - 1, r, decks[deck + 1]! - 2);
    }
    // O alto desabou: por ali se vê o céu.
    const s = Math.floor(random() * 999);
    for (let c = 0; c < cols; c++) {
      const cut = Math.round(hills(c / 17, s) * Math.min(17, rows * 0.45) - 2);
      for (let r = 0; r < cut; r++) {
        this.back[r * cols + c] = 0;
        if (r < decks[0]! - 3 && c > 3 && c < cols - 4) this.land.set(c, r, AIR);
      }
    }
  }

  /** Encosta: dois paredões, patamares presos neles e o vazio no meio. */
  private cliff() {
    const { cols, rows, plan, seed, random } = this;
    const reach = (side: -1 | 1, r: number) => {
      const s = (seed + side * 31) % 9999;
      return Math.round(2 + noise(r / 8, 0, s) * cols * 0.13 + noise(r / 3, 5, s) * 3);
    };
    for (let r = 0; r < rows; r++) {
      this.fill(0, r, reach(-1, r), r);
      this.fill(cols - 1 - reach(1, r), r, cols - 1, r);
    }
    const base = rows - 5;
    for (let c = 0; c < cols; c++) {
      const down = this.doors.some((d) => d.side === 'down' && Math.abs(d.at - c) < 6);
      this.fill(c, base + (down ? 0 : Math.round((hills(c / 16, seed % 555) - 0.5) * 5)), c, rows - 1);
    }
    // Patamares de baixo para cima, um de cada lado.
    let side: 1 | -1 = random() < 0.5 ? 1 : -1;
    for (let r = base - 5; r > 6; r -= Math.round(between(random, 4, 5))) {
      const wall = reach(side, r);
      const long = Math.round(between(random, 0.2, 0.42) * cols);
      const from = side < 0 ? 0 : cols - 1 - wall - long;
      const to = side < 0 ? wall + long : cols - 1;
      const s = Math.floor(random() * 9999);
      const bridge = random() < 0.2;
      if (bridge) this.plank(Math.max(4, from - 12), r, Math.min(cols - 5, to + 12));
      else for (let c = from; c <= to; c++) {
        const tip = side < 0 ? to - c : c - from;
        this.fill(c, r + (tip < 1 ? 1 : 0), c, r + Math.min(1 + tip, 2 + Math.round(wave(c / 4, s) * 2.5)));
      }
      if (random() < 0.45) {
        const c = side < 0 ? to + 1 : from - 1;
        this.vine(c, r - 1, Math.min(rows - 7, r + Math.round(between(random, 8, 15))));
      }
      side = -side as 1 | -1;
    }
    for (const d of [...this.side('left'), ...this.side('right')]) {
      const inward = d.side === 'left' ? 1 : -1;
      const edge = d.side === 'left' ? 0 : cols - 1;
      const long = Math.round(between(random, 12, 18));
      for (let k = 0; k <= long; k++) {
        const c = edge + inward * k;
        this.fill(c, d.at - Math.min(d.size, 9), c, d.at - 1, AIR);
        this.fill(c, d.at, c, d.at + Math.max(1, 4 - Math.floor(k / 4)));
      }
      this.vine(edge + inward * (long + 1), d.at - 1, Math.min(rows - 6, d.at + 11));
    }
    if (plan.has?.includes('nest')) this.fill(Math.round(cols / 2) - 7, 9, Math.round(cols / 2) + 7, 10);
  }

  /** Poço alto e estreito, com degraus dos dois lados. */
  private shaft() {
    const { cols, rows, seed, random } = this;
    this.back.fill(1);
    for (let r = 0; r < rows; r++) for (const side of [-1, 1] as const) {
      const w = Math.round(cols * 0.17 + noise(r / 9, side + 3, seed % 777) * cols * 0.12);
      if (side < 0) this.fill(0, r, w, r);
      else this.fill(cols - 1 - w, r, cols - 1, r);
    }
    this.fill(0, 0, cols - 1, 2);
    this.fill(0, rows - 5, cols - 1, rows - 1);
    let side: 1 | -1 = 1;
    for (let r = rows - 10; r > 6; r -= Math.round(between(random, 4, 5))) {
      const mid = Math.round(cols / 2);
      const long = Math.round(between(random, 6, 11));
      const solid = random() < 0.45;
      const [from, to] = side < 0 ? [0, mid - 12 + long] : [mid + 12 - long, cols - 1];
      if (solid) this.fill(from, r, to, r + 1);
      else this.plank(from, r, to);
      side = -side as 1 | -1;
    }
    for (let k = 0; k < 3; k++) {
      const r = Math.round(between(random, 4, rows - 24));
      this.vine(Math.round(cols / 2 + between(random, -5, 5)), r, r + 17);
    }
    for (const d of [...this.side('left'), ...this.side('right')]) {
      const edge = d.side === 'left' ? 0 : cols - 1;
      const into = Math.round(cols * (d.side === 'left' ? 0.4 : 0.6));
      for (let c = Math.min(edge, into); c <= Math.max(edge, into); c++) {
        this.fill(c, d.at - Math.min(8, d.size + 1), c, d.at - 1, AIR);
        this.fill(c, d.at, c, d.at + 1);
      }
    }
  }

  /** O templo do último fogo: a sala do desenho aprovado no meio, com um corredor de cada lado. */
  private temple() {
    const { cols, rows } = this;
    this.back.fill(1);
    this.fill(0, 0, cols - 1, rows - 1);
    this.fill(3, 2, cols - 4, 17, AIR);
    for (const d of [...this.side('left'), ...this.side('right')]) {
      const edge = d.side === 'left' ? 0 : cols - 1;
      const into = d.side === 'left' ? 8 : cols - 9;
      for (let c = Math.min(edge, into); c <= Math.max(edge, into); c++) this.fill(c, 6, c, 17, AIR);
    }
  }

  // ------------------------------------------------------------------ saídas e acabamento

  private exits() {
    const { cols, rows, plan } = this;
    // A lava não chega perto de uma saída no chão: um dique de rocha em volta dela.
    if (plan.lava !== undefined) for (const d of this.doors) if (d.side === 'down') {
      const level = Math.round(plan.lava * rows);
      if (this.floorOver(d.at) < level - 1) continue;
      for (let c = d.at - 10; c <= d.at + 10; c++) this.fill(c, level - 1 + (Math.abs(c - d.at) > 8 ? 1 : 0), c, rows - 1);
      this.dig(d.at - 6, level - 7, d.at + 6, level - 2);
    }
    for (const d of this.doors) {
      if (d.side === 'left' || d.side === 'right') {
        const inward = d.side === 'left' ? 1 : -1;
        const edge = d.side === 'left' ? 0 : cols - 1;
        for (let k = 0; k < 4; k++) {
          const c = edge + inward * k;
          for (let r = d.at - d.size; r < d.at; r++) if (r >= 0 && this.at(c, r) !== AIR) this.dig(c, r, c, r);
          this.fill(c, d.at, c, d.at + 2);
        }
      } else if (d.side === 'down') {
        const top = this.floorOver(d.at);
        for (let r = top; r < rows; r++) for (let k = -2; k <= 2; k++) if (this.at(d.at + k, r) === ROCK) this.dig(d.at + k, r, d.at + k, r);
        for (let k = -3; k <= 3; k++) for (let r = top - 1; r > top - 5; r--) if (this.at(d.at + k, r) === ROCK) this.dig(d.at + k, r, d.at + k, r);
        for (const k of [-3, 3]) this.fill(d.at + k, top, d.at + k, rows - 1);
        for (let k = -2; k <= 2; k++) this.land.set(d.at + k, top, LEDGE);
        this.feet.set(d.key, { c: d.at, r: top });
        this.land.vines.push({ x: (d.at + 0.5) * T, y0: top * T, y1: rows * T });
      } else {
        const open = outdoor(plan);
        this.dig(d.at - 2, 0, d.at + 2, 3);
        // Por onde cai água, o vão desce aberto até ela.
        if (d.fall) this.dig(d.at - 2, 0, d.at + 2, Math.round(plan.water! * rows) + 3);
        let base = 4;
        while (base < rows - 1 && this.at(d.at, base) !== ROCK) base++;
        if (open) {
          // No aberto, um pilar de rocha ao lado do cipó, subindo até sumir no alto.
          const side = d.at < cols / 2 ? -1 : 1;
          for (let r = 0; r < base; r++) {
            const w = 3 + Math.round(noise(r / 6, 9, this.seed % 333) * 3 + smooth((6 - r) / 6) * 4);
            // Embaixo ele se abre num arco, para não fechar o caminho.
            for (let k = 3; k < 3 + w; k++) {
              const [x, t] = [d.at + side * k, this.at(d.at + side * k, r)];
              if (x < 0 || x >= cols || (t !== AIR && t !== LEDGE)) continue;
              if (r < base - 8 - (k & 1)) { this.land.set(x, r, ROCK); if (this.wood) this.wood[r * cols + x] = 2; }
              // Nas copas, quem chega ao chão é o tronco, pintado por trás.
              else if (!this.wood) this.back[r * cols + x] = 1;
            }
          }
        }
        this.feet.set(d.key, { c: d.at, r: base });
        this.land.vines.push({ x: (d.at + 0.5) * T, y0: 0, y1: Math.max(T * 6, base * T - 9) });
      }
    }
  }

  /** O chão acima de uma saída de baixo: sobe até achar espaço livre. */
  private floorOver(c: number) {
    let top = this.rows - 1;
    while (top > 4 && !(this.at(c, top - 1) !== ROCK && this.at(c, top) === ROCK)) top--;
    return top;
  }

  /** Tocas: num paredão perto do chão; se não houver, num monte de pedra. */
  private digMouths() {
    const { plan, cols, rows, random } = this;
    BURROWS.forEach(([a, b], n) => {
      if (a !== plan.id && b !== plan.id) return;
      const found: { c: number; r: number; side: 1 | -1; score: number }[] = [];
      const deep = plan.lava === undefined ? rows - 3 : Math.floor(plan.lava * rows) - 2;
      for (let r = 8; r < deep; r++) for (let c = 6; c < cols - 6; c++) {
        if (this.at(c, r) !== ROCK || this.at(c, r - 1) !== AIR || this.at(c, r - 2) !== AIR || this.at(c, r - 3) !== AIR) continue;
        for (const side of [-1, 1] as const) {
          let wall = true;
          for (let k = 1; k <= 3 && wall; k++) for (let y = 1; y <= 3; y++) if (this.at(c + side * k, r - y) !== ROCK) { wall = false; break; }
          if (wall && this.at(c - side, r) === ROCK && this.at(c - side, r - 1) === AIR && !this.busy(c - 2, c + 2)) found.push({ c, r, side, score: random() });
        }
      }
      let spot = found.sort((p, q) => p.score - q.score).find((f) => this.burrows.every((o) => Math.hypot(o.x - f.c * T, o.y - f.r * T) > 150)) ?? found[0];
      if (!spot) {
        for (let k = 0; k < 400 && !spot; k++) {
          const c = Math.round(between(random, 10, cols - 12));
          const r = this.ground(c, 6);
          const side = random() < 0.5 ? 1 : -1;
          let level = r < deep && this.at(c, r) === ROCK && !this.busy(c - 8, c + 8);
          for (let x = -2; x <= 6 && level; x++) level = this.at(c + side * x, r) === ROCK && this.at(c + side * x, r - 1) === AIR && this.at(c + side * x, r - 5) === AIR;
          if (!level) continue;
          for (let x = 1; x <= 4; x++) this.fill(c + side * x, r - 3, c + side * x, r - 1);
          this.fill(c + side * 5, r - 2, c + side * 5, r - 1);
          this.fill(c + side * 6, r - 1, c + side * 6, r - 1);
          spot = { c, r, side: side as 1 | -1, score: 0 };
        }
      }
      if (!spot) return;
      this.burrows.push({ key: `t${n}`, to: a === plan.id ? b : a, x: (spot.c + 0.5) * T, y: spot.r * T, side: spot.side });
      for (let c = spot.c - 3; c <= spot.c + 3; c++) this.kept[c] = 1;
    });
  }

  /** Por onde passa quem vai de uma saída a outra: os tijolos dos caminhos, nos dois sentidos. */
  private trodden(nav: Nav): Set<number> {
    const on = new Set<number>();
    const ends = this.anchors().slice(0, this.doors.length);
    for (const a of ends) for (const b of ends) if (a !== b) {
      let q: { x: number; y: number } = a;
      for (const leg of nav.path(a, b, PENGUIN_LEGS, 60000)?.legs ?? []) {
        const n = Math.ceil(Math.hypot(leg.x - q.x, leg.y - q.y) / 6) + 1;
        for (let i = 0; i <= n; i++) on.add(Math.floor((q.y + ((leg.y - q.y) * i) / n - 4) / T) * this.cols + Math.floor((q.x + ((leg.x - q.x) * i) / n) / T));
        q = leg;
      }
    }
    return on;
  }

  /**
   * As bocas das tocas, no lugar em que ficam: nunca no meio da passagem. Serve um canto sem saída; se não houver, um nicho
   * aberto na parede; no aberto, um vão debaixo do chão, com uma tampa em que se pisa. `digMouths` só reserva o lugar delas
   * enquanto a sala é feita.
   */
  private tuck(nav: Nav): Nav | null {
    const { plan, cols, rows, land } = this;
    const wanted = BURROWS.flatMap(([a, b], n) => (a === plan.id || b === plan.id ? [{ key: `t${n}`, to: a === plan.id ? b : a }] : []));
    if (!wanted.length) return nav;
    const on = this.trodden(nav);
    const deep = plan.lava === undefined ? rows - 2 : Math.floor(plan.lava * rows) - 2;
    const wet = plan.water === undefined ? rows : Math.floor(plan.water * rows);
    const open = (c: number, r: number) => this.at(c, r) === AIR;
    const full = (c0: number, r0: number, c1: number, r1: number) => {
      for (let r = r0; r <= r1; r++) for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) if (c < 1 || c > cols - 2 || r < 2 || r > rows - 1 || this.at(c, r) !== ROCK) return false;
      return true;
    };
    /** Onde falta rocha, aceita-se a cada volta um vão menor e mais perto do caminho, nunca nele. */
    let tight = 0;
    const crossed = (c: number, r: number) => {
      for (let y = tight > 2 ? -2 : tight ? -3 : -4; y <= (tight > 2 ? 2 : 3); y++) for (let x = tight - 5; x <= 5 - tight; x++) if (on.has((r + y) * cols + c + x)) return true;
      return false;
    };
    const vined = (c: number, r: number, wide: number) => land.vines.some((v) => Math.abs(v.x / T - c - 0.5) < wide && v.y1 > (r - 5) * T && v.y0 < (r + 1) * T);
    /** Quanto a parede sobe rente ao ar, a partir do chão: até o teto, não há como passar por cima. */
    const face = (c: number, r: number, side: number) => { let h = 1; while (r - h > 0 && this.at(c + side, r - h) === ROCK && this.at(c, r - h) !== ROCK) h++; return this.at(c, r - h) === ROCK || r - h <= 0 ? 99 : h - 1; };
    type Den = { c: number; r: number; side: 1 | -1; score: number; wall: boolean; carve: () => void };
    const found: Den[] = [];
    const gates = this.doors.filter((d) => d.side === 'left' || d.side === 'right');
    const add = (c: number, r: number, side: 1 | -1, rank: number, carve: () => void) => {
      if (crossed(c, r) || gates.some((d) => Math.abs((d.side === 'left' ? 0 : cols) - c) < (tight > 1 ? 3 : 14) && Math.abs(d.at - r) < 7)) return;
      if (!found.some((f) => f.c === c && f.r === r && f.side === side && f.score % 5 - (rank % 5) < 1 && f.score % 5 >= rank % 5)) found.push({ c, r, side, score: rank + (r > wet ? 15 : 0) + chance(c, r, this.seed & 0xffff), wall: rank % 5 < 2 || rank % 5 === 3, carve });
    };
    const first = this.anchors()[0]!;
    const ahead = nav.reach(first, PENGUIN_LEGS);
    const reached = (c: number, r: number) => !!ahead[nav.tile((c + 0.5) * T, r * T)];
    const search = () => { for (let r = 6; r <= deep; r++) for (let c = 2; c < cols - 2; c++) for (const side of [-1, 1] as const) {
      const long = Math.max(3, 5 - tight);
      const clear = open(c, r - 1) && open(c, r - 2) && open(c, r - 3);
      if (!clear) continue;
      const floor = this.at(c, r) === ROCK;
      // Um canto: chão, parede alta, e ninguém precisa chegar até ele.
      if (floor && reached(c, r) && this.at(c - side, r) === ROCK && open(c - side, r - 1) && full(c + side, r - 3, c + side * 2, r - 1) && !vined(c, r, 4) && face(c, r, side) >= 12) add(c, r, side, tight * 5, () => {});
      // Um nicho na parede, no nível do chão ou um degrau acima.
      let step = 0;
      while (step < 5 && r + step < rows - 1 && this.at(c, r + step) !== ROCK) step++;
      if (step < 5 && reached(c, r + step) && full(c + side, r - (tight ? 4 : 5), c + side * (long + (tight ? 2 : 3)), r + (tight ? 0 : 1)) && !vined(c, r, 2)) add(c + side * long, r, side, tight * 5 + (face(c, r, side) >= 12 ? 1 : 3), () => this.dig(Math.min(c + side, c + side * long), r - 3, Math.max(c + side, c + side * long), r - 1));
      // Debaixo do chão, com tampa: quem passa anda por cima; quem quer, desce.
      if (floor && reached(c, r) && full(c - 2, r, c + 2, r) && !vined(c, r, 4) && !this.doors.some((d) => (d.side === 'up' || d.side === 'down') && Math.abs(d.at - c) < 7) && [-2, -1, 1, 2].every((k) => open(c + k, r - 1) && open(c + k, r - 2))) for (const more of tight > 3 ? [-1, 0, 3, 6, 9] : tight ? [0, 3, 6, 9] : [0]) {
        // Onde a terra começa estreita, o poço desce mais, com um cipó.
        const base = r + 5 + more;
        if (base > deep + (tight > 3 && plan.lava === undefined ? 1 : 0) || !full(c - 3, r + 1, c + 3, base - 4) || !full(c - side * 3, base - 4, c + side * (long + (tight ? 3 : 4)), Math.min(rows - 1, base + 1))) continue;
        add(c + side * (long + 1), base, side, tight * 5 + 2 + Math.abs(more) * 0.1, () => {
          this.dig(c - 2, r, c + 2, base - 1);
          this.dig(Math.min(c, c + side * (long + 1)), base - 3, Math.max(c, c + side * (long + 1)), base - 1);
          if (more > 0) land.vines.push({ x: (c + 0.5) * T, y0: r * T, y1: base * T - 9 });
          else if (!more) this.fill(Math.min(c - side * 2, c - side), base - 3, Math.max(c - side * 2, c - side), base - 3, LEDGE);
          for (let k = -2; k <= 2; k++) land.set(c + k, r, LEDGE);
        });
        break;
      }
      // Um monte de pedra na ponta de um patamar alto: do outro lado dele só há a queda.
      const top = (x: number) => { const t = this.at(x, r); if (t !== ROCK && t !== LEDGE) return false; for (let y = 1; y <= 5; y++) if (!open(x, r - y)) return false; return true; };
      const edge = c + side * 4;
      let drop = 0;
      while (drop < 5 && r + drop < rows && edge + side > 1 && edge + side < cols - 2 && open(edge + side, r + drop)) drop++;
      if (drop >= 4 && reached(c, r) && open(edge + side, r - 1) && [-2, -1, 0, 1, 2, 3, 4].every((k) => top(c + side * k)) && !vined(c + side * 2, r, tight > 2 ? 2.5 : tight ? 3 : 4)) add(c, r, side, tight * 5 + 2.5, () => {
        this.fill(Math.min(c + side, edge), r, Math.max(c + side, edge), r);
        this.fill(Math.min(c + side, edge), r - 3, Math.max(c + side, edge), r - 1);
        this.fill(Math.min(c + side, c + side * 3), r - 4, Math.max(c + side, c + side * 3), r - 4);
      });
    } };
    for (; tight < 5; tight++) search();
    found.sort((a, b) => a.score - b.score);
    this.burrows = [];
    /** Do outro lado da parede, perto, há chão a que se chega logo? Então é passagem, e a boca atrapalharia. */
    const passes = (map: Nav, den: Den) => {
      for (let k = 4; k <= 20; k += 2) for (let y = -9; y <= 5; y++) {
        const [c, r] = [den.c + den.side * k, den.r + y];
        if (c < 1 || c > cols - 2 || r < 2 || r >= rows || this.at(c, r - 1) === ROCK || (this.at(c, r) !== ROCK && this.at(c, r) !== LEDGE)) continue;
        const way = map.path({ x: (den.c + 0.5) * T, y: den.r * T }, { x: (c + 0.5) * T, y: r * T }, PENGUIN_LEGS, 9000);
        if (way?.whole && way.legs.reduce((m, l, i) => m + Math.hypot(l.x - (i ? way.legs[i - 1]!.x : (den.c + 0.5) * T), l.y - (i ? way.legs[i - 1]!.y : den.r * T)), 0) < 420) return true;
      }
      return false;
    };
    for (const b of wanted) {
      let done: Nav | null = null;
      // Duas na mesma sala ficam longe uma da outra; onde não cabem, menos.
      for (const [apart, strict] of [[150, true], [80, true], [44, true], [44, false]] as const) for (let k = 0, tries = 0; k < found.length && tries < 30 && !done; k++) {
        const den = found[k]!;
        const [x, y] = [(den.c + 0.5) * T, den.r * T];
        if (this.burrows.some((o) => Math.hypot(o.x - x, o.y - y) < apart)) continue;
        tries++;
        const [tiles, back, vines] = [land.tiles.slice(), this.back.slice(), land.vines.length];
        den.carve();
        const next = new Nav(land);
        if (next.reach(first, PENGUIN_LEGS)[next.tile(x, y)] && next.path({ x, y }, first, PENGUIN_LEGS, 60000)?.whole && !(strict && den.wall && passes(next, den))) {
          done = next;
          this.burrows.push({ ...b, x, y, side: den.side });
          for (let c = den.c - 3; c <= den.c + 3; c++) this.kept[c] = 1;
        } else { land.tiles.set(tiles); this.back.set(back); land.vines.length = vines; }
      }
      if (!done) continue;
      nav = done;
    }
    return nav;
  }

  /** Esconderijo: um quarto de rocha com uma entrada só, num paredão ou debaixo do chão. */
  private shelter() {
    const { plan, cols, rows, random } = this;
    if (!SHELTERS.includes(plan.id)) return;
    const wet = plan.water ?? plan.lava;
    const deep = wet === undefined ? rows - 2 : Math.floor(wet * rows) - 1;
    const full = (c0: number, r0: number, c1: number, r1: number) => {
      for (let r = r0; r <= r1; r++) for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) if (c < 2 || c > cols - 3 || r < 2 || r > rows - 1 || this.at(c, r) !== ROCK) return false;
      return true;
    };
    const found: { c: number; r: number; s: 1 | -1; down: boolean; score: number }[] = [];
    for (let c = 6; c < cols - 6; c++) for (let r = 8; r <= deep; r++) {
      if (this.at(c, r) !== ROCK || this.at(c, r - 1) !== AIR || this.at(c, r - 2) !== AIR || this.at(c, r - 3) !== AIR || this.busy(c - 3, c + 3)) continue;
      for (const s of [-1, 1] as const) {
        if (full(c + s, r - 5, c + s * 11, r + 1)) found.push({ c, r, s, down: false, score: random() });
        else if (r + 6 <= deep && full(c - s * 3, r + 1, c + s * 11, r + 7)) found.push({ c, r, s, down: true, score: random() + 1 });
      }
    }
    // Sem rocha que chegue, serve um canto menor; o sorteio aqui é à parte, para o resto da sala não mudar.
    let long = 10;
    let tall = 4;
    for (const [l, t, gap] of [[10, 4, 1], [8, 4, 1], [7, 3, 1], [7, 3, 0], [6, 3, 0]] as const) {
      if (found.length) break;
      [long, tall] = [l, t];
      for (let c = 4; c < cols - 4; c++) for (let r = 5; r <= deep; r++) {
        if (this.at(c, r) !== ROCK || this.at(c, r - 1) !== AIR || this.at(c, r - 2) !== AIR || this.at(c, r - 3) !== AIR || this.busy(c - gap, c + gap)) continue;
        for (const s of [-1, 1] as const) {
          if (full(c + s, r - t - 1, c + s * (l + 1), r)) found.push({ c, r, s, down: false, score: chance(c, r, 77) });
          else if (r + t + 2 <= deep && full(c - s * 2, r + 1, c + s * (l + 1), r + t + 3)) found.push({ c, r, s, down: true, score: chance(c, r, 77) + 1 });
        }
      }
    }
    const spot = found.sort((a, b) => a.score - b.score)[0];
    if (!spot) { this.cairn(deep); return; }
    const { c, s } = spot;
    const r = spot.down ? spot.r + tall + 2 : spot.r;
    if (spot.down) {
      this.well(c, spot.r, r, 1);
      this.cover(c, spot.r);
    }
    this.dig(Math.min(c + s, c + s * 3), r - 3, Math.max(c + s, c + s * 3), r - 1);
    this.dig(Math.min(c + s * 4, c + s * long), r - tall, Math.max(c + s * 4, c + s * long), r - 1);
    this.hollows.push({ x: (c + s * (4 + long) / 2 + 0.5) * T, y: r * T, wide: (long - 3) * T, tall: tall * T });
    for (let x = Math.max(0, Math.min(c - 4, c + s * 11)); x <= Math.min(cols - 1, Math.max(c + 4, c + s * 11)); x++) this.kept[x] = 1;
  }

  /** Onde a terra é rasa demais para um quarto, um abrigo de pedras empilhadas no chão, baixo o bastante para passar por cima. */
  private cairn(deep: number) {
    const { cols } = this;
    const found: { c: number; r: number; s: 1 | -1; score: number }[] = [];
    // Quanto mais raso o lugar, menos se exige: o chão pode ter um degrau, que as pedras preenchem, e menos folga em cima.
    for (const [step, head] of [[0, 8], [1, 7], [2, 6]] as const) {
      if (found.length) break;
      for (let c = 3; c < cols - 12; c++) for (let r = 7; r <= deep + 1; r++) {
        let flat = !this.busy(c, c + 9);
        for (let k = -1; flat && k <= 10; k++) {
          flat = false;
          for (let v = 0; v <= step && !flat; v++) flat = this.at(c + k, r + v) === ROCK;
          for (let v = 1; flat && v <= head; v++) flat = this.at(c + k, r - v) === AIR;
        }
        if (flat) for (const s of [1, -1] as const) found.push({ c, r, s, score: chance(c, r, 78 + s) });
      }
    }
    const spot = found.sort((a, b) => a.score - b.score)[0];
    if (!spot) return;
    const { c, r, s } = spot;
    for (let k = 0; k < 10; k++) for (let v = 0; v < 3 && this.at(c + k, r + v) !== ROCK; v++) this.land.set(c + k, r + v, ROCK);
    for (let k = 0; k < 10; k++) {
      const in0 = s > 0 ? k : 9 - k;
      // Duas fileiras de pedra em cima: uma só não se sustenta quando a sala perde as farpas.
      if (in0 > 0) for (const v of [4, 5]) this.land.set(c + k, r - v, ROCK);
      if (in0 === 9) for (let v = 1; v < 4; v++) this.land.set(c + k, r - v, ROCK);
    }
    for (let k = 1; k < 9; k++) for (let v = 1; v < 4; v++) this.back[(r - v) * cols + c + k] = 1;
    this.hollows.push({ x: (c + 5 + s * 0.5) * T, y: r * T, wide: 6 * T, tall: 3 * T });
    for (let x = c - 3; x <= c + 12; x++) this.kept[x] = 1;
  }

  /** Tira farpas, faz as rampas e põe a água. */
  private tidy() {
    const { cols, rows } = this;
    for (let pass = 0; pass < 2; pass++) for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
      if (this.at(c, r) === ROCK) {
        // Um tijolo sozinho no ar ou espetado para fora.
        const near = +!this.free(c - 1, r) + +!this.free(c + 1, r) + +!this.free(c, r - 1) + +!this.free(c, r + 1);
        if (near <= 1 && this.free(c, r - 1)) this.land.set(c, r, AIR);
      } else if (this.at(c, r) === AIR && !this.free(c - 1, r) && !this.free(c + 1, r) && !this.free(c, r + 1) && this.free(c, r - 1)) this.land.set(c, r, ROCK);
    }
    // Debaixo da terra, atrás do que se abriu há sempre parede.
    if (!outdoor(this.plan)) for (let i = 0; i < this.back.length; i++) this.back[i] = this.back[i] || (this.plan.style !== 'built' && this.land.tiles[i] !== ROCK) ? 1 : 0;
    else for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
      const i = r * cols + c;
      if (this.free(c, r) && !this.back[i] && this.back[i - 1]! + this.back[i + 1]! + this.back[i - cols]! + this.back[i + cols]! > 1) this.back[i] = 1;
    }
    for (let r = 2; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
      if (this.at(c, r) !== AIR || this.at(c, r + 1) !== ROCK || this.at(c, r - 1) !== AIR || this.at(c, r - 2) === ROCK) continue;
      for (const s of [1, -1]) {
        // Degrau de um tijolo para o lado `s`.
        // Numa ladeira comprida, a rampa de cima continua na de baixo.
        const above = this.at(c + s, r - 1);
        if (this.at(c + s, r) !== ROCK || (above !== AIR && above !== (s > 0 ? RISE : FALL) && above !== (s > 0 ? RISE_LOW : FALL_LOW)) || this.at(c - s, r) === ROCK || SOFT.includes(this.at(c - s, r))) continue;
        const long = this.at(c - s, r) === AIR && this.at(c - s, r + 1) === ROCK && this.at(c - 2 * s, r) === AIR && this.at(c - 2 * s, r + 1) === ROCK && chance(c, r, 3) < 0.7;
        if (long) {
          this.land.set(c, r, s > 0 ? RISE_HIGH : FALL_HIGH);
          this.land.set(c - s, r, s > 0 ? RISE_LOW : FALL_LOW);
        } else this.land.set(c, r, s > 0 ? RISE : FALL);
        break;
      }
    }
  }

  private flood() {
    const { cols, rows, plan } = this;
    if (plan.water !== undefined) this.land.fill(Math.round(plan.water * rows));
    for (const d of this.doors) if (d.side === 'up' && d.fall) {
      const line = Math.round(plan.water! * rows);
      for (let r = 0; r < line; r++) for (let c = d.at - 2; c <= d.at + 2; c++) if (this.at(c, r) !== ROCK) this.land.flood[r * cols + c] = WATER;
      this.land.falls.push({ x0: (d.at - 2) * T, x1: (d.at + 3) * T, y1: line * T });
    }
    if (plan.lava !== undefined) {
      const dry = (c: number) => this.doors.some((d) => d.side === 'down' && Math.abs(d.at - c) < 5);
      for (let r = Math.round(plan.lava * rows); r < rows; r++) for (let c = 0; c < cols; c++) if (this.at(c, r) !== ROCK && !dry(c)) this.land.flood[r * cols + c] = LAVA;
    }
    // Dois cipós quase no mesmo lugar viram um só, comprido.
    const { vines } = this.land;
    const door = (v: { y0: number; y1: number }) => v.y0 <= 0 || v.y1 >= rows * T;
    vines.sort((a, b) => +door(b) - +door(a));
    const clear = (x: number, y0: number, y1: number) => {
      const c = Math.floor(x / T);
      for (let r = Math.floor((y0 + 1) / T); r * T < y1 - 1; r++) if (this.at(c, r) === ROCK || this.land.flood[r * cols + c] === LAVA) return false;
      return true;
    };
    for (let k = vines.length - 1; k > 0; k--) {
      const v = vines[k]!;
      const o = vines.find((p, j) => j < k && Math.abs(p.x - v.x) < 14 && p.y0 < v.y1 + 9 && p.y1 + 9 > v.y0);
      if (!o) continue;
      const [y0, y1] = [Math.min(o.y0, v.y0), Math.max(o.y1, v.y1)];
      const x = clear(o.x, y0, y1) ? o.x : !door(o) && clear(v.x, y0, y1) ? v.x : 0;
      if (x) vines.splice(k, 1);
      if (x) Object.assign(o, { x, y0, y1 });
    }
    // A planta que nasceria em cima de outra, na beira por onde a de baixo sobe, é a mesma: fica a de baixo, comprida.
    const feet = new Map(vines.map((v) => [v, v.y0]));
    for (let k = vines.length - 1; k >= 0; k--) {
      const v = vines[k]!;
      const c = Math.floor(v.x / T);
      let r = Math.floor(v.y1 / T);
      while (r < rows && this.at(c, r) === AIR) r++;
      const low = vines.find((p) => p !== v && Math.abs(p.x - v.x) <= 24 && v.y0 < feet.get(p)! - T && Math.abs(r * T - feet.get(p)!) <= T);
      if (!low) continue;
      if (!clear(low.x, v.y0, low.y0)) {
        if (!door(low) && clear(v.x, v.y0, low.y1)) low.x = v.x;
        else {
          // Uma ponta fina de rocha no caminho da planta se abre para ela.
          const [a, b] = [Math.floor(low.x / T), c];
          const rocks = [...Array(r).keys()].filter((q) => q * T >= v.y0 && this.at(a, q) === ROCK);
          if (Math.abs(a - b) > 2 || rocks.length > 4) continue;
          for (const q of rocks) this.dig(Math.min(a - 1, b), q, Math.max(a + 1, b), q);
          if (!clear(low.x, v.y0, low.y0)) continue;
        }
      }
      low.y0 = Math.min(low.y0, v.y0);
      vines.splice(k, 1);
    }
    // Duas na mesma coluna que se cobrem são uma: pode acontecer depois de uma crescer.
    for (let k = vines.length - 1; k > 0; k--) {
      const v = vines[k]!;
      const o = vines.find((p, j) => j < k && p.x === v.x && p.y0 <= v.y1 && p.y1 >= v.y0);
      if (!o) continue;
      Object.assign(o, { y0: Math.min(o.y0, v.y0), y1: Math.max(o.y1, v.y1) });
      vines.splice(k, 1);
    }
    // Um cipó não passa por dentro da rocha nem da lava.
    for (const v of this.land.vines) {
      const c = Math.floor(v.x / T);
      let r = Math.floor((v.y0 + 1) / T);
      while (r < rows - 1 && this.at(c, r) === ROCK) r++;
      const top = v.y0 && r * T > v.y0 ? r * T : v.y0;
      while (r < rows && this.at(c, r) !== ROCK && this.land.flood[r * cols + c] !== LAVA) r++;
      v.y0 = top;
      v.y1 = Math.min(v.y1, r * T >= rows * T ? rows * T : r * T - 9);
    }
    // Os das saídas ficam sempre; dos outros, some o curto demais.
    for (let k = vines.length - 1; k >= 0; k--) if (!door(vines[k]!) && vines[k]!.y1 - vines[k]!.y0 < 24) vines.splice(k, 1);
  }

  /** Por onde se entra: um ponto de chão junto de cada saída e toca. */
  anchors(): { name: string; x: number; y: number }[] {
    const { cols, rows } = this;
    return [
      ...this.doors.map((d) => ({
        name: d.key,
        x: d.side === 'left' ? 12 : d.side === 'right' ? cols * T - 12 : (d.at + 0.5) * T,
        y: d.side === 'left' || d.side === 'right' ? d.at * T : d.side === 'up' ? 10 : rows * T - 2,
      })),
      ...this.burrows.map((b) => ({ name: b.key, x: b.x, y: b.y })),
      ...this.hollows.map((h) => ({ name: 'abrigo', x: h.x, y: h.y })),
    ];
  }

  /** Confere, com o corpo do pinguim, se todas as saídas se ligam nos dois sentidos; onde não, abre caminho. */
  private repair(): Nav | null {
    for (let round = 0; round < 14; round++) {
      this.seal();
      this.unstack();
      // O conserto muda o chão: as plantas descem até ele, para não haver talo em que não se sobe.
      this.plant(true);
      const nav = new Nav(this.land);
      const list = this.anchors();
      let broken: [typeof list[0], typeof list[0]] | null = null;
      const first = list[0]!;
      const ahead = nav.reach(first, PENGUIN_LEGS);
      for (const other of list.slice(1)) {
        if (!ahead[nav.tile(other.x, other.y)]) broken = [first, other];
        else if (!nav.path(other, first, PENGUIN_LEGS, 60000)?.whole) broken = [other, first];
        if (broken) break;
      }
      if (!broken) return nav;
      this.bridge(nav, broken[0], broken[1], round);
    }
    return null;
  }

  /** Do ponto alcançado mais perto do destino até ele: um cipó, se for em cima; um corredor, se houver rocha no meio. */
  private bridge(nav: Nav, from: { x: number; y: number }, to: { name: string; x: number; y: number }, round: number) {
    const cost = nav.spread(from, PENGUIN_LEGS);
    let best: Spot | null = null;
    let far = Infinity;
    const goal = this.feet.get(to.name) ?? { c: Math.floor(to.x / T), r: Math.round(to.y / T) };
    // Longe das bordas, para não cortar o chão de uma saída.
    const inside = (c: number) => clamp(c, 6, this.cols - 7);
    for (let i = 0; i < cost.length; i++) {
      if (!Number.isFinite(cost[i]!) || !nav.feet[i]) continue;
      const s = { c: i % this.cols, r: Math.round(nav.feet[i]! / T) };
      const d = Math.abs(s.c - goal.c) + Math.abs(s.r - goal.r) * 1.2;
      if (d < far) [best, far] = [s, d];
    }
    if (!best) best = { c: Math.floor(from.x / T), r: Math.round(from.y / T) };
    const [c0, c1] = [best.c, goal.c];
    const way = c1 >= c0 ? 1 : -1;
    const up = goal.r < best.r;
    if (Math.abs(c1 - c0) <= 3 + round) {
      // Quase na vertical: cipó no meio, com o caminho aberto.
      const c = inside(up ? c0 : c1);
      const [top, base] = [Math.min(best.r, goal.r), Math.max(best.r, goal.r)];
      this.dig(c - 1, Math.max(0, top - 4), c + 1, base - 1);
      this.dig(Math.min(c, c1, c0), Math.max(0, top - 4), Math.max(c, c1, c0), top - 1);
      const x = (c + 0.5) * T;
      const y0 = Math.max(0, (top - 2) * T);
      // A subida para a rua pode continuar a planta da passagem de baixo.
      const lower = this.land.vines.find(v => v.kin && v.x === x && v.y0 === base * T);
      if (lower) lower.y0 = Math.min(lower.y0, y0);
      else this.land.vines.push({ x, y0, y1: base * T - 9 });
      return;
    }
    const steps = Math.abs(c1 - c0);
    const dr = goal.r - best.r;
    if (Math.abs(dr) > steps * 0.9) {
      const at = inside(c0 + way * 3);
      const [top, base] = [Math.min(best.r, goal.r), Math.max(best.r, goal.r)];
      this.dig(Math.min(c0, at), best.r - 4, Math.max(c0, at), best.r - 1);
      this.dig(at - 1, Math.max(0, top - 4), at + 1, base - 1);
      this.dig(Math.min(at, c1), Math.max(0, goal.r - 4), Math.max(at, c1), goal.r - 1);
      for (let c = at + way * 2; c !== c1 + way; c += way) if (this.at(c, goal.r) === AIR) this.land.set(c, goal.r, LEDGE);
      this.land.vines.push({ x: (at + 0.5) * T, y0: Math.max(0, (top - 2) * T), y1: base * T - 9 });
      return;
    }
    for (let k = 0; k <= steps; k++) {
      const c = c0 + k * way;
      const r = best.r + Math.round((dr * k) / steps);
      this.dig(c, Math.max(0, r - 4), c, r - 1);
      if (this.at(c, r) === AIR) this.land.set(c, r, LEDGE);
    }
  }

  /** Os trechos planos da sala, no seco ou no fundo d'água. */
  private level(sunk = false): Place[] {
    const { cols, rows, land } = this;
    const out: Place[] = [];
    for (let r = 4; r < rows; r++) {
      let run = 0;
      let tall = 99;
      for (let c = 0; c <= cols; c++) {
        const ok = c < cols && land.at(c, r) === ROCK && land.at(c, r - 1) === AIR && land.at(c, r - 2) !== ROCK && land.at(c, r - 3) !== ROCK && (land.flood[(r - 1) * cols + c] === WATER) === sunk && land.flood[(r - 1) * cols + c] !== LAVA;
        if (ok) {
          run++;
          let h = 3;
          while (h < 30 && r - h > 0 && land.at(c, r - h) !== ROCK) h++;
          tall = Math.min(tall, h);
          continue;
        }
        if (run >= 3) out.push({ x: (c - run / 2) * T, y: r * T, wide: run * T, tall: (tall - 1) * T });
        run = 0;
        tall = 99;
      }
    }
    return out.sort((a, b) => b.wide - a.wide);
  }

  /** Cada marco no melhor lugar plano que ainda estiver livre. */
  /** O vão livre em cima de um trecho de chão, até 18 blocos. */
  private headroom(x: number, y: number, wide: number) {
    const r0 = Math.round(y / T);
    let most = 18;
    for (let c = Math.floor((x - wide * 0.4) / T); c <= (x + wide * 0.4) / T; c++) { let k = 0; while (k < most && r0 - 1 - k >= 0 && this.at(c, r0 - 1 - k) !== ROCK) k++; most = k; }
    return most * T;
  }
  private landmarks(floors: Place[]): Map<Landmark, Place> {
    const marks = new Map<Landmark, Place>();
    const used: { x0: number; x1: number; y: number }[] = this.anchors().map((a) => ({ x0: a.x - 28, x1: a.x + 28, y: a.y }));
    const [w, h] = [this.cols * T, this.rows * T];
    const outer = OUTER.includes(this.plan.region);
    const list = [...(this.plan.has ?? [])].sort((a, b) => (NEEDS[b] ?? 5) - (NEEDS[a] ?? 5));
    for (const mark of list) {
      const need = (NEEDS[mark] ?? 5) * T;
      let best: Place | null = null;
      let top = -Infinity;
      for (const f of floors) for (let x = f.x - f.wide / 2 + Math.min(need, f.wide) / 2; x <= f.x + f.wide / 2 - Math.min(need, f.wide) / 2; x += T) {
        const wide = Math.min(need, f.wide);
        if (used.some((u) => Math.abs(u.y - f.y) < 60 && u.x1 > x - wide / 2 && u.x0 < x + wide / 2)) continue;
        // Longe das beiras, com espaço em cima; ninhos, no alto ou no fundo.
        const tall = outer ? this.headroom(x, f.y, wide) : f.tall;
        let score = wide / need * 3 + Math.min(1, tall / 90) * (outer ? 2 : 1) - Math.abs(x / w - 0.5) * (mark === 'arena' ? 1.5 : 0.4);
        if (mark === 'nest' || mark === 'shrine') score += (outdoor(this.plan) ? 1 - f.y / h : f.y / h) * 1.6;
        if ((mark === 'market' || mark === 'gate') && (this.plan.id === 'vi1' || this.plan.id === 'ca1')) {
          const road = this.doors.find(d => d.key === 'vi1-ca1')!;
          if (f.y === road.at*T) score += 25 - Math.abs(x - (mark === 'gate' ? 88 : w-144))/30;
        }
        if (mark === 'throne') score += x / w * 3;
        if (mark === 'gate') score += (1 - x / w) * 2;
        if (mark === 'oasis') score -= Math.abs(f.y / T - this.plan.water! * this.rows) * 0.3;
        if (score > top) [best, top] = [{ x, y: f.y, wide, tall }, score];
      }
      if (!best) continue;
      marks.set(mark, best);
      used.push({ x0: best.x - best.wide / 2, x1: best.x + best.wide / 2, y: best.y });
    }
    return marks;
  }
}
