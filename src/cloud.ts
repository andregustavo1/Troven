import type { Log } from './world/chronicle';

/**
 * O mundo na nuvem, para continuar em qualquer aparelho. Quem manda é sempre o aparelho: sem rede ou sem conta, o jogo é
 * o mesmo de antes. Aqui só se decide, com a rede de volta, qual dos dois mundos segue; o outro vai para a reserva.
 */
const HOME = 'https://tmrlzesykvuzbkokaccs.supabase.co';
/** Chave pública, feita para ir no site: sozinha não lê nem guarda nada. */
const KEY = 'sb_publishable_sAJEyoXEEcyWMdg2SfUWwA_F6prYVrE';
const PASS = 'troven.nuvem', NOTE = 'troven.nuvem.rumo';

interface Pass { access: string; refresh: string; until: number }
/** O que este aparelho sabe da última vez em que os dois mundos foram o mesmo. */
export interface Note {
  device: string;
  /** A guardada da nuvem que ele viu por último; nula se nunca falou com ela. */
  base: number | null;
  /** Há algo aqui que a nuvem ainda não tem. */
  dirty: boolean;
  saved: number;
  /** O jogador pediu outro mundo: é este que vale. */
  anew: boolean;
  /** Os dois se separaram, e o daqui venceu: o de lá vai para a reserva. */
  split: boolean;
}
export interface Head { rev: number; seed: number; time: number; saved: number; device: string }
export interface Here { seed: number; time: number }
export type State = 'out' | 'idle' | 'busy' | 'fail';
export type Entry = 'ok' | 'wrong' | 'net';

/**
 * Qual mundo segue. `pull` traz o da nuvem; `push` manda o daqui. Do mesmo mundo, vale o que andou mais. Se são
 * mundos diferentes, alguém recomeçou de propósito em outro aparelho, e o recomeço vale: o antigo nunca volta sozinho.
 * Aparelho que acabou de entrar na conta recebe o que já havia nela.
 */
export function decide(note: Note, here: Here | null, head: Head | null): 'pull' | 'push' | 'same' {
  if (note.anew) return here ? 'push' : 'same';
  if (!head) return here ? 'push' : 'same';
  if (!here || here.seed !== head.seed) return 'pull';
  if (note.base === head.rev || (note.base !== null && head.device === note.device)) return note.dirty ? 'push' : 'same';
  if (note.base === null || !note.dirty) return 'pull';
  return here.time > head.time ? 'push' : 'pull';
}

export interface Shelf {
  /** O mundo guardado no aparelho. */
  read(): string | null;
  /** Falso se não coube. */
  write(text: string): boolean;
  /** Este jogo sabe abrir este mundo? O de uma versão mais nova, não. */
  opens(text: string): boolean;
}

export class Cloud {
  state: State = 'out';
  private pass: Pass | null = null;
  note: Note;
  /** Muda a cada guardada: se mudou durante um envio, ainda há o que mandar. */
  private count = 0;
  private line: Promise<unknown> = Promise.resolve();
  /** O mundo da nuvem é de um jogo mais novo que este: nem traz nem cobre, até atualizar. */
  private newer = false;
  /** O mundo do aparelho foi trocado pelo da nuvem: o jogo precisa abrir de novo. */
  swapped = () => {};

  constructor(private shelf: Shelf, private net: typeof fetch = (...a) => fetch(...a)) {
    this.note = { device: crypto.randomUUID(), base: null, dirty: true, saved: 0, anew: false, split: false, ...recall<Note>(NOTE) };
    this.pass = recall<Pass>(PASS);
    if (this.pass) this.state = 'idle';
    this.jot();
  }
  get inside() { return this.pass !== null; }
  private jot() { keep(NOTE, this.note); }

  /** O mundo acaba de ser guardado no aparelho. */
  touch() {
    this.count++;
    this.note.dirty = true;
    this.note.saved = Date.now();
    this.jot();
  }
  /** O jogador trocou de mundo de propósito. */
  anew() {
    // Conta como mudança: um acerto que já estava a caminho não pode trazer o antigo de volta.
    this.count++;
    if (this.pass) { this.note.anew = true; this.jot(); }
  }

  // ------------------------------------------------------------------ a conta

