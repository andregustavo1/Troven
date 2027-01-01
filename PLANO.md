# Plano do jogo novo

O que está decidido. O primeiro piloto já está no jogo; o que ficou para depois está em "Depois do piloto", no fim.
"Decidido" veio do usuário; "sugestão" ainda não foi aprovada; não tratar uma como a outra.

## Decidido

### Jogo
- **4.0 (decidido)** O joystick volta a regular a velocidade. Todos os animais variam o passo, e a rapidez da aproximação muda o sentido dela.
- Exploração, lutas difíceis e criação de lanças, as três ligadas.
- **Nada é roteirizado.** O jogo não depende de eventos prontos: as situações interessantes nascem da mistura de
  comportamento, necessidades e relações entre os bichos.

### Lança
- Três partes: **cabo** (peso), **ponta** e **alma** (habilidade).
- Sem tiers. A lança tem alma ou não tem, e cada alma tem a sua utilidade.
- Cada material tem o seu cabo e a sua ponta, com desenho próprio, e dá para misturar o cabo de um com a ponta de outro.
- **Só o material do cabo define a densidade**, e ela é sempre a mesma para aquele material. Não há versão leve, média e
  pesada do mesmo material. A ponta não pesa.
- **Um material para cada densidade, de 0,7 a 1,5, de 0,05 em 0,05** (17). 1,0 é a lança de hoje.
- Materiais do usuário: diamante, ametista, cristal de gelo, pyro ore (minério de fogo) e pena de fênix; mais os nove
  aprovados: bambu, espinha de peixe, osso, madeira, coral, pedra, obsidiana, ferro e meteorito; e chifre, concha e
  ouro. O peso de cada um, aprovado, está na tabela do fim.
- O material só muda o peso e o desenho. Queimar, congelar e qualquer outro poder é só da alma.
- As lanças são a parte principal do jogo: precisam parecer vivas e contar uma história. A régua é a lança do lobo
  vermelho do jogo antigo (`common` em `src/skins.ts`, commit `301684a`). Os cabos do primeiro conceito foram aprovados,
  com pedido de mais detalhes; as pontas foram recusadas por serem genéricas.
- Com a lança arremessada, o pinguim fica sem o peso dela até pegá-la de volta.
- A ponta, por enquanto, é só o desenho. A ideia original, para depois: ela define um dos multiplicadores de dano.
- Materiais raros caem dos predadores apex mais difíceis.

### Densidade
- Multiplica o dano e a espera entre ataques.
- Quanto mais densa: carga do arremesso mais lenta, espeto que demora mais para sair, bote que arma mais devagar.
- Mexe também no movimento, de leve e na proporção: corrida, pulo um pouco mais curto, deslize e bote um pouco menos
  longe. Com a leve, o contrário. A 1,5 não pode ficar pesada demais: só o bastante para sentir.

### Forja
- Fica no centro da sala de um templo, e é onde se cria tudo.
- Sem menu: cada material é posto com a mão, e bater na forja termina a lança.
- **Não se acham mais cabos e pontas, só materiais** (do usuário): cada um nasce no seu habitat ou cai de uma criatura. Posto no pedestal da esquerda
  vira o cabo; no da direita, a ponta. *Nosso:* chifre e espinha só vêm de criatura; a pena de fênix, dela e do ninho.
- **Lanças já prontas, bem raras, em lugares determinados** (do usuário). *Quais lugares e quais lanças, escolha nossa; não contar.*
- **Dividida em duas** (do usuário): os pedestais, para o material do cabo e o da ponta; e a parte central, a chama, que acende
  conforme a alma posta nela. **A ordem é: lança completa e, depois, a alma.**
- **As especificações da lança (dano, densidade) só aparecem dentro do templo**, num lugar próprio para examinar a arma.
  No resto do jogo não aparece número nenhum.
- A espera entre espetos é **0,7 s na densidade 1,0**, na proporção da densidade nas outras (do usuário). Na forja os três números são diferentes: peso,
  dano (*nosso:* o de um espeto correndo) e a espera, com um relógio.
- Templo escolhido: **o último fogo** (`plano/templo-1.png`, feito por `plano/templo.py`): a bacia dentro de um sol de
  pedra, a bigorna na frente e, ao lado, a balança e a laje que examinam a lança. Os outros dois conceitos ficaram de fora.
- **O fogo começa apagado** e só acende quando se põe algo nele. Reage ao material e, principalmente, à alma.
- O fogo, aprovado como desenhado (`plano/fogo-*.png`):
  - o cabo e a ponta ficam nos pedestais, e sulcos no chão levam a cor deles até a bacia; só a alma vai dentro do fogo;
  - a chama tem a cor do material e solta algo dele (folhas, bolhas, flocos, faíscas); o leve queima alto e nervoso, o
    denso, baixo e largo, e assim se vê o peso sem número;
  - a alma toma a chama inteira: muda a forma, o movimento e a luz da sala; o material fica só na borda;
  - pinos do aro: os da esquerda acendem com o cabo, os da direita com a ponta, e os raios do sol, com a alma;
  - as seis almas do desenho (fogo, gelo, raio, vento, sombra, vida) são só exemplo.
- Para desmontar, gasta-se uma **resina** na forja, e todas as peças voltam. **A alma só sai com a resina especial.**

### Bolsa e mão
- Bolsa pequena na coxa do pinguim, com 7 espaços, mais 1 item na mão.
- Desenho: a de couro com fivela, aprovada no tamanho maior (`plano/bolsa.png`).
- Aberta: fila de 7 espaços no alto da tela, com a mão separada, num círculo dourado (conceito 2).
- Um botão pequeno com o desenho da bolsa a abre e fecha; ela também fecha ao atacar. O jogo não pausa.
- Tocar num espaço põe o item na mão, e o que estava nela volta para a bolsa. Tocar no círculo dourado volta para a lança.
- Qualquer item vai na mão: consumível, material ou a lança.
- Com a mão ocupada, a lança vai para as costas: só uma, sem gastar espaço da bolsa.

### Predadores apex e almas (do usuário)
- **Não se diz mais "chefe": é predador apex.** Existe **um só de cada no mundo**; os outros predadores são normais.
- Espalhados pelo mapa, em regiões difíceis de chegar, fáceis ou variadas. Uns só ficam na região deles, outros saem para
  caçar, outros rondam o mapa. Todos muito fortes. Alguns aparecem nas **grandes catástrofes**.
- Um deles é o **Alpha Dragon**.
- **Todo apex deixa uma alma ao morrer**, e existe **uma só de cada**. O desenho é o rosto dele dentro de uma chama que emite
  aura (imagem de referência do usuário: máscara escura, dois olhos brancos, um símbolo na testa, chama azul-esverdeada).
- Se um grupo matar um apex do outro lado do mapa, a alma cai e fica lá até o jogador pegar, ou alguém a carrega como troféu.
- Por enquanto as almas não fazem nada. Depois vão transformar a lança em **arma lendária**, com habilidade especial.

