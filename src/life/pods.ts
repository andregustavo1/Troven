import type { Pattern } from './ink';
import type { PodShape } from './pod';

/** Os pequenos de corpo redondo. */
export interface OddCoat { dark: string; tip: string; pattern?: Pattern; mark?: string; lit?: boolean; eye: string; horn: readonly [string, string] }
export interface PodPlan { shape: PodShape; coats: readonly OddCoat[] }

export const PODS = {
  lume: {
    shape: { kind: 'lume', body: [5, 4.6], legs: 6, foot: 2.4, neck: 12, head: 4.2 },
    coats: [
      { dark: '#1e1630', tip: '#ffb83a', eye: '#fff0c0', horn: ['#6a2a5a', '#ff9a6a'] },
      { dark: '#10242a', tip: '#6affc8', eye: '#e0fff4', horn: ['#1a4a6a', '#6ac0ff'] },
      { dark: '#2a1420', tip: '#ff6aa8', eye: '#ffe0f0', horn: ['#5a2a8a', '#c89aff'] },
      { dark: '#1a2010', tip: '#d8ff4a', eye: '#faffd8', horn: ['#3a5a1a', '#a8d85a'] },
    ],
  },
  bule: {
    shape: { kind: 'bule', body: [9, 8], legs: 3.4, foot: 3, neck: 0, head: 11 },
    coats: [
      { dark: '#1a3a4a', tip: '#5ad8e0', pattern: 'dots', mark: '#2a6a7a', eye: '#ffffff', horn: ['#c87a2a', '#ffd88a'] },
      { dark: '#3a1a3a', tip: '#f07ab0', pattern: 'dots', mark: '#6a2a5a', eye: '#ffffff', horn: ['#2a8a7a', '#a0ffe0'] },
      { dark: '#2a3a1a', tip: '#c0e05a', pattern: 'dots', mark: '#4a6a2a', eye: '#ffffff', horn: ['#a03a2a', '#ffa07a'] },
    ],
  },
  corneta: {
    shape: { kind: 'corneta', body: [6.4, 5.2], legs: 4.6, foot: 2.6, neck: 11, head: 10 },
    coats: [
      { dark: '#22182e', tip: '#b04ae0', eye: '#ffe86a', horn: ['#8a2a6a', '#ffb03a'] },
      { dark: '#14242e', tip: '#3aa0d8', eye: '#fff0a0', horn: ['#1a5a8a', '#8affd0'] },
      { dark: '#2e1a14', tip: '#e06a3a', eye: '#d8ffff', horn: ['#a02a2a', '#ffe07a'] },
    ],
  },
  fole: {
    shape: { kind: 'fole', body: [8.4, 7], legs: 3.4, foot: 2.2, neck: 0, head: 6.6 },
    coats: [
      { dark: '#2a1a4a', tip: '#ff7a9a', eye: '#ffffff', horn: ['#b8a88a', '#fff4d8'] },
      { dark: '#143a3a', tip: '#ffd05a', eye: '#ffffff', horn: ['#a89ac8', '#f4f0ff'] },
      { dark: '#3a1a14', tip: '#7ad0ff', eye: '#ffffff', horn: ['#c0b090', '#fff8e0'] },
    ],
  },
  elo: {
    shape: { kind: 'elo', body: [5.8, 5.4], legs: 2.6, foot: 2.2, neck: 0, head: 4 },
    coats: [
      { dark: '#1a1430', tip: '#6a5af0', eye: '#fff06a', horn: ['#c83a6a', '#ffa0a0'] },
      { dark: '#142a1e', tip: '#3ad07a', eye: '#ff8a5a', horn: ['#c8a02a', '#fff08a'] },
      { dark: '#2e1414', tip: '#f05a3a', eye: '#a0ffff', horn: ['#3a6ac8', '#a0d0ff'] },
      { dark: '#1e1e24', tip: '#b0b0c0', eye: '#ff5a8a', horn: ['#5a2a8a', '#c890ff'] },
    ],
  },
  cilio: {
    shape: { kind: 'cilio', body: [6, 6], legs: 0, foot: 0, neck: 0, head: 9.5 },
    coats: [
      { dark: '#24142e', tip: '#ff4a8a', eye: '#ff9a2a', horn: ['#5a1a3a', '#ff7a9a'] },
      { dark: '#0f1c2e', tip: '#4ad0ff', eye: '#4aff9a', horn: ['#1a3a6a', '#7ac8ff'] },
      { dark: '#2a2010', tip: '#ffd03a', eye: '#a04aff', horn: ['#6a4a1a', '#ffe08a'] },
    ],
  },
} satisfies Record<string, PodPlan>;
export type PodKey = keyof typeof PODS;
