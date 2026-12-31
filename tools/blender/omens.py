"""大将の匂わせに使う小物。組ごとに、石碑（stele_）・石碑の光る紋（mark_）・残された跡（trace_）。
原点は地面のまん中、正面は -y。mark_ は読むと光る"""
import bmesh
import numpy as np


def setup(ns):
    global C, limb, R
    C, limb = ns["C"], ns["limb"]
    import ruins as R
    for k in ("sky", "sun", "gear"):
        for f in (stele, mark, trace):
            g = (lambda f, k: lambda a: f(a, k))(f, k)
            g.__module__ = "omens"
            ns["ASSETS"][f"{f.__name__}_{k}"] = g


TILT = -7                                                  # 石碑は少しうしろへかたむく
FRONT = -.235                                              # 板のおもて


def up(P):
    """石碑の板の上の点を、かたむきに合わせて動かす"""
    P, t = np.array(P, float), np.radians(TILT)
    y, z = P[:, 1], P[:, 2]
    return np.c_[P[:, 0], y * np.cos(t) - z * np.sin(t), y * np.sin(t) + z * np.cos(t)]


def outline(k):
    """板の輪郭。上は丸く、片方の肩が欠けている"""
    w, h = .62, 1.18
    arc = [(-w * np.cos(t), h + w * .82 * np.sin(t)) for t in np.linspace(0, np.pi, 17)]
    side = {"sky": (12, 14), "sun": (2, 4), "gear": (11, 13)}[k]
    arc = [(x * .86 + .01, z - .13) if side[0] <= i <= side[1] else (x, z) for i, (x, z) in enumerate(arc)]
    return [(w + .07, 0), (-w - .07, 0), *arc][::-1]


def stele(a, k):
    g = np.random.default_rng({"sky": 4, "sun": 9, "gear": 21}[k])
    ST = R.ST
    a.blob(.86, ST[4], (0, .02, .02), (1.15, .82, .30), .3, 3, 31)                        # 台の石
    a.box((1.62, .84, .30), ST[1], (0, 0, .16), (0, 0, 2), .10, seg=3)
    t = (TILT, 0, 0)
    a.poly(outline(k), .40, ST[0], (0, 0, .24), t, .07, seg=3)
    inner = [(x * .80, .16 + (z - .1) * .86) for x, z in outline(k)]
    a.poly(inner, .06, ST[3], (0, *up([(0, -.205, 0)])[0, 1:] + [0, .24]), t, .02, seg=2, line=.5)
    for i, (z, w) in enumerate(((.62, .40), (.48, .34), (.34, .42), (.21, .26))):         # すりへった文字の列
        x = -.42
        while x < -.42 + 2 * w:
            d = g.uniform(.06, .13)
            if g.random() > .2:
                q = up([(x + d / 2, FRONT - .005, z)])[0] + [0, 0, .24]
                a.box((d, .025, g.uniform(.055, .085)), R.DARK, q, (TILT, 0, g.uniform(-3, 3)), .012, line=.0)
            x += d + .035
    R.moss(a, g, (-.44, -.08, .33), .26, 3)
    R.moss(a, g, (.30, .02, 1.86), .22, 3)
    R.ivy(a, g, [(.60, -.10, 1.55), (.66, -.22, 1.10), (.58, -.26, .72), (.66, -.30, .38)], 9, .10)
    for x, y, s in ((-.95, -.25, .17), (.98, .12, .22), (.80, -.42, .12)):
        a.blob(s, ST[2], (x, y, .05), (1.2, 1, .75), .4, 3, int(g.integers(999)))


