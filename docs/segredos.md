# Segredos

**Pare aqui se quer descobrir o jogo jogando.** Nada disto se conta em conversa.

- A última parte do [`ECOSSISTEMA.md`](../ECOSSISTEMA.md): montarias, cavaleiros, confiança, onde está o mapa, as nove
  lanças esquecidas, as lanternas e as catástrofes.
- [tabelas/segredos.md](tabelas/segredos.md): montarias, cavaleiros, canibais, quanto cada espécie aceita confiar, as
  lanças esquecidas e os tesouros, direto do código.
- **Mapas:** começam na bolsa de dois exploradores e em dois cantos, nas salas `bo4` e `ca3`.
- **Lanternas:** com os exploradores e em `vi2`, `co5` e `va4`.
- **Âmbar:** `bo5` e `pi5`. **Materiais únicos:** `vu4`, `cr4`, `ct5`, `ca3`.
- **Montar** pede que o bicho goste muito de quem sobe (mais de 0,6), seja adulto, esteja bem e seja pesado o bastante
  para carregá-lo.

## Heranças da quinta era

Cada par tem uma história gravada em `src/relics.ts`. As duas metades retêm o desenho e a cor de sua origem mesmo em pares mistos. O cabo do relógio solar aparece no alto de `pi5` durante o auge de um eclipse. A ponta surge nas profundezas de `ab6` depois de um abalo de intensidade acima de 0,76. Cada descoberta fica marcada no mundo para nunca voltar.

### Almas da versão 5.1

| Origem | Gesto e consequência |
|---|---|
| zagaia | Arremessar solta uma imagem da arma, que se desfaz sem virar item. |
| skraev | Acertar desacelera o mundo. A mão se recupera depressa durante a dilatação. |
| caveira | A intenção agressiva perto do portador pesa nos passos e torna o agressor vulnerável. O apex faz o mesmo. |
| espiral | O primeiro contato ofensivo de cada luta atravessa o corpo. A ponta guarda a força prevista e a devolve no próximo acerto. |
| coral | A ponta semeia coral. O movimento ou o começo de uma agressão rompe o recife, prende e fere por dentro. Na água basta andar menos. |
| mato | Guardar a lança nas costas atrai objetos. Raízes arrastam e imobilizam um perseguidor. |
| cebola | Saltar preso ou atordoado descarta uma pele, devolve a pancada e abre uma janela de fuga sem dano. |
| fardo | A própria lança caída volta sozinha para a mão livre. No caminho de volta atinge um perseguidor sem criar item. |
| colosso | Cair sobre o adversário o esmaga e devolve o corpo para o alto. Dá para saltar de um para outro. |
| semrosto | Abaixar sem atacar apaga a presença. O primeiro golpe ao sair da camuflagem embosca a vítima e deixa um vulto intocável. |
| fenix | Uma vez entre dois amanheceres, um golpe fatal vira brasas e vida cheia. Ataque e velocidade aumentam por 12 segundos e decaem nos três finais. A chama vira cinza até o amanhecer sazonal. Trocar, morrer e recarregar não adiantam. Fogo, fome, frio e afogamento continuam fatais. |
| ursorei | Bote de frente ou mira para cima fora do chão, com o pulo solto, congela o adversário à frente. |
| alfa | Sustentar a mira sobre um agressor sopra fogo e derrete os disparos dele na linha do sopro. |
| leviata | Nadar permite mergulhar sem respirar e se impulsionar. Recuar no aviso de um ataque inverte a corrente e arremessa o atacante para longe. |
| verme | Deslizar ou mergulhar em velocidade passa por ataques e abre caminho através da guarda adversária. |
| torre | Firmar-se parado sem atacar devolve projéteis e rebate o corpo a corpo. |
| eclipse | Um ataque que passa no vazio deixa uma sombra. No fim do golpe ela rouba a vida do agressor para curar o pinguim. |
| penguin | Bater as asas em pleno ar permite continuar voando. |
| nocego | A voz revela presenças atrás da pedra. Enquanto o eco as marca, a lança encontra o ponto fraco e interrompe o ataque. |

A explosão da Fênix é a única em todas as direções. O gesto de chamar não dispara ataque. As defesas se resolvem por prioridade no contato. A visão não é consumida se outra defesa já resolveu o golpe.

### Julgamento da 5.1

Lutas simuladas contra apex, com a alma sozinha.

- **mato e ursorei** mantêm sete de sete apex presos 99% do tempo: a primeira guardando e puxando a lança sem parar, a outra pulando e olhando para cima.
- **torre:** parado, sem apertar nada, o pinguim terminou 25 s com a vida cheia contra seis de sete apex. Sem a alma, morreu em até 4 s contra seis deles.
- **fardo:** largar a lança com o botão secundário não funciona, porque `recall` a traz de volta na hora.
- **Terminam em atordoar** (`bind`): mato, ursorei, coral, espiral, colosso, eclipse, leviata e nocego.
- Os trios e as lutas na água não foram medidos. O pinguim simulado joga mal: serve para achar o que passa do ponto, e não para dizer qual alma é fraca.

## 5.2 — Diário dos Deuses

No castelo dos slugpenguins, na galeria inferior acessível do portão (`ca1`), em x 275 com o chão em y 448. Desça pelas cordas e siga pela galeria até o pequeno brilho. Basta encostar. Há um único exemplar por mundo.

### Para a versão 6: quem come o quê

Não contar ao usuário quem mudou.

- **Carnívoros, sem fruta nenhuma:**
  - *Dragões:* magma, raio, folha, brejo, cego, radio, pulso, sombra, areia, costela, gelo, varal, navalha, pipa, tempestade, martelo, agulha.
  - *Canibais:* furia, mandibula, abissal, bocarra.
  - *Outros:* tripe, tesoura, lobo.
  - *Perdem a fruta que comem hoje:* camaleao, salamandra, ovo, urso e o apex zagaia.
  - *Todos os outros apex,* que já não a comem.
- **Híbridos:** penguin (e o rei), casario, roda, capote, guelra e mao.
- **De fruta e planta, sem carne:** chifre, jardim, libelula, mariposa, fita, coralino, lume, bule, corneta, fole, cilio, estirao, guardachuva,
  arco, livro, colar, cardume, ilhota, saltim, veleiro. *Deixam a pouca carne que comem:* elo e sifao. *Passa a viver só de fruta:* snowman.
  Insetos e luz continuam na dieta de quem já os come.
- **De pedra ou de luz:** geodo, empilhado, candeeiro, veu, espia e boia.
- Quem mais arrisca com a mudança: urso, camaleao, salamandra e ovo. São os primeiros a medir.
