"""Original skate punk soundtrack, synthesised from scratch (no samples).
Usage: python3 music/make.py   (needs numpy, scipy and ffmpeg; writes public/music/*.mp3)"""
import subprocess, sys, os
from multiprocessing import Pool
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, resample_poly, fftconvolve
SR = 88200; OUT = 44100
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def bp(x, lo=None, hi=None, order=2):
    if lo: x = sosfilt(butter(order, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(order, hi, 'lp', fs=SR, output='sos'), x)
    return x
class Strings:
    """Karplus-Strong plucks, cached per pitch, length and damping."""
    def __init__(s, seed): s.rng = np.random.default_rng(seed); s.c = {}
    def pluck(s, midi, dur, decay, bright, cents=0):
        k = (midi, round(dur, 3), decay, s.rng.integers(3))
        if k in s.c: return s.c[k]
        f = hz(midi + cents / 100); n = int(dur * SR); N = int(round(SR / f)) - 1
        ex = np.zeros(n); b = s.rng.uniform(-1, 1, N); b = lfilter([1 - bright], [1, -bright], b); b -= b.mean()
        b /= np.abs(b).max(); p = max(1, int(N * .13)); b = b - .7 * np.roll(b, p); m = min(n, N); ex[:m] = b[:m]
        g = 10 ** (-3 / (f * decay)); d = .16; a = np.zeros(N + 3); a[0] = 1; a[N] = -g * d; a[N + 1] = -g * (1 - 2 * d); a[N + 2] = -g * d
        y = lfilter([1], a, ex); r = min(n, 260); y[-r:] *= np.linspace(1, 0, r); s.c[k] = y; return y
def amp(x, gain):
    """High-gain amp into a speaker cabinet."""
    x = bp(x, 110, 7000); x = np.tanh(x * gain + .12) - np.tanh(.12); x = bp(x, 160, 9000); x = np.tanh(x * 2.6)
    y = bp(x, 85, 4700, 4); return y + .6 * bp(x, 450, 1500) + .4 * bp(x, 1700, 3400) + .35 * bp(x, 95, 230)
def add(buf, t, y, g=1.):
    i = int(t * SR); m = min(len(y), len(buf) - i)
    if m > 0 and i >= 0: buf[i:i + m] += y[:m] * g
def drum_kit(rng):
    t = lambda d: np.arange(int(d * SR)) / SR; k = {}
    x = t(.22); k['K'] = np.sin(TAU * (52 * x + 118 * .028 * (1 - np.exp(-x / .028)))) * np.exp(-x / .075) * 1.25 + bp(rng.normal(size=len(x)), 2500, 7000) * np.exp(-x / .005) * .5
    x = t(.24); k['S'] = (np.sin(TAU * 196 * x) * .6 + np.sin(TAU * 332 * x) * .35) * np.exp(-x / .05) + bp(rng.normal(size=len(x)), 1100, 9500) * np.exp(-x / .072) * .85
    met = lambda x: sum(np.sign(np.sin(TAU * f * x + p)) for f, p in ((3170, 0), (4130, 1), (5290, 2), (6470, 3), (7710, 4), (8930, 5))) / 6
    x = t(.06); k['h'] = bp(met(x) + .7 * rng.normal(size=len(x)), 7000) * np.exp(-x / .016) * .6
    x = t(.3); k['o'] = bp(met(x) + .8 * rng.normal(size=len(x)), 5500) * np.exp(-x / .1) * .5
    x = t(1.5); k['C'] = bp(met(x) * .7 + rng.normal(size=len(x)), 3600) * np.exp(-x / .42) * .62
    for n, f in (('T', 165), ('t', 118), ('F', 82)):
        x = t(.3); k[n] = np.sin(TAU * (f * x + f * .5 * .04 * (1 - np.exp(-x / .04)))) * np.exp(-x / .11) + bp(rng.normal(size=len(x)), 1500, 6000) * np.exp(-x / .012) * .25
    return k
TAU = 2 * np.pi
N = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
def root(name): m = 36 + N[name]; return m if m >= 40 else m + 12          # low E is 40
# 16-step drum bars. Letters: K kick, S snare, h hat, o open hat, C crash, T t F toms
BEAT = {
 'skate': dict(K='K.....K.K.K.....', S='....S.......S...', h='h.h.h.h.h.h.h.h.'),
 'fast':  dict(K='K...K...K.K.K...', S='..S...S...S...S.', h='o...o...o...o...'),
 'drive': dict(K='K.....K.K.K.....', S='....S.......S...', h='o...o...o...o...'),
 'half':  dict(K='K.....K.........', S='........S.......', h='o...o...o...o...'),
 'stop':  dict(K='K..K..K.........', S='............SSSS', h='C..C..C.........'),
 'fill':  dict(K='K...K...K...K...', S='S.SSS...S.......', h='.....TT..tt.FFFF'),
 'roll':  dict(K='K...K...K...K...', S='SSSSSSSSSSSSSSSS', h='................')}
# guitar bars in eighths: x palm mute, X hit and ring, - hold, . rest
GTR = {'mute': 'xxxxxxxx', 'gallop': 'XxxXxxXx', 'ring': 'X-------', 'strum': 'X-XXX-XX', 'push': 'X--X--X-', 'stop': 'X.X..X..', 'drive': 'XXXXXXXX'}
SONGS = {
 'drop-in': dict(bpm=196, seed=1, form=[
   ('D A B G', 'push', 'drive', 'a'), ('D A B G', 'drive', 'fast', 'a'),
   ('D A B G', 'mute', 'skate', None), ('D A G G', 'gallop', 'skate', None),
   ('G A D B', 'strum', 'fast', 'b'), ('G A D D', 'strum', 'fast', 'c'),
   ('B G D A', 'stop', 'stop', None), ('B G D A', 'ring', 'half', 'a'),
   ('D A B G', 'mute', 'skate', 'c'), ('G A D B', 'strum', 'fast', 'b'), ('G A D D', 'drive', 'fast', 'c')],
   mel=dict(a='f#- -a- -|e- -c#- e-|d- -f#- -|b- a- g- f#-', b='b- -b a- g-|a- - - e- a-|f#- -a -f# e|d- - - e f#-', c="d'- -b a- b-|c#'- -a - e-|f#- a- d'- a-|d'- - - - -")),
 'curb-wax': dict(bpm=182, seed=2, form=[
   ('E E G D', 'gallop', 'skate', None), ('E E G D', 'gallop', 'drive', 'a'),
   ('E C G D', 'mute', 'skate', None), ('E C G D', 'mute', 'fast', None),
   ('C D E G', 'strum', 'fast', 'b'), ('C D E E', 'strum', 'fast', 'c'),
   ('A C E B', 'ring', 'half', 'c'), ('A C B B', 'stop', 'stop', None),
   ('E C G D', 'drive', 'fast', 'a'), ('C D E G', 'strum', 'fast', 'b')],
   mel=dict(a="e- -g -e d|e- - - b- -|d- -g -b a|f#- - - a- -", b="g- -e -g a|a- -f# -a b|b- - g- e-|d- -g -a b", c="e'- d'- b- g-|a- -b a- f#-|g- -e - b-|e- - - - -")),
 'empty-pool': dict(bpm=208, seed=3, form=[
   ('A F# D E', 'ring', 'half', 'a'), ('A F# D E', 'drive', 'fast', 'a'),
   ('A E F# D', 'mute', 'fast', None), ('A E D D', 'gallop', 'skate', None),
   ('D E A F#', 'strum', 'fast', 'b'), ('D E A A', 'strum', 'fast', 'c'),
   ('F# D A E', 'push', 'drive', 'a'), ('F# D E E', 'stop', 'stop', None),
   ('A E F# D', 'mute', 'skate', 'c'), ('A E F# D', 'drive', 'fast', 'a'),
   ('D E A F#', 'strum', 'fast', 'b'), ('D E A A', 'strum', 'fast', 'c')],
   mel=dict(a="c#'- -a -e a|c#'- - b- a-|a- -f# -a b|b- - g#- e-", b="f#- -a -b a|g#- -b -e' b|c#'- - a- e-|a- g#- f#- e-", c="d'- -c#' -b a|b- - e'- b-|c#'- -b -a e|a- - - - -"))}

def melody(s):
    """8 eighths a bar: a note name (with ' for the octave above) starts a note, - holds it, space separated tokens like 'f#-' cover two."""
    out = []
    for b, bar in enumerate(s.split('|')):
        i = 0
        for tok in bar.split():
            nm = tok.strip('-')
            held = tok.count('-')
            if tok.startswith('-') and out: out[-1][1] += tok[:len(tok) - len(tok.lstrip('-'))].count('-'); i += len(tok) - len(tok.lstrip('-')); held = tok[len(tok) - len(tok.lstrip('-')):].count('-')
            if nm: up = nm.endswith("'"); m = 60 + N[nm.rstrip("'").upper()] + (12 if up else 0); out.append([b * 8 + i, 1 + held, m if m >= 62 else m + 12]); i += 1 + held
            if i >= 8: break
    return out
def render(name):
    s = SONGS[name]; e8 = 30 / s['bpm']; bars = len(s['form']) * 4; rng = np.random.default_rng(s['seed']); n = int((bars * 8 * e8 + 1.6) * SR)
    kit = drum_kit(rng); gt = [np.zeros(n), np.zeros(n)]; ld = np.zeros(n); bs = np.zeros(n); dr = np.zeros(n); cy = np.zeros(n)
    st = [Strings(s['seed'] * 10 + i) for i in range(4)]
    for si, (ch, pat, beat, mel) in enumerate(s['form']):
        for bi, c in enumerate(ch.split()):
            t0 = (si * 4 + bi) * 8 * e8; r = root(c); p = GTR[pat]
            for i, a in enumerate(p):
                if a not in 'xX': continue
                L = 1
                while a == 'X' and i + L < 8 and p[i + L] == '-': L += 1
                for side in (0, 1):
                    j = rng.normal(0, .0028); dur = L * e8 * (.99 if a == 'X' else .8); dec, br = (3.2, .35) if a == 'X' else (.2, .74)
                    y = sum(st[side].pluck(r + iv, dur, dec, br, (-4, 5)[side]) * w for iv, w in ((0, 1), (7, .8), (12, .62))); add(gt[side], t0 + i * e8 + .004 + j, y, 1 if a == 'X' else 1.15)
            for i in range(8): # bass: driving eighths with a walk into the next chord
                if p[i] == '.' or (pat == 'ring' and i % 2): continue
                nx = root((ch.split() + ch.split()[:1])[bi + 1]); m = r - 12 + (12 if i == 5 and bi % 2 else 0); m = m if i < 7 else r - 12 + int(np.sign(nx - r)) * 2
                add(bs, t0 + i * e8 + .002, st[2].pluck(m, e8 * .97, 1.6, .5), .95 + .1 * (i % 2 == 0))
            b = BEAT[('fill' if si % 2 else 'roll') if bi == 3 and si % 2 == 1 and beat != 'stop' else beat]
            for row in b.values():
                for i, d in enumerate(row):
                    if d == '.': continue
                    v = 1 + rng.normal(0, .05); v *= {'h': .62 if i % 4 else .85, 'o': .8}.get(d, 1); v *= (.45 + .5 * i / 15) if row == 'S' * 16 else 1
                    add(cy if d in 'hoC' else dr, t0 + i * e8 / 2 + abs(rng.normal(0, .0015)), kit[d], v)
            if bi == 0: add(cy, t0, kit['C'], .95)
        if mel:
            for i, L, m in melody(s['mel'][mel]):
                d = L * e8 * .97; x = np.arange(int(d * SR)) / SR; vib = np.sin(TAU * 5.6 * x) * .0045 * np.clip((x - .16) / .2, 0, 1)
                y = 0
                for iv, w in ((0, 1), (12, .75)): ph = np.cumsum(hz(m - 12 + iv) * (1 + vib)) / SR; y = y + w * (2 * (ph % 1) - 1)
                env = np.minimum(1, x / .004) * np.exp(-x / 1.6); q = min(len(env), 400); env[-q:] *= np.linspace(1, 0, q); add(ld, si * 32 * e8 + i * e8 + .003, y * env, .5)
    norm = lambda x, g: x / (np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2)) + 1e-9) * g
    gl, gr = (norm(amp(x, 9), .125) for x in gt); ld = norm(amp(ld, 4), .095); echo = np.zeros(n); d = int(1.5 * 2 * e8 / 2 * SR); echo[d:] = ld[:-d] * .28
    bs = norm(np.tanh(bp(bs, 38, 3200) * 2.2) + .35 * bp(np.tanh(bs * 6), 700, 2600), .125)
    dr = np.tanh(dr * 1.35) * .42; cy = cy * .17
    x = np.arange(int(.32 * SR)) / SR; room = [bp(rng.normal(size=len(x)), 350, 6500) * np.exp(-x / .07) for _ in (0, 1)]; send = dr * .8 + ld * .35 + (gl + gr) * .12
    out = []
    for g, o, h, e in ((gl, gr, 0, .8), (gr, gl, 1, 1.1)):
        m = g + .16 * o + ld * (1.05, .8)[h] + echo * e + bs + dr + cy * (1, .85)[h] + fftconvolve(send, room[h])[:n] * .0085
        out.append(resample_poly(np.tanh(bp(m, 34) * 1.25), 1, 2))
    y = np.stack(out, 1); y = y / np.abs(y).max() * .89; f = int(.25 * OUT); y[-f:] *= np.linspace(1, 0, f)[:, None]
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'music', name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(OUT), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-17:TP=-2:LRA=11', '-ar', str(OUT), '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', dst], input=y.astype('<f4').tobytes(), check=True)
    return name, round(len(y) / OUT, 1), {k: round(float(np.sqrt(np.mean(v ** 2))), 3) for k, v in dict(gtr=gl, lead=ld, bass=bs, drums=dr, cym=cy).items()}
if __name__ == '__main__':
    with Pool(3) as p:
        for r in p.imap(render, sys.argv[1:] or list(SONGS)): print(*r)
