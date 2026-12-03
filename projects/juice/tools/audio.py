"""Last Words mix: the user's song looping the whole video (6.385 s loop, 25 ms crossfades), ducked under the voice,
pulled very low (never removed) for the 12 counted words and Dad's line; synthesized SFX; -14 LUFS master."""
import json, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
tm = json.load(open('audio/timing.json')); T = tm['total']; L = {l['id']: l['start'] for l in tm['lines']}; LE = {l['id']: l['end'] for l in tm['lines']}
W = json.load(open('audio/words.json')); N = int(T * SR)
nar, _ = sf.read('audio/narration_raw.wav'); nar = nar[:N]; nar = np.pad(nar, (0, N - len(nar)))

# --- music: original medieval jig
mus, _ = sf.read('audio/jig.wav'); mus = mus[:N]

# --- SFX
out = np.zeros((N, 2)); rng = np.random.default_rng(11)
tt = lambda d: np.arange(int(d * SR)) / SR
lp = lambda x, k: np.convolve(x, np.ones(k) / k, 'same')
def put(sig, at, g=1.0, pan=0.0):
    if sig.ndim == 1: sig = np.stack([sig * (1 - max(0, pan)), sig * (1 + min(0, pan))], 1)
    i0 = int(at * SR); n = min(len(sig), N - i0)
    if n > 0 and i0 >= 0: out[i0:i0 + n] += sig[:n] * g
def tick(f=2400): t = tt(0.07); return np.sin(2 * np.pi * f * t) * np.exp(-t * 80) * 0.6 + rng.normal(0, 1, len(t)) * np.exp(-t * 220) * 0.15
def heart(): t = tt(0.5); b = lambda d: np.sin(2 * np.pi * 50 * (t - d)) * np.exp(-np.clip(t - d, 0, None) * 18) * (t >= d); return (b(0) + 0.7 * b(0.16)) * 0.9
def boom(): t = tt(2.5); return np.sin(2 * np.pi * 38 * t * np.exp(-t * 0.5)) * np.exp(-t * 1.6) * 1.1 + lp(rng.normal(0, 1, len(t)), 80) * np.exp(-t * 3) * 1.5
def pop(): t = tt(0.12); return np.sin(2 * np.pi * (500 + 900 * t) * t) * np.exp(-t * 35) * 0.6
def whoosh(d=0.35): t = tt(d); return lp(rng.normal(0, 1, len(t)), 22) * np.sin(np.pi * t / d) ** 2
def chime(base=880, d=1.2): t = tt(d); return sum(np.sin(2 * np.pi * base * r * t) * np.exp(-t * (3 + 2 * k)) / (k + 1) for k, r in enumerate([1, 1.5, 2, 3])) * 0.4
def crowd(d, laugh=False):
    t = tt(d); x = lp(rng.normal(0, 1, len(t)), 30) * 0.5
    if laugh: x *= (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 5.5 * t + np.sin(2 * np.pi * 0.7 * t) * 3)))
    return x * np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.5)
def rustle(d): t = tt(d); return lp(rng.normal(0, 1, len(t)), 4) * 0.25 * np.sin(np.pi * t / d) ** 2
def snore(): t = tt(1.6); return lp(rng.normal(0, 1, len(t)), 60) * (np.sin(np.pi * t / 1.6) ** 2) * (0.5 + 0.5 * np.sin(2 * np.pi * 30 * t)) * 1.4
def squeal(): t = tt(0.7); return np.sin(2 * np.pi * (3100 + 300 * np.sin(2 * np.pi * 7 * t)) * t) * np.minimum(1, t / 0.05) * np.exp(-t * 3) * 0.18
def tap(): t = tt(0.09); return np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60) * 0.8 + lp(rng.normal(0, 1, len(t)), 5) * np.exp(-t * 120) * 0.3

