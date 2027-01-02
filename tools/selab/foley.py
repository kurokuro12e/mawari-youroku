# 技の効果音を、物の鳴り方を計算して作る（録音・外の素材・声は使わない）。python tools/selab/foley.py 一覧.json 出力 [受け持ち 全体]
# 電子音（1本の きれいな波）は使わない。たたいた物は たくさんの響きの集まり、風・火・水は 乱れた空気や泡の集まりとして作り、部屋の反響を通す
import json, os, subprocess, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
SR, SLOT = 44100, 4.6; N = int(SR * SLOT); H, M, L, B = 2.22, 0.62, 1.42, 1.72   # 当たる / 大きな動き / 決め / 戦闘画面へ（src/cine.js の CUE と同じ）
PI2 = 2 * np.pi
def band(f, c, w): return np.exp(-0.5 * (np.log2(np.maximum(f, 20) / c) / w) ** 2)
def lowpass(f, c, k=2): return 1 / (1 + (f / c) ** (2 * k)) ** 0.5
def highpass(f, c, k=2): return 1 / (1 + (c / np.maximum(f, 1)) ** (2 * k)) ** 0.5
def fconv(a, h):
    n = a.shape[-1] + h.shape[-1] - 1; m = 1 << int(np.ceil(np.log2(n))); return np.fft.irfft(np.fft.rfft(a, m) * np.fft.rfft(h, m), m)[..., :n]
