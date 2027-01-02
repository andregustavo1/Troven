# Técnica

## Rodar

`npm install`, `npm run dev`, `npm test`, `npm run test:rapido`, `npm run build`, `npm run preview`.
`?novo` e `?mundo=7` (só no computador ou no endereço) abrem um mundo de experiência, que não vai para a nuvem.
Publicado na Vercel a partir da `main`. PWA com service worker: a versão nova baixa ao fundo e vale na próxima abertura.

## Arquitetura

| Parte | Arquivos |
|---|---|
| Página, laço, quando guardar | `src/main.ts` |
| Sala em que se joga, câmera, morrer, acordar | `src/game.ts` |
| Controles | `src/input.ts`, `src/hud.ts`, `src/turn.ts` |
| Pinguim: física, golpe, corpo, lança | `src/player.ts`, `src/combat.ts`, `src/slug.ts`, `src/spear.ts` |
| Vida | `src/life/` (ver o `README.md`) |
| Mundo | `src/world/` |
| Pintura | `src/screen.ts`, `src/paint/` |
| Itens, forja, bolsa, almas | `src/items.ts`, `src/materials.ts`, `src/forge.ts`, `src/bag.ts`, `src/souls.ts`, `src/relics.ts`, `src/life/gifts.ts`, `src/album.ts` |
| Pausa, contas, diário, nomes | `src/pause.ts`, `src/stats.ts`, `src/diary.ts`, `src/folio.ts`, `src/glyphs.ts`, `src/report.ts`, `src/world/chronicle.ts`, `src/names.ts` |
| Som | `src/sound.ts`, `src/ambience.ts` |
| Guardar e nuvem | `src/saved.ts`, `src/cloud.ts`, `src/login.ts` |

O jogo anda em passos fixos de 1/120 s × 92%. Toda a sorte é semeada, para os testes repetirem. Um erro num bicho é
registrado uma vez (`mishap.ts`) e o jogo segue.

## Guardar

- No `localStorage` (`troven.mundo`): o mundo inteiro, com bichos, memórias, salas, forja, contas e diário. Versão do formato em
  `ecology.ts` (`VERSION`); versão nova precisa saber abrir a antiga.
- Na 5.1 o formato continua na versão 5. No indivíduo, `souls` guarda a coleção e `litSouls` guarda as escolhas. Na primeira leitura de um save sem a seleção, usam-se as três últimas. Uma seleção vazia fica vazia. Os prazos usam o relógio do mundo, inclusive na nuvem.
- `ERA`, em `saved.ts`, recomeça o mundo de todos uma vez: só a pedido do usuário. O jogo nunca apaga o mundo sozinho.

## Nuvem

Supabase, projeto **Troven** (nunca o Aula nem o Noted). O aparelho manda; a nuvem é cópia, a cada 120 s, na pausa, ao sair
e ao voltar. Do mesmo mundo, segue o que andou mais; recomeçado num aparelho, o recomeço vale em todos; o que perde vai
para `spares` (os seis últimos). Só a primeira conta guarda; ela nasce sem confirmar e-mail (função `dono`). Mundo de
versão mais nova não é trazido nem coberto. O registro técnico vai também em aberto para a tabela `logs`. Na nuvem, Copy copia o diagnóstico em gzip e base64.
- Na 5.2, `log.book` guarda descoberta, brilho, clima e páginas compactas. Mantém o dia atual, os últimos 30 completos e os dourados para sempre. Na ausência desse campo recupera o que restar dos 30 resumos e 1500 registros técnicos. A descoberta dispara um salvamento local. A era continua a mesma.

## Testes

`tests/`: combate, dano, forja, comida, clima, relógio, cabeças (`minds`: nenhuma sabe quem é o jogador), perto e longe,
salvar, nuvem, lugares, documentação (`docs`) e o resto. Use `'chega'` (`tests/arena.ts`) para parar assim que o desfecho
está decidido, e `room(id)` quando só se olha uma sala. `tools/testar.mjs` empacota os testes e pula os já passados.

## Como mexer

- **Espécie nova:** corpo (nunca animal comum), linha em `species.ts`, nome em `names.ts`, rosto em `faces.ts`,
  `LUGARES=1 npm test -- places` se mudar `legs` ou o terreno, ficha no `ECOSSISTEMA.md`, `DOCS=1 npm test -- docs`.
  Comportamento novo funciona perto e longe.
- **Sempre:** documentação no mesmo commit, linha em `VERSOES.md` por versão publicada, decisão nova em `PLANO.md`,
  commit direto na `main` com `npm test` e `npm run build` passando.
