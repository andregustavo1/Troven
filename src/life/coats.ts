import { ramp, type Ramp, type Skin } from './ink';

/** As cores do leviatã e do verme, que são de textura; os outros usam a pele de degradê (`Hide`). */
export interface Coloring {
  skin: Skin;
  pale?: Ramp;
  mane?: Ramp;
  horn?: Ramp;
  eye: string;
  outline?: string;
  sock?: Ramp;
}
export interface Coat {
  colors: string;
  coat: Skin['coat'];
  mark?: Skin['mark'];
  second?: string;
  pale?: string;
  mane?: string;
  horn?: string;
  sock?: string;
  eye: string;
  outline?: string;
}
const HORN = ramp('#5a4a3a #8a765a #c4b08a #efe6d2');

export function coloring(c: Coat, seed: number, mark = c.mark): Coloring {
  const all = (s?: string): Ramp | undefined => (s ? ramp(s) : undefined);
  return { skin: { ramp: ramp(c.colors), coat: c.coat, seed, mark: mark ?? 'none', second: all(c.second) }, pale: all(c.pale), mane: all(c.mane), horn: all(c.horn) ?? HORN, sock: all(c.sock), eye: c.eye, outline: c.outline };
}
