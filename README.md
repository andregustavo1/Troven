# Troven

Jogo 2D de duelo em pixel art, para jogar como PWA no iPhone. O protagonista é um
pinguim com um cajado de ponta afiada. A tela inicial oferece três modos: a aventura contra os
inimigos, o clone, um pinguim azul com as mesmas regras do jogador, e o treino.

## Comandos

```sh
npm install
npm run dev      # servidor local, acessível na rede (--host)
npm test         # testes da física do jogador
npm run build    # checa os tipos e gera dist/
npm run preview  # serve dist/, com service worker
```

## Controles

| | iPhone | Computador |
|---|---|---|
| Andar e mirar | direcional fixo à esquerda | A D W S / setas |
| Pular, conforme o direcional: solto, médio; para cima ou na diagonal para cima, alto com mortal; para baixo, abaixa (segure para continuar abaixado); na diagonal para baixo, deslize rasteiro; só para os lados, médio com impulso | botão da seta | espaço |
| Espetar (16 direções): toque; arremessar (360°, a partir de 0,15 s, mais força até 0,5 s; parado enquanto carrega): segurar e soltar; pegar a lança caída: toque perto dela | botão da lança | J / F |
| Parry, com a lança na mão (0,2 s; perfeito nos primeiros 0,1 s) | botão da lança girando | K / G |
| Passar ao outro cajado: das costas ou, chegando perto, do chão | botão pequeno das setas | I / Q |

O service worker exige HTTPS. Com `dist/` servido por HTTPS, use Compartilhar →
Adicionar à Tela de Início.

## Regras

- Na aventura e no treino o pinguim tem 1 de vida: qualquer golpe não aparado derruba, e a luta recomeça.
- A caveira no centro, em cima, conta as mortes do jogador na aventura. O total fica guardado ao fechar o jogo.
- Entre o início de um pulo e o do próximo passam pelo menos 0,75 s; abaixar não espera.
- O deslize rasteiro vai uns 70 pixels sentado na neve, de pés para a frente, com o corpo baixo como ao abaixar: passa por baixo do que passa por cima de quem está abaixado. Espera e reinicia os mesmos 0,75 s, esbarra nos inimigos e, segurando o botão, termina abaixado. O clone não usa.
- O pulo alto atravessa o corpo dos inimigos, para buscar uma lança que caiu atrás deles; os golpes deles continuam acertando. Os outros pulos esbarram.
- Escorado na parede no ar, o botão de pulo dá um segundo pulo, que joga para longe dela. Vale um por vez até voltar ao chão e não espera os 0,75 s, mas reinicia a contagem. O clone também usa.
- A aventura tem oito fases: boneco de neve, urso polar, os lobos das sombras, caçador e espírito, mamute, fênix e Skraev, todos com barra de chefe. Quem cai em qualquer uma volta à primeira. Caído, os botões se apagam na hora e não respondem até a luta recomeçar.
- Cada fase tem o seu lugar: aldeia de iglus, gruta de gelo, mata morta, bosque de ossos, santuário ao luar, cemitério de mamutes e ruínas do tempo. Vencido o chefe (e pego o cajado, se ele largar um), setas mostram a saída: o pinguim sai andando pela direita e surge pela esquerda da tela seguinte.
- Pouco depois o chefe entra em cena, sempre na direita. Durante a entrada ninguém o fere nem é ferido, e ela dura o mesmo em qualquer volta.
- Vencer as oito sem cair começa outra volta: cada inimigo ganha 1 de vida e fica 1,1x mais rápido (ataques e movimento, acumulando). Os cajados ganhos seguem junto. Quem cai volta à primeira volta e perde todos.
- As habilidades são dos cajados e agem sozinhas, com o cajado na mão; não há botão nem espera. Cada tentativa começa com o espeto de madeira, sem habilidade, e o segundo espaço aberto, mas vazio. Cada inimigo larga o seu cajado ao cair, e ele vale até o jogador morrer, recomeçar ou sair; nada disso é guardado:
  - boneco de neve: cajado de galho e cenoura, com o boneco aliado, que entra no começo da luta, uma vez só;
  - urso: a lança da rosa gélida: o arremesso com a carga completa prende o chefe no gelo por 5 s ou até o próximo golpe. O golpe que quebra o gelo não congela de novo;
  - lobo das sombras: a lança, com o teleporte sem limite: com ela longe, o botão de ataque leva até ela;
  - lobo caçador: a mandíbula, com a lealdade: a lança volta sempre, 1 s depois de parar no chão;
  - lobo espírito: a lua, com o Spectrum, que entra no começo da luta e repete o jogador até levar um golpe; quebrado, só volta na próxima luta. O parry do jogador e o dele o protegem, mesmo que o golpe chegue ao espectro um instante antes;
  - mamute: a máscara dele entre duas presas, com pontas de pedra, ainda sem habilidade;
  - fênix: a pena, com o renascimento: o golpe que derrubaria o pinguim o queima e o traz de volta em chamas, uma vez por luta, com um instante sem que nada o derrube;
  - Skraev: a lança dos chifres, com o Cronus: o primeiro dano deixa o chefe 30% mais lento até a luta acabar.
