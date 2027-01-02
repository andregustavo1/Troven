# Troven

Jogo 2D em pixel art (TypeScript, canvas 2D, Vite), jogado como PWA no iPhone.
O protagonista é um pinguim. Projeto pessoal e privado. Responda em português do Brasil.

## Fase atual: primeiro piloto do jogo novo

- Aventura num mundo vivo, no espírito de Rain World: regiões ligadas para todos os lados, bichos com cabeça própria e um
  mundo que anda sozinho e fica guardado no aparelho. O pinguim nasce sem lança, junta os materiais e a faz na forja do templo.
- Como tudo funciona e quem é cada criatura: `ECOSSISTEMA.md` (os segredos ficam só na última parte). Mudou uma regra ou uma espécie, mudar lá também.
- O que está decidido está em `PLANO.md`: ler antes de falar do rumo do jogo, e anotar lá
  cada decisão nova, separando o que o usuário decidiu do que é só sugestão.
- As próximas atualizações, em detalhe e na ordem, e tudo o que ficou por resolver ou lapidar estão em `FUTURE_UPDATES.md`: decisão nova sobre elas vai para lá, e o que for publicado passa para o `PLANO.md`. Sem segredos.
- O protótipo de combate de antes está no commit `6c60c47`; o jogo de chefes, no `301684a`. Não trazer nada de volta sem
  pedido; quando houver, buscar lá em vez de refazer.
- **O jogador é só mais um animal.** Fome, dano, peso, frio e regras valem igual para todos, e nenhuma cabeça sabe quem é o
  jogador: `tests/minds.test.ts` cobra isso.
- **Ninguém lê o que o outro tem por dentro**: cada um decide só com o que percebe por fora (`Life`, em `src/life/life.ts`).
- Perto do jogador a vida é inteira (`Stage`); longe, simplificada (`Field`), com a mesma cabeça (`Mind`). Todo
  comportamento novo precisa funcionar nos dois.
- O que os bichos fazem à toa está em `src/life/leisure.ts`: só com tempo de sobra, sem proveito nenhum. Fome, medo, filhote e amigo em apuros vêm sempre antes.
- Cada espécie tem a sua hora (`hours`, em `src/life/species.ts`; regras em `src/life/clock.ts`): a maioria é híbrida, algumas são do dia ou da noite (decisão do usuário).
- Nada é roteirizado, e ninguém renasce por ordem do sistema: a população só muda pelo que os bichos vivem.
  Exceção planejada (decisão do usuário): o evento que traz de volta espécies extintas; ver `FUTURE_UPDATES.md`.
- O mundo tem mais terra do que bicho, com espaço em branco (decisão do usuário): região nova espalha quem já existe, sem aumentar a população, e caçador evita sala que já cheira a outro (`musk`). Há um limite
  por espécie na região (`most`) e no mundo inteiro (`whole`, em `src/world/settlers.ts`).
- Mudou `legs` de uma espécie ou o terreno: refazer `src/world/places.ts` e `minis.ts` com `LUGARES=1 npm test -- places`.

## Documentação (regra do usuário)

- **Tudo que mexer no jogo mexe na documentação, no mesmo commit**: regra, número, criatura, sala, item, tempo, controle, tela, som ou guardar.
- A documentação completa está em `docs/` (índice em `docs/README.md`), junto com `ECOSSISTEMA.md`, `INIMIGOS.md`, `README.md`, `PLANO.md` e `VERSOES.md`.
- `doc.md` é tudo num arquivo só, montado desses textos pelo mesmo comando: não editar à mão.
- `docs/tabelas/` sai do código: refazer com `DOCS=1 npm test -- docs`, nunca à mão; o `npm test` falha se estiver velha. Os textos não são conferidos sozinhos: ler o do assunto mexido e corrigir.
- Segredos só em `docs/segredos.md`, `docs/tabelas/segredos.md` e na última parte do `ECOSSISTEMA.md`.

## Como falar com o usuário

