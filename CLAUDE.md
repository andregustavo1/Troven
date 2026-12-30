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
- As lanças são as vidas: cada golpe sofrido quebra a da mão (jogo parado, animação de 2 a 3 s no meio da tela, com a lança na diagonal, a mesma arte do inventário só ampliada), a das costas assume, a próxima do inventário vai para as costas (a que estiver no chão ou no ar fica onde está: a próxima do inventário vai para a mão ou, sem nenhuma, ele volta de mãos vazias e precisa ir buscá-la) e os efeitos da quebrada param na hora. A quebrada só volta vencendo o chefe dela em outra volta; o chefe sempre larga a lança, e repetida ainda não faz nada.
- Na aventura, quem perde a última lança volta à fase 1 da primeira volta e perde todos os cajados. Todos os inimigos são chefes, o boneco de neve também:
  só o parry perfeito atordoa (0,5 s) e zera o ataque, devolvendo o golpe sem tirar vida; o crítico tira 2 e não interrompe nada.
- O aviso de todo golpe de chefe é sorteado a cada vez, de 0,45 a 0,7 s reais na primeira volta (`src/pace.ts`), para não dar para decorar o ritmo; nas voltas seguintes encurta. A pose aparece inteira logo no começo, e é o único aviso: sem brilho nem outro sinal da hora do golpe.
- O jogo inteiro anda a 92% (`PACE`), sem mudar a janela do parry nem os avisos, que são em tempo real.
- O golpe certeiro num chefe tem uma pausa curta, para dar peso; no combate contra o clone, ela é a antiga.

## Modos

- O parry perfeito não tira vida de ninguém, chefe, clone ou jogador: atordoa por 0,5 s e desfaz o ataque.
- Todo atordoado, chefe ou pinguim, mostra as mesmas estrelas do boneco de neve em volta da cabeça (`drawStars`).
- O combate contra o clone tem 3 de vida para cada pinguim, sem habilidades. Cada um leva as duas lanças exclusivas do combate (`DUEL_SKINS`), a de pano vermelho e a de pano azul; o cérebro do clone só conhece isso.
- O treino é a aventura com todos os cajados: quem perde a última lança recomeça no mesmo chefe e na mesma volta, com todas de novo; vencer libera o próximo, e a cada volta os inimigos ganham +1 de vida e velocidade, como na aventura.
- Novidades entram só no modo aventura (boneco de neve e chefes). O clone não recebe outras habilidades
  nem se mexe no cérebro dele (`src/brain.ts`), a não ser que o pedido diga isso.

## Cajados

- Cada cajado tem uma passiva só, que vale com ele na mão, sem precisar de parry (`STAFF_SKILL` em `src/skins.ts`): boneco de neve (aliado no começo da luta), urso (crítico congela 1 s), lobo vermelho (atacar de novo teleporta até a lança), lobo verde (a lança volta 0,75 s depois de bater), lobo roxo (espectro permanente, que nunca se quebra), fênix (renasce uma vez por luta, com chamas nos olhos) e Skraev (crítico deixa o tempo 50% mais lento por 5 s).
- O mamute está fora do jogo inteiro por enquanto (chefe, cajado, inventário, sala de troféus e coliseu); o código fica. Não trazer de volta sem pedido. O combate contra o clone não tem nenhuma.
- Não existe ícone de status em lugar nenhum: todo efeito é visual, no próprio personagem. A lentidão do frio é o corpo azul com cristais de gelo variados.
- Ordem dos chefes, a mesma do inventário (`ORDER` e `SKIN_NAMES`): boneco de neve, urso, lobo vermelho, lobo verde, lobo roxo, fênix e Skraev.
- Todos os chefes têm 7 de vida na primeira volta (`BOSS_LIFE`), +1 a cada volta; a fênix tem isso em cada uma das duas formas.
- Os cajados são ganhos dentro de cada tentativa e nunca guardados: perder a última lança, recomeçar ou sair perde todos. Só o treino tem todos.
- No máximo dois cajados, com os dois espaços abertos desde o começo; o segundo começa vazio. Cada um tem a sua lança: com uma arremessada, a troca põe a outra na mão (nunca sozinha).
- Lança do tempo aprovada em `src/time-spear.ts`: chifres e astro do Skraev, lâmina de prata em dois andares com gumes turquesa; só o astro é roxo. Não redesenhar sem pedido.
- As lanças precisam ser simétricas em qualquer ângulo, também na diagonal: por isso as novas são desenhadas por forma (`src/spear-shapes.ts`), não por grade. Aprovadas: boneco de neve, urso, lobo verde (mandíbula), lobo roxo (círculo prata aberto na frente, lâmina fina), mamute (máscara) e fênix (pena).
- O irmão gêmeo está fora da aventura por enquanto; o código fica.

## Skraev, o chefe final

