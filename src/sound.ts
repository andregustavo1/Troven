/** Efeitos sonoros. Os arquivos em `src/sfx` são montados por `tools/sfx.py`. */

import { Ambience, type Mix } from './ambience';

export type SoundName =
  | 'step' | 'turn' | 'jump' | 'dash' | 'duck' | 'flip' | 'land' | 'landHard'
  | 'stab' | 'aim' | 'full' | 'throw' | 'stick' | 'drop' | 'pickup' | 'pluck' | 'stash'
  | 'guard' | 'whirl' | 'block' | 'perfect' | 'hurt' | 'revive'
  | 'hit' | 'critical' | 'crumble' | 'rebuild' | 'toss' | 'snowman-strike' | 'snowman-wound' | 'snowman-fall'
  // O mundo e as vozes de quem mora nele.
  | 'nutt' | 'chew' | 'graze' | 'crack' | 'splash' | 'fizz' | 'thunder' | 'flap' | 'bubble'
  | 'chirp' | 'click' | 'buzz' | 'bell' | 'puff' | 'purr' | 'hiss' | 'growl' | 'roar' | 'low' | 'deep' | 'horn' | 'stone' | 'wail' | 'wheeze' | 'shriek' | 'zap';

export interface SoundOptions {
  /** A mesma amostra e afinação em todas as emissões desta espécie. */
  fixed?: boolean;
  volume?: number;
  /** Velocidade e tom: 1 é o original. */
  rate?: number;
  /** De -1 (esquerda) a 1 (direita). */
  pan?: number;
}

const FILES = import.meta.glob<string>('./sfx/*.wav', { query: '?url', import: 'default', eager: true });

/** Variação leve de tom, para sons repetidos não parecerem uma máquina. */
const JITTER = 0.05;

export class Sound {
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private master: GainNode | null = null;
  private beds: Ambience | null = null;
  private buffers = new Map<string, AudioBuffer[]>();
  private fixedSample = new Map<string, AudioBuffer>();
  private lastPick = new Map<string, number>();

  private hushed = false;
  /** O canal pode ter ficado mudo numa interrupção (ligação, alarme, outro app): o próximo toque abre um novo. */
  private stale = false;
  /** Última tentativa de ligar o canal, no relógio da página. */
  private tried = -Infinity;
  /** Último toque com o canal ligado, para notar se o relógio dele parou. */
  private seen: { page: number; audio: number } | null = null;

  constructor() {
    if (typeof AudioContext === 'undefined') return;
    this.open();
    void this.load(this.ctx!.sampleRate);

    // O navegador só libera o áudio num toque.
    addEventListener('pointerdown', () => this.resume(), true);
    for (const type of ['touchend', 'pointerup', 'keydown']) addEventListener(type, () => this.wake(), true);
    document.addEventListener('visibilitychange', () => {
      this.stale = true;
      if (document.hidden) void this.ctx?.suspend().catch(() => {});
      else this.resume();
    });
  }

  /** Abre o canal de áudio e monta o caminho do som, no estado em que o jogo está. */
  private open() {
    // Respeita a chave de silencioso do iPhone e convive com a música de outro app.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
    const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
    ctx.onstatechange = () => {
      // Só o Safari tem este estado, que uma ligação provoca.
      if (this.ctx === ctx && (ctx.state as string) === 'interrupted') this.stale = true;
    };
    // Segura os picos quando vários sons fortes saem juntos.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    const master = (this.master = ctx.createGain());
    master.gain.value = this.hushed ? 0 : 1;
    limiter.connect(master).connect(ctx.destination);
    this.out = limiter;
    this.beds = new Ambience(ctx, limiter);
    this.stale = false;
    this.seen = null;
  }

  private resume() {
    const { ctx } = this;
    if (ctx && ctx.state !== 'running' && !document.hidden) void ctx.resume().catch(() => {});
  }

  /**
   * Um toque: liga o canal. Depois de uma ligação o iPhone pode deixá-lo travado para sempre, ou dizendo que toca
   * sem sair som; religar o mesmo não adianta, então ele é trocado por um novo.
   */
  private wake() {
    const { ctx, seen } = this;
    if (!ctx || document.hidden) return;
    // O iPhone só libera o som num toque de um dedo, de até 0,75 s e quase parado; soltar o direcional não conta.
    // Fora disso um canal novo nasceria bloqueado: fica o que já existe, que pode estar tocando.
    if (navigator.userActivation?.isActive === false) return this.resume();
    const now = performance.now();
    const running = ctx.state === 'running';
    const stuck = running
      ? seen !== null && now - seen.page > 300 && ctx.currentTime === seen.audio
      : this.tried > -Infinity && now - this.tried > 1000;
    if (this.stale || stuck) {
      ctx.onstatechange = null;
      this.open();
      void ctx.close().catch(() => {});
    } else if (running) {
      this.seen = { page: now, audio: ctx.currentTime };
      return;
    }
    // O mesmo toque chega mais de uma vez; a contagem é da primeira.
    if (now - this.tried > 1000) this.tried = now;
    this.resume();
  }

  /** Os sons são decodificados fora do canal que toca, para uma troca dele no meio não perder nenhum. */
  private async load(sampleRate: number) {
    const decoder = new OfflineAudioContext(1, 1, sampleRate);
    await Promise.all(Object.entries(FILES).map(async ([path, url]) => {
      try {
        const buffer = await decoder.decodeAudioData(await (await fetch(url)).arrayBuffer());
        const name = path.replace(/^.*\/|(-\d+)?\.wav$/g, '');
        if (!/-\d+\.wav$/.test(path) || path.endsWith('-1.wav')) this.fixedSample.set(name, buffer);
        const list = this.buffers.get(name);
        if (list) list.push(buffer);
        else this.buffers.set(name, [buffer]);
      } catch {
        // Um som que não carregou só fica mudo.
      }
    }));
  }

  /** O som de fundo do lugar. */
  around(mix: Mix, under: boolean) {
    if (this.ctx?.state === 'running') this.beds?.set(mix, under);
  }

  /** Cala ou devolve tudo. */
  hush(on: boolean) {
    this.hushed = on;
    if (this.ctx) this.master?.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, 0.05);
  }

  /** Toca uma variação e devolve como interrompê-la. */
  play(name: SoundName | (string & {}), { volume = 1, rate = 1, pan = 0, fixed = false }: SoundOptions = {}): () => void {
    const { ctx, out } = this;
    const list = this.buffers.get(name);
    // Com o áudio bloqueado, tocar acumularia sons para sair todos de uma vez.
    if (!ctx || !out || !list || ctx.state !== 'running') return () => {};
    const source = ctx.createBufferSource();
    if (fixed) {
      source.buffer = this.fixedSample.get(name) ?? list[0]!;
      source.playbackRate.value = rate;
    } else {
      let pick = Math.floor(Math.random() * list.length);
      if (pick === this.lastPick.get(name)) pick = (pick + 1) % list.length;
      this.lastPick.set(name, pick);
      source.buffer = list[pick]!;
      source.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * JITTER);
    }
    const gain = ctx.createGain();
    gain.gain.value = volume;
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(gain).connect(panner).connect(out);
    source.start();
    return () => {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
      source.stop(ctx.currentTime + 0.1);
    };
  }
}
