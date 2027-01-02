# Combate

Golpes de cada espécie: [tabelas/golpes.md](tabelas/golpes.md). Constantes: [tabelas/constantes.md](tabelas/constantes.md).

## A lança

Empunhada por uma nadadeira só, recuada. Mede 34 (7 a mais de cabo atrás, que não muda o alcance).

- **Espeto** (toque): 16 direções, na última apontada mesmo com o direcional solto. Dura 0,2 s e machuca entre 0,03 e
  0,13 s, avançando 15. O golpe acerta até o pixel em que a ponta aparece. De pé no chão, para baixo sai em diagonal e a
  ponta finca um pouco no chão.
- **Espera** entre um espeto e outro: 0,7 s × densidade do cabo; fome e ferida a alongam.
- **Arremesso** (segurar e soltar): até 0,15 s é toque; a força cresce até 0,5 s × densidade, sem degraus, e a maior
  parte da velocidade vem no fim da carga (170 a 430). Acerta só com a ponta, cai em arco e fica onde cair. Depois de
  bater em algo já dá para pegá-la no ar, enquanto cai; antes, não. O contorno claro avisa.
- A lança apoiada ao lado do bico é só uma pose de parado.

## Dano

`1 × (1 + velocidade de encontro ÷ 225) × 1,5 no ponto fraco × densidade do cabo × bônus de peso × classe`

O bônus vai de 1 até 1,08 acima do peso comum. A classe vale 1 para a comum e 2 para a lendária. A ponta só altera o efeito do impacto.

A velocidade de encontro soma o embalo de quem bate e de quem leva na direção do golpe, na hora do acerto; afastando-se
vale só a base. O arremesso soma a força da carga. Força e fome de quem bate também entram. Referências com a lança de
densidade 1: parado 1; correndo 1,5; deslizando até 2,1; arremesso no máximo 2,9; no ponto fraco, caindo
sobre a cabeça, 4,1 no espeto e 6,5 no arremesso. **Nenhum número aparece:** o peso se sente na pausa do golpe, no
tranco, nas faíscas e no som.

## Onde se acerta

- A área de acerto de um bicho é o **desenho dele** naquele instante, com o contorno: cada ponto pintado pertence à cabeça, ao corpo, à cauda, a uma perna, asa ou ao que for, e nada fora do desenho conta (`src/life/mold.ts`).
  Faíscas soltas e o que se leva na mão não são corpo. Vale para a lança, mordidas, investidas, caudadas e projéteis. Os pinguins usam a área aprovada deles, da altura do desenho.
- A mordida usa a boca desenhada, e pega a parte mais próxima dela.
- A pisada acerta também quem nada aos pés de quem pisa. Quem erra o mesmo golpe várias vezes seguidas passa a preferir outro.

## Curvado num teto baixo

Só o sem-rosto, por enquanto (`duck`, em `src/life/actor.ts`). Curva-se de 0 a 1, conforme o vão, antes de chegar ao teto. Todo curvado, anda a 38% do passo, raspa as costas na pedra e solta pó.
Não investe nem bate no chão, descansa até 1,7 vez mais depois de um golpe e escapa menos das mordidas. A área de acerto acompanha o desenho, então a cabeça fica baixa. Não se confunde com a submissão: para os outros, ele não está se rendendo.

## Ponto fraco, partes e tontura

- Cada bicho define o seu ponto fraco (na maioria, a cabeça). Onde as zonas se sobrepõem, vale o ponto fraco.
- Todo golpe tira vida do corpo e, na mesma medida, da parte atingida. Uma parte fica **ferida** (metade) ou
  **quebrada**; nenhum golpe sozinho quebra uma. Quebrar troca o perigo, não acaba com ele. Regras por parte em
  [`INIMIGOS.md`](../INIMIGOS.md). Parte quebrada não volta (menos a dos pinguins); cauda e chifre ficam menores para sempre.
- Pancadas seguidas na cabeça atordoam (0,8 s), e cada vez é preciso 1,6 × mais. Três estrelas em volta da cabeça.
- A dor faz recuar quem está livre, mas nunca interrompe um golpe. Só a tontura (e o parry, se voltar) interrompem.

## Os golpes dos bichos

- **Aviso:** todo golpe é anunciado pela pose, que aparece inteira logo no começo, com duração sorteada de 0,45 a 0,7 s
  reais. Não há brilho nem outro sinal da hora.
- O jogo anda a 92% do tempo real; avisos e janela do parry são em tempo real.
- Quanto um golpe tira entre bichos: força, tamanho, fome e o estado da parte com que batem. Couro, pena e escama deixam
  passar 40% de dentes e garras (lança passa inteira); a casca deixa passar 35% até quebrar; escapar por pouco leva
  só um raspão (22%).
- **Projéteis** (brasa, chama, raio, água, pedra, espinho, goma, anel, geada, luar, pó, semente) voam, pesam e acabam
  cada um do seu jeito, e acertam quem estiver no caminho, seja quem for.
- **Tremor, raio e pedra solta** também ferem todos (ver [tempo-e-calamidades.md](tempo-e-calamidades.md)).

## Peso e corpos

Todo corpo tem massa; a trombada divide o embalo. Golpes pesados desarmam. Agarrar criaturas está desligado para todos
(`HOLDING.on`, em `src/life/grip.ts`); montar usa outro laço e continua.

## Parry (fora do jogo)

O código fica em `src/combat.ts`, e as regras voltam se ele voltar: lança girando por 0,35 s, todo parry perfeito, sem
bloqueio comum; atordoa 0,5 s e zera o ataque sem tirar vida; erro espera 0,5 s.

## Ferida, fraqueza e morte

Ninguém tem barra de vida. O que se vê: cortes e arranhões no corpo (sem sangue pingando), fisgadas, gemido, mancar,
pálpebra pesada; com menos de 64% de vida o corpo já começa a se curvar, cambalear e parar para respirar, e evita
brigas. Fome tem outro jeito: corpo fino, costelas, cor sem viço, barriga que ronca, tremor. Predadores e amigos leem os
mesmos sinais. A briga direta é vida ou morte na cabeça deles: a maioria acaba em morte, poucas em fuga ou rendição.
Avisar e ameaçar ainda não é brigar.
