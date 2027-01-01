import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { RELEASE } from '../src/version';

it('a versão da pausa é a última da lista, e a do pacote', () => {
  expect(/^- \*\*([\d.]+)\*\*/m.exec(readFileSync('VERSOES.md', 'utf8'))?.[1]).toBe(RELEASE);
  expect(JSON.parse(readFileSync('package.json', 'utf8')).version).toBe(RELEASE.split('.').length < 3 ? `${RELEASE}.0` : RELEASE);
});
