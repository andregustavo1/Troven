# Troven

RPG voxel 3D de exploração, inspirado em Cube World, para jogar como PWA no iPhone.
Projeto pessoal e privado: não distribuir nem publicar.

## Comandos

```sh
npm install
npm run dev      # servidor local, acessível na rede (--host)
npm test         # testes de terreno, malha e física
npm run build    # checa os tipos e gera dist/
npm run preview  # serve dist/, com service worker
```

Adicione `?debug` à URL para ver fps, triângulos, posição, bioma e seed.

## Controles

| | iPhone | Computador |
|---|---|---|
| Andar | arrastar na metade esquerda | WASD / setas |
| Câmera | arrastar na metade direita | arrastar o mouse |
| Atacar (1 golpe por segundo; segurar repete) | botão ⚔ | F |
| Inventário | botão da mochila | I |
| Pular / nadar para cima | botão ▲ | espaço |

## No iPhone

- **Teste rápido:** com o iPhone na mesma rede do computador, abra no Safari o
  endereço "Network" mostrado por `npm run dev`. Por HTTP não há modo offline.
- **PWA completo:** o service worker exige HTTPS. Com `dist/` servido por HTTPS,
  use Compartilhar → Adicionar à Tela de Início.

## Estrutura

- `src/world/`: terreno determinístico (`terrain.ts`), malha com oclusão ambiente
  (`mesher.ts`), ambos num Web Worker, e carregamento de chunks (`world.ts`)
- `src/figure/`: personagem em cubos: `models.ts` tem os modelos (aventureiro, viking e
  cavaleiro) e seus itens, `hero.ts` veste capacete, armadura, bota e arma sobre o
  corpo base; esqueleto e animações portados do Veloren
- `src/player/`: física, jogador, ataque, personagem, câmera, itens (`items.ts`) e
  inventário (`inventory.ts`)
- `src/combat/`: goblins (`goblin.ts` tem os atributos e o comportamento), surgimento e
  golpes (`horde.ts`) e o desenho deles (`view.ts`)
- `src/core/`: entrada, cena/luz e save (localStorage)
- `scripts/icon.svg`: origem dos ícones PNG em `public/`

As animações e o som da espada vêm do Veloren (GPL-3.0); detalhes em
`src/assets/veloren/README.md`.

O mundo é função pura de (seed, coordenada); o save guarda só a seed e a posição.
Mudar `terrain.ts` muda o mundo dos saves existentes.
