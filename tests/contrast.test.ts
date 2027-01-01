import { expect, it } from 'vitest';
import { Contrast } from '../src/contrast';

it('no claro, o ícone escurece; no escuro, volta ao claro; e no meio-termo não pisca', () => {
  let back = 0.1;
  const c = new Contrast(() => back);
  const look = (times: number) => { let on = false; for (let i = 0; i < times; i++) on = c.dark('a', 50, 50, 10); return on; };
  expect(look(1)).toBe(false);
  back = 0.9;
  expect(look(1), 'não troca num quadro só').toBe(false);
  expect(look(40)).toBe(true);
  back = 0.5;
  expect(look(200), 'nem claro nem escuro: fica como estava').toBe(true);
  back = 0.1;
  expect(look(60)).toBe(false);
  back = 0.5;
  expect(look(200)).toBe(false);
});
