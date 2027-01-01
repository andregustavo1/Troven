# Salas

> Gerado do código por `tests/docs.test.ts`. Não editar à mão: `DOCS=1 npm test -- docs`.

116 salas em 22 regiões, numa grade só (uma tela = 48 × 24 tijolos de 8 pixels). Há 15 quedas d'água e 55 tocas.

## Coast `coast`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `co1` | 0, 8 | 3 × 1 | open | wreck | água 0,72 | dir. `co2`, baixo `co4` (queda d’água), cima `sa5` | `vi1` | esconderijo |
| `co2` | 3, 8 | 3 × 1 | open | lighthouse | — | esq. `co1`, dir. `vi2`, cima `co3`, baixo `co5` | `re3` | esconderijo |
| `co3` | 3, 6 | 2 × 2 | cliff | bridge | — | baixo `co2`, dir. `vi1`, cima `sa1`, esq. `sa5` | `ca1` | — |
| `co4` | 0, 9 | 2 × 1 | flood | — | água 0,7 | cima `co1` (queda d’água), dir. `co5`, baixo `re1` (queda d’água) | `ab3` | — |
| `co5` | 2, 9 | 4 × 1 | cave | camp | — | esq. `co4`, cima `co2`, baixo `re5`, dir. `cr5` | `re2` | esconderijo |

## Reef `reef`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `re1` | 0, 10 | 3 × 1 | flood | — | água 0,42 | cima `co4` (queda d’água), dir. `re5`, baixo `re2` (queda d’água) | — | — |
| `re2` | 0, 11 | 2 × 2 | flood | idol | água 0,2 | cima `re1` (queda d’água), dir. `re3`, dir. `re4`, baixo `ab1` (queda d’água) | `co5` | — |
| `re3` | 2, 11 | 3 × 1 | flood | — | água 0,38 | esq. `re2`, cima `re5` (queda d’água), baixo `re4` (queda d’água) | `co2` | — |
| `re4` | 2, 12 | 4 × 2 | flood | nest | água 0,22 | cima `re3` (queda d’água), esq. `re2`, baixo `ab2` (queda d’água) | `ct3` | — |
| `re5` | 3, 10 | 3 × 1 | flood | — | água 0,42 | cima `co5`, esq. `re1`, baixo `re3` (queda d’água) | `ct5` | — |

## Village `village`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `vi1` | 5, 7 | 4 × 1 | open | igloos, market, hearth | — | esq. `co3`, baixo `vi2`, cima `ca1`, dir. `va1` | `co1`, `cr5` | — |
| `vi2` | 6, 8 | 3 × 1 | cave | camp | — | esq. `co2`, cima `vi1`, baixo `cr5`, dir. `va4` | `ca2` | esconderijo |
| `ca1` | 5, 5 | 3 × 2 | built | gate, statues | — | baixo `vi1`, dir. `ca2`, cima `ca3`, esq. `sa1` | `co3`, `sa7` | — |
| `ca2` | 8, 5 | 2 × 2 | built | throne | — | esq. `ca1`, dir. `va3` | `vi2` | — |
| `ca3` | 7, 2 | 1 × 3 | shaft | tower | — | baixo `ca1`, dir. `pi6`, esq. `sa3`, esq. `sa7` | — | — |

## Valley `valley`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `va1` | 9, 7 | 3 × 1 | open | totem | — | esq. `vi1`, dir. `va2`, cima `va3`, baixo `va4` | `pi6`, `pi2` | esconderijo |
| `va2` | 12, 7 | 3 × 2 | open | arena | — | esq. `va1`, esq. `va4`, cima `va5`, dir. `bo1`, dir. `bo4`, baixo `ct2` | `va3`, `te1` | — |
| `va3` | 10, 5 | 3 × 2 | open | graves | — | esq. `ca2`, baixo `va1`, dir. `va5`, cima `pi1` | `va2` | esconderijo |
| `va4` | 9, 8 | 3 × 1 | cave | nest | — | esq. `vi2`, cima `va1`, dir. `va2`, baixo `ct1` | `ct3`, `mi1` | esconderijo |
| `va5` | 13, 5 | 3 × 2 | open | lake | — | esq. `va3`, baixo `va2`, dir. `bo2`, cima `pi2` | `pi4` | — |

