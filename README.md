# Troven

Jogo 2D de duelo em pixel art, para jogar como PWA no iPhone. O protagonista é um
pinguim com uma lança. A tela inicial oferece três modos: a aventura contra os
inimigos, o clone, um pinguim azul com as mesmas regras do jogador, e a prática.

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
| Pular, conforme o direcional: solto, médio; para cima, alto com mortal; para baixo, abaixa (segure para continuar abaixado); na diagonal para baixo, deslize rasteiro; para os lados, médio com impulso | botão da seta | espaço |
| Espetar (16 direções): toque; arremessar (360°, mais força até 1 s): segurar e soltar; pegar a lança caída: toque perto dela | botão da lança | J / F |
| Parry, com a lança na mão (0,2 s; perfeito nos primeiros 0,1 s) | botão da lança girando | K / G |

O service worker exige HTTPS. Com `dist/` servido por HTTPS, use Compartilhar →
Adicionar à Tela de Início.

## Regras

- Na aventura e na prática o pinguim tem 1 de vida: qualquer golpe não aparado derruba, e a luta recomeça.
- A caveira no centro, em cima, conta as mortes do jogador na aventura. O total fica guardado ao fechar o jogo.
- Entre o início de um pulo e o do próximo passam pelo menos 0,75 s; abaixar não espera.
- O deslize rasteiro vai uns 70 pixels sentado na neve, de pés para a frente, com o corpo baixo como ao abaixar: passa por baixo do que passa por cima de quem está abaixado. Espera e reinicia os mesmos 0,75 s, esbarra nos inimigos e, segurando o botão, termina abaixado. O clone não usa.
- O pulo alto atravessa o corpo dos inimigos, para buscar uma lança que caiu atrás deles; os golpes deles continuam acertando. Os outros pulos esbarram.
- Escorado na parede no ar, o botão de pulo dá um segundo pulo, que joga para longe dela. Vale um por vez até voltar ao chão e não espera os 0,75 s, mas reinicia a contagem. O clone também usa.
- A aventura tem quatro fases: boneco de neve, um lobo, o urso polar e o mamute. Quem cai em qualquer uma volta à primeira.
- Vencer as três sem cair começa outra volta: cada inimigo ganha 1 de vida e fica 1,1x mais rápido (ataques e movimento, acumulando), e o jogador ganha mais um espaço de habilidade, até caber uma de cada. Quem cai volta à primeira volta, com um espaço só; as escolhas dos outros ficam guardadas para quando ele os liberar de novo.
- A prática tem só o boneco de neve da primeira volta, que se remonta sempre que cai. Todos os espaços de habilidade ficam abertos, e cair ali não conta como morte.
- Todas as habilidades equipadas se ativam no mesmo parry perfeito.
- Lobo cinza, de olho vermelho: 4 de vida. Entra pela direita, ronda, se encolhe por 0,42 s e morde num bote curto. Parry perfeito na mordida fere e atordoa na hora; pular por cima desvia.
- O primeiro chefe, o urso polar, tem 10 de vida (2 por golpe na cabeça).
  De perto ele ergue a pata e golpeia com a garra; de longe se ergue, bate no chão, e espinhos de gelo sobem um a um até onde o alvo estava.
  Parry perfeito na garra fere e atordoa o urso na hora; nos espinhos, eles voltam até ele. O bloqueio também para os dois.
  Com metade da vida ou menos ele ataca 1,5x mais rápido e a garra vira um golpe duplo.
- O boneco de neve anda para manter distância e joga uma bola a cada 2,1 s; para arremessar, fica parado.
- O boneco mira onde o pinguim está ao jogar, inclusive abaixado; abaixar depois do arremesso desvia.
- O slot (canto superior esquerdo) para o jogo e abre a janela de habilidades. Com mais de um espaço, a janela preenche o que foi tocado; escolher uma que está em outro espaço troca as duas de lugar.
- A pausa (canto superior direito; `Esc` ou `P`) abre a janela de opções: reiniciar a luta, voltar ao jogo e ligar ou desligar o som. A casa, ao lado dela, volta à tela inicial.
- As habilidades só se ativam no parry perfeito.
- Cronus: inimigos e projéteis ficam 2x mais lentos por 4 s.
  Enquanto dura, uma bolha tinge o cenário de azul-violeta e os sons ficam lentos, graves e abafados.
