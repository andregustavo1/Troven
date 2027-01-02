# Troven

Jogo 2D em pixel art, para jogar como PWA no iPhone: um pinguim de corpo mole, sozinho e sem lança, num mundo vivo que não
precisa dele para acontecer. Abriu, está jogando. O mundo fica guardado no aparelho.

O protótipo de combate que veio antes está no commit `6c60c47`; o jogo de chefes, no `301684a`.

## Comandos

```sh
npm install
npm run dev      # servidor local, acessível na rede (--host)
npm test         # todos os testes (ou só alguns: npm test -- clash minds)
npm run test:rapido  # só os testes que a mudança pode ter afetado; para usar enquanto se trabalha
npm run build    # checa os tipos e gera dist/
npm run preview  # serve dist/, com service worker
```

## Controles

| | iPhone | Computador |
|---|---|---|
| Andar e mirar | direcional fixo à esquerda | A D W S / setas |
| Pular, sempre com mortal e na mesma altura, em qualquer direção. Com o direcional para baixo, abaixa (segure para continuar abaixado); na diagonal para baixo, deslize rasteiro. Pular no meio do deslize dá o salto mais longo | botão da seta | espaço |
| Ação: o desenho do botão diz o que ele faz agora. Com a lança na mão, espetar (toque, 16 direções) ou arremessar (segurar e soltar). Com a mão livre: pegar, arrancar um pedaço do cadáver; com comida na mão, comer (toque) ou dar a quem está na frente (segurar); pôr na forja, dar; sem nada por perto, o "nutt", com meio segundo de intervalo. Segurar com o direcional junta um gesto: para cima, ameaça; para baixo, pede paz; para o lado, aponta | botão do meio | J / F |
| Secundário: um toque guarda a lança nas costas, a traz de volta ou põe na bolsa o item da mão; segurar larga no chão o que está na mão. | botão da lança com a seta | K / G |
| Subir em cipós e cordas (pulando perto de um, ele se agarra sozinho), nadar | direcional para cima ou para baixo | W S |
| Entrar em tocas | insistir contra a boca, já encostado, ou bater nela duas vezes; segurar para cima bem nela também vale | A D ou W |
| Diário dos Deuses, depois de encontrado | tocar no livro, arrastar ou tocar nos cantos, tocar na fita | B, setas, Enter |
| Bolsa: 7 lugares e a mão; tocar num lugar troca com a mão | botão da bolsa, no alto | E, 1 a 7, Q |
| Pausa: para o jogo, tira o som e mostra as estatísticas | botão da pausa, no alto | P ou Esc |

No computador, `?novo` começa outro mundo e `?mundo=7` abre o mundo de número 7.

O service worker exige HTTPS. Com `dist/` servido por HTTPS, use Compartilhar →
Adicionar à Tela de Início.

A documentação completa está em [`docs/`](docs/README.md), e o que cada criatura é, em `ECOSSISTEMA.md`. As duas têm aviso de spoiler.

## Regras

- O pinguim aguenta pouco: um golpe forte o derruba; os de bicho pequeno só ferem, a ferida aparece no corpo e sara devagar.
- Ao morrer, tudo o que ele levava fica no lugar, à espera; ele acorda no território de pinguins conhecido mais perto. O mundo não volta atrás.
- Fome, uma reserva só para tudo (não há fôlego separado): cada esforço gasta; abaixo de 20% o corpo fica mais lento, fraco e frágil. Aparece no corpo, nunca em barra. Ninguém morre só de fome. Come-se fruta e bicho morto.
- Debaixo d'água o ar acaba; frio, calor e tempo ruim gastam mais.
- O dano é a velocidade do encontro: 1 × (1 + velocidade ÷ 225) × 1,5 no ponto fraco. Conta o embalo do pinguim e do inimigo na direção do golpe, na hora do acerto; para trás não desconta. O arremesso soma a força da carga ao embalo de quem arremessa.
- Parado, o espeto tira 1; correndo, 1,5; deslizando, até 2,1; a lança no máximo, 2,9. O máximo encontrado no ponto fraco é 4,1 no espeto e 6,5 no arremesso, os dois caindo sobre a cabeça.
- O dano não aparece em números: a pausa, o tranco, as faíscas e o som crescem com ele.
- O parry está fora do jogo por enquanto (o código ficou em `src/combat.ts`).
- Só a tontura interrompe um ataque.
- Os bichos têm partes com vida própria, e o que se quebra muda o jeito de lutar. As regras gerais estão em `INIMIGOS.md`.
- Arremessada, a lança fica onde cair: é preciso ir buscá-la. Se bateu no alvo ou na parede, já dá para pegá-la no ar, enquanto cai; antes de bater em algo, não. O contorno claro nela avisa que já dá para pegar.
- Os golpes saem na última direção apontada, mesmo com o direcional solto.
- O pinguim tem peso: arranca forte, custa um pouco a chegar ao máximo (0,2 s) e, solto o direcional, escorrega cerca de 10 pixels até parar.
- Os pulos não têm espera: tocou o chão, já pode pular de novo (apertar até 0,12 s antes também vale). Só o deslize espera 0,95 s para se repetir, e precisa correr 0,18 s antes de virar pulo. O botão de pulo só fica aceso quando dá para pular.
- O pulo só leva a velocidade que o pinguim já tinha, sem impulso extra. A velocidade se conquista no deslize e na queda.
- Pular no meio do deslize leva o embalo dele: é o salto mais longo, mais baixo que o pulo comum, e quase não freia no ar. Virar para trás corta o embalo e dá um pulo comum.
- Parado, segurar o botão de pulo arma o bote, e soltar o dispara rasteiro para o lado apontado. Um toque é o pulo.
- Abaixar não arma golpe nenhum: é gesto de paz, e soltar o botão só o levanta.
- Os corpos têm peso: a trombada divide o embalo entre os dois, e quem segura e puxa mede forças. Nada disso tira vida nem interrompe o ataque.
- Todo pulo dá o mortal para a frente, também na parede e saindo do deslize. O pulo comum atravessa o corpo do inimigo; o salto do deslize esbarra. Por cima, o pinguim escorrega.
- Na parede, o pinguim se agarra e desce devagar.
- Escorado na parede no ar, o botão de pulo dá um segundo pulo, para cima, rente a ela, uma vez até voltar ao chão. Apontando para o outro lado, sai para longe dela.
- Lança: dois materiais na forja do templo; o da esquerda vira cabo e o da direita, ponta; três batidas a terminam. Entre um espeto e outro, 0,7 s × a densidade do cabo.