### Segurar (do usuário; arquivado por ele: "é inútil")
- Segurar o botão secundário (antes era o de ação) num cadáver ou numa criatura, sem nada nas mãos, agarra até soltar o botão.
- Vale para todos os que conseguem segurar: podem agarrar outros e o jogador, e quem está preso sabe que está.
- O peso decide: o mais pesado puxa o outro. Puxando para lados opostos, um resiste ao outro.
- Os bichos também reconhecem, carregam, usam, largam, roubam e disputam objetos.

### Inimigos
- Parecem vivos: seguem com os olhos e a cabeça, reagem à lança, sentem dor e têm partes com vida própria. Perna atacada
  manca, asa atacada não voa direito, cabeça muito atacada atordoa. Regras gerais e tabela de partes em `INIMIGOS.md`; o
  boneco de neve do protótipo já segue todas.

### Mundo vivo
- O jogo é vivo, variado e com acaso: o mundo não precisa do pinguim para reagir. Tudo é imprevisível, nada é estático.
- Os inimigos não são só inimigos: têm cérebro. Podem atacar uns aos outros, mas sempre por um motivo.
- Indivíduos da mesma espécie variam: tamanho, peso, velocidade, vida, força, partes do corpo e cicatrizes.
- Para os outros, o pinguim do jogador é só mais um bicho. Toda decisão vale igual para qualquer um.
- Os bichos caçam, fogem, se escondem, atacam em bando ou desistem conforme a hora: ferido, quem caça pode fugir; em
  bando, quem foge pode atacar.
- Eles analisam o lugar inteiro antes de decidir, não só o que está na frente.
- Cada um lembra do que lhe fizeram: teme, guarda rancor ou tolera. Golpe sem querer pode ser perdoado, e quem decide é ele.
- Reputação, e espécies que se gostam ou não: o jogador descobre jogando. Nem tudo é caça e presa: há convivência.
- Eles se comunicam de longe, armam emboscadas e decidem juntos. Alguns se camuflam, para fugir ou para caçar.
- Quem se sente ameaçado avisa antes de brigar; se o outro vai devagar, pode ignorá-lo, e lembra dele depois.
- As animações nascem do ambiente na hora (encostar, escorar, roçar), para parecerem espontâneas.
- O mundo anda sem o jogador, e deixa rastros. Materiais das lanças vêm da vida dos bichos, e não só de matar.
- Quem sobrevive ganha cicatriz, e pode virar um dos temidos sem ninguém ter planejado.
- De tempos em tempos passa um **predador maior que todos** (ápice): muita vida, muito dano, várias formas. Obriga todo
  mundo a se esconder; alguns decidem atacar. Um deles é o **leviatã**, na água, inspirado no de Rain World.
- Ciclo de dia, noite, sol, nuvem e chuva, e cada bicho se comporta de um jeito em cada um. Nem todo lugar é claro: há lanternas.

### Sistemas do mundo vivo (lista do usuário)
- **Território:** posse, demarcação, invasão e disputa.
- **Relações:** amizades, rivalidades, hierarquias, reconhecimento e memória de indivíduos.
- **Comportamento:** instintos, personalidade, medo, curiosidade, agressividade e aprendizagem.
- **Percepção:** visão, audição e identificação de ameaças.
- **Ambiente:** clima, temperatura, chuva, ciclos naturais e estações.
- **Hierarquia:** líderes, dominância, submissão e organização social.
- **Eventos naturais:** tempestades, inundações, secas e outros.
- **Memória:** encontros, ameaças, lugares, experiências e indivíduos.
- **Decisões:** prioridades, risco, objetivos e conflitos entre necessidades (fome, medo, reprodução e território).
- **Navegação:** rotas conhecidas, obstáculos, exploração e escolha de caminhos seguros.
- **Comunicação entre espécies:** reconhecer sinais e alertas dos outros e interpretar o que fazem.
- **Adaptação:** cada um desenvolve preferências e muda de estratégia pelo que viveu.
- **Reconhecimento:** conhecidos, desconhecidos e possíveis ameaças.
- **Oportunidades:** de caça, de alimento, de abrigo e de expandir o território.
- **Competição:** por alimento, parceiro, abrigo e outros recursos, inclusive entre espécies.
- **Equilíbrio ecológico:** mudar uma população muda as outras e o ambiente.
- **Regeneração:** vegetação, alimento e recursos se recuperam conforme as condições do lugar.
- **Coletivo:** grupos cooperam, se separam, se reagrupam e mudam de estratégia.
- **Consequências:** o que se viveu pesa nas próximas decisões, sem deixar ninguém onisciente.
- **Perigo:** distância, força, rotas de fuga e vulnerabilidade.
- **Consistência:** o que acontece longe e perto do jogador segue as mesmas regras.
- **Relações entre espécies:** cada uma percebe as outras do seu jeito.
- **Emergente:** carregar comida, disputar presa, roubar, perseguir rival, abandonar uma caça.

### Bichos
- Nada de animal comum (sapo, caranguejo): formas inventadas, coloridas, cada uma com o seu jeito e a sua habilidade.
- Muitos **dragões**, de terra, de ar e de água: são os predadores, como os lagartos de Rain World, uns mais letais que outros.
- Alguns dragões e outros bichos aceitam amizade, e até montaria. **Quais, o jogador descobre jogando: não contar.**
- Espécies que andam em bando e espécies solitárias. Algumas também usam lança, e a deixam cair ao morrer.

### Fome (versão 1.2, do usuário)
1. **Reserva calórica.** Cai com o tempo, conforme o metabolismo. Toda ação física gasta calorias: correr, pular, atacar,
   escalar, nadar. Os maiores têm reserva maior, mas gastam mais e precisam de mais alimento. **Não existe estamina**: as
   calorias a substituem por inteiro.
2. **Alimentação.** Consumir outros animais recupera a reserva. O animal precisa estar morto, e é preciso interagir com o
   cadáver. Vale igual para o jogador e para as criaturas. Pequenos dão poucas calorias, médios uma quantidade moderada,
   grandes muitas. O cadáver pode ser comido aos poucos, dividido e abandonado para outros. Com o tempo perde o valor, até
   se desintegrar e desaparecer.
3. **Inanição.** Com 20% ou menos começam as penalidades, que crescem conforme a reserva cai: mais lento, fraco e
   vulnerável, e recebe mais dano. Com 21% ou mais, nenhuma. Ninguém morre diretamente de fome.
4. **Consequências.** Dificuldade para fugir, perder disputas de território, virar alvo mais atraente, caçar e lutar pior e
   ter menos sucesso na reprodução.
5. **Perceber a fraqueza.** Só por sinais do corpo e do comportamento: movimentos lentos, dificuldade para correr, postura
   alterada, pausas. Os sinais podem ser sutis, passar despercebidos ou ser mal interpretados. Um predador pode atacar, por
   causa deles, quem normalmente evitaria.
