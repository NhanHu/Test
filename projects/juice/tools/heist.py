"""Original sneaky cartoon-heist theme: walking upright bass, pizzicato melody, finger snaps, brushed hats (A minor, swung, ~112 bpm)."""
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000; Q = 60 / 112; N = int(60 * SR)
out = np.zeros((N, 2)); rng = np.random.default_rng(5)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(x, at, g, pan=0.0):
    i = int(at * SR)
    if i >= N: return
    n = min(len(x), N - i); out[i:i + n, 0] += x[:n] * g * (1 - pan); out[i:i + n, 1] += x[:n] * g * (1 + pan)
def bass(f, d):
    n = int(d * SR); t = np.arange(n) / SR; ph = 2 * np.pi * f * t
    x = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * np.exp(-t * 3.2); x[:int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR)); return x
def pizz(f, d=0.35):
    n = int(d * SR); t = np.arange(n) / SR; ph = 2 * np.pi * f * t
    return (np.sin(ph) + 0.5 * np.sin(2 * ph) * np.exp(-t * 20) + 0.25 * np.sin(3 * ph) * np.exp(-t * 30)) * np.exp(-t * 11)
def snap():
    n = int(0.06 * SR); t = np.arange(n) / SR; return sosfilt(butter(2, [1800, 5000], 'bp', fs=SR, output='sos'), rng.normal(0, 1, n)) * np.exp(-t * 90) * 2.2
def hat():
    n = int(0.05 * SR); t = np.arange(n) / SR; return sosfilt(butter(2, 7000, 'hp', fs=SR, output='sos'), rng.normal(0, 1, n)) * np.exp(-t * 70) * 0.5
def kick():
    n = int(0.25 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(55 * (1 + 2 * np.exp(-t * 35))) / SR) * np.exp(-t * 14)
# 4-bar progression Am - Dm - E7 - Am (walking quarters)
walk = [[45, 48, 52, 50], [50, 53, 57, 55], [52, 56, 59, 56], [57, 55, 53, 52]]
# sneaky melody: (beat offset, midi, swing)
mel = [(0, 69), (0.66, 72), (1.5, 71), (2, 69), (3, 64), (4.66, 65), (5, 69), (6, 68), (7.66, 64), (8, 68), (8.66, 71), (9.5, 74), (10, 71), (11, 68), (12, 69), (12.66, 64), (13.5, 60), (14, 64), (15, 69)]
swing = lambda b: (int(b) + (0.66 if b % 1 >= 0.5 else b % 1)) * Q
t0 = 0.0; bars = 0
while t0 < 58:
    for bi, w in enumerate(walk):
        for k, m in enumerate(w): put(bass(hz(m), Q * 1.1), t0 + (bi * 4 + k) * Q, 0.55)
        for k in range(4): put(hat(), t0 + (bi * 4 + k) * Q + 0.66 * Q, 0.35, 0.3)
        put(snap(), t0 + (bi * 4 + 1) * Q, 0.5, -0.3); put(snap(), t0 + (bi * 4 + 3) * Q, 0.5, -0.3)
        if bars >= 1: put(kick(), t0 + (bi * 4) * Q, 0.5)
    if bars >= 1:
        for b, m in mel: put(pizz(hz(m)), t0 + swing(b), 0.32, 0.2); put(pizz(hz(m + 12)) * 0.3, t0 + swing(b) + 0.01, 0.12, -0.2)
    t0 += 16 * Q; bars += 1
out = sosfilt(butter(1, 35, 'hp', fs=SR, output='sos'), out, axis=0); out /= np.abs(out).max() * 1.1
sf.write('audio/jig.wav', out.astype(np.float32), SR); print('heist', N / SR)
