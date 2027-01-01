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
    if c.get("art"):
        return draw_star(c)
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


# ---------------------------------------------------------------- 主人公2人の顔。男の子と女の子で、目の形から別に描く
STAR = {
    # 男の子: 横に切れた力強い目、太いまゆ、にっと上がる口、ほおのばんそうこう
    "boy": dict(ex=.415, ey=-.045, inn=(-.205, .010), top=[(-.210, .012), (-.120, .160), (.030, .226), (.165, .204), (.238, .100)], low=[(.224, .020), (.145, -.170), (.0, -.208), (-.115, -.168), (-.184, -.056)],
                lid=[.030, .066, .078, .070, .030], under=[.024, .016, .010], iris=(.134, .206), ic=(-.012, -.002), crease=[(-.110, .228), (.040, .286), (.175, .256)],
                brow=[(-.235, .322), (-.060, .362), (.120, .412), (.270, .376)], brow_w=[.070, .108, .090, .014], nose=-.345, mouth=-.565),
    # 大人の男: 横に長い するどい目、太く下がらない まゆ、落ちついた口。片目は 傷で とじている
    "uncle": dict(ex=.400, ey=-.010, inn=(-.195, -.010), top=[(-.200, -.022), (-.115, .092), (.030, .144), (.160, .124), (.240, .050)], low=[(.222, -.006), (.140, -.096), (.005, -.122), (-.110, -.100), (-.172, -.048)],
                  lid=[.030, .062, .072, .064, .026], under=[.020, .014, .008], iris=(.108, .148), ic=(-.008, .004), crease=[(-.120, .124), (.030, .178), (.180, .158)],
                  brow=[(-.235, .150), (-.070, .212), (.120, .276), (.285, .222)], brow_w=[.084, .122, .098, .014], nose=-.395, mouth=-.585),
    # 女の子: 縦に大きいまるい目、はね上がるまつげ、細くやわらかいまゆ、ほおの赤み
    "girl": dict(ex=.405, ey=-.080, inn=(-.200, -.010), top=[(-.205, -.020), (-.150, .150), (-.010, .262), (.140, .232), (.236, .080)], low=[(.215, -.030), (.140, -.205), (.005, -.250), (-.115, -.205), (-.176, -.090)],
                 lid=[.022, .058, .082, .084, .046], under=[.022, .014, .008], iris=(.162, .250), ic=(-.004, .004), crease=[(-.120, .275), (.020, .334), (.165, .292)],
                 brow=[(-.190, .405), (-.040, .452), (.110, .440), (.225, .385)], brow_w=[.026, .040, .034, .010], nose=-.385, mouth=-.560),
}


