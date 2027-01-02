# Temperamento, reprodução e movimento

> Gerado do código por `tests/docs.test.ts`. Não editar à mão: `DOCS=1 npm test -- docs`.

O temperamento é o ponto de partida; cada indivíduo nasce um pouco diferente e muda com o que vive. Os dias são do jogo. Em "corpo", a altura é em tijolos de 8 pixels, e a largura é quantos a mais de cada lado.

## Temperamento

| Espécie | Coragem | Ferocidade | Curiosidade | Tolerância | Lealdade | Ganância | Chuva | Simpatias e birras de nascença |
|---|---|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | 0,65 | 0,7 | 0,15 | 0,2 | 0,1 | 0,7 | — | Alpha Dragon 0,35 |
| **Arch** `arco` | 0,45 | 0,25 | 0,95 | 0,65 | 0,6 | 0,3 | — | — |
| **Bellows** `fole` | 0,3 | 0,15 | 0,6 | 0,75 | 0,6 | 0,3 | — | — |
| **Blind** `cego` | 0,65 | 0,7 | 0,3 | 0,3 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Bolt** `raio` | 0,55 | 0,6 | 0,6 | 0,3 | 0,3 | 0,3 | 0,6 | Alpha Dragon 0,35 |
| **Book** `livro` | 0,4 | 0,05 | 0,45 | 0,95 | 0,7 | 0,3 | — | — |
| **Bugle** `corneta` | 0,2 | 0,15 | 0,6 | 0,6 | 0,9 | 0,3 | — | — |
| **Buoy** `boia` | 0,5 | 0,05 | 0,1 | 0,9 | 0,2 | 0,3 | — | — |
| **Cairn** `empilhado` | 0,7 | 0,3 | 0,2 | 0,6 | 0,5 | 0,3 | — | — |
| **Chameleon** `camaleao` | 0,35 | 0,5 | 0,4 | 0,45 | 0,2 | 0,3 | — | Alpha Dragon 0,35 |
| **Cloak** `capote` | 0,55 | 0,45 | 0,7 | 0,5 | 0,95 | 0,7 | — | Hand -0,6, Moth 0,4, Strider 0,5 |
| **Clothesline** `varal` | 0,4 | 0,45 | 0,6 | 0,45 | 0,8 | 0,3 | — | Alpha Dragon 0,35 |
| **Coralline** `coralino` | 0,65 | 0,25 | 0,15 | 0,6 | 0,4 | 0,3 | — | Alpha Dragon 0,35 |
| **Dragonfly** `libelula` | 0,35 | 0,25 | 0,75 | 0,7 | 0,8 | 0,3 | — | Alpha Dragon 0,35, Garden 0,8, Strider 0,8 |
| **Egg** `ovo` | 0,35 | 0,55 | 0,8 | 0,4 | 0,85 | 0,8 | — | Alpha Dragon 0,35 |
| **Frost** `gelo` | 0,5 | 0,55 | 0,45 | 0,35 | 0,4 | 0,3 | — | Alpha Dragon 0,35, Magma -0,6 |
| **Fury** `furia` | 0,95 | 0,95 | 0,4 | 0,08 | 0,2 | 0,7 | — | Alpha Dragon 0,35 |
| **Garden** `jardim` | 0,7 | 0,12 | 0,2 | 0,9 | 0,7 | 0,3 | — | Alpha Dragon 0,35, Dragonfly 0,7 |
| **Geode** `geodo` | 0,6 | 0,3 | 0,25 | 0,55 | 0,5 | 0,3 | — | Alpha Dragon 0,35 |
| **Gill** `guelra` | 0,35 | 0,15 | 0,8 | 0,8 | 0,95 | 0,4 | 1 | Cloak -0,3 |
| **Glimmer** `lume` | 0,1 | 0,05 | 0,6 | 0,8 | 0,9 | 0,3 | — | — |
| **Hamlet** `casario` | 0,25 | 0,3 | 0,5 | 0,5 | 0,3 | 0,95 | — | — |
| **Hammer** `martelo` | 0,8 | 0,8 | 0,3 | 0,12 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Hand** `mao` | 0,3 | 0,2 | 0,85 | 0,5 | 0,2 | 1 | — | Cloak -0,3 |
| **Horn** `chifre` | 0,8 | 0,4 | 0,2 | 0,45 | 0,6 | 0,3 | — | Alpha Dragon 0,35 |
| **Islet** `ilhota` | 0,6 | 0,05 | 0,2 | 0,98 | 0,6 | 0,3 | — | — |
| **Jawbone** `mandibula` | 0,75 | 0,6 | 0,15 | 0,3 | 0,2 | 0,9 | — | Alpha Dragon 0,35 |
| **Kite** `pipa` | 0,4 | 0,45 | 0,7 | 0,45 | 0,4 | 0,3 | — | Alpha Dragon 0,35 |
| **Lanternkeeper** `candeeiro` | 0,45 | 0,3 | 0,7 | 0,6 | 0,35 | 0,3 | -0,6 | Moth 0,5 |
| **Lash** `cilio` | 0,25 | 0,15 | 1 | 0,6 | 0,4 | 0,3 | — | — |
| **Leaf** `folha` | 0,4 | 0,55 | 0,45 | 0,4 | 0,35 | 0,3 | 0,3 | Alpha Dragon 0,35 |
| **Link** `elo` | 0,3 | 0,4 | 0,7 | 0,5 | 1 | 0,3 | — | — |
| **Magma** `magma` | 0,7 | 0,62 | 0,35 | 0,35 | 0,4 | 0,5 | -0,8 | Alpha Dragon 0,35, Frost -0,6, Teapot -0,4 |
| **Maw** `bocarra` | 0,9 | 0,6 | 0,05 | 0,2 | 0,1 | 0,9 | — | — |
| **Mire** `brejo` | 0,6 | 0,6 | 0,2 | 0,3 | 0,3 | 0,6 | 0,8 | Alpha Dragon 0,35 |
| **Moth** `mariposa` | 0,25 | 0,1 | 0,8 | 0,8 | 0,7 | 0,3 | — | Alpha Dragon 0,35, Glimmer 0,7 |
| **Necklace** `colar` | 0,25 | 0,05 | 0,7 | 0,85 | 0,6 | 0,3 | — | — |
| **Needle** `agulha` | 0,3 | 0,45 | 0,4 | 0,4 | 0,9 | 0,3 | — | Alpha Dragon 0,35 |
| **Peeper** `espia` | 0,15 | 0,1 | 1 | 0,8 | 0,4 | 0,3 | — | — |
| **Polar bear** `urso` | 0,75 | 0,45 | 0,45 | 0,45 | 0,6 | 0,6 | — | Wolf -0,3, Bear King 0,5 |
| **Pulse** `pulso` | 0,6 | 0,55 | 0,65 | 0,4 | 0,4 | 0,3 | — | Alpha Dragon 0,35 |
| **Radio** `radio` | 0,55 | 0,65 | 0,45 | 0,35 | 0,9 | 0,3 | — | Alpha Dragon 0,35, Fury -0,8 |
| **Razor** `navalha` | 0,8 | 0,88 | 0,35 | 0,12 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Ribbon** `fita` | 0,2 | 0,1 | 0,5 | 0,6 | 0,85 | 0,3 | — | Alpha Dragon 0,35 |
| **Ribs** `costela` | 0,6 | 0,7 | 0,3 | 0,25 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Sailback** `veleiro` | 0,4 | 0,3 | 0,5 | 0,6 | 0,8 | 0,3 | — | — |
| **Salamander** `salamandra` | 0,4 | 0,3 | 0,9 | 0,7 | 0,8 | 0,3 | 1 | Alpha Dragon 0,35 |
| **Sand** `areia` | 0,55 | 0,65 | 0,3 | 0,3 | 0,3 | 0,3 | — | Alpha Dragon 0,35 |
| **Scissors** `tesoura` | 0,65 | 0,6 | 0,35 | 0,25 | 0,3 | 0,3 | — | — |
| **Shadow** `sombra` | 0,5 | 0,75 | 0,5 | 0,2 | 0,2 | 0,3 | — | Alpha Dragon 0,35 |
| **Shoal** `cardume` | 0,1 | 0,02 | 0,4 | 0,8 | 1 | 0,3 | — | — |
| **Siphon** `sifao` | 0,45 | 0,35 | 0,55 | 0,55 | 0,6 | 0,3 | — | — |
| **Skipper** `saltim` | 0,3 | 0,2 | 0,95 | 0,65 | 0,7 | 0,75 | — | Hand -0,4 |
| **Slugpenguin** `penguin` | 0,5 | 0,35 | 0,7 | 0,6 | 0,75 | 0,45 | — | — |
| **Snowman** `snowman` | 1 | 0,8 | 0,2 | 0,25 | 0,4 | 0,3 | — | — |
| **Strider** `estirao` | 0,55 | 0,08 | 0,35 | 0,95 | 0,7 | 0,3 | — | Dragonfly 0,8, Cloak 0,75 |
| **Teapot** `bule` | 0,4 | 0,2 | 0,85 | 0,7 | 0,7 | 0,3 | 1 | Magma -0,5 |
| **Tempest** `tempestade` | 0,85 | 0,7 | 0,3 | 0,3 | 0,3 | 0,3 | 1 | Alpha Dragon 0,35 |
| **Tripod** `tripe` | 0,65 | 0,6 | 0,55 | 0,35 | 0,7 | 0,3 | — | — |
| **Umbrella** `guardachuva` | 0,25 | 0,15 | 0,5 | 0,75 | 0,5 | 0,3 | 0,5 | — |
| **Veil** `veu` | 0,8 | 0 | 0,5 | 1 | 0,5 | 0,3 | — | — |
| **Wheel** `roda` | 0,5 | 0,45 | 0,6 | 0,4 | 0,5 | 0,3 | — | — |
| **Wolf** `lobo` | 0,55 | 0,55 | 0,55 | 0,45 | 0,9 | 0,5 | — | Polar bear -0,35, Bear King -0,3, Snowman -0,1 |
| **Alpha Dragon** `alfa` | 1 | 0,8 | 0,5 | 0,2 | 0,2 | 0,8 | 0,6 | Alpha Dragon 0,3, Magma 0,3, Bolt 0,3, Geode 0,3, Leaf 0,3, Mire 0,3, Blind 0,3, Radio 0,3, Fury 0,3, Pulse 0,3, Chameleon 0,3, Shadow 0,3, Sand 0,3, Jawbone 0,3, Ribs 0,3, Horn 0,3, Egg 0,3, Garden 0,3, Frost 0,3, Clothesline 0,3, Dragonfly 0,3, Razor 0,3, Kite 0,3, Tempest 0,3, Moth 0,3, Salamander 0,3, Ribbon 0,3, Abyssal 0,3, Coralline 0,3, Hammer 0,3, Needle 0,3 |
| **Bear King** `ursorei` | 1 | 0,65 | 0,3 | 0,4 | 0,6 | 0,6 | 0,4 | Polar bear 0,5 |
| **Blind Knot** `nocego` | 1 | 0,95 | 0,4 | 0 | 0 | 0,3 | — | — |
| **Burden** `fardo` | 0,95 | 0,6 | 0,3 | 0,4 | 0,3 | 0,3 | — | — |
| **Colossus** `colosso` | 1 | 0,5 | 0,15 | 0,55 | 0,4 | 0,3 | — | — |
| **Coral Queen** `coral` | 0,95 | 0,5 | 0,4 | 0,5 | 0,5 | 0,6 | — | — |
| **Eclipse** `eclipse` | 1 | 0,85 | 0,3 | 0,05 | 0 | 0,3 | — | — |
| **Faceless** `semrosto` | 1 | 0,6 | 0,3 | 0,45 | 0,5 | 0,3 | — | — |
| **Leviathan** `leviata` | 1 | 0,9 | 0,3 | 0,02 | 0 | 0,9 | — | — |
| **Onion** `cebola` | 0,9 | 0,6 | 0,6 | 0,4 | 0,3 | 0,8 | — | — |
| **Phoenix** `fenix` | 1 | 0,55 | 0,4 | 0,4 | 0,4 | 0,3 | -0,8 | — |
| **Skraev** `skraev` | 0,95 | 0,55 | 0,75 | 0,35 | 0,3 | 0,4 | -0,3 | — |
| **Skull** `caveira` | 0,95 | 0,65 | 0,5 | 0,35 | 0,3 | 0,3 | — | — |
| **Spearkin** `zagaia` | 0,98 | 0,7 | 0,75 | 0,35 | 0,3 | 0,6 | — | Cloak 0,3 |
| **Spiral** `espiral` | 0,95 | 0,5 | 0,7 | 0,45 | 0,4 | 0,3 | — | — |
| **Tower** `torre` | 1 | 0,8 | 0,5 | 0,05 | 0 | 0,3 | — | — |
| **Wildwood Guardian** `mato` | 0,95 | 0,55 | 0,3 | 0,5 | 0,6 | 0,3 | — | — |
| **Worm** `verme` | 1 | 0,9 | 0,2 | 0,02 | 0 | 0,9 | — | — |

