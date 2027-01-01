import type { Being } from '../life/being';
import { reserveOf } from '../life/hunger';
import { SPECIES, isApex, type Kind } from '../life/species';
import type { Stats } from '../stats';
import { ROOMS, plan, type RegionKey } from './atlas';
import { DAY, skyAt } from './sky';

/**
 * O diário do mundo: o que de fato aconteceu, para entender depois o que o ecossistema anda fazendo. É só um registro:
 * nenhum bicho o lê, e nada no jogo depende dele. Vai junto com o mundo guardado e, com conta, para a nuvem.
 *
 * Cada linha é `[dia, o quê, ...]`:
 * - `morte`: espécie, sala, quem matou ou de que morreu, posto (apex, king, elder, common), idade em dias;
 * - `sumiu`/`chegou`: espécie, região. `extinta`/`voltou`: espécie, no mundo inteiro;
 * - `tempo`: região, o que começou (storm, blizzard, flood, drought, quake, eclipse);
 * - `dono`: região, sala, espécie do bando que tomou o lugar;
 * - `eu`: o que o jogador fez (abriu, sala, morreu, matou, forjou, alma) e com quê;
 * - `erro`: o texto.
 */
export type Entry = [at: number, what: What, ...rest: (string | number)[]];
export type What = 'morte' | 'sumiu' | 'chegou' | 'extinta' | 'voltou' | 'tempo' | 'dono' | 'eu' | 'erro';
type Tally = Record<string, number>;
/** O resumo de um dia: quantos vivos, de quê e onde, e quanto de cada coisa houve. */
export interface Day {
  day: number;
  alive: number;
  kinds: Tally;
  regions: Tally;
  born: Tally;
  died: Tally;
  /** De que se morreu: a espécie de quem matou, ou fome, água, fogo... */
  by: Tally;
  /** Quantas vezes um acertou o outro: `lobo>urso`. */
  fights: Tally;
  moves: number;
  /** Parte dos vivos com menos de um quarto da reserva. */
  hungry: number;
  /** Lugares pisados pelo jogador e segundos jogados no dia. */
  rooms: number;
  played: number;
}
export interface Log { days: Day[]; events: Entry[]; today: Day; had: string[] }

/** O aparelho guarda pouco: o diário inteiro fica abaixo de uns 200 mil caracteres. */
const EVENTS = 1500, DAYS = 30, RIVALS = 12;
const add = (t: Tally, key: string, n = 1) => { t[key] = (t[key] ?? 0) + n; };
const fresh = (day: number): Day => ({ day, alive: 0, kinds: {}, regions: {}, born: {}, died: {}, by: {}, fights: {}, moves: 0, hungry: 0, rooms: 0, played: 0 });
const REGIONS = [...new Set(ROOMS.map((r) => r.region))];
/** Linha que pode cair primeiro quando falta espaço: morte comum e troca de dono há aos montes. */
const common = (e: Entry) => (e[1] === 'morte' && e[5] === 'common') || e[1] === 'dono' || (e[1] === 'eu' && e[2] === 'sala');

/** O que quase nunca acontece: um apex ou um rei que morre, uma espécie que acaba ou volta, uma alma, a terra que treme, o sol que some. */
export const rare = (e: Entry) => e[1] === 'extinta' || e[1] === 'voltou' || (e[1] === 'morte' && (e[5] === 'apex' || e[5] === 'king')) || (e[1] === 'eu' && e[2] === 'alma') || (e[1] === 'tempo' && (e[3] === 'quake' || e[3] === 'eclipse'));

export class Chronicle {
  days: Day[] = [];
  events: Entry[] = [];
  today: Day;
  /** Quem vivia em cada região na última conta: `região kind`; `~ kind` é ovo. */
  private had = new Set<string>();
  private weather: Partial<Record<RegionKey, string>> = {};
  private owners = new Map<string, number>();
  private was: { forged: number; souls: number; time: number } | null = null;

  constructor(time: number) { this.today = fresh(Math.floor(time / DAY)); }

  note(time: number, what: What, ...rest: (string | number)[]) {
    this.events.push([Math.round((time / DAY) * 1000) / 1000, what, ...rest]);
    if (this.events.length <= EVENTS) return;
    // Cheio: das mais velhas, saem antes as comuns; o que é raro fica.
    let drop = Math.ceil(EVENTS * 0.1);
    this.events = this.events.filter((e, i) => !(drop > 0 && i < EVENTS * 0.7 && common(e) && drop--));
    if (this.events.length > EVENTS) this.events.splice(0, this.events.length - EVENTS);
  }

