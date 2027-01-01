# 声の聞き比べ用の音を作る（ゲーム本編には入れない）。python tools/voices.py 出力フォルダ
# A・B: VOICEVOX ENGINE 0.27.0（公式のもの、無料）を 127.0.0.1:50021 で動かしておく。C: ここだけで作る、自作の鳴き声
import json, sys, os, subprocess, urllib.request, urllib.parse, io, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); SR = 24000
op = urllib.request.build_opener(urllib.request.ProxyHandler({}))
def post(path, body=b''): return op.open(urllib.request.Request('http://127.0.0.1:50021/' + path, data=body, headers={'Content-Type': 'application/json'})).read()
SPEAK = {s['name']: {t['name']: t['id'] for t in s['styles']} for s in json.load(op.open('http://127.0.0.1:50021/speakers'))}
KANA = {}
# 読みまちがいの直し
READ = {'はっはっは！': 'ハッハッハ！', '千輪の蓮あかり。': 'センリンノ、ハスアカリ。', '九つ歯の大突進！': 'ココノツバの、大突進！', '四連、血桜斬！': 'ヨンレン、チザクラザン！', '化かし札、九尾の舞！': "@バカシフ'ダ、キュウビノマ'イ", '星ふる子守歌。': '星ふる、コモリウタ。', '雪夜の道しるべ！': 'ユキヨノ、ミチシルベ！', 'たこあげ風！': 'たこあげカゼ！', '雷雲がくれ！': 'ライウンガクレ！'}
# who='名前/すがた' sp=速さ pi=高さ it=抑揚
def vv(text, who, sp=1.0, pi=0.0, it=1.25):
    n, st = who.split('/'); i = SPEAK[n][st]; q = json.loads(post(f'audio_query?speaker={i}&text=' + urllib.parse.quote(READ.get(text, text).strip('@')))); ps = q['accent_phrases']
    if READ.get(text, '')[:1] == '@': ps = q['accent_phrases'] = json.loads(post(f'accent_phrases?speaker={i}&is_kana=true&text=' + urllib.parse.quote(READ[text][1:])))      # 読みと高さを じかに書く
    if len(ps) > 1 and not any(a['pause_mora'] for a in ps) and sum(len(a['moras']) for a in ps) <= 6:                # 短い さけびは、とちゅうで切らず ひと息に
        ps = [{**ps[0], 'moras': [m for a in ps for m in a['moras']], 'is_interrogative': ps[-1]['is_interrogative']}]; q['accent_phrases'] = json.loads(post(f'mora_data?speaker={i}', json.dumps(ps).encode()))
    KANA[text] = '/'.join(''.join(m['text'] for m in a['moras']) + str(a['accent']) for a in q['accent_phrases'])
    q.update(speedScale=sp, pitchScale=pi, intonationScale=it, pauseLengthScale=0.35, prePhonemeLength=0.04, postPhonemeLength=0.10, outputSamplingRate=SR)
    with wave.open(io.BytesIO(post(f'synthesis?speaker={i}', json.dumps(q).encode()))) as w: return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
# ---- 音の加工
def shift(x, k): n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x)      # k<1: 低く大きい体 k>1: 高く小さい体
def smooth(r, n, hz): m = max(2, int(n / SR * hz) + 2); return np.interp(np.linspace(0, m - 1, n), np.arange(m), r.standard_normal(m))
def growl(x, r, amt, hz=38):                                                                                # のどの ふるえ（うなり）
    n = len(x); p = np.cumsum(hz * (1 + 0.22 * smooth(r, n, 9))) / SR * 2 * np.pi; return np.tanh(x * (1 - amt * 0.5 + amt * 0.9 * np.sin(p)) * (1 + 2.2 * amt)) / np.tanh(1 + 2.2 * amt)
