import { pack } from './cloud';
import { KINDS, isApex, type Kind } from './life/species';
import { NAMES, PLACES } from './names';
import { ROOMS, plan, type RegionKey } from './world/atlas';
import { rare, type Day, type Entry } from './world/chronicle';
import type { World } from './world/ecology';

/**
 * O diário do mundo, para ler: página comum, com palavras, fora da tela do jogo. Quem ainda não foi visto e aonde não se
 * foi aparecem sem nome, para o diário não contar o que se descobre jogando.
 */
type Tab = 'tudo' | 'dias' | 'mortes' | 'mundo' | 'eu' | 'erros';
const TABS: readonly [Tab, string][] = [['tudo', 'All'], ['dias', 'Day by day'], ['mortes', 'Deaths'], ['mundo', 'World'], ['eu', 'You'], ['erros', 'Errors']];
const OF: Record<Exclude<Tab, 'dias'>, (e: Entry) => boolean> = {
  tudo: (e) => e[1] !== 'dono' && !(e[1] === 'eu' && e[2] === 'sala'),
  mortes: (e) => e[1] === 'morte',
  mundo: (e) => e[1] !== 'morte' && e[1] !== 'eu' && e[1] !== 'erro',
  eu: (e) => e[1] === 'eu' || (e[1] === 'morte' && e[4] === 'eu'),
  erros: (e) => e[1] === 'erro',
};
const WEATHER: Record<string, string> = { storm: 'storm', blizzard: 'blizzard', flood: 'flood', quake: 'earthquake', eclipse: 'eclipse' };
const CAUSES: Record<string, string> = { fome: 'hunger', drown: 'drowning', burn: 'fire', fall: 'a fall', quake: 'earthquake', outro: 'unknown cause' };
const SHOWN = 400;

/** Dia e hora do jogo: `12.5` é o meio-dia do dia 12. */
export const clock = (at: number) => `day ${Math.floor(at)}, ${String(Math.floor((at % 1) * 24)).padStart(2, '0')}:00`;

