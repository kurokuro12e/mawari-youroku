"""ワープの地図の絵。tools/warp.mjs maps で取り出した地図から 海を切りぬき、public/faces/map-*.webp と src/warpmaps.js（地図のはし）を書き出す
python tools/warp-pics.py 入力の頭"""
import glob
import json
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

head = sys.argv[1]
# 絵の左上の場所 (x, z) と、1mあたりの画素。メインの2島は 20m のふちつき
AT = {'meguri': (-152, -220, 7), 'isle': (1000 - 108, -108, 7), 'yoi': (-2000 - 65, -65, 8), 'kuro': (-2500 - 65, -65, 8)}
CX = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {'kaze': -3500, 'hono': -4000, 'yuki': -4500, 'hoshi': -5000}
out = {}
for f in sorted(glob.glob(f'{head}-map-*.png')):
    k = f.rsplit('-map-', 1)[1][:-4]
    im = Image.open(f).convert('RGBA')
    a = np.array(im).astype(int)
    if a[2, 2, 3] > 0:                                                 # 海が塗ってある地図: 島だけを残す
        land = (np.abs(a[..., :3] - a[2, 2, :3]).sum(-1) > 46).astype(np.uint8) * 255
        m = Image.fromarray(land).copy()
        for dx, dy in ((0, 0), (.06, 0), (-.06, .03), (.1, .08), (-.1, -.08)):       # まん中が 建物の絵に あたった時は、ずらす
            q = Image.fromarray(land).copy()
            ImageDraw.floodfill(q, (int(im.width * (.5 + dx)), int(im.height * (.5 + dy))), 128)
            if (np.array(q) == 128).mean() > .04:
                m = q
                break
        m = m.point(lambda v: 255 if v == 128 else 0)
        hole = m.copy()
        ImageDraw.floodfill(hole, (0, 0), 128)
        m = ImageChops.lighter(m, hole.point(lambda v: 255 if v == 0 else 0)).filter(ImageFilter.GaussianBlur(1))
        im.putalpha(m)
    x0, z0, q = AT.get(k) or (CX[k] - 125, -165, 6)
    b = im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()
    im = im.crop(b)
    s = 900 / max(im.size)
    im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS).save(f'public/faces/map-{k}.webp', quality=86, method=6)
    out[k] = [round(v, 2) for v in (x0 + b[0] / q, z0 + b[1] / q, (b[2] - b[0]) / q, (b[3] - b[1]) / q)]
with open('src/warpmaps.js', 'w') as w:
    w.write('// tools/warp-pics.py が書き出す、ワープの地図の絵が うつしている範囲 [左のx, 上のz, 幅, 高さ]（m）\nexport const MAPS = ' + json.dumps(out).replace('"', '') + ';\n')
print(out)
