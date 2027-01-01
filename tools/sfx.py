"""Monta os efeitos de src/sfx a partir dos packs CC0 listados em src/sfx/CREDITOS.md.

Uso: python3 tools/sfx.py <pasta com os packs extraídos>   (precisa de ffmpeg e numpy)
Com nomes no fim (ex.: hit step), monta só esses.
Cada efeito tem um volume alvo e variações; cada variação é uma lista de camadas:
(arquivo, ganho em dB, atraso em s, velocidade, duração máxima em s); `arquivo@3.5` começa em 3,5 s.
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
    # Coisas que não são lança: a fruta que se solta do pé, e o que vai para a mão ou para a bolsa de couro
    'pluck': (-29, [[L(A + 'plop_02.ogg', 0, 0, 1.05, .2), L(K + 'cloth4.ogg', -7, .03, 1.2, .18)], [L(A + 'plop_01.ogg', 0, 0, 1.05, .2), L(K + 'cloth4.ogg', -7, .03, 1.3, .18)]]),
    'stash': (-30, [[L(K + f'handleSmallLeather{n}.ogg', 0, 0, 1.1, .32)] for n in ('', '2')]),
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
    'hurt': (-15, [[L(PUNCH % 11, 0), L(SHIELD % 8, -2, 0, .75), L(WET % 9, -4, 0, 1, .4)]]),
    'revive': (-25, [[L(MEGA % 1, 0, 0, .9), L(WET % 6, -2, .12, 1.1), L('ding/ding.4.ogg', -9, .16, .9, .5)]]),
}

VOICES = {
    # Neve e madeira: não tem voz nenhuma
    'snowman-strike': (-29, [[L(DRY % n, 0, 0, 1.3, .3), L(WET % w, -4, .05, 1.2, .2)] for n, w in ((2, 5), (4, 8))]),
    'snowman-wound': (-25, [[L(WET % w, 0, 0, .9, .3), L(C + f'wood_hit_0{n}.ogg', -3)] for w, n in ((4, 1), (7, 3))]),
    'snowman-fall': (-21, [[L(C + 'falling_05.ogg', 0), L(WET % 9, -1, .1, .8, .6), L(DRY % 3, -2, .4, .8, .6)]]),
}
SFX.update(VOICES)
# As vozes dos inimigos são só um detalhe: volume, duração máxima em s e pico.
VOICE = {'strike': (-29, .45, .2), 'wound': (-29, .3, .2), 'fall': (-25, .95, .2)}

# Vozes dos bichos e sons do mundo. Curtas e baixas: cada espécie usa a sua mais grave ou mais aguda.
N = 'creature/'
WORLD = {
    # A única voz do pinguim: uma sílaba só, com um estalinho no fim.
    'nutt': (-24, .2, [[L(N + 'cute_07.ogg', 0, 0, 1.0, .15), L(A + 'plop_02.ogg', -9, .12, 1.1)], [L(N + 'cute_06.ogg', 0, 0, 1.12, .14), L(A + 'plop_02.ogg', -9, .12, 1.2)]]),
    'chirp': (-29, .32, [[L(N + 'cute_05.ogg', 0, 0, 1.7, .22)], [L(N + 'cute_01.ogg', 0, 0, 1.6, .2)], [L(N + 'alien_03.ogg', 0, 0, 1.1, .2)]]),
    'click': (-30, .22, [[L(N + 'bug_03.ogg', 0), L('bones/8.ogg', -4)], [L('bones/2.ogg', 0), L('bones/6.ogg', -3, .07)], [L(N + 'bug_01.ogg', 0), L('bones/4.ogg', -2, .06)]]),
    'buzz': (-30, .3, [[L(N + 'bug_02.ogg', 0)], [L(N + 'bug_04.ogg', 0)]]),
    'bell': (-29, .5, [[L('bell/bell_ding2.wav', 0, 0, 1.5, .5)], [L('bell/bell_ding1.wav', 0, 0, 1.4, .4)]]),
    'bubble': (-29, .4, [[L(N + 'burble_02.ogg', 0)], [L(N + 'burble_01.ogg', 0, 0, 1.1, .36)]]),
    'puff': (-30, .28, [[L(N + 'breath.ogg', 0)], [L(N + 'misc_01.ogg', 0)]]),
    'purr': (-30, .42, [[L(N + 'snore.ogg', 0, 0, .8)], [L(N + 'burp_01.ogg', 0, 0, .7, .4)]]),
    'hiss': (-31, .34, [[L(B + 'creature_misc_07.ogg', 0, 0, .7)], [L(B + 'creature_misc_08.ogg', 0, 0, .7)]]),
    'growl': (-28, .4, [[L(N + 'grunt_03.ogg', 0)], [L(N + 'troll_02.ogg', 0)], [L(N + 'troll_03.ogg', 0)]]),
    'roar': (-26, .5, [[L(B + 'creature_roar_03.ogg', 0)], [L(B + 'creature_roar_02.ogg', 0), L(N + 'troll_02.ogg', -9)], [L('mroar/monster_roar.wav', 0, 0, 1.3, .5)]]),
    'low': (-29, .42, [[L(N + 'monster_06.ogg', 0)], [L(N + 'troll_01.ogg', 0), L(N + 'troll_03.ogg', -8)]]),
    'deep': (-28, .34, [[L(B + 'creature_monster_03.ogg', 0, 0, 1.2)], [L(N + 'monster_03.ogg', 0)], [L(B + 'creature_hurt_02.ogg', 0)]]),
    'horn': (-28, .4, [[L(N + 'misc_09.ogg', 0)]]),
    'stone': (-29, .36, [[L(B + 'stones_01.ogg', 0)], [L(C + 'rock_falling_02.ogg', 0)]]),
    'wail': (-30, .5, [[L(N + 'howl.ogg', 0)], [L(N + 'cute_09.ogg', 0, 0, .8, .5)]]),
    'wheeze': (-30, .34, [[L(N + 'nose.ogg', 0)], [L(N + 'cough_02.ogg', 0)]]),
    'shriek': (-30, .36, [[L('crowcaw/crow_caw.wav', 0, 0, 1.2, .36)], [L('peacock/peacockscream.flac', 0, 0, 1.2, .34)]]),
    'zap': (-31, .26, [[L(N + 'alien_05.ogg', 0)], [L(N + 'alien_06.ogg', 0)]]),
    'flap': (-27, .3, [[L('flap/dragonflap.wav', 0, 0, 1.1, .3), L(R + 'inventory/cloth-heavy.wav', -4, 0, .9, .28)]]),
    'chew': (-29, .3, [[L(N + 'eat_04.ogg', 0)], [L(N + 'eat_02.ogg', 0)], [L(N + 'eat_03.ogg', 0)]]),
    'graze': (-31, .3, [[L(R + 'inventory/cloth-heavy.wav', 0, 0, 1.1, .24)], [L(K + 'cloth4.ogg', 0, 0, 1, .24)]]),
    'crack': (-24, .4, [[L(ICE % '33', 0, 0, 1.1, .4), L(C + 'wood_breaking_01.ogg', -4, 0, 1.1, .3)]]),
    'splash': (-23, .6, [[L(A + 'splash_01.ogg', 0)], [L(A + 'splash_02.ogg', 0)]]),
    'fizz': (-27, .6, [[L('icespells/coldsnap.wav', 0, 0, .8, .5), L(B + 'spell_fire_02.ogg', -5, 0, 1, .5)]]),
    'thunder': (-18, 2.6, [[L(A + 'explosion.ogg', 0, 0, .7), L('rumble/rumble.wav', 4, .05, 1, 2.5)], [L('rumble/rumble.wav@4', 0, 0, .9, 2.5)]]),
}
SFX.update({name: (target, variants) for name, (target, _, variants) in WORLD.items()})

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<f4').astype(float)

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

def main(source, only=()):
    out = Path(__file__).resolve().parent.parent / 'src' / 'sfx'
    for old in [] if only else out.glob('*.wav'): old.unlink()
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
            if name == 'whirl': mix = swell(mix, target)
            peak = None
            if name in VOICES:
                if voice := VOICE.get(name.split('-')[1]):
                    target, longest, peak = voice
                    mix = mix[:int(longest * SR)]
                mix *= 10 ** (target / 20) / loudness(mix)
            if name in WORLD:
                mix, peak = mix[:int(WORLD[name][1] * SR)], .55 if name in ('thunder', 'splash', 'crack') else .42 if name in ('roar', 'growl', 'low', 'deep', 'purr', 'flap', 'horn', 'fizz') else .24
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
    print(f'{total / 1024:.0f} KB')

main(Path(sys.argv[1]), sys.argv[2:])