export function teller(world: World) {
  const seen = (k: string): k is Kind => k === 'penguin' || !!world.stats.seen[k as Kind] || !!world.stats.fell[k as Kind];
  const regions = new Set([...world.known].map((id) => plan(id).region));
  const who = (k: string) => (!KINDS.includes(k as Kind) ? k : seen(k) ? NAMES[k] : isApex(k as Kind) ? 'apex ???' : '???');
  // O que se acabou no mundo inteiro já não há como descobrir: aparece pelo nome.
  const gone = (k: string) => NAMES[k as Kind] ?? k;
  const land = (r: string) => (r === '*' ? 'the whole world' : regions.has(r as RegionKey) ? PLACES[r as RegionKey] : 'somewhere ???');
  const at = (room: string) => (ROOMS.some((q) => q.id === room) ? land(plan(room).region) : 'somewhere ???');
  const cause = (c: string) => (c === 'eu' ? 'you' : CAUSES[c] ?? who(c));
  const text = (e: Entry): string => {
    const [, what, a, b, c, d, f] = e.map(String) as string[];
    switch (what) {
      case 'morte': return `${who(a!)}${d === 'apex' && seen(a!) ? ' (apex)' : d === 'king' ? ' (king)' : d === 'elder' ? ' (elder)' : ''} died: ${cause(c!)} · ${at(b!)} · ${f} ${f === '1' ? 'day' : 'days'} old`;
      case 'sumiu': return `${who(a!)}: none left · ${land(b!)}`;
      case 'chegou': return `${who(a!)}: now lives here too · ${land(b!)}`;
      case 'extinta': return `${gone(a!)}: species extinct`;
      case 'voltou': return `${gone(a!)}: returned to the world`;
      case 'tempo': return `${WEATHER[b!] ?? b} began · ${land(a!)}`;
      case 'dono': return `a pack claimed territory: ${who(c!)} · ${land(a!)}`;
      case 'erro': return a!;
      default: return a === 'sala' ? `you entered a room · ${at(b!)}` : a === 'morreu' ? `you died: ${cause(b!)} · ${at(c!)}` : a === 'matou' ? `you killed: ${who(b!)} · ${at(c!)}`
        : a === 'forjou' ? 'you forged a spear' : a === 'alma' ? `you took the soul of ${who(b!)}` : `you opened the game · ${b}`;
    }
  };
  // Os que ainda não têm nome contam juntos.
  const named = (t: Record<string, number>, name: (k: string) => string) => { const out: Record<string, number> = {}; for (const [k, v] of Object.entries(t)) out[name(k)] = (out[name(k)] ?? 0) + v; return out; };
  const top = (t: Record<string, number>, name: (k: string) => string, n = 5) => Object.entries(named(t, name)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(', ') || 'none';
  const sum = (t: Record<string, number>) => Object.values(t).reduce((n, v) => n + v, 0);
  const day = (d: Day, open = false): string[] => [
    `day ${d.day}${open ? ' (in progress)' : ''}`,
    ...(d.alive ? [`alive: ${d.alive} · species: ${Object.keys(d.kinds).length} · hungry: ${Math.round(d.hungry * 100)}%`, `most common: ${top(d.kinds, who, 5)}`, `fullest regions: ${top(d.regions, land)}`] : []),
    `born ${sum(d.born)}: ${top(d.born, who)}`,
    `died ${sum(d.died)}: ${top(d.died, who)}`,
    `causes: ${top(d.by, cause)}`,
    `hits: ${sum(d.fights)} · ${top(d.fights, (k) => k.split('>').map(who).join(' on '), 3)}`,
    `crossings: ${d.moves} · you played ${Math.round(d.played / 60)} min and went through ${d.rooms} rooms`,
  ];
  return { text, day };
}

/** O diário inteiro, com tudo, apertado num texto só para colar numa conversa. */
export const report = (world: World) => pack(JSON.stringify({ seed: world.seed, time: Math.round(world.time), ...world.log.pack() }));

export function openDiary(world: World) {
  if (document.querySelector('.diario')) return;
  const { text, day } = teller(world);
  const { log } = world;
  const box = document.createElement('div');
  box.className = 'diario';
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement, words = '', name = '') => { const el = document.createElement(tag); el.textContent = words; if (name) el.className = name; parent.append(el); return el; };
  const head = make('header', box);
  const list = make('section', box);
  const show = (tab: Tab) => {
    for (const b of head.querySelectorAll('button[data-tab]')) b.classList.toggle('on', (b as HTMLElement).dataset.tab === tab);
    list.replaceChildren();
    list.scrollTop = 0;
    if (tab === 'dias') {
      for (const [i, d] of [log.today, ...[...log.days].reverse()].entries()) { const art = make('article', list); day(d, i === 0).forEach((t, j) => make(j ? 'p' : 'h2', art, t)); }
      return;
    }
    const lines = log.events.filter(OF[tab]).slice(-SHOWN).reverse();
    for (const e of lines) { const p = make('p', list, '', rare(e) ? 'raro' : e[1]); make('time', p, clock(e[0])); p.append(text(e)); }
    if (!lines.length) make('p', list, 'Nothing yet.');
  };
  for (const [tab, name] of TABS) { const b = make('button', head, name); b.dataset.tab = tab; b.onclick = () => show(tab); }
  const copy = make('button', head, 'Copy', 'copiar');
  copy.onclick = async () => {
    // O iPhone só deixa copiar dentro do toque: o texto vai como promessa.
    const ready = report(world);
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': ready.then((t) => new Blob([t], { type: 'text/plain' })) })]); copy.textContent = 'Copied'; }
    catch { try { await navigator.clipboard.writeText(await ready); copy.textContent = 'Copied'; } catch { copy.textContent = 'Failed'; } }
  };
  make('button', head, 'Close').onclick = () => box.remove();
  // O jogo prende os toques e as teclas da página inteira; aqui dentro, não.
  for (const type of ['touchstart', 'touchmove', 'touchend', 'contextmenu', 'dblclick', 'keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'wheel']) box.addEventListener(type, (e) => { e.stopPropagation(); if ((e as KeyboardEvent).key === 'Escape') box.remove(); });
  document.body.append(box);
  show('dias');
}
