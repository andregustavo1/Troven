# Inimigos vivos

Regras gerais, para qualquer inimigo. O pedido do usuário: parecerem vivos, seguirem com os olhos e a cabeça, reagirem à
lança, sentirem dor e terem partes com vida (perna atacada manca, asa atacada não voa direito, cabeça muito atacada atordoa).
O resto é sugestão, livre para mudar. Valem para todo bicho do mundo (`src/life/`): as partes estão em `src/life/body.ts`, os golpes
em `src/life/blows.ts` e as cabeças em `src/life/mind.ts`. "Pinguim", aqui, é qualquer um que lute com ele: o jogador não é especial.

**Para criar um bicho novo**: um corpo (nunca um animal comum), uma linha em `src/life/species.ts` (peso, vida, pernas, humor, dieta,
golpes, onde mora, voz), refazer `src/world/places.ts` e ver as poses: parado, aviso, golpe, dormindo, morto. O aviso tem de ser
grande e claro, e o golpe acerta só até onde o desenho chega.

Um aviso social pode imitar uma mordida ou preparar um projétil sem disparar. Só um golpe de verdade pode causar dano.
O alvo, as testemunhas e quem só ouviu o movimento têm informações diferentes.

## 1. Partes

- Todo golpe tira vida do corpo e, na mesma medida, da parte em que pegou. Acertar uma parte nunca tira menos do corpo.
- A parte vale onde está desenhada, ponto a ponto, e em nenhum outro lugar.
- Uma parte tem três estados: **inteira**, **ferida** (metade da vida dela) e **quebrada**. Cada mudança muda o desenho e o
  jeito de lutar. Não há barra nem ícone: o estado se vê no corpo.
- Nenhum golpe sozinho, nem o mais forte, quebra uma parte inteira; na perna, nem chega a feri-la.
- O que se quebrou fica quebrado até ele se refazer, e o pedaço cai no chão.
- Quebrar uma parte **troca** o perigo, não acaba com ele: ele perde uma coisa e fica com mais raiva (cada parte quebrada
  encurta em 15% o descanso depois do golpe). O aviso do golpe não muda nunca.

| Parte | Ferida | Quebrada |
|---|---|---|
| Perna | manca: um passo bom, um curto; demora a se virar | se arrasta aos puxões e fica mais baixo: o ponto fraco desce |
| Asa | voa torto, perdendo altura para o lado ferido | não voa mais: cai e luta no chão, com outro golpe |
| Braço ou arma | alcança menos | alcança menos ainda e compensa jogando o corpo |
| Escudo ou guarda | lasca | não se protege mais |
| Cabeça | perde o que tem nela (chapéu, chifre, elmo) | perde um olho: não vê mais a lança vindo |
| Cauda | varre mais devagar | perde o golpe de trás |

Com várias pernas ou asas, cada uma conta sozinha: ele manca, ou cai, para o lado da ferida.

## 2. Tontura

- Pancadas na cabeça se somam e passam com o tempo. Quando transbordam, ele fica atordoado e o ataque se desfaz.
- A cada vez, ele aguenta mais (×1,6): não dá para prendê-lo assim.
- Só o parry e a tontura interrompem um ataque.

## 3. Olhos e cabeça

- Seguem o pinguim e a lança, mesmo com o corpo parado ou virado. Os olhos vão primeiro, a cabeça vem atrás.
- O que chama mais a atenção, em ordem: a lança voando, a própria ferida, a lança apontada, o pinguim. De vez em quando, uma espiada
  na lança caída.
- Piscam, e arregalam os olhos com a lança vindo.

## 4. A lança

- Vendo a lança apontada ou voando direto nele, reage depois de um instante, do jeito dele: proteger-se, abaixar, desviar, recuar.
- Só vê o que vem **pela frente**. Por trás, em arco, no meio de um ataque ou atordoado, não reage: é aí que se acerta.
- Sem a lança, o pinguim não mete medo: ele vem mais rápido.

## 5. Dor

- Todo golpe dói na parte certa: aperta os olhos, a parte fica corada, solta um pedaço do que ele é feito e, depois, ele olha para a ferida.
- Golpe forte, com ele livre, o faz recuar; não duas vezes seguidas. No meio de um ataque a dor nunca o interrompe.
- Com pouca vida, ofega, curva a cabeça e vai se desfazendo.

## Gigantes em lugar apertado

Por enquanto só o sem-rosto; depois, todos os grandes. Num teto baixo ele se curva (`Puppet.bow`), com esforço que se vê, e passa devagar e vulnerável. A pose não se parece com a do aviso nem com a de submissão, e o desenho inteiro precisa caber no vão. Abaixo do mínimo, não entra.

## Boneco de neve

| Parte | Vida | Ferida | Quebrada |
|---|---|---|---|
| Corpo todo | 20 | | desmancha-se |
| Base | 8 | manca: 56% da velocidade; 0,2 s para se virar | arrasta-se: 37%; 0,5 s para se virar; fica 4 pixels mais baixo |
| Galho que bate, só enquanto está esticado depois do golpe | 5 | alcança 22, em vez de 25 | alcança 18 |
| Galho de trás, na frente do rosto | 5 | lasca | não protege mais o rosto |
| Cabeça, o ponto fraco | 9 | cai o chapéu | perde um olho: não vê mais a lança |

- Tontura: 6 de dano na cabeça, em pouco tempo, atordoa por 0,8 s; depois 9,6, e assim por diante.
- Protege o rosto só contra o arremesso; de perto, a lança passa pelo galho. Protegendo-se, anda a 60%. Sem a lança do pinguim por perto, a 130%.
- Quando derruba o pinguim, olha para ele e dá dois pulinhos.
