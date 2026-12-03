"""Original medieval-style jig (D dorian, 6/8): fiddle + recorder melody, hurdy-gurdy drone, bodhran, tambourine."""
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000; E = 0.175  # eighth-note length
A = [[69,62,62,69,62,62],[69,71,72,74,72,71],[69,62,62,69,62,62],[67,65,64,62,64,65],
     [69,62,62,69,62,62],[69,71,72,74,76,77],[79,77,76,74,72,71],[69,67,65,62,62,62]]
B = [[74,76,77,79,77,76],[74,72,71,69,71,72],[74,76,77,79,81,79],[77,76,74,72,71,69],
     [74,76,77,79,77,76],[74,72,71,69,67,65],[64,65,67,69,71,72],[74,69,65,62,62,62]]
bars = (A + B) * 3
N = int(len(bars) * 6 * E * SR) + SR
out = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def env(n, a=0.012, r=0.05):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR); e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def fiddle(f, d):
    n = int(d * SR); t = np.arange(n) / SR; vib = 1 + 0.004 * np.sin(2 * np.pi * 5.6 * t) * np.clip(t / 0.08, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR; x = sum(np.sin(k * ph) * (0.9 ** k) / k for k in range(1, 9))
    return x * env(n, 0.018, 0.04) * (1 + 0.15 * np.exp(-t * 18))
def recorder(f, d):
    n = int(d * SR); t = np.arange(n) / SR; ph = 2 * np.pi * f * t; return (np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)) * env(n, 0.02, 0.05)
def drum(low=True):
    n = int(0.28 * SR); t = np.arange(n) / SR; f = (90 if low else 160) * (1 + 1.2 * np.exp(-t * 30))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (12 if low else 22)) + np.random.default_rng(3).normal(0, 1, n) * np.exp(-t * 90) * 0.15
def tamb():
    n = int(0.12 * SR); t = np.arange(n) / SR; x = np.random.default_rng(int(t.size)).normal(0, 1, n) * np.exp(-t * 40)
    return sosfilt(butter(2, 6000, 'hp', fs=SR, output='sos'), x) * 0.5
def put(x, at, g, pan=0):
    i = int(at * SR); n = min(len(x), N - i); out[i:i + n, 0] += x[:n] * g * (1 - pan) ; out[i:i + n, 1] += x[:n] * g * (1 + pan)
pos = 0.0
for bi, bar in enumerate(bars):
    for j, m in enumerate(bar):
        d = E * (1.12 if j % 3 == 0 else 0.94)
        hold = d * (2.6 if (j == 5 and bi % 8 == 7) else 1.0)
        put(fiddle(hz(m), hold * 0.98), pos, 0.30, -0.15)
        if bi >= 8: put(recorder(hz(m + 12), hold * 0.95), pos, 0.10, 0.25)
        if j in (0, 3): put(drum(j == 0), pos, 0.55 if j == 0 else 0.35)
        if j in (1, 2, 4, 5) and bi >= 2: put(tamb(), pos, 0.22, 0.4 if j % 2 else -0.4)
        pos += d
# drone (hurdy-gurdy) on D and A
t = np.arange(N) / SR
dr = sum(((2 * ((f * t) % 1) - 1) * 0.5) for f in (hz(50), hz(57)))
dr = sosfilt(butter(2, 900, 'lp', fs=SR, output='sos'), dr) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.25 * t)) * 0.12
out[:, 0] += dr; out[:, 1] += dr
out = sosfilt(butter(1, 40, 'hp', fs=SR, output='sos'), out, axis=0)
out /= np.abs(out).max() * 1.1
sf.write('audio/jig.wav', out.astype(np.float32), SR); print('jig', N / SR, 's')
