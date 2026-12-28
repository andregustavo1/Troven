/** Efeitos sonoros. Os arquivos em `src/sfx` são montados por `tools/sfx.py`. */

export type SoundName =
  | 'step' | 'turn' | 'jump' | 'dash' | 'duck' | 'flip' | 'land' | 'landHard'
  | 'stab' | 'aim' | 'full' | 'throw' | 'stick' | 'drop' | 'pickup' | 'recall'
  | 'hit' | 'critical' | 'crumble' | 'rebuild'
  | 'guard' | 'block' | 'perfect' | 'toss' | 'splat' | 'hurt' | 'revive';

export interface SoundOptions {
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
  private buffers = new Map<string, AudioBuffer[]>();
  private lastPick = new Map<string, number>();

  constructor() {
    if (typeof AudioContext === 'undefined') return;
    // Respeita a chave de silencioso do iPhone e convive com a música de outro app.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
    const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
    // Segura os picos quando vários sons fortes saem juntos.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    limiter.connect(ctx.destination);
    this.out = limiter;
    void this.load(ctx);

    // O navegador só libera o áudio num toque; no iPhone, uma ligação volta a bloqueá-lo.
    const wake = () => {
      if (ctx.state !== 'running' && !document.hidden) void ctx.resume().catch(() => {});
    };
    for (const type of ['touchend', 'pointerup', 'pointerdown', 'keydown']) addEventListener(type, wake, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void ctx.suspend().catch(() => {});
      else wake();
    });
  }

  private async load(ctx: AudioContext) {
    await Promise.all(Object.entries(FILES).map(async ([path, url]) => {
      try {
        const buffer = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
        const name = path.replace(/^.*\/|-\d+\.wav$/g, '');
        const list = this.buffers.get(name);
        if (list) list.push(buffer);
        else this.buffers.set(name, [buffer]);
      } catch {
        // Um som que não carregou só fica mudo.
      }
    }));
  }

  /** Toca uma variação e devolve como interrompê-la. */
  play(name: SoundName, { volume = 1, rate = 1, pan = 0 }: SoundOptions = {}): () => void {
    const { ctx, out } = this;
    const list = this.buffers.get(name);
    // Com o áudio bloqueado, tocar acumularia sons para sair todos de uma vez.
    if (!ctx || !out || !list || ctx.state !== 'running') return () => {};
    let pick = Math.floor(Math.random() * list.length);
    if (pick === this.lastPick.get(name)) pick = (pick + 1) % list.length;
    this.lastPick.set(name, pick);

    const source = ctx.createBufferSource();
    source.buffer = list[pick]!;
    source.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * JITTER);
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
