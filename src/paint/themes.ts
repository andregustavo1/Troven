import type { RegionKey } from '../world/atlas';
import { pack, ramp, type Ramp } from './surface';

export type Grain = 'stone' | 'slab' | 'brick' | 'earth' | 'column' | 'coral' | 'ice' | 'crystal';
/** O que cobre o alto do chão. */
export interface Cover { kind: 'snow' | 'grass' | 'moss' | 'sand' | 'ash' | 'tile' | 'none'; colors: Ramp; deep: number }
export type LedgeStyle = 'plank' | 'branch' | 'ice' | 'slab' | 'bone' | 'iron' | 'coral' | 'crystal' | 'root';
export type VineStyle = 'ivy' | 'rope' | 'chain' | 'ice' | 'root' | 'kelp' | 'sinew' | 'crystal';
/** Silhueta ao longe: serra, mata, ruínas… `low` e `tall` em pixels acima da base da sala. */
export interface Far { kind: 'range' | 'pines' | 'trunks' | 'mound' | 'ruins' | 'cone' | 'dead' | 'spires' | 'clouds'; low: number; tall: number; size: number; colors: Ramp; snow?: Ramp }

export interface Theme {
  /** Da rocha funda à beira iluminada. */
  rock: Ramp;
  grain: Grain;
  /** Parede do fundo das cavernas e dos salões. */
  wall: Ramp;
  wallGrain: Grain;
  cover: Cover;
  /** O chão de dentro, onde não chega o céu. */
  floor: Cover;
  sky: Ramp;
  cloud: number;
  far: readonly Far[];
  ledge: LedgeStyle;
  vine: VineStyle;
  /** O que pende do teto. */
  hang: 'icicle' | 'root' | 'moss' | 'stone' | 'crystal' | 'none';
  hangColors: Ramp;
  accent: Ramp;
  water: Ramp;
  /** Multiplicadores da sombra e da luz, e a luz que há sem nenhuma fonte. */
  dark: readonly [number, number, number];
  lit: readonly [number, number, number];
  ambient: number;
  /** O que flutua no ar. */
  motes: 'snow' | 'rain' | 'pollen' | 'ember' | 'ash' | 'spore' | 'dust' | 'bubble' | 'glint' | 'none';
  moteColors: readonly number[];
}

const SNOW: Cover = { kind: 'snow', colors: ramp('#7f97c4 #b3c7e6 #dfeaf8 #ffffff'), deep: 5 };
const FROST: Cover = { kind: 'moss', colors: ramp('#5b7299 #87a2c6 #b9d0e6 #e3f0fa'), deep: 2 };

