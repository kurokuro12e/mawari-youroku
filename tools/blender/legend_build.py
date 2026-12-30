"""レジェンド妖怪（作者が採用した絵の感じを、なめらかな立体に）
剛牙（いのしし・A）、スイリュウ（水の竜・A）、レンゲソウ（白い蓮の獣・A）。3体そろうと解放されるゴクウテンセイは tensei_build.py
四つ足の3体は、顔を正面に向けたまま、体をななめ後ろへ流して見せる"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import brush, glare, grade, limb, spot
from geo import A, nrm, sm
from starters_build import bv
from wild_build import BRASS, CREAM, GOLD, MOUTH, RED, leaf, lathe, scallop, spike, web
from yo_parts import WHITE, coil, drop, trace
from youkai_kit import FINER, cheek, decal, gem, melt, orb, oval, out, paint, tube


# ---- 共通の部品
def yaw(a, o=(0, 0)):
    """体をたて軸で a だけ回す。(体の向きの座標→場所, 場所→体の向きの座標)"""
    c, s = np.cos(a), np.sin(a)

    def go(p, d=1):
        p = A(p, float)
        x, y = p[..., 0] - o[0], p[..., 1] - o[1]
        return np.stack([o[0] + c * x - d * s * y, o[1] + d * s * x + c * y, p[..., 2]], -1)
    return go, lambda p: go(p, -1)


def egg(go, c, r, n=22, m=32):
    P, T = orb(c, r, n, m)
    return go(P), T


def ringof(f, r, col, n=48, m=10, line=.8, tone=.2):
    """閉じた輪: f(角度) → 場所"""
    P, T = out(*tube([f(a) for a in np.linspace(0, 2 * np.pi, n)], [r, r], n=n, m=m, exact=True))
    return gem((P, T), col, line, tone)


def saddle(go, c, r, y0, y1, w, th, col, trim, edge=.022, line=1.1):
    """背中にかぶせる、丸い板"""
    G = []
    for y in np.linspace(y0, y1, 16):
        k = np.sqrt(max(.05, 1 - ((y - c[1]) / r[1]) ** 2))
        t = np.linspace(-w, w, 40)
        f = lambda d: go(np.c_[c[0] + (r[0] * k + d) * np.sin(t), 0 * t + y, c[2] + (r[2] * k + d) * np.cos(t)])
        e = th * np.sqrt(np.clip(1 - np.abs(np.linspace(-1, 1, 40)) ** 10, .03, 1))[:, None]
        G.append(np.vstack([f(0) * (1 - 0 * e) + (f(th) - f(0)) * e / th, f(-.004)[::-1]]))
    P, T = out(*tri(G))
    back = lambda p: go(p, -1)
    def rim(p):
        q = back(p)
        a = np.abs(np.arctan2((q[:, 0] - c[0]) / r[0], (q[:, 2] - c[2]) / r[2]))
        return np.minimum.reduce([q[:, 1] - y0, y1 - q[:, 1], (w - a) * r[0]]) - edge
    return paint(P, T, col, [(rim, trim)], line, .24)


def petal(o, d, n, l, w, cols, cup=.35, line=.9):
    """花びら: o から d の向きへ。n は花の中心の向き。先がとがり、内がわへ丸まる。cols=(根元, 先)"""
    o, d, n = A(o, float), nrm(A(d, float)), nrm(A(n, float))
    q = [o, o + d * l * .38 - n * l * cup * .10, o + d * l * .74 + n * l * cup * .10, o + d * l + n * l * cup * .42]
    P, T = out(*tube(q, [w * .34, w * .98, w * .74, .003], n=18, m=12, flat=.20, out=tuple(n), exact=True))
    return grade(gem((P, T), cols[0], line, .12), lambda p: (cols[1], sm(.30, 1.05, (p - o) @ d / l)))


def lotus(c, ax, r, cols, heart, rows=((8, .22, 1., .30), (8, .62, .88, .27), (6, 1.05, .70, .22)), line=.9):
    """蓮の花。rows: (枚数, 立ちあがり, 長さ, 幅)"""
    c, ax = A(c, float), nrm(A(ax, float))
    u = nrm(np.cross(ax, [0, 1, 0]) if abs(ax[1]) < .9 else np.cross(ax, [1., 0, 0]))
    v = np.cross(ax, u)
    R = []
    for j, (n, up, l, w) in enumerate(rows):
        for i in range(n):
            a = 2 * np.pi * (i + .5 * (j % 2)) / n
            e = u * np.cos(a) + v * np.sin(a)
            R.append(petal(c + e * r * .10, e * np.cos(up) + ax * np.sin(up), ax * np.cos(up) - e * np.sin(up), r * l, r * w, cols, line=line))
    P, T = orb((0, 0, 0), (r * .22, r * .22, r * .15), 12, 18)
    M = np.c_[u, v, ax].T
    return R + [gem(out(P @ M + c + ax * r * .16, T), heart, .7)]


def beads(f, n, r, col, line=.8, a0=0., a1=2 * np.pi, alt=None):
    """数珠"""
    return [gem(orb(f(a), (r,) * 3, 12, 16), alt if alt is not None and i % 4 == 0 else col, line, .28) for i, a in enumerate(np.linspace(a0, a1, n, endpoint=False))]


def tufts(roots, voxel=.0080, smooth=6, faces=2200, extra=()):
    """毛のたば: [(根元, 中ほど, 先, 太さ)]"""
    S = list(extra)
    for a, m, b, r in roots:
        S += limb([a, m, b], [r, r * .72, .007], 14, 14)
    return melt(S, voxel, smooth, faces, 14)


# ---- 剛牙: 鉄のよろいを着た、大いのしし
def gouga():
    FUR, DEEP, MANE, IRON, EDGE, NOSE = hexc("80604f"), hexc("4a342e"), hexc("a02c2c"), hexc("6c6f7e"), hexc("a9aebc"), hexc("e08c84")
    FINER[0] = True
    go, back = yaw(-.62, (0, -.02))
    main = []
    # 体: もり上がった肩から、ひきしまった腰へ
    S = [egg(go, (0, .10, .455), (.265, .240, .265), 24, 34), egg(go, (0, .36, .420), (.225, .280, .225), 24, 34), egg(go, (0, .600, .395), (.200, .185, .200), 20, 30)]
    P, T = melt(S, .0098, 8, 4600, 14)
    main += [grade(g, lambda p: (DEEP, .65 * sm(.34, .16, p[:, 2]))) for g in paint(P, T, FUR, [], 1.15, .18)]
    # 足: 太いももと、ふたつに割れたひづめ、鉄のすね当て
    for x, y, k in ((-.185, .000, 1.05), (.185, .010, 1.05), (-.150, .620, 1.0), (.150, .620, 1.0)):
        bend = .045 if y > .3 else -.015
        P, T = melt([tube([go((x * .86, y, .360)), go((x * 1.02, y + bend, .220)), go((x * 1.04, y + bend * .6, .085))], [.112 * k, .082 * k, .058 * k], n=18, m=20)], .0080, 6, 1300, 14)
        main += [grade(g, lambda p: (DEEP, .75 * sm(.26, .09, p[:, 2]))) for g in paint(P, T, FUR, [], 1.05, .16)]
        for s in (1, -1):
            a = go((x * 1.04 + .026 * s, y + bend * .5 - .010, .078))
            main.append(gem(out(*tube([a, a + [.006 * s, -.018, -.040], a + [.010 * s, -.030, -.066]], [.036, .041, .043], n=10, m=16, exact=True)), hexc("3b2e34"), 1.0, .26))
        if y < .3:
            c = go((x * 1.03, y, .175))
            main += [lathe_at(c, [(.080, -.050), (.094, -.045), (.110, .040), (.116, .056), (.098, .060)], IRON), ringof(lambda v, c=c: c + [.113 * np.sin(v), -.113 * np.cos(v), .054], .0095, EDGE, 30)]
    # 背よろい: 重なる3枚の板と、空へつき出すとげ
    for y0, y1, k in ((.40, .64, 0), (.20, .44, .010), (.00, .24, .020)):
        main += saddle(go, (0, .28, .430), (.262 + k, .470, .272 + k), y0, y1, 1.30, .026, IRON, EDGE)
        ym = (y0 + y1) / 2
        q = np.sqrt(1 - ((ym - .28) / .47) ** 2)
        for t, l, r in ((0, .250, .050), (-.62, .180, .042), (.62, .180, .042), (-1.08, .070, .034), (1.08, .070, .034)):
            d = A([np.sin(t), .22, np.cos(t)])
            a = A([(.262 + k) * q * np.sin(t), ym, .430 + (.285 + k) * q * np.cos(t)])
            main.append(spike(go(a - d * .02), go(a + d * l * (1.12 if k else .84)), r, hexc("8a8e9e"), 1.0, bend=(0, .012, 0), tone=.34, n=14, m=18))
    # 肩の丸い鉄板
    for s in (1, -1):
        c = A([.262 * s, .100, .400])
        P, T = melt([egg(go, c, (.055, .135, .135), 18, 28)], .0080, 3, 900, 12)
        f = lambda p, c=c: .098 - np.hypot(back(p)[:, 1] - c[1], back(p)[:, 2] - c[2])
        main += paint(P, T, IRON, [(f, EDGE)], 1.1, .26)
        main.append(spike(go(c + [.035 * s, 0, 0]), go(c + [.150 * s, -.02, .015]), .048, hexc("8a8e9e"), 1.0, tone=.34))
        for i in range(6):
            v = i * np.pi / 3 + .3
            main.append(gem(orb(go(c + [.046 * s, .092 * np.cos(v), .092 * np.sin(v)]), (.0165,) * 3, 10, 14), EDGE, .7, .3))
    # 腰のなわと、ひょうたん
    for d in (0, .030):
        main.append(ringof(lambda v, d=d: go((.236 * np.sin(v), .505 + d, .405 + .246 * np.cos(v))), .0155, hexc("d8a452"), 60, 10))
    g = go((.262, .440, .330))
    P, T = melt([orb(g + [0, 0, -.045], (.078, .076, .076), 18, 26), orb(g + [0, 0, .055], (.050, .050, .052), 16, 22), tube([g + [0, 0, .09], g + [.004, 0, .125]], [.024, .018], n=8, m=14)], .0068, 6, 1300, 14)
    main += paint(P, T, hexc("e8b04a"), [], 1.05, .24) + [gem(orb(g + [.005, 0, .134], (.021, .021, .018), 10, 14), hexc("a8372c"), .8), ringof(lambda v: g + [.052 * np.sin(v), -.052 * np.cos(v), .012], .010, hexc("a8372c"), 28)]
    # 尾
    main.append(gem(out(*tube([go((0, .770, .430)), go((.02, .860, .500)), go((.05, .880, .600)), go((.03, .850, .660))], [.030, .021, .017, .016], n=22, m=12, exact=True)), FUR, .9))
    t = go((.03, .850, .660))
    P, T = tufts([(t, t + [.02, .0, .05], t + [.055, .01, .110], .034), (t, t + [-.02, 0, .045], t + [-.025, 0, .100], .028)], .0070, 5, 600)
    main += paint(P, T, MANE, [], .95)
    # 頭: 大きな鼻づら、そりかえるきば
    c = A([0, -.215, .490])
    S = [orb(c, (.215, .195, .195), 26, 36), orb(c + [0, -.040, -.075], (.205, .180, .130), 20, 30), tube([c + [0, -.110, -.035], c + [0, -.230, -.055], c + [0, -.300, -.060]], [.128, .104, .096], n=18, m=26)]
    for s in (1, -1):
        S += [orb(c + [.098 * s, -.130, .070], (.070, .055, .034), 12, 18)]                          # いかついまゆの骨
        for dz, l, dy in ((-.030, .100, .03), (-.100, .105, .02), (-.160, .075, .0)):
            S += limb([c + [.155 * s, -.01, dz], c + [(.165 + l * .6) * s, dy * .5, dz - .030], c + [(.165 + l) * s, dy, dz - .062]], [.066, .040, .007], 12, 14)
    P, T = melt(S, .0082, 7, 6600, 16)
    b = bv(P, T)
    main += [grade(q, lambda p: (hexc("9c7862"), .55 * sm(-.30, -.46, p[:, 1]))) for q in paint(P, T, FUR, [], 1.15, .17)]
    nz = c + [0, -.312, -.055]
    P, T = melt([orb(nz, (.098, .034, .076), 18, 28)], .0062, 3, 1100, 12)
    nb = bv(P, T)
    main += paint(P, T, NOSE, [], 1.1, .16) + [decal(nb, (.040 * s, nz[2] + .004), oval(.017, .027, 28), .004, hexc("6a2a34"), rings=3) for s in (1, -1)] + [spot(nb, (-.030, nz[2] + .050), .028, .008, hexc("f8bcb0"), .004)]
    main += [brush(b, (0, c[2] + dz), [(-w, -.006), (0, .010), (w, -.006)], [.002, .006, .002], .004, DEEP, 21) for dz, w in ((.052, .042), (.080, .034))]     # 鼻すじのしわ
    # 口: 下あごと牙
    P, T = melt([tube([c + [0, -.040, -.170], c + [0, -.170, -.245], c + [0, -.262, -.262]], [.120, .092, .062], n=16, m=22)], .0080, 6, 1200, 14)
    main += paint(P, T, hexc("6e5044"), [], 1.1, .16)
    main += [gem(orb(c + [0, -.180, -.170], (.108, .100, .062), 16, 24), MOUTH, 0, .05), gem(orb(c + [0, -.235, -.196], (.056, .070, .024), 12, 18), hexc("ec7470"), 0, .1)]
    for s in (1, -1):
        for x, y, h, r in ((.026, -.300, .040, .013), (.058, -.272, .044, .015)):
            main.append(spike(c + [x * s, y, -.222], c + [x * s, y - .006, -.215 + h], r, WHITE, .7, tone=.08))
        q = [c + [.088 * s, -.185, -.135], c + [.175 * s, -.265, -.165], c + [.262 * s, -.290, -.085], c + [.272 * s, -.270, .045]]
        main.append(grade(gem(out(*tube(q, [.040, .047, .034, .004], n=30, m=20, exact=True)), hexc("fff3dc"), 1.1, .20), lambda p: (hexc("d8b88a"), .7 * sm(.42, .33, p[:, 2]))))
        q = [c + [.080 * s, -.250, -.110], c + [.122 * s, -.300, -.100], c + [.140 * s, -.318, -.040]]
        main.append(gem(out(*tube(q, [.022, .022, .003], n=18, m=14, exact=True)), hexc("fff3dc"), .9, .18))
        e0, e1 = c + [.130 * s, .030, .140], c + [.255 * s, .040, .250]                                 # 耳
        main += [gem(out(*tube([e0, (e0 + e1) / 2 + [.02 * s, 0, .02], e1], [.062, .058, .006], n=16, m=18, flat=.42, exact=True)), FUR, 1.05), gem(out(*tube([e0 + [.012 * s, -.022, .016], (e0 + e1) / 2 + [.02 * s, -.024, .018], e1 + [-.012 * s, -.012, -.022]], [.034, .036, .004], n=14, m=14, flat=.25, exact=True)), hexc("c47a6c"), 0)]
        main.append(brush(b, (.108 * s, c[2] + .092), [(-.060 * s, -.034), (-.01 * s, -.004), (.066 * s, .030)], [.006, .018, .003], .007, DEEP, 25))
    eye, shut = glare(b, .106, c[2] + .040, .044, .034, .006, .46, hexc("ff9a1e"), hexc("ffe878"))
    # 逆立つ赤いたてがみ
    R = []
    for x, y, z, l in ((0, -.115, .170, .170), (-.040, -.09, .175, .185), (.040, -.09, .175, .185), (-.070, -.03, .172, .185), (.070, -.03, .172, .185), (0, -.02, .19, .27), (-.060, .05, .175, .22), (.060, .05, .175, .22), (0, .12, .18, .27)):
        p = c + [x, y, z - .02]
        R.append((p, p + [x * .5, .03, l * .55], p + [x * .95 + .012, .12, l], .050))
    for x, l in ((0, .115), (-.048, .085), (.048, .085)):                   # ひたいにかかる前がみ
        p = c + [x * .8, -.115, .180]
        R.append((p, p + [x * .4, -.060, -.004], p + [x * .9, -.070, -l], .040))
    P, T = tufts(R, .0085, 5, 3000)
    main += [grade(g, lambda p: (hexc("e0523a"), .8 * sm(.74, .92, p[:, 2]))) for g in paint(P, T, MANE, [], 1.1, .16)]
    # 背おった九本歯のまぐわと、札
    h0, h1 = go((.060, .330, .560)), A([.560, .400, 1.120])
    d = nrm(h1 - h0)
    n_ = nrm(A([d[2], 0, -d[0]]))
    main.append(gem(out(*tube([h0, h1], [.021, .021], n=12, m=14, exact=True)), hexc("9a5f38"), 1.0))
    main.append(gem(out(*tube([h1 - n_ * .215 - d * .012, h1 + d * .010, h1 + n_ * .215 - d * .012], [.026, .034, .026], n=22, m=14, exact=True)), IRON, 1.05, .28))
    for i in range(9):
        a = h1 + n_ * (.205 * (i - 4) / 4) + d * (.008 - .014 * abs(i - 4) / 4)
        main.append(spike(a, a + d * .150 + A([0, -.045, 0]), .0170, EDGE, .85, bend=(0, .016, 0), tone=.3, n=12, m=12))
    main.append(ringof(lambda v: h1 - d * .050 + n_ * .030 * np.cos(v) + A([0, .030, 0]) * np.sin(v), .011, GOLD, 26))
    k = h1 - d * .100 + [.045, -.03, -.055]
    main.append(gem(out(*tube([h1 - d * .06 + [.01, -.025, 0], k + [0, 0, .045]], [.005, .005], n=8, m=8, exact=True)), RED, .5))
    P, T = out(*tube([k + [0, 0, .045], k + [.006, -.004, -.015], k + [.002, 0, -.080]], [.036, .036, .036], n=12, m=20, flat=.18, exact=True))
    tb = bv(P, T)
    main += paint(P, T, CREAM, [], .9, .08) + coil(tb, (k[0] + .003, k[2] - .015), .020, RED, .0042, 1.8) + [brush(tb, (k[0], k[2] - .052), [(-.018, 0), (.018, 0)], [.004, .004], .003, RED, 9)]
    # 鼻息
    fl = []
    for s in (1, -1):
        o = A([-.415, -.02, .045]) if s < 0 else A([.500, -.16, .042])                             # 土けむり
        P, T = melt([orb(o, (.052, .042, .042), 12, 18), orb(o + [.056 * s, 0, .012], (.038, .032, .032), 12, 16)] + [orb(o + [.014 * s, 0, .040], (.036, .032, .032), 12, 16)], .0068, 4, 600, 10)
        fl += paint(P, T, hexc("efe0c8"), [], .8, .08)
    FINER[0] = False
    return {"gouga": main, "gouga@eye": eye, "gouga@shut": shut, "gouga@float": fl}


def lathe_at(c, prof, col, line=1.0, tone=.26, n=40, k=20):
    return gem(lathe(prof, c, n, 1., k), col, line, tone)


# ---- スイリュウ: 頭に水の皿をのせた、水の竜
def suiryu():
    SKIN, BELLY, DEEP, FIN, HI = hexc("36aed0"), hexc("c8f2ec"), hexc("1f6fae"), hexc("6fdcf0"), hexc("a8f0f8")
    FINER[0] = True
    go, back = yaw(-.66, (0, .02))
    main = []
    # 体: 低くかまえ、背がしなる
    spine = [(0, -.020, .400), (0, .120, .335), (0, .320, .320), (0, .500, .270)]
    S = [tube([go(p) for p in spine], [.150, .172, .160, .118], n=30, m=30), egg(go, (0, .01, .345), (.165, .150, .150), 20, 30)]
    P, T = melt(S, .0088, 8, 4200, 14)
    bb = bv(P, T)
    main += paint(P, T, SKIN, [(lambda p: np.where(back(p)[:, 1] < .10, (back(p)[:, 0] / .100) ** 2 + ((p[:, 2] - .300) / .160) ** 2 - 1, p[:, 2] - .195), BELLY)], 1.1, .17)
    for z in (.225, .270, .315):                                          # 腹のすじ
        t = np.linspace(-.085, .085, 16)
        main += trace(bb, np.c_[t, np.full(16, -1.), np.full(16, z) - 1.6 * t * t], np.tile([0, 1., 0], (16, 1)), [.002, .004, .002], hexc("86cfd0"), .003)
    # 足: ふんばる腕と、水かき
    for s in (1, -1):
        legs = [([(.125 * s, .015, .360), (.265 * s, -.030, .300), (.285 * s, -.075, .170), (.300 * s, -.125, .062)], [.092, .080, .062, .050], (.310 * s, -.165, .036), -1), ([(.095 * s, .440, .270), (.235 * s, .400, .290), (.270 * s, .500, .160), (.270 * s, .460, .058)], [.104, .098, .060, .046], (.280 * s, .420, .034), -1)]
        for q, r, f, k in legs:
            f = A(f)
            S = [tube([go(p) for p in q], r, n=26, m=22), egg(go, f, (.058, .068, .034), 14, 20)]
            tips = [go(f + [dx * s, -dy, -.012]) for dx, dy in ((-.075, .080), (-.020, .118), (.042, .112), (.096, .062))]
            for t in tips:
                S += limb([go(f), (go(f) + t) / 2 + [0, 0, .008], t], [.034, .025, .024], 12, 14)
            P, T = melt(S, .0076, 6, 2300, 14)
            main += [grade(g, lambda p: (DEEP, .55 * sm(.16, .02, p[:, 2]))) for g in paint(P, T, SKIN, [], 1.05, .16)]
            for a, e in zip(tips[:-1], tips[1:]):
                m = go(f) * .22 + (a + e) * .39
                main.append(gem(out(*tube([go(f), m, m + ((a + e) / 2 - go(f)) * .02], [.030, .040, .012], n=10, m=14, flat=.24, out=(0, 0, 1), exact=True)), FIN, .7))
            main += [spike(t + [0, 0, .004], t + nrm(t - go(f)) * .046 + [0, 0, -.012], .017, hexc("f4f8ff"), .7) for t in tips]
            m = go(q[1])                                                  # ひじのひれ
            main.append(gem(out(*tube([m, m + go((.06 * s, .05, 0)) - go((0, 0, 0)) + [0, 0, .08], m + go((.13 * s, .13, 0)) - go((0, 0, 0)) + [0, 0, .190]], [.040, .034, .004], n=14, m=14, flat=.26, exact=True)), FIN, .9))
    # 尾: 高く巻き上がり、先は三日月のひれ
    q = [go((0, .470, .270)), go((.0, .660, .215)), go((-.04, .790, .330)), go((-.02, .770, .540)), go((-.06, .640, .710)), go((-.16, .560, .860))]
    P, T = out(*tube(q, [.112, .094, .076, .060, .043, .026], n=64, m=24, exact=True))
    main += [grade(g, lambda p: (HI, .55 * sm(.55, .90, p[:, 2]))) for g in paint(P, T, SKIN, [], 1.05, .17)]
    e = q[-1]
    for pts, r in (([e + [0, 0, -.03], e + [-.095, .0, .085], e + [-.110, 0, .220], e + [-.030, 0, .335]], [.026, .070, .062, .004]), ([e + [0, 0, -.03], e + [.100, .0, .045], e + [.200, 0, .115], e + [.300, 0, .125]], [.026, .060, .046, .004])):
        P, T = out(*tube(pts, r, n=30, m=20, flat=.22, exact=True))
        main += [grade(g, lambda p: (WHITE, .55 * sm(.10, .30, np.linalg.norm(p - e, axis=1)))) for g in paint(P, T, FIN, [], 1.05, .14)]
    # 背びれ
    dorsal = [go(p) for p in ((0, .060, .490), (0, .160, .500), (0, .270, .485), (0, .380, .440), (0, .490, .380), (0, .600, .310))]
    for i, a in enumerate(dorsal):
        l = (.10, .135, .150, .130, .105, .080)[i]
        tail = go((0, .5, 0)) - go((0, 0, 0))
        main.append(grade(gem(out(*tube([a - [0, 0, .03], a + tail * l * .7 + [0, 0, l * .6], a + tail * l * 1.7 + [0, 0, l * 1.05]], [.048, .036, .003], n=14, m=16, flat=.30, out=tuple(go((1, 0, 0)) - go((0, 0, 0))), exact=True)), DEEP, .95), lambda p, a=a: (FIN, .85 * sm(.02, .13, p[:, 2] - a[2]))))
    # 甲羅もよう
    for x, z, r in ((.16, .400, .030), (.245, .400, .032), (.33, .372, .030), (.200, .335, .028), (.290, .312, .028), (.375, .300, .025)):
        a = np.linspace(0, 2 * np.pi, 31)
        main += trace(bb, np.c_[x + r * np.cos(a), np.full(31, -1.), z + r * .82 * np.sin(a)], np.tile([0, 1., 0], (31, 1)), [.0038, .0038, .0038], HI, .003)
    # 頭: 平たい鼻先、よこに広い口
    c = A([0, -.120, .610])
    S = [orb(c, (.205, .180, .150), 26, 36), orb(c + [0, -.070, -.050], (.200, .165, .092), 20, 32), orb(c + [0, -.175, -.030], (.120, .085, .064), 16, 24)] + [orb(c + [.110 * s, -.085, .060], (.074, .074, .058), 14, 20) for s in (1, -1)]
    S += [orb(c + [.042 * s, -.236, .000], (.026, .022, .019), 10, 14) for s in (1, -1)]
    P, T = melt(S, .0078, 7, 6200, 16)
    b = bv(P, T)
    main += paint(P, T, SKIN, [(lambda p: np.where(p[:, 1] < -.02, p[:, 2] - (c[2] - .082) - .55 * p[:, 0] ** 2, 1.), BELLY)], 1.1, .16)
    main += [brush(b, (0, c[2] - .078), [(-.172, .030), (-.110, .000), (-.045, .006), (0, -.004), (.045, .006), (.110, .000), (.172, .030)], [.003, .006, .0065, .006, .0065, .006, .003], .006, INK, 61)]
    main += [decal(b, (.110 * s, c[2] - .066), A([(-.012, .002), (0, .004), (.012, .002), (.003, -.030), (-.003, -.030)]), .009, WHITE, rings=2) for s in (1, -1)] + [decal(b, (.040 * s, c[2] + .006), oval(.0085, .0065, 14), .005, DEEP, rings=1) for s in (1, -1)]
    main += [spot(b, (x * s, c[2] + z), r, r * .8, HI, .005) for s in (1, -1) for x, z, r in ((.165, -.018, .012), (.150, -.040, .009), (.182, .008, .008))]
    eye, shut = glare(b, .112, c[2] + .040, .049, .042, .012, .34, hexc("ffc81e"), hexc("fff3a0"))
    for s in (1, -1):
        main.append(brush(b, (.112 * s, c[2] + .098), [(-.056 * s, -.026), (0, .000), (.060 * s, .020)], [.004, .012, .003], .006, DEEP, 21))
        # ひれの耳: 骨のあいだに膜
        r0 = c + [.170 * s, .010, .020]
        tips = [r0 + A([dx * s, .03, dz]) for dx, dz in ((.085, .185), (.185, .125), (.205, .015), (.130, -.075))]
        E = np.vstack([[(r0[0], r0[2] + .055)], scallop([(t[0], t[2]) for t in tips], .16, 9, (r0[0], r0[2])), [(tips[-1][0], tips[-1][2]), (r0[0], r0[2] - .050)]])
        main += [grade(g, lambda p: (WHITE, .45 * sm(.09, .22, np.linalg.norm(p - r0, axis=1)))) for g in web((r0[0] + .06 * s, r0[2] + .03), E, lambda x, z: r0[1] + .16 * np.abs(x - r0[0]), FIN, .008)]
        main += [gem(out(*tube([r0, (r0 + t) / 2 + [0, -.012, .004], t], [.021, .014, .005], n=14, m=12, exact=True)), DEEP, .8) for t in tips]
    # 皿と、ふちの葉
    dc = c + [0, .010, .130]
    for i in range(16):
        a = 2 * np.pi * i / 16
        d = A([np.sin(a), -np.cos(a), 0])
        k = 1 + .18 * (i % 2)
        main += leaf(dc + d * .085 + [0, 0, .012], dc + d * .215 * k + [0, 0, -.050 * k], .044, hexc("2f9a78") if i % 2 else hexc("44b884"), hexc("1f7a62"), up=tuple(d * .5 + A([0, 0, 1])))
    main += [gem(lathe([(.02, .000), (.120, .004), (.146, .026), (.150, .046), (.138, .050), (.126, .036)], dc, 56, 1., 26), hexc("eef6f8"), 1.05, .18), gem(lathe([(.126, .034), (.128, .041), (.06, .044), (.01, .044)], dc, 48), hexc("7fe0f6"), 0, .05)]
    main += [ringof(lambda v, r=r: dc + [r * np.sin(v), -r * np.cos(v), .046], .0030, WHITE, 34, 6, 0) for r in (.050, .092)]
    # 大つぶの数珠
    neck = lambda a: A([.030 + .222 * np.sin(a), -.060 - .205 * np.cos(a), .455 - .115 * np.cos(a)])
    main += beads(neck, 20, .036, hexc("6a3f30"), 1.0) + [gem(orb(neck(0) + [0, -.012, -.030], (.046, .044, .046), 16, 22), hexc("8c5236"), 1.0, .28)]
    # 頭の上の水の輪、しずく、蓮
    fl = [grade(ringof(lambda v, r=r, z=z, w=w: c + [r * np.sin(v), .01 - r * .92 * np.cos(v), z + .010 * np.sin(3 * v + r * 20)], w, FIN, 70, 12, .85, .1), lambda p, r=r: (WHITE, .6 * (np.sin(4 * np.arctan2(p[:, 0], p[:, 1]) + r * 30) > .5))) for r, z, w in ((.190, .345, .0165), (.115, .362, .0125))]
    for x, y, z, r in ((-.400, .0, .500, .030), (-.455, .02, .680, .021), (-.360, .0, .830, .024), (.470, -.1, .640, .026), (.255, .0, .960, .019)):
        fl += drop((x, y, z), r, hexc("5cc8f0"), WHITE, 1. if r < .023 else 2.1)
    for x, y, r in ((-.440, -.130, .120), (.505, -.250, .105)):
        P, T = lathe([(.01, .010), (.9 * r, .010), (r, .018), (.96 * r, .024), (.01, .020)], (x, y, 0), 40)
        main += [gem((P, T), hexc("4fb878"), .9, .1)] + lotus((x, y, .024), (0, -.25, 1), r * .82, (hexc("ffe6f0"), hexc("f47fae")), GOLD, ((7, .30, 1., .32), (6, .85, .85, .28)), .75)
    FINER[0] = False
    return {"suiryu": main, "suiryu@eye": eye, "suiryu@shut": shut, "suiryu@float": fl}


# ---- レンゲソウ: 大きな蓮を背おう、白い獣
def rengesou():
    FUR, ROSE, PINK_, PALE, CLOTH, LINEN = hexc("fffaf6"), hexc("e8608c"), hexc("f8a4bc"), hexc("ffe9ef"), hexc("d8662c"), hexc("ffd27a")
    FINER[0] = True
    go, back = yaw(-.66, (0, -.02))
    main = []
    # 体: すらりと高い
    S = [egg(go, (0, .030, .520), (.128, .135, .160), 22, 32), tube([go((0, .02, .530)), go((0, .220, .520)), go((0, .420, .530))], [.132, .112, .120], n=26, m=28), egg(go, (0, .430, .520), (.124, .120, .128), 20, 28)]
    S += [tube([go((0, -.010, .560)), go((0, -.050, .700)), (0, -.085, .840)], [.118, .090, .088], n=20, m=26)]
    P, T = melt(S, .0082, 8, 3800, 14)
    bb = bv(P, T)
    main += paint(P, T, FUR, [], 1.1, .13)
    for x, y, r0 in ((-.075, .000, .070), (.075, .010, .070), (-.078, .440, .088), (.078, .440, .088)):
        hind = y > .3
        q = [(x, y, .500), (x * 1.12, y + (.035 if hind else -.005), .330), (x * 1.12, y + (.085 if hind else .005), .210), (x * 1.12, y + (.045 if hind else -.005), .060)]
        P, T = melt([tube([go(p) for p in q], [r0, r0 * .74, .038, .034], n=26, m=20), egg(go, (x * 1.12, y + (.020 if hind else -.028), .034), (.046, .062, .034), 14, 20)], .0070, 6, 1500, 14)
        main += [grade(g, lambda p: (ROSE, .85 * sm(.17, .02, p[:, 2]))) for g in paint(P, T, FUR, [], 1.05, .13)]
        h = go((x * 1.12, y + (.090 if hind else .015), .150))           # 足首の、火のような毛
        P, T = tufts([(h, h + (go((0, .06, 0)) - go((0, 0, 0))) + [0, 0, .035], h + (go((0, .11, 0)) - go((0, 0, 0))) + [0, 0, .100], .026)], .0062, 4, 300)
        main += paint(P, T, PINK_, [], .85)
    # 尾: 白い毛がほころぶ
    t = go((0, .540, .590))
    d = lambda y, x=0: go((x, y, 0)) - go((0, 0, 0))
    P, T = tufts([(t, t + d(.14) + [0, 0, .05], t + d(.24) + [0, 0, .20], .066), (t, t + d(.16) + [0, 0, -.03], t + d(.32) + [0, 0, .06], .058), (t, t + d(.12) + [0, 0, -.08], t + d(.24) + [0, 0, -.10], .044)], .0078, 6, 1400)
    main += [grade(g, lambda p: (PINK_, .9 * sm(.13, .30, np.linalg.norm(p - t, axis=1)))) for g in paint(P, T, FUR, [], 1.05, .12)]
    # 体のうずまき紋
    for x, z, r in ((.105, .560, .042), (.245, .545, .050), (.345, .490, .036), (.180, .470, .030)):
        main += coil(bb, (x, z), r, PINK_, .0050, 1.9)
    # 胸の毛
    P, T = tufts([((x * .7, -.120, z + .03), (x, -.185, z - l * .4), (x * 1.05, -.180, z - l), .046) for x, z, l in ((0, .660, .19), (-.060, .680, .16), (.060, .680, .16), (-.030, .740, .14), (.035, .740, .14))], .0074, 6, 1700, [orb((0, -.090, .700), (.088, .070, .080), 14, 20)])
    main += paint(P, T, WHITE, [], 1.0, .10)
    # 頭: 細い鼻先、大きな耳
    c = A([0, -.130, .945])
    S = [orb(c, (.146, .138, .126), 24, 34), orb(c + [0, -.040, -.046], (.124, .118, .080), 18, 28), tube([c + [0, -.090, -.036], c + [0, -.180, -.056], c + [0, -.222, -.056]], [.070, .046, .034], n=16, m=22)]
    ears = []
    for s in (1, -1):
        ears += [tube([c + [.080 * s, .020, .070], c + [.142 * s, .030, .200], c + [.178 * s, .030, .370]], [.062, .068, .005], n=24, m=22, flat=.46)]
        S += limb([c + [.095 * s, -.02, -.045], c + [.165 * s, .000, -.080], c + [.212 * s, .010, -.118]], [.050, .032, .006], 12, 14)
        S += limb([c + [.105 * s, -.01, .000], c + [.170 * s, .010, -.012], c + [.212 * s, .020, -.030]], [.046, .028, .006], 12, 14)
    P, T = melt(S + ears, .0070, 7, 6600, 18)
    b = bv(P, T)
    ear = lambda p: np.where((p[:, 1] < c[1] + .022) & (p[:, 2] > c[2] + .110), np.abs(np.abs(p[:, 0]) - np.interp(p[:, 2] - c[2], [.07, .20, .37], [.084, .145, .178])) - np.interp(p[:, 2] - c[2], [.11, .20, .33], [.020, .038, .002]), 1.)
    main += [grade(g, lambda p: (ROSE, .9 * sm(.20, .36, p[:, 2] - c[2]))) for g in paint(P, T, FUR, [(ear, PINK_)], 1.1, .13)]
    nz = c + [0, -.250, -.047]
    main += [gem(orb(nz, (.021, .015, .015), 12, 16), hexc("7a3048"), .8, .2)] + [brush(b, (0, c[2] - .086), [(-.040, .012), (-.018, -.002), (0, .006), (.018, -.002), (.040, .012)], [.002, .0042, .0036, .0042, .002], .005, INK, 31)]
    main += [cheek(b, (.086 * s, c[2] - .040), oval(.021, .012), hexc("ffb4c4")) for s in (1, -1)]
    # 額の蓮の印と、目じりの紅
    for a, l in ((0, .046), (.62, .038), (-.62, .038), (1.2, .028), (-1.2, .028)):
        u = np.linspace(0, 2 * np.pi, 24, endpoint=False)
        o = np.c_[l * .30 * np.sin(u) * np.sin(np.linspace(0, 2 * np.pi, 24, endpoint=False) / 2) ** .5, l * (.55 - .5 * np.cos(u))]
        main.append(decal(b, (0, c[2] + .062), o @ A([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]), .005, ROSE, rings=2))
    for s in (1, -1):
        main += [brush(b, (.082 * s, c[2] + .012), [(.022 * s, .016), (.045 * s, .034), (.066 * s, .056)], [.003, .010, .002], .005, ROSE, 17), brush(b, (.074 * s, c[2] + .056), [(-.026 * s, -.006), (.004 * s, .006), (.032 * s, .010)], [.002, .006, .002], .005, PINK_, 17)]
    eye, shut = glare(b, .076, c[2] + .014, .034, .029, .010, .34, hexc("f0a81e"), hexc("fff0a0"))
    # 首かざり: 木の玉と金の鈴
    neck = lambda a: A([.124 * np.sin(a), -.085 - .118 * np.cos(a), .800 - .034 * np.cos(a)])
    main += beads(neck, 22, .0185, hexc("8c4a34"), .8)
    for a, k in ((0, 1.25), (-.72, 1.), (.72, 1.)):
        o = neck(a) + [0, -.022, -.052 * k]
        P, T = orb(o, (.034 * k, .033 * k, .034 * k), 16, 24)
        g = bv(P, T)
        main += [gem((P, T), GOLD, .95, .26), ringof(lambda v, o=o, k=k: o + [.035 * k * np.sin(v), -.034 * k * np.cos(v), .004], .0046, BRASS, 28, 8, .5), brush(g, (o[0], o[2]), [(0, -.008 * k), (0, -.026 * k)], [.004, .005], .002, INK, 9), gem(orb(o + [0, 0, .036 * k], (.010, .010, .012), 8, 12), BRASS, .5)]
    # 肩からかけた橙の帯: 前へ2本たれる
    main.append(gem(out(*tube([neck(v) * [1.12, 1, 1] + [0, .02, -.055] for v in np.linspace(1.25, 2 * np.pi - 1.25, 26)], [.034, .034], n=30, m=16, flat=.35, out=(0, 0, 1), exact=True)), CLOTH, 1.0))
    for s, l in ((1, .30), (-1, .36)):
        a = neck(1.2 * s) * [1.10, 1, 1] + [0, .0, -.040]
        q = [a, a + [.030 * s, -.040, -l * .35], a + [.020 * s, -.030, -l * .70], a + [.050 * s, -.045, -l]]
        P, T = out(*tube(q, [.036, .040, .042, .046], n=30, m=22, flat=.20, exact=True))
        k = bv(P, T)
        main += paint(P, T, CLOTH, [(lambda p, z=a[2] - l: p[:, 2] - z - .026, LINEN)], 1.0, .13)
        for i in range(3):
            z = a[2] - l * (.34 + .20 * i)
            main += coil(k, (np.interp(z, [q[3][2], q[2][2], q[1][2]], [q[3][0], q[2][0], q[1][0]]), z), .019, LINEN, .0036, 1.6)
    # 背中の大輪の蓮。つぼみと、つる
    lc = go((.020, .300, .720))
    main += lotus(lc, nrm(A([.30, -.52, .62])), .345, (hexc("fff0f4"), hexc("f0709c")), hexc("ffd84a"), ((9, .10, 1., .27), (9, .45, .96, .26), (8, .82, .84, .24), (6, 1.15, .62, .20)))
    lf = nrm(A([.30, -.52, .62]))
    for i in range(12):                                                    # 金のしべ
        v = i * np.pi / 6
        u = nrm(np.cross(lf, [0, 1, 0])); w = np.cross(lf, u)
        e = lc + lf * .125 + (u * np.cos(v) + w * np.sin(v)) * .070
        main.append(gem(limb([lc + lf * .05 + (u * np.cos(v) + w * np.sin(v)) * .045, e], [.006, .010], 6, 8)[1], hexc("ffb52e"), .5))
    for q, bud in (([go((.06, .33, .66)), go((.02, .55, .82)), go((-.02, .60, 1.02)), go((-.05, .58, 1.14))], .085), ([(-.100, -.02, .56), (-.250, -.06, .50), (-.330, -.08, .60), (-.310, -.09, .720)], .105)):
        main.append(gem(out(*tube(q, [.013, .012, .011, .010], n=34, m=10, exact=True)), hexc("5cb860"), .8))
        ax = nrm(A(q[-1]) - A(q[-2]))
        main += lotus(q[-1], ax, bud, (PALE, ROSE), GOLD, ((6, .75, 1., .34), (5, 1.15, .95, .30)) if bud < .1 else ((7, .30, 1., .32), (6, .80, .9, .30)), .75)
        main += leaf(q[1], A(q[1]) + [.075, -.03, .035], .034, hexc("6cc870"), hexc("3f9a50"))
    a = np.linspace(0, 3.1 * np.pi, 26)
    r = np.linspace(.082, .014, 26)
    o = go((.03, .56, .330)) + [.05, 0, 0]
    main.append(gem(out(*tube(np.vstack([[go((.10, .40, .56)), go((.175, .50, .48))], (np.c_[o[0] + r * np.sin(a - 1.4), 0 * a + o[1] - .08, o[2] + r * np.cos(a - 1.4)])[1::2]]), [.014, .012, .007], n=60, m=10, exact=True)), hexc("5cb860"), .8))
    # 錫杖: 体のうしろを、ななめに
    h0, h1 = A([-.330, .130, .040]), A([.330, .260, 1.240])
    d_ = nrm(h1 - h0); n_ = nrm(A([d_[2], 0, -d_[0]]))
    main += [gem(out(*tube([h0, h1], [.0165, .0165], n=14, m=14, exact=True)), hexc("a05a3c"), 1.0), spike(h0 + d_ * .02, h0 - d_ * .075, .024, GOLD, .9, tone=.28)]
    main += [gem(out(*tube([h1 - d_ * .10, h1 - d_ * .02], [.028, .028], n=6, m=16, exact=True)), GOLD, .9, .26)]
    k = h1 + d_ * .110
    main += [ringof(lambda v: k + (d_ * np.cos(v) + n_ * np.sin(v)) * .115, .0165, GOLD, 52, 14, 1.0, .28), spike(h1, k + d_ * .235, .023, GOLD, .9, tone=.28)]
    main += [spike(k + (d_ * np.cos(v) + n_ * np.sin(v)) * .120, k + (d_ * np.cos(v) + n_ * np.sin(v)) * .172, .016, GOLD, .8, tone=.28) for v in (-2.0, -1.2, -.55, .55, 1.2, 2.0)]
    for s in (1, -1):
        for i in range(2):
            o = k + n_ * s * (.105 - .012 * i) - d_ * (.050 + .050 * i) + [0, -.012, -.034]
            main.append(ringof(lambda v, o=o: o + [.034 * np.sin(v), .010 * np.sin(v), .034 * np.cos(v)], .0066, BRASS, 28, 8, .7))
    # 舞う花びら
    fl = []
    for x, y, z, a in ((-.360, -.05, .320, .6), (.560, -.05, .160, -.5), (-.330, .0, 1.080, -1.1), (.510, -.06, .960, 1.0), (.400, -.10, .080, 2.2)):
        fl.append(petal((x, y, z), (np.cos(a), 0, np.sin(a)), (0, -1, .2), .082, .031, (PALE, ROSE), line=.8))
    FINER[0] = False
    return {"rengesou": main, "rengesou@eye": eye, "rengesou@shut": shut, "rengesou@float": fl}


# ---- ゴクウテンセイ: 金の雲にのる、猿の大将
