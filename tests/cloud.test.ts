import { beforeEach, describe, expect, it } from 'vitest';
import { Cloud, decide, pack, unpack, type Head, type Note } from '../src/cloud';

const note = (more: Partial<Note> = {}): Note => ({ device: 'a', base: 3, dirty: true, saved: 100, anew: false, split: false, ...more });
const head = (more: Partial<Head> = {}): Head => ({ rev: 5, seed: 1, time: 50, saved: 90, device: 'b', ...more });
const world = (seed: number, time: number) => JSON.stringify({ version: 4, seed, time, text: 'ninho 🐧' });

describe('qual mundo segue', () => {
  it('quem só um dos lados tem é o que vale', () => {
    expect(decide(note(), { seed: 1, time: 9 }, null)).toBe('push');
    expect(decide(note(), null, head())).toBe('pull');
    expect(decide(note(), null, null)).toBe('same');
  });
  it('aparelho que acaba de entrar recebe o que já havia, mesmo tendo um mundo mais novo', () => {
    expect(decide(note({ base: null, saved: 999 }), { seed: 2, time: 999 }, head())).toBe('pull');
  });
  it('sem nada novo aqui, traz o de lá; sem nada novo lá, manda o daqui', () => {
    expect(decide(note({ dirty: false }), { seed: 1, time: 99 }, head())).toBe('pull');
    expect(decide(note({ base: 5 }), { seed: 1, time: 9 }, head())).toBe('push');
    expect(decide(note({ base: 5, dirty: false }), { seed: 1, time: 9 }, head())).toBe('same');
  });
  it('separados, vale o que andou mais; recomeçado em outro aparelho, vale o recomeço', () => {
    expect(decide(note(), { seed: 1, time: 60 }, head())).toBe('push');
    expect(decide(note(), { seed: 1, time: 40 }, head())).toBe('pull');
    expect(decide(note({ saved: 999 }), { seed: 2, time: 999 }, head())).toBe('pull');
    expect(decide(note({ base: 5 }), { seed: 2, time: 999 }, head())).toBe('pull');
  });
  it('mundo novo pedido de propósito nunca volta ao antigo', () => {
    expect(decide(note({ anew: true }), null, head())).toBe('same');
    expect(decide(note({ anew: true, saved: 0 }), { seed: 2, time: 1 }, head())).toBe('push');
  });
});

