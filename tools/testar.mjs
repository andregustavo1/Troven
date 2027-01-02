/**
 * Roda os testes. `npm test` roda todos; `npm run test:rapido` pula os que já passaram com exatamente este código.
 *
 *   npm test                     todos
 *   npm test -- clash minds      só estes arquivos
 *   npm run test:rapido          só o que a mudança pode ter afetado
 *
 * Antes de rodar, cada teste é empacotado com o pedaço do jogo que usa: o código roda como no aparelho, sem passar
 * pelo intermediário do vitest a cada nome importado, e isso sozinho tira um terço do tempo. O pacote também diz, sem
 * adivinhar, o que cada teste usa: se ele não mudou nem num byte, o resultado é o mesmo, porque todo acaso aqui é semeado.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { version as vitest } from 'vitest/node';
import { rolldown } from 'rolldown';

const args = process.argv.slice(2);
const quick = args.includes('--rapido');
const flags = args.filter((a) => a.startsWith('-') && a !== '--rapido');
const names = args.filter((a) => !a.startsWith('-')).map((a) => a.replace(/^.*\/|\.test\.ts$|\.ts$/g, ''));
const MEMORY = 'node_modules/.testes.json';
const out = resolve(`node_modules/.testes-${process.pid}`);

/** De cada arquivo: a marca do código com que passou pela última vez, e quanto demorou. */
let memory = {};
try { memory = JSON.parse(readFileSync(MEMORY, 'utf8')); } catch { /* A primeira vez. */ }

const all = globSync('tests/*.test.ts').map((f) => f.replace(/^tests[\\/]|\.test\.ts$/g, '')).sort();
const wanted = names.length ? all.filter((t) => names.some((n) => t.includes(n))) : all;
if (!wanted.length) { console.error('Nenhum teste com esse nome.'); process.exit(1); }

process.on('exit', () => rmSync(out, { recursive: true, force: true }));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
mkdirSync(out, { recursive: true });
const pack = await rolldown({ input: Object.fromEntries([...wanted.map((t) => [`${t}.test`, `tests/${t}.test.ts`]), ['setup', 'tests/setup.ts']]), platform: 'node', external: [/^vitest/, /^node:/], logLevel: 'warn' });
const { output } = await pack.write({ dir: out, format: 'esm', entryFileNames: '[name].mjs', chunkFileNames: '[name]-[hash].mjs', sourcemap: true });
await pack.close();

const pieces = new Map(output.filter((o) => o.type === 'chunk').map((c) => [c.fileName, c]));
function mark(test) {
  const seen = new Set();
  const visit = (name) => { const c = pieces.get(name); if (c && !seen.has(name)) { seen.add(name); [...c.imports, ...c.dynamicImports].forEach(visit); } };
  visit(`${test}.test.mjs`);
  visit('setup.mjs');
  const hash = createHash('sha256').update(`${process.version} ${vitest}`);
  for (const n of [...seen].sort()) hash.update(pieces.get(n).code);
  return hash.digest('hex');
}
const marks = Object.fromEntries(wanted.map((t) => [t, mark(t)]));
const todo = quick ? wanted.filter((t) => memory[t]?.mark !== marks[t]) : wanted;
if (todo.length < wanted.length) console.log(`Sem mudança desde que passaram: ${wanted.filter((t) => !todo.includes(t)).join(', ')}.`);
if (!todo.length) process.exit(0);

// Os mais demorados primeiro, para nenhum sobrar sozinho no fim.
todo.sort((a, b) => (memory[b]?.time ?? 1e9) - (memory[a]?.time ?? 1e9));
const report = `${out}/relatorio.json`;
const run = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--config', 'tools/testar.config.mjs', '--reporter=default', '--reporter=json', `--outputFile.json=${report}`, ...flags], { stdio: 'inherit', env: { ...process.env, TESTES: out, ORDEM: todo.join() } });
run.on('close', (code) => {
  // Rodar só um pedaço do arquivo (`-t`) não prova que ele passa inteiro.
  if (!flags.length) try {
    for (const f of JSON.parse(readFileSync(report, 'utf8')).testResults) {
      const t = f.name.replace(/^.*[\\/]|\.test\.mjs$/g, '');
      const fine = f.status === 'passed' && f.assertionResults.every((a) => a.status === 'passed');
      memory[t] = { mark: fine ? marks[t] : '', time: Math.round(f.endTime - f.startTime) };
    }
    writeFileSync(MEMORY, JSON.stringify(memory));
  } catch { /* Sem relatório, nada a lembrar. */ }
  process.exit(code ?? 1);
});