def buzz(d=1.4):
    t = tt(d); f = (np.sin(2 * np.pi * 120 * t) + 0.5 * np.sin(2 * np.pi * 240 * t)) * 0.25
    gate = (np.floor(t * 14) % 3 != 0).astype(float) * (rng.random(len(t)) > 0.0); return f * lp(gate, 200)
def plane(d=3.0): t = tt(d); x = lp(rng.normal(0, 1, len(t)), 12) * 0.6 + np.sin(2 * np.pi * (180 - 40 * t / d) * t) * 0.15; return x * np.sin(np.pi * t / d) ** 2
def paper(): t = tt(0.6); return lp(rng.normal(0, 1, len(t)), 3) * 0.35 * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t)) * np.exp(-t * 3)
def sizzle(d=2.2): t = tt(d); return rng.normal(0, 1, len(t)) * 0.12 * (0.6 + 0.4 * rng.random(len(t))) * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.4)
def scribble(d=1.6): t = tt(d); return lp(rng.normal(0, 1, len(t)), 2) * 0.18 * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 6 * t)))
def click(): t = tt(0.05); return np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 160) * 0.9 + rng.normal(0, 1, len(t)) * np.exp(-t * 300) * 0.3
def swell(d=3.0): t = tt(d); return sum(np.sin(2 * np.pi * f * t) for f in (220, 277, 330, 440, 554)) * 0.08 * np.minimum(1, t / 0.15) * np.exp(-t * 0.7) + lp(rng.normal(0, 1, len(t)), 6) * 0.12 * np.exp(-t * 1.5)
W1 = lambda line, i: [w for w in W if w['line'] == line][i]['t']
def zap(d=0.6):
    t = tt(d); x = rng.normal(0, 1, len(t)) * (rng.random(len(t)) > 0.7) * 0.6 + np.sign(np.sin(2 * np.pi * 90 * t)) * 0.15
    return x * np.exp(-t * 4) * (0.5 + 0.5 * (np.floor(t * 40) % 2))
def fireball(d=1.0): t = tt(d); return lp(rng.normal(0, 1, len(t)), 10) * 0.9 * np.sin(np.pi * np.minimum(1, t / d)) ** 0.5 * np.exp(-t * 1.5)
def hum(d=1.5): t = tt(d); return (np.sin(2 * np.pi * 110 * t) + 0.5 * np.sin(2 * np.pi * 165 * t)) * 0.25 * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.3)
def crash(): t = tt(1.2); return lp(rng.normal(0, 1, len(t)), 3) * np.exp(-t * 4) * 1.0 + np.sin(2 * np.pi * 60 * t) * np.exp(-t * 6) * 0.8
def glass(): t = tt(1.0); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (6 + i)) for i, f in enumerate([2100, 3300, 4700, 5900])) * 0.15 + rng.normal(0, 1, len(t)) * np.exp(-t * 12) * 0.4
def rise(d=1.0, f0=200, f1=900): t = tt(d); ph = 2 * np.pi * (f0 * t + (f1 - f0) * t * t / (2 * d)); return np.sin(ph) * 0.3 * np.minimum(1, t / 0.05) * np.exp(-np.maximum(0, t - d * 0.8) * 20)
def drone(d=4.0): t = tt(d); return (np.sin(2 * np.pi * 41 * t) + 0.6 * np.sin(2 * np.pi * 61.5 * t)) * 0.35 * np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
def rewind(d=1.6): t = tt(d); return rise(d, 1400, 200) + lp(rng.normal(0, 1, len(t)), 3) * 0.08 * np.sin(np.pi * t / d)
def clap(): t = tt(0.15); return lp(rng.normal(0, 1, len(t)), 2) * np.exp(-t * 40) * 1.0
def tick(): t = tt(0.08); return np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 60) * 0.6
def ding(f=1568): return chime(f, 1.2)
def crunch(): t = tt(0.5); return lp(rng.normal(0, 1, len(t)), 6) * np.exp(-t * 9) * (0.6 + 0.4 * (rng.random(len(t)) > 0.6))
def coin_snd(): t = tt(0.6); return (np.sin(2 * np.pi * 2637 * t) + np.sin(2 * np.pi * 3520 * t)) * 0.25 * np.exp(-t * 7)
def sparkle(d=1.2):
    t = tt(d); x = np.zeros(len(t))
    for k in range(10):
        i0 = int(k / 10 * d * SR * 0.8); f = 2000 + 300 * k; n = min(len(t) - i0, int(0.25 * SR))
        x[i0:i0 + n] += np.sin(2 * np.pi * f * tt(0.25)[:n]) * np.exp(-tt(0.25)[:n] * 14) * 0.18
    return x
