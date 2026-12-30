"""Monta os efeitos de src/sfx a partir dos packs CC0 listados em src/sfx/CREDITOS.md.

Uso: python3 tools/sfx.py <pasta com os packs extraídos>   (precisa de ffmpeg e numpy)
Com nomes no fim (ex.: snow-prize ambient-bear), monta só esses.
Cada efeito tem um volume alvo e variações; cada variação é uma lista de camadas:
(arquivo, ganho em dB, atraso em s, velocidade, duração máxima em s); `arquivo@3.5` começa em 3,5 s.
O som ambiente de cada lugar (BEDS) é uma volta sem emenda, em mp3.
"""
import subprocess, sys
from pathlib import Path
import numpy as np

SR = 32000
K = 'RPGsounds_Kenney/OGG/'
R = 'rpg_sound_pack/RPG Sound Pack/'
A = '100-CC0-SFX_0/'
B = '80-CC0-RPG-SFX_0/'
C = 'breaking/bfh1_'
WET = 'wetsnow/qubodup-wet_snow_steps/snow_step_wet-0%d.flac'
DRY = 'drysnow/qubodup-snow_steps_dry/snow_step_dry-0%d.flac'
CLASH = 'sword_clash_-_starninjas_0/sword_clash.%d.ogg'
SWORD = 'sword_-_starninjas_1/sword - StarNinjas/sword.%d.ogg'
PUNCH = 'punches/hits/hit%02d.mp3.flac'
SHIELD = 'shield/impact.%d.ogg'
SWOSH = 'bamboo/swosh-%02d.flac'
MEGA = 'timehit/qubodup-megaswosh%d.wav'
ICE = 'ice/IceShatters/LedasLuzta%s.ogg'

def L(f, gain=0, delay=0, speed=1, length=1.2): return (f, gain, delay, speed, length)