## Reprodução

| Espécie | Como | Ninhada | Espera (dias) | Crescer (dias) | Descanso (dias) | Ninho |
|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | ovo | 1–2 | 0,62 | 1,93 | 1,69 | fundo, água |
| **Arch** `arco` | ovo | 2–3 | 0,52 | 1,57 | 0,6 | oco, chão |
| **Bellows** `fole` | ovo | 2–4 | 0,49 | 1,46 | 0,55 | oco, chão |
| **Blind** `cego` | ovo | 1–2 | 0,58 | 1,79 | 0,88 | oco, teto |
| **Bolt** `raio` | ovo | 1–3 | 0,54 | 1,63 | 0,74 | oco, chão |
| **Book** `livro` | cria viva | 1 | 0,79 | 2,51 | 1,53 | fundo, água |
| **Bugle** `corneta` | ovo | 2–5 | 0,45 | 1,34 | 0,52 | oco, chão |
| **Buoy** `boia` | brota de um só | 1 | 0,5 | 1,5 | 1 | fundo, água |
| **Cairn** `empilhado` | brota de um só | 1 | 0,68 | 2,13 | 5 | oco, chão |
| **Chameleon** `camaleao` | ovo | 2–3 | 0,57 | 1,74 | 0,45 | oco, teto |
| **Cloak** `capote` | ovo | 2–3 | 0,48 | 1,43 | 1 | oco, chão |
| **Clothesline** `varal` | ovo | 2–3 | 0,52 | 1,57 | 1,18 | alto, oco |
| **Coralline** `coralino` | cria viva | 1 | 0,75 | 2,37 | 1,39 | fundo, água |
| **Dragonfly** `libelula` | ovo | 1–3 | 0,42 | 1,21 | 1,5 | alto, oco |
| **Egg** `ovo` | ovo | 3–5 | 0,44 | 0,7 | 0,36 | oco, chão |
| **Frost** `gelo` | ovo | 1–3 | 0,54 | 1,66 | 1,3 | oco, chão |
| **Fury** `furia` | ovo | 1–2 | 0,67 | 2,09 | 1,14 | oco, chão |
| **Garden** `jardim` | cria viva | 1 | 0,9 | 2,9 | 1,9 | oco, chão |
| **Geode** `geodo` | cria viva | 1 | 0,73 | 2,3 | 1,33 | oco, chão |
| **Gill** `guelra` | ovo | 2–3 | 0,49 | 1,46 | 0,61 | oco, chão |
| **Glimmer** `lume` | ovo | 2–3 | 0,43 | 1,24 | 1,7 | oco, chão |
| **Hamlet** `casario` | ovo | 2–3 | 0,49 | 1,46 | 0,61 | oco, chão |
| **Hammer** `martelo` | ovo | 1–3 | 0,65 | 2,01 | 0,5 | fundo, água |
| **Hand** `mao` | ovo | 2–4 | 0,47 | 1,39 | 0,45 | oco, teto |
| **Horn** `chifre` | cria viva | 1 | 0,79 | 2,51 | 1,53 | oco, chão |
| **Islet** `ilhota` | cria viva | 1 | 0,99 | 3,22 | 2,22 | fundo, água |
| **Jawbone** `mandibula` | ovo | 1–2 | 0,7 | 2,2 | 2,1 | oco, chão |
| **Kite** `pipa` | ovo | 2–3 | 0,49 | 1,46 | 1,04 | alto, oco |
| **Lanternkeeper** `candeeiro` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | oco, teto |
| **Lash** `cilio` | ovo | 1–2 | 0,42 | 1,21 | 1,8 | alto, oco |
| **Leaf** `folha` | ovo | 1–3 | 0,53 | 1,6 | 1,22 | oco, teto |
| **Link** `elo` | ovo | 3–5 | 0,43 | 1,27 | 0,45 | oco, chão |
| **Magma** `magma` | ovo | 1–2 | 0,62 | 1,93 | 1,69 | oco, teto |
| **Maw** `bocarra` | brota de um só | 1 | 0,79 | 2,51 | 4 | oco, chão |
| **Mire** `brejo` | ovo | 1–2 | 0,65 | 2,01 | 1,82 | oco, chão |
| **Moth** `mariposa` | ovo | 1–2 | 0,5 | 1,5 | 1,6 | alto, oco |
| **Necklace** `colar` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | fundo, água |
| **Needle** `agulha` | ovo | 3–5 | 0,44 | 0,7 | 0,36 | fundo, água |
| **Peeper** `espia` | brota de um só | 1–2 | 0,44 | 1,29 | 0,34 | oco, teto |
| **Polar bear** `urso` | cria viva | 1 | 0,77 | 2,44 | 1,46 | oco, chão |
| **Pulse** `pulso` | ovo | 1–2 | 0,6 | 1,84 | 0,92 | oco, chão |
| **Radio** `radio` | ovo | 1–3 | 0,56 | 1,71 | 0,81 | oco, chão |
| **Razor** `navalha` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | alto, oco |
| **Ribbon** `fita` | ovo | 1–3 | 0,54 | 1,63 | 0,74 | fundo, água |
| **Ribs** `costela` | ovo | 1–2 | 0,61 | 1,88 | 0,96 | oco, teto |
| **Sailback** `veleiro` | ovo | 1–3 | 0,58 | 1,76 | 0,86 | oco, chão |
| **Salamander** `salamandra` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | oco, chão |
| **Sand** `areia` | ovo | 1–2 | 0,6 | 1,84 | 0,92 | oco, chão |
| **Scissors** `tesoura` | ovo | 1–3 | 0,6 | 1,84 | 0,55 | fundo, água |
| **Shadow** `sombra` | ovo | 1–3 | 0,55 | 1,69 | 0,79 | oco, teto |
| **Shoal** `cardume` | brota de um só | 1 | 0,48 | 1,43 | 2 | fundo, água |
| **Siphon** `sifao` | ovo | 1–2 | 0,58 | 1,79 | 0,88 | oco, chão |
| **Skipper** `saltim` | ovo | 2–3 | 0,47 | 1,39 | 0,55 | oco, chão |
| **Slugpenguin** `penguin` | ovo | 2–3 | 0,5 | 1,8 | 0,9 | oco, chão |
| **Snowman** `snowman` | brota de um só | 1 | 0,6 | 1,84 | 2,4 | oco, chão |
| **Strider** `estirao` | cria viva | 1 | 0,87 | 2,78 | 1,78 | oco, chão |
| **Teapot** `bule` | ovo | 2–4 | 0,48 | 1,43 | 0,5 | oco, chão |
| **Tempest** `tempestade` | ovo | 1–2 | 0,69 | 2,16 | 1,2 | alto, oco |
| **Tripod** `tripe` | ovo | 1–3 | 0,57 | 1,74 | 0,83 | oco, chão |
| **Umbrella** `guardachuva` | ovo | 2–5 | 0,45 | 1,34 | 0,52 | oco, chão |
| **Veil** `veu` | ovo | 1 | 0,54 | 1,66 | 4 | alto, oco |
| **Wheel** `roda` | ovo | 1–3 | 0,54 | 1,63 | 0,74 | fundo, água |
| **Wolf** `lobo` | ovo | 1–3 | 0,55 | 1,69 | 1,34 | oco, chão |
| **Alpha Dragon** `alfa` | não se multiplica | — | — | — | — | — |
| **Bear King** `ursorei` | não se multiplica | — | — | — | — | — |
| **Blind Knot** `nocego` | não se multiplica | — | — | — | — | — |
| **Burden** `fardo` | não se multiplica | — | — | — | — | — |
| **Colossus** `colosso` | não se multiplica | — | — | — | — | — |
| **Coral Queen** `coral` | não se multiplica | — | — | — | — | — |
| **Eclipse** `eclipse` | não se multiplica | — | — | — | — | — |
| **Faceless** `semrosto` | não se multiplica | — | — | — | — | — |
| **Leviathan** `leviata` | não se multiplica | — | — | — | — | — |
| **Onion** `cebola` | não se multiplica | — | — | — | — | — |
| **Phoenix** `fenix` | não se multiplica | — | — | — | — | — |
| **Skraev** `skraev` | não se multiplica | — | — | — | — | — |
| **Skull** `caveira` | não se multiplica | — | — | — | — | — |
| **Spearkin** `zagaia` | não se multiplica | — | — | — | — | — |
| **Spiral** `espiral` | não se multiplica | — | — | — | — | — |
| **Tower** `torre` | não se multiplica | — | — | — | — | — |
| **Wildwood Guardian** `mato` | não se multiplica | — | — | — | — | — |
| **Worm** `verme` | não se multiplica | — | — | — | — | — |