## Peaks `peaks`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `pi1` | 10, 2 | 2 × 3 | cliff | bridge | — | baixo `va3`, esq. `pi6`, dir. `pi2`, dir. `pi3` | — | esconderijo |
| `pi2` | 12, 3 | 3 × 2 | cliff | torii | — | baixo `va5`, esq. `pi1`, cima `pi3`, dir. `pi5` | `va1` | — |
| `pi3` | 12, 0 | 2 × 3 | cliff | clock, nest | — | esq. `pi1`, baixo `pi2`, dir. `pi4` | `pi5`, `cp4` | esconderijo |
| `pi4` | 14, 1 | 3 × 2 | cliff | bridge, shrine | — | esq. `pi3`, baixo `pi5`, dir. `cp4` | `va5`, `bo2` | — |
| `pi5` | 15, 3 | 3 × 2 | cliff | nest | — | esq. `pi2`, cima `pi4`, baixo `bo2`, dir. `cp1` | `pi3` | esconderijo |
| `pi6` | 8, 3 | 2 × 2 | cliff | — | — | esq. `ca3`, dir. `pi1` | `va1`, `sa6` | — |

## Forest `forest`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `bo1` | 15, 7 | 3 × 1 | forest | totem | — | esq. `va2`, dir. `bo3`, cima `bo2`, baixo `bo4` | `ct2` | esconderijo |
| `bo2` | 16, 5 | 3 × 2 | forest | bigTree | — | esq. `va5`, cima `pi5`, baixo `bo1`, dir. `bo5`, cima `cp1` | `pi4` | — |
| `bo3` | 18, 7 | 3 × 1 | forest | bamboo | — | esq. `bo1`, cima `bo5`, baixo `pa1`, dir. `ru1` | `ru2`, `cp3` | — |
| `bo4` | 15, 8 | 3 × 1 | cave | camp | — | esq. `va2`, cima `bo1`, dir. `pa1`, baixo `ct6` | `pa3`, `mi6` | esconderijo |
| `bo5` | 19, 5 | 2 × 2 | forest | giant, nest | — | esq. `bo2`, baixo `bo3`, dir. `ru2`, cima `cp1` | `pa1` | — |

## Swamp `swamp`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `pa1` | 18, 8 | 3 × 1 | open | — | água 0,74 | cima `bo3`, esq. `bo4`, dir. `pa2`, baixo `pa3` (queda d’água) | `bo5` | esconderijo |
| `pa2` | 21, 8 | 3 × 2 | forest | shrine | água 0,82 | esq. `pa1`, esq. `pa3`, cima `ru1`, baixo `pa4` (queda d’água), dir. `ru5` | `os3` | — |
| `pa3` | 18, 9 | 3 × 2 | flood | idol | água 0,55 | cima `pa1` (queda d’água), dir. `pa2`, dir. `pa4`, esq. `ct6`, baixo `fu1` | `bo4` | esconderijo |
| `pa4` | 21, 10 | 2 × 2 | flood | nest, drowned | água 0,22 | cima `pa2` (queda d’água), esq. `pa3`, dir. `os1`, dir. `os3`, esq. `fu1`, baixo `fu2` | `cm2` | — |

## Ruins `ruins`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `ru1` | 21, 7 | 3 × 1 | open | spears, graves | — | esq. `bo3`, baixo `pa2`, dir. `ru4`, cima `ru2` | `os1`, `pl3` | esconderijo |
| `ru2` | 21, 5 | 2 × 2 | built | tower | — | esq. `bo5`, baixo `ru1`, dir. `ru3`, cima `pl1` | `bo3` | — |
| `ru3` | 23, 5 | 4 × 2 | built | arena, statues | — | esq. `ru2`, baixo `ru4`, dir. `vu2`, cima `pl2` | `ru5` | — |
| `ru4` | 24, 7 | 3 × 1 | open | giant, spears | — | esq. `ru1`, cima `ru3`, baixo `ru5`, dir. `vu1` | `vu2` | esconderijo |
| `ru5` | 24, 8 | 2 × 2 | built | graves, mural | — | esq. `pa2`, cima `ru4`, baixo `os1`, dir. `vu5` | `ru3` | — |

## Giants' Graveyard `bones`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `os1` | 23, 10 | 3 × 1 | cave | ribcage | — | esq. `pa4`, cima `ru5`, dir. `os2`, baixo `os3` | `ru1`, `ct6`, `fu6` | esconderijo |
| `os2` | 26, 10 | 3 × 2 | ribs | giant, nest | — | esq. `os1`, esq. `os3`, baixo `os4`, cima `vu5`, dir. `qu1` | `cr3`, `qu5` | — |
| `os3` | 23, 11 | 3 × 2 | ribs | ribcage | — | esq. `pa4`, cima `os1`, dir. `os2`, dir. `os4`, esq. `fu2`, baixo `cm1` | `pa2` | — |
| `os4` | 26, 12 | 2 × 1 | cave | idol | — | cima `os2`, esq. `os3`, baixo `cm1` | `cr4` | esconderijo |

