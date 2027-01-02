import { pack } from './cloud';
import type { World } from './world/ecology';

/** O diário inteiro, com tudo, apertado num texto só para colar numa conversa. */
export const report = (world: World) => pack(JSON.stringify({ seed: world.seed, time: Math.round(world.time), ...world.log.pack() }));

export async function copyReport(world: World) {
  // O iPhone só deixa copiar dentro do toque: o texto vai como promessa.
  const ready = report(world);
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': ready.then((t) => new Blob([t], { type: 'text/plain' })) })]);
  } catch {
    await navigator.clipboard.writeText(await ready);
  }
}