def draw_star(c):
    from PIL import ImageFilter
    W, k0, girl = N * SS, STAR[c["art"]], c["art"] == "girl"
    uncle = c["art"] == "uncle"
    U = W / 2
    out = Image.new("RGBA", (N * 2, N * 2), (*c.get("skin_edge", (120, 60, 50)), 0))
    deep, main, glow = (np.array(c[k], float) for k in ("iris_deep", "iris", "iris_glow"))
    lash = (*c.get("lash_col", INK[:3]), 255)

    def one(mood):
        kind = mood
        im = Image.new("RGBA", (W, W), (*c["skin_edge"], 0))
        d = ImageDraw.Draw(im)
        P = lambda p, s=1: [(U + s * x * U, U - y * U) for x, y in np.asarray(p, float)]

        def stroke(p, w, s=1, col=lash, on=None):
            q = curve(p, 60)
            ww = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(w)), w) * U
            for (x, y), r in zip(P(q, s), ww):
                (on or d).ellipse([x - r / 2, y - r / 2, x + r / 2, y + r / 2], fill=col)

        def soft(cx, cy, rx, ry, col, a, blur):
            """ふちのぼけた色（ほおの赤み）"""
            nonlocal im, d
            m = Image.new("L", (W, W), 0)
            x, y = P([(cx, cy)])[0]
            ImageDraw.Draw(m).ellipse([x - rx * U, y - ry * U, x + rx * U, y + ry * U], fill=a)
            m = m.filter(ImageFilter.GaussianBlur(blur * U))
            lay = Image.new("RGBA", (W, W), (*col, 0))
            lay.putalpha(m)
            im = Image.alpha_composite(im, lay)
            d = ImageDraw.Draw(im)
        for s in (1, -1):
            soft(.585 * s, -.335, .125, .060, (255, 116, 108), 150 if girl else 0 if uncle else 70, .045)
        for s in (1, -1):
            ex, ey = k0["ex"], k0["ey"]
            kind = 1 if uncle and s < 0 else mood
            off = np.array([ex, ey])
            if kind in (0, 3):
                g = 1.0 if kind == 0 else 1.10
                T, L = curve(k0["top"], 60) * [1, g] + off, curve(k0["low"], 60) * [1, g] + off
                m = Image.new("L", (W, W), 0)
                ImageDraw.Draw(m).polygon(P(np.vstack([T, L]), s), fill=255)
                # 白目: 上はまぶたの影で青みがかる
                yy, xx = np.mgrid[0:W, 0:W]
                X, Y = (xx - U) / U * s, (U - yy) / U
                tv = np.interp(X, T[:, 0], T[:, 1])
                sh = np.clip((tv - Y) / .10, 0, 1)[..., None]
                eye = np.array([204, 200, 230.]) * (1 - sh) + np.array([255, 253, 252.]) * sh
                # ひとみ: 上は深く、下へ明るい。ふちは濃い色の輪
                cx, cy = ex + k0["ic"][0], ey + k0["ic"][1]
                rx, ry = np.array(k0["iris"]) * (1 if kind == 0 else .80)
                q = np.hypot((X - cx) / rx, (Y - cy) / ry)
                v = np.clip((Y - cy) / ry * .5 + .5, 0, 1)[..., None]
                col = glow * (1 - np.clip(v / .46, 0, 1)) + main * np.clip(v / .46, 0, 1)
                hi = np.clip((v - .46) / .42, 0, 1)
                col = col * (1 - hi) + deep * hi
                aa = lambda r, w=.018: np.clip((r - q) / w + .5, 0, 1)[..., None]
                col = col * aa(.90, .06) + deep * .72 * (1 - aa(.90, .06))
                pu = np.clip((1 - np.hypot((X - cx) / (rx * .43), (Y - cy - ry * .06) / (ry * .46))) / .05 + .5, 0, 1)[..., None]
                col = col * (1 - pu) + deep * .34 * pu
                # 下のほうの、三日月の照り返し
                cr = np.clip((.80 - q) / .05 + .5, 0, 1) * np.clip((np.hypot((X - cx) / (rx * .86), (Y - cy - ry * .34) / (ry * .92)) - 1) / .10 + .2, 0, 1)
                col = col * (1 - .62 * cr[..., None]) + np.minimum(glow * 1.12 + 30, 255) * .62 * cr[..., None]
                eye = eye * (1 - aa(1.0)) + col * aa(1.0)
                sh2 = np.clip((tv - Y - .012) / .075, 0, 1)[..., None]
                eye = eye * (.60 + .40 * sh2)
                e = Image.fromarray(np.uint8(np.clip(eye, 0, 255))).convert("RGBA")
                ed = ImageDraw.Draw(e)
                # 光: 左右とも画面の左上に大きく、右下に小さく
                hx = cx * s
                for ox, oy, a, b in ((-.34, .42, .36, .27), (.36, -.44, .17, .13)) + (((.30, .30, .10, .08),) if girl else ()):
                    x, y = P([(hx + ox * rx, cy + oy * ry)])[0]
                    ed.ellipse([x - a * rx * U, y - b * ry * U, x + a * rx * U, y + b * ry * U], fill=(255, 255, 255, 255))
                im.paste(e, (0, 0), m)
                d = ImageDraw.Draw(im)
                top = np.asarray(k0["top"]) * [1, g] + off
                stroke(top, k0["lid"], s)
                stroke((np.asarray(k0["low"]) * [1, g] + off)[:3], k0["under"], s)
                stroke(np.asarray(k0["crease"]) * [1, g] + off, [.004, .012, .005], s, (*c["skin_line"], 255))
                t = top[-1]
                if girl:                                          # 外へはね上がる、3本のまつげ
                    stroke([t + [-.035, .055], t + [.030, .080], t + [.085, .135]], [.058, .034, .006], s)
                    stroke([t + [-.010, .012], t + [.045, .024], t + [.092, .060]], [.050, .026, .005], s)
                    stroke([t + [-.110, .125], t + [-.070, .178], t + [-.034, .222]], [.042, .022, .005], s)
                else:                                             # 切れ長の目じり
                    stroke([t + [-.030, .030], t + [.004, .012], t + [.022, .010]], [.056, .034, .010], s)
            elif kind == 1:
                b = [(-.190, -.050), (-.060, -.112), (.080, -.112), (.222, -.030)]
                stroke(np.asarray(b) + off, [.022, .052, .056, .026], s)
                if girl:
                    stroke(np.asarray([(.170, -.070), (.235, -.080), (.285, -.056)]) + off, [.040, .022, .005], s)
                    stroke(np.asarray([(.205, -.040), (.260, -.030), (.300, .006)]) + off, [.036, .020, .005], s)
            else:
                b = [(-.185, -.080), (-.070, .050), (.070, .058), (.205, -.070)]
                stroke(np.asarray(b) + off, [.024, .058, .060, .026], s)
                if girl:
                    stroke(np.asarray([(.170, -.020), (.235, -.010), (.285, .026)]) + off, [.040, .022, .005], s)
            kind = mood
            up = {3: .070, 2: .030}.get(kind, 0)
            b = np.asarray(k0["brow"]) + [ex, ey + up]
            if kind in (2, 3):
                b[0, 1] += .035
            stroke(b, k0["brow_w"], s, (*c["brow"], 255))
        # 鼻: 男の子は短い影線、女の子は小さな点
        nz, mz, sl = k0["nose"], k0["mouth"], (*c["skin_line"], 255)
        stroke([(.000, nz + .010), (.014, nz), (.004, nz - .010)] if girl else [(.010, nz + .036), (.040, nz - .012), (.004, nz - .026)], [.006, .015, .006] if girl else [.008, .020, .008], 1, sl)
        lip, deepm, tongue = (158, 52, 62, 255), (122, 30, 46, 255), (240, 122, 118, 255)
        if kind == 2:                                             # 笑い
            w = .118 if girl else .165
            m = curve([(-w, mz + .046), (0, mz + .026), (w, mz + .046)])
            u = curve([(w, mz + .046), (w * .62, mz - .085), (-w * .62, mz - .085), (-w, mz + .046)])
            shape = Image.new("L", (W, W), 0)
            ImageDraw.Draw(shape).polygon(P(np.vstack([m, u])), fill=255)
            lay = Image.new("RGBA", (W, W), deepm)
            ld = ImageDraw.Draw(lay)
            x, y = P([(0, mz - .100)])[0]
            ld.ellipse([x - w * .72 * U, y - .058 * U, x + w * .72 * U, y + .058 * U], fill=tongue)
            if not girl:
                ld.polygon(P([(-w, mz + .07), (w, mz + .07), (w * .86, mz + .004), (-w * .86, mz + .004)]), fill=(255, 253, 248, 255))
            im.paste(lay, (0, 0), shape)
            d = ImageDraw.Draw(im)
            stroke([(-w, mz + .046), (0, mz + .026), (w, mz + .046)], [.014, .020, .014])
            stroke([(w, mz + .046), (w * .62, mz - .085), (-w * .62, mz - .085), (-w, mz + .046)], [.012, .015, .015, .012])
        elif kind == 3:
            x, y = P([(0, mz)])[0]
            a, b = (.046, .056) if girl else (.060, .066)
            d.ellipse([x - a * U, y - b * U, x + a * U, y + b * U], fill=deepm, outline=lash, width=int(.014 * U))
        elif girl:                                                # 口角の上がった小さな口と、下くちびるの影
            stroke([(-.092, mz + .030), (-.048, mz - .002), (0, mz - .012), (.048, mz - .002), (.092, mz + .030)], [.010, .018, .020, .018, .010], 1, lip)
            stroke([(-.026, mz - .056), (0, mz - .062), (.026, mz - .056)], [.004, .010, .004], 1, sl)
        else:                                                     # 片方をぐっと上げた、じしんのある口
            stroke([(-.120, mz + .006), (-.030, mz - .020), (.080, mz - .002), (.158, mz + .058)], [.012, .024, .026, .014])
            stroke([(.150, mz + .078), (.176, mz + .056), (.176, mz + .030)], [.005, .012, .005], 1, sl)
        if uncle:                                                 # 目の傷と、年をかさねた しわ
            stroke([(-.335, .395), (-.395, .180), (-.425, -.060), (-.455, -.300), (-.440, -.420)], [.010, .034, .040, .032, .006], 1, (*[int(v * .92 + 18) for v in c["skin_line"]], 255))
            stroke([(-.342, .330), (-.400, .100), (-.436, -.140), (-.448, -.330)], [.003, .012, .014, .003], 1, (255, 222, 190, 255))
            for s in (1, -1):
                stroke([(.205, -.400), (.262, -.470), (.285, -.560)], [.005, .015, .005], s, sl)
                stroke([(.270, -.165), (.390, -.205), (.500, -.180)], [.004, .011, .004], s, sl)
                stroke([(.655, .060), (.715, .100)], [.005, .012], s, sl)
                stroke([(.662, -.005), (.730, -.005)], [.005, .012], s, sl)
            stroke([(-.040, .330), (-.022, .250), (-.034, .190)], [.005, .013, .005], 1, sl)
        elif not girl:                                            # ほおの ばんそうこう（本人の左）
            q = lambda x, y: (.600 + x * .940 - y * .342, -.395 + x * .342 + y * .940)
            d.polygon(P([q(x, y) for x, y in curve([(-.105, -.036), (-.118, 0), (-.105, .036), (0, .040), (.105, .036), (.118, 0), (.105, -.036), (0, -.040), (-.105, -.036)])]), fill=(255, 236, 200, 255), outline=(176, 96, 64, 255), width=int(.011 * U))
            d.polygon(P([q(*v) for v in ((-.038, -.036), (.038, -.036), (.038, .036), (-.038, .036))]), fill=(246, 206, 158, 255))
        return im.resize((N, N), Image.LANCZOS)
    for k in range(4):
        out.paste(one(k), ((k % 2) * N, (k // 2) * N))
    b = io.BytesIO()
    out.save(b, "PNG", optimize=True)
    return b.getvalue()
