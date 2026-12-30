"""戦闘曲を、つなぎ目の分からないくり返し用にととのえる。
python tools/bgm_loop.py 元の曲.mp3 public/bgm/battle.mp3   （ffmpeg と numpy を使う）

この曲は 63〜80秒 と、その33小節（テンポ126で62.857秒）あとが同じ演奏なので、そこでつなぐ。
終わりの音が消えていく部分は使わない。くり返す所は src/audio.js の BGM に書く"""
import subprocess
import sys

import numpy as np

SR, LOOP = 44100, 2772000                                 # 33小節 = 2,772,000サンプル
src, dst = sys.argv[1:3]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"], check=True, capture_output=True).stdout
x = np.frombuffer(raw, "<f4").reshape(-1, 2)
m = x.mean(1)


def same(i, n=SR // 3):
    p, q = m[i:i + n], m[i + LOOP:i + LOOP + n]
    return float((p * q).sum() / np.sqrt((p * p).sum() * (q * q).sum()))


best = max(range(63 * SR, 72 * SR, SR // 50), key=same)   # 前後がいちばん似ている瞬間
start = best + SR // 3 + SR // 8                          # 重ね終えて少しあとを、くり返しの頭にする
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