## Volcano `volcano`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `vu1` | 27, 7 | 3 × 1 | open | geyser | — | esq. `ru4`, cima `vu2`, baixo `vu5`, dir. `cr1` | `vu3` | esconderijo |
| `vu2` | 27, 5 | 2 × 2 | cliff | — | — | esq. `ru3`, baixo `vu1`, dir. `vu3`, cima `vu4`, cima `pl2` | `ru4` | — |
| `vu3` | 29, 5 | 3 × 2 | cave | geyser | lava 0,88 | esq. `vu2`, cima `vu4`, baixo `cr1` | `vu1`, `pl6` | esconderijo |
| `vu4` | 28, 2 | 3 × 3 | bowl | nest | lava 0,94 | baixo `vu2`, baixo `vu3`, esq. `pl3`, cima `pl5` | `cr2` | — |
| `vu5` | 26, 8 | 4 × 2 | cave | — | lava 0,9 | esq. `ru5`, baixo `os2`, cima `vu1`, dir. `cr3`, baixo `qu1` | `cr1`, `cm4` | esconderijo |

## Crater `crater`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `cr1` | 30, 7 | 2 × 1 | open | — | — | esq. `vu1`, cima `vu3`, dir. `cr2`, baixo `cr3` | `vu5`, `pl5` | esconderijo |
| `cr2` | 32, 6 | 4 × 3 | bowl | meteor | — | esq. `cr1`, baixo `cr4`, dir. `du1` | `vu4` | — |
| `cr3` | 30, 8 | 2 × 2 | cave | — | — | esq. `vu5`, cima `cr1`, dir. `cr4` | `os2`, `qu2` | esconderijo |
| `cr4` | 32, 9 | 3 × 2 | cave | crystalHeart, nest | — | esq. `cr3`, cima `cr2`, esq. `qu1` | `os4`, `du3` | — |

## Crystal Caves `crystal`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `cr5` | 6, 9 | 3 × 1 | cave | — | — | esq. `co5`, cima `vi2`, dir. `ct1`, baixo `ct3` | `vi1` | esconderijo |
| `ct1` | 9, 9 | 3 × 2 | cave | crystalHeart | — | cima `va4`, esq. `cr5`, dir. `ct2`, esq. `ct3`, dir. `ct4`, baixo `ct5` | — | esconderijo |
| `ct2` | 12, 9 | 3 × 1 | cave | — | — | cima `va2`, esq. `ct1`, baixo `ct4`, dir. `ct6` | `bo1` | esconderijo |
| `ct3` | 7, 10 | 2 × 3 | shaft | — | água 0,78 | cima `cr5`, dir. `ct1`, dir. `ct5`, baixo `ab5` (queda d’água) | `va4`, `re4` | — |
| `ct4` | 12, 10 | 3 × 2 | cave | web, nest | — | esq. `ct1`, cima `ct2`, esq. `ct5`, dir. `te1`, baixo `mi1` | — | esconderijo |
| `ct5` | 9, 11 | 3 × 2 | flood | lake | água 0,66 | cima `ct1`, esq. `ct3`, dir. `ct4`, dir. `mi1`, baixo `mi3` | `re5` | — |
| `ct6` | 15, 9 | 3 × 1 | cave | camp | — | cima `bo4`, dir. `pa3`, esq. `ct2`, baixo `te1` | `os1`, `mi5`, `fu3` | esconderijo |

## Temple `temple`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `te1` | 15, 10 | 3 × 1 | built | mural, gate | — | cima `ct6`, esq. `ct4`, baixo `te2` | `va2` | — |
| `te2` | 15, 11 | 2 × 1 | temple | forge | — | cima `te1` | — | — |

## Salt Flats `salt`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `sa1` | 1, 5 | 4 × 1 | open | pier | — | baixo `co3`, dir. `ca1`, cima `sa2`, cima `sa3`, baixo `sa4` | — | esconderijo |
| `sa2` | 0, 3 | 4 × 2 | open | ark | — | baixo `sa1`, dir. `sa3`, cima `sa6` | `sa4` | vazia |
| `sa3` | 4, 3 | 3 × 2 | open | — | água 0,86 | baixo `sa1`, esq. `sa2`, dir. `ca3`, cima `sa7` | — | calma, vazia |
| `sa4` | 0, 6 | 3 × 1 | cave | saltmen | — | cima `sa1`, baixo `sa5` | `sa2` | esconderijo |
| `sa5` | 0, 7 | 3 × 1 | cave | — | — | cima `sa4`, baixo `co1`, dir. `co3` | — | calma |
| `sa6` | 1, 1 | 4 × 2 | open | — | — | baixo `sa2`, dir. `sa7` | `pi6` | esconderijo, calma |
| `sa7` | 5, 1 | 2 × 2 | cliff | nest | — | baixo `sa3`, esq. `sa6`, dir. `ca3` | `ca1` | — |

