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

## Planejado, ainda fora do jogo

- **Versão 5, aura que enfraquece:** é do apex `caveira`, e a alma dele dá a mesma aura ao jogador. Por que ele: é a própria
  morte, mora no cemitério dos gigantes e luta de perto, sem pressa, contra quem fraquejou. A regra está em
  `FUTURE_UPDATES.md`, sem o nome.
- **Versão 5, primeira visão:** a alma é do apex `espiral`. Por que ele: muda de lugar num piscar, e quem o ataca primeiro
  quase sempre acerta o vazio.

## Heranças da quinta era

Cada par tem uma história gravada em `src/relics.ts`. As duas metades retêm o desenho e a cor de sua origem mesmo em pares mistos. O cabo do relógio solar aparece no alto de `pi5` durante o auge de um eclipse. A ponta surge nas profundezas de `ab6` depois de um abalo de intensidade acima de 0,76. Cada descoberta fica marcada no mundo para nunca voltar.

| Origem | Gesto e consequência |
|---|---|
| zagaia | Arremessar solta uma imagem da arma, que se desfaz sem virar item. |
| skraev | Acertar desacelera o mundo. |
| caveira | A intenção agressiva perto do portador pesa nos passos e torna o agressor vulnerável. |
| espiral | O primeiro contato ofensivo de cada luta atravessa o corpo. |
| coral | Uma braçada repele quem nada ao redor. |
| mato | Agachar atrai objetos soltos pelo chão. |
| cebola | Pular durante o atordoamento descarta uma camada e espalha goma em todas as direções. |
| fardo | A voz traz de volta a própria lança caída se as mãos estão livres. |
| colosso | Um pouso pesado vira uma onda de choque. |
| semrosto | Abaixar sem atacar apaga a presença. |
| fenix | Um golpe fatal vira uma explosão de brasas e o corpo renasce. |
| ursorei | O bote lança uma frente de gelo. |
| alfa | O chamado abre um leque de fogo. |
| leviata | Nadar permite mergulhar sem respirar e se impulsionar com o direcional. |
| verme | O deslize abre caminho com um golpe à frente. |
| torre | Abaixar devolve projéteis ao atirador. |
| eclipse | Saltar da parede solta luas em todas as direções. |
| penguin | Bater as asas em pleno ar permite continuar voando. |
| nocego | A voz revela presenças mesmo atrás da pedra. |

### Para a versão 5.1

- **Repetem a mesma ideia, um ataque em volta:** coral, cebola, colosso, ursorei, alfa, verme e eclipse. No máximo uma fica assim.
- **Gestos que se atropelam:** na voz, nocego, alfa e fardo; ao abaixar, torre, mato e semrosto. A voz do alfa solta fogo também ao
  cumprimentar um amigo.
- **Boas, não mexer na ideia:** leviata, semrosto, torre, fardo, nocego, penguin e mato, só nos gestos que se chocam.
- **fenix:** o usuário conhece esta e decidiu: uma vez por dia do mundo, com bônus ao renascer.
- **Nível de cada uma na 5.0, pela leitura do código (falta medir em luta):**
  - *No alto, são a régua:* skraev, caveira, zagaia, penguin e fenix.
  - *No meio, sobem um pouco:* espiral, torre, semrosto, alfa, ursorei, eclipse e colosso.
  - *Embaixo, sobem muito:* coral e leviata, que só servem na água; cebola, que só serve a quem está atordoado ou preso;
    fardo, mato, nocego e verme, úteis mas sem peso numa luta.