- Ele decide só os conceitos. Números, ajustes e detalhes ficam por nossa conta, sem perguntar.
- Ele quer descobrir o jogo jogando, como um jogador novo: contar as mudanças só por cima, sem números, tabelas nem surpresas.
  Se algo precisa da decisão dele, perguntar pelo conceito. Defeito, risco ou coisa não testada, sempre dizer.
- Falou de um documento, pôr o link dele no GitHub (`https://github.com/andregustavo1/troven/blob/main/...`), de preferência já na parte certa: ele abre pelo celular (pedido do usuário). Página de segredos, só com aviso.

## Pendente

- O parry saiu do jogo por enquanto, a pedido do usuário, para todos os pinguins; o código continua em `src/combat.ts`. As regras do parry abaixo só valem se
  ele voltar. No lugar dele há o botão secundário: um toque guarda a lança nas costas (ou a traz de volta), segurar larga no chão o que está na mão.
  Comida segue a mesma regra dos outros itens: um toque guarda na bolsa, segurar larga (decisão do usuário). Pegou algo, a lança vai para as costas; guardou o item na bolsa, ela volta para a mão.
- Agarrar cadáver ou criatura está arquivado para todos (decisão do usuário): `HOLDING.on`, em `src/life/grip.ts`. O código e os testes ficam.
- Nuvem (decisão do usuário: jogador único, mesmo mundo em todo aparelho): `src/cloud.ts`, no projeto **Troven** do Supabase (nunca mexer no Aula nem no Noted).
  O jogo vive do que está no aparelho; a nuvem é cópia. Separados, segue o mundo que andou mais; recomeçado num aparelho, o recomeço vale em todos. O que perde vai para `spares` (os seis últimos). Só a primeira
  conta confirmada guarda. As tabelas estão na migração `mundo_guardado`; a conta nasce sem confirmar e-mail (decisão do usuário), pela função `dono` de lá. Mudou `VERSION`: um jogo antigo não traz nem cobre mundo mais novo, e o novo precisa saber abrir o antigo, ou a nuvem para.
- Lanterna (decisão do usuário): presa na coxa (`belt`), num lugar só dela ao lado da bolsa; apagada de dia, acende aos poucos no escuro (`Wick`, em `folk.ts`). Uns poucos bichos reagem à luz (`DAZZLE`).
- Fome e ferida tiram agilidade de todos, em proporção (`pace`, em `src/life/hunger.ts`), e de barriga vazia nada sara (decisões do usuário). O pulo perde rapidez, nunca altura, ou as salas prendem quem está fraco.
- Túnel (decisões do usuário): a boca nunca fica na passagem, só em canto ou relevo à parte (`tuck`, em `src/world/build.ts`; `tests/burrow-real.test.ts` cobra). Entrar é de propósito, para todos: insistir contra a boca, ou bater de novo.
- Diário dos Deuses (5.2). O objeto é único e permanente no mundo. Lugar só em `docs/segredos.md`. Nenhuma criatura o lê.
  `src/world/chronicle.ts` separa páginas e diagnóstico. `src/diary.ts` filtra o que já aconteceu, `src/folio.ts` desenha e `src/names.ts` dá os nomes.
  Silhueta para desconhecido, nome para espécie extinta. Nunca mostrar previsões, segredos ou localização de criaturas. O registro técnico vai para `logs` e só se copia na nuvem (gzip em base64).
- `ERA`, em `src/saved.ts`, recomeça o mundo de todos uma vez: aumentar em cada atualização de número inteiro (5, 6, 7...; decisão do usuário), e fora disso só a pedido. Conserto nunca recomeça.
- Mundo novo: último botão da pausa, com confirmação. Nunca apagar o mundo do usuário sozinho.
- Fim do mundo (decisão do usuário): lado sem passagem é paredão inteiro (`seal`, em `src/world/build.ts`), e a câmera passa um pouco da beira (`RIM`).
- Comida é item (decisão do usuário): o botão principal pega a fruta ou arranca um pedaço do cadáver, e outro toque come; segurar diante de alguém dá. Apodrece.
  Ninguém come de barriga cheia. Nada em que se sobe flutua: ou pende da rocha, ou é planta que nasce do chão (`Vine.root`).
  A planta que passa de uma sala para outra é a mesma nas duas (`Vine.kin`). No ar, o pinguim se agarra sozinho ao cipó por que passa, menos apontando para baixo (decisões do usuário).

