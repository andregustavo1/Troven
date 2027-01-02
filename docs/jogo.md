# O jogo

Troven é um jogo 2D em pixel art (TypeScript, canvas 2D, Vite), jogado como PWA no iPhone, só com o celular deitado.
O protagonista é um slugpenguin. Ele nasce na vila dos pinguins, sem lança, num mundo que anda sozinho: junta materiais,
faz a lança na forja do templo e descobre o resto andando. Não há missão, roteiro, barra de vida nem tutorial.

Os princípios:

- **Nada é roteirizado.** As situações nascem de comportamento, necessidade e relação entre os bichos.
- **O jogador é só mais um animal.** Mesma fome, mesmo dano, mesmo peso, e nenhuma cabeça sabe quem ele é.
- **Ninguém lê o que o outro tem por dentro.** Cada um decide pelo que vê, ouve e lembra.
- **Difícil e mecânico.** Golpes, tempos e recomeços não são facilitados.
- **Todo texto do jogo é em inglês.** Na tela, ícones em vez de palavras (exceto as frases da coleção) e nenhum número (exceções: a balança do templo e a pausa, que mostra num canto, apagado, o número da versão).

## Controles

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

### Botão de ação

O que ele faz depende do que há na mão e em volta, e o ícone mostra: **espetar ou arremessar** (lança na mão),
**pegar**, **arrancar um pedaço** de um cadáver, **comer** (toque) ou **dar** (segurar diante de alguém), **pôr na forja
e bater**, **abrir o mapa**, **subir na montaria** e, sem nada por perto, o **"nutt"** (espera de meio segundo).
Segurando o "nutt" com o direcional, junta-se um gesto: para cima ameaça, para baixo pede paz, para o lado aponta. Gesto e voz juntos dão só um círculo. Um toque durante a fuga pode dar o alerta, e logo depois de apanhar pode pedir ajuda.

### Botão secundário

Um toque guarda a lança nas costas, traz de volta ou põe na bolsa o item da mão. Segurar 0,4 s larga no chão o que
está na mão (comida segue a mesma regra). O parry, que morava nele, está fora do jogo por enquanto.

## A tela

A imagem tem cerca de 180 pixels do jogo no menor lado, sempre em escala inteira. A câmera segue o pinguim, adiantada
para onde ele corre; parado, segurar para cima ou para baixo espia; diante da forja e de bichos enormes, ela sobe. Do
lado sem passagem há um paredão, e a câmera passa um pouco da beira. Com o celular em pé o jogo para e mostra um
celular girando. Passar de sala escurece a tela por um instante; os golpes certeiros dão uma pausa curta e um tranco.

## Morrer

Morrendo, tudo o que ele levava fica no lugar, e ficam os ossos. A tela se fecha em volta dele e o **mesmo** indivíduo
acorda num canto seguro do território de pinguins conhecido a menos salas dali (vila ou acampamento). O mundo não
volta atrás: quem ele matou continua morto.

## Pausa

Para o jogo inteiro. Há cinco botões para voltar, mudar o som, ver estatísticas, abrir a nuvem e começar um mundo novo.

- **Estatísticas:** tempo jogado, vida mais longa, dia do mundo, mortes, criaturas vistas, mortas, almas, amigos,
  salas e regiões conhecidas, distância, tempo montado, espetos, arremessos, acertos, forjas, pulos, refeições,
  presentes e "nutts"; quem já o matou; e uma página de rostos, apagados para quem ainda não foi visto. Uma criatura só
  conta como vista de perto, com luz. Sem palavras nem nomes.
- **Nuvem:** ver [tecnico.md](tecnico.md). **Mundo novo:** pede confirmação; vale em todos os aparelhos.

## Diário dos Deuses

Depois de encontrado, o livro fica junto da bolsa. Toque para abrir ou fechar. Arraste ou toque nos cantos inferiores para mudar de dia. A fita salta entre dias dourados. No teclado, use B, as setas e Enter. O mundo continua correndo.

Cada folha conta os vivos, os nascimentos e as mortes. Até quatro gravuras contam o que aconteceu. Um brilho discreto anuncia um grande acontecimento. A silhueta guarda o nome de quem ainda não foi visto, salvo quando a espécie se extingue. Um traço indica uma conta que o mundo antigo já não guardava.

Na tela da nuvem, **Copy** copia o registro técnico sem o exibir.

## Guardar

O mundo fica no aparelho: a cada 40 s num momento calmo, na pausa e sempre que o jogo sai da tela.
