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
- Quem morre contra os inimigos volta à fase 1 da primeira volta, com um espaço de cajado só. Crítico e parry perfeito atordoam por 0,2 s;
  nos chefes (todos menos o boneco de neve), só o parry perfeito: o crítico não interrompe o ataque deles.

## Modos

- O combate contra o clone tem 3 de vida para cada pinguim, e o clone conhece as seis habilidades atuais.
- Novidades entram só no modo aventura (boneco de neve e chefes). O clone não recebe outras habilidades
  nem se mexe no cérebro dele (`src/brain.ts`), a não ser que o pedido diga isso.

## Cajados

- Fora do combate contra o clone, a habilidade é do cajado e passiva, sem botão: age sozinha com ele na mão. O aliado volta 1 s depois de destruído;
  a lança leal, 1 s depois de bater; o teleporte é o botão de ataque com a lança longe. O parry perfeito só zera a espera do aliado.
- No máximo dois cajados (o segundo depois da primeira volta completa). Trocar durante a luta não encerra o efeito; tirar do espaço, sim.
- Cronus e irmão gêmeo estão fora da aventura por enquanto; o código fica. O Spectrum não tem espera: fica enquanto o cajado está na mão e dura mais 5 s depois da troca.

## Estilo

- Pixel art de verdade: tudo na mesma grade de pixels, em escala inteira, sem suavização.
- Interface discreta, pensada para toque e para a área segura do iPhone.
- Na tela, ícones em vez de palavras; só números aparecem escritos. Os ícones
  são desenhados no canvas, em `src/hud.ts`.
- O Safari do iPhone não informa a bateria a PWAs; não recriar esse indicador.

Comandos, controles e estrutura do código: ver `README.md`.
