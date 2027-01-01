import { beforeEach } from 'vitest';
import { dice } from '../src/world/random';

/** O que é só jeito do corpo usa o acaso do aparelho; aqui ele é sempre o mesmo, para nenhum teste passar ou falhar por sorte. */
const settle = () => { Math.random = dice(9); };
settle();
beforeEach(settle);
