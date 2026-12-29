import type { Place } from './scenery';

/**
 * Som ambiente: uma gravação em volta sem fim para cada lugar, montada por `tools/sfx.py`.
 * Os arquivos são gravados mais altos do que tocam, para o mp3 não perder o que é baixinho.
 */
const VOLUME = 1 / 8;
/** Segundos da volta e a sobra antes dela, a mesma coisa que o fim: a emenda não se ouve. */
const LOOP = 24;
const MARGIN = 0.5;
/** Segundos para um lugar dar vez ao outro. */
const CROSS = 0.9;
/** Quanto o vento forte do cenário aumenta o som. */
const GUST = 0.6;

interface Bed { source: AudioBufferSourceNode; gain: GainNode }

export class Ambience {
  private place: Place | null = null;
  private bed: Bed | null = null;
  /** A lava, por cima do vulcão, quando ele acorda. */
  private lava: Bed | null = null;

  constructor(private ctx: BaseAudioContext, private into: AudioNode, private find: (name: string) => AudioBuffer | undefined) {}

  /** Chamado a cada quadro; `gust` e `heat` são o vento e a lava do cenário, de 0 a 1. */
  update(place: Place, gust: number, heat: number) {
    const now = this.ctx.currentTime;
    if (place !== this.place) {
      const buffer = this.find(place);
      this.bed = this.end(this.bed, now);
      this.lava = this.end(this.lava, now);
      // Ainda carregando: tenta de novo no próximo quadro.
      this.place = buffer ? place : null;
      if (buffer) this.bed = this.begin(buffer, now);
    }
    const lava = place === 'phoenix' && heat > 0 ? this.find('lava') : undefined;
    if (lava && !this.lava) this.lava = this.begin(lava, now);
    this.bed?.gain.gain.setTargetAtTime(VOLUME * (1 + gust * GUST), now, CROSS / 2);
    this.lava?.gain.gain.setTargetAtTime(VOLUME * heat, now, CROSS / 2);
  }

  private begin(buffer: AudioBuffer, now: number): Bed {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = MARGIN;
    source.loopEnd = MARGIN + LOOP;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain).connect(this.into);
    // De um ponto qualquer, para voltar ao mesmo lugar não soar sempre igual.
    source.start(now, MARGIN + Math.random() * LOOP);
    return { source, gain };
  }

  private end(bed: Bed | null, now: number) {
    bed?.gain.gain.setTargetAtTime(0, now, CROSS / 3);
    bed?.source.stop(now + CROSS * 2);
    return null;
  }
}