6. **Regra universal.** Jogador e criaturas usam exatamente o mesmo sistema, sem regra especial para ninguém.
7. **Independência das cabeças.** Nenhuma lê os atributos, os pensamentos ou as intenções de outra. Cada uma decide pelas
   próprias necessidades e pelo que consegue perceber, mesmo que esteja incompleto ou errado.

### Spawn (versão 1.5, do usuário)
- **População:** cada região tem uma quantidade de indivíduos por espécie, respeitando limites mínimos e máximos.
- **Comportamento social:** cada espécie tende a ser solitária, viver em pares ou formar grupos.
- **Distribuição:** solitários ocupam territórios separados; espécies sociais podem dividir áreas e formar grupos.
- **Nascimento e reprodução:** dependem das condições do ambiente, das necessidades e do comportamento reprodutivo da espécie.
- **Condições ambientais:** território rico em alimento, abrigo e segurança favorece a reprodução.
- **Percepção populacional:** o indivíduo pode notar que há menos dos seus por encontrá-los menos.
- **Sem reposição automática:** morte ou migração não provoca nascimento, e a população não é obrigada a voltar ao que era.
- **Migração:** indivíduos podem mudar de região, e isso altera as populações.
- **Extinção:** uma espécie pode desaparecer de uma região quando não há quem a repovoe.
- **Simulação persistente:** todos existem o tempo todo e mantêm identidade, lugar e estado.
- **IA adaptativa:** perto do jogador, IA completa; longe, simulação simplificada.
- **Consistência:** a simplificada usa as mesmas regras, necessidades e características da completa.
- **Interações:** caça, alimentação, reprodução, conflitos e fugas continuam a qualquer distância do jogador.
- **Consequências:** mortes, ferimentos, fome e mudanças de população são registrados normalmente.
- **Precisão:** a simplificada faz menos contas e com menos detalhe, mas não ignora acontecimentos importantes.
- **Continuidade:** quando o jogador chega perto, a criatura volta à IA completa com a mesma identidade, estado e histórico.
- **Independência:** nenhuma criatura conhece números globais nem fica sabendo de mortes e migrações de outras regiões. O
  sistema pode acompanhar esses números por dentro, mas eles não entram na decisão de ninguém.
- **Princípio:** a população muda pelo que os indivíduos decidem e vivem, nunca por ordem automática para manter uma quantidade.

### Spawn do jogador (versão 1.3, do usuário)
- **Espécie:** o jogador é um Slugpenguin e segue as mesmas regras biológicas dos outros.
- **População:** há outros Slugpenguins no mundo, incluindo o Rei Penguin.
- **Localização inicial:** nasce num território habitado ou adequado à espécie: na vila, entre os outros (ele confirmou que é uma
  área dos Slugpenguins; antes era o naufrágio da costa, vazio).
- **Segurança:** o lugar oferece o mínimo para sobreviver, sem eliminar os perigos naturais.
- **Naturalidade:** o nascimento do jogador não altera artificialmente a população nem o comportamento de quem está em volta.
- **Independência:** os outros Slugpenguins têm rotina, necessidades, relações e decisões próprias.
- **Morte:** ao morrer, perde tudo o que estiver carregando.
- **Itens perdidos:** ficam todos no lugar da morte, para ele tentar recuperar.
- *Decisão nossa, falta ele confirmar:* depois de morrer, volta no território de pinguins mais próximo que já conhece.

### Sem barra de vida (do usuário)
- Ninguém tem barra de vida, nem os predadores apex. Dá para saber que alguém está morrendo só pelo comportamento.
- Vale entre todos: cada criatura lê a fraqueza das outras pelos mesmos sinais, e reage a ela.

### Comunicação (pedida pelo usuário: sinais, alertas, ameaças e comunicação entre indivíduos)
- Todos usam a mesma linguagem, a do corpo e a do som: ameaça, alarme, pedido de ajuda, saudação, calma, luto. Quem percebe
  interpreta do seu jeito, pela espécie, pelo temperamento e pelo que lembra do outro, e pode errar.
- **4.0 (decidido)** Ameaças dependem de postura, aproximação, direção, história individual e ambiente. Incluem lança, pedra, fruta, disparos e mordidas no ar. Dá para avisar e recuar sem lutar.
- **4.0 (decidido)** Uma voz fixa por espécie vocal e um único círculo idêntico por emissão. Todas as espécies compreendem os sinais básicos. Sem aprendizado de idioma, fama global ou novos botões.
- O pinguim solta um "nutt". O gesto vem da direção e do contexto. Para cima se ergue, para baixo pede paz, para o lado aponta.
- Sinal não é ordem, e o barulho chega também a quem não se queria. Pedir paz e atacar é lembrado como traição.
- Sem texto na tela. Só a troca com pinguins mostra o desenho do item.

### Botões (do usuário)
- **O parry saiu por enquanto (do usuário).** No lugar dele, o botão de interação secundário: um toque guarda a lança nas costas, segurar
  a larga; com um item na mão, segurar larga o item. O que se diz do parry abaixo fica guardado para se ele voltar.
- O "nutt" tem um intervalo de meio segundo, para não virar spam (do usuário).
- São três: pular, ação e parry. **O de ação é o de ataque de antes**, e só ataca com a lança na mão.
- Com a mão livre, ele come se houver comida perto, pega os materiais e os põe na forja. Sem nada disponível, solta o "nutt".
- **Segurar o parry guarda a lança nas costas**, e a mão fica livre para as outras coisas. *Detalhe nosso, dito a ele:* o giro
  termina com ela nas costas, e um toque a traz de volta.

### Frutas (do usuário)
- Um pouco escassas (do usuário, depois: "cuidado pra não ter muita fruta"): quantidade equilibrada, para dar mais o que comer sem sobrar. Só algumas espécies comem fruta e carne; os caçadores pesados são só
  carnívoros. O slugpenguin é híbrido. É uma exceção à regra 2 da fome: fruta também recupera a reserva, de quem a come.
- *Detalhes nossos, ditos a ele:* cada região tem as suas, crescem, amadurecem, caem e apodrecem; enchem menos que carne; dá
  para guardar na bolsa, trocar e oferecer.

### Mapa
- Grande e completo, com várias regiões, e não só de gelo: altas, baixas, com passagens para cima, para baixo e para os
  lados, como em Rain World. Os bichos também passam por elas, sobem em cipós e fazem parkour.
- Cada lugar mostra a sua história: quem domina, se há guerra ou paz.
- Água, com nado e afogamento, e bichos que vivem nela.

### Pinguins
- O jogador começa **sem lança**: acha os materiais, acha a forja e faz a primeira.
- Há outros pinguins: a vila, os exploradores que andam pelo mundo e ajudam numa luta, e o **rei**, de coroa, maior e mais
  forte. Todos podem atacar o jogador e ser atacados.
