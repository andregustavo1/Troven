/** Um erro é contado uma vez no registro, e o jogo segue: nenhum bicho com defeito derruba o mundo inteiro. */
const seen = new Set<string>();

export function mishap(error: unknown) {
  const text = String(error instanceof Error ? error.stack : error);
  if (seen.has(text) || seen.size > 40) return;
  seen.add(text);
  console.error(error);
}