class Synth:
    def __init__(s, key):
        s.r = np.random.default_rng(zlib.crc32(key.encode())); s.dry = {k: np.zeros((2, N + SR)) for k in 'mhb'}; s.wet = {k: np.zeros((2, N + SR)) for k in 'mhb'}; s.cur = 'm'; s.marks = []
    def mark(s, t, w): s.marks.append([round(t, 3), w])
    # 1つの音を置く。大きさを そろえてから g を掛ける
    def put(s, x, t, g=0.3, pan=0.0, rev=0.25, raw=False):
        x = np.atleast_2d(x); i = int(round(t * SR))
        if i < 0: x = x[:, -i:]; i = 0
        if not raw: x = x / (np.percentile(np.abs(x), 99.8) + 1e-9)
        if x.shape[0] == 1: a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; x = np.vstack([x[0] * np.cos(a), x[0] * np.sin(a)]) * 1.2
        n = min(x.shape[1], N + SR - i)
        if n <= 0: return
        s.dry[s.cur][:, i:i + n] += x[:, :n] * g; s.wet[s.cur][:, i:i + n] += x[:, :n] * g * rev
    # 乱れた空気。時刻と高さごとの強さ fn(f, t) を自由に描ける雑音。左右で少しちがうので 広がる
    def air(s, d, fn, n=1024, wide=0.6):
        hop = n // 4; k = int(d * SR / hop) + 5; f = np.fft.rfftfreq(n, 1 / SR); t = np.arange(k) * hop / SR; G = fn(f[None, :], t[:, None]) * np.ones((k, len(f))); w = np.hanning(n); z = lambda: s.r.normal(size=G.shape) + 1j * s.r.normal(size=G.shape); c = z(); out = []
        for _ in range(2):
            q = np.fft.irfft((c * (1 - wide) + z() * wide) * G, n, axis=1) * w; o = np.zeros(k * hop + n)
            for j in range(4):
                p = q[j::4]; m = len(p) * n; o[j * hop:j * hop + m] += p.reshape(-1)[:len(o) - j * hop]
            out.append(o[n // 2:n // 2 + int(d * SR)])
        return np.array(out)
    def drift(s, n, rate, depth=1.0):        # ゆっくり ふらつく値（0のまわり）
        k = max(4, int(n / SR * rate) + 3); return np.interp(np.linspace(0, k - 1, n), np.arange(k), s.r.normal(size=k)) * depth
    def env(s, d, a, p=2.0): t = np.arange(int(d * SR)) / SR; return np.minimum(1, t / max(a, 1e-4)) ** 1.5 * np.clip(1 - (t - a) / max(d - a, 1e-3), 0, 1) ** p
    # たたいた物の響き。たくさんの高さが、それぞれの早さで消える。高い響きほど早く消える
    def modal(s, fr, am, de, d, soft=0.0008, det=0.0):
        t = np.arange(int(d * SR)) / SR; x = np.zeros_like(t)
        for f, a, q in zip(fr, am, de):
            if f > 17000: continue
            for e in ((1,) if not det else (1 - det * s.r.random(), 1 + det * s.r.random())):
                m = min(len(t), int(q * 7 * SR) + 50); x[:m] += a * np.exp(-t[:m] / q) * np.sin(PI2 * f * e * t[:m] + s.r.random() * 6.28)
        return x * np.minimum(1, t / soft)
    # ---- 体の音
    def whoosh(s, t, d=0.3, g=0.35, f=700, pan=0.0, move=0.0, edge=0.16):
        pk = 0.55; c = lambda x: f * 2 ** (1.5 * np.exp(-((x / d - pk) / 0.22) ** 2)); wob = 0.25
        x = s.air(d, lambda ff, x: (band(ff, c(x), 0.75) + 0.45 * band(ff, c(x) * 0.38, 0.6) + edge * band(ff, c(x) * 3.1, 0.7)) / np.sqrt(np.maximum(ff, 80) / 400), 512, 0.35); n = x.shape[1]; q = np.arange(n) / n
        x = x * (np.where(q < pk, (q / pk) ** 2.2, np.clip((1 - q) / (1 - pk), 0, 1) ** 1.6) * (1 + wob * s.drift(n, 45))); p = (np.clip(pan + move * (q - pk) * 2, -1, 1) + 1) * np.pi / 4; s.put(np.vstack([x[0] * np.cos(p), x[1] * np.sin(p)]) * 1.3, t, g, rev=0.22)
    def step(s, t, g=0.3, heavy=0.3):        # 足の着く音: 低い胴と、土のこすれ
        d = 0.16; x = s.air(d, lambda f, x: np.exp(-x / (0.012 + 0.05 * (120 / np.maximum(f, 50)) ** 0.7)) * (lowpass(f, 260 - 100 * heavy, 2) * 2.2 + 0.16 * band(f, 1700, 1.1)), 256, 0.3); s.put(x, t, g, rev=0.15); s.grit(t + 0.005, 0.07, g * 0.22, 14, 2400)
    def grit(s, t, d, g=0.1, n=20, f=2600, rev=0.15):
        x = np.zeros((2, int(d * SR) + 900))
        for _ in range(n):
            i = int(s.r.random() ** 1.5 * d * SR); m = int(s.r.integers(60, 420)); e = s.r.normal(size=m) * np.exp(-np.arange(m) / (m * 0.22)); ff = f * 2 ** s.r.normal(0, 0.6); y = np.convolve(e, np.sin(PI2 * ff / SR * np.arange(24)) * np.hanning(24))[:m]; p = s.r.random(); a = s.r.random() ** 2 + 0.1; x[0, i:i + m] += y * a * p; x[1, i:i + m] += y * a * (1 - p)
        s.put(x, t, g, rev=rev)
    # 大きな衝撃。size 0=こつん 1=大地がゆれる。腹にひびく低音・物の胴・空気の はじけを重ねる
    def impact(s, t, g=0.7, size=0.5, rev=0.3):
        d = 0.5 + 1.1 * size; n = int(d * SR); x = np.arange(n) / SR; f = (52 - 14 * size) * (1 + 2.6 * np.exp(-x / 0.022)); sub = np.sin(PI2 * np.cumsum(f) / SR) * np.exp(-x / (0.10 + 0.24 * size)); sub = np.tanh(sub * 2.4) * np.minimum(1, x / 0.002)
        tau = lambda ff: 0.02 + (0.05 + 0.22 * size) * (100 / np.maximum(ff, 60)) ** 0.75; body = s.air(d, lambda ff, x: np.exp(-x / tau(ff)) * (band(ff, 150, 0.9) * 1.6 + band(ff, 420, 1.0) * 0.9 + 0.28 * band(ff, 1900, 1.2)), 512, 0.5); body = np.tanh(body / np.abs(body).max() * 2.6) * np.minimum(1, x / 0.0015)
        snap = s.air(0.05, lambda ff, x: band(ff, 3000, 1.2), 128) * np.exp(-np.arange(int(0.05 * SR)) / SR / 0.006); s.put(sub, t, g * 0.75, rev=0.1); s.put(body, t, g * 0.85, rev=rev); s.put(snap, t, g * 0.35, rev=rev)
    def rumble(s, t, d, g=0.3, f=90, a=0.3):
        n = int(d * SR); x = s.air(d, lambda ff, x: lowpass(ff, f * 1.6, 1.5) + 0.12 * band(ff, f * 5, 0.8), 2048, 0.5)[:, :n]; s.put(x * s.env(d, a * d, 1.4) * np.clip(1 + 0.55 * s.drift(n, 14), 0.1, 3), t, g, rev=0.25)
    # ---- 鉄・刃・鐘
    def blade(s, t, g=0.4, f=1000, pan=0.0, ring=0.5):        # 刃: 空気を裂く音と、鋼の こまかい響き
        d = 0.24; n = int(d * SR); x = s.air(d, lambda ff, x: band(ff, 2200 * 2 ** (x / d * 1.5), 0.65) + 0.5 * band(ff, 7500, 0.5), 256, 0.3); q = np.arange(n) / n; s.put(x * np.where(q < 0.3, (q / 0.3) ** 2, np.clip((1 - q) / 0.7, 0, 1) ** 2), t - 0.05, g, pan, rev=0.25)
        k = np.array([1, 1.34, 2.76, 3.1, 4.2, 5.4, 6.1, 7.7, 8.93, 10.4, 11.9]) * f * s.r.uniform(0.985, 1.015, 11); s.put(s.modal(k, s.r.uniform(0.3, 1, 11) * np.array([.3, .35, .6, .6, .9, 1, .9, .8, .7, .6, .5]), 0.28 * (f * 3 / k) ** 0.6 * ring + 0.03, 1.1, 0.003, 0.004), t + 0.005, g * 0.2 * ring * 1.6, pan, rev=0.5)
    def metal(s, t, g=0.4, f=300, size=0.6, dull=0.3, pan=0.0):       # 鉄のかたまりを打つ
        n = 34; k = f * (1 + np.sort(s.r.random(n)) ** 1.3 * 26 * (1 - dull * 0.5)); k[0] = f; am = (k / f) ** (-0.45 - dull) * s.r.uniform(0.4, 1, n); s.put(s.modal(k, am, (0.15 + 0.9 * size) * (f / k) ** 0.55 * s.r.uniform(0.6, 1.3, n), 0.4 + 2.0 * size, 0.0006, 0.003), t, g, pan, rev=0.35); x = s.air(0.06, lambda ff, x: band(ff, 3500, 1.1) * np.exp(-x / 0.012), 128); s.put(x, t, g * 0.45, pan)
    def bell(s, t, f=180, g=0.35, d=2.3, soft=0.004):        # お寺の鐘: うなりを持つ 重なった響き
        k = np.array([1, 2.0, 2.41, 2.98, 3.86, 4.5, 5.4, 6.3, 7.6, 9.1, 10.9]); s.put(s.modal(f * k, np.array([1, .7, .5, .55, .4, .28, .3, .2, .16, .12, .08]), d * 0.55 / k ** 0.6, d, soft, 0.004), t, g, rev=0.5); s.put(s.air(0.08, lambda ff, x: band(ff, 900, 1.1) * np.exp(-x / 0.02), 256), t, g * 0.35, rev=0.4)
    def chimes(s, t, d=0.9, g=0.12, n=26, f=2400, up=0.0, rev=0.9):        # 風にゆれる細い金具の房。ひとつずつは とても小さく、霧のように
        x = np.zeros((2, int((d + 1.3) * SR)))
        for i in range(n):
            q = (i + s.r.random()) / n; f0 = f * 2 ** (s.r.uniform(-0.5, 0.9) + up * q); m = s.modal(f0 * np.array([1, 2.76, 5.4]) * s.r.uniform(0.995, 1.005, 3), [1, .5, .2], [0.28, 0.14, 0.06], 0.9, 0.004, 0.002); j = int(q * d * SR); p = s.r.random(); a = s.r.uniform(0.2, 1) * (1 - 0.5 * q); m = m[:x.shape[1] - j]; x[0, j:j + len(m)] += m * a * p; x[1, j:j + len(m)] += m * a * (1 - p)
        s.put(x, t, g, rev=rev)
    def clinks(s, t, n, d, g=0.25, f=3000, size=0.12, each=0.5):        # 小判・鍵など、小さな金物が ぶつかり合う
        x = np.zeros((2, int((d + 0.6) * SR)))
        for i in range(n):
            j = int((i + s.r.random()) / n * d * SR); k = f * s.r.uniform(0.7, 1.5) * np.array([1, 1.47, 2.09, 2.56, 3.3, 3.9]); y = s.modal(k, s.r.uniform(0.2, 1, 6), size * s.r.uniform(0.4, 1.3, 6), 0.5, 0.0004); y[:200] += s.r.normal(size=200) * np.exp(-np.arange(200) / 30) * each * 2; p = s.r.random(); a = s.r.uniform(0.25, 1); y = y[:x.shape[1] - j]; x[0, j:j + len(y)] += y * a * p; x[1, j:j + len(y)] += y * a * (1 - p)
        s.put(x, t, g, rev=0.3)
    def lock(s, t, g=0.4, f=900): [(s.put(s.modal(f * w * np.array([1, 1.7, 2.9, 4.1, 5.3]), [1, .8, .7, .4, .3], [0.02, 0.016, 0.012, 0.008, 0.006], 0.12, 0.0004), t + o, g * k, rev=0.25), s.grit(t + o, 0.01, g * k * 0.5, 6, 4200)) for o, w, k in ((0, 1.6, 0.6), (0.045, 1.25, 0.5), (0.085, 0.6, 1))]
    # ---- 木・石・土・皮
    def wood(s, t, g=0.4, f=420, pan=0.0, hollow=0.5): k = f * np.array([1, 2.1, 2.9, 4.3, 5.9, 7.4]) * s.r.uniform(0.97, 1.03, 6); s.put(s.modal(k, [1, .55, .5, .3, .2, .14], (0.018 + 0.05 * hollow) * (f / k) ** 0.5, 0.3, 0.0007), t, g, pan, rev=0.3); s.put(s.air(0.03, lambda ff, x: band(ff, 2200, 1) * np.exp(-x / 0.005), 128), t, g * 0.4, pan)
    def rocks(s, t, d=0.6, g=0.4, n=16, f=420):        # 岩がくだけて ころがる
        x = np.zeros((2, int((d + 0.3) * SR)))
        for i in range(n):
            q = s.r.random() ** 1.7; j = int(q * d * SR); m = int(SR * s.r.uniform(0.04, 0.13)); w = np.arange(m) / SR; f0 = f * 2 ** s.r.uniform(-1, 1.3); y = s.r.normal(size=m) * np.exp(-w / 0.012); y = np.convolve(y, np.exp(-np.arange(400) / SR / 0.004) * np.sin(PI2 * f0 * np.arange(400) / SR))[:m]; y /= np.abs(y).max() + 1e-9; a = s.r.uniform(0.25, 1) * (1 - 0.6 * q); p = s.r.random(); x[0, j:j + m] += y * a * p; x[1, j:j + m] += y * a * (1 - p)
        s.put(x, t, g, rev=0.3); s.grit(t, d, g * 0.4, n * 5, 1700); s.rumble(t, d, g * 0.3, 110, 0.05)
    def taiko(s, t, g=0.5, f=74):
        d = 0.9; n = int(d * SR); x = np.arange(n) / SR; y = np.zeros(n)
        for k, a, q in ((1, 1, .26), (1.59, .6, .15), (2.14, .4, .11), (2.3, .3, .09), (2.65, .25, .08), (2.92, .2, .07), (3.6, .15, .05), (4.8, .1, .035)): y += a * np.exp(-x / q) * np.sin(PI2 * np.cumsum(f * k * (1 + 0.45 * np.exp(-x / 0.03))) / SR + s.r.random() * 0.5)
        s.put(np.tanh(y * 1.3) * np.minimum(1, x / 0.0015), t, g, rev=0.35); s.put(s.air(0.16, lambda ff, x: (band(ff, 380, 0.9) + 0.25 * band(ff, 2100, 0.9)) * np.exp(-x / 0.025), 256), t, g * 0.5, rev=0.35)
    def crunch(s, t, d=0.2, g=0.3, f=1300): s.grit(t, d, g, int(70 + d * 300), f); s.put(s.air(d, lambda ff, x: band(ff, f * 0.45, 0.8) * np.exp(-x / (d * 0.35)), 256), t, g * 0.5)
    # ---- 火・雷・風・水・氷
    def fire(s, t, d=1.0, g=0.5, size=0.5, a=0.1):        # ごうっ: 乱れて うねる低い炎と、ぱちぱち
        n = int(d * SR); c = lambda x: (260 + 420 * size) * 2 ** (1.4 * np.exp(-((x - a * d * 1.3) / (0.28 * d)) ** 2)); x = s.air(d, lambda ff, x: lowpass(ff, c(x) * 1.6, 1) * highpass(ff, 45, 1) / (np.maximum(ff, 60) / 120) ** 0.45, 1024, 0.6)[:, :n]; flick = np.clip(1 + 0.45 * s.drift(n, 23) + 0.3 * s.drift(n, 9), 0.15, 2.6); s.put(np.tanh(x / np.abs(x).max() * 2.2) * flick * s.env(d, a * d, 2.3), t, g, rev=0.3); s.grit(t + a * d * 0.5, d * 0.85, g * 0.3, int(d * 42), 2900, 0.2)
    def blast(s, t, g=0.9, size=0.8):        # 爆発
        s.impact(t, g, size); d = 0.8 + size; n = int(d * SR); x = s.air(d, lambda ff, x: np.exp(-x / (0.05 + 0.5 * size * (200 / np.maximum(ff, 80)) ** 0.5)) * lowpass(ff, 5500 * np.exp(-x / 0.28) + 260, 1) / (np.maximum(ff, 60) / 150) ** 0.4, 512, 0.6)[:, :n]; s.put(np.tanh(x / np.abs(x).max() * 4) * np.clip(1 + 0.3 * s.drift(n, 26), 0.2, 2), t, g * 0.8, rev=0.4); s.fire(t + 0.06, d, g * 0.45, size, 0.12)
    def thunder(s, t, g=0.8, d=1.9, near=0.7):        # 雷: 長い稲妻の あちこちから、音がずれて届く
        n = int(d * SR); q = np.zeros((2, n)); k = 150; tt = np.sort(s.r.random(k) ** 2.4) * d * 0.8; w = np.arange(900) / SR
        for c in range(2):
            for o in tt: i = int((o + s.r.random() * 0.006) * SR); tau = 0.0006 + o * 0.005 + (1 - near) * 0.003; y = (w / tau) * np.exp(1 - w / tau) * (1 - w / tau); m = min(900, n - i); q[c, i:i + m] += y[:m] * s.r.uniform(0.2, 1) * np.exp(-o / (d * 0.33)) * s.r.choice([-1, 1])
        s.put(np.tanh(q / np.abs(q).max() * 3), t, g, rev=0.5); s.put(s.air(0.3, lambda ff, x: band(ff, 2600, 1.4) * np.exp(-x / 0.05), 128), t, g * 0.55 * near, rev=0.4); s.rumble(t + 0.02, d, g * 0.7, 75, 0.08)
    def arc(s, t, d=0.4, g=0.35, pan=0.0):        # 放電: 不ぞろいな はじけの つらなり
        n = int(d * SR); x = np.zeros(n + 400); i = 0
        while i < n:
            m = 330; y = s.r.normal(size=m) * np.exp(-np.arange(m) / s.r.uniform(8, 60)); x[i:i + m] += y * s.r.random() ** 1.5 * (1 if s.r.random() > 0.12 else 2.4); i += int(SR * (s.r.uniform(0.0025, 0.0095) if s.r.random() > 0.16 else s.r.uniform(0.02, 0.05)))
        X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); x = np.fft.irfft(X * (band(f, 3600, 1.1) + 0.35 * band(f, 500, 0.8)), len(x)); s.put(x[:n] * np.linspace(1, 0.35, n), t, g, pan, rev=0.3)
    def wind(s, t, d=1.0, g=0.4, f=420, a=0.4, howl=0.4):
        n = int(d * SR); k = int(d * 9) + 4; w = [s.r.normal(0, 0.28, k) for _ in range(3)]; at = lambda x, i: np.interp(x, np.linspace(0, d, k), w[i]); up = lambda x: 2 ** (1.0 * np.sin(np.pi * np.clip(x / d, 0, 1)))
        x = s.air(d, lambda ff, x: 0.55 * band(ff, f * up(x), 1.15) + howl * (band(ff, f * 1.25 * up(x) * 2 ** at(x, 0), 0.13) + 0.7 * band(ff, f * 2.1 * up(x) * 2 ** at(x, 1), 0.12)) + 0.04 * band(ff, 3600, 0.9), 2048, 0.7)[:, :n]; s.put(x * s.env(d, a * d, 2.4) * np.clip(1 + 0.3 * s.drift(n, 8), 0.2, 2), t, g, rev=0.35)
    def bubbles(s, t, d=0.8, g=0.3, n=60, f=900, pan=0.6):        # 水: 大小の泡が それぞれの高さで ふるえる
        x = np.zeros((2, int((d + 0.2) * SR)))
        for _ in range(int(n * 2.2)):
            j = int(s.r.random() ** 1.2 * d * SR); f0 = f * 2 ** np.clip(s.r.normal(-0.1, 0.7), -1.7, 1.5); q = 0.13 * (300 / f0) ** 0.6 * s.r.uniform(0.08, 0.3); m = min(int(q * 6 * SR) + 60, int(0.18 * SR)); w = np.arange(m) / SR; y = np.sin(PI2 * f0 * (w + s.r.uniform(-0.5, 1.3) * w * w)) * np.exp(-w / q) * np.minimum(1, w / 0.0012); a = (s.r.random() ** 2 * (f / f0) ** 0.5 + 0.04) * (1 - 0.85 * min(1, j / (d * SR))); p = 0.5 + (s.r.random() - 0.5) * pan * 1.6; x[0, j:j + m] += y * a * (1 - p); x[1, j:j + m] += y * a * p
        s.put(x, t, g, rev=0.55); s.put(s.air(d, lambda ff, x: band(ff, f * 1.1, 0.8), 1024, 0.8) * s.env(d, 0.2 * d, 1.6), t, g * 0.3, rev=0.5)        # 泡の間を うめる水の音
    def splash(s, t, g=0.5, d=0.9, size=0.5):
        x = s.air(d, lambda ff, x: np.exp(-x / (0.07 + 0.35 * size * (900 / np.maximum(ff, 200)) ** 0.5)) * (band(ff, 800 - 300 * size, 1.0) + 0.6 * band(ff, 3600, 1.0)), 512, 0.7); n = x.shape[1]; s.put(x * np.minimum(1, np.arange(n) / SR / 0.012) * np.clip(1 + 0.4 * s.drift(n, 40), 0.1, 3), t, g, rev=0.35); s.bubbles(t + 0.02, d, g * 0.55, int(70 + 150 * size), 800 - 250 * size)
    def rain(s, t, d=1.2, g=0.25, a=0.1): n = int(d * SR); x = s.air(d, lambda ff, x: band(ff, 5200, 0.9) + 0.35 * band(ff, 1500, 0.8), 512, 0.9)[:, :n]; s.put(x * s.env(d, a * d, 1.3), t, g * 0.7, rev=0.3); s.grit(t, d, g * 0.7, int(d * 190), 3800, 0.3); s.bubbles(t, d, g * 0.5, int(d * 55), 1500)
    def ice(s, t, g=0.3, n=16, d=0.5, f=2600, big=0.3):        # 氷・ガラスのかけら
        x = np.zeros((2, int((d + 0.5) * SR)))
        for i in range(n):
            q = s.r.random() ** 1.8; j = int(q * d * SR); k = f * 2 ** s.r.uniform(-0.8, 1) * np.array([1, 1.58, 2.24, 2.9, 3.7]) * s.r.uniform(0.94, 1.06, 5); y = s.modal(k, s.r.uniform(0.2, 1, 5), s.r.uniform(0.012, 0.05 + 0.05 * big, 5), 0.4, 0.0004); y[:160] += s.r.normal(size=160) * np.exp(-np.arange(160) / 30) * 2; a = s.r.uniform(0.2, 1) * (1 - 0.5 * q); p = s.r.random(); y = y[:x.shape[1] - j]; x[0, j:j + len(y)] += y * a * p; x[1, j:j + len(y)] += y * a * (1 - p)
        s.put(x, t, g, rev=0.4); s.grit(t, d * 0.5, g * 0.5, 40, 5200); s.put(s.air(0.12, lambda ff, x: band(ff, 1400 + 2400 * (1 - big), 1.1) * np.exp(-x / 0.025), 128), t, g * 0.8, rev=0.35)
    def creak(s, t, d=0.25, g=0.3, f=240):        # みしみし: 引っかかっては はずれる音のつらなり
        n = int(d * SR); x = np.zeros(n + 900); i = 0; k = np.array([1, 2.3, 3.9, 5.7]) * f
        while i < n: m = 800; w = np.arange(m) / SR; x[i:i + m] += sum(np.exp(-w / (0.006 / (1 + o))) * np.sin(PI2 * q * w) for o, q in enumerate(k)) * s.r.uniform(0.3, 1); i += int(SR / (s.r.uniform(45, 110)))
        s.put(x[:n] * np.sin(np.pi * np.arange(n) / n) ** 0.5, t, g, rev=0.4)
    # ---- 羽・葉・紙・布・湯気
    def flap(s, t, g=0.4, size=0.5):        # ばさっ: 空気を押す低い音と、羽のこすれ
        d = 0.2 + 0.16 * size; n = int(d * SR); q = np.arange(n) / n; e = np.where(q < 0.28, (q / 0.28) ** 1.6, np.clip((1 - q) / 0.72, 0, 1) ** 2); s.put(s.air(d, lambda ff, x: band(ff, 210 - 90 * size, 0.9) + 0.3 * band(ff, 800, 0.8), 512, 0.5)[:, :n] * e, t, g, rev=0.25); s.put(s.air(d, lambda ff, x: band(ff, 3300, 0.9), 256, 0.8)[:, :n] * e * np.clip(s.drift(n, 130) ** 2, 0, 3), t, g * 0.3, rev=0.2)
    def leaves(s, t, d=0.6, g=0.25, f=4200, a=0.2): n = int(d * SR); s.put(s.air(d, lambda ff, x: band(ff, f, 0.8) + 0.2 * band(ff, f * 0.35, 0.7), 256, 0.9)[:, :n] * s.env(d, a * d, 1.3) * np.clip(s.drift(n, 75), 0, 3) ** 1.7, t, g, rev=0.25); s.grit(t, d * 0.9, g * 0.5, int(d * 110), f * 0.9)
    def paper(s, t, n=6, d=0.4, g=0.3):
        for i in range(n): q = t + (i + s.r.random() * 0.5) * d / n; k = 0.07; m = int(k * SR); w = np.arange(m) / m; x = s.air(k, lambda ff, x: band(ff, 1900 + 1500 * s.r.random(), 0.9) + 0.3 * band(ff, 6500, 0.6), 128, 0.3)[:, :m] * (np.sin(np.pi * w) ** 2 * 0.5 + np.exp(-((w - 0.75) / 0.05) ** 2)); s.put(x[0], q, g * s.r.uniform(0.6, 1), np.sin(i * 1.7) * 0.7)
    def steam(s, t, d=0.9, g=0.25, a=0.25, boil=1.0): n = int(d * SR); s.put(s.air(d, lambda ff, x: highpass(ff, 2200, 1.5) * lowpass(ff, 9000, 1), 512, 0.9)[:, :n] * s.env(d, a * d, 1.6) * np.clip(1 + 0.2 * s.drift(n, 20), 0.2, 2), t, g * 0.7, rev=0.3); boil and s.bubbles(t, d, g * boil, int(d * 60), 330)
    def snow(s, t, d=0.7, g=0.25): n = int(d * SR); s.put(s.air(d, lambda ff, x: band(ff, 3000, 1.0) + 0.5 * band(ff, 700, 0.8), 512, 0.9)[:, :n] * s.env(d, 0.15 * d, 1.5), t, g, rev=0.15); s.grit(t, d, g * 0.5, int(90 * d), 2600)
    # ---- 楽器（本物の鳴り方で）
    def string(s, t, f, g=0.25, d=1.6, pan=0.0, soft=0.4, rev=0.55):        # 琴・ハープ: はじいた弦。倍音が それぞれの早さで消える
        k = np.arange(1, 34); k = k[k * f < 15000]; fr = f * k * np.sqrt(1 + 0.00018 * k * k); am = np.abs(np.sin(k * np.pi * 0.19)) / k ** (0.85 + soft); s.put(s.modal(fr, am, d * 0.42 / k ** 0.75 * np.sqrt(220 / max(f, 110)) ** 0.5, d, 0.0016, 0.0009), t, g, pan, rev); s.grit(t, 0.008, g * 0.12, 5, 3500)
    def strings(s, t, fs, g=0.15, d=1.8, a=0.35, hold=0.5, bright=1600, rev=0.6):        # 弓で弾く弦の集まり。少しずつ ずれた奏者たち
        n = int(d * SR); w = np.arange(n) / SR; out = np.zeros((2, n))
        for f in fs:
            for v in range(4):
                ph = PI2 * np.cumsum(f * 2 ** (s.r.normal(0, 5) / 1200) * (1 + 0.0035 * np.sin(PI2 * s.r.uniform(4.6, 6) * w + s.r.random() * 6) * np.minimum(1, w / 0.4) + s.drift(n, 7, 0.0010))) / SR; y = sum(np.sin(ph * k + s.r.random() * 6) / k * lowpass(f * k, bright, 1.2) for k in range(1, 15) if f * k < 9000); p = s.r.random(); out[0] += y * p; out[1] += y * (1 - p)
        e = np.minimum(1, w / a) ** 1.4 * np.where(w < a + hold, 1, np.exp(-(w - a - hold) / max(0.08, (d - a - hold) * 0.3))) * np.clip((d - w) / 0.08, 0, 1); s.put(out * e, t, g, rev=rev)
    def breath(s, t, f, g=0.12, d=0.6, rev=0.6):        # 尺八のような笛: 息のこすれと、ゆれる音
        n = int(d * SR); w = np.arange(n) / SR; ph = PI2 * np.cumsum(f * (1 - 0.06 * np.exp(-w / 0.05)) * (1 + s.drift(n, 9, 0.004) + 0.008 * np.sin(PI2 * 5 * w) * np.minimum(1, w / 0.3))) / SR; e = s.env(d, 0.09, 1.3); y = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph); z = s.air(d, lambda ff, x: band(ff, f, 0.16) + 0.6 * band(ff, f * 2, 0.2) + 0.25 * band(ff, 3800, 0.9), 1024, 0.3)[:, :n]; z /= np.abs(z).max(); s.put((y * 0.5 + z * 1.1) * e, t, g, rev=rev)
    def conch(s, t, f=150, g=0.25, d=1.3): n = int(d * SR); w = np.arange(n) / SR; ph = PI2 * np.cumsum(f * (1 + 0.33 * np.clip((w - 0.35) / 0.15, 0, 1)) * (1 + s.drift(n, 12, 0.006))) / SR; e = s.env(d, 0.13, 1.1); s.put(sum(np.sin(ph * k) * np.exp(-k * (0.55 - 0.25 * e)) for k in range(1, 12)) * e + s.air(d, lambda ff, x: band(ff, 700, 0.8), 1024, 0.2)[0, :n] * 0.02 * e, t, g, rev=0.6)
