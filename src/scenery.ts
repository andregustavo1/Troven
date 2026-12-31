import { paintSlowly, type Picture } from './paint/room';
import { build, type Site } from './world/build';

/** Uma sala montada e pintada. */
export interface Scene { site: Site; pic: Picture }

/** Quantas salas prontas ficam guardadas: a atual, as vizinhas e uma ou outra de antes. */
const KEPT = 9;

/**
 * As salas prontas. A de agora precisa estar inteira na hora; as vizinhas vão sendo pintadas aos poucos, nas sobras de
 * cada quadro, para a passagem de uma para outra não ter espera.
 */
export class Scenery {
  private ready = new Map<string, Scene>();
  private line: string[] = [];
  private now: { id: string; site: Site; work: Generator<void, Picture> } | null = null;

  /** A sala inteira, já: se ainda não estiver pronta, termina agora. */
  get(id: string): Scene {
    let scene = this.ready.get(id);
    if (!scene) {
      if (this.now?.id !== id) this.now = this.begin(id);
      const { site, work } = this.now;
      for (;;) { const step = work.next(); if (step.done) { scene = { site, pic: step.value }; break; } }
      this.now = null;
    }
    this.keep(id, scene);
    return scene;
  }
  /** As próximas, na ordem em que podem ser precisas. */
  ahead(ids: readonly string[]) {
    this.line = ids.filter((id) => !this.ready.has(id));
    for (const id of ids) { const scene = this.ready.get(id); if (scene) this.keep(id, scene); }
  }
  /** Adianta a pintura por até tantos milésimos; falso quando não há o que fazer. */
  work(ms: number): boolean {
    if (!this.now) {
      const id = this.line.shift();
      if (!id) return false;
      this.now = this.begin(id);
      return true;
    }
    const end = performance.now() + ms;
    const { id, site, work } = this.now;
    do {
      const step = work.next();
      if (step.done) { this.now = null; this.keep(id, { site, pic: step.value }); return true; }
    } while (performance.now() < end);
    return true;
  }

  private begin(id: string) {
    const site = build(id);
    return { id, site, work: paintSlowly(site) };
  }
  /** Guarda como a mais recente e larga a mais antiga. */
  private keep(id: string, scene: Scene) {
    this.ready.delete(id);
    this.ready.set(id, scene);
    for (const old of this.ready.keys()) { if (this.ready.size <= KEPT) break; if (old !== id) this.ready.delete(old); }
  }
}
