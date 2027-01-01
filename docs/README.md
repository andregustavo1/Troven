# Documentação do Troven

Tudo o que o jogo é, como funciona e com que números. **Contém o jogo inteiro: ler é estragar a descoberta.** O que o
usuário pediu para nunca saber está à parte, em [segredos.md](segredos.md).

## Por onde ler

| Assunto | Texto | Números |
|---|---|---|
| Visão geral, controles, tela, pausa, diário, morte e mundo novo | [jogo.md](jogo.md) | |
| O corpo do pinguim e o movimento | [pinguim.md](pinguim.md) | [constantes](tabelas/constantes.md) |
| Combate, dano, ferida, fraqueza | [combate.md](combate.md) | [golpes](tabelas/golpes.md), [constantes](tabelas/constantes.md) |
| Lanças, materiais, forja, almas, bolsa e itens | [lancas-e-itens.md](lancas-e-itens.md) | [materiais](tabelas/materiais.md), [frutas](tabelas/frutas.md) |
| Criaturas: o que há, o que sabem, como um difere do outro | [criaturas.md](criaturas.md) | [espécies](tabelas/especies.md), [temperamento e reprodução](tabelas/temperamento.md) |
| Como pensam: perceber, lembrar, decidir, conviver | [comportamento.md](comportamento.md) | |
| Fome, nascimento, crescimento, morte, população | [ecologia.md](ecologia.md) | [população](tabelas/populacao.md) |
| Mapa, regiões, salas, terreno | [mundo.md](mundo.md) | [salas](tabelas/salas.md) |
| Hora, estações, tempo, lua e calamidades | [tempo-e-calamidades.md](tempo-e-calamidades.md) | [constantes](tabelas/constantes.md) |
| Tela, desenho e som | [arte-e-som.md](arte-e-som.md) | |
| Código, guardar, nuvem, testes, como mexer | [tecnico.md](tecnico.md) | |
| Segredos | [segredos.md](segredos.md) | [segredos em números](tabelas/segredos.md) |

Documentos da raiz que fazem parte desta documentação:

- [`ECOSSISTEMA.md`](../ECOSSISTEMA.md): o mundo em prosa e a ficha de cada criatura (segredos na última parte).
- [`INIMIGOS.md`](../INIMIGOS.md): as regras para um bicho parecer vivo.
- [`PLANO.md`](../PLANO.md): o que foi decidido, por quem, e o que falta.
- [`FUTURE_UPDATES.md`](../FUTURE_UPDATES.md): as próximas atualizações, em detalhe.
- [`VERSOES.md`](../VERSOES.md): o que mudou em cada versão publicada.
- [`README.md`](../README.md): comandos, controles e estrutura do código.
- [`src/sfx/CREDITOS.md`](../src/sfx/CREDITOS.md): de onde vem cada som.

Tudo isso num arquivo só: [`doc.md`](../doc.md).

## Como manter

**Toda mudança no jogo muda a documentação no mesmo commit** (regra em `CLAUDE.md`).

- `doc.md` é montado destes textos pelo mesmo comando abaixo.
- `tabelas/` sai do código: `DOCS=1 npm test -- docs` refaz. Não editar à mão. `npm test` falha se estiver velha.
- O resto é escrito à mão: conferir o texto do assunto mexido, o `ECOSSISTEMA.md` e o `PLANO.md`.