- Cada publicação é uma **versão** (decisão do usuário: não se diz mais "patch"): muda o número em `src/version.ts` e em `package.json` e ganha uma linha em `VERSOES.md`, sem segredos.
  O número (decisão do usuário): cada atualização nova, das planejadas em `FUTURE_UPDATES.md`, é um número inteiro (5, 6, 7...), e conserto ou ajuste soma depois do ponto (4.5, 5.1, 5.2...). Nunca subir o inteiro por um conserto. Ele aparece discreto na pausa.

## Git: sempre direto na `main`

- Todo commit é feito e enviado **direto na `main`, sem exceção**. Não crie outras
  branches nem pull requests, mesmo que a sessão sugira uma branch própria.
- A `main` é publicada na Vercel e é onde o jogo é testado, no PWA. Antes de cada
  push, `npm test` e `npm run build` precisam passar.
  **Exceção (decisão do usuário):** envio só de texto em `PLANO.md`, `FUTURE_UPDATES.md`, `README.md` ou `CLAUDE.md` vai direto, sem rodar nada. Só nos outros `.md`, refazer com `DOCS=1 npm test -- docs` e rodar `npm test -- docs version`.
- Tempo de teste é tempo do usuário: enquanto se trabalha, `npm run test:rapido` (só o que mudou); `npm test` inteiro, uma vez, antes do push.
  Um de cada vez: dois ao mesmo tempo disputam os núcleos. Teste novo para assim que o desfecho está decidido (`'chega'`, em `tests/arena.ts`),
  e quem só olha uma sala usa `room(id)`. Medir o mundo: 3 ou 4 dias com sementes em paralelo; duas semanas, só quando mexer em briga, fome ou nascimento.
- Nunca use force-push na `main`. Se o push for recusado, faça `git pull --rebase`.

## Dificuldade

- O jogo é para ser difícil e mecânico: não facilitar golpes, tempos ou recomeços por conta própria.
- Todo parry é perfeito, e a janela é a animação inteira (0,35 s): lança girando, defende. Não existe bloqueio comum. O parry atordoa (0,5 s) e zera o ataque, sem tirar vida. Fora ele, só a tontura, de muitas pancadas na cabeça, interrompe um ataque.
- O golpe acerta até o pixel em que a ponta da lança aparece, nem menos nem mais. Só isso: o trecho do espeto que machuca (até 0,13 s) e o arremesso, que acerta só com a ponta, ficam como estão. Mudou o tamanho da lança, conferir de novo.
- De pé no chão, o direcional para baixo bate para baixo, em diagonal (decisão do usuário); `tests/low.test.ts` cobra isso do jogador e dos outros pinguins.
- O dano da lança vem da velocidade do encontro, na direção do golpe e na hora do acerto, com ×1,5 no ponto fraco (`src/damage.ts`). "Ponto fraco", não "cabeça": na maioria é a cabeça, mas cada inimigo define o seu.
- Na luta, o dano nunca aparece em números: só na pausa, no tranco, nas partículas e no som.
- Ninguém tem barra de vida (decisão do usuário). Quem está morrendo se reconhece pelo corpo e pelo jeito de agir (`ebb`, em `src/life/being.ts`): curva-se,
  cambaleia, para para respirar, evita briga. Os outros bichos só têm esses mesmos sinais para saber uns dos outros.
- Saúde e fome se veem no corpo de todos, em degraus, cada uma do seu jeito (`src/life/signs.ts`): ferida é marca no corpo (cortes, arranhões, fisgada), sem sangue pingando nem espirrando (decisão do usuário: menos gore); fome é seca
  (corpo fino, costelas, cor sem viço, barriga que ronca). `Ink.ail` marca qualquer desenho: bicho novo já ganha os sinais. Sem X nos olhos.
