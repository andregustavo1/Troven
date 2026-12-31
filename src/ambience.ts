/**
 * O som de fundo do mundo: gravações em volta sem fim, montadas por `tools/sfx.py`, misturadas conforme o lugar,
 * a hora e o tempo que faz. Só é carregado o que está para tocar.
 */
export type Bed = 'mar' | 'vento' | 'mata' | 'brejo' | 'noite' | 'vulcao' | 'gruta' | 'templo' | 'tempestade';
export type Mix = Partial<Record<Bed, number>>;

const FILES = import.meta.glob<string>('./sfx/ambient-*.mp3', { query: '?url', import: 'default', eager: true });
/** Os arquivos são gravados mais altos do que tocam, para o mp3 não perder o que é baixinho. */
const VOLUME = 1 / 8;
/** Segundos da volta e a sobra antes dela, a mesma coisa que o fim: a emenda não se ouve. */
const LOOP = 24;
const MARGIN = 0.5;
/** Segundos para um som dar vez ao outro. */
const CROSS = 1.6;

/** As gravações já prontas; uma troca do canal de áudio não as perde. */
const ready = new Map<Bed, AudioBuffer | null>();

async function fetchBed(name: Bed, rate: number) {
  const url = FILES[`./sfx/ambient-${name}.mp3`];
  if (!url || ready.has(name)) return;
  ready.set(name, null);
  try {
    ready.set(name, await new OfflineAudioContext(1, 1, rate).decodeAudioData(await (await fetch(url)).arrayBuffer()));
  } catch {
    // Sem rede agora: tenta de novo daqui a pouco.
    setTimeout(() => ready.delete(name), 8000);
  }
}

export class Ambience {
  private playing = new Map<Bed, { source: AudioBufferSourceNode; gain: GainNode; quiet: number }>();
  /** Debaixo d'água, tudo fica abafado. */
  private muffle: BiquadFilterNode;

  constructor(private ctx: AudioContext, into: AudioNode) {
    this.muffle = ctx.createBiquadFilter();
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = 18000;
    this.muffle.connect(into);
  }

  /** O que se ouve agora; chamado algumas vezes por segundo. */
  set(mix: Mix, under: boolean) {
    const { ctx, playing } = this;
    const now = ctx.currentTime;
    this.muffle.frequency.setTargetAtTime(under ? 420 : 18000, now, 0.12);
    for (const key in mix) {
      const name = key as Bed;
      const level = mix[name] ?? 0;
      if (level < 0.03 || playing.has(name)) continue;
      const buffer = ready.get(name);
      if (!buffer) { void fetchBed(name, ctx.sampleRate); continue; }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = MARGIN;
      source.loopEnd = MARGIN + LOOP;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(this.muffle);
      // De um ponto qualquer, para voltar ao mesmo lugar não soar sempre igual.
      source.start(now, MARGIN + Math.random() * LOOP);
      playing.set(name, { source, gain, quiet: 0 });
    }
    for (const [name, bed] of playing) {
      const level = mix[name] ?? 0;
      bed.gain.gain.setTargetAtTime(level * VOLUME, now, CROSS / 2);
      if (level >= 0.03) bed.quiet = 0;
      else if (!bed.quiet) bed.quiet = now;
      else if (now - bed.quiet > CROSS * 3) {
        bed.source.stop();
        playing.delete(name);
      }
    }
  }
}
