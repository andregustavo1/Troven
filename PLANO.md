# Plano do jogo novo

O que está decidido para o próximo patch, que entra **inteiro de uma vez**. Nada daqui está no jogo ainda.
"Decidido" veio do usuário; "sugestão" ainda não foi aprovada; não tratar uma como a outra.

## Decidido

### Jogo
- Exploração, lutas difíceis e criação de lanças, as três ligadas.
- Morte e renascimento: não pensar nisso ainda.

### Lança
- Três partes: **cabo** (peso), **ponta** e **alma** (habilidade).
- Sem tiers. A lança tem alma ou não tem, e cada alma tem a sua utilidade.
- Cada material tem o seu cabo e a sua ponta, com desenho próprio, e dá para misturar o cabo de um com a ponta de outro.
- **Só o material do cabo define a densidade**, e ela é sempre a mesma para aquele material. Não há versão leve, média e
  pesada do mesmo material. A ponta não pesa.
- **Um material para cada densidade, de 0,7 a 1,5, de 0,05 em 0,05** (17). 1,0 é a lança de hoje.
- Materiais do usuário: diamante, ametista, cristal de gelo, pyro ore (minério de fogo) e pena de fênix; mais os nove
  aprovados: bambu, espinha de peixe, osso, madeira, coral, pedra, obsidiana, ferro e meteorito; e chifre, concha e
  ouro. O peso de cada um, aprovado, está na tabela do fim.
- O material só muda o peso e o desenho. Queimar, congelar e qualquer outro poder é só da alma.
- As lanças são a parte principal do jogo: precisam parecer vivas e contar uma história. A régua é a lança do lobo
  vermelho do jogo antigo (`common` em `src/skins.ts`, commit `301684a`). Os cabos do primeiro conceito foram aprovados,
  com pedido de mais detalhes; as pontas foram recusadas por serem genéricas.
- Com a lança arremessada, o pinguim fica sem o peso dela até pegá-la de volta.
- A ponta, por enquanto, é só o desenho. A ideia original, para depois: ela define um dos multiplicadores de dano.
- Materiais raros caem de chefes difíceis.

### Densidade
- Multiplica o dano e a espera entre ataques.
- Quanto mais densa: carga do arremesso mais lenta, espeto que demora mais para sair, bote que arma mais devagar.
- Mexe também no movimento, de leve e na proporção: corrida, pulo um pouco mais curto, deslize e bote um pouco menos
  longe. Com a leve, o contrário. A 1,5 não pode ficar pesada demais: só o bastante para sentir.

### Forja
- Fica no centro da sala de um templo, e é onde se cria tudo.
- Três pedestais (cabo, ponta, alma), sem menu: cada peça é posta com a mão, e bater na forja termina a lança.
- **As especificações da lança (dano, densidade) só aparecem dentro do templo**, num lugar próprio para examinar a arma.
  No resto do jogo não aparece número nenhum.
- Templo escolhido: **o último fogo** (`plano/templo-1.png`, feito por `plano/templo.py`): a bacia dentro de um sol de
  pedra, a bigorna na frente e, ao lado, a balança e a laje que examinam a lança. Os outros dois conceitos ficaram de fora.
- **O fogo começa apagado** e só acende quando se põe algo nele. Reage ao material e, principalmente, à alma.
- O fogo, aprovado como desenhado (`plano/fogo-*.png`):
  - o cabo e a ponta ficam nos pedestais, e sulcos no chão levam a cor deles até a bacia; só a alma vai dentro do fogo;
  - a chama tem a cor do material e solta algo dele (folhas, bolhas, flocos, faíscas); o leve queima alto e nervoso, o
    denso, baixo e largo, e assim se vê o peso sem número;
  - a alma toma a chama inteira: muda a forma, o movimento e a luz da sala; o material fica só na borda;
  - pinos do aro: os da esquerda acendem com o cabo, os da direita com a ponta, e os raios do sol, com a alma;
  - as seis almas do desenho (fogo, gelo, raio, vento, sombra, vida) são só exemplo.
- Para desmontar, gasta-se uma **resina** na forja, e todas as peças voltam.

