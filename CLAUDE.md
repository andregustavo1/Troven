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

## Estilo

- Pixel art de verdade: tudo na mesma grade de pixels, em escala inteira, sem suavização.
- Interface discreta, pensada para toque e para a área segura do iPhone.
- Na tela, ícones em vez de palavras; só números aparecem escritos. Os ícones
  são desenhados no canvas, em `src/hud.ts`.
- O Safari do iPhone não informa a bateria a PWAs; não recriar esse indicador.

Comandos, controles e estrutura do código: ver `README.md`.
