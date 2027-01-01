import type { Kind } from './life/species';
import type { RegionKey } from './world/atlas';

/** O nome de cada um, só para o diário: no jogo ninguém tem nome. */
export const NAMES: Readonly<Record<Kind, string>> = {
  magma: 'Magma', raio: 'Raio', geodo: 'Geodo', folha: 'Folha', brejo: 'Brejo', cego: 'Cego', radio: 'Rádio', furia: 'Fúria', pulso: 'Pulso', camaleao: 'Camaleão', sombra: 'Sombra', areia: 'Areia',
  mandibula: 'Mandíbula', costela: 'Costela', chifre: 'Chifre', ovo: 'Ovo', jardim: 'Jardim', gelo: 'Gelo', varal: 'Varal', libelula: 'Libélula', navalha: 'Navalha', pipa: 'Pipa', tempestade: 'Tempestade', mariposa: 'Mariposa',
  salamandra: 'Salamandra', fita: 'Fita', abissal: 'Abissal', coralino: 'Coralino', martelo: 'Martelo', agulha: 'Agulha', lume: 'Lume', bule: 'Bule', corneta: 'Corneta', fole: 'Fole', elo: 'Elo', cilio: 'Cílio',
  estirao: 'Estirão', sifao: 'Sifão', tripe: 'Tripé', guardachuva: 'Guarda-chuva', empilhado: 'Empilhado', arco: 'Arco', casario: 'Casario', mao: 'Mão', bocarra: 'Bocarra', espia: 'Espia',
  tesoura: 'Tesoura', livro: 'Livro', boia: 'Boia', roda: 'Roda', colar: 'Colar', cardume: 'Cardume', ilhota: 'Ilhota', veu: 'Véu', capote: 'Capote',
  guelra: 'Guelra', saltim: 'Saltim', candeeiro: 'Candeeiro', veleiro: 'Veleiro',
  penguin: 'Slugpenguin', snowman: 'Boneco de neve', lobo: 'Lobo', urso: 'Urso polar', ursorei: 'Urso Rei', skraev: 'Skraev',
  coral: 'Rainha do coral', cebola: 'Cebola', semrosto: 'Sem-rosto', espiral: 'Espiral', caveira: 'Caveira', mato: 'Guardião do mato', fardo: 'Fardo', colosso: 'Colosso', fenix: 'Fênix', alfa: 'Alpha Dragon',
  leviata: 'Leviatã', verme: 'Verme', torre: 'Torre', eclipse: 'Eclipse', nocego: 'Nó-cego', zagaia: 'Zagaia',
};
export const PLACES: Readonly<Record<RegionKey, string>> = {
  coast: 'Costa', reef: 'Recife', village: 'Vila', valley: 'Vale', peaks: 'Picos', forest: 'Bosque', swamp: 'Pântano', ruins: 'Ruínas', bones: 'Cemitério dos gigantes', volcano: 'Vulcão', crater: 'Cratera', crystal: 'Cavernas de cristal',
  temple: 'Templo', salt: 'Salinas', abyss: 'Abismo', mine: 'Mina', fungi: 'Bosque de cogumelos', hive: 'Colmeia', canopy: 'Copas', plains: 'Planície', ashwood: 'Mata queimada', dunes: 'Deserto',
};