- Troca de coisas com eles.
- Todo pinguim carrega o **espeto de madeira simples, igual ao do protótipo**, para se defender e caçar (do usuário). O rei tem
  uma lança só dele, que **cai quando ele morre** (do usuário, com uma imagem de referência: ouro com pedra vermelha).
  Desenho nosso: uma coroa aberta em volta de um rubi. As duas ficam fora das 17 da forja, em `src/materials.ts`.

### Documentação (do usuário; feito)
- **Documentação completa do jogo**, e **tudo que mexer no jogo mexe nela** (regra no `CLAUDE.md`).
- *Nosso:* em `docs/`, com as tabelas de números geradas do código e conferidas pelos testes; o que é segredo fica em páginas à parte.

## Em aberto
- [ ] Confirmar as 17 lanças com a ponta mais fina e o cabo mais comprido, como o usuário pediu (enviadas). O desenho em si,
      ele achou incrível.
- [ ] O que a pedra mostra. Nos conceitos, por sugestão: densidade, dano e espera entre espetos, com ícone e número. Hoje
      dano e densidade seriam sempre o mesmo número. Resolvido: mostra o dano de um espeto correndo.
- [ ] O que cada alma faz e como se enche: fica para depois deste patch. O usuário não gostou de só o parry encher.
      Sugestão: cada alma se enche de um jeito (parry perfeito, velocidade, ponto fraco, tempo no ar).
- [ ] O parry, pouco usado: já virou sempre perfeito, na animação inteira (0,35 s); ver se bastou. Desviar rende 0,7 s
      livres, e ele, 0,5 s. Ideias: devolver a força do golpe no
      próximo acerto; uma alma que se enche com ele.

## Desenho das lanças (gostou; falta confirmar o tamanho)

`src/materials.ts` tem os cabos e as pontas, prontos para o jogo: `python3 plano/folha.py [pasta]` gera as folhas e a animação.

- Toda ponta tem silhueta só dela, amarração, borda iluminada e uma parte que se mexe ou acende.
- Pontas desenhadas por forma: iguais dos dois lados em qualquer ângulo e todas do mesmo comprimento, para não mudar o alcance.
- Pontas finas: de 8 a 12 pixels de largura. `slim`, em cada uma, aperta as laterais sem mexer no miolo.
- Cabo 7 pixels mais comprido, só para trás: a lança vai a 41, e a ponta fica no mesmo lugar, então o alcance não muda. No
  patch, conferir as poses de correr, deslizar e abaixar, para o cabo não entrar no chão, e subir a lança apoiada.
- O que pende (fita, anzol, dente, estandarte) cai sempre para baixo, em qualquer direção da lança.

| Material | História | O que tem vida |
|---|---|---|
| Bambu | Cortada verde, endurecida no fogo. Ainda brota | as folhas balançam |
| Pena de fênix | Caiu acesa e nunca apagou | arde e solta brasas |
| Espinha de peixe | Um espadarte; o anzol de quem o perdeu continua nele | o anzol balança |
| Cristal de gelo | Congelou num inverno só, com uma frutinha dentro | brilho e flocos caindo |
| Osso | Mandíbula de um lobo velho: o que ela morde, não solta | três brasas em sequência |
| Chifre | Do líder da manada; o ouro foi presente, a crina é dele | a crina se mexe |
| Madeira | A primeira, feita à faca, com um pedaço do cachecol | a fita e as folhas balançam |
| Ametista | Pedra feia por fora; partiu-se, e a cor estava dentro | cada cristal acende na sua vez |
| Coral | Um recife inteiro; a anêmona ainda sente a maré | a anêmona se mexe, sobem bolhas |
| Concha | O caracol aponta, o leque guarda uma pérola | um brilho percorre o caracol |
| Pedra | Lasca de uma pedra antiga; a marca ainda acende | três marcas acendem rumo à ponta |
| Pyro ore | Nunca esfriou; o fogo corre por baixo da crosta | o fogo pulsa e solta faíscas |
| Obsidiana | Vidro de vulcão, lascado para um rei que ninguém lembra | um brilho corre pelo fio |
| Diamante | A pedra de uma coroa; quem a usava caiu, ela não | cintila |
| Ferro | Todas as guerras; partiu uma vez, e a emenda é de ouro | o estandarte rasgado balança |
| Ouro | O sol do templo; de vez em quando, o olho pisca | o olho de rubi pisca |
| Meteorito | Caiu em pedaços, e eles ainda querem se juntar | os pedaços flutuam em volta do núcleo |

## Sugestões de números, para testar

| Densidade | Material | Dano | Entre espetos | Carga cheia | Armar o bote | Movimento |
|---|---|---|---|---|---|---|
| 0,70 | Bambu | ×0,70 | 0,49 s | 0,35 s | 0,25 s | ×1,05 |
| 0,75 | Pena de fênix | ×0,75 | 0,53 s | 0,38 s | 0,26 s | ×1,04 |
| 0,80 | Espinha de peixe | ×0,80 | 0,56 s | 0,40 s | 0,28 s | ×1,03 |
| 0,85 | Cristal de gelo | ×0,85 | 0,60 s | 0,43 s | 0,30 s | ×1,02 |
| 0,90 | Osso | ×0,90 | 0,63 s | 0,45 s | 0,32 s | ×1,02 |
| 0,95 | Chifre | ×0,95 | 0,67 s | 0,48 s | 0,33 s | ×1,01 |
| 1,00 | Madeira | ×1,00 | 0,70 s | 0,50 s | 0,35 s | ×1,00 |
| 1,05 | Ametista | ×1,05 | 0,74 s | 0,53 s | 0,37 s | ×0,99 |
| 1,10 | Coral | ×1,10 | 0,77 s | 0,55 s | 0,39 s | ×0,98 |
| 1,15 | Concha | ×1,15 | 0,81 s | 0,58 s | 0,40 s | ×0,98 |
| 1,20 | Pedra | ×1,20 | 0,84 s | 0,60 s | 0,42 s | ×0,97 |
| 1,25 | Pyro ore | ×1,25 | 0,88 s | 0,63 s | 0,44 s | ×0,96 |
| 1,30 | Obsidiana | ×1,30 | 0,91 s | 0,65 s | 0,46 s | ×0,95 |
| 1,35 | Diamante | ×1,35 | 0,95 s | 0,68 s | 0,47 s | ×0,94 |
| 1,40 | Ferro | ×1,40 | 0,98 s | 0,70 s | 0,49 s | ×0,94 |
| 1,45 | Ouro | ×1,45 | 1,02 s | 0,73 s | 0,51 s | ×0,93 |
| 1,50 | Meteorito | ×1,50 | 1,05 s | 0,75 s | 0,53 s | ×0,92 |

Movimento: 1 − (densidade − 1) × 0,16, sobre a velocidade de correr, a altura do pulo, o deslize e o bote.

