# Tempo e calamidades

Clima por região e durações: [tabelas/constantes.md](tabelas/constantes.md). O céu é uma função da semente do mundo e do
instante: o mesmo mundo tem sempre o mesmo tempo (`src/world/sky.ts`).

## Relógio e calendário

- Um dia dura **780 s** (13 min) de jogo. O mundo começa de manhã.
- **Ano de 12 dias**, quatro estações de 3: degelo (`thaw`), verão (`warm`), queda (`fall`) e inverno fundo (`deep`).
- O sol nasce entre 4,9 h e 7,5 h e se põe entre 17,3 h e 19,9 h (dias curtos no inverno).
- Fases: amanhecer, dia, entardecer, noite. Lua de 3,9 dias; cheia ilumina a noite.
- **Hora de cada um** (`clock.ts`): híbridos (a maioria, cada indivíduo pendendo para um lado, em cochilos), do dia, da
  noite e do entardecer. Fome e susto passam por cima.

## O tempo

Frentes úmidas e rajadas atravessam o mundo de um lado ao outro, e há ondas de calor e frio de dias.

| Tempo | Quando | Efeito |
|---|---|---|
| limpo, nublado | | escurece um pouco |
| chuva, neve | frente úmida (neve se frio) | turva 10%, molha, mato cresce |
| tempestade, nevasca | com rajada forte | turva 25% / 45%, raios, frio |
| neblina | úmido, sem vento, sol baixo | turva 50%; camuflados e emboscadores animam |
| cinza, areia | vulcões, ruínas, deserto, salinas | turva 30% |

Debaixo da terra não chove. O que cai do céu, o frio e o calor fazem os bichos buscar abrigo e gastar mais.

## Céu especial

- **Aurora:** noites escuras de regiões frias. **Chuva de estrelas:** 15% das noites. **Relâmpagos** nas tempestades.

## Calamidades

### Tempestade de raios
Numa tempestade forte, de 9 em 9 a 35 s um raio procura o alto a céu aberto, ou quem está lá com a arma erguida. O ar
estala 1,15 s antes no ponto. Fere bastante (5), queima o mato em volta e assusta todos.

### Terremoto
36% dos dias têm um (não o primeiro), com força e epicentro sorteados, e dois abalos menores 38 s e 95 s depois. A tela
treme, pedras se soltam dos tetos (com um rangido 0,6 s antes) e quem está pendurado pode cair.

### Eclipse
Em parte (56%) das luas novas, perto do meio-dia: o dia vira noite por um instante, vermelho, e esfria.

### Cheia e seca
A água sobe e desce com a chuva acumulada, o degelo e o calor: acima de 1,5 é cheia, abaixo de −1 é seca (10 pixels por
ponto). Costa, recife e abismo ainda têm maré pela lua. Na seca o mato quase para.

### Frio e calor
Cada espécie aguenta os calores das regiões de onde é, com folga. Fora disso, gasta mais, se abriga ou migra.

## Presságios

Os bichos sentem antes e mudam o que fazem: o tremor com cerca de 40 s de antecedência, a tempestade 55 s, a nevasca 60 s,
o eclipse 70 s e a cheia 0,3 dia (quase 4 min).

## O que acorda os apex de catástrofe

| Apex | Acorda com |
|---|---|
| Leviathan | cheia alta no mar |
| Worm | terremoto, ou tempestade de areia forte à noite |
| Tower | neblina densa ou tempestade forte |
| Eclipse | eclipse |
| Blind Knot | noite de lua nova ou de tempo muito ruim |