  /** Entra; na primeira vez de todas, cria a conta. */
  async enter(email: string, password: string): Promise<Entry> {
    try {
      const r = await this.door('token?grant_type=password', { email, password });
      if (r.ok) { this.admit(await r.json()); return 'ok'; }
      if (r.status >= 500 || r.status === 429) return 'net';
      const owned = await this.net(`${HOME}/rest/v1/rpc/taken`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}' });
      if (!owned.ok) return 'net';
      if (await owned.json()) return 'wrong';
      // Conta nova nasce confirmada, sem e-mail nenhum: quem cria é a função `dono`, e só enquanto não há dono.
      const made = await this.net(`${HOME}/functions/v1/dono`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      if (!made.ok) return made.status >= 500 || made.status === 429 ? 'net' : 'wrong';
      const first = await this.door('token?grant_type=password', { email, password });
      if (!first.ok) return 'net';
      this.admit(await first.json());
      return 'ok';
    } catch { return 'net'; }
  }
  private door(path: string, body: object, signal?: AbortSignal) {
    return this.net(`${HOME}/auth/v1/${path}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  }
  private admit(g: Grant) {
    this.pass = { access: g.access_token, refresh: g.refresh_token, until: Date.now() + g.expires_in * 1000 };
    keep(PASS, this.pass);
    if (this.state === 'out') this.state = 'idle';
  }
  private async ask(path: string, init: RequestInit = {}, signal?: AbortSignal): Promise<Response> {
    if (!this.pass) throw new Error('sem conta');
    if (this.pass.until - Date.now() < 60000) {
      const r = await this.door('token?grant_type=refresh_token', { refresh_token: this.pass.refresh }, signal);
      if (r.ok) this.admit(await r.json());
      else {
        // Só a recusa de verdade encerra a entrada; rede ruim, não.
        if (r.status >= 400 && r.status < 404) { this.pass = null; this.state = 'out'; drop(PASS); }
        throw new Error(`entrada ${r.status}`);
      }
    }
    const r = await this.net(`${HOME}/rest/v1/${path}`, { ...init, signal, headers: { apikey: KEY, Authorization: `Bearer ${this.pass.access}`, 'Content-Type': 'application/json', ...(init.headers as Record<string, string> | undefined) } });
    if (r.status === 401) { this.pass.until = 0; keep(PASS, this.pass); }
    if (!r.ok) throw new Error(`nuvem ${r.status}`);
    return r;
  }

  private async tell(text: string, { seed, time }: Here, signal: AbortSignal) {
    const { log } = JSON.parse(text) as { log?: Log };
    if (!log) return;
    await this.ask('logs?on_conflict=player,seed', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ seed, time, saved: this.note.saved, days: [...log.days, log.today], events: log.events }) }, signal);
  }

  // ------------------------------------------------------------------ os dois mundos

  /** Antes de o jogo abrir: se o da nuvem andou mais, é com ele que se começa. Sem resposta a tempo, abre o daqui. */
  async arrive(patience = 5000) {
    if (!this.pass || this.note.anew) return;
    await this.sync(AbortSignal.timeout(patience), true);
  }
  /** Acerta os dois, um acerto de cada vez. Verdadeiro se ficaram iguais. */
  sync(signal?: AbortSignal, early = false): Promise<boolean> {
    const run = this.line.then(async () => {
      if (!this.pass || this.newer) return false;
      this.state = 'busy';
      let fine = false;
      try { fine = await this.settle(signal ?? AbortSignal.timeout(40000), early); } catch { /* Fica para a próxima. */ }
      if (this.pass) this.state = fine ? 'idle' : 'fail';
      return fine;
    });
    this.line = run;
    return run;
  }

  private async settle(signal: AbortSignal, early: boolean): Promise<boolean> {
    const [head = null] = (await (await this.ask('saves?select=rev,seed,time,saved,device', {}, signal)).json()) as Head[];
    const { note } = this;
    const fresh = note.anew;
    const at = this.count;
    const text = this.shelf.read();
    const here = text ? glance(text) : null;
    const way = decide(note, here, head);
    if (way === 'same') { if (head && here && !note.anew) { note.base = head.rev; this.jot(); } return true; }
    const apart = head !== null && note.base !== head.rev && head.device !== note.device;
    if (way === 'pull') {
      const [row] = (await (await this.ask('saves?select=rev,body', {}, signal)).json()) as { rev: number; body: string }[];
      if (!row) return false;
      const theirs = await unpack(row.body);
      if (!this.shelf.opens(theirs)) { this.newer = true; return false; }
      // O daqui só é trocado depois de estar a salvo na reserva.
      if (text && here && note.dirty) await this.ask('spares', { method: 'POST', body: JSON.stringify({ ...here, saved: note.saved, device: note.device, body: await pack(text) }) }, signal);
      // Guardou de novo no meio do caminho: recomeça, para não perder nada.
      if (signal.aborted || at !== this.count || !this.shelf.write(theirs)) return false;
      Object.assign(note, { base: row.rev, dirty: false, split: false, saved: Date.now() });
      this.jot();
      if (!early) this.swapped();
      return true;
    }
    // Abrindo o jogo, ninguém espera por um envio: ele vai depois.
    if (apart) { note.base = head.rev; note.split = true; this.jot(); }
    if (early) return true;
    const body = await pack(text!);
    const [answer] = (await (await this.ask('rpc/keep_world', { method: 'POST', body: JSON.stringify({ base: note.base ?? head?.rev ?? 0, ...here!, saved: note.saved, device: note.device, body, split: note.split }) }, signal)).json()) as { done: boolean; now_rev: number }[];
    if (!answer?.done) return false;
    Object.assign(note, { base: answer.now_rev, dirty: at !== this.count, anew: note.anew && !fresh, split: false });
    this.jot();
    // O diário vai também em aberto, para dar para consultar. Se falhar, o mundo já está a salvo.
    await this.tell(text!, here!, signal).catch(() => {});
    return true;
  }
}

interface Grant { access_token: string; refresh_token: string; expires_in: number }
function glance(text: string): Here | null {
  try {
    const { seed, time } = JSON.parse(text) as Here;
    return typeof seed === 'number' && typeof time === 'number' ? { seed, time } : null;
  } catch { return null; }
}
const through = (bytes: BlobPart, by: CompressionStream | DecompressionStream) => new Response(new Blob([bytes]).stream().pipeThrough(by as unknown as ReadableWritablePair<Uint8Array, Uint8Array>) as BodyInit).arrayBuffer();
export async function pack(text: string): Promise<string> {
  const bytes = new Uint8Array(await through(text, new CompressionStream('gzip')));
  let out = '';
  // Aos pedaços: de uma vez só, estoura a pilha.
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(out);
}
export async function unpack(body: string): Promise<string> {
  return new TextDecoder().decode(await through(Uint8Array.from(atob(body), (c) => c.charCodeAt(0)), new DecompressionStream('gzip')));
}
function recall<V>(key: string): V | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as V | null; } catch { return null; }
}
function keep(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* vale só por agora */ }
}
function drop(key: string) {
  try { localStorage.removeItem(key); } catch { /* já não havia */ }
}