## Ordem do primeiro piloto (decidido pelo usuário: priorizar as entregas)

Sai primeiro um piloto jogável, publicado; o resto entra depois, em atualizações. Ordem: 1. clima e eventos naturais;
2. criar a lança (materiais, bolsa, forja); 3. predadores apex, Alpha Dragon e almas; 4. sons ("nutt" e vozes);
5. jogar do começo ao fim, corrigir, publicar. Depois do piloto: tela de mapa, trocas, lanternas, montarias, acabamento dos cenários.

## Depois do piloto

Ficou de fora, por decisão da ordem das entregas:
- O que cada alma faz com a lança.

Feito depois do piloto: amigos seguem de sala em sala, levam presentes e entram na briga um do outro (regra de todos, pinguins e
bichos); lanternas (acesas só na mão, gastam-se e enchem junto do fogo; os exploradores têm a sua); quedas d'água; cores das estações;
abrigos nas salas que não tinham (menos no recife, que é quase todo água); rabos, antenas e cipós que cedem ao encostar.

O mapa (**decidido**): é só um item. Precisa estar na mão e ser aberto pelo botão de ação; mostra apenas os lugares por onde já se
passou, só com ícones. O jogo não para, e andar, lutar ou apanhar o fecha. Como se acha é segredo: **não contar ao usuário**.

### Pausa, estatísticas, montarias e os do jogo antigo (do usuário; feito)
- Botão de pausa, com a opção de tirar o som e as estatísticas: o rosto de cada criatura no estilo dos ícones dos chefes de antes, quantas matou e quantas
  descobriu, as não descobertas apagadas, e outras contas. Sem texto em nada, nem nome de criatura.
- Poucas espécies servem de montaria, para ser raro, e algumas criaturas também montam nelas. *Quais, escolha nossa; não contar ao usuário.*
- As criaturas reagem ao corpo umas das outras: *os jeitos são nossos* (trocar a caça por quem sangra, parar e olhar, desafiar o líder fraco, seguir o moribundo, acudir o do bando).
- Lobos e ursos polares menores como criaturas normais, e o urso polar rei e o Skraev como apex. *Nosso:* os lobos vivem em alcateia no vale e nos picos; os ursos, sozinhos
  na costa e nos picos; o rei, à beira do lago do vale; o Skraev dorme de dia num santuário dos picos e caça à noite. Mundos já começados os recebem uma vez só.
- O mamute é o único chefe antigo que não volta.

## Versão 3.0 (do usuário), em partes

Cada parte sai publicada sozinha. O que ele pediu está em **negrito**; o resto é entendimento ou decisão nossa.

**A. Mapa maior (feito).** **Mais salas e mais regiões, bem criativas, de 50% a 100% a mais, para distribuir as criaturas sem necessariamente aumentar
o número delas; deixar espaço em branco; qualidade antes de quantidade.**
- *Nosso:* nove regiões novas em volta das antigas (salinas, abismo, mina, bosque de cogumelos, colmeia, copas, planície, mata queimada e deserto), quase
  nenhuma de neve, cada uma com clima, som, fruta, material e pontos de referência seus.
- *Nosso:* o número de criaturas do começo é o mesmo; elas foram espalhadas. Há salas quase sempre vazias, de propósito (`quiet`, `bare`).
- *Nosso:* cada espécie tem agora um limite no mundo inteiro, além do de cada região, para a terra nova não se encher de filhotes.
- *Nosso:* mundos já começados ganham as terras novas sem recomeçar: parte dos bichos se muda para elas, com a sua família.

**B. Cenário que reage (a seguir).** **Pegadas na neve, na lama e na areia; marcas de garra, sangue, lança, fogo e laser nas paredes e no chão depois das
lutas; plantas que se fecham quando alguém se aproxima; vegetação que balança quando alguém passa; áreas que mudam com o clima e a passagem do tempo.**

**C. Exploração (a seguir).** **Um update na exploração; criaturas curiosas investigando estruturas abandonadas; ruínas que guardam vestígios de acontecimentos
antigos; mais detalhes que dão personalidade ao mundo.**

**D. Equilíbrio (a seguir).** **O ecossistema deve se autorregular; regiões que ficam um tempo sem recursos depois de grandes eventos; espécies invasoras que
podem prejudicar as populações locais.**

**Outro patch (decidido pelo usuário: há prioridades antes).** **Coisas que caem e rolam: árvores que caem, pedras que rolam, estruturas que desabam.**
*Entendimento nosso, dito a ele:* vão junto os objetos de empurrar, derrubar ou usar de cobertura e a destruição do cenário em combate, por serem a mesma mecânica.

## Planos futuros

- Trocas com os pinguins (**decidido**: esquecer por enquanto).

Decisões nossas, contadas a ele, que ele pode mudar: ao morrer, acorda no território de pinguins conhecido mais perto; golpe de bicho
pequeno fere em vez de derrubar; uma espécie pode sumir para sempre.

O Alpha Dragon segue a imagem que ele mandou (**decidido**): preto, pescoço em S com barriga de placas vermelhas, chifres brancos para
trás, olho vermelho aceso, asas enormes rasgadas com dedos negros e a ponta da cauda vermelha.

### Variação individual, versão 1.0 (do usuário; feita)
- Cada indivíduo é único: tom da cor, tamanho, peso, proporções (rabo, pernas, pescoço, membros, cabeça, chifres, olhos, asas), marcas de nascença e cicatrizes.
- Há cores muito raras, cada raridade com a sua chance. Os filhos puxam aos pais; macho e fêmea têm diferenças, conforme a espécie.
- O corpo muda com a vida: engorda, emagrece, e o que se quebra fica marcado para sempre, sem passar aos filhos.
- *Decisões nossas:* os apex, únicos, e o pinguim do jogador guardam o desenho aprovado. O sexo só muda a aparência: por enquanto, não decide quem forma par.

### Comida como item (do usuário; feita)
- De barriga cheia ninguém come, nem o jogador nem as criaturas: param no meio, e o cadáver continua lá.
- A fruta e a carne vão para a mão: o botão principal pega, outro toque come, o secundário larga. Os cadáveres se dividem em pedaços, mais quanto maior o bicho. Comida guardada demais apodrece e se desfaz.
- Os bichos sabem o mesmo, e levam comida a quem está mal: os da mesma espécie, os do bando, os amigos; os de índole mansa, a qualquer um.
- *Decisões nossas:* segurar o botão principal diante de alguém dá a comida; comer ferido ajuda a sarar um pouco; quem é desatento não repara em quem está mal.
- Bandeiras do rei redesenhadas como pano de verdade. Os cipós que flutuavam viraram plantas que nascem do chão, uma por tipo de lugar (**decidido**).
- X nos olhos dos mortos: pedido e retirado pelo usuário. Não fazer.

