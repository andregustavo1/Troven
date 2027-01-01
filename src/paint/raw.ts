/**
 * Os materiais brutos, como saem do chão ou do corpo de alguém: ainda não são cabo nem ponta. Quem decide é o pedestal da
 * forja em que são postos.
 */
export interface Art { rows: readonly string[]; colors: Readonly<Record<string, string>> }
const art = (colors: string, ...rows: string[]): Art => {
  const list = colors.split(' ');
  return { rows, colors: Object.fromEntries(list.map((c, i) => ['oabcdwxyz'[i]!, c])) };
};

export const RAWS: Readonly<Record<string, Art>> = {
  // Três colmos cortados, com uma folha.
  bambu: art('#1e3a1c #4d8a3a #8cc152 #c8e88a #2f6a2c',
    '...oo....oo', '..obco.odco', '..obcooddo.', '..oaaoobo..', '..obcobbo..', '..obcoaao..', '..oaaobco..', '..obcobco..', '..obcoaao..', '..oaaobco..', '...oo.oo...'),
  // Uma pena que ainda arde.
  fenix: art('#6a1420 #b8321f #f0642a #f8a72c #ffe489 #ffffff',
    '........oo.', '......oodco', '.....obddco', '....obcdcbo', '...oacdcbo.', '..oacdcbo..', '..oabdcao..', '..oadbao...', '..odaao....', '.owoo......', 'owo........', 'oo.........'),
  // Cabeça, espinha e rabo.
  espinha: art('#3a4a5c #a9c4cf #ece7d6 #ffffff #5f7f98',
    '.ooo...o.o.o..oo', 'obbbo.obobobo.ob', 'obobbobobobobobb', 'obbbbbbbbbbbbbbo', 'oabbbobobobobobb', '.oaao.oaoaoao.oa', '..oo...o.o.o..oo'),
  // Um prisma com a frutinha presa dentro.
  gelo: art('#2a5686 #6fb4dc #a4daf2 #e4fbff #c8343c #ffffff',
    '.....oo....', '....owco...', '...owcbo...', '.o.ocbbo.o.', 'obooccbobco', 'ocbocdbocbo', 'ocboddaobbo', 'obaobbaobao', 'obaobaaobao', '.oooaaaooo.', '...ooooo...'),
  // Um fêmur.
  osso: art('#4a3030 #c4ae8c #f0e6cc #fffdf2',
    '.......oo..', '......occo.', '......obcoo', '......obbbo', '.....ocbaao', '....ocbaoo.', '.oooocbao..', 'occbcbao...', 'obbbbao....', 'oaobbo.....', '.oobao.....', '...oo......'),
  // Um chifre, com os anéis.
  chifre: art('#3f2418 #8f5a30 #c98a24 #f0c860 #fff6c8',
    '.........o.', '........odo', '........odo', '.......ocdo', '.......ocbo', '......ocbo.', '..oooocdbo.', '.odcocdbao.', 'odcbocbao..', 'ocbaobao...', '.obaoao....', '..oooo.....'),
  // Um galho grosso, com os anéis do corte e uma folha.
  madeira: art('#3a2016 #6e4228 #9a6238 #c88e54 #f0c88a #5f9a3a',
    '......ow...', '.....owwo..', '......oo...', '..oooobooo.', '.odbcbbcbbo', 'odddobbbcbo', 'odcdobcbbao', 'odddoaaabao', '.odoaaaaao.', '..oooooooo.'),
  // Uma crosta feia, partida, com cristal dentro.
  ametista: art('#2e1a44 #5f3591 #8d57c4 #c79af0 #f2dcff #5c5266',
    '....oo.....', '...odco.oo.', '.oocdboodo.', 'odoccbocbo.', 'ocboobabcbo', 'obaobbaobao', 'obaoabaobao', 'wwwowwwowww', 'owwwwwwwwwo', '.owwwwwwwo.', '..ooooooo..'),
  // Um ramo.
  coral: art('#6a1e34 #b03a48 #f5907c #ffd0bc #5fe0c8',
    '..o....oo..', '.oco..oddo.', '.obo.o.obo.', 'o.obocoobo.', 'coobobobo.o', 'bcobbbbo.oc', 'obbobboo.ob', '.oabbao.obo', '...obbaobo.', '...oabbao..', '...oaao....', '..ooooooo..'),
  // Um leque com a pérola.
  concha: art('#6a3050 #c2718f #f3b6c6 #ffe6ec #a8d8d0 #ffffff',
    '....ooo....', '..oocbcoo..', '.ocbcacbco.', 'ocbacacabco', 'obcacbcacbo', 'obcacbcacbo', 'oabacbcabao', '.oabaoabao.', '..oaowoao..', '...oowoo...', '....ooo....'),
  // Uma lasca com a marca acesa.
  pedra: art('#2c2936 #5c5866 #85818c #b4b0b6 #5fd6cc',
    '...oooo....', '..occcboo..', '.occbdbbbo.', '.ocbdbdbao.', 'occdbbbdaao', 'ocbbdbdbaao', 'obbbbdbbaao', 'obbbbdbaaao', 'oabaaaaaao.', '.ooooooooo.'),
  // Crosta preta com fogo por baixo.
  pyro: art('#26100f #4a211c #7a3424 #d43c14 #ff7a1c #ffe27a',
    '....oooo...', '..oobbado..', '.obbadcabo.', 'obacdwdabbo', 'oadwcaadabo', 'ocdaabacwco', 'oabbacdwdao', 'oaabcwdcabo', '.oaaacabao.', '..oooooooo.'),
  // Uma lâmina de vidro preto.
  obsidiana: art('#0d0a18 #241d3a #443a6e #7a62b8 #d8ccff',
    '......oo...', '.....odbo..', '....odcbo..', '...odcbao..', '..odcbbaao.', '..ocbbaabo.', '.ocbbaaobo.', '.obbaaocbao', 'obbaaocbaao', 'oaaaobbaao.', '.ooooooooo.'),
  // Lapidado só pela sorte.
  diamante: art('#3f6e8e #86b8cc #b8e4f4 #e8fbff #ffd9f0 #ffffff',
    '..ooooooo..', '.owcbcbdco.', 'owcobcobcdo', 'ooooooooooo', 'ocbobcbobao', '.ocbobcobo.', '..ocbobao..', '...ocbao...', '....oao....', '.....o.....'),
  // Um torrão com veio de ferrugem.
  ferro: art('#22222e #464c5e #6a7488 #a4b0c4 #b8582a #e89a5a',
    '...ooooo...', '.oocccbboo.', 'occbbdbbbao', 'ocbddwbbbao', 'obbdwdbcbao', 'obbbdbccbao', 'oabbbbcbdao', 'oaabbbdwdao', '.oaaaadaao.', '..ooooooo..'),
  // Uma pepita.
  ouro: art('#5a3410 #a8701c #dca32c #f7cf4e #fff3b0 #ffffff',
    '....ooo....', '..oocdcoo..', '.ocdwdcbco.', '.ocddcbcdco', 'obccbbcdcbo', 'obcbacbccbo', 'oabbaobbbao', '.oabbaabao.', '..ooaaaoo..', '....ooo....'),
  // Pedaços que ainda querem se juntar.
  meteorito: art('#14101e #322a44 #55496e #8a7cae #62e8d0 #e0fff6',
    '..oo....o..', '.ocbo..oco.', 'ocbao.ocbao', 'obaaodobaao', '.oaodwdoao.', '..odwwwdo..', '.oododwdoo.', 'ocbaodoocbo', 'obbaao.obao', '.oaao...oo.', '..oo.......'),
  // O que sobra de um espeto desfeito: um galho.
  espeto: art('#3a2016 #6e4228 #9a6238 #c88e54',
    '.........oo', '.......oobo', '......ocbo.', '..oo.ocbo..', '..oboobo...', '...oobao...', '...ocao....', '..ocbo.....', '.ocbo......', 'obbo.......', 'ooo........'),
  // O ouro e o rubi da lança do rei.
  rei: art('#5a3410 #a8701c #f7cf4e #fff3b0 #c8203c #ff9a9a',
    'o....o....o', 'co..oco..oc', 'bco.obo.ocb', 'obcocbcocbo', 'obbbbbbbbbo', 'obbbooobbbo', 'obbowddobbo', 'oabodddobao', 'oaabooobaao', 'ooooooooooo'),
};