### Bolsa e mão
- Bolsa pequena na coxa do pinguim, com 7 espaços, mais 1 item na mão.
- Desenho: a de couro com fivela, aprovada no tamanho maior (`plano/bolsa.png`).
- Aberta: fila de 7 espaços no alto da tela, com a mão separada, num círculo dourado (conceito 2).
- Um botão pequeno com o desenho da bolsa a abre e fecha; ela também fecha ao atacar. O jogo não pausa.
- Tocar num espaço põe o item na mão, e o que estava nela volta para a bolsa. Tocar no círculo dourado volta para a lança.
- Qualquer item vai na mão: consumível, material ou a lança.
- Com a mão ocupada, a lança vai para as costas: só uma, sem gastar espaço da bolsa.

### Inimigos
- Parecem vivos: seguem com os olhos e a cabeça, reagem à lança, sentem dor e têm partes com vida própria. Perna atacada
  manca, asa atacada não voa direito, cabeça muito atacada atordoa. Regras gerais e tabela de partes em `INIMIGOS.md`; o
  boneco de neve do protótipo já segue todas.

### Mundo vivo
- O jogo é vivo, variado e com acaso: o mundo não precisa do pinguim para reagir.
- Os inimigos não são só inimigos: têm cérebro. Podem atacar uns aos outros, mas sempre por um motivo.
- Indivíduos da mesma espécie variam: tamanho, vida, força.

## Em aberto
- [ ] Como o mundo vive. Sugestões, ainda sem resposta do usuário:
      - necessidades (fome, medo, cansaço, território, filhote) como motivo de tudo, inclusive das brigas entre eles;
      - memória: cada um lembra do que o pinguim lhe fez, e pode temer, guardar rancor ou tolerar;
      - a vida segue nos lugares em que o pinguim não está, e deixa rastros;
      - um perigo do mundo que obriga todos a se abrigar, até rivais juntos;
      - temperamento além do tamanho, visível no corpo; quem sobrevive ganha cicatriz, cresce e pode virar chefe;
      - materiais das lanças vindos da vida deles (ninho, carcaça, coleção), e não só de matar.
      Primeiro passo sugerido: poucas criaturas na tela do protótipo, vivendo sem ligar para o pinguim.
- [ ] Confirmar as 17 lanças com a ponta mais fina e o cabo mais comprido, como o usuário pediu (enviadas). O desenho em si,
      ele achou incrível.
- [ ] O que a pedra mostra. Nos conceitos, por sugestão: densidade, dano e espera entre espetos, com ícone e número. Hoje
      dano e densidade seriam sempre o mesmo número; só ficam diferentes quando a ponta tiver o multiplicador dela.
- [ ] Quais almas existem, o que fazem e como se enchem. O usuário não gostou de só o parry encher. Sugestão: cada
      alma se enche de um jeito (parry perfeito, velocidade, ponto fraco, tempo no ar).
- [ ] De onde vêm os materiais e a resina.
- [ ] O mundo. Ideias dadas: a maré que sobe e desce, o último fogo, os gigantes adormecidos.
- [ ] Quais inimigos e chefes existem.
- [ ] O parry, pouco usado: já virou sempre perfeito, na animação inteira (0,35 s); ver se bastou. Desviar rende 0,7 s
      livres, e ele, 0,5 s. Ideias: devolver a força do golpe no
      próximo acerto; uma alma que se enche com ele.

## Desenho das lanças (gostou; falta confirmar o tamanho)

`plano/lancas.ts` tem os cabos e as pontas, prontos para o jogo: `python3 plano/folha.py [pasta]` gera as folhas e a animação.

- Toda ponta tem silhueta só dela, amarração, borda iluminada e uma parte que se mexe ou acende.
- Pontas desenhadas por forma: iguais dos dois lados em qualquer ângulo e todas do mesmo comprimento, para não mudar o alcance.
- Pontas finas: de 8 a 12 pixels de largura. `slim`, em cada uma, aperta as laterais sem mexer no miolo.
- Cabo 7 pixels mais comprido, só para trás: a lança vai a 41, e a ponta fica no mesmo lugar, então o alcance não muda. No
  patch, conferir as poses de correr, deslizar e abaixar, para o cabo não entrar no chão, e subir a lança apoiada.
- O que pende (fita, anzol, dente, estandarte) cai sempre para baixo, em qualquer direção da lança.

