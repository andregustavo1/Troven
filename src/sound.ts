import { Ambience } from './ambience';
import type { Place } from './scenery';

/** Efeitos sonoros. Os arquivos em `src/sfx` são montados por `tools/sfx.py`. */

export type SoundName =
  | 'step' | 'turn' | 'jump' | 'dash' | 'duck' | 'flip' | 'land' | 'landHard'
  | 'stab' | 'aim' | 'full' | 'throw' | 'stick' | 'drop' | 'pickup' | 'recall'
  | 'hit' | 'critical' | 'crumble' | 'rebuild'
  | 'guard' | 'whirl' | 'block' | 'perfect' | 'toss' | 'splat' | 'hurt' | 'revive' | 'crack' | 'shatter'
  | 'slowmo'
  | `${Beast}-${BeastSound}` | `${Prize}-prize`;

/** Quem tem voz própria: `cry` ao entrar e na fúria, `strike` ao armar um ataque, `wound` ao ser ferido e `fall` ao cair. */
export type Beast = 'snowman' | 'bear' | 'mammoth' | 'wolf' | 'hunter' | 'spirit' | 'phoenix' | 'skraev';
export type BeastSound = 'cry' | 'strike' | 'wound' | 'fall';
/** Os cajados ganhos dos chefes: cada um soa do seu jeito ao ser pego. */
export type Prize = 'snow' | 'rose' | 'mammoth' | 'common' | 'jaw' | 'moon' | 'plume' | 'horn';

export interface SoundOptions {
  volume?: number;
  /** Velocidade e tom: 1 é o original. */
  rate?: number;
  /** De -1 (esquerda) a 1 (direita). */
  pan?: number;
  /** Segundos do som a pular no começo. */
  from?: number;
  /** Não é afetado pela câmera lenta. */
  raw?: boolean;
  /** De trás para a frente. */
  reverse?: boolean;
}

const FILES = import.meta.glob<string>('./sfx/*.{wav,mp3}', { query: '?url', import: 'default', eager: true });

/** Variação leve de tom, para sons repetidos não parecerem uma máquina. */
const JITTER = 0.05;
/** Câmera lenta: os sons ficam mais lentos e graves, e abafados acima desta frequência. */
const SLOW_RATE = 0.6;
const SLOW_CUT = 1300;
const OPEN_CUT = 20000;

export class Sound {
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private master: GainNode | null = null;
  private muffle: BiquadFilterNode | null = null;
  private slowed = false;
  private ambience: Ambience | null = null;
  /** Sons tocando agora, com a velocidade normal de cada um. */
  private playing = new Map<AudioBufferSourceNode, number>();
  private buffers = new Map<string, AudioBuffer[]>();
  private lastPick = new Map<string, number>();
  private backwards = new Map<AudioBuffer, AudioBuffer>();

  constructor(private muted = false) {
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
    const master = (this.master = ctx.createGain());
    master.gain.value = this.muted ? 0 : 1;
    limiter.connect(master).connect(ctx.destination);
    this.out = limiter;
    const muffle = (this.muffle = ctx.createBiquadFilter());
    muffle.type = 'lowpass';
    muffle.frequency.value = OPEN_CUT;
    muffle.connect(limiter);
    this.ambience = new Ambience(ctx, muffle, (name) => this.buffers.get(`ambient-${name}`)?.[0]);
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
        const name = path.replace(/^.*\/|(-\d+)?\.(wav|mp3)$/g, '');
        const list = this.buffers.get(name);
        if (list) list.push(buffer);
        else this.buffers.set(name, [buffer]);
      } catch {
        // Um som que não carregou só fica mudo.
      }
    }));
  }

  /** Cala ou devolve tudo, sem mexer na escolha de som ligado ou não. */
  hush(on: boolean) {
    if (this.ctx) this.master?.gain.setTargetAtTime(on || this.muted ? 0 : 1, this.ctx.currentTime, 0.05);
  }

  /** O fundo sonoro do lugar; `gust` e `heat` são o vento e a lava do cenário. */
  surround(place: Place, gust: number, heat: number) {
    // Bloqueado ou sem som, nem monta.
    if (this.ctx?.state === 'running' && !this.muted) this.ambience?.update(place, gust, heat);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx) this.master?.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.01);
  }

  /** Entra ou sai da câmera lenta; o que já está tocando desacelera ou acelera junto. */
  setSlow(slowed: boolean) {
    const { ctx, muffle } = this;
    if (slowed === this.slowed) return;
    this.slowed = slowed;
    if (!ctx || !muffle) return;
    muffle.frequency.setTargetAtTime(slowed ? SLOW_CUT : OPEN_CUT, ctx.currentTime, 0.09);
    for (const [source, rate] of this.playing) source.playbackRate.setTargetAtTime(slowed ? rate * SLOW_RATE : rate, ctx.currentTime, 0.12);
  }

  /** O mesmo som tocado de trás para a frente, montado na primeira vez. */
  private reversed(ctx: AudioContext, buffer: AudioBuffer): AudioBuffer {
    let turned = this.backwards.get(buffer);
    if (!turned) {
      turned = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
      for (let c = 0; c < buffer.numberOfChannels; c++) turned.getChannelData(c).set(buffer.getChannelData(c).slice().reverse());
      this.backwards.set(buffer, turned);
    }
    return turned;
  }

  /** Toca uma variação e devolve como interrompê-la. */
  play(name: SoundName, { volume = 1, rate = 1, pan = 0, from = 0, raw = false, reverse = false }: SoundOptions = {}): () => void {
    const { ctx, out, muffle } = this;
    const list = this.buffers.get(name);
    // Com o áudio bloqueado, tocar acumularia sons para sair todos de uma vez.
    if (!ctx || !out || !muffle || !list || ctx.state !== 'running') return () => {};
    let pick = Math.floor(Math.random() * list.length);
    if (pick === this.lastPick.get(name)) pick = (pick + 1) % list.length;
    this.lastPick.set(name, pick);

    const source = ctx.createBufferSource();
    source.buffer = reverse ? this.reversed(ctx, list[pick]!) : list[pick]!;
    const natural = raw ? rate : rate * (1 + (Math.random() * 2 - 1) * JITTER);
    source.playbackRate.value = this.slowed && !raw ? natural * SLOW_RATE : natural;
    if (!raw) {
      this.playing.set(source, natural);
      source.onended = () => this.playing.delete(source);
    }
    const gain = ctx.createGain();
    gain.gain.value = volume;
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(gain).connect(panner).connect(raw ? out : muffle);
    source.start(0, from);
    return () => {
      gain.gain.setTargetAtTime(0, ctx.currentTime, raw ? 0.08 : 0.015);
      source.stop(ctx.currentTime + (raw ? 0.5 : 0.1));
    };
  }
}
