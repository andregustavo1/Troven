import type { Coat } from './coats';
import type { SerpentShape } from './serpent';

/** Medidas e escamas dos bichos compridos. */
export interface SerpentPlan { shape: SerpentShape; coats: Coat[]; size?: number }

export const SERPENTS = {
  wyrm: {
    shape: { kind: 'wyrm', long: 150, thick: 7.6, wide: 0.3, end: 0.3, skull: [13, 7.4], jaw: 22, rise: 0.36 },
    coats: [
      { colors: '#4a3626 #74563a #a27e54 #d2ae7c', coat: 'stone', horn: '#5a4a38 #8c7656 #c8ae7e #f4e4b8', eye: '#ff8a3a', outline: '#1c120c' },
      { colors: '#1e1418 #3a262a #5c3e3c #865c50', coat: 'stone', mark: 'band', second: '#8a2614 #d04a1c #ff8a30 #ffd05a', horn: '#2a1a1c #54363a #8c5e54 #c88e74', eye: '#ffd84a', outline: '#0a0608' },
    ],
  },
  leviathan: {
    shape: { kind: 'leviathan', long: 230, thick: 10.5, wide: 0.24, end: 0.12, skull: [26, 9.5], jaw: 26, rise: 0.22 },
    coats: [
      { colors: '#5a6c84 #8a9eb4 #bccad6 #e6edf0', coat: 'smooth', mark: 'patch', second: '#2c4260 #46648a #6e8cb0 #a0b8d0', pale: '#a8b8c4 #dce6ea', mane: '#1e4a5c #2e7a8a #56b4b4 #a4e8d8', horn: '#5a6470 #9aa4ae #d4dade #ffffff', eye: '#ff5a4a', outline: '#101a2c' },
    ],
  },
} satisfies Record<string, SerpentPlan>;
export type SerpentKey = keyof typeof SERPENTS;