## Abyss `abyss`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `ab1` | 0, 13 | 2 × 2 | flood | — | água 0,16 | cima `re2` (queda d’água), dir. `ab2`, baixo `ab3` (queda d’água) | — | calma |
| `ab2` | 2, 14 | 4 × 1 | flood | — | água 0,18 | esq. `ab1`, cima `re4` (queda d’água), baixo `ab4` (queda d’água), dir. `ab5` | — | — |
| `ab3` | 0, 15 | 3 × 2 | built | city | água 0,1 | cima `ab1` (queda d’água), dir. `ab4`, baixo `ab6` (queda d’água) | `co4` | — |
| `ab4` | 3, 15 | 4 × 2 | flood | vents | água 0,12 | cima `ab2` (queda d’água), esq. `ab3`, baixo `ab6` (queda d’água), dir. `ab7` | — | — |
| `ab5` | 6, 13 | 3 × 2 | flood | — | água 0,5 | esq. `ab2`, cima `ct3` (queda d’água), dir. `mi3`, baixo `ab7` (queda d’água) | — | esconderijo |
| `ab6` | 1, 17 | 5 × 2 | flood | whale | água 0,1 | cima `ab3` (queda d’água), cima `ab4` (queda d’água) | `mi7` | calma |
| `ab7` | 7, 15 | 2 × 2 | flood | bell | água 0,4 | esq. `ab4`, cima `ab5` (queda d’água), dir. `mi7` | — | — |

## Mine `mine`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `mi1` | 12, 12 | 3 × 1 | mine | camp | — | cima `ct4`, esq. `ct5`, dir. `mi2`, baixo `mi4` | `va4` | esconderijo |
| `mi2` | 15, 12 | 2 × 3 | shaft | lift | — | esq. `mi1`, esq. `mi4`, baixo `mi6`, dir. `fu3` | — | — |
| `mi3` | 9, 13 | 3 × 2 | mine | rails | — | esq. `ab5`, cima `ct5`, dir. `mi4`, baixo `mi7` | — | — |
| `mi4` | 12, 13 | 3 × 2 | mine | rails, nest | — | cima `mi1`, dir. `mi2`, esq. `mi3`, baixo `mi5` | — | esconderijo |
| `mi5` | 11, 15 | 4 × 1 | mine | cavein | — | cima `mi4`, dir. `mi6`, esq. `mi7` | `ct6` | calma |
| `mi6` | 15, 15 | 3 × 2 | cave | drill | — | cima `mi2`, esq. `mi5`, dir. `fu5` | `bo4` | esconderijo |
| `mi7` | 9, 15 | 2 × 2 | flood | — | água 0,6 | esq. `ab7`, cima `mi3`, dir. `mi5` | `ab6` | calma |

## Mushroom Woods `fungi`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `fu1` | 18, 11 | 3 × 2 | caps | — | — | cima `pa3`, dir. `pa4`, baixo `fu3` | — | esconderijo |
| `fu2` | 21, 12 | 2 × 2 | caps | nest | — | cima `pa4`, dir. `os3`, esq. `fu3`, baixo `fu4` | `qu4` | — |
| `fu3` | 17, 13 | 4 × 2 | caps | eldercap | — | esq. `mi2`, cima `fu1`, dir. `fu2`, dir. `fu4`, baixo `fu5` | `ct6` | esconderijo |
| `fu4` | 21, 14 | 3 × 2 | caps | ring | água 0,86 | cima `fu2`, esq. `fu3`, baixo `fu6`, dir. `cm1` | — | — |
| `fu5` | 18, 15 | 3 × 2 | caps | shrine | — | esq. `mi6`, cima `fu3`, dir. `fu6` | — | esconderijo |
| `fu6` | 21, 16 | 4 × 1 | cave | — | — | cima `fu4`, esq. `fu5`, dir. `cm4` | `os1` | calma |

## Hive `hive`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `cm1` | 24, 13 | 4 × 2 | comb | queen | — | esq. `fu4`, cima `os3`, cima `os4`, baixo `cm2`, baixo `cm3`, dir. `qu3` | — | — |
| `cm2` | 24, 15 | 3 × 1 | comb | — | — | cima `cm1`, dir. `cm3`, baixo `cm4` | `pa4` | esconderijo, calma |
| `cm3` | 27, 15 | 2 × 2 | comb | honeyfall | água 0,74 | cima `cm1`, esq. `cm2`, dir. `qu5` | — | — |
| `cm4` | 25, 16 | 2 × 1 | comb | nest | — | cima `cm2`, esq. `fu6` | `vu5` | esconderijo |