def whir(d=1.5): t = tt(d); return np.sin(2 * np.pi * (60 + 40 * t) * t) * 0.3 * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.3)
def clap(): t = tt(0.15); return lp(rng.normal(0, 1, len(t)), 2) * np.exp(-t * 40) * 1.0
def knock(): t = tt(0.25); return (np.sin(2 * np.pi * 110 * t) + 0.6 * np.sin(2 * np.pi * 170 * t)) * np.exp(-t * 28) * 1.1 + lp(rng.normal(0, 1, len(t)), 3) * np.exp(-t * 60) * 0.7
def step(): t = tt(0.35); return lp(rng.normal(0, 1, len(t)), 4) * np.exp(-t * 14) * 0.7 + np.sin(2 * np.pi * 55 * t) * np.exp(-t * 20) * 0.5
def wind(d): t = tt(d); x = lp(rng.normal(0, 1, len(t)), 3); m = 0.5 + 0.5 * np.sin(2 * np.pi * 0.17 * t) * np.sin(2 * np.pi * 0.05 * t + 1); return x * 0.22 * m * np.minimum(1, t / 1.5) * np.minimum(1, (d - t) / 1.5)
def creak(d=1.4): t = tt(d); f = 180 + 90 * np.sin(2 * np.pi * 0.7 * t); return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.06 * (0.6 + 0.4 * rng.random(len(t))) * np.sin(np.pi * t / d)
def scream(d=1.6, f0=700): t = tt(d); f = f0 + 250 * np.sin(2 * np.pi * 5 * t) + 200 * t; return (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * lp(rng.normal(0, 1, len(t)), 2)) * 0.22 * np.minimum(1, t / 0.08) * np.exp(-t * 0.9)
def sting(): t = tt(2.0); return sum(np.sin(2 * np.pi * f * t) for f in (311, 330, 466, 494)) * 0.12 * np.exp(-t * 1.2) + boom() [:len(t)] * 0.6
def lock_s(): return click() + np.concatenate([np.zeros(int(0.07 * SR)), click()])[:len(click())] * 0.7
def hammer(): t = tt(0.2); return lp(rng.normal(0, 1, len(t)), 2) * np.exp(-t * 40) * 1.0 + np.sin(2 * np.pi * 220 * t) * np.exp(-t * 30) * 0.4
def sob(d=1.6): t = tt(d); return np.sin(2 * np.pi * (420 + 60 * np.sin(2 * np.pi * 3 * t)) * t) * 0.08 * (0.5 + 0.5 * np.sin(2 * np.pi * 2.2 * t)) ** 2 * np.sin(np.pi * t / d)
def crickets(d): t = tt(d); return np.sin(2 * np.pi * 4300 * t) * 0.04 * (np.sin(2 * np.pi * 28 * t) > 0.3) * (np.sin(2 * np.pi * 0.9 * t) > 0)
def moan(d=2.2, f0=95):
    t = tt(d); f = f0 * (1 + 0.18 * np.sin(2 * np.pi * 0.6 * t) - 0.12 * t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 7)) * (0.7 + 0.3 * np.sin(2 * np.pi * 6 * t))
    return x * 0.16 * np.sin(np.pi * t / d) ** 1.5
