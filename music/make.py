"""Original lo-fi beats soundtrack, synthesised from scratch (no samples).
Usage: python3 music/make.py   (needs numpy, scipy and ffmpeg; writes public/music/*.mp3)"""
import os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
SR = 44100; TAU = 2 * np.pi
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, lo=None, hi=None, order=2):
    if lo: x = sosfilt(butter(order, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(order, hi, 'lp', fs=SR, output='sos'), x)
    return x
def add(buf, t, y, g=1.):
    i = int(t * SR); m = min(len(y), len(buf) - i)
    if m > 0: buf[i:i + m] += y[:m] * g
def shape(n, a, rel):  # soft attack and release
    e = np.ones(n); k = max(1, int(a * SR)); r = min(n, int(rel * SR)); e[:k] = np.sin(np.linspace(0, np.pi / 2, k)); e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)); return e
def keys(m, d, v):  # mellow electric piano
    n = int((d + .35) * SR); t = np.arange(n) / SR; f = hz(m)
    y = np.sin(TAU * f * t + (.9 * v) * np.exp(-t / .5) * np.sin(TAU * f * t)) + .10 * v * np.sin(TAU * f * 7 * t) * np.exp(-t / .07) + .18 * np.sin(TAU * f * 2 * t) * np.exp(-t / .6)
    return y * np.exp(-t / (2.4 - .012 * m)) * shape(n, .008, .35) * v
def bell(m, d, v):  # soft vibraphone lead
    n = int((d + .7) * SR); t = np.arange(n) / SR; f = hz(m); y = np.sin(TAU * f * t) + .22 * np.sin(TAU * f * 3.99 * t) * np.exp(-t / .12) + .12 * np.sin(TAU * 2 * f * t) * np.exp(-t / .4)
    return y * np.exp(-t / .95) * (1 + .13 * np.sin(TAU * 4.6 * t)) * shape(n, .006, .5) * v
def bass(m, d, v):  # round upright-ish bass, with overtones a phone speaker can play
    n = int((d + .06) * SR); t = np.arange(n) / SR; f = hz(m); y = np.sin(TAU * f * t) + .42 * np.sin(TAU * 2 * f * t) * np.exp(-t / .5) + .2 * np.sin(TAU * 3 * f * t) * np.exp(-t / .22)
    return np.tanh(y * 1.1) * np.exp(-t / 1.1) * shape(n, .009, .08) * v
def kit(rng):
    T = lambda d: np.arange(int(d * SR)) / SR; k = {}; t = T(.34)
    k['K'] = np.sin(TAU * (48 * t + 62 * .03 * (1 - np.exp(-t / .03)))) * np.exp(-t / .12) + filt(rng.normal(size=len(t)), 400, 2200) * np.exp(-t / .006) * .18
    t = T(.26); k['S'] = np.sin(TAU * 182 * t) * np.exp(-t / .045) * .5 + filt(rng.normal(size=len(t)), 700, 4800) * np.exp(-t / .075) * .55
    t = T(.09); k['R'] = (np.sin(TAU * 1050 * t) * .6 + np.sin(TAU * 1720 * t) * .3) * np.exp(-t / .012) + filt(rng.normal(size=len(t)), 1500, 5000) * np.exp(-t / .012) * .3
    t = T(.07); k['h'] = filt(rng.normal(size=len(t)), 5200, 11000) * np.exp(-t / .02) * .5
    t = T(.3); k['o'] = filt(rng.normal(size=len(t)), 4800, 9500) * np.exp(-t / .09) * .36
    return k
# chords: (bass note, voicing). Melodies: (beat, note, length in beats) over each 4-bar loop.
SONGS = {
 'sunday-session': dict(bpm=76, seed=4, swing=.6,
  chords=[(38, (53, 57, 60, 64)), (43, (53, 57, 59, 64)), (36, (52, 55, 59, 62)), (33, (55, 59, 60, 64))],
  a=[(1.5, 76, .5), (2, 74, .5), (2.5, 72, 1.5), (5.5, 69, .5), (6, 72, .5), (6.5, 74, 1.5), (9, 71, 1), (10, 67, 2), (13.5, 64, .5), (14, 67, .5), (14.5, 69, 1.5)],
  b=[(.5, 77, .5), (1, 76, 1), (2.5, 72, 1), (4.5, 76, .5), (5, 74, 1), (6.5, 71, 1), (8.5, 74, .5), (9, 71, .5), (9.5, 67, 2), (13, 72, .5), (13.5, 71, .5), (14, 69, 2)]),
 'golden-hour': dict(bpm=82, seed=7, swing=.58,
  chords=[(44, (55, 60, 63, 70)), (43, (53, 58, 62, 65)), (41, (56, 60, 63, 67)), (34, (56, 60, 62, 67))],
  a=[(0, 75, 1.5), (2, 72, .5), (2.5, 70, 1), (5, 70, .5), (5.5, 74, 1.5), (8.5, 72, .5), (9, 75, .5), (9.5, 79, 1.5), (12, 77, 1), (13.5, 74, .5), (14, 72, 2)],
  b=[(1, 79, .5), (1.5, 77, .5), (2, 75, 2), (5, 74, .5), (5.5, 70, 2), (9, 68, .5), (9.5, 72, .5), (10, 75, 1.5), (13, 74, .5), (13.5, 72, .5), (14, 70, 2)]),
 'last-light': dict(bpm=70, seed=11, swing=.62,
  chords=[(43, (54, 57, 59, 62)), (42, (52, 57, 61, 64)), (40, (55, 59, 62, 66)), (33, (55, 59, 61, 66))],
  a=[(1, 78, 1), (2.5, 76, .5), (3, 74, 1), (5.5, 73, .5), (6, 76, 2), (9, 74, .5), (9.5, 71, 2), (12.5, 73, .5), (13, 71, .5), (13.5, 69, 2)],
  b=[(.5, 74, .5), (1, 76, .5), (1.5, 78, 2), (5, 81, .5), (5.5, 76, 2), (8.5, 78, .5), (9, 74, .5), (9.5, 71, 1.5), (12.5, 69, .5), (13, 71, .5), (13.5, 73, 2)])}