SFX = {
    # Movimento
    'step': (-36, [[L(WET % n, 0, 0, 1.15, .2), L(K + f'footstep0{m}.ogg', -14)] for n, m in ((1, 0), (3, 1), (4, 7), (7, 8))]),
    'turn': (-35, [[L(WET % 6, 0, 0, 1.2, .25)], [L(WET % 2, 0, 0, 1.1, .25)]]),
    'jump': (-32, [[L(K + 'cloth4.ogg', 0, 0, 1.3, .25), L(WET % n, -5, 0, 1.3, .15), L(R + f'battle/swing{s}.wav', -4)] for n, s in ((4, 2), (7, 3))]),
    'dash': (-28, [[L(MEGA % n, 0, 0, 1.4, .3), L(K + 'cloth4.ogg', -5, 0, 1.4, .2), L(WET % w, -8, 0, 1.2, .15)] for n, w in ((2, 4), (1, 7))]),
    'duck': (-34, [[L(R + 'inventory/cloth-heavy.wav', 0, 0, 1.3, .25), L(WET % 7, -8, .03, 1, .15)]]),
    'flip': (-25, [[L(MEGA % n, 0, 0, 1.1), L(SWOSH % s, -4, .17, 1.1), L(K + 'cloth4.ogg', -7, .05, 1.2), L(WET % 4, -7, 0, 1.1, .2)] for n, s in ((1, 17), (2, 16))]),
    'land': (-33, [[L(WET % n, 0, 0, .95, .3), L(K + f'footstep0{m}.ogg', -10, 0, .8)] for n, m in ((4, 5), (7, 6))]),
    'landHard': (-28, [[L(WET % 9, 0, 0, 1, .35), L('metalimp/thud2.wav', -7, 0, .8), L(DRY % 3, -4, .02)]]),
    # Lança
    'stab': (-20, [[L(SWOSH % s, 0, 0, 1.25), L(B + f'blade_0{b}.ogg', -7, 0, 1.1, .25)] for s, b in ((15, 1), (17, 3), (20, 1))]),
    'aim': (-36, [[L('timehit/qubodup-slomo1.wav', 0, 0, .9), L(SWOSH % 32, -2, 0, 1.1)]]),
    'full': (-23, [[L('metalimp/clink3.wav', 0, 0, 1.2), L('ding/ding.4.ogg', -5, 0, 1.4, .4)]]),
    'throw': (-18, [[L(MEGA % n, 0, 0, 1.2), L(SWORD % s, -9, 0, 1.1, .35)] for n, s in ((1, 6), (2, 8))]),
    'stick': (-19, [[L(K + 'chop.ogg', 0), L(C + 'wood_hit_03.ogg', -3), L(WET % n, -6, .01, 1.1, .2)] for n in (4, 7)]),
    'drop': (-23, [[L(C + 'wood_hit_01.ogg', 0), L(C + 'metal_hit_06.ogg', -5, .02), L(B + 'wood_02.ogg', -4, .13, .9)]]),
    'pickup': (-21, [[L(R + 'battle/sword-unsheathe4.wav', 0, 0, 1.1, .35), L(K + 'metalLatch.ogg', -3)], [L(R + 'battle/sword-unsheathe2.wav', 0, 0, 1.1, .35), L(K + 'metalLatch.ogg', -3)]]),
    'recall': (-24, [[L('timehit/qubodup-slomo1.wav', 0, 0, 1.6), L(SWOSH % 22, -2, .05, .9), L('ding/ding.4.ogg', -12, 0, 1.1, .4)]]),
    # Golpes
    'hit': (-17, [[L(PUNCH % p, 0), L(WET % w, -3, 0, 1, .3), L(C + 'hit_08.ogg', -4)] for p, w in ((10, 4), (23, 7), (15, 1))]),
    'critical': (-14, [[L(PUNCH % 31, 0), L(SHIELD % 8, -1, 0, .8), L(ICE % '', -5), L('ding/ding.4.ogg', -6, 0, 1.2, .6)]]),
    'crumble': (-15, [[L(C + 'rock_breaking_01.ogg', 0, 0, .9), L(WET % 9, -2, .05, .8, .6), L(ICE % '33', -7, .03, .9), L(C + 'falling_05.ogg', -5, .2)]]),
    'rebuild': (-22, [[L(DRY % 2, 0, 0, 1.2), L(WET % 8, -1, .08, 1.3), L(C + 'wood_hit_02.ogg', -4, .3, 1.4)]]),
    # Defesa
    'guard': (-25, [[L(B + 'blade_01.ogg', 0, 0, .9, .3), L(R + 'battle/swing.wav', -2)], [L(B + 'blade_03.ogg', 0, 0, .9, .3), L(R + 'battle/swing2.wav', -2)]]),
    # Giro da lança: um sopro de vento suave, que cresce, ondula a cada meia volta e se desfaz
    'whirl': (-29, [[L(MEGA % m, 0, 0, .75, .5), L('timehit/qubodup-slomo1.wav', -5, 0, 1.1, .5), L(SWOSH % s, -9, .1, .7, .35)] for m, s in ((1, 11), (2, 22))]),
    'block': (-18, [[L(SHIELD % n, 0), L(B + 'wood_03.ogg', -3), L(WET % 7, -6, 0, 1.2)] for n in (2, 7)]),
    'perfect': (-14, [[L(CLASH % c, 0, 0, 1, .5), L('ding/ding.3.ogg', -3, 0, 1.25, 1.1), L(SHIELD % 1, -4)] for c in (3, 10)]),
    # Boneco de neve e pinguim (sem vozes, de bicho ou de gente)
    'toss': (-23, [[L(SWOSH % n, 0, 0, 1), L(WET % 5, -8)] for n in (11, 22)]),
    'splat': (-23, [[L(WET % n, 0, 0, 1.2, .25), L(A + 'plop_01.ogg', -8)] for n in (4, 7)]),
    'hurt': (-15, [[L(PUNCH % 11, 0), L(SHIELD % 8, -2, 0, .75), L(WET % 9, -4, 0, 1, .4)]]),
    # A lança perdida, no meio da tela: primeiro range, depois se parte
    'crack': (-27, [[L(C + 'wood_breaking_04.ogg', 0, 0, 1, .4)]]),
    'shatter': (-18, [[L(C + 'wood_breaking_01.ogg', 0, 0, .95, .7), L(C + 'metal_hit_03.ogg', -6, 0, .9, .5), L(C + 'glass_falling_02.ogg', -12, .12, .9, .7)]]),
    # Tempo lento: um sopro muito esticado que dura os 4 s, com o tique de um relógio arrastado
    'slowmo': (-29, [[L('timehit/qubodup-slomo1.wav', 0, 0, .3, 3.2), L('timehit/qubodup-slomo1.wav', 0, 1.2, .38, 2.5), L('timehit/qubodup-slomo1.wav', 0, 2.5, .3, 3), L('timehit/qubodup-slomo1.wav', 0, 3.5, .3, 3), L(MEGA % 1, -5, 3.6, .22, 2.4), L(MEGA % 1, -5, 2.6, .22, 2.4), L(MEGA % 1, -5, 0, .22, 2.4), L(MEGA % 2, -7, 1.1, .3, 2),
                      *[L(K + 'metalClick.ogg', -8 - i * .6, .35 + i * .7, .45, .5) for i in range(6)]]]),
    'revive': (-25, [[L(MEGA % 1, 0, 0, .9), L(WET % 6, -2, .12, 1.1), L('ding/ding.4.ogg', -9, .16, .9, .5)]]),
}