# ---- 構え（0〜0.62秒）: 本編の動きの時刻に合わせる
def stance(s, k):
    if k == 'low': s.step(0.16, 0.18); s.step(0.40, 0.34, 0.6); s.whoosh(0.30, 0.3, 0.12, 320)
    elif k == 'sumo':
        for t in (0.31, 0.62): s.impact(t, 0.42, 0.25); s.grit(t, 0.16, 0.12, 40, 1500); s.mark(t, 'どすん')
    elif k == 'twirl':
        for i in range(3): s.whoosh(0.02 + i * 0.16, 0.24, 0.24 + i * 0.05, 520 + i * 110, 0, 0.8 if i % 2 else -0.8)
        s.mark(0.2, 'ふわん')
    elif k == 'roar': s.step(0.20, 0.25, 0.5); s.wind(0.30, 0.42, 0.34, 240, 0.3, 0.1); s.impact(0.38, 0.34, 0.3); s.grit(0.4, 0.2, 0.1, 40, 1800); s.mark(0.38, 'ぶわっ')
    elif k == 'float': s.wind(0.04, 0.72, 0.22, 420, 0.6, 0.15); s.leaves(0.1, 0.5, 0.05, 5200, 0.5); s.mark(0.3, 'ふわり')
    elif k == 'paw':
        for t in (0.14, 0.41): s.crunch(t, 0.13, 0.3, 1100); s.step(t + 0.11, 0.24, 0.5); s.mark(t + 0.06, 'ざっ')
    elif k == 'shake':
        for i, t in enumerate((0.25, 0.34, 0.43, 0.52)): s.leaves(t - 0.02, 0.09, 0.16 + i * 0.04, 2600 + i * 300, 0.4); s.step(t, 0.10)
        s.mark(0.38, 'ぶるる')
    elif k == 'wing': s.flap(0.10, 0.2, 0.3); s.flap(0.27, 0.5, 0.9); s.mark(0.36, 'ばさっ')
    elif k == 'pray': s.wind(0.0, 0.66, 0.10, 500, 0.7, 0.1); s.bell(0.42, 420, 0.12, 1.5); s.mark(0.44, 'りいん')
    elif k == 'hop':
        for t in (0.28, 0.54): s.whoosh(t - 0.24, 0.22, 0.10, 500); s.step(t, 0.34); s.mark(t, 'とっ')
    elif k == 'pose': s.whoosh(0.10, 0.36, 0.30, 520, 0, 0.6); s.step(0.52, 0.3, 0.6); s.wood(0.53, 0.20, 900, 0, 0.2); s.wood(0.61, 0.26, 860, 0, 0.2); s.mark(0.56, 'かかん')
    elif k == 'tip': s.step(0.20, 0.26); s.whoosh(0.18, 0.40, 0.22, 260); s.impact(0.62, 0.36, 0.3); s.mark(0.62, 'どん')
