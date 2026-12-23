import { expect, it } from 'vitest';
import { batteryBars } from '../src/ui/battery';

it('divide a carga em quatro barras', () => {
  expect([0, 0.25, 0.26, 0.5, 0.51, 0.75, 0.76, 1].map(batteryBars)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
});