# Chefes: a voz da entrada e da fúria (cry), o aviso de ataque (strike), o golpe levado (wound) e a queda (fall).
# Uma gravação conduz cada som, perto da velocidade original; as outras só dão a textura do lugar dele.
# Pegar o cajado de cada um pela primeira vez (prize) junta um som de vitória ao material do chefe.
N = 'new/'
BEAR = 'bear/x/ogg/bear_0%d.ogg'
HOWL = 'avalanche/x/Misc/howl.ogg'
GUST = 'avalanche/x/Misc/gust.ogg'
BEAST = R + 'NPC/gutteral beast/mnstr%d.wav'
GIANT = R + 'NPC/giant/giant%d.wav'
SHADE = R + 'NPC/shade/shade%d.wav'
WOLFMAN = R + 'NPC/misc/wolfman.wav'
WEREWOLF = 'wolfm/wolf_monster_6.mp3'
REX = N + 't-rex-calls/t-rex_calls.mp3'
BONES = N + 'bones-2/bones-2.wav'
COLD = N + 'ice-spells/icespells/ice.wav'
PEACOCK = N + 'peacock-scream/peacockscream.flac'
CROW = N + 'crow/crow_0.ogg'
CAW = N + 'crow-caw/crow_caw.wav'
FLAP = N + 'dragon-flap-0/dragonflap.wav'
FLAME = B + 'spell_fire_0%d.ogg'
CLOCK = N + 'ticking-clock/ticks/ticking clock - tick%d.wav'
DING = N + 'bell-dingschimes/bell_ding%d.wav'
CURE = N + 'cure-magic/curemagic/Cure%d.wav'