def moves(s, k):
    w = lambda a, b, g=0.32, f=620, p=0.0, m=0.5: s.whoosh(M + a, b - a, g, f, p, m)
    def land(t, g=0.45, z=0.3, w='どっ'): s.impact(M + t, g, z); s.grit(M + t, 0.14, g * 0.3, 40, 1600); s.mark(M + t, w)
    if k == 'zig':
        for i, t in enumerate((0.02, 0.22, 0.42, 0.62)): w(t, t + 0.2, 0.3 + 0.03 * i, 700 + 90 * i, 0, 0.9 if i % 2 else -0.9); s.step(M + t + 0.17, 0.26); s.grit(M + t + 0.17, 0.06, 0.08, 20)
        s.mark(M + 0.2, 'しゅっ'); s.mark(M + 0.5, 'しゅっ')
    elif k == 'leap': s.step(M + 0.16, 0.32, 0.5); w(0.14, 0.58, 0.38, 430); land(0.68, 0.5, 0.35)
    elif k == 'slash':
        for t, p in ((0.20, -0.5), (0.52, 0.5)): w(t - 0.06, t + 0.2, 0.34, 800, 0, p * 1.8); s.blade(M + t + 0.04, 0.26, 900, p, 0.3); s.mark(M + t + 0.06, 'しゃっ')
    elif k == 'slash4':
        for i, t in enumerate((0.08, 0.27, 0.46, 0.65)): p = 0.7 if i % 2 else -0.7; w(t - 0.06, t + 0.15, 0.28, 800 + i * 70, 0, p * 1.4); s.blade(M + t + 0.03, 0.28 + i * 0.05, 820 + i * 70, p * 0.7, 0.35); s.step(M + t + 0.1, 0.18); s.mark(M + t + 0.05, '一二三四'[i])
    elif k == 'wheel': w(0.08, 0.42, 0.32, 430, 0, -0.9); w(0.36, 0.70, 0.36, 520, 0, 0.9); land(0.70, 0.38, 0.2)
    elif k == 'flip': s.step(M + 0.16, 0.32, 0.5); w(0.16, 0.66, 0.42, 500, 0, 0.3); land(0.68, 0.45)
    elif k == 'back': s.step(M + 0.14, 0.28); w(0.14, 0.6, 0.38, 600, 0, -0.3); land(0.66, 0.34, 0.2)
    elif k == 'gyre':
        for i, t in enumerate((0.10, 0.28, 0.44, 0.57, 0.68)): w(t, t + 0.25 - i * 0.014, 0.26 + i * 0.05, 420 + i * 80, 0, 0.9 if i % 2 else -0.9)
        s.mark(M + 0.25, 'ぶん'); s.mark(M + 0.62, 'ぶんっ')
    elif k == 'dance': w(0, 0.22, 0.18, 420, 0, -0.6); s.step(M + 0.29, 0.32); w(0.28, 0.5, 0.2, 480, 0, 0.6); s.step(M + 0.59, 0.34); w(0.54, 0.84, 0.32, 560); s.mark(M + 0.29, 'とん'); s.mark(M + 0.59, 'とん')
    elif k == 'rush':
        for i, t in enumerate((0.12, 0.26, 0.40, 0.52, 0.64, 0.75)): s.impact(M + t, 0.24 + i * 0.05, 0.12 + 0.03 * i, 0.2); s.grit(M + t, 0.09, 0.1, 26, 1500)
        s.rumble(M + 0.1, 0.75, 0.2, 100, 0.8); s.mark(M + 0.26, 'どど'); s.mark(M + 0.6, 'どどど')
    elif k == 'pound': w(0, 0.28, 0.2, 260); land(0.34, 0.5, 0.4, 'どん'); w(0.36, 0.66, 0.24, 300); land(0.72, 0.62, 0.5, 'どん')
    elif k == 'pound2': w(0, 0.28, 0.2, 260); land(0.34, 0.5, 0.45, 'どん'); w(0.36, 0.66, 0.3, 330); land(0.70, 0.78, 0.75, 'どおん'); s.rocks(M + 0.7, 0.4, 0.24, 10)
    elif k == 'swoop': w(0, 0.34, 0.34, 420, 0, 1); w(0.27, 0.62, 0.42, 560, 0, -1); w(0.55, 0.86, 0.28, 460); s.mark(M + 0.18, 'ひゅう'); s.mark(M + 0.46, 'ひゅうっ')
    elif k == 'wave':
        for i, t in enumerate((0, 0.2, 0.4)): w(t, t + 0.42, 0.2 + i * 0.03, 260 + i * 50, 0, 0.8 if i % 2 else -0.8)
        s.mark(M + 0.3, 'ゆらり')
    elif k in ('drum', 'drum2'):
        for t, g, f, q in ((0.20, 0.36, 98, 'とん'), (0.42, 0.40, 90, 'とん'), (0.72, 0.62, 68, 'どん')):
            s.taiko(M + t, g, f); s.mark(M + t, q)
            if k == 'drum2': s.metal(M + t, g * 0.35, 380, 0.25, 0.5)
    elif k == 'rise': s.step(M + 0.17, 0.24); w(0.12, 0.72, 0.36, 380); s.wind(M + 0.2, 0.7, 0.18, 500, 0.6, 0.15); s.mark(M + 0.38, 'ふわあ')
    elif k == 'roll':
        s.rumble(M + 0.14, 0.72, 0.34, 120, 0.7); s.mark(M + 0.45, 'ごろごろ')
        for i in range(8): s.step(M + 0.16 + i * 0.075, 0.18 + i * 0.02, 0.6); s.grit(M + 0.16 + i * 0.075, 0.06, 0.08, 18, 1500)