- Atordoado, o inimigo mostra três estrelas em volta da cabeça.
- O aviso de todo golpe inimigo é sorteado a cada vez, de 0,45 a 0,7 s reais (`src/pace.ts`), para não dar para decorar o ritmo. A pose aparece inteira logo no começo, e é o único aviso: sem brilho nem outro sinal da hora do golpe.
- O jogo inteiro anda a 92% (`PACE`), sem mudar a janela do parry nem os avisos, que são em tempo real.
- O golpe certeiro tem uma pausa curta, para dar peso.

- A espera entre espetos é 0,7 s na densidade 1, proporcional nas outras (decisão do usuário; `COMBAT.stabCooldown`). Na balança da forja, peso, dano e espera nunca são o mesmo número.
- No mundo só há materiais (`src/paint/raw.ts`), nunca cabo ou ponta soltos: cada um nasce no seu habitat ou cai de criatura, e o pedestal decide (esquerda, cabo; direita, ponta).
  Lanças prontas são raríssimas e só em lugares determinados (`RELICS`, em `src/world/lodes.ts`): quais, é segredo, nunca contar.

## Inimigos vivos

- As regras gerais estão em `INIMIGOS.md`: ler antes de criar ou mexer num inimigo. Todo inimigo segue o pinguim e a lança com os olhos e a cabeça, reage à lança, sente dor e tem partes com vida própria (`src/living.ts`).
- Parte ferida ou quebrada se vê no corpo, nunca em barra, ícone ou número, e muda o jeito de lutar. Nenhum golpe sozinho quebra uma parte.
- Quebrar uma parte troca o perigo, não acaba com ele. O aviso do golpe não muda.
- Não se diz mais "chefe": é **predador apex**. Só há um de cada no mundo, não renasce, e deixa a alma ao morrer. O mamute não volta.
  O **rei dos pinguins é um apex** (decisão do usuário), com alma própria (`SOULS.penguin`) e sem herdeiro; regra para apex usa `reigns`, não só `isApex`.
- Ninguém come nem caça os da própria espécie, nem com fome, e isso vale para o jogador; as exceções são os poucos canibais (`cannibal`, em `species.ts`; quais, não contar).
  Entre iguais, o primeiro golpe passa por engano: vira aviso. O rei guia o bando pela terra dos seus, nunca segue ninguém, e aparta à força a briga deles (decisões do usuário).
- Briga direta é vida ou morte na cabeça das criaturas (decisão do usuário): a maioria acaba em morte, poucas em fuga ou rendição, sem proporção fixa
  (`duel`, em `src/life/mind.ts`). Aviso e ameaça não são briga. Por isso ninguém começa uma à toa. Mexeu nisso, medir duas semanas de mundo: é fácil extinguir espécies.
- Bichos comuns (sapo, caranguejo) foram recusados: as criaturas são inventadas, coloridas, cada uma com seu jeito. As exceções são do usuário e vêm do jogo antigo: lobos e
  ursos polares, criaturas normais, menores que os chefes de antes; o Urso Rei e o Skraev, apex. O desenho delas é o aprovado de lá (`wolf-art.ts`, `bear-art.ts`, `skraev-art.ts`): não redesenhar.
- Quais se deixam amansar e quais servem de montaria é segredo: nunca contar. Montaria é rara (decisão do usuário): não aumentar a lista sem pedido.
- O Alpha Dragon segue a imagem do usuário: preto, pescoço em S com placas vermelhas, chifres brancos para trás, olho vermelho e asas rasgadas.
- **A área de acerto de todo bicho é o desenho**, ponto a ponto: cabeça, corpo e partes (decisão do usuário; `src/life/mold.ts`). `zones()` sem argumento dá só as caixas antigas, para contas aproximadas; acerto usa `zones(perto)`. Corpo novo já ganha isso; os pinguins seguem com a área aprovada deles. `tests/mold.test.ts` cobra.
- Todo apex vivo tem uma **aura leve** na cor da alma (decisão do usuário; `aura`, em `actor.ts`): constante, nunca sinal de golpe. Bicho comum não tem.
- Na água, quem boia não mergulha, a não ser quando não há outro jeito de sair (`sunk`, em `src/nav.ts`); entalado, recua e procura outro caminho (`budge`, em `src/life/body.ts`).
- Gigante em teto baixo se curva, passa devagar e fica vulnerável, com um aperto máximo; não entra onde não cabe nem de onde não volta (decisão do usuário). Protótipo só no `semrosto` (`legs.stand`, `Puppet.bow`, `duck` em `actor.ts`); falta levar a todos os grandes: ver `FUTURE_UPDATES.md`.
- Virar de lado é aos poucos, mas **nunca pode parecer 3D** (decisões do usuário; `src/life/spin.ts`): o desenho fica plano, encolhe-se para o meio, a cabeça antes, e se estica do outro lado; as caixas de acerto vão junto. Corpo novo já ganha isso;
  campo novo de um corpo que guarde ângulo ou inclinação entra em `ANGLES` ou `LEANS`, e quem dá a volta pelo próprio rastro diz `winds`.