BOSSES = {
    # Neve e madeira: não tem voz nenhuma
    'snowman-cry': (-24, [[L(DRY % 1, 0, 0, .8, .6), L(GUST, -3, 0, 1, 1.8), L(C + 'wood_hit_02.ogg', -5, .3)]]),
    'snowman-strike': (-29, [[L(DRY % n, 0, 0, 1.3, .3), L(WET % w, -4, .05, 1.2, .2)] for n, w in ((2, 5), (4, 8))]),
    'snowman-wound': (-25, [[L(WET % w, 0, 0, .9, .3), L(C + f'wood_hit_0{n}.ogg', -3)] for w, n in ((4, 1), (7, 3))]),
    'snowman-fall': (-21, [[L(C + 'falling_05.ogg', 0), L(WET % 9, -1, .1, .8, .6), L(DRY % 3, -2, .4, .8, .6)]]),
    # Urso: rosnados de urso e gelo que estala
    'bear-cry': (-18, [[L(BEAR % 2, 0, 0, .9, 1.4), L(COLD, -14, .2, 1, 1)]]),
    'bear-strike': (-25, [[L(BEAR % n, 0, 0, 1.1, .5)] for n in (1, 2)]),
    'bear-wound': (-25, [[L(BEAR % n, 0, 0, 1.3, .3), L(ICE % i, -9, 0, 1.2, .4)] for n, i in ((1, '4'), (2, '5'))]),
    'bear-fall': (-18, [[L(BEAR % 1, 0, 0, .8, 1.4), L(ICE % '33', -6, .5, .9, .8)]]),
    # Mamute (fora do jogo): um ronco curto e baixo, só um detalhe; os graves dele somados estouravam
    'mammoth-cry': (-25, [[L(REX + '@19.7', 0, 0, 1, .85)]]),
    'mammoth-strike': (-29, [[L(GIANT % n, 0, 0, .9, .35)] for n in (3, 5)]),
    'mammoth-wound': (-29, [[L(GIANT % n, 0, 0, 1, .28)] for n in (4, 2)]),
    'mammoth-fall': (-25, [[L(GIANT % 5, 0, 0, .85, .5), L('metalimp/thud2.wav', 1, .42, .8, .4)]]),
    # Lobo vermelho: uivo de lobo e rosnado
    'wolf-cry': (-20, [[L(HOWL, 0, 0, .9, 1.5), L(WEREWOLF, -7, 0, .9, 1.4)]]),
    'wolf-strike': (-26, [[L(BEAST % n, 0, 0, 1, .5)] for n in (7, 4)]),
    'wolf-wound': (-26, [[L(BEAST % n, 0, 0, 1.2, .3)] for n in (1, 12)]),
    'wolf-fall': (-20, [[L(WEREWOLF, 0, 0, .85, 1.7), L(HOWL, -7, .5, .75, 1.6)]]),
    # Lobo verde: o uivo mais seco, com ossos que chacoalham
    'hunter-cry': (-20, [[L(HOWL, 0, 0, 1.12, 1.2), L(BONES, -6, .15, 1, 1)]]),
    'hunter-strike': (-26, [[L(WOLFMAN, 0, 0, 1.1, .45), L(BONES + at, -6, 0, 1.1, .25)] for at in ('', '@0.5')]),
    'hunter-wound': (-26, [[L(BEAST % n, 0, 0, 1.35, .25), L(BONES + at, -3, 0, .9, .25)] for n, at in ((1, '@0.3'), (12, '@0.6'))]),
    'hunter-fall': (-20, [[L(WOLFMAN, 0, 0, .85, 1.2), L(BONES, -2, .35, .85, 1.1)]]),
    # Lobo roxo: o uivo longe, com eco, e sopros de fantasma
    'spirit-cry': (-21, [[L(HOWL, 0, 0, 1.02, 1.3), L(N + 'ghost-breath/ghostbreath.flac', -8, 0, 1, 2)]]),
    'spirit-strike': (-27, [[L(SHADE % n, 0, 0, 1.1, .5)] for n in (1, 11)]),
    'spirit-wound': (-26, [[L(SHADE % n, 0, 0, 1.3, .3)] for n in (3, 9)]),
    'spirit-fall': (-21, [[L(SHADE % 12, 0, 0, .85, 1.2), L(HOWL, -5, .2, .85, 1.5)]]),
    # Fênix: grito de pavão, asas e fogo
    'phoenix-cry': (-20, [[L(PEACOCK, 0, 0, 1.15, .9), L(FLAME % 3, -4, .1, 1, 1.6)]]),
    'phoenix-strike': (-26, [[L(FLAP, 0, 0, 1.2, .5), L(FLAME % n, -3, 0, 1.1, .5)] for n in (1, 2)]),
    'phoenix-wound': (-26, [[L(PEACOCK, 0, 0, r, .25), L(FLAME % 7, -5, 0, 1.2, .3)] for r in (1.35, 1.45)]),
    'phoenix-fall': (-20, [[L(PEACOCK, 0, 0, .85, 1.1), L(FLAME % 4, -2, .4, .9, 1.7)]]),
    # Skraev: gongo, corvo e relógio
    'skraev-cry': (-19, [[L(A + 'gong_01.ogg', 0, 0, .75, 1.8), L(CROW, -3, .15, .8, .8)]]),
    'skraev-strike': (-26, [[*[L(CLOCK % t, 0, i * .11) for i, t in enumerate(order)], L('timehit/qubodup-slomo1.wav', -6, 0, 1.5, .5)] for order in ((1, 2, 3, 4), (2, 4, 1, 3))]),
    'skraev-wound': (-26, [[L(CAW, 0, 0, r, .35), L(A + 'gong_02.ogg', -6, 0, 1.2, .4)] for r in (.9, .8)]),
    'skraev-fall': (-18, [[L(CROW, 0, 0, .65, 1), L(DING % 2, -1, .35, .8, 1.5), L(A + 'gong_01.ogg', -1, .8, .6, 2), *[L(CLOCK % (1 + i % 4), -5, t) for i, t in enumerate((.2, .36, .58, .88, 1.3))]]]),
    # Prêmios
    # Neve apertada na mão, um punhado e depois outro menor
    'snow-prize': (-25, [[L(WET % 9, 0, 0, 1, .5), L(DRY % 2, -4, .02, 1.1, .4), L(WET % 4, -4, .3, 1.15, .3)]]),
    # Cristais de gelo que tilintam um no outro
    'rose-prize': (-27, [[L(B + 'item_gem_04.ogg', 0, 0, .95, .6), L(B + 'item_gem_02.ogg', -4, .16, 1.1, .3), L(ICE % '2', -9, .04, 1, .4)]]),
    'mammoth-prize': (-26, [[L(C + 'wood_hit_01.ogg', -13, 0, 1.1), L(BONES, 0, .1, 1, .55)]]),
    'common-prize': (-21, [[L(A + 'gong_02.ogg', 0, 0, 1, 1.2), L(HOWL, -8, .25, 1, 1.2)]]),
    'jaw-prize': (-21, [[L(BONES, 0, 0, 1.15, .9), L(DING % 4, -2, .45, 1.2, 1.3)]]),
    'moon-prize': (-22, [[L(CURE % 7, 0, 0, .9, 2), L(SHADE % 6, -13, 0, 1, .8)]]),
    'plume-prize': (-21, [[L(FLAME % 5, 0, 0, 1.1, 1), L(CURE % 2, 0, .2, 1, 1.2)]]),
    'horn-prize': (-20, [[*[L(CLOCK % (1 + i), -4, i * .13) for i in range(4)], L(DING % 3, 0, .5, .9, 1.9), L('avalanche/x/Misc/spell0.ogg', -5, .5, 1, 1.4)]]),
}
SFX.update(BOSSES)
# Sons que não passam deste pico e se desfazem aos poucos, em vez de cortar.
SOFT = {'crack': .25, 'shatter': .45, 'snow-prize': .2, 'rose-prize': .36, 'mammoth-prize': .2}
# As vozes dos chefes são só um detalhe, todas no padrão aprovado do mamute: volume, duração máxima em s e pico.
VOICE = {'cry': (-25, .9, .2), 'strike': (-29, .45, .2), 'wound': (-29, .3, .2), 'fall': (-25, .95, .2)}
# Segundos e força do eco.
ROOM = {'bear-cry': (.7, .2), 'bear-fall': (.7, .2), 'wolf-cry': (1, .25), 'wolf-fall': (.8, .2), 'hunter-cry': (.8, .2), 'spirit-cry': (1.4, .5), 'spirit-strike': (.5, .35), 'spirit-wound': (.4, .3), 'spirit-fall': (1.3, .5),
        'phoenix-cry': (.7, .2), 'skraev-cry': (1, .25), 'skraev-fall': (1, .25)}