| Material | História | O que tem vida |
|---|---|---|
| Bambu | Cortada verde, endurecida no fogo. Ainda brota | as folhas balançam |
| Pena de fênix | Caiu acesa e nunca apagou | arde e solta brasas |
| Espinha de peixe | Um espadarte; o anzol de quem o perdeu continua nele | o anzol balança |
| Cristal de gelo | Congelou num inverno só, com uma frutinha dentro | brilho e flocos caindo |
| Osso | Mandíbula de um lobo velho: o que ela morde, não solta | três brasas em sequência |
| Chifre | Do líder da manada; o ouro foi presente, a crina é dele | a crina se mexe |
| Madeira | A primeira, feita à faca, com um pedaço do cachecol | a fita e as folhas balançam |
| Ametista | Pedra feia por fora; partiu-se, e a cor estava dentro | cada cristal acende na sua vez |
| Coral | Um recife inteiro; a anêmona ainda sente a maré | a anêmona se mexe, sobem bolhas |
| Concha | O caracol aponta, o leque guarda uma pérola | um brilho percorre o caracol |
| Pedra | Lasca de uma pedra antiga; a marca ainda acende | três marcas acendem rumo à ponta |
| Pyro ore | Nunca esfriou; o fogo corre por baixo da crosta | o fogo pulsa e solta faíscas |
| Obsidiana | Vidro de vulcão, lascado para um rei que ninguém lembra | um brilho corre pelo fio |
| Diamante | A pedra de uma coroa; quem a usava caiu, ela não | cintila |
| Ferro | Todas as guerras; partiu uma vez, e a emenda é de ouro | o estandarte rasgado balança |
| Ouro | O sol do templo; de vez em quando, o olho pisca | o olho de rubi pisca |
| Meteorito | Caiu em pedaços, e eles ainda querem se juntar | os pedaços flutuam em volta do núcleo |

## Sugestões de números, para testar

| Densidade | Material | Dano | Entre espetos | Carga cheia | Armar o bote | Movimento |
|---|---|---|---|---|---|---|
| 0,70 | Bambu | ×0,70 | 0,35 s | 0,35 s | 0,25 s | ×1,05 |
| 0,75 | Pena de fênix | ×0,75 | 0,38 s | 0,38 s | 0,26 s | ×1,04 |
| 0,80 | Espinha de peixe | ×0,80 | 0,40 s | 0,40 s | 0,28 s | ×1,03 |
| 0,85 | Cristal de gelo | ×0,85 | 0,43 s | 0,43 s | 0,30 s | ×1,02 |
| 0,90 | Osso | ×0,90 | 0,45 s | 0,45 s | 0,32 s | ×1,02 |
| 0,95 | Chifre | ×0,95 | 0,48 s | 0,48 s | 0,33 s | ×1,01 |
| 1,00 | Madeira | ×1,00 | 0,50 s | 0,50 s | 0,35 s | ×1,00 |
| 1,05 | Ametista | ×1,05 | 0,53 s | 0,53 s | 0,37 s | ×0,99 |
| 1,10 | Coral | ×1,10 | 0,55 s | 0,55 s | 0,39 s | ×0,98 |
| 1,15 | Concha | ×1,15 | 0,58 s | 0,58 s | 0,40 s | ×0,98 |
| 1,20 | Pedra | ×1,20 | 0,60 s | 0,60 s | 0,42 s | ×0,97 |
| 1,25 | Pyro ore | ×1,25 | 0,63 s | 0,63 s | 0,44 s | ×0,96 |
| 1,30 | Obsidiana | ×1,30 | 0,65 s | 0,65 s | 0,46 s | ×0,95 |
| 1,35 | Diamante | ×1,35 | 0,68 s | 0,68 s | 0,47 s | ×0,94 |
| 1,40 | Ferro | ×1,40 | 0,70 s | 0,70 s | 0,49 s | ×0,94 |
| 1,45 | Ouro | ×1,45 | 0,73 s | 0,73 s | 0,51 s | ×0,93 |
| 1,50 | Meteorito | ×1,50 | 0,75 s | 0,75 s | 0,53 s | ×0,92 |

Movimento: 1 − (densidade − 1) × 0,16, sobre a velocidade de correr, a altura do pulo, o deslize e o bote.