def mark(a, k):
    """板の上の方の紋。大将ごとにちがう"""
    y, cz, W = FRONT - .02, 1.13, R.GLOW
    P = []
    if k == "sky":                                         # うずまく雲
        P = [(R.spin(-.02, cz + .06, .30, .03, 1.9, -.4, 60, y), .030), (R.spin(-.30, cz - .20, .13, .02, 1.3, 1.0, 30, y), .022), (R.spin(.29, cz - .20, .13, .02, 1.3, 2.4, 30, y, -1), .022)]
    elif k == "sun":                                       # 日輪と、両の翼
        t = np.linspace(0, 2 * np.pi, 41)
        P = [(np.c_[.15 * np.cos(t), np.full(41, y), cz + .02 + .15 * np.sin(t)], .026)]
        for i in range(8):
            b = 2 * np.pi * i / 8 + .39
            P.append((np.array([(q * np.cos(b), y, cz + .02 + q * np.sin(b)) for q in np.linspace(.21, .30, 5)]), .024))
        for s in (-1, 1):
            for j in range(3):
                u = np.linspace(0, 1, 14)
                P.append((np.c_[s * (.20 + (.25 - .05 * j) * u), np.full(14, y), cz - .20 - .07 * j + .17 * u ** 1.8], .022))
    else:                                                  # 歯車と鍵穴
        n, Q = 10, []
        for i in range(n):
            for u, r in ((0, .27), (.26, .27), (.36, .36), (.64, .36), (.74, .27)):
                b = 2 * np.pi * (i + u) / n
                Q.append((r * np.cos(b), y, cz + r * np.sin(b)))
        Q.append(Q[0])
        P = [(np.vstack([np.linspace(Q[i], Q[i + 1], 3, endpoint=False) for i in range(len(Q) - 1)] + [Q[:1]]), .022)]
        t = np.linspace(-.9, np.pi + .9, 24)
        P.append((np.vstack([[(-.09, y, cz - .17)], np.c_[-.085 * np.cos(t), np.full(24, y), cz + .06 + .085 * np.sin(t)], [(.09, y, cz - .17)], [(-.09, y, cz - .17)]]), .022))
    for q, r in P:
        R.band(a, up(q) + [0, 0, .24], r, W, 6, 0, .8, (0, 1, 0), .7)


def leaf(a, spine, w, col, th=.02, n=26):
    """羽根の板。spine=しんの点の列、w=半分の幅の関数。まん中がふくらみ、ふちはうすい"""
    s = np.array(spine, float)
    u, v = np.linspace(0, 1, n), np.linspace(0, 1, len(s))
    c = np.stack([np.polyval(np.polyfit(v, s[:, i], len(s) - 1), u) for i in range(3)], 1)
    d = np.gradient(c, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    bm, rows = bmesh.new(), []
    for i in range(n):
        x = np.cross(d[i], (0, 1, 0))
        x /= np.linalg.norm(x)
        f = np.cross(x, d[i])
        k = max(.004, w(u[i]))
        ring = [(np.cos(b), np.sin(b)) for b in np.linspace(0, 2 * np.pi, 14, endpoint=False)]
        rows.append([bm.verts.new(c[i] + x * k * p + f * (th * q - .10 * k * p * p)) for p, q in ring])
    for i in range(n - 1):
        for j in range(14):
            bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][(j + 1) % 14], rows[i][(j + 1) % 14]))
    bm.faces.new(rows[-1])
    bm.faces.new(rows[0][::-1])
    a.add(bm, col, angle=80)