- A cada mudança de cenário tudo o que estava ativo acaba: na luta nova, cada passiva só volta com o cajado dela na mão.
- Todos os chefes têm 7 de vida na primeira volta, e 1 a mais a cada volta.
- Com dois cajados, um fica na mão e o outro nas costas. Dá para trocar também depois de arremessar: a lança solta segue o caminho dela, com a habilidade do cajado dela, e o outro vai para a mão e pode ser arremessado também. Nada é equipado sozinho. Com um em punho, o botão de troca pega o outro do chão, de perto; de mão vazia, o de ataque pega qualquer um dos dois. O do teleporte pode ser retomado de longe: trocar para ele e atacar leva até a lança. Não dá para trocar no meio de um golpe, da mira ou do parry. A troca não encerra o efeito ativo; tirar o cajado do espaço, sim.
- O treino é a aventura inteira com todos os cajados e um ponto de retorno em cada chefe: quem cai recomeça na luta em que estava, com o chefe inteiro, na mesma volta e com os mesmos cajados. Vencer abre o próximo, e depois do Skraev começa outra volta, com inimigos mais fortes como na aventura. Reiniciar pela pausa também volta ao mesmo chefe; sair para a tela inicial recomeça do boneco de neve. A escolha dos cajados fica guardada, e cair não conta como morte.
- O lobo das sombras perde 2 por golpe na cabeça. Ronda e escolhe entre dois ataques:
  - teleporte: some, e a aura avisa por 0,38 s onde ele surge, já com as garras no alto: 7 em cada 10 vezes nas costas do alvo, senão na frente. Sumido, nada o acerta;
  - bote: encolhe-se por 0,42 s e salta de boca aberta. O pulo alto passa por cima, e o deslize, por baixo.
  - Parry perfeito nos dois fere e atordoa na hora.
- O lobo caçador, de aura verde, de longe arremessa três garras e presas (quatro com metade da vida), cada uma numa altura:
  a de cima passa sobre quem se abaixa, e a de baixo, sob quem pula. Elas voltam em arco por cima, ferindo quem estiver no caminho, e até recolher todas ele só se afasta.
  Parry perfeito numa delas a devolve ao lobo. De perto, golpeia com a pata ou dá o bote.
- O lobo espírito, branco de aura roxa, tem um bote mais longo. Cada bote deixa no ponto de partida uma cópia, que o repete 0,5 s depois; com metade da vida são duas.
  O parry perfeito desfaz a cópia, mas só fere o lobo se for no golpe dele mesmo.
- O urso polar perde 2 por golpe na cabeça.
  De perto ele ergue a pata e golpeia com a garra; de longe se ergue, bate no chão, e espinhos de gelo sobem um a um até onde o alvo estava.
  Parry perfeito na garra fere e atordoa o urso na hora; nos espinhos, eles voltam até ele. O bloqueio também para os dois.
  Com metade da vida ou menos ele ataca 1,5x mais rápido e a garra vira um golpe duplo.
