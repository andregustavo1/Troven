# Troven

Jogo 2D de duelo em pixel art (TypeScript, canvas 2D, Vite), jogado como PWA no iPhone.
O protagonista é um pinguim; haverá um adversário na mesma tela.
Projeto pessoal e privado. Responda em português do Brasil.

## Git: sempre direto na `main`

- Todo commit é feito e enviado **direto na `main`, sem exceção**. Não crie outras
  branches nem pull requests, mesmo que a sessão sugira uma branch própria.
- A `main` é publicada na Vercel e é onde o jogo é testado, no PWA. Antes de cada
  push, `npm test` e `npm run build` precisam passar.
- Nunca use force-push na `main`. Se o push for recusado, faça `git pull --rebase`.

## Dificuldade

- O jogo é para ser difícil e mecânico: não facilitar golpes, tempos ou recomeços por conta própria.
- Na aventura, quem morre volta à fase 1 da primeira volta e perde todos os cajados. Todos os inimigos são chefes, o boneco de neve também:
  só o parry perfeito atordoa (0,2 s) e zera o ataque; o crítico tira 2 e não interrompe nada.

## Modos

- O combate contra o clone tem 3 de vida para cada pinguim, e o clone conhece as seis habilidades atuais.
- O treino é a aventura com todos os cajados: quem morre renasce no mesmo chefe e na mesma volta, vencer libera o próximo, e a cada volta os inimigos ganham +1 de vida e velocidade, como na aventura.
- Novidades entram só no modo aventura (boneco de neve e chefes). O clone não recebe outras habilidades
  nem se mexe no cérebro dele (`src/brain.ts`), a não ser que o pedido diga isso.

## Cajados

- Fora do combate contra o clone, a habilidade é do cajado e é passiva: só vale com ele na mão, sem botão nem espera. O pedido já foi e voltou entre passiva e botão; a passiva é a decisão atual.
- Tudo zera a cada cenário. Aliado e Spectrum entram uma vez por luta; o Cronus (30%) começa no primeiro dano e dura a luta.
- Todos os chefes têm 7 de vida na primeira volta (`BOSS_LIFE`), +1 a cada volta; a fênix tem isso em cada uma das duas formas.
- A pena da fênix faz o pinguim renascer uma vez por luta.
- Os cajados são ganhos dentro de cada tentativa e nunca guardados: morrer, recomeçar ou sair perde todos. Só o treino e o combate têm todos.
- No máximo dois cajados, com os dois espaços abertos desde o começo; o segundo começa vazio. Cada um tem a sua lança: com uma arremessada, a troca põe a outra na mão (nunca sozinha), e a solta mantém a habilidade do cajado dela. Trocar durante a luta não encerra o efeito; tirar do espaço, sim.
- O irmão gêmeo está fora da aventura por enquanto; o código fica.

## Skraev, o chefe final

- Luta em três tempos: o espectro azul (passado) refaz o rastro do jogador, o dourado (futuro) espera onde ele vai estar, e o corpo ataca o presente. Com metade da vida, os dois juntos.
- Só o que é cheio e aceso no espectro corta. Lança não os alcança; o parry perfeito quebra todos e atordoa o corpo.

## Cenários

- Um cenário vivo por chefe (`src/scenery.ts`); os chefes não se emendam: o jogador sai pela direita e o próximo entra depois, com animação própria.
- Sempre da esquerda para a direita: o jogador começa na esquerda e o chefe surge na direita, também na primeira tela.
- Sem parallax: o cenário não se move com o jogador; só o que é vivo nele se mexe.
- Atrás da luta, tons médios: pinguim, chefes e golpes precisam se destacar. Na frente de todos, só poucos pontos.
- A aldeia do boneco de neve tem iglus e tochas medievais, sem casas nem postes de luz.

## Pinguim

- Modelo aprovado pixel a pixel em `src/penguin.ts` (olho branco, bico preto e laranja, cachecol logo abaixo do bico): não redesenhar sem pedido.
- Empunhadura de uma mão só, recuada: a nadadeira de perto segura a lança em toda pose e golpe. A outra nadadeira não existe no desenho: não aparece em momento nenhum.
- A área que leva golpe tem a altura do desenho, 27 pixels (`TUNING.height`). O corpo sólido, em que se esbarra, tem 22 (`TUNING.solidHeight`), para os pulos por cima não mudarem. Abaixado, nada mudou.
- Animação não altera alcance, tempo nem área de acerto; a lança passa de uma pose para outra sem saltos.

## Estilo

- Pixel art de verdade: tudo na mesma grade de pixels, em escala inteira, sem suavização.
- Interface discreta, pensada para toque e para a área segura do iPhone.
- Na tela, ícones em vez de palavras; só números aparecem escritos. Os ícones
  são desenhados no canvas, em `src/hud.ts`.
- O Safari do iPhone não informa a bateria a PWAs; não recriar esse indicador.

Comandos, controles e estrutura do código: ver `README.md`.
