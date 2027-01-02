# Próximas atualizações

O que vem pela frente no Troven, na ordem em que deve sair. **Nada daqui está no jogo ainda.** O que já foi feito está no `PLANO.md`
e no `VERSOES.md`. Quando uma versão for publicada, ela sai daqui e vira uma seção no `PLANO.md`.

Em cada assunto, **Decidido** é do usuário. **Nosso** é detalhe ou sugestão nossa: pode mudar, e ele pode recusar.
Este arquivo não tem segredos: o que o usuário quer descobrir jogando fica só nas páginas de segredos.

O jogo está na **5.2**. Cada atualização nova é um número inteiro (5, 6, 7...); conserto e ajuste somam depois do ponto (4.5, 5.1, 5.2...).

| Versão | Atualização | Situação |
|---|---|---|
| **4.x** | [O que ficou para trás](#4x-o-que-ficou-para-trás) | defeitos, polimento e perguntas em aberto, entre uma versão e outra |
| **5.3** | ***Soulbound*** · [Almas, acabamento](#53-almas-acabamento) | **pronta para fazer**; não recomeça o mundo |
| **5.4** | ***Long Live the King*** · [O rei imponente, e ajustes](#54-o-rei-imponente-e-ajustes) | **pronta para fazer**; não recomeça o mundo |
| **6** | ***Cycle of Karma*** · [Exploração: karma e mundo mais vivo](#6-karma-e-mundo-mais-vivo) | planejada |
| **7** | ***The Apex Legends*** · [Exploração: caçadas e apex](#7-caçadas-e-apex) | planejada |
| **8** | ***Secrets & Shadows*** · [Exploração: segredos, trocas, lanternas vivas e o esquadrão negro](#8-segredos-trocas-e-lanternas-vivas) | regras fechadas; lugares e soluções ficam por conta do agente |
| **9** | ***Twilight of the Gods*** · [Luz e Trevas, e o mapa maior](#9-luz-e-trevas) | regras fechadas; criaturas e salas ficam por conta do agente |
| **10** | ***Flesh and Bone*** · [Corpo vivo](#10-corpo-vivo) | pedida; sai de uma vez, em todos os bichos |
| **11** | ***One of a Kind*** · [Cada espécie, única](#11-cada-espécie-única) | pedida; o agente avalia e refaz as genéricas |
| **12** | ***The Finest Edge*** · [Pente fino](#12-pente-fino) | pedida, só depois de todas as grandes |
| **13** | ***Wild Minds*** · [Cabeças afiadas](#13-cabeças-afiadas) | pedida; só polir o cérebro e as decisões das criaturas |
| **sem número** | ***Epic Combat*** · [Luta e movimento do slugpenguin](#epic-combat) | **rascunho: falta o usuário dizer o que muda**; não começar |

**Cada atualização tem um nome, em inglês** (decisão do usuário; ele escolheu *The Forge Update*, da 5.0, e *The Apex Legends*, da 7; os outros são nossos). Ao publicar, o nome vai junto no `VERSOES.md`. Atualização nova já nasce com o seu.

**Cada atualização (5, 6, 7...) começa um mundo novo** (decisão do usuário): aumentar `ERA`, em `src/saved.ts`, ao publicá-la. Conserto depois do ponto não recomeça nada.

*Nosso:* a divisão em versões. A exploração vai da versão 6 à 8, e a 9 é a Luz e Trevas; karma e mundo mais vivo saem juntos, primeiro (decisão do usuário).

---

# 4.x O que ficou para trás

Coisas que já estão no jogo e falta resolver, conferir ou lapidar. Resolveu uma, apagar a linha daqui.

## Defeitos conhecidos
- [ ] Alguns bichos ainda se enroscam em cantos apertados de água: **dar uma atenção** (do usuário).
  - *Medido:* largados de propósito em pontos difíceis da água, em todas as salas com água funda, uns 11 em 100 não chegam à saída. Muitos já saíram da água e param em terra ou numa parede, sem rota dali para o destino.
  - *Por onde começar, nosso:* as salas `mi7`, `re5`, `re3` e `du4`, as que mais se repetem. Separar quem não tem mesmo por onde sair de quem tem caminho e não o segue.

## Conferir num iPhone de verdade
Nada disto foi testado por nós fora do navegador do computador.
- [ ] Fluidez e calor: sala cheia, Skraev, criatura enorme virando, acerto pelo desenho e aura perto de um apex grande.
- [ ] Toque: pulo parado (sai ao soltar), tempo de armar o bote, entrada nos túneis.
- [ ] Teclado na tela da conta.
- [ ] Sons de ouvido: regiões, vozes dos bichos e pancadas. Só foram medidos.

## Conferir na tela
Funcionam nos testes, mas faltou ver bem em jogo.
- [ ] Filhotes, namoro e ninhos.
- [ ] Emboscada e caça em grupo.
- [ ] Bicho levando a alma de um apex como troféu.
- [ ] Animação de cada criatura encostada em paredes e objetos, e vida debaixo d'água.

## Arquivado
Saiu do jogo a pedido do usuário, com o código guardado. **Só volta se ele pedir.**
- **Parry.** Era pouco usado. Ideias de quando existia: devolver a força do golpe no acerto seguinte; atordoar por mais tempo.
- **Agarrar cadáver ou criatura.**

## Para o usuário decidir
- [ ] O jeito e a velocidade do sem-rosto curvado, antes de levar aos outros gigantes, na versão 10. **Ele pediu para ser lembrado disto.**
- [ ] As sugestões marcadas como **Nosso** nas atualizações acima.

---

# 5.3 Almas, acabamento

- [ ] Largar a lança com qualquer alma ativa
- [ ] Variar as almas que acabam em atordoar
- [ ] Medir lutas inteiras, sozinhas e em trios

**Decidido**
- **Nenhum apex ganha resposta contra as almas:** nada de resistência, aprendizado ou contra-ataque feito para elas. Eles já são inteligentes por si sós e se adaptam com a cabeça que têm.
- Nenhuma alma é enfraquecida.

**O que se achou na 5.1** (medido em lutas simuladas; quais almas são, só em `docs/segredos.md`)
- **Defeito:** com uma delas, não dá para largar a própria lança: ela volta para a mão na hora.
- Muitas acabam no mesmo efeito: atordoar. Duas delas prendem qualquer apex sem fim, repetindo um gesto simples.
- Uma torna quase intocável quem fica parado. **Fica como está.**

**Nosso**
- **Largar de propósito larga.** A lança só volta sozinha quando foi arremessada ou arrancada da mão.
- **Variar o desfecho** das que só atordoam: derrubar, desarmar, cegar, arrastar, virar de lado, fazer errar o alvo, assustar. Com **força igual ou maior**, e a luta continua acontecendo em vez de parar. Começar pelas duas que prendem sem fim: trocar o efeito resolve, sem mexer nos apex.
- **Testes:** lutas inteiras contra todos os apex, na terra e na água, cada alma sozinha e em trios, para achar as que ficaram para trás e subi-las.

---

# 5.4 O rei imponente, e ajustes

- [ ] **Defeito:** a onda da trombeta acerta várias vezes e mata de uma vez
- [ ] **Defeito:** o rei fica preso entre a sala do trono e a entrada da forja
- [ ] **Defeito:** criatura vista dormindo não conta nas estatísticas
- [ ] O rei dos pinguins entre os apex, nas estatísticas
- [ ] A página dos apex: quantas vezes cada um matou o jogador, com folga, e o apex morto
- [ ] As criaturas em ordem de força, da mais fraca à mais forte
- [ ] A lápide como ícone de todas as mortes do jogador
- [ ] A lanterna lendária do rei
- [ ] O rei dos pinguins com cara de apex
- [ ] A voz grave do rei
- [ ] Diário sem seta: a própria página vira
- [ ] Ícone novo do diário
- [ ] Os quatro lugares no canto da tela: almas, diário, lanterna e bolsa
- [ ] Lanterna como item: na mão, na coxa ou na bolsa
- [ ] Guardar um item não puxa mais a lança
- [ ] Item largado vai para o fim da fila
- [ ] Sarar sempre gasta calorias, também nas partes do corpo

**Defeitos vistos pelo usuário na 5.2**
- **Trombeta (Corneta):** um sopro só matou o jogador. *Reproduzido:* o disparo que atravessa corpos (`through`, em `src/life/shots.ts`) acerta de novo a cada passo enquanto encosta. Em campo aberto o empurrão afasta e acerta uma vez; contra uma parede foram 20 acertos, e um pinguim de vida cheia morreu. O disparo de poeira (`dust`) tem a mesma falha.
  - Cada disparo acerta cada corpo **uma vez só**, para todos, e continua atravessando. Teste contra a parede, com `ring` e `dust`.
- **Rei preso no cipó:** na sala do trono (`ca2`), ele desce e sobe sem parar pela passagem para `te1`, não aparece embaixo e não sai do lugar. *Ainda não reproduzido.* Olhar a ronda do rei (`king`, em `src/life/mind.ts`), a entrada e a saída por baixo (`depart`, `pass` e `emerge`, em `src/life/actor.ts`), o alçapão de uma via da 5.1 e o tamanho dele, maior que o dos outros.
  - Conferir **com todo mundo**: qualquer bicho que use passagem por cipó, em todas as salas ligadas por cima e por baixo, chega, aparece e segue caminho. Num mundo já começado, quem está preso se solta sozinho.

- **Visto que não conta:** o jogador viu um apex cochilando, e as estatísticas não o marcaram. *Causa, pelo código:* quem sabe ficar imóvel (`still`) conta como escondido quando está deitado, e o registro de quem apareceu (`jot`, em `src/game.ts`) ignora os escondidos.
  - Está na tela, com luz e sem camuflagem no desenho: **conta como visto**, mesmo dormindo ou morto. Só não conta quem está camuflado de verdade ou no escuro. Para os bichos, nada muda: continuam sem notar quem está imóvel.
  - Vale também para o que o diário mostra como desconhecido. Quem já foi visto assim conta da próxima vez que aparecer.
- **O rei entre os apex**, *decidido:* ele é um apex como qualquer outro, e falta na página deles. Hoje conta como pinguim comum, porque é da mesma espécie.
  - Ganha o seu quadro dourado, com rosto próprio (coroa, cicatriz e manto), e a sua conta de visto e de morto. Apagado até ser visto.
  - O pinguim comum continua na página dele, e o rei deixa de somar lá. Num mundo já começado, conta a partir dali; se a alma do rei já é do jogador, aparece como visto e morto.
  - Os totais de vistos e de almas precisam bater, com ele contado uma vez só. Conferir as outras contas que esquecem o rei por usar só `isApex`, em vez de `reigns`.

- **A página dos apex**, *decidido:*
  - **Sem o ícone de quantos viu:** o rosto aceso já diz que foi encontrado. Nas páginas dos bichos comuns, ele continua.
  - **No lugar da conta de mortes, quantas vezes aquele apex matou o jogador.**
  - *Nosso:* com um ícone próprio, uma lápide pequena, para não se confundir com a caveira dos bichos comuns, que continua sendo quantos o jogador matou. Zero fica apagado. Já existe a conta por espécie (`fell`, em `src/stats.ts`); a do rei precisa se separar da dos pinguins comuns.
  - **1 pixel de folga** entre a borda dourada e o ícone de baixo, que hoje encostam.
  - **Apex morto tem outra aparência,** bem diferente do só visto.
  - *Nosso:* morto, o quadro vira pedra escura rachada, a borda perde o ouro, e o rosto fica cinza com um fio da cor da alma ainda aceso. Se foi o jogador que o matou, a lança dele aparece cravada no quadro; se foi outro bicho, só a pedra. Sem X nos olhos. Os três estados, não visto, visto e morto, se distinguem de relance, em iPhone pequeno.
  - *Nosso:* apex que morreu sem nunca ter sido visto continua apagado, para não revelar quem era.
- **A lápide é a morte do jogador**, *decidido:* o total de quantas vezes ele morreu, que já existe nas estatísticas (`death`, em `src/stats.ts`), passa a usar a lápide.
  - *Nosso:* é o mesmo desenho em todo lugar: no total, na página dos apex e na lista de quem o matou. A caveira fica só para quem o jogador matou. Assim, lápide é sempre "morri", e caveira, sempre "matei". Reconhecível no tamanho do jogo: pedra de topo redondo, com um montinho de terra.
- **Ordem das criaturas**, *decidido:* primeiro as fracas, subindo até os predadores mais fortes, e por fim os apex.
  - *Nosso:* a força sai do próprio jogo (vida, dano, tamanho, bando e o que caça), e não de uma lista à mão: espécie nova ou mudada acha o seu lugar sozinha. A ordem é fixa dentro de uma versão. Os apex também vão do mais fraco ao mais forte, com os deuses no fim.
- **A grade dos apex fecha em 21**, *decidido:* faltavam três lugares. São os 18 de hoje, **mais o rei** (nesta versão) e **os dois deuses** (versão 9). Os deuses não mostram lugar vazio nem pista antes de encontrados.

**A lanterna lendária do rei**, *decidido*
- Ele a leva **na coxa**. É **única no mundo**, só ele tem, e **cai quando ele morre**.
- *Nosso:* ferro negro e ouro velho, com uma coroa pequena no topo e uma chama roxa e dourada, a cor da alma dele. Borda dourada na bolsa, como as peças lendárias.
- *Nosso:* ilumina mais longe que a comum, com luz mais quente, e **nunca se apaga nem se perde**: o que acontece com as lendárias vale para ela. Acende sozinha no escuro, como as outras.
- *Nosso:* equipa-se como qualquer lanterna (ver abaixo). Os outros pinguins reconhecem a luz do rei de longe e olham para ela. Não dá ordem nem amizade.
- Num mundo já começado, o rei vivo a recebe uma vez só. Se ele já morreu, ela aparece onde ficou o que era dele, ou no trono.
- Na versão 8, com as lanternas vivas, ela continua sendo única.

**O rei**, *decidido*
- Hoje parece um pinguim normal, só maior. Passa a ter **cara de apex ruim**, com uma **cicatriz no olho**, e a ser **bem mais imponente**.
- Usa um **manto vermelho grande**.
- A **voz dele é mais grave e grossa**.
- **Com o seu povo, continua bonzinho.**

*Nosso*
- Corpo de guerreiro velho: peito largo, pescoço grosso, ombros altos, cabeça baixa de quem encara, olhar duro, bico marcado. Mantém a coroa, e continua claramente um slugpenguin.
- **O manto:** de pano pesado, preso nos ombros, arrasta no chão e mexe com o passo, o vento e a queda, como o cachecol. Gola grossa e barra gasta. Não esconde a lanterna, a lança nem a pose do golpe, e não leva golpe: não conta na área de acerto.
- A cicatriz corta o olho de cima a baixo. Esse olho fica mais fechado, mas aparece. É a única exceção à regra dos olhos inteiros dos pinguins.
- Anda devagar, sem pressa, e pesa no chão. Parado, apoia a lança e vigia. Os outros abrem caminho.
- **Duro por fora, manso com os seus:** perto dos súditos, baixa a lança, inclina a cabeça e deixa os filhotes chegarem. Diante de intruso, cresce e encara. Só o corpo mostra isso: as regras dele não mudam.
- **Voz:** o mesmo "nutt" dos pinguins, da mesma gravação, bem mais grave e um pouco mais lento. Curta, para não virar rugido.
- É só desenho, jeito e som: força, vida, alcance e golpes ficam iguais. A área de acerto acompanha o que mudar no desenho. O jogador que herda a coroa não muda de corpo.
- **Não mostrar o desenho ao usuário antes de publicar: ele quer a surpresa** (decidido). Conferir em pé, andando, lutando, no cipó e com um filhote. Trocar também o rosto nas estatísticas e na alma.

**Diário dos deuses**, *decidido*
- **Sem seta.** Tocar na **página direita** avança; tocar na **esquerda** volta.
- **Ícone melhor.** O lugar dele está em "Os quatro lugares", abaixo.
- *Nosso, o ícone:* um livro antigo de verdade, reconhecível de relance no tamanho do jogo: capa escura de couro, lombada grossa, cantos de metal, um fecho, e no meio um emblema metade claro, metade escuro. A fita dourada sai por baixo. Com novidade grande, o emblema brilha de leve; aberto o diário, o livro do ícone se abre.
- *Nosso:* comparar três desenhos do ícone no tamanho real antes de escolher.
- *Nosso:* arrastar continua valendo. Na primeira e na última página, a folha só ergue o canto e cai. A fita dos dias dourados e fechar o livro têm área própria, que não vira a folha.

**Os quatro lugares no canto da tela**, *decidido*
- Da esquerda para a direita: **1 almas, 2 diário, 3 lanterna, 4 bolsa**. **A bolsa nunca sai do lugar dela**, o mais à direita, onde já está hoje.
- Tudo já tem o seu lugar previsto. Achar algo **só revela o que faltava**, sem redesenhar o resto da tela.
- **Não fica buraco:** o que já se tem encosta na bolsa, sempre nessa ordem. Com o diário e sem lanterna, o diário fica ao lado da bolsa; ao ganhar a lanterna, ela toma esse lugar, e o diário passa para o seguinte.
- *Nosso:* os quatro com o mesmo tamanho, a mesma distância e a mesma borda escura, e toques que não se sobrepõem. Antes de achado, nada indica que falta algo. Na troca de lugar, o ícone desliza, sem pular. Conferir em iPhone pequeno e grande, com todas as combinações.
- *Nosso:* a lanterna sai de dentro da bolsa aberta e passa a este lugar. Uma vez revelado, ele fica, mesmo vazio, com a sombra dela. O ícone mostra se está acesa e qual é, e um toque a tira da coxa para a mão.

**Lanterna como item**, *decidido*
- A lanterna é um **item como os outros**: pega-se, fica na mão e **pode ser guardada na bolsa**, quantas couberem.
- Com ela na mão, o **botão principal a equipa na coxa**, e ela aparece no lugar dela na tela. **Se já havia outra, substitui.**
- *Nosso:* a que sai vai para a mão, pronta para guardar, equipar de novo ou largar. Nunca cai nem some sozinha.
- *Nosso:* pegar do chão não a equipa mais sozinha. Só a da coxa ilumina; na mão, também acende; na bolsa, fica apagada.
- *Nosso:* os outros pinguins seguem a mesma regra, e a lanterna que já está na coxa num mundo começado continua lá. Testes: equipar, trocar, guardar, largar, morrer e reabrir o jogo sem perder nem duplicar nenhuma, a do rei também.

**Um toque, uma coisa só**, *decidido*
- Hoje, guardar um item na bolsa também traz a lança das costas para a mão: o botão faz duas coisas. Passa a **só guardar o item**. A lança fica nas costas, e **outro toque** a traz. Substitui a regra anterior, de ela voltar sozinha: mudar também no `CLAUDE.md` e em `docs/` ao publicar.
- *Nosso:* vale igual ao largar, dar ou acabar de comer: a mão fica vazia, e a lança só volta pelo botão. Com a mão vazia e a lança nas costas, o botão mostra o desenho de puxar a lança. Atacar com ela nas costas continua como está hoje.
- *Nosso:* conferir as almas que dependem de guardar a lança.

**Fila de itens no mesmo lugar**, *decidido*
- Com vários itens amontoados, **o que se larga vai para o fim da fila**: o toque seguinte pega o de trás, e não o mesmo de novo.
- *Nosso:* vale enquanto o jogador está ali. Pegando e largando, passa por todos, um de cada vez, e volta ao primeiro. Ao se afastar, ou com um item só, tudo volta ao normal, e o mais perto vem antes.
- *Nosso:* o item da vez aparece na frente dos outros e com um contorno leve, para se saber qual vem antes de tocar. Item recém-chegado entra pela distância. Vale também para frutas, pedaços de carne e lanternas.

**Calorias e feridas**, *decidido*
- **Sarar consome calorias**, e sem calorias ninguém se recupera.
- *Conferido no código:* a vida já funciona assim, para todos, perto e longe (`mend`, em `src/life/hunger.ts`): recuperar o corpo inteiro custa um décimo da reserva, e de barriga vazia para. **Falha:** as partes feridas, como perna e asa, saram de graça, só dependem de não estar com fome.
- *Nosso:* a parte ferida também passa a gastar, na proporção do estrago. O gasto para quando a reserva chega ao limite, sem matar ninguém de fome por sarar. Medir duas semanas de mundo, porque mexe na fome de todos.

---

# 6 Karma e mundo mais vivo

- [ ] Karma
- [ ] Dormir em abrigo, e trocar de alma só na manhã
- [ ] Menos criaturas no começo
- [ ] Primeira parte do mapa maior (detalhes na versão 9)
- [ ] O retorno das espécies extintas
- [ ] Estruturas com dono: caverna de gelo dos ursos e castelo do sem-rosto
- [ ] Menos aglomeração, mais fome e mais caça
- [ ] Menos carne em cada corpo
- [ ] Separar as dietas: carnívoros, híbridos e os que vivem de fruta e planta
- [ ] Amizade entre bonecos de neve e slugpenguins
- [ ] Cenário que reage
- [ ] Trocar o lugar onde o mundo fica guardado no aparelho (ver abaixo)

## Guardar sem bater no teto

**Nosso**
- *Medido na 5.0:* um mundo de três dias ocupa 1,1 milhão de caracteres no `localStorage`. O Safari costuma aceitar perto de 5 MB por site, e pode contar dois bytes por letra: nesse caso, já é quase metade. Cheio, o jogo deixa de guardar sem avisar.
- Antes de o mapa crescer, passar o mundo para o `IndexedDB`, comprimido, com muito mais espaço. O `localStorage` fica só com o que é pequeno.
- Trazer o mundo antigo sem perda, e conferir a nuvem, o recomeço por `ERA` e fechar o app no meio de uma gravação.

## Karma (só do jogador)

**Decidido**
- Vai até 7 e **começa em 3**: enche-se matando.

| O que acontece | Karma |
|---|---|
| Matar um predador, mesmo debilitado | ganha 1 |
| Matar um apex | vai ao máximo |
| Matar um filho da luz ou das trevas (na versão 9) | ganha 1 |
| Matar presa, pacífico ou frágil por natureza | nada |
| Morrer, seja como for, até para uma presa | perde 1 |
| Morrer com o último ponto | é o fim |

- **O karma não é reputação.** Não mede bondade nem maldade, e **só cai ao morrer**. Matar, seja quem for, amigo também, nunca tira karma. A única outra saída é o que se entrega de propósito nas portas dos deuses (versão 9).
- O karma é de **quem dá o golpe final**. Filhote e pinguim comum não dão nada.
- No fim, resta **recomeçar** ou ver o mundo como **espectador**, só nas áreas já abertas.
- Ao morrer, uma **animação do karma descendo**, inspirada em Rain World.
- Os itens continuam ficando no lugar da morte. O karma é a única consequência nova.

**Nosso**
- "Predador" é fixo por espécie (quem caça outros bichos para viver), definido num lugar só do código, depois de mudar as dietas.
- Nenhuma cabeça lê o karma.
- Aparece só ao ganhar, ao morrer, na pausa e, na versão 9, nas portas dos deuses. Sem número nem texto: um símbolo nosso, com estados fáceis de distinguir, sem copiar os de Rain World.
- Ao ganhar, a mesma animação sobe, curta, sem parar a luta; a de um apex é especial.
- Espectador não tem corpo, ninguém o percebe e ele não mexe em nada. O mundo continua andando. Pode recomeçar pela pausa, sempre com confirmação: o mundo nunca se apaga sozinho.
- Karma e fim de jogo vão no mundo guardado e na nuvem. Mundo que já existe continua, com karma 3, sem aumentar `ERA`.

## Dormir em abrigo

**Decidido**
- O jogador pode **deitar e dormir como os outros**. Num **abrigo**, dorme para passar a noite, e é ali que ele **renasce** dali em diante.
- Enquanto dorme, **o tempo passa num timelapse bem rápido**.
- **Nada impede uma criatura de vir e atacar durante o sono.** Ele acorda, e o timelapse para.
- **Basta tocar no botão de deitar** para marcar o renascer: não precisa pegar no sono nem esperar.
- **De dia também se deita, só para marcar o renascer:** o timelapse é só à noite.
- **Quem nunca marcou abrigo** renasce no território em que começou o jogo.
- Amigos não avisam do perigo: não precisa.
- **Dormir recupera as feridas, se houver calorias.** Não é um poder novo: é a recuperação natural de sempre, que parece rápida porque o tempo passa depressa.
- **O dia continua com uns 14 minutos reais** (`DAY`, em `src/world/sky.ts`), mesmo com o mapa maior.
- **Almas só se equipam e se trocam na manhã, depois de uma noite inteira de sono.** Há uma **janela** entre acordar e sair do abrigo. Assim ninguém gasta a Fênix, a descarta e põe outra no lugar.
- **Abrigo comum não tem dono.** O que tem dono são as **estruturas**, grandes, em que os seus moradores dormem em qualquer ponto de uma área larga: uma **caverna de gelo** nova, onde os ursos dormem onde quiserem, e o **castelo do reizinho** (o sem-rosto).
- O jogador **pode marcar o renascer dentro de uma estrutura com dono**, por sua conta e risco.

**Nosso**
- **A janela da manhã:** ao acordar depois da noite completa, o quadrado das almas acende e se pode escolher as três. **Fecha ao sair do abrigo**, e a escolha vale até a próxima noite dormida. No resto do dia, ele abre só para olhar.
  - Noite interrompida não conta: quem acordou com um ataque, ou se levantou antes, precisa voltar a dormir até amanhecer. Cochilo de dia também não.
  - Se um ataque vier durante a janela, ela não fecha, mas não se troca no meio da luta.
  - Alma consumida no meio do dia espera a próxima manhã para ser equipada, mesmo com lugar livre.
  - Morrer não abre a janela: acorda no abrigo com as mesmas três, e a Fênix gasta continua gasta até amanhecer.
  - Fechar o app dentro da janela a mantém aberta ao voltar.
  - Testes: fora da janela nada troca; noite interrompida não abre; sair fecha; morrer não abre.
- *Por que aqui:* anda junto com o karma. Cada morte custa caro, e escolher onde renascer vira parte da exploração.
- **Onde:** o botão de deitar aparece quando ele está num abrigo, no lugar do botão de ação. Abrigo é o que o mundo já tem de coberto e protegido, reconhecido pelo lugar, sem placa nem ícone de longe.
- **Marcar:** só o último abrigo conta. Um sinal discreto no lugar mostra que é o dele.
- **O timelapse é o mundo de verdade andando depressa,** e não um corte: céu, luz e clima correm, e os bichos da sala passam, dormem e caçam diante dele. O resto do mundo anda junto, com as mesmas regras.
- **Acorda sozinho** quando amanhece, ou quando quiser, com um toque. De dia, fica deitado em tempo normal até se levantar.
- **Acorda assustado** com golpe, barulho forte ou alguém chegando perto demais. Quem se aproxima com cuidado pode não acordá-lo a tempo. O tempo volta ao normal antes do primeiro golpe ou junto com ele, nunca depois: ninguém morre dentro do timelapse sem poder reagir.
- **Dormir gasta fome**, como em todos. De barriga vazia, nada sara. Acorda com fome, e com muita fome mal dorme.
- **As feridas durante o sono:** hoje, quem descansa já sara bem mais depressa do que andando, e uma noite inteira bem alimentado basta para fechar quase tudo. É só conferir que o timelapse aplica a mesma conta do tempo normal: a mesma vida e as mesmas calorias no fim, sem bônus nem perda. As marcas somem do corpo aos poucos, e dá para ver. Com pouca comida, sara só até onde ela der.
- **Os outros o leem dormindo** como leem qualquer um: presa fácil para o caçador.
- **Estruturas com dono:** dar morada própria a mais algumas espécies, cada uma com a sua cara. O morador dorme espalhado por ela, e não sempre no mesmo ponto. 
- **O que fica com ele:** dormir não guarda itens. Ao morrer, eles continuam ficando no lugar da morte, e o karma cai igual.
- Se o abrigo marcado estiver ocupado por algo perigoso na hora de renascer, ele acorda na saída segura mais próxima.
- **Cuidado com o desempenho:** o timelapse pede muitas contas por segundo no iPhone. Se pesar, ele fica um pouco menos rápido, e não corta o que os bichos fazem.
- Testes: marcar com um toque, de dia e de noite; de dia o tempo não corre; dormir e acordar de manhã; renascer no abrigo e, sem abrigo, no território inicial; ser atacado dormindo e poder reagir, mundo igual ao de quem ficou acordado, fome no fim, fechar o app no meio do sono.

## Menos aglomeração, mais fome e mais caça

**Decidido**
- **Menos bichos amontoados**, com o mundo ainda vivo. Referência: Rain World, num mapa menor que o dele.
- **Alvo: algo em torno de 0,5 criatura por sala na média, com bastante sala vazia**, sem número fixo. Espécie de bando continua enchendo a sala em que está. Com a regra 80/20, não se pode esbarrar em alguém a toda hora.
- **Como chegar lá:** um **mapa maior** e **menos criaturas no começo**. As novas regras de caça ajudam.
- **Nenhuma espécie é cortada.** Recusado também disfarçar: nada de esconder bichos só para o mundo parecer vazio.
- **A intenção de ter menos criaturas é ter mais caçadas** e menos criaturas de barriga cheia.
- **Cada corpo deixa um pouco menos de carne**, para uma morte não alimentar tanta gente por tanto tempo.

**Medido** (três sementes, sem jogador): o mundo começa com uns 365 bichos em 116 salas e chega a uns 475 em dois dias; salas com 8 ou mais passam de 3 para umas 17. Só 12 a 19 das 116 salas ficam vazias.
- No mundo do usuário, no quarto dia: 486 criaturas, 4,2 por sala. Ele começou com mais de 500, provavelmente por ter nascido antes da redução da partida; a mesma semente, hoje, começa com 364.
- **De onde vem a partida:** cada espécie começa com um tanto próprio, conforme as suas terras e o tamanho do bando, nunca menos de 3. São 62 espécies comuns, e a soma dá uns 330, mais os apex e os pinguins.
- **A conta do 0,5:** em 116 salas seriam 58 criaturas, menos do que as 81 espécies. Mesmo com o mapa maior, não sobraria um casal de cada.

**Nosso**
- **A conta:** partir de umas 180 criaturas, perto de metade de hoje. Com o mapa completo, de umas 200 salas, dá perto de 0,9 por sala no começo, com cerca de metade vazia. O resto do caminho até 0,5 fica com as mortes de caça e de fome.
- Cada espécie precisa de uns 3 vivos para não acabar por azar, e os solitários precisam se achar de longe num mapa maior: cheiro, chamado e memória das terras dos seus.
- **Segurar o crescimento:** hoje a população sobe uns 30% em dois dias. O limite do mundo desce junto com a partida.
- Muitas salas vazias ou com um ou dois bichos, e encontro como acontecimento. Sala cheia, só de espécie de bando ou por um motivo: água, comida, migração.
- Atacar as duas causas: o crescimento e o ajuntamento. Ninguém some nem renasce por ordem do sistema, e mundo já começado se acomoda sozinho.
- Menos carne vale para todo cadáver, também para o jogador que come dele. É um corte pequeno, ajustado pela medição, e não mexe nos materiais que a criatura deixa.
- O caçador passa mais tempo com fome e procurando, e a caçada longa, na versão 7, dá conta do resto. Na versão 7, os hostis passam a caçar também de barriga cheia.
- Medir, antes e depois: quanto tempo os caçadores passam de barriga cheia, quantas caçadas começam e terminam por dia, quantas mortes são de caça e quantas de fome.
- O sinal de sucesso é mais caçada, e não só mais bicho morrendo de fome. Se a fome crescer sozinha, a carne volta um pouco.
- O risco é a extinção, maior agora: menos bichos e menos carne, e depois mais caça, empurram para o mesmo lado. Ajustar um de cada vez e medir duas semanas, com sementes em paralelo.

## O retorno das espécies extintas

**Decidido**
- Um **evento especial ressuscita apenas espécies que já se extinguiram**. É a única exceção à regra de que ninguém renasce por ordem do sistema.
- Elas voltam com **vários bônus aleatórios**: não para virar o topo da cadeia, mas para **sobreviver, se multiplicar e se estabelecer**.

**Nosso**
- **O evento:** uma noite rara em que o céu muda no mundo inteiro, com um sinal que se aprende a reconhecer. Só pode acontecer se alguma espécie estiver extinta há alguns dias, e nunca é certo quando vem.
- **Uma espécie por vez**, sorteada entre as extintas. Voltam uns poucos, com pelo menos um casal, juntos, numa das suas terras e longe de quem os caçaria. Ninguém aparece diante do jogador de uma vez: eles despertam do chão, da água ou de ninhos antigos.
- **Os bônus** são dois ou três, sorteados: pele mais dura, passo mais leve, menos fome, mais filhotes, cura mais rápida, olfato melhor, mais união, resistência ao frio. Nunca mais dano nem tamanho de predador maior.
- **Passam para os filhotes** e enfraquecem a cada geração, até a espécie voltar ao normal já estabelecida.
- **Vê-se no corpo:** um tom ou detalhe diferente nos que voltaram, que some com as gerações. Os outros bichos os tratam como sempre.
- **Não vale para apex nem para o esquadrão negro**, que morrem de vez. Para os slugpenguins vale, como para qualquer espécie, mas sem trazer de volta o rei.
- Sem truque: se a espécie se extinguir de novo, volta para a lista.
- No diário, em amarelo.
- Testes: só volta quem está extinto; nunca apex; os bônus somem com as gerações; em duas semanas de mundo, a maioria das que voltam se firma sem tomar o lugar das outras.

## Comida

**Decidido**
- **Nem todo bicho come carne:** alguns passam a comer e procurar fruta, com um pouco mais de fruta no mundo.
- O boneco de neve só come fruta.
- **Bicho muito carnívoro não come fruta:** dragões que caçam, todos os apex e as criaturas canibais. Só as **híbridas**, como os slugpenguins, comem carne e fruta.

**Nosso**
- **Três dietas, e cada espécie em uma só:**
  - **Carnívoros:** carne, peixe ou os dois. Não comem fruta nem morrendo de fome, não a colhem, não a guardam e não aceitam uma de presente. Precisam caçar ou achar cadáver.
  - **Híbridos:** comem de tudo. São poucos, e aguentam melhor os dias ruins.
  - **De fruta e planta:** não comem carne nenhuma. Procuram pés, lembram deles, disputam e defendem.
  - À parte, os raros que vivem de pedra ou de luz continuam assim.
- **O rei dos pinguins é a exceção entre os apex:** é um slugpenguin, e come como os seus.
- Os dragões que já hoje vivem só de planta continuam com a dieta deles. A regra é para os que caçam.
- **Dá para perceber de fora:** dentes, garras e olhos de um lado; bico, lábio e barriga do outro. O carnívoro cheira a fruta e vira a cara.
- **Oferecer comida** segue a dieta: quem quer a confiança de um carnívoro precisa levar carne.
- A separação, espécie por espécie, está em `docs/segredos.md`. Ao refazer, conferir com a regra 80/20 da versão 7.
- **Cuidado:** quem perde a fruta perde a saída de emergência. Medir duas semanas de mundo, e espalhar mais pés para os que só vivem dela.
- Escolher quem combina pelo corpo e pelo jeito. Alguns lembram do pé, disputam e defendem. Quais mudaram não se conta ao usuário.
- Precisa haver fruta onde o boneco de neve mora. O aumento não pode deixar o jogo fácil. Apex não muda de dieta.

## Bonecos de neve e slugpenguins

**Decidido**
- São **melhores amigos**, de verdade. O rei chega a defender os que estão em perigo.

**Nosso**
- Procuram-se, cumprimentam-se, descansam e brincam juntos, dividem comida e sentem a morte um do outro. Nunca se caçam nem se atacam, e um defende o outro.
- Vale para o jogador como para qualquer pinguim. Quem os ataca perde a amizade daquele grupo.

## Cenário que reage

**Decidido**
- **Pegadas** na neve, na lama e na areia.
- **Marcas** de garra, lança, fogo e laser depois das lutas.
- **Plantas que se fecham** quando alguém chega (já desenhadas, falta ligar).
- **Mato que balança** quando alguém passa.
- **Lugares que mudam** com o clima e o tempo.
- Mais detalhes de personalidade no mundo.
- Caçador não segue pegada.

**Nosso**
- Cada pegada tem a forma e o peso do bicho, e cada marca fica onde o golpe pegou. Nada de sangue.
- Somem com o tempo; chuva, vento e neve apagam antes. Nenhum bicho as lê.
- Sala em que houve luta longe do jogador mostra marcas dela.
- Poças, água congelada, neve que acumula e derrete, terra rachada, flores de uma hora certa: só visual, sem mexer no terreno.
- Limite de marcas por sala, para o iPhone não perder fluidez nem o mundo guardado inchar.

---

# 7 Caçadas e apex

- [ ] Luta lendária: o cérebro dos apex
- [ ] De 2 a 3 habilidades especiais para cada apex
- [ ] As três almas que caem do céu: caçador de dragões, caçador e predador
- [ ] O corpo do apex vira paisagem
- [ ] Aura mais impactante
- [ ] Trilha de combate de cada apex
- [ ] Virar o dono: herdar o terreno e os servos de um apex
- [ ] Hostis que caçam até sem fome, apex e predadores
- [ ] Calorias que gastam mais rápido, para todos
- [ ] Jogo mais difícil: a regra 80/20
- [ ] Sistema de perseguição: caçadas e brigas que não acabam à toa

*Nosso:* vem logo depois da versão 6, porque a caçada longa precisa do mundo já com menos bichos e menos carne, e mexer em tudo de uma vez esconderia a causa de uma extinção.

## Luta lendária: o cérebro dos apex

**Decidido**
- A luta com um apex deve ser **lendária**, e não só um inimigo com muito dano e muita vida.
- O cérebro deles é **especial**. São inteligentes: **adaptam-se, desviam, calculam, têm estratégia e sabem o que está acontecendo.** Por isso são super predadores.

**Nosso**
- **Aprende durante a luta.** Nota o que o adversário repete (sempre pelo mesmo lado, sempre o arremesso, sempre o bote) e passa a responder a isso. Mudar de jeito volta a surpreendê-lo. É a esperteza dele, igual contra qualquer um: **nunca uma resposta pronta para cada alma** (decisão do usuário).
- **Desvia de propósito:** lê a lança armada, sai da linha do arremesso, recua do alcance do espeto e entra quando o adversário acabou de errar. Não desvia de tudo: cansa, e quem finge ou muda o tempo o engana.
- **Calcula:** mede distância, vida que mostra o outro, cansaço, chão e saídas. Escolhe o golpe pelo que pode render, e não por sorteio.
- **Usa o lugar:** corta a fuga, empurra para água, beira ou canto, toma o alto, espera na boca do túnel, apaga a vantagem de quem se esconde.
- **Tem plano e troca de plano.** Começa estudando, aperta quando vê abertura, recua para se recompor e volta. Ferido ou com uma parte quebrada, luta de outro jeito, e não só com mais raiva.
- **Tenta enganar:** finge ir embora, ameaça e não golpeia, deixa um caminho aberto de propósito. O aviso do golpe de verdade continua valendo e nunca mente.
- **Entende o que há em volta:** foge de ser cercado, separa o mais fraco do grupo, larga a luta se algo pior chega, aproveita a briga dos outros.
- **Lembra.** Quem o enfrentou e escapou é reconhecido, e ele volta já sabendo o que aquele costuma fazer.
- **Cada apex pensa do seu jeito:** um é paciente, outro é caçador de emboscada, outro joga com o terreno. Dois deles nunca podem parecer o mesmo.
- **Limites, para ser justo:** só decide pelo que percebe, como todos; não lê botão nem o que o outro tem por dentro; reage com um atraso de bicho, não de máquina; e não sabe quem é o jogador. Luta assim contra qualquer um.
- Os golpes, o dano e a vida não sobem por causa disso: o que fica mais difícil é a cabeça.
- Funciona longe também, de forma simples: o apex esperto ganha mais brigas, escapa melhor e morre menos à toa. Medir o efeito no mundo.
- Testes: repetir o mesmo golpe rende cada vez menos; variar volta a render; ele desvia de parte dos arremessos, nunca de todos; dois apex diferentes agem diferente na mesma situação.

## Habilidades especiais dos apex

**Decidido**
- Cada apex ganha **de 2 a 3 habilidades especiais, além dos ataques de hoje**.
- **Cada habilidade tem a sua própria espera**, para não virar spam.
- **O cérebro novo sabe quando e como usar cada uma.**

**Nosso**
- **Vale para todos os apex**, o rei dos pinguins também, e os dois deuses têm as deles, na versão 9.
- **Só dele:** nasce do corpo, do lugar e da história de cada um. Duas que se descrevem com a mesma frase não servem, e no máximo uma por apex é só dano.
- **Cada uma com um papel:** abrir a luta, fechar a fuga, virar o jogo quando está perdendo, mudar o lugar da briga, castigar quem repete o mesmo gesto. Pelo menos uma muda o lugar ou o ritmo da luta.
- **Parentes da alma:** uma delas lembra a habilidade que a alma dele dá, como uma pista de quem ele é. Sem ser igual.
- **Espera:** de uns 12 a 40 segundos, maior para a mais forte, e um intervalo curto entre duas quaisquer. Nunca as três em seguida. A espera não aparece na tela, mas o corpo mostra quando ele está gasto.
- **Quando usar:** o cérebro pesa distância, terreno, ferida, cansaço, quantos são os inimigos e o que já funcionou. Guarda a melhor para a hora certa, e não a solta só porque está pronta. Pode errar, e errar custa: fica exposto.
- **Aviso:** cada uma tem uma pose própria, inteira desde o começo, e sempre há um jeito de escapar. Um acerto sozinho não mata quem está de vida cheia.
- **Não é resposta às almas:** nenhuma é feita para anular uma alma do jogador.
- **Vale contra qualquer um:** outro apex, caçador ou bando, perto e longe do jogador. Longe, entra na conta simplificada da briga, com a mesma espera.
- Parte quebrada pode tirar ou mudar uma habilidade. Quem é calmo só as usa se for atacado.
- **Surpresa:** quais são fica só em `docs/segredos.md`. Não contar ao usuário.
- **Cuidado:** apex mais fortes matam mais. Medir duas semanas de mundo, para não acabarem uns com os outros nem com as espécies em volta. Conferir cada habilidade dentro de sala apertada, na água e com a sala cheia no iPhone.

## O corpo do apex vira paisagem

**Decidido**
- O apex morto **não some: vira um marco permanente** do lugar onde caiu, com ossos, terra, musgo, plantas crescendo e **bichos morando ali**. Inspirado em Shadow of the Colossus.
- **Cada um reage de um jeito:** um perde a cor, de outro ficam só os ossos, e assim por diante.

**Nosso**
- **Aos poucos, em etapas,** ao longo de alguns dias do mundo: o corpo recém-caído, o que o tempo faz com ele, e o marco pronto. Ao voltar, o jogador vê a diferença.
- **O fim de cada um nasce do que ele era:** pedra, gelo, brasa que esfria, madeira que brota, ossos limpos, cristal. Dois nunca acabam iguais. Quais são os fins é surpresa: só em `docs/segredos.md`.
- **Continua sendo comida** enquanto há carne, com as regras de hoje. Quem o come deixa marcas, e o que sobra é o marco.
- **Cadáver não se mexe** (regra de hoje): muda a cor e o que cresce nele, nunca a pose. O marco nasce exatamente de como ele caiu.
- **Quem morre na água ou no ar:** o marco se forma onde o corpo assentou, no fundo ou boiando, como parte do lugar.
- **Vira lugar de verdade:** sombra, esconderijo, toca para os pequenos, planta que dá fruta. Os bichos o escolhem pelas regras de sempre, e nada nasce ali por ordem do sistema.
- **Nunca fecha um caminho:** não é chão nem parede, a menos que se confira que a sala continua passável para todos. Não tapa boca de túnel, passagem nem item caído.
- **Vale para qualquer morte de apex,** por jogador, bicho ou fome, perto ou longe. Vale também para o rei e, na versão 9, para os dois deuses.
- Aparece no mapa, na sala dele, só depois de visto. A região do Apex Predator (versão 9) usa os mesmos marcos.
- **Guardar:** só quem, onde, a pose e o dia da morte; o resto se calcula. Testes: fechar e abrir o jogo em cada etapa, duas mortes na mesma sala e a sala cheia no iPhone.

## Almas que caem do céu

**Decidido**
- **Alma de caçador de dragões:** ao matar todos os dragões, tirando os apex.
- **Alma de caçador:** ao matar todos os predadores, tirando os apex.
- **Alma de predador:** ao matar todas as criaturas do jogo, tirando os apex.
- **"Todos" é pelo menos um de cada espécie**, e não acabar com os vivos.
- No último que faltava, **uma animação no céu, e a alma cai dele**.
- A quarta, a de **Apex Predator**, está na versão 9.

**Nosso**
- Conta só o que o jogador matou, e vale o que já matou antes naquele mundo. Espécie que se extinguiu sem ele ter matado uma não pode travar a conquista para sempre: ela deixa de ser exigida até voltar.
- **Ocupam lugar entre as três ativas**, como as dos apex, e seguem a mesma régua: fortes em qualquer luta, únicas, sem limite inventado. O que fazem é surpresa, só em `docs/segredos.md`.
- **O céu:** a luz da sala muda, as nuvens se abrem, um rastro da cor da alma corta o céu e cai perto do jogador. Os bichos em volta param e olham. Uns 6 segundos, sem tirar o controle nem encobrir um golpe. Dentro de caverna, a luz desce por uma fresta ou pela água. Cada uma tem a sua cor e o seu desenho no céu.
- A alma espera por ele: ninguém a leva, e não se perde ao fechar o jogo.
- Nas estatísticas, um sinal discreto mostra quem já foi morto. Nada anuncia que existe uma recompensa nem quanto falta.
- **Choca com o esquadrão negro de propósito** (versão 8): ele persegue quem mata demais. O karma não pune: matar nunca o faz cair. Amigos, súditos e bichos mansos também contam como criaturas, e essa é a escolha difícil da alma de predador.
- O dragão manso também é dragão. Testes: cada alma cai uma vez só por mundo, na sala certa, mesmo matando o último dentro da água ou num túnel.

## Aura mais impactante

**Decidido**
- A aura dos apex precisa **impressionar**. A de hoje é só um contorno, sem graça. Substitui a decisão anterior, de aura leve.

**Nosso**
- **Energia viva em volta do corpo**, na cor da alma: línguas que sobem e se desfazem, mais altas nas costas e na cabeça, e um clarão suave que tinge o chão e as paredes perto dele.
- **Cada apex tem a sua**, conforme o que ele é: brasa que sobe, névoa que escorre, faíscas, cristais de gelo, sombra que goteja. Dá para saber quem é só por ela, antes de vê-lo inteiro.
- **Mexe com o lugar:** poeira e folhas se agitam por onde ele passa, e no escuro o clarão chega antes dele.
- **Acompanha a vida dele:** dormindo, baixa e lenta; ferido, falha e treme; incapacitado, quase se apaga; morto, recolhe-se na alma. É mais um sinal do corpo, sem barra.
- **Continua sem avisar golpe:** não cresce, não pisca e não muda quando ele vai atacar. A pose é o único aviso, e a aura nunca a encobre.
- A do deus da luz e a do deus das trevas são as maiores do jogo (versão 9).
- Em pixel art, na mesma grade, sem borrão. Fica atrás do corpo, para o desenho continuar nítido.
- Não muda a área de acerto.
- **Cuidado:** num apex enorme, pode pesar no iPhone. Conferir em aparelho de verdade.

## Trilha de combate dos apex

**Decidido**
- Cada apex tem a **sua trilha sonora de combate, bem discreta**. A dos dois deuses é **mais épica** (versão 9).
- **Nada inventado:** as músicas saem de uma biblioteca pronta.

**Nosso**
- **De onde:** só músicas **CC0**, de bibliotecas como o OpenGameArt, com autor, endereço e licença em `src/sfx/CREDITOS.md`. Conferir a licença na página de cada uma. Nada sintetizado nem gerado por IA.
- **Discreta de verdade:** baixa, por baixo dos sons do mundo. Passos, vozes e pancadas se ouvem sempre por cima, e ela abaixa um pouco a cada golpe.
- **Combina com quem é:** pesada e lenta para os gigantes, tensa e rápida para os caçadores, quase só um som grave para quem vem do escuro. Um mesmo autor ou estilo, para parecerem do mesmo jogo.
- **Quando toca:** só quando a briga com o apex é com o jogador. Entra aos poucos, sai aos poucos quando um dos dois desiste, cai ou some, e não recomeça do zero se a luta volta logo. Ver um apex ao longe não toca nada.
- **Não denuncia nada:** não muda na hora do golpe, e não avisa de um apex que o jogador ainda não viu.
- Os bichos não a ouvem: é só para quem joga.
- Com dois apex ao mesmo tempo, fica a do que está mais perto.
- **Os deuses:** música maior, que cresce em partes conforme a luta avança, e silêncio antes da entrada deles. Uma clara e solene, a outra escura e pesada.
- **No iPhone:** trechos curtos que se repetem sem emenda audível, comprimidos e baixados só quando preciso, para o jogo não ficar pesado. Obedece ao controle de som do jogo e ao canal que o iPhone às vezes perde.
- Os dois deuses ganham as suas na versão 9.
- O agente não ouve: escolhe por descrição e medida. Por isso, pedir ao usuário que as aprove de ouvido, sem dizer de qual apex é cada uma.

## Virar o dono

**Decidido**
- Quem **mata o apex e consome a sua alma** herda o que era dele: **se ele tem um terreno ou servos, o jogador vira o dono**. Por exemplo, matar o rei sem rosto e ficar com o castelo.
- É a mesma ideia do **novo rei**, da versão 5, estendida aos apex que têm terra ou quem os sirva.

**Nosso**
- **Só ao consumir a alma.** Matar e largar a alma deixa o lugar sem dono, e outro bicho forte pode tomá-lo.
- **O terreno:** os moradores param de expulsá-lo e o tratam como dono. Ele dorme em qualquer ponto de lá e marca ali o renascer. Não vira lugar seguro: quem é de fora ainda entra, e um rival pode vir disputar.
- **Os servos:** passam a respeitá-lo, abrem caminho e o defendem dentro do terreno. Não são tropa: têm cabeça própria, ninguém recebe ordens, e quem é maltratado vai embora.
- Cada apex dá uma coisa ou outra, as duas ou nenhuma, conforme a vida que levava. O que cada um deixa, o jogador descobre.
- **Ninguém lê o que o outro tem por dentro:** os moradores reconhecem o novo dono por um sinal que se vê ou se cheira, que a alma deixa nele. Vale também para o novo rei. Visto de longe, outros apex podem tomá-lo por rival.
- O terreno continua dele depois de morrer, e só acaba no mundo novo.
- Só vale para o jogador, como as almas.

## Jogo mais difícil: a regra 80/20

**Decidido**
- O jogo fica **mais difícil**. **80% das criaturas predam os slugpenguins**; os outros **20% são aliados ou parecidos** com eles.
- **Os dragões são os predadores naturais dos pinguins: hostilidade máxima.** A exceção seria uma espécie que sirva de montaria, se houver. **Não contar ao usuário** se há, nem qual.
- **Os slugpenguins podem se extinguir**, naturalmente, como qualquer espécie. Nada os salva por ordem do sistema.

**Medido:** hoje, 47 das 81 espécies veem o slugpenguin como presa, 58%. Muitas quase não tentam, pela fome ou pela distância.

**Nosso**
- Conta por **espécie**, e a meta é perto de 65 de 81. As criaturas das próximas versões entram na mesma conta. Filhos da luz e das trevas ficam de fora, com a regra deles.
- **Predar é caçar de verdade:** ver, perseguir, atacar e comer. Quem só se defende ou ameaça não conta.
- **Dragão contra pinguim:** entre as presas à vista, prefere o pinguim, mesmo sem fome, e vai mais longe atrás dele. Aviso ou submissão não o convencem. O Alpha Dragon também.
- **Os pinguins respondem à altura:** reconhecem qualquer dragão de longe, dão o alarme, e os filhotes correm para dentro. Sozinhos, fogem; em bando, podem enfrentar.
- Vale entre as espécies, e não contra o jogador. Cada dragão mantém o seu jeito de caçar, a sua hora e o aviso do golpe.
- Conferir que eles não acampam na vila, nem acabam com os pinguins sozinhos: são os primeiros a medir.
- Umas 18 espécies mudam de lado. Primeiro as que já comem um pouco de carne, depois as que combinam com emboscada, bando ou veneno. Espécie pequena preda em bando, ou só quem está ferido, sozinho ou dormindo.
- As mansas, montarias e amigas ficam entre os 20%. Espécie que já é amiga do jogador num mundo começado não vira inimiga do nada: amizade feita continua valendo.
- Vale para **todos os slugpenguins**, e não para o jogador: nenhuma cabeça sabe quem é ele. Ele sente porque é um deles.
- **Quem segura a extinção:** o rei defende a vila, e o esquadrão negro (versão 8) defende os mais fracos, pinguins também. Nenhum deles tem filhotes, e eles não estão em todo lugar: quem mantém a espécie viva são os casais da vila.
- **Risco: acabar com os pinguins cedo demais.** Entre a versão 7 e a 8 ainda não há esquadrão. Eles precisam de resposta: andar mais em bando, vigias, fugir para a vila, defender-se com a lança. Medir duas semanas: a vila deve aguentar na maioria dos mundos, e cair só em alguns.
- Mudar a dieta muda o equilíbrio inteiro: fazer em partes, e não junto com o aumento de fome.
- Quais espécies mudaram é descoberta do jogador: contar só por cima.

## Hostis caçam até sem fome

**Decidido**
- As vezes em que o usuário viu apex, eles não estavam caçando. **A maioria dos apex é feita para ser hostil, e quem é hostil caça até sem fome**, tanto predador comum quanto apex.
- **As calorias gastam mais rápido**, para mais criaturas ficarem com fome e caçarem mais. Antes era um leve aumento; agora é para se sentir.

**Medido** (três sementes, no segundo dia de mundo, longe do jogador)
- Apex: de metade a dois terços do tempo dormindo, perto da metade do tempo de barriga cheia, e de 0,1% a 3% caçando.
- Predadores comuns mais ferozes: cerca de 1% do tempo caçando. Passam muito mais tempo passeando e avisando do que atacando.

**Por que não caçam hoje**
- Caçar nasce quase só da fome. Sem ela, só uma presa ferida ou dormindo chama atenção (`want`, em `src/life/mind.ts`).
- O apex come muito de uma vez, fica cheio por muito tempo e dorme. Com poucas presas à vista, não tem o que o acorde.

**Nosso**
- **Hostilidade** é um traço da espécie, à parte da fome e variando um pouco de um indivíduo para outro. Nem todo apex é hostil: os pacíficos continuam pacíficos, e o usuário descobre jogando quais são.
- O hostil sai para procurar alguém, patrulha o seu território e persegue quem invade ou quem lhe parece presa. Com fome, é pior.
- Sem fome, ele mata e não come: ninguém come de barriga cheia. O corpo fica para os outros, e pode atrair quem está com fome.
- Dorme menos e acorda com mais facilidade, com barulho, cheiro ou alguém entrando na sua sala. Continua tendo a sua hora, para haver momentos de atravessar com cuidado.
- **Não é raiva cega:** ainda poupa os da sua espécie, os amigos e os filhotes dos seus, mede se vale o risco, cansa e larga pelos motivos da caçada longa. Entre dois hostis fortes, medir forças continua vindo antes da briga.
- Vale para todos igual: caça quem estiver por perto, e não o jogador em especial.
- A fome mais rápida vale para todos, também para o jogador. Ajustar depois do corte de carne da versão 6, e nunca os dois juntos, para saber o efeito de cada um.
- **Risco alto de extinção:** matar sem comer tira presas do mundo e não alimenta ninguém. Medir duas semanas; se faltar presa, o hostil sem fome passa a expulsar mais e matar menos.
- Testes: o hostil de barriga cheia procura e ataca; o pacífico não; ninguém ataca os seus; o mesmo perto e longe; e quem anda com cuidado consegue passar por um apex dormindo.

## Sistema de perseguição

**Decidido**
- Hoje os predadores desistem muito rápido. Eles devem **caçar como em Rain World**, seguindo a presa de uma sala para outra.
- Hoje **todo mundo desiste fácil, de caça e de briga**. Falta um sistema de perseguição, com **insistência**.
- A presa pode **despistar**: sair da vista, subir, entrar em túnel, nadar, ficar quieta no escuro ou largar comida. Mas isso só atrasa o caçador, e não o faz esquecer na hora.

**Por que desistem hoje**
- O interesse (`bored`, em `src/life/mind.ts`) se gasta em poucos segundos de perseguição, e também a cada caminho que falha.
- Só passa de sala quem viu por onde a presa saiu, e ainda assim por sorteio (`lost`).
- Do outro lado, a caça recomeça do zero: se não vê a presa logo, esquece.

**Nosso**
- A caçada vira um **compromisso**: o caçador guarda quem persegue, onde o viu por último e para onde ele ia, e isso vale por várias salas, não só na primeira porta.
- **Vale para briga também:** quem entrou numa luta de verdade vai atrás de quem foge, guarda a raiva e pode retomá-la quando o reencontrar. Hoje a luta acaba assim que um dos dois se afasta.
- Perdeu de vista, **procura**: vai até o último lugar, fareja, olha em volta, escuta, confere esconderijos e saídas. Só depois de procurar é que larga.
- Segue pelo que percebe: visão, barulho e cheiro. **Pegada não:** caçador seguir pegada foi recusado pelo usuário.
- **Cada espécie caça do seu jeito:** quem corre cansa e volta a alcançar; quem espreita segue de longe e espera; bando cerca e corta o caminho; quem é preso ao seu território para na divisa.
- O quanto insiste depende da fome, do temperamento, de quanto já feriu a presa e do que já gastou nela. Presa ferida vale mais insistência.
- **Desistir continua existindo, com motivo que se vê:** cansaço, ferida, presa num lugar aonde não chega, rival mais forte, filhote em perigo ou comida mais fácil no caminho.
- Cada jeito de despistar engana um sentido diferente, e o caçador usa os outros: túnel e altura param quem não passa, água corta o cheiro, escuro esconde de quem só vê. Um só raramente basta; dois ou três, sim.
- Vale igual entre os bichos e contra o jogador: nenhuma cabeça sabe quem ele é. Ao entrar numa sala fugindo, o caçador chega alguns instantes depois, pela mesma porta, sem surgir de repente.
- Funciona perto (`Stage`) e longe (`Field`), e uma caçada pode passar de um para o outro no meio.
- **Cuidado, já testado:** fazer quem tem fome caçar muito mais extinguia várias espécies em poucos dias. A caçada deve ficar mais longa, e não só mais frequente.
- **Riscos:** mais mortes podem extinguir espécies, e o jogador pode nunca ter descanso. Medir duas semanas de mundo, antes e depois, junto com a mudança da aglomeração.
- Testes: seguir por três salas ou mais, procurar antes de largar, desistir por cada motivo, o mesmo perto e longe, e presa que consegue despistar.

---

# 8 Segredos, trocas e lanternas vivas

- [ ] Segredos, quebra-cabeças e portas
- [ ] Salas secretas
- [ ] Ruínas com vestígios
- [ ] Criaturas curiosas
- [ ] Trocas
- [ ] Lanternas vivas
- [ ] Incapacitação
- [ ] O esquadrão negro

## Portas e salas secretas

**Decidido**
- **Segredos, quebra-cabeças e portas** que se abrem com itens específicos. **Não existe chave:** a porta pede algo que o jogador já leva, usado de outro jeito. Por exemplo, uma lança de certo material, uma alma, a lanterna acesa ou uma fruta.
- Atrás delas: **lanças e materiais lendários, apex que dominam o lugar, ninhos** e outras descobertas.

**Nosso**
- **A porta mostra o que pede pelo desenho**, sem texto nem ícone na tela: um encaixe com a forma de uma ponta, um relevo com o rosto de um apex, uma planta que reage à luz, uma boca de pedra com restos de fruta.
- Cada porta é um pequeno quebra-cabeça do lugar, e duas nunca se resolvem igual. Errar não castiga nem gasta o item.
- **O que se perde ao abrir:** comida, sim. Lança, lanterna e material lendário, nunca. A alma só precisa ter sido consumida: não se gasta.
- Uma porta aberta fica aberta, no mundo guardado. Nenhuma prende quem entrou, e nenhuma fecha um caminho necessário.
- **Criaturas também podem abrir algumas sem querer:** um bicho de luz que passa, uma fruta que cai. Ninguém é especial.
- **Lendários atrás de portas são poucos.** O caminho principal continua sendo matar o apex, e cada peça segue única no mundo.
- **Não há apex novo atrás das portas** (decidido): quem aparece ali são os que já existem, **redistribuídos**. As regiões novas e as secretas revelam apex que as dominam, e nenhum fica muito perto do outro no mapa.
- Apex fechado não pode morrer de fome nem encher a sala de cadáveres. Ele dorme fundo até a porta se abrir, e então acorda e vive como todos, podendo sair.
- Quais são, onde ficam e como se abrem é descoberta: escrever só nas páginas de segredos.

## Ruínas e criaturas curiosas

**Decidido**
- **Ruínas com vestígios** do que aconteceu.
- **Criaturas curiosas** investigando o que foi abandonado (pedido na lista da 3.0).

**Nosso**
- As ruínas contam tudo pelo cenário, sem texto. Algumas dão a pista de uma porta.

## Trocas

**Decidido**
- **Trocas com algumas espécies**, sistema completo. **Os pinguins entram**, e o esquadrão negro também.
- **Sem menu:** larga-se o item diante da criatura. Ela cheira, avalia e deixa algo no lugar, ou recusa. **Quem gosta do jogador troca melhor.**

**Nosso**
- Ela só dá o que tem de verdade, na bolsa, na mão ou guardado no ninho. Nada surge do nada.
- Cada espécie dá valor a coisas diferentes, conforme a vida que leva, e quem está com fome aceita pior negócio por comida.
- Recusa se vê no corpo: empurra o item de volta ou vira as costas. Não gostou da oferta, o jogador pega o seu de volta.
- Pegar o que ela deixou e também o que se ofereceu é roubo: ela lembra, e quem viu também.
- Os bichos trocam entre si do mesmo jeito, perto e longe do jogador.
- Espécies que trocam são descoberta do jogador: escrever só nas páginas de segredos.

## Lanternas vivas

**Decidido**
- De **5 a 10 variações**, que ocupam o lugar da lanterna.
- **Conquista-se como amizade:** achar, alimentar e ganhar a confiança. Conquistada, ela **vem como item**.

**Nosso**
- Como item, vai presa na coxa, no lugar da lanterna, e pode ser largada, guardada ou dada, como ela. Continua viva: olha em volta, reage ao perigo e reconhece o dono.
- Sete variações, cada uma com a sua luz e o seu jeito.
- Largada, não foge: fica por perto. Ao morrer o dono, espera junto do corpo.
- Come pouco. Com muita fome, a luz enfraquece, mas ela não morre presa ao dono.
- Trocar de lanterna deixa a outra no chão: só há um lugar.

## Incapacitação

**Decidido**
- Uma **pré-morte**: em vez de morrer na hora, o derrotado fica **deitado, se arrastando**.
- **Recupera-se sozinho** depois de 30 a 60 segundos. **Alguém da mesma espécie pode ajudar** a levantar mais rápido.
- **Qualquer dano num incapacitado, por menor que seja, mata.** Só então caem a carne e os itens.
- Chega junto com o esquadrão negro, que prefere incapacitar a matar.
- **Os apex e os dois deuses também caem antes de morrer.** O golpe final é uma escolha: matar e ficar com a alma, ou poupar. Quem demora vê o apex se levantar.
- **Poupar não cria laço nem dívida:** os apex são hostis na maioria, e quem foi poupado ataca de novo assim que vir o jogador.

**Nosso**
- **Vale para todos os bichos,** como toda regra do jogo, perto e longe do jogador. Quem caça para comer termina o serviço; quem só se defendia costuma ir embora.
- **O tempo depende do corpo:** 30 s para os pequenos, 60 s para os grandes. Com ajuda, cai para menos da metade, e quem ajuda fica parado e exposto.
- **No chão:** arrasta-se devagar, sem atacar, pular, comer nem trocar de item, e pode procurar um canto ou entrar num túnel. Arrastar-se não machuca.
- **Levanta fraco**, com pouca vida e mancando. Derrubado de novo logo em seguida, morre direto, para a luta não se repetir sem fim.
- **Não passa por ela quem morre de fome, frio, afogado, na lava ou engolido.** Quem é derrubado dentro d'água boia, e quem voa cai.
- **O golpe que derruba não é o mesmo que mata:** um golpe que acerta várias vezes, ou o veneno que continua, não pode matar antes de o derrubado ter uma chance.
- **Apex no chão:** 60 s, como os grandes. Arrasta-se para o seu canto, ainda assusta e mantém a aura, mas não golpeia. Quem o serve pode vir em seu socorro. Alma, peças lendárias e karma só saem quando ele morre, e quem dá o golpe final fica com a morte.
- Levantou, volta fraco e segue as regras de todos: derrubado de novo logo depois, morre direto.
- **Ser derrubado não custa karma ao jogador** (decidido): só morrer de verdade.
- **Karma e barra de luz e trevas:** conta quem mata, e não quem derruba. Derrubar e ir embora não dá nada.
- **Filhotes e fracos** derrubados chamam os seus. Cada espécie ajuda do seu jeito, e algumas não ajudam ninguém.
- Vê-se no corpo e no jeito de se arrastar, nunca confundido com cadáver, sono ou submissão. Sem barra nem relógio na tela.
- **A tela do jogador** escurece um pouco nas beiradas e clareia conforme ele se recupera.
- **Cuidado:** menos gente morre, e a comida dos carniceiros diminui. Medir duas semanas de mundo e ajustar junto com a fome e a carne da versão 6. Brigas entre iguais continuam terminando em morte na maioria das vezes.
- Testes: recuperar sozinho e com ajuda; o menor dano mata; itens e carne só caem na morte; fechar o app no chão e voltar; longe e perto dão o mesmo resultado.

## O esquadrão negro

**Decidido**
- **Quatro slugpenguins todos pretos**, um grupo especial, cada um com a sua **personalidade**. Chamam-se **Iso, Apollo, Ash e Octane**.
- **Missão:** defender o mais fraco do mais forte e ajudar as criaturas mais necessitadas. São um **equilíbrio do ecossistema**: ferem predadores e impedem a morte das espécies mais fracas.
- **Não entram em conflito com pinguins que caçam para sobreviver.**
- Andam pelo mapa em bando e **morrem uns pelos outros**.
- São tão fortes quanto os predadores comuns, muito ágeis, inteligentes e técnicos.
- **Cada um luta num estilo, e os quatro se completam.** São entrosados, e raramente se acertam sem querer.
- **Evitam qualquer briga com um apex:** sabem que poderiam ganhar, mas que teriam baixas.
- Aceitam **trocas**, e oferecem principalmente **equipamento**, que é a especialidade deles.
- **Quem mata demais vira alvo:** passou de uma quantidade considerável de mortes, eles perseguem até **incapacitar**, e aí param.
- **Preferem incapacitar a matar**, seja quem for.
- **Com o jogador, cada um na sua.** Não viram companheiros de missão, mas podem se seguir por amizade, como outras criaturas, com um **vínculo especial** por serem da mesma espécie.
- **Evitam os filhos das trevas**, como evitam os apex.
- **Quem morre não nasce de novo.**
- **A morte de cada um vai para o diário marcada de amarelo**, que é a cor dos grandes eventos. O diário já faz isso com os de hoje (`rare`, em `src/world/chronicle.ts`): falta incluir os quatro.
- Quem está com a **alma das trevas ativa** é julgado uma ameaça ao mundo, e eles atacam (vale a partir da versão 9). Com ela adormecida, não.

**Nosso**
- **Desenho:** o slugpenguin aprovado, sem redesenhar, com o corpo, as patas e o cachecol em tons de preto. Os olhos brancos continuam, e cada um se reconhece por um detalhe discreto e pela lança.
- **Os quatro estilos:**
  - **Apollo**, calmo e protetor, segura a frente, com lança pesada e paciência, e fica entre o predador e a vítima;
  - **Octane**, inquieto e ousado, é o mais veloz, entra e sai com o bote e chama a atenção;
  - **Iso**, calado e solitário, fica longe, arremessa e escolhe a hora;
  - **Ash**, frio na luta e cuidadoso com os feridos, cerca por trás, fecha a fuga e socorre quem caiu.
- **Trabalham juntos:** revezam o ataque, não entram na linha da lança do outro, cobrem quem recua e mudam o plano quando um está ferido. Com um a menos, lutam de outro jeito e guardam luto.
- **Protegem sem exterminar:** ferem e espantam, e no máximo incapacitam. Só matam quem insiste depois de já ter sido derrubado, ou quem está com a alma das trevas ativa. Ninguém pode morrer de fome por causa deles: deixam em paz quem caça para comer uma espécie que tem de sobra, e entram quando a presa é de uma espécie rara por ali, um filhote ou alguém sem chance.
- **Como sabem quem é mais fraco:** pelo que se vê e pelo que viram nas andanças, como todos. Não leem o total de bichos do mundo.
- Comem frutas e cadáveres, para não caçar quem defendem. Sentem fome, frio e dano como todos.
- **O que conta como matar demais:** só as mortes que eles viram, ou cujo rastro encontraram, pois ninguém lê a conta do outro. Caçar por fome e se defender pesam pouco; matar sem comer, filhotes e os mais fracos pesam muito. O peso some aos poucos, com dias sem matar à toa.
- A perseguição é lida no corpo deles antes do primeiro golpe. Vale para qualquer bicho que mate demais, e não só para o jogador. Cumprida, a conta com aquele volta ao zero.
- Derrubado por eles, o jogador não perde itens. O perigo é ficar no chão com outros bichos por perto.
- O equipamento que trocam sai do que carregam e juntam pelo caminho: lanças, materiais difíceis e lanternas.
- **A alma ativa se percebe por fora**, por um sinal no corpo que some quando ela adormece: eles reagem ao sinal, não ao jogador. Adormeceu, param de caçá-lo, mas ficam desconfiados por um tempo.
- **Os nomes** aparecem no diário depois de descobertos.
- Não têm filhotes nem herdeiros. Não contam como apex: não têm aura, alma nem reino.
- Andam longe do jogador também, com a mesma cabeça. Encontrá-los é raro.
- **Medir** o mundo por duas semanas com e sem eles: devem segurar as espécies fracas sem derrubar os caçadores.
- Testes: não atacam pinguim que caça por fome; recuam de um apex, mas não abandonam um dos seus; raramente se acertam; os que morrem não voltam nem ao reabrir o jogo.

---

# 9 Luz e Trevas

- [ ] A região do Apex Predator e a sua alma
- [ ] Os servos da luz e os das trevas
- [ ] O deus do bem e a sua região
- [ ] O deus das trevas e a sua região
- [ ] A barra escondida
- [ ] Expansão do mapa, com regiões novas
- [ ] As duas almas
- [ ] A abertura das portas
- [ ] A entrada dos dois deuses
- [ ] A trilha épica dos dois deuses (detalhes na versão 7)

**Decidido**
- **A alma de deus é uma alma bônus:** não ocupa nenhum dos três lugares das almas de apex.
- **Dois Apex Gods:** o da luz, em cima, e o das trevas, embaixo. São só esses dois. Podem ser mortos e são um pouco mais difíceis que os outros apex.
- **O deus das trevas não é mais um oni:** é **inspirado no Yveltal**, o Pokémon lendário da imagem que o usuário mandou.
- Cada lado com região, salas e **cinco servos de conceitos diferentes**, mais o apex.
- **Uma barra entre a luz e as trevas**, só do jogador, que começa **meio a meio**.
  - Só se mexe ao matar servos. A alma do servo entra sozinha no jogador e pesa na barra.
  - **Matar um lado faz crescer o outro:** quem mata muitos servos das trevas fica com a metade da luz maior.
- **Cada deus deixa uma alma com uma habilidade.** Ela só funciona com a barra pendendo para o seu elemento; senão, fica **adormecida**.
- As duas habilidades precisam ser **muito fortes**, porque **só uma fica ativa por vez**.
- **A barra não aparece na tela.** O jogador precisa prestar atenção no que está matando.
- Matar um deus **não** desequilibra o mundo: foi recusado.
- **As duas portas pedem o karma cheio, 7.** Abrir uma custa 6, e o jogador fica com 1. Para abrir a outra, precisa encher de novo. Não há mais porta de karma baixo.
- **Os servos, filhos da luz e das trevas,** também passeiam pelo mapa, e é **raro** encontrá-los. São mais fortes que os predadores comuns e mais fracos que os apex.
  - Filho da luz e filho das trevas que se encontram travam um **duelo até a morte, sem recuar**.
  - Eles não atacam as outras criaturas, e elas não mexem com eles: a maioria ignora, alguns curiosos seguem, outros se curvam.
  - **Menos os apex:** caçam os filhos como caçam qualquer outra criatura.
- A barra só se mexe quando **o golpe final é do jogador**.
- **Matar um deus enche o karma**, como qualquer apex: ninguém enfrentaria um deus arriscando o mundo inteiro por pouco.
- **Matar um filho dá 1 de karma.**
- **Na região deles, os filhos atacam todo invasor, sem exceção**, seja o jogador ou qualquer criatura.
- **Os conceitos dos dez servos são surpresa:** o agente inventa, e nada se conta ao usuário nem se escreve aqui.

- **Só os dois deuses têm uma entrada marcante**, no primeiro encontro. Os apex comuns, não: foi recusado.
- **No diário, em amarelo**, como os outros grandes eventos: a morte de um deus e a abertura de cada porta.
- **Depois dos dois deuses mortos, o mundo continua**, sem tela de fim, com um **sinal permanente** do que o jogador fez.
- **A abertura das portas é épica:** os karmas entram na porta, um a um, o portão se abre numa grande animação, e a sala inteira se ativa.

**O corpo do deus das trevas** (da imagem; *nosso* no que difere dela)
- Ave de rapina colossal em forma de Y: as duas asas e a cauda terminam iguais, em **mãos abertas com garras longas**, pretas por fora e vermelho-vivo por dentro, com veios mais claros.
- Corpo preto e vermelho, garras e espinhos roxo-escuros, e um **colar e um penacho cinza-azulados** que sobem da nuca para trás. Cabeça pequena e afiada, bico curvo, olho claro. Pernas finas, com garras cinzentas.
- **Inspirado, e não copiado:** a silhueta e as cores guiam, mas a cabeça, o penacho, as marcas e os movimentos são nossos, com nome próprio do Troven. O nome Pokémon não aparece no jogo.
- Voa devagar e pesado, agarra com as asas como se fossem mãos, pendura-se pela cauda e se fecha nas asas para dormir.
- Pixel art na grade do jogo, com a área de acerto igual ao desenho. Refazer do zero, sem usar a imagem, que é um gráfico de bordado de outra pessoa.

**Nosso**
- No meio a meio exato, nenhuma das duas funciona. Mudar de lado leva várias mortes, para a escolha ter peso, e os extremos têm limite, para sempre dar para voltar.
- A barra não cai ao morrer, e volta ao meio só no mundo novo.
- **Como a porta se abre,** a cena mais grandiosa do jogo, uns 10 segundos:
  1. *Antes:* portão enorme, adormecido, com sete encaixes apagados. Perto dele, com o karma cheio, os encaixes respondem de leve. Sem o karma cheio, nada acontece.
  2. *A entrega:* o jogador toca no botão de ação. O mundo silencia, e seis luzes saem do corpo dele, uma a uma, cada vez mais rápidas, e se cravam nos encaixes, com um tranco e um som mais grave a cada uma. A sétima fica com ele: o último encaixe se acende só com o reflexo dela.
  3. *O despertar:* os encaixes se ligam por veios de luz que correm pelo portão, pelo chão e pelas paredes, até a sala inteira acender. A poeira sobe, o chão treme, e a câmera se afasta para mostrar o tamanho do lugar.
  4. *A abertura:* as travas giram e soltam uma por uma, uma pausa curta, e o portão se abre devagar e pesado, com a luz ou a escuridão do outro lado invadindo a sala.
  5. *Depois:* a sala fica ativa para sempre, com os encaixes acesos. Quem volta já a encontra assim.
- **As duas não são iguais:** a da luz sobe, clara e serena, com a luz descendo sobre o jogador. A das trevas desce, e a escuridão escorre para fora e apaga as luzes da sala, menos os encaixes e os olhos dele.
- **Durante a cena** o jogador não pode ser atacado: os bichos em volta param, se curvam ou fogem. Não se repete, então não há botão de pular.
- O karma é gasto no toque, e a porta já conta como aberta: fechar o app no meio não perde nada. Ao voltar, ela está aberta.
- Tudo em pixel art, na mesma grade, sem textos nem números, com sons só da biblioteca do jogo. Precisa correr liso no iPhone.
- **A entrada do deus,** uns 5 segundos, sem parar o jogo nem tirar o controle do jogador:
  - Ao entrar na sala dele, os sons morrem aos poucos, e os filhos em volta param e se curvam.
  - A aura se acende antes do corpo e enche a sala. Só então ele se mostra inteiro, e a câmera se abre para caber o tamanho dele.
  - O da luz desce do alto, devagar, e a sala clareia com ele. O das trevas está pendurado no escuro, fechado nas próprias asas: primeiro se abrem os olhos, depois as asas, que tomam a tela inteira.
  - Só na primeira vez em cada mundo. Nunca encobre o aviso de um golpe: atacado, ele responde, e a entrada acaba na hora.
- **O sinal permanente:** no céu e no templo. Cada deus morto muda um pouco os dois para sempre: o da luz e o das trevas deixam marcas diferentes, e com os dois mortos elas se completam. Só o mundo novo apaga. É só para ver: não muda regra, luz de jogo nem bicho nenhum.
- **A porta é um risco de propósito:** quem a atravessa fica com um ponto só de karma, e morrer assim é o fim. Ela fica aberta, então dá para sair, encher o karma e voltar, ou enchê-lo lá dentro, matando filhos, antes de encarar o deus.
- Vencido o primeiro deus, o karma cheio já paga a segunda porta. Está certo assim.
- Fora da sua região, o filho só luta se for atacado, pelo jogador ou por um apex, ou se encontrar o outro lado. Aí vai com tudo.
- Ver um filho deve ser um acontecimento: andam sós, devagar, e os bichos em volta mudam de jeito quando um passa.
- **Sinais sem barra:** a alma do servo entra com a cor do seu lado, e a habilidade dá um sinal curto no corpo ao acordar ou adormecer. Nada diz quanto falta.
- Alma de servo não vai para o quadrado das almas nem ocupa a bolsa: só pesa na barra. As dos dois deuses vão, num lugar à parte, e lá se vê qual está adormecida.
- **Como a alma bônus funciona:** quem manda nela é a barra escondida, e não o jogador: não se equipa nem se troca na manhã. Fica sempre no lugar dela, acordada ou adormecida. Com as duas, são três de apex mais a que a barra acordar.
- Por ser um bônus, e de um deus, ela fica **acima** do nível das almas de apex.
- Os servos têm cabeça e vida própria, como todos. Nenhum deles sabe da barra do jogador.
- **Cuidado:** ninguém renasce por ordem do sistema. Os filhos são raros, se matam entre si e os apex os caçam: podem acabar sozinhos. A maioria vive e se reproduz na sua região, atrás da porta, e só uns poucos saem para o mapa. Sem nenhum de um lado, a barra não teria mais como pender para o outro.
- Os que passeiam pelo mapa precisam bastar para mexer na barra antes de a primeira porta se abrir.
- A região é dos filhos: bicho de fora quase não entra, e quem entra sai ou morre. Não pode virar um ralo que esvazia as salas vizinhas.
- As habilidades dos deuses são segredo: só nas páginas de segredos.
- **O esquadrão negro** (versão 8) ataca quem está com a alma das trevas **ativa** (decidido).

## Apex Predator

**Decidido**
- Ao matar **todos os apex do jogo**, abre-se uma **região nova**, com um **segredo**. Lá se pega a alma de **Apex Predator**.
- É uma **alma bônus:** não ocupa nenhum dos três lugares.

**Nosso**
- É o fim de tudo: conta os 21, com o rei e os dois deuses.
- **Apex morto por outro bicho também conta**, desde que o jogador tenha consumido a alma dele. Sem isso, a conquista ficaria impossível no dia em que dois apex brigassem. Por isso nenhuma alma de apex pode sumir do mundo: a que alguém levou ou largou continua em algum lugar.
- **A região:** pequena, silenciosa, sem nenhum bicho vivo. Guarda a lembrança de cada um dos 21, no lugar e do jeito como caiu naquele mundo. O jogador a atravessa sozinho. O caminho, o segredo e o poder da alma são surpresa, só em `docs/segredos.md`.
- A entrada aparece no mundo como algo que sempre esteve ali. Não há aviso escrito: o céu e o diário mostram que algo mudou.
- Fica ativa junto com a alma do deus que estiver acordada. Acima de todas as outras em força. Com todos mortos, ela serve para viver naquele mundo, e não para vencer alguém.
- Conta nas 200 salas: umas 3 ou 4, tiradas das regiões novas.
- Continua sem fim de jogo: o mundo segue.

## Expansão do mapa

**Decidido**
- O mapa cresce para o mundo ficar mais vazio, com **regiões novas além das da luz e das trevas**. **Dobrar foi recusado**, por ser trabalho demais: cresce em partes, nas versões 6 e 9.
- Serve para **distribuir ainda mais as espécies**.
- **Os apex também se espalham:** cada um domina a sua região, longe dos outros. É só redistribuição: nenhum apex novo além dos dois deuses.
- *Nosso:* refazer a casa de cada um conforme o mapa cresce (versões 6, 8 e 9), com várias salas de distância entre dois apex e um lugar que combine com ele. Os que rondam o mundo e os que só surgem nas calamidades continuam assim. Quem mudou de casa é surpresa: só em `docs/segredos.md`.

**Nosso**
- **O alvo é chegar a umas 200 salas** (aprovado pelo usuário):

| Versão | Salas novas | Total |
|---|---|---|
| hoje | | 116 |
| 6: regiões novas, caverna de gelo e castelo | cerca de 30 | 146 |
| 8: salas secretas | cerca de 8 | 154 |
| 9: regiões novas | cerca de 30 | 184 |
| 9: regiões da luz e das trevas | cerca de 16 | 200 |

- Qualidade antes de quantidade: menos salas, se for preciso, para cada uma ter a sua cara.
- O mapa na tela, o guardar e o mundo de longe precisam aguentar umas 200 salas: conferir no iPhone.
- **Os temas das regiões novas são surpresa** para o usuário (decidido): não contar nem escrever aqui.
- **Cada região tem cara e regra próprias,** e muda o jeito de andar, de se esconder ou de sobreviver. Nada de repetir neve, caverna ou floresta com outra cor.
- **Espalha quem já existe,** sem aumentar a população, como já decidido. Espécie nova, só se a região pedir.
- **Ligadas em vários pontos** às regiões de hoje, por cima, por baixo e pelos lados, com atalhos, e nunca como um corredor no fim do mapa. Pelo menos uma fica no caminho de cada porta dos deuses.
- Mais espaço vazio, abrigos, materiais, ruínas e estruturas com dono. Cada sala nova precisa do seu desenho no mapa.
- Cada atualização começa um mundo novo, então não é preciso encaixar as regiões num mundo já começado.
- Risco: espalhar demais deixa o mundo parado e os pares sem se encontrar. Medir duas semanas.

---

# 10 Corpo vivo

- [ ] Corpo que erra
- [ ] Pés que pisam de verdade
- [ ] Disputa corpo a corpo
- [ ] Golpe que mexe no corpo
- [ ] Partes que pensam um pouco
- [ ] Espaço de verdade
- [ ] Em todas as espécies, apex também
- [ ] Corpo que se ajusta ao lugar: encolher, espremer, escalar
- [ ] Planejar o caminho com o corpo de verdade
- [ ] Bote do slugpenguin por passagens baixas
- [ ] Todos os gigantes se curvam
- [ ] Cenário com mais volume

**Decidido**
- Aproximar os corpos dos de Rain World, com todas as ideias abaixo, **antes da versão 11**, para cada espécie já ser refeita com o corpo novo.
- **Sem protótipo:** sai de uma vez, para todos.
- **Os bichos se encolhem e se espremem** para passar, e **alguns escalam**.
- **Planejam com inteligência:** não ficam entalados onde um corpo rígido ficaria.
- **Os slugpenguins também:** no bote, o corpo deita, e isso deve **abrir passagens**.
- **Os gigantes que se curvam** saem nesta versão, e não mais na 7.

**A ideia** (*nosso* daqui em diante)
- Hoje o bicho decide o caminho e o corpo acompanha: a física quase só enfeita. Passa a ser **a cabeça quer, e o corpo tenta**.

**O que muda, do que mais rende ao que menos rende**
1. **Corpo que erra:** escorrega na beira, calcula mal um salto, derrapa na curva, tropeça num cadáver. Conforme o cansaço, a ferida, a pressa e o chão molhado.
2. **Pés que pisam de verdade:** cada pata procura um apoio, segura e empurra. Sem apoio, o corpo cede.
3. **Disputa corpo a corpo:** a mordida prende, um puxa e o outro se debate, rolam e caem juntos da plataforma. O mais pesado arrasta, e dá para escapar.
4. **Golpe que mexe no corpo:** a pancada empurra a parte atingida, e não o bicho inteiro. A cabeça vira, a perna falha, a asa fecha.
5. **Partes que pensam um pouco:** a cabeça segue uma coisa enquanto o corpo faz outra, a cauda equilibra, a perna machucada é poupada.
6. **Espaço de verdade:** espremer-se, encostar nos outros para passar, ser empurrado por um maior.

**Como fazer**
- Por dentro, construir por tipo de corpo: quatro patas, duas pernas, rastejantes, voadores, nadadores, gigantes. Conferir cada tipo em vídeo e medida antes do seguinte, e **publicar só quando todos estiverem prontos**.
- Os desenhos aprovados não mudam.
- **Inteiro só perto do jogador.** Longe, uma conta simples com o mesmo resultado médio: quedas, disputas ganhas e cansaço.
- **O pinguim do jogador continua preciso:** o controle nunca tropeça sozinho. Ser mordido, arrastado ou empurrado vale para ele, com como escapar. Os outros slugpenguins erram pouco.
- O erro não pode parecer defeito nem burrice: é raro em quem está bem, e o bicho se recupera.

**Cuidados**
- **Bicho travado é o maior risco.** Medir antes e depois quantos ficam presos, em todas as salas. Quem cai em lugar ruim precisa saber sair.
- O aviso do golpe continua só na pose, inteiro e no mesmo tempo. A dor não interrompe ataque. O acerto continua sendo o desenho, agora com a parte mexida.
- Virar de lado continua sem parecer 3D. Cadáver assentado continua sem se mexer.
- Agarrar cadáver ou criatura está arquivado para todos: a disputa usa só a mordida que prende, e não traz de volta o botão de agarrar.
- Pesa no iPhone: medir com a sala cheia, num aparelho de verdade. Se pesar, diminui primeiro em quem está longe ou fora da tela.

**Corpo que se ajusta ao lugar**
- Cada espécie tem um **tamanho folgado e um apertado**, conforme o corpo: o mole quase escorre por uma fresta, o de casca não cede, o comprido passa em fila, o de asas as fecha.
- Espremer-se custa: é devagar, cansa e deixa exposto. O tamanho apertado muda com a barriga cheia, a ferida na perna e o que leva na boca.
- **Escalar** usa o corpo: garra, ventosa, abraço no tronco, apoio entre duas paredes. Só para quem combina, e cada um a seu modo.
- Apertado, a área de acerto acompanha o desenho, e os golpes que não cabem não saem.

**Planejar com o corpo de verdade**
- Antes de ir, o bicho sabe **de que jeito passa em cada trecho**: em pé, encolhido, espremido ou escalando. Escolhe pelo custo, e só se espreme quando vale a pena.
- **Só entra onde tem saída**, com o corpo que tem naquele momento. Não se vira onde não cabe virar: sai de ré.
- **Percebe que entalou** em um instante e tem um plano: relaxa, recua, muda a pose, tenta por outro lado e guarda o lugar na memória. Nunca fica empurrando a parede.
- Vale para a água também, inclusive os cantos que hoje enroscam. É a mesma conta, perto e longe do jogador.
- Quem foge pensa em onde o caçador não cabe, e quem caça pensa em dar a volta e esperar na saída.

**Bote do slugpenguin**
- No voo do bote, o corpo deitado passa por **vãos baixos e estreitos** em que ele em pé não cabe. Vale para todos os slugpenguins, e eles sabem usar isso para fugir.
- Se o bote acaba dentro do vão, ele fica deitado e se arrasta até sair, sem ser empurrado para dentro da rocha.
- Abre atalhos, esconderijos e segredos. Nenhum caminho necessário depende dele.
- Distância, altura e velocidade do bote não mudam. Abaixar e deslizar continuam como estão.
- Espalhar esses vãos pelas salas, reconhecíveis pelo desenho, e refazer `places` e `minis`.
- Testes: cada espécie atravessa o que cabe e recusa o que não cabe; ninguém preso em nenhuma sala depois de dois dias de mundo; o bote passa no vão certo e não passa no menor.

## Todos os gigantes se curvam

**Decidido**
- Num teto baixo, o gigante **se abaixa e passa devagar, com esforço visível**, e fica vulnerável ali.
- Há um **aperto máximo**: em lugar difícil demais ele não entra. Mede-se pelo tamanho de verdade, e, se travar, desiste e tenta outro caminho.
- O protótipo saiu na 4.4, num gigante só, o sem-rosto. Agora **vale para todos os bichos grandes**.

**Nosso**
- *Quem entra:* todo bicho de chão cujo desenho em pé é bem mais alto que o espaço que o caminho lhe reserva (`legs.tall`). Sai de medir o desenho de cada espécie, e não só do nome "grande". Conferir à parte os que voam ou se penduram e também andam.
- *O que já existe e serve a todos:* o caminho que evita aperto e lugar sem volta (`stand`, em `legs`; `free` e `loop`, em `src/nav.ts`), recuar quando entala (`retreat`, em `src/life/body.ts`), curvar-se antes do teto, andar devagar e perder os golpes pesados (`duck` e `pick`, em `src/life/actor.ts`).
- *O que falta em cada um:* a **sua pose curvada** (`Puppet.bow`), com o jeito daquele corpo. Quem tem quatro patas se agacha e arrasta a barriga; quem tem pescoço longo o recolhe; quem tem chifres os deita para trás.
- O desenho inteiro precisa caber no vão, em qualquer tamanho do indivíduo, virando de lado e andando. A pose não pode parecer o aviso do golpe nem a submissão.
- Desenho aprovado (lobos, ursos, Skraev, Alpha Dragon) não se refaz: só se dobra o que já existe.
- Quais golpes sobram a quem está curvado depende do corpo: quem só tem golpes pesados precisa de um possível ali, ou de preferir fugir.
- Depois: refazer os lugares (`LUGARES=1 npm test -- places`), medir quantas viagens travam em cada espécie e conferir se todas ainda circulam pela sua região. Se alguma ficar presa em poucas salas, alargar passagens.
- Falta a aprovação do usuário para o jeito e a velocidade do protótipo, antes de levar aos outros.

**Cenário com mais volume**
- Luz e sombra nas paredes, canos e plantas, sem sair do 2D, do pixel art nem da grade, e sem parallax. Vem por último, e só se sobrar desempenho no iPhone.

---

# 11 Cada espécie, única

- [ ] Avaliar cada espécie comum
- [ ] Refazer as genéricas
- [ ] Conferir todas juntas

**Decidido**
- Uma verificação em **cada espécie, menos os apex**, julga se ela é **única ou genérica**.
- Se for genérica, descobre-se **por quê**, e ela passa por um processo que muda **comportamento, movimento, ataques, manias, jeitos, estilo** e o que mais for preciso.
- Muda também **como as criaturas interagem com o ambiente**.
- O fim é cada espécie ser **inconfundível**, e não mais uma genérica.

**Nosso: a avaliação**
- Uma ficha por espécie, com o que ela faz em jogo de verdade, e não com o que o código promete. Assistir a cada uma por alguns minutos, perto e longe: sozinha, com os seus, com fome, caçando, fugindo e à toa.
- **Perguntas, com nota:**
  - Só pela sombra parada, dá para saber quem é? E só pelo jeito de andar?
  - Ataca, foge e caça de um modo que nenhuma outra usa?
  - Tem uma mania que faz rir, assustar ou parar para olhar?
  - Usa o lugar do seu jeito: água, teto, galho, areia, luz, toca?
  - Muda o que o jogador faz ao encontrá-la?
  - Em uma frase, sem falar da cor, o que só ela faz?
- Sem resposta boa para a última pergunta, é genérica.
- **Comparar aos pares:** medir quais espécies mais se parecem em corpo, golpes, velocidade, dieta, hora e decisões. Das muito parecidas, pelo menos uma muda.

**Nosso: o processo**
- Começar pela **ideia**: o que essa criatura é, do que vive e como resolve a vida. Movimento, golpe, mania e desenho saem dela. Trocar só números ou cor não vale.
- Cada uma ganha, pelo menos, **um movimento, um jeito de caçar ou escapar, um uso do ambiente e uma mania que sejam só dela**.
- **Interação com o ambiente,** para todas: cavar, tecer, empilhar, esconder comida, abrir caminho, marcar, apagar luz, usar corrente e vento. Deixa marca que outros percebem.
- **Usa o corpo da versão 10:** cada espécie erra, pisa, disputa e ocupa espaço do seu jeito.
- Uma de cada vez, com todas as fichas na mão, para a nova não ficar parecida com outra. As que já são únicas não se mexe.
- **Não muda sem pedido:** o desenho aprovado do slugpenguin, dos bonecos de neve, dos lobos e dos ursos. Neles, só comportamento e manias.
- Continuam valendo: a regra 80/20, a hostilidade dos dragões, aviso do golpe só na pose, área de acerto igual ao desenho, sons só da biblioteca, a mesma cabeça perto e longe, e quem é manso ou montaria.
- É o maior trabalho do plano: são 63 espécies. Sai em partes se for preciso (11, 11.1, 11.2...), por região, sem baixar a qualidade das últimas.
- **No fim,** teste cego: descrever só o comportamento de cada uma, sem nome nem aparência, e acertar quem é. As que se confundem voltam para o processo.
- Medir o mundo: mudar tantos golpes e jeitos de caçar mexe no equilíbrio, que a versão 12 acerta.
- Ao usuário, contar só por cima: o novo de cada espécie ele descobre jogando.

---

# 12 Pente fino

**Decidido:** só começa **depois de todas as grandes atualizações**, com o mundo já completo.

- [ ] Área de acerto igual ao corpo desenhado
- [ ] Combate inteiro
- [ ] Como as criaturas se relacionam
- [ ] Equilíbrio do mundo
- [ ] Polir o código

## Área de acerto

**Decidido**
- Conferir se a área de acerto das criaturas bate com o corpo desenhado.

**Nosso**
- Todas as espécies, uma a uma, em cada pose: parada, andando, golpeando, virando, curvada, caída. Também filhotes e os tamanhos extremos, partes quebradas e as criaturas que entrarem até lá.
- Dos dois lados: o que machuca a criatura e o golpe dela em quem apanha.

## Combate

**Decidido**
- Procurar erros e bugs no combate.
- Conferir se as lanças fazem nas criaturas os efeitos que deviam.
- Conferir se os apex e **todas as outras criaturas** têm as partes que quebram.

**Nosso**
- Cada ponta (cortar, esmagar, fisgar), cada peso e cada lança lendária contra cada tipo de corpo. As habilidades das almas também, sozinhas e somadas.
- Cada parte: recebe dano, nunca quebra num golpe só, mostra no corpo que está ferida ou quebrada e muda o jeito de lutar.
- Ponto fraco, tontura, aviso do golpe, empurrão, arremesso e som da pancada em toda espécie. Ver todos os apex lutando, cada um na sua sala.
- Brigas entre dois bichos muito resistentes demoram demais.

## Como as criaturas se relacionam

**Decidido**
- Pente fino nas decisões de como as criaturas interagem entre si. **É a alma do jogo.**

**Nosso**
- Assistir a muitas cenas inteiras, perto e longe, e perguntar a cada decisão: dá para entender o motivo só olhando? Combina com a espécie, com o indivíduo e com o que os dois já viveram?
- Passar por tudo: aviso e ameaça, briga, fuga, rendição, caça, bando, filhotes e namoro, amizade, presentes, roubo, território, luto, pedido de ajuda, montaria, lazer e trocas.
- Caçar o que quebra a ilusão: mudar de ideia toda hora, ignorar quem está na frente, repetir o mesmo gesto, atacar sem motivo, ficar parado sem fazer nada.
- Comparar perto e longe: a mesma situação deve acabar parecida nos dois.
- Continua valendo que ninguém lê o que o outro tem por dentro, nada é roteirizado e o jogador é só mais um animal.

## Equilíbrio

**Decidido**
- Depois de vários dias, os bichos passam mais fome, e em alguns mundos uma ou outra espécie quase some: resolver.
- **O ecossistema se autorregula.**
- **Regiões esgotadas** por um tempo depois de grandes eventos.
- **Espécies invasoras** que prejudicam as populações locais.

**Nosso**
- Na última medição, de 0 a 2 das 81 espécies sumiam em duas semanas de mundo, quase todas de poucos indivíduos. Falta medir períodos bem mais longos, um ano de mundo ou mais, com várias sementes.
- Separar a fome boa, que gera caçada, da ruim, que só mata devagar.
- Ver se os apex morrem na medida certa: no começo, quase nunca morriam; depois, chegaram a sumir 2 ou 3 em duas semanas.
- As versões 6 e 7 já medem o mundo antes e depois, para não o deixar quebrar até aqui. Este é o acerto final.

## Polir o código

**Decidido**
- Uma **polida nas linhas de código**, depois de tudo pronto.

**Nosso**
- **Por que:** já são umas 39 mil linhas, e vão crescer até aqui. Código repetido ou confuso faz cada mudança quebrar outra coisa.
- **O jogo não muda:** nenhuma regra, número, desenho ou som. É só por dentro. O que aparecer de defeito vira conserto à parte.
- Apagar o que ninguém mais usa, juntar o que se repete, dividir os arquivos grandes demais (`hero.ts`, `actor.ts`, `mind.ts`) por assunto e dar nomes claros.
- O que está arquivado a pedido do usuário (parry, agarrar) **não se apaga** sem perguntar.
- Uma parte por vez, com os testes passando entre uma e outra. Comparar o mundo de uma mesma semente antes e depois: tem que sair igual.
- Medir o que mais pesa, com a sala cheia e no iPhone, e acelerar só isso. Encurtar também o tempo dos testes, sem tirar nenhum.
- Atualizar `docs/tecnico.md` e `README.md` com a arrumação nova.
- Fazer **por último**, depois do equilíbrio. Uma limpeza pequena no fim de cada versão, antes disso, evita que tudo se acumule aqui.

---

# 13 Cabeças afiadas

- [ ] Achar as decisões ruins
- [ ] Polir como cada criatura decide
- [ ] Decisão que se entende de fora
- [ ] Conferir o mundo depois

**Decidido**
- Uma atualização **só para polir a tomada de decisão e o cérebro das criaturas**.

**Nosso**
- **Só isso:** nenhuma espécie, sala, item ou sistema novo. Vem depois da 12, com o código já arrumado e todos os sistemas no lugar.
- **Achar antes de mexer:** acompanhar cada espécie em mundos inteiros, perto e longe do jogador, e anotar as decisões sem sentido:
  - ficar indeciso, trocando de ideia a toda hora;
  - insistir no que já falhou, ou desistir do que estava dando certo;
  - ignorar perigo, comida, filhote ou amigo bem à vista;
  - brigar sem motivo, ou ficar parado sem estar descansando.
- **Polir:**
  - *Firmeza:* quem decide vai até o fim, a não ser que algo mude de verdade.
  - *Pesar tudo junto:* fome, medo, ferida, distância, hora, clima e companhia entram na mesma conta, sem uma regra atropelar a outra.
  - *Memória e aprendizado* que mudam a próxima escolha.
  - *Prever:* para onde a presa vai, quem chega primeiro, se dá para voltar.
  - *Grupo:* dividir papéis e reagir quando o plano falha.
  - *Jeito próprio:* duas espécies na mesma situação escolhem diferente, e dois indivíduos da mesma espécie também.
- **Esperto não é perfeito:** elas erram, hesitam e se enganam, pelo que não viram ou pela pressa.
- **Decisão que se entende de fora:** antes de agir, o corpo mostra a intenção. Se não dá para entender vendo, parece sorte.
- As regras de sempre valem: nenhuma cabeça sabe quem é o jogador nem lê o que o outro tem por dentro, e a mesma cabeça serve perto e longe.
- **Não facilita nem dificulta de propósito:** os avisos, o dano e a regra 80/20 ficam.
- Conferir: as mesmas situações antes e depois, duas semanas de mundo com várias sementes (extinção, fome, causas de morte) e o peso no iPhone.

---

# Epic Combat

- [ ] O usuário decidir o que muda

**Decidido**
- Uma atualização **pequena**, que refaz **só o estilo de luta e a movimentação do slugpenguin**. As outras criaturas não mudam. O usuário ainda não sabe o quê: ele vai dizer.

**Nosso**
- **Não começar nem inventar** antes de ele decidir. As ideias dele entram aqui.
- *Número:* fica para quando houver o que fazer. Sugestão: logo depois da 7, com os apex já lutando com o cérebro e as habilidades novas, e antes da 10 e da 12, para o corpo vivo e o pente fino já pegarem o combate definitivo.
- Vale para todos os slugpenguins, e não só para o jogador, que é um deles.
- Mudou pulo, bote ou deslize: conferir as passagens de todas as salas, os caminhos dos outros pinguins e os gestos das almas, que dependem desses movimentos.
- O que já foi decidido sobre o combate vale até ele dizer o contrário: difícil e mecânico, sem números nem barra de vida, aviso só na pose, dor que não interrompe ataque. O parry está arquivado, e pode voltar se ele quiser.

---

# Ao fazer qualquer parte

- Ler `CLAUDE.md`, `PLANO.md` e `ECOSSISTEMA.md` antes. Todo comportamento novo funciona perto e longe.
- Uma atualização de cada vez, para dois agentes não mexerem nos mesmos arquivos.
- Mudou briga, fome, caça ou nascimento: medir duas semanas de mundo, antes e depois.
- Conferir no navegador, no tamanho do iPhone; testes, build e documentação no mesmo commit.
- Ao terminar, contar por cima, sem surpresas, e dizer o que não foi testado.
