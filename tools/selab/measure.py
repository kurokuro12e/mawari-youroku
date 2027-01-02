# 作った音を数値と図で調べる（耳の代わりではない）。python tools/selab/measure.py 音のフォルダ 一覧.json [図.png 技,技…] [前の音のフォルダ(.raw)]
import json, os, subprocess, sys
import numpy as np
SR, SLOT, H = 44100, 4.6, 2.22; N = int(SR * SLOT); D, L = sys.argv[1], json.load(open(sys.argv[2])); W = np.hanning(2048); F = np.fft.rfftfreq(2048, 1 / SR)
def load(k): x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{D}/{k}.mp3', '-f', 's16le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<i2').reshape(-1, 2).T / 32768; return [x[:, i * N:(i + 1) * N] for i in range(3)]
def spec(x): i = np.arange(0, len(x) - 2048, 512); return np.abs(np.fft.rfft(np.stack([x[j:j + 2048] * W for j in i]), axis=1)) ** 2
def pure(x):      # 400〜6000Hzの力のうち、上位3つの細い山に集まる割合。電子音は1に近く、自然な音は小さい
    P = spec(x)[:, (F > 400) & (F < 6000)]; Q = P.copy(); top = np.zeros(len(P)); r = np.arange(len(P))
    for _ in range(3):
        j = Q.argmax(1)
        for o in range(-2, 3): c = np.clip(j + o, 0, Q.shape[1] - 1); top += Q[r, c]; Q[r, c] = 0
    w = P.sum(1) ** 0.5; return float((top / (P.sum(1) + 1e-12) * w).sum() / (w.sum() + 1e-12))
rms = lambda x, a, b: float(np.sqrt((x[:, int(a * SR):int(b * SR)] ** 2).mean()))
old = sys.argv[5] if len(sys.argv) > 5 else None; R = []; V = {}
for k, kind, _ in L:
    m, h, b = load(k); A, C = m + h, m + h + b; P = spec(A[0]); i = int(H * SR / 512); e = np.log10(np.stack([[P[i + q * 17:i + (q + 1) * 17, (F >= 60 * 2 ** (z * .5)) & (F < 60 * 2 ** ((z + 1) * .5))].sum() for z in range(16)] for q in range(7)]) + 1e-2).ravel(); V[k] = e
    R.append((k, kind, pure(A[0]), pure(C[0]), pure(np.fromfile(f'{old}/{k}.raw', '<i2') / 32768) if old else 0, np.abs(A).max(), np.abs(C).max(), rms(A, H, H + .2) / rms(A, 1.95, 2.17), rms(A, H, H + .2) / max(rms(A, t, t + .1) for t in np.arange(0, 1.4, .1)), rms(A, H, H + .2), rms(C, 3.3, 3.6)))
col = lambda i: np.array([r[i] for r in R]); print(f'{len(R)}技  電子音っぽさ 平均: 前 {col(4).mean():.2f} → A {col(2).mean():.2f} / B {col(3).mean():.2f}   最大の山 A {col(5).max():.2f} B {col(6).max():.2f}  当たりの大きさ {col(9).min():.3f}〜{col(9).max():.3f}')
print('まだ電子音っぽい順 A:', [(r[0], round(r[2], 2)) for r in sorted(R, key=lambda r: -r[2])[:10]]); print('   B:', [(r[0], round(r[3], 2)) for r in sorted(R, key=lambda r: -r[3])[:8]])
print('こうげきで 当たりが弱い:', [(r[0], round(r[7], 2), round(r[8], 2)) for r in R if r[1] in ('one', 'all') and (r[7] < 1.4 or r[8] < 1.2)]); print('ほかで 当たりが うもれる:', [(r[0], round(r[8], 2)) for r in R if r[1] not in ('one', 'all') and r[8] < 0.9])
K = list(V); X = np.array([V[k] for k in K]); X = X - X.mean(1, keepdims=True); X -= X.mean(0); X /= np.linalg.norm(X, axis=1, keepdims=True); S = X @ X.T; print('似ている組:', [(K[i], K[j], round(float(S[i, j]), 2)) for i, j in sorted(((i, j) for i in range(len(K)) for j in range(i)), key=lambda q: -S[q])[:8]])
if len(sys.argv) > 4 and sys.argv[3] != '-':
    from PIL import Image, ImageDraw
    rows = []
    for k in sys.argv[4].split(','):
        m, h, b = load(k); c = [('A', (m + h)[0]), ('B', (m + h + b)[0])]; c = ([('OLD', np.fromfile(f'{old}/{k}.raw', '<i2') / 32768)] if old else []) + c; ims = []
        for n, x in c: P = 10 * np.log10(spec(np.pad(x, (0, max(0, N - len(x))))[:N]) + 1e-6); y = np.linspace(np.log(60), np.log(14000), 200); P = np.array([np.interp(y, np.log(F[1:]), p[1:]) for p in P]).T[::-1]; G = np.clip((P + 20) / 75, 0, 1); im = Image.fromarray((np.stack([G ** .8, G ** 1.8, 0.3 * G ** .5 * (1 - G) + G ** 5], -1) * 255).astype('u1')).resize((480, 200)); d = ImageDraw.Draw(im); d.text((4, 4), f'{k} {n}', fill='white'); d.line([(H / SLOT * 480, 0), (H / SLOT * 480, 12)], fill='cyan', width=2); ims.append(np.array(im))
        rows.append(np.hstack(ims))
    Image.fromarray(np.vstack(rows)).save(sys.argv[3])
