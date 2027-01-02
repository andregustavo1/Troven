# O pinguim e o movimento

Todos os números exatos estão em [tabelas/constantes.md](tabelas/constantes.md) (distâncias em pixels, tempos em segundos).

## O corpo

- Desenho aprovado: mancha preta de cauda curta que afina, sem barriga branca, cachecol vermelho, patas laranja,
  nadadeira azul-escura; olhos brancos, inteiros, sem pupila. Não redesenhar sem pedido (`src/slug.ts`).
- Corpo mole, sem quadros prontos: duas bolas a uma distância fixa, puxadas por molas para a pose do momento. É só
  desenho; quem manda é o `Player` (`src/player.ts`).
- Área que leva golpe: 27 de altura. Corpo sólido, em que se esbarra: 22. Abaixado: 13 sólido, 10 atingível. Meia largura: 8.
- Massa 1 e 4 de vida, como todo pinguim. Só o rei tem mais.
- Parado, apoia a lança no chão e descansa, mas nunca no meio de uma luta: só uns segundos depois do último golpe, dado, levado ou armado
  por perto (`PEACE`, em `src/slug.ts`). A espera entre espetos não conta como descanso. Vale para todo pinguim.
- Olha o que importa em volta (golpe, projétil, lança caída, bichos), dentro de um círculo, e descansa: a maior parte do
  tempo olha para a frente (`src/gaze.ts`).

## Andar

O raio do toque regula o passo e o nado livre. Saltos e braçadas conservam o impulso. Corre até 112,5 px/s, arranca forte (cerca de 0,2 s até o máximo) e, solto o direcional, escorrega uns 10 pixels.
Mirando o arremesso, anda mais devagar.

## Pular

- **Um pulo só**, sempre com 44 de altura, sem impulso para os lados e sem altura pelo tempo do botão. Todo pulo dá o
  mortal para a frente. Apertar até 0,12 s antes de tocar o chão vale; há uma folga ao sair de uma beira.
- O pulo comum atravessa o corpo do inimigo (os golpes dele continuam acertando). Por cima de um corpo, escorrega.
- **Segundo pulo na parede:** encostado, no ar, sobe rente a ela, uma vez até voltar ao chão. Apontando para o outro
  lado, sai para longe. Nenhuma passagem do mapa depende dele. Todo bicho que pula faz igual.
- Na parede ele se agarra e desce devagar.

## Bote

- **No chão, mesmo correndo, segurar o botão de pulo** arma o bote, em 0,35 s depois do tempo de um toque (0,13 s parado ou 0,175 s correndo); lança pesada demora mais. Soltar
  dispara rasteiro para o lado apontado ou, sem apontar, para a frente. Serve para atacar, com a lança somando o embalo, ou para fugir. Esbarra nos corpos.
- **Um toque continua sendo o pulo**, da mesma altura. Ele sai ao soltar o botão ou ao passar da beira. Soltar antes de armar também é
  só o pulo. Com o direcional para baixo ao soltar, desiste; bem para cima, pula. Um golpe recebido desfaz.
- **Não se parece com pedir paz:** o corpo se encolhe para trás, de cabeça alta, lança à frente e rabo erguido, e treme quando está pronto. Os bichos
  leem o bote apontado para eles como ataque, e o de costas como fuga. Nunca como submissão (`poised`, em `src/life/life.ts`).
- **Os outros pinguins fazem igual**, perto do jogador: de lança na mão para atacar (`POUNCE`, em `src/life/blows.ts`), e para escapar quando o perigo ainda está a
  alguma distância (`BOLT`, em `src/life/folk.ts`). Longe, a simulação só conta o golpe e um pouco mais de chão na fuga.

## Abaixar, deslize e salto do deslize

- **Abaixar:** direcional para baixo (segurar para continuar). Soltar só o levanta. Para os bichos, quem se abaixa pede paz; nada nisso arma golpe. Numa plataforma, segurar para baixo a atravessa.
- **Deslize:** diagonal para baixo. Sai a 280, dura 0,38 s, esbarra nos corpos; só se repete depois de 0,95 s.
- **Salto do deslize:** pular no meio dele (após 0,18 s). É o salto mais longo, mais baixo (32) e quase não freia no ar.
  Virar para trás corta o embalo e dá um pulo comum.

## O que pesa no movimento

- **A densidade da lança:** cada ponto acima de 1 tira 16% de corrida, altura do pulo e deslize (abaixo, dá).
  Arremessada, o peso sai até ele pegá-la de volta.
- **Fome e ferida:** tiram velocidade e rapidez, nunca a altura do pulo (ver [ecologia.md](ecologia.md)).
- **Levar alguém ou algo pesado.**

## Cipós, tocas e água

- Pulando perto de um cipó ou corda ele se agarra sozinho (menos apontando para baixo); de um para outro, gruda.
  Sobe a 92 e desce a 112. A planta que passa de uma sala a outra é a mesma nas duas.
- Tocas: só de propósito. Encostado na boca (8 pixels), é preciso insistir contra ela por 0,45 s, ou bater nela, soltar e bater de novo em até 0,8 s; esbarrar de passagem não entra. Parado bem na entrada, segurar para cima 0,45 s também vale; para baixo, não. Agarrado
  num cipó ao lado da boca, é só apontar para ela. Ao sair de uma, só se volta
  soltando o direcional ou se afastando. Cortam caminho por dentro da terra. Grandes não cabem.
- **Nadar:** fôlego de 17 s; debaixo d'água o direcional manda em todas as direções, com braçadas; acabado o ar, afoga.
  A uva-d'água devolve o fôlego.

## Dormir e acordar

Não há botão de dormir. Parado 3 s, o corpo sara bem mais depressa (um corpo inteiro em 160 s, contra 420 em
movimento). Acordando depois de morrer, leva um instante (1,6 s) para responder.