### Sinais de saúde e de fome (do usuário; feita)
- Sinais claros de vida baixa e de fome, num sistema completo e igual para todas as criaturas e para o jogador.
- *Decisões nossas:* ferida e fome não se parecem. Ferida: cortes que aumentam, pingos, fisgadas, gemido baixo, mancar, pálpebra pesada. Fome: corpo mais fino, costelas (pedra, planta e luz ressecam), cor sem viço, boca que pinga, barriga que ronca, tremor.
- Os sinais começam antes de a fraqueza atrapalhar. Piorar e melhorar têm cada um o seu momento no corpo.
- Os outros leem os mesmos sinais: levam comida a quem está magro, cuidam de quem está ferido, e quem caça fareja sangue fresco.

### Comportamentos naturais (do usuário; feita)
- Banho, limpeza e coceira; brincar sem objetivo; observar o ambiente descansando; bichos alimentando outras espécies; assustado procura alguém de confiança;
  olhar a chuva debaixo de abrigo; curioso segue de longe; manias particulares; descansar encostado um no outro.
- *Entendimento nosso:* "animais alimentos de outras espécies" foi lido como bicho que alimenta outra espécie.
- *Decisões nossas:* só com a barriga cheia, sem medo e sem viagem marcada. Curiosidade vale para qualquer desconhecido, não só o jogador. A mania começa por acaso,
  firma-se de tanto repetir, some se for esquecida e fica guardada com o mundo. Banho é na água, na chuva ou na poeira.
- Coçar e se alisar agora têm pose no corpo; antes a pose existia e ninguém a desenhava.

### Modelos de lanterna (do usuário; feito)
- Mais cinco aparências de lanterna de mão, além da de ferro (**decidido**; dispensou aprovar o desenho).
- *Decisões nossas:* papel, gelo, caveira, concha e cristal, cada uma com a cor do seu fogo. É só aparência: todas iluminam, gastam e valem igual. Não há lanternas a mais no mundo; as que havia ganharam um modelo.

### Hora de cada um, e golpe para baixo (do usuário; feito)
- Criaturas que dormem de dia, que descansam à noite, que preferem caçar de dia, e híbridas. A maioria é híbrida; algumas são da noite e outras do dia.
- *Entendimento nosso:* híbrida é a que vive nas duas horas, aos cochilos.
- *Decisões nossas:* quais são de cada grupo; cada híbrido nasce pendendo para o dia ou para a noite; fome de verdade passa por cima da hora; quem é do dia enxerga mal no escuro.
- De pé no chão, o direcional para baixo bate para baixo (**decidido**; antes o golpe virava para a frente, só no jogador). *Nosso:* reto para baixo sai em diagonal, para alcançar quem está à frente,
  e a ponta finca no chão. A lança dos outros pinguins fere pelo comprimento todo, como a do jogador: antes, só a ponta.

### Lista de bugs e correções (do usuário; feita)
- Sons próprios para fruta e para guardar na bolsa.
- Menos gore: nada pinga nem espirra; as feridas ficam como marcas no corpo.
- Segurar foi arquivado para todos, não só para o jogador. *Interpretação nossa, dita a ele.*
- Neblina em véus lisos, da cor do céu da hora, no lugar do pontilhado que virava uma rede na tela.
- Território das cabeças: caminhos na água, por plataformas finas, tetos baixos e paredes corrigidos para todos os corpos; quem não
  alcança uma saída desiste dela por um tempo e pensa em outra (`trudge` e `giveUp`, em `src/life/society.ts`).
- Atacar e sair andando era erro: um acerto apagava a raiva na hora. Agora fica de olho em quem continua ali (`wary`, em `src/life/mind.ts`).
- Antes do golpe, vê quem está na frente (`crowds` e `spares`) e dá a volta; rixa entre iguais espera enquanto há um inimigo de fora (`battle`).
- Fim do mundo com paredão, e a câmera vai até ele.
- Mundo novo pela pausa, com confirmação. *Interpretação nossa, dita a ele.*

### Plantas, parede e lança (do usuário; feita)
- **Lança:** a que voltava de longe direto para as costas estragava a pose de guardada, e parecia na mão até reiniciar (`settle`, em `src/spear.ts`). A
  regra de ficar nas costas até um toque de mão vazia, feita por engano no patch anterior, foi **desfeita** a pedido dele.
- **Plantas:** a mesma nas duas salas; todas deixam subir desde o chão; pular já agarra, e de um cipó para outro gruda.
- **Segundo pulo na parede:** vai para cima, e os outros pinguins e os bichos que pulam também fazem.

### Cooperação na espécie (do usuário; feita)
- **Ninguém come carne da própria espécie**, salvo os poucos canibais: para a maioria, cooperar é a melhor estratégia.
- **O rei dos pinguins** não caça os seus, anda em bando e os guia; havendo briga entre eles, usa a força sem pensar.
- *Nosso:* a regra da carne vale para o jogador. Um golpe solto de um igual é aviso, e só o segundo é briga. Iguais começam menos brigas entre si.

### Brigas com desfecho e o rei apex (do usuário; feita)
- **Conflito:** um golpe certeiro fazia o atacante esfriar e largar a luta. Agora, trocados os golpes, é vida ou morte:
  a maioria das brigas acaba com um morto, e poucas de outro jeito, sem proporção fixa. Avisos e ameaças podem ou não virar briga (do usuário).
- *Nosso:* como a briga mata, os bichos pensam mais antes de começar: encurralado por quem só passa, avisa ou abre espaço; só compra a briga de outro por quem vale;
  quem apanha de alguém muito mais forte corre; iguais e apex entre si se rendem um pouco mais.
- **Salas cheias e calmas:** parte era o mapa pequeno, e a expansão já espalhou os bichos; parte era esse erro. *Testado e deixado de fora:* fazer quem tem
  fome caçar muito mais extinguia várias espécies em poucos dias.
- **Falta lapidar:** a população total se mantém, mas em duas semanas de mundo somem de 5 a 9 das 76 espécies (antes, 0 ou 1), quase todas de poucos indivíduos, e 2 ou 3 apex.
- *Nosso:* quem quase não vê os seus se reproduz mais depressa, para a espécie rara ter chance. Ninguém nasce por ordem do sistema.
- **O rei dos pinguins é um apex:** forte como um, não recua por estar ferido, deixa a alma e mais materiais. Mundos já começados também o recebem assim.

### Parentes, lanterna, diário e agilidade (do usuário; feito, patch 85)
- **Um apex novo**, parecido com o slugpenguin, pequeno e muito difícil, com alma própria; o poder dela vem na atualização das almas. Mais quatro criaturas comuns.
- **Lanterna num lugar só dela**, ao lado da bolsa, presa na coxa; apagada de dia, acende aos poucos à noite ou no escuro. Algumas criaturas reagem à luz.
- **Fome e ferida tiram agilidade** de todos, em proporção, e ferida não sara de barriga vazia.
  *Nosso:* o pulo perde rapidez e não altura, porque com menos altura muitas salas ficariam sem saída; o aviso dos golpes não muda.