def band(x, lo, hi): f = np.fft.rfft(x); h = np.fft.rfftfreq(len(x), 1 / SR); f *= 1 / (1 + (lo / np.maximum(h, 1)) ** 4) / (1 + (h / hi) ** 4); return np.fft.irfft(f, len(x))
def room(x, r, wet, sec=0.28): n = int(SR * sec); ir = r.standard_normal(n) * np.exp(-np.arange(n) / n * 6.5); ir = band(ir, 250, 4200); ir /= np.sqrt((ir ** 2).sum()); y = np.concatenate([x, np.zeros(n)]); m = len(y) + n; return y + wet * np.fft.irfft(np.fft.rfft(y, m) * np.fft.rfft(ir, m), m)[:len(y)]
def finish(x):                                                                                              # 前後の無音を切り、聞こえる大きさを そろえる
    a = np.abs(x); t = a.max() * 0.02; i = np.nonzero(a > t)[0]; x = x[max(0, i[0] - int(0.008 * SR)):i[-1] + int(0.05 * SR)].copy(); k = int(0.004 * SR); x[:k] *= np.linspace(0, 1, k); k = min(len(x) // 3, int(0.045 * SR)); x[-k:] *= np.linspace(1, 0, k) ** 1.5
    x = band(x, 70, 11000); w = int(0.05 * SR); e = np.convolve(x ** 2, np.ones(w) / w, 'same'); g = np.sqrt(e[e > e.max() * 0.06].mean()); x = x / g * 0.17; return np.where(np.abs(x) > 0.6, np.sign(x) * (0.6 + 0.26 * np.tanh((np.abs(x) - 0.6) / 0.26)), x)
def save(name, x):
    x = finish(x); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', f'{OUT}/{name}.mp3'], input=(np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes(), check=True); return round(len(x) / SR, 2)
# ---- C: 自作の鳴き声。声帯の倍音を、口の形（母音）で けずって作る
V = {'a': (780, 1250, 2600, 3500), 'i': (300, 2250, 3000, 3700), 'u': (340, 1150, 2350, 3400), 'e': (480, 1900, 2600, 3600), 'o': (470, 850, 2500, 3400), 'n': (260, 1050, 2200, 3300)}
def cry(r, f0, mouth, sec, size=1.0, rough=0.0, air=0.05, jit=0.012, vib=(0, 0), env=(0.02, 0.35), tilt=1.15):
    n = int(sec * SR); t = np.linspace(0, 1, n); f = np.exp(np.interp(t, [p[0] for p in f0], np.log([p[1] for p in f0]))); f = f * (1 + jit * smooth(r, n, 45) + 0.5 * jit * smooth(r, n, 8) + vib[0] * np.sin(2 * np.pi * vib[1] * np.arange(n) / SR))
    ph = np.cumsum(f) / SR * 2 * np.pi; pos = np.linspace(0, 1, len(mouth)) if len(mouth) > 1 else [0]; F = [np.interp(t, pos, [V[m][k] * size for m in mouth]) if len(mouth) > 1 else np.full(n, V[mouth[0]][k] * size) for k in range(4)]; BW = (95, 120, 190, 260); G = (1, 0.72, 0.38, 0.2)
    tilt += max(0, 1 - size) * 1.9; chest = max(0, 1 - size) * 2.6                                           # 大きい体ほど、胸で低くひびく
    def shape(h): return chest / (1 + ((h - 1.5 * f0[0][1]) / 110) ** 2) + sum(g / (1 + ((h - c) / (b * (0.7 + 0.5 * size))) ** 2) for c, b, g in zip(F, BW, G)) + 0.035
    y = np.zeros(n); sub = rough > 0.25
    for k in range(1, 61):
        h = f * k; on = np.clip((10500 - h) / 900, 0, 1)
        if on.max() <= 0: break
        y += on * shape(h) * k ** -tilt * np.sin(ph * k + 0.3 * k * k % 6)
        if sub and k < 40: y += rough * 0.75 * on * shape(h - f / 2) * k ** -tilt * np.sin(ph * (k - 0.5) + k)
    b = np.zeros(n); W = 512; w = np.hanning(W); z = r.standard_normal(n + W); hz = np.fft.rfftfreq(W, 1 / SR)                                  # 息の音も、おなじ口の形で
    for s in range(0, n - W, W // 2): c = s + W // 2; e = sum(g / (1 + ((hz - Q[c]) / (q * 2.2)) ** 2) for Q, q, g in zip(F, BW, G)) + 0.03; b[s:s + W] += np.fft.irfft(np.fft.rfft(z[s:s + W] * w) * e, W)
    y = y / (np.sqrt((y ** 2).mean()) + 1e-9) + air * 3 * b / (np.sqrt((b ** 2).mean()) + 1e-9); a, d = env; e = np.minimum(1, t / max(a / sec, 1e-3)) ** 0.7 * np.minimum(1, (1 - t) / d) ** 1.3; y = y * e * 0.25
    return growl(y, r, min(0.85, rough), 30 + 24 * r.random()) if rough > 0.05 else y
def gap(s): return np.zeros(int(s * SR))
def mixin(*l): n = max(len(x) for x in l); return sum(np.pad(x, (0, n - len(x))) for x in l)
def tick(r, hz, sec=0.03, g=1.0): n = int(sec * SR); k = np.arange(n) / SR; return g * 0.5 * (np.sin(2 * np.pi * hz * k) + 0.6 * np.sin(2 * np.pi * hz * 2.76 * k) + 0.4 * r.standard_normal(n) * np.exp(-k * 900)) * np.exp(-k / sec * 5)
def bell(hz, sec=0.9, g=0.25): k = np.arange(int(sec * SR)) / SR; return g * sum(a * np.sin(2 * np.pi * hz * m * k) * np.exp(-k * d / sec) for m, a, d in ((1, 1, 4), (2.0, .6, 6), (2.76, .5, 7), (5.4, .25, 11)))
def metal(x, hz, amt): k = np.arange(len(x)) / SR; return x * (1 - amt) + amt * 1.5 * x * np.sin(2 * np.pi * hz * k)
# 鳴き声の型。k=attack(こうげき) waza(わざ) hurt(やられた)。p=高さ s=体の大きさ（小さいほど 大きな体）
def beast(r, k, p, s, **o):                                                                                # けもの
    if k == 'attack': return cry(r, [(0, p * 1.1), (.2, p * 1.75), (1, p * .8)], 'uao', .42, s, o.get('rough', .45), .22)
    if k == 'waza': return cry(r, [(0, p * .8), (.25, p * 1.9), (.7, p * 1.7), (1, p * .7)], 'uaaao', 1.0, s, o.get('rough', .45) + .12, .25, vib=(.02, 7))
    return cry(r, [(0, p * 2.1), (.3, p * 1.9), (1, p * .9)], 'aiu', .36, s, o.get('rough', .45) * .4, .18)
def bird(r, k, p, s, **o):                                                                                 # 鳥
    a = lambda m, t, c: cry(r, [(0, p * .9 * m), (.3, p * 1.5 * m), (1, p * .8 * m)], c, t, s, o.get('rough', .2), .2, vib=(.03, 24))
    return a(1.1, .30, 'ie') if k == 'attack' else np.concatenate([a(.9, .15, 'ie'), gap(.03), a(1.25, .75, 'iea')]) if k == 'waza' else np.concatenate([a(1.3, .12, 'e'), gap(.03), a(1.0, .18, 'eu')])
def cute(r, k, p, s, **o):                                                                                 # ちいさな妖
    a = lambda l, c, t: cry(r, l, c, t, s, o.get('rough', .0), .10, vib=(.012, 11))
    return a([(0, p), (.45, p * 1.6), (1, p * 1.25)], 'ua', .24) if k == 'attack' else np.concatenate([a([(0, p * .9), (1, p * 1.2)], 'u', .12), gap(.03), a([(0, p * 1.1), (.4, p * 1.75), (1, p * 1.4)], 'uai', .55)]) if k == 'waza' else a([(0, p * 1.7), (.25, p * 1.85), (1, p * .9)], 'iu', .30)
def machine(r, k, p, s, **o):                                                                              # からくり・機械
    x = beast(r, k, p, s, rough=.3); hz = o.get('hz', 310); x = metal(x, hz, .55); c = np.concatenate([tick(r, 1900, .04, .5), gap(.03), tick(r, 1500, .05, .6)]); return np.concatenate([c, x]) if k != 'hurt' else mixin(x, np.concatenate([gap(.1), c]))
def shell(r, k, p, s, **o):                                                                                # かに・かめ・こうら
    x = cute(r, k, p, s, rough=.25); c = np.concatenate([np.concatenate([tick(r, 2300 + 300 * i, .03, .55), gap(.035)]) for i in range({'attack': 2, 'waza': 4, 'hurt': 1}[k])]); return np.concatenate([c, x])
def ring(r, k, p, s, **o):                                                                                 # 鈴・灯り・水の精
    x = cute(r, k, p, s, rough=0); q = o.get('hz', 1250); return mixin(x, bell(q, .5) if k != 'waza' else np.concatenate([bell(q, .16), bell(q * 1.19, .16), bell(q * 1.5, .9)]))
TYPES = dict(beast=beast, bird=bird, cute=cute, machine=machine, shell=shell, ring=ring)

CAST = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voices.json'))); jobs = []
for p in CAST['people']:
    for ci, who in enumerate(p['voices']):
        for li, (_, text, *o) in enumerate(p['lines']):
            o = o[0] if o else {}; base = p['tune'][ci]; st = who['feel'].get(o.get('feel'), who['base']) if o.get('feel') else who['base']
            jobs.append((f"p-{p['id']}-{'abc'[ci]}-{li}", lambda text=text, n=who['name'], st=st, b=base, o=o: vv(text, f'{n}/{st}', b[0] * o.get('sp', 1), b[1], o.get('it', 1.3))))
for yi, y in enumerate(CAST['youkai']):
    n, sp, pi, size = y['a']
    for k, text in zip(('attack', 'waza', 'hurt'), y['say']):
        jobs.append((f"y-{y['id']}-a-{k}", lambda text=text, n=n, sp=sp, pi=pi, size=size, k=k: shift(vv(text, n, sp * (1.12 if k == 'attack' else 1) / size, pi, 1.45), size)))
    bn, bsp, bsize, rough = y['b']
    for ki, (k, text) in enumerate(zip(('attack', 'waza', 'hurt'), y['roar'])):
        def mk(text=text, k=k, ki=ki, yi=yi, y=y, bn=bn, bsp=bsp, bsize=bsize, rough=rough):
            r = np.random.default_rng(1000 + yi * 10 + ki); x = shift(vv(text, bn, bsp / bsize * (.86 if k == 'waza' else 1), 0, 1.6), bsize); g = rough * (.5 if k == 'hurt' else 1)
            if g > .3: z = shift(x, .97); x = x + .35 * np.pad(z, (0, 0))[:len(x)]
            return room(growl(x, r, g) if g > .04 else x, r, .10 if bsize > .85 else .2)
        jobs.append((f"y-{y['id']}-b-{k}", mk))
    t, p, s, o = y['c']
    for ki, k in enumerate(('attack', 'waza', 'hurt')): jobs.append((f"y-{y['id']}-c-{k}", lambda t=t, k=k, p=p, s=s, o=o, ki=ki, yi=yi: (lambda r: room(TYPES[t](r, k, p, s, **o), r, .12 if s > .85 else .24))(np.random.default_rng(5000 + yi * 10 + ki))))
only = sys.argv[2] if len(sys.argv) > 2 else ''; jobs = [j for j in jobs if only in j[0]]
with ThreadPoolExecutor(3) as ex: secs = dict(zip([j[0] for j in jobs], ex.map(lambda j: save(j[0], j[1]()), jobs)))
json.dump(secs, open(f'{OUT}/secs.json', 'w')); json.dump(KANA, open(f'{OUT}/kana.json', 'w'), ensure_ascii=False, indent=0); print(len(secs), 'DONE', min(secs.values()), max(secs.values()))