export const THEMES: Record<RegionKey, Theme> = {
  coast: {
    rock: ramp('#151b2b #1f2940 #2f3d5c #465a80 #6780a6 #9db5d0'), grain: 'stone', wall: ramp('#131a2a #1c2740 #293855 #384b6c'), wallGrain: 'stone',
    cover: SNOW, floor: FROST, sky: ramp('#5f86b4 #86a9c9 #b2cbd9 #dbe2de #f5dcc2 #f7c9a4'), cloud: pack('#fbeedd'),
    far: [{ kind: 'range', low: 40, tall: 52, size: 90, colors: ramp('#8fa9c4 #a8bed2'), snow: ramp('#dfe6ea #f6f1ea') }, { kind: 'range', low: 22, tall: 34, size: 50, colors: ramp('#6c89ab #819cb9'), snow: ramp('#c4d3e2 #e9edf0') }],
    ledge: 'plank', vine: 'rope', hang: 'icicle', hangColors: ramp('#7fa8d6 #b5d6f0 #eef9ff'), accent: ramp('#6b4329 #a8744a #e0b27c'), water: ramp('#12304f #1f4f78 #3a7ea6 #8fd0e2 #e8fbff'),
    dark: [0.3, 0.36, 0.56], lit: [1.04, 1.02, 1], ambient: 0.16, motes: 'snow', moteColors: [pack('#ffffff'), pack('#dfeaf8')],
  },
  reef: {
    rock: ramp('#0e1630 #17264a #244168 #386a88 #5d9ba2 #a4d8c4'), grain: 'coral', wall: ramp('#0c1a34 #14294c #1d3d63 #29557a'), wallGrain: 'coral',
    cover: { kind: 'sand', colors: ramp('#8b7a6c #b8a183 #dcc79c #f7e9c4'), deep: 4 }, floor: { kind: 'sand', colors: ramp('#8b7a6c #b8a183 #dcc79c #f7e9c4'), deep: 4 },
    sky: ramp('#2f6f96 #4b97ae #7cc0c0 #b5dfcc'), cloud: pack('#dff5e6'), far: [],
    ledge: 'coral', vine: 'kelp', hang: 'moss', hangColors: ramp('#1d5a58 #2f8a70 #6ac48a'), accent: ramp('#8a2f5c #e8607a #ffb09a'), water: ramp('#0b2c52 #14507e #2684a6 #6fd8d8 #dcfff6'),
    dark: [0.24, 0.36, 0.58], lit: [1, 1.05, 1.03], ambient: 0.3, motes: 'bubble', moteColors: [pack('#bff2ee'), pack('#7fd4dc')],
  },
  village: {
    rock: ramp('#191a33 #262a4c #384068 #525d8a #7a88b2 #b3c0dc'), grain: 'ice', wall: ramp('#1c1a34 #2a294d #3b3d68 #4e5380'), wallGrain: 'brick',
    cover: { kind: 'snow', colors: ramp('#7c8cc4 #aab8e0 #d9e0f4 #fdf6f2'), deep: 6 }, floor: { kind: 'tile', colors: ramp('#4a4f7c #6a72a4 #939dc8 #c5cde8'), deep: 3 },
    sky: ramp('#27346e #40508f #6a78b4 #9a93c2 #d0a3b8 #f2b89c'), cloud: pack('#f0c2b4'),
    far: [{ kind: 'range', low: 46, tall: 54, size: 100, colors: ramp('#5a68a4 #7884bc'), snow: ramp('#a9aed8 #dcd2e2') }, { kind: 'pines', low: 22, tall: 26, size: 60, colors: ramp('#262f60 #33407a #8896c8') }],
    ledge: 'plank', vine: 'rope', hang: 'icicle', hangColors: ramp('#8497d2 #bccdf0 #f2f8ff'), accent: ramp('#7a2030 #d8343c #ff8a5c'), water: ramp('#16244c #263f78 #4068a4 #93b9e4 #e8f4ff'),
    dark: [0.34, 0.33, 0.56], lit: [1.08, 1, 0.94], ambient: 0.26, motes: 'snow', moteColors: [pack('#ffffff'), pack('#d5dcf4')],
  },
  valley: {
    rock: ramp('#191c2e #262c45 #394263 #535f86 #7888ae #aebcd8'), grain: 'stone', wall: ramp('#181b2d #242a42 #333c59 #434e6e'), wallGrain: 'stone',
    cover: { ...SNOW, deep: 7 }, floor: FROST, sky: ramp('#6f9bd0 #93b8de #b9d3e9 #dbe8f0 #f2f2ee'), cloud: pack('#ffffff'),
    far: [{ kind: 'range', low: 56, tall: 66, size: 110, colors: ramp('#8fabcf #abc2dd'), snow: ramp('#dbe7f2 #ffffff') }, { kind: 'mound', low: 26, tall: 24, size: 80, colors: ramp('#a4bbd8 #bfd1e6 #e6eef6') }, { kind: 'pines', low: 12, tall: 22, size: 50, colors: ramp('#3c5478 #4c688e #c6d8ea') }],
    ledge: 'ice', vine: 'ice', hang: 'icicle', hangColors: ramp('#7fa8d6 #b5d6f0 #eef9ff'), accent: ramp('#3a4a70 #6f8cc0 #c0dcf4'), water: ramp('#1c3c60 #2f6590 #5a9cc0 #b0e0ee #f4ffff'),
    dark: [0.3, 0.35, 0.55], lit: [1.04, 1.03, 1.02], ambient: 0.15, motes: 'snow', moteColors: [pack('#ffffff'), pack('#e6effa')],
  },
  peaks: {
    rock: ramp('#20203a #30314f #474a6c #66698e #9094b6 #c9cee4'), grain: 'slab', wall: ramp('#22223c #31324f #434663 #575b7a'), wallGrain: 'slab',
    cover: { ...SNOW, deep: 4 }, floor: FROST, sky: ramp('#274788 #3f6aad #6a97cd #9dc1e2 #cfe2ee'), cloud: pack('#f4f8fb'),
    far: [{ kind: 'range', low: 30, tall: 110, size: 120, colors: ramp('#6f94c6 #86a8d2'), snow: ramp('#c9dbec #f2f7fb') }, { kind: 'clouds', low: 14, tall: 46, size: 60, colors: ramp('#b3cce4 #d6e5f1 #ffffff') }],
    ledge: 'slab', vine: 'rope', hang: 'icicle', hangColors: ramp('#86a4d8 #bcd4f2 #f4fbff'), accent: ramp('#7a2030 #d8343c #f0c24a'), water: ramp('#1c3c60 #2f6590 #5a9cc0 #b0e0ee #f4ffff'),
    dark: [0.32, 0.36, 0.56], lit: [1.05, 1.03, 1.02], ambient: 0.18, motes: 'snow', moteColors: [pack('#ffffff'), pack('#dbe8f6')],
  },
  forest: {
    rock: ramp('#17120f #271c16 #3d2c20 #5a432f #7e6243 #ab8e62'), grain: 'earth', wall: ramp('#141310 #201d16 #2f2a1e #413a28'), wallGrain: 'stone',
    cover: { kind: 'grass', colors: ramp('#2b5530 #4a8238 #7cb048 #bfe070'), deep: 5 }, floor: { kind: 'moss', colors: ramp('#27452c #3f6b36 #648f42 #98bd5c'), deep: 3 },
    sky: ramp('#4f9a96 #7bb99c #a9d2a4 #d6e6b2 #f6f0c6'), cloud: pack('#fbf6d8'),
    far: [{ kind: 'mound', low: 60, tall: 40, size: 90, colors: ramp('#6fae8c #82bd94 #a4d2a0') }, { kind: 'trunks', low: 0, tall: 0, size: 34, colors: ramp('#4f8a72 #5d9a7c #78b08a') }, { kind: 'trunks', low: 0, tall: 0, size: 52, colors: ramp('#2f5f54 #3a6f5c #4f8868') }],
    ledge: 'branch', vine: 'ivy', hang: 'root', hangColors: ramp('#3d2c20 #5a432f #7e6243'), accent: ramp('#8a3a24 #e0703a #ffd06a'), water: ramp('#16383a #24605a #3f8f78 #90d0a0 #eafbdc'),
    dark: [0.24, 0.3, 0.38], lit: [1.05, 1.04, 0.92], ambient: 0.16, motes: 'pollen', moteColors: [pack('#fff6b8'), pack('#d8f08a')],
  },
  swamp: {
    rock: ramp('#0f130f #1a2119 #293326 #3e4a34 #5b6745 #878f5e'), grain: 'earth', wall: ramp('#0f1512 #18211b #243026 #324032'), wallGrain: 'earth',
    cover: { kind: 'moss', colors: ramp('#26402a #3e6234 #62863c #9aaa50'), deep: 5 }, floor: { kind: 'moss', colors: ramp('#1f3628 #2f5236 #4a7340 #78964a'), deep: 3 },
    sky: ramp('#33473f #4b6350 #6c7f5a #929863 #b9ad70 #d8c287'), cloud: pack('#c9bf8a'),
    far: [{ kind: 'dead', low: 26, tall: 60, size: 46, colors: ramp('#4f6350 #5c7058') }, { kind: 'mound', low: 16, tall: 18, size: 60, colors: ramp('#3f5444 #4b6149 #5f7550') }, { kind: 'dead', low: 8, tall: 70, size: 74, colors: ramp('#2c3d33 #37493a') }],
    ledge: 'root', vine: 'root', hang: 'moss', hangColors: ramp('#24382a #3c5a34 #6c8440'), accent: ramp('#5a2f6a #a85cc0 #e8b0f0'), water: ramp('#0f1f18 #1b3a28 #345c38 #7c9c58 #d2dc98'),
    dark: [0.26, 0.34, 0.36], lit: [1.02, 1.03, 0.9], ambient: 0.2, motes: 'spore', moteColors: [pack('#c8e070'), pack('#8fd0a0')],
  },
  ruins: {
    rock: ramp('#1b1620 #2e2630 #483a42 #685352 #8f7566 #bf9f80'), grain: 'brick', wall: ramp('#1d1722 #2d2430 #40333c #544347'), wallGrain: 'brick',
    cover: { kind: 'sand', colors: ramp('#7d5c44 #a87f58 #cfa873 #f0d6a0'), deep: 3 }, floor: { kind: 'tile', colors: ramp('#5a4648 #7b6158 #a08468 #cbb088'), deep: 3 },
    sky: ramp('#40273f #6b3a48 #a2524a #d27c50 #eeae68 #f8dc96'), cloud: pack('#f7c98a'),
    far: [{ kind: 'range', low: 34, tall: 44, size: 100, colors: ramp('#a85c4c #bb6c50') }, { kind: 'ruins', low: 18, tall: 70, size: 58, colors: ramp('#6c3c46 #80484a #9a5a50') }],
    ledge: 'plank', vine: 'chain', hang: 'stone', hangColors: ramp('#2e2630 #483a42 #685352'), accent: ramp('#6a1c24 #b8303a #f0a050'), water: ramp('#2a1c30 #48304a #76506a #c08a8a #ffe0b8'),
    dark: [0.34, 0.28, 0.44], lit: [1.1, 1, 0.88], ambient: 0.2, motes: 'dust', moteColors: [pack('#ffdf9a'), pack('#e8a868')],
  },
  bones: {
    rock: ramp('#1c1721 #302833 #4b4049 #6e6162 #9c8e80 #d2c6a8'), grain: 'slab', wall: ramp('#1b1723 #292331 #3a3340 #4d4550'), wallGrain: 'slab',
    cover: { kind: 'sand', colors: ramp('#8f7f70 #b8a88c #ddd0ac #f7f0d6'), deep: 4 }, floor: { kind: 'sand', colors: ramp('#8f7f70 #b8a88c #ddd0ac #f7f0d6'), deep: 4 },
    sky: ramp('#3a3350 #5a4c68 #86707e #b89c8c #e0cca4'), cloud: pack('#e8d8b4'), far: [],
    ledge: 'bone', vine: 'sinew', hang: 'stone', hangColors: ramp('#4b4049 #6e6162 #9c8e80'), accent: ramp('#2c5a5c #4fb0a0 #b0f0d0'), water: ramp('#1c2838 #2f4658 #54788a #a0c4c0 #f0fff0'),
    dark: [0.3, 0.28, 0.44], lit: [1.05, 1.02, 0.94], ambient: 0.24, motes: 'dust', moteColors: [pack('#f0e6c4'), pack('#c8b898')],
  },
  volcano: {
    rock: ramp('#120c13 #21151e #36212a #533136 #7a4943 #b06d55'), grain: 'column', wall: ramp('#160d14 #26161e #3a2028 #502c30'), wallGrain: 'column',
    cover: { kind: 'ash', colors: ramp('#403844 #5c5260 #7e7280 #aaa0a8'), deep: 3 }, floor: { kind: 'ash', colors: ramp('#33262e #4a363c #684a4a #8f665a'), deep: 2 },
    sky: ramp('#1b1020 #391728 #6a222c #a8382a #e06a30 #ffb050'), cloud: pack('#5a2c34'),
    far: [{ kind: 'cone', low: 20, tall: 130, size: 340, colors: ramp('#4a1c28 #5e2430 #ff7a2c') }, { kind: 'range', low: 22, tall: 36, size: 60, colors: ramp('#33141f #421a26') }],
    ledge: 'slab', vine: 'chain', hang: 'stone', hangColors: ramp('#21151e #36212a #533136'), accent: ramp('#a8281c #ff6a20 #ffd060'), water: ramp('#5a1410 #c43414 #ff7a1c #ffc040 #fff4b0'),
    dark: [0.34, 0.24, 0.34], lit: [1.12, 0.98, 0.86], ambient: 0.2, motes: 'ember', moteColors: [pack('#ff8a30'), pack('#ffd060')],
  },
  crater: {
    rock: ramp('#121024 #1e1b3b #302b58 #4a447c #706aa6 #a9a4d6'), grain: 'crystal', wall: ramp('#131127 #1d1a39 #2a264e #393464'), wallGrain: 'stone',
    cover: { kind: 'ash', colors: ramp('#3f3a68 #5b558a #8079b2 #b4add8'), deep: 3 }, floor: { kind: 'ash', colors: ramp('#2c2850 #433d70 #605a94 #8a84bc'), deep: 2 },
    sky: ramp('#0c0f2a #1a1f4e #33347a #5a4a98 #8a62a6 #c086a8'), cloud: pack('#7a62b0'),
    far: [{ kind: 'spires', low: 30, tall: 70, size: 60, colors: ramp('#2c2a66 #3b3780 #564c9c') }, { kind: 'range', low: 16, tall: 28, size: 44, colors: ramp('#1f1d4c #2a275e') }],
    ledge: 'crystal', vine: 'crystal', hang: 'crystal', hangColors: ramp('#1f7f68 #3fd6a0 #c8ffe4'), accent: ramp('#1f7f68 #3fd6a0 #c8ffe4'), water: ramp('#0f2a3a #1a5a5c #2fa088 #8ff5cc #f0fff8'),
    dark: [0.32, 0.3, 0.54], lit: [1.02, 1.03, 1.04], ambient: 0.22, motes: 'glint', moteColors: [pack('#8ff5cc'), pack('#c0b8f0')],
  },
  crystal: {
    rock: ramp('#140f26 #22193f #35275f #513b86 #7c5cb4 #b992e4'), grain: 'crystal', wall: ramp('#140f28 #1f173c #2e2254 #3f2f6e'), wallGrain: 'crystal',
    cover: { kind: 'moss', colors: ramp('#4a3a86 #6d58b0 #9a86d8 #d6c8f8'), deep: 2 }, floor: { kind: 'moss', colors: ramp('#4a3a86 #6d58b0 #9a86d8 #d6c8f8'), deep: 2 },
    sky: ramp('#2a2058 #4a3a86 #7a5cae #b08ad0'), cloud: pack('#c8a8e8'), far: [],
    ledge: 'crystal', vine: 'root', hang: 'crystal', hangColors: ramp('#7a3a9c #c86ae0 #f8c8ff'), accent: ramp('#2a6a9c #5fc0f0 #d0f4ff'), water: ramp('#121c4a #1c3a7a #3070b0 #7cc8f0 #e8fcff'),
    dark: [0.3, 0.28, 0.52], lit: [1.03, 1, 1.06], ambient: 0.25, motes: 'glint', moteColors: [pack('#f0c8ff'), pack('#a8e8ff')],
  },
  temple: {
    rock: ramp('#1f121e #2e1b28 #4a2c36 #7d4c44 #a56a54 #d29c78'), grain: 'brick', wall: ramp('#5a3437 #7d4c44 #a56a54 #bb7f62 #d29c78'), wallGrain: 'brick',
    cover: { kind: 'tile', colors: ramp('#4a2c36 #7d4c44 #b0745a #d29c78'), deep: 2 }, floor: { kind: 'tile', colors: ramp('#4a2c36 #7d4c44 #b0745a #d29c78'), deep: 2 },
    sky: ramp('#241f42 #38304f #5a4868'), cloud: pack('#5a4868'), far: [],
    ledge: 'slab', vine: 'chain', hang: 'none', hangColors: ramp('#2e1b28 #4a2c36 #7d4c44'), accent: ramp('#7a4c2c #c98a3c #ffe08c'), water: ramp('#1c2838 #2f4658 #54788a #a0c4c0 #f0fff0'),
    dark: [0.36, 0.32, 0.52], lit: [0.96, 0.9, 1], ambient: 0.32, motes: 'dust', moteColors: [pack('#ffd8a0'), pack('#c89878')],
  },
};
