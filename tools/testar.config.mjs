/** Usado só por `tools/testar.mjs`, sobre os testes já empacotados. */
import { basename } from 'node:path';
import { BaseSequencer } from 'vitest/node';

const order = process.env.ORDEM.split(',');
const place = (spec) => order.indexOf(basename(spec.moduleId).replace('.test.mjs', ''));
class Longest extends BaseSequencer {
  async sort(files) { return [...files].sort((a, b) => place(a) - place(b)); }
}
export default {
  root: process.env.TESTES,
  test: {
    include: order.map((t) => `${t}.test.mjs`), exclude: [], setupFiles: ['setup.mjs'], pool: 'threads', maxWorkers: '100%',
    sequence: { sequencer: Longest },
    // Só o arquivo do teste passa pelo vitest; o jogo inteiro é carregado direto.
    server: { deps: { inline: [/\.test\.mjs$/, /setup\.mjs$/], external: [/\.testes-\d+[\\/](?!.*\.test\.mjs|setup\.mjs)/] } },
  },
};