- Luta em três tempos: o espectro azul (passado) refaz o rastro do jogador, o dourado (futuro) espera onde ele vai estar, e o corpo ataca o presente. Com metade da vida, os dois juntos.
- Visual aprovado: de pé, asas fechadas como manto, peitoral de penas em ponta (sem bigode), astro roxo com brilho fino e o vão até os chifres vazio. O astro é sempre roxo; chifres, olhos, asas e relógio avisam o tempo.
- Ponto fraco: só os chifres e o astro, em cima da cabeça, de qualquer lado.
- Só o que é cheio e aceso no espectro corta. Lança não os alcança; o parry perfeito quebra todos e atordoa o corpo.

## Sala de troféus

- Depois do Skraev, sem luta: todas as lanças em pé, e dá para trocar a da mão por qualquer uma. Ao sair pela direita, começa a volta seguinte, com os cajados mantidos e os chefes mais fortes.

## Sons

- Cada lugar tem o seu som ambiente e cada chefe, a sua voz; nada exagerado: o ambiente fica sempre abaixo dos passos.
- O coliseu soa a vento e tochas, sem plateia.
- Vozes dos chefes: curtas e baixas, só um detalhe, todas no padrão aprovado do mamute (`VOICE` em `tools/sfx.py`). Nada longo, alto ou estourando.
- Depois de uma ligação o iPhone pode deixar o canal de áudio mudo para sempre: o primeiro toque abre um canal novo (`Sound.wake`), em vez de religar o antigo.
- Cada cajado tem um som próprio ao ser pego, na identidade do chefe.
- O pinguim não faz nenhum som que pareça de bicho ou de gente. Só gravações CC0 do OpenGameArt, com crédito em `src/sfx/CREDITOS.md`; nunca inventar sons sintetizados.

## Cenários

- A tela de início tem o seu (acampamento na praia gelada, com aurora) e o combate também (coliseu grego de mármore branco e cinza-claro, com piso de placas, sem areia, e lanças de outros combates pelo chão, apagadas para não se confundirem com as da luta).
- O inventário fica escondido na tela de início: só aparece dentro de um modo.
- Entre a tela de início e um modo, e sempre que o lugar muda, a cortina de quadradinhos cobre a troca; nunca mudar de uma vez.
- Um cenário vivo por chefe (`src/scenery.ts`); os chefes não se emendam: o jogador sai pela direita e o próximo entra depois, com animação própria.
- Sempre da esquerda para a direita: o jogador começa na esquerda e o chefe surge na direita, também na primeira tela.
- Sem parallax: o cenário não se move com o jogador; só o que é vivo nele se mexe.
- Atrás da luta, tons médios: pinguim, chefes e golpes precisam se destacar. Na frente de todos, só poucos pontos.
- A gruta do urso não tem aurora: só o céu escuro com estrelas. Os pingos e os cristais de gelo soam baixinho.
- A aldeia do boneco de neve tem iglus e tochas medievais, sem casas nem postes de luz.

## Pinguim

- Modelo aprovado pixel a pixel em `src/penguin.ts` (olho branco, bico preto e laranja, cachecol logo abaixo do bico): não redesenhar sem pedido.
- Ícone aprovado (rosto de frente, cachecol e lança atrás) em `src/trophies.ts` (`penguin`): é o do PWA e o do favicon, e fica guardado para usos futuros. Não redesenhar sem pedido.
- Empunhadura de uma mão só, recuada: a nadadeira de perto segura a lança em toda pose e golpe. A outra nadadeira não existe no desenho: não aparece em momento nenhum.
- A área que leva golpe tem a altura do desenho, 27 pixels (`TUNING.height`). O corpo sólido, em que se esbarra, tem 22 (`TUNING.solidHeight`), para os pulos por cima não mudarem. Abaixado, nada mudou.
- Lança apoiada aprovada (`PLANTED` em `src/penguin.ts`): em pé, na frente do bico, cabo no chão. É a pose fixa da tela de início e uma das animações de parado.
- Animação não altera alcance, tempo nem área de acerto; a lança passa de uma pose para outra sem saltos.

## Estilo

- Pixel art de verdade: tudo na mesma grade de pixels, em escala inteira, sem suavização.
- O jogo é só deitado: não há layout em pé. Com o celular em pé, o jogo para e uma tela sem textos mostra um celular girando com duas setas (`src/turn.ts`).
- O caminho livre depois do chefe é avisado por três setas meio transparentes no alto, sob a contagem de mortes, com uma luz branca da esquerda para a direita.
- Interface discreta, pensada para toque e para a área segura do iPhone.
- Na tela, ícones em vez de palavras; só números aparecem escritos. Os ícones
  são desenhados no canvas, em `src/hud.ts`.
- O Safari do iPhone não informa a bateria a PWAs; não recriar esse indicador.

Comandos, controles e estrutura do código: ver `README.md`.
