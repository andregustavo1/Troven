# Troven

RPG voxel 3D de exploração (TypeScript, Three.js, Vite), jogado como PWA no iPhone.
Projeto pessoal e privado. Responda em português do Brasil.

## Git: sempre direto na `main`

- Todo commit é feito e enviado **direto na `main`, sem exceção**. Não crie outras
  branches nem pull requests, mesmo que a sessão sugira uma branch própria.
- A `main` é publicada na Vercel e é onde o jogo é testado, no PWA. Antes de cada
  push, `npm test` e `npm run build` precisam passar.
- Nunca use force-push na `main`. Se o push for recusado, faça `git pull --rebase`.

## Estilo

- Visual minimalista: poucos cubos, grandes, de cor lisa. Olhos são um cubo preto.
- Interface discreta, pensada para toque e para a área segura do iPhone.
- Na tela, ícones em vez de palavras; só números aparecem escritos. O texto fica
  apenas em `aria-label`. Os ícones são `<symbol>` em `index.html`.
- O Safari do iPhone não informa a bateria a PWAs; não recriar esse indicador.

Comandos, controles e estrutura do código: ver `README.md`.