- O boneco de neve anda para manter distância e ataca a cada 2,1 s com duas bolas, uma em cada braço: em sequência (0,34 s entre elas) ou juntas, com a segunda mais alta e lenta. Para arremessar, fica parado.
- Ele não desvia. Quando alguém chega perto, solta em volta de si, no máximo uma vez a cada 3 s, uma névoa gélida, baixa e larga (38 pixels para cada lado), por 1,3 s. Quem encosta nela fica 25% mais lento por 3 s, do movimento aos golpes e à lança no ar, como o inimigo atingido pelo boneco aliado; só a janela do parry e a espera da habilidade seguem no tempo normal. Dá para recuar ou pular por cima; o parry não a para. Preparando o arremesso ou atordoado, não solta névoa.
- O boneco mira onde o pinguim está ao jogar, inclusive abaixado; abaixar depois do arremesso desvia.
- O espaço do cajado (canto superior esquerdo) para o jogo e abre a janela de cajados, cada um com o ícone do chefe que o larga; o que falta ganhar é uma silhueta. Com dois espaços, a janela preenche o que foi tocado: escolher um que está no outro troca os dois de lugar, e tocar no escolhido esvazia o segundo.
- No combate contra o clone nada disso vale: um espaço de habilidade e um de lança (só o visual), e a habilidade se ativa no parry perfeito. As seis abaixo existem lá; na aventura falta o irmão gêmeo.
- A pausa (canto superior direito; `Esc` ou `P`) abre a janela de opções: reiniciar a luta, voltar ao jogo e ligar ou desligar o som. A casa, ao lado dela, volta à tela inicial.
- Cronus: inimigos e projéteis ficam 2x mais lentos por 4 s.
  Enquanto dura, uma bolha tinge o cenário de azul-violeta e os sons ficam lentos, graves e abafados.
- Boneco aliado: tem 1 de vida e fica até ser destruído; invocar outro desmancha o antigo. As bolas que ele já jogou seguem até o alvo, mesmo que ele se desmanche. Cada bola tira 1 de vida, empurra e deixa o inimigo 25% mais lento de uma vez, dos ataques aos projéteis, por 3 s; cada bola recomeça a contagem, e a lentidão some quando o inimigo cai. O inimigo ataca quem estiver mais perto; quando está entre os dois, sempre o jogador.
- Lealdade: cada parry perfeito soma 1 (até 3) e cada arremesso gasta 1; a lança desse arremesso cai no chão e volta sozinha para a mão. Voltando, ela não causa dano.
- Irmão gêmeo: o irmão entra na luta por 3 s, com a própria lança, 1 de vida e o mesmo cérebro do clone. Outro parry perfeito chama um novo; o parry dele não ativa habilidades.
- O Skraev, coruja anciã branca de quatro olhos, perde 2 por golpe na cabeça e luta em três tempos: o corpo ataca o presente, e dois espectros dele mesmo atacam os outros dois. Neles, só o que é cheio e aceso corta; o resto é luz. Nenhuma lança os alcança, mas o parry perfeito em qualquer um quebra todos, fere e atordoa o corpo.
  - Passado (azul): o espectro se solta do corpo e refaz o caminho do jogador, pulos inclusive, 0,75 s atrás, por 2,8 s. Uma linha de luz mostra o que falta percorrer. Pede para não parar, e para voltar só por cima dele;
  - futuro (dourado): 4 vezes, o espectro surge onde o jogador vai estar se seguir no mesmo ritmo e corta 0,6 s depois. Pede para mudar de direção a cada sinal;
  - enquanto chama os espectros, o corpo fica parado, de asas abertas: é a hora de feri-lo;
  - mergulho: some no alto e cai onde o jogador vai estar; o espectro dourado já o mostra caído ali. Depois, fica exposto por 0,8 s;
  - garra, de perto.
  - Com metade da vida o tempo se parte, e ele não apaga mais as duas cores:
    - os dois espectros juntos: o azul persegue por trás e o dourado espera na frente;
    - mergulho dos três tempos: o azul cai onde o jogador esteve e o dourado onde vai estar, ao mesmo tempo; o lugar seguro é o presente, no vão entre os dois. Logo depois o corpo cai no presente, e é preciso sair;
    - cada garra se repete no mesmo lugar 0,5 s depois, no passado, em cima de quem veio revidar.
  - O relógio do fundo corre para trás, azul, ou para a frente, dourado, conforme o tempo chamado; os sons do passado tocam ao contrário. Nunca repete o ataque anterior.
