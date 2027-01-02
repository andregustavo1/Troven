# Criaturas

São 81 espécies: 63 comuns e 18 apex. A ficha de cada uma (o que é, o jeito, como se defende, onde vive, o que deixa)
está em [`ECOSSISTEMA.md`](../ECOSSISTEMA.md). Números: [espécies](tabelas/especies.md), [golpes](tabelas/golpes.md),
[temperamento, reprodução e movimento](tabelas/temperamento.md), [população](tabelas/populacao.md).

## Famílias de corpo

- **Dragões** (`drakes.ts`): de terra, ar e água, os predadores principais. Se curvam ao Alpha Dragon.
- **Criaturas inventadas** (`pods.ts`, `odds.ts`, `seas.ts`, `skies.ts`, `stilts.ts`, `serpents.ts`, `dreams.ts`,
  `slugkin.ts`): formas coloridas, cada uma com um jeito e uma habilidade. Nenhum animal comum.
- **Do jogo antigo:** boneco de neve, lobos, ursos polares, o Urso Rei e o Skraev, com os desenhos aprovados.
- **Pinguins:** o jogador, o rei, guardas, aldeões, filhotes, exploradores e exilados.

## Dons

| Dom | O que faz |
|---|---|
| `blind` | não vê: guia-se pelo som |
| `camo` | toma a cor do lugar, quase invisível parado |
| `still` | parado, passa por coisa do cenário |
| `burrow` | cava e some na terra |
| `blink` | some e reaparece adiante, para fugir ou chegar |
| `dodge` | esquiva-se de golpes muito bem |
| `jet` | arrancada a jato |
| `lamp` | carrega luz própria, que conta para os outros; enxerga melhor no escuro |
| `thief` | rouba o que os outros levam |
| `spear` | usa lança, e a deixa cair ao morrer |
| `caller` | chama de muito longe |
| `calm` | a presença dele acalma quem está perto |
| `garden` | deixa flores por onde passa |
| `lure` | fica de tocaia atraindo |
| `link` | vive ligado aos seus |
| `hang` | pendura-se no teto para descansar |
| `rooted` | não anda do lugar |
| `gossip` | guarda mais o que se conta dos outros e não estranha os seus |
| `umbrella` | cai devagar |
| `wind` | o vento o leva e o anima |
| `float` | flutua: cai devagar ao fugir |
| `gills` | respira na água |
| `quake` | faz o chão tremer ao golpear |

Há ainda três dons que não se contam aqui (ver [segredos.md](segredos.md)).

## Variações de um indivíduo

Ninguém é igual a outro (`being.ts`, `variety.ts`):

- **Tamanho** (sorteio que prefere o meio; velhos × 1,18, o rei × 1,3), **peso** 0,84 a 1,18, **velocidade**, **força** e
  **resistência**: magros correm mais, pesados batem mais. Vida = vida da espécie × resistência × tamanho^1,4.
- **Proporções** de rabo, pernas, pescoço, membros, cabeça, chifres, olhos e asas.
- **Marcas** de nascença (pintas, faixas, manchas, linhas, anéis, rede, escamas) e **cores raras** (brilhante, pálida,
  escura), raríssimas.
- **Traço** especial (geada, brasa, musgo, cristal, pálido, sombra, ouro, estrela): 5% dos comuns, 40% dos velhos,
  60% dos apex.
- **Sexo**, que só muda a aparência. **Temperamento**: coragem, ferocidade, curiosidade, tolerância, lealdade e ganância,
  em volta do da espécie.
- **A vida marca:** cicatrizes, engorda ou emagrece, cauda ou chifre quebrados ficam menores.
- **Idade:** filhote (metade do tamanho, crescendo se come), adulto (92% crescido) e **ancião** (9 dias vivo e 3
  cicatrizes ou mais: maior, mais duro e mais ousado).
- Filhos puxam aos pais (e 6% das vezes nascem de outra pelagem). Apex e o pinguim do jogador guardam o desenho aprovado.

## Predadores apex

Um só de cada no mundo, **não renasce**, não recua por estar ferido, deixa a alma, duas peças lendárias e os materiais comuns ao morrer.

| Jeito | Quem |
|---|---|
| Da toca (não saem da região) | Coral Queen, Onion, Faceless, Spiral, Skull |
| Caçadores (saem e voltam) | Wildwood Guardian, Burden, Colossus, Phoenix, Bear King, Skraev, Spearkin |
| Errante | Alpha Dragon |
| De catástrofe (dormem até algo acordá-los) | Leviathan, Worm, Tower, Eclipse, Blind Knot |

O **rei dos pinguins** também é apex: não caça os seus, guia o bando pela terra deles e aparta à força as brigas.
O que acorda cada apex de catástrofe está em [tempo-e-calamidades.md](tempo-e-calamidades.md).
