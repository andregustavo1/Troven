# Troven: documentação completa

> Montado de `docs/`, `ECOSSISTEMA.md` e `INIMIGOS.md` por `tests/docs.test.ts`. Não editar à mão: `DOCS=1 npm test -- docs`.

**Contém o jogo inteiro, segredos inclusive (no fim): ler é estragar a descoberta.**

- [O jogo](#docs-jogo)
- [O pinguim e o movimento](#docs-pinguim)
- [Combate](#docs-combate)
- [Lanças e itens](#docs-lancas-e-itens)
- [Criaturas](#docs-criaturas)
- [Como os bichos pensam](#docs-comportamento)
- [Ecologia](#docs-ecologia)
- [O mundo](#docs-mundo)
- [Tempo e calamidades](#docs-tempo-e-calamidades)
- [Tela, desenho e som](#docs-arte-e-som)
- [Técnica](#docs-tecnico)
- [Espécies](#docs-tabelas-especies)
- [Golpes](#docs-tabelas-golpes)
- [Temperamento, reprodução e movimento](#docs-tabelas-temperamento)
- [População](#docs-tabelas-populacao)
- [Materiais](#docs-tabelas-materiais)
- [Frutas](#docs-tabelas-frutas)
- [Salas](#docs-tabelas-salas)
- [Constantes](#docs-tabelas-constantes)
- [Inimigos vivos](#inimigos)
- [O ecossistema de Troven](#ecossistema)
- [Segredos](#docs-segredos)
- [Segredos em números](#docs-tabelas-segredos)

---

<a id="docs-jogo"></a>

## O jogo

Troven é um jogo 2D em pixel art (TypeScript, canvas 2D, Vite), jogado como PWA no iPhone, só com o celular deitado.
O protagonista é um slugpenguin. Ele nasce na vila dos pinguins, sem lança, num mundo que anda sozinho: junta materiais,
faz a lança na forja do templo e descobre o resto andando. Não há missão, roteiro, barra de vida nem tutorial.

Os princípios:

- **Nada é roteirizado.** As situações nascem de comportamento, necessidade e relação entre os bichos.
- **O jogador é só mais um animal.** Mesma fome, mesmo dano, mesmo peso, e nenhuma cabeça sabe quem ele é.
- **Ninguém lê o que o outro tem por dentro.** Cada um decide pelo que vê, ouve e lembra.
- **Difícil e mecânico.** Golpes, tempos e recomeços não são facilitados.
- **Todo texto do jogo é em inglês.** Na tela, ícones em vez de palavras (exceto as frases da coleção) e nenhum número (exceções: a balança do templo e a pausa, que mostra num canto, apagado, o número da versão).

### Controles

| | iPhone | Computador |
|---|---|---|
| Andar e mirar | direcional fixo à esquerda | A D W S / setas |
| Pular, abaixar, deslizar | botão da seta | espaço |
| Bote | parado ou correndo, segurar o botão da seta e soltar | segurar espaço |
| Ação (o desenho diz o que fará) | botão do meio | J / F |
| Secundário | botão da lança com a seta | K / G |
| Bolsa | botão no alto | E abre, 1–7 trocam com a mão, Q devolve a lança à mão |
| Pausa | botão no alto | P ou Esc (M tira o som) |

Os botões e ícones são claros sobre fundo escuro e cinza-escuros sobre fundo claro (`src/contrast.ts`). A bolsa tem borda escura em qualquer fundo.
Com o mapa aberto, só o botão de ação aparece, por cima dele, para fechá-lo.

Os 2 pixels centrais do direcional dão repouso. Daí até a borda, a velocidade cresce continuamente. Dentro de 22,5° da vertical ele mira sem andar. O teclado mantém a velocidade máxima.
Cada toque na metade direita vale para o botão mais próximo. Uma ligação ou troca de app zera todos os toques.

#### Botão de ação

O que ele faz depende do que há na mão e em volta, e o ícone mostra: **espetar ou arremessar** (lança na mão),
**pegar**, **arrancar um pedaço** de um cadáver, **comer** (toque) ou **dar** (segurar diante de alguém), **pôr na forja
e bater**, **abrir o mapa**, **subir na montaria** e, sem nada por perto, o **"nutt"** (espera de meio segundo).
Segurando o "nutt" com o direcional, junta-se um gesto: para cima ameaça, para baixo pede paz, para o lado aponta. Gesto e voz juntos dão só um círculo. Um toque durante a fuga pode dar o alerta, e logo depois de apanhar pode pedir ajuda.

#### Botão secundário

Um toque guarda a lança nas costas, traz de volta ou põe na bolsa o item da mão. Segurar 0,4 s larga no chão o que
está na mão (comida segue a mesma regra). O parry, que morava nele, está fora do jogo por enquanto.

### A tela

A imagem tem cerca de 180 pixels do jogo no menor lado, sempre em escala inteira. A câmera segue o pinguim, adiantada
para onde ele corre; parado, segurar para cima ou para baixo espia; diante da forja e de bichos enormes, ela sobe. Do
lado sem passagem há um paredão, e a câmera passa um pouco da beira. Com o celular em pé o jogo para e mostra um
celular girando. Passar de sala escurece a tela por um instante; os golpes certeiros dão uma pausa curta e um tranco.

### Morrer

Morrendo, tudo o que ele levava fica no lugar, e ficam os ossos. A tela se fecha em volta dele e o **mesmo** indivíduo
acorda num canto seguro do território de pinguins conhecido a menos salas dali (vila ou acampamento). O mundo não
volta atrás: quem ele matou continua morto.

### Pausa

Para o jogo inteiro. Há cinco botões para voltar, mudar o som, ver estatísticas, abrir a nuvem e começar um mundo novo.

- **Estatísticas:** tempo jogado, vida mais longa, dia do mundo, mortes, criaturas vistas, mortas, almas, amigos,
  salas e regiões conhecidas, distância, tempo montado, espetos, arremessos, acertos, forjas, pulos, refeições,
  presentes e "nutts"; quem já o matou; e uma página de rostos, apagados para quem ainda não foi visto. Uma criatura só
  conta como vista de perto, com luz. Sem palavras nem nomes.
- **Nuvem:** ver tecnico.md. **Mundo novo:** pede confirmação; vale em todos os aparelhos.

### Diário dos Deuses

Depois de encontrado, o livro fica junto da bolsa. Toque para abrir ou fechar. Arraste ou toque nos cantos inferiores para mudar de dia. A fita salta entre dias dourados. No teclado, use B, as setas e Enter. O mundo continua correndo.

Cada folha conta os vivos, os nascimentos e as mortes. Até quatro gravuras contam o que aconteceu. Um brilho discreto anuncia um grande acontecimento. A silhueta guarda o nome de quem ainda não foi visto, salvo quando a espécie se extingue. Um traço indica uma conta que o mundo antigo já não guardava.

Na tela da nuvem, **Copy** copia o registro técnico sem o exibir.

### Guardar

O mundo fica no aparelho: a cada 40 s num momento calmo, na pausa e sempre que o jogo sai da tela.

---

<a id="docs-pinguim"></a>

## O pinguim e o movimento

Todos os números exatos estão em tabelas/constantes.md (distâncias em pixels, tempos em segundos).

### O corpo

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

### Andar

O raio do toque regula o passo e o nado livre. Saltos e braçadas conservam o impulso. Corre até 112,5 px/s, arranca forte (cerca de 0,2 s até o máximo) e, solto o direcional, escorrega uns 10 pixels.
Mirando o arremesso, anda mais devagar.

### Pular

- **Um pulo só**, sempre com 44 de altura, sem impulso para os lados e sem altura pelo tempo do botão. Todo pulo dá o
  mortal para a frente. Apertar até 0,12 s antes de tocar o chão vale; há uma folga ao sair de uma beira.
- O pulo comum atravessa o corpo do inimigo (os golpes dele continuam acertando). Por cima de um corpo, escorrega.
- **Segundo pulo na parede:** encostado, no ar, sobe rente a ela, uma vez até voltar ao chão. Apontando para o outro
  lado, sai para longe. Nenhuma passagem do mapa depende dele. Todo bicho que pula faz igual.
- Na parede ele se agarra e desce devagar.

### Bote

- **No chão, mesmo correndo, segurar o botão de pulo** arma o bote, em 0,35 s depois do tempo de um toque (0,13 s parado ou 0,175 s correndo); lança pesada demora mais. Soltar
  dispara rasteiro para o lado apontado ou, sem apontar, para a frente. Serve para atacar, com a lança somando o embalo, ou para fugir. Esbarra nos corpos.
- **Um toque continua sendo o pulo**, da mesma altura. Ele sai ao soltar o botão ou ao passar da beira. Soltar antes de armar também é
  só o pulo. Com o direcional para baixo ao soltar, desiste; bem para cima, pula. Um golpe recebido desfaz.
- **Não se parece com pedir paz:** o corpo se encolhe para trás, de cabeça alta, lança à frente e rabo erguido, e treme quando está pronto. Os bichos
  leem o bote apontado para eles como ataque, e o de costas como fuga. Nunca como submissão (`poised`, em `src/life/life.ts`).
- **Os outros pinguins fazem igual**, perto do jogador: de lança na mão para atacar (`POUNCE`, em `src/life/blows.ts`), e para escapar quando o perigo ainda está a
  alguma distância (`BOLT`, em `src/life/folk.ts`). Longe, a simulação só conta o golpe e um pouco mais de chão na fuga.

### Abaixar, deslize e salto do deslize

- **Abaixar:** direcional para baixo (segurar para continuar). Soltar só o levanta. Para os bichos, quem se abaixa pede paz; nada nisso arma golpe. Numa plataforma, segurar para baixo a atravessa.
- **Deslize:** diagonal para baixo. Sai a 280, dura 0,38 s, esbarra nos corpos; só se repete depois de 0,95 s.
- **Salto do deslize:** pular no meio dele (após 0,18 s). É o salto mais longo, mais baixo (32) e quase não freia no ar.
  Virar para trás corta o embalo e dá um pulo comum.

### O que pesa no movimento

- **A densidade da lança:** cada ponto acima de 1 tira 16% de corrida, altura do pulo e deslize (abaixo, dá).
  Arremessada, o peso sai até ele pegá-la de volta.
- **Fome e ferida:** tiram velocidade e rapidez, nunca a altura do pulo (ver ecologia.md).
- **Levar alguém ou algo pesado.**

### Cipós, tocas e água

- Pulando perto de um cipó ou corda ele se agarra sozinho (menos apontando para baixo); de um para outro, gruda.
  Sobe a 92 e desce a 112. A planta que passa de uma sala a outra é a mesma nas duas.
- Tocas: só de propósito. Encostado na boca (8 pixels), é preciso insistir contra ela por 0,45 s, ou bater nela, soltar e bater de novo em até 0,8 s; esbarrar de passagem não entra. Parado bem na entrada, segurar para cima 0,45 s também vale; para baixo, não. Agarrado
  num cipó ao lado da boca, é só apontar para ela. Ao sair de uma, só se volta
  soltando o direcional ou se afastando. Cortam caminho por dentro da terra. Grandes não cabem.
- **Nadar:** fôlego de 17 s; debaixo d'água o direcional manda em todas as direções, com braçadas; acabado o ar, afoga.
  A uva-d'água devolve o fôlego.

### Dormir e acordar

Não há botão de dormir. Parado 3 s, o corpo sara bem mais depressa (um corpo inteiro em 160 s, contra 420 em
movimento). Acordando depois de morrer, leva um instante (1,6 s) para responder.

---

<a id="docs-combate"></a>

## Combate

Golpes de cada espécie: tabelas/golpes.md. Constantes: tabelas/constantes.md.

### A lança

Empunhada por uma nadadeira só, recuada. Mede 34 (7 a mais de cabo atrás, que não muda o alcance).

- **Espeto** (toque): 16 direções, na última apontada mesmo com o direcional solto. Dura 0,2 s e machuca entre 0,03 e
  0,13 s, avançando 15. O golpe acerta até o pixel em que a ponta aparece. De pé no chão, para baixo sai em diagonal e a
  ponta finca um pouco no chão.
- **Espera** entre um espeto e outro: 0,7 s × densidade do cabo; fome e ferida a alongam.
- **Arremesso** (segurar e soltar): até 0,15 s é toque; a força cresce até 0,5 s × densidade, sem degraus, e a maior
  parte da velocidade vem no fim da carga (170 a 430). Acerta só com a ponta, cai em arco e fica onde cair. Depois de
  bater em algo já dá para pegá-la no ar, enquanto cai; antes, não. O contorno claro avisa.
- A lança apoiada ao lado do bico é só uma pose de parado.

### Dano

`1 × (1 + velocidade de encontro ÷ 225) × 1,5 no ponto fraco × densidade do cabo × bônus de peso × classe`

O bônus vai de 1 até 1,08 acima do peso comum. A classe vale 1 para a comum e 2 para a lendária. A ponta só altera o efeito do impacto.

A velocidade de encontro soma o embalo de quem bate e de quem leva na direção do golpe, na hora do acerto; afastando-se
vale só a base. O arremesso soma a força da carga. Força e fome de quem bate também entram. Referências com a lança de
densidade 1: parado 1; correndo 1,5; deslizando até 2,1; arremesso no máximo 2,9; no ponto fraco, caindo
sobre a cabeça, 4,1 no espeto e 6,5 no arremesso. **Nenhum número aparece:** o peso se sente na pausa do golpe, no
tranco, nas faíscas e no som.

### Onde se acerta

- A área de acerto de um bicho é o **desenho dele** naquele instante, com o contorno: cada ponto pintado pertence à cabeça, ao corpo, à cauda, a uma perna, asa ou ao que for, e nada fora do desenho conta (`src/life/mold.ts`).
  Faíscas soltas e o que se leva na mão não são corpo. Vale para a lança, mordidas, investidas, caudadas e projéteis. Os pinguins usam a área aprovada deles, da altura do desenho.
- A mordida usa a boca desenhada, e pega a parte mais próxima dela.
- A pisada acerta também quem nada aos pés de quem pisa. Quem erra o mesmo golpe várias vezes seguidas passa a preferir outro.

### Curvado num teto baixo

Só o sem-rosto, por enquanto (`duck`, em `src/life/actor.ts`). Curva-se de 0 a 1, conforme o vão, antes de chegar ao teto. Todo curvado, anda a 38% do passo, raspa as costas na pedra e solta pó.
Não investe nem bate no chão, descansa até 1,7 vez mais depois de um golpe e escapa menos das mordidas. A área de acerto acompanha o desenho, então a cabeça fica baixa. Não se confunde com a submissão: para os outros, ele não está se rendendo.

### Ponto fraco, partes e tontura

- Cada bicho define o seu ponto fraco (na maioria, a cabeça). Onde as zonas se sobrepõem, vale o ponto fraco.
- Todo golpe tira vida do corpo e, na mesma medida, da parte atingida. Uma parte fica **ferida** (metade) ou
  **quebrada**; nenhum golpe sozinho quebra uma. Quebrar troca o perigo, não acaba com ele. Regras por parte em
  `INIMIGOS.md`. Parte quebrada não volta (menos a dos pinguins); cauda e chifre ficam menores para sempre.
- Pancadas seguidas na cabeça atordoam (0,8 s), e cada vez é preciso 1,6 × mais. Três estrelas em volta da cabeça.
- A dor faz recuar quem está livre, mas nunca interrompe um golpe. Só a tontura (e o parry, se voltar) interrompem.

### Os golpes dos bichos

- **Aviso:** todo golpe é anunciado pela pose, que aparece inteira logo no começo, com duração sorteada de 0,45 a 0,7 s
  reais. Não há brilho nem outro sinal da hora.
- O jogo anda a 92% do tempo real; avisos e janela do parry são em tempo real.
- Quanto um golpe tira entre bichos: força, tamanho, fome e o estado da parte com que batem. Couro, pena e escama deixam
  passar 40% de dentes e garras (lança passa inteira); a casca deixa passar 35% até quebrar; escapar por pouco leva
  só um raspão (22%).
- **Projéteis** (brasa, chama, raio, água, pedra, espinho, goma, anel, geada, luar, pó, semente) voam, pesam e acabam
  cada um do seu jeito, e acertam quem estiver no caminho, seja quem for.
- **Tremor, raio e pedra solta** também ferem todos (ver tempo-e-calamidades.md).

### Peso e corpos

Todo corpo tem massa; a trombada divide o embalo. Golpes pesados desarmam. Agarrar criaturas está desligado para todos
(`HOLDING.on`, em `src/life/grip.ts`); montar usa outro laço e continua.

### Parry (fora do jogo)

O código fica em `src/combat.ts`, e as regras voltam se ele voltar: lança girando por 0,35 s, todo parry perfeito, sem
bloqueio comum; atordoa 0,5 s e zera o ataque sem tirar vida; erro espera 0,5 s.

### Ferida, fraqueza e morte

Ninguém tem barra de vida. O que se vê: cortes e arranhões no corpo (sem sangue pingando), fisgadas, gemido, mancar,
pálpebra pesada; com menos de 64% de vida o corpo já começa a se curvar, cambalear e parar para respirar, e evita
brigas. Fome tem outro jeito: corpo fino, costelas, cor sem viço, barriga que ronca, tremor. Predadores e amigos leem os
mesmos sinais. A briga direta é vida ou morte na cabeça deles: a maioria acaba em morte, poucas em fuga ou rendição.
Avisar e ameaçar ainda não é brigar.

---

<a id="docs-lancas-e-itens"></a>

## Lanças e itens

Materiais e onde se acham: tabelas/materiais.md. Frutas: tabelas/frutas.md.

### A lança

O cabo define peso e ritmo. Uma ponta de corte quebra partes mais depressa. Esmagar facilita a tontura e dá mais impulso. Fisgar prende a arma no arremesso e atrasa o alvo. Vale também para os outros pinguins.

Os 17 materiais comuns podem ser combinados entre si. Uma lança lendária exige duas peças lendárias, um cabo e uma ponta de qualquer origem. Tem mais alcance e dá o dobro do dano no mesmo peso. A arma de um rei pode ser refeita com as peças dele.

### Materiais

Nascem cada um no seu habitat ou caem de criaturas (ninho, troca, carcaça). Chifre e espinha só vêm do corpo de quem os
tem; a pena de fênix, dela e do ninho. A terra repõe devagar o que levaram, a cada 0,65 dia, longe do jogador. Há salas vazias e até duas peças naturais por sala. Nenhum material nasce no templo.

### A forja

Sob a sala do trono, sem menu, tudo é feito com o botão de ação, diante do lugar certo.

1. Com o material na mão, põe-se no pedestal da **esquerda (cabo)** ou da **direita (ponta)**. De mão vazia, tira-se de volta.
2. Com os dois, o fogo acende, e **três batidas** de mão vazia fazem a lança.
3. De mão vazia se pega a lança pronta (a que ele já trazia fica no fogo). Também se pode devolver a própria lança ao fogo.
4. A resina desmonta uma lança comum. Para uma lendária, use âmbar. As duas peças voltam aos pedestais.

O que fica na forja é guardado com o mundo.

A chama tem a cor do cabo por fora e da ponta por dentro, e solta algo de cada um; material leve queima alto e nervoso,
denso queima baixo e largo. A **balança e a laje** ao lado são o único lugar (fora da pausa) com números: densidade,
dano de um espeto correndo e a espera entre espetos.

### Almas

Cada predador apex, e o rei dos pinguins, deixa ao morrer a sua: uma só de cada, o rosto dele dentro de uma chama da sua
cor. Ela desce até um lugar alcançável. Com a alma na mão, use o botão de ação. Um golpe interrompe a cena sem gastar a alma. A coleção e a escolha sobrevivem à morte até começar outro mundo.

O quadrado ao lado da bolsa abre a coleção. Toque numa alma para acender ou apagar. As três primeiras acendem sozinhas. Com três acesas, apague uma antes de escolher a próxima. A borda colorida e a chama mostram quais estão ativas. As outras ficam em brasa. A frase em inglês dá só o clima.

As setas no rodapé mudam de página. No meio, as três posições mostram a escolha inteira. Dá para apagar uma ali mesmo. Durante uma luta ou perseguição aparecem cadeados. A troca volta alguns segundos depois que a ameaça passa. O reconhecimento dos reis independe da escolha.

### Bolsa, mão e cinto

Borda dourada e brilho no chão identificam lendários. Sete lugares na bolsa da coxa, mais a mão, mais um lugar só para a **lanterna**. Com a mão ocupada, a lança vai para as
costas. Aberta pelo botão no alto, sem pausar; atacar a fecha. Os outros pinguins usam a mesma bolsa.

### Itens

| Item | O que é | Valor de troca |
|---|---|---|
| Material | vira cabo ou ponta | do material ou 9 se lendário |
| Lança | cabo + ponta | soma dos dois × 1,2 ou 18 se lendária |
| Resina | desmonta a lança | 2 |
| Âmbar (resina especial) | desmonta a lendária | 5 |
| Alma | de um apex | 9 |
| Lanterna | luz | 2,4 |
| Mapa | mostra por onde se passou | 2 |
| Enfeites | concha 0,8; pena 0,8; flor 0,6; pérola 2,6; moeda 1,6; sino 1,8 | |
| Fruta | comida | 0,4 + calorias ÷ 60, mais o brilho |
| Carne | pedaço de um cadáver | 0,3 a 1,3 conforme as calorias |

O que brilha (lanterna, fruta luminosa, pérola, moeda, sino, o raro) atrai ladrões e curiosos.

### Comida

É item: o botão de ação pega a fruta ou arranca um pedaço do cadáver, e outro toque come; segurar diante de alguém dá.
**Ninguém come de barriga cheia.** Comer sara um pouco. Estraga e se desfaz: fruta em 0,6 dia, carne em 0,5 dia.
Ninguém come carne da própria espécie, salvo os raros canibais.

### Lanterna

Presa na coxa, apagada de dia; no escuro acende sozinha, a chama crescendo em 2,6 s, e se apaga no claro ou dormindo.
Dura 420 s acesa; no fim a chama encolhe e vacila; perto de fogo ou lampião enche de novo. Seis modelos (ferro, papel,
gelo, caveira, concha, cristal), só aparência. Só há as que o mundo começa tendo. Algumas criaturas reagem à luz.

### Mapa

Um pano que só se vê na mão, aberto pelo botão de ação, com os lugares já visitados, só em ícones. O jogo não para;
andar, lutar ou apanhar o fecha.

### Diário dos Deuses

Tem lugar próprio junto da bolsa desde a descoberta. Não ocupa a mão, não cai ao morrer e não entra em trocas. Só o mundo novo apaga a descoberta.

---

<a id="docs-criaturas"></a>

## Criaturas

São 81 espécies: 63 comuns e 18 apex. A ficha de cada uma (o que é, o jeito, como se defende, onde vive, o que deixa)
está em `ECOSSISTEMA.md`. Números: espécies, golpes,
temperamento, reprodução e movimento, população.

### Famílias de corpo

- **Dragões** (`drakes.ts`): de terra, ar e água, os predadores principais. Se curvam ao Alpha Dragon.
- **Criaturas inventadas** (`pods.ts`, `odds.ts`, `seas.ts`, `skies.ts`, `stilts.ts`, `serpents.ts`, `dreams.ts`,
  `slugkin.ts`): formas coloridas, cada uma com um jeito e uma habilidade. Nenhum animal comum.
- **Do jogo antigo:** boneco de neve, lobos, ursos polares, o Urso Rei e o Skraev, com os desenhos aprovados.
- **Pinguins:** o jogador, o rei, guardas, aldeões, filhotes, exploradores e exilados.

### Dons

| Dom | O que faz |
|---|---|
| `blind` | não vê: guia-se pelo som |
| `camo` | toma a cor do lugar, quase invisível parado |
| `still` | parado, passa por coisa do cenário |
| `burrow` | cava e some na terra |
| `blink` | some e reaparece adiante, para fugir ou chegar |
| `dodge` | esquiva-se de golpes muito bem |
| `jet` | arrancada a jato |
| `lamp` | carrega luz própria, que conta para os outros; enxerga melhor no escuro |
| `thief` | rouba o que os outros levam |
| `spear` | usa lança, e a deixa cair ao morrer |
| `caller` | chama de muito longe |
| `calm` | a presença dele acalma quem está perto |
| `garden` | deixa flores por onde passa |
| `lure` | fica de tocaia atraindo |
| `link` | vive ligado aos seus |
| `hang` | pendura-se no teto para descansar |
| `rooted` | não anda do lugar |
| `gossip` | guarda mais o que se conta dos outros e não estranha os seus |
| `umbrella` | cai devagar |
| `wind` | o vento o leva e o anima |
| `float` | flutua: cai devagar ao fugir |
| `gills` | respira na água |
| `quake` | faz o chão tremer ao golpear |

Há ainda três dons que não se contam aqui (ver segredos.md).

### Variações de um indivíduo

Ninguém é igual a outro (`being.ts`, `variety.ts`):

- **Tamanho** (sorteio que prefere o meio; velhos × 1,18, o rei × 1,3), **peso** 0,84 a 1,18, **velocidade**, **força** e
  **resistência**: magros correm mais, pesados batem mais. Vida = vida da espécie × resistência × tamanho^1,4.
- **Proporções** de rabo, pernas, pescoço, membros, cabeça, chifres, olhos e asas.
- **Marcas** de nascença (pintas, faixas, manchas, linhas, anéis, rede, escamas) e **cores raras** (brilhante, pálida,
  escura), raríssimas.
- **Traço** especial (geada, brasa, musgo, cristal, pálido, sombra, ouro, estrela): 5% dos comuns, 40% dos velhos,
  60% dos apex.
- **Sexo**, que só muda a aparência. **Temperamento**: coragem, ferocidade, curiosidade, tolerância, lealdade e ganância,
  em volta do da espécie.
- **A vida marca:** cicatrizes, engorda ou emagrece, cauda ou chifre quebrados ficam menores.
- **Idade:** filhote (metade do tamanho, crescendo se come), adulto (92% crescido) e **ancião** (9 dias vivo e 3
  cicatrizes ou mais: maior, mais duro e mais ousado).
- Filhos puxam aos pais (e 6% das vezes nascem de outra pelagem). Apex e o pinguim do jogador guardam o desenho aprovado.

### Predadores apex

Um só de cada no mundo, **não renasce**, não recua por estar ferido, deixa a alma, duas peças lendárias e os materiais comuns ao morrer.

| Jeito | Quem |
|---|---|
| Da toca (não saem da região) | Coral Queen, Onion, Faceless, Spiral, Skull |
| Caçadores (saem e voltam) | Wildwood Guardian, Burden, Colossus, Phoenix, Bear King, Skraev, Spearkin |
| Errante | Alpha Dragon |
| De catástrofe (dormem até algo acordá-los) | Leviathan, Worm, Tower, Eclipse, Blind Knot |

O **rei dos pinguins** também é apex: não caça os seus, guia o bando pela terra deles e aparta à força as brigas.
O que acorda cada apex de catástrofe está em tempo-e-calamidades.md.

---

<a id="docs-comportamento"></a>

## Como os bichos pensam

Cada criatura tem uma cabeça (`Mind`) que funciona igual perto e longe do jogador. Ela passa por três camadas:
`senses.ts` (perceber) → `society.ts` (conviver) → `mind.ts` (decidir). A visão em prosa está em
`ECOSSISTEMA.md`.

### Perceber

- **Vista** até o alcance da espécie, menos com parede no meio, escuro, neblina (tira até 50%), nevasca (45%), areia e cinza
  (30%), tempestade (25%), chuva e neve (10%). No escuro enxerga-se conforme a hora da espécie.
- **Ouvido** até o alcance da espécie; o barulho chega a quem não se queria. Gritos altos passam para as salas vizinhas.
- **Toque:** sente quem encosta, mesmo sem ver. Camuflado e parado quase não se vê.
- De fora só se sabe: quem é, o tamanho, a arma, o que faz, e os sinais de ferida e fome. Nunca a vida nem os pensamentos.

#### Aproximação e advertências

O observador compara a trajetória do outro com a posição do próprio corpo. Distingue uma corrida de passagem de uma investida.
É preciso enxergar o gesto de frente. Por trás, o ruído pode fazê-lo se virar. Os olhos seguem o emissor ou aquilo que ele aponta.
Uma ameaça dirigida a um terceiro pode fazer um aliado se colocar entre os dois. O alvo da ameaça sente mais pressão que as testemunhas.

Uma lança apoiada incomoda menos que uma empunhada. Uma mira, um golpe no ar ou o preparo de um disparo pesam mais.
Erguer uma pedra ou fruta e jogá-la na direção de alguém são sinais diferentes de dar um presente ou pôr o objeto no chão.
O bicho pode mostrar os dentes, morder o ar, erguer o que segura ou preparar um projétil e desistir. Essas advertências
usam a animação, sem causar dano ou criar munição. Recuar, baixar o corpo ou guardar a arma aliviam a tensão aos poucos.
Insistir depois do aviso pode provocar uma investida. Blefes repetidos no encontro perdem força para quem os presenciou.

### Lembrar

Cada um guarda, por indivíduo, o quanto gosta, o quanto teme, os avisos e quem costuma ganhar; por lugar, o bom, o ruim,
a comida e o dono; por espécie, o que aprendeu. O tolerante esquece mais o mal; o rancoroso guarda. Simpatias e birras
de nascença completam. Quem foi acertado sem querer pode perdoar.

### Decidir

A cada momento ele pesa as vontades (fome, medo, sono, filhote, território, curiosidade, tempo ruim...) e fica com a que
mais aperta; a que está fazendo vale um pouco mais, para não trocar a todo instante. O que não consegue alcançar, larga
por um tempo.

- **Fugir** conta saídas, água, alto e buracos. Encurralado, luta.
- **Caçar:** escolhe presa pelo que ela é feita, pelo tamanho (pequena demais não vale, grande demais não se arrisca, em
  bando ousa mais) e pela fraqueza que mostra. Aproxima-se de mansinho, embosca onde há fruta madura, cerca em grupo.
- **Lutar:** aviso primeiro, na maioria das vezes; um golpe solto de um igual é só aviso. Depois dos golpes é vida ou
  morte, com poucas fugas e rendições. Desviam de um dos seus na frente; com um inimigo de fora por perto, as rixas
  entre iguais esperam.
- **Conviver:** amizades, rivalidades, hierarquia (baixar a cabeça entre os do bando), troca de presentes,
  comida para quem está mal, socorro, luto.
- **Território:** marca, defende e disputa; o registro técnico guarda quem domina cada sala.
- **Proteger-se do tempo:** da chuva, da cheia, do tremor, do frio e do calor; os de sono pesado não acordam à toa.
- **Objetos:** pegam, guardam, levam, largam, trocam e roubam; quem rouba não espera ser visto.

### Comunicar

Todos entendem os sinais básicos desde o primeiro encontro. Uma voz pode fazer quem passeia parar e olhar para a origem.
Um cumprimento pode ter resposta de outra espécie. A resposta não pede outra. Apontar direciona a atenção, sem ordenar uma caçada.
O vínculo individual pesa na confiança. Um pedido de paz seguido de ataque ainda é uma traição. Ouvir um alerta avisa do perigo
ali perto, sem criar antipatia permanente pelo acusado nem pela espécie dele.

### O tempo de sobra (`leisure.ts`)

Só com barriga cheia, sem medo e sem viagem: banho (água, chuva ou poeira), coçar-se, alisar-se, brincar, olhar o céu
ou a chuva de um abrigo, descansar encostado num amigo, seguir um desconhecido de longe, manias pessoais (começam por
acaso, firmam-se de repetir, somem se esquecidas). Fome, medo, filhote e amigo em apuros vêm antes.

### Perto e longe

Na sala do jogador o corpo é inteiro (`Stage`/`Actor`); fora dela, simplificado (`Field`): anda em linha, a 72% da
velocidade, e decide com passos maiores (0,9 s em ação, 2,6 a 3,8 acordado, 4,5 dormindo, 9 sala vazia), com chances no
lugar das colisões. A cabeça é a mesma, e a identidade e a memória continuam. Todo comportamento novo precisa funcionar nos dois.

### Templo e coroa

Os pinguins defendem o templo contra outras espécies. Dão mais tempo a amigos e poupam quem já está saindo. Diante de um novo rei da espécie, saúdam e se curvam. Ameaçados por ele, fogem sem revidar.

---

<a id="docs-ecologia"></a>

## Ecologia

Números: constantes, reprodução, população.

### Fome

Uma reserva de calorias, sem fôlego à parte (o ar debaixo d'água é outra coisa).

- Reserva = 100 × massa^0,82. Viver gasta 0,014 × massa^0,72 por segundo (dormindo, 36%); frio ou calor fora do que o
  corpo aguenta custam até 90% a mais. Correr, subir, nadar, voar, cavar, empurrar, pular, atacar e arremessar gastam.
  Quem só come carne gasta menos (`thrift`).
- **Abaixo de 50%** já se perde agilidade, aos poucos, até 38% a menos (o mesmo para ferida, abaixo de 88% da vida).
- **Com 20% ou menos** vêm a fraqueza (até 38% menos força) e a fragilidade (até 70% mais dano).
- Ninguém morre só de fome.
- Come-se cadáver (aos poucos, em pedaços, vários juntos), fruta (só quem come fruta) e pasto: planta no chão ou no fundo,
  pedra nas paredes, luz perto do que brilha.

### Ferida e cura

Sara com o tempo e gasta calorias; de barriga com 20% ou menos, nada sara. Parte ferida volta; quebrada, só nos pinguins.
Comer ajuda.

### Nascer

Ninguém nasce por ordem do sistema. A vontade cresce com barriga cheia, sossego, abrigo e espaço (quem vê poucos dos seus
reproduz-se mais depressa), ajudada pelo degelo e pelo verão e quase parada no inverno. Dois prontos se atraem pelo
cheiro, até 12 salas de distância, se aceitam e fazem ninho; o mais forte carrega e paga. Uns botam ovos, outros parem,
outros se dividem. O filhote nasce com metade do tamanho e só cresce comendo.

### Tetos

Nenhum é conhecido pelos bichos: além do teto da região e do mundo inteiro por espécie, os ninhos não vingam. Apex nunca nascem.
O mundo começa com uns três quartos do que aguenta, e os caçadores são os mais raros: há terra em branco de propósito.

Ninguém se amontoa: quem escolhe para onde ir evita a passagem de onde vem cheiro de caçador de fora do bando, e o caçador
que divide o lugar com outros acaba saindo (o dono do lugar custa mais a sair; apex não cedem). Um mundo guardado de antes
do patch 90 perde o excesso uma vez só, ao abrir; ficam os apex, os pinguins, os amigos do jogador e quem está perto dele.

### Morte

A causa vai para o registro técnico (quem matou, fome, água, fogo...). O cadáver é comida que apodrece (os grandes mais devagar);
pedra, neve e luz não alimentam. Acabada a carne, ficam ossos por 7 dias. Caem o que levava, a lança e os materiais do
corpo. Espécie sem quem a repovoe some de uma região, ou do mundo, para sempre.

### O mundo em movimento

Bichos migram, mudam de sala, marcam território e seguem cheiros. O mundo guardado não anda com o jogo fechado: continua
de onde parou. Mapa que cresce: parte de quem já vive se muda para as terras novas, com a família.

Medição para quem mexe: uma mudança em briga, fome ou nascimento pede duas semanas de mundo simulado (fácil extinguir espécies).

---

<a id="docs-mundo"></a>

## O mundo

116 salas em 22 regiões, numa grade só: o que está em cima no mapa está mesmo em cima. Uma tela tem 48 × 24 tijolos de 8
pixels. Sala a sala: tabelas/salas.md.

### Regiões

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

### Passagens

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

### Estilos de sala

`open`, `forest`, `cave`, `shaft`, `built`, `flood`, `bowl`, `ribs`, `cliff`, `temple`, `dune`, `mine`, `caps`, `comb`, `boughs`.
Céu aberto (onde chove e o vento alcança): `open`, `forest`, `bowl`, `cliff`, `dune`, `boughs`. Há salas calmas e vazias de
propósito: o mundo tem mais terra do que bicho.

### Terreno

Rocha, plataformas finas (atravessáveis por baixo), água, lava, cipós e cordas. Na beira de uma saída de baixo, a planta que sobe da outra sala segue inteira até o alto, numa só. Cada sala é gerada de forma determinada pelo
seu plano (`build.ts`) e pintada com o tema da região (`paint/themes.ts`); as cores mudam com a estação (`paint/season.ts`).
Plantas, panos e algas balançam quando alguém passa. Cada sala tem **lugares** (chão, alto, oco, porta, toca, água, fundo,
teto, lampião, beira) que os bichos usam para andar, dormir e se esconder; longe do jogador, só esses (`places.ts`,
refeito com `LUGARES=1 npm test -- places`).

### O que há no mundo

Além dos bichos: materiais, frutas (cada região as suas), lanternas, mapas, lanças esquecidas, resinas, ossos, ninhos com
ovos, fogueiras e lampiões.

---

<a id="docs-tempo-e-calamidades"></a>

## Tempo e calamidades

Clima por região e durações: tabelas/constantes.md. O céu é uma função da semente do mundo e do
instante: o mesmo mundo tem sempre o mesmo tempo (`src/world/sky.ts`).

### Relógio e calendário

- Um dia dura **780 s** (13 min) de jogo. O mundo começa de manhã.
- **Ano de 12 dias**, quatro estações de 3: degelo (`thaw`), verão (`warm`), queda (`fall`) e inverno fundo (`deep`).
- O sol nasce entre 4,9 h e 7,5 h e se põe entre 17,3 h e 19,9 h (dias curtos no inverno).
- Fases: amanhecer, dia, entardecer, noite. Lua de 3,9 dias; cheia ilumina a noite.
- **Hora de cada um** (`clock.ts`): híbridos (a maioria, cada indivíduo pendendo para um lado, em cochilos), do dia, da
  noite e do entardecer. Fome e susto passam por cima.

### O tempo

Frentes úmidas e rajadas atravessam o mundo de um lado ao outro, e há ondas de calor e frio de dias.

| Tempo | Quando | Efeito |
|---|---|---|
| limpo, nublado | | escurece um pouco |
| chuva, neve | frente úmida (neve se frio) | turva 10%, molha, mato cresce |
| tempestade, nevasca | com rajada forte | turva 25% / 45%, raios, frio |
| neblina | úmido, sem vento, sol baixo | turva 50%; camuflados e emboscadores animam |
| cinza, areia | vulcões, ruínas, deserto, salinas | turva 30% |

Debaixo da terra não chove. O que cai do céu, o frio e o calor fazem os bichos buscar abrigo e gastar mais.

### Céu especial

- **Aurora:** noites escuras de regiões frias. **Chuva de estrelas:** 15% das noites. **Relâmpagos** nas tempestades.

### Calamidades

#### Tempestade de raios
Numa tempestade forte, de 9 em 9 a 35 s um raio procura o alto a céu aberto, ou quem está lá com a arma erguida. O ar
estala 1,15 s antes no ponto. Fere bastante (5), queima o mato em volta e assusta todos.

#### Terremoto
36% dos dias têm um (não o primeiro), com força e epicentro sorteados, e dois abalos menores 38 s e 95 s depois. A tela
treme, pedras se soltam dos tetos (com um rangido 0,6 s antes) e quem está pendurado pode cair.

#### Eclipse
Em parte (56%) das luas novas, perto do meio-dia: o dia vira noite por um instante, vermelho, e esfria.

#### Cheia e seca
A água sobe e desce com a chuva acumulada, o degelo e o calor: acima de 1,5 é cheia, abaixo de −1 é seca (10 pixels por
ponto). Costa, recife e abismo ainda têm maré pela lua. Na seca o mato quase para.

#### Frio e calor
Cada espécie aguenta os calores das regiões de onde é, com folga. Fora disso, gasta mais, se abriga ou migra.

### Presságios

Os bichos sentem antes e mudam o que fazem: o tremor com cerca de 40 s de antecedência, a tempestade 55 s, a nevasca 60 s,
o eclipse 70 s e a cheia 0,3 dia (quase 4 min).

### O que acorda os apex de catástrofe

| Apex | Acorda com |
|---|---|
| Leviathan | cheia alta no mar |
| Worm | terremoto, ou tempestade de areia forte à noite |
| Tower | neblina densa ou tempestade forte |
| Eclipse | eclipse |
| Blind Knot | noite de lua nova ou de tempo muito ruim |

---

<a id="docs-arte-e-som"></a>

## Tela, desenho e som

### Desenho

- Pixel art de verdade: uma grade só, escala inteira, sem suavização, sem parallax. Não há imagens de sprites: tudo é
  desenhado por código. Os ícones do PWA, em `public/`, vieram do desenho aprovado do pinguim antigo.
- Nem todo cenário é de neve: a poeira tem a cor do lugar.
- Luz em camadas: a do céu, que entra pelas aberturas, e a de cada fonte (lanterna, fogo, brasa, cogumelo, bicho, raio).
- Água e lava são desenhadas por cima de quem está dentro; chuva, neve, cinza e areia só onde o céu alcança; neblina em
  véus da cor do céu.
- Bichos: o corpo diz tudo (ferida, fome, sono, medo), com olhos e cabeça que acompanham (`INIMIGOS.md`). Ninguém tem X nos olhos.
- **Aura:** todo apex vivo, e o rei dos pinguins, tem em volta um halo pontilhado e leve, na cor da alma, que respira devagar. Em fundo claro ela escurece. É constante: não avisa golpe. Some com a camuflagem e com a morte.
- Virar de lado (`src/life/spin.ts`) nunca parece 3D: o desenho fica plano, encolhe-se para o meio, a cabeça antes do rabo, troca de
  lado e se estica. Os redondos ou altos quase não encolhem; os compridos, até um terço. Leva de 0,18 a 0,9 s, conforme o comprimento, e menos em quem ataca. As caixas de acerto vão junto. Serpentes, colares e
  cardumes viram pelo próprio rastro; pinguins e o boneco de neve têm a virada deles.
- Rostos das estatísticas no estilo dos ícones dos chefes antigos (`faces.ts`).
- Interface discreta, para toque e área segura do iPhone. Sem indicador de bateria (o Safari não informa).

### Som

- Só de gravações CC0, dos packs em `src/sfx/CREDITOS.md`, montadas por `tools/sfx.py`.
  Nunca sintetizar; variar volume e velocidade pode.
- Efeitos: passos, pulo, mortal, pouso, deslize, espeto, mira, arremesso, cravar, pegar, guardar, forja, acerto, crítico,
  dano, comer, água, raio, asas, bolhas e as vozes dos bichos (curtas e baixas). Efeitos físicos podem variar entre repetições.
- Cada espécie vocal tem uma amostra e afinação fixas, inclusive o "nutt" dos pinguins. Uma emissão desenha um único círculo branco junto à boca, igual para todos, mesmo com o áudio desligado. Passos e impactos são efeitos à parte.
- O volume e o lado acompanham a distância na tela; debaixo d'água tudo abafa.
- **Todo dano tem o som de pancada**, de quem quer que seja: mordida, garra, tiro, tremor, fogo ou lança. Ele se ouve da sala
  inteira, mais baixo quanto mais longe (`src/fade.ts`); os outros sons somem logo fora da tela.
- **Fundo:** mar, vento, mata, brejo, grilos à noite (vila, vale, bosque, pântano, copas, planície), vulcão, gruta, templo e
  tempestade, misturados pela região, hora, tempo e quanto de céu há em volta.
- **iPhone:** o áudio só abre num toque de um dedo, curto e quase parado; depois de uma ligação o canal antigo pode ficar
  mudo, e o próximo toque abre outro. Respeita a chave de silencioso.

---

<a id="docs-tecnico"></a>

## Técnica

### Rodar

`npm install`, `npm run dev`, `npm test`, `npm run test:rapido`, `npm run build`, `npm run preview`.
`?novo` e `?mundo=7` (só no computador ou no endereço) abrem um mundo de experiência, que não vai para a nuvem.
Publicado na Vercel a partir da `main`. PWA com service worker: a versão nova baixa ao fundo e vale na próxima abertura.

### Arquitetura

| Parte | Arquivos |
|---|---|
| Página, laço, quando guardar | `src/main.ts` |
| Sala em que se joga, câmera, morrer, acordar | `src/game.ts` |
| Controles | `src/input.ts`, `src/hud.ts`, `src/turn.ts` |
| Pinguim: física, golpe, corpo, lança | `src/player.ts`, `src/combat.ts`, `src/slug.ts`, `src/spear.ts` |
| Vida | `src/life/` (ver o `README.md`) |
| Mundo | `src/world/` |
| Pintura | `src/screen.ts`, `src/paint/` |
| Itens, forja, bolsa, almas | `src/items.ts`, `src/materials.ts`, `src/forge.ts`, `src/bag.ts`, `src/souls.ts`, `src/relics.ts`, `src/life/gifts.ts`, `src/album.ts` |
| Pausa, contas, diário, nomes | `src/pause.ts`, `src/stats.ts`, `src/diary.ts`, `src/folio.ts`, `src/glyphs.ts`, `src/report.ts`, `src/world/chronicle.ts`, `src/names.ts` |
| Som | `src/sound.ts`, `src/ambience.ts` |
| Guardar e nuvem | `src/saved.ts`, `src/cloud.ts`, `src/login.ts` |

O jogo anda em passos fixos de 1/120 s × 92%. Toda a sorte é semeada, para os testes repetirem. Um erro num bicho é
registrado uma vez (`mishap.ts`) e o jogo segue.

### Guardar

- No `localStorage` (`troven.mundo`): o mundo inteiro, com bichos, memórias, salas, forja, contas e diário. Versão do formato em
  `ecology.ts` (`VERSION`); versão nova precisa saber abrir a antiga.
- Na 5.1 o formato continua na versão 5. No indivíduo, `souls` guarda a coleção e `litSouls` guarda as escolhas. Na primeira leitura de um save sem a seleção, usam-se as três últimas. Uma seleção vazia fica vazia. Os prazos usam o relógio do mundo, inclusive na nuvem.
- `ERA`, em `saved.ts`, recomeça o mundo de todos uma vez: só a pedido do usuário. O jogo nunca apaga o mundo sozinho.

### Nuvem

Supabase, projeto **Troven** (nunca o Aula nem o Noted). O aparelho manda; a nuvem é cópia, a cada 120 s, na pausa, ao sair
e ao voltar. Do mesmo mundo, segue o que andou mais; recomeçado num aparelho, o recomeço vale em todos; o que perde vai
para `spares` (os seis últimos). Só a primeira conta guarda; ela nasce sem confirmar e-mail (função `dono`). Mundo de
versão mais nova não é trazido nem coberto. O registro técnico vai também em aberto para a tabela `logs`. Na nuvem, Copy copia o diagnóstico em gzip e base64.
- Na 5.2, `log.book` guarda descoberta, brilho, clima e páginas compactas. Mantém o dia atual, os últimos 30 completos e os dourados para sempre. Na ausência desse campo recupera o que restar dos 30 resumos e 1500 registros técnicos. A descoberta dispara um salvamento local. A era continua a mesma.

### Testes

`tests/`: combate, dano, forja, comida, clima, relógio, cabeças (`minds`: nenhuma sabe quem é o jogador), perto e longe,
salvar, nuvem, lugares, documentação (`docs`) e o resto. Use `'chega'` (`tests/arena.ts`) para parar assim que o desfecho
está decidido, e `room(id)` quando só se olha uma sala. `tools/testar.mjs` empacota os testes e pula os já passados.

### Como mexer

- **Espécie nova:** corpo (nunca animal comum), linha em `species.ts`, nome em `names.ts`, rosto em `faces.ts`,
  `LUGARES=1 npm test -- places` se mudar `legs` ou o terreno, ficha no `ECOSSISTEMA.md`, `DOCS=1 npm test -- docs`.
  Comportamento novo funciona perto e longe.
- **Sempre:** documentação no mesmo commit, linha em `VERSOES.md` por versão publicada, decisão nova em `PLANO.md`,
  commit direto na `main` com `npm test` e `npm run build` passando.

---

<a id="docs-tabelas-especies"></a>

## Espécies

São 81: 63 comuns e 18 apex. Distâncias e velocidades em pixels do jogo (e por segundo). O nome em `código` é o do programa. Os dons estão explicados em criaturas.md.

### Corpo

| Espécie | Apex | Massa | Vida | Tamanho | Anda | Corre | Vê | Ouve | Meia largura × altura |
|---|---|---|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | — | 2,6 | 22 | 0,86–1,18 | 18 | 124 | 230 | 150 | 11 × 14 |
| **Arch** `arco` | — | 1,2 | 10 | 0,86–1,18 | 34 | 120 | 230 | 150 | 11 × 20 |
| **Bellows** `fole` | — | 0,9 | 7 | 0,86–1,18 | 20 | 76 | 230 | 150 | 8 × 14 |
| **Blind** `cego` | — | 2 | 18 | 0,86–1,18 | 32 | 128 | 26 | 330 | 11 × 16 |
| **Bolt** `raio` | — | 1,4 | 13 | 0,86–1,18 | 50 | 205 | 230 | 150 | 9 × 17 |
| **Book** `livro` | — | 6 | 42 | 1–1,3 | 20 | 94 | 230 | 150 | 20 × 12 |
| **Bugle** `corneta` | — | 0,6 | 5 | 0,86–1,18 | 28 | 112 | 230 | 150 | 6 × 17 |
| **Buoy** `boia` | — | 1 | 8 | 0,86–1,18 | 8 | 26 | 230 | 150 | 9 × 22 |
| **Cairn** `empilhado` | — | 3,6 | 26 | 0,86–1,18 | 20 | 72 | 230 | 150 | 10 × 26 |
| **Chameleon** `camaleao` | — | 1,8 | 14 | 0,86–1,18 | 24 | 92 | 230 | 150 | 10 × 16 |
| **Cloak** `capote` | — | 0,8 | 7 | 0,86–1,18 | 34 | 118 | 230 | 150 | 7 × 22 |
| **Clothesline** `varal` | — | 1,2 | 10 | 0,86–1,18 | 26 | 172 | 340 | 150 | 8 × 14 |
| **Coralline** `coralino` | — | 5 | 42 | 1–1,3 | 14 | 74 | 230 | 150 | 14 × 18 |
| **Dragonfly** `libelula` | — | 0,35 | 3 | 0,75–1,05 | 30 | 190 | 230 | 150 | 6 × 8 |
| **Egg** `ovo` | — | 0,5 | 5 | 0,8–1,1 | 44 | 142 | 230 | 150 | 6 × 11 |
| **Frost** `gelo` | — | 1,5 | 13 | 0,86–1,18 | 36 | 150 | 230 | 150 | 9 × 15 |
| **Fury** `furia` | — | 3,4 | 40 | 1–1,25 | 48 | 188 | 320 | 150 | 13 × 22 |
| **Garden** `jardim` | — | 9 | 64 | 1,1–1,4 | 16 | 56 | 230 | 150 | 20 × 30 |
| **Geode** `geodo` | — | 4,6 | 34 | 0,86–1,18 | 22 | 100 | 230 | 150 | 13 × 20 |
| **Gill** `guelra` | — | 0,9 | 7 | 0,85–1,15 | 26 | 96 | 230 | 150 | 9 × 19 |
| **Glimmer** `lume` | — | 0,4 | 3 | 0,8–1,15 | 26 | 104 | 230 | 150 | 5 × 15 |
| **Hamlet** `casario` | — | 0,9 | 9 | 0,86–1,18 | 22 | 92 | 230 | 150 | 9 × 16 |
| **Hammer** `martelo` | — | 3 | 27 | 0,86–1,18 | 34 | 168 | 230 | 150 | 13 × 14 |
| **Hand** `mao` | — | 0,7 | 6 | 0,86–1,18 | 40 | 158 | 230 | 150 | 8 × 14 |
| **Horn** `chifre` | — | 6 | 44 | 1–1,25 | 30 | 132 | 230 | 150 | 15 × 25 |
| **Islet** `ilhota` | — | 12 | 84 | 1–1,2 | 14 | 58 | 230 | 150 | 30 × 20 |
| **Jawbone** `mandibula` | — | 4 | 32 | 0,95–1,25 | 26 | 90 | 230 | 150 | 13 × 18 |
| **Kite** `pipa` | — | 0,9 | 8 | 0,86–1,18 | 24 | 140 | 230 | 150 | 9 × 10 |
| **Lanternkeeper** `candeeiro` | — | 1,6 | 11 | 0,86–1,18 | 22 | 84 | 230 | 150 | 9 × 31 |
| **Lash** `cilio` | — | 0,35 | 3 | 0,86–1,18 | 24 | 128 | 360 | 150 | 6 × 12 |
| **Leaf** `folha` | — | 1,3 | 12 | 0,86–1,18 | 42 | 136 | 230 | 150 | 9 × 15 |
| **Link** `elo` | — | 0,45 | 4 | 0,86–1,18 | 30 | 116 | 230 | 150 | 6 × 10 |
| **Magma** `magma` | — | 2,6 | 22 | 0,86–1,18 | 34 | 122 | 230 | 150 | 11 × 17 |
| **Maw** `bocarra` | — | 6 | 30 | 0,86–1,18 | 6 | 14 | 60 | 90 | 14 × 9 |
| **Mire** `brejo` | — | 3 | 24 | 0,86–1,18 | 26 | 104 | 230 | 150 | 12 × 15 |
| **Moth** `mariposa` | — | 1 | 9 | 0,86–1,18 | 22 | 118 | 230 | 150 | 9 × 14 |
| **Necklace** `colar` | — | 1,6 | 14 | 0,86–1,18 | 22 | 108 | 230 | 150 | 9 × 9 |
| **Needle** `agulha` | — | 0,5 | 4 | 0,75–1,1 | 46 | 214 | 230 | 150 | 7 × 8 |
| **Peeper** `espia` | — | 0,5 | 5 | 0,86–1,18 | 4 | 10 | 420 | 150 | 5 × 16 |
| **Polar bear** `urso` | — | 5,5 | 34 | 0,9–1,15 | 26 | 116 | 230 | 190 | 12 × 38 |
| **Pulse** `pulso` | — | 2,2 | 18 | 0,86–1,18 | 34 | 118 | 230 | 150 | 11 × 17 |
| **Radio** `radio` | — | 1,7 | 15 | 0,86–1,18 | 44 | 146 | 230 | 150 | 10 × 17 |
| **Razor** `navalha` | — | 1,6 | 14 | 0,86–1,18 | 30 | 200 | 340 | 150 | 9 × 14 |
| **Ribbon** `fita` | — | 1,4 | 11 | 0,86–1,18 | 34 | 162 | 230 | 150 | 9 × 10 |
| **Ribs** `costela` | — | 2,4 | 20 | 0,86–1,18 | 30 | 112 | 230 | 150 | 11 × 20 |
| **Sailback** `veleiro` | — | 1,9 | 13 | 0,86–1,18 | 46 | 196 | 380 | 150 | 10 × 36 |
| **Salamander** `salamandra` | — | 1,6 | 14 | 0,86–1,18 | 34 | 126 | 230 | 150 | 10 × 13 |
| **Sand** `areia` | — | 2,2 | 18 | 0,86–1,18 | 30 | 126 | 230 | 260 | 11 × 15 |
| **Scissors** `tesoura` | — | 2,2 | 20 | 0,86–1,18 | 28 | 148 | 230 | 150 | 12 × 12 |
| **Shadow** `sombra` | — | 1,6 | 15 | 0,86–1,18 | 40 | 150 | 280 | 150 | 10 × 16 |
| **Shoal** `cardume` | — | 0,8 | 14 | 0,86–1,18 | 34 | 176 | 230 | 150 | 14 × 14 |
| **Siphon** `sifao` | — | 2 | 16 | 0,86–1,18 | 28 | 96 | 230 | 150 | 9 × 34 |
| **Skipper** `saltim` | — | 0,7 | 5 | 0,86–1,18 | 36 | 150 | 230 | 360 | 7 × 29 |
| **Slugpenguin** `penguin` | — | 1 | 4 | 0,9–1,1 | 70 | 112 | 300 | 150 | 8 × 27 |
| **Snowman** `snowman` | — | 2,2 | 20 | 0,9–1,15 | 34 | 40 | 230 | 150 | 7 × 24 |
| **Strider** `estirao` | — | 8 | 56 | 0,9–1,15 | 24 | 74 | 230 | 150 | 10 × 78 |
| **Teapot** `bule` | — | 0,8 | 6 | 0,86–1,18 | 24 | 88 | 230 | 150 | 9 × 16 |
| **Tempest** `tempestade` | — | 3,8 | 36 | 1–1,25 | 26 | 178 | 380 | 150 | 13 × 20 |
| **Tripod** `tripe` | — | 1,8 | 14 | 0,86–1,18 | 40 | 160 | 230 | 150 | 12 × 26 |
| **Umbrella** `guardachuva` | — | 0,6 | 5 | 0,86–1,18 | 26 | 98 | 230 | 150 | 7 × 22 |
| **Veil** `veu` | — | 1,5 | 22 | 0,86–1,18 | 14 | 40 | 230 | 150 | 14 × 60 |
| **Wheel** `roda` | — | 1,4 | 12 | 0,86–1,18 | 26 | 132 | 230 | 150 | 11 × 22 |
| **Wolf** `lobo` | — | 1,6 | 10 | 0,9–1,12 | 38 | 158 | 290 | 260 | 10 × 21 |
| **Alpha Dragon** `alfa` | errante | 14 | 190 | 1,1–1,25 | 46 | 184 | 440 | 360 | 17 × 34 |
| **Bear King** `ursorei` | caçador | 11 | 150 | 1 | 28 | 128 | 300 | 240 | 15 × 62 |
| **Blind Knot** `nocego` | de catástrofe | 36 | 220 | 0,86–1,18 | 36 | 146 | 20 | 480 | 20 × 34 |
| **Burden** `fardo` | caçador | 8 | 132 | 1–1,15 | 34 | 120 | 380 | 300 | 14 × 50 |
| **Colossus** `colosso` | caçador | 12 | 160 | 1–1,15 | 20 | 70 | 380 | 300 | 16 × 66 |
| **Coral Queen** `coral` | da toca | 5 | 124 | 1–1,15 | 30 | 104 | 380 | 300 | 10 × 62 |
| **Eclipse** `eclipse` | de catástrofe | 30 | 200 | 0,86–1,18 | 26 | 118 | 460 | 150 | 22 × 46 |
| **Faceless** `semrosto` | da toca | 6 | 136 | 1–1,15 | 34 | 124 | 380 | 300 | 11 × 64 |
| **Leviathan** `leviata` | de catástrofe | 60 | 260 | 1–1,2 | 40 | 176 | 460 | 460 | 14 × 22 |
| **Onion** `cebola` | da toca | 5 | 120 | 1–1,15 | 30 | 110 | 380 | 300 | 11 × 64 |
| **Phoenix** `fenix` | caçador | 3 | 112 | 1–1,15 | 40 | 190 | 380 | 300 | 14 × 28 |
| **Skraev** `skraev` | caçador | 4,5 | 126 | 1 | 30 | 168 | 440 | 380 | 12 × 64 |
| **Skull** `caveira` | da toca | 4 | 118 | 1–1,15 | 32 | 116 | 380 | 300 | 10 × 68 |
| **Spearkin** `zagaia` | caçador | 1,9 | 112 | 1,15–1,25 | 46 | 186 | 380 | 320 | 8 × 30 |
| **Spiral** `espiral` | da toca | 4 | 118 | 1–1,15 | 34 | 122 | 380 | 300 | 10 × 62 |
| **Tower** `torre` | de catástrofe | 50 | 240 | 0,86–1,18 | 26 | 58 | 520 | 60 | 18 × 130 |
| **Wildwood Guardian** `mato` | caçador | 9 | 140 | 1–1,15 | 26 | 92 | 380 | 300 | 14 × 48 |
| **Worm** `verme` | de catástrofe | 40 | 210 | 1–1,3 | 44 | 150 | 24 | 420 | 12 × 18 |

### Jeito de viver

| Espécie | Hora | Bando | Come (peso) | Metabolismo | Casca | Feito de | Descansa | Regiões de origem (bandos) | Dons | Luz forte |
|---|---|---|---|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | noite | 1 | peixe 1, carne 1 | 0,4 | — | carne | água | Abyss 2, Crystal Caves 1 | lure | — |
| **Arch** `arco` | híbrido | 1 | planta 0,8, inseto 0,8, luz 0,4, fruta 1 | 1 | — | carne | chão | Crystal Caves 1, Crater 1, Hive 1 | — | — |
| **Bellows** `fole` | híbrido | 2–3 | planta 1, inseto 0,6, fruta 0,9 | 1 | — | carne | chão | Swamp 1, Valley 1, Mushroom Woods 1 | float | — |
| **Blind** `cego` | noite | 1 | carne 1 | 0,4 | — | carne | chão | Crystal Caves 1, Mine 1 | blind | — |
| **Bolt** `raio` | híbrido | 1 | carne 1 | 0,4 | — | carne | chão | Crater 1, Peaks 1, Plains 1 | dodge | — |
| **Book** `livro` | híbrido | 1 | planta 1, inseto 0,8, fruta 0,6 | 1 | — | peixe | água | Reef 1, Abyss 1 | — | — |
| **Bugle** `corneta` | dia | 2–4 | planta 1, inseto 0,4, fruta 1 | 1 | — | carne | chão | Valley 1, Forest 1, Plains 1, Burnt Woods 1 | caller, gossip | — |
| **Buoy** `boia` | híbrido | 1–3 | inseto 0,8, luz 0,6, planta 0,7 | 1 | — | inseto | água | Reef 2, Abyss 1 | lamp | — |
| **Cairn** `empilhado` | crepúsculo | 1 | minério 1 | 1 | 0,7 | minério | chão | Giants' Graveyard 1, Ruins 1, Mine 1, Desert 1 | still | encolhe |
| **Chameleon** `camaleao` | dia | 1 | carne 0,8, inseto 1, fruta 0,8 | 0,75 | — | carne | chão | Swamp 1, Canopy 1, Hive 1 | camo | — |
| **Cloak** `capote` | híbrido | 4–6 | carne 0,8, peixe 0,8, planta 0,7, inseto 0,4, fruta 0,8 | 0,75 | — | carne | chão | Canopy 1, Forest 1 | spear, lamp | — |
| **Clothesline** `varal` | dia | 1–2 | peixe 1, carne 0,6, inseto 0,7 | 0,4 | — | carne | ar | Coast 1, Plains 1, Desert 1 | — | — |
| **Coralline** `coralino` | dia | 1 | planta 1, minério 0,4, fruta 0,5 | 1 | — | carne | água | Reef 2 | still | — |
| **Dragonfly** `libelula` | dia | 4–6 | inseto 1, planta 0,5, fruta 0,8 | 1 | — | inseto | ar | Forest 1, Canopy 1, Hive 1 | — | vem ver |
| **Egg** `ovo` | híbrido | 4–6 | carne 0,8, inseto 0,8, planta 0,4, peixe 0,6, fruta 0,7 | 0,75 | — | carne | chão | Volcano 1, Giants' Graveyard 1, Desert 1 | dodge | — |
| **Frost** `gelo` | híbrido | 1 | carne 1, peixe 0,7 | 0,4 | — | carne | chão | Valley 1, Peaks 1, Salt Flats 1 | camo | — |
| **Fury** `furia` | dia | 1 | carne 1 | 0,4 | — | carne | chão | Valley 1, Burnt Woods 1 | — | — |
| **Garden** `jardim` | dia | 1 | planta 1, fruta 0,8 | 1 | — | carne | chão | Forest 1, Swamp 1 | garden | — |
| **Geode** `geodo` | híbrido | 1–2 | minério 1, planta 0,3, fruta 0,3 | 1 | 0,6 | carne | chão | Crystal Caves 2, Mine 1 | still | encolhe |
| **Gill** `guelra` | híbrido | 3–5 | peixe 1, inseto 1, planta 0,6, fruta 0,8 | 0,75 | — | carne | chão | Salt Flats 1, Swamp 1, Coast 1 | gills, calm | vem ver |
| **Glimmer** `lume` | crepúsculo | 3–5 | planta 1, fruta 0,9 | 1 | — | inseto | chão | Village 1, Forest 1, Crystal Caves 1, Temple 1, Mushroom Woods 1, Mine 1 | lamp | vem ver |
| **Hamlet** `casario` | híbrido | 1–2 | carne 0,8, planta 0,6, peixe 0,6, inseto 0,6, fruta 0,7 | 0,75 | 0,65 | carne | chão | Coast 1, Ruins 1, Salt Flats 1, Mine 1 | still | — |
| **Hammer** `martelo` | híbrido | 1 | peixe 1, carne 1 | 0,4 | — | carne | água | Reef 1, Abyss 1 | — | — |
| **Hand** `mao` | noite | 1 | carne 0,5, planta 0,6, inseto 0,8, fruta 1 | 1 | — | carne | chão | Village 1, Ruins 1, Crystal Caves 1, Mine 1 | thief, dodge | foge |
| **Horn** `chifre` | híbrido | 1–2 | planta 1, fruta 0,9 | 1 | — | carne | chão | Valley 1, Plains 1 | — | — |
| **Islet** `ilhota` | híbrido | 1 | planta 1, fruta 0,5 | 1 | 0,55 | carne | água | Reef 2 | garden, still | — |
| **Jawbone** `mandibula` | híbrido | 1 | carne 1, minério 0,1 | 0,4 | — | carne | chão | Giants' Graveyard 1, Salt Flats 1 | — | — |
| **Kite** `pipa` | híbrido | 1 | carne 0,8, inseto 0,8 | 0,4 | — | carne | ar | Peaks 1, Coast 1, Plains 1 | wind | — |
| **Lanternkeeper** `candeeiro` | noite | 1–2 | minério 1, inseto 0,8, luz 0,6 | 1 | 0,5 | minério | chão | Mine 1, Ruins 1 | lamp | vem ver |
| **Lash** `cilio` | noite | 1–2 | luz 1, inseto 0,6, fruta 0,5 | 1 | — | inseto | ar | Canopy 1, Hive 1, Ruins 1 | gossip | foge |
| **Leaf** `folha` | híbrido | 1 | carne 1, inseto 0,8, peixe 0,4 | 0,4 | — | carne | chão | Forest 1, Canopy 2 | camo, dodge | — |
| **Link** `elo` | híbrido | 4–6 | inseto 1, planta 0,6, carne 0,3, fruta 0,7 | 1 | — | carne | chão | Mushroom Woods 1, Mine 1, Village 1, Burnt Woods 1 | link | foge |
| **Magma** `magma` | híbrido | 1 | carne 1, minério 0,3 | 0,4 | — | carne | chão | Volcano 2, Burnt Woods 1 | — | — |
| **Maw** `bocarra` | híbrido | 1 | carne 1, inseto 0,6, peixe 0,6 | 0,4 | — | carne | chão | Swamp 1, Mushroom Woods 1, Crater 1 | rooted, lure, camo | — |
| **Mire** `brejo` | híbrido | 1 | carne 1, peixe 0,9 | 0,4 | — | carne | chão | Swamp 2, Mushroom Woods 1 | camo, gills | — |
| **Moth** `mariposa` | noite | 1 | luz 1, planta 0,6, fruta 1 | 1 | — | inseto | ar | Mushroom Woods 1, Canopy 1, Crystal Caves 1 | — | vem ver |
| **Necklace** `colar` | crepúsculo | 1 | planta 1, inseto 0,8, luz 0,5, fruta 0,8 | 1 | — | peixe | água | Abyss 1, Crystal Caves 1 | lamp | foge |
| **Needle** `agulha` | híbrido | 3–5 | peixe 1, inseto 0,6, planta 0,55 | 0,75 | — | peixe | água | Reef 1, Coast 1, Crystal Caves 1, Abyss 1 | — | — |
| **Peeper** `espia` | híbrido | 1 | inseto 0,8, luz 1 | 1 | — | carne | parede | Ruins 1, Crystal Caves 1, Valley 1, Mushroom Woods 1 | gossip, caller, rooted | encolhe |
| **Polar bear** `urso` | híbrido | 1 | peixe 1, carne 0,85, fruta 0,35 | 0,55 | — | carne | chão | Coast 1, Peaks 1 | calm | — |
| **Pulse** `pulso` | híbrido | 1 | carne 1 | 0,4 | — | carne | chão | Volcano 1, Burnt Woods 1 | jet | — |
| **Radio** `radio` | híbrido | 3–4 | carne 1 | 0,4 | — | carne | chão | Ruins 1, Plains 1 | caller | — |
| **Razor** `navalha` | dia | 1 | carne 1 | 0,4 | — | carne | ar | Peaks 1, Volcano 1 | — | — |
| **Ribbon** `fita` | híbrido | 2–3 | planta 1, inseto 0,4, fruta 0,9 | 1 | — | peixe | água | Reef 1, Abyss 1 | — | — |
| **Ribs** `costela` | híbrido | 1 | carne 1 | 0,4 | — | carne | chão | Peaks 1, Giants' Graveyard 1 | — | — |
| **Sailback** `veleiro` | dia | 2–4 | planta 0,9, inseto 1, fruta 0,8 | 1 | — | carne | chão | Desert 1, Plains 1, Salt Flats 1 | — | — |
| **Salamander** `salamandra` | híbrido | 1–2 | peixe 1, inseto 0,8, planta 0,3, fruta 0,7 | 0,75 | — | carne | chão | Swamp 1, Crystal Caves 1, Mushroom Woods 1 | gills | foge |
| **Sand** `areia` | noite | 1 | carne 1 | 0,4 | 0,6 | carne | chão | Crater 1, Desert 2 | burrow | — |
| **Scissors** `tesoura` | híbrido | 1 | peixe 1, carne 0,7 | 0,4 | — | carne | água | Coast 1, Reef 1, Abyss 1 | — | — |
| **Shadow** `sombra` | noite | 1 | carne 1 | 0,4 | — | carne | chão | Ruins 1, Giants' Graveyard 1, Burnt Woods 1 | blink, camo | foge |
| **Shoal** `cardume` | híbrido | 1 | planta 1, inseto 1, fruta 0,6 | 1 | — | peixe | água | Reef 2, Coast 1, Crystal Caves 1, Abyss 1 | — | — |
| **Siphon** `sifao` | híbrido | 1–2 | planta 1, carne 0,35, fruta 0,7 | 1 | — | carne | chão | Swamp 1, Forest 1, Hive 1 | — | — |
| **Skipper** `saltim` | crepúsculo | 2–4 | fruta 1, inseto 1, planta 0,4 | 1 | — | carne | chão | Canopy 1, Plains 1 | dodge, caller | — |
| **Slugpenguin** `penguin` | dia | 3–9 | peixe 1, carne 0,8, inseto 0,6, fruta 0,85 | 0,75 | — | carne | chão | — | spear, gossip | — |
| **Snowman** `snowman` | híbrido | 1 | planta 0,6 | 1 | — | minério | chão | Valley 3 | — | — |
| **Strider** `estirao` | híbrido | 1–2 | planta 1, fruta 0,9 | 1 | — | carne | chão | Swamp 1, Desert 1 | garden | — |
| **Teapot** `bule` | híbrido | 2–3 | planta 1, inseto 0,5, fruta 0,9 | 1 | — | carne | chão | Coast 1, Swamp 1, Salt Flats 1, Desert 1 | gills | — |
| **Tempest** `tempestade` | híbrido | 1 | carne 1 | 0,4 | — | carne | ar | Peaks 1, Plains 1 | — | — |
| **Tripod** `tripe` | noite | 1–2 | carne 1 | 0,4 | — | carne | chão | Crater 1, Desert 1 | — | — |
| **Umbrella** `guardachuva` | híbrido | 1–3 | inseto 1, planta 0,6, fruta 0,9 | 1 | — | carne | parede | Coast 1, Peaks 1, Canopy 1 | hang, umbrella | — |
| **Veil** `veu` | noite | 1 | luz 1 | 1 | — | luz | ar | Swamp 1, Salt Flats 1 | calm, lamp | — |
| **Wheel** `roda` | híbrido | 1–2 | peixe 0,8, minério 0,4, planta 0,4, fruta 0,5 | 0,75 | 0,6 | carne | água | Reef 1, Abyss 1 | — | — |
| **Wolf** `lobo` | crepúsculo | 3–5 | carne 1 | 0,4 | — | carne | chão | Valley 1, Peaks 1 | caller | — |
| **Alpha Dragon** `alfa` | híbrido | 1 | carne 1, peixe 0,7 | 0,4 | 0,7 | carne | chão | Valley 1, Peaks 1, Forest 1, Swamp 1, Ruins 1, Giants' Graveyard 1, Crystal Caves 1, Volcano 1, Crater 1 | lamp | — |
| **Bear King** `ursorei` | híbrido | 1 | carne 1, peixe 0,8 | 0,4 | 0,4 | carne | chão | Valley 1 | — | — |
| **Blind Knot** `nocego` | híbrido | 1 | carne 1 | 0,4 | — | carne | chão | — | blind | — |
| **Burden** `fardo` | híbrido | 1 | minério 1, carne 0,6 | 1 | 0,6 | carne | chão | Crystal Caves 1 | quake | — |
| **Colossus** `colosso` | híbrido | 1 | minério 1 | 1 | — | minério | chão | Crater 1 | quake | — |
| **Coral Queen** `coral` | híbrido | 1 | peixe 1, luz 0,5 | 0,4 | — | carne | ar | Reef 1 | gills, lamp | — |
| **Eclipse** `eclipse` | híbrido | 1 | carne 1, luz 1 | 0,4 | 0,85 | carne | ar | — | — | — |
| **Faceless** `semrosto` | híbrido | 1 | carne 0,6, minério 0,8 | 1 | — | carne | chão | Ruins 1 | — | — |
| **Leviathan** `leviata` | híbrido | 1 | peixe 1, carne 1 | 0,4 | — | carne | água | — | — | — |
| **Onion** `cebola` | híbrido | 1 | carne 1, planta 0,6 | 0,75 | — | carne | chão | Swamp 1 | — | — |
| **Phoenix** `fenix` | híbrido | 1 | carne 0,6, minério 0,5 | 1 | — | carne | ar | Volcano 1 | lamp | — |
| **Skraev** `skraev` | noite | 1 | carne 1, luz 0,4 | 0,4 | — | carne | chão | Peaks 1 | blink, lamp, still | — |
| **Skull** `caveira` | noite | 1 | carne 1 | 0,4 | — | carne | chão | Giants' Graveyard 1 | lamp | — |
| **Spearkin** `zagaia` | híbrido | 1 | carne 1, peixe 0,8, fruta 0,5 | 0,75 | — | carne | chão | Canopy 1 | spear, dodge | — |
| **Spiral** `espiral` | híbrido | 1 | luz 1, carne 0,4 | 1 | — | carne | ar | Peaks 1 | blink | — |
| **Tower** `torre` | híbrido | 1 | carne 1, luz 0,5 | 0,4 | — | carne | chão | — | lamp, quake | — |
| **Wildwood Guardian** `mato` | híbrido | 1 | planta 0,6, carne 0,8 | 0,75 | — | carne | chão | Forest 1 | still, garden | — |
| **Worm** `verme` | híbrido | 1 | carne 1, minério 0,5 | 0,4 | 0,8 | carne | chão | — | blind, burrow, quake | — |

---

<a id="docs-tabelas-golpes"></a>

## Golpes

Alcance de corpo a corpo, dano (o jogador tem 4 de vida), duração do golpe e da recuperação em segundos de jogo, velocidade do bote ou do projétil, raio, empurrão e chance relativa. O aviso antes de cada golpe não está aqui: é sorteado a cada vez (ver combate.md).

| Espécie | Golpe | Alcance | Dano | Golpe (s) | Recupera (s) | Velocidade | Raio | Empurrão | Chance | Quantos | Só em |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | bite | 0–12 | 6 | 0,2 | 0,45 | 190 | 6 | 90 | 1 | — | swim |
| **Arch** `arco` | bite | 0–9 | 2 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Arch** `arco` | leap | 22–80 | 2,2 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Bellows** `fole` | butt | 0–10 | 1,2 | 0,2 | 0,5 | 150 | 2 | 260 | 1 | — | — |
| **Blind** `cego` | bite | 0–9 | 4,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Blind** `cego` | leap | 22–100 | 4,2 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Bolt** `raio` | charge | 26–170 | 4 | 0,42 | 0,8 | 330 | 2 | 240 | 1 | — | — |
| **Bolt** `raio` | bite | 0–9 | 3,4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Bugle** `corneta` | spit (ring) | 0–90 | 0,5 | 0,2 | 0,75 | 150 | 3 | 280 | 0,8 | — | — |
| **Buoy** `boia` | sting | 4–12 | 1,8 | 0,2 | 0,55 | 40 | 8 | 70 | 1 | — | swim |
| **Cairn** `empilhado` | spit (stone) | 40–190 | 3,4 | 0,2 | 0,75 | 230 | 3 | 90 | 0,8 | — | — |
| **Cairn** `empilhado` | slam | 0–30 | 4,6 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Chameleon** `camaleao` | spit (gum) | 20–130 | 1,6 | 0,2 | 0,75 | 200 | 3 | -230 | 0,8 | — | — |
| **Chameleon** `camaleao` | bite | 0–9 | 4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Cloak** `capote` | spear | 4–24 | 3,6 | 0,2 | 0,5 | 60 | 7 | 90 | 1 | — | — |
| **Cloak** `capote` | spit (spike) | 40–150 | 3 | 0,2 | 0,75 | 200 | 3 | 90 | 0,35 | — | — |
| **Clothesline** `varal` | dive | 18–170 | 3,6 | 0,6 | 0,7 | 270 | 2 | 170 | 1 | — | fly, air |
| **Clothesline** `varal` | bite | 0–9 | 2,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Coralline** `coralino` | bite | 0–12 | 5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | swim |
| **Coralline** `coralino` | butt | 0–14 | 4 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | swim |
| **Dragonfly** `libelula` | bite | 0–9 | 1 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Egg** `ovo` | bite | 0–9 | 1,5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Egg** `ovo` | leap | 22–60 | 1,8 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Frost** `gelo` | dive | 18–170 | 4 | 0,6 | 0,7 | 270 | 2 | 170 | 1 | — | fly, air |
| **Frost** `gelo` | bite | 0–9 | 3,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Frost** `gelo` | spit (frost) | 40–170 | 1,6 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | — | — |
| **Fury** `furia` | bite | 0–9 | 7 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Fury** `furia` | leap | 22–130 | 6 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Fury** `furia` | tail | 0–24 | 4 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Garden** `jardim` | stomp | 0–22 | 6 | 0,3 | 0,9 | 0 | 22 | 150 | 1 | — | — |
| **Garden** `jardim` | tail | 0–24 | 5 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Geode** `geodo` | charge | 26–150 | 6 | 0,75 | 0,8 | 210 | 2 | 240 | 1 | — | — |
| **Geode** `geodo` | tail | 0–24 | 4 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Geode** `geodo` | butt | 0–12 | 4 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Gill** `guelra` | bite | 0–8 | 1,4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Gill** `guelra` | butt | 0–12 | 1 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Hamlet** `casario` | snap | 0–12 | 2,5 | 0,18 | 0,6 | 70 | 6 | 60 | 1 | — | — |
| **Hammer** `martelo` | charge | 26–160 | 6 | 0,75 | 0,8 | 290 | 2 | 240 | 1 | — | swim |
| **Hammer** `martelo` | bite | 0–10 | 4,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | swim |
| **Hand** `mao` | grab | 0–22 | 1 | 0,3 | 0,6 | 50 | 7 | -120 | 1 | — | — |
| **Horn** `chifre` | charge | 26–150 | 8 | 0,75 | 0,8 | 250 | 2 | 240 | 1 | — | — |
| **Horn** `chifre` | butt | 0–12 | 5 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Islet** `ilhota` | butt | 0–14 | 5 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | swim |
| **Jawbone** `mandibula` | bite | 0–14 | 8 | 0,2 | 0,8 | 110 | 7 | 90 | 1 | — | — |
| **Jawbone** `mandibula` | butt | 0–12 | 4 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Kite** `pipa` | sting | 4–26 | 3 | 0,2 | 0,55 | 40 | 3 | 70 | 1 | — | — |
| **Kite** `pipa` | dive | 18–170 | 2,6 | 0,6 | 0,7 | 270 | 2 | 170 | 1 | — | fly, air |
| **Lanternkeeper** `candeeiro` | spit (ember) | 40–120 | 2 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 2 | — |
| **Lanternkeeper** `candeeiro` | stomp | 0–12 | 2 | 0,3 | 0,9 | 0 | 12 | 150 | 1 | — | — |
| **Lash** `cilio` | butt | 0–12 | 0,8 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Leaf** `folha` | leap | 22–100 | 4 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Leaf** `folha` | bite | 0–9 | 3,5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Link** `elo` | bite | 0–9 | 1,2 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Link** `elo` | leap | 22–60 | 1,6 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Magma** `magma` | bite | 0–9 | 5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Magma** `magma` | spit (ember) | 40–170 | 3 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | — | — |
| **Magma** `magma` | tail | 0–24 | 3 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Maw** `bocarra` | snap | 0–6 | 8 | 0,24 | 1,4 | 0 | 14 | 30 | 1 | — | — |
| **Mire** `brejo` | leap | 22–80 | 5 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Mire** `brejo` | bite | 0–9 | 5,5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Mire** `brejo` | tail | 0–24 | 3 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Moth** `mariposa` | spit (dust) | 0–60 | 0,8 | 0,2 | 0,75 | 90 | 3 | 90 | 0,8 | — | — |
| **Necklace** `colar` | tail | 0–20 | 1,4 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | swim |
| **Needle** `agulha` | charge | 26–120 | 2 | 0,4 | 0,8 | 330 | 2 | 240 | 1 | — | swim |
| **Polar bear** `urso` | swipe | 0–18 | 2,6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Polar bear** `urso` | charge | 26–130 | 2,4 | 0,75 | 0,8 | 190 | 2 | 240 | 1 | — | — |
| **Polar bear** `urso` | slam | 0–24 | 2,6 | 0,32 | 0,8 | 0 | 26 | 180 | 1 | — | — |
| **Polar bear** `urso` | bite | 0–12 | 2,2 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Pulse** `pulso` | leap | 22–150 | 4,6 | 0,55 | 0,55 | 280 | 5 | 130 | 1 | — | — |
| **Pulse** `pulso` | bite | 0–9 | 4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Radio** `radio` | bite | 0–9 | 4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Radio** `radio` | leap | 22–100 | 3,8 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Razor** `navalha` | dive | 18–200 | 5 | 0,6 | 0,7 | 320 | 2 | 170 | 1 | — | fly, air |
| **Razor** `navalha` | swipe | 0–12 | 3,6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Ribbon** `fita` | tail | 0–24 | 1,6 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | swim |
| **Ribs** `costela` | spear | 4–24 | 5 | 0,2 | 0,5 | 60 | 7 | 90 | 1 | — | — |
| **Ribs** `costela` | swipe | 0–12 | 4 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Sailback** `veleiro` | bite | 0–14 | 2,6 | 0,16 | 0,4 | 60 | 3 | 90 | 1 | — | — |
| **Sailback** `veleiro` | stomp | 0–14 | 3 | 0,3 | 0,9 | 0 | 12 | 150 | 1 | — | — |
| **Salamander** `salamandra` | bite | 0–9 | 3 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Salamander** `salamandra` | tail | 0–24 | 2 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Sand** `areia` | leap | 22–70 | 5 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Sand** `areia` | bite | 0–9 | 4,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Scissors** `tesoura` | snap | 0–14 | 5 | 0,18 | 0,6 | 150 | 6 | 60 | 1 | — | swim |
| **Shadow** `sombra` | bite | 0–9 | 5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Shadow** `sombra` | swipe | 0–12 | 3,6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Siphon** `sifao` | spit (water) | 40–130 | 1,4 | 0,2 | 0,75 | 200 | 3 | 200 | 0,8 | — | — |
| **Siphon** `sifao` | stomp | 0–14 | 2,6 | 0,3 | 0,9 | 0 | 14 | 150 | 1 | — | — |
| **Skipper** `saltim` | butt | 0–20 | 1,6 | 0,2 | 0,5 | 210 | 2 | 280 | 1 | — | — |
| **Snowman** `snowman` | swipe | 0–14 | 4 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Strider** `estirao` | stomp | 0–22 | 6 | 0,3 | 0,9 | 0 | 22 | 150 | 1 | — | — |
| **Teapot** `bule` | spit (water) | 0–120 | 0,6 | 0,2 | 0,75 | 200 | 3 | 230 | 0,8 | — | — |
| **Tempest** `tempestade` | dive | 18–170 | 6,5 | 0,6 | 0,7 | 270 | 2 | 170 | 1 | — | fly, air |
| **Tempest** `tempestade` | spit (bolt) | 40–220 | 4 | 0,2 | 0,75 | 380 | 3 | 90 | 0,8 | — | — |
| **Tempest** `tempestade` | bite | 0–9 | 5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Tripod** `tripe` | charge | 26–150 | 4 | 0,75 | 0,8 | 260 | 2 | 240 | 1 | — | — |
| **Tripod** `tripe` | swipe | 0–12 | 3 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Umbrella** `guardachuva` | butt | 0–12 | 1,2 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Wheel** `roda` | charge | 26–110 | 3 | 0,75 | 0,8 | 240 | 2 | 240 | 1 | — | swim |
| **Wolf** `lobo` | bite | 0–12 | 1,5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Wolf** `lobo` | leap | 22–96 | 1,9 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Wolf** `lobo` | swipe | 0–14 | 1,2 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Alpha Dragon** `alfa` | bite | 0–46 | 11 | 0,2 | 0,45 | 110 | 11 | 50 | 1 | — | — |
| **Alpha Dragon** `alfa` | leap | 22–150 | 11 | 0,55 | 0,55 | 220 | 12 | 130 | 1 | — | — |
| **Alpha Dragon** `alfa` | tail | 0–24 | 8 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Alpha Dragon** `alfa` | spit (flame) | 40–250 | 4 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 3 | — |
| **Bear King** `ursorei` | swipe | 0–30 | 6 | 0,24 | 0,45 | 60 | 11 | 130 | 1 | — | — |
| **Bear King** `ursorei` | slam | 0–42 | 6,5 | 0,32 | 0,8 | 0 | 62 | 180 | 1 | — | — |
| **Bear King** `ursorei` | charge | 26–180 | 6 | 0,75 | 0,8 | 240 | 2 | 240 | 1 | — | — |
| **Bear King** `ursorei` | bite | 0–20 | 5 | 0,2 | 0,45 | 110 | 8 | 90 | 1 | — | — |
| **Blind Knot** `nocego` | grab | 0–40 | 12 | 0,4 | 1 | 120 | 12 | -120 | 1 | — | — |
| **Burden** `fardo` | slam | 0–40 | 7 | 0,32 | 0,8 | 0 | 60 | 180 | 1 | — | — |
| **Burden** `fardo` | swipe | 0–18 | 4,6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Burden** `fardo` | spit (spike) | 40–200 | 3,6 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 3 | — |
| **Colossus** `colosso` | swipe | 0–44 | 7 | 0,24 | 0,45 | 60 | 10 | 130 | 1 | — | — |
| **Colossus** `colosso` | slam | 0–44 | 7 | 0,32 | 0,8 | 0 | 70 | 180 | 1 | — | — |
| **Colossus** `colosso` | spit (bolt) | 40–240 | 4 | 0,2 | 0,75 | 330 | 3 | 90 | 0,8 | — | — |
| **Coral Queen** `coral` | swipe | 0–16 | 5 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Coral Queen** `coral` | spit (moon) | 40–220 | 4 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 2 | — |
| **Coral Queen** `coral` | slam | 0–30 | 5 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Eclipse** `eclipse` | grab | 0–40 | 12 | 0,5 | 1,2 | 160 | 14 | -120 | 1 | — | — |
| **Faceless** `semrosto` | swipe | 0–40 | 6,5 | 0,24 | 0,45 | 60 | 9 | 130 | 1 | — | — |
| **Faceless** `semrosto` | charge | 26–170 | 6 | 0,75 | 0,8 | 260 | 2 | 240 | 1 | — | — |
| **Faceless** `semrosto` | slam | 0–30 | 6 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Leviathan** `leviata` | bite | 0–26 | 14 | 0,42 | 1,5 | 260 | 13 | 40 | 1 | — | swim |
| **Onion** `cebola` | grab | 0–34 | 5 | 0,3 | 0,6 | 50 | 7 | -120 | 1 | — | — |
| **Onion** `cebola` | swipe | 0–30 | 5 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Onion** `cebola` | spit (dust) | 0–80 | 2 | 0,2 | 0,75 | 110 | 3 | 90 | 0,8 | 5 | — |
| **Phoenix** `fenix` | dive | 18–230 | 6 | 0,6 | 0,7 | 330 | 2 | 170 | 1 | — | fly, air |
| **Phoenix** `fenix` | spit (flame) | 40–230 | 3,4 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 3 | — |
| **Phoenix** `fenix` | swipe | 0–12 | 4 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Skraev** `skraev` | dive | 18–230 | 6 | 0,6 | 0,7 | 320 | 2 | 170 | 1 | — | fly, air |
| **Skraev** `skraev` | swipe | 0–30 | 5,5 | 0,24 | 0,45 | 60 | 11 | 130 | 1 | — | — |
| **Skraev** `skraev` | spit (moon) | 40–230 | 3,6 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 2 | — |
| **Skull** `caveira` | swipe | 0–20 | 5 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Skull** `caveira` | spit (flame) | 40–210 | 3,6 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 2 | — |
| **Skull** `caveira` | slam | 0–30 | 5 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Spearkin** `zagaia` | spear | 4–30 | 3,4 | 0,16 | 0,26 | 130 | 4 | 90 | 1 | — | — |
| **Spearkin** `zagaia` | spit (spike) | 60–260 | 3 | 0,14 | 0,3 | 340 | 3 | 90 | 0,8 | 1 | — |
| **Spearkin** `zagaia` | leap | 22–150 | 4 | 0,55 | 0,4 | 300 | 5 | 130 | 1 | — | — |
| **Spearkin** `zagaia` | sting | 4–26 | 3 | 0,2 | 0,4 | 40 | 3 | 150 | 1 | — | — |
| **Spiral** `espiral` | grab | 0–30 | 5 | 0,3 | 0,6 | 50 | 7 | -120 | 1 | — | — |
| **Spiral** `espiral` | swipe | 0–28 | 5 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Spiral** `espiral` | spit (ring) | 40–210 | 2,6 | 0,2 | 0,75 | 200 | 3 | 260 | 0,8 | 3 | — |
| **Tower** `torre` | stomp | 0–40 | 12 | 0,45 | 1,1 | 0 | 34 | 150 | 1 | — | — |
| **Wildwood Guardian** `mato` | swipe | 0–26 | 6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Wildwood Guardian** `mato` | slam | 0–30 | 6 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Wildwood Guardian** `mato` | spit (seed) | 40–190 | 3 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 3 | — |
| **Worm** `verme` | bite | 0–24 | 12 | 0,4 | 1,2 | 260 | 11 | 60 | 1 | — | — |
| **Worm** `verme` | leap | 22–90 | 12 | 0,55 | 0,55 | 260 | 11 | 130 | 1 | — | — |

---

<a id="docs-tabelas-temperamento"></a>

## Temperamento, reprodução e movimento

O temperamento é o ponto de partida; cada indivíduo nasce um pouco diferente e muda com o que vive. Os dias são do jogo. Em "corpo", a altura é em tijolos de 8 pixels, e a largura é quantos a mais de cada lado.

### Temperamento

| Espécie | Coragem | Ferocidade | Curiosidade | Tolerância | Lealdade | Ganância | Chuva | Simpatias e birras de nascença |
|---|---|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | 0,65 | 0,7 | 0,15 | 0,2 | 0,1 | 0,7 | — | Alpha Dragon 0,35 |
| **Arch** `arco` | 0,45 | 0,25 | 0,95 | 0,65 | 0,6 | 0,3 | — | — |
| **Bellows** `fole` | 0,3 | 0,15 | 0,6 | 0,75 | 0,6 | 0,3 | — | — |
| **Blind** `cego` | 0,65 | 0,7 | 0,3 | 0,3 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Bolt** `raio` | 0,55 | 0,6 | 0,6 | 0,3 | 0,3 | 0,3 | 0,6 | Alpha Dragon 0,35 |
| **Book** `livro` | 0,4 | 0,05 | 0,45 | 0,95 | 0,7 | 0,3 | — | — |
| **Bugle** `corneta` | 0,2 | 0,15 | 0,6 | 0,6 | 0,9 | 0,3 | — | — |
| **Buoy** `boia` | 0,5 | 0,05 | 0,1 | 0,9 | 0,2 | 0,3 | — | — |
| **Cairn** `empilhado` | 0,7 | 0,3 | 0,2 | 0,6 | 0,5 | 0,3 | — | — |
| **Chameleon** `camaleao` | 0,35 | 0,5 | 0,4 | 0,45 | 0,2 | 0,3 | — | Alpha Dragon 0,35 |
| **Cloak** `capote` | 0,55 | 0,45 | 0,7 | 0,5 | 0,95 | 0,7 | — | Hand -0,6, Moth 0,4, Strider 0,5 |
| **Clothesline** `varal` | 0,4 | 0,45 | 0,6 | 0,45 | 0,8 | 0,3 | — | Alpha Dragon 0,35 |
| **Coralline** `coralino` | 0,65 | 0,25 | 0,15 | 0,6 | 0,4 | 0,3 | — | Alpha Dragon 0,35 |
| **Dragonfly** `libelula` | 0,35 | 0,25 | 0,75 | 0,7 | 0,8 | 0,3 | — | Alpha Dragon 0,35, Garden 0,8, Strider 0,8 |
| **Egg** `ovo` | 0,35 | 0,55 | 0,8 | 0,4 | 0,85 | 0,8 | — | Alpha Dragon 0,35 |
| **Frost** `gelo` | 0,5 | 0,55 | 0,45 | 0,35 | 0,4 | 0,3 | — | Alpha Dragon 0,35, Magma -0,6 |
| **Fury** `furia` | 0,95 | 0,95 | 0,4 | 0,08 | 0,2 | 0,7 | — | Alpha Dragon 0,35 |
| **Garden** `jardim` | 0,7 | 0,12 | 0,2 | 0,9 | 0,7 | 0,3 | — | Alpha Dragon 0,35, Dragonfly 0,7 |
| **Geode** `geodo` | 0,6 | 0,3 | 0,25 | 0,55 | 0,5 | 0,3 | — | Alpha Dragon 0,35 |
| **Gill** `guelra` | 0,35 | 0,15 | 0,8 | 0,8 | 0,95 | 0,4 | 1 | Cloak -0,3 |
| **Glimmer** `lume` | 0,1 | 0,05 | 0,6 | 0,8 | 0,9 | 0,3 | — | — |
| **Hamlet** `casario` | 0,25 | 0,3 | 0,5 | 0,5 | 0,3 | 0,95 | — | — |
| **Hammer** `martelo` | 0,8 | 0,8 | 0,3 | 0,12 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Hand** `mao` | 0,3 | 0,2 | 0,85 | 0,5 | 0,2 | 1 | — | Cloak -0,3 |
| **Horn** `chifre` | 0,8 | 0,4 | 0,2 | 0,45 | 0,6 | 0,3 | — | Alpha Dragon 0,35 |
| **Islet** `ilhota` | 0,6 | 0,05 | 0,2 | 0,98 | 0,6 | 0,3 | — | — |
| **Jawbone** `mandibula` | 0,75 | 0,6 | 0,15 | 0,3 | 0,2 | 0,9 | — | Alpha Dragon 0,35 |
| **Kite** `pipa` | 0,4 | 0,45 | 0,7 | 0,45 | 0,4 | 0,3 | — | Alpha Dragon 0,35 |
| **Lanternkeeper** `candeeiro` | 0,45 | 0,3 | 0,7 | 0,6 | 0,35 | 0,3 | -0,6 | Moth 0,5 |
| **Lash** `cilio` | 0,25 | 0,15 | 1 | 0,6 | 0,4 | 0,3 | — | — |
| **Leaf** `folha` | 0,4 | 0,55 | 0,45 | 0,4 | 0,35 | 0,3 | 0,3 | Alpha Dragon 0,35 |
| **Link** `elo` | 0,3 | 0,4 | 0,7 | 0,5 | 1 | 0,3 | — | — |
| **Magma** `magma` | 0,7 | 0,62 | 0,35 | 0,35 | 0,4 | 0,5 | -0,8 | Alpha Dragon 0,35, Frost -0,6, Teapot -0,4 |
| **Maw** `bocarra` | 0,9 | 0,6 | 0,05 | 0,2 | 0,1 | 0,9 | — | — |
| **Mire** `brejo` | 0,6 | 0,6 | 0,2 | 0,3 | 0,3 | 0,6 | 0,8 | Alpha Dragon 0,35 |
| **Moth** `mariposa` | 0,25 | 0,1 | 0,8 | 0,8 | 0,7 | 0,3 | — | Alpha Dragon 0,35, Glimmer 0,7 |
| **Necklace** `colar` | 0,25 | 0,05 | 0,7 | 0,85 | 0,6 | 0,3 | — | — |
| **Needle** `agulha` | 0,3 | 0,45 | 0,4 | 0,4 | 0,9 | 0,3 | — | Alpha Dragon 0,35 |
| **Peeper** `espia` | 0,15 | 0,1 | 1 | 0,8 | 0,4 | 0,3 | — | — |
| **Polar bear** `urso` | 0,75 | 0,45 | 0,45 | 0,45 | 0,6 | 0,6 | — | Wolf -0,3, Bear King 0,5 |
| **Pulse** `pulso` | 0,6 | 0,55 | 0,65 | 0,4 | 0,4 | 0,3 | — | Alpha Dragon 0,35 |
| **Radio** `radio` | 0,55 | 0,65 | 0,45 | 0,35 | 0,9 | 0,3 | — | Alpha Dragon 0,35, Fury -0,8 |
| **Razor** `navalha` | 0,8 | 0,88 | 0,35 | 0,12 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Ribbon** `fita` | 0,2 | 0,1 | 0,5 | 0,6 | 0,85 | 0,3 | — | Alpha Dragon 0,35 |
| **Ribs** `costela` | 0,6 | 0,7 | 0,3 | 0,25 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Sailback** `veleiro` | 0,4 | 0,3 | 0,5 | 0,6 | 0,8 | 0,3 | — | — |
| **Salamander** `salamandra` | 0,4 | 0,3 | 0,9 | 0,7 | 0,8 | 0,3 | 1 | Alpha Dragon 0,35 |
| **Sand** `areia` | 0,55 | 0,65 | 0,3 | 0,3 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Scissors** `tesoura` | 0,65 | 0,6 | 0,35 | 0,25 | 0,3 | 0,3 | — | — |
| **Shadow** `sombra` | 0,5 | 0,75 | 0,5 | 0,2 | 0,2 | 0,3 | — | Alpha Dragon 0,35 |
| **Shoal** `cardume` | 0,1 | 0,02 | 0,4 | 0,8 | 1 | 0,3 | — | — |
| **Siphon** `sifao` | 0,45 | 0,35 | 0,55 | 0,55 | 0,6 | 0,3 | — | — |
| **Skipper** `saltim` | 0,3 | 0,2 | 0,95 | 0,65 | 0,7 | 0,75 | — | Hand -0,4 |
| **Slugpenguin** `penguin` | 0,5 | 0,35 | 0,7 | 0,6 | 0,75 | 0,45 | — | — |
| **Snowman** `snowman` | 1 | 0,8 | 0,2 | 0,25 | 0,4 | 0,3 | — | — |
| **Strider** `estirao` | 0,55 | 0,08 | 0,35 | 0,95 | 0,7 | 0,3 | — | Dragonfly 0,8, Cloak 0,75 |
| **Teapot** `bule` | 0,4 | 0,2 | 0,85 | 0,7 | 0,7 | 0,3 | 1 | Magma -0,5 |
| **Tempest** `tempestade` | 0,85 | 0,7 | 0,3 | 0,3 | 0,3 | 0,3 | 1 | Alpha Dragon 0,35 |
| **Tripod** `tripe` | 0,65 | 0,6 | 0,55 | 0,35 | 0,7 | 0,3 | — | — |
| **Umbrella** `guardachuva` | 0,25 | 0,15 | 0,5 | 0,75 | 0,5 | 0,3 | 0,5 | — |
| **Veil** `veu` | 0,8 | 0 | 0,5 | 1 | 0,5 | 0,3 | — | — |
| **Wheel** `roda` | 0,5 | 0,45 | 0,6 | 0,4 | 0,5 | 0,3 | — | — |
| **Wolf** `lobo` | 0,55 | 0,55 | 0,55 | 0,45 | 0,9 | 0,5 | — | Polar bear -0,35, Bear King -0,3, Snowman -0,1 |
| **Alpha Dragon** `alfa` | 1 | 0,8 | 0,5 | 0,2 | 0,2 | 0,8 | 0,6 | Alpha Dragon 0,3, Magma 0,3, Bolt 0,3, Geode 0,3, Leaf 0,3, Mire 0,3, Blind 0,3, Radio 0,3, Fury 0,3, Pulse 0,3, Chameleon 0,3, Shadow 0,3, Sand 0,3, Jawbone 0,3, Ribs 0,3, Horn 0,3, Egg 0,3, Garden 0,3, Frost 0,3, Clothesline 0,3, Dragonfly 0,3, Razor 0,3, Kite 0,3, Tempest 0,3, Moth 0,3, Salamander 0,3, Ribbon 0,3, Abyssal 0,3, Coralline 0,3, Hammer 0,3, Needle 0,3 |
| **Bear King** `ursorei` | 1 | 0,65 | 0,3 | 0,4 | 0,6 | 0,6 | 0,4 | Polar bear 0,5 |
| **Blind Knot** `nocego` | 1 | 0,95 | 0,4 | 0 | 0 | 0,3 | — | — |
| **Burden** `fardo` | 0,95 | 0,6 | 0,3 | 0,4 | 0,3 | 0,3 | — | — |
| **Colossus** `colosso` | 1 | 0,5 | 0,15 | 0,55 | 0,4 | 0,3 | — | — |
| **Coral Queen** `coral` | 0,95 | 0,5 | 0,4 | 0,5 | 0,5 | 0,6 | — | — |
| **Eclipse** `eclipse` | 1 | 0,85 | 0,3 | 0,05 | 0 | 0,3 | — | — |
| **Faceless** `semrosto` | 1 | 0,6 | 0,3 | 0,45 | 0,5 | 0,3 | — | — |
| **Leviathan** `leviata` | 1 | 0,9 | 0,3 | 0,02 | 0 | 0,9 | — | — |
| **Onion** `cebola` | 0,9 | 0,6 | 0,6 | 0,4 | 0,3 | 0,8 | — | — |
| **Phoenix** `fenix` | 1 | 0,55 | 0,4 | 0,4 | 0,4 | 0,3 | -0,8 | — |
| **Skraev** `skraev` | 0,95 | 0,55 | 0,75 | 0,35 | 0,3 | 0,4 | -0,3 | — |
| **Skull** `caveira` | 0,95 | 0,65 | 0,5 | 0,35 | 0,3 | 0,3 | — | — |
| **Spearkin** `zagaia` | 0,98 | 0,7 | 0,75 | 0,35 | 0,3 | 0,6 | — | Cloak 0,3 |
| **Spiral** `espiral` | 0,95 | 0,5 | 0,7 | 0,45 | 0,4 | 0,3 | — | — |
| **Tower** `torre` | 1 | 0,8 | 0,5 | 0,05 | 0 | 0,3 | — | — |
| **Wildwood Guardian** `mato` | 0,95 | 0,55 | 0,3 | 0,5 | 0,6 | 0,3 | — | — |
| **Worm** `verme` | 1 | 0,9 | 0,2 | 0,02 | 0 | 0,9 | — | — |

### Reprodução

| Espécie | Como | Ninhada | Espera (dias) | Crescer (dias) | Descanso (dias) | Ninho |
|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | ovo | 1–2 | 0,62 | 1,93 | 1,69 | fundo, água |
| **Arch** `arco` | ovo | 2–3 | 0,52 | 1,57 | 0,6 | oco, chão |
| **Bellows** `fole` | ovo | 2–4 | 0,49 | 1,46 | 0,55 | oco, chão |
| **Blind** `cego` | ovo | 1–2 | 0,58 | 1,79 | 0,88 | oco, teto |
| **Bolt** `raio` | ovo | 1–3 | 0,54 | 1,63 | 0,74 | oco, chão |
| **Book** `livro` | cria viva | 1 | 0,79 | 2,51 | 1,53 | fundo, água |
| **Bugle** `corneta` | ovo | 2–5 | 0,45 | 1,34 | 0,52 | oco, chão |
| **Buoy** `boia` | brota de um só | 1 | 0,5 | 1,5 | 1 | fundo, água |
| **Cairn** `empilhado` | brota de um só | 1 | 0,68 | 2,13 | 5 | oco, chão |
| **Chameleon** `camaleao` | ovo | 2–3 | 0,57 | 1,74 | 0,45 | oco, teto |
| **Cloak** `capote` | ovo | 2–3 | 0,48 | 1,43 | 1 | oco, chão |
| **Clothesline** `varal` | ovo | 2–3 | 0,52 | 1,57 | 1,18 | alto, oco |
| **Coralline** `coralino` | cria viva | 1 | 0,75 | 2,37 | 1,39 | fundo, água |
| **Dragonfly** `libelula` | ovo | 1–3 | 0,42 | 1,21 | 1,5 | alto, oco |
| **Egg** `ovo` | ovo | 3–5 | 0,44 | 0,7 | 0,36 | oco, chão |
| **Frost** `gelo` | ovo | 1–3 | 0,54 | 1,66 | 1,3 | oco, chão |
| **Fury** `furia` | ovo | 1–2 | 0,67 | 2,09 | 1,14 | oco, chão |
| **Garden** `jardim` | cria viva | 1 | 0,9 | 2,9 | 1,9 | oco, chão |
| **Geode** `geodo` | cria viva | 1 | 0,73 | 2,3 | 1,33 | oco, chão |
| **Gill** `guelra` | ovo | 2–3 | 0,49 | 1,46 | 0,61 | oco, chão |
| **Glimmer** `lume` | ovo | 2–3 | 0,43 | 1,24 | 1,7 | oco, chão |
| **Hamlet** `casario` | ovo | 2–3 | 0,49 | 1,46 | 0,61 | oco, chão |
| **Hammer** `martelo` | ovo | 1–3 | 0,65 | 2,01 | 0,5 | fundo, água |
| **Hand** `mao` | ovo | 2–4 | 0,47 | 1,39 | 0,45 | oco, teto |
| **Horn** `chifre` | cria viva | 1 | 0,79 | 2,51 | 1,53 | oco, chão |
| **Islet** `ilhota` | cria viva | 1 | 0,99 | 3,22 | 2,22 | fundo, água |
| **Jawbone** `mandibula` | ovo | 1–2 | 0,7 | 2,2 | 2,1 | oco, chão |
| **Kite** `pipa` | ovo | 2–3 | 0,49 | 1,46 | 1,04 | alto, oco |
| **Lanternkeeper** `candeeiro` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | oco, teto |
| **Lash** `cilio` | ovo | 1–2 | 0,42 | 1,21 | 1,8 | alto, oco |
| **Leaf** `folha` | ovo | 1–3 | 0,53 | 1,6 | 1,22 | oco, teto |
| **Link** `elo` | ovo | 3–5 | 0,43 | 1,27 | 0,45 | oco, chão |
| **Magma** `magma` | ovo | 1–2 | 0,62 | 1,93 | 1,69 | oco, teto |
| **Maw** `bocarra` | brota de um só | 1 | 0,79 | 2,51 | 4 | oco, chão |
| **Mire** `brejo` | ovo | 1–2 | 0,65 | 2,01 | 1,82 | oco, chão |
| **Moth** `mariposa` | ovo | 1–2 | 0,5 | 1,5 | 1,6 | alto, oco |
| **Necklace** `colar` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | fundo, água |
| **Needle** `agulha` | ovo | 3–5 | 0,44 | 0,7 | 0,36 | fundo, água |
| **Peeper** `espia` | brota de um só | 1–2 | 0,44 | 1,29 | 0,34 | oco, teto |
| **Polar bear** `urso` | cria viva | 1 | 0,77 | 2,44 | 1,46 | oco, chão |
| **Pulse** `pulso` | ovo | 1–2 | 0,6 | 1,84 | 0,92 | oco, chão |
| **Radio** `radio` | ovo | 1–3 | 0,56 | 1,71 | 0,81 | oco, chão |
| **Razor** `navalha` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | alto, oco |
| **Ribbon** `fita` | ovo | 1–3 | 0,54 | 1,63 | 0,74 | fundo, água |
| **Ribs** `costela` | ovo | 1–2 | 0,61 | 1,88 | 0,96 | oco, teto |
| **Sailback** `veleiro` | ovo | 1–3 | 0,58 | 1,76 | 0,86 | oco, chão |
| **Salamander** `salamandra` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | oco, chão |
| **Sand** `areia` | ovo | 1–2 | 0,6 | 1,84 | 0,92 | oco, chão |
| **Scissors** `tesoura` | ovo | 1–3 | 0,6 | 1,84 | 0,55 | fundo, água |
| **Shadow** `sombra` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | oco, teto |
| **Shoal** `cardume` | brota de um só | 1 | 0,48 | 1,43 | 2 | fundo, água |
| **Siphon** `sifao` | ovo | 1–2 | 0,58 | 1,79 | 0,88 | oco, chão |
| **Skipper** `saltim` | ovo | 2–3 | 0,47 | 1,39 | 0,55 | oco, chão |
| **Slugpenguin** `penguin` | ovo | 2–3 | 0,5 | 1,8 | 0,9 | oco, chão |
| **Snowman** `snowman` | brota de um só | 1 | 0,6 | 1,84 | 2,4 | oco, chão |
| **Strider** `estirao` | cria viva | 1 | 0,87 | 2,78 | 1,78 | oco, chão |
| **Teapot** `bule` | ovo | 2–4 | 0,48 | 1,43 | 0,5 | oco, chão |
| **Tempest** `tempestade` | ovo | 1–2 | 0,69 | 2,16 | 1,2 | alto, oco |
| **Tripod** `tripe` | ovo | 1–3 | 0,57 | 1,74 | 0,83 | oco, chão |
| **Umbrella** `guardachuva` | ovo | 2–5 | 0,45 | 1,34 | 0,52 | oco, chão |
| **Veil** `veu` | ovo | 1 | 0,54 | 1,66 | 4 | alto, oco |
| **Wheel** `roda` | ovo | 1–3 | 0,54 | 1,63 | 0,74 | fundo, água |
| **Wolf** `lobo` | ovo | 1–3 | 0,55 | 1,69 | 1,34 | oco, chão |
| **Alpha Dragon** `alfa` | não se multiplica | — | — | — | — | — |
| **Bear King** `ursorei` | não se multiplica | — | — | — | — | — |
| **Blind Knot** `nocego` | não se multiplica | — | — | — | — | — |
| **Burden** `fardo` | não se multiplica | — | — | — | — | — |
| **Colossus** `colosso` | não se multiplica | — | — | — | — | — |
| **Coral Queen** `coral` | não se multiplica | — | — | — | — | — |
| **Eclipse** `eclipse` | não se multiplica | — | — | — | — | — |
| **Faceless** `semrosto` | não se multiplica | — | — | — | — | — |
| **Leviathan** `leviata` | não se multiplica | — | — | — | — | — |
| **Onion** `cebola` | não se multiplica | — | — | — | — | — |
| **Phoenix** `fenix` | não se multiplica | — | — | — | — | — |
| **Skraev** `skraev` | não se multiplica | — | — | — | — | — |
| **Skull** `caveira` | não se multiplica | — | — | — | — | — |
| **Spearkin** `zagaia` | não se multiplica | — | — | — | — | — |
| **Spiral** `espiral` | não se multiplica | — | — | — | — | — |
| **Tower** `torre` | não se multiplica | — | — | — | — | — |
| **Wildwood Guardian** `mato` | não se multiplica | — | — | — | — | — |
| **Worm** `verme` | não se multiplica | — | — | — | — | — |

### Movimento, voz e materiais

| Espécie | Pula (altura) | Salto (distância) | Queda segura | Corpo (alto × largo) | Sabe | Na água | Voz | Deixa |
|---|---|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | espinha |
| **Arch** `arco` | 60 | 160 | 260 | 2 × 1 | — | boia | bell ×0,7 | — |
| **Bellows** `fole` | 34 | 110 | 260 | 2 × 0 | — | boia | wheeze ×1 | — |
| **Blind** `cego` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | click ×0,8 | osso |
| **Bolt** `raio` | 60 | 220 | 260 | 2 × 0 | — | boia | zap ×1 | ametista |
| **Book** `livro` | 0 | 0 | 260 | 3 × 1 | — | só vive nela | low ×1,5 | — |
| **Bugle** `corneta` | 34 | 110 | 260 | 2 × 0 | — | boia | horn ×1 | — |
| **Buoy** `boia` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | concha |
| **Cairn** `empilhado` | 24 | 130 | 260 | 3 × 1 | — | boia | stone ×0,9 | pedra |
| **Chameleon** `camaleao` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | chirp ×0,6 | bambu |
| **Cloak** `capote` | 44 | 120 | 260 | 3 × 0 | cipós | boia | click ×1,1 | madeira, bambu |
| **Clothesline** `varal` | 20 | 80 | 2000 | 2 × 0 | voar | boia | shriek ×1 | madeira, espinha |
| **Coralline** `coralino` | 0 | 0 | 260 | 3 × 0 | — | só vive nela | muda | coral |
| **Dragonfly** `libelula` | 20 | 80 | 2000 | 2 × 0 | voar | boia | buzz ×1 | — |
| **Egg** `ovo` | 34 | 110 | 260 | 2 × 0 | — | boia | chirp ×1,3 | osso |
| **Frost** `gelo` | 20 | 80 | 2000 | 2 × 0 | voar | boia | hiss ×1,1 | gelo |
| **Fury** `furia` | 56 | 190 | 260 | 3 × 1 | — | boia | roar ×1 | chifre, pyro |
| **Garden** `jardim` | 12 | 40 | 60 | 5 × 1 | — | mergulha | low ×1 | madeira |
| **Geode** `geodo` | 26 | 90 | 120 | 3 × 1 | — | mergulha | growl ×0,7 | ametista, pedra |
| **Gill** `guelra` | 38 | 120 | 260 | 2 × 0 | — | mergulha | bubble ×1,3 | concha |
| **Glimmer** `lume` | 34 | 110 | 260 | 2 × 0 | — | boia | bell ×1,2 | — |
| **Hamlet** `casario` | 34 | 110 | 260 | 2 × 0 | — | boia | click ×1,4 | concha, ferro |
| **Hammer** `martelo` | 0 | 0 | 260 | 3 × 0 | — | só vive nela | muda | espinha, osso |
| **Hand** `mao` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | click ×1,6 | ouro, ferro |
| **Horn** `chifre` | 34 | 90 | 120 | 4 × 1 | — | mergulha | roar ×0,7 | chifre |
| **Islet** `ilhota` | 0 | 0 | 260 | 3 × 2 | — | só vive nela | low ×0,8 | — |
| **Jawbone** `mandibula` | 26 | 90 | 120 | 3 × 1 | — | mergulha | roar ×0,8 | osso |
| **Kite** `pipa` | 20 | 80 | 2000 | 2 × 0 | voar | boia | shriek ×1,3 | bambu |
| **Lanternkeeper** `candeeiro` | 40 | 120 | 900 | 3 × 1 | paredes | não entra | click ×0,8 | ferro, pyro |
| **Lash** `cilio` | 20 | 80 | 2000 | 2 × 0 | voar | boia | bell ×0,8 | — |
| **Leaf** `folha` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | chirp ×0,8 | bambu, madeira |
| **Link** `elo` | 34 | 110 | 260 | 2 × 0 | — | boia | chirp ×1,5 | — |
| **Magma** `magma` | 40 | 120 | 900 | 2 × 0 | paredes, lava | não entra | growl ×0,9 | obsidiana, pyro |
| **Maw** `bocarra` | 0 | 0 | 260 | 2 × 1 | — | boia | low ×0,8 | osso |
| **Mire** `brejo` | 22 | 90 | 260 | 2 × 0 | — | mergulha | growl ×0,8 | osso, chifre |
| **Moth** `mariposa` | 20 | 80 | 2000 | 2 × 0 | voar | boia | purr ×1,2 | — |
| **Necklace** `colar` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | concha |
| **Needle** `agulha` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | espinha |
| **Peeper** `espia` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | bell ×0,6 | — |
| **Polar bear** `urso` | 26 | 90 | 120 | 3 × 1 | — | mergulha | growl ×0,75 | osso |
| **Pulse** `pulso` | 70 | 230 | 260 | 2 × 1 | — | boia | puff ×1 | pyro |
| **Radio** `radio` | 46 | 130 | 260 | 2 × 1 | — | boia | click ×1,2 | ferro |
| **Razor** `navalha` | 20 | 80 | 2000 | 2 × 0 | voar | boia | shriek ×0,8 | ferro |
| **Ribbon** `fita` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | espinha |
| **Ribs** `costela` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | click ×0,7 | osso |
| **Sailback** `veleiro` | 52 | 200 | 260 | 5 × 1 | — | boia | horn ×1,7 | osso, espinha |
| **Salamander** `salamandra` | 38 | 120 | 260 | 2 × 0 | — | mergulha | chirp ×0,9 | — |
| **Sand** `areia` | 46 | 130 | 260 | 2 × 1 | — | boia | hiss ×0,8 | pedra |
| **Scissors** `tesoura` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | ferro, concha |
| **Shadow** `sombra` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | hiss ×0,9 | obsidiana |
| **Shoal** `cardume` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | espinha |
| **Siphon** `sifao` | 46 | 130 | 260 | 4 × 1 | — | boia | bubble ×0,8 | — |
| **Skipper** `saltim` | 72 | 190 | 260 | 4 × 0 | cipós | boia | chirp ×1,3 | bambu |
| **Slugpenguin** `penguin` | 43 | 104 | 700 | 3 × 0 | cipós | mergulha | nutt ×1 | — |
| **Snowman** `snowman` | 0 | 0 | 60 | 3 × 0 | — | não entra | muda | madeira, gelo |
| **Strider** `estirao` | 12 | 40 | 60 | 9 × 1 | — | mergulha | low ×1,2 | madeira |
| **Teapot** `bule` | 34 | 110 | 260 | 2 × 0 | — | mergulha | puff ×1,4 | concha |
| **Tempest** `tempestade` | 20 | 80 | 2000 | 3 × 1 | voar | boia | roar ×1,1 | meteorito |
| **Tripod** `tripe` | 46 | 130 | 260 | 2 × 1 | — | boia | click ×1 | meteorito |
| **Umbrella** `guardachuva` | 20 | 80 | 2000 | 2 × 0 | voar | boia | flap ×1,2 | madeira |
| **Veil** `veu` | 20 | 80 | 2000 | 6 × 1 | voar | boia | bell ×0,5 | — |
| **Wheel** `roda` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | coral |
| **Wolf** `lobo` | 46 | 130 | 260 | 2 × 1 | — | boia | wail ×1,3 | osso |
| **Alpha Dragon** `alfa` | 60 | 200 | 2000 | 5 × 2 | voar | boia | roar ×0,55 | chifre, pyro |
| **Bear King** `ursorei` | 46 | 130 | 260 | 4 × 1 | — | boia | growl ×0,55 | gelo, chifre |
| **Blind Knot** `nocego` | 56 | 150 | 900 | 3 × 0 | paredes, cipós | não entra | deep ×0,8 | osso, diamante |
| **Burden** `fardo` | 40 | 120 | 900 | 6 × 1 | paredes | não entra | stone ×0,6 | diamante, ametista |
| **Colossus** `colosso` | 40 | 120 | 900 | 6 × 1 | paredes | não entra | stone ×0,45 | meteorito, ferro |
| **Coral Queen** `coral` | 20 | 80 | 2000 | 5 × 1 | voar | boia | wail ×1 | coral, concha |
| **Eclipse** `eclipse` | 20 | 80 | 2000 | 4 × 2 | voar | boia | deep ×0,6 | obsidiana, meteorito |
| **Faceless** `semrosto` | 42 | 130 | 120 | 6 × 1 | — | mergulha | stone ×0,7 | ouro, ferro |
| **Leviathan** `leviata` | 0 | 0 | 260 | 3 × 1 | — | só vive nela | deep ×0,5 | espinha, osso |
| **Onion** `cebola` | 40 | 130 | 120 | 6 × 1 | — | mergulha | wail ×0,7 | espinha, concha |
| **Phoenix** `fenix` | 20 | 80 | 2000 | 4 × 2 | voar, lava | boia | shriek ×0,6 | fenix |
| **Skraev** `skraev` | 20 | 80 | 2000 | 5 × 1 | voar | boia | shriek ×0,55 | gelo, ametista |
| **Skull** `caveira` | 44 | 140 | 120 | 6 × 1 | — | mergulha | wail ×0,55 | osso, chifre |
| **Spearkin** `zagaia` | 64 | 200 | 900 | 4 × 0 | paredes, cipós | mergulha | shriek ×0,8 | bambu, espinha |
| **Spiral** `espiral` | 20 | 80 | 2000 | 6 × 1 | voar | boia | wail ×0,8 | gelo, diamante |
| **Tower** `torre` | 70 | 150 | 400 | 6 × 1 | paredes | não entra | deep ×0,4 | ferro, ouro |
| **Wildwood Guardian** `mato` | 40 | 120 | 900 | 5 × 0 | paredes | mergulha | roar ×0,6 | bambu, madeira |
| **Worm** `verme` | 60 | 160 | 900 | 2 × 0 | paredes | mergulha | deep ×0,7 | pedra, diamante |

---

<a id="docs-tabelas-populacao"></a>

## População

Quantos há no começo de um mundo (sorteado entre o mínimo e o máximo), até onde os ninhos vingam na região e no mundo inteiro. O rei dos pinguins é apex e mora na vila.

### Por região

| Espécie | Região | No começo | Teto da região |
|---|---|---|---|
| **Abyssal** `abissal` | Crystal Caves | 2–3 | 5 |
| **Abyssal** `abissal` | Abyss | 2–3 | 5 |
| **Arch** `arco` | Crater | 2–3 | 5 |
| **Arch** `arco` | Crystal Caves | 2–3 | 5 |
| **Arch** `arco` | Hive | 2–3 | 5 |
| **Bellows** `fole` | Valley | 2–3 | 5 |
| **Bellows** `fole` | Swamp | 2–3 | 5 |
| **Bellows** `fole` | Mushroom Woods | 2–3 | 5 |
| **Blind** `cego` | Crystal Caves | 2–3 | 5 |
| **Blind** `cego` | Mine | 2–3 | 5 |
| **Bolt** `raio` | Peaks | 2–3 | 5 |
| **Bolt** `raio` | Crater | 2–3 | 5 |
| **Bolt** `raio` | Plains | 2–3 | 5 |
| **Book** `livro` | Reef | 2–3 | 5 |
| **Book** `livro` | Abyss | 2–3 | 5 |
| **Bugle** `corneta` | Valley | 2–4 | 7 |
| **Bugle** `corneta` | Forest | 2–4 | 7 |
| **Bugle** `corneta` | Plains | 2–4 | 7 |
| **Bugle** `corneta` | Burnt Woods | 2–4 | 7 |
| **Buoy** `boia` | Reef | 2–6 | 9 |
| **Buoy** `boia` | Abyss | 2–3 | 5 |
| **Cairn** `empilhado` | Ruins | 2–3 | 5 |
| **Cairn** `empilhado` | Giants' Graveyard | 2–3 | 5 |
| **Cairn** `empilhado` | Mine | 2–3 | 5 |
| **Cairn** `empilhado` | Desert | 2–3 | 5 |
| **Chameleon** `camaleao` | Swamp | 2–3 | 5 |
| **Chameleon** `camaleao` | Hive | 2–3 | 5 |
| **Chameleon** `camaleao` | Canopy | 2–3 | 5 |
| **Cloak** `capote` | Forest | 4–6 | 9 |
| **Cloak** `capote` | Canopy | 4–6 | 9 |
| **Clothesline** `varal` | Coast | 2–3 | 5 |
| **Clothesline** `varal` | Plains | 2–3 | 5 |
| **Clothesline** `varal` | Desert | 2–3 | 5 |
| **Coralline** `coralino` | Reef | 2–3 | 5 |
| **Dragonfly** `libelula` | Forest | 4–6 | 9 |
| **Dragonfly** `libelula` | Hive | 4–6 | 9 |
| **Dragonfly** `libelula` | Canopy | 4–6 | 9 |
| **Egg** `ovo` | Giants' Graveyard | 4–6 | 9 |
| **Egg** `ovo` | Volcano | 4–6 | 9 |
| **Egg** `ovo` | Desert | 4–6 | 9 |
| **Frost** `gelo` | Valley | 2–3 | 5 |
| **Frost** `gelo` | Peaks | 2–3 | 5 |
| **Frost** `gelo` | Salt Flats | 2–3 | 5 |
| **Fury** `furia` | Valley | 2–3 | 5 |
| **Fury** `furia` | Burnt Woods | 2–3 | 5 |
| **Garden** `jardim` | Forest | 2–3 | 5 |
| **Garden** `jardim` | Swamp | 2–3 | 5 |
| **Geode** `geodo` | Crystal Caves | 2–4 | 7 |
| **Geode** `geodo` | Mine | 2–3 | 5 |
| **Gill** `guelra` | Coast | 3–5 | 8 |
| **Gill** `guelra` | Swamp | 3–5 | 8 |
| **Gill** `guelra` | Salt Flats | 3–5 | 8 |
| **Glimmer** `lume` | Village | 3–5 | 8 |
| **Glimmer** `lume` | Forest | 3–5 | 8 |
| **Glimmer** `lume` | Crystal Caves | 3–5 | 8 |
| **Glimmer** `lume` | Temple | 3–5 | 8 |
| **Glimmer** `lume` | Mine | 3–5 | 8 |
| **Glimmer** `lume` | Mushroom Woods | 3–5 | 8 |
| **Hamlet** `casario` | Coast | 2–3 | 5 |
| **Hamlet** `casario` | Ruins | 2–3 | 5 |
| **Hamlet** `casario` | Salt Flats | 2–3 | 5 |
| **Hamlet** `casario` | Mine | 2–3 | 5 |
| **Hammer** `martelo` | Reef | 2–3 | 5 |
| **Hammer** `martelo` | Abyss | 2–3 | 5 |
| **Hand** `mao` | Village | 2–3 | 5 |
| **Hand** `mao` | Ruins | 2–3 | 5 |
| **Hand** `mao` | Crystal Caves | 2–3 | 5 |
| **Hand** `mao` | Mine | 2–3 | 5 |
| **Horn** `chifre` | Valley | 2–3 | 5 |
| **Horn** `chifre` | Plains | 2–3 | 5 |
| **Islet** `ilhota` | Reef | 2–3 | 5 |
| **Jawbone** `mandibula` | Giants' Graveyard | 2–3 | 5 |
| **Jawbone** `mandibula` | Salt Flats | 2–3 | 5 |
| **Kite** `pipa` | Coast | 2–3 | 5 |
| **Kite** `pipa` | Peaks | 2–3 | 5 |
| **Kite** `pipa` | Plains | 2–3 | 5 |
| **Lanternkeeper** `candeeiro` | Ruins | 2–3 | 5 |
| **Lanternkeeper** `candeeiro` | Mine | 2–3 | 5 |
| **Lash** `cilio` | Ruins | 2–3 | 5 |
| **Lash** `cilio` | Hive | 2–3 | 5 |
| **Lash** `cilio` | Canopy | 2–3 | 5 |
| **Leaf** `folha` | Forest | 2–3 | 5 |
| **Leaf** `folha` | Canopy | 2–3 | 5 |
| **Link** `elo` | Village | 4–6 | 9 |
| **Link** `elo` | Mine | 4–6 | 9 |
| **Link** `elo` | Mushroom Woods | 4–6 | 9 |
| **Link** `elo` | Burnt Woods | 4–6 | 9 |
| **Magma** `magma` | Volcano | 2–3 | 5 |
| **Magma** `magma` | Burnt Woods | 2–3 | 5 |
| **Maw** `bocarra` | Swamp | 2–3 | 5 |
| **Maw** `bocarra` | Crater | 2–3 | 5 |
| **Maw** `bocarra` | Mushroom Woods | 2–3 | 5 |
| **Mire** `brejo` | Swamp | 2–3 | 5 |
| **Mire** `brejo` | Mushroom Woods | 2–3 | 5 |
| **Moth** `mariposa` | Crystal Caves | 2–3 | 5 |
| **Moth** `mariposa` | Mushroom Woods | 2–3 | 5 |
| **Moth** `mariposa` | Canopy | 2–3 | 5 |
| **Necklace** `colar` | Crystal Caves | 2–3 | 5 |
| **Necklace** `colar` | Abyss | 2–3 | 5 |
| **Needle** `agulha` | Coast | 3–5 | 8 |
| **Needle** `agulha` | Reef | 3–5 | 8 |
| **Needle** `agulha` | Crystal Caves | 3–5 | 8 |
| **Needle** `agulha` | Abyss | 3–5 | 8 |
| **Peeper** `espia` | Valley | 2–3 | 5 |
| **Peeper** `espia` | Ruins | 2–3 | 5 |
| **Peeper** `espia` | Crystal Caves | 2–3 | 5 |
| **Peeper** `espia` | Mushroom Woods | 2–3 | 5 |
| **Polar bear** `urso` | Coast | 2–3 | 5 |
| **Polar bear** `urso` | Peaks | 2–3 | 5 |
| **Pulse** `pulso` | Volcano | 2–3 | 5 |
| **Pulse** `pulso` | Burnt Woods | 2–3 | 5 |
| **Radio** `radio` | Ruins | 3–4 | 7 |
| **Radio** `radio` | Plains | 3–4 | 7 |
| **Razor** `navalha` | Peaks | 2–3 | 5 |
| **Razor** `navalha` | Volcano | 2–3 | 5 |
| **Ribbon** `fita` | Reef | 2–3 | 5 |
| **Ribbon** `fita` | Abyss | 2–3 | 5 |
| **Ribs** `costela` | Peaks | 2–3 | 5 |
| **Ribs** `costela` | Giants' Graveyard | 2–3 | 5 |
| **Sailback** `veleiro` | Salt Flats | 2–4 | 7 |
| **Sailback** `veleiro` | Plains | 2–4 | 7 |
| **Sailback** `veleiro` | Desert | 2–4 | 7 |
| **Salamander** `salamandra` | Swamp | 2–3 | 5 |
| **Salamander** `salamandra` | Crystal Caves | 2–3 | 5 |
| **Salamander** `salamandra` | Mushroom Woods | 2–3 | 5 |
| **Sand** `areia` | Crater | 2–3 | 5 |
| **Sand** `areia` | Desert | 2–3 | 5 |
| **Scissors** `tesoura` | Coast | 2–3 | 5 |
| **Scissors** `tesoura` | Reef | 2–3 | 5 |
| **Scissors** `tesoura` | Abyss | 2–3 | 5 |
| **Shadow** `sombra` | Ruins | 2–3 | 5 |
| **Shadow** `sombra` | Giants' Graveyard | 2–3 | 5 |
| **Shadow** `sombra` | Burnt Woods | 2–3 | 5 |
| **Shoal** `cardume` | Coast | 2–3 | 5 |
| **Shoal** `cardume` | Reef | 2–3 | 5 |
| **Shoal** `cardume` | Crystal Caves | 2–3 | 5 |
| **Shoal** `cardume` | Abyss | 2–3 | 5 |
| **Siphon** `sifao` | Forest | 2–3 | 5 |
| **Siphon** `sifao` | Swamp | 2–3 | 5 |
| **Siphon** `sifao` | Hive | 2–3 | 5 |
| **Skipper** `saltim` | Canopy | 2–4 | 7 |
| **Skipper** `saltim` | Plains | 2–4 | 7 |
| **Snowman** `snowman` | Valley | 2–4 | 7 |
| **Strider** `estirao` | Swamp | 2–3 | 5 |
| **Strider** `estirao` | Desert | 2–3 | 5 |
| **Teapot** `bule` | Coast | 2–3 | 5 |
| **Teapot** `bule` | Swamp | 2–3 | 5 |
| **Teapot** `bule` | Salt Flats | 2–3 | 5 |
| **Teapot** `bule` | Desert | 2–3 | 5 |
| **Tempest** `tempestade` | Peaks | 2–3 | 5 |
| **Tempest** `tempestade` | Plains | 2–3 | 5 |
| **Tripod** `tripe` | Crater | 2–3 | 5 |
| **Tripod** `tripe` | Desert | 2–3 | 5 |
| **Umbrella** `guardachuva` | Coast | 2–3 | 5 |
| **Umbrella** `guardachuva` | Peaks | 2–3 | 5 |
| **Umbrella** `guardachuva` | Canopy | 2–3 | 5 |
| **Veil** `veu` | Swamp | 2–3 | 5 |
| **Veil** `veu` | Salt Flats | 2–3 | 5 |
| **Wheel** `roda` | Reef | 2–3 | 5 |
| **Wheel** `roda` | Abyss | 2–3 | 5 |
| **Wolf** `lobo` | Valley | 3–5 | 8 |
| **Wolf** `lobo` | Peaks | 3–5 | 8 |

### No mundo inteiro

| Espécie | Limite no mundo |
|---|---|
| **Abyssal** `abissal` | 4 |
| **Arch** `arco` | 7 |
| **Bellows** `fole` | 7 |
| **Blind** `cego` | 4 |
| **Bolt** `raio` | 6 |
| **Book** `livro` | 5 |
| **Bugle** `corneta` | 12 |
| **Buoy** `boia` | 7 |
| **Cairn** `empilhado` | 9 |
| **Chameleon** `camaleao` | 6 |
| **Cloak** `capote` | 9 |
| **Clothesline** `varal` | 7 |
| **Coralline** `coralino` | 4 |
| **Dragonfly** `libelula` | 14 |
| **Egg** `ovo` | 14 |
| **Frost** `gelo` | 6 |
| **Fury** `furia` | 4 |
| **Garden** `jardim` | 5 |
| **Geode** `geodo` | 6 |
| **Gill** `guelra` | 12 |
| **Glimmer** `lume` | 22 |
| **Hamlet** `casario` | 9 |
| **Hammer** `martelo` | 4 |
| **Hand** `mao` | 9 |
| **Horn** `chifre` | 5 |
| **Islet** `ilhota` | 4 |
| **Jawbone** `mandibula` | 4 |
| **Kite** `pipa` | 7 |
| **Lanternkeeper** `candeeiro` | 5 |
| **Lash** `cilio` | 7 |
| **Leaf** `folha` | 4 |
| **Link** `elo` | 18 |
| **Magma** `magma` | 4 |
| **Maw** `bocarra` | 6 |
| **Mire** `brejo` | 4 |
| **Moth** `mariposa` | 7 |
| **Necklace** `colar` | 5 |
| **Needle** `agulha` | 15 |
| **Peeper** `espia` | 9 |
| **Polar bear** `urso` | 4 |
| **Pulse** `pulso` | 4 |
| **Radio** `radio` | 5 |
| **Razor** `navalha` | 4 |
| **Ribbon** `fita` | 5 |
| **Ribs** `costela` | 4 |
| **Sailback** `veleiro` | 9 |
| **Salamander** `salamandra` | 7 |
| **Sand** `areia` | 4 |
| **Scissors** `tesoura` | 6 |
| **Shadow** `sombra` | 6 |
| **Shoal** `cardume` | 9 |
| **Siphon** `sifao` | 7 |
| **Skipper** `saltim` | 7 |
| **Slugpenguin** `penguin` | 31 |
| **Snowman** `snowman` | 4 |
| **Strider** `estirao` | 5 |
| **Teapot** `bule` | 9 |
| **Tempest** `tempestade` | 4 |
| **Tripod** `tripe` | 4 |
| **Umbrella** `guardachuva` | 7 |
| **Veil** `veu` | 5 |
| **Wheel** `roda` | 5 |
| **Wolf** `lobo` | 6 |

### Apex

| Apex | Jeito | Sala em que começa |
|---|---|---|
| **Alpha Dragon** `alfa` | errante | `ru4` |
| **Coral Queen** `coral` | da toca | `re4` |
| **Wildwood Guardian** `mato` | caçador | `bo5` |
| **Onion** `cebola` | da toca | `pa4` |
| **Burden** `fardo` | caçador | `ct4` |
| **Colossus** `colosso` | caçador | `cr2` |
| **Skull** `caveira` | da toca | `os2` |
| **Faceless** `semrosto` | da toca | `ru3` |
| **Phoenix** `fenix` | caçador | `vu4` |
| **Spiral** `espiral` | da toca | `pi3` |
| **Bear King** `ursorei` | caçador | `va5` |
| **Skraev** `skraev` | caçador | `pi4` |
| **Leviathan** `leviata` | de catástrofe | `ab6` |
| **Worm** `verme` | de catástrofe | `du5` |
| **Tower** `torre` | de catástrofe | `pl3` |
| **Eclipse** `eclipse` | de catástrofe | `pl5` |
| **Blind Knot** `nocego` | de catástrofe | `mi6` |
| **Spearkin** `zagaia` | caçador | `cp5` |

---

<a id="docs-tabelas-materiais"></a>

## Materiais

O cabo define o ritmo e o peso, com até 8% de bônus nas pesadas. A ponta define o efeito. As lendárias dão o dobro do dano e exigem duas peças lendárias.

### Os materiais

| Material | Ponta | Densidade | Entre espetos (s) | Carga cheia (s) | Movimento (×) | Valor de troca | História (no jogo) |
|---|---|---|---|---|---|---|---|
| **Bamboo** `bambu` | Cortar | 0,7 | 0,49 | 0,35 | 1,05 | 1 | Cut green, hardened in fire. Still sprouting. |
| **Phoenix feather** `fenix` | Cortar | 0,75 | 0,52 | 0,38 | 1,04 | 4,6 | It fell burning and never went out. |
| **Fishbone** `espinha` | Fisgar | 0,8 | 0,56 | 0,4 | 1,03 | 1,2 | A swordfish. The hook of whoever lost it is still there. |
| **Ice crystal** `gelo` | Cortar | 0,85 | 0,6 | 0,43 | 1,02 | 1,6 | Froze in a single winter, with a small berry inside. |
| **Bone** `osso` | Fisgar | 0,9 | 0,63 | 0,45 | 1,02 | 1,2 | The jaw of an old wolf. What it bites, it keeps. |
| **Horn** `chifre` | Fisgar | 0,95 | 0,66 | 0,48 | 1,01 | 1,8 | From the leader of the herd. The gold was a gift, the mane is its own. |
| **Wood** `madeira` | Cortar | 1 | 0,7 | 0,5 | 1 | 1 | The first one. Carved by knife, with a strip of the scarf. |
| **Amethyst** `ametista` | Esmagar | 1,05 | 0,74 | 0,53 | 0,99 | 2,2 | An ugly stone outside. It split, and the color was within. |
| **Coral** `coral` | Fisgar | 1,1 | 0,77 | 0,55 | 0,98 | 1,8 | A whole reef. The anemone still feels the tide. |
| **Shell** `concha` | Fisgar | 1,15 | 0,81 | 0,57 | 0,98 | 1,5 | The snail points. The fan keeps a pearl. |
| **Stone** `pedra` | Esmagar | 1,2 | 0,84 | 0,6 | 0,97 | 1,2 | A shard of an ancient stone. The mark still glows. |
| **Pyro ore** `pyro` | Esmagar | 1,25 | 0,88 | 0,63 | 0,96 | 2,6 | It never cooled. Fire runs beneath the crust. |
| **Obsidian** `obsidiana` | Cortar | 1,3 | 0,91 | 0,65 | 0,95 | 2,4 | Volcano glass, chipped for a king no one remembers. |
| **Diamond** `diamante` | Cortar | 1,35 | 0,95 | 0,68 | 0,94 | 4 | The stone of a crown. Its wearer fell; it did not. |
| **Iron** `ferro` | Cortar | 1,4 | 0,98 | 0,7 | 0,94 | 2,4 | Every war. It broke once, and the mend is gold. |
| **Gold** `ouro` | Esmagar | 1,45 | 1,01 | 0,73 | 0,93 | 3,6 | The sun of the temple. Now and then, the eye blinks. |
| **Meteorite** `meteorito` | Esmagar | 1,5 | 1,05 | 0,75 | 0,92 | 4,2 | It fell in pieces. They still want to join. |
| **Stick** `espeto` | Cortar | 1 | 0,7 | 0,5 | 1 | 0,4 | A branch and a knife. Every penguin makes one. |
| **King** `rei` | Cortar | 1,55 | 1,09 | 0,78 | 0,91 | 9 | It belonged to every king. It changes hands only one way. |

### Onde se acham

| Região | O que a terra dá (peso no sorteio) |
|---|---|
| Coast | madeira 4, concha 2 |
| Reef | coral 3 (no fundo), concha 2,4 (no fundo) |
| Village | madeira 2, pedra 1 |
| Valley | gelo 2, pedra 1, madeira 1 |
| Peaks | gelo 3, pedra 1 |
| Forest | bambu 3, madeira 2,4, resin 1,4 |
| Swamp | madeira 2, bambu 1,4, resin 1 |
| Ruins | pedra 3, ferro 2,2, ouro 0,25 (difícil) |
| Giants' Graveyard | osso 4, pedra 1 |
| Volcano | obsidiana 2, pyro 2 |
| Crater | pedra 1,4, meteorito 0,8 (difícil), ferro 0,6 |
| Crystal Caves | ametista 3, pedra 1, diamante 0,22 (difícil) |
| Temple | — |
| Salt Flats | pedra 1,6, concha 1,2, madeira 1, osso 0,6 |
| Abyss | coral 2 (no fundo), concha 1 (no fundo), obsidiana 0,5 (no fundo), meteorito 0,12 (no fundo) |
| Mine | ferro 3, pedra 2, madeira 1,2, ouro 0,4 (difícil), diamante 0,18 (difícil) |
| Mushroom Woods | resin 1,6, bambu 1,2, madeira 1 |
| Hive | resin 3, pedra 0,8, madeira 0,5 |
| Canopy | bambu 2,6, madeira 2,4, resin 1,6 |
| Plains | madeira 2, pedra 1,6, bambu 1 |
| Burnt Woods | madeira 1,6, pyro 1, obsidiana 0,6, osso 0,8 |
| Desert | pedra 2, osso 1,4, ferro 0,7, ouro 0,22 (difícil), meteorito 0,16 (difícil) |

---

<a id="docs-tabelas-frutas"></a>

## Frutas

Madura, uma fruta passa do ponto depois de 1,7 dia, cai, e apodrece em 0,6 dia; o pé caído leva 5 dias. Calorias na mesma conta da fome (constantes.md).

| Fruta | Calorias | Amadurece (dias) | Por pé | Nasce de | Regiões (pés por tela) | Nota |
|---|---|---|---|---|---|---|
| `gota` | 26 | 2,1 | 1–2 | floor, branch, vine | Coast 0,33, Village 0,28, Salt Flats 0,1 | — |
| `bago` | 18 | 2,3 | 2–3 | floor | Valley 0,3, Coast 0,08, Village 0,07, Plains 0,3, Burnt Woods 0,1 | — |
| `sino` | 26 | 2,6 | 1–2 | roof, branch, vine | Peaks 0,2, Valley 0,04, Canopy 0,14 | — |
| `vagem` | 22 | 2 | 1–3 | branch, vine, roof | Forest 0,66, Swamp 0,14, Ruins 0,07, Canopy 0,5, Plains 0,12 | — |
| `figo` | 30 | 2,2 | 1–2 | vine, roof, branch, floor | Swamp 0,52, Ruins 0,19, Village 0,07, Forest 0,19, Hive 0,4, Canopy 0,16, Desert 0,07 | — |
| `uva` | 16 | 2,1 | 2–3 | deep | Reef 0,44, Coast 0,17, Swamp 0,14, Crystal Caves 0,08, Abyss 0,34, Mine 0,06, Desert 0,05 | cresce no escuro, dá ar |
| `farol` | 24 | 2,6 | 1–2 | roof, floor | Crystal Caves 0,25, Giants' Graveyard 0,07, Crater 0,08, Forest 0,06, Temple 0,17, Mushroom Woods 0,46, Mine 0,18, Salt Flats 0,06 | cresce no escuro, brilha |
| `ourico` | 34 | 2,8 | 1 | floor, roof | Giants' Graveyard 0,19, Crater 0,19, Ruins 0,11, Desert 0,16, Salt Flats 0,1, Mine 0,06 | — |
| `brasa` | 28 | 2,4 | 1–2 | floor | Volcano 0,22, Crater 0,06, Burnt Woods 0,14 | cresce no escuro, brilha |

---

<a id="docs-tabelas-salas"></a>

## Salas

116 salas em 22 regiões, numa grade só (uma tela = 48 × 24 tijolos de 8 pixels). Há 15 quedas d'água e 52 tocas.

### Coast `coast`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `co1` | 0, 8 | 3 × 1 | open | wreck | água 0,72 | dir. `co2`, baixo `co4` (queda d’água), cima `sa5` | `vi1` | esconderijo |
| `co2` | 3, 8 | 3 × 1 | open | lighthouse | — | esq. `co1`, dir. `vi2`, cima `co3`, baixo `co5` | `re3` | esconderijo |
| `co3` | 3, 6 | 2 × 2 | cliff | bridge | — | baixo `co2`, dir. `vi1`, cima `sa1`, esq. `sa5` | — | — |
| `co4` | 0, 9 | 2 × 1 | flood | — | água 0,7 | cima `co1` (queda d’água), dir. `co5`, baixo `re1` (queda d’água) | `ab3` | — |
| `co5` | 2, 9 | 4 × 1 | cave | camp | — | esq. `co4`, cima `co2`, baixo `re5`, dir. `cr5` | `re2` | esconderijo |

### Reef `reef`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `re1` | 0, 10 | 3 × 1 | flood | — | água 0,42 | cima `co4` (queda d’água), dir. `re5`, baixo `re2` (queda d’água) | — | — |
| `re2` | 0, 11 | 2 × 2 | flood | idol | água 0,2 | cima `re1` (queda d’água), dir. `re3`, dir. `re4`, baixo `ab1` (queda d’água) | `co5` | — |
| `re3` | 2, 11 | 3 × 1 | flood | — | água 0,38 | esq. `re2`, cima `re5` (queda d’água), baixo `re4` (queda d’água) | `co2` | — |
| `re4` | 2, 12 | 4 × 2 | flood | nest | água 0,22 | cima `re3` (queda d’água), esq. `re2`, baixo `ab2` (queda d’água) | `ct3` | — |
| `re5` | 3, 10 | 3 × 1 | flood | — | água 0,42 | cima `co5`, esq. `re1`, baixo `re3` (queda d’água) | `ct5` | — |

### Village `village`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `vi1` | 5, 5 | 2 × 3 | open | igloos, market, hearth | — | esq. `co3`, baixo `vi2`, dir. `ca1`, esq. `sa1` | `co1`, `cr5` | — |
| `vi2` | 6, 8 | 2 × 1 | cave | camp | — | esq. `co2`, cima `vi1`, baixo `cr5` | `ca2` | esconderijo |
| `ca1` | 7, 5 | 1 × 3 | built | gate, statues | — | esq. `vi1`, dir. `ca2`, cima `ca3` | — | — |
| `ca2` | 8, 5 | 2 × 2 | built | throne | — | esq. `ca1`, dir. `va3`, baixo `te1` | `vi2` | — |
| `ca3` | 7, 2 | 1 × 3 | shaft | tower | — | baixo `ca1`, dir. `pi6`, esq. `sa3`, esq. `sa7` | — | — |

### Valley `valley`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `va1` | 10, 7 | 2 × 1 | open | totem | — | dir. `va2`, cima `va3`, baixo `va4` | `pi6`, `pi2` | esconderijo |
| `va2` | 12, 7 | 3 × 2 | open | arena | — | esq. `va1`, esq. `va4`, cima `va5`, dir. `bo1`, dir. `bo4`, baixo `ct2` | `va3` | — |
| `va3` | 10, 5 | 3 × 2 | open | graves | — | esq. `ca2`, baixo `va1`, dir. `va5`, cima `pi1` | `va2` | esconderijo |
| `va4` | 10, 8 | 2 × 1 | cave | nest | — | cima `va1`, dir. `va2`, baixo `ct1` | `ct3`, `mi1` | esconderijo |
| `va5` | 13, 5 | 3 × 2 | open | lake | — | esq. `va3`, baixo `va2`, dir. `bo2`, cima `pi2` | `pi4` | — |

### Peaks `peaks`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `pi1` | 10, 2 | 2 × 3 | cliff | bridge | — | baixo `va3`, esq. `pi6`, dir. `pi2`, dir. `pi3` | — | esconderijo |
| `pi2` | 12, 3 | 3 × 2 | cliff | torii | — | baixo `va5`, esq. `pi1`, cima `pi3`, dir. `pi5` | `va1` | — |
| `pi3` | 12, 0 | 2 × 3 | cliff | clock, nest | — | esq. `pi1`, baixo `pi2`, dir. `pi4` | `pi5`, `cp4` | esconderijo |
| `pi4` | 14, 1 | 3 × 2 | cliff | bridge, shrine | — | esq. `pi3`, baixo `pi5`, dir. `cp4` | `va5`, `bo2` | — |
| `pi5` | 15, 3 | 3 × 2 | cliff | nest | — | esq. `pi2`, cima `pi4`, baixo `bo2`, dir. `cp1` | `pi3` | esconderijo |
| `pi6` | 8, 3 | 2 × 2 | cliff | — | — | esq. `ca3`, dir. `pi1` | `va1`, `sa6` | — |

### Forest `forest`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `bo1` | 15, 7 | 3 × 1 | forest | totem | — | esq. `va2`, dir. `bo3`, cima `bo2`, baixo `bo4` | `ct2` | esconderijo |
| `bo2` | 16, 5 | 3 × 2 | forest | bigTree | — | esq. `va5`, cima `pi5`, baixo `bo1`, dir. `bo5`, cima `cp1` | `pi4` | — |
| `bo3` | 18, 7 | 3 × 1 | forest | bamboo | — | esq. `bo1`, cima `bo5`, baixo `pa1`, dir. `ru1` | `ru2`, `cp3` | — |
| `bo4` | 15, 8 | 3 × 1 | cave | camp | — | esq. `va2`, cima `bo1`, dir. `pa1`, baixo `ct6` | `pa3`, `mi6` | esconderijo |
| `bo5` | 19, 5 | 2 × 2 | forest | giant, nest | — | esq. `bo2`, baixo `bo3`, dir. `ru2`, cima `cp1` | `pa1` | — |

### Swamp `swamp`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `pa1` | 18, 8 | 3 × 1 | open | — | água 0,74 | cima `bo3`, esq. `bo4`, dir. `pa2`, baixo `pa3` (queda d’água) | `bo5` | esconderijo |
| `pa2` | 21, 8 | 3 × 2 | forest | shrine | água 0,82 | esq. `pa1`, esq. `pa3`, cima `ru1`, baixo `pa4` (queda d’água), dir. `ru5` | `os3` | — |
| `pa3` | 18, 9 | 3 × 2 | flood | idol | água 0,55 | cima `pa1` (queda d’água), dir. `pa2`, dir. `pa4`, esq. `ct6`, baixo `fu1` | `bo4` | esconderijo |
| `pa4` | 21, 10 | 2 × 2 | flood | nest, drowned | água 0,22 | cima `pa2` (queda d’água), esq. `pa3`, dir. `os1`, dir. `os3`, esq. `fu1`, baixo `fu2` | `cm2` | — |

### Ruins `ruins`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `ru1` | 21, 7 | 3 × 1 | open | spears, graves | — | esq. `bo3`, baixo `pa2`, dir. `ru4`, cima `ru2` | `os1`, `pl3` | esconderijo |
| `ru2` | 21, 5 | 2 × 2 | built | tower | — | esq. `bo5`, baixo `ru1`, dir. `ru3`, cima `pl1` | `bo3` | — |
| `ru3` | 23, 5 | 4 × 2 | built | arena, statues | — | esq. `ru2`, baixo `ru4`, dir. `vu2`, cima `pl2` | `ru5` | — |
| `ru4` | 24, 7 | 3 × 1 | open | giant, spears | — | esq. `ru1`, cima `ru3`, baixo `ru5`, dir. `vu1` | `vu2` | esconderijo |
| `ru5` | 24, 8 | 2 × 2 | built | graves, mural | — | esq. `pa2`, cima `ru4`, baixo `os1`, dir. `vu5` | `ru3` | — |

### Giants' Graveyard `bones`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `os1` | 23, 10 | 3 × 1 | cave | ribcage | — | esq. `pa4`, cima `ru5`, dir. `os2`, baixo `os3` | `ru1`, `ct6`, `fu6` | esconderijo |
| `os2` | 26, 10 | 3 × 2 | ribs | giant, nest | — | esq. `os1`, esq. `os3`, baixo `os4`, cima `vu5`, dir. `qu1` | `cr3`, `qu5` | — |
| `os3` | 23, 11 | 3 × 2 | ribs | ribcage | — | esq. `pa4`, cima `os1`, dir. `os2`, dir. `os4`, esq. `fu2`, baixo `cm1` | `pa2` | — |
| `os4` | 26, 12 | 2 × 1 | cave | idol | — | cima `os2`, esq. `os3`, baixo `cm1` | `cr4` | esconderijo |

### Volcano `volcano`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `vu1` | 27, 7 | 3 × 1 | open | geyser | — | esq. `ru4`, cima `vu2`, baixo `vu5`, dir. `cr1` | `vu3` | esconderijo |
| `vu2` | 27, 5 | 2 × 2 | cliff | — | — | esq. `ru3`, baixo `vu1`, dir. `vu3`, cima `vu4`, cima `pl2` | `ru4` | — |
| `vu3` | 29, 5 | 3 × 2 | cave | geyser | lava 0,88 | esq. `vu2`, cima `vu4`, baixo `cr1` | `vu1`, `pl6` | esconderijo |
| `vu4` | 28, 2 | 3 × 3 | bowl | nest | lava 0,94 | baixo `vu2`, baixo `vu3`, esq. `pl3`, cima `pl5` | `cr2` | — |
| `vu5` | 26, 8 | 4 × 2 | cave | — | lava 0,9 | esq. `ru5`, baixo `os2`, cima `vu1`, dir. `cr3`, baixo `qu1` | `cr1`, `cm4` | esconderijo |

### Crater `crater`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `cr1` | 30, 7 | 2 × 1 | open | — | — | esq. `vu1`, cima `vu3`, dir. `cr2`, baixo `cr3` | `vu5`, `pl5` | esconderijo |
| `cr2` | 32, 6 | 4 × 3 | bowl | meteor | — | esq. `cr1`, baixo `cr4`, dir. `du1` | `vu4` | — |
| `cr3` | 30, 8 | 2 × 2 | cave | — | — | esq. `vu5`, cima `cr1`, dir. `cr4` | `os2`, `qu2` | esconderijo |
| `cr4` | 32, 9 | 3 × 2 | cave | crystalHeart, nest | — | esq. `cr3`, cima `cr2`, esq. `qu1` | `os4`, `du3` | — |

### Crystal Caves `crystal`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `cr5` | 6, 9 | 3 × 1 | cave | — | — | esq. `co5`, cima `vi2`, dir. `ct1`, baixo `ct3` | `vi1` | esconderijo |
| `ct1` | 9, 9 | 3 × 2 | cave | crystalHeart | — | cima `va4`, esq. `cr5`, dir. `ct2`, esq. `ct3`, dir. `ct4`, baixo `ct5` | — | esconderijo |
| `ct2` | 12, 9 | 3 × 1 | cave | — | — | cima `va2`, esq. `ct1`, baixo `ct4`, dir. `ct6` | `bo1` | esconderijo |
| `ct3` | 7, 10 | 2 × 3 | shaft | — | água 0,78 | cima `cr5`, dir. `ct1`, dir. `ct5`, baixo `ab5` (queda d’água) | `va4`, `re4` | — |
| `ct4` | 12, 10 | 3 × 2 | cave | web, nest | — | esq. `ct1`, cima `ct2`, esq. `ct5`, baixo `mi1` | — | esconderijo |
| `ct5` | 9, 11 | 3 × 2 | flood | lake | água 0,66 | cima `ct1`, esq. `ct3`, dir. `ct4`, dir. `mi1`, baixo `mi3` | `re5` | — |
| `ct6` | 15, 9 | 3 × 1 | cave | camp | — | cima `bo4`, dir. `pa3`, esq. `ct2` | `os1`, `mi5`, `fu3` | esconderijo |

### Temple `temple`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `te1` | 8, 7 | 2 × 1 | built | mural, gate | — | cima `ca2`, baixo `te2` | — | — |
| `te2` | 8, 8 | 2 × 1 | temple | forge | — | cima `te1` | — | — |

### Salt Flats `salt`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `sa1` | 1, 5 | 4 × 1 | open | pier | — | baixo `co3`, dir. `vi1`, cima `sa2`, cima `sa3`, baixo `sa4` | — | esconderijo |
| `sa2` | 0, 3 | 4 × 2 | open | ark | — | baixo `sa1`, dir. `sa3`, cima `sa6` | `sa4` | vazia |
| `sa3` | 4, 3 | 3 × 2 | open | — | água 0,86 | baixo `sa1`, esq. `sa2`, dir. `ca3`, cima `sa7` | — | calma, vazia |
| `sa4` | 0, 6 | 3 × 1 | cave | saltmen | — | cima `sa1`, baixo `sa5` | `sa2` | esconderijo |
| `sa5` | 0, 7 | 3 × 1 | cave | — | — | cima `sa4`, baixo `co1`, dir. `co3` | — | calma |
| `sa6` | 1, 1 | 4 × 2 | open | — | — | baixo `sa2`, dir. `sa7` | `pi6` | esconderijo, calma |
| `sa7` | 5, 1 | 2 × 2 | cliff | nest | — | baixo `sa3`, esq. `sa6`, dir. `ca3` | — | — |

### Abyss `abyss`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `ab1` | 0, 13 | 2 × 2 | flood | — | água 0,16 | cima `re2` (queda d’água), dir. `ab2`, baixo `ab3` (queda d’água) | — | calma |
| `ab2` | 2, 14 | 4 × 1 | flood | — | água 0,18 | esq. `ab1`, cima `re4` (queda d’água), baixo `ab4` (queda d’água), dir. `ab5` | — | — |
| `ab3` | 0, 15 | 3 × 2 | built | city | água 0,1 | cima `ab1` (queda d’água), dir. `ab4`, baixo `ab6` (queda d’água) | `co4` | — |
| `ab4` | 3, 15 | 4 × 2 | flood | vents | água 0,12 | cima `ab2` (queda d’água), esq. `ab3`, baixo `ab6` (queda d’água), dir. `ab7` | — | — |
| `ab5` | 6, 13 | 3 × 2 | flood | — | água 0,5 | esq. `ab2`, cima `ct3` (queda d’água), dir. `mi3`, baixo `ab7` (queda d’água) | — | esconderijo |
| `ab6` | 1, 17 | 5 × 2 | flood | whale | água 0,1 | cima `ab3` (queda d’água), cima `ab4` (queda d’água) | `mi7` | calma |
| `ab7` | 7, 15 | 2 × 2 | flood | bell | água 0,4 | esq. `ab4`, cima `ab5` (queda d’água), dir. `mi7` | — | — |

### Mine `mine`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `mi1` | 12, 12 | 3 × 1 | mine | camp | — | cima `ct4`, esq. `ct5`, dir. `mi2`, baixo `mi4` | `va4` | esconderijo |
| `mi2` | 15, 12 | 2 × 3 | shaft | lift | — | esq. `mi1`, esq. `mi4`, baixo `mi6`, dir. `fu3` | — | — |
| `mi3` | 9, 13 | 3 × 2 | mine | rails | — | esq. `ab5`, cima `ct5`, dir. `mi4`, baixo `mi7` | — | — |
| `mi4` | 12, 13 | 3 × 2 | mine | rails, nest | — | cima `mi1`, dir. `mi2`, esq. `mi3`, baixo `mi5` | — | esconderijo |
| `mi5` | 11, 15 | 4 × 1 | mine | cavein | — | cima `mi4`, dir. `mi6`, esq. `mi7` | `ct6` | calma |
| `mi6` | 15, 15 | 3 × 2 | cave | drill | — | cima `mi2`, esq. `mi5`, dir. `fu5` | `bo4` | esconderijo |
| `mi7` | 9, 15 | 2 × 2 | flood | — | água 0,6 | esq. `ab7`, cima `mi3`, dir. `mi5` | `ab6` | calma |

### Mushroom Woods `fungi`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `fu1` | 18, 11 | 3 × 2 | caps | — | — | cima `pa3`, dir. `pa4`, baixo `fu3` | — | esconderijo |
| `fu2` | 21, 12 | 2 × 2 | caps | nest | — | cima `pa4`, dir. `os3`, esq. `fu3`, baixo `fu4` | `qu4` | — |
| `fu3` | 17, 13 | 4 × 2 | caps | eldercap | — | esq. `mi2`, cima `fu1`, dir. `fu2`, dir. `fu4`, baixo `fu5` | `ct6` | esconderijo |
| `fu4` | 21, 14 | 3 × 2 | caps | ring | água 0,86 | cima `fu2`, esq. `fu3`, baixo `fu6`, dir. `cm1` | — | — |
| `fu5` | 18, 15 | 3 × 2 | caps | shrine | — | esq. `mi6`, cima `fu3`, dir. `fu6` | — | esconderijo |
| `fu6` | 21, 16 | 4 × 1 | cave | — | — | cima `fu4`, esq. `fu5`, dir. `cm4` | `os1` | calma |

### Hive `hive`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `cm1` | 24, 13 | 4 × 2 | comb | queen | — | esq. `fu4`, cima `os3`, cima `os4`, baixo `cm2`, baixo `cm3`, dir. `qu3` | — | — |
| `cm2` | 24, 15 | 3 × 1 | comb | — | — | cima `cm1`, dir. `cm3`, baixo `cm4` | `pa4` | esconderijo, calma |
| `cm3` | 27, 15 | 2 × 2 | comb | honeyfall | água 0,74 | cima `cm1`, esq. `cm2`, dir. `qu5` | — | — |
| `cm4` | 25, 16 | 2 × 1 | comb | nest | — | cima `cm2`, esq. `fu6` | `vu5` | esconderijo |

### Canopy `canopy`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `cp1` | 18, 4 | 4 × 1 | boughs | — | — | baixo `bo2`, baixo `bo5`, esq. `pi5`, dir. `pl1`, cima `cp2`, cima `cp3` | — | — |
| `cp2` | 18, 2 | 3 × 2 | boughs | treehouse | — | baixo `cp1`, dir. `cp3`, cima `cp4` | `pl4` | esconderijo |
| `cp3` | 21, 2 | 2 × 2 | boughs | nest | — | baixo `cp1`, esq. `cp2`, cima `cp5`, dir. `pl3` | `bo3` | — |
| `cp4` | 17, 0 | 4 × 2 | boughs | bloom | — | baixo `cp2`, esq. `pi4`, dir. `cp5` | `pi3` | calma |
| `cp5` | 21, 0 | 3 × 2 | boughs | idol | — | baixo `cp3`, esq. `cp4`, dir. `pl4` | — | esconderijo |

### Plains `plains`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `pl1` | 22, 4 | 3 × 1 | open | windmill | — | esq. `cp1`, baixo `ru2`, dir. `pl2`, cima `pl3` | — | esconderijo |
| `pl2` | 25, 4 | 3 × 1 | open | balloon | — | esq. `pl1`, baixo `ru3`, baixo `vu2` | — | — |
| `pl3` | 23, 2 | 5 × 2 | dune | monoliths | — | esq. `cp3`, baixo `pl1`, cima `pl4`, dir. `vu4` | `ru1` | vazia |
| `pl4` | 24, 0 | 4 × 2 | open | windmill | — | baixo `pl3`, esq. `cp5`, dir. `pl5` | `cp2` | esconderijo, calma |
| `pl5` | 28, 0 | 4 × 2 | open | observatory | — | esq. `pl4`, baixo `vu4`, dir. `pl6` | `cr1` | — |
| `pl6` | 32, 1 | 3 × 2 | cliff | bridge | — | esq. `pl5` | `vu3` | esconderijo, calma |

### Burnt Woods `ashwood`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `qu1` | 29, 10 | 3 × 2 | forest | watch | — | cima `vu5`, esq. `os2`, dir. `cr4`, dir. `qu2`, baixo `qu3` | `du6` | esconderijo |
| `qu2` | 32, 11 | 4 × 2 | forest | — | — | esq. `qu1`, baixo `qu4`, dir. `du6` | `cr3` | calma |
| `qu3` | 28, 12 | 4 × 2 | forest | hamlet | — | esq. `cm1`, cima `qu1`, dir. `qu4`, baixo `qu5` | — | esconderijo |
| `qu4` | 32, 13 | 4 × 1 | forest | graves | — | cima `qu2`, esq. `qu3`, baixo `qu5` | `fu2` | — |
| `qu5` | 29, 14 | 4 × 2 | forest | sprout, lake | — | esq. `cm3`, cima `qu3`, cima `qu4` | `os2` | esconderijo |

### Desert `dunes`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `du1` | 36, 6 | 4 × 2 | dune | fulgur | — | esq. `cr2`, dir. `du2`, baixo `du3`, baixo `du4` | — | esconderijo |
| `du2` | 40, 5 | 4 × 2 | dune | colossus | — | esq. `du1`, baixo `du5` | `du4` | calma, vazia |
| `du3` | 36, 8 | 3 × 2 | built | tomb, mural | — | cima `du1`, dir. `du4`, baixo `du6` | `cr4` | — |
| `du4` | 39, 8 | 3 × 2 | dune | oasis | água 0,84 | cima `du1`, esq. `du3`, dir. `du5`, baixo `du7` | `du2` | esconderijo |
| `du5` | 42, 7 | 4 × 2 | dune | fulgur | — | cima `du2`, esq. `du4` | `du7` | calma, vazia |
| `du6` | 36, 10 | 4 × 2 | cave | statues | — | esq. `qu2`, cima `du3`, dir. `du7` | `qu1` | esconderijo |
| `du7` | 40, 10 | 4 × 2 | built | hourglass | — | cima `du4`, esq. `du6` | `du5` | — |

---

<a id="docs-tabelas-constantes"></a>

## Constantes

Os números que valem para todos, direto do código. O que cada um faz está nos textos de `docs/`.

### Andar do tempo e avisos `src/pace.ts, src/living.ts`

| Nome | Valor |
|---|---|
| `PACE` | 0,92 |
| `avisoMinimo` | 0,45 |
| `avisoMaximo` | 0,7 |
| `atordoamentoDoParry` | 0,5 |

### Movimento do pinguim `src/player.ts`

| Nome | Valor |
|---|---|
| `runSpeed` | 112,5 |
| `aimDash` | 0,25 |
| `groundAccel` | 850 |
| `groundDrag` | 4,5 |
| `friction` | 360 |
| `frictionDrag` | 3,2 |
| `turnPush` | 400 |
| `airAccel` | 560 |
| `airDrag` | 1,2 |
| `airFriction` | 150 |
| `gravity` | 800 |
| `fallGravity` | 1,4 |
| `maxFall` | 380 |
| `jumpHeight` | 44 |
| `duckTime` | 0,3 |
| `pounceTap` | 0,13 |
| `pounceCharge` | 0,35 |
| `pounceSpeed` | 360 |
| `pounceHeight` | 12 |
| `pounceTime` | 0,16 |
| `pounceBrake` | 2400 |
| `launchTime` | 0,12 |
| `overBrake` | 900 |
| `slideSpeed` | 280 |
| `slideBrake` | 500 |
| `slideMax` | 360 |
| `slideTime` | 0,38 |
| `slideCooldown` | 0,95 |
| `slideJumpWait` | 0,18 |
| `slideJumpSpeed` | 210 |
| `slideJumpHeight` | 32 |
| `carryBrake` | 130 |
| `wallJumpHeight` | 44 |
| `wallSpeed` | 170 |
| `wallTime` | 0,14 |
| `wallGrace` | 0,08 |
| `wallFall` | 48 |
| `wallGrip` | 1500 |
| `throughTime` | 0,15 |
| `buffer` | 0,12 |
| `halfWidth` | 8 |
| `height` | 27 |
| `solidHeight` | 22 |
| `duckHeight` | 13 |
| `duckHurtHeight` | 10 |
| `foot` | 5 |
| `step` | 8 |
| `edgeGrace` | 0,07 |
| `sink` | 0,16 |
| `climbUp` | 92 |
| `climbDown` | 112 |
| `climbJump` | 34 |
| `climbLeap` | 128 |
| `climbAgain` | 0,28 |
| `climbReach` | 12 |
| `climbCatch` | 10 |

### Natação `src/player.ts`

| Nome | Valor |
|---|---|
| `speed` | 158 |
| `accel` | 700 |
| `drag` | 2,2 |
| `deep` | 13 |
| `float` | 11 |
| `shallow` | 9 |
| `rise` | 26 |
| `stroke` | 330 |
| `strokeTime` | 0,17 |
| `strokeWait` | 0,62 |
| `leap` | 40 |
| `leapSpeed` | 150 |
| `tall` | 15 |
| `breath` | 17 |
| `effort` | 0,06 |
| `gasp` | 0,9 |
| `weak` | 0,22 |
| `drown` | 1,5 |
| `under` | 15 |

### Lança `src/combat.ts`

| Nome | Valor |
|---|---|
| `spearLength` | 34 |
| `stabTime` | 0,2 |
| `stabHitFrom` | 0,03 |
| `stabHitTo` | 0,13 |
| `stabReach` | 15 |
| `stabSink` | 8 |
| `stabCooldown` | 0,7 |
| `throwHold` | 0,15 |
| `throwFull` | 0,5 |
| `throwMinSpeed` | 170 |
| `throwMaxSpeed` | 430 |
| `throwCurve` | 1,5 |
| `parryWindow` | 0,32 |
| `parrySpin` | 0,18 |
| `parryCooldown` | 0,5 |
| `pickupRange` | 20 |

### Dano `src/damage.ts`

| Nome | Valor |
|---|---|
| `base` | 1 |
| `per` | 225 |
| `weak` | 1,5 |

### Fome e cura `src/life/hunger.ts`

| Nome | Valor |
|---|---|
| `reserve` | 100 |
| `reserveGrows` | 0,82 |
| `idle` | 0,01 |
| `idleGrows` | 0,72 |
| `asleep` | 0,36 |
| `harsh` | 0,9 |
| `workGrows` | 0,9 |
| `low` | 0,2 |
| `step` | 0,2 |
| `weak` | 0,38 |
| `frail` | 0,7 |
| `keen` | 0,5 |
| `whole` | 0,88 |
| `slow` | 0,38 |
| `hurt` | 0,38 |
| `flesh` | 170 |
| `fleshGrows` | 1,15 |
| `rot` | 1100 |
| `rotGrows` | 0,22 |
| `bite` | 0,09 |
| `graze` | 0,02 |
| `heal` | 0,1 |
| `cut` | 55 |
| `nurse` | 0,3 |

### Tontura `src/living.ts`

| Nome | Valor |
|---|---|
| `limit` | 6 |
| `harder` | 1,6 |
| `stun` | 0,8 |
| `wait` | 0,8 |
| `fade` | 1 |

### Indivíduo `src/life/being.ts`

| Nome | Valor |
|---|---|
| `bolsa` | 7 |
| `rei` | tough 20, force 2, before [object Object] |

### Calendário `src/world/sky.ts`

| Nome | Valor |
|---|---|
| `segundosPorDia` | 780 |
| `diasPorAno` | 12 |
| `estacoes` | thaw, warm, fall, deep |
| `cheia` | 1,5 |
| `seca` | -1 |

### Clima de cada região `src/world/sky.ts`

| Região | Calor | Amplitude | Umidade | Poeira | Fixo |
|---|---|---|---|---|---|
| Coast | -0,45 | 0,2 | 0,52 | — | — |
| Reef | -0,28 | 0,08 | 0,7 | — | sim |
| Village | -0,5 | 0,2 | 0,42 | — | — |
| Valley | -0,58 | 0,24 | 0,47 | — | — |
| Peaks | -0,76 | 0,16 | 0,52 | — | — |
| Forest | 0,1 | 0,3 | 0,6 | — | — |
| Swamp | 0,28 | 0,22 | 0,8 | — | — |
| Ruins | 0,45 | 0,24 | 0,12 | sand | — |
| Giants' Graveyard | 0,05 | 0,06 | 0,35 | — | sim |
| Volcano | 0,78 | 0,06 | 0,18 | ash | — |
| Crater | -0,05 | 0,2 | 0,1 | ash | — |
| Crystal Caves | -0,08 | 0,03 | 0,55 | — | sim |
| Temple | 0,12 | 0,04 | 0,25 | — | sim |
| Salt Flats | -0,15 | 0,2 | 0,14 | sand | — |
| Abyss | -0,2 | 0,03 | 0,7 | — | sim |
| Mine | 0 | 0,04 | 0,3 | — | sim |
| Mushroom Woods | 0,15 | 0,05 | 0,85 | — | sim |
| Hive | 0,35 | 0,06 | 0,3 | — | sim |
| Canopy | 0,12 | 0,3 | 0,52 | — | — |
| Plains | 0,2 | 0,34 | 0,44 | — | — |
| Burnt Woods | 0,25 | 0,25 | 0,22 | ash | — |
| Desert | 0,6 | 0,3 | 0,05 | sand | — |

---

<a id="inimigos"></a>

## Inimigos vivos

Regras gerais, para qualquer inimigo. O pedido do usuário: parecerem vivos, seguirem com os olhos e a cabeça, reagirem à
lança, sentirem dor e terem partes com vida (perna atacada manca, asa atacada não voa direito, cabeça muito atacada atordoa).
O resto é sugestão, livre para mudar. Valem para todo bicho do mundo (`src/life/`): as partes estão em `src/life/body.ts`, os golpes
em `src/life/blows.ts` e as cabeças em `src/life/mind.ts`. "Pinguim", aqui, é qualquer um que lute com ele: o jogador não é especial.

**Para criar um bicho novo**: um corpo (nunca um animal comum), uma linha em `src/life/species.ts` (peso, vida, pernas, humor, dieta,
golpes, onde mora, voz), refazer `src/world/places.ts` e ver as poses: parado, aviso, golpe, dormindo, morto. O aviso tem de ser
grande e claro, e o golpe acerta só até onde o desenho chega.

Um aviso social pode imitar uma mordida ou preparar um projétil sem disparar. Só um golpe de verdade pode causar dano.
O alvo, as testemunhas e quem só ouviu o movimento têm informações diferentes.

### 1. Partes

- Todo golpe tira vida do corpo e, na mesma medida, da parte em que pegou. Acertar uma parte nunca tira menos do corpo.
- A parte vale onde está desenhada, ponto a ponto, e em nenhum outro lugar.
- Uma parte tem três estados: **inteira**, **ferida** (metade da vida dela) e **quebrada**. Cada mudança muda o desenho e o
  jeito de lutar. Não há barra nem ícone: o estado se vê no corpo.
- Nenhum golpe sozinho, nem o mais forte, quebra uma parte inteira; na perna, nem chega a feri-la.
- O que se quebrou fica quebrado até ele se refazer, e o pedaço cai no chão.
- Quebrar uma parte **troca** o perigo, não acaba com ele: ele perde uma coisa e fica com mais raiva (cada parte quebrada
  encurta em 15% o descanso depois do golpe). O aviso do golpe não muda nunca.

| Parte | Ferida | Quebrada |
|---|---|---|
| Perna | manca: um passo bom, um curto; demora a se virar | se arrasta aos puxões e fica mais baixo: o ponto fraco desce |
| Asa | voa torto, perdendo altura para o lado ferido | não voa mais: cai e luta no chão, com outro golpe |
| Braço ou arma | alcança menos | alcança menos ainda e compensa jogando o corpo |
| Escudo ou guarda | lasca | não se protege mais |
| Cabeça | perde o que tem nela (chapéu, chifre, elmo) | perde um olho: não vê mais a lança vindo |
| Cauda | varre mais devagar | perde o golpe de trás |

Com várias pernas ou asas, cada uma conta sozinha: ele manca, ou cai, para o lado da ferida.

### 2. Tontura

- Pancadas na cabeça se somam e passam com o tempo. Quando transbordam, ele fica atordoado e o ataque se desfaz.
- A cada vez, ele aguenta mais (×1,6): não dá para prendê-lo assim.
- Só o parry e a tontura interrompem um ataque.

### 3. Olhos e cabeça

- Seguem o pinguim e a lança, mesmo com o corpo parado ou virado. Os olhos vão primeiro, a cabeça vem atrás.
- O que chama mais a atenção, em ordem: a lança voando, a própria ferida, a lança apontada, o pinguim. De vez em quando, uma espiada
  na lança caída.
- Piscam, e arregalam os olhos com a lança vindo.

### 4. A lança

- Vendo a lança apontada ou voando direto nele, reage depois de um instante, do jeito dele: proteger-se, abaixar, desviar, recuar.
- Só vê o que vem **pela frente**. Por trás, em arco, no meio de um ataque ou atordoado, não reage: é aí que se acerta.
- Sem a lança, o pinguim não mete medo: ele vem mais rápido.

### 5. Dor

- Todo golpe dói na parte certa: aperta os olhos, a parte fica corada, solta um pedaço do que ele é feito e, depois, ele olha para a ferida.
- Golpe forte, com ele livre, o faz recuar; não duas vezes seguidas. No meio de um ataque a dor nunca o interrompe.
- Com pouca vida, ofega, curva a cabeça e vai se desfazendo.

### Gigantes em lugar apertado

Por enquanto só o sem-rosto; depois, todos os grandes. Num teto baixo ele se curva (`Puppet.bow`), com esforço que se vê, e passa devagar e vulnerável. A pose não se parece com a do aviso nem com a de submissão, e o desenho inteiro precisa caber no vão. Abaixo do mínimo, não entra.

### Boneco de neve

| Parte | Vida | Ferida | Quebrada |
|---|---|---|---|
| Corpo todo | 20 | | desmancha-se |
| Base | 8 | manca: 56% da velocidade; 0,2 s para se virar | arrasta-se: 37%; 0,5 s para se virar; fica 4 pixels mais baixo |
| Galho que bate, só enquanto está esticado depois do golpe | 5 | alcança 22, em vez de 25 | alcança 18 |
| Galho de trás, na frente do rosto | 5 | lasca | não protege mais o rosto |
| Cabeça, o ponto fraco | 9 | cai o chapéu | perde um olho: não vê mais a lança |

- Tontura: 6 de dano na cabeça, em pouco tempo, atordoa por 0,8 s; depois 9,6, e assim por diante.
- Protege o rosto só contra o arremesso; de perto, a lança passa pelo galho. Protegendo-se, anda a 60%. Sem a lança do pinguim por perto, a 130%.
- Quando derruba o pinguim, olha para ele e dá dois pulinhos.

---

<a id="ecossistema"></a>

## O ecossistema de Troven

Como o mundo funciona e quem vive nele: 81 criaturas, 63 comuns e 18 predadores apex.

> **Aviso: isto conta o jogo inteiro.** Quem quer descobrir jogando deve parar aqui. O que é segredo de verdade (quem se deixa
> montar, onde está o mapa) fica só na última parte, separado, para dar para ler o resto sem ver.

1. A ideia
2. O mundo
3. Dia, noite, estações e tempo
4. Fome e comida
5. O que cada criatura percebe
6. Necessidades e decisões
7. Personalidade, memória e variação
8. Caça e presa
9. Convivência, amizade e comunicação
10. Território, hierarquia e guerras
11. Corpo, ferida e morte
12. Nascer, crescer e sumir
13. O mundo longe de você
14. Você
15. Lanças, forja e almas
16. Todas as criaturas comuns
17. Todos os predadores apex
18. O que ainda não existe
19. Segredos

---

### 1. A ideia

- O mundo não espera por ninguém. Ele anda sozinho, com ou sem você, e fica guardado no aparelho.
- Nada é roteirizado. Não há missão nem cena pronta: o que acontece sai da mistura de fome, medo, tempo, memória e vizinhança.
- **Você é só mais um animal.** Fome, dano, peso, frio e regras são os mesmos para todos, e nenhuma criatura sabe qual delas é a sua.
- **Ninguém lê o que o outro tem por dentro.** Cada criatura decide só com o que vê, ouve e fareja, e pode se enganar.
- Ninguém renasce por ordem do jogo. A população só muda pelo que as criaturas vivem, e uma espécie pode sumir para sempre.
- Há mais terra do que bicho. Encontrar vários perigosos juntos acontece, mas é exceção: caçador evita lugar que já cheira a outro.

### 2. O mundo

São 22 regiões e 116 salas, ligadas pelos lados, por cima, por baixo, por quedas d’água e por tocas que cortam caminho por dentro da terra.
Há mais terra do que criaturas: muitas salas passam tempo vazias, e algumas quase ninguém visita.

| Região | Como é |
|---|---|
| Costa | Gelo e mar: um naufrágio, um farol, uma ponte sobre o penhasco e grutas alagadas |
| Recife | Salas afundadas debaixo da costa. Sem fôlego não se vai longe |
| Vila | Iglus, mercado, fogueira e o castelo do rei, com a torre. Terra dos Slugpenguins |
| Vale | Neve, totens, uma arena antiga, túmulos e um lago gelado |
| Picos | O mais alto e mais frio: pontes, portais, um relógio parado e um santuário |
| Bosque | Árvores enormes, bambu e um gigante adormecido |
| Pântano | Água rasa, juncos, um santuário e um ídolo afundado |
| Ruínas | O que sobrou da guerra: lanças fincadas, túmulos, torres e uma arena. Seco e quente, com areia no vento |
| Cemitério dos gigantes | Cavernas dentro de costelas. Não chove nem amanhece |
| Vulcão | Gêiseres, lava e cinza |
| Cratera | Onde caiu o meteoro. Ar parado e poeira |
| Cavernas de cristal | Debaixo do vale, com lago, teias e cristal que brilha |
| Templo | Duas salas fundas: a entrada e a forja do último fogo |
| Salinas | Depois da costa: chão branco, tanques rasos, um moinho de vento, navios no seco |
| Abismo | O fundo do mar, debaixo do recife: escuro, bolsas de ar, fendas quentes e uma cidade afundada |
| Mina | Galerias abandonadas debaixo do vale: escoras, trilhos, elevador e veios de minério |
| Bosque de cogumelos | Debaixo do pântano: cogumelos gigantes que acendem |
| Colmeia | Favos enormes debaixo das ruínas, com mel e poucas entradas |
| Copas | Por cima do bosque: galhos, pontes de corda e casas nas árvores |
| Planície | Campo aberto de capim alto, cortado por riachos e pedras antigas |
| Mata queimada | Entre as ruínas e o vulcão: troncos negros, brasas e o que volta a brotar |
| Deserto | O fim do mundo a leste: dunas, um oásis, carcaças, e coisas enterradas |

Quem é de onde (os de fora também aparecem, porque todos viajam):

| Região | Quem mora |
|---|---|
| Costa | Varal, Pipa, Agulha, Bule, Guarda-chuva, Casario, Tesoura, Cardume, Guelra, Urso polar |
| Recife | Fita, Coralino, Martelo, Agulha, Tesoura, Livro, Boia, Roda, Cardume, Ilhota, Rainha do coral |
| Vila | Slugpenguin, Lume, Elo, Mão |
| Vale | Fúria, Chifre, Gelo, Corneta, Fole, Espia, Lobo, Boneco de neve, Urso Rei |
| Picos | Raio, Costela, Gelo, Navalha, Pipa, Tempestade, Guarda-chuva, Lobo, Urso polar, Espiral, Skraev |
| Bosque | Folha, Jardim, Libélula, Lume, Corneta, Sifão, Capote, Guardião do mato |
| Pântano | Brejo, Camaleão, Jardim, Salamandra, Bule, Fole, Estirão, Sifão, Bocarra, Véu, Guelra, Cebola |
| Ruínas | Rádio, Sombra, Cílio, Empilhado, Casario, Mão, Espia, Candeeiro, Sem-rosto |
| Cemitério dos gigantes | Sombra, Mandíbula, Costela, Ovo, Empilhado, Caveira |
| Vulcão | Magma, Pulso, Ovo, Navalha, Fênix |
| Cratera | Raio, Areia, Tripé, Arco, Bocarra, Colosso |
| Cavernas de cristal | Geodo, Cego, Mariposa, Salamandra, Abissal, Agulha, Lume, Arco, Mão, Espia, Colar, Cardume, Fardo |
| Templo | Lume |
| Salinas | Mandíbula, Gelo, Bule, Casario, Véu, Guelra, Veleiro |
| Abismo | Fita, Abissal, Martelo, Agulha, Tesoura, Livro, Boia, Roda, Colar, Cardume |
| Mina | Geodo, Cego, Lume, Elo, Empilhado, Casario, Mão, Candeeiro |
| Bosque de cogumelos | Brejo, Mariposa, Salamandra, Lume, Fole, Elo, Bocarra, Espia |
| Colmeia | Camaleão, Libélula, Cílio, Sifão, Arco |
| Copas | Folha, Camaleão, Libélula, Mariposa, Cílio, Guarda-chuva, Capote, Saltim, Zagaia |
| Planície | Raio, Rádio, Chifre, Varal, Pipa, Tempestade, Corneta, Saltim, Veleiro |
| Mata queimada | Magma, Fúria, Pulso, Sombra, Corneta, Elo |
| Deserto | Areia, Ovo, Varal, Bule, Estirão, Tripé, Empilhado, Veleiro |

Algumas salas têm abrigo, e quem dorme num deles passa melhor a noite e o mau tempo. Cipós, galhos, buracos estreitos e água são
caminho para uns e barreira para outros: muita fuga se decide em quem cabe no buraco.

### 3. Dia, noite, estações e tempo

**O dia** dura por volta de um quarto de hora, e cada espécie tem a sua relação com ele:

- **As de qualquer hora** são a maioria: vivem de dia e de noite e cochilam um pouco em cada. Mas cada indivíduo nasce pendendo para um lado.
- **As do dia** caçam e passeiam com luz, dormem à noite e enxergam mal no escuro. Os slugpenguins são assim.
- **As da noite** dormem de dia, num canto escuro, e saem quando o sol se põe.
- **As do amanhecer e do entardecer** param nas horas de sol alto.

Fome de verdade e susto passam por cima do horário: um faminto caça a qualquer hora.

**O ano** tem 12 dias, em quatro estações:

| Estação | O que muda |
|---|---|
| Degelo | Esquenta, e começa a época de filhotes |
| Verão | Dias longos, mato que cresce depressa, muito filhote |
| Outono | Esfria, e a comida diminui |
| Inverno | Dias curtos, frio que pesa, pouca planta e quase nenhum ninho |

**O tempo** muda por região: limpo, nublado, chuva, tempestade, neve, nevasca, cinza, areia ou neblina. A mesma frente passa de um
lugar ao outro, em vez de surgir em todos ao mesmo tempo.

- Chuva anima quem gosta de água e incomoda quem vive do fogo.
- Nevasca, neblina, areia e cinza encurtam a vista de todos.
- Frio e calor que o corpo não aguenta fazem gastar mais comida. Uns se encostam nos outros, outros procuram fogo, sombra ou toca.

**Eventos grandes**

- **Cheia:** a água sobe, abre caminho para quem nada e expulsa quem não nada.
- **Seca:** a água baixa, e a planta demora a voltar.
- **Tremor:** assusta todo mundo, e há abalos menores depois do primeiro.
- **Raio:** cai durante a tempestade e fere.
- **Lua:** vai de nova a cheia e mexe com a maré. Noite de lua nova é noite fechada.
- **Eclipse:** raro, perto do meio-dia. O dia escurece, e nenhuma criatura entende.

Alguns desses eventos acordam os maiores predadores do mundo (parte 17).

### 4. Fome e comida

- Cada corpo tem **uma reserva só** para tudo. Viver gasta; correr, pular, atacar, escalar e nadar gastam mais. Não existe fôlego separado.
- Corpo grande guarda mais e gasta mais ainda.
- Da metade da reserva para baixo ele perde agilidade aos poucos, e nos últimos 20% também fica mais fraco e mais fácil de ferir. **Ninguém morre só de fome**: morre do que ela facilita.
- De barriga cheia ninguém come.

| Comida | De onde vem |
|---|---|
| Carne | De um animal morto. Come-se no lugar ou se arranca um pedaço para levar |
| Peixe | Dos que vivem na água, também só depois de mortos |
| Inseto, planta, minério, luz | Cada um no seu lugar: no ar, no chão, nas paredes, perto do que brilha |
| Fruta | Nove tipos, cada região com as suas |

**Cadáver** cai e não se mexe mais: quem morre no ar desaba, quem morre na água sobe e fica boiando, e debaixo de uma pedra é levado até o aberto. É comida para quem chegar: dá para dividir, arrastar, guardar e brigar por ele. Com o tempo perde o valor e some.
Pedra, neve e luz não alimentam ninguém ao morrer.

**Fruta** cresce, amadurece, cai e apodrece. O pé esvaziado leva dias para dar outra. Há uma do fundo d’água que devolve o ar a quem
a morde, e duas que brilham no escuro.

**Parede.** Quem pula alto toma impulso numa parede no meio do pulo e chega aonde um pulo só não leva.

**Planta comida volta** conforme luz, chuva e calor. Onde passam os que carregam jardim nas costas, volta mais depressa.

### 5. O que cada criatura percebe

- **Visão** alcança mais para a frente, menos no escuro, na neblina e atrás de obstáculo. Quem se camufla e fica parado some.
- **Audição** pega passo, luta, voz e queda, mesmo por trás. As espécies cegas vivem só dela e do faro.
- **Faro** encontra comida, marca de território e sangue.

Com isso ela monta uma ideia do outro: o tamanho, se está armado, se vem na direção dela, se parece ferido, faminto, assustado ou bravo.
A ideia pode estar velha ou errada.
Quem corre de passagem assusta menos que quem vem direto. Para ler uma arma ou um gesto o bicho precisa olhar.
O alvo da mira ou da mordida no ar se sente mais ameaçado que uma testemunha. Um golpe para cima também intimida.
Mesmo correndo, o pinguim pode armar o bote. Pinguim encolhido para o bote não está pedindo paz: virado para alguém, vai atacar; de costas, vai fugir, e todos leem assim. Abaixar o corpo, guardar a arma ou recuar pode evitar a luta. Quem insiste em blefar vai perdendo o efeito naquele encontro.

Ao investigar ou espreitar, encurta o passo perto do outro. Pode recuar de frente e acompanhar o ritmo de um amigo. Vale também para as salas distantes.

**Ler o corpo do outro** muda decisões:

- quem caça prefere quem sangra ou manca, e troca de presa no meio do caminho se vir uma assim;
- muita gente para e olha quando nota que alguém está mal;
- predador magro de fome deixa os outros mais desconfiados, porque faminto arrisca mais;
- líder enfraquecido pode ser desafiado pelo próprio bando;
- carniceiros seguem de longe quem está morrendo;
- o bando se junta em volta do amigo ferido, quando não há perigo maior.

### 6. Necessidades e decisões

A todo momento cada criatura pesa o que quer com o que teme, e faz o que mais importa agora:

| Necessidade | O que ela leva a fazer |
|---|---|
| Comer | caçar, pastar, colher, pegar resto, pedir, roubar, mudar de região |
| Não morrer | fugir, se esconder, congelar, subir, entrar na água ou num buraco |
| Descansar | dormir em casa, num abrigo ou pendurado |
| Conforto | buscar sombra, calor, sol ou teto |
| Companhia | seguir o bando, brincar, se limpar, cumprimentar |
| Folga | tomar banho (na água, na chuva ou na poeira), coçar-se, se alisar, olhar o lugar, ver a chuva debaixo de um abrigo, brincar sozinho, mania própria |
| Confiança | procurar um amigo depois do susto, deitar encostado nele, dividir comida com bicho de outra espécie |
| Curiosidade | seguir de longe quem não conhece, e disfarçar quando é visto |
| Filhotes | procurar par, dançar, fazer ninho, vigiar |
| Posse | marcar canto, guardar comida, defender o que achou bonito |
| Curiosidade | espiar, seguir de longe, mexer em coisa nova |

As necessidades brigam entre si. Um animal com muita fome encara quem normalmente evitaria; um com filhotes não foge; um curioso chega
perto demais. Quem acabou de decidir insiste um pouco antes de mudar de ideia, e por isso não fica indo e voltando.

### 7. Personalidade, memória e variação

Seis traços formam o temperamento. Cada espécie tem o seu meio, e cada indivíduo varia em volta dele:

| Traço | Muito | Pouco |
|---|---|---|
| Coragem | fica, encara, defende | foge cedo |
| Ferocidade | resolve no golpe | avisa, recua, ignora |
| Curiosidade | vai ver | passa longe |
| Tolerância | releva, divide o lugar | qualquer esbarrão vira briga |
| Lealdade | volta pelos seus, leva comida, vinga | cada um por si |
| Ganância | rouba, guarda, disputa | larga fácil |

**Memória.** Cada um lembra dos lugares por onde passou (onde comeu, onde se assustou, de quem parecia ser) e de cada indivíduo que
conheceu: gosto, medo, golpes e favores. Golpe sem querer pode ser perdoado. Trair depois de pedir paz é pior que atacar de frente.
Lembrança desbota.

**Aprendizagem.** O jeito de atacar que deu certo volta a ser usado. O que os sinais de uma espécie significam também se aprende, pelo que veio depois deles.

**Variação.** Não há dois iguais: mudam cor, tamanho, peso, proporção de rabo, pernas, pescoço, chifre, olhos e asas, marcas de nascença e
cicatrizes. Filhote puxa aos pais, com um pouco de acaso. Quem sobrevive a muita coisa envelhece marcado e vira um dos temidos.

### 8. Caça e presa

**Antes de atacar**, o caçador compara tamanho, número, arma, ferida e saída. Depois escolhe um jeito: chegar de frente, pelas costas,
pelo lado, pelo alto, cortar a fuga ou ficar esperando. Se demora demais, dói demais ou aparece alguém pior, desiste.

**Em bando**, uns perseguem e outros fecham a passagem. Lobos, Rádios, Ovos e Capotes sozinhos são uma coisa, e juntos, outra.

**A presa** também pensa: corre para onde o caçador não cabe, entra na água, sobe, se fecha, finge ser objeto, avisa as outras ou
encara, se estiver encurralada, com filhote ou em maioria.

**Depois**, quem matou leva a presa para um canto e fica de guarda. O cheiro chama os outros, e boa parte das brigas é pelo que já morreu.

Cadeia geral, do mais baixo ao mais alto:

1. planta, fruta, inseto, minério e luz;
2. pacíficos: Lume, Bule, Corneta, Fole, Cardume, Fita, e os gigantes mansos, em que quase ninguém mexe;
3. os que comem de tudo: Ovo, Elo, Salamandra, Casario, Capote, Slugpenguin;
4. caçadores médios: Folha, Raio, Sombra, Gelo, Tripé, Lobo, Agulha, Roda;
5. caçadores grandes: Magma, Brejo, Mandíbula, Navalha, Tempestade, Fúria, Urso polar, Martelo, Tesoura, Abissal;
6. predadores apex;
7. os que só uma catástrofe acorda.

Ninguém está sempre no mesmo degrau. Um grande ferido vira presa de bando pequeno.

### 9. Convivência, amizade e comunicação

**Nem tudo é caça.** De barriga cheia, predador e presa podem beber no mesmo lago. Perto do Véu, ninguém briga.

**Espécies que já nascem com opinião sobre outras**

- Libélulas andam com os gigantes de jardim nas costas. Mariposas andam com Lumes.
- Capotes gostam do Estirão e das Mariposas, e detestam a Mão, que os rouba.
- Magma não se dá com Gelo nem com Bule. Rádio odeia a Fúria.
- Lobos evitam ursos. Ursos respeitam o Urso Rei.
- Todo dragão se curva ao Alpha.

Isso é só o começo: o que cada indivíduo vive pesa mais.

**Amizade** nasce de tempo perto sem ameaça, comida dada, presente e ajuda numa briga. Amigo cumprimenta, segue de sala em sala, leva
comida, traz coisa bonita e entra na luta do outro. Vale entre criaturas e com você. Bater, roubar ou apontar a lança desfaz.

**Sinais.** Todos usam a mesma língua, a do corpo e a da voz: ameaça, alarme, chamado, pedido de ajuda, paz e dor. Quem percebe
interpreta do seu jeito. Alarme de uma espécie serve às outras: a Corneta avisa meio mundo, e o Espia e o Cílio espalham o que viram.
Quem chama ajuda também pode estar chamando um caçador.
Um som fixo por espécie vocal e um círculo igual junto à boca. O corpo e a situação dão o sentido. Uma espécie pode responder à outra desde o primeiro encontro.

**Coisas.** Criaturas pegam, levam, usam, roubam, disputam e dão objetos. As que têm mãos usam lança e lanterna. A lanterna vai presa na coxa: apagada de dia,
acende sozinha no escuro, com a chama crescendo devagar. Uns poucos bichos, quase todos de lugar escuro, reagem à luz: uns se afastam, outros
se encolhem até ela passar, e alguns vêm olhar (`DAZZLE`, em `src/life/species.ts`).

**Segurar (arquivado).** Por enquanto ninguém agarra nem arrasta ninguém. O código ficou guardado.

**Carregar.** Umas poucas espécies aceitam alguém nas costas, e uns poucos sabem subir. Só acontece com confiança (parte 19).

### 10. Território, hierarquia e guerras

**Território.** Quem se firma num lugar o marca. O estranho sente a marca e decide se passa rápido, dá a volta ou fica. Dono e invasor primeiro
se medem: corpo erguido, boca aberta, avanço curto. Só depois vem o golpe, e quem cede baixa a cabeça e vai embora.

**Hierarquia.** Bando tem líder, que é aquele a quem os outros já cederam ou o que parece mais forte. Ferido ou magro, ele é desafiado.

**Motivos de disputa:** terra, posto no bando, par e comida.

**Guerras.** Não existe guerra marcada no calendário nem exército. O que existe é rixa que cresce:

- bando contra bando quando um entra na terra do outro, porque cada um puxa os seus para a briga;
- a vila dos Slugpenguins e os exilados que romperam com ela e vivem nas ruínas;
- Capotes contra quem feriu ou roubou um deles, porque o bando lembra junto;
- Rádios contra a Fúria;
- todos contra um apex que entra onde não devia, às vezes; o normal é fugir.

**Briga é vida ou morte.** Aviso e ameaça podem dar em nada; trocados os golpes, quase sempre um dos dois morre. Poucos correm ou se rendem:
os medrosos, os feridos, os que não têm como vencer. Como todos sabem disso, a maioria avisa, mede forças ou abre espaço antes de começar.

**Entre iguais.** A maioria das espécies vive melhor cooperando: ninguém caça nem come os seus, nem com fome. Poucas são canibais. Um golpe solto
de um igual é recebido com um aviso; insistir é que vira briga.

**Predadores apex entre si.** Ao se esbarrarem, medem-se como os outros: uns se evitam, outros disputam. Dificilmente algum morre disso, mas pode.

### 11. Corpo, ferida e morte

- **Não há barra de vida para ninguém.** Tudo aparece no corpo.
- **Ferida é marca no corpo:** cortes, arranhões, mão no lugar que dói. Nada pinga.
- **Fome é seca:** corpo fino, costelas à mostra, cor sem viço, barriga que ronca.
- **Morrendo:** curva-se, cambaleia, para para respirar, evita briga.

O dano vem da velocidade do encontro, e cada espécie tem o seu ponto fraco. As partes também sofrem: perna ferida manca, asa quebrada não
voa, pancada demais na cabeça atordoa. Parte quebrada troca o perigo, em vez de acabar com ele, e nenhum golpe sozinho quebra uma.

Sara-se devagar, comendo e descansando; **de barriga vazia, nenhuma ferida sara**. Ferida grande vira cicatriz.

**Agilidade.** Ferida e fome, cada uma e mais ainda juntas, tiram aos poucos a rapidez de correr, nadar, voar, deslizar, pular e voltar a atacar, para
todos igual (`pace`, em `src/life/hunger.ts`). O pulo fica mais lento, mas chega à mesma altura: ninguém fica preso numa sala por estar fraco. O aviso do
golpe também não muda.

Morre-se de golpe, queda, frio, fogo, raio ou falta de ar. Quem era do bando fica um tempo perto do corpo. O corpo vira comida e deixa materiais.

### 12. Nascer, crescer e sumir

- **Vontade de ter filhotes** só cresce em quem come bem, anda calmo, tem abrigo e espaço.
- Procura-se um par, às vezes em outra região, e há dança antes. O par pode recusar.
- Há quem ponha ovos, quem dê cria viva e quem se multiplique soltando um pedaço (Empilhado, Bocarra, Espia, Boia, Cardume e Boneco de neve).
- Ovo é vigiado, e também é roubado e comido.
- Filhote nasce pequeno, segue quem o criou e só cresce se comer. Adulto, fica no bando ou vai achar o seu canto.
- Região cheia faz os ninhos vingarem menos e empurra gente para fora. Região vazia só volta se alguém vier de outra.
- O mundo inteiro também tem um limite para cada espécie: há terra de sobra, mas não comida para todas as regiões ficarem cheias ao mesmo tempo.
- Predador apex não tem filhotes. Morreu, acabou.
- Apex se reconhece de longe por uma aura leve em volta do corpo, cada um na sua cor.

### 13. O mundo longe de você

Perto, cada criatura tem corpo inteiro. Longe, a conta é mais simples, mas a cabeça, a fome, a memória e as relações são as mesmas: caçam,
fogem, brigam, têm filhotes, trocam de sala e morrem. Quando você chega, a criatura é a mesma, com as feridas e as lembranças que tinha.

Com o jogo fechado, o mundo para. Ele volta de onde estava.

### 14. Você

- É um Slugpenguin e acorda na vila, entre os outros, **sem lança**. Os outros têm rotina, amizades e brigas próprias.
- Golpe forte derruba; golpe de bicho pequeno fere.
- Ao morrer, tudo que levava fica no lugar. Você acorda no território de pinguins conhecido mais perto, e o mundo não volta atrás.
- Come fruta, carne e peixe. Tem sete lugares na bolsa e uma mão.
- O “nutt” chama atenção; segurando, com uma direção, vira gesto: ameaçar, pedir paz, apontar.
- O botão secundário guarda a lança nas costas e a traz de volta; com um item ou comida na mão, um toque põe na bolsa; segurado, larga o que está na mão.

**Na vila** há moradores, filhotes, guardas e o rei, um apex, que tem uma lança só dele e deixa uma alma. Ele não segue ninguém, por mais que goste: vai na frente do bando, e de quem
for amigo dele, pela terra dos seus, chama e espera um pouco quem ficou para trás,
e aparta à força as brigas entre eles. Exploradores andam pelo mundo e ajudam em luta. Exilados
moram nas ruínas e não gostam de ninguém de lá.

**Pausa.** Para o jogo, tira o som e mostra as estatísticas: cada criatura com o seu rosto, apagado enquanto você não a viu, com quantas
descobriu e quantas matou, além de tempo, mortes, quem o matou, almas, amizades, lugares, distância, golpes, lanças, comida e presentes.

### 15. Lanças, forja e almas

- Os 17 materiais comuns podem virar cabo ou ponta. O cabo dá peso e ritmo, com bônus de até 8% para as mais pesadas. A ponta corta, esmaga ou fisga. Veja lanças e itens.
- A vila dá no portão do castelo. Sob o trono, o templo é sagrado para os pinguins. Os guardas intimidam intrusos e atacam quem insiste. O rei dá preferência à ronda por ali.
- Muitas salas não dão material. Nas demais, até duas peças naturais afastadas. Nada nasce na forja.

| Material | Onde nasce |
|---|---|
| Madeira | costa, vila, vale, bosque, pântano |
| Concha, coral | concha na costa e no recife; coral só no recife |
| Cristal de gelo | vale e picos |
| Bambu, resina | bosque e pântano |
| Pedra | vila, vale, picos, ruínas, cemitério, cavernas, cratera |
| Osso | cemitério dos gigantes, e muitas criaturas |
| Ferro | ruínas e cratera |
| Ametista | cavernas de cristal |
| Obsidiana, pyro ore | vulcão |
| Meteorito | cratera |
| Ouro, diamante | raros: ouro nas minas e nas ruínas, diamante nas cavernas de cristal |
| Chifre, espinha de peixe | só de criaturas |
| Pena de fênix | só da Fênix, e uma no ninho dela |

- Quase toda criatura grande também deixa material ao morrer (veja em cada uma).
- Na forja do templo, o material do pedestal da **esquerda vira o cabo**; o da **direita, a ponta**. Bater termina a lança.
- A espera entre golpes acompanha o peso do cabo: 0,7 s no peso 1,0.
- A resina desmonta a lança comum. A lendária exige âmbar e devolve as duas peças. A arma pronta é maior e dá o dobro do dano de outra do mesmo peso.
- Cada apex deixa uma alma única e duas peças lendárias. As peças se misturam com outras lendárias. Se ele morrer longe, o que cair espera lá ou alguém leva.
- O jogador conserva as almas até o próximo mundo e escolhe até três ativas fora de combate. Os súditos de um rei reconhecem quem consumiu a alma dele mesmo quando está apagada, saúdam e fogem de ameaças sem revidar.

### 16. Todas as criaturas comuns

#### Dragões de terra

##### Magma

Dragão baixo e pesado, de pele rachada com fogo por baixo e fendas que soltam calor nas costas. Cospe brasa de longe e morde de perto. Não suporta água nem frio, e implica com quem vem deles.

- **Porte e papel:** médio, caçador. Come carne, minério.
- **Jeito:** corajoso. Vive sozinho; é de qualquer hora; anda, sobe paredes.
- **Defende-se com:** mordida, brasa, rabada.
- **Mora em:** vulcão, mata queimada.
- **Deixa:** obsidiana, pyro ore.

##### Raio

Dragão fino e comprido, de focinho em agulha e riscos acesos pelo corpo. O mais veloz do chão: investe em linha reta, desvia do que vem e some. Gosta de chuva.

- **Porte e papel:** pequeno, caçador. Come carne.
- **Jeito:** cauteloso. Vive sozinho; é de qualquer hora; anda.
- **Defende-se com:** investida, mordida.
- **Mora em:** cratera, picos, planície.
- **Deixa:** ametista.

##### Geodo

Dragão atarracado coberto de cristais, com uma clava no rabo. Come pedra. Fica parado até o confundirem com o cenário; incomodado, investe.

- **Porte e papel:** grande, pacífico. Come minério, planta, fruta.
- **Jeito:** corajoso. Vive só ou em dupla; é de qualquer hora; anda, mergulha.
- **Defende-se com:** investida, rabada, cabeçada.
- **Mora em:** cavernas de cristal, mina.
- **Deixa:** ametista, pedra.

##### Folha

Dragão rasteiro com folhas nas costas, no pescoço e na ponta do rabo. Some no mato, sobe em paredes e cai em cima da presa num bote.

- **Porte e papel:** pequeno, come de tudo. Come carne, inseto, peixe.
- **Jeito:** cauteloso. Vive sozinho; é de qualquer hora; anda, sobe paredes.
- **Defende-se com:** bote, mordida.
- **Mora em:** bosque, copas.
- **Deixa:** bambu, madeira.

##### Brejo

Dragão de boca longa de jacaré, com juncos nas costas. Espera na água rasa, só com os olhos de fora, e fecha a boca de uma vez.

- **Porte e papel:** grande, caçador. Come carne, peixe.
- **Jeito:** corajoso, desinteressado. Vive sozinho; é de qualquer hora; anda, mergulha.
- **Defende-se com:** bote, mordida, rabada.
- **Mora em:** pântano, bosque de cogumelos.
- **Deixa:** osso, chifre.

##### Cego

Dragão sem olhos, com bigodes compridos que tateiam o ar. Só ouve e fareja. Quem fica quieto pode passar na frente dele.

- **Porte e papel:** médio, caçador. Come carne.
- **Jeito:** corajoso, feroz. Vive sozinho; é da noite; anda, sobe paredes.
- **Defende-se com:** mordida, bote.
- **Mora em:** cavernas de cristal, mina.
- **Deixa:** osso.

##### Rádio

Dragão mediano com duas antenas longas. Caça em bando e combina tudo por chamados. Tem ódio da Fúria.

- **Porte e papel:** médio, caçador. Come carne.
- **Jeito:** cauteloso, leal aos seus. Vive em bando de 3 a 4; é de qualquer hora; anda.
- **Defende-se com:** mordida, bote.
- **Mora em:** ruínas, planície.
- **Deixa:** ferro.

##### Fúria

Dragão grande, escuro e vermelho, de juba e lâminas. Não tolera quase ninguém. Dos comuns, é dos piores de se encontrar.

- **Porte e papel:** grande, caçador. Come carne.
- **Jeito:** destemido, feroz, de pavio curto, só pensa em si, ganancioso. Vive sozinho; é do dia; anda.
- **Defende-se com:** mordida, bote, rabada.
- **Mora em:** vale, mata queimada.
- **Deixa:** chifre, pyro ore.

##### Pulso

Dragão esguio, com anéis de luz no corpo. Solta um jato e dá pulos enormes, para alcançar ou para fugir.

- **Porte e papel:** médio, caçador. Come carne.
- **Jeito:** corajoso. Vive sozinho; é de qualquer hora; anda.
- **Defende-se com:** bote, mordida.
- **Mora em:** vulcão, mata queimada.
- **Deixa:** pyro ore.

##### Camaleão

Dragão pálido, de gola e chifres enrolados. Muda com o fundo e pega de longe com a língua grudenta.

- **Porte e papel:** médio, come de tudo. Come inseto, carne, fruta.
- **Jeito:** cauteloso, só pensa em si. Vive sozinho; é do dia; anda, sobe paredes.
- **Defende-se com:** língua grudenta, mordida.
- **Mora em:** pântano, copas, colmeia.
- **Deixa:** bambu.

##### Sombra

Dragão pequeno e escuro, de orelhas altas e uma lanterna no rabo. Da noite. Pisca de um lugar para outro e ataca pelas costas.

- **Porte e papel:** médio, caçador. Come carne.
- **Jeito:** cauteloso, feroz, de pavio curto, só pensa em si. Vive sozinho; é da noite; anda, sobe paredes.
- **Defende-se com:** mordida, garras.
- **Mora em:** ruínas, cemitério dos gigantes, mata queimada.
- **Deixa:** obsidiana.

##### Areia

Dragão achatado, de cabeça em pá e faixas cor de terra. Nada por dentro do chão e sobe debaixo de quem passa.

- **Porte e papel:** médio, caçador. Come carne.
- **Jeito:** cauteloso. Vive sozinho; é da noite; anda.
- **Defende-se com:** bote, mordida.
- **Mora em:** cratera, deserto.
- **Deixa:** pedra.

##### Mandíbula

Dragão de boca enorme, com penas nas costas e leque no rabo. Lento e guloso. A mordida é o que importa.

- **Porte e papel:** grande, caçador. Come carne, minério.
- **Jeito:** corajoso, desinteressado, só pensa em si, ganancioso. Vive sozinho; é de qualquer hora; anda, mergulha.
- **Defende-se com:** mordida, cabeçada.
- **Mora em:** cemitério dos gigantes, salinas.
- **Deixa:** osso.

##### Costela

Dragão alto e magro, de costelas à mostra e patas que terminam em lança. Espeta de longe, do alto das pernas finas.

- **Porte e papel:** médio, caçador. Come carne.
- **Jeito:** corajoso, feroz, de pavio curto. Vive sozinho; é de qualquer hora; anda, sobe paredes.
- **Defende-se com:** estocada, garras.
- **Mora em:** picos, cemitério dos gigantes.
- **Deixa:** osso.

##### Chifre

Dragão grande, de pernas altas e dois chifres de ouro. Pasta em paz em dupla ou só. Quem o ameaça leva a investida.

- **Porte e papel:** grande, pacífico. Come planta, fruta.
- **Jeito:** corajoso, desinteressado. Vive só ou em dupla; é de qualquer hora; anda, mergulha.
- **Defende-se com:** investida, cabeçada.
- **Mora em:** vale, planície.
- **Deixa:** chifre.

##### Ovo

Dragõezinhos cabeçudos, de orelhas altas e rabo curto. Andam em turma, mexem em tudo e roubam restos. Um só foge; o bando encara.

- **Porte e papel:** miúdo, come de tudo. Come carne, inseto, fruta, peixe, planta.
- **Jeito:** cauteloso, curioso, leal aos seus, ganancioso. Vive em bando de 4 a 6; é de qualquer hora; anda.
- **Defende-se com:** mordida, bote.
- **Mora em:** vulcão, cemitério dos gigantes, deserto.
- **Deixa:** osso.

##### Jardim

O maior dos dragões mansos: seis patas e um jardim nas costas. Anda devagar e faz as plantas voltarem por onde passa. Só pisa em quem insiste.

- **Porte e papel:** enorme, pacífico. Come planta, fruta.
- **Jeito:** corajoso, sem maldade, desinteressado, tolerante. Vive sozinho; é do dia; anda, mergulha.
- **Defende-se com:** pisão, rabada.
- **Mora em:** bosque, pântano.
- **Deixa:** madeira.

#### Dragões de ar

##### Gelo

Dragão branco, de asas e chifres de gelo. Some na neve, mergulha e sopra frio. Não se dá com o Magma.

- **Porte e papel:** médio, caçador. Come carne, peixe.
- **Jeito:** cauteloso. Vive sozinho; é de qualquer hora; anda e voa.
- **Defende-se com:** mergulho, mordida, sopro gelado.
- **Mora em:** vale, picos, salinas.
- **Deixa:** cristal de gelo.

##### Varal

Dragão de duas patas, bico comprido e asas de pano. Pesca mergulhando, aos pares.

- **Porte e papel:** pequeno, come de tudo. Come peixe, inseto, carne.
- **Jeito:** cauteloso, leal aos seus. Vive só ou em dupla; é do dia; vive voando.
- **Defende-se com:** mergulho, mordida.
- **Mora em:** costa, planície, deserto.
- **Deixa:** madeira, espinha de peixe.

##### Libélula

Dragãozinho de asas transparentes e antenas. Voa em turma em volta dos grandes que carregam jardim, comendo insetos.

- **Porte e papel:** miúdo, pacífico. Come inseto, fruta, planta.
- **Jeito:** cauteloso, curioso, tolerante, leal aos seus. Vive em bando de 4 a 6; é do dia; vive voando.
- **Defende-se com:** mordida.
- **Mora em:** bosque, copas, colmeia.

##### Navalha

Dragão de bico e asas em lâmina. Solitário e agressivo: mergulha, corta e sobe.

- **Porte e papel:** médio, caçador. Come carne.
- **Jeito:** corajoso, feroz, de pavio curto. Vive sozinho; é do dia; vive voando.
- **Defende-se com:** mergulho, garras.
- **Mora em:** picos, vulcão.
- **Deixa:** ferro.

##### Pipa

Dragão leve, de asas em vela e um rabo enorme com gancho. Vive do vento. Ferroa de longe com o rabo.

- **Porte e papel:** pequeno, come de tudo. Come carne, inseto.
- **Jeito:** cauteloso, curioso. Vive sozinho; é de qualquer hora; vive voando.
- **Defende-se com:** ferroada, mergulho.
- **Mora em:** picos, costa, planície.
- **Deixa:** bambu.

##### Tempestade

Dragão azul-escuro de asas grandes, com galhada e riscos amarelos. Fica à vontade quando o tempo fecha. Mergulha e lança raios.

- **Porte e papel:** grande, caçador. Come carne.
- **Jeito:** destemido, feroz. Vive sozinho; é de qualquer hora; vive voando.
- **Defende-se com:** mergulho, raio, mordida.
- **Mora em:** picos, planície.
- **Deixa:** meteorito.

##### Mariposa

Dragão claro, de asas em pétala e antenas. Da noite, atraída por luz. Assustada, solta um pó que atrapalha.

- **Porte e papel:** pequeno, pacífico. Come luz, fruta, planta.
- **Jeito:** medroso, sem maldade, curioso, tolerante. Vive sozinho; é da noite; vive voando.
- **Defende-se com:** pó.
- **Mora em:** bosque de cogumelos, copas, cavernas de cristal.

#### Dragões de água

##### Salamandra

Dragão pequeno, de guelras abertas e rabo de remo. Curiosa, vive entre a água e a terra e adora chuva.

- **Porte e papel:** médio, come de tudo. Come peixe, inseto, fruta, planta.
- **Jeito:** cauteloso, curioso, tolerante, leal aos seus. Vive só ou em dupla; é de qualquer hora; anda, mergulha.
- **Defende-se com:** mordida, rabada.
- **Mora em:** pântano, cavernas de cristal, bosque de cogumelos.

##### Fita

Dragão-d’água comprido como uma fita, com faixas e chifres. Anda em grupo pelo recife, comendo planta. Foge de quase tudo.

- **Porte e papel:** pequeno, pacífico. Come planta, fruta, inseto.
- **Jeito:** medroso, sem maldade, leal aos seus. Vive em bando de 2 a 3; é de qualquer hora; só nada.
- **Defende-se com:** rabada.
- **Mora em:** recife, abismo.
- **Deixa:** espinha de peixe.

##### Abissal

Peixe-dragão de boca grande, com uma isca acesa na testa. Espera no escuro que a luz atraia alguém.

- **Porte e papel:** médio, caçador. Come peixe, carne.
- **Jeito:** corajoso, feroz, desinteressado, de pavio curto, só pensa em si, ganancioso. Vive sozinho; é da noite; só nada.
- **Defende-se com:** mordida.
- **Mora em:** abismo, cavernas de cristal.
- **Deixa:** espinha de peixe.

##### Coralino

Dragão do fundo, com uma galhada de coral. Pasta no recife e parece parte dele.

- **Porte e papel:** grande, pacífico. Come planta, fruta, minério.
- **Jeito:** corajoso, desinteressado. Vive sozinho; é do dia; só nada.
- **Defende-se com:** mordida, cabeçada.
- **Mora em:** recife.
- **Deixa:** coral.

##### Martelo

Dragão-d’água de cabeça em martelo. Patrulha a água aberta e investe.

- **Porte e papel:** grande, caçador. Come peixe, carne.
- **Jeito:** corajoso, feroz, de pavio curto. Vive sozinho; é de qualquer hora; só nada.
- **Defende-se com:** investida, mordida.
- **Mora em:** recife, abismo.
- **Deixa:** espinha de peixe, osso.

##### Agulha

Dragões-d’água finos, de focinho comprido. Em cardume pequeno, atravessam tudo em disparada.

- **Porte e papel:** miúdo, come de tudo. Come peixe, inseto, planta.
- **Jeito:** medroso, leal aos seus. Vive em bando de 3 a 5; é de qualquer hora; só nada.
- **Defende-se com:** investida.
- **Mora em:** recife, costa, cavernas de cristal, abismo.
- **Deixa:** espinha de peixe.

#### Os de corpo redondo

##### Lume

Bolinha de seis pernas com uma lanterna na ponta do pescoço. Não ataca ninguém. Anda em grupo e ilumina onde passa; é comida de muita gente.

- **Porte e papel:** miúdo, pacífico. Come planta, fruta.
- **Jeito:** medroso, sem maldade, tolerante, leal aos seus. Vive em bando de 3 a 5; é do amanhecer, do entardecer e da noite; anda.
- **Defende-se com:** nada; foge ou se fecha.
- **Mora em:** vila, bosque, cavernas de cristal, templo, bosque de cogumelos, mina.

##### Bule

Corpo redondo com focinho de bico de bule. Curioso e meio tímido. Esguicha água em quem o aperta.

- **Porte e papel:** pequeno, pacífico. Come planta, fruta, inseto.
- **Jeito:** cauteloso, curioso, tolerante. Vive em bando de 2 a 3; é de qualquer hora; anda, mergulha.
- **Defende-se com:** jato d’água.
- **Mora em:** costa, pântano, salinas, deserto.
- **Deixa:** concha.

##### Corneta

Pequeno, de cabeça em corneta. A sentinela de todos: ao ver perigo, toca, e quem está em volta foge.

- **Porte e papel:** miúdo, pacífico. Come planta, fruta, inseto.
- **Jeito:** medroso, sem maldade, leal aos seus. Vive em bando de 2 a 4; é do dia; anda.
- **Defende-se com:** anel de força.
- **Mora em:** vale, bosque, planície, mata queimada.

##### Fole

Corpo de sanfona, que enche e esvazia. Assustado, incha e flutua para longe.

- **Porte e papel:** pequeno, pacífico. Come planta, fruta, inseto.
- **Jeito:** medroso, sem maldade, tolerante. Vive em bando de 2 a 3; é de qualquer hora; anda.
- **Defende-se com:** cabeçada.
- **Mora em:** pântano, vale, bosque de cogumelos.

##### Elo

Pequenos de corpo redondo que se prendem uns aos outros. Juntos viram uma corrente só, mais comprida e valente.

- **Porte e papel:** miúdo, pacífico. Come inseto, fruta, planta, carne.
- **Jeito:** medroso, curioso, leal aos seus. Vive em bando de 4 a 6; é de qualquer hora; anda.
- **Defende-se com:** mordida, bote.
- **Mora em:** bosque de cogumelos, mina, vila, mata queimada.

##### Cílio

Um olho de cílios grandes, que voa. Da noite. Xereta, segue qualquer um e conta aos outros o que viu.

- **Porte e papel:** miúdo, pacífico. Come luz, inseto, fruta.
- **Jeito:** medroso, sem maldade, curioso. Vive só ou em dupla; é da noite; vive voando.
- **Defende-se com:** cabeçada.
- **Mora em:** copas, colmeia, ruínas.

#### Os de pernas compridas

##### Estirão

Pernas altíssimas e um corpo pendurado entre elas, com um jardim em cima. Anda por cima de tudo, sem pressa e sem raiva.

- **Porte e papel:** enorme, pacífico. Come planta, fruta.
- **Jeito:** cauteloso, sem maldade, tolerante. Vive só ou em dupla; é de qualquer hora; anda, mergulha.
- **Defende-se com:** pisão.
- **Mora em:** pântano, deserto.
- **Deixa:** madeira.

##### Sifão

Um saco baixo entre seis tubos altos de ponta azul. Respira, bebe e esguicha pelos tubos.

- **Porte e papel:** médio, pacífico. Come planta, fruta, carne.
- **Jeito:** cauteloso. Vive só ou em dupla; é de qualquer hora; anda.
- **Defende-se com:** jato d’água, pisão.
- **Mora em:** pântano, bosque, colmeia.

##### Tripé

Três pernas em roda em volta de um olho. Caça correndo de mão em mão, como uma roda.

- **Porte e papel:** médio, caçador. Come carne.
- **Jeito:** corajoso. Vive só ou em dupla; é da noite; anda.
- **Defende-se com:** investida, garras.
- **Mora em:** cratera, deserto.
- **Deixa:** meteorito.

##### Guarda-chuva

Pende fechado do teto e plana aberto. Anda pulando na bengala; na chuva, os miúdos se abrigam perto dele.

- **Porte e papel:** miúdo, pacífico. Come inseto, fruta, planta.
- **Jeito:** medroso, sem maldade, tolerante. Vive só ou em trio; é de qualquer hora; anda e voa.
- **Defende-se com:** cabeçada.
- **Mora em:** costa, picos, copas.
- **Deixa:** madeira.

#### Formas que não existem

##### Empilhado

Pedras soltas em volta de uma luz. Dorme como um marco de pedra. Acordado, rola e atira pedaços.

- **Porte e papel:** grande, pacífico. Come minério.
- **Jeito:** corajoso, desinteressado. Vive sozinho; é do amanhecer, do entardecer e da noite; anda.
- **Defende-se com:** pedra, pancada no chão.
- **Mora em:** cemitério dos gigantes, ruínas, mina, deserto.
- **Deixa:** pedra.

##### Arco

Uma mola com uma cabeça em cada ponta. Anda virando de ponta-cabeça, e as duas nem sempre concordam.

- **Porte e papel:** pequeno, pacífico. Come fruta, planta, inseto, luz.
- **Jeito:** cauteloso, curioso. Vive sozinho; é de qualquer hora; anda.
- **Defende-se com:** mordida, bote.
- **Mora em:** cavernas de cristal, cratera, colmeia.

##### Casario

Corpo mole que veste o que achou. Assustado, fecha-se e vira um objeto qualquer.

- **Porte e papel:** pequeno, come de tudo. Come carne, fruta, planta, peixe, inseto.
- **Jeito:** medroso, ganancioso. Vive só ou em dupla; é de qualquer hora; anda.
- **Defende-se com:** bocada.
- **Mora em:** costa, ruínas, salinas, mina.
- **Deixa:** concha, ferro.

##### Mão

Uma mão que anda nos dedos e espia pela palma. Ladra: pega o que brilha e corre. Os Capotes não a perdoam.

- **Porte e papel:** pequeno, come de tudo. Come fruta, inseto, planta, carne.
- **Jeito:** medroso, curioso, só pensa em si, ganancioso. Vive sozinho; é da noite; anda, sobe paredes.
- **Defende-se com:** agarrão.
- **Mora em:** vila, ruínas, cavernas de cristal, mina.
- **Deixa:** ouro, ferro.

##### Bocarra

Enterrada até os dentes, com uma isca bonita na ponta de um fio. Não sai do lugar. Espera que alguém vá pegar a isca.

- **Porte e papel:** grande, come de tudo. Come carne, inseto, peixe.
- **Jeito:** destemido, desinteressado, de pavio curto, só pensa em si, ganancioso. Vive sozinho; é de qualquer hora; não sai do lugar.
- **Defende-se com:** bocada.
- **Mora em:** pântano, bosque de cogumelos, cratera.
- **Deixa:** osso.

##### Espia

Um olho num talo que sai das frestas. Olha tudo e avisa os outros. Não ataca.

- **Porte e papel:** miúdo, pacífico. Come luz, inseto.
- **Jeito:** medroso, sem maldade, curioso, tolerante. Vive sozinho; é de qualquer hora; não sai do lugar, sobe paredes.
- **Defende-se com:** nada; foge ou se fecha.
- **Mora em:** ruínas, cavernas de cristal, vale, bosque de cogumelos.

#### Gente da água

##### Tesoura

Duas lâminas presas por um olho. Nada fechando-se de uma vez, e corta do mesmo jeito.

- **Porte e papel:** médio, caçador. Come peixe, carne.
- **Jeito:** corajoso, de pavio curto. Vive sozinho; é de qualquer hora; só nada.
- **Defende-se com:** bocada.
- **Mora em:** costa, recife, abismo.
- **Deixa:** ferro, concha.

##### Livro

Duas páginas largas presas numa lombada, com uma escrita que acende. Grande e manso, abre e fecha para nadar.

- **Porte e papel:** grande, pacífico. Come planta, inseto, fruta.
- **Jeito:** cauteloso, sem maldade, tolerante. Vive sozinho; é de qualquer hora; só nada.
- **Defende-se com:** nada; foge ou se fecha.
- **Mora em:** recife, abismo.

##### Boia

Uma lanterna viva que pende da superfície. Quase não se mexe; as correntes dela queimam quem encosta.

- **Porte e papel:** pequeno, pacífico. Come inseto, planta, luz.
- **Jeito:** cauteloso, sem maldade, desinteressado, tolerante, só pensa em si. Vive só ou em trio; é de qualquer hora; só nada.
- **Defende-se com:** ferroada.
- **Mora em:** recife, abismo.
- **Deixa:** concha.

##### Roda

Uma engrenagem de barbatanas com o olho no eixo. Rola no fundo e na parede, e por cima de quem estiver na frente.

- **Porte e papel:** pequeno, come de tudo. Come peixe, fruta, minério, planta.
- **Jeito:** cauteloso. Vive só ou em dupla; é de qualquer hora; só nada.
- **Defende-se com:** investida.
- **Mora em:** recife, abismo.
- **Deixa:** coral.

##### Colar

Contas vivas num fio só, cada uma com o seu olho. Quem apanha solta uma conta.

- **Porte e papel:** médio, pacífico. Come planta, inseto, fruta, luz.
- **Jeito:** medroso, sem maldade, curioso, tolerante. Vive sozinho; é do amanhecer, do entardecer e da noite; só nada.
- **Defende-se com:** rabada.
- **Mora em:** abismo, cavernas de cristal.
- **Deixa:** concha.

##### Cardume

Folhas que nadam juntas. Perto do perigo, juntam-se e fingem ser um bicho só, grande.

- **Porte e papel:** pequeno, pacífico. Come planta, inseto, fruta.
- **Jeito:** medroso, sem maldade, tolerante, leal aos seus. Vive sozinho; é de qualquer hora; só nada.
- **Defende-se com:** nada; foge ou se fecha.
- **Mora em:** recife, costa, cavernas de cristal, abismo.
- **Deixa:** espinha de peixe.

##### Ilhota

Uma ilha que respira, com um pedaço de terra nas costas. A mais tranquila das águas; dá para subir nela sem perceber.

- **Porte e papel:** enorme, pacífico. Come planta, fruta.
- **Jeito:** corajoso, sem maldade, desinteressado, tolerante. Vive sozinho; é de qualquer hora; só nada.
- **Defende-se com:** cabeçada.
- **Mora em:** recife.

#### Do céu e das trilhas

##### Véu

Uma cortina de fios de luz que atravessa a noite. Perto dela, ninguém briga.

- **Porte e papel:** médio, pacífico. Come luz.
- **Jeito:** corajoso, sem maldade, tolerante. Vive sozinho; é da noite; vive voando.
- **Defende-se com:** nada; foge ou se fecha.
- **Mora em:** pântano, salinas.

##### Capote

Gente miúda de capa de palha e braços finos. Vive em bando, faz lança e acende lanterna. Lembra do que lhe fazem e cobra em grupo.

- **Porte e papel:** pequeno, come de tudo. Come carne, peixe, fruta, planta, inseto.
- **Jeito:** cauteloso, curioso, leal aos seus, ganancioso. Vive em bando de 4 a 6; é de qualquer hora; anda.
- **Defende-se com:** estocada, espinho.
- **Mora em:** copas, bosque.
- **Deixa:** madeira, bambu.

#### Parentes distantes

##### Guelra

Corpo mole e claro, com guelras em leque dos lados do rosto. Anda e nada em grupo, e acalma quem está por perto.

- **Porte e papel:** pequeno, pacífico. Come peixe, inseto, fruta, planta.
- **Jeito:** curioso, tolerante, leal aos seus. Vive em bando de 3 a 5; é de qualquer hora; anda e mergulha. Vem olhar uma luz forte.
- **Defende-se com:** mordida, cabeçada.
- **Mora em:** salinas, pântano, costa.

##### Saltim

Anda sobre as duas caudas, aos pulos, e chama os outros quando vê perigo. É do entardecer.

- **Porte e papel:** pequeno, ligeiro. Come fruta, inseto, planta.
- **Jeito:** assustado, muito curioso. Vive em grupo de 2 a 4; pula alto e esquiva bem.
- **Defende-se com:** cabeçada.
- **Mora em:** copas, planície.

##### Candeeiro

Uma gaiola de pernas compridas com uma chama viva dentro. É da noite e ilumina a galeria por onde passa.

- **Porte e papel:** médio. Come minério, inseto, luz.
- **Jeito:** curioso, sem pressa. Vive só ou em par; anda e escala. Outra luz lhe interessa.
- **Defende-se com:** brasas, pisada.
- **Mora em:** mina, ruínas.

##### Veleiro

Corredor de campo aberto com uma vela nas costas. É do dia.

- **Porte e papel:** médio, corredor. Come planta, inseto, fruta.
- **Jeito:** calmo, leal aos seus. Vive em grupo de 2 a 4; anda e salta longe.
- **Defende-se com:** mordida, pisada.
- **Mora em:** deserto, planície, salinas.

#### Os que vieram do jogo antigo

##### Lobo

O do jogo antigo, menor, em três pelagens: a negra com brasas, a cinza com máscara de osso e a branca com marcas roxas. Alcateia. Chama os outros, cerca e cansa a presa antes de morder. Ativo do entardecer ao amanhecer.

- **Porte e papel:** médio, caçador. Come carne.
- **Jeito:** cauteloso, leal aos seus. Vive em bando de 3 a 5; é do amanhecer, do entardecer e da noite; anda.
- **Defende-se com:** mordida, bote, garras.
- **Mora em:** vale, picos.
- **Deixa:** osso.

##### Urso polar

Branco, grande e sozinho; de pé é bem maior do que parece. Pesca na costa e nos picos gelados. Devagar anda em pé, com pressa corre de quatro.

- **Porte e papel:** grande, caçador. Come peixe, carne, fruta.
- **Jeito:** corajoso. Vive sozinho; é de qualquer hora; anda, mergulha.
- **Defende-se com:** garras, investida, pancada no chão, mordida.
- **Mora em:** costa, picos.
- **Deixa:** osso.

##### Boneco de neve

Três bolas de neve, chapéu e galhos. Anda aos pulinhos e não gosta de visita. Nasce de um pedaço de outro.

- **Porte e papel:** médio, pacífico. Come planta.
- **Jeito:** destemido, feroz, desinteressado, de pavio curto. Vive sozinho; é de qualquer hora; anda.
- **Defende-se com:** garras.
- **Mora em:** vale.
- **Deixa:** madeira, cristal de gelo.

##### Slugpenguin

Mancha preta de cauda curta, olhos brancos, cachecol e patas laranja. Vive na vila, com guardas e um rei. Uns exploram o mundo, outros foram embora e moram nas ruínas. Você é um deles.

- **Porte e papel:** pequeno, come de tudo. Come peixe, fruta, carne, inseto.
- **Jeito:** cauteloso, curioso. Vive em bando de 3 a 9; é do dia; anda, mergulha.
- **Defende-se com:** a lança.

### 17. Todos os predadores apex

Só existe um de cada no mundo. Não nascem outros.

#### Os que não saem da sua região

##### Rainha do coral

Figura de sonho pálida, com coroa e tiras de coral que ondulam. Dona do recife. Lança luas de luz e bate com as duas mãos.

- **Porte e papel:** grande, come de tudo. Come peixe, luz.
- **Jeito:** destemido. Vive sozinho; é de qualquer hora; vive voando.
- **Defende-se com:** garras, lua de luz, pancada no chão.
- **Mora em:** recife.
- **Deixa:** coral, concha.

##### Cebola

Figura alta, de cabeça em camadas e braços longos. Mora no fundo do pântano, agarra e solta um pó em volta.

- **Porte e papel:** grande, come de tudo. Come carne, planta.
- **Jeito:** destemido, ganancioso. Vive sozinho; é de qualquer hora; anda, mergulha.
- **Defende-se com:** agarrão, garras, pó.
- **Mora em:** pântano.
- **Deixa:** espinha de peixe, concha.

##### Sem-rosto

Guerreiro de armadura e manto, sem rosto. Guarda as ruínas da guerra. Golpes longos e investida. Alto demais para muitos tetos, curva-se e passa devagar, apoiado na mão e arrastando a espada: é quando fica mais exposto.

- **Porte e papel:** grande, come de tudo. Come minério, carne.
- **Jeito:** destemido. Vive sozinho; é de qualquer hora; anda, mergulha.
- **Defende-se com:** garras, investida, pancada no chão.
- **Mora em:** ruínas.
- **Deixa:** ouro, ferro.

##### Espiral

Figura alta de cabeça em espiral. Muda de lugar num piscar e empurra com anéis de força.

- **Porte e papel:** grande, pacífico. Come luz, carne.
- **Jeito:** destemido, curioso. Vive sozinho; é de qualquer hora; vive voando.
- **Defende-se com:** agarrão, garras, anel de força.
- **Mora em:** picos.
- **Deixa:** cristal de gelo, diamante.

##### Caveira

Crânio aceso sobre um corpo de ossos e trapos. Sai à noite no cemitério dos gigantes, com fogo nas mãos.

- **Porte e papel:** grande, caçador. Come carne.
- **Jeito:** destemido. Vive sozinho; é da noite; anda, mergulha.
- **Defende-se com:** garras, chama, pancada no chão.
- **Mora em:** cemitério dos gigantes.
- **Deixa:** osso, chifre.

#### Os que saem para caçar e voltam

##### Guardião do mato

Corpo enorme de planta e madeira, com brotos que acendem. Fica tão parado que parece parte do bosque. As plantas crescem perto dele.

- **Porte e papel:** enorme, come de tudo. Come carne, planta.
- **Jeito:** destemido. Vive sozinho; é de qualquer hora; anda, sobe paredes, mergulha.
- **Defende-se com:** garras, pancada no chão, semente.
- **Mora em:** bosque.
- **Deixa:** bambu, madeira.

##### Fardo

Curvado sob um fardo de cristais maior que ele. O fardo o protege. Cada pancada faz o chão tremer.

- **Porte e papel:** enorme, come de tudo. Come minério, carne.
- **Jeito:** destemido. Vive sozinho; é de qualquer hora; anda, sobe paredes.
- **Defende-se com:** pancada no chão, garras, espinho.
- **Mora em:** cavernas de cristal.
- **Deixa:** diamante, ametista.

##### Colosso

O mais pesado da cratera: blocos escuros com luz nas juntas. Lento, come pedra e estremece a sala ao bater.

- **Porte e papel:** enorme, pacífico. Come minério.
- **Jeito:** destemido, desinteressado. Vive sozinho; é de qualquer hora; anda, sobe paredes.
- **Defende-se com:** garras, pancada no chão, raio.
- **Mora em:** cratera.
- **Deixa:** meteorito, ferro.

##### Fênix

Ave de fogo, a do jogo antigo num corpo novo. Voa do vulcão para caçar. Detesta chuva. Deixa a pena acesa.

- **Porte e papel:** grande, come de tudo. Come carne, minério.
- **Jeito:** destemido. Vive sozinho; é de qualquer hora; vive voando.
- **Defende-se com:** mergulho, chama, garras.
- **Mora em:** vulcão.
- **Deixa:** pena de fênix.

##### Urso Rei

O urso polar do jogo antigo, no tamanho dele: cristais de gelo nas costas e uma cicatriz no olho. Dorme à beira do lago do vale e sai para caçar. Os outros ursos baixam a cabeça para ele. Muito ferido, as garras pegam fogo azul.

- **Porte e papel:** enorme, caçador. Come carne, peixe.
- **Jeito:** destemido. Vive sozinho; é de qualquer hora; anda.
- **Defende-se com:** garras, pancada no chão, investida, mordida.
- **Mora em:** vale.
- **Deixa:** cristal de gelo, chifre.

##### Skraev

A coruja anciã do jogo antigo: branca, com um astro roxo entre os chifres e um relógio de luz atrás. Dorme de dia num santuário dos picos. À noite desce sem ruído, some e reaparece em outro ponto, e mergulha.

- **Porte e papel:** grande, caçador. Come carne, luz.
- **Jeito:** destemido, curioso. Vive sozinho; é da noite; anda e voa.
- **Defende-se com:** mergulho, garras, lua de luz.
- **Mora em:** picos.
- **Deixa:** cristal de gelo, ametista.

##### Zagaia

Parente distante e feroz dos pinguins, pouco maior que eles: escala, pendura-se nos cipós e faz lanças do próprio corpo. De dia costuma dormir nas copas.

- **Porte e papel:** pequeno para um apex, caçador.
- **Jeito:** vive sozinho; escala, anda e nada; esquiva.
- **Defende-se com:** estocada, lança cuspida, salto, ferrão.
- **Mora em:** copas.
- **Deixa:** bambu, espinha.

#### O que ronda o mundo

##### Alpha Dragon

Preto, pescoço em S com placas vermelhas, chifres brancos para trás, olho vermelho e asas rasgadas. Não tem casa: ronda o mapa inteiro. Todo dragão se curva a ele.

- **Porte e papel:** enorme, caçador. Come carne, peixe.
- **Jeito:** destemido, feroz, de pavio curto, só pensa em si, ganancioso. Vive sozinho; é de qualquer hora; anda e voa.
- **Defende-se com:** mordida, bote, rabada, chama.
- **Deixa:** chifre, pyro ore.

#### Os que só uma catástrofe acorda

##### Leviatã

A maior serpente do mar. Vem com as grandes cheias. Engole o que alcança.

- **Porte e papel:** colossal, caçador. Come peixe, carne.
- **Jeito:** destemido, feroz, de pavio curto, só pensa em si, ganancioso. Vive sozinho; é de qualquer hora; só nada.
- **Defende-se com:** mordida.
- **Deixa:** espinha de peixe, osso.

##### Verme

Serpente de pedra, sem olhos. Os tremores o acordam. Anda por dentro da terra e ouve passos.

- **Porte e papel:** colossal, come de tudo. Come carne, minério.
- **Jeito:** destemido, feroz, desinteressado, de pavio curto, só pensa em si, ganancioso. Vive sozinho; é de qualquer hora; anda, sobe paredes, mergulha.
- **Defende-se com:** mordida, bote.
- **Deixa:** pedra, diamante.

##### Torre

O maior dos que andam: três pernas, corpo de pedra viva e um farol. Aparece na neblina fechada e nas tempestades fortes. O farol procura; quem ele acha, é pisado.

- **Porte e papel:** colossal, come de tudo. Come carne, luz.
- **Jeito:** destemido, feroz, de pavio curto, só pensa em si. Vive sozinho; é de qualquer hora; anda, sobe paredes.
- **Defende-se com:** pisão.
- **Deixa:** ferro, ouro.

##### Eclipse

Um disco negro com uma coroa que gira. Vem quando o sol some, e leva o dia embora por onde passa.

- **Porte e papel:** colossal, come de tudo. Come carne, luz.
- **Jeito:** destemido, feroz, de pavio curto, só pensa em si. Vive sozinho; é de qualquer hora; vive voando.
- **Defende-se com:** agarrão.
- **Deixa:** obsidiana, meteorito.

##### Nó-cego

Um nó de tentáculos sem olho nenhum. Vem nas noites sem lua ou de tempo muito fechado, anda por qualquer superfície e só ouve.

- **Porte e papel:** colossal, caçador. Come carne.
- **Jeito:** destemido, feroz, de pavio curto, só pensa em si. Vive sozinho; é de qualquer hora; anda, sobe paredes.
- **Defende-se com:** agarrão.
- **Deixa:** osso, diamante.

### 18. O que ainda não existe

- Cenário que reage: pegadas, marcas de luta, plantas que se fecham, lugares que mudam com o tempo (a seguir).
- Ruínas com vestígios de acontecimentos antigos, e criaturas curiosas investigando o que foi abandonado (a seguir).
- Coisas que caem, rolam e desabam, objetos de empurrar e cenário que se quebra em luta (adiado).
- Trocas com os pinguins.
- Parry (fora do jogo por enquanto).

---

### 19. Segredos

> **Última chance de parar.** Daqui para baixo estão as coisas que o jogo quer que se descubra sozinho.

<br><br><br><br><br><br><br><br>

**Quem aceita alguém nas costas:** Chifre, Tempestade e Estirão. Só adultos, sem ferida grave e com muita confiança em quem sobe.

**Quem sabe subir:** Slugpenguins e Capotes. Capotes montam sozinhos, aqui e longe de você, e a montaria vai aonde o de cima quer.

**Como montar:** faça amizade, chegue perto de mão livre e o botão de ação muda. O direcional leva os dois, e pular desce. Bater nela desfaz a
confiança e joga você no chão. Passagem baixa demais também derruba.

**Como ganhar confiança:** chegue devagar, com a lança nas costas, dê comida que aquela espécie come e ajude quando ela apanhar. Umas
aceitam fácil (Lume, Salamandra, Mariposa, Livro, Estirão, Bule, Jardim, Arco), outras quase nunca (Fúria, Navalha, Abissal, Bocarra,
Martelo, Sombra). Predador apex, quase impossível, e nenhum serve de montaria.

**O mapa:** existem poucos. Dois exploradores levam um na bolsa, e há um perdido na gruta do acampamento, debaixo do bosque, e outro na torre
do castelo. Só abre na mão e só mostra por onde você passou.

**Lanças esquecidas:** um mundo começa com duas, sorteadas entre dez lugares, e muito de vez em quando surge outra num deles.

| Lugar | Lança (cabo e ponta) |
|---|---|
| Ídolo do recife | coral e concha |
| Gigante do cemitério | osso e chifre |
| Arena das ruínas | ferro e obsidiana |
| Santuário dos picos | gelo e ametista |
| Gigante do bosque | bambu e chifre |
| Centro da cratera | meteorito e pedra |
| Caverna do vulcão | obsidiana e pyro ore |
| Lago das cavernas de cristal | ametista e diamante |
| Entrada do templo | pedra e ouro |
| Fundo do pântano | madeira e espinha de peixe |

**Lanternas:** há seis modelos, que só mudam na aparência e na cor da luz. Exploradores levam uma. Há outras na gruta da vila, no acampamento da costa e na entrada do templo.

**O que acorda os maiores**

| Predador | O que o chama |
|---|---|
| Leviatã | cheia grande |
| Verme | tremor forte |
| Torre | neblina fechada ou tempestade forte |
| Eclipse | o eclipse |
| Nó-cego | noite sem lua, ou noite de tempo muito ruim |

### Diário dos Deuses

O diário acompanha o mundo desde o primeiro dia. Só o jogador o encontra e lê. Nenhum animal o disputa ou usa os registros para tomar decisões.

---

<a id="docs-segredos"></a>

## Segredos

**Pare aqui se quer descobrir o jogo jogando.** Nada disto se conta em conversa.

- A última parte do `ECOSSISTEMA.md`: montarias, cavaleiros, confiança, onde está o mapa, as nove
  lanças esquecidas, as lanternas e as catástrofes.
- tabelas/segredos.md: montarias, cavaleiros, canibais, quanto cada espécie aceita confiar, as
  lanças esquecidas e os tesouros, direto do código.
- **Mapas:** começam na bolsa de dois exploradores e em dois cantos, nas salas `bo4` e `ca3`.
- **Lanternas:** com os exploradores e em `vi2`, `co5` e `va4`.
- **Âmbar:** `bo5` e `pi5`. **Materiais únicos:** `vu4`, `cr4`, `ct5`, `ca3`.
- **Montar** pede que o bicho goste muito de quem sobe (mais de 0,6), seja adulto, esteja bem e seja pesado o bastante
  para carregá-lo.

### Heranças da quinta era

Cada par tem uma história gravada em `src/relics.ts`. As duas metades retêm o desenho e a cor de sua origem mesmo em pares mistos. O cabo do relógio solar aparece no alto de `pi5` durante o auge de um eclipse. A ponta surge nas profundezas de `ab6` depois de um abalo de intensidade acima de 0,76. Cada descoberta fica marcada no mundo para nunca voltar.

#### Almas da versão 5.1

| Origem | Gesto e consequência |
|---|---|
| zagaia | Arremessar solta uma imagem da arma, que se desfaz sem virar item. |
| skraev | Acertar desacelera o mundo. A mão se recupera depressa durante a dilatação. |
| caveira | A intenção agressiva perto do portador pesa nos passos e torna o agressor vulnerável. O apex faz o mesmo. |
| espiral | O primeiro contato ofensivo de cada luta atravessa o corpo. A ponta guarda a força prevista e a devolve no próximo acerto. |
| coral | A ponta semeia coral. O movimento ou o começo de uma agressão rompe o recife, prende e fere por dentro. Na água basta andar menos. |
| mato | Guardar a lança nas costas atrai objetos. Raízes arrastam e imobilizam um perseguidor. |
| cebola | Saltar preso ou atordoado descarta uma pele, devolve a pancada e abre uma janela de fuga sem dano. |
| fardo | A própria lança caída volta sozinha para a mão livre. No caminho de volta atinge um perseguidor sem criar item. |
| colosso | Cair sobre o adversário o esmaga e devolve o corpo para o alto. Dá para saltar de um para outro. |
| semrosto | Abaixar sem atacar apaga a presença. O primeiro golpe ao sair da camuflagem embosca a vítima e deixa um vulto intocável. |
| fenix | Uma vez entre dois amanheceres, um golpe fatal vira brasas e vida cheia. Ataque e velocidade aumentam por 12 segundos e decaem nos três finais. A chama vira cinza até o amanhecer sazonal. Trocar, morrer e recarregar não adiantam. Fogo, fome, frio e afogamento continuam fatais. |
| ursorei | Bote de frente ou mira para cima fora do chão, com o pulo solto, congela o adversário à frente. |
| alfa | Sustentar a mira sobre um agressor sopra fogo e derrete os disparos dele na linha do sopro. |
| leviata | Nadar permite mergulhar sem respirar e se impulsionar. Recuar no aviso de um ataque inverte a corrente e arremessa o atacante para longe. |
| verme | Deslizar ou mergulhar em velocidade passa por ataques e abre caminho através da guarda adversária. |
| torre | Firmar-se parado sem atacar devolve projéteis e rebate o corpo a corpo. |
| eclipse | Um ataque que passa no vazio deixa uma sombra. No fim do golpe ela rouba a vida do agressor para curar o pinguim. |
| penguin | Bater as asas em pleno ar permite continuar voando. |
| nocego | A voz revela presenças atrás da pedra. Enquanto o eco as marca, a lança encontra o ponto fraco e interrompe o ataque. |

A explosão da Fênix é a única em todas as direções. O gesto de chamar não dispara ataque. As defesas se resolvem por prioridade no contato. A visão não é consumida se outra defesa já resolveu o golpe.

#### Julgamento da 5.1

Lutas simuladas contra apex, com a alma sozinha.

- **mato e ursorei** mantêm sete de sete apex presos 99% do tempo: a primeira guardando e puxando a lança sem parar, a outra pulando e olhando para cima.
- **torre:** parado, sem apertar nada, o pinguim terminou 25 s com a vida cheia contra seis de sete apex. Sem a alma, morreu em até 4 s contra seis deles.
- **fardo:** largar a lança com o botão secundário não funciona, porque `recall` a traz de volta na hora.
- **Terminam em atordoar** (`bind`): mato, ursorei, coral, espiral, colosso, eclipse, leviata e nocego.
- Os trios e as lutas na água não foram medidos. O pinguim simulado joga mal: serve para achar o que passa do ponto, e não para dizer qual alma é fraca.

### 5.2 — Diário dos Deuses

No castelo dos slugpenguins, na galeria inferior acessível do portão (`ca1`), em x 275 com o chão em y 448. Desça pelas cordas e siga pela galeria até o pequeno brilho. Basta encostar. Há um único exemplar por mundo.

#### Para a versão 6: quem come o quê

Não contar ao usuário quem mudou.

- **Carnívoros, sem fruta nenhuma:**
  - *Dragões:* magma, raio, folha, brejo, cego, radio, pulso, sombra, areia, costela, gelo, varal, navalha, pipa, tempestade, martelo, agulha.
  - *Canibais:* furia, mandibula, abissal, bocarra.
  - *Outros:* tripe, tesoura, lobo.
  - *Perdem a fruta que comem hoje:* camaleao, salamandra, ovo, urso e o apex zagaia.
  - *Todos os outros apex,* que já não a comem.
- **Híbridos:** penguin (e o rei), casario, roda, capote, guelra e mao.
- **De fruta e planta, sem carne:** chifre, jardim, libelula, mariposa, fita, coralino, lume, bule, corneta, fole, cilio, estirao, guardachuva,
  arco, livro, colar, cardume, ilhota, saltim, veleiro. *Deixam a pouca carne que comem:* elo e sifao. *Passa a viver só de fruta:* snowman.
  Insetos e luz continuam na dieta de quem já os come.
- **De pedra ou de luz:** geodo, empilhado, candeeiro, veu, espia e boia.
- Quem mais arrisca com a mudança: urso, camaleao, salamandra e ovo. São os primeiros a medir.

---

<a id="docs-tabelas-segredos"></a>

## Segredos em números

**Quem quer descobrir o jogo jogando não deve ler esta página.**

- **Montarias:** Horn, Tempest, Strider
- **Cavaleiros:** Cloak, Slugpenguin
- **Canibais:** Fury, Jawbone, Abyssal, Maw

### Quanto cada um aceita confiar em quem não é dos seus

| Espécie | Confiança |
|---|---|
| **Glimmer** `lume` | 0,95 |
| **Salamander** `salamandra` | 0,9 |
| **Moth** `mariposa` | 0,85 |
| **Book** `livro` | 0,85 |
| **Teapot** `bule` | 0,8 |
| **Strider** `estirao` | 0,8 |
| **Garden** `jardim` | 0,75 |
| **Arch** `arco` | 0,75 |
| **Bugle** `corneta` | 0,7 |
| **Bellows** `fole` | 0,7 |
| **Islet** `ilhota` | 0,7 |
| **Veil** `veu` | 0,7 |
| **Slugpenguin** `penguin` | 0,7 |
| **Gill** `guelra` | 0,65 |
| **Egg** `ovo` | 0,6 |
| **Dragonfly** `libelula` | 0,6 |
| **Ribbon** `fita` | 0,6 |
| **Link** `elo` | 0,6 |
| **Lash** `cilio` | 0,6 |
| **Umbrella** `guardachuva` | 0,6 |
| **Necklace** `colar` | 0,6 |
| **Horn** `chifre` | 0,55 |
| **Geode** `geodo` | 0,5 |
| **Siphon** `sifao` | 0,5 |
| **Peeper** `espia` | 0,5 |
| **Cloak** `capote` | 0,5 |
| **Clothesline** `varal` | 0,45 |
| **Cairn** `empilhado` | 0,45 |
| **Hamlet** `casario` | 0,45 |
| **Skipper** `saltim` | 0,45 |
| **Pulse** `pulso` | 0,4 |
| **Kite** `pipa` | 0,4 |
| **Coralline** `coralino` | 0,4 |
| **Hand** `mao` | 0,4 |
| **Shoal** `cardume` | 0,4 |
| **Lanternkeeper** `candeeiro` | 0,4 |
| **Sailback** `veleiro` | 0,4 |
| **Tripod** `tripe` | 0,35 |
| **Wheel** `roda` | 0,3 |
| **Wolf** `lobo` | 0,3 |
| **Magma** `magma` | 0,2 |
| **Bolt** `raio` | 0,2 |
| **Leaf** `folha` | 0,2 |
| **Mire** `brejo` | 0,2 |
| **Blind** `cego` | 0,2 |
| **Radio** `radio` | 0,2 |
| **Chameleon** `camaleao` | 0,2 |
| **Sand** `areia` | 0,2 |
| **Jawbone** `mandibula` | 0,2 |
| **Ribs** `costela` | 0,2 |
| **Frost** `gelo` | 0,2 |
| **Tempest** `tempestade` | 0,2 |
| **Needle** `agulha` | 0,2 |
| **Buoy** `boia` | 0,2 |
| **Polar bear** `urso` | 0,2 |
| **Scissors** `tesoura` | 0,12 |
| **Shadow** `sombra` | 0,1 |
| **Snowman** `snowman` | 0,1 |
| **Hammer** `martelo` | 0,08 |
| **Fury** `furia` | 0,05 |
| **Razor** `navalha` | 0,05 |
| **Abyssal** `abissal` | 0,05 |
| **Coral Queen** `coral` | 0,05 |
| **Wildwood Guardian** `mato` | 0,05 |
| **Onion** `cebola` | 0,05 |
| **Burden** `fardo` | 0,05 |
| **Colossus** `colosso` | 0,05 |
| **Skull** `caveira` | 0,05 |
| **Faceless** `semrosto` | 0,05 |
| **Phoenix** `fenix` | 0,05 |
| **Spiral** `espiral` | 0,05 |
| **Maw** `bocarra` | 0,02 |
| **Spearkin** `zagaia` | 0,02 |

### Lanças esquecidas

Há 2 no começo de um mundo; as outras aparecem raramente.

| Sala | Cabo | Ponta |
|---|---|---|
| `re2` | coral | concha |
| `os2` | osso | chifre |
| `ru3` | ferro | obsidiana |
| `pi4` | gelo | ametista |
| `bo5` | bambu | chifre |
| `cr2` | meteorito | pedra |
| `vu3` | obsidiana | pyro |
| `ct5` | ametista | diamante |
| `pa4` | madeira | espinha |

### Tesouros que só há num lugar

| Sala | O quê |
|---|---|
| `vu4` | fenix |
| `cr4` | diamante |
| `ct5` | meteorito |
| `ca3` | ouro |
| `bo5` | amber |
| `pi5` | amber |