- A fênix voa: do chão o espeto não a alcança; no pulo, no arremesso e quando ela desce, sim (2 por golpe na cabeça).
  - Investida: ergue-se, trava no ponto onde o jogador está (as pontas no chão se fecham) e desce 0,34 s depois. Ou bate no chão e fica exposta por 0,8 s, ou passa rasante e sobe do outro lado.
  - Começa imperial, vermelha e dourada. Na primeira morte vira carvão, desaba em cinzas e renasce de um ovo de fogo com a vida cheia e outra forma, de quatro asas e coroa de sol, e o vulcão ao fundo, até então só pedra e neve, entra em erupção: a lava transborda da cratera e escorre até o pé. Durante os 5 s do renascimento ninguém a fere.
  - Em chamas, começa cuspindo 6 bolas de fogo no céu (8 com metade da vida), que caem nas marcas do chão: uma em cada três em cima do jogador. Depois alterna com as investidas, e um rasante pode emendar em outra.
  - Parry perfeito na investida a fere e atordoa; numa bola, a bola volta até ela.
- O mamute é lento. A cabeça e as presas o protegem: golpes ali não tiram nada. O ponto fraco é a garganta (2 por golpe), que só abre quando ele se ergue para pisar.
  - Ataques: golpe de presas, investida curta e pisada, cujo tremor corre pelo chão para os dois lados (dá para pular).
  - Com metade da vida a máscara cai, as presas crescem e alcançam mais, e de longe ele crava as presas no chão e arremessa uma pedra em quem estiver na mira.
  - Parry perfeito nas presas fere e atordoa na hora; o tremor e a pedra voltam até ele.
- Teleporte Ninja: com a lança fora da mão, no ar ou no chão, leva o pinguim até ela, já armado. Na aventura é o próprio botão de habilidade que faz isso; no combate, o parry perfeito dá uma carga, que não acumula, e o botão de ataque a usa. O boneco de neve que preparava o arremesso e o urso que se erguia para bater no chão e o mamute que preparava a investida ou a pedra recomeçam a preparação.
- Spectrum: por 5 s, um espectro roxo repete o jogador com 0,1 s de atraso. Os golpes dele também ferem, e o parry dele (com o perfeito) protege o jogador, o que dobra a janela. Só o parry perfeito do próprio jogador recomeça o tempo.
- O cajado largado se forma com as partículas do corpo de quem caiu e espera até ser pego, com o botão de ataque ao chegar perto; já vem equipado, e o jogo segue.
- Toda lança tem 34 pixels, na proporção do pinguim, e o espeto alcança até onde a ponta chega.
- As lanças não têm aura, brilho nem fantasmas, na mão ou no ar; só o contorno claro na que está no chão, quando já dá para pegar.
- O status ativo aparece acima da entidade que o sofre.
- Os golpes saem na última direção apontada, mesmo com o direcional solto.
- O parry só vale de frente para o ataque. Errar custa 0,5 s; acertar, no perfeito, no normal ou pelo Spectrum, libera outro na hora.
- Contra os inimigos, golpes no corpo tiram 1; na cabeça são críticos e tiram 2. A cabeça dos chefes, que passa do corpo sólido, também conta, e nela não se esbarra.
- Só o parry perfeito atordoa um inimigo (0,2 s) e zera o ataque que ele preparava, o boneco de neve também; o crítico não interrompe nada.
- No combate, o jogador e o clone têm 3 de vida. Cada golpe não aparado tira 1, joga para trás e atordoa por 0,2 s; o terceiro derruba. Cada um usa uma habilidade só.
- O placar no centro, em cima, conta vitórias e derrotas contra o clone, e fica guardado ao fechar o jogo.
- O clone tem os mesmos golpes, esperas e parry do jogador, e recebe uma das seis habilidades ao acaso a cada luta. Quando o jogador se teletransporta, ele perde o ataque que preparava.
  Ele tem tempo de reação e erra; também aprende se o adversário costuma dar parry de perto.
