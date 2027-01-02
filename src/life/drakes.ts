import type { DrakeShape } from './drake';
import type { Pattern } from './ink';

/** As raças de dragão: corpo e cores. O que cada uma sabe fazer está em `species.ts`. */
export interface DrakeCoat {
  dark: string;
  tip: string;
  pattern?: Pattern;
  mark?: string;
  lit?: boolean;
  eye: string;
  horn?: readonly [string, string];
  gore?: readonly [string, string];
  /** Cor da luz na pele; sem ela, a de sempre, morna. */
  sheen?: string;
}
export interface DrakePlan { shape: DrakeShape; coats: readonly DrakeCoat[]; size?: number }

export const DRAKES = {
  // ------------------------------------------------------------------ terra
  alfa: {
    shape: { long: 40, body: [11, 8, 8.6], neck: [46, 1.06, 9.6, 5.2], swan: true, tail: [100, 7.6, 1.3], legs: 20, pairs: 2, limb: [5.2, 2.6, 6.4], head: 'wedge', skull: [18, 6.4], horns: 'swept', horn: 17, back: 'blades', ridge: 11, tip: 'leaf', flag: 17, wings: 'torn', span: 112, perch: 0.8, eye: 'slit' },
    coats: [
      { dark: '#14101a', tip: '#322e44', pattern: 'scales', eye: '#ff2a1e', horn: ['#8c8ca0', '#f6f6fc'], gore: ['#22080f', '#e41a30'], sheen: '#9aa2e0' },
    ],
  },
  magma: {
    shape: { long: 27, body: [7, 7.4, 6.4], neck: [10, 0.35, 5.6, 4.2], tail: [34, 5, 1.4], legs: 9, pairs: 2, limb: [3.4, 1.9, 3.6], head: 'wedge', skull: [12, 4.8], horns: 'up', horn: 4.5, back: 'vents', ridge: 9, tip: 'flame', flag: 8, eye: 'slit' },
    coats: [
      { dark: '#1c1016', tip: '#ff6a1e', pattern: 'net', mark: '#ff9a3a', lit: true, eye: '#ffe06a' },
      { dark: '#24121c', tip: '#ff3a4a', pattern: 'net', mark: '#ff6a5a', lit: true, eye: '#ffd0a0' },
      { dark: '#16141c', tip: '#ffb020', pattern: 'net', mark: '#ffd860', lit: true, eye: '#ffffff' },
    ],
  },
  raio: {
    shape: { long: 19, body: [4.2, 3.4, 3.8], neck: [9, 0.6, 3.2, 2.4], tail: [36, 2.8, 0.6], legs: 13, pairs: 2, limb: [2.2, 1.1, 3.4], head: 'needle', skull: [11, 3.3], horns: 'fork', horn: 8, back: 'blades', ridge: 5, tip: 'fork', flag: 7, eye: 'slit' },
    coats: [
      { dark: '#141424', tip: '#d8f02a', pattern: 'lines', mark: '#5af0ff', lit: true, eye: '#5af0ff' },
      { dark: '#1a1030', tip: '#6ad8ff', pattern: 'lines', mark: '#fff26a', lit: true, eye: '#fff26a' },
    ],
  },
  geodo: {
    shape: { long: 22, body: [8, 8.4, 7], neck: [8, 0.1, 6.4, 5.4], tail: [18, 5.4, 2.4], legs: 8.5, pairs: 2, limb: [3.8, 2.4, 3.2], head: 'mask', skull: [10, 5.8], horns: 'crown', horn: 7, back: 'crystals', ridge: 11, tip: 'club', flag: 8, eye: 'hollow' },
    coats: [
      { dark: '#1a1226', tip: '#d050ff', eye: '#ffb0ff', horn: ['#6a1ea0', '#ffa0ff'] },
      { dark: '#0f1c2a', tip: '#3adcff', eye: '#d0ffff', horn: ['#145a8a', '#b0fff8'] },
      { dark: '#20141c', tip: '#ff5a8a', eye: '#ffe0ea', horn: ['#8a1e4a', '#ffc0d4'] },
    ],
  },
  folha: {
    shape: { long: 20, body: [4.6, 4.4, 4.2], neck: [8, 0.3, 3.8, 3], tail: [30, 3.4, 0.8], legs: 6.5, pairs: 2, limb: [2.4, 1.3, 4], head: 'wedge', skull: [9.5, 3.8], frill: 'leaf', ruff: 7, back: 'leaves', ridge: 8, tip: 'leaf', flag: 11, eye: 'slit' },
    coats: [
      { dark: '#14201a', tip: '#7ae03a', eye: '#fff26a' },
      { dark: '#221a10', tip: '#e8a02a', eye: '#ffffff' },
      { dark: '#101e22', tip: '#2ad8a0', eye: '#ffb0d8' },
      { dark: '#241018', tip: '#f0506a', eye: '#ffe08a' },
    ],
  },
  brejo: {
    shape: { long: 31, body: [6.6, 7, 6], neck: [8, 0.02, 5.6, 4.8], tail: [30, 4.8, 1.6], legs: 5.4, pairs: 2, limb: [3, 1.8, 4.2], head: 'gator', skull: [17, 4.2], back: 'reeds', ridge: 15, tip: 'branch', flag: 22, eye: 'big' },
    coats: [
      { dark: '#1c2214', tip: '#c8e85a', pattern: 'patches', mark: '#2e3a1c', eye: '#ffffff', horn: ['#3a2a1c', '#a05a3a'] },
      { dark: '#241c14', tip: '#e8c05a', pattern: 'patches', mark: '#3c2e1e', eye: '#d0ff6a', horn: ['#2e2018', '#8a6a3a'] },
    ],
  },
  cego: {
    shape: { long: 24, body: [5.4, 4.6, 4.8], neck: [9, 0.2, 4.4, 3.6], tail: [30, 4, 0.8], legs: 8, pairs: 2, limb: [2.6, 1.4, 4.6], head: 'mask', skull: [11, 4.4], frill: 'whiskers', ruff: 16, back: 'quills', ridge: 8, eye: 'none' },
    coats: [
      { dark: '#0e0e14', tip: '#e8ecf4', eye: '#ffffff' },
      { dark: '#16100e', tip: '#e0c8a0', eye: '#ffffff' },
    ],
  },
  radio: {
    shape: { long: 21, body: [4.8, 4.2, 4.4], neck: [8, 0.4, 3.8, 3], tail: [26, 3.4, 0.8], legs: 9, pairs: 2, limb: [2.4, 1.3, 3.6], head: 'wedge', skull: [10, 3.8], frill: 'antenna', ruff: 26, back: 'lumps', ridge: 6, eye: 'slit' },
    coats: [
      { dark: '#1c1418', tip: '#ff9a20', eye: '#fff0a0' },
      { dark: '#141a20', tip: '#ffd23a', eye: '#a0ffe8' },
      { dark: '#201018', tip: '#ff7048', eye: '#fff0a0' },
    ],
  },
  furia: {
    shape: { long: 33, body: [7.4, 6, 6.2], neck: [14, 0.55, 5.6, 4.4], tail: [62, 5, 1], legs: 14, pairs: 2, limb: [3.6, 1.9, 5], head: 'wedge', skull: [15, 5.4], horns: 'fork', horn: 13, frill: 'mane', ruff: 11, back: 'blades', ridge: 14, tip: 'quills', flag: 13, eye: 'slit' },
    coats: [{ dark: '#170a10', tip: '#ff1e2a', pattern: 'lines', mark: '#ff4a3a', lit: true, eye: '#ffe0a0', horn: ['#5a0c18', '#ff4a48'] }],
  },
  pulso: {
    shape: { long: 21, body: [5, 4, 4.6], neck: [9, 0.45, 4, 3.2], tail: [38, 3.8, 1.8], legs: 12, pairs: 2, limb: [2.8, 1.4, 4], head: 'wedge', skull: [11, 4], horns: 'back', horn: 9, back: 'blades', ridge: 9, tip: 'paddle', flag: 5, eye: 'hollow' },
    coats: [
      { dark: '#0e161c', tip: '#1ed8e8', pattern: 'rings', mark: '#5afff0', lit: true, eye: '#8afff4', horn: ['#0e161c', '#2a5a6a'] },
      { dark: '#160e20', tip: '#a050ff', pattern: 'rings', mark: '#d0a0ff', lit: true, eye: '#e8d0ff', horn: ['#160e20', '#4a2a7a'] },
    ],
  },
  camaleao: {
    shape: { long: 20, body: [5.4, 5.6, 4.8], neck: [7, 0.3, 4.4, 3.8], tail: [30, 3.6, 0.8], legs: 7.5, pairs: 2, limb: [2.4, 1.4, 3.8], head: 'mask', skull: [10, 4.6], horns: 'curl', horn: 6.5, frill: 'collar', ruff: 12, eye: 'big' },
    coats: [
      { dark: '#d8dce8', tip: '#ffb0d0', pattern: 'dots', mark: '#a8b0d0', eye: '#6a40ff', horn: ['#9aa0c0', '#ffffff'] },
      { dark: '#c8e4e8', tip: '#a0a0ff', pattern: 'dots', mark: '#90b8d0', eye: '#ff4090', horn: ['#80a0b8', '#ffffff'] },
    ],
  },
  sombra: {
    shape: { long: 17, body: [4.4, 3.6, 4], neck: [7, 0.75, 3.4, 2.6], tail: [30, 2.8, 0.7], legs: 12.5, pairs: 2, limb: [2.6, 1.5, 3], head: 'mask', skull: [8, 4.6], horns: 'ears', horn: 9, tip: 'lamp', flag: 5, eye: 'big' },
    coats: [
      { dark: '#120e24', tip: '#5a48e0', pattern: 'dots', mark: '#c8c0ff', lit: true, eye: '#f0f0ff', horn: ['#1c1638', '#6a5af0'] },
      { dark: '#0e1624', tip: '#2a8ad0', pattern: 'dots', mark: '#b0f0ff', lit: true, eye: '#f0ffff', horn: ['#142238', '#3aa0e8'] },
    ],
  },
  areia: {
    shape: { long: 25, body: [6.4, 7, 6], neck: [6, 0, 5.4, 4.8], tail: [22, 4.8, 1.4], legs: 5.2, pairs: 2, limb: [3, 2, 3.8], head: 'shovel', skull: [12, 4.4], back: 'lumps', ridge: 9, tip: 'club', flag: 7, eye: 'slit' },
    coats: [
      { dark: '#4a3420', tip: '#f0c878', pattern: 'bands', mark: '#6e5030', eye: '#ff6a3a', horn: ['#7a5a38', '#fff0c8'] },
      { dark: '#3a2030', tip: '#f09a80', pattern: 'bands', mark: '#5c3444', eye: '#ffe06a', horn: ['#6a3a48', '#ffd8c8'] },
    ],
  },
  mandibula: {
    shape: { long: 26, body: [8.6, 7.6, 6.2], neck: [7, 0.05, 6.8, 5.4], tail: [22, 4.6, 1.4], legs: 11, pairs: 2, limb: [3.8, 2.1, 4.6], head: 'gator', skull: [23, 5.6], back: 'feathers', ridge: 9, tip: 'fan', flag: 17, eye: 'slit' },
    coats: [
      { dark: '#0e1a34', tip: '#5ac8f0', pattern: 'dots', mark: '#8ad8f8', eye: '#e0ffff' },
      { dark: '#1c1430', tip: '#f0a0e0', pattern: 'dots', mark: '#e8b8f0', eye: '#fff0ff' },
    ],
  },
  costela: {
    shape: { long: 21, body: [4.4, 3, 3.6], neck: [16, 0.95, 3.4, 2.4], tail: [28, 2.4, 0.6], legs: 21, pairs: 2, limb: [2.8, 1.3, 0], head: 'beak', skull: [10, 4], horns: 'back', horn: 9, frill: 'mane', ruff: 6, back: 'ribs', ridge: 7, spear: true, eye: 'slit' },
    coats: [
      { dark: '#1e1a14', tip: '#a8d02a', eye: '#d8ff5a', horn: ['#4a4030', '#d8d0a0'] },
      { dark: '#1a1420', tip: '#d8a0ff', eye: '#fff0ff', horn: ['#4a3a50', '#e8d8f0'] },
    ],
  },
  chifre: {
    shape: { long: 29, body: [7.6, 5.4, 6.8], neck: [15, 0.9, 5.6, 4.2], tail: [52, 5, 1], legs: 18, pairs: 2, limb: [4, 2.2, 4.6], head: 'wedge', skull: [14, 5], horns: 'fork', horn: 15, back: 'quills', ridge: 7, tip: 'quills', flag: 15, eye: 'slit' },
    coats: [
      { dark: '#1a1a22', tip: '#4a4656', pattern: 'dots', mark: '#f0d85a', eye: '#ffe06a', horn: ['#b08a20', '#ffee8a'] },
      { dark: '#221a16', tip: '#6a4a3a', pattern: 'dots', mark: '#ff9a5a', eye: '#ffb06a', horn: ['#a0402a', '#ffb08a'] },
    ],
  },
  ovo: {
    shape: { long: 12, body: [3.8, 3.2, 3.6], neck: [6, 1.05, 3, 2.6], tail: [6, 1.8, 0.8], legs: 9.5, pairs: 2, limb: [2.4, 1.5, 2], head: 'mask', skull: [7.6, 4.8], horns: 'ears', horn: 8, eye: 'big' },
    coats: [
      { dark: '#1c1024', tip: '#e02a2a', pattern: 'dots', mark: '#6a3a8a', eye: '#ffd0a8', horn: ['#8a1a20', '#ff8a7a'] },
      { dark: '#10201e', tip: '#f0b02a', pattern: 'dots', mark: '#3a8a7a', eye: '#fff0c8', horn: ['#8a5a14', '#ffd87a'] },
      { dark: '#101a2c', tip: '#ff6ab0', pattern: 'dots', mark: '#4a6ab0', eye: '#ffe8f4', horn: ['#8a2a60', '#ffb8dc'] },
      { dark: '#1c1c1c', tip: '#4ae0c0', pattern: 'dots', mark: '#8a8a8a', eye: '#f0fff8', horn: ['#1a7a68', '#a8ffe8'] },
    ],
  },
  jardim: {
    shape: { long: 40, body: [10, 11.4, 9.6], neck: [13, 0.25, 7, 5.2], tail: [26, 6.4, 2], legs: 15, pairs: 3, limb: [4.6, 3, 3.6], head: 'mask', skull: [12, 6.4], horns: 'curl', horn: 8, frill: 'whiskers', ruff: 15, back: 'leaves', ridge: 13, tip: 'leaf', flag: 11, eye: 'hollow' },
    coats: [
      { dark: '#2a3a34', tip: '#c8a86a', pattern: 'patches', mark: '#4a7a4a', eye: '#d8ffe0', horn: ['#5a4a38', '#e8d8b0'] },
      { dark: '#3a2a3a', tip: '#e0a0a0', pattern: 'patches', mark: '#8a4a7a', eye: '#fff0ff', horn: ['#5a4048', '#f0d8d8'] },
    ],
  },
  // -------------------------------------------------------------------- ar
  gelo: {
    shape: { long: 21, body: [5, 4.2, 4.4], neck: [12, 0.7, 4, 2.8], tail: [34, 3.6, 0.8], legs: 9, pairs: 2, limb: [2.6, 1.3, 3.8], head: 'wedge', skull: [11, 4], horns: 'back', horn: 8, back: 'blades', ridge: 5, tip: 'fork', flag: 9, wings: 'skin', span: 44, eye: 'hollow' },
    coats: [
      { dark: '#e4f0f8', tip: '#3ad8e8', eye: '#a0ffff', horn: ['#a8c0d8', '#ffffff'] },
      { dark: '#cfd8ec', tip: '#6a8af0', eye: '#ffffff', horn: ['#8a98c8', '#ffffff'] },
    ],
  },
  varal: {
    shape: { long: 14, body: [6, 5.4, 4.2], neck: [9, 0.1, 4.6, 3.8], tail: [12, 3, 0.8], legs: 7, pairs: 1, limb: [2.4, 1.3, 3.6], head: 'needle', skull: [16, 4.2], frill: 'whiskers', ruff: 12, wings: 'lobes', span: 62, eye: 'big' },
    coats: [
      { dark: '#c8d8c0', tip: '#1e7a6a', eye: '#ff8a1e', horn: ['#e8f0d8', '#ff8a1e'] },
      { dark: '#e8d8c0', tip: '#c83a5a', eye: '#2ad0c0', horn: ['#f0e8d8', '#5a2a8a'] },
      { dark: '#b8b0d0', tip: '#5a3ac8', eye: '#ffe03a', horn: ['#e0d8f0', '#ff5aa0'] },
    ],
  },
  libelula: {
    shape: { long: 9, body: [3.1, 2.3, 2], neck: [3.6, 0.3, 2.2, 1.9], tail: [24, 1.7, 0.8], legs: 4, pairs: 1, limb: [1.2, 0.8, 1.6], head: 'bulb', skull: [6, 3.3], frill: 'antenna', ruff: 8, tip: 'fork', flag: 5, wings: 'gossamer', span: 20, eye: 'big' },
    coats: [
      { dark: '#1c1030', tip: '#ff3ac0', eye: '#fff06a' },
      { dark: '#0e1c28', tip: '#3affb0', eye: '#ff6a8a' },
      { dark: '#241410', tip: '#ffb03a', eye: '#6af0ff' },
      { dark: '#101430', tip: '#5a9aff', eye: '#ffc06a' },
    ],
  },
  navalha: {
    shape: { long: 17, body: [5, 4, 3.8], neck: [9, 0.75, 3.8, 2.8], tail: [22, 3, 0.8], legs: 9, pairs: 1, limb: [3, 1.6, 4.6], head: 'beak', skull: [10, 4], horns: 'back', horn: 7, back: 'feathers', ridge: 5, tip: 'fan', flag: 14, wings: 'blades', span: 46, eye: 'slit' },
    coats: [
      { dark: '#1a1016', tip: '#f0483a', eye: '#ffe06a' },
      { dark: '#0f1824', tip: '#e8d04a', eye: '#ff6a4a' },
      { dark: '#141420', tip: '#8af05a', eye: '#ffffff' },
    ],
  },
  pipa: {
    shape: { long: 15, body: [3.4, 3, 2.6], neck: [6, 0.5, 2.8, 2.4], tail: [58, 1.8, 0.6], legs: 5, pairs: 1, limb: [1.8, 1, 2.8], head: 'ribbon', skull: [8, 3.2], horns: 'crown', horn: 5, tip: 'hook', flag: 8, wings: 'sails', span: 36, eye: 'big' },
    coats: [
      { dark: '#142a6a', tip: '#ffd02a', eye: '#ffffff', horn: ['#c03a2a', '#ff8a5a'] },
      { dark: '#6a1440', tip: '#2ad8c8', eye: '#ffffff', horn: ['#c8a02a', '#fff08a'] },
      { dark: '#123a2a', tip: '#ff6a3a', eye: '#ffffff', horn: ['#2a6ac0', '#8ad0ff'] },
    ],
  },
  tempestade: {
    shape: { long: 27, body: [7, 5.8, 5.6], neck: [15, 0.6, 5.2, 3.8], tail: [48, 4.6, 1], legs: 12, pairs: 2, limb: [3.4, 1.8, 4.6], head: 'wedge', skull: [14, 4.8], horns: 'antler', horn: 13, frill: 'whiskers', ruff: 18, back: 'sail', ridge: 10, tip: 'quills', flag: 10, wings: 'skin', span: 66, eye: 'hollow' },
    coats: [{ dark: '#141a30', tip: '#4a6ac8', pattern: 'lines', mark: '#fff06a', lit: true, eye: '#fff6a0', horn: ['#8a7a3a', '#fff8b0'] }],
  },
  mariposa: {
    shape: { long: 13, body: [5, 5, 3.8], neck: [5, 0.6, 4, 3.2], tail: [12, 3.2, 1.4], legs: 7, pairs: 2, limb: [1.9, 1, 2.4], head: 'mask', skull: [7.4, 4.2], frill: 'antenna', ruff: 13, wings: 'petals', span: 27, eye: 'big' },
    coats: [
      { dark: '#e0d4ec', tip: '#a86ae0', eye: '#2a1a4a', pattern: 'dots', mark: '#fff0c0' },
      { dark: '#ecdcc8', tip: '#e08a4a', eye: '#3a1a1a', pattern: 'dots', mark: '#ffffff' },
      { dark: '#c8e0d8', tip: '#3a9a90', eye: '#0e2a2a', pattern: 'dots', mark: '#f0ffe0' },
    ],
  },
  // ------------------------------------------------------------------ água
  salamandra: {
    shape: { long: 17, body: [4.4, 4.2, 3.8], neck: [6, 0.3, 3.6, 3.2], tail: [26, 3.4, 0.8], legs: 5.6, pairs: 2, limb: [1.9, 1.1, 3.2], head: 'mask', skull: [8.4, 4.4], frill: 'gills', ruff: 8, tip: 'paddle', flag: 8, eye: 'big' },
    coats: [
      { dark: '#f0dce4', tip: '#ff5a9a', eye: '#2a1020' },
      { dark: '#20303c', tip: '#5af0c0', eye: '#ffffff' },
      { dark: '#e8e4c8', tip: '#f0a02a', eye: '#2a1c10' },
    ],
  },
  fita: {
    shape: { long: 92, body: [4.2, 4.4, 3], neck: [6, 0.2, 3.8, 3], tail: [40, 2.8, 0.6], legs: 0, pairs: 0, limb: [0, 0, 0], head: 'ribbon', skull: [11, 4], horns: 'fork', horn: 12, frill: 'whiskers', ruff: 20, back: 'sail', ridge: 7, tip: 'fork', flag: 16, wings: 'fins', span: 13, eye: 'big' },
    coats: [
      { dark: '#1a3a5a', tip: '#ff6a5a', pattern: 'bands', mark: '#4ac0c8', eye: '#ffffff', horn: ['#c84a5a', '#ffd0a0'] },
      { dark: '#3a1a5a', tip: '#5affd8', pattern: 'bands', mark: '#8a5ae0', eye: '#fff06a', horn: ['#2a8a90', '#c8fff0'] },
    ],
  },
  abissal: {
    shape: { long: 26, body: [8, 6, 4], neck: [4, 0, 7.4, 6.6], tail: [30, 3.4, 0.8], legs: 0, pairs: 0, limb: [0, 0, 0], head: 'bulb', skull: [15, 7], horns: 'lure', horn: 11, back: 'quills', ridge: 7, tip: 'lamp', flag: 6, wings: 'fins', span: 13, eye: 'hollow' },
    coats: [
      { dark: '#0c0c1a', tip: '#3a2a6a', pattern: 'dots', mark: '#4af0ff', lit: true, eye: '#c8ffff', horn: ['#1a1a30', '#6a5ab0'] },
      { dark: '#160a10', tip: '#6a1e3a', pattern: 'dots', mark: '#ff9a3a', lit: true, eye: '#ffe0a0', horn: ['#2a141c', '#b04a5a'] },
    ],
  },
  coralino: {
    shape: { long: 24, body: [5.4, 5.8, 4.6], neck: [10, 0.6, 4.6, 3.4], tail: [30, 4, 1], legs: 5, pairs: 2, limb: [2.2, 1.5, 3.4], head: 'needle', skull: [12, 3.8], horns: 'antler', horn: 15, frill: 'leaf', ruff: 8, back: 'leaves', ridge: 9, tip: 'leaf', flag: 11, wings: 'fins', span: 11, eye: 'big' },
    coats: [
      { dark: '#4a1a3a', tip: '#ff8a7a', pattern: 'patches', mark: '#8a2a5a', eye: '#a0fff0', horn: ['#d83a6a', '#ffb0b0'] },
      { dark: '#1a3a4a', tip: '#ffd06a', pattern: 'patches', mark: '#2a6a7a', eye: '#ff8ac0', horn: ['#e88a2a', '#ffe8a0'] },
    ],
  },
  martelo: {
    shape: { long: 34, body: [7.4, 6.6, 4.4], neck: [5, 0, 6.6, 5], tail: [30, 4, 1.2], legs: 0, pairs: 0, limb: [0, 0, 0], head: 'hammer', skull: [13, 5.4], back: 'blades', ridge: 10, tip: 'fork', flag: 14, wings: 'fins', span: 18, eye: 'slit' },
    coats: [
      { dark: '#16243a', tip: '#8ab0d0', pattern: 'bands', mark: '#0e1828', eye: '#fff06a' },
      { dark: '#1c1c22', tip: '#e08a3a', pattern: 'bands', mark: '#0e0e12', eye: '#6af0ff' },
    ],
  },
  agulha: {
    shape: { long: 13, body: [2.6, 2.4, 1.8], neck: [3, 0, 2.3, 1.9], tail: [15, 1.7, 0.6], legs: 0, pairs: 0, limb: [0, 0, 0], head: 'needle', skull: [9, 2.4], back: 'sail', ridge: 4, tip: 'fork', flag: 6, wings: 'fins', span: 6, eye: 'big' },
    coats: [
      { dark: '#30506a', tip: '#d8f05a', eye: '#ffffff' },
      { dark: '#5a2a5a', tip: '#ffa0d0', eye: '#ffffff' },
      { dark: '#1a4a4a', tip: '#ff9a4a', eye: '#ffffff' },
    ],
  },
} satisfies Record<string, DrakePlan>;
export type DrakeKey = keyof typeof DRAKES;