# Ambiente de cada lugar: volume médio e as camadas (arquivo, ganho em dB, velocidade, começo em s, corte dos agudos em Hz).
# Cada camada é repetida com emenda cruzada até encher a volta toda.
LOOP = 24
MARGIN = .5
FIRE = N + 'fireplace-sound-loop/fire.wav'
WIND = N + 'wind1/wind%d.wav'
WHOOSH = N + 'wind-whoosh-loop/wind_woosh_loop.ogg'
TICKING = N + 'ticking-clock/ticking_clock.wav'
SWAMP = N + 'swamp-environment-audio/swamp_sounds/%s.ogg'
BEDS = {
    'home': (-43, [(N + 'sea-and-river-wave-sounds/VistulaShort_0.mp3', 0, 1, 10, 3500), (FIRE, -3, 1, 0, 9000)]),
    # Vento aberto entre as colunas e as tochas; sem plateia, por pedido.
    'arena': (-46, [(WIND % 4, 0, 1.1, 25, 5000), (WHOOSH, -7, 1.1, 0, 4000), (FIRE, -5, .9, 8, 8000)]),
    'snowman': (-45, [(WIND % 1, 0, 1, 5, 6000), (FIRE, -3, 1.05, 2, 9000)]),
    # Os pingos com um quarto do volume que tinham, por pedido; o vento da gruta ficou igual.
    'bear': (-53.2, [(N + 'dripping-water-loop/atmosbasement.mp3_.flac', -12, 1, 0, 9000), (WHOOSH, -8, .7, 0, 3000), ('cristais', -19, 1, 0, 9000)]),
    'mammoth': (-43, [(N + 'storm-arwen-2022/storm_arwen_2022.flac', 0, 1, 40, 5000), (WIND % 4, -2, .9, 10, 5000)]),
    'wolf': (-46, [(WIND % 3, 0, .85, 10, 4000), (N + 'tree-creaking/tree_creak.flac', -5, .9, 0, 5000), (N + 'crows-singing/Crows.ogg', -13, .9, 0, 5000)]),
    'hunter': (-47, [(WIND % 5, 0, .8, 5, 3500), (SWAMP % 'cricket_1', -8, .9, 1, 9000), ('ossos', -9, 1, 0, 6000)]),
    'spirit': (-48, [(N + 'crickets-ambient-noise-loopable/crickets_1.mp3', 0, .9, 0, 7000), (WHOOSH, -3, .8, 0, 3000)]),
    'phoenix': (-45, [(WIND % 2, 0, .75, 20, 4000), (N + 'rumble-fx/rumble.wav', -4, 1, 1, 3000)]),
    'lava': (-42, [(SWAMP % 'bubbling_2', 0, .8, 2.5, 5000), (FIRE, 0, .8, 0, 9000)]),
    'skraev': (-46, [(N + 'loopable-dungeon-ambience/dungeon_ambient_1_0.ogg', 0, 1, 0, 5000), (TICKING, 0, 1, 0, 6000)]),
    'hall': (-46, [(FIRE, 0, .95, 5, 9000), (WHOOSH, -5, .6, 0, 2500)]),
}

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<f4').astype(float)

