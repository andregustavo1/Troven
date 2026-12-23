/** Efeitos sonoros. O iOS só libera o áudio depois de um toque. */
export class Sound {
  muted = false;
  private context?: AudioContext;
  private readonly buffers = new Map<string, AudioBuffer>();

  constructor(private readonly urls: string[]) {
    window.addEventListener('pointerup', this.unlock);
    window.addEventListener('keydown', this.unlock);
  }

  play(url: string, volume = 1) {
    const buffer = this.buffers.get(url);
    if (this.muted || !buffer || this.context?.state !== 'running') return;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    // Uma leve variação evita o efeito de metralhadora.
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(this.context.destination);
    source.start();
  }

  private unlock = () => {
    if (!this.context) {
      this.context = new AudioContext();
      for (const url of this.urls) void this.load(this.context, url);
    }
    // Também volta a tocar depois de uma ligação ou de trocar de app.
    if (this.context.state !== 'running') void this.context.resume().catch(() => {});
  };

  private async load(context: AudioContext, url: string) {
    try {
      const data = await (await fetch(url)).arrayBuffer();
      this.buffers.set(url, await context.decodeAudioData(data));
    } catch (error) {
      console.warn('Som não carregado', error);
    }
  }
}