- Boneco aliado: tem 1 de vida e fica até ser destruído; outro parry perfeito desmancha o antigo e invoca um novo. As bolas que ele já jogou seguem até o alvo, mesmo que ele se desmanche. Cada bola tira 1 de vida, empurra e deixa o inimigo 25% mais lento de uma vez, dos ataques aos projéteis, por 3 s; cada bola recomeça a contagem, e a lentidão some quando o inimigo cai. O inimigo ataca quem estiver mais perto.
- Lealdade: cada parry perfeito soma 1 (até 3) e cada arremesso gasta 1; a lança desse arremesso cai no chão e volta sozinha para a mão. Voltando, ela não causa dano.
- Irmão gêmeo: o irmão entra na luta por 3 s, com a própria lança, 1 de vida e o mesmo cérebro do clone. Outro parry perfeito chama um novo; o parry dele não ativa habilidades.
- O segundo chefe, o mamute, tem 12 de vida e é lento. A cabeça e as presas o protegem: golpes ali não tiram nada. O ponto fraco é a garganta (2 por golpe), que só abre quando ele se ergue para pisar.
  - Ataques: golpe de presas, investida curta e pisada, cujo tremor corre pelo chão para os dois lados (dá para pular).
  - Com metade da vida a máscara cai, as presas crescem e alcançam mais, e de longe ele crava as presas no chão e arremessa uma pedra em quem estiver na mira.
  - Parry perfeito nas presas fere e atordoa na hora; o tremor e a pedra voltam até ele.
- Teleporte Ninja: o parry perfeito dá uma carga, que não acumula. Com a lança fora da mão, no ar ou no chão, o botão de ataque leva o pinguim até ela, já armado. O boneco de neve que preparava o arremesso e o urso que se erguia para bater no chão e o mamute que preparava a investida ou a pedra recomeçam a preparação.
- Spectrum: por 5 s, um espectro roxo repete o jogador com 0,1 s de atraso. Os golpes dele também ferem, e o parry dele (com o perfeito) protege o jogador, o que dobra a janela. Só o parry perfeito do próprio jogador recomeça o tempo.
- Ao morrer pela primeira vez, o urso larga a lança da rosa gélida: as partículas do corpo se juntam e a formam. Ela espera até ser pega, com o botão de ataque ao chegar perto; já vem equipada, e o jogo segue. Depois de ganha, é do jogador para sempre, e o urso não a larga de novo.
- O espaço da arma, ao lado do da habilidade, abre a janela de lanças; a que falta ganhar é uma silhueta. Elas mudam só o visual e valem em todos os modos. A da rosa gélida tem uma aura de fogo azul, que cresce ao carregar e arremessar.
- O status ativo aparece acima da entidade que o sofre.
- Os golpes saem na última direção apontada, mesmo com o direcional solto.
- O parry só vale de frente para o ataque.
- Contra os inimigos, golpes no corpo tiram 1; na cabeça são críticos e tiram 2.
- Crítico e parry perfeito atordoam o inimigo por 0,2 s e zeram o ataque que ele preparava; os chefes só param com o parry perfeito.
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
- `src/spear.ts`, `src/snowman.ts`: desenho da lança e boneco de treino
- `src/bear.ts`: urso polar (regras, espinhos e poses); ajustes em `BEAR` e `SPIKES`
- `src/bear-art.ts`: desenho do urso, montado sobre um esqueleto, com a aura de fogo azul da segunda fase
- `src/mammoth.ts`, `src/mammoth-art.ts`: mamute (regras, em `MAMMOTH`, `QUAKE` e `ROCK`, e desenho)
- `src/cells.ts`: peças comuns do desenho dos chefes
- `src/flame.ts`: fogo azul, das garras do urso e da lança da rosa gélida
- `src/run.ts`: o que muda a cada volta (vida, velocidade e espaços)
- `src/wolf.ts`, `src/wolf-art.ts`: o lobo (regras, em `WOLF`, e desenho)
- `src/skins.ts`, `src/drop.ts`: aparências da lança e a arma que o chefe larga
- `src/spectrum.ts`: o espectro, que guarda e repete os últimos instantes do jogador
- `src/health.ts`: vida e barras (`normal` para inimigos comuns, `boss` para chefes)
- `src/penguin.ts`: desenho do pinguim (em texto, um caractere por pixel) e animação
- `src/layer.ts`: rotação do sprite em pixel art, usada nos mortais do pulo alto
- `src/sound.ts`, `src/sfx/`: efeitos sonoros (CC0; fontes em `src/sfx/CREDITOS.md`), montados
  por `tools/sfx.py`, onde ficam as camadas e o volume de cada um
- `src/input.ts`: toque e teclado
- `src/bubble.ts`: ambiente do tempo lento
- `src/skills.ts`, `src/menu.ts`: habilidades especiais, pausa, janela e status
- `src/hud.ts`, `src/dust.ts`: controles na tela e poeira
- `src/main.ts`: tela, escala inteira de pixels e laço do jogo

Não há imagens de sprites: tudo é desenhado por código. Os ícones em `public/` foram
gerados a partir do próprio pinguim.