def thunder(): t = tt(2.5); return boom()[:len(t)] * 0.9 + np.pad(crash(), (0, len(t)))[:len(t)] * 0.5
def bang(): return knock() * 1.4
def phum(d=4.0, f0=70): t = tt(d); f = f0 * (1 + 0.04 * np.sin(2 * np.pi * 0.5 * t)); ph = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3.01 * ph)) * 0.3 * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.6) * (0.8 + 0.2 * np.sin(2 * np.pi * 3 * t))
def squish(): t = tt(0.25); return rng.normal(0, 1, len(t)) * np.exp(-t * 18) * np.sin(2 * np.pi * 9 * t) ** 2 * 0.6
def flashS(): t = tt(0.5); return (rng.normal(0, 1, len(t)) * np.exp(-t * 30) * 0.6 + np.sin(2 * np.pi * (3000 - 4000 * t) * t) * np.exp(-t * 6) * 0.3)
def sirenS(d=3.6): t = tt(d); f = 700 + 250 * np.sign(np.sin(2 * np.pi * 1.6 * t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4)
def scratch(): t = tt(0.45); f = 300 + 900 * np.abs(np.sin(2 * np.pi * 5 * t)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + rng.normal(0, 1, len(t)) * 0.3) * np.exp(-t * 4)
def ding(): t = tt(1.2); return (np.sin(2 * np.pi * 1568 * t) + 0.5 * np.sin(2 * np.pi * 2093 * t)) * np.exp(-t * 4) * 0.4
for i in range(3): put(squish(), 0.15 + i * 0.75, 0.6)
put(sparkle(1.2), W1('H1', 14), 0.4)
for ln in ('A1', 'A2', 'A3', 'B1', 'B2', 'C1', 'C2', 'E1'): put(whoosh(0.4), L[ln] - 0.28, 0.4)
put(boom(), L['H2'] - 0.05, 0.5); put(sparkle(1.2), L['H2'], 0.5); put(pop(), L['H2'], 0.6)
put(sting(), W1('A2', 1), 0.35); put(squish(), W1('A2', 1), 0.5)
put(flashS(), W1('A3', 3), 0.9); put(pop(), W1('A3', 11), 0.5); put(chime(1319, 0.8), W1('A3', 11), 0.35)
put(ding(), W1('B1', 7), 0.6); put(pop(), W1('B1', 10), 0.5)
put(heart(), W1('B2', 2), 0.5)
put(sting(), W1('C1', 7), 0.35); put(sirenS(3.4), W1('C1', 8) - 0.3, 0.7)
put(tick(), W1('C2', 5), 0.4)
put(scratch(), L['C3'] - 0.25, 0.8); put(boom(), W1('C3', 4), 0.6)
put(pop(), W1('E1', 10), 0.55); put(squish(), W1('E1', 0) + 2.1, 0.5)
out = sosfilt(butter(2, 35, 'hp', fs=SR, output='sos'), out, axis=0)

# --- music level curve + voice ducking
vol = np.full(N, 0.30)
def ramp(a, b, v, fade=0.6):
    i0, i1, fd = int(a * SR), int(b * SR), int(fade * SR)
    pre = vol[max(0, i0 - fd)]; vol[i0:i1] = v
    vol[max(0, i0 - fd):i0] = np.linspace(pre, v, i0 - max(0, i0 - fd)); vol[i1:i1 + fd] = np.linspace(v, vol[min(N - 1, i1 + fd)], len(vol[i1:i1 + fd]))
ramp(0, T, 0.36); ramp(L['C3'] - 0.3, L['C3'] + 1.2, 0.05)
f = int(1.5 * SR); vol[-f:] *= np.linspace(1, 0, f)
env = np.sqrt(lp(nar ** 2, int(0.08 * SR))); duck = 1 - 0.55 * np.clip(env / 0.05, 0, 1)
m = mus * (vol * lp(duck, int(0.15 * SR)))[:, None]
voice = np.stack([nar, nar], 1) * 1.0
mix = voice + m + out * 0.8
sf.write('audio/mix_pre.wav', mix.astype(np.float32), SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'audio/mix_pre.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', 'audio/mix.wav'], check=True)
print('mix ok', T)