def echo(x, time, amount):
    """Sala grande e escura em volta da gravação."""
    n = int(time * SR)
    room = np.random.default_rng(9).normal(size=n)
    f = np.fft.rfftfreq(n, 1 / SR)
    room = np.fft.irfft(np.fft.rfft(room) * ((f > 250) & (f < 3200)), n) * np.exp(-np.arange(n) / SR * 5 / time)
    size = len(x) + n
    wet = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(room, size), size)
    return np.pad(x, (0, n)) + wet / (np.abs(wet).max() + 1e-9) * np.abs(x).max() * amount

def rattle(source, size):
    """Os ossos soltos do pack, um toque aqui e outro ali, como pendurados ao vento."""
    luck = np.random.default_rng(4)
    out = np.zeros(size)
    for at in np.arange(1, size / SR - 2, 3.1):
        for k in range(luck.integers(2, 5)):
            hit = decode(source / N / 'bones-rattle/bones_rattle' / f'{luck.integers(10)}.ogg')
            i = int((at + luck.uniform(0, 1.2) + k * .13) * SR)
            out[i:i + len(hit)] += hit[:max(0, size - i)] * luck.uniform(.3, 1)
    return out

def crystals(source, size):
    """Cristais de gelo que tilintam sozinhos, bem espaçados e nunca iguais."""
    luck = np.random.default_rng(12)
    out = np.zeros(size)
    for at in np.arange(1.5, size / SR - 2, 4.4):
        i = int((at + luck.uniform(0, 1.6)) * SR)
        for k in range(luck.integers(1, 3)):
            hit = load(source / B / f'item_gem_0{luck.choice([2, 4])}.ogg', luck.uniform(.85, 1.2), .6)
            hit = hit / np.abs(hit).max() * np.linspace(1, 0, len(hit)) ** 1.5 * luck.uniform(.5, 1) * .6 ** k
            j = i + int(k * .17 * SR)
            out[j:j + len(hit)] += hit
    return echo(out, 1, .25)[:size]