## Estrutura

- `src/main.ts`: tela, escala inteira de pixels, laço do jogo, som de fundo e quando guardar o mundo
- `src/game.ts`: a sala em que se joga, a câmera, as passagens, morrer e acordar
- `src/screen.ts`, `src/paint/`: a tela de pixels, a pintura das salas, luz, água, chuva e neve; `wilds.ts`, o que nasce nas regiões de fora; `wonders.ts`, os pontos de referência delas
- `src/life/clock.ts`: a hora de cada um (do dia, da noite, do entardecer ou híbrido), no sono, na caça e na vista
- `src/life/mold.ts`: a área de acerto tirada do próprio desenho
- `src/life/spin.ts`: a passagem de um lado para o outro
- `src/life/leisure.ts`: o tempo que sobra (banho, coceira, manias, descansar encostado, seguir de longe)
- `src/player.ts`, `src/combat.ts`, `src/slug.ts`: física, golpes e corpo mole do pinguim
- `src/terrain.ts`, `src/nav.ts`: chão, água, cipós, e os caminhos que cada corpo consegue fazer
- `src/life/`: tudo o que vive
  - `species.ts`: as espécies; `drakes.ts`, `pods.ts`, `odds.ts`, `dreams.ts`, `serpents.ts` e vizinhos: os corpos e o desenho
  - `being.ts`: um indivíduo (tamanho, humor, cicatrizes, memória); `actor.ts`: ele de corpo inteiro; `folk.ts`: os pinguins; `hero.ts`: o do jogador
  - `senses.ts` → `society.ts` → `mind.ts`: perceber, conviver, decidir
  - `beasts.ts`, `wolf-art.ts`, `bear-art.ts`, `skraev-art.ts`: lobos, ursos e Skraev, com os desenhos do jogo antigo (`src/paint/cells.ts`)
  - `variety.ts` (o que é só de cada indivíduo), `hunger.ts`, `grip.ts`, `blows.ts`, `climate.ts`, `elements.ts`: fome, segurar, golpes, clima, raios e pedras
- `src/chart.ts`: o mapa de pano, aberto na tela (as salas em miniatura estão em `src/world/minis.ts`); `src/contrast.ts`: ícones escuros no claro e claros no escuro; `src/paint/season.ts`: as cores de cada época do ano.
- `src/world/`: o mapa (`atlas.ts`), as salas (`build.ts`), quem mora onde (`settlers.ts`), o mundo longe do jogador (`ecology.ts`, `field.ts`), céu e estações (`sky.ts`), frutas, materiais e lugares
- `src/items.ts`, `src/materials.ts`, `src/forge.ts`, `src/bag.ts`, `src/souls.ts`: peças, lanças, forja, bolsa e almas; `src/paint/raw.ts`: o desenho dos materiais
- `src/input.ts`, `src/hud.ts`, `src/turn.ts`: toque, teclado, botões e a tela do celular em pé
- `src/sound.ts`, `src/ambience.ts`, `src/sfx/`: efeitos e som de fundo (CC0; fontes em `src/sfx/CREDITOS.md`), montados por `tools/sfx.py`
- `src/pause.ts`, `src/stats.ts`, `src/faces.ts`: a pausa, as contas do jogador e o rosto de cada criatura
- `src/diary.ts`, `src/folio.ts`, `src/world/chronicle.ts`, `src/names.ts` e `src/report.ts` cuidam do livro e do diagnóstico
- `src/mishap.ts`: um erro é registrado uma vez e o jogo segue
- `src/saved.ts`, `src/cloud.ts`, `src/login.ts`: o mundo guardado no aparelho e na nuvem

Não há imagens de sprites: tudo é desenhado por código. Os ícones em `public/` foram gerados do desenho
que está em `src/trophies.ts` (`penguin`), no commit `301684a`.
