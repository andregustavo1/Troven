import type { Blow, Life } from './life';
import type { Stage } from './stage';

/**
 * O que o céu e a terra fazem numa sala de verdade: raios que caem no alto, pedras que se soltam dos tetos quando o chão
 * treme. Tudo avisa antes, no próprio lugar, e vale para qualquer um que esteja embaixo.
 */
const { abs, floor, hypot, max, min, random, PI } = Math;
/** Quanto o ar estala antes de um raio, e quanto a pedra range antes de cair. */
const CRACKLES = 1.15, CREAKS = 0.6;

export interface Bolt { x: number; y: number; age: number; seed: number }

export class Elements {
  readonly bolts: Bolt[] = [];
  /** Clarão que a sala inteira vê. */
  flare = 0;
  private due: { x: number; y: number; at: number } | null = null;
  private next = 0;
  private loose: { x: number; y: number; at: number }[] = [];

  step(stage: Stage, dt: number) {
    const { sky, time } = stage;
    this.flare = max(0, this.flare - dt * 4);
    for (const b of this.bolts) b.age += dt;
    while (this.bolts.length && this.bolts[0]!.age > 0.34) this.bolts.shift();
    if (sky.weather === 'storm' && sky.force > 0.5) this.storm(stage);
    else this.due = null;
    if (sky.tremor > 0.08 && random() < dt * sky.tremor * 9) this.crack(stage);
    if (this.loose.length) {
      for (const r of this.loose) if (random() < dt * 14) stage.dust.spark(r.x, r.y, 1, 26, PI / 2, 0.5);
      for (const r of this.loose.filter((q) => time > q.at)) {
        const size = 1.6 + random() * 2.2;
        stage.shots.add({ kind: 'stone', x: r.x, y: r.y + 2, vx: random() * 20 - 10, vy: 10, r: size, hurt: 1 + size * 0.7, push: 40, from: null });
      }
      this.loose = this.loose.filter((q) => time <= q.at);
    }
  }

  /** Procura o alto e a céu aberto; de vez em quando, quem está lá com uma arma erguida. */
  private storm(stage: Stage) {
    const { time } = stage;
    if (!this.next) this.next = time + 6 + random() * 20;
    if (this.due) {
      const { x, y, at } = this.due;
      if (random() < 0.12) stage.dust.spark(x + random() * 12 - 6, y - 1, 1, 70, -PI / 2, 0.5, random() < 0.5 ? '#ffffff' : '#a8e0ff');
      if (time > at) { this.strike(stage, x, y); this.due = null; }
      return;
    }
    if (time < this.next) return;
    this.next = time + 9 + random() * 26;
    let [best, top] = [null as { x: number; y: number } | null, -Infinity];
    const rate = (x: number, y: number, extra: number) => { const k = (1 - y / stage.land.height) * 1.6 + extra + random() * 1.4; if (k > top) [best, top] = [{ x, y }, k]; };
    for (const h of stage.haunts) if (!h.roofed && !h.to && (h.kind === 'high' || h.kind === 'floor')) rate(h.x + random() * 40 - 20, h.y, 0);
    for (const l of stage.lives) if (!l.dead && (l.weapon === 'aimed' || l.weapon === 'held') && !stage.roofed(l.x, l.y - l.tall / 2)) rate(l.x, l.foot, 0.4);
    if (!best) return;
    const { x, y } = best as { x: number; y: number };
    const low = stage.land.floor(x, 0, y - 20, y + 60);
    if (low !== null) { this.due = { x, y: low, at: time + CRACKLES }; stage.fx.sound('fizz', x, low, 0.5); }
  }
  private strike(stage: Stage, x: number, y: number) {
    this.flare = 1;
    this.bolts.push({ x, y, age: 0, seed: floor(random() * 1e6) });
    stage.fx.sound('thunder', x, y, 1);
    stage.fx.shake(4, x, y);
    stage.dust.star(x, y - 3, 16, '#d8f4ff');
    stage.dust.spark(x, y - 2, 18, 170, -PI / 2, 1.3, '#d8f4ff');
    for (let i = 0; i < 5; i++) stage.dust.smoke(x + random() * 12 - 6, y - 4, '#5a5468');
    // O mato queima onde ele cai.
    for (const h of stage.haunts) if (hypot(h.x - x, h.y - y) < 60) h.lush *= 0.35;
    for (const l of [...stage.lives]) {
      if (abs(l.x - x) < l.half + 15 && l.foot > y - 60 && l.foot < y + 24) l.take(blast(l, x));
      l.mind?.shaken(min(1, 1.2 - hypot(l.x - x, l.y - y) / 500), stage.time);
    }
  }

  /** Uma pedra se solta de um teto qualquer. */
  private crack(stage: Stage) {
    const { land } = stage;
    const x = 12 + random() * (land.width - 24);
    const from = 20 + random() * (land.height - 40);
    if (land.solid(x, from)) return;
    const roof = land.ceiling(x, 0, from, 0);
    if (roof === null || roof < 9 || land.water(x, roof + 4) !== null) return;
    this.loose.push({ x, y: roof + 2, at: stage.time + CREAKS });
  }
}
/** O que um raio faz em quem está embaixo dele. */
const blast = (l: Life, x: number): Blow => ({ from: null, hurt: 5, x: l.x, y: l.y, angle: l.x < x ? PI : 0, push: 170, how: 'burn', part: 'body' });
