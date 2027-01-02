import { expect, it } from 'vitest';
import { ROCK, WATER } from '../src/terrain';
import { ROOMS } from '../src/world/atlas';
import { build } from '../src/world/build';

/** Segundos de fôlego do pinguim, pixels por segundo nadando, já no andamento do jogo, e quanto resta disso no fim das forças. */
const BREATH = 17, SWIM = 145, WEAK = 0.38;

it('em toda água funda, o fôlego dá para voltar ao ar com folga', () => {
  for (const { id } of ROOMS.filter((r) => r.water !== undefined)) {
    const { land } = build(id);
    const { cols, rows, tiles, flood } = land;
    const wet = (i: number) => flood[i] === WATER && tiles[i] !== ROCK;
    const far = new Map<number, number>();
    let edge: number[] = [];
    for (let i = cols; i < cols * rows; i++) if (wet(i) && !wet(i - cols) && tiles[i - cols] !== ROCK) { far.set(i, 0); edge.push(i); }
    // Só de lado e de pé, sem diagonal: o caminho medido é mais longo que o de verdade.
    for (let d = 1; edge.length; d++) {
      const next: number[] = [];
      for (const i of edge) for (const j of [i - cols, i + cols, ...(i % cols ? [i - 1] : []), ...(i % cols < cols - 1 ? [i + 1] : [])]) if (j >= 0 && j < cols * rows && wet(j) && !far.has(j)) { far.set(j, d); next.push(j); }
      edge = next;
    }
    const swim = (Math.max(0, ...far.values()) * 8) / SWIM;
    expect(swim, id).toBeLessThan(BREATH / 2);
    expect(swim / WEAK, id).toBeLessThan(BREATH);
  }
});