# eight 4-bar loops: (drums, bass, melody)
FORM = [('', 0, ''), ('beat', 1, ''), ('beat', 1, 'a'), ('beat', 1, 'b'), ('rim', 1, ''), ('beat', 1, 'a'), ('beat', 1, 'b'), ('rim', 1, 'a')]
def render(name):
    s = SONGS[name]; q = 60 / s['bpm']; rng = np.random.default_rng(s['seed']); n = int((len(FORM) * 16 * q + 3.5) * SR)
    ky, ld, bs, dr = (np.zeros(n) for _ in range(4)); duck = np.ones(n); k = kit(rng)
    def at(b):  # beat to seconds, with swung off-beats and a loose human feel
        i, f = divmod(b, 1); f = f * 2 * s['swing'] if f <= .5 else s['swing'] + (f - .5) * 2 * (1 - s['swing']); return (i + f) * q
    for li, (drums, bon, mel) in enumerate(FORM):
        for bi, (root, voicing) in enumerate(s['chords']):
            b0 = li * 16 + bi * 4; hits = [(0, 2.4, 1), (2.5, 1.4, .72)] if bi % 2 == 0 else [(0, 1.4, 1), (1.5, 2.3, .78)]
            if li == 0: hits = [(0, 3.8, .95)]
            for b, L, v in hits:
                for j, m in enumerate(voicing): add(ky, at(b0 + b) + .013 * j + abs(rng.normal(0, .004)), keys(m, L * q, v * rng.uniform(.8, 1)), .25)
            if bon:
                nxt = s['chords'][(bi + 1) % 4][0]
                for b, m, L, v in ((0, root, 1.4, 1), (1.5, root, .8, .7), (2.5, root + 7 if root < 40 else root - 5, .9, .8), (3.5, nxt + (1 if nxt < root else -1), .45, .55)): add(bs, at(b0 + b) + .012, bass(m, L * q, v))
            if drums:
                pat = [(0, 'K', 1), (2.5, 'K', .85)] + ([(1.75, 'K', .5)] if bi % 2 else []) + [(1, 'S' if drums == 'beat' else 'R', .8), (3, 'S' if drums == 'beat' else 'R', .85)]
                if drums == 'beat': pat += [(e / 2, 'h', (.62 if e % 2 else .9) * rng.uniform(.75, 1)) for e in range(8) if not (bi == 3 and e == 7)] + ([(3.5, 'o', .8)] if bi == 3 else [])
                else: pat += [(e, 'h', .5) for e in range(4)]
                for b, d, v in pat:
                    t = at(b0 + b) + (.014 if d in 'SR' else 0) + abs(rng.normal(0, .003)); add(dr, t, k[d], v * {'K': .95, 'S': .62, 'R': .42, 'h': .26, 'o': .3}[d])
                    if d == 'K': i = int(t * SR); m = min(int(.26 * SR), n - i); duck[i:i + m] = np.minimum(duck[i:i + m], 1 - .3 * v * np.cos(np.linspace(0, np.pi / 2, m)))
        for b, m, L in s[mel] if mel else (): add(ld, at(li * 16 + b) + .01, bell(m, L * q, rng.uniform(.75, 1)), .17)
    t = np.arange(int(1.6 * SR)) / SR; room = [filt(rng.normal(size=len(t)), 250, 3200) * np.exp(-t / .38) for _ in (0, 1)]
    dl = int(1.5 * q * SR); echo = np.zeros(n); echo[dl:] = ld[:-dl] * .3; trem = .12 * np.sin(TAU * np.arange(n) / SR * 1.7)
    dust = np.zeros(n); at_ = rng.integers(0, n, int(n / SR * 5)); dust[at_] = rng.uniform(-1, 1, len(at_)) ** 3; dust = filt(dust, 900, 5200) * .16 + filt(rng.normal(size=n), 500, 3800) * .0021
    x = np.arange(n); warp = x + SR * (.0011 * np.sin(TAU * .43 * x / SR) + .00006 * np.sin(TAU * 6.1 * x / SR)); warp = np.clip(warp, 0, n - 1)  # tape wow and flutter
    out = []
    for c, sg in ((0, 1), (1, -1)):
        wet = fftconvolve((ky * .5 + ld * .9 + echo) * duck, room[c])[:n] * .014
        m = (filt(ky, 120, 2600) * (1 + sg * trem) * 1.15 + ld * (1 - sg * .15) + echo * (1 + sg * .4) + wet) * duck + bs * .3 * (.5 + .5 * duck) + dr * .62
        m = np.interp(warp, x, np.tanh(m * 1.15)); out.append(filt(m, 35, 5600) + dust * (1, .8)[c])
    y = np.stack(out, 1); y *= .8 / np.abs(y).max(); f = int(3 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5; f = int(.4 * SR); y[:f] *= np.linspace(0, 1, f)[:, None]
    dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'music', name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-20:TP=-2:LRA=11', '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', dst], input=y.astype('<f4').tobytes(), check=True)
    return name, round(n / SR, 1), {a: round(float(np.sqrt(np.mean(v ** 2))), 3) for a, v in dict(keys=ky * 1.15, lead=ld, bass=bs * .3, drums=dr * .62, dust=dust).items()}
if __name__ == '__main__':
    with Pool(3) as p:
        for r in p.imap(render, sys.argv[1:] or list(SONGS)): print(*r)
