# O mundo

116 salas em 22 regiões, numa grade só: o que está em cima no mapa está mesmo em cima. Uma tela tem 48 × 24 tijolos de 8
pixels. Sala a sala: [tabelas/salas.md](tabelas/salas.md).

## Regiões

| Região | O que é | Clima |
|---|---|---|
| Village (vila e castelo) | casa dos pinguins, onde se começa | frio |
| Coast (costa gelada) | naufrágio, farol | frio, úmido |
| Reef (recife afundado) | alagado, sob a costa | água |
| Valley (vale nevado) | bonecos de neve, lobos, o lago | neve |
| Peaks (picos) | penhascos, pontes, santuários | muito frio |
| Forest (bosque) | árvores, bambu | ameno |
| Swamp (pântano) | água parada | quente e úmido |
| Ruins (ruínas) | pedra, exilados | seco, areia |
| Giants' Graveyard (ossos) | costelas gigantes | sob as ruínas |
| Volcano (vulcão) | lava | muito quente, cinza |
| Crater (cratera) | o meteoro | cinza |
| Crystal Caves (cristais) | cavernas | estável |
| Temple (templo) | a forja sob a sala do trono | estável |
| Salt Flats (salinas) | planícies brancas | seco |
| Abyss (abismo) | o fundo do mar | escuro |
| Mine (mina) | trilhos, elevador, broca | estável |
| Mushroom Woods (cogumelos) | brilho e esporos | úmido |
| Hive (colmeia) | favos, mel | quente |
| Canopy (copas) | galhos e casas nas árvores | ameno |
| Plains (planície) | moinho, observatório | ameno |
| Burnt Woods (mata queimada) | troncos pretos | quente, cinza |
| Desert (deserto) | dunas, oásis, ampulheta | muito quente, areia |

## Passagens

- **Portas** nas beiras, para os lados, para cima e para baixo. Lado sem passagem é paredão inteiro.
- **Quedas d'água** ligam salas por onde se nada.
- Na água, quem boia fica na superfície; só passa por baixo d'água quando não há outro jeito de sair (fundo, debaixo de pedra, poço fechado). Quem sobe paredes nada até uma e se agarra. Entalado, qualquer um recua e procura outro caminho.
- **Gigante em lugar apertado** (protótipo, só no sem-rosto): `stand`, em `legs`, é a altura dele de pé (10 tijolos); `tall` (6) é o mais baixo por onde passa curvado. Chão de teto baixo custa 2,4 vezes mais na conta do caminho, e ele prefere o aberto.
  Não entra onde não há volta (`free` e `loop`, em `src/nav.ts`); já preso num buraco, pula até 90 de altura só para sair. Entalado no chão, recua 0,8 s e evita aquele ponto por 25 s (`retreat`, em `src/life/body.ts`).
  Longe do jogador, usa só salas de que volta pela mesma porta; se já está numa sem saída, força a passagem (`leavesOf`, em `src/world/spots.ts`).
- Corpo morto debaixo de uma pedra desliza até a superfície aberta mais próxima, e ali para de vez.
- **Tocas** cortam caminho entre salas distantes; bichos grandes não cabem. A boca nunca fica no caminho de quem só atravessa a
  sala: está num canto sem saída, num nicho da parede, num vão debaixo do chão ou num monte na ponta de um patamar. Os bichos também
  insistem 0,45 s na boca antes de entrar, para não sumirem nela no meio de uma briga ou perseguição.
- **O mapa de pano** mostra cada sala visitada em miniatura, com o relevo de verdade (`src/world/minis.ts`, feito junto com
  `places.ts`), as cores e plantas da região e referências do lugar, como o castelo e a forja. A folha não identifica criaturas nem marca territórios de apex. Com pouco conhecido, as salas aparecem maiores. O jogador é um
  ponto vermelho de onde saem outros, clarinhos.
- No castelo, o piso sobre a corda do portão permite andar por cima e descer apontando para baixo. A decoração deixa a boca livre.
- **Ninguém some na beira:** na sala do jogador, quem sai passa o corpo aos poucos pela porta, pelo buraco ou pela toca, e quem chega
  entra do mesmo jeito. Para as regras a saída é imediata: quem está saindo só se vê, já não leva nem dá golpe; quem está chegando só
  golpeia depois de inteiro. Não se vê entrar quem chega segurando ou carregando alguém, nem quem só cabe longe da passagem.
  A troca de sala do jogador é a de sempre.
- **Esconderijos** (`SHELTERS`) são onde se dorme em segurança.
- Nada em que se sobe flutua: pende da rocha ou é planta que nasce do chão.

## Estilos de sala

`open`, `forest`, `cave`, `shaft`, `built`, `flood`, `bowl`, `ribs`, `cliff`, `temple`, `dune`, `mine`, `caps`, `comb`, `boughs`.
Céu aberto (onde chove e o vento alcança): `open`, `forest`, `bowl`, `cliff`, `dune`, `boughs`. Há salas calmas e vazias de
propósito: o mundo tem mais terra do que bicho.

## Terreno

Rocha, plataformas finas (atravessáveis por baixo), água, lava, cipós e cordas. Na beira de uma saída de baixo, a planta que sobe da outra sala segue inteira até o alto, numa só. Cada sala é gerada de forma determinada pelo
seu plano (`build.ts`) e pintada com o tema da região (`paint/themes.ts`); as cores mudam com a estação (`paint/season.ts`).
Plantas, panos e algas balançam quando alguém passa. Cada sala tem **lugares** (chão, alto, oco, porta, toca, água, fundo,
teto, lampião, beira) que os bichos usam para andar, dormir e se esconder; longe do jogador, só esses (`places.ts`,
refeito com `LUGARES=1 npm test -- places`).

## O que há no mundo

Além dos bichos: materiais, frutas (cada região as suas), lanternas, mapas, lanças esquecidas, resinas, ossos, ninhos com
ovos, fogueiras e lampiões.