## Canopy `canopy`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `cp1` | 18, 4 | 4 × 1 | boughs | — | — | baixo `bo2`, baixo `bo5`, esq. `pi5`, dir. `pl1`, cima `cp2`, cima `cp3` | — | — |
| `cp2` | 18, 2 | 3 × 2 | boughs | treehouse | — | baixo `cp1`, dir. `cp3`, cima `cp4` | `pl4` | esconderijo |
| `cp3` | 21, 2 | 2 × 2 | boughs | nest | — | baixo `cp1`, esq. `cp2`, cima `cp5`, dir. `pl3` | `bo3` | — |
| `cp4` | 17, 0 | 4 × 2 | boughs | bloom | — | baixo `cp2`, esq. `pi4`, dir. `cp5` | `pi3` | calma |
| `cp5` | 21, 0 | 3 × 2 | boughs | idol | — | baixo `cp3`, esq. `cp4`, dir. `pl4` | — | esconderijo |

## Plains `plains`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `pl1` | 22, 4 | 3 × 1 | open | windmill | — | esq. `cp1`, baixo `ru2`, dir. `pl2`, cima `pl3` | — | esconderijo |
| `pl2` | 25, 4 | 3 × 1 | open | balloon | — | esq. `pl1`, baixo `ru3`, baixo `vu2` | — | — |
| `pl3` | 23, 2 | 5 × 2 | dune | monoliths | — | esq. `cp3`, baixo `pl1`, cima `pl4`, dir. `vu4` | `ru1` | vazia |
| `pl4` | 24, 0 | 4 × 2 | open | windmill | — | baixo `pl3`, esq. `cp5`, dir. `pl5` | `cp2` | esconderijo, calma |
| `pl5` | 28, 0 | 4 × 2 | open | observatory | — | esq. `pl4`, baixo `vu4`, dir. `pl6` | `cr1` | — |
| `pl6` | 32, 1 | 3 × 2 | cliff | bridge | — | esq. `pl5` | `vu3` | esconderijo, calma |

## Burnt Woods `ashwood`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `qu1` | 29, 10 | 3 × 2 | forest | watch | — | cima `vu5`, esq. `os2`, dir. `cr4`, dir. `qu2`, baixo `qu3` | `du6` | esconderijo |
| `qu2` | 32, 11 | 4 × 2 | forest | — | — | esq. `qu1`, baixo `qu4`, dir. `du6` | `cr3` | calma |
| `qu3` | 28, 12 | 4 × 2 | forest | hamlet | — | esq. `cm1`, cima `qu1`, dir. `qu4`, baixo `qu5` | — | esconderijo |
| `qu4` | 32, 13 | 4 × 1 | forest | graves | — | cima `qu2`, esq. `qu3`, baixo `qu5` | `fu2` | — |
| `qu5` | 29, 14 | 4 × 2 | forest | sprout, lake | — | esq. `cm3`, cima `qu3`, cima `qu4` | `os2` | esconderijo |

## Desert `dunes`

| Sala | Posição (x, y) | Telas | Estilo | Marcos | Água / lava | Passagens | Tocas | Notas |
|---|---|---|---|---|---|---|---|---|
| `du1` | 36, 6 | 4 × 2 | dune | fulgur | — | esq. `cr2`, dir. `du2`, baixo `du3`, baixo `du4` | — | esconderijo |
| `du2` | 40, 5 | 4 × 2 | dune | colossus | — | esq. `du1`, baixo `du5` | `du4` | calma, vazia |
| `du3` | 36, 8 | 3 × 2 | built | tomb, mural | — | cima `du1`, dir. `du4`, baixo `du6` | `cr4` | — |
| `du4` | 39, 8 | 3 × 2 | dune | oasis | água 0,84 | cima `du1`, esq. `du3`, dir. `du5`, baixo `du7` | `du2` | esconderijo |
| `du5` | 42, 7 | 4 × 2 | dune | fulgur | — | cima `du2`, esq. `du4` | `du7` | calma, vazia |
| `du6` | 36, 10 | 4 × 2 | cave | statues | — | esq. `qu2`, cima `du3`, dir. `du7` | `qu1` | esconderijo |
| `du7` | 40, 10 | 4 × 2 | built | hourglass | — | cima `du4`, esq. `du6` | `du5` | — |