## Movimento, voz e materiais

| Espécie | Pula (altura) | Salto (distância) | Queda segura | Corpo (alto × largo) | Sabe | Na água | Voz | Deixa |
|---|---|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | espinha |
| **Arch** `arco` | 60 | 160 | 260 | 2 × 1 | — | boia | bell ×0,7 | — |
| **Bellows** `fole` | 34 | 110 | 260 | 2 × 0 | — | boia | wheeze ×1 | — |
| **Blind** `cego` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | click ×0,8 | osso |
| **Bolt** `raio` | 60 | 220 | 260 | 2 × 0 | — | boia | zap ×1 | ametista |
| **Book** `livro` | 0 | 0 | 260 | 3 × 1 | — | só vive nela | low ×1,5 | — |
| **Bugle** `corneta` | 34 | 110 | 260 | 2 × 0 | — | boia | horn ×1 | — |
| **Buoy** `boia` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | concha |
| **Cairn** `empilhado` | 24 | 130 | 260 | 3 × 1 | — | boia | stone ×0,9 | pedra |
| **Chameleon** `camaleao` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | chirp ×0,6 | bambu |
| **Cloak** `capote` | 44 | 120 | 260 | 3 × 0 | cipós | boia | click ×1,1 | madeira, bambu |
| **Clothesline** `varal` | 20 | 80 | 2000 | 2 × 0 | voar | boia | shriek ×1 | madeira, espinha |
| **Coralline** `coralino` | 0 | 0 | 260 | 3 × 0 | — | só vive nela | muda | coral |
| **Dragonfly** `libelula` | 20 | 80 | 2000 | 2 × 0 | voar | boia | buzz ×1 | — |
| **Egg** `ovo` | 34 | 110 | 260 | 2 × 0 | — | boia | chirp ×1,3 | osso |
| **Frost** `gelo` | 20 | 80 | 2000 | 2 × 0 | voar | boia | hiss ×1,1 | gelo |
| **Fury** `furia` | 56 | 190 | 260 | 3 × 1 | — | boia | roar ×1 | chifre, pyro |
| **Garden** `jardim` | 12 | 40 | 60 | 5 × 1 | — | mergulha | low ×1 | madeira |
| **Geode** `geodo` | 26 | 90 | 120 | 3 × 1 | — | mergulha | growl ×0,7 | ametista, pedra |
| **Gill** `guelra` | 38 | 120 | 260 | 2 × 0 | — | mergulha | bubble ×1,3 | concha |
| **Glimmer** `lume` | 34 | 110 | 260 | 2 × 0 | — | boia | bell ×1,2 | — |
| **Hamlet** `casario` | 34 | 110 | 260 | 2 × 0 | — | boia | click ×1,4 | concha, ferro |
| **Hammer** `martelo` | 0 | 0 | 260 | 3 × 0 | — | só vive nela | muda | espinha, osso |
| **Hand** `mao` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | click ×1,6 | ouro, ferro |
| **Horn** `chifre` | 34 | 90 | 120 | 4 × 1 | — | mergulha | roar ×0,7 | chifre |
| **Islet** `ilhota` | 0 | 0 | 260 | 3 × 2 | — | só vive nela | low ×0,8 | — |
| **Jawbone** `mandibula` | 26 | 90 | 120 | 3 × 1 | — | mergulha | roar ×0,8 | osso |
| **Kite** `pipa` | 20 | 80 | 2000 | 2 × 0 | voar | boia | shriek ×1,3 | bambu |
| **Lanternkeeper** `candeeiro` | 40 | 120 | 900 | 3 × 1 | paredes | não entra | click ×0,8 | ferro, pyro |
| **Lash** `cilio` | 20 | 80 | 2000 | 2 × 0 | voar | boia | bell ×0,8 | — |
| **Leaf** `folha` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | chirp ×0,8 | bambu, madeira |
| **Link** `elo` | 34 | 110 | 260 | 2 × 0 | — | boia | chirp ×1,5 | — |
| **Magma** `magma` | 40 | 120 | 900 | 2 × 0 | paredes, lava | não entra | growl ×0,9 | obsidiana, pyro |
| **Maw** `bocarra` | 0 | 0 | 260 | 2 × 1 | — | boia | low ×0,8 | osso |
| **Mire** `brejo` | 22 | 90 | 260 | 2 × 0 | — | mergulha | growl ×0,8 | osso, chifre |
| **Moth** `mariposa` | 20 | 80 | 2000 | 2 × 0 | voar | boia | purr ×1,2 | — |
| **Necklace** `colar` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | concha |
| **Needle** `agulha` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | espinha |
| **Peeper** `espia` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | bell ×0,6 | — |
| **Polar bear** `urso` | 26 | 90 | 120 | 3 × 1 | — | mergulha | growl ×0,75 | osso |
| **Pulse** `pulso` | 70 | 230 | 260 | 2 × 1 | — | boia | puff ×1 | pyro |
| **Radio** `radio` | 46 | 130 | 260 | 2 × 1 | — | boia | click ×1,2 | ferro |
| **Razor** `navalha` | 20 | 80 | 2000 | 2 × 0 | voar | boia | shriek ×0,8 | ferro |
| **Ribbon** `fita` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | espinha |
| **Ribs** `costela` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | click ×0,7 | osso |
| **Sailback** `veleiro` | 52 | 200 | 260 | 5 × 1 | — | boia | horn ×1,7 | osso, espinha |
| **Salamander** `salamandra` | 38 | 120 | 260 | 2 × 0 | — | mergulha | chirp ×0,9 | — |
| **Sand** `areia` | 46 | 130 | 260 | 2 × 1 | — | boia | hiss ×0,8 | pedra |
| **Scissors** `tesoura` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | ferro, concha |
| **Shadow** `sombra` | 40 | 120 | 900 | 2 × 0 | paredes | não entra | hiss ×0,9 | obsidiana |
| **Shoal** `cardume` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | espinha |
| **Siphon** `sifao` | 46 | 130 | 260 | 4 × 1 | — | boia | bubble ×0,8 | — |
| **Skipper** `saltim` | 72 | 190 | 260 | 4 × 0 | cipós | boia | chirp ×1,3 | bambu |
| **Slugpenguin** `penguin` | 43 | 104 | 700 | 3 × 0 | cipós | mergulha | nutt ×1 | — |
| **Snowman** `snowman` | 0 | 0 | 60 | 3 × 0 | — | não entra | muda | madeira, gelo |
| **Strider** `estirao` | 12 | 40 | 60 | 9 × 1 | — | mergulha | low ×1,2 | madeira |
| **Teapot** `bule` | 34 | 110 | 260 | 2 × 0 | — | mergulha | puff ×1,4 | concha |
| **Tempest** `tempestade` | 20 | 80 | 2000 | 3 × 1 | voar | boia | roar ×1,1 | meteorito |
| **Tripod** `tripe` | 46 | 130 | 260 | 2 × 1 | — | boia | click ×1 | meteorito |
| **Umbrella** `guardachuva` | 20 | 80 | 2000 | 2 × 0 | voar | boia | flap ×1,2 | madeira |
| **Veil** `veu` | 20 | 80 | 2000 | 6 × 1 | voar | boia | bell ×0,5 | — |
| **Wheel** `roda` | 0 | 0 | 260 | 2 × 0 | — | só vive nela | muda | coral |
| **Wolf** `lobo` | 46 | 130 | 260 | 2 × 1 | — | boia | wail ×1,3 | osso |
| **Alpha Dragon** `alfa` | 60 | 200 | 2000 | 5 × 2 | voar | boia | roar ×0,55 | chifre, pyro |
| **Bear King** `ursorei` | 46 | 130 | 260 | 4 × 1 | — | boia | growl ×0,55 | gelo, chifre |
| **Blind Knot** `nocego` | 56 | 150 | 900 | 3 × 0 | paredes, cipós | não entra | deep ×0,8 | osso, diamante |
| **Burden** `fardo` | 40 | 120 | 900 | 6 × 1 | paredes | não entra | stone ×0,6 | diamante, ametista |
| **Colossus** `colosso` | 40 | 120 | 900 | 6 × 1 | paredes | não entra | stone ×0,45 | meteorito, ferro |
| **Coral Queen** `coral` | 20 | 80 | 2000 | 5 × 1 | voar | boia | wail ×1 | coral, concha |
| **Eclipse** `eclipse` | 20 | 80 | 2000 | 4 × 2 | voar | boia | deep ×0,6 | obsidiana, meteorito |
| **Faceless** `semrosto` | 42 | 130 | 120 | 6 × 1 | — | mergulha | stone ×0,7 | ouro, ferro |
| **Leviathan** `leviata` | 0 | 0 | 260 | 3 × 1 | — | só vive nela | deep ×0,5 | espinha, osso |
| **Onion** `cebola` | 40 | 130 | 120 | 6 × 1 | — | mergulha | wail ×0,7 | espinha, concha |
| **Phoenix** `fenix` | 20 | 80 | 2000 | 4 × 2 | voar, lava | boia | shriek ×0,6 | fenix |
| **Skraev** `skraev` | 20 | 80 | 2000 | 5 × 1 | voar | boia | shriek ×0,55 | gelo, ametista |
| **Skull** `caveira` | 44 | 140 | 120 | 6 × 1 | — | mergulha | wail ×0,55 | osso, chifre |
| **Spearkin** `zagaia` | 64 | 200 | 900 | 4 × 0 | paredes, cipós | mergulha | shriek ×0,8 | bambu, espinha |
| **Spiral** `espiral` | 20 | 80 | 2000 | 6 × 1 | voar | boia | wail ×0,8 | gelo, diamante |
| **Tower** `torre` | 70 | 150 | 400 | 6 × 1 | paredes | não entra | deep ×0,4 | ferro, ouro |
| **Wildwood Guardian** `mato` | 40 | 120 | 900 | 5 × 0 | paredes | mergulha | roar ×0,6 | bambu, madeira |
| **Worm** `verme` | 60 | 160 | 900 | 2 × 0 | paredes | mergulha | deep ×0,7 | pedra, diamante |