  died(time: number, b: Being, by: { id: number; kind: Kind } | null, hero: number) {
    const cause = by ? by.kind : b.fuel <= reserveOf(b) * 0.02 ? 'fome' : b.ache ?? 'outro';
    if (b.id === hero) this.note(time, 'eu', 'morreu', cause, b.room);
    else {
      add(this.today.died, b.kind);
      add(this.today.by, cause);
      if (by?.id === hero) this.note(time, 'eu', 'matou', b.kind, b.room);
      this.note(time, 'morte', b.kind, b.room, by?.id === hero ? 'eu' : cause, b.rank, Math.round((time - b.dawn) / DAY));
    }
  }
  born(kind: Kind) { add(this.today.born, kind); }
  fought(by: Kind, who: Kind) { add(this.today.fights, `${by}>${who}`); }
  moved() { this.today.moves++; }
  /** O jogador entrou numa sala. */
  entered(time: number, room: string) { this.today.rooms++; this.note(time, 'eu', 'sala', room); }

  /** De minuto em minuto: o que mudou desde a última vez. */
  look(time: number, seed: number, beings: Iterable<Being>, rooms: Iterable<{ id: string; owner: number; clutches?: readonly { kind: Kind }[] }>, stats: Stats) {
    if (this.was) {
      if (stats.forged > this.was.forged) this.note(time, 'eu', 'forjou');
      for (const k of stats.souls.slice(this.was.souls)) this.note(time, 'eu', 'alma', k);
      this.today.played += Math.max(0, Math.round(stats.time - this.was.time));
    }
    this.was = { forged: stats.forged, souls: stats.souls.length, time: stats.time };
    let dark = false;
    for (const region of REGIONS) {
      const sky = skyAt(region, time / DAY, seed);
      const now = sky.eclipse > 0.55 ? 'eclipse' : sky.tremor > 0.25 ? 'quake' : sky.rise >= 1.5 ? 'flood' : sky.force > 0.5 && (sky.weather === 'storm' || sky.weather === 'blizzard') ? sky.weather : '';
      // O eclipse é o mesmo para todos: uma linha só.
      if (now && now !== this.weather[region] && !(now === 'eclipse' && dark)) this.note(time, 'tempo', now === 'eclipse' ? '*' : region, now);
      dark ||= now === 'eclipse';
      this.weather[region] = now;
    }
    const all = [...beings];
    const packs = new Map(all.filter((b) => b.pack && b.died === null).map((b) => [b.pack, b.kind]));
    const eggs = new Set<Kind>();
    for (const { id, owner, clutches } of rooms) {
      for (const c of clutches ?? []) eggs.add(c.kind);
      const old = this.owners.get(id);
      this.owners.set(id, owner);
      if (old !== undefined && owner && owner !== old && packs.has(owner)) this.note(time, 'dono', plan(id).region, id, packs.get(owner)!);
    }
    const day = Math.floor(time / DAY);
    if (day > this.today.day || !this.had.size) this.close(time, day, all, eggs);
  }
  /** Vira o dia: fecha a conta e compara quem vive onde com a de ontem. */
  private close(time: number, day: number, all: readonly Being[], eggs: ReadonlySet<Kind>) {
    const { today } = this;
    const live = all.filter((b) => b.died === null);
    const now = new Set<string>();
    for (const b of live) { const { region } = plan(b.room); add(today.kinds, b.kind); add(today.regions, region); now.add(`${region} ${b.kind}`); }
    // Com ovo no chão, a espécie ainda não acabou.
    for (const k of eggs) now.add(`~ ${k}`);
    today.fights = Object.fromEntries(Object.entries(today.fights).sort((a, b) => b[1] - a[1]).slice(0, RIVALS));
    today.alive = live.length;
    today.hungry = Math.round((live.filter((b) => b.fuel < reserveOf(b) * 0.25).length / Math.max(1, live.length)) * 100) / 100;
    if (this.had.size) {
      const kinds = (set: ReadonlySet<string>) => new Set([...set].map((s) => s.split(' ')[1]!));
      const [old, left] = [kinds(this.had), kinds(now)];
      for (const k of old) if (!left.has(k)) this.note(time, 'extinta', k);
      for (const k of left) if (!old.has(k)) this.note(time, 'voltou', k);
      // Apex anda por aí: só interessa a casa de quem tem uma.
      const home = (k: string, r: string) => !isApex(k as Kind) && SPECIES[k as Kind].homes[r as RegionKey] !== undefined;
      for (const s of this.had) { const [r, k] = s.split(' ') as [string, string]; if (!now.has(s) && left.has(k) && home(k, r)) this.note(time, 'sumiu', k, r); }
      for (const s of now) { const [r, k] = s.split(' ') as [string, string]; if (!this.had.has(s) && old.has(k) && home(k, r)) this.note(time, 'chegou', k, r); }
    }
    this.had = now;
    if (day > today.day) { this.days.push(today); this.days.splice(0, this.days.length - DAYS); this.today = fresh(day); }
    else { today.kinds = {}; today.regions = {}; }
  }

  /** Esquece quem vivia onde: a próxima conta é a primeira. */
  recount() { this.had.clear(); }

  pack(): Log { return { days: this.days, events: this.events, today: this.today, had: [...this.had] }; }
  unpack(log: Log | undefined) {
    if (!log) return;
    this.days = log.days;
    this.events = log.events;
    this.today = log.today;
    this.had = new Set(log.had);
  }
}
