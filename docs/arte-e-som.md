# Tela, desenho e som

## Desenho

- Pixel art de verdade: uma grade só, escala inteira, sem suavização, sem parallax. Não há imagens de sprites: tudo é
  desenhado por código. Os ícones do PWA, em `public/`, vieram do desenho aprovado do pinguim antigo.
- Nem todo cenário é de neve: a poeira tem a cor do lugar.
- Luz em camadas: a do céu, que entra pelas aberturas, e a de cada fonte (lanterna, fogo, brasa, cogumelo, bicho, raio).
- Água e lava são desenhadas por cima de quem está dentro; chuva, neve, cinza e areia só onde o céu alcança; neblina em
  véus da cor do céu.
- Bichos: o corpo diz tudo (ferida, fome, sono, medo), com olhos e cabeça que acompanham (`INIMIGOS.md`). Ninguém tem X nos olhos.
- **Aura:** todo apex vivo, e o rei dos pinguins, tem em volta um halo pontilhado e leve, na cor da alma, que respira devagar. Em fundo claro ela escurece. É constante: não avisa golpe. Some com a camuflagem e com a morte.
- Virar de lado (`src/life/spin.ts`) nunca parece 3D: o desenho fica plano, encolhe-se para o meio, a cabeça antes do rabo, troca de
  lado e se estica. Os redondos ou altos quase não encolhem; os compridos, até um terço. Leva de 0,18 a 0,9 s, conforme o comprimento, e menos em quem ataca. As caixas de acerto vão junto. Serpentes, colares e
  cardumes viram pelo próprio rastro; pinguins e o boneco de neve têm a virada deles.
- Rostos das estatísticas no estilo dos ícones dos chefes antigos (`faces.ts`).
- Interface discreta, para toque e área segura do iPhone. Sem indicador de bateria (o Safari não informa).

## Som

- Só de gravações CC0, dos packs em [`src/sfx/CREDITOS.md`](../src/sfx/CREDITOS.md), montadas por `tools/sfx.py`.
  Nunca sintetizar; variar volume e velocidade pode.
- Efeitos: passos, pulo, mortal, pouso, deslize, espeto, mira, arremesso, cravar, pegar, guardar, forja, acerto, crítico,
  dano, comer, água, raio, asas, bolhas e as vozes dos bichos (curtas e baixas). Efeitos físicos podem variar entre repetições.
- Cada espécie vocal tem uma amostra e afinação fixas, inclusive o "nutt" dos pinguins. Uma emissão desenha um único círculo branco junto à boca, igual para todos, mesmo com o áudio desligado. Passos e impactos são efeitos à parte.
- O volume e o lado acompanham a distância na tela; debaixo d'água tudo abafa.
- **Todo dano tem o som de pancada**, de quem quer que seja: mordida, garra, tiro, tremor, fogo ou lança. Ele se ouve da sala
  inteira, mais baixo quanto mais longe (`src/fade.ts`); os outros sons somem logo fora da tela.
- **Fundo:** mar, vento, mata, brejo, grilos à noite (vila, vale, bosque, pântano, copas, planície), vulcão, gruta, templo e
  tempestade, misturados pela região, hora, tempo e quanto de céu há em volta.
- **iPhone:** o áudio só abre num toque de um dedo, curto e quase parado; depois de uma ligação o canal antigo pode ficar
  mudo, e o próximo toque abre outro. Respeita a chave de silencioso.