- Cadáver não se mexe (decisão do usuário): quem morre voando desaba, quem morre na água boia (embaixo de uma pedra, a água o leva até o céu antes); assentou, não muda nem um ponto, em nenhuma espécie (`tests/corpse.test.ts`).
- Ninguém some nem aparece de uma vez ao trocar de sala (decisão do usuário): `depart`, `pass` e `emerge`, em `src/life/actor.ts`. Para as regras, a saída continua imediata. `tests/spin.test.ts` cobra os dois.
- A dor não interrompe ataque.
- A pose de defesa não pode se parecer com a do aviso do golpe.

## Sons

- Som novo sai sempre da biblioteca que o jogo já usa: os arquivos de `src/sfx` ou os packs CC0 listados em `src/sfx/CREDITOS.md`, montados por `tools/sfx.py`. Nunca criar som por conta própria. Variar volume e velocidade de um som existente pode.
- Todo dano toca o som de pancada (`hit`), que se ouve da sala inteira e enfraquece com a distância (decisão do usuário).
- Vozes dos inimigos: curtas e baixas, só um detalhe. Nada longo, alto ou estourando.
- Depois de uma ligação o iPhone pode deixar o canal de áudio mudo para sempre: o primeiro toque abre um canal novo (`Sound.wake`), em vez de religar o antigo.
- O iPhone só libera o som num toque de um dedo só, de até 0,75 s e quase parado: soltar o direcional não conta. O canal só é trocado num toque desses (`navigator.userActivation`).
- A única voz do pinguim é o "nutt", uma sílaba curta, no botão de ação; os outros pinguins usam a mesma, cada um no seu tom. Só gravações CC0 do OpenGameArt, com crédito em `src/sfx/CREDITOS.md`; nunca inventar sons sintetizados.

## Slugpenguin

- É o protagonista (`src/slug.ts`), com desenho aprovado: mancha preta com cauda curta que afina, como a do slugcat (no deslize, apontada de leve para cima), sem barriga branca, cachecol vermelho, patas laranja, nadadeira azul-escura. Não redesenhar sem pedido.
- O corpo é mole e sem quadros prontos: duas bolas presas a uma distância fixa, puxadas por molas para a pose do momento; o rabo é firme na base e mole na ponta. É tudo desenho: quem manda no jogo é o `Player`.
- O pulo é um só, sempre na mesma altura (44), sem impulso para os lados e sem altura pelo tempo do botão (parado, ele sai ao soltar, porque segurar é o bote); velocidade se conquista no deslize e na queda. Encostado numa parede, no ar, um segundo pulo sobe rente a ela
  (decisão do usuário; para longe, só apontando para o outro lado), e todo bicho que pula faz igual (`kicks`, em `src/nav.ts`). As passagens nunca dependem dele. Abaixar e deslizar continuam como estavam.
- O bote voltou (decisão do usuário), para todos os slugpenguins: parado, **segurar o botão de pulo** arma, e soltar dispara. É ataque ou fuga, explícito no corpo e no que os bichos leem
  (`poised`); nunca se confunde com agachar, que segue sendo só submissão, paz e amizade.
