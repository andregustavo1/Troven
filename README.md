# Troven

Jogo 2D em pixel art, para jogar como PWA no iPhone. Por enquanto é um protótipo de combate e
movimentação: o slugpenguin, um pinguim de corpo mole, com a lança de madeira contra um boneco de neve, numa tela só. Abriu, está jogando.

O jogo completo de antes (aventura com chefes, cajados, clone, treino, cenários) está no commit `301684a`.

## Comandos

```sh
npm install
npm run dev      # servidor local, acessível na rede (--host)
npm test         # testes da física, do combate e do desenho
npm run build    # checa os tipos e gera dist/
npm run preview  # serve dist/, com service worker
```

## Controles

| | iPhone | Computador |
|---|---|---|
| Andar e mirar | direcional fixo à esquerda | A D W S / setas |
| Pular, sempre com mortal e na mesma altura, em qualquer direção. Com o direcional para baixo, abaixa (segure para continuar abaixado); na diagonal para baixo, deslize rasteiro. Bote: abaixado, segurar 0,35 s e soltar apontando para um lado. Pular no meio do deslize dá o salto mais longo | botão da seta | espaço |
| Espetar (16 direções): toque; arremessar (360°, a partir de 0,15 s, mais força até 0,5 s; parado enquanto carrega): segurar e soltar; pegar a lança caída: toque perto dela | botão da lança | J / F |
| Parry, com a lança na mão (0,35 s: vale enquanto a lança gira) | botão da lança girando | K / G |

O service worker exige HTTPS. Com `dist/` servido por HTTPS, use Compartilhar →
Adicionar à Tela de Início.

## Regras

- O pinguim cai com um golpe não aparado. Depois de 1,5 s renasce, e a luta recomeça do zero.
- O dano é a velocidade do encontro: 1 × (1 + velocidade ÷ 225) × 1,5 no ponto fraco. Conta o embalo do pinguim e do inimigo na direção do golpe, na hora do acerto; para trás não desconta. O arremesso soma a força da carga ao embalo de quem arremessa.
- Parado, o espeto tira 1; correndo, 1,5; deslizando, até 2,1; no bote, 2,6; a lança no máximo, 2,9. O máximo encontrado no ponto fraco é 4,1 no espeto e 6,5 no arremesso, os dois caindo sobre a cabeça.
- O dano não aparece em números: a pausa, o tranco, as faíscas e o som crescem com ele.
- O boneco de neve tem 20 de vida (em teste); a barra é pequena, lisa e desce de forma contínua. O ponto fraco dele é a cabeça. Derrotado, desmancha-se e, 3 s depois, monta-se de novo inteiro, nunca em cima do pinguim.
- Ele só tem um ataque: anda até perto, ergue o galho (aviso sorteado de 0,45 a 0,7 s reais) e bate na frente dele. Depois fica 0,7 s parado. Recuar, pular por cima ou passar para trás dele desvia; abaixar, não.
- O parry só vale de frente para o golpe: vale a animação inteira, 0,35 s, e todo parry é perfeito: desfaz o ataque e atordoa por 0,5 s, sem tirar vida. Atacar com a lança ainda freando fecha a defesa. Errar custa 0,5 s; acertar libera outro na hora.
- Só o parry e a tontura interrompem o ataque dele: 6 de dano na cabeça, em pouco tempo, o atordoa por 0,8 s; da vez seguinte, custa 1,6 vez mais.
- As partes dele têm vida própria: base, galho que bate, galho de trás e cabeça. Ferida, a base o faz mancar; quebrada, ele se arrasta e fica mais baixo. O galho partido alcança menos. Cada parte quebrada encurta em 15% o descanso dele. As regras gerais e os números estão em `INIMIGOS.md`.
- Ele vê a lança apontada ou voando pela frente e protege o rosto com o galho de trás. Por trás, em arco ou no meio do golpe dele, não.
- Arremessada, a lança fica onde cair: é preciso ir buscá-la. Se bateu no alvo ou na parede, já dá para pegá-la no ar, enquanto cai; antes de bater em algo, não. O contorno claro nela avisa que já dá para pegar.
- Os golpes saem na última direção apontada, mesmo com o direcional solto.
- O pinguim tem peso: arranca forte, custa um pouco a chegar ao máximo (0,2 s) e, solto o direcional, escorrega cerca de 10 pixels até parar.
- Os pulos não têm espera: tocou o chão, já pode pular de novo (apertar até 0,12 s antes também vale). Só o deslize espera 0,95 s para se repetir, e precisa correr 0,18 s antes de virar pulo. O botão de pulo só fica aceso quando dá para pular.
- O pulo só leva a velocidade que o pinguim já tinha, sem impulso extra. A velocidade se conquista no deslize, no bote e na queda.
- Pular no meio do deslize leva o embalo dele: é o salto mais longo, mais baixo que o pulo comum, e quase não freia no ar. Virar para trás corta o embalo e dá um pulo comum.
- O bote é o mais rápido dos movimentos, rasteiro e curto: dispara a 360 e freia logo, sem ir mais longe que o salto do deslize. Ele se arma abaixado: o pinguim arqueia as costas e treme de leve quando está pronto, e o botão enche. Sem apontar para um lado ao soltar, ele só se levanta.
- Os corpos têm peso: o boneco de neve pesa 2,2 pinguins. A trombada divide o embalo entre os dois, e andando contra ele dá para empurrá-lo devagar. Nada disso tira vida nem interrompe o ataque.
- Todo pulo dá o mortal para a frente, também na parede e saindo do deslize; o bote não. O pulo comum atravessa o corpo do inimigo; o bote e o salto do deslize esbarram. Por cima, o pinguim escorrega.
- Na parede, o pinguim se agarra e desce devagar.
- Escorado na parede no ar, o botão de pulo dá um segundo pulo, para longe dela, uma vez até voltar ao chão.