- **Diário do mundo** (`src/world/chronicle.ts`): mortes, nascimentos, tempo, extinções, o que o jogador fez e erros. *Interpretação nossa:* lê-se numa página da pausa,
  com "???" no que ainda não foi descoberto; o botão de copiar leva tudo, em código, e com conta ele vai para a tabela `logs`, no Supabase.
- **Recomeço geral do mundo**, uma vez só, a pedido dele (`ERA`, em `src/saved.ts`).
- **No diário, o raro em amarelo** (do usuário; patch 86): morte de apex ou de rei, espécie extinta ou de volta, alma, terremoto e eclipse (`rare`, em `chronicle.ts`).
- **Todo texto do jogo em inglês** (do usuário; patch 87). *Interpretação nossa:* vale para o que se lê no jogo; documentos e conversa seguem em português.

### Giro do corpo e passagem entre salas (do usuário; feito, patch 88)
- **Virar de lado é um giro**, não um espelho: o corpo passa de frente para quem olha, e quanto maior, mais devagar (`src/life/spin.ts`).
- **Passar de sala como em Rain World:** quem sai some aos poucos pela porta, pelo buraco ou pela toca, e quem chega entra do mesmo jeito.
- *Nosso:* vale para todas as criaturas, não só as grandes; os pinguins têm o seu próprio desenho e só ganharam a passagem. Quem ataca termina a volta
  antes, e o aviso do golpe não muda. Quem está saindo já não leva nem dá golpe; quem está chegando só golpeia depois de inteiro. A troca de sala do jogador continua como era.

### Túneis mais práticos (do usuário; feito, patch 89)
- **Entrar num túnel é ir contra ele**, correndo, pulando ou deslizando. *Nosso:* para cima e para baixo continuam valendo, com mais folga.
- **No diário, espécie extinta aparece pelo nome** (do usuário), em amarelo, mesmo nunca vista. *Nosso:* só conta como extinta sem nem um ovo no mundo; se voltar, a linha também traz o nome.

### Mundo menos cheio (do usuário; feito, patch 90)
- **Menos animais no mundo**, e encontro com vários perigosos juntos como exceção, à maneira de Rain World.
- **Do cipó se entra no túnel** ao lado, apontando para ele. **Planta que começava em cima de outra** virou uma só, a que vem de baixo.
- *Nosso:* os caçadores caem mais do que as presas, para os apex não passarem fome e brigarem; eles evitam salas que já cheiram a outro caçador; o mundo
  guardado de antes perde o excesso uma vez só, sem mexer em apex, pinguins, amigos nem em quem está perto do jogador.

### Cadáver parado (do usuário; feito, patch 91)
- **Cadáver não se mexe.** *Nosso:* cai e assenta primeiro; quem morre voando desaba (antes ficava parado no ar). **Quem morre na água boia** (do usuário, na 3.15).

### Versão 3.15 (do usuário)
- **Virar de lado não pode parecer 3D.** *Nosso:* saiu o volume; o corpo fica plano, encolhe-se e se estica do outro lado, e os redondos ou altos quase não encolhem.
- **Comida segue a regra dos outros itens:** um toque guarda na bolsa, segurar larga. Cai a regra antiga, em que o toque largava.
- **Versão no lugar de patch**, com o número discreto na tela de pausa. *Nosso:* a conta começa no mapa da 3.0 e soma um a cada publicação.
- Olho dos pinguins partido e buracos em chapéus: o desenho perdia pontos quando o corpo era grande ou inclinado.

### Versão 3.16: túnel sem querer (do usuário)
- **Entrar em túnel tinha ficado fácil demais:** de longe, um toque para cima já entrava. *Nosso:* só encostado na boca e empurrando contra ela; para cima, só parado bem nela e segurando um pouco; para baixo deixou de entrar.

### Versão 3.17: o rei lidera (do usuário)
- **O rei não segue o jogador: ele é o líder e guia.** Seguia por amizade, como qualquer pinguim. *Nosso:* agora não segue ninguém; sai na frente, chama, e espera um pouco quem ficou para trás, seja do bando ou só amigo.

### Versão 3.18: túneis, mapa e bote (do usuário)
- **Túnel nunca no corredor:** só em cantos ou relevos em que não se precisa passar para chegar do outro lado. *Nosso:* canto, nicho na parede, vão debaixo do chão ou monte na ponta de um patamar; o resto do terreno não mudou. Uns túneis que só tinham uma boca ganharam a outra.
- **Entrar é ter certeza:** bater e avançar de novo, ou insistir por algum tempo, para o jogador e para as criaturas.
- **Mapa:** o jogador são só uns pontinhos; salas e regiões mais expressivas, com ícones, cores e identidade melhores. *Nosso:* cada sala é a miniatura do relevo dela, e cresce enquanto pouco se conhece.
- **Botão de ação por cima do mapa**, para fechá-lo; **ícones cinza-escuros em fundo claro** e claros em fundo escuro.
- **Sem bote:** agachar hoje é submissão, paz e amizade.
- **Lança dos outros pinguins sem contorno**, igual à do jogador.

### Versão 3.19: ouvir as lutas (do usuário)
- **Som de pancada toda vez que alguém toma dano**, mais baixo quanto mais longe. *Nosso:* ouve-se em toda a sala, não nas vizinhas; bicho grande soa mais grave.

### Versão 3.20 (do usuário)
- **A bolsa tem borda escura independente do fundo.**

### Próxima atualização: pontas, almas e lendárias (em planejamento, nada feito)
**Do usuário:**
- **Cabo** é peso e ritmo; a **ponta** ganha utilidade. São três: **cortar** (quebra partes mais rápido), **esmagar** (tonteia e empurra mais) e **fisgar** (crava
  no arremesso e atrasa). Perfurar foi recusada.
- **As almas são consumidas pelo jogador** e dão uma habilidade que **dura mesmo depois da morte** e **só vale para o jogador**: exceção, a pedido, à regra de que
  ele é só mais um animal. O motivo: os apex são fortes, e o pinguim, fraco; habilidade roubada e fora da caixa entra. Cada uma depende do seu apex.
  - **Spear Master** (*nosso:* o Spearkin, `zagaia`): lança infinita. Arremessa a que segura sem ficar sem ela; não duplica: as que caem ou acertam se desintegram depois de um tempo.
  - **Skraev:** o tempo passa mais devagar quando o jogador acerta o alvo.
  - **As outras, também as dos reis, outro agente inventa**, e o usuário só as descobre jogando: nunca contar a ele. Ficam só nas páginas de segredos.
- **Ser visto como rei é consequência, não a habilidade:** quem consome a alma de um rei declarado (o dos pinguins ou o Urso Rei) passa a ser o novo rei para os da
  mesma espécie, além de ganhar a habilidade daquela alma. Eles veneram, cumprimentam e nunca mais o atacam, nem atacados; se percebem a intenção de matar, fogem.
  Não vale para apex sem reino, como o Alpha Dragon: os dragões são várias espécies.