- No duelo, um parry perfeito contra o espeto fere e atordoa quem atacou; contra o arremesso, devolve a lança pelo ar (dá para desviar).
- Abaixado, o espeto e o arremesso reto de quem está de pé passam por cima.
- Personagens são sólidos: pelos lados barram, por cima o pinguim escorrega.

## Estrutura

- `src/player.ts`: física do jogador; os ajustes de sensação ficam em `TUNING`
- `src/combat.ts`: regras do combate (espeto, arremesso, parry); ajustes em `COMBAT`
- `src/fighter.ts`, `src/duel.ts`: um lutador completo (corpo, lança, habilidade) e as regras entre dois deles
- `src/emblems.ts`: os desenhos animados dos modos na tela inicial
- `src/brain.ts`: o cérebro do clone, que só aperta botões; a dificuldade fica em `BRAIN`
- `src/spear.ts`: desenho da lança
- `src/snowman.ts`: o boneco de neve (a névoa em `MIST`) e o aliado
- `src/bear.ts`: urso polar (regras, espinhos e poses); ajustes em `BEAR` e `SPIKES`
- `src/bear-art.ts`: desenho do urso, montado sobre um esqueleto, com a aura de fogo azul da segunda fase
- `src/mammoth.ts`, `src/mammoth-art.ts`: mamute (regras, em `MAMMOTH`, `QUAKE` e `ROCK`, e desenho)
- `src/phoenix.ts`, `src/phoenix-art.ts`: a fênix (regras, em `PHOENIX`, `FIREBALL` e `REBIRTH`, e desenho das duas formas), com as asas de fogo do pinguim que renasce
- `src/skraev.ts`, `src/skraev-art.ts`: o Skraev (regras, em `SKRAEV`, e desenho, inclusive o dos espectros)
- `src/spectre.ts`: os espectros do Skraev, do passado e do futuro, e o rastro do jogador (números em `SPECTRE`)
- `src/cells.ts`: peças comuns do desenho dos chefes
- `src/flame.ts`: fogo azul das garras do urso
- `src/run.ts`: o que muda a cada volta (vida e velocidade)
- `src/wolf.ts`, `src/wolf-art.ts`: os três lobos (regras, em `WOLF`, `SHARDS` e `ECHO`, e desenho)
- `src/trophies.ts`: ícones dos chefes, na janela de cajados
- `src/skins.ts`, `src/drop.ts`: os cajados, com a habilidade de cada um, e o que os inimigos largam
- `src/spectrum.ts`: o espectro, que guarda e repete os últimos instantes do jogador
- `src/health.ts`: vida e barras (`normal` para os pinguins no combate, `boss` para os inimigos)
- `src/penguin.ts`: desenho do pinguim (em texto, um caractere por pixel) e animação
- `src/layer.ts`: rotação do sprite em pixel art, usada nos mortais do pulo alto
- `src/sound.ts`, `src/sfx/`: efeitos sonoros (CC0; fontes em `src/sfx/CREDITOS.md`), montados
  por `tools/sfx.py`, onde ficam as camadas e o volume de cada um
- `src/input.ts`: toque e teclado
- `src/scenery.ts`: os cenários em camadas, com tudo o que se mexe neles, e a cortina entre as telas; as ferramentas de pintura ficam em `src/paint.ts`
- `src/entrance.ts`: tempos (`ENTRY`) e efeitos das entradas dos chefes; os sons e tremores de cada uma ficam em `CUES`, em `src/main.ts`
- `src/ice.ts`: o gelo da rosa gélida em volta do chefe (tempos em `FROST`), os cristais e os pedaços
- `src/bubble.ts`: ambiente do tempo lento
- `src/skills.ts`, `src/menu.ts`: habilidades especiais, pausa, janela e status
- `src/hud.ts`, `src/dust.ts`: controles na tela e poeira
- `src/main.ts`: tela, escala inteira de pixels e laço do jogo

Não há imagens de sprites: tudo é desenhado por código. Os ícones em `public/` foram
gerados a partir do próprio pinguim.