def bed(source, layers):
    """Uma volta de LOOP segundos que emenda em si mesma, com MARGIN de sobra em cada ponta."""
    size = LOOP * SR
    mix = np.zeros(size)
    for file, gain, speed, start, cut in layers:
        if file in LOOSE: x = LOOSE[file](source, size)
        else:
            x = decode(source / file)[int(start * SR):]
            x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x)
        if file == TICKING:
            # O relógio entra inteiro na volta: 24 batidas, sem emenda no meio de uma.
            x = np.interp(np.linspace(0, len(x) - 1, LOOP // 3 * SR), np.arange(len(x)), x)
            loop = np.tile(x, 3)
        elif file in LOOSE: loop = x
        else:
            fade = min(2 * SR, len(x) // 4)
            ramp = np.sin(np.linspace(0, np.pi / 2, fade))
            loop = np.zeros(size)
            # Voltas inteiras da gravação dentro da volta maior, cada emenda cruzada com a seguinte.
            piece = min(len(x), size + fade)
            turns = -(-size // (piece - fade))
            hop = size / turns
            piece = int(hop) + fade
            part = x[:piece].copy()
            part[:fade] *= ramp
            part[-fade:] *= ramp[::-1]
            for t in range(turns): np.add.at(loop, (int(t * hop) + np.arange(len(part))) % size, part)
        f = np.fft.rfftfreq(size, 1 / SR)
        loop = np.fft.irfft(np.fft.rfft(loop) * f ** 4 / (f ** 4 + 130 ** 4) / (1 + (f / cut) ** 4), size)
        mix += loop / average(loop) * 10 ** (gain / 20)
    edge = int(MARGIN * SR)
    return np.concatenate([mix[-edge:], mix, mix[:edge]])

def average(x):
    """Volume médio, com pouco peso aos graves que o celular não reproduz."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    y = np.fft.irfft(np.fft.rfft(x) * f ** 4 / (f ** 4 + 450 ** 4), len(x))
    return np.sqrt((y ** 2).mean())

def load(path, speed, length):
    file, _, start = str(path).partition('@')
    x = decode(file)[int(float(start or 0) * SR):]
    x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x)
    # Corta o silêncio do começo, para o som sair junto com o golpe.
    loud = np.abs(x) > np.abs(x).max() * .08
    x = x[max(0, int(np.argmax(loud)) - SR // 250):][:int(length * SR)]
    fade = min(len(x), SR // 25)
    x[-fade:] *= np.linspace(1, 0, fade)
    x[:32] *= np.linspace(0, 1, 32)
    return highpass(x, 110)

def highpass(x, cut):
    f = np.fft.rfftfreq(2 * len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, 2 * len(x)) * (f ** 4 / (f ** 4 + cut ** 4)))[:len(x)]

def loudness(x):
    """Volume do trecho mais alto (50 ms), dando pouco peso aos graves que o celular não reproduz."""
    n = SR // 20
    y = highpass(np.pad(x, (0, n)), 450)
    return np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'valid').max())

def level(x, target):
    """Som de fundo: mesmo volume do começo ao fim (média em dB), com entrada e saída suaves."""
    x = highpass(x[:5 * SR], 160)
    n = SR // 2
    env = np.sqrt(np.convolve(np.pad(x, n, 'reflect') ** 2, np.hanning(n) / np.hanning(n).sum(), 'same')[n:-n])
    x = x / np.maximum(env, env.max() * .02) * 10 ** (target / 20)
    x[:SR // 5] *= np.linspace(0, 1, SR // 5)
    x[-SR // 2:] *= np.linspace(1, 0, SR // 2)
    return x

def swell(x, target):
    """Vento: volume nivelado, sem os graves que o celular não toca nem agudos ásperos, e por cima uma onda que cresce e some, com as pás passando."""
    x = highpass(x, 650)
    n = SR // 25
    env = np.sqrt(np.convolve(x ** 2, np.hanning(n) / np.hanning(n).sum(), 'same'))
    x = x / np.maximum(env, env.max() * .05)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    x = np.fft.irfft(np.fft.rfft(x) / (1 + (f / 3000) ** 4), len(x))
    t = np.arange(len(x)) / len(x)
    x *= np.sin(np.pi * t ** .8) ** 1.6 * (1 - .4 * (.5 + .5 * np.cos(2 * np.pi * 12.7 * t * len(x) / SR)))
    return x * 10 ** (target / 20) / loudness(x)

# Camadas de toques soltos, em vez de uma gravação corrida.
LOOSE = {'ossos': rattle, 'cristais': crystals}

def main(source, only=()):
    out = Path(__file__).resolve().parent.parent / 'src' / 'sfx'
    for old in [] if only else [*out.glob('*.wav'), *out.glob('*.mp3')]: old.unlink()
    total = 0
    for name, (target, variants) in SFX.items():
        if only and name not in only: continue
        for i, layers in enumerate(variants, 1):
            parts = []
            for file, gain, delay, speed, length in layers:
                x = load(source / file, speed, length)
                parts.append(np.pad(x / loudness(x) * 10 ** (gain / 20), (int(delay * SR), 0)))
            mix = np.zeros(max(map(len, parts)))
            for p in parts: mix[:len(p)] += p
            mix *= 10 ** (target / 20) / loudness(mix)
            if name == 'slowmo': mix = level(mix, target)
            if name == 'whirl': mix = swell(mix, target)
            if name in ROOM: mix = echo(mix, *ROOM[name])
            peak = SOFT.get(name)
            if name in BOSSES:
                if voice := VOICE.get(name.split('-')[1]):
                    target, longest, peak = voice
                    mix = mix[:int(longest * SR)]
                mix *= 10 ** (target / 20) / loudness(mix)
            if peak:
                tail = int(len(mix) * .45)
                mix[-tail:] *= np.cos(np.linspace(0, np.pi / 2, tail)) ** 2
                mix *= min(1, peak / np.abs(mix).max())
            # Picos muito altos são arredondados em vez de estourar.
            mix = np.where(np.abs(mix) > .6, np.sign(mix) * (.6 + .38 * np.tanh((np.abs(mix) - .6) / .38)), mix)
            end = np.nonzero(np.abs(mix) > 10 ** (-60 / 20))[0][-1] + 1
            mix = mix[:end]; f = min(end, 400); mix[-f:] *= np.linspace(1, 0, f)
            file = out / f'{name}-{i}.wav'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                            '-bitexact', '-c:a', 'pcm_s16le', str(file)], input=mix.astype('<f4').tobytes(), check=True)
            total += file.stat().st_size
            print(f'{file.name:16} {end / SR:.2f}s pico {np.abs(mix).max():.2f} vol {20 * np.log10(loudness(mix)):.1f}')
    for name, (target, layers) in BEDS.items():
        if only and f'ambient-{name}' not in only: continue
        x = bed(source, layers)
        x *= 10 ** (target / 20) / average(x)
        # Estalos isolados não passam do resto.
        top = 10 ** ((target + 17) / 20)
        x = top * np.tanh(x / top)
        file = out / f'ambient-{name}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-bitexact', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '56k', str(file)],
                       input=(x * 8).astype('<f4').tobytes(), check=True)
        total += file.stat().st_size
        print(f'{file.name:22} pico {np.abs(x).max():.3f} vol {20 * np.log10(average(x)):.1f}')
    print(f'{total / 1024:.0f} KB')

main(Path(sys.argv[1]), sys.argv[2:])