- **Quadrado ao lado da bolsa**, depois da primeira alma consumida: aberto, mostra as que se tem, cada uma com uma descrição bem breve, que dá só o clima e não
  entrega o que ela faz. Exceção, a pedido, à regra de ícones em vez de palavras; em inglês, como todo texto do jogo.
- **Cada apex deixa dois materiais lendários**, um para o cabo e outro para a ponta da sua lança lendária (o do rei dos pinguins faz a lança dele).
- Materiais e armas lendários têm um efeito diferente no chão e borda dourada na bolsa. **Almas são materiais lendários.**
- **As habilidades das almas se somam sem limite:** é assim que o jogador sai de presa para o topo da cadeia alimentar.
- **Peça lendária só se une a peça lendária**, de qualquer apex, e a lança se desmonta com a **resina especial**. Todo apex tem o seu cabo e a sua ponta.
- Tudo sai de uma vez, na mesma atualização.
- **Arma lendária dá o dobro de dano** de uma comum do mesmo peso, e só isso; a ponta também corta, esmaga ou fisga. A proposta de um poder em cada peça foi recusada.

**Sugestão nossa, à espera dele:**
- Mesmo dano nas três pontas, e os outros pinguins de lança também têm o efeito. Material comum continua sem queimar nem congelar.
- No chão, brilho dourado que sobe devagar. O círculo do item na mão muda de cor, para o dourado significar só lendário.
- Só "mundo novo" apaga as habilidades.
- Peça lendária nunca se destrói, porque só existe uma.
- O rei passa a deixar as duas peças no lugar da lança pronta que deixa hoje.

### Atualização da exploração, depois da das almas (em planejamento, nada feito)
**Do usuário:**
- **Karma, só do jogador:** vai até 7 e **começa em 3**; enche-se matando. Cada morte tira 1, seja quem for que o matou, até uma presa, além dos itens, com uma animação do karma descendo, inspirada em Rain World. Morrer com o último é o fim: resta
  recomeçar ou ver o mundo como espectador, só nas áreas já abertas. Matar predador dá 1; frágil por natureza, presa ou pacífico, nada; predador debilitado conta normal; apex enche tudo. É a única consequência nova da morte.
- **Segredos, quebra-cabeças e portas** que se abrem com itens específicos. **Ruínas com vestígios** do que aconteceu. Mais detalhes de personalidade no mundo.
- **Cenário que reage:** pegadas na neve, lama e areia; marcas de garra, lança, fogo e laser depois das lutas; plantas que se fecham quando alguém chega (já desenhadas);
  mato que balança; lugares que mudam com o clima e o tempo.
- **Apex Gods, do bem (em cima) e do mal (o oni, embaixo):** cada um com região, salas e criaturas novas; mantêm o equilíbrio entre os dois lados, podem ser mortos e são um pouco
  mais difíceis que os outros apex. São só esses dois. **O karma abre o caminho dos dois:** cheio, o do bem; baixo, o do oni.
- **Lanternas vivas**, de 5 a 10 variações: seguem o dono, o reconhecem e ocupam o lugar da lanterna.
- **Menos bichos amontoados**, com o mundo ainda vivo; referência: Rain World.
- **Bonecos de neve e slugpenguins são melhores amigos;** o rei chega a defender os que estão em perigo.
- **Nem todo bicho come carne:** alguns passam a comer e procurar fruta, com um pouco mais de fruta no mundo. O boneco de neve só come fruta.
- **Trocas com algumas espécies**, sistema completo.

**Medido (três sementes, sem jogador):** o mundo começa com uns 365 bichos em 116 salas e chega a uns 475 em dois dias; salas com 8 ou mais passam de 3 para umas 17.

**Sugestão nossa, à espera dele:**
- O karma aparece só ao morrer, ao ganhar, na pausa e nas portas dos deuses, com símbolo próprio. Filhote e pinguim comum não dão karma.
- Aglomeração: menos gente no começo e crescimento contido; só espécie de bando anda junta; mais salas vazias. Medir duas semanas, pelo risco de extinção.
- Matar um dos deuses desequilibra o mundo para o lado do outro. Marcas somem com chuva, neve e tempo. Nada de sangue. Caçador seguir pegada foi recusado.
- Ao morrer, a lanterna viva espera junto do corpo.
- Publicar em partes. **Do usuário:** karma e mundo mais vivo saem juntos, primeiro; depois segredos, trocas e lanternas, e os dois deuses.

### Versão 4.1 (do usuário)
- **A pose de descanso só entra vários segundos depois da luta**, nunca na espera entre espetos. *Nosso:* vale para todos os pinguins.

### Versão 4.2: o bote de volta (do usuário)
- **Segurar o botão de pulo dá o bote**, em todos os slugpenguins. Não pode se confundir com a linguagem de submissão: bote é, às claras, atacar ou fugir.
- *Nosso:* só parado, para o pulo de quem corre continuar saindo na hora; a pose é de cabeça alta, lança à frente e rabo erguido; os outros pinguins o usam para atacar e fugir.

### Versão 4.3: o acerto é o desenho, a água e a aura (do usuário)
- **As áreas de acerto da cabeça, do corpo e das partes são as que estão desenhadas**, em todo bicho.
- **Animal não pode ficar preso na água** sem saber sair.
- **Apex tem uma aura leve**, para se distinguir de um predador comum.
- *Nosso:* vale também para a boca de quem morde; os pinguins seguem com a área aprovada antes. Pisada acerta quem nada aos pés. Golpe que erra várias vezes seguidas deixa de ser a primeira escolha. Quem boia só passa por baixo d'água quando não há outra saída.
  Morto embaixo de uma pedra é levado até o céu antes de sossegar. A aura tem a cor da alma dele, não muda na hora do golpe, some com quem se camufla e com a morte, e vale para o rei.

### Versão 4.4: o gigante que se curva, protótipo (do usuário)
- **Só no sem-rosto por enquanto.** Num teto baixo, o gigante se abaixa e passa devagar, com esforço visível, e fica vulnerável ali.
- **Há um aperto máximo:** em lugar difícil demais ele não entra. Mede-se pelo tamanho de verdade dele, e, se travar, desiste e tenta outro caminho.
- **FALTA FAZER, pedido do usuário para não esquecer: levar isto a todos os bichos grandes do jogo,** depois que ele aprovar o protótipo. Cada corpo grande precisa da sua pose curvada (`Puppet.bow`), do seu `stand` em `legs`, e de refazer os lugares (`LUGARES=1`).
- *Nosso:* ele também não desce aonde não há volta; se já está num buraco, faz um esforço maior que o normal para sair. Curvado, não investe nem bate no chão, demora mais a se recompor e quase não escapa de mordidas. Ficaram de fora, por serem só sugestão: quebrar plataformas finas e alargar passagens.
