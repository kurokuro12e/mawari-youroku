# ワープの札の絵。tools/warp.mjs pics の画像を 帯に切って public/faces/warp-*.webp にする。python tools/warp-pics.py 入力の頭 [土地=上のはし(0〜1)…]
import glob, sys
from PIL import Image
head, *cut = sys.argv[1:]; top = {'meguri': .10, 'isle': .05, 'yoi': .03, 'kuro': .08, 'kaze': .03, **{k: float(v) for k, v in (c.split('=') for c in cut)}}
for f in glob.glob(f'{head}-pic-*.png'):
    k = f.rsplit('-pic-', 1)[1][:-4]; im = Image.open(f).convert('RGB'); w, h = im.size; b = int(w * .36); y = int(h * top.get(k, .05)); im.crop((0, y, w, y + b)).resize((720, 259), Image.LANCZOS).save(f'public/faces/warp-{k}.webp', quality=84, method=6); print(k)
