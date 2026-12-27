# Troven

Jogo 2D de duelo em pixel art, para jogar como PWA no iPhone. O protagonista é um
pinguim. Neste primeiro protótipo há só o jogador: andar e pular.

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
| Andar | direcional fixo à esquerda | A D / ← → |
| Pular: toque curto; pulo alto: segurar até carregar e soltar | metade direita | espaço / W / ↑ |

O service worker exige HTTPS. Com `dist/` servido por HTTPS, use Compartilhar →
Adicionar à Tela de Início.

## Estrutura

- `src/player.ts`: física do jogador; os ajustes de sensação ficam em `TUNING`
- `src/penguin.ts`: desenho do pinguim (em texto, um caractere por pixel) e animação
- `src/layer.ts`: rotação do sprite em pixel art, usada nos mortais do pulo carregado
- `src/input.ts`: toque e teclado
- `src/hud.ts`, `src/dust.ts`: controles na tela e poeira
- `src/main.ts`: tela, escala inteira de pixels e laço do jogo

Não há imagens de sprites: tudo é desenhado por código. Os ícones em `public/` foram
gerados a partir do próprio pinguim.
