import type { RegionKey } from '../world/atlas';
import { pack, ramp, type Ramp } from './surface';

export type Grain = 'stone' | 'slab' | 'brick' | 'earth' | 'column' | 'coral' | 'ice' | 'crystal' | 'salt' | 'leaf' | 'comb' | 'bark';
/** O que cobre o alto do chão. */
export interface Cover { kind: 'snow' | 'grass' | 'moss' | 'sand' | 'ash' | 'tile' | 'none'; colors: Ramp; deep: number }
export type LedgeStyle = 'plank' | 'branch' | 'ice' | 'slab' | 'bone' | 'iron' | 'coral' | 'crystal' | 'root' | 'wax' | 'shelf';
export type VineStyle = 'ivy' | 'rope' | 'chain' | 'ice' | 'root' | 'kelp' | 'sinew' | 'crystal' | 'honey' | 'hypha';
/** A planta que se escala é a do cipó do lugar, ou uma destas: erva-do-sal, babosa e o mato pálido de quem nasce no escuro. */
export type PlantStyle = VineStyle | 'glasswort' | 'aloe' | 'pale';
/** Silhueta ao longe: serra, mata, ruínas… `low` e `tall` em pixels acima da base da sala. */
export interface Far { kind: 'range' | 'pines' | 'trunks' | 'mound' | 'ruins' | 'cone' | 'dead' | 'spires' | 'clouds' | 'dunes' | 'masts' | 'mills'; low: number; tall: number; size: number; colors: Ramp; snow?: Ramp }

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
  plant?: PlantStyle;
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
  salt: {
    rock: ramp('#2e2034 #4c3549 #7a5a6c #ae8a94 #dcc0c0 #fbf0ea'), grain: 'salt', wall: ramp('#2a1c30 #3f2b42 #5a4058 #7a5a70'), wallGrain: 'slab',
    cover: { kind: 'sand', colors: ramp('#b48a98 #dcbcc0 #f6e6e2 #ffffff'), deep: 5 }, floor: { kind: 'sand', colors: ramp('#a07c8c #c8a6ae #ecd8d4 #fff8f2'), deep: 3 },
    sky: ramp('#4c4484 #7c62a4 #b680ac #e8a0a4 #fbc8a4 #ffeccc'), cloud: pack('#ffd8c4'),
    far: [{ kind: 'range', low: 30, tall: 26, size: 120, colors: ramp('#a87aa8 #bc8cb0'), snow: ramp('#dcaec0 #f4ccc8') }, { kind: 'masts', low: 17, tall: 40, size: 150, colors: ramp('#8c5c8c #a06c94 #f0c4c0') }],
    ledge: 'plank', vine: 'rope', plant: 'glasswort', hang: 'crystal', hangColors: ramp('#b07a90 #e6b4b8 #fff4ee'), accent: ramp('#a83c5c #f0826c #ffd49a'), water: ramp('#5a2444 #94486c #cc8098 #f2bcc0 #fff2ec'),
    dark: [0.36, 0.3, 0.5], lit: [1.06, 1, 0.98], ambient: 0.22, motes: 'dust', moteColors: [pack('#ffffff'), pack('#ffd8cc')],
  },
  abyss: {
    rock: ramp('#060a16 #0c1628 #15273c #203f52 #33626c #6aa69c'), grain: 'coral', wall: ramp('#050914 #0a1222 #101d32 #182a42'), wallGrain: 'stone',
    cover: { kind: 'sand', colors: ramp('#22364a #38566a #5a8088 #93b8b0'), deep: 4 }, floor: { kind: 'sand', colors: ramp('#1c2e42 #304c60 #4e727c #82a8a4'), deep: 4 },
    sky: ramp('#0a1a34 #12304c #1f4c64 #34707c'), cloud: pack('#34707c'), far: [],
    ledge: 'slab', vine: 'kelp', hang: 'stone', hangColors: ramp('#0c1628 #15273c #203f52'), accent: ramp('#7a1c4c #ec4c84 #ffb8cc'), water: ramp('#050c20 #0a1c3a #123a5a #3f9aa4 #b8fff0'),
    dark: [0.22, 0.33, 0.56], lit: [0.96, 1.04, 1.06], ambient: 0.27, motes: 'bubble', moteColors: [pack('#7fe8e0'), pack('#4a9ab8')],
  },
  mine: {
    rock: ramp('#14100f #241b17 #3c2d23 #5c4632 #846748 #b89668'), grain: 'stone', wall: ramp('#130f0f #1f1815 #2e241d #423428'), wallGrain: 'earth',
    cover: { kind: 'moss', colors: ramp('#3c2f24 #5a4630 #7c6242 #a8865a'), deep: 3 }, floor: { kind: 'moss', colors: ramp('#34281f #4e3c2a #6e563a #96774e'), deep: 3 },
    sky: ramp('#3a2e30 #5c4640 #8c6a50 #c09464'), cloud: pack('#c09464'), far: [],
    ledge: 'plank', vine: 'rope', plant: 'pale', hang: 'stone', hangColors: ramp('#241b17 #3c2d23 #5c4632'), accent: ramp('#8a3c14 #e8842c #ffd878'), water: ramp('#10201c #1c3c34 #346454 #70a084 #d0ecc0'),
    dark: [0.3, 0.29, 0.42], lit: [1.1, 1, 0.84], ambient: 0.25, motes: 'dust', moteColors: [pack('#e8c48a'), pack('#a8845a')],
  },
  fungi: {
    rock: ramp('#100c1c #1e1630 #322448 #4c3868 #6e5894 #a48cc4'), grain: 'earth', wall: ramp('#0e0b1b #181230 #241c44 #342a5a'), wallGrain: 'earth',
    cover: { kind: 'moss', colors: ramp('#1c4658 #2c7480 #54aeaa #b0f0d0'), deep: 5 }, floor: { kind: 'moss', colors: ramp('#1c4658 #2c7480 #54aeaa #b0f0d0'), deep: 5 },
    sky: ramp('#241a44 #3c2e68 #64509a #9c80c0'), cloud: pack('#9c80c0'), far: [],
    ledge: 'shelf', vine: 'hypha', hang: 'moss', hangColors: ramp('#2a3c6c #4c74a4 #98d4dc'), accent: ramp('#8a2a6c #e860a0 #ffc0d8'), water: ramp('#0e1c38 #1a3c5c #2c7480 #6cd0b8 #e0fff0'),
    dark: [0.3, 0.28, 0.5], lit: [1, 1.02, 1.06], ambient: 0.24, motes: 'spore', moteColors: [pack('#b0f0d0'), pack('#ffa0cc')],
  },
  hive: {
    rock: ramp('#241006 #44220a #74410e #ac6a16 #dca032 #ffe08a'), grain: 'comb', wall: ramp('#1e0d06 #341a08 #50290a #70400e'), wallGrain: 'comb',
    cover: { kind: 'moss', colors: ramp('#8a5010 #c0821c #ecb83c #fff0a8'), deep: 2 }, floor: { kind: 'moss', colors: ramp('#8a5010 #c0821c #ecb83c #fff0a8'), deep: 2 },
    sky: ramp('#5a2c0c #94560e #d09028 #f8d070'), cloud: pack('#f8d070'), far: [],
    ledge: 'wax', vine: 'honey', hang: 'none', hangColors: ramp('#a86414 #e8a82c #fff0a0'), accent: ramp('#a8501c #f0a030 #fff4b0'), water: ramp('#6a3008 #b0640c #e89c1c #ffd24c #fffad0'),
    dark: [0.36, 0.26, 0.28], lit: [1.1, 1, 0.82], ambient: 0.26, motes: 'pollen', moteColors: [pack('#ffe88a'), pack('#ffc040')],
  },
  canopy: {
    rock: ramp('#0c2418 #153a24 #22582e #3a7e38 #62a844 #acd868'), grain: 'leaf', wall: ramp('#0c1f1a #143024 #1f4630 #2e5e3c'), wallGrain: 'leaf',
    cover: { kind: 'grass', colors: ramp('#3a7e38 #62a844 #9ccc58 #e4f890'), deep: 4 }, floor: { kind: 'moss', colors: ramp('#2c6a34 #4c943c #86bc50 #cce878'), deep: 3 },
    sky: ramp('#3c9cc4 #6cbcd0 #a4dad0 #d8f0cc #fbf8d4'), cloud: pack('#ffffff'),
    far: [{ kind: 'clouds', low: 50, tall: 40, size: 90, colors: ramp('#c4e6d8 #dcf2dc #ffffff') }, { kind: 'mound', low: 34, tall: 34, size: 60, colors: ramp('#5cae84 #74c08c #a8dc98') }, { kind: 'mound', low: 14, tall: 22, size: 34, colors: ramp('#348a5c #489c64 #7cc470') }],
    ledge: 'branch', vine: 'ivy', hang: 'moss', hangColors: ramp('#1f5a34 #3c8a44 #8cc858'), accent: ramp('#b03c74 #f480a8 #ffe0c8'), water: ramp('#124048 #20706c #44a890 #98e0b0 #f0ffe4'),
    dark: [0.24, 0.34, 0.4], lit: [1.05, 1.05, 0.94], ambient: 0.2, motes: 'pollen', moteColors: [pack('#fffcc0'), pack('#d0f48a')],
  },
  plains: {
    rock: ramp('#20140f #38231a #5a3c28 #84603c #b08a54 #dcbc80'), grain: 'earth', wall: ramp('#1c1311 #2c1f18 #403024 #584432'), wallGrain: 'earth',
    cover: { kind: 'grass', colors: ramp('#8a6a20 #c49a30 #ecc850 #fff4a8'), deep: 6 }, floor: { kind: 'moss', colors: ramp('#6a5424 #94783c #bea050 #e4d080'), deep: 3 },
    sky: ramp('#3484c0 #60a8d0 #98ccd8 #d0e6cc #f8ecb0 #ffe09c'), cloud: pack('#ffffff'),
    far: [{ kind: 'range', low: 44, tall: 30, size: 130, colors: ramp('#94b4c0 #a8c4c4'), snow: ramp('#e4ecd8 #fbf8e4') }, { kind: 'mills', low: 30, tall: 16, size: 130, colors: ramp('#a0a860 #b8bc6c #dcd88c') }, { kind: 'mound', low: 12, tall: 20, size: 70, colors: ramp('#c09c48 #d4b258 #f4dc88') }],
    ledge: 'plank', vine: 'ivy', hang: 'root', hangColors: ramp('#38231a #5a3c28 #84603c'), accent: ramp('#b0301c #f0642c #ffc85c'), water: ramp('#163c50 #2a6c80 #509ca0 #a4dcc8 #f8fff0'),
    dark: [0.28, 0.3, 0.42], lit: [1.08, 1.03, 0.9], ambient: 0.18, motes: 'pollen', moteColors: [pack('#fff8c8'), pack('#ffe080')],
  },
  ashwood: {
    rock: ramp('#0d0b0e #1a1619 #2e2629 #48393a #6c5552 #a08a80'), grain: 'earth', wall: ramp('#0e0c0f #181417 #262022 #383032'), wallGrain: 'stone',
    cover: { kind: 'ash', colors: ramp('#3a3438 #5a5256 #867c7e #bcb2ae'), deep: 4 }, floor: { kind: 'ash', colors: ramp('#302a2e #4a4246 #6e6466 #988e8c'), deep: 3 },
    sky: ramp('#2c2430 #4c3a42 #7a5a54 #ac8068 #d8ac84 #f0d0a4'), cloud: pack('#8c7470'),
    far: [{ kind: 'dead', low: 26, tall: 64, size: 40, colors: ramp('#7c625c #8c7066') }, { kind: 'dead', low: 10, tall: 84, size: 62, colors: ramp('#4c3c3e #5a4846') }],
    ledge: 'branch', vine: 'root', hang: 'root', hangColors: ramp('#1a1619 #2e2629 #48393a'), accent: ramp('#8a2410 #f0601c #ffc858'), water: ramp('#1a1c24 #303844 #546470 #98aca8 #f0f4e4'),
    dark: [0.3, 0.27, 0.36], lit: [1.06, 1, 0.92], ambient: 0.18, motes: 'ash', moteColors: [pack('#b0a8a4'), pack('#6c6264')],
  },
  dunes: {
    rock: ramp('#321a1a #542c24 #824830 #b26e42 #da9c60 #f8d498'), grain: 'slab', wall: ramp('#2a1719 #422521 #5e362a #7c4c36'), wallGrain: 'slab',
    cover: { kind: 'sand', colors: ramp('#b46c38 #dc9c50 #f4c878 #fff0b4'), deep: 6 }, floor: { kind: 'sand', colors: ramp('#96582e #c08444 #e0ac62 #f8d898'), deep: 4 },
    sky: ramp('#2474b0 #529ec8 #90c8cc #d4dcb4 #f8d894 #fcbc70'), cloud: pack('#fbeac0'),
    far: [{ kind: 'dunes', low: 40, tall: 34, size: 150, colors: ramp('#d89c6c #ecb880 #f8d09c') }, { kind: 'dunes', low: 16, tall: 30, size: 92, colors: ramp('#b87044 #d8905c #f4c080') }],
    ledge: 'slab', vine: 'rope', plant: 'aloe', hang: 'stone', hangColors: ramp('#542c24 #824830 #b26e42'), accent: ramp('#14606c #30b0a8 #b4f4dc'), water: ramp('#0c4450 #187880 #34b0a4 #94e8cc #f0fff0'),
    dark: [0.32, 0.27, 0.42], lit: [1.1, 1.02, 0.88], ambient: 0.2, motes: 'dust', moteColors: [pack('#ffe0a0'), pack('#e8ac68')],
  },
};
