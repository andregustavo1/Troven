import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Sound } from '../src/sound';

/** Um canal de áudio de mentira, que pode travar como o do iPhone depois de uma ligação. */
class FakeContext {
  static all: FakeContext[] = [];
  static blocked = false;
  /** O sistema aceitou o último toque como gesto: um dedo só, rápido e parado. */
  static gesture = false;
  private unlocked = false;
  state = 'suspended';
  currentTime = 0;
  sampleRate = 48000;
  destination = {};
  onstatechange: (() => void) | null = null;
  jammed = false;
  constructor() { FakeContext.all.push(this); }
  private node() {
    const param = { value: 0, setTargetAtTime() {} };
    const node: Record<string, unknown> = { gain: param, frequency: param, threshold: param, ratio: param, attack: param, release: param, connect: (to: unknown) => to };
    return node;
  }
  createGain() { return this.node(); }
  createDynamicsCompressor() { return this.node(); }
  createBiquadFilter() { return this.node(); }
  resume() {
    if (this.jammed || FakeContext.blocked) return Promise.reject(new Error('travado'));
    // Cada canal só começa num gesto aceito; depois, religa sozinho.
    if (!this.unlocked && !FakeContext.gesture) return Promise.reject(new Error('sem gesto'));
    this.unlocked = true;
    this.state = 'running';
    return Promise.resolve();
  }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
  interrupt() { this.state = 'interrupted'; this.jammed = true; this.onstatechange?.(); }
}

const listeners = new Map<string, (() => void)[]>();
const listen = (type: string, run: () => void) => listeners.set(type, [...(listeners.get(type) ?? []), run]);
const fire = (type: string) => listeners.get(type)?.forEach((run) => run());
/** Um toque de verdade: o iPhone manda os três, nesta ordem. */
const touch = (clean: boolean) => {
  FakeContext.gesture = false;
  fire('pointerdown');
  FakeContext.gesture = clean;
  fire('pointerup');
  fire('touchend');
  FakeContext.gesture = false;
};
const tap = () => touch(true);
/** Soltar o direcional: arrasto, demora ou dois dedos não contam como gesto no iPhone. */
const drag = () => touch(false);
const page = { hidden: false, addEventListener: listen };
const last = () => FakeContext.all.at(-1)!;
let clock = 0;

beforeEach(() => {
  FakeContext.all = [];
  FakeContext.blocked = false;
  listeners.clear();
  page.hidden = false;
  clock = 5000;
  vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('OfflineAudioContext', class { decodeAudioData() { return Promise.reject(new Error('sem áudio')); } });
  vi.stubGlobal('document', page);
  vi.stubGlobal('addEventListener', listen);
  vi.stubGlobal('navigator', { userActivation: { get isActive() { return FakeContext.gesture; } } });
  vi.stubGlobal('fetch', () => Promise.reject(new Error('sem rede')));
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  new Sound();
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('som depois de uma interrupção', () => {
  it('o primeiro toque liga o canal, e jogar não o troca', () => {
    tap();
    expect(last().state).toBe('running');
    for (let i = 0; i < 20; i++) {
      clock += 400;
      last().currentTime += 0.4;
      tap();
    }
    expect(FakeContext.all.length).toBe(1);
  });

  it('uma ligação trava o canal: o próximo toque abre outro, que toca', () => {
    tap();
    const old = last();
    old.interrupt();
    clock += 30000;
    tap();
    expect([FakeContext.all.length, last().state, old.state]).toEqual([2, 'running', 'closed']);
  });

  it('tocando no jogo com a ligação ainda no ar, ele volta quando ela acaba', () => {
    tap();
    last().interrupt();
    FakeContext.blocked = true;
    for (let i = 0; i < 5; i++) { clock += 2000; tap(); }
    expect(last().state).not.toBe('running');
    FakeContext.blocked = false;
    // Mesmo que o canal aberto durante a ligação também tenha travado.
    last().jammed = true;
    clock += 2000;
    tap();
    expect(last().state).toBe('running');
    expect(FakeContext.all.filter((c) => c.state !== 'closed').length).toBe(1);
  });

  it('a ligação cobriu a tela: ao voltar, o canal é trocado mesmo que diga que está tocando', () => {
    tap();
    page.hidden = true;
    fire('visibilitychange');
    expect(last().state).toBe('suspended');
    page.hidden = false;
    fire('visibilitychange');
    clock += 100;
    tap();
    expect([FakeContext.all.length, last().state]).toEqual([2, 'running']);
  });

  it('soltar o direcional não abre canais à toa, e o toque seguinte liga o som', () => {
    for (let i = 0; i < 5; i++) { clock += 2000; drag(); }
    expect([FakeContext.all.length, last().state]).toEqual([1, 'suspended']);
    clock += 300;
    tap();
    expect(last().state).toBe('running');
  });

  it('de volta ao jogo, soltar o direcional não troca o canal que toca por um bloqueado', () => {
    tap();
    page.hidden = true;
    fire('visibilitychange');
    page.hidden = false;
    fire('visibilitychange');
    for (let i = 0; i < 5; i++) { clock += 2000; last().currentTime += 2; drag(); }
    expect([FakeContext.all.length, last().state]).toEqual([1, 'running']);
  });

  it('diz que toca, mas o relógio parou: troca', () => {
    tap();
    clock += 500;
    tap();
    expect([FakeContext.all.length, last().state]).toEqual([2, 'running']);
  });
});
