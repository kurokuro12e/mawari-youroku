"""曲を、つなぎ目の分からないくり返し用にととのえる（ffmpeg と numpy を使う）。
python tools/bgm_loop.py 元の曲.mp3 出力.mp3 くり返しの長さ(秒) 探し始め(秒) 探し終わり(秒)

曲の中で同じ演奏が2回出てくる所を見つけ、そこでつなぐ。終わりの音が消えていく部分は使わない。
  battle: 62.857142857 63 72 （テンポ126の33小節）
  field:  64 70 79          （テンポ120の32小節）
  town:   96 22 38 拍       （テンポ80の32小節。同じ所を弾き直した曲なので、拍の直前で短くつなぐ）
  boss:   113.333333 6 34 拍 （テンポ180の85小節）
  main:   38.77 34 38 拍
  quadra: 101.0526 52 73 拍   （テンポ152の64小節）
  houou:  38.4 63 72 拍     （テンポ150の24小節）
  tenshou: 68.5714286 37 46 （テンポ140の40小節）
  rival:  56.8888889 14 28  （テンポ135の32小節）
  hono:   74.805 10 21      （テンポ77の24小節）
  master: 116.132 2.0 2.0 頭 （テンポ124の60小節。曲の終わりの次の一打から、最初の一打へもどる）
  gang:   78.005 11.51 11.51 頭 （テンポ160の52小節。終わりの同じリフの次から、本編が始まる食い込みの一打へもどる）
  yoi:    96 7 12           （テンポ120の48小節）
  kuro:   108 59 61 拍       （テンポ80の36小節）
  kaze:   70.80 37 46 拍    （テンポ122の36小節）
  yuki:   139.43 20 26 拍   （テンポ105の61小節。しずかな終わりから、しずかな始まりへもどる）
出てきた「くり返し」の値を src/audio.js の BGM に書く"""
import subprocess
import sys

import numpy as np

SR = 44100
src, dst = sys.argv[1:3]
LOOP, A, B = round(float(sys.argv[3]) * SR), float(sys.argv[4]), float(sys.argv[5])
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"], check=True, capture_output=True).stdout
x = np.frombuffer(raw, "<f4").reshape(-1, 2)
m = x.mean(1)


def same(i, n=SR // 3):
    p, q = m[i:i + n], m[i + LOOP:i + LOOP + n]
    return float((p * q).sum() / np.sqrt((p * p).sum() * (q * q).sum()))


def beat():
    """音の高さがよく似ていて、強い拍が両方にある所を選ぶ。二つの拍のずれも5ミリ秒より細かく合わせる"""
    H, M = 110, 512                                       # 2.5ミリ秒ごとの、音の立ち上がり
    a0, a1, pad = int((A - 1) * SR), int((B + 4) * SR), int(.08 * SR)

    def rise(i0, i1):
        f = np.lib.stride_tricks.sliding_window_view(m[i0:i1 + M], M)[::H]
        s = np.log1p(20 * np.abs(np.fft.rfft(f * np.hanning(M))))
        return np.r_[0, np.maximum(0, np.diff(s, axis=0)).sum(1)]

    def tone(i, n):                                       # 半音ごとの強さ
        s = np.abs(np.fft.rfft(m[i:i + n] * np.hanning(n))) ** 2
        k = np.round(12 * np.log2(np.maximum(np.fft.rfftfreq(n, 1 / SR), 1) / 440) + 69).astype(int)
        v = np.log1p(2 * np.sqrt(np.bincount(np.clip(k, 35, 96) - 35, s, 62)[1:61]))
        v = v - v.mean()
        return v / np.linalg.norm(v)
    p, q = rise(a0, a1), rise(a0 + LOOP - pad, a1 + LOOP + pad)
    z, res = pad // H, []
    for i in range(SR // H, int((B - A + 1) * SR) // H):
        if p[i] < p[i - 24:i + 25].max() or p[i] < np.percentile(p, 97):
            continue
        w = p[i - 60:i + 200]                             # 拍の前後0.65秒の立ち上がり方を重ねる
        c = [np.corrcoef(w, q[i + d - 60:i + d + 200])[0, 1] for d in range(2 * z)]
        d = int(np.argmax(c))
        t1, t2 = a0 + i * H, a0 + LOOP + (i + d - z) * H
        t1, t2 = t1 + M // 2, t2 + M // 2
        near = np.mean([tone(t1 + o, 16384) @ tone(t2 + o, 16384) for o in range(-SR, 3 * SR, SR // 4)])
        lv = abs(20 * np.log10(np.std(m[t1:t1 + SR]) / np.std(m[t2 - SR:t2])))
        res.append((near + .5 * c[d] - .03 * lv, near, c[d], lv, t1, t2))
    res.sort(reverse=True)
    for r in res[:5]:
        print("候補 点%.2f 音%.2f 拍%.2f 音量差%.1fdB" % r[:4], f"{r[4] / SR:.3f}秒 ← {r[5] / SR:.3f}秒")
    return res[0][4], res[0][5]


if sys.argv[6:] in (["拍"], ["頭"]):
    t1, t2 = beat() if sys.argv[6] == "拍" else (round(A * SR), round(A * SR) + LOOP)      # 頭: 曲の最初の一打（探し始めの秒）へ、じかにもどす
    LOOP, fade = t2 - t1, SR * 9 // 100
    best = t1 - fade - SR // 80                           # 拍の直前で重ね終える。新しい拍の音が、つなぎ目をかくす
    rho = max(0, same(best, fade))
    start = t1 + SR // 4
else:
    best = max(range(int(A * SR), int(B * SR), SR // 50), key=same)   # 前後がいちばん似ている瞬間
    start = best + SR // 3 + SR // 8                      # 重ね終えて少しあとを、くり返しの頭にする
    fade, rho = SR // 6, max(0, same(best))
k = np.linspace(0, 1, fade)[:, None]
a, b = np.cos(k * np.pi / 2), np.sin(k * np.pi / 2)
g = 1 / np.sqrt(a * a + b * b + 2 * rho * a * b)          # 重ねても音量が変わらないように
end = start + LOOP
out = x[:end + SR].copy()
f0 = best + LOOP
out[f0:f0 + fade] = (x[f0:f0 + fade] * a + x[f0 - LOOP:f0 - LOOP + fade] * b) * g
out[f0 + fade:] = x[f0 + fade - LOOP:end + SR - LOOP]     # ここから先は頭と同じ音。機種ごとの読み始めのずれを吸収する
out *= .84                                                # 圧縮で音が割れないように
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "128k", dst], input=out.astype("<f4").tobytes(), check=True)
print(f"似ている度合い {rho:.3f}  くり返し {start} / {SR} → {end} / {SR}（{LOOP / SR:.4f}秒）  全体 {len(out) / SR:.1f}秒")
