# Como os bichos pensam

Cada criatura tem uma cabeça (`Mind`) que funciona igual perto e longe do jogador. Ela passa por três camadas:
`senses.ts` (perceber) → `society.ts` (conviver) → `mind.ts` (decidir). A visão em prosa está em
[`ECOSSISTEMA.md`](../ECOSSISTEMA.md).

## Perceber

- **Vista** até o alcance da espécie, menos com parede no meio, escuro, neblina (tira até 50%), nevasca (45%), areia e cinza
  (30%), tempestade (25%), chuva e neve (10%). No escuro enxerga-se conforme a hora da espécie.
- **Ouvido** até o alcance da espécie; o barulho chega a quem não se queria. Gritos altos passam para as salas vizinhas.
- **Toque:** sente quem encosta, mesmo sem ver. Camuflado e parado quase não se vê.
- De fora só se sabe: quem é, o tamanho, a arma, o que faz, e os sinais de ferida e fome. Nunca a vida nem os pensamentos.

### Aproximação e advertências

O observador compara a trajetória do outro com a posição do próprio corpo. Distingue uma corrida de passagem de uma investida.
É preciso enxergar o gesto de frente. Por trás, o ruído pode fazê-lo se virar. Os olhos seguem o emissor ou aquilo que ele aponta.
Uma ameaça dirigida a um terceiro pode fazer um aliado se colocar entre os dois. O alvo da ameaça sente mais pressão que as testemunhas.

Uma lança apoiada incomoda menos que uma empunhada. Uma mira, um golpe no ar ou o preparo de um disparo pesam mais.
Erguer uma pedra ou fruta e jogá-la na direção de alguém são sinais diferentes de dar um presente ou pôr o objeto no chão.
O bicho pode mostrar os dentes, morder o ar, erguer o que segura ou preparar um projétil e desistir. Essas advertências
usam a animação, sem causar dano ou criar munição. Recuar, baixar o corpo ou guardar a arma aliviam a tensão aos poucos.
Insistir depois do aviso pode provocar uma investida. Blefes repetidos no encontro perdem força para quem os presenciou.

## Lembrar

Cada um guarda, por indivíduo, o quanto gosta, o quanto teme, os avisos e quem costuma ganhar; por lugar, o bom, o ruim,
a comida e o dono; por espécie, o que aprendeu. O tolerante esquece mais o mal; o rancoroso guarda. Simpatias e birras
de nascença completam. Quem foi acertado sem querer pode perdoar.

## Decidir

A cada momento ele pesa as vontades (fome, medo, sono, filhote, território, curiosidade, tempo ruim...) e fica com a que
mais aperta; a que está fazendo vale um pouco mais, para não trocar a todo instante. O que não consegue alcançar, larga
por um tempo.

- **Fugir** conta saídas, água, alto e buracos. Encurralado, luta.
- **Caçar:** escolhe presa pelo que ela é feita, pelo tamanho (pequena demais não vale, grande demais não se arrisca, em
  bando ousa mais) e pela fraqueza que mostra. Aproxima-se de mansinho, embosca onde há fruta madura, cerca em grupo.
- **Lutar:** aviso primeiro, na maioria das vezes; um golpe solto de um igual é só aviso. Depois dos golpes é vida ou
  morte, com poucas fugas e rendições. Desviam de um dos seus na frente; com um inimigo de fora por perto, as rixas
  entre iguais esperam.
- **Conviver:** amizades, rivalidades, hierarquia (baixar a cabeça entre os do bando), troca de presentes,
  comida para quem está mal, socorro, luto.
- **Território:** marca, defende e disputa; o registro técnico guarda quem domina cada sala.
- **Proteger-se do tempo:** da chuva, da cheia, do tremor, do frio e do calor; os de sono pesado não acordam à toa.
- **Objetos:** pegam, guardam, levam, largam, trocam e roubam; quem rouba não espera ser visto.

## Comunicar

Todos entendem os sinais básicos desde o primeiro encontro. Uma voz pode fazer quem passeia parar e olhar para a origem.
Um cumprimento pode ter resposta de outra espécie. A resposta não pede outra. Apontar direciona a atenção, sem ordenar uma caçada.
O vínculo individual pesa na confiança. Um pedido de paz seguido de ataque ainda é uma traição. Ouvir um alerta avisa do perigo
ali perto, sem criar antipatia permanente pelo acusado nem pela espécie dele.

## O tempo de sobra (`leisure.ts`)

Só com barriga cheia, sem medo e sem viagem: banho (água, chuva ou poeira), coçar-se, alisar-se, brincar, olhar o céu
ou a chuva de um abrigo, descansar encostado num amigo, seguir um desconhecido de longe, manias pessoais (começam por
acaso, firmam-se de repetir, somem se esquecidas). Fome, medo, filhote e amigo em apuros vêm antes.

## Perto e longe

Na sala do jogador o corpo é inteiro (`Stage`/`Actor`); fora dela, simplificado (`Field`): anda em linha, a 72% da
velocidade, e decide com passos maiores (0,9 s em ação, 2,6 a 3,8 acordado, 4,5 dormindo, 9 sala vazia), com chances no
lugar das colisões. A cabeça é a mesma, e a identidade e a memória continuam. Todo comportamento novo precisa funcionar nos dois.

## Templo e coroa

Os pinguins defendem o templo contra outras espécies. Dão mais tempo a amigos e poupam quem já está saindo. Diante de um novo rei da espécie, saúdam e se curvam. Ameaçados por ele, fogem sem revidar.