from waza import SOUND, beauty
def reverb(x, r, big):        # 広い場所の反響。高い音ほど早く消える。はじめの はね返りも入れる
    d = 1.3 + 0.9 * big; n = int(d * SR); k = Synth('hall'); ir = k.air(d, lambda f, t: np.exp(-6.9 * t / (d * (0.35 + 0.65 * lowpass(f, 2600, 1)))) * highpass(f, 160, 1) * lowpass(f, 7500, 1), 1024, 1.0); ir[:, :int(0.018 * SR)] = 0
    for q, g in ((0.011, 9), (0.019, 7), (0.029, 6), (0.041, 5), (0.057, 4)):
        for c in range(2): ir[c, int((q + c * 0.0023) * SR)] += g * np.abs(ir).max() * 0.35
    ir /= np.sqrt((ir ** 2).sum(1, keepdims=True)); return np.vstack([fconv(x[c], ir[c]) for c in range(2)])[:, :x.shape[1]]
def limit(x, top=0.93):       # 割れないように、音の山だけ 先回りして おさえる
    p = np.abs(x).max(0); w = int(0.004 * SR); q = p.copy()
    for o in (w // 4, w // 2, w, w * 2): q = np.maximum(q, np.roll(q, -o)); q = np.maximum(q, np.roll(q, o // 2))
    g = np.minimum(1, top / np.maximum(q, 1e-6)); rel = np.exp(-1 / (0.09 * SR)); k = 64; c = g[:len(g) // k * k].reshape(-1, k).min(1); o = np.empty_like(c); v = 1.0; e = rel ** k
    for i, z in enumerate(c): v = min(z, 1 - (1 - v) * e); o[i] = v
    g2 = np.interp(np.arange(len(g)), np.arange(len(c)) * k + k / 2, o); return np.minimum(g, g2)
def make(key, kind, acts):
    s = Synth(key); st, mv = acts.split(' '); q = SOUND[key]; hit = kind in ('one', 'all'); stance(s, st); moves(s, mv); s.whoosh(B - 0.14, 0.26, 0.15, 900)
    s.cur = 'h'; s.impact(M, 0.24 if hit else 0.12, 0.5); q['on'](s); s.whoosh(H - 0.34, 0.36, 0.42 if hit else 0.16, 480 if hit else 420, 0, 0.3); q['hit'](s); s.cur = 'b'; beauty(s, q, kind)
    out = {}; big = q.get('big', 0.4); n = N + SR; t = np.arange(n) / SR; f = np.fft.rfftfreq(n, 1 / SR); eq = highpass(f, 32, 2) * (1 + 0.25 * band(f, 260, 0.8)) * (1 - 0.15 * band(f, 3200, 0.5)) * lowpass(f, 7000, 1); dip = 1 - (0.6 if hit else 0.3) * np.exp(-((t - (H - 0.035)) / 0.03) ** 4)        # 当たる直前に ほんの一瞬 静まると、当たりが大きく感じる
    for k in 'mhb': x = s.dry[k] + reverb(s.wet[k], s.r, big) * 0.9; x = np.fft.irfft(np.fft.rfft(x) * eq, n); out[k] = (x * dip)[:, :N] * np.clip((SLOT - 0.06 - t[:N]) / 0.5, 0, 1)
    def loud(x): w = int(0.1 * SR); return np.sqrt((x ** 2).mean(0)[:N // w * w].reshape(-1, w).mean(1)).max()
    def cap(k, v): g = v / max(loud(out[k]), 1e-6); out[k] = out[k] * min(g, 1e9)
    cap('h', 0.24); mm = loud(out['m']); out['m'] *= 0.115 / max(mm, 1e-6); cap('b', 0.10 if hit else 0.12); g = limit(out['m'] + out['h'] + out['b']) * 1.0; g = np.minimum(g, limit(out['m'] + out['h'])); return {k: v * g for k, v in out.items()}, sorted(s.marks) + [[H, '当たる']]
if __name__ == '__main__':
    L0, dst = json.load(open(sys.argv[1])), sys.argv[2]; a, b = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 1); only = sys.argv[5].split(',') if len(sys.argv) > 5 else None; os.makedirs(dst, exist_ok=True)
    for i, (key, kind, acts) in enumerate(L0):
        if (only and key not in only) or i % b != a: continue
        o, marks = make(key, kind, acts); x = np.concatenate([o[k] for k in 'mhb'], 1); pcm = (np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes()
        if os.environ.get('GAME'):        # 本編用: きれいな響きを1本にまとめ、本編の曲と同じ32kHzで小さくする
            g = (np.clip((o['m'] + o['h'] + o['b']).T, -1, 1) * 32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ar', '32000', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-abr', '1', '-b:a', os.environ.get('KBPS', '72') + 'k', f"{os.environ['GAME']}/{key}.mp3"], input=g, check=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '2', f'{dst}/{key}.mp3'], input=pcm, check=True); json.dump({'say': SOUND[key]['say'], 'marks': marks}, open(f'{dst}/{key}.json', 'w'), ensure_ascii=False)
