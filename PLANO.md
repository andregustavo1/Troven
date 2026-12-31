# Plano do jogo novo

O que está decidido para o próximo patch, que entra **inteiro de uma vez**. Nada daqui está no jogo ainda.
"Decidido" veio do usuário; "sugestão" ainda não foi aprovada; não tratar uma como a outra.

## Decidido

### Jogo
- Exploração, lutas difíceis e criação de lanças, as três ligadas.
- Morte e renascimento: não pensar nisso ainda.

### Lança
- Três partes: **cabo** (peso), **ponta** e **alma** (habilidade).
- Sem tiers. A lança tem alma ou não tem, e cada alma tem a sua utilidade.
- Cada material tem o seu cabo e a sua ponta, com desenho próprio, e dá para misturar o cabo de um com a ponta de outro.
- **Só o material do cabo define a densidade**, e ela é sempre a mesma para aquele material. Não há versão leve, média e
  pesada do mesmo material. A ponta não pesa.
- **Um material para cada densidade, de 0,7 a 1,5** (nove). 1,0 é a lança de hoje.
- A ponta, por enquanto, é só o desenho. A ideia original, para depois: ela define um dos multiplicadores de dano.
- Materiais raros caem de chefes difíceis.

### Densidade
- Multiplica o dano e a espera entre ataques.
- Quanto mais densa: carga do arremesso mais lenta, espeto que demora mais para sair, bote que arma mais devagar.
- Mexe também no movimento, de leve e na proporção: corrida, pulo um pouco mais curto, deslize e bote um pouco menos
  longe. Com a leve, o contrário. A 1,5 não pode ficar pesada demais: só o bastante para sentir.

### Forja
- Fica no centro da sala de um templo, e é onde se cria tudo.
- Três pedestais (cabo, ponta, alma), sem menu: cada peça é posta com a mão, e bater na forja termina a lança.
- Para desmontar, gasta-se uma **resina** na forja.

### Bolsa e mão
- Bolsa pequena na coxa do pinguim, com 7 espaços, mais 1 item na mão.
- Desenho: a de couro com fivela (conceito 1), um pouco maior que no conceito.
- Aberta: fila de 7 espaços no alto da tela, com a mão separada, num círculo dourado (conceito 2).
- Qualquer item vai na mão: consumível, material ou a lança.
- Com a mão ocupada, a lança vai para as costas: só uma, sem gastar espaço da bolsa.

## Em aberto
- [ ] Quais são os nove materiais (sugestão abaixo).
- [ ] Aprovar o tamanho novo da bolsa (enviado). Que botão a abre e como se escolhe o item na fila.
- [ ] Desenho de cada cabo e de cada ponta; desenho do templo e da forja.
- [ ] Quais almas existem, o que fazem e como se enchem. O usuário não gostou de só o parry encher. Sugestão: cada
      alma se enche de um jeito (parry perfeito, velocidade, ponto fraco, tempo no ar).
- [ ] Ao desmontar, todas as peças voltam? Sugestão: sim.
- [ ] Abrir a bolsa pausa o jogo? Sugestão: não.
- [ ] Com a lança arremessada, o pinguim fica sem o peso dela? Sugestão: sim.
- [ ] De onde vêm os materiais e a resina.
- [ ] O mundo. Ideias dadas: a maré que sobe e desce, o último fogo, os gigantes adormecidos.
- [ ] Inimigos e chefes.
- [ ] O parry, hoje pouco usado: desviar rende 0,7 s livres, e o perfeito, 0,5 s. Ideias: devolver a força do golpe no
      próximo acerto; uma alma que se enche com ele.

## Sugestões de números, para testar

| Densidade | Material | Dano | Entre espetos | Carga cheia | Armar o bote | Movimento |
|---|---|---|---|---|---|---|
| 0,7 | Bambu | ×0,7 | 0,35 s | 0,35 s | 0,25 s | ×1,05 |
| 0,8 | Espinha de peixe | ×0,8 | 0,40 s | 0,40 s | 0,28 s | ×1,03 |
| 0,9 | Osso | ×0,9 | 0,45 s | 0,45 s | 0,32 s | ×1,02 |
| 1,0 | Madeira | ×1,0 | 0,50 s | 0,50 s | 0,35 s | ×1,00 |
| 1,1 | Coral | ×1,1 | 0,55 s | 0,55 s | 0,39 s | ×0,98 |
| 1,2 | Pedra | ×1,2 | 0,60 s | 0,60 s | 0,42 s | ×0,97 |
| 1,3 | Obsidiana | ×1,3 | 0,65 s | 0,65 s | 0,46 s | ×0,95 |
| 1,4 | Ferro | ×1,4 | 0,70 s | 0,70 s | 0,49 s | ×0,94 |
| 1,5 | Meteorito | ×1,5 | 0,75 s | 0,75 s | 0,53 s | ×0,92 |

Movimento: 1 − (densidade − 1) × 0,16, sobre a velocidade de correr, a altura do pulo, o deslize e o bote.