- Todo pulo dá o mortal, sempre para a frente, parado ou correndo; não há cambalhota para trás.
- Ele acompanha com os olhos e a cabeça o que importa em volta: projéteis, o golpe do inimigo, a lança caída (`src/gaze.ts`), só num círculo em volta dele, e descansa: na maior parte do tempo olha para a frente. É só desenho. Bichos, tiros e coisas do chão já entram sozinhos (`src/life/hero.ts`). Os olhos ficam sempre inteiros e em pé, brancos e sem pupila.
- Todo corpo tem massa (`Mass` em `src/player.ts`; o pinguim é 1): inimigo novo também precisa ter a sua, para poder ser empurrado.
- Valem para ele as regras da empunhadura, da área que leva golpe, da lança apoiada e das animações, abaixo.

## Pinguim de antes

- Saiu do jogo com o piloto; o `?pinguim` para comparar só existe no commit `6c60c47`. O desenho continua no código.
- Modelo aprovado pixel a pixel em `src/penguin.ts` (olho branco, bico preto e laranja, cachecol logo abaixo do bico): não redesenhar sem pedido.
- Ícone aprovado (rosto de frente, cachecol e lança atrás): é o do PWA e o do favicon, em `public/`; o desenho está em `src/trophies.ts` (`penguin`), no commit `301684a`, guardado para usos futuros. Não redesenhar sem pedido.
- Empunhadura de uma mão só, recuada: a nadadeira de perto segura a lança em toda pose e golpe. A outra nadadeira não existe no desenho: não aparece em momento nenhum.
- A área que leva golpe tem a altura do desenho, 27 pixels (`TUNING.height`). O corpo sólido, em que se esbarra, tem 22 (`TUNING.solidHeight`), para os pulos por cima não mudarem. Abaixado, nada mudou.
- Lança apoiada aprovada (`PLANTED` em `src/penguin.ts`): em pé, na frente do bico, cabo no chão. É uma das animações de parado.
- Animação não altera alcance, tempo nem área de acerto; a lança passa de uma pose para outra sem saltos.

## Estilo

- Pixel art de verdade: tudo na mesma grade de pixels, em escala inteira, sem suavização.
- O jogo é só deitado: não há layout em pé. Com o celular em pé, o jogo para e uma tela sem textos mostra um celular girando com duas setas (`src/turn.ts`).
- Sem parallax.
- Nem todo cenário vai ser de neve: o que sai do chão e das paredes é poeira da cor do cenário; neve, só do que é feito de neve.
- Interface discreta, pensada para toque e para a área segura do iPhone.
- Ícones claros no escuro e cinza-escuros no claro (decisão do usuário; `src/contrast.ts`); a bolsa tem borda escura sempre. Com o mapa aberto, o botão de ação fica por cima dele.
- No mapa, o jogador é só uns pontinhos, e cada sala é uma miniatura com a cara da sua região (decisão do usuário; `src/chart.ts`). Sala ou marco novo precisa do seu desenho.
- A lança na mão dos outros pinguins não tem contorno, como a do jogador (decisão do usuário; `bare`, em `src/life/ink.ts`).
- O mapa é só um item: na mão, pelo botão de ação, e só com os lugares já visitados. Como achá-lo é segredo: nunca contar.
- Todo texto que aparece no jogo é em **inglês** (decisão do usuário): diário, nomes (`src/names.ts`), materiais, rótulos. A conversa e os documentos seguem em português.
- Na tela, ícones em vez de palavras, e nenhum número. O Diário dos Deuses admite números e frases curtas em inglês. As outras exceções são o lugar de examinar a lança, dentro do templo, e as contas da pausa (`src/pause.ts`), sempre sem palavras nem nome de criatura. Os ícones
  são desenhados no canvas, em `src/hud.ts`.
- O rosto de cada criatura nas estatísticas (`src/faces.ts`) segue o estilo dos ícones dos chefes do jogo antigo; criatura nova precisa do seu. Não descoberta, aparece apagada.
- O Safari do iPhone não informa a bateria a PWAs; não recriar esse indicador.

Comandos, controles e estrutura do código: ver `README.md`.
