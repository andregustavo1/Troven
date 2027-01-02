# Constantes

> Gerado do código por `tests/docs.test.ts`. Não editar à mão: `DOCS=1 npm test -- docs`.

Os números que valem para todos, direto do código. O que cada um faz está nos textos de `docs/`.

## Andar do tempo e avisos `src/pace.ts, src/living.ts`

| Nome | Valor |
|---|---|
| `PACE` | 0,92 |
| `avisoMinimo` | 0,45 |
| `avisoMaximo` | 0,7 |
| `atordoamentoDoParry` | 0,5 |

## Movimento do pinguim `src/player.ts`

| Nome | Valor |
|---|---|
| `runSpeed` | 112,5 |
| `aimDash` | 0,25 |
| `groundAccel` | 850 |
| `groundDrag` | 4,5 |
| `friction` | 360 |
| `frictionDrag` | 3,2 |
| `turnPush` | 400 |
| `airAccel` | 560 |
| `airDrag` | 1,2 |
| `airFriction` | 150 |
| `gravity` | 800 |
| `fallGravity` | 1,4 |
| `maxFall` | 380 |
| `jumpHeight` | 44 |
| `duckTime` | 0,3 |
| `pounceTap` | 0,13 |
| `pounceCharge` | 0,35 |
| `pounceSpeed` | 360 |
| `pounceHeight` | 12 |
| `pounceTime` | 0,16 |
| `pounceBrake` | 2400 |
| `launchTime` | 0,12 |
| `overBrake` | 900 |
| `slideSpeed` | 280 |
| `slideBrake` | 500 |
| `slideMax` | 360 |
| `slideTime` | 0,38 |
| `slideCooldown` | 0,95 |
| `slideJumpWait` | 0,18 |
| `slideJumpSpeed` | 210 |
| `slideJumpHeight` | 32 |
| `carryBrake` | 130 |
| `wallJumpHeight` | 44 |
| `wallSpeed` | 170 |
| `wallTime` | 0,14 |
| `wallGrace` | 0,08 |
| `wallFall` | 48 |
| `wallGrip` | 1500 |
| `throughTime` | 0,15 |
| `buffer` | 0,12 |
| `halfWidth` | 8 |
| `height` | 27 |
| `solidHeight` | 22 |
| `duckHeight` | 13 |
| `duckHurtHeight` | 10 |
| `foot` | 5 |
| `step` | 8 |
| `edgeGrace` | 0,07 |
| `sink` | 0,16 |
| `climbUp` | 92 |
| `climbDown` | 112 |
| `climbJump` | 34 |
| `climbLeap` | 128 |
| `climbAgain` | 0,28 |
| `climbReach` | 12 |
| `climbCatch` | 10 |

## Natação `src/player.ts`

| Nome | Valor |
|---|---|
| `speed` | 158 |
| `accel` | 700 |
| `drag` | 2,2 |
| `deep` | 13 |
| `float` | 11 |
| `shallow` | 9 |
| `rise` | 26 |
| `stroke` | 330 |
| `strokeTime` | 0,17 |
| `strokeWait` | 0,62 |
| `leap` | 40 |
| `leapSpeed` | 150 |
| `tall` | 15 |
| `breath` | 17 |
| `effort` | 0,06 |
| `gasp` | 0,9 |
| `weak` | 0,22 |
| `drown` | 1,5 |
| `under` | 15 |

## Lança `src/combat.ts`

| Nome | Valor |
|---|---|
| `spearLength` | 34 |
| `stabTime` | 0,2 |
| `stabHitFrom` | 0,03 |
| `stabHitTo` | 0,13 |
| `stabReach` | 15 |
| `stabSink` | 8 |
| `stabCooldown` | 0,7 |
| `throwHold` | 0,15 |
| `throwFull` | 0,5 |
| `throwMinSpeed` | 170 |
| `throwMaxSpeed` | 430 |
| `throwCurve` | 1,5 |
| `parryWindow` | 0,32 |
| `parrySpin` | 0,18 |
| `parryCooldown` | 0,5 |
| `pickupRange` | 20 |

## Dano `src/damage.ts`

| Nome | Valor |
|---|---|
| `base` | 1 |
| `per` | 225 |
| `weak` | 1,5 |

## Fome e cura `src/life/hunger.ts`

| Nome | Valor |
|---|---|
| `reserve` | 100 |
| `reserveGrows` | 0,82 |
| `idle` | 0,01 |
| `idleGrows` | 0,72 |
| `asleep` | 0,36 |
| `harsh` | 0,9 |
| `workGrows` | 0,9 |
| `low` | 0,2 |
| `step` | 0,2 |
| `weak` | 0,38 |
| `frail` | 0,7 |
| `keen` | 0,5 |
| `whole` | 0,88 |
| `slow` | 0,38 |
| `hurt` | 0,38 |
| `flesh` | 170 |
| `fleshGrows` | 1,15 |
| `rot` | 1100 |
| `rotGrows` | 0,22 |
| `bite` | 0,09 |
| `graze` | 0,02 |
| `heal` | 0,1 |
| `cut` | 55 |
| `nurse` | 0,3 |

## Tontura `src/living.ts`

| Nome | Valor |
|---|---|
| `limit` | 6 |
| `harder` | 1,6 |
| `stun` | 0,8 |
| `wait` | 0,8 |
| `fade` | 1 |

## Indivíduo `src/life/being.ts`

| Nome | Valor |
|---|---|
| `bolsa` | 7 |
| `rei` | tough 20, force 2, before [object Object] |

## Calendário `src/world/sky.ts`

| Nome | Valor |
|---|---|
| `segundosPorDia` | 780 |
| `diasPorAno` | 12 |
| `estacoes` | thaw, warm, fall, deep |
| `cheia` | 1,5 |
| `seca` | -1 |

## Clima de cada região `src/world/sky.ts`

| Região | Calor | Amplitude | Umidade | Poeira | Fixo |
|---|---|---|---|---|---|
| Coast | -0,45 | 0,2 | 0,52 | — | — |
| Reef | -0,28 | 0,08 | 0,7 | — | sim |
| Village | -0,5 | 0,2 | 0,42 | — | — |
| Valley | -0,58 | 0,24 | 0,47 | — | — |
| Peaks | -0,76 | 0,16 | 0,52 | — | — |
| Forest | 0,1 | 0,3 | 0,6 | — | — |
| Swamp | 0,28 | 0,22 | 0,8 | — | — |
| Ruins | 0,45 | 0,24 | 0,12 | sand | — |
| Giants' Graveyard | 0,05 | 0,06 | 0,35 | — | sim |
| Volcano | 0,78 | 0,06 | 0,18 | ash | — |
| Crater | -0,05 | 0,2 | 0,1 | ash | — |
| Crystal Caves | -0,08 | 0,03 | 0,55 | — | sim |
| Temple | 0,12 | 0,04 | 0,25 | — | sim |
| Salt Flats | -0,15 | 0,2 | 0,14 | sand | — |
| Abyss | -0,2 | 0,03 | 0,7 | — | sim |
| Mine | 0 | 0,04 | 0,3 | — | sim |
| Mushroom Woods | 0,15 | 0,05 | 0,85 | — | sim |
| Hive | 0,35 | 0,06 | 0,3 | — | sim |
| Canopy | 0,12 | 0,3 | 0,52 | — | — |
| Plains | 0,2 | 0,34 | 0,44 | — | — |
| Burnt Woods | 0,25 | 0,25 | 0,22 | ash | — |
| Desert | 0,6 | 0,3 | 0,05 | sand | — |