## Estrutura

- `src/main.ts`: tela, escala inteira de pixels, laço do jogo e o que cada golpe causa
- `src/player.ts`: física do jogador; os ajustes de sensação ficam em `TUNING`
- `src/combat.ts`: regras do combate (espeto, arremesso, parry); ajustes em `COMBAT`
- `src/living.ts`: o que todo inimigo vivo tem: partes com vida, tontura e dor
- `src/snowman.ts`: as regras do boneco de neve; ajustes em `SNOWMAN`
- `src/snowman-look.ts`: o desenho dele, em blocos soltos, com as feridas
- `src/debris.ts`: os pedaços que caem dele e ficam no chão
- `src/pace.ts`: o ritmo do jogo (92% do tempo real) e o aviso do golpe inimigo
- `src/slug.ts`: o slugpenguin, o protagonista: corpo mole de duas bolas, rabo em corrente e pés que pisam, tudo só desenho
- `src/gaze.ts`: para onde o slugpenguin olha: escolhe o que chama mais a atenção, num círculo em volta dele, e descansa depois de um tempo; os olhos vão primeiro e a cabeça segue; os inimigos usam o mesmo, sem círculo e quase sem descanso (`HUNTER`); a lista do que o pinguim vê é `sights`, em `src/main.ts`
- `src/penguin.ts`: o pinguim de antes, para comparar: abre com `?pinguim` no fim do endereço
- `src/spear.ts`: desenho da lança
- `src/layer.ts`: rotação do sprite em pixel art, usada nos mortais
- `src/damage.ts`: a conta do dano, em `DAMAGE`, e o que todo inimigo precisa dizer (`Foe`: corpo, ponto fraco, velocidade)
- `src/health.ts`: vida e barra do inimigo
- `src/input.ts`, `src/hud.ts`: toque, teclado e controles na tela
- `src/dust.ts`: poeira do cenário (cores em `GRIT`), neve do boneco e faíscas
- `src/sound.ts`, `src/sfx/`: efeitos sonoros (CC0; fontes em `src/sfx/CREDITOS.md`), montados por `tools/sfx.py`
- `src/turn.ts`: a tela do celular em pé

Não há imagens de sprites: tudo é desenhado por código. Os ícones em `public/` foram gerados do desenho
que está em `src/trophies.ts` (`penguin`), no commit `301684a`.