def trace(a, k):
    g = np.random.default_rng(12)
    if k == "sky":                                         # ちぎれた金色の雲。うずの尾が、まだ動きそう
        Y = [C("ffd84a"), C("ffc02e"), C("ffe98a")]
        for i, (x, y, z, r) in enumerate(((0, 0, .26, .34), (-.40, .04, .20, .25), (.38, -.04, .21, .27), (.12, .26, .22, .25), (-.20, -.24, .17, .20), (.72, .02, .13, .15), (-.70, .08, .12, .14))):
            a.blob(r, Y[i % 2], (x, y, z), (1.12, 1, .80), .16, 4, i + 3, top=Y[2])
        for x, z, r, s in ((-.02, .33, .22, 1), (-.42, .24, .15, -1), (.42, .25, .16, 1)):
            R.band(a, R.spin(x, z, r, .03, 1.5, .5, 36, -.335 if x == -.02 else -.245, s), .032, C("e8901a"), 8, .5)
        limb(a, [(.70, 0, .14), (1.0, .02, .20), (1.18, .0, .40), (1.02, -.02, .52)], .10, .02, Y[0], 16, 12)
        limb(a, [(-.72, .06, .12), (-.98, .05, .15), (-1.12, .04, .30)], .08, .015, Y[0], 14, 12)
    elif k == "sun":                                       # 地面にささった、人の背ほどの燃える羽根
        a.blob(.34, C("5b4636"), (0, 0, -.02), (1.2, 1, .35), .4, 3, 5)
        S = [(-.02, 0, 0), (.04, .02, .55), (.18, .04, 1.10), (.46, .05, 1.66)]
        leaf(a, S, lambda t: .27 * np.sin(np.pi * np.clip((t - .10) / .90, 0, 1) ** .75) ** .8, C("f0401e"))
        for f, y, c in ((.70, -.018, "ff8a1e"), (.40, -.034, "ffd23a")):
            leaf(a, [(x + .0, yy + y, z) for x, yy, z in S], lambda t, f=f: f * .27 * np.sin(np.pi * np.clip((t - .22) / .70, 0, 1) ** .9) ** .8 if t < .92 else .004, C(c), .02)
        limb(a, [(x, y - .035, z) for x, y, z in S], .032, .008, C("fff2c4"), 20, 10, .6)
        t = np.linspace(0, 2 * np.pi, 30)
        a.blob(.085, C("2a63d8"), (.30, -.045, 1.36), (1, .4, 1.25), 0, 3, 2)              # 先の目玉もよう
        a.blob(.045, C("7be0ff"), (.30, -.080, 1.37), (1, .4, 1.25), 0, 3, 2, line=0)
        for x, y, r, q in ((.42, -.18, .16, 50), (-.46, .10, .13, -40)):                   # こぼれた小さな羽
            b = np.radians(q)
            leaf(a, [(x, y, .04), (x + r * np.cos(b), y + r * np.sin(b), .10), (x + 2.4 * r * np.cos(b), y + 2.4 * r * np.sin(b), .07)], lambda t: .07 * np.sin(np.pi * t) ** .7, C("ff8a1e"), .012, 16)
    else:                                                  # 半分うまった歯車と、赤い筋の折れた刀
        a.blob(.52, C("6a5a4c"), (0, .02, -.02), (1.45, 1, .26), .4, 3, 8)
        R.cog(a, .52, .17, 10, C("4f5f8c"), (-.22, .04, .24), (74, 12, 14), .13, (), .22)
        a.tube(.30, .035, C("8fa2d0"), (-.20, -.06, .27), (74, 12, 14), n=40, m=10, line=.5)
        a.poly([(-.085, 0), (.085, 0), (.095, .92), (.02, 1.10), (-.06, .98)], .055, C("39466e"), (.48, -.04, -.02), (4, 17, -8), .018)
        a.poly([(-.022, .05), (.022, .05), (.026, .90), (.004, 1.0), (-.018, .9)], .075, C("d81e34"), (.48, -.04, -.02), (4, 17, -8), .008, line=0)
        for x, y, r in ((-.86, -.20, .075), (.10, -.36, .06), (.92, .16, .085)):            # 散ったねじ
            a.cyl(r, r, .07, C("8fa2d0"), (x, y, .04), (g.uniform(-25, 25), g.uniform(-25, 25), 0), n=6, bevel=.015)
            a.cyl(r * .5, r * .5, .05, C("33405f"), (x, y, .09), (0, 0, 0), n=16, bevel=.01, line=.5)