describe('de um aparelho para o outro', () => {
  /** A nuvem de mentira, com as mesmas regras de `keep_world`. */
  const server = () => {
    const s = { row: null as (Head & { body: string }) | null, spares: [] as { seed: number; time: number }[], logs: [] as { seed: number; days: unknown[]; events: unknown[] }[], down: false };
    const net = (async (url: string, init: RequestInit = {}) => {
      if (s.down) throw new TypeError('sem rede');
      const body = init.body ? JSON.parse(init.body as string) : null;
      const json = (v: unknown) => new Response(JSON.stringify(v));
      if (url.includes('/auth/')) return json({ access_token: 'x', refresh_token: 'y', expires_in: 3600 });
      if (url.includes('/spares')) { s.spares.push(body); return json(null); }
      if (url.includes('/logs')) { s.logs.push(body); return json(null); }
      if (!url.includes('/keep_world')) return json(s.row ? [s.row] : []);
      if (s.row && s.row.rev !== body.base && s.row.device !== body.device) return json([{ done: false, now_rev: s.row.rev }]);
      if (s.row && (body.split || s.row.seed !== body.seed)) s.spares.push(s.row);
      s.row = { ...body, rev: (s.row?.rev ?? 0) + 1 };
      return json([{ done: true, now_rev: s.row!.rev }]);
    }) as unknown as typeof fetch;
    return { s, net };
  };
  /** Um aparelho, com a sua memória. */
  const phone = async (net: typeof fetch, text: string | null, opens = true) => {
    const mem = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) };
    const d = { text, swaps: 0, cloud: null as unknown as Cloud, play(next: string) { d.text = next; d.cloud.touch(); } };
    d.cloud = new Cloud({ read: () => d.text, write: (t) => { d.text = t; return true; }, opens: () => opens }, net);
    d.cloud.swapped = () => { d.swaps++; };
    expect(await d.cloud.enter('a@b.c', 'segredo')).toBe('ok');
    return d;
  };
  let it2: ReturnType<typeof server>;
  beforeEach(() => { it2 = server(); });

  it('o texto volta igual', async () => { const t = world(1, 2).repeat(3000); expect(await unpack(await pack(t))).toBe(t); });
  it('o diário vai junto, aberto, só quando o mundo foi aceito', async () => {
    const today = { day: 1 };
    const a = await phone(it2.net, JSON.stringify({ version: 4, seed: 1, time: 10, log: { days: [], events: [[1, 'eu', 'abriu']], today, had: [] } }));
    await a.cloud.sync();
    expect(it2.s.logs).toMatchObject([{ seed: 1, days: [today], events: [[1, 'eu', 'abriu']] }]);
  });
  it('joga num, continua no outro, e volta ao primeiro', async () => {
    const a = await phone(it2.net, world(1, 10));
    expect(await a.cloud.sync()).toBe(true);
    const b = await phone(it2.net, null);
    await b.cloud.arrive();
    expect(b.text).toBe(world(1, 10));
    b.play(world(1, 20));
    await b.cloud.sync();
    await a.cloud.sync();
    expect([a.text, a.swaps, it2.s.spares.length]).toEqual([world(1, 20), 1, 0]);
  });
  it('separados sem rede, o que andou menos vai para a reserva, dos dois lados', async () => {
    const a = await phone(it2.net, world(1, 10));
    await a.cloud.sync();
    const b = await phone(it2.net, null);
    await b.cloud.sync();
    a.play(world(1, 15));
    b.play(world(1, 30));
    await b.cloud.sync();
    await a.cloud.sync();
    expect([a.text, it2.s.spares.at(-1)!.time]).toEqual([world(1, 30), 15]);
    a.play(world(1, 31));
    await a.cloud.sync();
    b.play(world(1, 50));
    await b.cloud.sync();
    expect([it2.s.row!.time, it2.s.spares.at(-1)!.time, b.swaps]).toEqual([50, 31, 1]);
  });
  it('mundo novo cobre o antigo, que fica na reserva', async () => {
    const a = await phone(it2.net, world(1, 10));
    await a.cloud.sync();
    a.cloud.anew();
    a.text = null;
    await a.cloud.arrive();
    await a.cloud.sync();
    expect(a.text).toBe(null);
    a.play(world(2, 1));
    await a.cloud.sync();
    expect([it2.s.row!.seed, it2.s.spares[0]!.seed]).toEqual([2, 1]);
  });
  it('o outro aparelho, aberto no mundo antigo, recebe o recomeço e não o desfaz', async () => {
    const a = await phone(it2.net, world(1, 10));
    await a.cloud.sync();
    const b = await phone(it2.net, null);
    await b.cloud.sync();
    a.cloud.anew();
    a.text = world(2, 1);
    a.cloud.touch();
    await a.cloud.sync();
    b.play(world(1, 500));
    await b.cloud.sync();
    expect([b.text, it2.s.row!.seed, it2.s.spares.at(-1)!.time]).toEqual([world(2, 1), 2, 500]);
  });
  it('pedir outro mundo com um acerto a caminho não traz o antigo de volta', async () => {
    const a = await phone(it2.net, world(1, 10));
    const going = a.cloud.sync();
    await Promise.resolve();
    a.cloud.anew();
    a.text = null;
    await going;
    expect(a.cloud.note.anew).toBe(true);
    await a.cloud.sync();
    expect(a.text).toBe(null);
    a.play(world(2, 1));
    await a.cloud.sync();
    expect(it2.s.row!.seed).toBe(2);
    // Trazendo de outro aparelho, a mesma coisa.
    const b = await phone(it2.net, world(3, 1));
    const coming = b.cloud.sync();
    await new Promise((r) => setTimeout(r));
    b.cloud.anew();
    b.text = null;
    await coming;
    expect([b.text, b.cloud.note.anew]).toEqual([null, true]);
  });
  it('sem rede nada se perde, e o envio fica para depois', async () => {
    const a = await phone(it2.net, world(1, 10));
    it2.s.down = true;
    expect(await a.cloud.sync()).toBe(false);
    expect([a.cloud.state, a.cloud.note.dirty, a.text]).toEqual(['fail', true, world(1, 10)]);
    it2.s.down = false;
    expect(await a.cloud.sync()).toBe(true);
    expect(a.cloud.note.dirty).toBe(false);
  });
  it('um mundo de jogo mais novo não é trazido nem coberto', async () => {
    const a = await phone(it2.net, world(1, 10));
    await a.cloud.sync();
    const old = await phone(it2.net, world(1, 99), false);
    expect(await old.cloud.sync()).toBe(false);
    old.play(world(1, 100));
    expect(await old.cloud.sync()).toBe(false);
    expect([old.text, it2.s.row!.time]).toEqual([world(1, 100), 10]);
  });
});
