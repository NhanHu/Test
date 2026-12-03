"""Last Words narration. Leo = exact v7 voice (Kokoro am_fenrir -> Praat Change gender 1.15/225/1.3/1.0).
Dad = am_onyx, slow, no pitch shift. Writes audio/narration_raw.wav, audio/timing.json, audio/words.json
(word-level times: phrases are matched to voiced chunks, words inside a phrase spread by syllables)."""
import json, re
import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
from kokoro_onnx import Kokoro

M = '/home/claude/laughtown/models/'
k = Kokoro(M + 'kokoro-v1.0.onnx', M + 'voices-v1.0.bin')
lines = json.load(open('script.json'))['lines']
SR = 48000
HOT = {'invisible','lemon','juice','ink','cameras','burned','tested','polaroid','picture','worked','two','banks','mask','smiled','news','hour','dumbest','study','really'}


def syl(w):
    return max(1, len(re.findall(r'[aeiouy]+', w.lower())))


def voiced_chunks(a, sr, min_gap=0.085):
    win = int(0.01 * sr); e = np.array([np.sqrt(np.mean(a[i:i + win] ** 2)) for i in range(0, len(a) - win, win)])
    on = e > max(0.012, e.max() * 0.06)
    chunks, start, silent = [], None, 0
    for i, v in enumerate(on):
        if v:
            if start is None: start = i
            silent = 0
        elif start is not None:
            silent += 1
            if silent * 0.01 >= min_gap:
                chunks.append((start * 0.01, (i - silent + 1) * 0.01)); start = None; silent = 0
    if start is not None: chunks.append((start * 0.01, len(on) * 0.01))
    return chunks


def word_times(text, a, sr):
    phrases = [p.strip() for p in re.split(r'(?<=[,.?!])\s+', text) if re.search(r'[A-Za-z]', p)]
    ph_words = [re.findall(r"[A-Za-z']+", p) for p in phrases]
    ch = voiced_chunks(a, sr)
    if len(ch) != len(phrases):   # merge closest chunks / fall back to one span
        while len(ch) > len(phrases) and len(ch) > 1:
            gaps = [ch[i + 1][0] - ch[i][1] for i in range(len(ch) - 1)]; j = int(np.argmin(gaps))
            ch[j:j + 2] = [(ch[j][0], ch[j + 1][1])]
        if len(ch) != len(phrases):
            allw = [w for ws in ph_words for w in ws]; ph_words = [allw]; ch = [(ch[0][0], ch[-1][1])]
    out = []
    for (s, e), ws in zip(ch, ph_words):
        weights = np.array([syl(w) + 0.6 for w in ws], float); cum = np.concatenate([[0], np.cumsum(weights)]) / weights.sum()
        for w, c in zip(ws, cum[:-1]): out.append((w, s + c * (e - s)))
    return out


segs, words, t = [], [], 0.35 + lines[0]['g']
for ln in lines:
    phrases = [p.strip() for p in re.split(r'(?<=[,.?!])\s+', ln['say']) if re.search(r'[A-Za-z]', p)]
    parts, spans, pos = [], [], 0
    for i, ph in enumerate(phrases):
        if ln['voice'] == 'dad':
            a, sr = k.create(ph, voice='am_onyx', speed=0.82, lang='en-us')
        else:
            a, sr = k.create(ph, voice='am_fenrir', speed=0.88 if ln['id'] in ('C3', 'H2') else 1.06, lang='en-us')
        idx = np.where(np.abs(a) > 0.008)[0]; a = a[max(0, idx[0] - 240): idx[-1] + 480].astype(np.float64)
        f = int(0.008 * sr); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
        spans.append((pos / sr, (pos + len(a)) / sr, ph)); parts.append(a); pos += len(a)
        if i < len(phrases) - 1:
            g = 0.45 if ln['id'] in ('B1', 'C3', 'E1') else (0.10 if ph.endswith(',') else 0.24)
            parts.append(np.zeros(int(g * sr))); pos += int(g * sr)
    a = np.concatenate(parts)
    snd = parselmouth.Sound(a, sampling_frequency=sr).resample(SR)
    if ln['voice'] == 'leo':
        snd = call(snd, "Change gender", 75, 600, 1.15, 225, 1.3, 1.0)
    b = snd.values[0].copy(); f = int(0.012 * SR); b[:f] *= np.linspace(0, 1, f); b[-f:] *= np.linspace(1, 0, f)
    sc = len(b) / SR / (len(a) / sr)
    if segs: t += ln['g']
    segs.append((t, b)); ln['start'] = round(t, 3); ln['end'] = round(t + len(b) / SR, 3)
    for s0, s1, ph in spans:
        ws = re.findall(r"[A-Za-z']+", ph); s0 *= sc; s1 *= sc; s0 += 0.03
        weights = np.array([syl(w) + 0.6 for w in ws], float); cum = np.concatenate([[0], np.cumsum(weights)]) / weights.sum()
        for w, c in zip(ws, cum[:-1]):
            words.append({'w': w.upper(), 't': round(t + s0 + c * (s1 - s0), 3), 'hot': w.lower().strip("'") in HOT, 'line': ln['id'], 'leo': ln['voice'] == 'leo'})
    t += len(b) / SR
CD0 = 0
TOTAL = round(t + 2.6, 2)   # final sign + caption card
out = np.zeros(int(TOTAL * SR))
for s, b in segs: i0 = int(s * SR); out[i0:i0 + len(b)] += b
sf.write('audio/narration_raw.wav', out.astype(np.float32), SR)
json.dump({'total': TOTAL, 'cd0': CD0, 'lines': [{k2: l[k2] for k2 in ('id', 'text', 'start', 'end', 'voice')} for l in lines]}, open('audio/timing.json', 'w'), indent=1)
json.dump(words, open('audio/words.json', 'w'))
leo = sum(1 for w in words if w['leo'])
print('TOTAL', TOTAL, 'leo words', leo, 'all words', len(words))
for l in lines: print(l['id'], l['start'], l['end'], l['text'][:50])
