import type { Kind } from './life/species';
import type { RegionKey } from './world/atlas';

/** O nome de cada um, só para o diário: no jogo ninguém tem nome. */
export const NAMES: Readonly<Record<Kind, string>> = {
  magma: 'Magma', raio: 'Bolt', geodo: 'Geode', folha: 'Leaf', brejo: 'Mire', cego: 'Blind', radio: 'Radio', furia: 'Fury', pulso: 'Pulse', camaleao: 'Chameleon', sombra: 'Shadow', areia: 'Sand',
  mandibula: 'Jawbone', costela: 'Ribs', chifre: 'Horn', ovo: 'Egg', jardim: 'Garden', gelo: 'Frost', varal: 'Clothesline', libelula: 'Dragonfly', navalha: 'Razor', pipa: 'Kite', tempestade: 'Tempest', mariposa: 'Moth',
  salamandra: 'Salamander', fita: 'Ribbon', abissal: 'Abyssal', coralino: 'Coralline', martelo: 'Hammer', agulha: 'Needle', lume: 'Glimmer', bule: 'Teapot', corneta: 'Bugle', fole: 'Bellows', elo: 'Link', cilio: 'Lash',
  estirao: 'Strider', sifao: 'Siphon', tripe: 'Tripod', guardachuva: 'Umbrella', empilhado: 'Cairn', arco: 'Arch', casario: 'Hamlet', mao: 'Hand', bocarra: 'Maw', espia: 'Peeper',
  tesoura: 'Scissors', livro: 'Book', boia: 'Buoy', roda: 'Wheel', colar: 'Necklace', cardume: 'Shoal', ilhota: 'Islet', veu: 'Veil', capote: 'Cloak',
  guelra: 'Gill', saltim: 'Skipper', candeeiro: 'Lanternkeeper', veleiro: 'Sailback',
  penguin: 'Slugpenguin', snowman: 'Snowman', lobo: 'Wolf', urso: 'Polar bear', ursorei: 'Bear King', skraev: 'Skraev',
  coral: 'Coral Queen', cebola: 'Onion', semrosto: 'Faceless', espiral: 'Spiral', caveira: 'Skull', mato: 'Wildwood Guardian', fardo: 'Burden', colosso: 'Colossus', fenix: 'Phoenix', alfa: 'Alpha Dragon',
  leviata: 'Leviathan', verme: 'Worm', torre: 'Tower', eclipse: 'Eclipse', nocego: 'Blind Knot', zagaia: 'Spearkin',
};
export const PLACES: Readonly<Record<RegionKey, string>> = {
  coast: 'Coast', reef: 'Reef', village: 'Village', valley: 'Valley', peaks: 'Peaks', forest: 'Forest', swamp: 'Swamp', ruins: 'Ruins', bones: "Giants' Graveyard", volcano: 'Volcano', crater: 'Crater', crystal: 'Crystal Caves',
  temple: 'Temple', salt: 'Salt Flats', abyss: 'Abyss', mine: 'Mine', fungi: 'Mushroom Woods', hive: 'Hive', canopy: 'Canopy', plains: 'Plains', ashwood: 'Burnt Woods', dunes: 'Desert',
};
