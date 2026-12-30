"""顔の絵（目・まゆ・鼻・口）。1枚に4つの表情: 通常 / まばたき / 笑い / おどろき"""
import io

import numpy as np
from PIL import Image, ImageDraw

INK = (42, 20, 34, 255)
N, SS = 512, 3


def curve(pts, n=40):
    """制御点を通るなめらかな線（Catmull-Rom）"""
    p = np.asarray(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        t = np.linspace(0, 1, n, endpoint=i == len(p) - 3)[:, None]
        a, b, c, d = p[i - 1:i + 3]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.vstack(out)


def draw_face(c):
    """c: iris / brow / lash / style の辞書。座標は中央(0,0)、右が画面右、上が正。1.0 = 顔の半幅"""
    W = N * SS
    out = Image.new("RGBA", (N * 2, N * 2), (*c.get("skin_edge", (120, 60, 50)), 0))

    def one(kind):
        im = Image.new("RGBA", (W, W), (*INK[:3], 0))
        d = ImageDraw.Draw(im)

        def P(p, s=1):
            p = np.asarray(p, float)
            return [(W / 2 + s * x * W / 2, W / 2 - y * W / 2) for x, y in p]

        def stroke(p, w, s=1, col=INK):
            """w: 点ごとの太さ（筆の強弱）"""
            q = curve(p)
            ww = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(w)), w) * W / 2
            for (x, y), r in zip(P(q, s), ww):
                d.ellipse([x - r / 2, y - r / 2, x + r / 2, y + r / 2], fill=col)
        soft, ex, ew, ey = c.get("soft", 0), .425, c.get("eye_w", 1), c.get("eye_y", 0)
        h = c.get("eye_h", .285)
        for s in (1, -1):
            # 目の輪郭: 上まぶたは外へ上がる力強い線、下は小さくまるい
            inn, out_ = ex - .195 * ew, ex + .205 * ew
            top = [(inn, .035), (ex - .090, h * (.72 + .12 * soft)), (ex + .035, h * .98), (out_ - .035, h * .80), (out_ + .012, h * .30)]
            low = [(out_, h * .18), (ex + .120, -h * .52), (ex + .0, -h * .66), (ex - .120, -h * .44), (inn, .02)]
            if kind in (0, 3):
                k = 1.0 if kind == 0 else 1.16
                T, L = [np.asarray(v) * [1, k] + [0, ey] for v in (curve(top), curve(low))]
                shape = Image.new("L", (W, W), 0)
                ImageDraw.Draw(shape).polygon(P(np.vstack([T, L]), s), fill=255)
                eye = Image.new("RGBA", (W, W), (255, 253, 248, 255))
                e = ImageDraw.Draw(eye)

                def oval(cx, cy, rx, ry, col):
                    x, y = P([(cx, cy)], s)[0]
                    e.ellipse([x - rx * W / 2, y - ry * W / 2, x + rx * W / 2, y + ry * W / 2], fill=col)
                e.polygon(P(np.vstack([T, T[::-1] - [0, .050]]), s), fill=(196, 190, 214, 255))     # まぶたの影
                r = (.100 * ew ** 1.5, .200 * h / .285) if kind == 0 else (.070, .135)
                cx = ex - .018
                oval(cx, .030 + ey, r[0] + .014, r[1] + .014, INK)
                oval(cx, .030 + ey, *r, (*c["iris"], 255))
                oval(cx, .070 + ey, r[0] * .98, r[1] * .74, (*[int(v * .55) for v in c["iris"]], 255))
                oval(cx, .030 + ey, r[0] * .52, r[1] * .55, INK)
                for hx, hy, a, b in ((cx - .030, .118 + ey + (h - .285), .038 * ew, .056),):                              # 光は両目とも同じ側
                    oval(hx, hy, a, b, (255, 255, 255, 255))
                im.paste(eye, (0, 0), shape)
                stroke(np.asarray(top) * [1, k] + [0, ey], [.022, .056, .070, .066, .026], s)
                stroke(np.asarray(low)[:3] * [1, k] + [0, ey], [.018, .012, .006], s)
                if c.get("lash"):
                    stroke([(out_ - .02, h * .62), (out_ + .07, h * .80)], [.035, .008], s)
                    stroke([(out_, h * .40), (out_ + .075, h * .48)], [.030, .008], s)
            elif kind == 1:
                stroke([(inn, -.020), (ex, -.075), (out_, -.010)], [.018, .042, .024], s)
            else:
                stroke([(inn, -.030), (ex - .02, .095), (out_, -.030)], [.022, .046, .022], s)
            # まゆ: 太く、内側から外へ細くはらう
            bz = c.get("brow_z", .400) + (.07 if kind == 3 else .02 if kind == 2 else 0)
            tilt = c.get("tilt", .11) * (0 if kind == 3 else .3 if kind == 2 else 1)
            bw = c.get("brow_w", .092)
            b = [(ex - .210, bz - tilt * .75), (ex - .02, bz + .012), (ex + .145, bz + tilt * .30), (ex + .260, bz - .030)]
            stroke(b, [bw * .75, bw * 1.12, bw * .86, .012], s, (*c["brow"], 255))
        # 鼻は短い影線、口は片側を上げた線
        stroke([(.012, -.265), (.040, -.312), (.004, -.325)], [.007, .015, .007], 1, (*c["skin_line"], 255))
        mz = -.640
        if kind == 2:
            m = curve([(-.150, mz + .045), (0, mz + .020), (.150, mz + .045)])
            u = curve([(.150, mz + .045), (.085, mz - .085), (-.085, mz - .085), (-.150, mz + .045)])
            d.polygon(P(np.vstack([m, u])), fill=(120, 34, 44, 255))
            d.polygon(P(curve([(-.090, mz - .062), (0, mz - .030), (.090, mz - .062), (0, mz - .105), (-.090, mz - .062)])), fill=(232, 112, 104, 255))
            stroke([(-.150, mz + .045), (0, mz + .020), (.150, mz + .045)], [.016, .022, .016])
            stroke([(.150, mz + .045), (.085, mz - .085), (-.085, mz - .085), (-.150, mz + .045)], [.012, .016, .016, .012])
        elif kind == 3:
            x, y = P([(0, mz)])[0]
            d.ellipse([x - 26 * SS / 2, y - 30 * SS / 2, x + 26 * SS / 2, y + 30 * SS / 2], fill=(120, 34, 44, 255), outline=INK, width=5 * SS)
        else:
            stroke([(-.120, mz + .004), (-.02, mz - .012), (.085, mz + .010), (.135, mz + .042)], [.012, .022, .022, .014])
        if c.get("blush"):
            for s in (1, -1):
                for k in (-1, 0, 1):
                    stroke([(.50 + k * .048, -.215), (.475 + k * .048, -.275)], [.006, .014, .006], s, (226, 104, 92, 255))
        if c.get("wrinkle"):
            for s in (1, -1):
                stroke([(.235, -.245), (.285, -.335), (.270, -.420)], [.006, .014, .006], s, (*c["skin_line"], 255))
                stroke([(.585, .02), (.645, .06)], [.006, .013], s, (*c["skin_line"], 255))
                stroke([(.590, -.04), (.660, -.045)], [.006, .013], s, (*c["skin_line"], 255))
        return im.resize((N, N), Image.LANCZOS)
    for k in range(4):
        out.paste(one(k), ((k % 2) * N, (k // 2) * N))
    b = io.BytesIO()
    out.save(b, "PNG", optimize=True)
    return b.getvalue()
