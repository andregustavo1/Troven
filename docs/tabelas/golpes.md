# Golpes

> Gerado do código por `tests/docs.test.ts`. Não editar à mão: `DOCS=1 npm test -- docs`.

Alcance de corpo a corpo, dano (o jogador tem 4 de vida), duração do golpe e da recuperação em segundos de jogo, velocidade do bote ou do projétil, raio, empurrão e chance relativa. O aviso antes de cada golpe não está aqui: é sorteado a cada vez (ver [combate.md](../combate.md)).

| Espécie | Golpe | Alcance | Dano | Golpe (s) | Recupera (s) | Velocidade | Raio | Empurrão | Chance | Quantos | Só em |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Abyssal** `abissal` | bite | 0–12 | 6 | 0,2 | 0,45 | 190 | 6 | 90 | 1 | — | swim |
| **Arch** `arco` | bite | 0–9 | 2 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Arch** `arco` | leap | 22–80 | 2,2 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Bellows** `fole` | butt | 0–10 | 1,2 | 0,2 | 0,5 | 150 | 2 | 260 | 1 | — | — |
| **Blind** `cego` | bite | 0–9 | 4,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Blind** `cego` | leap | 22–100 | 4,2 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Bolt** `raio` | charge | 26–170 | 4 | 0,42 | 0,8 | 330 | 2 | 240 | 1 | — | — |
| **Bolt** `raio` | bite | 0–9 | 3,4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Bugle** `corneta` | spit (ring) | 0–90 | 0,5 | 0,2 | 0,75 | 150 | 3 | 280 | 0,8 | — | — |
| **Buoy** `boia` | sting | 4–12 | 1,8 | 0,2 | 0,55 | 40 | 8 | 70 | 1 | — | swim |
| **Cairn** `empilhado` | spit (stone) | 40–190 | 3,4 | 0,2 | 0,75 | 230 | 3 | 90 | 0,8 | — | — |
| **Cairn** `empilhado` | slam | 0–30 | 4,6 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Chameleon** `camaleao` | spit (gum) | 20–130 | 1,6 | 0,2 | 0,75 | 200 | 3 | -230 | 0,8 | — | — |
| **Chameleon** `camaleao` | bite | 0–9 | 4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Cloak** `capote` | spear | 4–24 | 3,6 | 0,2 | 0,5 | 60 | 7 | 90 | 1 | — | — |
| **Cloak** `capote` | spit (spike) | 40–150 | 3 | 0,2 | 0,75 | 200 | 3 | 90 | 0,35 | — | — |
| **Clothesline** `varal` | dive | 18–170 | 3,6 | 0,6 | 0,7 | 270 | 2 | 170 | 1 | — | fly, air |
| **Clothesline** `varal` | bite | 0–9 | 2,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Coralline** `coralino` | bite | 0–12 | 5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | swim |
| **Coralline** `coralino` | butt | 0–14 | 4 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | swim |
| **Dragonfly** `libelula` | bite | 0–9 | 1 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Egg** `ovo` | bite | 0–9 | 1,5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Egg** `ovo` | leap | 22–60 | 1,8 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Frost** `gelo` | dive | 18–170 | 4 | 0,6 | 0,7 | 270 | 2 | 170 | 1 | — | fly, air |
| **Frost** `gelo` | bite | 0–9 | 3,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Frost** `gelo` | spit (frost) | 40–170 | 1,6 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | — | — |
| **Fury** `furia` | bite | 0–9 | 7 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Fury** `furia` | leap | 22–130 | 6 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Fury** `furia` | tail | 0–24 | 4 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Garden** `jardim` | stomp | 0–22 | 6 | 0,3 | 0,9 | 0 | 22 | 150 | 1 | — | — |
| **Garden** `jardim` | tail | 0–24 | 5 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Geode** `geodo` | charge | 26–150 | 6 | 0,75 | 0,8 | 210 | 2 | 240 | 1 | — | — |
| **Geode** `geodo` | tail | 0–24 | 4 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Geode** `geodo` | butt | 0–12 | 4 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Gill** `guelra` | bite | 0–8 | 1,4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Gill** `guelra` | butt | 0–12 | 1 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Hamlet** `casario` | snap | 0–12 | 2,5 | 0,18 | 0,6 | 70 | 6 | 60 | 1 | — | — |
| **Hammer** `martelo` | charge | 26–160 | 6 | 0,75 | 0,8 | 290 | 2 | 240 | 1 | — | swim |
| **Hammer** `martelo` | bite | 0–10 | 4,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | swim |
| **Hand** `mao` | grab | 0–22 | 1 | 0,3 | 0,6 | 50 | 7 | -120 | 1 | — | — |
| **Horn** `chifre` | charge | 26–150 | 8 | 0,75 | 0,8 | 250 | 2 | 240 | 1 | — | — |
| **Horn** `chifre` | butt | 0–12 | 5 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Islet** `ilhota` | butt | 0–14 | 5 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | swim |
| **Jawbone** `mandibula` | bite | 0–14 | 8 | 0,2 | 0,8 | 110 | 7 | 90 | 1 | — | — |
| **Jawbone** `mandibula` | butt | 0–12 | 4 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Kite** `pipa` | sting | 4–26 | 3 | 0,2 | 0,55 | 40 | 3 | 70 | 1 | — | — |
| **Kite** `pipa` | dive | 18–170 | 2,6 | 0,6 | 0,7 | 270 | 2 | 170 | 1 | — | fly, air |
| **Lanternkeeper** `candeeiro` | spit (ember) | 40–120 | 2 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 2 | — |
| **Lanternkeeper** `candeeiro` | stomp | 0–12 | 2 | 0,3 | 0,9 | 0 | 12 | 150 | 1 | — | — |
| **Lash** `cilio` | butt | 0–12 | 0,8 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Leaf** `folha` | leap | 22–100 | 4 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Leaf** `folha` | bite | 0–9 | 3,5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Link** `elo` | bite | 0–9 | 1,2 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Link** `elo` | leap | 22–60 | 1,6 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Magma** `magma` | bite | 0–9 | 5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Magma** `magma` | spit (ember) | 40–170 | 3 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | — | — |
| **Magma** `magma` | tail | 0–24 | 3 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Maw** `bocarra` | snap | 0–6 | 8 | 0,24 | 1,4 | 0 | 14 | 30 | 1 | — | — |
| **Mire** `brejo` | leap | 22–80 | 5 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Mire** `brejo` | bite | 0–9 | 5,5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Mire** `brejo` | tail | 0–24 | 3 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Moth** `mariposa` | spit (dust) | 0–60 | 0,8 | 0,2 | 0,75 | 90 | 3 | 90 | 0,8 | — | — |
| **Necklace** `colar` | tail | 0–20 | 1,4 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | swim |
| **Needle** `agulha` | charge | 26–120 | 2 | 0,4 | 0,8 | 330 | 2 | 240 | 1 | — | swim |
| **Polar bear** `urso` | swipe | 0–18 | 2,6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Polar bear** `urso` | charge | 26–130 | 2,4 | 0,75 | 0,8 | 190 | 2 | 240 | 1 | — | — |
| **Polar bear** `urso` | slam | 0–24 | 2,6 | 0,32 | 0,8 | 0 | 26 | 180 | 1 | — | — |
| **Polar bear** `urso` | bite | 0–12 | 2,2 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Pulse** `pulso` | leap | 22–150 | 4,6 | 0,55 | 0,55 | 280 | 5 | 130 | 1 | — | — |
| **Pulse** `pulso` | bite | 0–9 | 4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Radio** `radio` | bite | 0–9 | 4 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Radio** `radio` | leap | 22–100 | 3,8 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Razor** `navalha` | dive | 18–200 | 5 | 0,6 | 0,7 | 320 | 2 | 170 | 1 | — | fly, air |
| **Razor** `navalha` | swipe | 0–12 | 3,6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Ribbon** `fita` | tail | 0–24 | 1,6 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | swim |
| **Ribs** `costela` | spear | 4–24 | 5 | 0,2 | 0,5 | 60 | 7 | 90 | 1 | — | — |
| **Ribs** `costela` | swipe | 0–12 | 4 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Sailback** `veleiro` | bite | 0–14 | 2,6 | 0,16 | 0,4 | 60 | 3 | 90 | 1 | — | — |
| **Sailback** `veleiro` | stomp | 0–14 | 3 | 0,3 | 0,9 | 0 | 12 | 150 | 1 | — | — |
| **Salamander** `salamandra` | bite | 0–9 | 3 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Salamander** `salamandra` | tail | 0–24 | 2 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Sand** `areia` | leap | 22–70 | 5 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Sand** `areia` | bite | 0–9 | 4,6 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Scissors** `tesoura` | snap | 0–14 | 5 | 0,18 | 0,6 | 150 | 6 | 60 | 1 | — | swim |
| **Shadow** `sombra` | bite | 0–9 | 5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Shadow** `sombra` | swipe | 0–12 | 3,6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Siphon** `sifao` | spit (water) | 40–130 | 1,4 | 0,2 | 0,75 | 200 | 3 | 200 | 0,8 | — | — |
| **Siphon** `sifao` | stomp | 0–14 | 2,6 | 0,3 | 0,9 | 0 | 14 | 150 | 1 | — | — |
| **Skipper** `saltim` | butt | 0–20 | 1,6 | 0,2 | 0,5 | 210 | 2 | 280 | 1 | — | — |
| **Snowman** `snowman` | swipe | 0–14 | 4 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Strider** `estirao` | stomp | 0–22 | 6 | 0,3 | 0,9 | 0 | 22 | 150 | 1 | — | — |
| **Teapot** `bule` | spit (water) | 0–120 | 0,6 | 0,2 | 0,75 | 200 | 3 | 230 | 0,8 | — | — |
| **Tempest** `tempestade` | dive | 18–170 | 6,5 | 0,6 | 0,7 | 270 | 2 | 170 | 1 | — | fly, air |
| **Tempest** `tempestade` | spit (bolt) | 40–220 | 4 | 0,2 | 0,75 | 380 | 3 | 90 | 0,8 | — | — |
| **Tempest** `tempestade` | bite | 0–9 | 5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Tripod** `tripe` | charge | 26–150 | 4 | 0,75 | 0,8 | 260 | 2 | 240 | 1 | — | — |
| **Tripod** `tripe` | swipe | 0–12 | 3 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Umbrella** `guardachuva` | butt | 0–12 | 1,2 | 0,2 | 0,5 | 150 | 2 | 220 | 1 | — | — |
| **Wheel** `roda` | charge | 26–110 | 3 | 0,75 | 0,8 | 240 | 2 | 240 | 1 | — | swim |
| **Wolf** `lobo` | bite | 0–12 | 1,5 | 0,2 | 0,45 | 110 | 4 | 90 | 1 | — | — |
| **Wolf** `lobo` | leap | 22–96 | 1,9 | 0,55 | 0,55 | 220 | 5 | 130 | 1 | — | — |
| **Wolf** `lobo` | swipe | 0–14 | 1,2 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Alpha Dragon** `alfa` | bite | 0–46 | 11 | 0,2 | 0,45 | 110 | 11 | 50 | 1 | — | — |
| **Alpha Dragon** `alfa` | leap | 22–150 | 11 | 0,55 | 0,55 | 220 | 12 | 130 | 1 | — | — |
| **Alpha Dragon** `alfa` | tail | 0–24 | 8 | 0,26 | 0,5 | 0 | 2 | 190 | 1 | — | — |
| **Alpha Dragon** `alfa` | spit (flame) | 40–250 | 4 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 3 | — |
| **Bear King** `ursorei` | swipe | 0–30 | 6 | 0,24 | 0,45 | 60 | 11 | 130 | 1 | — | — |
| **Bear King** `ursorei` | slam | 0–42 | 6,5 | 0,32 | 0,8 | 0 | 62 | 180 | 1 | — | — |
| **Bear King** `ursorei` | charge | 26–180 | 6 | 0,75 | 0,8 | 240 | 2 | 240 | 1 | — | — |
| **Bear King** `ursorei` | bite | 0–20 | 5 | 0,2 | 0,45 | 110 | 8 | 90 | 1 | — | — |
| **Blind Knot** `nocego` | grab | 0–40 | 12 | 0,4 | 1 | 120 | 12 | -120 | 1 | — | — |
| **Burden** `fardo` | slam | 0–40 | 7 | 0,32 | 0,8 | 0 | 60 | 180 | 1 | — | — |
| **Burden** `fardo` | swipe | 0–18 | 4,6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Burden** `fardo` | spit (spike) | 40–200 | 3,6 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 3 | — |
| **Colossus** `colosso` | swipe | 0–44 | 7 | 0,24 | 0,45 | 60 | 10 | 130 | 1 | — | — |
| **Colossus** `colosso` | slam | 0–44 | 7 | 0,32 | 0,8 | 0 | 70 | 180 | 1 | — | — |
| **Colossus** `colosso` | spit (bolt) | 40–240 | 4 | 0,2 | 0,75 | 330 | 3 | 90 | 0,8 | — | — |
| **Coral Queen** `coral` | swipe | 0–16 | 5 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Coral Queen** `coral` | spit (moon) | 40–220 | 4 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 2 | — |
| **Coral Queen** `coral` | slam | 0–30 | 5 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Eclipse** `eclipse` | grab | 0–40 | 12 | 0,5 | 1,2 | 160 | 14 | -120 | 1 | — | — |
| **Faceless** `semrosto` | swipe | 0–40 | 6,5 | 0,24 | 0,45 | 60 | 9 | 130 | 1 | — | — |
| **Faceless** `semrosto` | charge | 26–170 | 6 | 0,75 | 0,8 | 260 | 2 | 240 | 1 | — | — |
| **Faceless** `semrosto` | slam | 0–30 | 6 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Leviathan** `leviata` | bite | 0–26 | 14 | 0,42 | 1,5 | 260 | 13 | 40 | 1 | — | swim |
| **Onion** `cebola` | grab | 0–34 | 5 | 0,3 | 0,6 | 50 | 7 | -120 | 1 | — | — |
| **Onion** `cebola` | swipe | 0–30 | 5 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Onion** `cebola` | spit (dust) | 0–80 | 2 | 0,2 | 0,75 | 110 | 3 | 90 | 0,8 | 5 | — |
| **Phoenix** `fenix` | dive | 18–230 | 6 | 0,6 | 0,7 | 330 | 2 | 170 | 1 | — | fly, air |
| **Phoenix** `fenix` | spit (flame) | 40–230 | 3,4 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 3 | — |
| **Phoenix** `fenix` | swipe | 0–12 | 4 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Skraev** `skraev` | dive | 18–230 | 6 | 0,6 | 0,7 | 320 | 2 | 170 | 1 | — | fly, air |
| **Skraev** `skraev` | swipe | 0–30 | 5,5 | 0,24 | 0,45 | 60 | 11 | 130 | 1 | — | — |
| **Skraev** `skraev` | spit (moon) | 40–230 | 3,6 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 2 | — |
| **Skull** `caveira` | swipe | 0–20 | 5 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Skull** `caveira` | spit (flame) | 40–210 | 3,6 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 2 | — |
| **Skull** `caveira` | slam | 0–30 | 5 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Spearkin** `zagaia` | spear | 4–30 | 3,4 | 0,16 | 0,26 | 130 | 4 | 90 | 1 | — | — |
| **Spearkin** `zagaia` | spit (spike) | 60–260 | 3 | 0,14 | 0,3 | 340 | 3 | 90 | 0,8 | 1 | — |
| **Spearkin** `zagaia` | leap | 22–150 | 4 | 0,55 | 0,4 | 300 | 5 | 130 | 1 | — | — |
| **Spearkin** `zagaia` | sting | 4–26 | 3 | 0,2 | 0,4 | 40 | 3 | 150 | 1 | — | — |
| **Spiral** `espiral` | grab | 0–30 | 5 | 0,3 | 0,6 | 50 | 7 | -120 | 1 | — | — |
| **Spiral** `espiral` | swipe | 0–28 | 5 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Spiral** `espiral` | spit (ring) | 40–210 | 2,6 | 0,2 | 0,75 | 200 | 3 | 260 | 0,8 | 3 | — |
| **Tower** `torre` | stomp | 0–40 | 12 | 0,45 | 1,1 | 0 | 34 | 150 | 1 | — | — |
| **Wildwood Guardian** `mato` | swipe | 0–26 | 6 | 0,24 | 0,45 | 60 | 6 | 130 | 1 | — | — |
| **Wildwood Guardian** `mato` | slam | 0–30 | 6 | 0,32 | 0,8 | 0 | 34 | 180 | 1 | — | — |
| **Wildwood Guardian** `mato` | spit (seed) | 40–190 | 3 | 0,2 | 0,75 | 200 | 3 | 90 | 0,8 | 3 | — |
| **Worm** `verme` | bite | 0–24 | 12 | 0,4 | 1,2 | 260 | 11 | 60 | 1 | — | — |
| **Worm** `verme` | leap | 22–90 | 12 | 0,55 | 0,55 | 260 | 11 | 130 | 1 | — | — |
